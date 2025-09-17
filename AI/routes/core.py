from datetime import datetime
import logging
from fastapi import APIRouter, HTTPException

from models import (
    APIResponse,
    MedicalQuery,
    QueryType,
    TriageQuery,
    TriageResponse,
    DrugInteractionResponse,
    InteractionItem,
    DrugInfoDetail,
)
from pydantic import BaseModel, Field
from tools.interactions import RxNavInteractions
from tools.labels import DailyMedAPI, extract_sections
from tools.databases import RxNormAPI, FDADrugAPI


def build_core_router(workflow, llm=None) -> APIRouter:
    router = APIRouter(tags=["core"])
    logger = logging.getLogger(__name__)

    class FlexibleQuery(BaseModel):
        # Primary free-text query (optional)
        query: str | None = Field(default=None)
        query_type: QueryType | None = Field(default=None)
        # Flexible medicine inputs
        medicines: list[str] | str | None = Field(default=None, description="List or comma-separated medicine names")
        drugs: list[str] | str | None = Field(default=None, description="Alias for medicines")
        current_medications: list[str] | None = Field(default=None)
        # Patient/context
        patient_age: int | None = Field(default=None, ge=0, le=150)
        patient_gender: str | None = Field(default=None)
        existing_conditions: list[str] | str | None = Field(default=None)
        include_web_search: bool | None = Field(default=True)
        max_results: int | None = Field(default=10, ge=1, le=50)

    def _to_list(value: list[str] | str | None) -> list[str]:
        if value is None:
            return []
        if isinstance(value, list):
            return [s.strip() for s in value if isinstance(s, str) and s.strip()]
        # string
        parts = [s.strip() for s in value.split(",")]
        return [s for s in parts if s]

    @router.post("/query", response_model=APIResponse)
    async def medical_query(payload: FlexibleQuery):
        try:
            meds: list[str] = []
            meds.extend(_to_list(payload.current_medications))
            meds.extend(_to_list(payload.medicines))
            meds.extend(_to_list(payload.drugs))

            # Deduplicate, preserve order
            seen = set()
            dedup_meds = []
            for m in meds:
                ml = m.lower()
                if ml not in seen:
                    seen.add(ml)
                    dedup_meds.append(m)

            # Determine query text if not provided
            qtext = (payload.query or "").strip()
            qtype = payload.query_type or (QueryType.DRUG_INTERACTIONS if len(dedup_meds) >= 2 else QueryType.DRUG_INFO)
            if not qtext:
                if qtype == QueryType.DRUG_INTERACTIONS and len(dedup_meds) >= 2:
                    qtext = f"drug interactions: {', '.join(dedup_meds)}"
                elif qtype == QueryType.DRUG_INFO and len(dedup_meds) >= 1:
                    qtext = f"drug info: {dedup_meds[0]}"
                else:
                    qtext = "general medical query"

            # Normalize inputs for MedicalQuery validation
            gender_norm = (payload.patient_gender or None)
            if isinstance(gender_norm, str):
                gender_norm = gender_norm.strip().lower() or None

            conditions = payload.existing_conditions
            if isinstance(conditions, str):
                conditions = _to_list(conditions)

            mq = MedicalQuery(
                query=qtext,
                query_type=qtype,
                patient_age=payload.patient_age,
                patient_gender=gender_norm,
                existing_conditions=conditions or [],
                current_medications=dedup_meds,
                include_web_search=True if payload.include_web_search is None else payload.include_web_search,
                max_results=payload.max_results or 10,
            )

            return await workflow.process_query(mq)
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))

    @router.post("/triage", response_model=TriageResponse)
    async def triage_endpoint(payload: TriageQuery):
        try:
            return await workflow.triage_department(payload.symptoms)
        except Exception as e:
            try:
                logger.exception("Triage endpoint failed: %s", e)
            except Exception:
                pass
            # Fallback safe response instead of 500
            return TriageResponse(
                department="General Medicine",
                first_aid="Rest, monitor symptoms, and seek medical evaluation. If severe, go to the nearest emergency department.",
                links=[]
            )

    @router.get("/health")
    async def health_check():
        return {"status": "healthy", "timestamp": datetime.now()}

    interactions = RxNavInteractions()

    @router.get("/drug/interactions", response_model=DrugInteractionResponse)
    async def drug_interactions(names: str = "", rxcuis: str = ""):
        try:
            items = []
            if rxcuis:
                data = await interactions.interactions_for_rxcuis([s.strip() for s in rxcuis.split(",") if s.strip()])
            else:
                data = await interactions.interactions_for_names([s.strip() for s in names.split(",") if s.strip()])
            norm = interactions.normalize(data)
            for n in norm:
                items.append(InteractionItem(
                    drug_a=n.get("drug_a"),
                    drug_b=n.get("drug_b"),
                    severity=n.get("severity"),
                    description=n.get("description"),
                    sources=[
                        # best-effort coercion
                    ],
                ))
            return DrugInteractionResponse(interactions=items)
        except Exception as e:
            logger.exception("drug_interactions failed: %s", e)
            return DrugInteractionResponse(interactions=[])

    dailymed = DailyMedAPI()
    rxnorm_api = RxNormAPI()
    fda_api = FDADrugAPI()

    @router.get("/drug/info", response_model=DrugInfoDetail)
    async def drug_info(name: str = "", rxcui: str = ""):
        try:
            resolved_name = name.strip() if name else None
            rxcui_val = rxcui.strip() if rxcui else None
            if not rxcui_val and resolved_name:
                data = await rxnorm_api.rxcui(resolved_name)
                group = data.get("idGroup", {})
                ids = group.get("rxnormId") or []
                if isinstance(ids, list) and ids:
                    rxcui_val = ids[0]
                elif isinstance(ids, str):
                    rxcui_val = ids

            # DailyMed sections by name
            label = {"indications": None, "contraindications": None, "warnings": None, "dosage_and_administration": None}
            if resolved_name:
                dm = await dailymed.search_label(resolved_name)
                if dm and dm.get("setid"):
                    sections = await dailymed.label_sections(dm["setid"])
                    label = extract_sections(sections)

            # OpenFDA sample adverse events not wired into model (kept for future merge)
            # fda = await fda_api.search(resolved_name or rxcui_val or "", "adverse")

            return DrugInfoDetail(
                rxcui=rxcui_val,
                name=resolved_name,
                label=label,  # type: ignore[arg-type]
                citations=[],
            )
        except Exception as e:
            logger.exception("drug_info failed: %s", e)
            return DrugInfoDetail(rxcui=rxcui or None, name=name or None)

    return router


