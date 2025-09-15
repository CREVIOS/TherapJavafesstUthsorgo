from typing import Any, Dict, Optional

import httpx

from config import settings


class DailyMedAPI:
    base = "https://dailymed.nlm.nih.gov/dailymed/services/v2"

    async def search_label(self, drug_name: str) -> Optional[Dict[str, Any]]:
        # Search SPLs by drug name and return the first result's setid
        url = f"{self.base}/spls.json"
        params = {"drug_name": drug_name, "page_size": 1}
        async with httpx.AsyncClient() as client:
            r = await client.get(url, params=params, timeout=30)
            r.raise_for_status()
            data = r.json()
            spls = (data.get("data") or [])
            return spls[0] if spls else None

    async def label_sections(self, setid: str) -> Dict[str, Any]:
        url = f"{self.base}/spls/{setid}/json"
        async with httpx.AsyncClient() as client:
            r = await client.get(url, timeout=30)
            r.raise_for_status()
            return r.json()


def extract_sections(dailymed_json: Dict[str, Any]) -> Dict[str, Optional[str]]:
    # Best-effort extraction of sections by common keys
    result = {
        "indications": None,
        "contraindications": None,
        "warnings": None,
        "dosage_and_administration": None,
    }
    try:
        sections = dailymed_json.get("data", {}).get("sections", [])
        for s in sections:
            title = (s.get("title") or "").lower()
            text = s.get("text")
            if not text:
                continue
            if "indications" in title and result["indications"] is None:
                result["indications"] = text
            elif "contraindications" in title and result["contraindications"] is None:
                result["contraindications"] = text
            elif ("warnings" in title or "precautions" in title) and result["warnings"] is None:
                result["warnings"] = text
            elif ("dosage" in title or "administration" in title) and result["dosage_and_administration"] is None:
                result["dosage_and_administration"] = text
    except Exception:
        pass
    return result


