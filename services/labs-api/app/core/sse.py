"""Shared Server-Sent Events (SSE) formatting and incremental JSON string extraction."""
from __future__ import annotations

import asyncio
import json
import re
from typing import Any, AsyncIterator, Dict, List


SSE_HEADERS = {
    "Cache-Control": "no-cache, no-transform",
    "Connection": "keep-alive",
    "X-Accel-Buffering": "no",
}


def format_sse(event: str, data: Dict[str, Any]) -> str:
    payload = json.dumps(data, default=str, ensure_ascii=False)
    return f"event: {event}\ndata: {payload}\n\n"


def chunk_text_for_stream(text: str, words_per_chunk: int = 3) -> List[str]:
    """Split text into natural word+whitespace chunks for smooth fallback streaming."""
    if not text:
        return []
    tokens = re.findall(r"\S+\s*|\s+", text)
    if not tokens:
        return [text]
    return [
        "".join(tokens[i : i + words_per_chunk])
        for i in range(0, len(tokens), words_per_chunk)
    ]


async def iter_smooth_chunks(
    text: str, *, words_per_chunk: int = 3, delay_s: float = 0.015
) -> AsyncIterator[str]:
    chunks = chunk_text_for_stream(text, words_per_chunk=words_per_chunk)
    for idx, chunk in enumerate(chunks):
        yield chunk
        if delay_s > 0 and idx + 1 < len(chunks):
            await asyncio.sleep(delay_s)


class JsonStringFieldStreamer:
    """Incrementally extracts and unescapes a target JSON string field while streaming."""

    def __init__(self, field_name: str) -> None:
        self._key_token = f'"{field_name}"'
        self._buffer = ""
        self._state = "seeking_key"  # seeking_key | seeking_quote | reading | done
        self._escaped = False
        self._unicode_buf = ""
        self.emitted_any = False

    def feed(self, chunk: str) -> str:
        if self._state == "done" or not chunk:
            return ""
        out: List[str] = []
        if self._state in ("seeking_key", "seeking_quote"):
            self._buffer += chunk
            if self._state == "seeking_key":
                pos = self._buffer.find(self._key_token)
                if pos == -1:
                    if len(self._buffer) > len(self._key_token) + 8:
                        self._buffer = self._buffer[-(len(self._key_token) + 8) :]
                    return ""
                self._buffer = self._buffer[pos + len(self._key_token) :]
                self._state = "seeking_quote"

            if self._state == "seeking_quote":
                colon = self._buffer.find(":")
                if colon == -1:
                    return ""
                after_colon = self._buffer[colon + 1 :]
                quote = after_colon.find('"')
                if quote == -1:
                    return ""
                rest = after_colon[quote + 1 :]
                self._buffer = ""
                self._state = "reading"
                chunk = rest
            else:
                return ""

        for ch in chunk:
            if self._state != "reading":
                break
            if self._unicode_buf:
                self._unicode_buf += ch
                if len(self._unicode_buf) == 5:
                    hex_part = self._unicode_buf[1:]
                    try:
                        out.append(chr(int(hex_part, 16)))
                    except ValueError:
                        pass
                    self._unicode_buf = ""
                continue
            if self._escaped:
                self._escaped = False
                if ch == "n":
                    out.append("\n")
                elif ch == "t":
                    out.append("\t")
                elif ch == "r":
                    out.append("\r")
                elif ch in ('"', "\\", "/"):
                    out.append(ch)
                elif ch == "u":
                    self._unicode_buf = "u"
                else:
                    out.append(ch)
                continue
            if ch == "\\":
                self._escaped = True
                continue
            if ch == '"':
                self._state = "done"
                break
            out.append(ch)

        emitted = "".join(out)
        if emitted:
            self.emitted_any = True
        return emitted
