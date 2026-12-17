"""Tile counts per video (brief §4.5).

Every tile tap and every mapped "Kuch aur" dish is counted per day in data/runtime/counts.json, which starts
from data/seed/counts.json (sample). The tiles are the top 3 dishes with a story by count over the last
7 days; they are recomputed at most once a week and only when the window holds at least 50 answers.
"""

import threading
from datetime import UTC, date, datetime, timedelta

from app.settings import Settings
from app.store.files import read_json, write_json

WINDOW_DAYS = 7
MIN_ANSWERS = 50


def _today() -> date:
    return datetime.now(UTC).date()


class Counts:
    def __init__(self, s: Settings, today=_today):
        self.file = s.data_path / "runtime" / "counts.json"
        self.seed = s.data_path / "seed" / "counts.json"
        self.today = today
        self.lock = threading.RLock()

    def _load(self) -> dict:
        data = read_json(self.file)
        if data:
            return data
        seed = read_json(self.seed, {}).get("counts", {})
        return {"days": {self.today().isoformat(): dict(seed)}, "tiles": None, "computed_on": None}

    def add(self, dish_id: str) -> None:
        with self.lock:
            self._add(dish_id)

    def _add(self, dish_id: str) -> None:
        data = self._load()
        day = data["days"].setdefault(self.today().isoformat(), {})
        day[dish_id] = day.get(dish_id, 0) + 1
        write_json(self.file, data)

    def window(self, data: dict) -> dict[str, int]:
        start = self.today() - timedelta(days=WINDOW_DAYS - 1)
        out: dict[str, int] = {}
        for d, counts in data["days"].items():
            if date.fromisoformat(d) >= start:
                for k, n in counts.items():
                    out[k] = out.get(k, 0) + n
        return out

    def tiles(self, available: list[str]) -> tuple[list[str], str]:
        """(top-3 tile ids, most-told dish). Recomputed weekly and only with enough answers."""
        with self.lock:
            return self._tiles(available)

    def _tiles(self, available: list[str]) -> tuple[list[str], str]:
        data = self._load()
        last = data.get("computed_on")
        due = not last or (self.today() - date.fromisoformat(last)).days >= WINDOW_DAYS
        if data.get("tiles") and not due:
            return data["tiles"], data["most_told"]
        counts = self.window(data)
        if data.get("tiles") and sum(counts.values()) < MIN_ANSWERS:
            return data["tiles"], data["most_told"]
        ranked = sorted((k for k in counts if k in available), key=lambda k: -counts[k])
        tiles = ranked[:3] or available[:3]
        data.update(tiles=tiles, most_told=tiles[0], computed_on=self.today().isoformat())
        write_json(self.file, data)
        return tiles, tiles[0]
