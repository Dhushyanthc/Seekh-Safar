# Seekho After-Video Coach

## The problem

A viewer finishes a 3-minute Hindi lesson ("Ghar se food business kaise shuru karein", host Aman) and closes
the app. Nobody knows what they actually understood. A quiz feels like an exam and gets skipped, and the
creator never learns which part of the video lost people.

## The idea in 5 lines

1. When the video ends, Aman asks one question: "Aap kya achha banate ho?" The viewer taps a dish, or says one.
2. The lesson's four rules come back as a short story about *their* dish: biryani, samose, dosa, anything.
3. At each turn the viewer picks a path, or says their own idea ("8–10 dabbe banake office mein…").
4. A 10-second mini film plays out that choice with the viewer's own numbers. If it goes wrong, the exact
   clip of the original video plays, and they try again.
5. Each session is saved as a small JSON notebook. The notebooks add up to a report for the creator: where
   viewers got stuck, and what to fix in the video.

**AI does two things: personalise and report to the creator. Code does the rest.** Paths, money, statuses,
which clip to play and the whole flow are plain, tested code. The AI only maps free speech to a known
option, writes a dish profile in a fixed shape, and summarises numbers that code already counted.

## Architecture diagram

![Architecture diagram](docs/architecture-diagram.png)

The learner uses the web app, which runs paths, money and statuses in code and sends taps, audio and events to
the API server. The server's LLM router tries OpenAI first and Gemini as a backup, checks every AI answer, and
reads and writes the JSON store (notebooks, story cache, dish counts, reports). Sarvam turns Hindi speech into
text and back. The creator reads the report in the web app.

## The flow

| | | |
|---|---|---|
| ![Ask the dish](docs/screens/01-dish.png) | ![Kuch aur → dosa](docs/screens/02-kuch-aur-dosa.png) | ![First decision](docs/screens/03-decision.png) |
| 1 · Aman asks what you cook | 2 · "Kuch aur" → "dosa" heard, story ready | 3 · A decision on the road |
| ![Apna idea](docs/screens/04-apna-idea.png) | ![Idea film](docs/screens/05-idea-film.png) | ![Wrong path](docs/screens/06-wrong-path.png) |
| 4 · Say your own idea | 5 · Mini film with your numbers | 6 · Didn't work: clip, other path, or stop |
| ![Creator clip](docs/screens/07-creator-clip.png) | ![Done](docs/screens/08-done.png) | |
| 7 · The video's own 1:42 clip plays | 8 · Finish: today's one task | |

The `/demo` page shows the phone next to what is saved: the session notebook and the creator report.

![Demo page](docs/screens/09-demo-desktop.png)

All screenshots come from the Playwright run (`npm run e2e`): the phone at 390 px, `/demo` at 1400 px.

## How grounding works

The AI never decides an outcome. It works inside four layers:

1. **Rule contract.** [`backend/data/seed/video/rule_contract.json`](backend/data/seed/video/rule_contract.json)
   fixes the video's 4 rules, their timestamps, the right path at each stop and what each wrong path costs.
   Every story is built from it by code (`buildStory`), so a story for a new dish has the same rules,
   clips and money model as the seed ones.
2. **Schemas.** Every model call uses OpenAI strict structured output (Gemini: `responseJsonSchema`), then the
   reply is checked again against the reference JSON schema in `backend/app/ai/schemas/`.
3. **Code checks** (`backend/app/ai/validate.py`), after the schema:
   - Dish mapping: the slug is cleaned and capped.
   - Idea mapping: the quoted evidence must be a substring of what was said. Every number must appear in
     the text (number words are cross-checked). Ranges become their midpoint ("8–10" → 9). Paths the viewer
     already tried are refused.
   - Dish profile: the right option shape, Hindi lines present, cost below price, the money model adds
     up, every number in a film caption comes from the profile's own numbers, no banned words. A profile
     that fails is not cached; the category story is used instead.
   - Creator report: any sentence with a number that is not in code's counts is dropped, and so is any
     finding at a timestamp the video doesn't have.
4. **Backup LLM, then code.** OpenAI (`gpt-5.4-mini`) is tried first, then Gemini (`gemini-3.5-flash-lite`)
   once, then plain code: a keyword matcher for mapping, the category story for a new dish (biryani /
   snacks / mithai / dosa), and a template report. The viewer never waits on a model for more than a few
   seconds. Logs keep only the provider, latency and a short reason: never keys, never audio.

The prompts are in `backend/app/ai/prompts/`, one file per task, with their examples.

## A session notebook

One per session, saved in `backend/data/runtime/notebooks/` (example:
[`notebook.user2-dosa.json`](backend/data/seed/notebooks/examples/notebook.user2-dosa.json)).

```json
{
  "session": "s_0142",
  "video": "ghar-se-food-business@v3 · Aman",
  "personalise": {
    "asked": "Aap kya achha banate ho?",
    "answer": "tile: Biryani",
    "ai_mapped_to": "biryani",
    "story": "cache hit (top-3 tile, pehle se bani)"
  },
  "events": [
    {"t": "0:20", "step": "p1", "rule": "0:35 small", "said": "20 plate karke padosiyon se review lete hain",
     "ai_mapped_to": "A · 10–15 plate + free sample", "user_numbers": "20 plate", "via": "voice"},
    {"t": "0:39", "step": "p1", "path": "kaam bana", "status": "solid"},
    {"t": "0:55", "step": "p3", "rule": "1:42 cost", "choice": "B · Pehle saare kharche jodo", "via": "tap"},
    {"t": "1:31", "step": "finish", "understood": "sab pehli baar mein"}
  ],
  "rules": {
    "0:35 chhota shuru": "samajh aaya",
    "1:05 signature dish": "road pe dikhaya",
    "1:42 asli kharcha": "samajh aaya",
    "2:10 apna channel": "road pe dikhaya"
  }
}
```

## A creator report

Code counts the notebooks (`backend/app/story/aggregate.py`). The model only turns those numbers into short
lines ([full example](reference/examples/creator_report.example.json)):

```json
{
  "headline": "1:42 'asli kharcha' pe sabse zyada log atke — 41%.",
  "findings": [
    {"timestamp": "1:42", "text": "41% ne pehla raasta 'bach raha hai — aur orders lao' chuna (galtiyon ka 63%). Clip dekhne ke baad 64% ne khud theek kiya."},
    {"timestamp": "0:35", "text": "18% ne pehle din bada batch chuna; 58% ne '100 plate, seedha Swiggy pe'."}
  ],
  "audience": "Biryani 32% · Samose 23% · Mithai 16% → yahi top-3 tiles. 74% North India.",
  "suggestion": "1:42 pe commission + packing ka hisaab screen pe likh ke dikhao, aur pinned comment mein bhi.",
  "low_data": false
}
```

## Keys

| Paste this | In | Where to get it |
|---|---|---|
| `OPENAI_API_KEY` | `backend/.env` | platform.openai.com → API keys |
| `GEMINI_API_KEY` | `backend/.env` | aistudio.google.com → Get API key |
| `SARVAM_API_KEY` (optional) | `backend/.env` | dashboard.sarvam.ai → Key Management |
| `VITE_API_BASE_URL` | `frontend/.env` | your backend URL (`http://localhost:8000` in dev) |
| `VITE_LESSON_VIDEO_URL` (optional) | `frontend/.env` | an mp4 of the lesson; empty = simulated player |

Copy `backend/.env.example` → `backend/.env` and `frontend/.env.example` → `frontend/.env`, then paste the keys.
Never commit `.env`. All keys are optional: without OpenAI and Gemini, code fallbacks run; without Sarvam, the
browser's voice speaks and the mic is replaced by typing and phrase chips; with `VITE_API_BASE_URL` empty, the
frontend runs fully offline on the seed stories.

## How to run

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

- `http://localhost:5173/`: the phone app.
- `http://localhost:5173/demo`: phone + notebook + creator report side by side, with two demo users.
- `/?demo=1` and `/?demo=2`: the two demo users play by themselves on the phone screen.

## Tests

```bash
cd frontend
npm run lint && npm run format:check && npm run typecheck && npm test && npm run build
npx playwright install chromium && npm run e2e    # 390 px, 412 px and desktop; screenshots in test-results/

cd backend
ruff check . && ruff format --check . && pytest -q
```

The e2e suite runs the app offline on a fake clock, so each 3-minute session takes seconds. It covers both
demo users at both widths with a screenshot of every state, "Kuch aur → dosa", "apna idea → 8–10 dabbe", the
explore button and back, focus in the mini player, an axe accessibility scan with 44 px targets, and reduced
motion. Every 300 ms of (fake) time it checks the hard rule: no answer buttons while Aman is talking. CI runs all of it and uploads the screenshots.

## What is sample data

- `backend/data/seed/counts.json`: dish and region counts marked `SAMPLE`, so the tiles and report have
  something to show on day one. Real taps are added on top in `data/runtime/counts.json`.
- `reference/examples/creator_report.example.json`: sample numbers for the report on `/demo` when it runs
  offline. With the backend, the report is built from real notebooks and says `low_data` under 30 sessions.
- The lesson video is simulated (poster, subtitles, timer) unless `VITE_LESSON_VIDEO_URL` is set.
- The 4 seed dish profiles (biryani, snacks, mithai, dosa) were written ahead and approved. Every other dish
  is generated once by the AI, checked, and cached in `data/runtime/cache/`.

## Deploy

**Frontend → Vercel or Netlify**

- Root directory `frontend`, build `npm run build`, output `dist`, Node 22.
- Env: `VITE_API_BASE_URL=https://<your-backend>` (and optionally `VITE_LESSON_VIDEO_URL`). These are baked in
  at build time, so redeploy after changing them.
- Add a SPA rewrite so `/demo` serves `index.html`: Netlify `_redirects` → `/* /index.html 200`; Vercel
  `vercel.json` → `{"rewrites": [{"source": "/(.*)", "destination": "/index.html"}]}`.

**Backend → Render or Railway**

- Root directory `backend`, build `pip install -r requirements.txt`.
- Start: `uvicorn app.main:app --host 0.0.0.0 --port $PORT --proxy-headers --forwarded-allow-ips=<proxy IPs>`.
  Proxy headers make the per-IP rate limit see the real client instead of the platform's proxy. List only
  the platform's proxy addresses (see its docs): with `'*'` any client can send its own `X-Forwarded-For`
  and dodge the limit.
- Env: the keys above, plus `CORS_ORIGINS=https://<your-frontend>` (comma-separated for several), and the
  model and timeout settings from `.env.example` if you want to change them.
- Attach a persistent disk at `backend/data/runtime` (or set `DATA_DIR` to a mounted path that also contains
  `seed/`). Notebooks, counts, cached dish profiles and reports live there; without a disk they reset on
  every deploy.
- One instance: the locks and the rate limiter are in-process.

**HTTPS is required for the mic.** Browsers only allow `getUserMedia` on `https://` or `localhost`. Both hosts
above give HTTPS by default. Without it, the coach still works with typing and phrase chips.

## What's next

- Real lesson video and Seekho's player events instead of the simulated clock.
- Move notebooks and counts from JSON files to a database, and the rate limiter to Redis, to run more than
  one backend instance.
- A creator dashboard over time (per video version) instead of a single report file.
- More languages for Aman's voice (Sarvam supports them), and the same coach for other lessons: a new video
  only needs its own rule contract and seed profiles.
- Tune timeouts from real latency: the idea mapper takes about 3–4 s on `gpt-5.4-mini`; the default
  `MAPPER_TIMEOUT_MS=2500` hands slow calls to Gemini or the keyword matcher.

## Layout

- `reference/`: read-only inputs (design, prototype, rule contract, profiles, stories, prompts, schemas).
- `frontend/src/story/`: `buildStory(profile)`, `money()`, `ideaFilm()`, statuses. Pure functions, no React.
- `frontend/src/flow/`: the coach engine (state machine, talker, resolvers).
- `frontend/e2e/`: Playwright tests.
- `backend/app/ai/`: LLM router, prompts, schemas, code checks, mappers and writers.
- `backend/app/`: FastAPI routes, story cache, notebooks, counts, report aggregation.
- `backend/data/seed/`: approved profiles, built stories, sample counts (SAMPLE), example notebooks.
