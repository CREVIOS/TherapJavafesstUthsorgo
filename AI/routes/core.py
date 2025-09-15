from datetime import datetime
import logging
from fastapi import APIRouter, HTTPException

from models import (
    APIResponse,
    MedicalQuery,
    TriageQuery,
    TriageResponse,
    DrugInteractionResponse,
    InteractionItem,
    DrugInfoDetail,
)
from tools.interactions import RxNavInteractions
from tools.labels import DailyMedAPI, extract_sections
from tools.databases import RxNormAPI, FDADrugAPI


def build_core_router(workflow, llm=None) -> APIRouter:
    router = APIRouter()
    logger = logging.getLogger(__name__)

    @router.post("/query", response_model=APIResponse)
    async def medical_query(query: MedicalQuery):
        try:
            return await workflow.process_query(query)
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


