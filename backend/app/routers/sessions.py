"""Session notebooks, tile counts and the creator report."""

import asyncio
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field

from app.services import Services, get_services
from app.store.files import read_json
from app.story.notebook import build_notebook, dish_of

router = APIRouter(prefix="/api")
Svc = Annotated[Services, Depends(get_services)]
REPORT_WAIT_S = 8.0  # a slower report is still saved; GET /api/reports/{video_id} returns it
FALLBACK_SRC = "fallback"


class SessionIn(BaseModel):
    video_id: str


@router.post("/sessions")
def create_session(body: SessionIn, request: Request, svc: Svc) -> dict:
    if body.video_id != svc.s.video_id:
        raise HTTPException(404, "unknown video")
    svc.rate_limit(request, "sessions")
    tiles, _ = svc.tiles()
    return {"session_id": svc.sessions.create(body.video_id, tiles)}


class EventsIn(BaseModel):
    events: list[Any] = Field(max_length=50)


@router.post("/sessions/{sid}/events")
def add_events(sid: str, body: EventsIn, svc: Svc) -> dict:
    rec = svc.sessions.get(sid)
    if rec is None:
        raise HTTPException(404, "unknown session")
    if rec["_meta"].get("finished"):
        raise HTTPException(409, "session finished")
    had_dish = any(e.get("step") == "dish" for e in rec["events"])
    added = svc.sessions.append(sid, body.events)
    if added is None:
        raise HTTPException(404, "unknown session")
    # count every tile tap and every mapped "Kuch aur" dish with a story (not the most-told fallback)
    for e in added:
        if e["step"] == "dish" and not had_dish and not str(e.get("story", "")).startswith(FALLBACK_SRC):
            dish = dish_of(e, svc.cache)
            if dish and svc.cache.has(dish):
                svc.counts.add(dish)
            had_dish = True
    return {"ok": True}


@router.post("/sessions/{sid}/finish")
async def finish(sid: str, request: Request, svc: Svc) -> dict:
    svc.rate_limit(request, "sessions")
    just_finished = False

    def close(rec: dict) -> None:
        nonlocal just_finished
        meta = rec["_meta"]
        if meta.get("finished"):
            return
        nb = build_notebook(sid, rec["events"], svc.cache, meta.get("tiles", []))
        nb["creator_report"] = f"saved → reports/{svc.s.video_id}.json"
        rec.update(nb)
        meta["finished"] = just_finished = True

    rec = svc.sessions.update(sid, close)
    if rec is None:
        raise HTTPException(404, "unknown session")
    notebook = {k: v for k, v in rec.items() if k != "_meta"}
    if not just_finished:  # finishing twice never rebuilds the report again
        return {"notebook": notebook, "report": read_json(svc.report_file), "pending": False}
    task = svc.start_report()
    try:
        report = await asyncio.wait_for(asyncio.shield(task), REPORT_WAIT_S)
        pending = False
    except TimeoutError:
        report = read_json(svc.report_file)
        pending = True
    return {"notebook": notebook, "report": report, "pending": pending}


@router.get("/reports/{video_id}")
def get_report(video_id: str, svc: Svc) -> dict:
    saved = read_json(svc.report_file) if video_id == svc.s.video_id else None
    if not saved:
        raise HTTPException(404, "no report yet")
    return saved
