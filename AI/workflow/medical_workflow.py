import json
from datetime import datetime
from typing import Any, Dict, List, Optional, Tuple
import logging
import re

from langchain_core.messages import HumanMessage, SystemMessage

from config import settings
from models import APIResponse, DrugInfo, GraphState, MedicalQuery, TriageResponse, WebLink
from tools.databases import FDADrugAPI, PubMedAPI, RxNormAPI


class MedicalWorkflow:
    def __init__(self, llm):
        self.llm = llm
        self.fda = FDADrugAPI()
        self.rxnorm = RxNormAPI()
        self.pubmed = PubMedAPI()
        self._logger = logging.getLogger(__name__)

        # Ordered department rules (high priority first)
        self._dept_rules: List[Tuple[str, List[str]]] = [
            ("Emergency Medicine", [
                "severe chest pain", "loss of consciousness", "uncontrolled bleeding",
                "shortness of breath at rest", "sudden weakness", "stroke", "poisoning", "overdose"
            ]),
            ("Cardiology", [
                "chest pain", "angina", "palpitations", "shortness of breath", "syncope"
            ]),
            ("Neurology", [
                "seizure", "slurred speech", "facial droop", "weakness one side", "severe headache",
                "numbness", "tingling", "dizziness"
            ]),
            ("Pulmonology", [
                "asthma", "wheezing", "copd", "shortness of breath", "persistent cough"
            ]),
            ("Gastroenterology", [
                "abdominal pain", "vomiting", "diarrhea", "acid reflux", "bloody stool"
            ]),
            ("Pediatrics", [
                "child", "toddler", "infant", "newborn"
            ]),
            ("Infectious Diseases", [
                "fever", "infection", "flu", "covid", "pneumonia"
            ]),
            ("Nephrology", [
                "kidney pain", "blood in urine", "reduced urine", "swelling ankles"
            ]),
            ("Urology", [
                "urination pain", "urinary frequency", "kidney stone", "hematuria"
            ]),
            ("Endocrinology", [
                "diabetes", "thyroid", "weight loss unexplained", "polyuria", "polydipsia"
            ]),
            ("Obstetrics & Gynecology", [
                "pregnancy", "vaginal bleeding", "pelvic pain", "pregnant"
            ]),
            ("Dermatology", [
                "rash", "itching", "hives", "eczema", "acne", "psoriasis"
            ]),
            ("Orthopedics", [
                "joint pain", "back pain", "sprain", "fracture", "injury"
            ]),
            ("Psychiatry", [
                "depression", "anxiety", "panic attack", "hallucinations", "bipolar"
            ]),
            ("Ophthalmology", [
                "eye pain", "vision loss", "red eye", "blurry vision"
            ]),
            ("Otolaryngology (ENT)", [
                "ear pain", "sore throat", "sinus", "hearing loss", "tinnitus"
            ]),
            ("Rheumatology", [
                "joint swelling", "morning stiffness", "autoimmune"
            ]),
            ("General Medicine", [
                "checkup", "fatigue", "general symptoms"
            ]),
        ]

    def _parse_json_safely(self, text: str) -> Optional[Dict[str, Any]]:
        if not text:
            return None
        s = text.strip()
        # Try fenced code block first
        try:
            m = re.search(r"```(?:json)?\s*([\s\S]*?)```", s, re.IGNORECASE)
            if m:
                candidate = m.group(1).strip()
                return json.loads(candidate)
        except Exception:
            pass
        # If no fence, try direct JSON
        try:
            return json.loads(s)
        except Exception:
            pass
        # Try to find the first {...} block
        try:
            start = s.find('{')
            end = s.rfind('}')
            if start != -1 and end != -1 and end > start:
                candidate = s[start:end+1]
                return json.loads(candidate)
        except Exception:
            pass
        return None

    def _rule_based_department(self, symptoms: str) -> Optional[str]:
        text = symptoms.lower()
        # strong emergency triggers
        emer_triggers = [
            "loss of consciousness", "uncontrolled bleeding", "severe chest pain",
            "severe shortness of breath", "sudden weakness", "stroke"
        ]
        for trig in emer_triggers:
            if trig in text:
                return "Emergency Medicine"

        # Additional emergency patterns (flexible matching)
        if ("chest pain" in text and "severe" in text) or ("severe" in text and "chest pain" in text):
            return "Emergency Medicine"
        if ("shortness of breath" in text and "severe" in text) or ("severe" in text and "shortness of breath" in text):
            return "Emergency Medicine"

        for dept, keywords in self._dept_rules:
            hits = sum(1 for k in keywords if k in text)
            if hits >= 2:
                return dept
        for dept, keywords in self._dept_rules:
            for k in keywords:
                if k in text:
                    return dept
        return None

    async def _llm_department(self, symptoms: str) -> Optional[str]:
        allowed = [d for d, _ in self._dept_rules]
        sys = (
            "You are a triage router. Choose the single best medical department for the symptoms. "
            "Only choose from this list exactly: " + ", ".join(allowed) + ". "
            "Respond ONLY with JSON: {\"department\": string, \"reason\": string}."
        )
        user = f"Symptoms: {symptoms}"
        try:
            resp = await self.llm.ainvoke([SystemMessage(content=sys), HumanMessage(content=user)])
            try:
                self._logger.info("LLM department raw response: %s", (resp.content or "")[:2000])
            except Exception:
                pass
            data = self._parse_json_safely(resp.content) or {}
            dept = data.get("department")
            if isinstance(dept, str) and dept in allowed:
                return dept
        except Exception:
            return None
        return None

    async def triage_department(self, symptoms: str) -> TriageResponse:
        # 1) Rule-based quick routing
        department = self._rule_based_department(symptoms) or "General Medicine"

        # 2) If rule-based is generic, consult LLM classifier
        if department == "General Medicine":
            llm_dept = await self._llm_department(symptoms)
            if llm_dept:
                department = llm_dept

        prompt = f"""
        You are a clinical triage assistant. Provide concise, evidence-based FIRST AID steps for this case.
        Department: {department}
        Symptoms: "{symptoms}"
        Rules:
        - 5 bullet points max.
        - Include red-flag signs for ER.
        - Cite 2-3 links (WHO, CDC, NHS, Mayo Clinic, Cleveland Clinic).
        - JSON only: first_aid (string), links ([{{title, url}}]).
        """

        links: List[WebLink] = []
        first_aid = "Rest, monitor symptoms, and seek medical evaluation. If severe, go to the nearest emergency department."
        try:
            messages = [
                SystemMessage(content="You are a cautious, evidence-based medical triage assistant."),
                HumanMessage(content=prompt),
            ]
            llm_resp = await self.llm.ainvoke(messages)
            try:
                self._logger.info("Triage LLM raw response: %s", (llm_resp.content or "")[:2000])
            except Exception:
                pass
            data = self._parse_json_safely(llm_resp.content) or {}
            first_aid = data.get("first_aid", first_aid)
            raw_links = data.get("links", [])
            for r in raw_links:
                try:
                    links.append(WebLink(title=r.get("title"), url=r.get("url")))
                except Exception:
                    continue
        except Exception as e:
            try:
                self._logger.exception("Triage LLM call failed: %s", e)
            except Exception:
                pass

        dedup = {}
        for l in links:
            dedup[str(l.url)] = l
        links = list(dedup.values())[:3]

        return TriageResponse(department=department, first_aid=first_aid, links=links)


