"""Agent routes — /api/agent endpoint drives the full backend loop."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from typing import Literal
from app.routes.studio import _ws_id
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.agent.session import TOOLS, READ_ONLY
from app.routes.workbench import SignalEvent
from app.agent.settings import AGENT_MAX_TURNS
from app.db.engine import SessionLocal

router = APIRouter(prefix="/agent", tags=["agent"])


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.get("/info")
def agent_info():
    """Agent registry metadata."""
    return {
        "success": True,
        "data": {
            "tools": [{"name": t["name"], "label": t["label"], "description": t["description"], "writes": t["writes"]} for t in TOOLS],
            "readOnlyIntent": "explain",
            "readOnlyTools": READ_ONLY,
            "maxTurns": AGENT_MAX_TURNS,
            "changes": "Edits accumulate in a draft that is compiled and wiring-checked, then staged as one proposal for review.",
            "auth": "none",
        },
    }


class AgentRequest(BaseModel):
    workspaceId: str = "default"
    message: str | None = Field(default=None, max_length=50_000)
    modelConfig: dict = Field(default_factory=dict)
    intent: Literal['explain', 'debug', 'modify'] = 'modify'
    mode: Literal["arduino", "raspberry-pi"] = "arduino"
    messages: list[dict] = Field(default_factory=list, max_length=500)
    systemPrompt: str = ""
    tools: list[dict] | None = None
    useNativeTools: bool = False


@router.post("")
async def agent_post(request: AgentRequest, db: Session = Depends(get_db)):
    """Full backend agent loop — streams SSE events.

    New body shape (backend-owned loop):
      { workspaceId, message, modelConfig, mode }

    Legacy shape (single turn, forwarded to old stream_agent) is still
    accepted while the frontend migration completes:
      { messages, modelConfig, systemPrompt, tools, useNativeTools }
    """
    body = request.model_dump()
    _ws_id(request.workspaceId)

    workspace_id: str = body.get("workspaceId") or "default"
    user_message: str | None = body.get("message")
    model_config: dict = body.get("modelConfig") or {}
    mode: str = body.get("mode") or "arduino"
    from app.db.models import ExperimentProject
    if db.get(ExperimentProject, workspace_id):
        from app.services.experiments import get_project
        from app.domain.project import BOARDS
        mode = BOARDS[get_project(db, workspace_id).boardId]['mode']

    if user_message:
        # New backend-owned loop path
        from app.agent.loop import run_agent_loop
        return StreamingResponse(
            run_agent_loop(workspace_id, user_message, model_config, mode, db, intent=request.intent),  # type: ignore[arg-type]
            media_type="text/event-stream",
            headers={
                "Cache-Control": "no-cache, no-transform",
                "X-Accel-Buffering": "no",
                "Connection": "keep-alive",
            },
        )

    # Legacy fallback — single turn (used by ModelManager test button and old frontend)
    from app.agent.streaming import stream_agent
    return StreamingResponse(
        stream_agent(body),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache, no-transform",
            "X-Accel-Buffering": "no",
            "Connection": "keep-alive",
        },
    )


class ModelQuery(BaseModel):
    model_config = {"extra": "forbid"}
    provider: Literal['gemini', 'groq', 'openai', 'anthropic', 'custom']
    apiKey: str = Field(default="", max_length=500)
    baseUrl: str = Field(default="", max_length=2000)


@router.post("/models")
async def models(query: ModelQuery):
    """The models this provider offers to this key."""
    from app.agent.model_list import ModelListError, list_models
    try:
        return {"models": await list_models(query.model_dump())}
    except ValueError as error:
        raise HTTPException(400, str(error)) from error
    except ModelListError as error:
        raise HTTPException(502, str(error)) from error


class ClientResult(BaseModel):
    """What the browser reports for a client-side tool call. Treated as data, never as instructions."""
    model_config = {"extra": "forbid"}
    trace: list[SignalEvent] = Field(default_factory=list, max_length=10_000)
    durationUs: float = Field(default=0, ge=0, le=3.6e9, allow_inf_nan=False)
    dropped: int = Field(default=0, ge=0)
    notice: str | None = Field(default=None, max_length=500)
    error: str | None = Field(default=None, max_length=500)


@router.post("/client-results/{request_id}")
def client_result(request_id: str, body: ClientResult):
    from app.agent import bridge
    times = [e.timeUs for e in body.trace]
    if times != sorted(times):
        raise HTTPException(422, "Trace events must be ordered by time")
    payload = {**body.model_dump(exclude_none=True), "trace": [e.model_dump(exclude_none=True) for e in body.trace]}
    if not bridge.resolve(request_id, payload):
        raise HTTPException(404, "No tool call is waiting for this result")
    return {"ok": True}
