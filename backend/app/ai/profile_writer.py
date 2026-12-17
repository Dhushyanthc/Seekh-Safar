"""Prompt 02: a new dish → its profile, once per dish per video version. Code checks it first."""

from app.ai.prompts import strict_schema
from app.ai.router import LLMRouter
from app.ai.validate import profile_problems

# Approved examples shown to the model, nearest kind first.
EXAMPLES = {
    "south_indian": ["dosa", "biryani"],
    "mithai": ["mithai", "biryani"],
    "snacks": ["snacks", "biryani"],
}
_S = {"type": "string"}
_PATH = ("label", "short", "said", "result")
_WRONG = ("wrong_line", "wrong_line_hi")


def _path(desc: str, keys: tuple[str, ...]) -> dict:
    return {
        "type": "object",
        "description": desc,
        "additionalProperties": False,
        "required": list(keys),
        "properties": {k: _S for k in keys},
    }


def model_schema() -> dict:
    """The reference schema, except `o1` is asked for by name (A/B/C) instead of by array position."""
    s = strict_schema("profile_writer")
    s["properties"]["o1"] = {
        "type": "object",
        "description": "The three Padaav 1 paths. Code turns this into o1 = [A, B, C] arrays.",
        "additionalProperties": False,
        "required": ["A", "B", "C"],
        "properties": {
            "A": _path("Right path: small batch + free samples.", _PATH),
            "B": _path(
                "Wrong path: big batch straight on Swiggy. wrong_line: Roman, wrong_line_hi: Devanagari.",
                _PATH + _WRONG,
            ),
            "C": _path(
                "Wrong path: big equipment first. wrong_line: Roman, wrong_line_hi: Devanagari.",
                _PATH + _WRONG,
            ),
        },
    }
    return s


def to_profile(d: dict) -> dict:
    o = d["o1"]
    return {
        **d,
        "o1": [[o["A"][k] for k in _PATH]] + [[o[x][k] for k in _PATH + _WRONG] for x in ("B", "C")],
    }


async def write_profile(
    router: LLMRouter, contract: dict, mapping: dict, seed: dict[str, dict]
) -> tuple[dict, str] | None:
    """(profile, provider), or None when no provider gives a profile that passes every check."""
    dish_id = mapping["canonical_id"]
    names = EXAMPLES.get(mapping["category"], ["biryani", "dosa"])
    payload = {
        "video_rule_contract": contract,
        "dish": {
            k: mapping[k] for k in ("dish_name_roman", "dish_name_hi", "canonical_id", "category", "region")
        },
        "approved_examples": [seed[n] for n in names if n in seed],
        "city_context": "tier-1/tier-2 India, 2026 prices",
    }

    def check(p: dict) -> list[str]:
        p["id"] = dish_id
        return profile_problems(p)

    res = await router.call(
        "profile_writer",
        payload,
        writer=True,
        temperature=0.3,
        check=check,
        model_schema=model_schema(),
        transform=to_profile,
    )
    if not res:
        return None
    return {**res.data, "id": dish_id}, res.provider
