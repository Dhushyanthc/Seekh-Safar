"""The one LLM router: OpenAI first, Gemini once as backup, else None (callers use their code fallback).

Every answer must parse as JSON, match the task's schema and pass the caller's code check; otherwise the
next provider is tried. Logs provider, latency and failure reason only: never keys, never user text.
"""

import asyncio
import json
import logging
import time
from collections.abc import Callable
from dataclasses import dataclass
from typing import Any, Protocol

import httpx
import jsonschema

from app.ai.prompts import schema, strict_schema, system_prompt
from app.settings import Settings

log = logging.getLogger("ai.router")

Check = Callable[[dict], list[str]]


@dataclass(frozen=True)
class LLMResult:
    data: dict
    provider: str
    latency_ms: int


class Provider(Protocol):
    name: str

    async def complete(
        self, system: str, user: str, schema: dict, *, writer: bool, temperature: float, timeout_s: float
    ) -> str: ...


class OpenAIProvider:
    name = "openai"
    URL = "https://api.openai.com/v1/chat/completions"

    def __init__(self, s: Settings, client: httpx.AsyncClient):
        self.s, self.client = s, client

    async def complete(self, system, user, schema, *, writer, temperature, timeout_s):
        body = {
            "model": self.s.openai_model_writer if writer else self.s.openai_model,
            # gpt-5.x: temperature is fixed; reasoning effort is the speed/quality knob
            "reasoning_effort": "low" if writer else "none",
            "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}],
            "response_format": {
                "type": "json_schema",
                "json_schema": {"name": "answer", "strict": True, "schema": schema},
            },
        }
        r = await self.client.post(
            self.URL,
            json=body,
            headers={"Authorization": f"Bearer {self.s.openai_api_key}"},
            timeout=timeout_s,
        )
        r.raise_for_status()
        msg = r.json()["choices"][0]["message"]
        if msg.get("refusal"):
            raise ValueError("refusal")
        return msg["content"]


class GeminiProvider:
    name = "gemini"
    URL = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"

    def __init__(self, s: Settings, client: httpx.AsyncClient):
        self.s, self.client = s, client

    async def complete(self, system, user, schema, *, writer, temperature, timeout_s):
        body = {
            "systemInstruction": {"parts": [{"text": system}]},
            "contents": [{"role": "user", "parts": [{"text": user}]}],
            "generationConfig": {
                "temperature": temperature,
                "responseMimeType": "application/json",
                "responseJsonSchema": schema,
            },
        }
        r = await self.client.post(
            self.URL.format(model=self.s.gemini_model),
            json=body,
            headers={"x-goog-api-key": self.s.gemini_api_key},
            timeout=timeout_s,
        )
        r.raise_for_status()
        return r.json()["candidates"][0]["content"]["parts"][0]["text"]


class LLMRouter:
    def __init__(self, s: Settings, providers: list[Provider] | None = None):
        self.s = s
        if providers is None:
            client = httpx.AsyncClient()
            providers = []
            if s.openai_api_key:
                providers.append(OpenAIProvider(s, client))
            if s.gemini_api_key:
                providers.append(GeminiProvider(s, client))
        self.providers = providers

    @property
    def available(self) -> bool:
        return bool(self.providers)

    async def call(
        self,
        task: str,
        payload: dict[str, Any],
        *,
        writer: bool = False,
        temperature: float = 0,
        timeout_ms: int | None = None,
        check: Check | None = None,
        model_schema: dict | None = None,
        transform: Callable[[dict], dict] | None = None,
    ) -> LLMResult | None:
        """`payload` is the user message as data (the user's own words live inside a JSON field).

        `model_schema` + `transform` let a task ask the model for an easier shape than the stored one;
        the transformed answer is still validated against the task's reference schema.
        """
        system = system_prompt(task)
        user = json.dumps(payload, ensure_ascii=False)
        out_schema = model_schema or strict_schema(task)
        default = self.s.writer_timeout_ms if writer else self.s.llm_timeout_ms
        timeout_s = (timeout_ms or default) / 1000
        for p in self.providers:
            t0 = time.perf_counter()
            try:
                raw = await asyncio.wait_for(
                    p.complete(
                        system, user, out_schema, writer=writer, temperature=temperature, timeout_s=timeout_s
                    ),
                    timeout_s,
                )
                data = json.loads(raw)
                if transform:
                    data = transform(data)
                jsonschema.validate(data, schema(task))
                problems = check(data) if check else []
                if problems:
                    raise ValueError("checks: " + "; ".join(problems[:5]))
            except (httpx.TimeoutException, TimeoutError):
                reason = "timeout"
            except httpx.HTTPStatusError as e:
                reason = f"http {e.response.status_code}"
            except json.JSONDecodeError:
                reason = "invalid json"
            except jsonschema.ValidationError as e:
                reason = f"schema: {e.validator} at {'/'.join(map(str, e.absolute_path))}"
            except Exception as e:  # network errors, odd payloads, failed checks
                reason = f"{type(e).__name__}: {str(e)[:160]}"
            else:
                ms = round((time.perf_counter() - t0) * 1000)
                log.info("task=%s provider=%s ok latency_ms=%d", task, p.name, ms)
                return LLMResult(data, p.name, ms)
            ms = round((time.perf_counter() - t0) * 1000)
            log.warning("task=%s provider=%s failed latency_ms=%d reason=%s", task, p.name, ms, reason)
        return None
