"""Prompt 04: numbers from code → a short creator report. Every number must exist in the input."""

import logging

from app.ai.router import LLMRouter
from app.ai.validate import ground_report

log = logging.getLogger("ai.report")


def code_report(inp: dict) -> dict:
    """The deterministic report used when no model answers (same shape as the AI one)."""
    rules = inp["rules"]
    if not inp["sessions"] or not rules:
        return {
            "headline": "Abhi tak koi session poora nahi hua.",
            "findings": [],
            "audience": "",
            "suggestion": "",
            "low_data": True,
        }
    top = rules[0]
    ts = top["clip_label"].split(" ")[0]
    findings = []
    for r in rules[:3]:
        t = f"{r['missed_pct']}% ne pehli baar doosra raasta chuna"
        if r.get("top_wrong_choice"):
            w = r["top_wrong_choice"]
            t += f"; sabse aam: '{w['text']}' ({w['share_pct']}%)"
        if "fixed_after_clip_pct" in r:
            t += f". Clip ke baad {r['fixed_after_clip_pct']}% ne khud theek kiya"
        findings.append({"timestamp": r["clip_label"].split(" ")[0], "text": t + "."})
    dishes = " · ".join(f"{d['name']} {d['pct']}%" for d in inp["dishes"][:3])
    regions = " · ".join(f"{d['name']} {d['pct']}%" for d in inp["regions"][:1])
    return {
        "headline": f"{ts} '{top['label']}' pe sabse zyada log atke — {top['missed_pct']}%.",
        "findings": findings,
        "audience": " · ".join(x for x in (dishes, regions) if x),
        "suggestion": f"{ts} pe '{top['label']}' wala hissa screen pe likh ke dikhao.",
        "low_data": inp["sessions"] < 30,
    }


async def write_report(router: LLMRouter, inp: dict) -> tuple[dict, str, list[str]]:
    """(report, provider, dropped sentences). Falls back to the code report."""
    timestamps = {r["clip_label"].split(" ")[0] for r in inp["rules"]}
    res = None
    if inp["sessions"] and inp["rules"]:
        res = await router.call("report_writer", inp, writer=True, temperature=0.2)
    if not res:
        return code_report(inp), "code", []
    report, dropped = ground_report(res.data, inp, timestamps)
    if dropped:
        log.warning("report: dropped %d sentence(s) with numbers not in the input", len(dropped))
    fallback = code_report(inp)
    for k in ("headline", "suggestion"):
        report[k] = report[k] or fallback[k]
    if not report["findings"]:
        report["findings"] = fallback["findings"]
    return report, res.provider, dropped
