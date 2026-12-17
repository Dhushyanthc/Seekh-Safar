"""The AI notebook for one session, built by code from its events (same shape as reference/examples)."""

from app.story.cache import StoryCache

ASKED = "Aap kya achha banate ho?"
NOTEBOOK_LABEL = {
    "idle": "abhi nahi",
    "shown": "road pe dikhaya",
    "checking": "faisla baaki",
    "solid": "samajh aaya",
    "misread": "galat raasta",
    "fixed": "theek ho gaya",
    "shaky": "kachcha",
}
RULE_KEYS = {
    "0:35 chhota shuru": "p1",
    "1:05 signature dish": "p2",
    "1:42 asli kharcha": "p3",
    "2:10 apna channel": "p4",
}


def dish_of(event: dict, cache: StoryCache) -> str | None:
    """The dish id of a `dish` event: the AI mapping, or the tapped tile's label."""
    if event.get("ai_mapped_to"):
        return str(event["ai_mapped_to"])
    tile = event.get("tile")
    return next((i for i in cache.ids() if cache.label(i) == tile), None) if tile else None


def first_choice(events: list[dict], stop: str) -> str | None:
    """The first path picked at a decision ("A · …"), by tap or by an idea."""
    for e in events:
        if e.get("step") == stop and (e.get("choice") or e.get("ai_mapped_to")):
            return str(e.get("choice") or e.get("ai_mapped_to"))
    return None


def _status(events: list[dict], stop: str, kind: str) -> str:
    steps = [e for e in events if e.get("step") == stop]
    if kind == "info":
        nxt = {"p2": ("p3", "finish"), "p4": ("finish",)}[stop]
        reached = any(e.get("step") in nxt for e in events)
        return "shown" if reached else "idle"
    st = [e["status"] for e in steps if e.get("status")]
    if st:
        return st[-1]
    return "checking" if first_choice(events, stop) else "idle"


def build_notebook(session_id: str, events: list[dict], cache: StoryCache, tiles: list[str]) -> dict:
    dish_ev = next((e for e in events if e.get("step") == "dish"), None)
    tiles_line = " · ".join(cache.label(t) for t in tiles) + " (top 3) + Kuch aur"
    personalise: dict | str = "jawab ka intezaar"
    if dish_ev and (dish := dish_of(dish_ev, cache)):
        hit = cache.get(dish)
        personalise = {
            "asked": ASKED,
            "tiles": tiles_line,
            "answer": f"tile: {dish_ev['tile']}" if dish_ev.get("tile") else str(dish_ev.get("said", "")),
            "ai_mapped_to": dish,
            "region": str(dish_ev.get("region") or (hit[0]["region"] if hit else "")),
            "story_key": cache.key(dish),
            "story": str(dish_ev.get("story", "")),
        }
    rules = {
        k: NOTEBOOK_LABEL[_status(events, stop, "info" if stop in ("p2", "p4") else "decision")]
        for k, stop in RULE_KEYS.items()
    }
    return {
        "session": session_id,
        "video": f"{cache.video_id}@v{cache.version} · Aman",
        "personalise": personalise,
        "events": events,
        "rules": rules,
    }
