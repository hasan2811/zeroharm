# 📋 PRD & System Documentation: Zero Harm — ADNOC Digital Site & HSE Inspection Suite

> **Status:** `PRODUCTION v1.0 (Unified PWA + Cloudflare Workers + Unified GAS + ADNOC Mirror)`  
> **Arsitektur:** Modular Zero-Build PWA (`public/index.html` + Native ES Modules, `sw.js v39`) + Cloudflare Workers Gateway (`src/index.js`) + Google Apps Script (`gas/Code.gs` + `gas/MirrorKpiCode.gs`)  
> **Tujuan Dokumen:** Menjadi referensi PRD awal & kontrak payload JSON untuk 36 checklist aktif (`10 MERAM + 11 HSE LSR + 15 ADNOC`). Untuk panduan operasional, modul terbaru, dan deployment, lihat [README.md](./README.md) dan [ANTIGRAVITY_MASTER_GUIDE.md](./ANTIGRAVITY_MASTER_GUIDE.md).

---

## 1. Executive Summary

Sistem ini terdiri dari **2 Portal Web Inspeksi Digital** yang beroperasi secara independen namun menggunakan pola arsitektur yang seragam. Kedua portal ini digunakan oleh tim HSE/Inspector di lapangan (Proyek ADNOC MERAM & ADNOC Onshore) untuk melakukan inspeksi digital, mengambil tanda tangan basah secara *real-time*, mencatat data ke Google Sheets, dan men-generate laporan PDF otomatis ke Google Drive.

| Atribut | Portal 1: ADNOC MERAM | Portal 2: ADNOC HSE (LSR) |
| :--- | :--- | :--- |
| **Nama Aplikasi** | ADNOC MERAM Digital Site Inspection | ADNOC HSE Digital Inspection |
| **Fokus Inspeksi** | Site Safety, Welfare, Vehicle, Environmental, Electrical, WAH | Life Saving Rules (LSR), PTW/JSA, Confined Space, Lifting, H2S, Radiation |
| **Jumlah Checklist** | 10 Checklist | 10 Checklist |
| **Tema UI/UX** | Corporate Navy & Blue (`#0C2340` / `#2563EB`) | Fresh Green & White (`#2EAD79` / `#F4FBF7`) — *Mobile-First Thumb-Zone* |
| **Navigasi** | Single-page (Grid kartu di atas + Form di bawah) | App-like View Switching (Menu Screen $\leftrightarrow$ Form Screen + Sticky Bottom Bar) |
| **Backend GAS** | Endpoint GAS 1 (Terpisah) | Endpoint GAS 2 (Terpisah) |

---

## 2. Product Requirements Document (PRD)

### 2.1 Target Pengguna (User Personas)
1. **HSE Officer / Site Inspector:** Mengisi checklist harian di lapangan menggunakan *smartphone* atau tablet, seringkali di bawah terik matahari dan dengan satu tangan (*thumb-friendly*).
2. **Driver / Audit Team Member 2:** Pihak kedua yang perlu membubuhkan tanda tangan digital pada form tertentu (misal: *Vehicle Inspection* dan *PTW & JSA/FRA*).
3. **HSE Admin / Manager:** Menerima laporan PDF yang langsung tersimpan rapi di Google Drive dan log data terstruktur di Google Sheets.

### 2.2 Functional Requirements (Fitur Utama)
- **Dynamic Checklist Rendering:** Semua pertanyaan dirender secara dinamis dari objek konfigurasi `formConfigs` di sisi klien.
- **Conditional Remarks / Action:** Jika pengguna memilih **"No"** pada suatu pertanyaan, kolom input *Remarks / Action & Date* wajib muncul otomatis (`required = true`), melakukan *auto-focus*, dan menandai kartu jika belum diisi.
- **Real-time Progress Tracker:** Menghitung persentase kelengkapan form secara *live* (Metadata + Semua Pertanyaan + Remarks jika "No" + Tanda Tangan).
- **Interactive Validation & Jump-to-Error:** Tombol *"Fix Missing"* / *"Next Empty"* serta modal validasi interaktif yang dapat diklik untuk *smooth-scroll* dan memberi efek *pulse highlight* langsung ke field yang kosong.
- **High-DPI Digital Signature Pad:** Mendukung *touch* (jari/stylus) dan *mouse*, dilengkapi fitur **Undo Stroke** (hingga 15 riwayat) dan **Clear Canvas**, serta *self-healing* saat layar di-resize/rotasi.
- **Automated PDF & Cloud Logging:** Mengirim payload JSON ke Google Apps Script, menampilkan modal *loading* dengan simulasi progres, dan mengembalikan tautan **Direct Download PDF** serta **View in Google Drive**.

### 2.3 Non-Functional Requirements
- **Zero-Build Deployment:** Setiap portal adalah **1 file HTML tunggal** (tanpa perlu Node.js, Webpack, atau Vite) sehingga bisa langsung di-hosting di GitHub Pages, Netlify, Vercel, atau dibuka lokal.
- **Mobile & Field Ergonomics:** Ukuran *touch target* minimal `48px` (Portal 1) hingga `56px` (Portal 2), dukungan `viewport-fit=cover` dan `env(safe-area-inset-bottom)`.
- **Accessibility (A11y):** Penggunaan `<fieldset>`, `<legend>`, `sr-only` untuk radio button agar mendukung navigasi keyboard, serta atribut `aria-live`, `aria-modal`, dan `role="progressbar"`.

---

## 3. System Architecture & Data Flow

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                       FRONTEND (Client Browser)                         │
│  Single-File HTML + Tailwind CSS (CDN) + Vanilla ES6 JS                 │
│  ├── UI Layer (Cards, Dynamic Form, Sticky Progress, Modals, Toasts)    │
│  ├── Validation Engine (runValidationCheck -> Real-time & Pre-submit)   │
│  └── Signature Engine (HTML5 Canvas High-DPI -> Base64 PNG DataURL)     │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ HTTP POST (JSON String)
                                    │ Content-Type: text/plain;charset=utf-8
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                  BACKEND (Google Apps Script Web App)                   │
│  doPost(e)                                                              │
│  ├── 1. Parse JSON Payload (formType, metadata, answers, signatures)    │
│  ├── 2. Append Row to Google Sheets (Database Log)                      │
│  ├── 3. Populate Template & Embed Base64 Signature PNG                  │
│  ├── 4. Export as PDF -> Save to Google Drive Folder                    │
│  └── 5. Return JSON: { status: "success", pdfUrl, pdfDownloadUrl }      │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ JSON Response
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    SUCCESS MODAL (Client Browser)                       │
│  ├── [Download PDF Report]  -> drive.google.com/uc?export=download&id=  │
│  └── [View in Google Drive] -> drive.google.com/file/d/.../view         │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 4. Spesifikasi Detail: Portal 1 (ADNOC MERAM)

### 4.1 Konfigurasi & API
- **Endpoint (`SCRIPT_URL`):** `https://script.google.com/macros/s/AKfycbxVRZRw70nqC--iC_jbEdujZ2ulIbRmzW31fSYM6Yvw6dZwkV9-1ZK1JjTz-SHZPX_CvQ/exec`
- **Design Tokens:**
  - `adnoc.navy`: `#0C2340`
  - `adnoc.blue`: `#2563EB`
  - `adnoc.sky`: `#0284C7`
  - `adnoc.light`: `#F8FAFC`
  - Font: `Plus Jakarta Sans` (Title), `Outfit` (Body)

### 4.2 Registry 10 Form (`formConfigs`)
| Key (`formType`) | Nama Checklist | Tipe Opsi | Jml Kategori | Total Item | Fitur Khusus |
| :--- | :--- | :--- | :---: | :---: | :--- |
| `protection` | Collective & Individual Protection | `YesNoAction` | 2 | 20 | - |
| `waste` | Waste Management | `YesNoNARemarks` | 1 | 14 | - |
| `welfare` | Labour Welfare Spot Check | `YesNoNARemarks` | 6 | 33 | Wajib isi `worker_references` (textarea 2-5 nama & HP) |
| `excavation` | Excavation Inspection | `YesNoAction` | 1 | 14 | - |
| `machinery` | Machinery & Tools Inspection | `YesNoAction` | 5 | 24 | - |
| `environmental` | Environmental Inspection | `YesNoAction` | 1 | 31 | - |
| `worksite` | Worksite Inspection | `YesNoNARemarks` | 1 | 18 | - |
| `vehicle` | Vehicle Inspection | `YesNoNARemarks` | 1 | 22 | Wajib isi `driverName`, `vehicleReg`, `kilometer` + **Driver Signature** |
| `wah` | Working at Height Inspection | `YesNoNARemarks` | 1 | 11 | - |
| `electrical` | Electrical Inspection | `YesNoNARemarks` | 1 | 17 | - |

### 4.3 Payload Schema (Portal 1)
```json
{
  "formType": "vehicle",
  "metadata": {
    "date": "2026-12-07",
    "contractor": "ADNOC",
    "location": "HABSHAN 5 GF",
    "conductedBy": "Nama Inspector",
    "driverName": "Nama Driver (khusus vehicle)",
    "vehicleReg": "AUH 12345 (khusus vehicle)",
    "kilometer": "45200 (khusus vehicle)"
  },
  "answers": {
    "1": { "status": "Yes", "notes": "" },
    "2": { "status": "No", "notes": "Keterangan tindakan perbaikan" },
    "worker_references": "Opsional (khusus welfare)"
  },
  "signatureData": "data:image/png;base64,...",
  "driverSignatureData": "data:image/png;base64,... (atau null jika bukan vehicle)"
}
```

---

## 5. Spesifikasi Detail: Portal 2 (ADNOC HSE LSR)

### 5.1 Konfigurasi & API
- **Endpoint (`SCRIPT_URL`):** `https://script.google.com/macros/s/AKfycbzsFjV_xGYPdM2NhVDPzNGQlWDhUpNyjfllOeW4bcAgTBUDy_PsDaQpmg-lIzJ9qxZH-g/exec`
- **Design Tokens:**
  - Palette `fresh`: `#F2FBF6` (`50`) hingga `#104A35` (`900`), Primary `#2EAD79` (`500`) & `#1E8E61` (`600`).
  - Layout: Sticky Bottom Action Bar (`#bottomActionBar`) dengan tombol *Next Empty* & *Submit Report* di zona ibu jari.
- **CORS Fallback Mechanism:** Jika terjadi blokir CORS (misal saat dibuka dari `blob:` preview atau jaringan ketat), `showConnectionErrorModal()` menawarkan tombol **Retry with Compatibility Mode (`mode: 'no-cors'`)** menggunakan `lastSubmissionPayload`.

### 5.2 Registry 10 Form (`formConfigs`)
| Key (`formType`) | Nama Checklist | Tipe Opsi | Total Item | Fitur Khusus |
| :--- | :--- | :--- | :---: | :--- |
| `confined_space` | Confined Space | `YesNoNA` | 16 | - |
| `lifting` | Lifting Operations | `YesNoNA` | 14 | - |
| `ptw_jsa_fra` | PTW & JSA/FRA Spot Check | `YesNoNAAction` | 23 | Extra Metadata (Report No, Permit No/Type, Work Desc, PA/AA/PI/JP, Subcon), `other_findings`, + **Inspector 2 Signature (Opsional)** |
| `protection_h2s` | Protection Against H2S | `YesNoNA` | 14 | - |
| `gas_cylinders` | Gas Cylinders Safety | `YesNoNA` | 14 | - |
| `blasting_painting` | Blasting & Painting | `YesNoNA` | 16 | - |
| `welding` | Welding & Cutting | `YesNoNA` | 21 | - |
| `ptw` | Permit to Work (TBT) | `YesNo` | 15 | Tanpa opsi N/A |
| `land_transportation` | Land Transportation | `YesNoNA` | 12 | - |
| `ionizing_radiation` | Ionizing Radiation & NORM | `YesNoNA` | 17 | - |

### 5.3 Payload Schema (Portal 2)
```json
{
  "formType": "ptw_jsa_fra",
  "metadata": {
    "date": "2026-12-07",
    "contractor": "JV NMDC TR",
    "location": "HABSHAN COMPLEX",
    "conductedBy": "Inspector 1",
    "reportNo": "RPT-001",
    "permitNo": "PTW-2026-123",
    "permitType": "HWP",
    "designation": "HSE Officer",
    "workDesc": "Hot work welding",
    "paName": "...",
    "aaName": "...",
    "piName": "...",
    "jpName": "...",
    "subcontractor": "...",
    "inspector2Name": "...",
    "inspector2Designation": "..."
  },
  "answers": {
    "1": { "status": "Yes", "notes": "", "question": "Is electronic PTW used?" },
    "other_findings": "Catatan tambahan (khusus ptw_jsa_fra)"
  },
  "signatureData": "data:image/png;base64,...",
  "inspector2SignatureData": "data:image/png;base64,... (atau null)"
}
```

---

## 6. Master Data (Shared di Kedua Portal)

Kedua portal menggunakan daftar dropdown standar yang sama:
- **24 Contractors (`#meta_contractor`):** `ADNOC`, `AG POWER`, `AL SHOUMOUKH`, `ARCCO`, `CYLINGAS`, `DESCON`, `DOME`, `DOUGLAS OHI`, `EMDAD`, `FERROPAN`, `GCC`, `GRANITE`, `INCOL`, `JV NMDC TR`, `NBTC`, `NMDC Infra`, `OQC`, `PENTA GLOBAL`, `PETROJET`, `PURE WORLD`, `SINOPEC`, `STECON`, `TARGET`, `WBG`.
- **16 Locations (`#meta_location`):** `HABSHAN 5 GF`, `HABSHAN 5 GF+`, `HABSHAN 5 BF`, `HABSHAN COMPLEX`, `LAUNCHER`, `PIPELINE 1`, `PIPELINE 2`, `PACKAGE 4`, `PACKAGE 5`, `RUWAIS`, `BATCHING PLANT`, `LAYDOWN/TSF/OFFICE`, `SALES GAS`, `LAYDOWN H5`, `OTHERS`, `CAMP - ACCOMODATION`.

---

## 7. Core Technical Modules

### 7.1 Modular Signature Canvas Engine (`createSignaturePad`)
- Menggunakan `window.devicePixelRatio` agar garis tanda tangan tajam di layar Retina/AMOLED.
- Menggunakan `ResizeObserver` untuk melakukan *backup* gambar canvas ke *offscreen canvas* sebelum meresize, sehingga tanda tangan **tidak hilang** saat layar HP diputar (*portrait* $\leftrightarrow$ *landscape*).
- Menyimpan hingga 15 `ImageData` snapshot di `drawingHistory` untuk fitur **Undo**.
- Latar belakang diisi `#FFFFFF` (putih solid) agar saat di-export ke PNG dan ditempel ke PDF tidak menjadi latar belakang hitam transparan.

### 7.2 Validation & UX Feedback
- `runValidationCheck()` digunakan ganda: secara *silent* oleh `updateProgress()` setiap ada event `input`/`change`, dan secara eksplisit saat `submitForm()`.
- Pengiriman menggunakan `fetch(SCRIPT_URL, { method: 'POST', redirect: 'follow', ... })` karena Google Apps Script selalu melakukan HTTP 302 Redirect saat merespons Web App.

---

## 8. 🚀 Panduan Vibe Coding di Antigravity (CRITICAL RULES)

Saat melanjutkan pengembangan di **Antigravity** (atau AI IDE lainnya), selalu sertakan file `.md` ini sebagai konteks dan patuhi aturan berikut agar *production* tidak rusak:

### ⚠️ Golden Rules (Jangan Dilanggar!)
1. **Jangan Ubah Kontrak Payload API:** Jangan mengubah nama properti JSON (`formType`, `metadata`, `answers`, `signatureData`, `driverSignatureData`, `inspector2SignatureData`) atau nomor urut kunci pertanyaan (`"1"`, `"2"`, dst.) karena Google Apps Script memetakan kunci tersebut secara ketat ke kolom Spreadsheet dan placeholder dokumen PDF.
2. **Jangan Ubah `SCRIPT_URL`:** Kecuali Anda memang sengaja membuat deployment GAS baru.
3. **Pertahankan Arsitektur Single-File (Opsional):** Jika tujuan Anda hanya menambah fitur kecil (misal: tambah foto lampiran, mode offline/localStorage draft, atau tema), pertahankan dalam 1 file HTML agar deployment tetap instan.
4. **Perhatikan `updateProgress()`:** Jika menambah field wajib baru (misal di metadata), pastikan total hitungan `totalItems` di dalam fungsi `updateProgress()` dan pengecekan di `runValidationCheck()` selalu sinkron.

### 💡 Status Implementasi `v1.0` & Roadmap Pengembangan Selanjutnya
- **Sudah Terimplementasi di `v1.0`:**
  - **Unified Portal:** Portal 1 (MERAM) dan Portal 2 (HSE LSR) digabung dalam 1 PWA (`public/index.html` + Native ES Modules) bertema Fresh Green & White dengan *Mobile-First Thumb-Zone*.
  - **Whitelist Login & Auto-Fill Profil:** Akses dikunci melalui tab `user` (`email | password | name | role | company | location | contact`) dengan pengisian profil pertama kali dan auto-fill form.
  - **Specific Location (`Specific_Location`):** Input lokasi spesifik otomatis muncul setelah `Location` dipilih dan masuk ke kolom tepat di sebelah `Location`.
  - **Anti-Spam 30/Hari & Central Storage:** Batas harian 30 checklist/hari di Cloudflare Worker + GAS (`Asia/Dubai`), 1 Spreadsheet pusat, dan 1 Drive Folder pusat.
  - **One-Time Master Setup (`setupAllMasterSheets()`):** Membuat tab `user`, `Master_Data`, dan seluruh 20 tab checklist beserta judul kolomnya dalam 1 kali eksekusi.
- **Ide Pengembangan Selanjutnya (Roadmap `v1.1+`):**
  - **Auto-Save Draft (`localStorage`):** Menyimpan jawaban sementara di browser agar tidak hilang jika sinyal terputus di area *remote* (Habshan/Ruwais).
  - **Offline Queue / Sync:** Menyimpan payload di IndexedDB saat *offline*, dan otomatis mengirim saat koneksi internet kembali.
  - **Photo Evidence Upload:** Menambahkan input foto yang dikompresi via Canvas ke WebP/JPEG (~150–400 KB) sebelum dikirim ke GAS.

### 📋 Prompt Template untuk Antigravity
Anda bisa langsung *copy-paste* prompt ini ke Antigravity saat ingin memulai *vibe coding*:

> *"Baca file `PRD_AND_SYSTEM_DOCS.md` sebagai referensi utama. Kode HTML yang ada saat ini sudah berjalan sempurna di production dengan backend Google Apps Script. Tolong bantu saya menambahkan fitur **[SEBUTKAN FITUR, misal: Auto-save draft ke localStorage]** pada **[Portal 1 / Portal 2]** tanpa mengubah struktur payload JSON, `SCRIPT_URL`, dan kunci `formConfigs` yang sudah ada."*