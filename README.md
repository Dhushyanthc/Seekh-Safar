# Seekho After-Video Coach

After a 3-minute Hindi lesson ("Ghar se food business kaise shuru karein", host Aman), the coach finds out in
2 minutes what the viewer understood and fixes what they didn't, without it feeling like an exam.

**AI does two things:** personalise the story to the viewer's own dish and ideas, and summarise what viewers
missed for the creator. Paths, money, statuses and flow are plain code: deterministic and tested.

> Work in progress. Phase 1 (this branch): monorepo, story engine, seed data, CI. Full README comes in phase 4.

## Keys

| Paste this | In | Where to get it |
|---|---|---|
| `OPENAI_API_KEY` | `backend/.env` | platform.openai.com → API keys |
| `GEMINI_API_KEY` | `backend/.env` | aistudio.google.com → Get API key |
| `SARVAM_API_KEY` (optional) | `backend/.env` | dashboard.sarvam.ai → Key Management |
| `SARVAM_TTS_SPEAKER` | `backend/.env` | a Hindi male speaker id from Sarvam's TTS docs |
| `VITE_API_BASE_URL` | `frontend/.env` | your backend URL (localhost in dev) |

Copy `backend/.env.example` → `backend/.env` and `frontend/.env.example` → `frontend/.env`. Never commit `.env`.

## Run

```bash
# backend (Python 3.11+)
cd backend
python -m venv .venv && .venv/Scripts/activate   # macOS/Linux: source .venv/bin/activate
pip install -r requirements-dev.txt
uvicorn app.main:app --reload                    # http://localhost:8000/api/health

# frontend (Node 22)
cd frontend
npm install
npm run dev                                      # http://localhost:5173
```

## Test

```bash
cd frontend && npm run lint && npm run typecheck && npm test && npm run build
cd backend && ruff check . && pytest -q
```

## Layout

- `reference/`: read-only inputs (design, prototype, rule contract, profiles, stories, prompts, schemas).
- `frontend/src/story/`: `buildStory(profile)`, `money()`, `ideaFilm()`, statuses. Pure functions, no React.
- `backend/app/`: FastAPI app; `story/money.py` mirrors the frontend money model.
- `backend/data/seed/`: approved profiles, built stories, sample counts (SAMPLE), example notebooks.
