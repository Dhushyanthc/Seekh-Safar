"""Dish profiles: the 4 approved seed profiles, then AI-written profiles cached under data/runtime/cache/."""

from pathlib import Path

from app.settings import Settings
from app.store.files import read_json, write_json

# How people say the seed dishes (prompt 01's known_dishes).
SEED_NAMES = {
    "biryani": ["biryani", "बिरयानी"],
    "snacks": ["samosa", "samose", "pakode", "snacks"],
    "mithai": ["mithai", "ladoo", "barfi", "मिठाई"],
    "dosa": ["dosa", "डोसा"],
}
TILE_LABEL = {"snacks": "Snacks"}


class StoryCache:
    def __init__(self, s: Settings):
        self.video_id, self.version = s.video_id, s.video_version
        self.seed_dir = s.data_path / "seed" / "profiles"
        self.cache_dir = s.data_path / "runtime" / "cache" / f"{s.video_id}@v{s.video_version}"

    def key(self, dish_id: str) -> str:
        return f"{self.video_id}@v{self.version}/{dish_id}"

    def _file(self, folder: Path, dish_id: str) -> Path | None:
        f = folder / f"{dish_id}.json"
        # ids are slugs; refuse anything that would leave the folder
        return f if f.resolve().parent == folder.resolve() else None

    def get(self, dish_id: str) -> tuple[dict, str] | None:
        """(profile, "seed" | "cache") or None."""
        for folder, source in ((self.seed_dir, "seed"), (self.cache_dir, "cache")):
            f = self._file(folder, dish_id)
            if f and (p := read_json(f)):
                return p, source
        return None

    def has(self, dish_id: str) -> bool:
        return self.get(dish_id) is not None

    def put(self, profile: dict) -> None:
        f = self._file(self.cache_dir, profile["id"])
        if f:
            write_json(f, profile)

    def ids(self) -> list[str]:
        seed = sorted(p.stem for p in self.seed_dir.glob("*.json"))
        cached = sorted(p.stem for p in self.cache_dir.glob("*.json")) if self.cache_dir.exists() else []
        return seed + [c for c in cached if c not in seed]

    def known_dishes(self) -> list[dict]:
        out = []
        for i in self.ids():
            hit = self.get(i)
            if not hit:
                continue
            p = hit[0]
            names = SEED_NAMES.get(i) or [p["name"].lower(), p["hi"]]
            out.append({"id": i, "names": names})
        return out

    def label(self, dish_id: str) -> str:
        hit = self.get(dish_id)
        return TILE_LABEL.get(dish_id) or (hit[0]["name"] if hit else dish_id)
