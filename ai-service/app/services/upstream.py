"""Klien HTTP ke API tim Gen AI (`/predict`, `/aftercare`, `/extract-chat`)."""

import json
import os
import urllib.parse
import urllib.request

# Di bawah AI_TIMEOUT_MS Express (10 detik) agar Express menerima 503, bukan timeout sendiri.
TIMEOUT_S = 8


def post(path: str, payload: dict) -> bytes:
    """POST JSON ke `path` di host ML_ESTIMATOR_URL. Galat jaringan atau status non-2xx melempar."""
    # shortcut: ketiga endpoint diasumsikan satu host dengan ML_ESTIMATOR_URL,
    # tambah env sendiri bila host dipisah.
    url = urllib.parse.urljoin(os.environ["ML_ESTIMATOR_URL"], path)
    request = urllib.request.Request(
        url,
        data=json.dumps(payload).encode(),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(request, timeout=TIMEOUT_S) as res:
        return res.read()
