"""Sarvam speech-to-text (saaras, translit → Roman Hinglish) and text-to-speech (bulbul, Aman's voice).

TTS audio is cached on disk by a hash of (model, speaker, language, text).
User audio is never stored or logged.
"""

import base64
import hashlib
import logging
import time

import httpx

from app.settings import Settings
from app.store.files import write_bytes

log = logging.getLogger("voice.sarvam")
STT_URL = "https://api.sarvam.ai/speech-to-text"
TTS_URL = "https://api.sarvam.ai/text-to-speech"


class Sarvam:
    def __init__(self, s: Settings, client: httpx.AsyncClient | None = None):
        self.s = s
        self.client = client or httpx.AsyncClient()
        self.tts_dir = s.data_path / "runtime" / "tts"

    @property
    def available(self) -> bool:
        return bool(self.s.sarvam_api_key)

    @property
    def _headers(self) -> dict:
        return {"api-subscription-key": self.s.sarvam_api_key}

    async def stt(self, audio: bytes, filename: str, content_type: str) -> tuple[str, int]:
        """(transcript, latency_ms)."""
        t0 = time.perf_counter()
        r = await self.client.post(
            STT_URL,
            headers=self._headers,
            files={"file": (filename, audio, content_type)},
            data={"model": self.s.sarvam_stt_model, "mode": self.s.sarvam_stt_mode},
            timeout=15,
        )
        ms = round((time.perf_counter() - t0) * 1000)
        if r.status_code != 200:
            log.warning("stt failed status=%d latency_ms=%d", r.status_code, ms)
            r.raise_for_status()
        log.info("stt ok latency_ms=%d bytes=%d", ms, len(audio))
        return str(r.json().get("transcript", "")).strip(), ms

    def _key(self, text: str, language: str) -> str:
        raw = f"{self.s.sarvam_tts_model}|{self.s.sarvam_tts_speaker}|{language}|{text}"
        return hashlib.sha256(raw.encode()).hexdigest()[:32]

    async def tts(self, text: str, language: str) -> bytes:
        """WAV bytes for one line, from the disk cache when this exact line was spoken before."""
        f = self.tts_dir / f"{self._key(text, language)}.wav"
        if f.exists():
            return f.read_bytes()
        t0 = time.perf_counter()
        r = await self.client.post(
            TTS_URL,
            headers=self._headers,
            json={
                "text": text,
                "target_language_code": language,
                "speaker": self.s.sarvam_tts_speaker,
                "model": self.s.sarvam_tts_model,
            },
            timeout=15,
        )
        ms = round((time.perf_counter() - t0) * 1000)
        if r.status_code != 200:
            log.warning("tts failed status=%d latency_ms=%d", r.status_code, ms)
            r.raise_for_status()
        audio = base64.b64decode(r.json()["audios"][0])
        write_bytes(f, audio)
        log.info("tts ok latency_ms=%d", ms)
        return audio
