"""Session notebooks: one JSON file per session under data/runtime/notebooks/."""

import re
import secrets
import threading
import time
from collections.abc import Callable
from pathlib import Path

from app.settings import Settings
from app.store.files import read_json, write_json

ID = re.compile(r"^s_[0-9a-f]{10}$")
MAX_EVENTS = 200
EVENT_KEYS = {
    "t", "step", "rule", "choice", "said", "ai_mapped_to", "user_numbers", "via", "path", "status",
    "clip_watched", "rewind", "ended_here", "understood", "tile", "region", "story", "provider",
}  # fmt: skip
STEPS = {"dish", "p1", "p3", "finish"}


def clean_event(e: object) -> dict | None:
    """Keep known keys with short scalar values; drop anything else (the client is not trusted)."""
    if not isinstance(e, dict) or e.get("step") not in STEPS or not isinstance(e.get("t"), str):
        return None
    out: dict = {}
    for k, v in e.items():
        if k not in EVENT_KEYS:
            continue
        if isinstance(v, bool) or (isinstance(v, int | float) and not isinstance(v, bool)):
            out[k] = v
        elif isinstance(v, str):
            out[k] = v[:300]
    return out


class Sessions:
    def __init__(self, s: Settings):
        self.dir = s.data_path / "runtime" / "notebooks"
        # every read-modify-write of a notebook holds this (routes run on threads and on the event loop)
        self.lock = threading.RLock()

    def _file(self, sid: str) -> Path | None:
        return self.dir / f"{sid}.json" if ID.match(sid) else None

    def create(self, video_id: str, tiles: list[str]) -> str:
        sid = "s_" + secrets.token_hex(5)
        write_json(
            self._file(sid),
            {
                "session": sid,
                "events": [],
                "_meta": {"video_id": video_id, "tiles": tiles, "created": time.time()},
            },
        )
        return sid

    def get(self, sid: str) -> dict | None:
        f = self._file(sid)
        return read_json(f) if f else None

    def update(self, sid: str, fn: Callable[[dict], None]) -> dict | None:
        """Read, change and write one notebook under the lock. Returns the saved record."""
        with self.lock:
            rec = self.get(sid)
            if rec is None:
                return None
            fn(rec)
            write_json(self._file(sid), rec)
            return rec

    def append(self, sid: str, events: list) -> list[dict] | None:
        """The cleaned events that were added (None: unknown session; finished sessions take none)."""
        clean = [c for e in events if (c := clean_event(e))]
        added: list[dict] = []

        def add(rec: dict) -> None:
            if rec["_meta"].get("finished"):
                return
            room = MAX_EVENTS - len(rec["events"])
            added.extend(clean[: max(room, 0)])
            rec["events"] += added

        return added if self.update(sid, add) is not None else None

    def finished(self, video_id: str, since: float) -> list[dict]:
        """Finished notebooks of a video, newest window only."""
        out = []
        for f in sorted(self.dir.glob("s_*.json")) if self.dir.exists() else []:
            rec = read_json(f)
            meta = (rec or {}).get("_meta", {})
            if meta.get("video_id") == video_id and meta.get("finished") and meta.get("created", 0) >= since:
                out.append(rec)
        return out
