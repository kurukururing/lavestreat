"""Penerjemah kontrak PRD 13.4 ke model estimasi tim Gen AI (ML_ESTIMATOR_URL)."""

import json
import os
import urllib.request

from app.schemas.predict import DurationRequest, UpstreamResponse

# Kode katalog → (kode model, est_days_hint, bahan sepatu). Model hanya mengenal
# FAST/DEEP/EXPRESS/UNYELLOW/REPAINT/REGLUE, jadi layanan lain dipetakan ke yang terdekat.
# Hint disalin dari backend/prisma/catalog.js karena ai-service tidak boleh akses DB.
# shortcut: tabel ini harus diubah manual bila katalog atau model berubah.
SERVICE_MAP: dict[str, tuple[str, int, str]] = {
    "EASY": ("FAST", 2, "canvas"),
    "MEDIUM": ("FAST", 3, "canvas"),
    "KIDS": ("FAST", 2, "canvas"),
    "DEEP": ("DEEP", 3, "canvas"),
    "WHITE": ("DEEP", 3, "canvas"),
    "LEATHER": ("DEEP", 4, "leather"),
    "SUEDE": ("DEEP", 4, "suede"),
    "BOOTS": ("DEEP", 4, "leather"),
    "EXPRESS": ("EXPRESS", 1, "canvas"),
}

# Di bawah AI_TIMEOUT_MS Express (10 detik) agar Express menerima 503, bukan timeout sendiri.
UPSTREAM_TIMEOUT_S = 8


class UnknownService(ValueError):
    pass


def to_model_input(req: DurationRequest) -> dict:
    """Pilih layanan dengan hint terlama sebagai layanan utama (model hanya terima satu)."""
    unknown = [s for s in req.services if s not in SERVICE_MAP]
    if unknown:
        raise UnknownService(unknown[0])
    primary = max(req.services, key=lambda s: SERVICE_MAP[s][1])
    code, hint, material = SERVICE_MAP[primary]
    # dirt_level dan active_queue_count tidak ada di PRD, jadi memakai default model.
    return {
        "primary_catalog_code": code,
        "est_days_hint": hint,
        # Model menolak > 30 pasang; pesanan sebesar itu tetap dapat estimasi, bukan fallback.
        "total_pairs": min(req.pairs, 30),
        "addon_count": len(req.addons),
        "fulfillment": req.fulfillment,
        "shoe_material": material,
        "order_timestamp": req.order_date.isoformat(),
    }


def call_model(payload: dict) -> UpstreamResponse:
    """POST ke ML_ESTIMATOR_URL. Galat jaringan, status non-2xx, atau respons tak valid melempar."""
    url = os.environ["ML_ESTIMATOR_URL"]
    request = urllib.request.Request(
        url,
        data=json.dumps(payload).encode(),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(request, timeout=UPSTREAM_TIMEOUT_S) as res:
        return UpstreamResponse.model_validate_json(res.read())
