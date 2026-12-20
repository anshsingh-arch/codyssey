"""Shared document encoding, decoding, and Mongo-compatible filter evaluation."""
from __future__ import annotations

from datetime import datetime
import re
from typing import Any, Dict


def encode_value(obj: Any) -> Any:
    if isinstance(obj, datetime):
        return {"__codyssey_dt__": obj.isoformat()}
    if isinstance(obj, dict):
        return {k: encode_value(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [encode_value(v) for v in obj]
    return obj


def decode_value(obj: Any) -> Any:
    if isinstance(obj, dict):
        if len(obj) == 1 and "__codyssey_dt__" in obj:
            try:
                return datetime.fromisoformat(obj["__codyssey_dt__"])
            except ValueError:
                return obj["__codyssey_dt__"]
        return {k: decode_value(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [decode_value(v) for v in obj]
    return obj


def match_filter(doc: Dict[str, Any], filt: Dict[str, Any]) -> bool:
    if not filt:
        return True
    for key, val in filt.items():
        if key == "$or":
            if not any(match_filter(doc, sub) for sub in val):
                return False
            continue
        doc_val = doc.get(key)
        if isinstance(val, dict):
            for op, target in val.items():
                if op == "$in":
                    if isinstance(doc_val, list):
                        if not any(item in target for item in doc_val):
                            return False
                    elif doc_val not in target:
                        return False
                elif op == "$regex":
                    flags = re.IGNORECASE if val.get("$options") == "i" else 0
                    if not re.search(target, str(doc_val or ""), flags):
                        return False
                elif op == "$gte":
                    if doc_val is None or doc_val < target:
                        return False
                elif op == "$lte":
                    if doc_val is None or doc_val > target:
                        return False
                elif op == "$ne":
                    if doc_val == target:
                        return False
        else:
            if isinstance(doc_val, list) and not isinstance(val, list):
                if val not in doc_val:
                    return False
            elif doc_val != val:
                return False
    return True
