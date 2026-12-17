"""Tiles, dish mapping, stories and idea mapping. The client sends ids and the user's words only."""

import asyncio
import contextlib
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Path, Request
from pydantic import BaseModel, Field

from app.ai.mappers import map_dish, map_idea
from app.services import Services, get_services

router = APIRouter(prefix="/api")
Svc = Annotated[Services, Depends(get_services)]
DishId = Annotated[str, Field(pattern=r"^[a-z0-9-]{1,48}$")]
STORY_WAIT_S = 2.5  # users never wait longer for a new story; it is still cached for the next person
REGION = {
    "north": "North India",
    "south": "South India",
    "east": "East India",
    "west": "West India",
    "pan_india": "Pan India",
}


def _video(svc: Services, video_id: str) -> None:
    if video_id != svc.s.video_id:
        raise HTTPException(404, "unknown video")


@router.get("/videos/{video_id}/tiles")
def tiles(video_id: str, svc: Svc) -> dict:
    _video(svc, video_id)
    ids, most = svc.tiles()
    return {"tiles": [{"id": i, "label": svc.cache.label(i)} for i in ids], "most_told": most}


class DishIn(BaseModel):
    video_id: str
    text: str = Field(min_length=1, max_length=300)
    input_mode: Literal["voice", "typed"] = "voice"


@router.post("/dishes/map")
async def dishes_map(body: DishIn, request: Request, svc: Svc) -> dict:
    _video(svc, body.video_id)
    svc.rate_limit(request)
    m = await map_dish(
        svc.router, body.text, body.input_mode, svc.cache.known_dishes(), svc.s.mapper_timeout_ms
    )
    dish_id = (m["matches_known"] or m["canonical_id"]) if m["is_food"] else None
    cached = bool(dish_id and svc.cache.has(dish_id))
    if dish_id and not cached:
        svc.start_profile(m)
    hit = svc.cache.get(dish_id) if cached else None
    return {
        **m,
        "dish_id": dish_id,
        "name": hit[0]["name"] if hit else m["dish_name_roman"],
        "region_label": hit[0]["region"] if hit else REGION.get(m["region"], ""),
        "story_key": svc.cache.key(dish_id) if dish_id else None,
        "cached": cached,
    }


@router.get("/stories/{video_id}/{dish_id}")
async def story(video_id: str, dish_id: Annotated[str, Path(pattern=r"^[a-z0-9-]{1,48}$")], svc: Svc) -> dict:
    _video(svc, video_id)
    hit = svc.cache.get(dish_id)
    source = None
    if not hit and (task := svc.generating.get(dish_id)):
        with contextlib.suppress(TimeoutError):
            await asyncio.wait_for(asyncio.shield(task), STORY_WAIT_S)
        hit = svc.cache.get(dish_id)
        source = "generated"
    if not hit:
        raise HTTPException(404, "no story yet; use the category story")
    return {"profile": hit[0], "source": source or hit[1]}


class IdeaIn(BaseModel):
    video_id: str
    dish_id: DishId
    stop: Literal["p1", "p3"]
    tried: list[Literal["A", "B", "C"]] = Field(default_factory=list, max_length=3)
    text: str = Field(min_length=1, max_length=300)
    input_mode: Literal["voice", "typed"] = "voice"


@router.post("/ideas/map")
async def ideas_map(body: IdeaIn, request: Request, svc: Svc) -> dict:
    _video(svc, body.video_id)
    svc.rate_limit(request)
    hit = svc.cache.get(body.dish_id)
    if not hit:
        raise HTTPException(404, "unknown dish")
    return await map_idea(
        svc.router, hit[0], body.stop, list(body.tried), body.text, body.input_mode, svc.s.mapper_timeout_ms
    )
