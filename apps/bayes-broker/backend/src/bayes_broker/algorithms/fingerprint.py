"""The identity of a configured algorithm.

An algorithm plus its entire configuration is a fixed algorithm. Its fingerprint is a
SHA-256 over the algorithm's key and version and the canonical JSON of the
configuration, so any change to any setting yields a different fingerprint.
Portable: stdlib only, Python 3.11.
"""

from __future__ import annotations

import hashlib

from .serialization import canonical_json


def fingerprint(algorithm_key: str, version: str, parameters: object) -> str:
    payload = canonical_json(
        {"algorithm": algorithm_key, "version": version, "parameters": parameters}
    )
    return hashlib.sha256(payload.encode()).hexdigest()
