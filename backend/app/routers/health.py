from typing import Annotated

from fastapi import APIRouter, Depends

from app.settings import Settings, get_settings

router = APIRouter()


@router.get("/api/health")
def health(s: Annotated[Settings, Depends(get_settings)]) -> dict:
    """Which providers are configured. Never returns the keys."""
    return {
        "ok": True,
        "llm": {
            "primary": "openai" if s.openai_api_key else "none",
            "backup": "gemini" if s.gemini_api_key else "none",
        },
        "voice": "sarvam" if s.sarvam_api_key else "none",
    }
