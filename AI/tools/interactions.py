from typing import Any, Dict, List, Optional

import httpx

from config import settings


class RxNavInteractions:
    base = "https://rxnav.nlm.nih.gov/REST"

    async def name_to_rxcui(self, name: str) -> Optional[str]:
        url = f"{self.base}/rxcui.json"
        params = {"name": name}
        async with httpx.AsyncClient() as client:
            r = await client.get(url, params=params, timeout=30)
            data = r.json()
        group = data.get("idGroup", {})
        rxcuis = group.get("rxnormId") or []
        if isinstance(rxcuis, list) and rxcuis:
            return rxcuis[0]
        if isinstance(rxcuis, str):
            return rxcuis
        return None

    async def interactions_for_rxcuis(self, rxcuis: List[str]) -> Dict[str, Any]:
        # RxNav supports list interactions via list.json
        url = f"{self.base}/interaction/list.json"
        params = {"rxcuis": ",".join(rxcuis)}
        async with httpx.AsyncClient() as client:
            r = await client.get(url, params=params, timeout=30)
            return r.json()

    async def interactions_for_names(self, names: List[str]) -> Dict[str, Any]:
        rxcuis: List[str] = []
        for n in names:
            rxcui = await self.name_to_rxcui(n)
            if rxcui:
                rxcuis.append(rxcui)
        if not rxcuis:
            return {"fullInteractionTypeGroup": []}
        return await self.interactions_for_rxcuis(rxcuis)

    @staticmethod
    def normalize(resp: Dict[str, Any]) -> List[Dict[str, Any]]:
        results: List[Dict[str, Any]] = []
        groups = resp.get("fullInteractionTypeGroup") or []
        for g in groups:
            types = g.get("fullInteractionType") or []
            for t in types:
                pairs = t.get("interactionPair") or []
                for p in pairs:
                    desc = p.get("description")
                    sev = p.get("severity")
                    items = p.get("interactionConcept") or []
                    if len(items) >= 2:
                        a = items[0].get("minConceptItem", {})
                        b = items[1].get("minConceptItem", {})
                        results.append({
                            "drug_a": a.get("name"),
                            "drug_b": b.get("name"),
                            "severity": sev,
                            "description": desc,
                            "sources": [{
                                "title": s.get("name"),
                                "url": s.get("url"),
                            } for s in (p.get("sourceConceptItem") or [])]
                        })
        return results


