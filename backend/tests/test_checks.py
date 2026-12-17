"""Code checks on AI output: profiles (money, numbers, Devanagari, banned words) and the creator report."""

import asyncio
import copy
import json

import httpx
import respx

from app.ai.profile_writer import model_schema, to_profile, write_profile
from app.ai.report_writer import code_report, write_report
from app.ai.router import LLMRouter
from app.ai.validate import ground_report, profile_problems
from tests.conftest import GEMINI_URL, KEYS, OPENAI_URL, SEED, gemini_ok, openai_ok

DOSA = json.loads((SEED / "profiles" / "dosa.json").read_text(encoding="utf-8"))
REPORT_IN = json.loads(
    (SEED.parent.parent.parent / "reference" / "examples" / "creator_report.example.json").read_text(
        encoding="utf-8"
    )
)


def test_seed_profiles_pass():
    for f in (SEED / "profiles").glob("*.json"):
        assert profile_problems(json.loads(f.read_text(encoding="utf-8"))) == [], f.name


def test_money_checks_reject_a_bad_profile():
    p = copy.deepcopy(DOSA)
    p["S"] = 100  # ingredients eat the margin: B < 20, C < 0
    assert "0 < C < A < B" in profile_problems(p)
    p = copy.deepcopy(DOSA)
    p["Pc"] = 150  # a "cut" price above the price
    assert "Pc < P" in profile_problems(p)


def test_profile_number_text_and_word_checks():
    p = copy.deepcopy(DOSA)
    p["fB"][3][0] = "130 dosa ka batter waste — ₹2,400 doob gaye."  # 150 − 30 is 120, not 130
    assert any("caption numbers" in x for x in profile_problems(p))
    p = copy.deepcopy(DOSA)
    p["echoHi"] = "Dosa, badhiya!"
    assert "Devanagari missing" in profile_problems(p)
    p = copy.deepcopy(DOSA)
    p["o1"][1][3] = "Yeh galat raasta hai."
    assert "banned word" in profile_problems(p)


def _as_model_answer(profile: dict) -> dict:
    """The named-path shape the model is asked for (code turns it back into o1 arrays)."""
    a, b, c = profile["o1"]
    keys = ("label", "short", "said", "result", "wrong_line", "wrong_line_hi")
    return {
        **profile,
        "o1": {
            "A": dict(zip(keys, a, strict=False)),
            "B": dict(zip(keys, b, strict=True)),
            "C": dict(zip(keys, c, strict=True)),
        },
    }


def test_named_paths_round_trip():
    assert to_profile(_as_model_answer(DOSA))["o1"] == DOSA["o1"]
    assert set(model_schema()["properties"]["o1"]["properties"]) == {"A", "B", "C"}


MAPPING = {
    "dish_name_roman": "Dosa",
    "dish_name_hi": "डोसा",
    "canonical_id": "masala-dosa",
    "category": "south_indian",
    "region": "south",
}


@respx.mock
def test_profile_writer_uses_backup_when_primary_profile_fails_checks(make_settings):
    bad = _as_model_answer({**DOSA, "S": 100})
    respx.post(OPENAI_URL).mock(return_value=httpx.Response(200, json=openai_ok(bad)))
    respx.post(GEMINI_URL).mock(return_value=httpx.Response(200, json=gemini_ok(_as_model_answer(DOSA))))
    s = make_settings(**KEYS)
    profile, provider = asyncio.run(write_profile(LLMRouter(s), {}, MAPPING, {"dosa": DOSA}))
    assert provider == "gemini" and profile["id"] == "masala-dosa" and profile["o1"] == DOSA["o1"]


@respx.mock
def test_profile_writer_returns_none_when_every_profile_fails(make_settings):
    bad = _as_model_answer({**DOSA, "S": 100})
    respx.post(OPENAI_URL).mock(return_value=httpx.Response(200, json=openai_ok(bad)))
    respx.post(GEMINI_URL).mock(return_value=httpx.Response(200, json=gemini_ok(bad)))
    s = make_settings(**KEYS)
    assert asyncio.run(write_profile(LLMRouter(s), {}, MAPPING, {"dosa": DOSA})) is None


def test_report_drops_an_invented_number():
    inp = REPORT_IN["input_from_code"]
    out = copy.deepcopy(REPORT_IN["model_output"])
    out["findings"][0]["text"] += " Pichhle hafte se 23% zyada log atke."  # 23 is a dish share, keep
    out["findings"][1]["text"] += " Inmein 37% log pehli baar aaye the."  # 37 is invented
    out["suggestion"] = "1:42 pe 2,999 rupaye ka example dikhao."  # invented
    clean, dropped = ground_report(out, inp, {"1:42", "0:35"})
    assert "37%" not in json.dumps(clean, ensure_ascii=False)
    assert clean["suggestion"] == "" and len(dropped) == 2
    assert clean["findings"][0]["text"].startswith("41% ne pehla raasta")


@respx.mock
def test_report_writer_fills_dropped_parts_from_code(make_settings):
    inp = REPORT_IN["input_from_code"]
    out = {**REPORT_IN["model_output"], "headline": "1:42 pe 99% atke."}
    respx.post(OPENAI_URL).mock(return_value=httpx.Response(200, json=openai_ok(out)))
    s = make_settings(**KEYS)
    report, provider, dropped = asyncio.run(write_report(LLMRouter(s), inp))
    assert provider == "openai" and dropped == ["1:42 pe 99% atke."]
    assert report["headline"] == code_report(inp)["headline"]


def test_code_report_with_no_sessions():
    inp = {"sessions": 0, "rules": [], "dishes": [], "regions": []}
    assert code_report(inp)["low_data"] is True
