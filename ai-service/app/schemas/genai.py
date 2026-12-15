from typing import Annotated

from pydantic import BaseModel, Field, StringConstraints

Short = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=40)]
# Setara batas teks chat agar kutipan panjang dari model tidak berubah menjadi 503.
Text = Annotated[str, StringConstraints(max_length=2000)]


class AftercareRequest(BaseModel):
    """Kontrak PRD 13.4 dari Express: hanya nama depan, layanan, catatan bahan (AC-06.3)."""

    first_name: Short
    services: list[Short] = Field(min_length=1, max_length=20)
    material_notes: list[Short] = Field(default_factory=list, max_length=10)


class AftercareResponse(BaseModel):
    message: str
    # Express menyimpannya di aftercare_messages.model_name. Dari GEMINI_MODEL karena API Gen AI
    # tidak menyebut nama modelnya.
    model: str


class UpstreamAftercare(BaseModel):
    """Respons POST /aftercare API tim Gen AI (hanya field yang dipakai)."""

    message: str = Field(min_length=1)
    source: str = Field(min_length=1, max_length=100)


class ExtractRequest(BaseModel):
    text: str = Field(min_length=1, max_length=2000)


class ExtractedOrder(BaseModel):
    """Field mentah hasil ekstraksi; pemetaan ke katalog dan form dilakukan Express (ADM-18)."""

    customer_name: Text | None = None
    phone_number: Text | None = None
    shoe_item: Text | None = None
    shoe_material: Text | None = None
    primary_catalog_code: Text | None = None
    addon_names: list[Text] = Field(default_factory=list, max_length=10)
    delivery_method: Text | None = None
    target_date: Text | None = None
    extra_notes: Text | None = None


class UpstreamExtract(BaseModel):
    """Respons POST /extract-chat API tim Gen AI (hanya field yang dipakai)."""

    data: ExtractedOrder
