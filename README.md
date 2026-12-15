# DataTech Salary Dashboard

**Analisis Tren Gaji & Karier Bidang Data Science, AI, dan Machine Learning**

Dashboard visualisasi data berbasis web yang menyajikan tren kompensasi industri data sejak **2020 hingga lowongan terbaru** melalui tiga jenis grafik Chart.js: **line chart**, **pie chart**, dan **bar chart**. Dataset dasar Kaggle diperkaya **lowongan live dari Jobicy** yang otomatis ditambahkan ke dashboard. Proyek ini dibuat untuk memenuhi tugas mata kuliah **Visualisasi Data Berbasis Web**.

![Tampilan Dashboard Desktop](assets/screenshots/dashboard-desktop.png)

---

## 1. Link Deployment

| Platform | URL | Status |
|---|---|---|
| **GitHub Repository** | https://github.com/aulky/tech-career-analytics | Source code lengkap |
| **Vercel (utama)** | `[GANTI_LINK_VERCEL]` | Ganti dengan URL hasil deploy |
| **Cloudflare Pages (alternatif)** | `[GANTI_LINK_CLOUDFLARE]` | Opsional |

> **Catatan:** ganti `[GANTI_LINK_VERCEL]` dan `[GANTI_LINK_CLOUDFLARE]` setelah proses deploy selesai. Kedua platform hosting menggunakan arsitektur **static site / zero-build**, sehingga tidak memerlukan konfigurasi build khusus.

---

## 2. Judul dan Tujuan Dashboard

**Judul:** Analisis Tren Gaji & Karier Bidang Data Science, AI, dan Machine Learning

**Tujuan:**

1. Menyajikan gambaran tren rata-rata gaji tahunan industri data sejak 2020, termasuk lowongan live terbaru dari Jobicy.
2. Membandingkan rata-rata gaji antar posisi pekerjaan (job title) di bidang data, AI, dan machine learning.
3. Menunjukkan komposisi sistem kerja (remote, hybrid, dan on-site) pada data yang tersedia.
4. Menyediakan dashboard interaktif yang responsif, mudah dibaca, dan dapat diakses publik melalui URL deployment.
5. Menerapkan HTML5 semantik, CSS3 murni, JavaScript ES6+, serta Chart.js v4 dalam satu halaman statis tanpa backend dan tanpa proses build.

---

## 3. Screenshot Tampilan Dashboard

### Desktop

![Tampilan Dashboard Desktop](assets/screenshots/dashboard-desktop.png)

### Smartphone

<img src="assets/screenshots/dashboard-mobile.png" alt="Tampilan Dashboard Smartphone" width="390" />

Screenshot diambil dari dashboard yang berjalan, menggunakan viewport **1440 px** (desktop) dan **390 px** (smartphone). Bilah live pada screenshot menunjukkan lowongan Jobicy yang berhasil disinkronkan saat pengujian (60 data dasar + 35 live = 95 data).

---

## 4. Sumber dan Deskripsi Dataset

**Nama dataset dasar:** *Data Science, AI & ML Job Salaries*
**Sumber dataset dasar:** [Kaggle — Data Science Job Salaries](https://www.kaggle.com/datasets/ruchi798/data-science-job-salaries)
**Sumber data live:** [Jobicy Public API](https://jobicy.com/api/jobs)
**Periode:** 2020–2025 (dataset dasar) + tahun berjalan (lowongan live)
**Jumlah baris:** 60 data dasar + lowongan live yang tersinkron
**Format:** JSON statis (`data/ds_salaries.json`) + REST API JSON

Dataset asli di Kaggle memuat ribuan catatan gaji profesional data di berbagai negara. Untuk kebutuhan tugas ini, digunakan **sampel terkurasi sebanyak 60 baris** yang disusun mengikuti skema kolom dataset asli dan pola yang realistis:

- Rata-rata gaji meningkat dari tahun ke tahun.
- Urutan gaji konsisten: **Executive (EX) > Senior-level (SE) > Mid-level (MI) > Entry-level (EN)**.
- Delapan posisi pekerjaan, empat tingkat pengalaman, tiga sistem kerja, dan tiga ukuran perusahaan terwakili.
- Rentang gaji pada dataset: **US$51.200 – US$258.700**.

### Data live Jobicy

Dashboard mempertahankan seluruh dataset dasar, lalu **menambahkan lowongan live** dari endpoint publik Jobicy:

```text
https://jobicy.com/api/jobs?count=50&geo=usa&industry=data-science
```

- API publik tanpa API key dan mengizinkan CORS (`Access-Control-Allow-Origin: *`).
- Hanya lowongan dengan **gaji USD tahunan** yang dipakai; gaji minimum/maksimum dirata-rata.
- Judul lowongan dipetakan ke 8 kategori posisi yang sudah ada agar chart tetap konsisten.
- Tingkat pengalaman disimpulkan dari judul lowongan (director/principal/senior/junior).
- Jobicy hanya menayangkan lowongan **remote**, sehingga `remote_ratio` lowongan live bernilai `100`.
- Lowongan yang sudah tersinkron disimpan di `localStorage` (maksimal 120 record) agar tetap tampil saat jaringan bermasalah.
- Jika API gagal, dashboard **tetap menampilkan dataset dasar** dan memberi status pada bilah live.
- Jumlah total data dapat bertambah setiap kali tombol **Perbarui Live** ditekan; angka pada screenshot adalah snapshot saat pengujian.

### Struktur atribut

| Atribut | Tipe | Deskripsi | Contoh nilai |
|---|---|---|---|
| `work_year` | Integer | Tahun data gaji dicatat | `2025` |
| `experience_level` | String | Tingkat pengalaman kerja | `EN`, `MI`, `SE`, `EX` |
| `job_title` | String | Posisi pekerjaan | `Data Scientist` |
| `salary_in_usd` | Integer | Gaji tahunan yang dinormalisasi ke USD | `154400` |
| `remote_ratio` | Integer | Persentase kerja remote | `0`, `50`, `100` |
| `company_size` | String | Ukuran perusahaan | `S`, `M`, `L` |
| `source` | String | Asal record | `kaggle`, `jobicy` |

Record live memiliki atribut tambahan seperti `source_id`, `company_name`, `original_title`, `job_url`, dan `fetched_at`.

### Sebaran dataset dasar

| Dimensi | Komposisi |
|---|---|
| Tahun | 2020–2025, masing-masing 10 data |
| Tingkat pengalaman | SE 24 · MI 18 · EN 12 · EX 6 |
| Sistem kerja | Remote 36 · Hybrid 12 · On-site 12 |
| Ukuran perusahaan | L 24 · M 24 · S 12 |
| Posisi | 8 job title, masing-masing 7–8 data |

Data live menambahkan record baru di luar sebaran dasar tersebut. Karena Jobicy hanya menyediakan lowongan remote, proporsi remote pada tampilan gabungan akan lebih tinggi daripada dataset dasar.

### Definisi kategori

| Kode | Arti |
|---|---|
| `EN` | Entry-level / junior |
| `MI` | Mid-level |
| `SE` | Senior-level |
| `EX` | Executive / director / VP |
| `remote_ratio = 100` | Full remote |
| `remote_ratio = 50` | Hybrid |
| `remote_ratio = 0` | On-site |
| `S / M / L` | Small / Medium / Large company |

---

## 5. Penjelasan Masing-Masing Visualisasi

### 5.1 Line Chart — Tren Rata-Rata Gaji Tahunan

**Tujuan:** Menampilkan perubahan rata-rata gaji tahunan dari 2020 sampai tahun terbaru.

**Cara membaca:** Sumbu X menunjukkan `work_year` dan sumbu Y menunjukkan rata-rata `salary_in_usd`. Setiap titik mewakili rata-rata gaji pada tahun tersebut, dengan tooltip berisi nominal gaji dan jumlah sampel.

**Insight dataset dasar (2020–2025):**

| Tahun | Rata-rata gaji | Jumlah data |
|---|---:|---:|
| 2020 | US$102.430 | 10 |
| 2021 | US$106.070 | 10 |
| 2022 | US$118.500 | 10 |
| 2023 | US$121.370 | 10 |
| 2024 | US$131.000 | 10 |
| 2025 | US$134.870 | 10 |

- Rata-rata gaji tumbuh **31,7%** dalam enam tahun, dari US$102.430 menjadi US$134.870.
- Lonjakan terbesar terjadi pada **2021 → 2022** (sekitar +11,7%).
- Pertumbuhan mulai melandai pada **2024 → 2025** (sekitar +3,0%), meskipun tetap positif.

> Saat data live Jobicy aktif, chart menambahkan titik tahun berjalan (2026 pada pengujian). Titik tersebut berasal dari lowongan remote yang sedang dibuka, sehingga nilainya dapat berubah setiap kali data diperbarui.

### 5.2 Pie Chart — Proporsi Sistem Kerja

**Tujuan:** Menunjukkan komposisi pekerjaan berdasarkan `remote_ratio`.

**Cara membaca:** Tiga irisan mewakili **Remote** (`remote_ratio = 100`), **Hybrid** (`50`), dan **On-site** (`0`). Tooltip menampilkan persentase sekaligus jumlah data.

**Insight dataset dasar:**

| Sistem kerja | Jumlah | Persentase |
|---|---:|---:|
| Remote | 36 | 60% |
| Hybrid | 12 | 20% |
| On-site | 12 | 20% |

- **Remote mendominasi** dengan 60% dari total data dasar.
- Hybrid dan on-site memiliki proporsi yang sama, masing-masing 20%.
- Temuan ini mencerminkan tingginya adopsi kerja jarak jauh pada industri data dan teknologi.

> Lowongan live Jobicy seluruhnya remote, sehingga pie chart pada tampilan gabungan akan menunjukkan proporsi remote yang lebih tinggi. Komposisi tetap dihitung ulang setiap kali filter berubah.

### 5.3 Bar Chart — Perbandingan Rata-Rata Gaji per Posisi

**Tujuan:** Membandingkan rata-rata gaji antar kategori `job_title`.

**Cara membaca:** Delapan posisi diurutkan dari rata-rata gaji tertinggi ke terendah. Tooltip menampilkan rata-rata gaji dan jumlah sampel per posisi.

**Insight dataset dasar:**

| Posisi | Rata-rata gaji | Sampel |
|---|---:|---:|
| AI Engineer | US$154.388 | 8 |
| Machine Learning Engineer | US$135.700 | 8 |
| Research Scientist | US$128.838 | 8 |
| MLOps Engineer | US$127.786 | 7 |
| Data Scientist | US$120.086 | 7 |
| Data Engineer | US$114.029 | 7 |
| Data Analyst | US$92.663 | 8 |
| BI Analyst | US$73.771 | 7 |

- **AI Engineer** menjadi posisi dengan rata-rata gaji tertinggi pada dataset dasar.
- Selisih AI Engineer terhadap BI Analyst mencapai **109,3%**.
- Posisi yang beririsan langsung dengan AI/ML (AI Engineer, ML Engineer, MLOps) menempati peringkat atas, sejalan dengan tingginya permintaan talenta AI.

> Setelah lowongan live ditambahkan, urutan dapat berubah karena lowongan riset dan AI dari Jobicy umumnya menawarkan gaji lebih tinggi. Peringkat pada dashboard selalu dihitung dari data gabungan yang sedang aktif.

### 5.4 Peran Filter Interaktif

Filter **Tahun** dan **Tingkat Pengalaman** menghitung ulang seluruh KPI serta ketiga grafik secara dinamis. Contoh:

- Memilih `2020` + `SE` menampilkan 4 data dengan rata-rata gaji US$106.675.
- Filter aktif juga tersimpan pada URL (contoh: `?year=2024&level=SE`), sehingga tampilan dapat dibagikan ulang.
- Tombol **Reset Filter** mengembalikan dashboard ke seluruh data yang sedang aktif (dataset dasar + lowongan live).
- Opsi tahun baru (misalnya `2026`) otomatis ditambahkan saat lowongan live tahun tersebut tersedia.
- Jika filter menghasilkan 0 data, dashboard menampilkan **empty state** yang rapi, bukan grafik kosong atau error.

---

## 6. Fitur Utama

- **Zero-build architecture** — cukup HTML, CSS, JavaScript, dan JSON statis.
- **Data live Jobicy** — lowongan bergaji USD ditambahkan ke dataset dasar secara otomatis, dengan cache `localStorage` dan fallback ke data dasar saat offline.
- **Chart.js v4** melalui CDN resmi, dengan `responsive: true` dan `maintainAspectRatio: false`.
- **Empat KPI cards** yang ikut berubah saat filter diubah.
- **Filter tahun dan tingkat pengalaman** dengan indikator jumlah data aktif.
- **Format mata uang** menggunakan `Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })`.
- **Tooltip kustom** berisi nominal gaji, jumlah sampel, dan persentase.
- **Destroy & re-render** instance chart sebelum membuat chart baru untuk mencegah memory leak.
- **Empty state** dan penanganan error pemuatan data/library.
- **Responsif penuh**: desktop, tablet, dan smartphone; bar chart otomatis menjadi horizontal pada layar kecil.
- **Aksesibilitas**: HTML semantik, label form, `aria-label` pada canvas, skip link, fokus yang jelas, dan dukungan `prefers-reduced-motion`.
- **Siap deploy** ke Vercel dan Cloudflare Pages tanpa konfigurasi tambahan.

---

## 7. Struktur Proyek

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
│       ├── dashboard-mobile.png
│       └── .gitkeep
├── README.md
├── PENGUMPULAN_TUGAS.md
└── LAPORAN_TUGAS.md
```

| File | Fungsi |
|---|---|
| `index.html` | Struktur halaman semantik, panel filter, bilah status live, KPI, canvas chart, dan footer sumber data |
| `css/style.css` | Design system (CSS variables), layout Grid/Flexbox, dan media query responsif |
| `js/main.js` | Fetch dataset, integrasi Jobicy, cache live, agregasi, filter, render KPI, dan konfigurasi Chart.js |
| `data/ds_salaries.json` | Dataset dasar statis 60 baris |
| `assets/screenshots/` | Bukti screenshot desktop dan smartphone |
| `PENGUMPULAN_TUGAS.md` | Berkas ringkas untuk diunggah ke UI pengumpulan tugas |
| `LAPORAN_TUGAS.md` | Laporan tugas lengkap beserta prompt pengembangan |

---

## 8. Cara Menjalankan Secara Lokal

Karena data dimuat dengan `fetch()`, dashboard **harus dijalankan melalui server lokal**. Membuka `index.html` langsung dengan `file://` akan diblokir oleh kebijakan CORS browser.

### Opsi 1 — Python (tanpa instalasi tambahan)

```bash
# Jalankan dari root folder proyek
python -m http.server 8000
```

Buka `http://localhost:8000`.

### Opsi 2 — VS Code Live Server

1. Buka folder proyek di VS Code.
2. Klik kanan `index.html` → **Open with Live Server**.

### Opsi 3 — Node.js (opsional)

```bash
npx serve .
```

> Dashboard tidak membutuhkan Node.js untuk berjalan di produksi. Opsi ini hanya alternatif server lokal.

---

## 9. Langkah Deployment

### 9.1 Upload ke GitHub

```bash
git init
git add .
git commit -m "feat: add DataTech salary dashboard"
git branch -M main
git remote add origin https://github.com/aulky/tech-career-analytics.git
git push -u origin main
```

### 9.2 Deploy ke Vercel

1. Masuk ke [vercel.com](https://vercel.com) dan pilih **Add New → Project**.
2. Import repository GitHub `tech-career-analytics`.
3. Pada **Framework Preset**, pilih **Other**.
4. **Build Command** dikosongkan; **Output Directory** diarahkan ke `.` (root) atau dibiarkan default.
5. Klik **Deploy**. Vercel akan menayangkan situs statis dari `index.html`.
6. URL produksi: `[GANTI_LINK_VERCEL]`.

### 9.3 Deploy ke Cloudflare Pages

**Metode Git integration:**

1. Buka **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**.
2. Pilih repository yang sama.
3. Framework preset: **None**.
4. Build command: kosong.
5. Build output directory: `/` (root repository).
6. Klik **Save and Deploy**.

**Metode Direct Upload:**

1. Buka **Pages → Create → Upload assets**.
2. Upload seluruh isi folder proyek (tanpa folder induk).
3. URL produksi: `[GANTI_LINK_CLOUDFLARE]`.

### 9.4 Checklist Setelah Deploy

- [ ] Halaman utama terbuka dan data termuat (bukan empty state).
- [ ] Ketiga grafik tampil dan dapat di-hover.
- [ ] Filter tahun dan level mengubah KPI serta grafik.
- [ ] Tombol reset mengembalikan seluruh data aktif.
- [ ] Bilah live menampilkan status Jobicy; saat API diblokir, dataset dasar tetap tampil.
- [ ] Layout diuji pada desktop dan smartphone.
- [ ] URL deploy dan repository dicantumkan pada laporan.

---

## 10. Pengujian Responsivitas

| Perangkat | Viewport | Hasil |
|---|---|---|
| Desktop | 1440 × 900 | 4 KPI sejajar, line + pie 2 kolom, bar chart full-width |
| Laptop | 1280 × 800 | Layout tetap rapi, chart tidak terpotong |
| Tablet | 768 × 1024 | KPI 2 kolom, chart 1 kolom, filter menyesuaikan |
| Smartphone | 390 × 844 | KPI 1 kolom, filter menumpuk, bar chart horizontal, semua chart terbaca |

Pengujian dilakukan pada Google Chrome. Detail pengujian dan bukti screenshot tersedia pada dokumen `LAPORAN_TUGAS.md` yang dilampirkan terpisah saat pengumpulan.

---

## 11. Referensi Laporan

Dokumentasi pengumpulan tugas, identitas mahasiswa, analisis lengkap, bukti pengujian, dan **prompt pengembangan** tersedia pada:

**`LAPORAN_TUGAS.md`** — dokumen terpisah yang dilampirkan saat pengumpulan (tidak dipublikasikan di repository).

---

## 12. Teknologi & Kredit

| Komponen | Teknologi |
|---|---|
| Markup | HTML5 semantik |
| Styling | CSS3 (CSS Variables, Grid, Flexbox) |
| Logika | Vanilla JavaScript ES6+ (`fetch`, `async/await`) |
| Visualisasi | [Chart.js v4](https://www.chartjs.org/) via jsDelivr CDN |
| Tipografi | [Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans) |
| Dataset | [Kaggle — Data Science Job Salaries](https://www.kaggle.com/datasets/ruchi798/data-science-job-salaries) |
| Data live | [Jobicy — Public Jobs API](https://jobicy.com/api/jobs) |

---

<p align="center">
  Dibuat untuk tugas mata kuliah <strong>Visualisasi Data Berbasis Web</strong>.<br />
  © 2026 DataTech Analytics.
</p>
