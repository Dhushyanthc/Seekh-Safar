"""Prompts 01 and 03: the user's words → one dish / the nearest path. Code checks every answer, and the
keyword matcher (the same one the offline frontend uses) is the fallback when no model answers."""

import re

from app.ai.router import LLMRouter
from app.ai.validate import clean_dish_mapping, clean_idea_mapping, numbers_in

# ---------- keyword fallback (port of frontend/src/flow/matchers.ts) ----------
DISH_WORDS = [
    ("biryani", r"biry?ani|pulao|pulav|बिरयानी|rajma|chawal|khichdi|chole|thali|tiffin|dal makhani"),
    ("snacks", r"samos|samosa|snack|kachori|pakod|pakor|momo|vada pav|chaat|bhel|समोस"),
    ("mithai", r"mithai|ladoo|laddu|laddoo|barfi|halwa|jalebi|rasgull|gulab jamun|sweet|peda|मिठाई|लड्डू"),
    ("dosa", r"dosa|dosai|idli|uttapam|vada|appam|sambar|upma|डोसा|इडली"),
]
IDEA_WORDS = {
    "p1": [
        ("B", r"zomato|swiggy|app pe|seedha|bahut saar|zyada bana"),
        ("C", r"machine|bartan|oven|fryer|bhatti|tawa|grinder|setup|dukaan|khareed"),
        ("A", r"review|sample|chakh|padosi|society|office|thod|chhota|kam se"),
    ],
    "p3": [
        ("B", r"jod|kharch|commission|packing|hisaab|gin"),
        ("C", r"sasta|kam kar|ghata|discount|daam kam|price kam"),
        ("A", r"bach|munafa|orders?"),
    ],
}
NUM_WORDS = {"dedh sau": 150, "do sau": 200, "pachaas": 50, "pachas": 50, "chalees": 40, "pandrah": 15}
NUM_WORDS |= {"tees": 30, "bees": 20, "das": 10, "sau": 100}


def _norm(t: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"[“”\"'.,!?]", " ", t.lower())).strip()


def keyword_dish(text: str) -> str | None:
    t = _norm(text)
    return next((i for i, rx in DISH_WORDS if re.search(rx, t)), None)


def extract_quantity(text: str) -> tuple[int | None, str | None]:
    t = re.sub(r"₹\s?\d[\d,]*", " ", text)
    if (m := re.search(r"(\d+)\s*(?:[–-]|se|to)\s*(\d+)", t, re.I)) and int(m[2]) > int(m[1]):
        a, b = int(m[1]), int(m[2])
        return int((a + b) / 2 + 0.5), f"{a}–{b}"
    if m := re.search(r"\d+", t):
        return int(m[0]), m[0]
    low = _norm(t)
    for w, v in NUM_WORDS.items():
        if re.search(rf"\b{w}\b", low):
            return v, str(v)
    return None, None


def keyword_idea(stop: str, text: str, tried: list[str]) -> dict:
    t = _norm(text)
    hit = next((k for k, rx in IDEA_WORDS.get(stop, []) if re.search(rx, t) and k not in tried), None)
    q, qt = extract_quantity(text) if hit and stop == "p1" else (None, None)
    return {
        "maps_to": hit or "none",
        "confidence": 0.6 if hit else 0.0,
        "user_numbers": {"quantity": q, "quantity_text": qt, "unit": None, "price": None},
        "evidence": "",
        "reason": "keyword fallback",
    }


# ---------- prompt 01 ----------
async def map_dish(router: LLMRouter, text: str, input_mode: str, known: list[dict], timeout_ms: int) -> dict:
    """A checked dish mapping + `provider`. Unclear answers come back with is_food false."""
    payload = {
        "question": "Aap kya achha banate ho?",
        "answer_text": text,
        "input_mode": input_mode,
        "known_dishes": known,
    }
    known_ids = {k["id"] for k in known}
    res = await router.call("dish_mapper", payload, timeout_ms=timeout_ms)
    if res:
        return {**clean_dish_mapping(res.data, known_ids), "provider": res.provider}
    hit = keyword_dish(text)
    return {
        "is_food": bool(hit),
        "dish_name_roman": hit or "",
        "dish_name_hi": "",
        "canonical_id": hit or "",
        "category": "other_food" if hit else "not_food",
        "region": "unknown",
        "matches_known": hit if hit in known_ids else None,
        "confidence": 0.6 if hit else 0.0,
        "note": "keyword fallback",
        "provider": "offline",
    }


# ---------- prompt 03 ----------
STOP_RULE = {"p1": "0:35 chhota shuru karo", "p3": "1:42 asli kharcha jodo"}


def _paths(profile: dict, stop: str) -> dict[str, str]:
    if stop == "p1":
        return {k: o[0] for k, o in zip("ABC", profile["o1"], strict=False)}
    return {
        "A": f"₹{profile['P'] - profile['S']} bach raha hai — aur orders lao",
        "B": "Pehle saare kharche jodo, phir price tay karo",
        "C": f"₹{profile['Pc']} kar do, zyada bikega",
    }


async def map_idea(
    router: LLMRouter, profile: dict, stop: str, tried: list[str], text: str, input_mode: str, timeout_ms: int
) -> dict:
    payload = {
        "stop": stop,
        "rule": STOP_RULE[stop],
        "dish": {"name": profile["name"], "p1_unit": profile["p1_unit"][0]},
        "paths": _paths(profile, stop),
        "already_tried": tried,
        "idea_text": text,
        "input_mode": input_mode,
    }
    res = await router.call("idea_mapper", payload, timeout_ms=timeout_ms)
    if res:
        out = clean_idea_mapping(res.data, text, tried)
        provider = res.provider
    else:
        out, provider = keyword_idea(stop, text, tried), "offline"
    if stop != "p1":  # Padaav 3 ideas only choose the path; money stays from the profile
        out["user_numbers"] = {**out["user_numbers"], "quantity": None, "quantity_text": None}
    q = out["user_numbers"]["quantity"]
    if q is not None and not numbers_in(text) and not out["user_numbers"]["quantity_text"]:
        out["user_numbers"]["quantity"] = None
    return {**out, "provider": provider}
