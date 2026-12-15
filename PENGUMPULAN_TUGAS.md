# Pengumpulan Tugas — Dashboard Analitik Gaji Data Science, AI & ML

> **File ini disiapkan untuk diunggah ke UI pengumpulan tugas.**
> Sebelum upload, ganti semua nilai bertanda `[GANTI_...]`. Link repository GitHub sudah terisi dan siap dipakai.

---

## Identitas Mahasiswa

| Item | Isi |
|---|---|
| **Nama** | `MUHAMMAD AULIA MUZZAKI NUGRAHA` |
| **NIM** | `2311102051` |
| **Kelas** | `S1IF-11-02` |
| **Mata Kuliah** | Visualisasi Data Berbasis Web |
| **Topik** | Analisis Tren Gaji & Karier Bidang Data Science, AI, dan Machine Learning |

---

## 1. Link Wajib Pengumpulan

| Output | Link |
|---|---|
| **Repository GitHub** | https://github.com/aulky/tech-career-analytics |
| **Aplikasi Vercel** | `[GANTI_LINK_VERCEL]` |
| **Cloudflare Pages (opsional)** | `[GANTI_LINK_CLOUDFLARE]` |
| **README.md** | https://github.com/aulky/tech-career-analytics/blob/main/README.md |
| **Laporan lengkap** | `LAPORAN_TUGAS.md` (dokumen terpisah) |

### Cara mengganti link

1. Cari `[GANTI_LINK_VERCEL]` di file ini dan `README.md`, lalu ganti dengan URL Vercel.
2. Cari `[GANTI_LINK_CLOUDFLARE]` jika ingin mencantumkan URL Cloudflare Pages.
3. Ganti `[GANTI_NAMA]`, `[GANTI_NIM]`, dan `[GANTI_KELAS]` dengan data mahasiswa.
4. Pastikan repository bersifat **public** dan aplikasi Vercel dapat dibuka tanpa login.

---

## 2. Screenshot Dashboard

### Desktop — 1440 px

![Screenshot Dashboard Desktop](https://raw.githubusercontent.com/aulky/tech-career-analytics/main/assets/screenshots/dashboard-desktop.png)

### Smartphone — 390 px

<img src="https://raw.githubusercontent.com/aulky/tech-career-analytics/main/assets/screenshots/dashboard-mobile.png" alt="Screenshot Dashboard Smartphone" width="390" />

Screenshot menampilkan dashboard yang sudah berjalan, termasuk KPI, line chart, pie chart, bar chart, filter, dan bilah sinkronisasi lowongan live Jobicy.

---

## 3. Ringkasan README.md

### 3.1 Judul Dashboard

**Analisis Tren Gaji & Karier Bidang Data Science, AI, dan Machine Learning**

### 3.2 Tujuan Dashboard

1. Menyajikan tren rata-rata gaji tahunan industri data sejak 2020 hingga lowongan terbaru.
2. Membandingkan rata-rata gaji antar posisi pekerjaan di bidang data, AI, dan machine learning.
3. Menunjukkan komposisi sistem kerja remote, hybrid, dan on-site.
4. Menyediakan dashboard interaktif dan responsif yang dapat diakses publik melalui Vercel.
5. Menerapkan HTML5 semantik, CSS3 murni, JavaScript ES6+, dan Chart.js v4 tanpa proses build.

### 3.3 Sumber dan Deskripsi Dataset

| Item | Keterangan |
|---|---|
| **Dataset dasar** | [Kaggle — Data Science, AI & ML Job Salaries](https://www.kaggle.com/datasets/ruchi798/data-science-job-salaries) |
| **Data live** | [Jobicy Public API](https://jobicy.com/api/jobs) |
| **Periode** | 2020–2025 (dataset dasar) + tahun berjalan (lowongan live) |
| **Jumlah data dasar** | 60 baris terkurasi |
| **Format** | JSON statis (`data/ds_salaries.json`) + REST API JSON |
| **Mata uang** | US Dollar (USD) |

Dataset dasar berisi 60 baris sampel terkurasi yang mengikuti skema Kaggle: `work_year`, `experience_level`, `job_title`, `salary_in_usd`, `remote_ratio`, dan `company_size`. Data live dari Jobicy menambahkan lowongan bergaji USD yang sedang dibuka, lalu digabungkan tanpa menghapus data dasar.

### 3.4 Penjelasan Masing-Masing Visualisasi

#### Line Chart — Tren Rata-Rata Gaji Tahunan

Menampilkan perubahan rata-rata `salary_in_usd` per `work_year`. Sumbu X berisi tahun, sumbu Y berisi rata-rata gaji tahunan. Tooltip menampilkan nominal gaji dan jumlah sampel. Titik tahun berjalan berasal dari lowongan live Jobicy.

#### Pie Chart — Proporsi Sistem Kerja

Menampilkan komposisi `remote_ratio`: **Remote** (`100`, biru), **Hybrid** (`50`, teal), dan **On-site** (`0`, amber). Tooltip menampilkan persentase dan jumlah data.

#### Bar Chart — Rata-Rata Gaji per Posisi

Membandingkan rata-rata gaji pada 8 kategori `job_title`, diurutkan dari tertinggi ke terendah. Pada layar kecil, chart otomatis berubah menjadi horizontal agar label posisi tetap terbaca.

### 3.5 Link Deployment

| Platform | Link |
|---|---|
| **Vercel (utama)** | `[GANTI_LINK_VERCEL]` |
| **Cloudflare Pages (opsional)** | `[GANTI_LINK_CLOUDFLARE]` |
| **GitHub Repository** | https://github.com/aulky/tech-career-analytics |

---

## 4. Fitur Utama

- Dashboard responsif untuk desktop, tablet, dan smartphone.
- Empat KPI: total data, rata-rata gaji, posisi gaji tertinggi, dan persentase full remote.
- Filter tahun dan tingkat pengalaman; filter aktif tersimpan di URL.
- Tiga chart Chart.js v4: line, pie, dan bar.
- Data live Jobicy dengan cache `localStorage` dan fallback ke dataset dasar saat offline.
- Tombol reset filter, tooltip kustom, empty state, dan penanganan error.
- Zero-build: HTML, CSS, JavaScript, dan JSON statis tanpa bundler atau backend.

---

## 5. Teknologi

| Komponen | Teknologi |
|---|---|
| Markup | HTML5 semantik |
| Styling | CSS3 (CSS Variables, Grid, Flexbox) |
| Logika | Vanilla JavaScript ES6+ (`fetch`, `async/await`) |
| Visualisasi | Chart.js v4 via jsDelivr CDN |
| Tipografi | Plus Jakarta Sans |
| Dataset | Kaggle + Jobicy Public API |
| Hosting | Vercel / Cloudflare Pages |

---

## 6. Struktur File Proyek

```text
tech-career-analytics/
├── index.html
├── css/
│   └── style.css
├── js/
│   └── main.js
├── data/
│   └── ds_salaries.json
├── assets/
│   └── screenshots/
│       ├── dashboard-desktop.png
│       └── dashboard-mobile.png
├── README.md
├── PENGUMPULAN_TUGAS.md
└── LAPORAN_TUGAS.md
```

---

## 7. Cara Menjalankan Secara Lokal

Dashboard harus dijalankan melalui server lokal karena data dimuat dengan `fetch()`.

```bash
python -m http.server 8000
```

Buka `http://localhost:8000`.

---

## 8. Checklist Sebelum Upload

- [ ] `[GANTI_NAMA]`, `[GANTI_NIM]`, dan `[GANTI_KELAS]` sudah diisi.
- [ ] `[GANTI_LINK_VERCEL]` sudah diganti dengan URL Vercel yang aktif.
- [ ] `[GANTI_LINK_CLOUDFLARE]` sudah diganti atau dihapus jika tidak dipakai.
- [ ] Repository GitHub dapat dibuka publik.
- [ ] Aplikasi Vercel dapat dibuka tanpa login.
- [ ] Ketiga chart tampil dan filter berfungsi.
- [ ] Screenshot desktop dan smartphone tampil di file ini.
- [ ] `README.md` sudah memuat judul, tujuan, dataset, visualisasi, dan link deployment.
