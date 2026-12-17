"""Creator report numbers, computed by code over all finished notebooks of a video (prompt 04's input)."""

from collections import Counter

from app.story.cache import StoryCache
from app.story.money import jsround
from app.story.notebook import dish_of, first_choice


def _pct(n: int, d: int) -> int:
    return jsround(100 * n / d) if d else 0


def report_input(notebooks: list[dict], contract: dict, cache: StoryCache, window: str) -> dict:
    sessions = len(notebooks)
    rules = []
    for r in contract["rules"]:
        if r["kind"] != "decision":
            continue
        stop = r["story_stop"]
        wrong = {k for k, p in r["paths"].items() if p["lesson"] == "wrong"}
        reached = missed = watched = fixed = 0
        wrong_texts: Counter[str] = Counter()
        for nb in notebooks:
            ev = nb["events"]
            first = first_choice(ev, stop)
            if not first:
                continue
            reached += 1
            if first[:1] not in wrong:
                continue
            missed += 1
            wrong_texts[first.split(" · ", 1)[-1]] += 1
            if any(e.get("step") == stop and e.get("clip_watched") for e in ev):
                watched += 1
                fixed += any(e.get("step") == stop and e.get("status") == "fixed" for e in ev)
        if not reached:
            continue
        row: dict = {
            "id": r["id"],
            "clip_label": r["clip_label"],
            "label": r["label"],
            "missed_pct": _pct(missed, reached),
        }
        if watched:
            row["fixed_after_clip_pct"] = _pct(fixed, watched)
        if wrong_texts:
            text, n = wrong_texts.most_common(1)[0]
            row["top_wrong_choice"] = {"text": text, "share_pct": _pct(n, missed)}
        rules.append(row)
    rules.sort(key=lambda x: -x["missed_pct"])

    dishes: Counter[str] = Counter()
    regions: Counter[str] = Counter()
    for nb in notebooks:
        p = nb.get("personalise")
        if isinstance(p, dict):
            dishes[cache.label(p["ai_mapped_to"]) if cache.has(p["ai_mapped_to"]) else p["ai_mapped_to"]] += 1
            if p.get("region"):
                regions[p["region"]] += 1
        else:
            d = next((e for e in nb["events"] if e.get("step") == "dish"), None)
            if d and (i := dish_of(d, cache)):
                dishes[cache.label(i)] += 1
    return {
        "video": {"id": contract["video_id"], "version": contract["version"], "title": contract["title"]},
        "window": window,
        "sessions": sessions,
        "rules": rules,
        "dishes": [{"name": k, "pct": _pct(n, sessions)} for k, n in dishes.most_common(5)],
        "regions": [{"name": k, "pct": _pct(n, sessions)} for k, n in regions.most_common(3)],
    }
