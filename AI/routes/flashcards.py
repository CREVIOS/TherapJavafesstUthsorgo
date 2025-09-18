import json
import logging
import re
import uuid
from typing import List, Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field


def _safe_json_extract(text: str) -> dict:
    s = (text or "").strip()
    if not s:
        return {}
    try:
        m = re.search(r"```(?:json)?\s*([\s\S]*?)```", s, re.IGNORECASE)
        if m:
            return json.loads(m.group(1).strip())
    except Exception:
        pass
    try:
        return json.loads(s)
    except Exception:
        pass
    try:
        start = s.find('{'); end = s.rfind('}')
        if start != -1 and end != -1 and end > start:
            return json.loads(s[start:end+1])
    except Exception:
        pass
    return {}


class Flashcard(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    question: str
    answer: str
    category: str = Field(default="General Medicine")
    difficulty: str = Field(default="medium", pattern=r"^(easy|medium|hard)$")
    tags: List[str] = Field(default_factory=list)


class GenerateFlashcardsRequest(BaseModel):
    prompt: str = Field(..., description="Clinical concept, learning objective, or notes to convert into flashcards")
    category: Optional[str] = Field(default="General Medicine")
    difficulty: Optional[str] = Field(default="medium", pattern=r"^(easy|medium|hard)$")
    count: int = Field(default=5, ge=1, le=10)


class GenerateFlashcardsResponse(BaseModel):
    cards: List[Flashcard]


def build_flashcards_router(llm) -> APIRouter:
    router = APIRouter(prefix="/flashcards", tags=["flashcards"])
    logger = logging.getLogger(__name__)

    @router.post("/generate", response_model=GenerateFlashcardsResponse)
    async def generate_cards(req: GenerateFlashcardsRequest) -> GenerateFlashcardsResponse:
        if llm is None:
            raise HTTPException(status_code=500, detail="LLM not configured")

        system = (
    "You are a medical education expert specializing in creating concise, high-yield flashcards for board exam preparation. "
    "Your output MUST be a strictly formatted JSON object. "
    "Do not include any other text, explanations, or markdown code fences.\n\n"

    "JSON Schema:\n"
    "{\n"
    '  "cards": [ {\n'
    '    "question": "A clear, single, board-style question.",\n'
    '    "answer": "A compact, clinically accurate answer. Use bullet points (-) for key facts.",\n'
    '    "category": "A specific medical category.",\n'
    '    "difficulty": "easy | medium | hard",\n'
    '    "tags": ["tag1", "tag2", "tag3"]\n'
    "  } ]\n"
    "}\n\n"

    "Content Rules:\n"
    "- **Questions:** Must be direct, test a single concept, and mimic USMLE/board style.\n"
    "- **Answers:** Must be definitive. Use bullet points for memorization. Include critical warnings or contraindications.\n"
    "- **Tags:** Must be relevant, specific keywords for filtering (e.g., ['Cardiology', 'Hypertension', 'Pharmacology']).\n"
    "- **Tone:** Professional, clinically precise, and objective. Never speculate or give unsafe advice."
)

        user = (
            f"Prompt: {req.prompt}\n"
            f"Category: {req.category or 'General Medicine'}\n"
            f"Difficulty: {req.difficulty or 'medium'}\n"
            f"Count: {req.count}\n\n"
        "**Specific Instructions:**\n"
    "1.  **Question Design:** Phrase each question to test applied knowledge or recall of a key fact.\n"
    "2.  **Answer Format:** Provide a bulleted list of 3-5 precise points. The first bullet should be the direct answer.\n"
    "3.  **Tags:** Assign 2-4 highly relevant tags from established medical domains.\n"
    "4.  **Safety:** If the topic involves risk (e.g., drug interactions, emergent conditions), include a cautionary note in the answer."
        )

        try:
            # LangChain chat models provide ainvoke for async
            ai_msg = await llm.ainvoke([
                ("system", system),
                ("user", user),
            ])
            
            
            raw = getattr(ai_msg, "content", None)
            if isinstance(raw, list):
                raw = "".join([str(p.get("text", "")) if isinstance(p, dict) else str(p) for p in raw])
            raw = raw or "{}"
            try:
                logger.info("/flashcards/generate raw len=%d preview=%s", len(raw), raw)
            except Exception:
                pass
        except Exception as e:
            logger.exception("LLM flashcard generation failed: %s", e)
            raise HTTPException(status_code=500, detail="Flashcard generation failed")

        data = _safe_json_extract(raw)
        items = []
        if isinstance(data, dict) and isinstance(data.get("cards"), list):
            for c in data["cards"][: req.count]:
                try:
                    items.append(Flashcard(
                        question=str(c.get("question", "")).strip() or "Untitled question",
                        answer=str(c.get("answer", "")).strip() or "",
                        category=(c.get("category") or req.category or "General Medicine"),
                        difficulty=str(c.get("difficulty") or req.difficulty or "medium").lower(),
                        tags=[t for t in (c.get("tags") or []) if isinstance(t, str)][:6],
                    ))
                except Exception:
                    continue

        # Fallback: if parsing failed, create a single card using raw text
        if not items:
            items = [
                Flashcard(
                    question=req.prompt.strip(),
                    answer=(raw or "").strip()[:1200] or "No answer generated.",
                    category=req.category or "General Medicine",
                    difficulty=req.difficulty or "medium",
                    tags=["ai", "generated"],
                )
            ]

        # Ensure we return exactly 'count' cards by trimming or duplicating with slight variation
        if len(items) > req.count:
            items = items[: req.count]
        elif len(items) < req.count:
            base = items[0]
            while len(items) < req.count:
                items.append(Flashcard(
                    question=base.question,
                    answer=base.answer,
                    category=base.category,
                    difficulty=base.difficulty,
                    tags=base.tags,
                ))

        return GenerateFlashcardsResponse(cards=items)

    return router


