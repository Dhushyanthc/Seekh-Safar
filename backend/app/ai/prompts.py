"""Prompts and schemas are loaded from files (copied from reference/), never written inline."""

import copy
import json
import re
from functools import cache
from pathlib import Path

AI_DIR = Path(__file__).resolve().parent
PROMPT_FILES = {
    "dish_mapper": "01_dish_mapper.md",
    "profile_writer": "02_story_profile_generator.md",
    "idea_mapper": "03_idea_mapper.md",
    "report_writer": "04_creator_report.md",
}
SCHEMA_FILES = {
    "dish_mapper": "dish_mapping.schema.json",
    "profile_writer": "dish_profile.schema.json",
    "idea_mapper": "idea_mapping.schema.json",
    "report_writer": "creator_report.schema.json",
}
# Sections of each prompt file that go to the model. The user-message template is what code sends, and
# "What code does after" is for developers.
_KEEP = ("System prompt", "Examples", "Expected output", "Example")


@cache
def system_prompt(task: str) -> str:
    text = (AI_DIR / "prompts" / PROMPT_FILES[task]).read_text(encoding="utf-8")
    parts = re.split(r"^## ", text, flags=re.M)
    keep = [p for p in parts[1:] if p.split("\n", 1)[0].strip().startswith(_KEEP)]
    body = "\n\n".join("## " + p.strip().rstrip("-").strip() for p in keep)
    return body


@cache
def schema(task: str) -> dict:
    s = json.loads((AI_DIR / "schemas" / SCHEMA_FILES[task]).read_text(encoding="utf-8"))
    s.pop("$schema", None)
    return s


def strict_schema(task: str) -> dict:
    """The schema in the form strict structured outputs need: every object closed, every key required.

    Required keys that the reference schema leaves untyped (the profile's scene values `v`) are strings.
    Code still validates the answer against the original schema afterwards.
    """
    s = copy.deepcopy(schema(task))
    s.pop("title", None)

    def walk(node: dict) -> None:
        if node.get("type") == "object" or "properties" in node:
            props = node.setdefault("properties", {})
            for k in node.get("required", []):
                props.setdefault(k, {"type": "string"})
            node["required"] = list(props)
            node["additionalProperties"] = False
            node["type"] = "object"
            for p in props.values():
                walk(p)
        if isinstance(node.get("items"), dict):
            walk(node["items"])

    walk(s)
    return s
