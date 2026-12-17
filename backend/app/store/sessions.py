"""Session notebooks: one JSON file per session under data/runtime/notebooks/."""

import re
import secrets
import time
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

    def append(self, sid: str, events: list) -> int | None:
        rec = self.get(sid)
        if rec is None:
            return None
        clean = [c for e in events if (c := clean_event(e))]
        rec["events"] = (rec["events"] + clean)[:MAX_EVENTS]
        write_json(self._file(sid), rec)
        return len(clean)

    def save(self, sid: str, rec: dict) -> None:
        write_json(self._file(sid), rec)

    def finished(self, video_id: str, since: float) -> list[dict]:
        """Finished notebooks of a video, newest window only."""
        out = []
        for f in sorted(self.dir.glob("s_*.json")) if self.dir.exists() else []:
            rec = read_json(f)
            meta = (rec or {}).get("_meta", {})
            if meta.get("video_id") == video_id and meta.get("finished") and meta.get("created", 0) >= since:
                out.append(rec)
        return out
