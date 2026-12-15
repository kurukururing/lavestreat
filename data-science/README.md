# data-science

Data **dummy** untuk prototype LAVE STREAT: riwayat pesanan jasa cuci sepatu selama 1 Januari s.d. 3 Desember 2026. Data ini dipakai untuk analisis, dasbor, dan pelatihan model estimasi durasi pengerjaan oleh tim Gen AI.

> [!IMPORTANT]
> Semua isi folder ini adalah **data buatan (dummy)**, bukan data asli pelanggan LAVE STREAT. Angka di dalamnya tidak boleh dipakai sebagai klaim kondisi atau dampak bisnis nyata. Lihat [Keterbatasan](#keterbatasan).

## Isi folder

| Path                         | Isi                                                                     |
| ---------------------------- | ----------------------------------------------------------------------- |
| `data/customers.csv`         | 1.923 pelanggan                                                         |
| `data/orders.csv`            | 3.000 pesanan                                                           |
| `data/order_items.csv`       | 4.586 baris item (layanan, add-on, produk)                              |
| `data/order_status_history.csv` | 14.594 baris riwayat perubahan status                                |
| `data/processed/duration_dataset.csv` | 2.440 baris data siap latih untuk model estimasi durasi, sudah dibagi train/test (dibuat oleh notebook) |
| `scripts/generate_dummy.py`  | Generator keempat CSV mentah, termasuk validasi integritas              |
| `notebooks/analisis_bisnis.ipynb` | Pertanyaan bisnis, data wrangling, analisis, pemeriksaan hasil, serta kesimpulan dan rekomendasi |
| `requirements.txt`           | `pandas`, `numpy`, `matplotlib`, `jupyter`                              |

## Cara membuat ulang data

```bash
cd data-science
python -m venv .venv
.venv/bin/pip install -r requirements.txt        # Windows: .venv/Scripts/pip
.venv/bin/python scripts/generate_dummy.py
```

Generator memakai **seed tetap `20260101`**, jadi hasilnya selalu sama. Pada pandas 3.0.5 dan numpy 2.5.3, keempat CSV hasil generate ulang identik byte-per-byte dengan yang ada di repo. Sebelum menulis CSV, skrip menjalankan validasi integritas (`validate()`) dan berhenti dengan galat bila ada data yang tidak koheren. Di akhir, skrip mencetak ringkasan untuk sanity check.

## Analisis bisnis

Analisis lengkap ada di [`notebooks/analisis_bisnis.ipynb`](notebooks/analisis_bisnis.ipynb). Hasil dan grafiknya sudah tersimpan di notebook, jadi bisa dibaca langsung di GitHub. Untuk menjalankan ulang:

```bash
cd data-science/notebooks
../.venv/bin/jupyter notebook analisis_bisnis.ipynb    # Windows: ..\.venv\Scripts\jupyter
```

Notebook ini sudah diuji dengan pandas 2.2.3 dan 3.1, dan menghasilkan `data/processed/duration_dataset.csv` yang identik di kedua versi.

### Pertanyaan bisnis

| No | Pertanyaan |
|---|---|
| P1 | Bagaimana tren jumlah pesanan dan pendapatan per bulan? |
| P2 | Kapan pesanan paling banyak masuk, dan berapa lama pesanan publik menunggu konfirmasi? |
| P3 | Layanan apa yang paling banyak dipesan dan paling besar menyumbang pendapatan? Seberapa sering add-on dan produk ikut dibeli? |
| P4 | Bagaimana proporsi dijemput vs antar sendiri, dan per area? |
| P5 | Seberapa tepat estimasi waktu selesai, dan sumber estimasi mana yang paling akurat? |
| P6 | Berapa tingkat pembatalan, apa alasannya, dan di tahap mana terjadi? |
| P7 | Seberapa besar peran pelanggan yang memesan berulang? |

### Ringkasan temuan dan rekomendasi

| Temuan | Rekomendasi |
|---|---|
| Pesanan naik ±2× dari Januari ke November, nilai per pesanan stabil di Rp69–79 ribu. | Siapkan kapasitas pengerjaan untuk volume yang terus naik. |
| Akhir pekan ±32% lebih ramai; 45% pesanan treatment masuk pukul 17.00–22.59. Pesanan setelah pukul 20.00 menunggu konfirmasi ±12 jam (median), sedangkan di jam kerja ±1,8 jam. | Balasan otomatis atau perpanjang jam konfirmasi sampai pukul 21.00–22.00; promosi sore hari dan akhir pekan. |
| Layanan premium (White, Leather, Suede, Boots) = 30% pasang tetapi 43% pendapatan layanan. Add-on dan produk hanya ikut dibeli pada 10–14% pesanan. | Tonjolkan layanan premium dan tawarkan Unyellowing atau produk perawatan di ringkasan pesanan. |
| 61% pesanan memakai jemput, tetapi ongkir hanya 6% pendapatan. | Pertahankan jemput sebagai daya tarik; atur rute kurir per area. |
| 52% pesanan selesai lebih lambat dari estimasi. Estimasi AI paling akurat (MAE 1,12 hari), manual paling meleset (1,70); koreksi admin memperbesar kesalahan dari 1,06 menjadi 1,70 hari. | Tambahkan cadangan +1 hari pada estimasi untuk pembeli; ubah saran AI hanya bila ada alasan jelas. |
| 6,1% pesanan batal, terbanyak karena di luar area jemput; 42% batal sebelum dikonfirmasi; pesanan dari ekstraksi chat paling sering batal (10,8%). | Tampilkan batas area jemput sebelum pembeli mengisi alamat; periksa ulang hasil ekstraksi chat. |
| 27% pelanggan memesan berulang dan menghasilkan 52% pesanan; 10% pelanggan teratas = 34% pendapatan. | Program loyalitas sederhana dan pesan aftercare. |

Temuan ini mengikuti asumsi generator data dummy, bukan kondisi usaha sebenarnya (lihat [Keterbatasan](#keterbatasan)).

## Cara memakai data

Struktur kolom mengikuti tabel PostgreSQL di `backend/prisma/schema.prisma`, sehingga hasil analisis di sini bisa langsung dicocokkan dengan dasbor admin.

```python
import pandas as pd

TS = {"parse_dates": ["created_at"]}
customers = pd.read_csv("data/customers.csv", **TS)
orders = pd.read_csv(
    "data/orders.csv",
    parse_dates=["created_at", "received_at", "done_at", "completed_at", "cancelled_at"],
)
items = pd.read_csv("data/order_items.csv", **TS)
history = pd.read_csv("data/order_status_history.csv", parse_dates=["changed_at", "created_at"])

# Durasi aktual pengerjaan (hari kalender WIB) untuk pesanan treatment yang selesai dan tidak batal.
done = orders[
    (orders.order_type == "treatment") & orders.done_at.notna() & (orders.status != "cancelled")
].copy()
wib = lambda s: s.dt.tz_convert("Asia/Jakarta").dt.normalize()
done["actual_days"] = (wib(done.done_at) - wib(done.received_at)).dt.days
```

Hal yang perlu diperhatikan:

- **Zona waktu.** Semua timestamp berformat ISO 8601 dengan offset `+07:00` (WIB) dan presisi milidetik. Kolom `scheduled_date` hanya berisi tanggal.
- **Nilai kosong.** Sel kosong berarti `NULL`. Kolom bilangan bulat yang bisa kosong (`estimated_days`, `ai_estimate_days`) terbaca sebagai `float` oleh pandas; pakai `dtype={"estimated_days": "Int64", "ai_estimate_days": "Int64"}` bila perlu.
- **Relasi.** `orders.customer_id → customers.id`, `order_items.order_id → orders.id`, `order_status_history.order_id → orders.id`. Semua relasi dijamin valid oleh generator.
- **Himpunan untuk dasbor.** Dasbor admin menghitung pendapatan dari pesanan berstatus `received`, `processing`, `done`, dan `completed` (2.810 pesanan, omzet Rp206.595.000). Pesanan `pending_confirmation` dan `cancelled` tidak dihitung.
- **Untuk model estimasi durasi, pakai `data/processed/duration_dataset.csv`.** Isinya pesanan `treatment` yang sudah selesai dan tidak batal (2.440 pesanan), dengan label `durasi_aktual`. Kolom `estimated_days`, `ai_estimate_days`, dan `estimate_source` sengaja **tidak disertakan** karena merupakan keluaran estimasi lama dan akan membocorkan informasi.
- **Pembagian train/test berdasarkan waktu.** Kolom `split` sudah membagi data: pesanan yang diterima sebelum 1 Oktober 2026 menjadi `train` (1.853), sisanya `test` (587). Pembagian acak tidak dipakai karena model memprediksi pesanan masa depan dan volume pesanan naik sepanjang tahun.

## Kamus data

### `customers.csv`

Satu baris per pelanggan. Pelanggan yang sama bisa punya banyak pesanan (rata-rata 1,56, maksimum 40).

| Kolom        | Tipe              | Wajib | Keterangan                                                                                     | Contoh                          |
| ------------ | ----------------- | ----- | ---------------------------------------------------------------------------------------------- | ------------------------------- |
| `id`         | UUID              | Ya    | Kunci utama                                                                                    | `c7e2e2a3-28d7-4c6c-…`          |
| `name`       | teks              | Ya    | Nama lengkap fiktif (nama depan + nama belakang dari daftar tetap)                             | `Taufik Setiawan`               |
| `phone_e164` | teks              | Ya    | Nomor ponsel format E.164, unik. Semua di rentang dummy `+6281299xxxxxx`                       | `+6281299745204`                |
| `email`      | teks              | Tidak | Kosong pada 55,5% pelanggan. Domain selalu `@contoh.test`                                      | `budi.santoso12@contoh.test`    |
| `created_at` | timestamp (WIB)   | Ya    | Waktu pelanggan pertama kali tercatat, sama dengan waktu pesanan pertamanya                    | `2026-01-01T08:26:52.245+07:00` |
| `updated_at` | timestamp (WIB)   | Ya    | Sama dengan `created_at`                                                                       |                                 |

### `orders.csv`

Satu baris per pesanan. Status adalah keadaan pada 3 Desember 2026 pukul 23.59 WIB.

| Kolom                    | Tipe            | Wajib | Keterangan                                                                                                                                                      | Contoh / nilai                                                    |
| ------------------------ | --------------- | ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `id`                     | UUID            | Ya    | Kunci utama                                                                                                                                                     |                                                                   |
| `code`                   | teks            | Ya    | ID pesanan untuk pelanggan, unik. Format `LS-` + 8 karakter dari `ABCDEFGHJKMNPQRSTUVWXYZ23456789`                                                               | `LS-V2PW5T38`                                                     |
| `customer_id`            | UUID            | Ya    | FK ke `customers.id`                                                                                                                                            |                                                                   |
| `source`                 | enum            | Ya    | Asal pesanan: portal publik, input manual admin, atau isi otomatis dari teks chat (AI)                                                                          | `public` (2.553), `admin_manual` (290), `admin_ai_chat` (157)     |
| `order_type`             | enum            | Ya    | `treatment` berisi minimal satu layanan cuci; `product_only` hanya membeli produk perawatan                                                                     | `treatment` (2.655), `product_only` (345)                         |
| `status`                 | enum            | Ya    | Status terakhir. Lihat [Alur status](#alur-status)                                                                                                              | `completed` (2.738), `cancelled` (184), `done` (29), `processing` (26), `received` (17), `pending_confirmation` (6) |
| `customer_name_snapshot` | teks            | Ya    | Nama pelanggan saat memesan                                                                                                                                     |                                                                   |
| `fulfillment`            | enum            | Ya    | `pickup` = dijemput kurir, `dropoff` = diantar sendiri ke toko                                                                                                  | `pickup` (1.831), `dropoff` (1.169)                               |
| `area`                   | enum            | Tidak | Area jemput. Hanya terisi bila `fulfillment = pickup`                                                                                                           | `sidoarjo` (1.006), `surabaya` (825)                              |
| `scheduled_date`         | tanggal         | Ya    | Tanggal jemput/antar, 0–30 hari setelah `created_at`                                                                                                            | `2026-01-04`                                                      |
| `scheduled_slot`         | enum            | Ya    | Slot waktu: `morning` (mulai 09.00), `noon` (13.00), `evening` (16.00)                                                                                          |                                                                   |
| `address_text`           | teks            | Tidak | Alamat fiktif. Hanya terisi bila `pickup`                                                                                                                       | `Jl. Melati No. 8, RT 03/RW 02, Sukolilo, Surabaya`               |
| `lat`, `lng`             | desimal (9,6)   | Tidak | Titik peta, terisi pada 60% pesanan `pickup`. Selalu berpasangan. Diacak di sekitar pusat area                                                                  | `-7.259235`, `112.749501`                                         |
| `customer_notes`         | teks            | Tidak | Catatan dari pelanggan (±18% pesanan)                                                                                                                           | `Ada noda kopi di bagian depan`                                   |
| `internal_notes`         | teks            | Tidak | Catatan internal admin (±12% pesanan yang sudah diterima)                                                                                                       |                                                                   |
| `subtotal_idr`           | bilangan bulat  | Ya    | Jumlah `line_total` semua item pesanan, dalam rupiah                                                                                                            | `135000`                                                          |
| `shipping_idr`           | bilangan bulat  | Ya    | Ongkir flat: Sidoarjo 5.000, Surabaya 10.000, antar sendiri 0                                                                                                   | `10000`                                                           |
| `total_idr`              | bilangan bulat  | Ya    | `subtotal_idr + shipping_idr`. Median Rp60.000, rentang Rp15.000–Rp450.000                                                                                      | `145000`                                                          |
| `estimated_days`         | bilangan bulat  | Tidak | Estimasi lama pengerjaan (1–14 hari) yang dipakai dan ditampilkan ke pelanggan. Kosong bila pesanan belum diterima                                               | `5`                                                               |
| `ai_estimate_days`       | bilangan bulat  | Tidak | Saran estimasi dari model AI (1–14 hari). Kosong bila AI tidak dipakai atau pesanan belum diterima                                                              | `4`                                                               |
| `estimate_source`        | enum            | Tidak | Sumber `estimated_days`: `ai` (saran AI dipakai apa adanya), `manual` (dikoreksi admin), `baseline` (nilai bawaan layanan, misalnya saat AI mati)                | `ai` (1.563), `baseline` (695), `manual` (658), kosong (84)       |
| `received_at`            | timestamp (WIB) | Tidak | Waktu admin mengonfirmasi pesanan (status `received` pertama)                                                                                                   |                                                                   |
| `done_at`                | timestamp (WIB) | Tidak | Waktu pengerjaan selesai (status `done` pertama)                                                                                                                |                                                                   |
| `completed_at`           | timestamp (WIB) | Tidak | Waktu sepatu diambil/diantar. Terisi hanya bila `status = completed`                                                                                            |                                                                   |
| `cancelled_at`           | timestamp (WIB) | Tidak | Waktu pembatalan. Terisi hanya bila `status = cancelled`                                                                                                        |                                                                   |
| `cancel_reason`          | teks            | Tidak | Alasan pembatalan. Terisi hanya bila `status = cancelled`                                                                                                       | `Jadwal tidak cocok`                                              |
| `idempotency_key`        | UUID            | Tidak | Kunci anti-kirim-ganda dari portal publik. Hanya terisi bila `source = public`                                                                                  |                                                                   |
| `client_ip_hash`         | teks (SHA-256)  | Tidak | Hash IP pemesan (IP asli tidak disimpan). Hanya terisi bila `source = public`                                                                                   |                                                                   |
| `created_at`             | timestamp (WIB) | Ya    | Waktu pesanan dibuat                                                                                                                                            |                                                                   |
| `updated_at`             | timestamp (WIB) | Ya    | Waktu perubahan status terakhir                                                                                                                                 |                                                                   |

Aturan yang selalu berlaku: `created_at ≤ received_at ≤ done_at ≤ completed_at`. Bila `estimate_source = ai`, maka `ai_estimate_days = estimated_days`. Bila `estimate_source = baseline`, maka `ai_estimate_days` kosong.

### `order_items.csv`

Satu baris per jenis item dalam pesanan. Harga disalin saat pesanan dibuat agar tidak berubah bila katalog berubah.

| Kolom                 | Tipe            | Wajib | Keterangan                                                    | Contoh                                          |
| --------------------- | --------------- | ----- | ------------------------------------------------------------- | ----------------------------------------------- |
| `id`                  | UUID            | Ya    | Kunci utama                                                   |                                                 |
| `order_id`            | UUID            | Ya    | FK ke `orders.id`                                             |                                                 |
| `item_type`           | enum            | Ya    | Jenis item                                                    | `service` (3.176), `product` (781), `addon` (629) |
| `catalog_code`        | teks            | Ya    | Kode katalog. Lihat [Katalog](#katalog)                       | `LEATHER`                                       |
| `name_snapshot`       | teks            | Ya    | Nama item saat dipesan                                        | `Leather Clean`                                 |
| `unit_price_snapshot` | bilangan bulat  | Ya    | Harga satuan (rupiah) saat dipesan                            | `45000`                                         |
| `qty`                 | bilangan bulat  | Ya    | Jumlah. Untuk layanan dan add-on artinya jumlah pasang sepatu | `3`                                             |
| `line_total`          | bilangan bulat  | Ya    | `unit_price_snapshot × qty`                                   | `135000`                                        |
| `created_at`          | timestamp (WIB) | Ya    | Sama dengan `orders.created_at`                               |                                                 |

### `order_status_history.csv`

Satu baris per perubahan status. Baris pertama setiap pesanan selalu `NULL → pending_confirmation` pada `orders.created_at`.

| Kolom         | Tipe            | Wajib | Keterangan                                                                                        |
| ------------- | --------------- | ----- | ------------------------------------------------------------------------------------------------- |
| `id`          | UUID            | Ya    | Kunci utama                                                                                       |
| `order_id`    | UUID            | Ya    | FK ke `orders.id`                                                                                 |
| `from_status` | enum            | Tidak | Status sebelumnya. Kosong pada baris pertama                                                      |
| `to_status`   | enum            | Ya    | Status baru                                                                                       |
| `changed_at`  | timestamp (WIB) | Ya    | Waktu perubahan. Selalu naik di dalam satu pesanan                                                |
| `note`        | teks            | Tidak | Alasan pembatalan, atau catatan koreksi saat status dimundurkan (239 baris terisi)               |
| `created_at`  | timestamp (WIB) | Ya    | Sama dengan `changed_at`                                                                          |

### Alur status

| Status                 | Arti                      | Bisa berpindah ke                              |
| ---------------------- | ------------------------- | ---------------------------------------------- |
| `pending_confirmation` | Menunggu konfirmasi admin | `received`, `cancelled`                        |
| `received`             | Diterima                  | `processing`, `cancelled`                      |
| `processing`           | Diproses                  | `done`, `received` (koreksi, wajib catatan), `cancelled` |
| `done`                 | Selesai dikerjakan        | `completed`, `processing` (koreksi), `cancelled` |
| `completed`            | Sudah diambil/diantar     | (final)                                        |
| `cancelled`            | Dibatalkan                | (final)                                        |

### Katalog

Sama dengan `shared/src/constants/catalog.js`.

| Kode             | Jenis   | Nama              | Harga (Rp) |
| ---------------- | ------- | ----------------- | ---------- |
| `EASY`           | service | Easy Clean        | 15.000     |
| `MEDIUM`         | service | Medium Clean      | 20.000     |
| `DEEP`           | service | Deep Clean        | 25.000     |
| `WHITE`          | service | White Clean       | 35.000     |
| `LEATHER`        | service | Leather Clean     | 45.000     |
| `SUEDE`          | service | Suede Clean       | 50.000     |
| `BOOTS`          | service | Boots Clean       | 50.000     |
| `KIDS`           | service | Kids Shoes        | 30.000     |
| `EXPRESS`        | service | Express Clean     | 35.000     |
| `UNYELLOWING`    | addon   | Unyellowing Treat | 25.000     |
| `FASTTRACK`      | addon   | Fast Track        | 15.000     |
| `SHOE_CLEANER`   | product | Shoe Cleaner      | 15.000     |
| `SHOE_REFRESHER` | product | Shoe Refresher    | 20.000     |

### `processed/duration_dataset.csv`

Dibuat oleh bagian 7 notebook. Satu baris per pesanan `treatment` yang sudah selesai dikerjakan dan tidak batal. Semua fitur adalah informasi yang sudah diketahui saat pesanan diterima.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| `code` | teks | ID pesanan, untuk penelusuran. **Bukan fitur** |
| `received_at` | timestamp (WIB) | Waktu pesanan dikonfirmasi, dasar pembagian train/test. **Bukan fitur** |
| `split` | `train` / `test` | `train` bila diterima sebelum 1 Oktober 2026 |
| `durasi_aktual` | bilangan bulat | **Label.** Selisih hari kalender WIB antara `done_at` dan `received_at` (1–10) |
| `total_pasang` | bilangan bulat | Jumlah pasang dari semua layanan |
| `jenis_layanan` | bilangan bulat | Jumlah jenis layanan berbeda dalam pesanan (1–2) |
| `pasang_easy` … `pasang_express` | bilangan bulat | Jumlah pasang per layanan, 9 kolom (`easy`, `medium`, `deep`, `white`, `leather`, `suede`, `boots`, `kids`, `express`) |
| `unyellowing`, `fast_track` | 0 / 1 | Ada add-on tersebut atau tidak |
| `fulfillment` | `pickup` / `dropoff` | Dijemput kurir atau antar sendiri |
| `area` | `sidoarjo` / `surabaya` / `dropoff` | Area jemput; `dropoff` untuk antar sendiri |
| `hari_terima` | 0–6 | Hari saat diterima, 0 = Senin |
| `jam_terima` | 0–23 | Jam saat diterima (WIB) |
| `bulan_terima` | 1–12 | Bulan saat diterima |

## Cara data dibuat

Semua angka di bawah adalah parameter buatan generator (`scripts/generate_dummy.py`), bukan hasil pengamatan usaha.

- **Volume.** 3.000 pesanan disebar ke 337 hari. Bobot harian naik linear dari 0,6 ke 1,4 sepanjang tahun (usaha bertumbuh), lebih ramai di akhir pekan (Sabtu ×1,35, Minggu ×1,25), ditambah noise log-normal. Pesanan publik paling ramai pukul 19.00–21.00; pesanan admin hanya pukul 09.00–18.00.
- **Pelanggan.** 38% pesanan berasal dari pelanggan lama yang dipilih acak dengan peluang sebanding jumlah pesanan sebelumnya, sehingga ada beberapa pelanggan sangat loyal.
- **Item.** Layanan dipilih berbobot (DEEP paling sering, BOOTS paling jarang), 1–2 jenis layanan per pesanan dengan 1–4 pasang. Add-on Unyellowing 14%, Fast Track 12% (tidak untuk Express), produk tambahan 12%.
- **Durasi.** Lama dasar per layanan: Express 1, Easy 2, Medium/Kids 3, Deep 4, White/Leather/Boots 5, Suede 6 hari. Ditambah 1 hari per 3 pasang tambahan, +1 untuk Unyellowing, −1 untuk Fast Track. Durasi aktual = nilai itu ditambah acakan −1 s.d. +3 hari.
- **Estimasi.** `ai_estimate_days` disimulasikan sebagai durasi dasar ± 1 hari (bukan output model sungguhan). Sumber estimasi diacak: 60% `ai`, 25% `manual` (AI dikoreksi ±1–2 hari), 15% `baseline`.
- **Status.** 94% pesanan berjalan sampai selesai, 2,5% batal sebelum dikonfirmasi, 3,5% batal di tengah jalan. 2% pesanan mengalami koreksi mundur satu langkah. Aksi admin hanya terjadi pukul 09.00–19.59 WIB. Semua kejadian setelah 3 Desember 2026 23.59 WIB dibuang, sehingga sebagian kecil pesanan masih di tengah proses.
- **Data pribadi.** Nama diambil dari daftar 40 nama depan dan 30 nama belakang umum. Nomor telepon di rentang `+6281299xxxxxx`, email di domain `contoh.test`, dan alamat dari daftar nama jalan dan kecamatan. Hash IP dibuat dari alamat IP khusus dokumentasi (RFC 5737), jadi tidak ada data pribadi orang sungguhan.

## Keterbatasan

- **Bukan data asli.** Pola permintaan, harga rata-rata, tingkat pembatalan, dan loyalitas pelanggan ditentukan oleh asumsi di atas. Temuan analisis hanya menggambarkan asumsi generator, bukan kondisi LAVE STREAT yang sebenarnya.
- **Durasi mengikuti rumus.** Model estimasi yang dilatih dari data ini pada dasarnya mempelajari ulang rumus generator. Akurasinya tidak mencerminkan kinerja pada pesanan nyata, yang juga dipengaruhi tingkat kotoran, bahan sepatu, dan antrean kerja (kolom-kolom itu tidak ada di data ini).
- **`ai_estimate_days` disimulasikan.** Kolom ini tidak berasal dari model AI sungguhan, jadi metrik "akurasi estimasi AI" di dasbor hanya contoh tampilan.
- **Desember tidak lengkap.** Data berhenti pada 3 Desember 2026, sehingga bulan Desember hanya berisi 29 pesanan. Keluarkan bulan ini saat membandingkan volume per bulan.
- **Tidak ada musim atau hari libur.** Generator tidak memodelkan Lebaran, libur sekolah, atau musim hujan, yang pada usaha nyata bisa berpengaruh besar.
- **Lokasi kasar.** Koordinat hanya diacak di sekitar titik pusat Sidoarjo dan Surabaya, tidak mengikuti peta jalan, dan tidak cocok dengan nama kecamatan di `address_text`.

Lint memakai konfigurasi Ruff di `ai-service/pyproject.toml`: `ruff check --config ../ai-service/pyproject.toml .`
