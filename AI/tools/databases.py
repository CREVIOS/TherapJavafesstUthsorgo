import asyncio
import logging
import time
from typing import Any, Dict

import httpx

from config import settings

logger = logging.getLogger(__name__)


async def http_get_json(url: str, *, params: Dict[str, Any] | None = None, timeout: int = 30) -> Dict[str, Any]:
    t0 = time.time()
    async with httpx.AsyncClient() as client:
        resp = await client.get(url, params=params or {}, timeout=timeout)
        dt = int((time.time() - t0) * 1000)
        try:
            logger.info("http_get service=external url=%s status=%s duration_ms=%s", resp.request.url, resp.status_code, dt)
        except Exception:
            pass
        resp.raise_for_status()
        return resp.json()


class FDADrugAPI:
    async def search(self, drug_name: str, search_type: str = "label") -> Dict[str, Any]:
        endpoint_map = {
            "label": f"{settings.openfda_base_url}/drug/label.json",
            "adverse": f"{settings.openfda_base_url}/drug/event.json",
            "ndc": f"{settings.openfda_base_url}/drug/ndc.json",
        }
        url = endpoint_map.get(search_type, endpoint_map["label"])
        params = {
            "search": f'openfda.brand_name:"{drug_name}" OR openfda.generic_name:"{drug_name}"',
            "limit": 10,
        }
        try:
            return await http_get_json(url, params=params)
        except httpx.HTTPStatusError as e:
            if e.response is not None and e.response.status_code == 404:
                return {"results": []}
            raise


class RxNormAPI:
    async def rxcui(self, drug_name: str) -> Dict[str, Any]:
        return await http_get_json(f"{settings.rxnorm_base_url}/rxcui.json", params={"name": drug_name})

    async def related(self, rxcui: str) -> Dict[str, Any]:
        for endpoint in [
            f"{settings.rxnorm_base_url}/rxcui/{rxcui}/related.json",
            f"{settings.rxnorm_base_url}/rxcui/{rxcui}/allrelated.json",
            f"{settings.rxnorm_base_url}/rxcui/{rxcui}/properties.json",
        ]:
            try:
                return await http_get_json(endpoint)
            except Exception:
                continue
        return {}


class PubMedAPI:
    async def search_summary(self, query: str, max_results: int = 5) -> Dict[str, Any]:
        search_url = f"{settings.pubmed_base_url}/esearch.fcgi"
        summary_url = f"{settings.pubmed_base_url}/esummary.fcgi"
        search_params = {"db": "pubmed", "term": query, "retmax": max_results, "retmode": "json"}
        summary_params = {"db": "pubmed", "id": "", "retmode": "json"}
        data = await http_get_json(search_url, params=search_params)
        if "esearchresult" in data and "idlist" in data["esearchresult"]:
            pmids = data["esearchresult"]["idlist"]
            if pmids:
                return await http_get_json(summary_url, params=summary_params)
        return {"count": 0, "articles": {}, "pmids": []}


