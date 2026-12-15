"""Penerjemah kontrak PRD 13.4 ke API tim Gen AI (host ML_ESTIMATOR_URL)."""

from app.schemas.predict import DurationRequest, UpstreamResponse
from app.services import upstream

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

# Nama tampilan dari shared/src (CATALOG) agar draf after-care menyebut layanan asli (AC-06.3),
# bukan kode model seperti DEEP.
SERVICE_NAMES: dict[str, str] = {
    "EASY": "Easy Clean",
    "MEDIUM": "Medium Clean",
    "KIDS": "Kids Shoes",
    "DEEP": "Deep Clean",
    "WHITE": "White Clean",
    "LEATHER": "Leather Clean",
    "SUEDE": "Suede Clean",
    "BOOTS": "Boots Clean",
    "EXPRESS": "Express Clean",
}


class UnknownService(ValueError):
    pass


def primary_service(services: list[str]) -> tuple[str, int, str]:
    """Layanan dengan hint terlama menjadi layanan utama (model hanya terima satu)."""
    unknown = [s for s in services if s not in SERVICE_MAP]
    if unknown:
        raise UnknownService(unknown[0])
    return SERVICE_MAP[max(services, key=lambda s: SERVICE_MAP[s][1])]


def to_model_input(req: DurationRequest) -> dict:
    code, hint, material = primary_service(req.services)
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
    """POST /predict. Galat jaringan, status non-2xx, atau respons tak valid melempar."""
    return UpstreamResponse.model_validate_json(upstream.post("predict", payload))
