<a name="readme-top"></a>

<div align="center">

<img src=".github/readme/banner.webp" alt="LAVE STREAT: Sepatu bersih lagi, tanpa keluar rumah." width="100%" />

<br />

# LAVE STREAT

**Aplikasi web prototype untuk UMKM jasa cuci sepatu di Sidoarjo dan Surabaya.**<br />
Pembeli memesan dan melacak dari ponsel. Pemilik usaha mengelola antrean, foto, nota, dan dasbor bisnis dari satu panel, dibantu AI untuk estimasi durasi, pengisian form dari chat, dan draf pesan perawatan.

<p>
  <a href="https://github.com/kurukururing/lavestreat/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/kurukururing/lavestreat/actions/workflows/ci.yml/badge.svg" /></a>
  <img alt="Node.js 24" src="https://img.shields.io/badge/Node.js-24-5FA04E?logo=nodedotjs&logoColor=white&style=flat-square" />
  <img alt="Python 3.13" src="https://img.shields.io/badge/Python-3.13-3776AB?logo=python&logoColor=white&style=flat-square" />
  <img alt="Status: prototype" src="https://img.shields.io/badge/status-prototype-F59E0B?style=flat-square" />
  <img alt="Data: dummy" src="https://img.shields.io/badge/data-dummy-64748B?style=flat-square" />
</p>

<p>
  <img alt="React" src="https://img.shields.io/badge/React_19-20232A?logo=react&logoColor=61DAFB&style=flat-square" />
  <img alt="Vite" src="https://img.shields.io/badge/Vite_8-646CFF?logo=vite&logoColor=white&style=flat-square" />
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind_CSS_4-0F172A?logo=tailwindcss&logoColor=38BDF8&style=flat-square" />
  <img alt="Express" src="https://img.shields.io/badge/Express_5-000000?logo=express&logoColor=white&style=flat-square" />
  <img alt="Prisma" src="https://img.shields.io/badge/Prisma_7-2D3748?logo=prisma&logoColor=white&style=flat-square" />
  <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL_(Neon)-4169E1?logo=postgresql&logoColor=white&style=flat-square" />
  <img alt="FastAPI" src="https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white&style=flat-square" />
  <img alt="scikit-learn" src="https://img.shields.io/badge/scikit--learn-F7931E?logo=scikitlearn&logoColor=white&style=flat-square" />
  <img alt="Google Gemini" src="https://img.shields.io/badge/Gen_AI-Gemini-8E75B2?logo=googlegemini&logoColor=white&style=flat-square" />
  <img alt="Vercel" src="https://img.shields.io/badge/Vercel-000000?logo=vercel&logoColor=white&style=flat-square" />
</p>

<p>
  <img alt="9 layanan cuci" src="https://img.shields.io/badge/Layanan_cuci-9-2563EB?labelColor=0B3A5F&style=for-the-badge" />
  <img alt="3 fitur AI" src="https://img.shields.io/badge/Fitur_AI-3-7C3AED?labelColor=0B3A5F&style=for-the-badge" />
  <img alt="4 langkah pesan" src="https://img.shields.io/badge/Langkah_pesan-4-2563EB?labelColor=0B3A5F&style=for-the-badge" />
  <img alt="MAE model 0,35 hari" src="https://img.shields.io/badge/MAE_model-0%2C35_hari-16A34A?labelColor=0B3A5F&style=for-the-badge" />
</p>

<p>
  <a href="#-tentang-proyek"><b>💡 Tentang</b></a> &nbsp;·&nbsp;
  <a href="#-tampilan"><b>🚀 Tampilan</b></a> &nbsp;·&nbsp;
  <a href="#-fitur-utama"><b>✨ Fitur</b></a> &nbsp;·&nbsp;
  <a href="#-fitur-ai-dan-gen-ai"><b>🤖 AI</b></a> &nbsp;·&nbsp;
  <a href="#-memulai"><b>🏁 Memulai</b></a> &nbsp;·&nbsp;
  <a href="#-dokumentasi-api"><b>📚 API</b></a>
</p>

</div>

> [!IMPORTANT]
> Proyek ini adalah **prototype capstone** tim **A26-CS119 (Asah 2026)**. Semua data di dalamnya adalah **data dummy**, dan hasilnya **bukan klaim dampak bisnis nyata**. Angka akurasi model AI di README ini juga berasal dari data dummy.

## 🧭 Cara membaca README ini

README disusun dari yang paling umum ke yang paling teknis. Berhenti di bagian yang Anda butuhkan.

| Anda adalah... | Baca bagian |
| --- | --- |
| 🎓 **Penilai atau orang yang baru melihat proyek** | [Tentang proyek](#-tentang-proyek) → [Tampilan](#-tampilan) → [Fitur utama](#-fitur-utama) → [Fitur AI dan Gen AI](#-fitur-ai-dan-gen-ai) |
| 🧑‍💼 **Pemilik usaha atau admin** | [Tampilan](#-tampilan) → [Fitur utama](#-fitur-utama) → [Alur status pesanan](#-alur-status-pesanan) |
| 💻 **Developer yang ingin menjalankan aplikasi** | [Memulai](#-memulai) → [Variabel lingkungan](#-variabel-lingkungan) → [Perintah yang tersedia](#-perintah-yang-tersedia) |
| 🤖 **Developer yang ingin memahami AI** | [Fitur AI dan Gen AI](#-fitur-ai-dan-gen-ai) → [Dokumentasi API](#-dokumentasi-api) → [Arsitektur](#-arsitektur) |
| 🚢 **Yang akan men-deploy** | [Deployment](#-deployment-vercel) |

---

## 📑 Daftar isi

<details open>
<summary><b>Tampilkan / sembunyikan daftar isi</b></summary>

1. [Tentang proyek](#-tentang-proyek)
2. [Tampilan](#-tampilan)
3. [Fitur utama](#-fitur-utama)
4. [Alur status pesanan](#-alur-status-pesanan)
5. [Arsitektur](#-arsitektur)
6. [Fitur AI dan Gen AI](#-fitur-ai-dan-gen-ai)
   - [Ringkasan tiga fitur AI](#ringkasan-tiga-fitur-ai)
   - [A. Model estimasi durasi (Machine Learning)](#a-model-estimasi-durasi-machine-learning)
   - [B. Fitur generatif (Gen AI, Gemini)](#b-fitur-generatif-gen-ai-gemini)
   - [Keamanan, privasi, dan kegagalan AI](#keamanan-privasi-dan-kegagalan-ai)
7. [Tech stack](#-tech-stack)
8. [Struktur folder](#-struktur-folder)
9. [Memulai](#-memulai)
10. [Variabel lingkungan](#-variabel-lingkungan)
11. [Dokumentasi API](#-dokumentasi-api)
12. [Perintah yang tersedia](#-perintah-yang-tersedia)
13. [Pengujian dan kualitas kode](#-pengujian-dan-kualitas-kode)
14. [Deployment (Vercel)](#-deployment-vercel)
15. [Status pengembangan](#-status-pengembangan)
16. [Pemenuhan kriteria capstone](#-pemenuhan-kriteria-capstone)
17. [Sumber dan referensi](#-sumber-dan-referensi)

</details>

<p align="right"><a href="#readme-top">↑ kembali ke atas</a></p>

---

## 💡 Tentang proyek

**LAVE STREAT** adalah UMKM jasa cuci sepatu yang melayani Sidoarjo dan Surabaya. Selama ini pesanannya dicatat manual lewat chat WhatsApp. Prototype ini menguji bagaimana aplikasi web sederhana bisa membantu dua pihak:

| Untuk siapa | Masalah | Solusi di aplikasi |
| --- | --- | --- |
| 👟 **Pembeli** | Tidak tahu harga pasti, sepatunya sedang diapakan, dan kapan selesai. | Katalog tarif yang jelas, form pesan 4 langkah, dan halaman **lacak pesanan** dengan status, estimasi selesai, foto, serta nota. |
| 🧑‍💼 **Pemilik usaha** | Pesanan tercecer di chat, estimasi waktu hanya dikira-kira, dan tidak ada gambaran bisnis. | **Panel admin** berisi antrean dan status, isi form otomatis dari teks chat (**Gen AI**), **estimasi durasi pengerjaan (ML)**, foto sebelum/sesudah, nota, draf pesan perawatan (**Gen AI**), dan **dasbor bisnis**. |

### Masalah yang diselesaikan oleh AI

Ada tiga masalah konkret yang mendasari fitur AI di aplikasi ini.

1. **Estimasi waktu selesai sering meleset.** Pada data dummy proyek ini (analisis di [`data-science/`](data-science/README.md)), **52% pesanan selesai lebih lambat dari estimasi** yang dijanjikan ke pembeli. Estimasi manual paling meleset (rata-rata galat 1,70 hari), sedangkan estimasi AI paling akurat (1,12 hari). Pembeli yang dijanjikan waktu terlalu optimis akan kecewa, dan pemilik kesulitan menjadwalkan kerja.
2. **Memindahkan chat WhatsApp ke form itu lambat dan rawan salah ketik.** Admin harus membaca chat, lalu mengetik ulang nama, nomor, layanan, jadwal, dan alamat.
3. **Pesan perawatan setelah selesai (aftercare) jarang terkirim.** Menulis tips perawatan yang sesuai jenis sepatu satu per satu memakan waktu, padahal pelanggan berulang menyumbang sekitar separuh pesanan.

Detail solusinya ada di [Fitur AI dan Gen AI](#-fitur-ai-dan-gen-ai).

<p align="right"><a href="#readme-top">↑ kembali ke atas</a></p>

---

## 🚀 Tampilan

Untuk mencoba **tanpa back-end dan database**, jalankan front-end dalam [mode mock](#mode-mock-tercepat-tanpa-back-end-dan-database).

| Akun admin mock | ID pesanan contoh untuk halaman **Lacak** |
| --- | --- |
| `owner` / `dummy-owner` | `LS-7K3M9QW2` (menunggu konfirmasi) · `LS-H4TR8WN5` (diterima) · `LS-P2XN5DK7` (diproses) · `LS-B9CF3KA4` (selesai) · `LS-M6VJ2ET8` (diambil/diantar) · `LS-R8YT4AZ3` (dibatalkan) |

> [!NOTE]
> Semua screenshot di bawah diambil dari **mode mock** dengan data dummy.

### Portal pembeli (responsif, dirancang untuk ponsel)

<p align="center">
  <img src=".github/readme/mobile-showcase.webp" alt="Tampilan ponsel: beranda, form pesan, dan lacak pesanan" width="100%" />
</p>

<table>
  <tr>
    <td width="50%"><img src=".github/readme/screenshot-home.webp" alt="Beranda" /><p align="center"><b>Beranda</b>: hero, tarif mulai, dan pencarian ID pesanan</p></td>
    <td width="50%"><img src=".github/readme/screenshot-pesan.webp" alt="Form pesan" /><p align="center"><b>Pesan</b>: 4 langkah (layanan → metode → data → ringkasan)</p></td>
  </tr>
  <tr>
    <td colspan="2"><img src=".github/readme/screenshot-lacak.webp" alt="Lacak pesanan" /><p align="center"><b>Lacak pesanan</b>: status, estimasi selesai, dan ringkasan biaya</p></td>
  </tr>
</table>

### Panel admin (pemilik usaha)

<table>
  <tr>
    <td colspan="2"><img src=".github/readme/screenshot-dashboard.webp" alt="Dasbor admin" /><p align="center"><b>Dasbor</b>: total pesanan, pendapatan, status, periode tersibuk, layanan terlaris, dan akurasi estimasi</p></td>
  </tr>
  <tr>
    <td width="50%"><img src=".github/readme/screenshot-antrean.webp" alt="Antrean pesanan" /><p align="center"><b>Antrean pesanan</b> dengan filter status</p></td>
    <td width="50%"><img src=".github/readme/screenshot-detail.webp" alt="Detail pesanan" /><p align="center"><b>Detail pesanan</b>: estimasi AI, nota, dan riwayat status</p></td>
  </tr>
  <tr>
    <td colspan="2"><img src=".github/readme/screenshot-pesanan-baru.webp" alt="Pesanan baru dari teks chat" /><p align="center"><b>Pesanan baru</b>: tempel chat WhatsApp, lalu AI mengisi form untuk diperiksa admin</p></td>
  </tr>
</table>

<p align="right"><a href="#readme-top">↑ kembali ke atas</a></p>

---

## ✨ Fitur utama

### 👟 Portal pembeli

- 📋 **Katalog layanan dan tarif**: 9 layanan (Easy, Medium, Deep, White, Leather, Suede, Boots, Kids, Express), 2 add-on (Unyellowing, Fast Track), dan 2 produk perawatan.
- 🛒 **Pesan online dalam 4 langkah**: pilih layanan → metode (**dijemput kurir** atau **antar sendiri**) → data diri → ringkasan, termasuk unggah foto kondisi sepatu.
- 🚚 **Ongkir flat per area**: Sidoarjo Rp5.000, Surabaya Rp10.000, antar sendiri gratis. Total final selalu dihitung ulang oleh server.
- 🔎 **Lacak pesanan dengan ID** (`LS-XXXXXXXX`): linimasa status, estimasi selesai, ringkasan biaya, foto sebelum/sesudah, dan nota.
- 🖼️ **Galeri sebelum-sesudah** dengan slider perbandingan.
- 📄 Halaman **Cara kerja**, **Kontak**, dan **Privasi**.

### 🧑‍💼 Panel admin

- 🔐 **Login pemilik** berbasis sesi.
- 📥 **Antrean pesanan** dengan filter status, pencarian ID/nama/nomor, dan paginasi.
- 🔁 **Konfirmasi dan ubah status** maju atau mundur satu langkah (mundur wajib disertai catatan), serta pembatalan.
- ✍️ **Pesanan baru manual** dan **isi otomatis dari teks chat WhatsApp** dengan AI; hasilnya tetap diperiksa admin sebelum disimpan. 🤖
- ⏱️ **Estimasi durasi pengerjaan (AI)** yang bisa dikoreksi manual (1–14 hari). 🤖
- 📸 **Foto sebelum dan sesudah** per pesanan, serta **nota** yang bisa dipratinjau dan diunduh.
- 💬 **Draf pesan aftercare** (tips perawatan setelah selesai) untuk disalin ke WhatsApp. 🤖
- 👥 **Data pelanggan** beserta riwayat pesanannya.
- 📊 **Dasbor bisnis**: total pesanan, pendapatan, sebaran status, periode tersibuk per hari dan per jam, rasio jemput vs antar, layanan terlaris, dan akurasi estimasi.

### ⚡ Kualitas

- 📱 **Mobile-first** dan responsif, dengan bilah aksi lengket di ponsel.
- ⚡ **Performa**: halaman dimuat secara _lazy_, gambar WebP dimuat saat terlihat, _prefetch_ saat kursor mengarah ke tautan, kompresi gzip, dan cache aset jangka panjang.
- 🛡️ **Keamanan**: `helmet` (CSP), IP disimpan dalam bentuk hash, rate limit, kunci internal antar-layanan, dan pemindaian rahasia `gitleaks` di CI.
- ♿ **Aksesibilitas**: kontras warna diperiksa (≥ 4,5 : 1) dan navigasi papan ketik.

<p align="right"><a href="#readme-top">↑ kembali ke atas</a></p>

---

## 🔄 Alur status pesanan

```mermaid
%%{init: {"theme":"base","themeVariables":{"primaryColor":"#DBEAFE","primaryTextColor":"#0B3A5F","primaryBorderColor":"#2563EB","lineColor":"#475569","secondaryColor":"#EFF6FF","tertiaryColor":"#F8FAFC","noteBkgColor":"#FEF3C7","noteTextColor":"#78350F","actorBkg":"#DBEAFE","actorBorder":"#2563EB","actorTextColor":"#0B3A5F","signalColor":"#475569"}}}%%
stateDiagram-v2
    direction LR
    [*] --> pending_confirmation: Pesanan dari portal publik
    [*] --> received: Pesanan manual oleh admin
    pending_confirmation --> received: Admin konfirmasi
    received --> processing: Tandai diproses
    processing --> done: Tandai selesai
    done --> completed: Diambil / diantar
    processing --> received: Koreksi (wajib catatan)
    done --> processing: Koreksi (wajib catatan)
    pending_confirmation --> cancelled
    received --> cancelled
    processing --> cancelled
    done --> cancelled
    completed --> [*]
    cancelled --> [*]

    pending_confirmation: Menunggu konfirmasi
    received: Diterima
    processing: Diproses
    done: Selesai
    completed: Diambil/Diantar
    cancelled: Dibatalkan
```

Item, jadwal, dan alamat hanya bisa diubah sebelum status **Diproses**. Status **Diambil/Diantar** dan **Dibatalkan** bersifat final. Estimasi AI hanya bisa dihitung saat status **Menunggu konfirmasi** atau **Diterima**, dan draf aftercare hanya bisa dibuat saat status **Selesai**.

<p align="right"><a href="#readme-top">↑ kembali ke atas</a></p>

---

## 🧩 Arsitektur

```mermaid
%%{init: {"theme":"base","themeVariables":{"primaryColor":"#DBEAFE","primaryTextColor":"#0B3A5F","primaryBorderColor":"#2563EB","lineColor":"#475569","secondaryColor":"#EFF6FF","tertiaryColor":"#F8FAFC","noteBkgColor":"#FEF3C7","noteTextColor":"#78350F","actorBkg":"#DBEAFE","actorBorder":"#2563EB","actorTextColor":"#0B3A5F","signalColor":"#475569"}}}%%
flowchart LR
    subgraph U[Pengguna]
        B[👟 Pembeli<br/>ponsel / browser]
        A[🧑‍💼 Pemilik<br/>panel admin]
    end

    subgraph R1[Vercel · Proyek 1]
        FE[Front-end<br/>React + Vite<br/><i>build statis</i>]
        BE[Back-end API<br/>Express 5]
    end

    subgraph R2[Vercel · Proyek 2]
        AI[ai-service<br/>FastAPI]
    end

    DB[(PostgreSQL<br/>Neon)]

    subgraph GA[API tim Gen AI · proyek Vercel terpisah]
        ML[[Model estimasi durasi<br/>scikit-learn]]
        GM[[Google Gemini<br/>ekstraksi chat + aftercare]]
    end

    B --> FE
    A --> FE
    FE -- "/api (satu origin)" --> BE
    BE -- Prisma --> DB
    BE -- "X-Internal-Key" --> AI
    AI -- "/predict" --> ML
    AI -- "/extract-chat, /aftercare" --> GM
```

- **Satu origin**: Express menyajikan hasil build Vite sekaligus API `/api/*`, jadi tidak perlu CORS. Saat development, Vite meneruskan `/api` ke Express.
- **Tiga lapis untuk AI**: Express (aturan bisnis dan database) → `ai-service` FastAPI (kontrak, validasi, penerjemah) → API tim Gen AI (model dan Gemini). `ai-service` tidak mengakses database.
- **AI boleh gagal**: bila AI mati atau lambat, admin tetap bisa mengisi manual. Lihat [Keamanan, privasi, dan kegagalan AI](#keamanan-privasi-dan-kegagalan-ai).
- **`shared/`**: konstanta bersama (katalog, ongkir, label status) dipakai oleh front-end, back-end, dan mock.
- **`data-science/`**: data dummy, notebook analisis bisnis, dan skrip pembuat data.

<p align="right"><a href="#readme-top">↑ kembali ke atas</a></p>

---

## 🤖 Fitur AI dan Gen AI

### Ringkasan tiga fitur AI

| # | Fitur | Jenis | Untuk siapa | Endpoint admin | Endpoint `ai-service` | Bila AI gagal |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | **Estimasi durasi pengerjaan** | Machine Learning (regresi) | Admin, lalu tampil ke pembeli | `POST /api/admin/orders/estimate`, `POST /api/admin/orders/:id/estimate` | `POST /predict/duration` | Admin mengisi manual; sistem menyarankan angka **baseline** |
| 2 | **Isi form dari teks chat WhatsApp** | **Gen AI** (Gemini) | Admin | `POST /api/admin/orders/parse-chat` | `POST /extract/order` | Admin mengisi form manual |
| 3 | **Draf pesan aftercare** | **Gen AI** (Gemini) | Admin → pelanggan | `POST /api/admin/orders/:id/aftercare` | `POST /generate/aftercare` | Draf tidak dibuat; tidak ada template yang disimpan |

> [!NOTE]
> Fitur 2 dan 3 memanfaatkan **API model proprietary Google Gemini** yang dibungkus oleh API tim Gen AI. Kunci Gemini ada di proyek Vercel tim Gen AI, tidak ada di repo ini.

---

### A. Model estimasi durasi (Machine Learning)

#### Masalah yang diselesaikan

> **Berapa hari sebuah pesanan cuci sepatu akan selesai, jika hanya diketahui informasi yang ada saat pesanan masuk?**

Ini adalah masalah **regresi**: input berupa layanan, jumlah pasang, add-on, bahan sepatu, tingkat kotor, antrean, dan kalender; output berupa **durasi pengerjaan dalam hari**. Hasilnya menjadi **saran** untuk admin (1–14 hari), bukan keputusan akhir. Admin selalu bisa mengoreksinya, dan asal angka (`ai`, `manual`, `baseline`) dicatat di pesanan sehingga akurasi tiap sumber bisa dibandingkan di dasbor.

#### Alur kerja model

```mermaid
%%{init: {"theme":"base","themeVariables":{"primaryColor":"#DBEAFE","primaryTextColor":"#0B3A5F","primaryBorderColor":"#2563EB","lineColor":"#475569","secondaryColor":"#EFF6FF","tertiaryColor":"#F8FAFC","noteBkgColor":"#FEF3C7","noteTextColor":"#78350F","actorBkg":"#DBEAFE","actorBorder":"#2563EB","actorTextColor":"#0B3A5F","signalColor":"#475569"}}}%%
flowchart LR
    D[Data riwayat pesanan<br/>dummy, 2.000 baris] --> F[Filter: treatment<br/>dan selesai<br/>1.713 baris]
    F --> E[Feature engineering<br/>express vs reguler]
    E --> S[Split 80:20<br/>1.370 latih · 343 uji]
    S --> P[Preprocessing<br/>scaler + one-hot]
    P --> M1[Linear Regression]
    P --> M2[Random Forest]
    M1 --> C{Bandingkan<br/>MAE · RMSE · R²}
    M2 --> C
    C --> X[Ekspor .joblib<br/>model terbaik]
    X --> API[API tim Gen AI<br/>POST /predict]
```

#### Data dan sumbernya

| Sumber | Isi | Catatan |
| --- | --- | --- |
| `dataset_estimasi_cuci_sepatu.csv` (tim Data Science) | 2.000 baris pesanan dummy dengan 35 kolom, termasuk `actual_duration_hours` dan `actual_days` sebagai target | **Data dummy.** Dipakai oleh notebook pelatihan model |
| [`data-science/data/`](data-science/README.md) | 3.000 pesanan, 1.923 pelanggan, 4.586 item, dan 14.594 riwayat status (1 Januari s.d. 3 Desember 2026) | **Data dummy** buatan [`generate_dummy.py`](data-science/scripts/generate_dummy.py) dengan seed tetap. Dipakai untuk analisis bisnis dan dasbor |
| [`data-science/data/processed/duration_dataset.csv`](data-science/data/processed/duration_dataset.csv) | 2.440 baris siap latih, dibagi `train`/`test` berdasarkan waktu (sebelum 1 Oktober 2026 = latih) | Kolom estimasi lama sengaja dibuang agar tidak terjadi kebocoran label |

> [!NOTE]
> Semua data adalah buatan, jadi tidak ada data pribadi orang sungguhan.

#### Preprocessing

Semua langkah ada di satu `Pipeline` scikit-learn, sehingga perlakuan yang sama otomatis berlaku saat model dipakai untuk memprediksi.

| Tahap | Yang dilakukan | Alasan |
| --- | --- | --- |
| 1. Seleksi baris | Hanya `order_type == "treatment"` dan `status` ∈ {`completed`, `done`}. **2.000 → 1.713 baris** | Hanya pesanan cuci yang selesai yang punya durasi aktual |
| 2. Feature engineering | `is_express` (1 bila layanan utama `EXPRESS`), `non_express_pairs` (= `total_pairs − 1`, 0 bila express), `non_express_queue` (= `active_queue_count`, 0 bila express) | Express dikerjakan dengan jalur sendiri, jadi jumlah pasang dan antrean reguler tidak memengaruhinya |
| 3. Pemilihan fitur | 12 fitur (tabel di bawah) | Hanya informasi yang sudah diketahui saat pesanan masuk |
| 4. Target | `actual_duration_hours / 24` (hari, kontinu) untuk pelatihan; `actual_days` (hari bulat) untuk evaluasi | Pelatihan pada nilai kontinu lebih halus, evaluasi pada hari bulat sesuai yang dilihat pembeli |
| 5. Pembagian data | 80:20 acak, `random_state=42` → **1.370 latih, 343 uji** | Hasil bisa diulang |
| 6. Numerik | `StandardScaler` | Skala fitur sama |
| 7. Kategorikal | `OneHotEncoder(handle_unknown="ignore")` | Kategori baru saat produksi tidak membuat model galat |

| Jenis | Fitur |
| --- | --- |
| Kategorikal (4) | `primary_catalog_code`, `fulfillment`, `shoe_material`, `dirt_level` |
| Numerik (8) | `est_days_hint`, `total_pairs`, `non_express_pairs`, `addon_count`, `active_queue_count`, `non_express_queue`, `is_weekend`, `is_rainy_season` |

#### Perbandingan model

Dua model dilatih dengan data dan metrik yang sama. Metrik dihitung pada **343 data uji**, terhadap durasi aktual dalam hari.

| Model | Konfigurasi | MAE (hari) ↓ | RMSE (hari) ↓ | R² ↑ | Akurasi toleransi ±1 hari ↑ |
| --- | --- | :---: | :---: | :---: | :---: |
| **Linear Regression** ✅ | bawaan scikit-learn | **0,3509** | **0,4299** | **0,9334** (93,34%) | **99,71%** |
| Random Forest Regressor | `n_estimators=300`, `max_depth=10`, `min_samples_leaf=3`, `random_state=42` | 0,4101 | 0,5205 | 0,9024 (90,24%) | 99,42% |

<sub>MAE, RMSE, dan R² dihitung dari prediksi kontinu. "Akurasi toleransi" dihitung dari prediksi yang dibulatkan dan dibatasi 1–10 hari, lalu dihitung persentase yang selisihnya ≤ 1 hari. Sumber angka: notebook `Prediksi_Waktu_Lava_Street_1.ipynb`.</sub>

<!-- TODO(tim): salin notebook ke data-science/notebooks/ dan tautkan di sini, beserta dataset_estimasi_cuci_sepatu.csv bila boleh dipublikasikan. -->

**Cara membaca hasilnya**

- **MAE 0,35 hari (±8,4 jam)**: rata-rata prediksi Linear Regression meleset sekitar 8 jam dari durasi aktual. Random Forest meleset ±9,8 jam.
- **RMSE hampir sama dengan MAE**: tidak ada prediksi yang meleset jauh. Pada Random Forest selisih RMSE-MAE lebih besar, artinya ada beberapa prediksi yang meleset lumayan jauh.
- **R² 93%**: sekitar 93% variasi durasi bisa dijelaskan oleh fitur pesanan.
- **±1 hari di atas 99%**: hampir semua prediksi tepat atau meleset paling banyak satu hari.

#### Model yang dipilih dan alasannya

**Linear Regression dipilih**, dengan kriteria R² tertinggi pada data uji. Alasannya:

1. **Unggul di semua metrik**: MAE, RMSE, R², dan akurasi ±1 hari semuanya lebih baik daripada Random Forest.
2. **Lebih sederhana dan cepat**: ringan untuk dilayani lewat API serverless, dan koefisiennya mudah dijelaskan ke pemilik usaha.
3. **Lebih stabil**: tidak ada prediksi yang meleset jauh (RMSE ≈ MAE).

> [!NOTE]
> Linear Regression menang kemungkinan karena data dummy dibuat dari aturan yang hampir linear (durasi dasar per layanan ditambah penyesuaian per pasang dan add-on). Pada data nyata yang lebih berantakan dan tidak linear, Random Forest atau model lain bisa jadi lebih baik, jadi perbandingan ini perlu diulang saat data asli tersedia. Lihat [Keterbatasan](#keterbatasan-fitur-ai).

Model terbaik disimpan sebagai satu artefak `.joblib` berisi nama model, `Pipeline` (preprocessing + model), dan daftar fitur. File itu dibawa ke layanan estimasi tim Gen AI.

#### Penyajian model lewat FastAPI

```mermaid
%%{init: {"theme":"base","themeVariables":{"primaryColor":"#DBEAFE","primaryTextColor":"#0B3A5F","primaryBorderColor":"#2563EB","lineColor":"#475569","secondaryColor":"#EFF6FF","tertiaryColor":"#F8FAFC","noteBkgColor":"#FEF3C7","noteTextColor":"#78350F","actorBkg":"#DBEAFE","actorBorder":"#2563EB","actorTextColor":"#0B3A5F","signalColor":"#475569"}}}%%
sequenceDiagram
    autonumber
    actor Admin
    participant FE as Front-end
    participant EX as Express (back-end)
    participant FA as ai-service (FastAPI)
    participant GA as API tim Gen AI (/predict)

    Admin->>FE: Pilih layanan, jumlah pasang, metode
    FE->>EX: POST /api/admin/orders/estimate
    EX->>FA: POST /predict/duration (X-Internal-Key)
    FA->>GA: POST /predict (kode model, fitur)
    GA-->>FA: model_name, estimated_days
    FA-->>EX: estimated_days (1–14), model
    EX-->>FE: ai_estimate_days + suggested_days
    FE-->>Admin: Saran estimasi (bisa dikoreksi)
```

Peran tiap lapisan:

| Lapisan | Tugas |
| --- | --- |
| **Express** | Menyusun fitur dari item pesanan, memanggil `ai-service` dengan batas waktu `AI_TIMEOUT_MS`, menerapkan batas hari per layanan cepat, dan menyimpan `ai_estimate_days` |
| **`ai-service` (FastAPI)** | Memverifikasi kunci internal, memvalidasi input (Pydantic), menerjemahkan kode katalog ke kode model, lalu memanggil `POST /predict` milik tim Gen AI. Hasil dibatasi 1–14 hari |
| **API tim Gen AI** | Menjalankan model `.joblib` dan mengembalikan `model_name` dan `estimated_days` |

**Penerjemahan katalog ke kode model.** Model hanya mengenal kode `FAST`, `DEEP`, dan `EXPRESS`, sehingga layanan lain dipetakan ke yang terdekat. Bila satu pesanan berisi beberapa layanan, layanan dengan `est_days_hint` terbesar menjadi layanan utama.

| Layanan katalog | Kode model | `est_days_hint` | Bahan yang diasumsikan |
| --- | :---: | :---: | --- |
| EASY, KIDS | `FAST` | 2 | canvas |
| MEDIUM | `FAST` | 3 | canvas |
| DEEP, WHITE | `DEEP` | 3 | canvas |
| LEATHER, BOOTS | `DEEP` | 4 | leather |
| SUEDE | `DEEP` | 4 | suede |
| EXPRESS | `EXPRESS` | 1 | canvas |

Fitur `dirt_level` dan `active_queue_count` belum ada di form pesanan, jadi nilainya memakai bawaan model. Jumlah pasang dipotong maksimal 30 sebelum dikirim, dan hasilnya tetap dibatasi 1–14 hari.

**Aturan bisnis setelah prediksi (di Express).** Hasil mentah AI disimpan apa adanya di `ai_estimate_days`. Angka yang disarankan ke admin (`suggested_days`) dibatasi: pesanan Express maksimal 1 hari, Fast Track maksimal 2 hari, dan Unyellowing menambah 2 hari pada batas itu.

**Baseline saat AI gagal.** Express mengembalikan `503 AI_UNAVAILABLE` beserta saran `baseline_days`: nilai terbesar dari rata-rata durasi aktual per layanan (pesanan selesai di database), dibulatkan ke atas. Layanan tanpa riwayat memakai `est_days_hint`. Estimasi lalu ditandai `estimate_source = baseline`.

---

### B. Fitur generatif (Gen AI, Gemini)

Dua fitur memakai **model bahasa proprietary (Google Gemini)** lewat API tim Gen AI. Keduanya selalu menempatkan **admin sebagai penentu akhir**: hasil ekstraksi chat tidak menjadi pesanan sebelum admin menyimpannya, dan draf aftercare tidak pernah terkirim ke pelanggan tanpa disalin dan dikirim admin sendiri.

#### B1. Isi form pesanan dari teks chat WhatsApp

| 😖 Masalah | 💡 Solusi |
| --- | --- |
| Admin menyalin informasi pesanan dari chat ke form secara manual. | Admin menempel teks chat (maksimal 2.000 karakter), lalu AI mengekstrak datanya. |

```mermaid
%%{init: {"theme":"base","themeVariables":{"primaryColor":"#DBEAFE","primaryTextColor":"#0B3A5F","primaryBorderColor":"#2563EB","lineColor":"#475569","secondaryColor":"#EFF6FF","tertiaryColor":"#F8FAFC","noteBkgColor":"#FEF3C7","noteTextColor":"#78350F","actorBkg":"#DBEAFE","actorBorder":"#2563EB","actorTextColor":"#0B3A5F","signalColor":"#475569"}}}%%
sequenceDiagram
    autonumber
    actor Admin
    participant EX as Express
    participant FA as ai-service
    participant GA as API tim Gen AI (Gemini)

    Admin->>EX: POST /api/admin/orders/parse-chat {text}
    EX->>FA: POST /extract/order
    FA->>GA: POST /extract-chat {chat_text, reference_date}
    GA-->>FA: nama, nomor, jenis sepatu, bahan, kode layanan, add-on, metode, tanggal, catatan
    FA-->>EX: field mentah hasil ekstraksi
    Note over EX: Memetakan ke katalog, memvalidasi nomor<br/>dan jadwal, menandai field yang tidak yakin
    EX-->>Admin: Form terisi + daftar field tidak yakin
```

Yang dilakukan setiap lapisan:

- **`ai-service`** menambahkan `reference_date` (hari ini, WIB) agar kata seperti "besok" bisa diubah menjadi tanggal. Hasil mentah dikembalikan apa adanya.
- **Express** memetakan hasil mentah ke aturan aplikasi: kode model → layanan katalog (misalnya `DEEP` + kata "suede" → `SUEDE`), jumlah pasang diperkirakan dari teks (1–10), nomor ponsel dinormalkan, area dan slot waktu dicari dari teks, dan tanggal ditolak bila di luar rentang pemesanan.
- **Field yang tidak lolos validasi** ditandai sebagai tidak yakin (`uncertain_fields`) agar admin memeriksanya. Skor keyakinan bersifat biner: 1 bila terisi dan lolos validasi, 0 bila tidak.
- **Beberapa pesanan dalam satu chat** dideteksi secara heuristik (lebih dari satu nomor WhatsApp atau lebih dari satu kata "nama"), karena API ekstraksi hanya mengembalikan pesanan pertama.
- Hasil **tidak disimpan** sampai admin menekan simpan.

#### B2. Draf pesan aftercare

| 😖 Masalah | 💡 Solusi |
| --- | --- |
| Tips perawatan setelah sepatu selesai perlu disesuaikan dengan layanan dan bahan, dan menulisnya satu per satu memakan waktu. | Saat status **Selesai**, admin menekan tombol buat draf; AI menulis pesan ramah yang bisa diedit dan disalin ke WhatsApp. |

| Aturan | Nilai |
| --- | --- |
| Status pesanan | Hanya **Selesai** |
| Batas draf | Maksimal **5 per pesanan** (dijaga dengan kunci baris database agar dua klik bersamaan tidak lolos) |
| Data yang dikirim ke AI | **Hanya nama depan, nama layanan, dan catatan bahan.** Kode pesanan asli, nomor telepon, alamat, dan catatan pelanggan **tidak dikirim** |
| Bahan tidak diketahui | AI diminta tidak menyebut bahan sepatu |
| Draf dari template | Ditolak. Bila API tim Gen AI mengembalikan `source` selain `genai` (misalnya template karena kuota habis), hasilnya dianggap gagal dan tidak disimpan |
| Pencatatan | Draf disimpan beserta nama model (`GEMINI_MODEL`), dan waktu disalin dicatat |
| Pengiriman | **Tidak otomatis.** Admin menyalin dan mengirim sendiri |

#### Prompt

Prompt dan pemanggilan Gemini berada di layanan tim Gen AI, bukan di repo ini (folder `ai-service/app/prompts/` sengaja kosong). Repo ini hanya mengirim data terstruktur (lihat tabel di atas) dan memvalidasi balasannya.

---

### Keamanan, privasi, dan kegagalan AI

| Topik | Perilaku |
| --- | --- |
| **Autentikasi antar-layanan** | Semua endpoint AI memerlukan header `X-Internal-Key`. Kunci kosong di server berarti semua permintaan ditolak (`401`) |
| **Peringatan privasi** | Form isi-otomatis memperingatkan admin: _"Jangan tempel data pelanggan asli. Teks dikirim ke layanan AI pihak ketiga."_ |
| **Teks chat = data, bukan perintah** | Teks chat diperlakukan sebagai data; hasilnya divalidasi ulang oleh Express sebelum dipakai |
| **Log tanpa data pribadi** | Saat AI gagal, log hanya mencatat jenis galat, bukan isi permintaan |
| **Batas waktu** | `ai-service` menunggu API tim Gen AI maksimal 8 detik; Express menunggu `ai-service` maksimal `AI_TIMEOUT_MS` (10 detik). Urutan ini memastikan Express menerima `503` yang rapi, bukan timeout |
| **Galat AI** | Semua kegagalan AI menjadi `503 AI_UNAVAILABLE` dengan pesan yang bisa ditindaklanjuti ("isi manual"). Aplikasi tidak pernah berhenti bekerja karena AI |
| **Dokumentasi interaktif** | `/docs` (Swagger) di `ai-service` mati kecuali `DOCS_ENABLED=true` |

### Keterbatasan fitur AI

> [!WARNING]
> - **Akurasi berasal dari data dummy.** Data durasi dibuat dari rumus, sehingga model pada dasarnya mempelajari ulang rumus itu. Angka seperti R² 93% **tidak boleh dibaca sebagai kinerja pada pesanan nyata**, yang juga dipengaruhi hal yang tidak tercatat.
> - **Dua fitur belum tersedia di form.** `dirt_level` dan `active_queue_count` dipakai model tetapi belum diisi dari aplikasi, jadi memakai nilai bawaan.
> - **Pemetaan layanan ke kode model masih manual.** Tabel di `ai-service/app/services/estimator.py` harus diubah bila katalog atau model berubah.
> - **Ekstraksi chat hanya mengembalikan satu pesanan** dan keyakinannya biner, bukan skor.
> - **Ketergantungan pihak ketiga.** Fitur AI bergantung pada API tim Gen AI dan kuota Gemini mereka.
> - **Pembagian data acak.** Notebook model memakai pembagian acak 80:20. Untuk menilai prediksi pesanan masa depan, pembagian berdasarkan waktu (seperti pada `duration_dataset.csv`) lebih jujur.

<p align="right"><a href="#readme-top">↑ kembali ke atas</a></p>

---

## 🧰 Tech stack

| Lapisan | Teknologi |
| --- | --- |
| 🎨 **Front-end** | React 19, React Router 8, Vite 8, Tailwind CSS 4, Radix UI (pola shadcn/ui), Lucide Icons, Recharts, Sonner, Axios |
| ⚙️ **Back-end** | Node.js 24, Express 5, Prisma 7 (`@prisma/adapter-pg`), Zod, Helmet, compression |
| 🗄️ **Database** | PostgreSQL (Neon) |
| 🧠 **AI service** | Python 3.13, FastAPI, Pydantic, Uvicorn (hanya stdlib untuk memanggil API tim Gen AI) |
| 📈 **Model ML** | pandas, NumPy, scikit-learn (`Pipeline`, `ColumnTransformer`, Linear Regression, Random Forest), joblib, matplotlib, seaborn |
| ✨ **Gen AI** | Google Gemini lewat API tim Gen AI |
| 🔬 **Data science** | pandas, NumPy, matplotlib, Jupyter Notebook |
| 🧪 **Pengujian** | Vitest, Testing Library, MSW (mock API), Supertest, Playwright (E2E), pytest |
| 🧹 **Kualitas kode** | ESLint, Prettier, Ruff, gitleaks |
| 🚀 **CI/CD dan hosting** | GitHub Actions, Vercel |
| 🎯 **Desain** | Figma (hi-fi), font Poppins dan Inter |

<p align="right"><a href="#readme-top">↑ kembali ke atas</a></p>

---

## 📁 Struktur folder

<details open>
<summary><b>Lihat struktur lengkap</b></summary>

```text
lavestreat/
├── frontend/              # React + Vite (portal pembeli dan panel admin)
│   ├── src/
│   │   ├── api/           #   klien HTTP (publik dan admin)
│   │   ├── app/           #   router, kerangka admin, loader
│   │   ├── assets/        #   logo, foto beranda, galeri sebelum/sesudah
│   │   ├── components/    #   layout dan komponen UI (pola shadcn/ui)
│   │   ├── features/      #   modul per fitur (dasbor, form pesanan, detail, dll.)
│   │   ├── hooks/         #   custom hooks
│   │   ├── lib/           #   util format, status, bisnis
│   │   ├── mocks/         #   handler MSW + data dummy
│   │   └── pages/         #   halaman publik dan admin
│   └── tests/             #   Vitest + Testing Library + E2E Playwright
├── backend/               # Express 5 + Prisma
│   ├── prisma/            #   schema, migrasi, seed katalog
│   ├── scripts/           #   buat/reset admin, hapus data dummy
│   ├── src/modules/       #   auth, orders, photos, invoice, estimate, chat, aftercare, dashboard, ...
│   └── tests/
├── ai-service/            # FastAPI (estimasi durasi, ekstraksi chat, aftercare)
│   ├── app/
│   │   ├── routers/       #   health, predict, genai
│   │   ├── schemas/       #   kontrak request/response (Pydantic)
│   │   └── services/      #   penerjemah katalog→model, klien API tim Gen AI
│   └── tests/             #   pytest
├── data-science/          # data dummy, notebook analisis, skrip pembuat data
│   ├── data/              #   customers, orders, order_items, order_status_history, processed/
│   ├── notebooks/         #   analisis_bisnis.ipynb
│   └── scripts/           #   generate_dummy.py
├── shared/                # konstanta bersama (@lavestreat/shared)
├── api/                   # entri fungsi serverless Vercel untuk Express
├── .github/
│   ├── workflows/ci.yml   #   lint, tes, build, pemindaian rahasia
│   └── readme/            #   gambar untuk README ini
├── .env.example
└── playwright.config.js
```

</details>

<p align="right"><a href="#readme-top">↑ kembali ke atas</a></p>

---

## 🏁 Memulai

### Prasyarat

| Alat | Versi |
| --- | --- |
| Node.js | **24** (lihat `.nvmrc`, minimum 22.22) |
| npm | bawaan Node.js |
| Python | **3.13** (lihat `ai-service/.python-version`), hanya untuk `ai-service` dan `data-science` |
| PostgreSQL | Neon (atau PostgreSQL lokal), hanya untuk mode penuh |

### Mode mock (tercepat, tanpa back-end dan database)

Cocok untuk melihat tampilan dan alur tanpa menyiapkan apa pun.

```bash
npm install
npm run dev -w frontend -- --mode mock
```

Buka `http://localhost:5173`. Semua panggilan `/api` dijawab oleh **MSW** dari `frontend/src/mocks/` (data dummy, hilang saat halaman dimuat ulang). Login admin: **`owner` / `dummy-owner`**. ID pesanan untuk halaman Lacak ada di [Tampilan](#-tampilan).

> [!NOTE]
> Belum dimock: unduh foto dan nota (PUB-04, PUB-05, ADM-14, ADM-15) serta fitur P1 (ADM-16 s.d. ADM-18).

### Mode penuh (dengan back-end, database, dan AI)

**1. Instal dependensi dan siapkan env**

```bash
npm install
cp .env.example backend/.env       # isi nilainya, lihat tabel di bawah
cp .env.example ai-service/.env    # cukup bagian ai-service
```

**2. Siapkan database**

```bash
npm run db:generate -w backend     # generate Prisma Client
npm run db:migrate -w backend      # jalankan migrasi
npm run db:seed -w backend         # isi katalog layanan
npm run admin:create -w backend    # buat akun admin dari ADMIN_USERNAME/ADMIN_PASSWORD
```

**3. Jalankan back-end dan front-end** (dua terminal)

```bash
npm run dev -w backend             # Express, http://localhost:3000
npm run dev -w frontend            # Vite, http://localhost:5173 (proxy /api ke Express)
```

**4. Jalankan AI service** (terminal ketiga)

```bash
cd ai-service
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
uvicorn app.main:app --reload      # http://localhost:8000
```

> [!IMPORTANT]
> Pastikan `AI_INTERNAL_KEY` **sama** di `backend/.env` dan `ai-service/.env`, dan `AI_SERVICE_URL` di back-end menunjuk ke `http://localhost:8000`.

> [!TIP]
> Tanpa `ML_ESTIMATOR_URL` (URL API tim Gen AI), aplikasi tetap berjalan penuh. Tombol estimasi AI dan isi-otomatis akan menampilkan pesan "isi manual", dan estimasi memakai angka baseline.

**Memeriksa `ai-service`:**

```bash
curl http://localhost:8000/health
# {"status":"ok"}
```

<p align="right"><a href="#readme-top">↑ kembali ke atas</a></p>

---

## 🔑 Variabel lingkungan

Salin `.env.example` ke `backend/.env` (back-end dan skrip) dan ke `ai-service/.env` (layanan AI).

> [!CAUTION]
> **Jangan pernah commit nilai asli.**

<details>
<summary><b>Back-end</b> (<code>backend/.env</code>)</summary>

| Variabel | Contoh | Keterangan |
| --- | --- | --- |
| `NODE_ENV` | `development` | `development` / `production` |
| `PORT` | `3000` | Port Express |
| `DATABASE_URL` | `postgresql://...` | Koneksi **pooled** Neon, dipakai aplikasi |
| `DIRECT_URL` | `postgresql://...` | Koneksi **direct** Neon, dipakai CLI Prisma untuk migrasi |
| `SESSION_SECRET` | _string acak panjang_ | Rahasia penandatangan sesi admin |
| `IP_HASH_SALT` | _string acak_ | Salt untuk hash IP (rate limit tanpa menyimpan IP asli) |
| `APP_ORIGIN` | `http://localhost:5173` | Origin aplikasi |
| `FRONTEND_DIST_DIR` | `../frontend/dist` | Lokasi hasil build front-end yang disajikan Express |
| `TRUST_PROXY_HOPS` | `0` (lokal) / `1` (Vercel) | Jumlah proxy tepercaya. Server menolak start bila `NODE_ENV=production` dan nilainya `0` |
| `AI_SERVICE_URL` | `http://localhost:8000` | URL `ai-service` |
| `AI_INTERNAL_KEY` | _string acak_ | Kunci internal back-end ↔ `ai-service` (harus sama di keduanya) |
| `AI_TIMEOUT_MS` | `10000` | Batas waktu panggilan ke `ai-service` |
| `SERVICE_AREA_BBOX` | _koordinat_ | Batas wilayah layanan (opsional) |
| `ADMIN_USERNAME` | `owner` | Hanya untuk skrip `admin:create` / `admin:reset` |
| `ADMIN_PASSWORD` | _kata sandi kuat_ | Hanya untuk skrip `admin:create` / `admin:reset` |

</details>

<details>
<summary><b>AI service</b> (<code>ai-service/.env</code>)</summary>

| Variabel | Contoh | Keterangan |
| --- | --- | --- |
| `PORT` | `8000` | Port FastAPI |
| `AI_INTERNAL_KEY` | _sama dengan back-end_ | Memverifikasi panggilan dari back-end |
| `ML_ESTIMATOR_URL` | `https://<host>/predict` | URL lengkap `POST /predict` API tim Gen AI. `/aftercare` dan `/extract-chat` dipanggil di host yang sama. Kosong atau mati: fitur AI mengembalikan `503` dan Express memakai baseline |
| `GEMINI_MODEL` | _nama model_ | Label model yang dicatat pada draf aftercare. Kunci Gemini ada di proyek Vercel tim Gen AI |
| `DOCS_ENABLED` | `false` | `true` untuk mengaktifkan `/docs` (Swagger) |

</details>

<details>
<summary><b>Front-end</b> (opsional, hanya dev)</summary>

| Variabel | Contoh | Keterangan |
| --- | --- | --- |
| `VITE_DEV_API_TARGET` | `http://localhost:3000` | Target proxy `/api` saat `npm run dev`. **Tidak boleh berisi rahasia.** |

</details>

<p align="right"><a href="#readme-top">↑ kembali ke atas</a></p>

---

## 📚 Dokumentasi API

Semua rute ada di `/api`. Rute `/api/admin/*` memerlukan sesi login admin; rute `/api/public/*` terbuka dengan rate limit.

### API publik (`/api/public`)

| Metode | Rute | Fungsi |
| --- | --- | --- |
| `GET` | `/catalog` | Katalog aktif, ongkir, slot waktu, dan batas hari pemesanan |
| `POST` | `/orders` | Membuat pesanan (JSON atau multipart dengan foto). Mendukung `Idempotency-Key` |
| `GET` | `/orders/:code` | Melacak pesanan dengan ID `LS-XXXXXXXX` |
| `GET` | `/orders/:code/photos/:photoId` | Foto pesanan |
| `GET` | `/orders/:code/invoice` | Nota |

### API admin (`/api/admin`)

| Kelompok | Rute |
| --- | --- |
| Sesi | `POST /auth/login` · `POST /auth/logout` · `GET /auth/me` |
| Pesanan | `GET /orders` · `POST /orders` · `GET /orders/:id` · `PATCH /orders/:id` · `POST /orders/:id/confirm` · `POST /orders/:id/status` |
| **AI** 🤖 | `POST /orders/estimate` (pratinjau) · `POST /orders/:id/estimate` · `POST /orders/parse-chat` · `POST /orders/:id/aftercare` · `PATCH` draf aftercare (tandai disalin / ubah isi) |
| Foto dan nota | `POST /orders/:id/photos` · `GET`/`DELETE /orders/:id/photos/:photoId` · `GET /orders/:id/invoice` |
| Pelanggan dan dasbor | `GET /customers` · `GET /customers/:customerId` · `GET /dashboard?from=&to=&service=` |

### API `ai-service` (FastAPI, internal)

> [!NOTE]
> Hanya dipanggil oleh Express. Semua endpoint selain `/health` memerlukan header `X-Internal-Key`.

| Metode | Rute | Fungsi | Galat |
| --- | --- | --- | --- |
| `GET` | `/health` | Pemeriksaan kesehatan | |
| `POST` | `/predict/duration` | Estimasi durasi pengerjaan | `401` kunci salah · `422` layanan tidak dikenal · `503` model tidak tersedia |
| `POST` | `/extract/order` | Ekstraksi pesanan dari teks chat | `401` · `503` |
| `POST` | `/generate/aftercare` | Draf pesan aftercare | `401` · `422` · `503` |

<details>
<summary><b>Contoh permintaan dan respons</b></summary>

**Estimasi durasi**

```bash
curl -X POST http://localhost:8000/predict/duration \
  -H "Content-Type: application/json" \
  -H "X-Internal-Key: $AI_INTERNAL_KEY" \
  -d '{
    "services": ["DEEP", "SUEDE"],
    "addons": ["UNYELLOWING"],
    "fulfillment": "pickup",
    "order_date": "2026-12-16",
    "pairs": 2
  }'
```

```json
{ "estimated_days": 4, "model": "Linear Regression", "train_baseline_days": null }
```

> `estimated_days` dan `model` di atas adalah contoh bentuk respons; nilai sebenarnya bergantung pada model yang aktif di API tim Gen AI.

**Ekstraksi chat**

```bash
curl -X POST http://localhost:8000/extract/order \
  -H "Content-Type: application/json" -H "X-Internal-Key: $AI_INTERNAL_KEY" \
  -d '{"text": "Halo kak, mau cuci 2 pasang Deep Clean, dijemput di Sidoarjo besok pagi atas nama Budi"}'
```

Respons berisi field mentah (semuanya opsional): `customer_name`, `phone_number`, `shoe_item`, `shoe_material`, `primary_catalog_code`, `addon_names`, `delivery_method`, `target_date`, `extra_notes`.

**Aftercare**

```bash
curl -X POST http://localhost:8000/generate/aftercare \
  -H "Content-Type: application/json" -H "X-Internal-Key: $AI_INTERNAL_KEY" \
  -d '{"first_name": "Budi", "services": ["EASY", "SUEDE"], "material_notes": []}'
```

```json
{ "message": "<draf pesan dari Gemini>", "model": "<GEMINI_MODEL>" }
```

</details>

Bila `DOCS_ENABLED=true`, skema lengkap tersedia di `http://localhost:8000/docs`.

<p align="right"><a href="#readme-top">↑ kembali ke atas</a></p>

---

## 🔧 Perintah yang tersedia

**🧹 Kualitas dan tes**

| Perintah | Fungsi |
| --- | --- |
| `npm run lint` | ESLint + cek format Prettier (seluruh repo) |
| `npm run format` | Rapikan format dengan Prettier |
| `npm run test:e2e` | Tes end-to-end Playwright (viewport 360 px dan 1280 px) |

**🎨 Front-end**

| Perintah | Fungsi |
| --- | --- |
| `npm run dev -w frontend` | Server dev Vite |
| `npm run dev -w frontend -- --mode mock` | Server dev Vite dengan mock API (MSW) |
| `npm run build -w frontend` | Build produksi front-end |
| `npm run test -w frontend` | Tes unit/komponen front-end (Vitest) |

**⚙️ Back-end**

| Perintah | Fungsi |
| --- | --- |
| `npm run dev -w backend` | Express dengan auto-reload |
| `npm run test -w backend` | Tes back-end (Vitest + Supertest) |

**🗄️ Database dan admin**

| Perintah | Fungsi |
| --- | --- |
| `npm run db:generate -w backend` | Generate Prisma Client |
| `npm run db:migrate -w backend` | Buat dan jalankan migrasi (dev) |
| `npm run db:deploy -w backend` | Jalankan migrasi (produksi) |
| `npm run db:seed -w backend` | Isi katalog layanan |
| `npm run admin:create -w backend` | Buat akun admin |
| `npm run admin:reset -w backend` | Reset kata sandi admin |
| `npm run data:purge -w backend` | Hapus data dummy |

AI service (dari folder `ai-service/`): `ruff check .`, `ruff format .`, `pytest`.

Data science (dari folder `data-science/`): lihat [`data-science/README.md`](data-science/README.md) untuk membuat ulang data dan menjalankan notebook.

<p align="right"><a href="#readme-top">↑ kembali ke atas</a></p>

---

## 🧪 Pengujian dan kualitas kode

Setiap _pull request_ dan _push_ ke `main` menjalankan [GitHub Actions](.github/workflows/ci.yml) dengan tiga job:

| Job | Langkah |
| --- | --- |
| **js** | `npm ci` → generate Prisma → lint → tes front-end → tes back-end (PostgreSQL 17 sekali pakai) → build front-end |
| **ai-service** | `pip install` → `ruff check` → `ruff format --check` → `pytest` |
| **secrets** | Pemindaian seluruh riwayat git dengan **gitleaks** |

> [!TIP]
> Tes back-end membutuhkan database uji. Jalankan `backend/docker-compose.test.yml` dan atur `TEST_DATABASE_URL` (contoh ada di berkas CI).

<p align="right"><a href="#readme-top">↑ kembali ke atas</a></p>

---

## 🌐 Deployment (Vercel)

Dua proyek Vercel dari repo yang sama:

| Proyek | Root Directory | Konfigurasi |
| --- | --- | --- |
| **1. Web + API** | `/` | `vercel.json`: build front-end ke CDN, migrasi database saat build Production, `/api/*` ke Express (`api/index.js`) |
| **2. AI service** (FastAPI) | `ai-service` | Terdeteksi otomatis dari `app/main.py` dan `requirements.txt`; `ai-service/vercel.json` mencegah Vercel memakai konfigurasi root |

**Variabel lingkungan**

| Proyek | Variabel |
| --- | --- |
| **1. Web + API** | `DATABASE_URL` (pooled), `DIRECT_URL`, `SESSION_SECRET`, `IP_HASH_SALT`, `APP_ORIGIN` (URL Vercel), `TRUST_PROXY_HOPS=1`, `NODE_ENV=production`, `AI_SERVICE_URL` (URL proyek 2), `AI_INTERNAL_KEY` |
| **2. AI service** | `AI_INTERNAL_KEY`, `ML_ESTIMATOR_URL`, `GEMINI_MODEL` |

**Batasan Vercel yang memengaruhi aplikasi**

- Body permintaan maksimal 4,5 MB, jadi unggahan dibatasi 4 MB per permintaan. Browser memampatkan tiap foto ke ≤ 1,2 MB sebelum dikirim.
- Rate limit disimpan di tabel `rate_limits` karena memori tidak dibagi antar-instance fungsi.
- Migrasi (`prisma migrate deploy`) hanya berjalan pada build Production, tidak pada preview deployment.

<p align="right"><a href="#readme-top">↑ kembali ke atas</a></p>

---

## 📈 Status pengembangan

| Bagian | Status |
| --- | --- |
| Desain hi-fi (Figma) dan design token | ✅ Selesai |
| Front-end portal pembeli dan panel admin | ✅ Selesai |
| Optimasi performa (lazy loading, Lighthouse) | ✅ Selesai |
| Skema database, migrasi, seed katalog | ✅ Selesai |
| Endpoint API back-end (`/api/public/*`, `/api/admin/*`) | ✅ Terimplementasi, dengan tes |
| `ai-service` FastAPI (estimasi, ekstraksi chat, aftercare) | ✅ Terimplementasi, dengan tes |
| Data dummy dan analisis bisnis | ✅ Selesai |
| Pelatihan dan perbandingan model estimasi | ✅ Selesai (notebook tim Gen AI) |
| Tes end-to-end Playwright | ✅ Tersedia (`npm run test:e2e`) |
| Pengujian model pada data nyata | ⏳ Menunggu data asli LAVE STREAT |

<p align="right"><a href="#readme-top">↑ kembali ke atas</a></p>

---

## ✅ Pemenuhan kriteria capstone

Pemetaan kriteria _Main Quest (Minimum Viable Product)_ ke bagian README ini:

| Kriteria | Bagian yang menjawab |
| --- | --- |
| Menjelaskan permasalahan yang diselesaikan model | [Masalah yang diselesaikan oleh AI](#masalah-yang-diselesaikan-oleh-ai) dan [Masalah yang diselesaikan](#masalah-yang-diselesaikan) |
| Membangun model AI sesuai keadaan data tim Data Science | [Data dan sumbernya](#data-dan-sumbernya) |
| Menerapkan preprocessing sebelum dipakai model | [Preprocessing](#preprocessing) |
| Menggunakan sumber data, dataset, dan library dengan mencantumkan sumbernya | [Data dan sumbernya](#data-dan-sumbernya) dan [Sumber dan referensi](#-sumber-dan-referensi) |
| Fitur tambahan generatif AI dengan API model proprietary | [B. Fitur generatif (Gen AI, Gemini)](#b-fitur-generatif-gen-ai-gemini) |
| Membandingkan minimal 2 model dengan metrik sama, tabel, dan alasan pemilihan | [Perbandingan model](#perbandingan-model) dan [Model yang dipilih dan alasannya](#model-yang-dipilih-dan-alasannya) |
| Kerja sama dengan Full-stack lewat REST API FastAPI untuk serving model | [Penyajian model lewat FastAPI](#penyajian-model-lewat-fastapi) dan [API `ai-service`](#api-ai-service-fastapi-internal) |

<p align="right"><a href="#readme-top">↑ kembali ke atas</a></p>

---

## 📖 Sumber dan referensi

**Data**

| Sumber | Keterangan |
| --- | --- |
| `dataset_estimasi_cuci_sepatu.csv` | Dataset dummy buatan tim Data Science untuk melatih model estimasi |
| [`data-science/scripts/generate_dummy.py`](data-science/scripts/generate_dummy.py) | Generator data dummy proyek ini (seed `20260101`); tidak memakai data pelanggan nyata |

**Library dan layanan**

| Nama | Dipakai untuk | Tautan |
| --- | --- | --- |
| scikit-learn | Pipeline, preprocessing, Linear Regression, Random Forest, metrik | <https://scikit-learn.org> |
| pandas, NumPy | Pengolahan data | <https://pandas.pydata.org> · <https://numpy.org> |
| joblib | Menyimpan model terlatih | <https://joblib.readthedocs.io> |
| matplotlib, seaborn | Visualisasi hasil model | <https://matplotlib.org> · <https://seaborn.pydata.org> |
| FastAPI, Pydantic, Uvicorn | `ai-service` | <https://fastapi.tiangolo.com> · <https://docs.pydantic.dev> · <https://www.uvicorn.org> |
| Google Gemini | Model bahasa untuk ekstraksi chat dan aftercare (lewat API tim Gen AI) | <https://ai.google.dev/gemini-api/docs> |
| React, Vite, Tailwind CSS, Radix UI | Front-end | <https://react.dev> · <https://vite.dev> · <https://tailwindcss.com> · <https://www.radix-ui.com> |
| Express, Prisma, Zod | Back-end | <https://expressjs.com> · <https://www.prisma.io> · <https://zod.dev> |
| Neon, Vercel | Database dan hosting | <https://neon.tech> · <https://vercel.com> |
| Mock Service Worker | Mock API | <https://mswjs.io> |

---

<div align="center">
  <br />
  <a href="#readme-top">↑ kembali ke atas</a>
  <br /><br />
  <sub>Dibuat dengan 💙 oleh tim A26-CS119 untuk capstone Asah 2026.</sub>
</div>
