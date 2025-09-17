from typing import Any, Dict, Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from langchain_core.messages import HumanMessage
from langgraph.graph.state import CompiledStateGraph

from open_deep_research.deep_researcher import deep_researcher


class DeepResearchRequest(BaseModel):
    query: str = Field(..., description="Primary research topic or question")
    allow_clarification: Optional[bool] = Field(default=True)
    max_concurrent_research_units: Optional[int] = Field(default=5, ge=1, le=20)
    max_researcher_iterations: Optional[int] = Field(default=6, ge=1, le=10)


class DeepResearchResponse(BaseModel):
    research_brief: Optional[str] = None
    final_report: Optional[str] = None
    notes: Optional[list[str]] = None
    clarification: Optional[str] = None


def build_deep_research_router(graph: CompiledStateGraph | None = None) -> APIRouter:
    router = APIRouter(prefix="/research", tags=["deep_research"])
    compiled = graph or deep_researcher

    @router.post("/deep", response_model=DeepResearchResponse)
    async def deep(req: DeepResearchRequest):
        try:
            # Build runtime configuration for the graph (overrides env defaults)
            config = {
                "configurable": {
                    "allow_clarification": req.allow_clarification,
                    "max_concurrent_research_units": req.max_concurrent_research_units,
                    "max_researcher_iterations": req.max_researcher_iterations,
                }
            }

            state_in: Dict[str, Any] = {
                "messages": [HumanMessage(content=req.query)],
            }

            result: Dict[str, Any] = await compiled.ainvoke(state_in, config)

            # Extract a clarifying question if the graph ended early
            clarification_text: Optional[str] = None
            try:
                messages = result.get("messages") or []
                if isinstance(messages, list) and len(messages) > 0:
                    last_msg = messages[-1]
                    content = getattr(last_msg, "content", None)
                    if content:
                        clarification_text = str(content)
            except Exception:
                clarification_text = None

            return DeepResearchResponse(
                research_brief=result.get("research_brief"),
                final_report=result.get("final_report"),
                notes=result.get("notes"),
                clarification=clarification_text,
            )
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))

    return router



