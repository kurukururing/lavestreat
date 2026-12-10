import hmac
import logging
import os

from fastapi import APIRouter, Depends, Header, HTTPException

from app.schemas.predict import DurationRequest, DurationResponse
from app.services import estimator

logger = logging.getLogger(__name__)


def require_internal_key(x_internal_key: str = Header(default="")) -> None:
    expected = os.getenv("AI_INTERNAL_KEY", "")
    # Kunci kosong di server berarti semua permintaan ditolak, bukan diterima.
    if not expected or not hmac.compare_digest(x_internal_key, expected):
        raise HTTPException(status_code=401, detail="Unauthorized")


router = APIRouter(dependencies=[Depends(require_internal_key)])


@router.post("/predict/duration", response_model=DurationResponse)
def predict_duration(req: DurationRequest) -> DurationResponse:
    try:
        payload = estimator.to_model_input(req)
    except estimator.UnknownService as err:
        raise HTTPException(status_code=422, detail=f"Layanan tidak dikenal: {err}") from err
    try:
        result = estimator.call_model(payload)
    except Exception as err:
        # Tanpa payload di log: cukup jenis galat (aturan 10, tanpa PII).
        logger.warning("model estimasi gagal: %s", type(err).__name__)
        raise HTTPException(status_code=503, detail="Model estimasi tidak tersedia") from err
    # Batas 1–14 di sini (ARCHITECTURE 6.2) agar tidak bergantung pada batas internal model.
    days = min(max(result.estimated_days, 1), 14)
    return DurationResponse(estimated_days=days, model=result.model_name)
