from typing import Any, Dict, List

from tools.databases import PubMedAPI


class Retrieval:
    def __init__(self):
        self.pubmed = PubMedAPI()

    async def retrieve_drugs_for_condition(self, query: str, max_items: int = 5) -> List[Dict[str, Any]]:
        # Minimal placeholder using PubMed summaries; DailyMed can be added similarly
        results = await self.pubmed.search_summary(f"{query} treatment medication drug therapy", max_results=max_items)
        articles = results.get("articles") or {}
        candidates: List[Dict[str, Any]] = []
        for _, art in (articles.items() if isinstance(articles, dict) else []):
            title = art.get("title", "")
            if not title:
                continue
            candidates.append({
                "name": title.split()[0][:64],
                "citation": {
                    "title": title[:200],
                    "url": f"https://pubmed.ncbi.nlm.nih.gov/{art.get('uid','')}",
                }
            })
        return candidates[:max_items]


