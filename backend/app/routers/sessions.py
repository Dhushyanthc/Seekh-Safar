"""Session notebooks, tile counts and the creator report."""

import asyncio
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException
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
def create_session(body: SessionIn, svc: Svc) -> dict:
    if body.video_id != svc.s.video_id:
        raise HTTPException(404, "unknown video")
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
    before = len(rec["events"])
    if svc.sessions.append(sid, body.events) is None:
        raise HTTPException(404, "unknown session")
    # count every tile tap and every mapped "Kuch aur" dish (not the most-told fallback)
    had_dish = any(e.get("step") == "dish" for e in rec["events"])
    for e in svc.sessions.get(sid)["events"][before:]:
        if e["step"] == "dish" and not had_dish and not str(e.get("story", "")).startswith(FALLBACK_SRC):
            if dish := dish_of(e, svc.cache):
                svc.counts.add(dish)
            had_dish = True
    return {"ok": True}


@router.post("/sessions/{sid}/finish")
async def finish(sid: str, svc: Svc) -> dict:
    rec = svc.sessions.get(sid)
    if rec is None:
        raise HTTPException(404, "unknown session")
    meta = rec["_meta"]
    if not meta.get("finished"):
        nb = build_notebook(sid, rec["events"], svc.cache, meta.get("tiles", []))
        nb["creator_report"] = f"saved → reports/{svc.s.video_id}.json"
        rec.update(nb)
        meta["finished"] = True
        svc.sessions.save(sid, rec)
    task = svc.start_report()
    try:
        report = await asyncio.wait_for(asyncio.shield(task), REPORT_WAIT_S)
        pending = False
    except TimeoutError:
        report = read_json(svc.report_file)
        pending = True
    notebook = {k: v for k, v in rec.items() if k != "_meta"}
    return {"notebook": notebook, "report": report, "pending": pending}


@router.get("/reports/{video_id}")
def get_report(video_id: str, svc: Svc) -> dict:
    saved = read_json(svc.report_file) if video_id == svc.s.video_id else None
    if not saved:
        raise HTTPException(404, "no report yet")
    return saved
