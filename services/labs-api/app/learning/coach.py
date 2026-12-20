"""Async card-selector coach for Temple Classroom knowledge checks."""
from __future__ import annotations

import json
import os
from typing import List, Tuple
import httpx

from app.core.http_client import http_pool


async def choose_explanation(
    question: str, correct: bool, options: List[str]
) -> Tuple[str, str]:
    """Select one reviewed teaching card via optional provider; never sends learner code."""
    key = os.getenv("OPENAI_API_KEY")
    model = os.getenv("CODYSSEY_COACH_MODEL")
    if not key or not model:
        return options[0], "rule-based"

    body = {
        "model": model,
        "store": False,
        "max_output_tokens": 96,
        "instructions": "Select the most useful pedagogical card. Reply with one card number only.",
        "input": json.dumps(
            {"question": question, "correct": correct, "cards": dict(enumerate(options))}
        ),
    }
    try:
        client = http_pool.get_client()
        response = await client.post(
            "https://api.openai.com/v1/responses",
            json=body,
            headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
            timeout=3.0,
        )
        if response.status_code == 200:
            result = response.json()
            for item in result.get("output", []):
                for content in item.get("content", []):
                    value = str(content.get("text", "")).strip()
                    if content.get("type") == "output_text" and value in {
                        str(i) for i in range(len(options))
                    }:
                        return options[int(value)], "AI-selected"
    except (httpx.HTTPError, ValueError, TypeError, AttributeError, KeyError):
        pass
    return options[0], "rule-based"
