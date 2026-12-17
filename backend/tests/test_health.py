from fastapi.testclient import TestClient

from app.main import app
from app.settings import Settings, get_settings


def _client(**env) -> TestClient:
    app.dependency_overrides[get_settings] = lambda: Settings(_env_file=None, **env)
    return TestClient(app)


def test_health_without_keys():
    r = _client().get("/api/health")
    assert r.json() == {"ok": True, "llm": {"primary": "none", "backup": "none"}, "voice": "none"}


def test_health_with_keys_never_returns_them():
    r = _client(openai_api_key="sk-secret", gemini_api_key="g-secret", sarvam_api_key="s-secret").get(
        "/api/health"
    )
    assert r.json()["llm"] == {"primary": "openai", "backup": "gemini"}
    assert r.json()["voice"] == "sarvam"
    assert "secret" not in r.text
    app.dependency_overrides.clear()
