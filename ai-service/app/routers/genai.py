import logging
import os
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException

from app.routers.predict import require_internal_key
from app.schemas.genai import (
    AftercareRequest,
    AftercareResponse,
    ExtractedOrder,
    ExtractRequest,
    UpstreamAftercare,
    UpstreamExtract,
)
from app.services import estimator, upstream

logger = logging.getLogger(__name__)
router = APIRouter(dependencies=[Depends(require_internal_key)])

# Asia/Jakarta tanpa DST, jadi offset tetap cukup dan tidak butuh paket tzdata di Windows.
WIB = timezone(timedelta(hours=7))


def _upstream_failed(err: Exception) -> HTTPException:
    # Tanpa payload di log: cukup jenis galat (aturan 10, tanpa PII).
    logger.warning("API Gen AI gagal: %s", type(err).__name__)
    return HTTPException(status_code=503, detail="Layanan AI tidak tersedia")


@router.post("/generate/aftercare", response_model=AftercareResponse)
def generate_aftercare(req: AftercareRequest) -> AftercareResponse:
    try:
        code, _, material = estimator.primary_service(req.services)
    except estimator.UnknownService as err:
        raise HTTPException(status_code=422, detail=f"Layanan tidak dikenal: {err}") from err
    # Nama layanan lewat extra_notes karena primary_catalog_code API hanya mengenal kode model.
    names = ", ".join(dict.fromkeys(estimator.SERVICE_NAMES[s] for s in req.services))
    # "canvas" di SERVICE_MAP hanya tebakan untuk fitur model estimasi. Bahan dianggap diketahui
    # bila ada catatan bahan atau layanannya khusus bahan (Suede, Leather, Boots).
    known = req.material_notes[0] if req.material_notes else None
    if not known and material != "canvas":
        known = material
    notes = f"Layanan: {names}"
    if not known:
        notes += ". Bahan sepatu tidak diketahui, jangan menyebut bahan sepatu."
    payload = {
        "customer_name": req.first_name,
        # Wajib di API Gen AI tetapi tidak dipakai di isi pesan; kode asli tidak dikirim (AC-06.3).
        "order_code": "-",
        "primary_catalog_code": code,
        # Wajib dan berupa enum di API Gen AI, jadi tetap diisi; larangan menyebutnya ada di notes.
        "shoe_material": known or "canvas",
        "extra_notes": notes,
    }
    try:
        res = UpstreamAftercare.model_validate_json(upstream.post("aftercare", payload))
    except Exception as err:
        raise _upstream_failed(err) from err
    # "fallback" = template saat Gemini gagal atau kuota habis. ARCHITECTURE 6.4: itu
    # AI_UNAVAILABLE, bukan draf AI yang disimpan.
    if res.source != "genai":
        raise _upstream_failed(ValueError(f"source={res.source}"))
    return AftercareResponse(message=res.message, model=os.getenv("GEMINI_MODEL") or "gen-ai-team")


@router.post("/extract/order", response_model=ExtractedOrder)
def extract_order(req: ExtractRequest) -> ExtractedOrder:
    payload = {"chat_text": req.text, "reference_date": datetime.now(WIB).date().isoformat()}
    try:
        return UpstreamExtract.model_validate_json(upstream.post("extract-chat", payload)).data
    except Exception as err:
        raise _upstream_failed(err) from err
