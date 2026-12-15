import json

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services import estimator, upstream

client = TestClient(app)
KEY = {"X-Internal-Key": "kunci-uji"}
AFTERCARE = {"first_name": "Budi", "services": ["EASY", "SUEDE"], "material_notes": []}


@pytest.fixture(autouse=True)
def env(monkeypatch):
    monkeypatch.setenv("AI_INTERNAL_KEY", "kunci-uji")
    monkeypatch.setenv("ML_ESTIMATOR_URL", "http://model.invalid/predict")
    monkeypatch.delenv("GEMINI_MODEL", raising=False)


def fake_upstream(monkeypatch, body):
    calls = []

    def fake(path, payload):
        calls.append((path, payload))
        return json.dumps(body).encode()

    monkeypatch.setattr(upstream, "post", fake)
    return calls


def test_aftercare_hanya_nama_depan_dan_layanan(monkeypatch):
    calls = fake_upstream(
        monkeypatch, {"order_code": "-", "message": "Halo Kak Budi", "source": "genai"}
    )
    res = client.post("/generate/aftercare", json=AFTERCARE, headers=KEY)
    assert res.status_code == 200
    assert res.json() == {"message": "Halo Kak Budi", "model": "gen-ai-team"}
    # SUEDE (hint 4) jadi layanan utama; kode pesanan asli tidak pernah dikirim (AC-06.3).
    assert calls == [
        (
            "aftercare",
            {
                "customer_name": "Budi",
                "order_code": "-",
                "primary_catalog_code": "DEEP",
                "shoe_material": "suede",
                "extra_notes": "Layanan: Easy Clean, Suede Clean",
            },
        )
    ]


def test_aftercare_nama_model_dari_gemini_model(monkeypatch):
    monkeypatch.setenv("GEMINI_MODEL", "gemini-uji")
    fake_upstream(monkeypatch, {"message": "x", "source": "genai"})
    res = client.post("/generate/aftercare", json=AFTERCARE, headers=KEY)
    assert res.json()["model"] == "gemini-uji"


def test_aftercare_template_fallback_menjadi_503(monkeypatch):
    # Template cadangan API Gen AI bukan draf AI (ARCHITECTURE 6.4, AC-06.6).
    fake_upstream(monkeypatch, {"message": "Terima kasih", "source": "fallback"})
    assert client.post("/generate/aftercare", json=AFTERCARE, headers=KEY).status_code == 503


def test_semua_layanan_punya_nama():
    assert set(estimator.SERVICE_NAMES) == set(estimator.SERVICE_MAP)


def test_aftercare_catatan_bahan_mengalahkan_peta(monkeypatch):
    calls = fake_upstream(monkeypatch, {"message": "x", "source": "genai"})
    body = {**AFTERCARE, "material_notes": ["mesh"]}
    client.post("/generate/aftercare", json=body, headers=KEY)
    assert calls[0][1]["shoe_material"] == "mesh"


def test_aftercare_bahan_tak_diketahui_tidak_disebut(monkeypatch):
    # Deep Clean tidak menyiratkan bahan; "canvas" hanya tebakan untuk model estimasi.
    calls = fake_upstream(monkeypatch, {"message": "x", "source": "genai"})
    body = {**AFTERCARE, "services": ["DEEP"]}
    client.post("/generate/aftercare", json=body, headers=KEY)
    sent = calls[0][1]
    assert sent["shoe_material"] == "canvas"  # wajib di API Gen AI
    assert sent["extra_notes"] == (
        "Layanan: Deep Clean. Bahan sepatu tidak diketahui, jangan menyebut bahan sepatu."
    )


def test_extract_meneruskan_teks_dan_tanggal_wib(monkeypatch):
    data = {"customer_name": "Budi", "primary_catalog_code": "DEEP", "addon_names": []}
    calls = fake_upstream(monkeypatch, {"model": "m", "latency_sec": 1.0, "data": data})
    res = client.post("/extract/order", json={"text": "cuci 1 pasang"}, headers=KEY)
    assert res.status_code == 200
    assert res.json()["customer_name"] == "Budi"
    assert res.json()["phone_number"] is None
    path, payload = calls[0]
    assert path == "extract-chat"
    assert payload["chat_text"] == "cuci 1 pasang"
    assert len(payload["reference_date"]) == 10


@pytest.mark.parametrize(
    "path,body",
    [("/generate/aftercare", AFTERCARE), ("/extract/order", {"text": "halo"})],
)
def test_tanpa_kunci_ditolak(path, body):
    assert client.post(path, json=body).status_code == 401


@pytest.mark.parametrize(
    "path,body",
    [("/generate/aftercare", AFTERCARE), ("/extract/order", {"text": "halo"})],
)
def test_upstream_gagal_atau_respons_salah_503(monkeypatch, path, body):
    def boom(p, payload):
        raise TimeoutError

    monkeypatch.setattr(upstream, "post", boom)
    assert client.post(path, json=body, headers=KEY).status_code == 503
    monkeypatch.setattr(upstream, "post", lambda p, payload: b'{"salah": 1}')
    assert client.post(path, json=body, headers=KEY).status_code == 503


def test_input_tidak_valid_422():
    assert client.post("/extract/order", json={"text": ""}, headers=KEY).status_code == 422
    body = {**AFTERCARE, "services": ["SHOE_CLEANER"]}
    assert client.post("/generate/aftercare", json=body, headers=KEY).status_code == 422


def test_url_upstream_satu_host_dengan_ml_estimator_url(monkeypatch):
    seen = []

    class Res:
        def __enter__(self):
            return self

        def __exit__(self, *a):
            return False

        def read(self):
            return b"{}"

    def fake_urlopen(request, timeout):
        seen.append(request.full_url)
        return Res()

    monkeypatch.setattr(upstream.urllib.request, "urlopen", fake_urlopen)
    upstream.post("predict", {})
    upstream.post("aftercare", {})
    assert seen == ["http://model.invalid/predict", "http://model.invalid/aftercare"]
