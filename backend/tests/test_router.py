"""The LLM router with mocked OpenAI and Gemini (respx): success, backup, both fail."""

import asyncio

import httpx
import respx

from app.ai.mappers import map_dish, map_idea
from app.ai.router import LLMRouter
from tests.conftest import GEMINI_URL, KEYS, OPENAI_URL, gemini_ok, openai_ok

IDEA = {
    "maps_to": "A",
    "confidence": 0.93,
    "user_numbers": {"quantity": 8, "quantity_text": "8–10", "unit": "dabbe", "price": None},
    "evidence": "8–10 dabbe karke padosiyon se review",
    "reason": "small batch + reviews",
}
TEXT = "8–10 dabbe karke padosiyon se review lete hain"


def run(coro):
    return asyncio.run(coro)


def _idea(make_settings, **kw):
    s = make_settings(**KEYS)
    from app.story.cache import StoryCache

    profile = StoryCache(s).get("mithai")[0]
    return run(
        map_idea(LLMRouter(s), profile, "p1", kw.get("tried", []), kw.get("text", TEXT), "voice", 2500)
    )


@respx.mock
def test_primary_success(make_settings):
    oa = respx.post(OPENAI_URL).mock(return_value=httpx.Response(200, json=openai_ok(IDEA)))
    gm = respx.post(GEMINI_URL).mock(return_value=httpx.Response(200, json=gemini_ok(IDEA)))
    out = _idea(make_settings)
    assert out["provider"] == "openai" and out["maps_to"] == "A"
    # code, not the model, reads the range: middle 9, text "8–10"
    assert out["user_numbers"]["quantity"] == 9 and out["user_numbers"]["quantity_text"] == "8–10"
    assert oa.call_count == 1 and gm.call_count == 0
    # the user's words travel as a JSON field, the instructions come from the prompt file
    body = oa.calls[0].request.content.decode()
    assert "idea_text" in body and "Idea mapper" not in body and "NEAREST" in body


@respx.mock
def test_primary_timeout_uses_backup(make_settings):
    respx.post(OPENAI_URL).mock(side_effect=httpx.ReadTimeout("slow"))
    respx.post(GEMINI_URL).mock(return_value=httpx.Response(200, json=gemini_ok(IDEA)))
    out = _idea(make_settings)
    assert out["provider"] == "gemini" and out["maps_to"] == "A"


@respx.mock
def test_invalid_json_uses_backup(make_settings):
    bad = {"choices": [{"message": {"content": "{not json"}}]}
    respx.post(OPENAI_URL).mock(return_value=httpx.Response(200, json=bad))
    respx.post(GEMINI_URL).mock(return_value=httpx.Response(200, json=gemini_ok(IDEA)))
    assert _idea(make_settings)["provider"] == "gemini"


@respx.mock
def test_schema_failure_uses_backup(make_settings):
    wrong = {**IDEA, "maps_to": "D"}
    respx.post(OPENAI_URL).mock(return_value=httpx.Response(200, json=openai_ok(wrong)))
    respx.post(GEMINI_URL).mock(return_value=httpx.Response(200, json=gemini_ok(IDEA)))
    assert _idea(make_settings)["provider"] == "gemini"


@respx.mock
def test_both_fail_falls_back_to_code(make_settings):
    respx.post(OPENAI_URL).mock(return_value=httpx.Response(500))
    respx.post(GEMINI_URL).mock(return_value=httpx.Response(503))
    out = _idea(make_settings)
    assert out["provider"] == "offline" and out["maps_to"] == "A"
    assert out["user_numbers"]["quantity"] == 9
    s = make_settings(**KEYS)
    d = run(map_dish(LLMRouter(s), "Main ghar pe dosa banata hoon", "voice", [{"id": "dosa"}], 2500))
    assert d["provider"] == "offline" and d["matches_known"] == "dosa"
    d = run(map_dish(LLMRouter(s), "pata nahi", "voice", [], 2500))
    assert d["is_food"] is False


def test_no_keys_means_no_calls(make_settings):
    r = LLMRouter(make_settings())
    assert not r.available
    assert run(r.call("idea_mapper", {"idea_text": "x"})) is None


@respx.mock
def test_evidence_guard_downgrades_to_none(make_settings):
    invented = {**IDEA, "evidence": "hum 10 dabbe free mein baatenge"}
    respx.post(OPENAI_URL).mock(return_value=httpx.Response(200, json=openai_ok(invented)))
    out = _idea(make_settings)
    assert out["provider"] == "openai" and out["maps_to"] == "none"


@respx.mock
def test_tried_path_and_unsaid_numbers_are_dropped(make_settings):
    made_up = {**IDEA, "user_numbers": {"quantity": 500, "quantity_text": "500", "unit": None, "price": 999}}
    respx.post(OPENAI_URL).mock(return_value=httpx.Response(200, json=openai_ok(made_up)))
    out = _idea(make_settings)
    assert out["user_numbers"]["quantity"] is None and out["user_numbers"]["price"] is None
    out = _idea(make_settings, tried=["A"])
    assert out["maps_to"] == "none"


@respx.mock
def test_number_words_only_when_said(make_settings):
    vague = {**IDEA, "evidence": "bahut saare dabbe"}
    vague["user_numbers"] = {"quantity": 500, "quantity_text": "bahut saare", "unit": "dabbe", "price": None}
    respx.post(OPENAI_URL).mock(return_value=httpx.Response(200, json=openai_ok(vague)))
    out = _idea(make_settings, text="bahut saare dabbe banaunga")
    assert out["user_numbers"]["quantity"] is None
    worded = {**IDEA, "evidence": "dedh sau dabbe"}
    worded["user_numbers"] = {"quantity": 150, "quantity_text": "dedh sau", "unit": "dabbe", "price": None}
    respx.post(OPENAI_URL).mock(return_value=httpx.Response(200, json=openai_ok(worded)))
    out = _idea(make_settings, text="dedh sau dabbe seedha app pe")
    assert out["user_numbers"]["quantity"] == 150
