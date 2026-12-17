import logging

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.routers import coach, health, sessions, voice
from app.settings import get_settings

settings = get_settings()
logging.basicConfig(
    level=settings.log_level.upper(),
    format="%(asctime)s %(levelname)s %(name)s: %(message)s",
)

app = FastAPI(title="Seekho After-Video Coach")
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_list,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


@app.middleware("http")
async def limit_upload(request: Request, call_next):
    """Reject an oversized (or unsized) voice upload before it is parsed or spooled to disk."""
    if request.url.path == "/api/voice/stt" and request.method == "POST":
        size = request.headers.get("content-length")
        if not size or not size.isdigit():
            return JSONResponse({"detail": "length required"}, status_code=411)
        if int(size) > voice.MAX_UPLOAD:
            return JSONResponse({"detail": "audio too long (30 s max)"}, status_code=413)
    return await call_next(request)


for r in (health.router, coach.router, sessions.router, voice.router):
    app.include_router(r)
