"""Code checks on every model output (after the schema): the model maps words, code decides what is true."""

import contextlib
import json
import re
from typing import Any

from app.story.money import money, money_problems

BANNED = re.compile(r"\b(galat|wrong|sahi jawab|score|marks)\b", re.I)
DEVANAGARI = re.compile(r"[\u0900-\u097F]")
NUM = re.compile(r"\d[\d,]*(?:\.\d+)?")
SLUG = re.compile(r"[^a-z0-9-]+")
MIN_CONFIDENCE = 0.6
MAX_CAPTION = 60


def numbers_in(text: str) -> set[float]:
    out = set()
    for m in NUM.findall(text):
        with contextlib.suppress(ValueError):
            out.add(float(m.replace(",", "")))
    return out


def slug(text: str) -> str:
    return SLUG.sub("-", text.lower()).strip("-")


def _norm(t: str) -> str:
    t = t.lower().replace("—", "-").replace("–", "-")
    t = re.sub(r"[“”\"'`’‘]", "", t)
    return re.sub(r"\s+", " ", t).strip(" .,!?")


# ---------- prompt 01: dish mapping ----------
def clean_dish_mapping(m: dict, known_ids: set[str]) -> dict:
    """Unknown `matches_known` → null; a usable canonical id; unclear answers → is_food false."""
    m = dict(m)
    if m.get("matches_known") not in known_ids:
        m["matches_known"] = None
    m["canonical_id"] = (slug(m.get("canonical_id") or "") or slug(m.get("dish_name_roman") or ""))[:48]
    if not m["is_food"] or m["confidence"] < MIN_CONFIDENCE or not m["canonical_id"]:
        m["is_food"] = False
    return m


# ---------- prompt 03: idea mapping ----------
RANGE = re.compile(r"(\d+)\s*(?:[–-]|se|to)\s*(\d+)", re.I)


NUM_WORDS = {"dedh sau": 150, "do sau": 200, "pachaas": 50, "pachas": 50, "chalees": 40, "pandrah": 15}
NUM_WORDS |= {"tees": 30, "bees": 20, "das": 10, "sau": 100}


def _plain(t: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"[“”\"'.,!?]", " ", t.lower())).strip()


def extract_quantity(text: str) -> tuple[int | None, str | None]:
    t = re.sub(r"₹\s?\d[\d,]*", " ", text)
    if (m := re.search(r"(\d+)\s*(?:[–-]|se|to)\s*(\d+)", t, re.I)) and int(m[2]) > int(m[1]):
        a, b = int(m[1]), int(m[2])
        return int((a + b) / 2 + 0.5), f"{a}–{b}"
    if m := re.search(r"\d+", t):
        return int(m[0]), m[0]
    low = _plain(t)
    for w, v in NUM_WORDS.items():
        if re.search(rf"\b{w}\b", low):
            return v, str(v)
    return None, None


def clean_idea_mapping(m: dict, text: str, tried: list[str]) -> dict:
    """Evidence must be the user's own words; numbers only if they said them; tried paths are not allowed."""
    m = {**m, "user_numbers": dict(m["user_numbers"])}
    nums = m["user_numbers"]
    ok = m["maps_to"] != "none" and m["confidence"] >= MIN_CONFIDENCE and m["maps_to"] not in tried
    ev = _norm(m.get("evidence") or "")
    if ok and (not ev or ev not in _norm(text)):
        ok = False
        m["reason"] = "evidence not in user text → none"
    if not ok:
        m["maps_to"] = "none"
    # quantity: a range keeps its text and its middle; only numbers that appear in the text survive
    said = numbers_in(text)
    qt = nums.get("quantity_text")
    rng = RANGE.search(qt or "")
    if rng and {float(rng[1]), float(rng[2])} <= said and int(rng[2]) > int(rng[1]):
        a, b = int(rng[1]), int(rng[2])
        nums["quantity"], nums["quantity_text"] = round((a + b) / 2 + 1e-9), f"{a}–{b}"
    elif nums.get("quantity") is not None and nums["quantity"] in said:
        nums["quantity_text"] = qt if qt and numbers_in(qt) <= said else str(int(nums["quantity"]))
    elif nums.get("quantity") is not None and qt and not numbers_in(qt):
        # a number word ("dedh sau"): only if code reads the same number from the user's words
        if extract_quantity(text)[0] != nums["quantity"]:
            nums["quantity"], nums["quantity_text"] = None, None
    else:
        nums["quantity"], nums["quantity_text"] = None, None
    q = nums.get("quantity")
    if q is not None and not 1 <= q <= 2000:
        nums["quantity"], nums["quantity_text"] = None, None
    p = nums.get("price")
    if p is not None and not (10 <= p <= 5000 and p in said):
        nums["price"] = None
    return m


# ---------- prompt 02: dish profile ----------
HI_FIELDS = ("hi", "itemHi", "sellsHi", "unitHi", "unitPlHi", "sampleHi", "sigHi", "echoHi")


def _strings(x: Any) -> list[str]:
    if isinstance(x, str):
        return [x]
    if isinstance(x, list):
        return [s for i in x for s in _strings(i)]
    if isinstance(x, dict):
        return [s for i in x.values() for s in _strings(i)]
    return []


def _first_int(s: str) -> int | None:
    n = numbers_in(s)
    return int(min(n)) if n else None


def profile_problems(p: dict) -> list[str]:
    """The checks prompt 02 promises. Empty list = the profile can be cached and shown."""
    out: list[str] = []
    if any(not s.strip() for s in _strings(p)):
        out.append("empty string")
    hi = [p[k] for k in HI_FIELDS] + [s[1] for f in ("fA", "fB", "fC") for s in p[f]]
    hi += [o[5] for o in p["o1"][1:] if len(o) == 6] + [p["p1_unit"][1]]
    if any(not DEVANAGARI.search(s) for s in hi):
        out.append("Devanagari missing")
    if any(len(o) != 4 for o in p["o1"][:1]) or any(len(o) != 6 for o in p["o1"][1:]):
        out.append(f"o1 shape {[len(o) for o in p['o1']]}")
    caps = [s for f in ("fA", "fB", "fC") for pair in p[f] for s in pair]
    if any(len(c) > MAX_CAPTION for c in caps):
        out.append(f"caption over {MAX_CAPTION} chars")
    P, S, Pc, qty = p["P"], p["S"], p["Pc"], p["qty"]
    if not S < P:
        out.append("S < P")
    if not Pc < P:
        out.append("Pc < P")
    if not 100 <= qty <= 1000:
        out.append("qty 100–1000")
    if S < P and Pc < P:
        out += money_problems(money(P, S, Pc, qty))
    v = p["v"]
    small, big = _first_int(str(v.get("a1", ""))), _first_int(str(v.get("b1", "")))
    sold = _first_int(str(v.get("sold", "")).split("/")[0])
    if None in (small, big, sold):
        out.append("day-1 numbers missing in v")
    else:
        if not sold < big:
            out.append("sold < big")
        if not small < big:
            out.append("small < big")
        allowed = numbers_in(" ".join(_strings(v))) | {float(big - sold), 1.0}
        roman = [pair[0] for f in ("fA", "fB", "fC") for pair in p[f]]
        extra = sorted(n for c in roman for n in numbers_in(c) if n not in allowed)
        if extra:
            out.append(f"caption numbers not in v: {extra[:3]}")
    user_facing = _strings({k: p[k] for k in p if k not in ("id", "region")})
    if any(BANNED.search(s) for s in user_facing):
        out.append("banned word")
    return out


# ---------- prompt 04: creator report ----------
SENT = re.compile(r"(?<=[.!?;])\s+")


def _grounded(text: str, allowed: set[float], dropped: list[str]) -> str:
    keep = []
    for s in SENT.split(text):
        if numbers_in(s) <= allowed:
            keep.append(s)
        else:
            dropped.append(s)
    return " ".join(keep).strip()


def ground_report(r: dict, report_input: dict, timestamps: set[str]) -> tuple[dict, list[str]]:
    """Drop every sentence whose numbers are not in the input, and findings at unknown timestamps."""
    allowed = numbers_in(json.dumps(report_input, ensure_ascii=False))
    dropped: list[str] = []
    out = {
        "headline": _grounded(r["headline"], allowed, dropped),
        "findings": [],
        "audience": _grounded(r["audience"], allowed, dropped),
        "suggestion": _grounded(r["suggestion"], allowed, dropped),
        "low_data": report_input["sessions"] < 30,
    }
    for f in r["findings"][:3]:
        if f["timestamp"] not in timestamps:
            dropped.append(f["text"])
            continue
        t = _grounded(f["text"], allowed, dropped)
        if t:
            out["findings"].append({"timestamp": f["timestamp"], "text": t})
    return out, dropped
