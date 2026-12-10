from datetime import date
from typing import Literal

from pydantic import BaseModel, Field


class DurationRequest(BaseModel):
    """Kontrak PRD 13.4 dari Express."""

    services: list[str] = Field(min_length=1, max_length=20)
    addons: list[str] = Field(default_factory=list, max_length=10)
    fulfillment: Literal["pickup", "dropoff"]
    order_date: date
    # 200 = 20 baris × qty 10 (shared/src/schemas/order.js). Batas 30 model dipotong di estimator.
    pairs: int = Field(ge=1, le=200)


class DurationResponse(BaseModel):
    estimated_days: int
    model: str
    # Model tim Gen AI tidak mengembalikan rata-rata data latih, jadi selalu null.
    train_baseline_days: float | None = None


class UpstreamResponse(BaseModel):
    """Respons POST /predict milik ML_ESTIMATOR_URL (hanya field yang dipakai)."""

    model_name: str = Field(min_length=1, max_length=100)
    estimated_days: int
