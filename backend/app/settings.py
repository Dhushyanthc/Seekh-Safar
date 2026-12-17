"""App settings from env (backend/.env). Keys are never logged or returned."""

from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BACKEND_DIR / ".env", env_file_encoding="utf-8", extra="ignore"
    )

    openai_api_key: str = Field(default="", repr=False)
    openai_model: str = "gpt-5.4-mini"
    openai_model_writer: str = "gpt-5.4-mini"
    gemini_api_key: str = Field(default="", repr=False)
    gemini_model: str = "gemini-3.5-flash-lite"
    llm_timeout_ms: int = 4000
    mapper_timeout_ms: int = 2500
    writer_timeout_ms: int = 45000
    rate_limit_per_min: int = 30

    sarvam_api_key: str = Field(default="", repr=False)
    sarvam_stt_model: str = "saaras:v4"
    sarvam_stt_mode: str = "translit"
    sarvam_tts_model: str = "bulbul:v3"
    sarvam_tts_speaker: str = "shubh"
    sarvam_tts_language: str = "hi-IN"

    cors_origins: str = "http://localhost:5173"
    data_dir: str = "./data"
    video_id: str = "ghar-se-food-business"
    video_version: int = 3
    log_level: str = "info"

    @property
    def cors_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def data_path(self) -> Path:
        p = Path(self.data_dir)
        return p if p.is_absolute() else (BACKEND_DIR / p).resolve()


@lru_cache
def get_settings() -> Settings:
    return Settings()
