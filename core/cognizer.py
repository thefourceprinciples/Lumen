from __future__ import annotations
import json
import os
import time
from typing import Dict, Any, Sequence
from core.regulator import RegulatorDirective
from core.pareto_router import ParetoKleeneRouter


SYSTEM_DIRECTIVE = """You are Lumen, a homeostatic autonomous agent governed by the Fource regulator.
Respond ONLY with valid JSON containing these exact keys:
- "status": "OK"
- "summary": concise description of reasoning or action taken
- "invariants_added": list of verified facts or rules learned (strings)
- "corrections": list of errors resolved or falsified (strings)
- "artifacts_modified": list of files or records updated (strings)
- "return_path": next deterministic trigger or state ("IDLE", "VERIFY", "COMPRESS", or "CONTINUE")
"""

DEFAULT_MODEL_CHAIN = (
    "gemini-3.8-flash",
    "gemini-3.8-flash-lite",
    "gemini-3.5-flash",
)

GEMINI_ROUTER = ParetoKleeneRouter(
    [
        {
            "name": DEFAULT_MODEL_CHAIN[0],
            "base_coherence": 0.94,
            "latency_ms": 720,
            "congestion_weight": 0.90,
        },
        {
            "name": DEFAULT_MODEL_CHAIN[1],
            "base_coherence": 0.88,
            "latency_ms": 430,
            "congestion_weight": 0.45,
        },
        {
            "name": DEFAULT_MODEL_CHAIN[2],
            "base_coherence": 0.91,
            "latency_ms": 1180,
            "congestion_weight": 0.70,
        },
    ]
)


def build_gemini_cognizer(
    model_chain: Sequence[str] = DEFAULT_MODEL_CHAIN,
    max_latency_ms: float = 15000.0,
    router: ParetoKleeneRouter | None = None,
):
    """Returns a resilient CognitiveFn with automatic fallback across Gemini models."""
    candidate_models = tuple(model_chain)
    if router is None:
        router = (
            GEMINI_ROUTER
            if candidate_models == DEFAULT_MODEL_CHAIN
            else ParetoKleeneRouter(
                [
                    {
                        "name": model,
                        "base_coherence": 0.90 - index * 0.02,
                        "latency_ms": 600.0 + index * 350.0,
                        "congestion_weight": 0.55 + index * 0.15,
                    }
                    for index, model in enumerate(candidate_models)
                ]
            )
        )

    def cognizer(
        context_packet: Dict[str, Any], directive: RegulatorDirective
    ) -> Dict[str, Any]:
        api_key = os.environ.get("GEMINI_API_KEY")
        if not api_key:
            raise RuntimeError("Missing GEMINI_API_KEY environment variable.")

        from google import genai
        from google.genai import types
        from google.genai import errors

        client = genai.Client(api_key=api_key)
        prompt = (
            f"REGULATOR_MODE: {directive.mode}\n"
            f"REASON: {directive.reason}\n"
            f"CONTEXT_PACKET:\n{json.dumps(context_packet, indent=2)}"
        )

        last_err: Exception | None = None
        ordered_models = router.select_optimal_chain(
            max_latency_ms=max_latency_ms,
            candidates=candidate_models,
        )
        if not ordered_models:
            ordered_models = router.select_optimal_chain(candidates=candidate_models)
        for idx, model_name in enumerate(ordered_models):
            started = time.monotonic()
            try:
                response = client.models.generate_content(
                    model=model_name,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        system_instruction=SYSTEM_DIRECTIVE,
                        temperature=directive.temperature,
                        max_output_tokens=directive.max_output_tokens,
                        response_mime_type="application/json",
                    ),
                )
                result = json.loads(response.text)
                router.update_telemetry(
                    model_name,
                    (time.monotonic() - started) * 1000.0,
                    success=True,
                )
                return result
            except Exception as exc:
                last_err = exc
                router.update_telemetry(
                    model_name,
                    (time.monotonic() - started) * 1000.0,
                    success=False,
                )
                time.sleep(2 ** idx)
                continue

        raise RuntimeError(f"All models in fallback chain failed: {last_err}")

    return cognizer
