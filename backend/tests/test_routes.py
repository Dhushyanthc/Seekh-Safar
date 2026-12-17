"""The API end to end without keys (offline fallbacks) and with a mocked Sarvam."""

import base64

import httpx
import respx

from app.store.files import read_json
from app.voice.sarvam import STT_URL, TTS_URL

VID = "ghar-se-food-business"

USER2 = [  # the dosa user from reference/examples/notebook.user2-dosa.json
    {
        "t": "0:09",
        "step": "dish",
        "said": "Main ghar pe dosa banata hoon",
        "ai_mapped_to": "dosa",
        "region": "South India",
        "story": "AI ne abhi banayi → cache mein save",
    },
    {"t": "0:18", "step": "p1", "rule": "0:35 small", "choice": "A · 15–20 dosa + free sample", "via": "tap"},
    {"t": "0:37", "step": "p1", "path": "kaam bana", "status": "solid"},
    {
        "t": "1:00",
        "step": "p3",
        "rule": "1:42 cost",
        "said": "₹95 toh bach raha hai, aur orders laayenge",
        "ai_mapped_to": "A · ₹95 bach raha hai",
        "user_numbers": "none",
        "via": "voice",
    },
    {"t": "1:19", "step": "p3", "path": "nuksaan", "status": "misread"},
    {"t": "1:29", "step": "p3", "clip_watched": "1:42 – 1:54"},
    {"t": "1:45", "step": "p3", "rewind": "wapas faisle pe"},
    {"t": "1:51", "step": "p3", "rule": "1:42 cost", "choice": "B · Pehle saare kharche jodo", "via": "tap"},
    {"t": "2:11", "step": "p3", "path": "kaam bana", "status": "fixed"},
    {"t": "2:27", "step": "finish", "understood": "ek galti, phir khud theek"},
]


def test_tiles_from_seed_counts(client):
    c, _ = client()
    r = c.get(f"/api/videos/{VID}/tiles").json()
    assert [t["label"] for t in r["tiles"]] == ["Biryani", "Snacks", "Mithai"]
    assert r["most_told"] == "biryani"
    assert c.get("/api/videos/other/tiles").status_code == 404


def test_offline_mapping_and_stories(client):
    c, _ = client()
    r = c.post("/api/dishes/map", json={"video_id": VID, "text": "Main ghar pe dosa banata hoon"}).json()
    assert r["dish_id"] == "dosa" and r["cached"] and r["provider"] == "offline"
    assert r["story_key"] == f"{VID}@v3/dosa"
    assert c.get(f"/api/stories/{VID}/dosa").json()["source"] == "seed"
    assert c.get(f"/api/stories/{VID}/rajma-chawal").status_code == 404
    assert c.get(f"/api/stories/{VID}/..%2F..%2Fsecrets").status_code == 404
    idea = {"video_id": VID, "dish_id": "biryani", "stop": "p1", "text": "Seedha 80 dabbe Zomato pe"}
    r = c.post("/api/ideas/map", json=idea).json()
    assert r["maps_to"] == "B" and r["user_numbers"]["quantity"] == 80


def test_session_notebook_counts_and_report(client):
    c, svc = client()
    sid = c.post("/api/sessions", json={"video_id": VID}).json()["session_id"]
    assert c.post(f"/api/sessions/{sid}/events", json={"events": USER2[:4]}).json() == {"ok": True}
    junk = [{"t": "1:10", "step": "p3", "evil": "x" * 10_000}, {"step": "hack"}, "nope"]
    c.post(f"/api/sessions/{sid}/events", json={"events": USER2[4:] + junk})
    out = c.post(f"/api/sessions/{sid}/finish").json()
    nb = out["notebook"]
    assert nb["personalise"]["ai_mapped_to"] == "dosa"
    assert nb["personalise"]["story_key"] == f"{VID}@v3/dosa"
    assert nb["rules"] == {
        "0:35 chhota shuru": "samajh aaya",
        "1:05 signature dish": "road pe dikhaya",
        "1:42 asli kharcha": "theek ho gaya",
        "2:10 apna channel": "road pe dikhaya",
    }
    assert len(nb["events"]) == len(USER2) + 1 and "evil" not in str(nb["events"])
    # the dish was counted for the tiles
    counts = read_json(svc.counts.file)
    assert sum(d.get("dosa", 0) for d in counts["days"].values()) == 87 + 1
    # report numbers come from code; with no keys the words come from code too
    rep = out["report"]
    assert rep["provider"] == "code" and rep["input"]["sessions"] == 1
    cost = next(r for r in rep["input"]["rules"] if r["id"] == "cost")
    assert cost["missed_pct"] == 100 and cost["fixed_after_clip_pct"] == 100
    assert cost["top_wrong_choice"] == {"text": "₹95 bach raha hai", "share_pct": 100}
    assert rep["report"]["low_data"] is True
    assert c.get(f"/api/reports/{VID}").json()["input"]["sessions"] == 1
    assert c.post(f"/api/sessions/{sid}/events", json={"events": USER2[:1]}).status_code == 409
    assert c.post("/api/sessions/s_nothere00/finish").status_code == 404


def test_voice_without_key_is_503(client):
    c, _ = client()
    assert c.post("/api/voice/tts", json={"text": "नमस्ते"}).status_code == 503
    files = {"file": ("a.webm", b"x", "audio/webm")}
    assert c.post("/api/voice/stt", files=files).status_code == 503


@respx.mock
def test_sarvam_stt_and_cached_tts(client):
    c, _ = client(sarvam_api_key="s-test")
    stt = respx.post(STT_URL).mock(
        return_value=httpx.Response(200, json={"transcript": "Main dosa banata hoon"})
    )
    r = c.post("/api/voice/stt", files={"file": ("a.webm", b"audio", "audio/webm;codecs=opus")})
    assert r.json()["text"] == "Main dosa banata hoon" and r.json()["provider"] == "sarvam"
    assert stt.calls[0].request.headers["api-subscription-key"] == "s-test"
    assert c.post("/api/voice/stt", files={"file": ("a.txt", b"x", "text/plain")}).status_code == 415
    wav = b"RIFF0000WAVE"
    tts = respx.post(TTS_URL).mock(
        return_value=httpx.Response(200, json={"audios": [base64.b64encode(wav).decode()]})
    )
    for _ in range(2):
        r = c.post("/api/voice/tts", json={"text": "नमस्ते", "language": "hi-IN"})
        assert r.content == wav and r.headers["content-type"] == "audio/wav"
    assert tts.call_count == 1  # the second time comes from the disk cache


def test_rate_limit(client):
    c, _ = client(rate_limit_per_min=2)
    body = {"video_id": VID, "text": "dosa"}
    codes = [c.post("/api/dishes/map", json=body).status_code for _ in range(3)]
    assert codes == [200, 200, 429]


def test_finish_twice_does_not_rebuild_the_report(client):
    c, svc = client()
    sid = c.post("/api/sessions", json={"video_id": VID}).json()["session_id"]
    c.post(f"/api/sessions/{sid}/events", json={"events": USER2})
    first = c.post(f"/api/sessions/{sid}/finish").json()["report"]["updated"]
    calls = []
    svc.start_report = lambda: calls.append(1)  # type: ignore[method-assign]
    again = c.post(f"/api/sessions/{sid}/finish").json()
    assert calls == [] and again["report"]["updated"] == first


def test_oversized_upload_is_refused_before_parsing(client):
    c, _ = client(sarvam_api_key="s-test")
    big = b"0" * 2_200_000
    r = c.post("/api/voice/stt", files={"file": ("a.webm", big, "audio/webm")})
    assert r.status_code == 413


def test_tts_has_its_own_rate_limit(client):
    c, svc = client(sarvam_api_key="s-test", rate_limit_per_min=1)

    async def fake_tts(text, language):
        return b"RIFF"

    svc.sarvam.tts = fake_tts  # type: ignore[method-assign]
    codes = [c.post("/api/voice/tts", json={"text": f"line {i}"}).status_code for i in range(3)]
    assert codes == [200, 200, 200]  # the AI limit (1/min) does not throttle Aman's voice
