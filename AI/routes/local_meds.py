from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from models import CatalogSearchResponse, CatalogMedicine, CatalogAlphabetResponse, CatalogAlphabetBucket


def build_local_meds_router(db) -> APIRouter:
    router = APIRouter(prefix="/meds", tags=["local_meds"])

    @router.get("/search", response_model=CatalogSearchResponse)
    async def search(q: str = Query(..., min_length=1), limit: int = 20):
        try:
            items = db.search_prefix(q, limit=limit) if db else []
            return CatalogSearchResponse(query=q, count=len(items), items=[CatalogMedicine(**i) for i in items])
        except Exception as e:
            raise HTTPException(status_code=500, detail="search_failed")

    @router.get("/alpha", response_model=CatalogSearchResponse)
    async def alpha(letter: str = Query(..., min_length=1, max_length=1), limit: int = 100):
        try:
            items = db.alpha(letter, limit=limit) if db else []
            return CatalogSearchResponse(query=letter, count=len(items), items=[CatalogMedicine(**i) for i in items])
        except Exception as e:
            raise HTTPException(status_code=500, detail="alpha_failed")

    @router.get("/alphabet", response_model=CatalogAlphabetResponse)
    async def alphabet(per_letter_limit: int = 100):
        try:
            buckets = []
            data = db.all_alphabetical(per_letter_limit) if db else {}
            for ch in "abcdefghijklmnopqrstuvwxyz":
                items = data.get(ch, [])
                buckets.append(CatalogAlphabetBucket(letter=ch.upper(), count=len(items), items=[CatalogMedicine(**i) for i in items]))
            return CatalogAlphabetResponse(buckets=buckets)
        except Exception:
            raise HTTPException(status_code=500, detail="alphabet_failed")

    return router


