import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.schemas.predict import UpstreamResponse
from app.services import estimator

client = TestClient(app)
KEY = {"X-Internal-Key": "kunci-uji"}
BODY = {
    "services": ["EASY", "SUEDE"],
    "addons": ["UNYELLOWING"],
    "fulfillment": "pickup",
    "order_date": "2026-12-01",
    "pairs": 2,
}


@pytest.fixture(autouse=True)
def env(monkeypatch):
    monkeypatch.setenv("AI_INTERNAL_KEY", "kunci-uji")
    monkeypatch.setenv("ML_ESTIMATOR_URL", "http://model.invalid/predict")


def test_menerjemahkan_ke_model_dan_kembali_ke_kontrak_prd(monkeypatch):
    sent = {}

    def fake(payload):
        sent.update(payload)
        return UpstreamResponse(model_name="Linear Regression", estimated_days=4)

    monkeypatch.setattr(estimator, "call_model", fake)
    res = client.post("/predict/duration", json=BODY, headers=KEY)
    assert res.status_code == 200
    assert res.json() == {
        "estimated_days": 4,
        "model": "Linear Regression",
        "train_baseline_days": None,
    }
    # SUEDE (hint 4) mengalahkan EASY (hint 2) sebagai layanan utama.
    assert sent == {
        "primary_catalog_code": "DEEP",
        "est_days_hint": 4,
        "total_pairs": 2,
        "addon_count": 1,
        "fulfillment": "pickup",
        "shoe_material": "suede",
        "order_timestamp": "2026-12-01",
    }


@pytest.mark.parametrize("headers", [{}, {"X-Internal-Key": "salah"}])
def test_tanpa_kunci_yang_benar_ditolak(headers):
    assert client.post("/predict/duration", json=BODY, headers=headers).status_code == 401


def test_kunci_server_kosong_menolak_semua(monkeypatch):
    monkeypatch.setenv("AI_INTERNAL_KEY", "")
    res = client.post("/predict/duration", json=BODY, headers={"X-Internal-Key": ""})
    assert res.status_code == 401


def test_layanan_tidak_dikenal_422():
    body = {**BODY, "services": ["SHOE_CLEANER"]}
    assert client.post("/predict/duration", json=body, headers=KEY).status_code == 422


def test_input_tidak_valid_422():
    body = {**BODY, "pairs": 0}
    assert client.post("/predict/duration", json=body, headers=KEY).status_code == 422


def test_model_gagal_menjadi_503(monkeypatch):
    def boom(payload):
        raise TimeoutError

    monkeypatch.setattr(estimator, "call_model", boom)
    assert client.post("/predict/duration", json=BODY, headers=KEY).status_code == 503


@pytest.mark.parametrize("model_days,expected", [(0, 1), (20, 14), (7, 7)])
def test_hasil_model_dibatasi_1_sampai_14(monkeypatch, model_days, expected):
    monkeypatch.setattr(
        estimator,
        "call_model",
        lambda p: UpstreamResponse(model_name="m", estimated_days=model_days),
    )
    res = client.post("/predict/duration", json=BODY, headers=KEY)
    assert res.json()["estimated_days"] == expected


def test_pasang_di_atas_30_dipotong_bukan_ditolak(monkeypatch):
    sent = {}

    def fake(payload):
        sent.update(payload)
        return UpstreamResponse(model_name="m", estimated_days=10)

    monkeypatch.setattr(estimator, "call_model", fake)
    res = client.post("/predict/duration", json={**BODY, "pairs": 45}, headers=KEY)
    assert res.status_code == 200
    assert sent["total_pairs"] == 30


def test_semua_layanan_katalog_terpetakan():
    services = ["EASY", "MEDIUM", "DEEP", "WHITE", "LEATHER", "SUEDE", "BOOTS", "KIDS", "EXPRESS"]
    assert set(estimator.SERVICE_MAP) == set(services)
