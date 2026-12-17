"""Sarvam speech routes. Without a key they answer 503 and the client uses the browser voice and typing."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, Response, UploadFile
from pydantic import BaseModel, Field

from app.services import Services, get_services

router = APIRouter(prefix="/api/voice")
Svc = Annotated[Services, Depends(get_services)]
MAX_AUDIO = 2_000_000  # about 30 s of compressed speech
MAX_UPLOAD = MAX_AUDIO + 100_000  # the multipart envelope
TTS_PER_MIN = 120  # one session speaks about 30 lines; most come from the disk cache
AUDIO_TYPES = ("audio/webm", "audio/ogg", "audio/wav", "audio/x-wav", "audio/mpeg", "audio/mp4", "audio/aac")


def _need(svc: Services) -> None:
    if not svc.sarvam.available:
        raise HTTPException(503, "voice not configured")


@router.post("/stt")
async def stt(file: UploadFile, request: Request, svc: Svc) -> dict:
    _need(svc)
    svc.rate_limit(request)
    ctype = (file.content_type or "").split(";")[0]
    if ctype not in AUDIO_TYPES:
        raise HTTPException(415, "audio only")
    audio = await file.read(MAX_AUDIO + 1)
    if len(audio) > MAX_AUDIO:
        raise HTTPException(413, "audio too long (30 s max)")
    try:
        text, ms = await svc.sarvam.stt(audio, file.filename or "answer.webm", ctype)
    except Exception as e:
        raise HTTPException(502, "speech-to-text failed") from e
    return {"text": text, "provider": "sarvam", "latency_ms": ms}


class TtsIn(BaseModel):
    text: str = Field(min_length=1, max_length=500)
    language: str = Field(default="hi-IN", pattern=r"^[a-z]{2}-IN$")


@router.post("/tts")
async def tts(body: TtsIn, request: Request, svc: Svc) -> Response:
    _need(svc)
    svc.rate_limit(request, "tts", per_min=TTS_PER_MIN)
    try:
        audio = await svc.sarvam.tts(body.text, body.language)
    except Exception as e:
        raise HTTPException(502, "text-to-speech failed") from e
    return Response(audio, media_type="audio/wav", headers={"Cache-Control": "public, max-age=86400"})
