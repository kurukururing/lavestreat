import hashlib
import math
import re
import uuid
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

import numpy as np
import pandas as pd

# --------------------------------------------------------------------------------------
# Konfigurasi
# --------------------------------------------------------------------------------------

SEED = 20260101
N_ORDERS = 3000
START_DATE = date(2026, 1, 1)
END_DATE = date(2026, 12, 3)
WIB = timezone(timedelta(hours=7), "WIB")
# Semua kejadian setelah titik ini dibuang, sehingga status akhir = keadaan pada 3 Des 2026.
SNAPSHOT = datetime(2026, 12, 3, 23, 59, 59, 999000, tzinfo=WIB)
DATA_DIR = Path(__file__).resolve().parent.parent / "data"

# --------------------------------------------------------------------------------------
# Konstanta dari shared/ (jangan diubah sepihak)
# --------------------------------------------------------------------------------------

# code -> (type, name, price_idr). Urutan dan nilai sama dengan shared/catalog.js (BR-01).
CATALOG = {
    "EASY": ("service", "Easy Clean", 15000),
    "MEDIUM": ("service", "Medium Clean", 20000),
    "DEEP": ("service", "Deep Clean", 25000),
    "WHITE": ("service", "White Clean", 35000),
    "LEATHER": ("service", "Leather Clean", 45000),
    "SUEDE": ("service", "Suede Clean", 50000),
    "BOOTS": ("service", "Boots Clean", 50000),
    "KIDS": ("service", "Kids Shoes", 30000),
    "EXPRESS": ("service", "Express Clean", 35000),
    "UNYELLOWING": ("addon", "Unyellowing Treat", 25000),
    "FASTTRACK": ("addon", "Fast Track", 15000),
    "SHOE_CLEANER": ("product", "Shoe Cleaner", 15000),
    "SHOE_REFRESHER": ("product", "Shoe Refresher", 20000),
}
SHIPPING = {"sidoarjo": 5000, "surabaya": 10000, "dropoff": 0}  # BR-03

ORDER_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"  # BR-07
ORDER_CODE_LENGTH = 8
# BR-05: kode slot -> jam mulai (WIB), dipakai agar jadwal hari-H tidak di masa lalu.
SLOT_START_HOUR = {"morning": 9, "noon": 13, "evening": 16}
MAX_ADVANCE_DAYS = 30  # AC-01.4

# --------------------------------------------------------------------------------------
# Parameter dummy buatan generator ini (bukan aturan bisnis)
# --------------------------------------------------------------------------------------

SERVICE_WEIGHTS = {
    "EASY": 14, "MEDIUM": 18, "DEEP": 22, "WHITE": 12, "LEATHER": 7,
    "SUEDE": 6, "BOOTS": 5, "KIDS": 6, "EXPRESS": 10,
}  # fmt: skip
# Dasar lama pengerjaan (hari) per layanan, hanya untuk membangkitkan estimasi/durasi dummy.
BASE_DAYS = {
    "EASY": 2, "MEDIUM": 3, "DEEP": 4, "WHITE": 5, "LEATHER": 5,
    "SUEDE": 6, "BOOTS": 5, "KIDS": 3, "EXPRESS": 1,
}  # fmt: skip
PRODUCTS = ["SHOE_CLEANER", "SHOE_REFRESHER"]
WEEKDAY_WEIGHT = [1.0, 0.95, 0.95, 1.0, 1.1, 1.35, 1.25]  # Senin..Minggu
HOUR_WEIGHTS = [
    0.3, 0.15, 0.1, 0.1, 0.15, 0.4, 1, 2, 3, 4, 5, 5,
    5, 4, 3.5, 3.5, 4, 5, 6, 8, 9, 8, 5, 2,
]  # fmt: skip

FIRST_NAMES = [
    "Budi", "Sari", "Andi", "Dewi", "Rizky", "Putri", "Agus", "Siti", "Dimas", "Ayu",
    "Fajar", "Nadia", "Eko", "Rina", "Bayu", "Wulan", "Hendra", "Yoga", "Intan", "Reza",
    "Maya", "Fikri", "Citra", "Arif", "Dian", "Galih", "Novi", "Taufik", "Anisa", "Bagas",
    "Tika", "Hadi", "Vina", "Rafi", "Mega", "Joko", "Laras", "Irfan", "Salsa", "Yusuf",
]  # fmt: skip
LAST_NAMES = [
    "Santoso", "Wijaya", "Pratama", "Saputra", "Kusuma", "Hidayat", "Nugroho", "Rahmawati",
    "Setiawan", "Permata", "Utomo", "Susanto", "Lestari", "Hartono", "Firmansyah", "Purnomo",
    "Cahyono", "Wibowo", "Handoko", "Maharani", "Ramadhan", "Kurniawan", "Anggraini",
    "Prasetyo", "Suryanto", "Gunawan", "Fitriani", "Mahendra", "Syahputra", "Safitri",
]  # fmt: skip
STREETS = [
    "Mawar", "Melati", "Kenanga", "Dahlia", "Anggrek", "Cempaka", "Flamboyan", "Kamboja",
    "Sakura", "Teratai", "Pahlawan", "Merdeka", "Veteran", "Diponegoro", "Ahmad Yani",
]  # fmt: skip
DISTRICTS = {
    "sidoarjo": ["Waru", "Gedangan", "Taman", "Buduran", "Candi", "Sedati", "Krian", "Sidoarjo"],
    "surabaya": [
        "Gubeng", "Rungkut", "Wonokromo", "Tegalsari", "Sukolilo", "Mulyorejo",
        "Tandes", "Wiyung", "Gayungan", "Genteng",
    ],
}  # fmt: skip
AREA_CENTER = {"sidoarjo": (-7.4478, 112.7183), "surabaya": (-7.2575, 112.7521)}
CUSTOMER_NOTES = [
    "Tolong hati-hati di bagian sol",
    "Sepatu ada noda tinta di sisi kiri",
    "Mohon dijemput sore hari",
    "Hubungi via WhatsApp sebelum jemput",
    "Sol agak lepas sedikit",
    "Jangan pakai sikat keras",
    "Ada noda kopi di bagian depan",
    "Sepatu baru dipakai sekali, noda ringan",
]
INTERNAL_NOTES = [
    "Noda membandel, perlu dua kali proses",
    "Lem sol perlu perbaikan ringan, sudah info ke pelanggan",
    "Pelanggan langganan",
    "Bahan sensitif, pakai cairan khusus",
    "Sudah konfirmasi via WhatsApp",
]
CANCEL_REASONS = [
    "Pelanggan membatalkan pesanan",
    "Jadwal tidak cocok",
    "Sepatu tidak jadi dititipkan",
    "Salah memilih layanan",
    "Pesanan ganda",
    "Di luar jangkauan area jemput",
    "Pelanggan tidak dapat dihubungi",
]
CORRECTION_NOTES = [
    "Salah klik status, dikembalikan ke Diterima",
    "Koreksi: pengerjaan belum mulai",
]
IP_POOL = [f"{p}.{i}" for p in ("192.0.2", "198.51.100", "203.0.113") for i in range(1, 255)]

CODE_RE = re.compile(rf"^LS-[{ORDER_CODE_ALPHABET}]{{{ORDER_CODE_LENGTH}}}$")
ALPHABET_ARR = np.array(list(ORDER_CODE_ALPHABET))

CUSTOMER_COLS = ["id", "name", "phone_e164", "email", "created_at", "updated_at"]
ORDER_COLS = [
    "id", "code", "customer_id", "source", "order_type", "status", "customer_name_snapshot",
    "fulfillment", "area", "scheduled_date", "scheduled_slot", "address_text", "lat", "lng",
    "customer_notes", "internal_notes", "subtotal_idr", "shipping_idr", "total_idr",
    "estimated_days", "ai_estimate_days", "estimate_source", "received_at", "done_at",
    "completed_at", "cancelled_at", "cancel_reason", "idempotency_key", "client_ip_hash",
    "created_at", "updated_at",
]  # fmt: skip
ITEM_COLS = [
    "id", "order_id", "item_type", "catalog_code", "name_snapshot",
    "unit_price_snapshot", "qty", "line_total", "created_at",
]  # fmt: skip
HISTORY_COLS = ["id", "order_id", "from_status", "to_status", "changed_at", "note", "created_at"]
TIMESTAMP_COLS = {
    "customers": ["created_at", "updated_at"],
    "orders": [
        "received_at", "done_at", "completed_at", "cancelled_at", "created_at", "updated_at",
    ],  # fmt: skip
    "order_items": ["created_at"],
    "order_status_history": ["changed_at", "created_at"],
}
INT_COLS = {
    "orders": ["subtotal_idr", "shipping_idr", "total_idr", "estimated_days", "ai_estimate_days"],
    "order_items": ["unit_price_snapshot", "qty", "line_total"],
}


def clip(value: int, low: int, high: int) -> int:
    return max(low, min(high, value))


def trunc_ms(dt: datetime) -> datetime:
    """Kolom Timestamptz(3): presisi milidetik."""
    return dt.replace(microsecond=dt.microsecond // 1000 * 1000)


def fmt(dt: datetime | None) -> str | None:
    return None if dt is None else dt.isoformat(timespec="milliseconds")


# --------------------------------------------------------------------------------------
# Generator
# --------------------------------------------------------------------------------------


class Generator:
    def __init__(self, seed: int) -> None:
        self.rng = np.random.default_rng(seed)
        self.codes: set[str] = set()
        self.phones: set[str] = set()
        self.customers: dict[str, dict] = {}
        self.pool: list[str] = []  # urn: pelanggan yang sering order makin sering terpilih
        self.orders: list[dict] = []
        self.items: list[dict] = []
        self.history: list[dict] = []

    # -- util acak -----------------------------------------------------------------------

    def uuid(self) -> str:
        return str(uuid.UUID(bytes=self.rng.bytes(16), version=4))

    def chance(self, p: float) -> bool:
        return bool(self.rng.random() < p)

    def uniform(self, low: float, high: float) -> float:
        return float(self.rng.uniform(low, high))

    def randint(self, low: int, high: int) -> int:
        """Inklusif di kedua ujung."""
        return int(self.rng.integers(low, high + 1))

    def pick(self, items: list, weights: list[float] | None = None):
        p = None
        if weights is not None:
            p = np.asarray(weights, dtype=float)
            p = p / p.sum()
        return items[int(self.rng.choice(len(items), p=p))]

    def order_code(self) -> str:
        while True:
            code = "LS-" + "".join(self.rng.choice(ALPHABET_ARR, ORDER_CODE_LENGTH))
            if code not in self.codes:
                self.codes.add(code)
                return code

    # -- waktu ---------------------------------------------------------------------------

    def random_time(self, day: date, hour: int) -> datetime:
        return datetime(
            day.year, day.month, day.day, hour,
            self.randint(0, 59), self.randint(0, 59), self.randint(0, 999) * 1000,
            tzinfo=WIB,
        )  # fmt: skip

    def business(self, dt: datetime) -> datetime:
        """Aksi admin hanya jam 09:00-19:59 WIB; hanya menggeser maju, jadi urutan terjaga."""
        if dt.hour < 9:
            dt = self.random_time(dt.date(), 9)
        elif dt.hour >= 20:
            dt = self.random_time(dt.date() + timedelta(days=1), 9)
        return trunc_ms(dt)

    def at_day(self, base: datetime, days: int) -> datetime:
        return self.random_time(base.date() + timedelta(days=days), self.randint(10, 19))

    def sample_days(self) -> list[date]:
        n_days = (END_DATE - START_DATE).days + 1
        days = [START_DATE + timedelta(days=i) for i in range(n_days)]
        growth = np.linspace(0.6, 1.4, n_days)  # usaha tumbuh sepanjang tahun
        weekday = np.array([WEEKDAY_WEIGHT[d.weekday()] for d in days])
        noise = self.rng.lognormal(0, 0.25, n_days)
        weights = growth * weekday * noise
        counts = self.rng.multinomial(N_ORDERS, weights / weights.sum())
        return [d for d, c in zip(days, counts, strict=True) for _ in range(int(c))]

    # -- pelanggan -----------------------------------------------------------------------

    def new_customer(self, created: datetime) -> str:
        first, last = self.pick(FIRST_NAMES), self.pick(LAST_NAMES)
        while True:
            phone = f"+6281299{self.randint(0, 999999):06d}"  # rentang dummy +62812-99xxxxxx
            if phone not in self.phones:
                self.phones.add(phone)
                break
        email = None
        if self.chance(0.45):
            email = f"{first}.{last}{self.randint(1, 999)}@contoh.test".lower()
        cid = self.uuid()
        self.customers[cid] = {
            "id": cid, "name": f"{first} {last}", "phone_e164": phone, "email": email,
            "created_at": created, "updated_at": created,
        }  # fmt: skip
        return cid

    def choose_customer(self, created: datetime) -> str:
        if self.pool and self.chance(0.38):
            cid = self.pool[self.randint(0, len(self.pool) - 1)]
        else:
            cid = self.new_customer(created)
        self.pool.append(cid)
        return cid

    # -- item & estimasi -----------------------------------------------------------------

    def build_lines(self, order_type: str) -> list[tuple[str, int]]:
        if order_type == "product_only":
            n = self.pick([1, 2], [0.75, 0.25])
            codes = [PRODUCTS[i] for i in self.rng.choice(len(PRODUCTS), n, replace=False)]
            return [(c, self.pick([1, 2, 3], [0.6, 0.3, 0.1])) for c in codes]
        names = list(SERVICE_WEIGHTS)
        w = np.array(list(SERVICE_WEIGHTS.values()), dtype=float)
        n_lines = self.pick([1, 2], [0.8, 0.2])
        idx = self.rng.choice(len(names), n_lines, replace=False, p=w / w.sum())
        lines = [(names[i], self.pick([1, 2, 3, 4], [0.5, 0.3, 0.12, 0.08])) for i in idx]
        pairs = sum(q for _, q in lines)
        codes = {c for c, _ in lines}
        if self.chance(0.14):
            lines.append(("UNYELLOWING", self.randint(1, pairs)))
        if "EXPRESS" not in codes and self.chance(0.12):
            lines.append(("FASTTRACK", self.randint(1, pairs)))
        if self.chance(0.12):
            lines.append((self.pick(PRODUCTS), self.randint(1, 2)))
        return lines

    def plan_estimates(self, lines: list[tuple[str, int]], order_type: str) -> dict:
        """Durasi aktual dan estimasi (baseline/AI/manual) dummy, semua dalam 1..14 hari."""
        if order_type == "product_only":
            est = self.pick([1, 1, 2])
            return {"actual": self.pick([1, 1, 2]), "est": est, "ai": None, "source": "baseline"}
        services = [(c, q) for c, q in lines if CATALOG[c][0] == "service"]
        codes = {c for c, _ in lines}
        base = max(BASE_DAYS[c] for c, _ in services)
        pairs = sum(q for _, q in services)
        expected = base + (pairs - 1) // 3
        expected += 1 if "UNYELLOWING" in codes else 0
        expected -= 1 if "FASTTRACK" in codes else 0
        expected = clip(expected, 1, 14)
        actual = clip(expected + self.pick([-1, 0, 0, 0, 1, 1, 2, 3]), 1, 16)
        ai = clip(expected + self.pick([-1, 0, 0, 0, 0, 1]), 1, 14)
        source = self.pick(["ai", "manual", "baseline"], [0.60, 0.25, 0.15])
        if source == "ai":
            return {"actual": actual, "est": ai, "ai": ai, "source": source}
        if source == "baseline":
            return {"actual": actual, "est": clip(base, 1, 14), "ai": None, "source": source}
        manual = clip(ai + self.pick([-2, -1, 1, 2]), 1, 14)
        if manual == ai:
            manual = ai + 1 if ai < 14 else ai - 1
        has_ai = self.chance(0.8)  # admin kadang mengisi manual tanpa saran AI
        return {"actual": actual, "est": manual, "ai": ai if has_ai else None, "source": source}

    # -- siklus status -------------------------------------------------------------------

    def timeline(self, created: datetime, source: str, actual_days: int) -> list[tuple]:
        """Daftar (status, waktu, catatan). Hanya transisi valid (TRANSITIONS di shared/)."""
        events: list[tuple] = [("pending_confirmation", created, None)]
        outcome = self.pick(["full", "cancel_pending", "cancel_after"], [0.94, 0.025, 0.035])
        if outcome == "cancel_pending":
            at = self.business(created + timedelta(hours=self.uniform(1, 48)))
            events.append(("cancelled", at, self.pick(CANCEL_REASONS)))
            return events

        if source == "public":
            minutes = min(float(self.rng.lognormal(math.log(90), 0.9)), 36 * 60)
        else:
            minutes = self.uniform(1, 15)
        received = self.business(created + timedelta(minutes=minutes))
        done = self.at_day(received, actual_days)
        processing = self.business(received + (done - received) * self.uniform(0.05, 0.5))
        latest = done - timedelta(minutes=30)
        processing = min(processing, latest)
        events += [("received", received, None), ("processing", processing, None)]
        if self.chance(0.02):  # koreksi mundur satu langkah (wajib catatan)
            back = self.business(processing + timedelta(hours=self.uniform(1, 3)))
            again = self.business(back + timedelta(hours=self.uniform(1, 3)))
            if again < done - timedelta(minutes=15):
                events += [
                    ("received", back, self.pick(CORRECTION_NOTES)),
                    ("processing", again, None),
                ]
        events.append(("done", done, None))
        picked_up = min(float(self.rng.exponential(28)) + 2, 240)
        events.append(("completed", self.business(done + timedelta(hours=picked_up)), None))

        if outcome == "cancel_after":
            stage = self.pick(["received", "processing", "done"], [0.4, 0.4, 0.2])
            cut = next(i for i, e in enumerate(events) if e[0] == stage)
            events = events[: cut + 1]
            at = self.business(events[-1][1] + timedelta(hours=self.uniform(2, 72)))
            events.append(("cancelled", at, self.pick(CANCEL_REASONS)))
        return events

    # -- pesanan -------------------------------------------------------------------------

    def schedule(self, created: datetime) -> tuple[date, str]:
        lead = self.pick([0, 1, 2, 3, 5, 7], [0.3, 0.3, 0.2, 0.1, 0.06, 0.04])
        slots = list(SLOT_START_HOUR)
        if lead == 0:  # hari-H: slot harus mulai setelah jam pembuatan
            slots = [s for s in slots if SLOT_START_HOUR[s] >= created.hour + 1]
            if not slots:
                lead, slots = 1, list(SLOT_START_HOUR)
        slot_weight = {"morning": 0.35, "noon": 0.35, "evening": 0.30}
        slot = self.pick(slots, [slot_weight[s] for s in slots])
        return created.date() + timedelta(days=min(lead, MAX_ADVANCE_DAYS)), slot

    def address(self, area: str) -> tuple[str, str | None, str | None]:
        text = (
            f"Jl. {self.pick(STREETS)} No. {self.randint(1, 120)}, "
            f"RT {self.randint(1, 12):02d}/RW {self.randint(1, 8):02d}, "
            f"{self.pick(DISTRICTS[area])}, {area.capitalize()}"
        )
        if not self.chance(0.6):
            return text, None, None
        lat0, lng0 = AREA_CENTER[area]
        lat = lat0 + float(self.rng.normal(0, 0.03))
        lng = lng0 + float(self.rng.normal(0, 0.03))
        return text, f"{lat:.6f}", f"{lng:.6f}"

    def add_order(self, created: datetime, source: str) -> None:
        customer = self.customers[self.choose_customer(created)]
        order_type = self.pick(["treatment", "product_only"], [0.88, 0.12])
        lines = self.build_lines(order_type)
        plan = self.plan_estimates(lines, order_type)

        fulfillment = self.pick(["pickup", "dropoff"], [0.62, 0.38])
        area = None
        if fulfillment == "pickup":
            area = self.pick(["sidoarjo", "surabaya"], [0.55, 0.45])
        address = lat = lng = None
        if area:
            address, lat, lng = self.address(area)
        sched_date, slot = self.schedule(created)

        subtotal = sum(CATALOG[c][2] * q for c, q in lines)
        shipping = SHIPPING[area or "dropoff"]

        events = [e for e in self.timeline(created, source, plan["actual"]) if e[1] <= SNAPSHOT]
        first: dict[str, tuple] = {}
        for status, ts, note in events:
            first.setdefault(status, (ts, note))
        received_at = first["received"][0] if "received" in first else None

        oid = self.uuid()
        is_public = source == "public"
        self.orders.append({
            "id": oid,
            "code": self.order_code(),
            "customer_id": customer["id"],
            "source": source,
            "order_type": order_type,
            "status": events[-1][0],
            "customer_name_snapshot": customer["name"],
            "fulfillment": fulfillment,
            "area": area,
            "scheduled_date": sched_date.isoformat(),
            "scheduled_slot": slot,
            "address_text": address,
            "lat": lat,
            "lng": lng,
            "customer_notes": self.pick(CUSTOMER_NOTES) if self.chance(0.18) else None,
            "internal_notes": (
                self.pick(INTERNAL_NOTES) if received_at and self.chance(0.12) else None
            ),
            "subtotal_idr": subtotal,
            "shipping_idr": shipping,
            "total_idr": subtotal + shipping,
            "estimated_days": plan["est"] if received_at else None,
            "ai_estimate_days": plan["ai"] if received_at else None,
            "estimate_source": plan["source"] if received_at else None,
            "received_at": received_at,
            "done_at": first["done"][0] if "done" in first else None,
            "completed_at": first["completed"][0] if "completed" in first else None,
            "cancelled_at": first["cancelled"][0] if "cancelled" in first else None,
            "cancel_reason": first["cancelled"][1] if "cancelled" in first else None,
            "idempotency_key": self.uuid() if is_public else None,
            "client_ip_hash": (
                hashlib.sha256(f"dummy-salt:{self.pick(IP_POOL)}".encode()).hexdigest()
                if is_public
                else None
            ),
            "created_at": created,
            "updated_at": events[-1][1],
        })  # fmt: skip

        for code, qty in lines:
            item_type, name, price = CATALOG[code]
            self.items.append({
                "id": self.uuid(), "order_id": oid, "item_type": item_type,
                "catalog_code": code, "name_snapshot": name, "unit_price_snapshot": price,
                "qty": qty, "line_total": price * qty, "created_at": created,
            })  # fmt: skip

        previous = None
        for status, ts, note in events:
            self.history.append({
                "id": self.uuid(), "order_id": oid, "from_status": previous,
                "to_status": status, "changed_at": ts, "note": note, "created_at": ts,
            })  # fmt: skip
            previous = status

    def build(self) -> None:
        plan = []
        for day in self.sample_days():
            source = self.pick(["public", "admin_manual", "admin_ai_chat"], [0.85, 0.10, 0.05])
            hour = (
                self.pick(list(range(24)), HOUR_WEIGHTS)
                if source == "public"
                else self.randint(9, 18)
            )
            plan.append((self.random_time(day, hour), source))
        plan.sort(key=lambda x: x[0])
        for created, source in plan:
            self.add_order(created, source)


# --------------------------------------------------------------------------------------
# Validasi integritas (gagal keras bila ada yang tidak koheren)
# --------------------------------------------------------------------------------------


def check(condition: bool, message: str) -> None:
    if not condition:
        raise ValueError(f"Validasi gagal: {message}")


def validate(gen: Generator) -> None:
    customers, orders = gen.customers, {o["id"]: o for o in gen.orders}
    check(len(orders) == N_ORDERS, "jumlah orders")
    check(len({o["code"] for o in orders.values()}) == N_ORDERS, "code unik")
    check(all(CODE_RE.match(o["code"]) and len(o["code"]) == 11 for o in orders.values()), "code")
    check(len({c["phone_e164"] for c in customers.values()}) == len(customers), "phone unik")
    check(all(re.fullmatch(r"\+62\d{9,12}", c["phone_e164"]) for c in customers.values()), "E.164")

    lines: dict[str, list[dict]] = {}
    for it in gen.items:
        check(it["order_id"] in orders, "FK order_items.order_id")
        check(it["catalog_code"] in CATALOG, "FK catalog_code")
        check(CATALOG[it["catalog_code"]][0] == it["item_type"], "item_type vs katalog")
        check(it["line_total"] == it["unit_price_snapshot"] * it["qty"] > 0, "line_total")
        lines.setdefault(it["order_id"], []).append(it)

    hist: dict[str, list[dict]] = {}
    for h in gen.history:
        check(h["order_id"] in orders, "FK history.order_id")
        hist.setdefault(h["order_id"], []).append(h)

    start = datetime(START_DATE.year, START_DATE.month, START_DATE.day, tzinfo=WIB)
    allowed = {
        "pending_confirmation": {"cancelled", "received"},
        "received": {"processing", "cancelled"},
        "processing": {"done", "received", "cancelled"},
        "done": {"completed", "processing", "cancelled"},
    }
    for oid, o in orders.items():
        cust = customers[o["customer_id"]]
        check(o["customer_name_snapshot"] == cust["name"], "snapshot nama")
        check(start <= o["created_at"] <= SNAPSHOT, "rentang created_at")
        check(cust["created_at"] <= o["created_at"], "customer dibuat sebelum order")
        its = lines[oid]
        check(o["subtotal_idr"] == sum(i["line_total"] for i in its), "subtotal")
        check(o["total_idr"] == o["subtotal_idr"] + o["shipping_idr"], "total")
        key = o["area"] or "dropoff"
        check(o["shipping_idr"] == SHIPPING[key], "ongkir")
        check((o["fulfillment"] == "pickup") == (o["area"] is not None), "area vs fulfillment")
        check((o["address_text"] is not None) == (o["fulfillment"] == "pickup"), "alamat")
        check((o["lat"] is None) == (o["lng"] is None), "lat/lng berpasangan")
        lead = (date.fromisoformat(o["scheduled_date"]) - o["created_at"].date()).days
        check(0 <= lead <= MAX_ADVANCE_DAYS, "scheduled_date 0..30 hari")
        types = {i["item_type"] for i in its}
        if o["order_type"] == "product_only":
            check(types == {"product"}, "product_only hanya product")
        else:
            check("service" in types, "treatment punya service")

        st = o["status"]
        got_recv = o["received_at"] is not None
        if st in {"received", "processing", "done", "completed"}:
            check(got_recv, "received_at wajib")
        if st == "pending_confirmation":
            check(not got_recv, "pending belum received")
        check((o["done_at"] is not None) or st not in {"done", "completed"}, "done_at wajib")
        check((o["completed_at"] is not None) == (st == "completed"), "completed_at")
        check((o["cancelled_at"] is not None) == (st == "cancelled"), "cancelled_at")
        check((o["cancel_reason"] is not None) == (st == "cancelled"), "cancel_reason")
        est = (o["estimated_days"], o["estimate_source"])
        if got_recv:
            check(est[0] is not None and 1 <= est[0] <= 14, "estimated_days 1..14")
            check(est[1] in {"ai", "manual", "baseline"}, "estimate_source")
            if est[1] == "ai":
                check(o["ai_estimate_days"] == est[0], "source ai: ai_estimate = estimated")
            check((est[1] != "baseline") or o["ai_estimate_days"] is None, "source baseline")
            if o["ai_estimate_days"] is not None:
                check(1 <= o["ai_estimate_days"] <= 14, "ai_estimate_days 1..14")
        else:
            empty = est == (None, None) and o["ai_estimate_days"] is None
            check(empty, "estimasi kosong sebelum received")
        stamps = [o[k] for k in ("created_at", "received_at", "done_at", "completed_at") if o[k]]
        check(stamps == sorted(stamps), "urutan timestamp")
        check(o["updated_at"] <= SNAPSHOT, "updated_at <= snapshot")

        rows = hist[oid]
        check(rows[0]["from_status"] is None and rows[0]["changed_at"] == o["created_at"], "awal")
        check(rows[0]["to_status"] == "pending_confirmation", "status awal")
        check(rows[-1]["to_status"] == st, "status akhir = riwayat terakhir")
        for prev, cur in zip(rows, rows[1:], strict=False):
            check(cur["from_status"] == prev["to_status"], "rantai riwayat")
            check(cur["to_status"] in allowed.get(prev["to_status"], set()), "transisi valid")
            check(cur["changed_at"] > prev["changed_at"], "riwayat menaik")
            if cur["to_status"] == "received":  # mundur dari processing: wajib catatan
                check(prev["to_status"] != "processing" or bool(cur["note"]), "catatan koreksi")


# --------------------------------------------------------------------------------------
# Tulis CSV
# --------------------------------------------------------------------------------------


def to_frame(rows: list[dict], cols: list[str], table: str) -> pd.DataFrame:
    ts_cols = TIMESTAMP_COLS.get(table, [])
    # Format string dulu: DataFrame mengubah None pada kolom datetime menjadi "NaT".
    df = pd.DataFrame([{**r, **{c: fmt(r[c]) for c in ts_cols}} for r in rows], columns=cols)
    for col in INT_COLS.get(table, []):
        df[col] = df[col].astype("Int64")
    return df


def write_csv(df: pd.DataFrame, name: str) -> None:
    path = DATA_DIR / f"{name}.csv"
    df.to_csv(path, index=False, encoding="utf-8", na_rep="", lineterminator="\n")
    print(f"  {path.relative_to(DATA_DIR.parent)}: {len(df)} baris")


def summarize(orders: pd.DataFrame, items: pd.DataFrame) -> None:
    print("\nRingkasan (sanity check):")
    print("  status    :", orders["status"].value_counts().to_dict())
    print("  order_type:", orders["order_type"].value_counts().to_dict())
    print("  source    :", orders["source"].value_counts().to_dict())
    month = orders["created_at"].str.slice(0, 7).value_counts().sort_index()
    print("  per bulan :", month.to_dict())
    base = orders[orders["status"].isin(["received", "processing", "done", "completed"])]
    print(f"  himpunan dashboard (base): {len(base)} pesanan, omzet {int(base['total_idr'].sum())}")
    dur = orders[(orders["order_type"] == "treatment") & orders["done_at"].notna()]
    actual = (
        pd.to_datetime(dur["done_at"]).dt.tz_convert("Asia/Jakarta").dt.date.map(date.toordinal)
        - pd.to_datetime(dur["received_at"]).dt.tz_convert("Asia/Jakarta").dt.date.map(
            date.toordinal
        )
    ).clip(lower=0)
    print(
        f"  durasi (treatment, done_at): n={len(dur)}, aktual {actual.mean():.2f}, "
        f"estimasi {dur['estimated_days'].mean():.2f}, ai {dur['ai_estimate_days'].mean():.2f}"
    )
    svc = items[(items["item_type"] == "service") & items["order_id"].isin(base["id"])]
    print("  top layanan (pasang):", svc.groupby("catalog_code")["qty"].sum().nlargest(3).to_dict())


def main() -> None:
    gen = Generator(SEED)
    gen.build()
    validate(gen)

    DATA_DIR.mkdir(parents=True, exist_ok=True)
    print(f"Menulis CSV ke {DATA_DIR} (seed={SEED})")
    customers = to_frame(list(gen.customers.values()), CUSTOMER_COLS, "customers")
    orders = to_frame(gen.orders, ORDER_COLS, "orders")
    items = to_frame(gen.items, ITEM_COLS, "order_items")
    history = to_frame(gen.history, HISTORY_COLS, "order_status_history")
    for df, name in (
        (customers, "customers"),
        (orders, "orders"),
        (items, "order_items"),
        (history, "order_status_history"),
    ):
        write_csv(df, name)
    summarize(orders, items)


if __name__ == "__main__":
    main()
