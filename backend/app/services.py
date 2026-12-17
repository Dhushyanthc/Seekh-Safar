"""Shared state for the routes: one router, one cache, one store. Tests swap it via dependency override."""

import asyncio
import logging
import time
from collections import defaultdict, deque
from functools import lru_cache

from fastapi import HTTPException, Request

from app.ai.profile_writer import write_profile
from app.ai.report_writer import write_report
from app.ai.router import LLMRouter
from app.settings import Settings, get_settings
from app.store.counts import Counts
from app.store.files import read_json, write_json
from app.store.sessions import Sessions
from app.story.aggregate import report_input
from app.story.cache import StoryCache
from app.voice.sarvam import Sarvam

log = logging.getLogger("services")
WINDOW_S = 7 * 24 * 3600


class Services:
    def __init__(self, s: Settings, router: LLMRouter | None = None, sarvam: Sarvam | None = None):
        self.s = s
        self.router = router or LLMRouter(s)
        self.sarvam = sarvam or Sarvam(s)
        self.cache = StoryCache(s)
        self.counts = Counts(s)
        self.sessions = Sessions(s)
        self.contract = read_json(s.data_path / "seed" / "video" / "rule_contract.json")
        self.seed = {i: self.cache.get(i)[0] for i in ("biryani", "snacks", "mithai", "dosa")}
        self.generating: dict[str, asyncio.Task] = {}
        self.reporting: asyncio.Task | None = None
        self._queued: asyncio.Task | None = None
        self._hits: dict[str, deque] = defaultdict(deque)

    def tiles(self) -> tuple[list[str], str]:
        return self.counts.tiles(self.cache.ids())

    def start_profile(self, mapping: dict) -> None:
        """Write a new dish's profile in the background; the next request (or user) gets it from the cache."""
        dish_id = mapping["canonical_id"]
        if dish_id in self.generating or self.cache.has(dish_id) or not self.router.available:
            return

        async def run() -> None:
            try:
                res = await write_profile(self.router, self.contract, mapping, self.seed)
            except Exception:
                log.exception("profile writer crashed for %s", dish_id)
                res = None
            try:
                if res:
                    self.cache.put(res[0])
                    log.info("profile cached: %s (%s)", dish_id, res[1])
                else:
                    log.warning("profile for %s failed every check; category story is used", dish_id)
            finally:
                self.generating.pop(dish_id, None)

        self.generating[dish_id] = asyncio.create_task(run())

    @property
    def report_file(self):
        return self.s.data_path / "runtime" / "reports" / f"{self.s.video_id}.json"

    async def rebuild_report(self) -> dict:
        """Code aggregates the last 7 days of notebooks; the AI words it; code checks the words."""
        nbs = self.sessions.finished(self.s.video_id, since=time.time() - WINDOW_S)
        inp = report_input(nbs, self.contract, self.cache, "last 7 days")
        report, provider, dropped = await write_report(self.router, inp)
        saved = {
            "video_id": self.s.video_id,
            "updated": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            "input": inp,
            "report": report,
            "provider": provider,
            "dropped_sentences": len(dropped),
        }
        write_json(self.report_file, saved)
        return saved

    def start_report(self) -> asyncio.Task:
        """One rebuild at a time, and at most one queued behind it: finishes during a rebuild share it."""
        if self._queued:
            return self._queued
        prev = self.reporting

        async def run() -> dict:
            if prev and not prev.done():
                await asyncio.gather(prev, return_exceptions=True)
            self._queued = None
            return await self.rebuild_report()

        self.reporting = self._queued = asyncio.create_task(run())
        return self.reporting

    def rate_limit(self, request: Request, bucket: str = "ai", per_min: int | None = None) -> None:
        """A simple per-IP sliding window (one minute) per bucket of routes."""
        ip = request.client.host if request.client else "?"
        now = time.monotonic()
        q = self._hits[f"{bucket}:{ip}"]
        while q and now - q[0] > 60:
            q.popleft()
        if len(q) >= (per_min or self.s.rate_limit_per_min):
            raise HTTPException(429, "Thoda ruk ke phir koshish karo.")
        q.append(now)


@lru_cache
def _services() -> Services:
    return Services(get_settings())


def get_services() -> Services:
    return _services()
