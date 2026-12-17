import json
import shutil
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services import Services, get_services
from app.settings import Settings

SEED = Path(__file__).resolve().parent.parent / "data" / "seed"
OPENAI_URL = "https://api.openai.com/v1/chat/completions"
GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-test:generateContent"
KEYS = {"openai_api_key": "sk-test", "gemini_api_key": "g-test", "gemini_model": "gemini-test"}


def openai_ok(data: dict) -> dict:
    return {"choices": [{"message": {"content": json.dumps(data, ensure_ascii=False)}}]}


def gemini_ok(data: dict) -> dict:
    return {"candidates": [{"content": {"parts": [{"text": json.dumps(data, ensure_ascii=False)}]}}]}


@pytest.fixture
def make_settings(tmp_path):
    """Settings with a temp data dir holding a copy of the seed data (runtime files land in tmp)."""
    shutil.copytree(SEED, tmp_path / "seed")

    def make(**env) -> Settings:
        return Settings(_env_file=None, data_dir=str(tmp_path), **env)

    return make


@pytest.fixture
def client(make_settings):
    """A test client; call it with env overrides (keys) to get a client bound to fresh services."""

    def make(**env) -> tuple[TestClient, Services]:
        svc = Services(make_settings(**env))
        app.dependency_overrides[get_services] = lambda: svc
        return TestClient(app), svc

    yield make
    app.dependency_overrides.clear()
