# Zero Harm — Unified Digital HSE & Site Inspection Suite (`v1.0`)

> **Release:** `v1.0` (`1.0.0`)  
> **Architecture:** Modular Zero-Build PWA (`public/`) + Cloudflare Workers Gateway (`src/index.js`) + Unified Google Apps Script V8 (`gas/Code.gs`)  
> **Copyright:** `© 2026 MERAM Zero Harm`

---

## 1. Executive Overview

**Zero Harm v1.0** adalah sistem inspeksi keselamatan kerja digital (*Digital HSE & Site Inspection*) berstandar enterprise yang menggabungkan **20 checklist** (**10 Site Inspection MERAM** dan **10 HSE Life Saving Rules**) dalam satu **Progressive Web App (PWA)** bertema *Fresh Green & White* (*Mobile-First Thumb-Zone*).

### Kapabilitas Utama `v1.0`
- **Whitelist Auth & First-Time Profile (`user` sheet `A:G`):** Hanya email & password terdaftar yang dapat login; pengguna baru melengkapi profil (`name`, `role`, `company`, `location`, `contact`) sekali dan otomatis terisi ke setiap form inspeksi.
- **20 Checklist Aktif + Ikon SVG Berwarna:** Setiap kartu checklist memiliki ikon SVG duotone unik, pencarian cepat, tab mobile *thumb-zone* di bawah layar, serta `Next Empty (N)` di bar progres.
- **Specific Location Tracking:** Input `Specific Location` muncul otomatis setelah `Location / Area` dipilih dan tersimpan di kolom `Specific_Location` tepat di sebelah `Location`.
- **High-DPI Digital Signature:** Kanvas tanda tangan tahan rotasi layar (`ResizeObserver` + 15 langkah Undo) untuk Inspector, Driver (`vehicle`), dan Inspector 2 opsional (`ptw_jsa_fra`).
- **Centralized Storage & Auto-PDF:** Seluruh 20 tab checklist, `Master_Data`, dan `user` terpusat di **1 Google Spreadsheet**, dan seluruh laporan PDF terpusat di **1 Google Drive Folder**.
- **Anti-Spam Daily Limit (30/Hari):** Pembatasan 30 checklist/hari di Edge Worker (`src/index.js`, HTTP `429`) dan atomik di GAS (`gas/Code.gs`, zona waktu `Asia/Dubai`).
- **Support Langsung & PWA:** Menu avatar (*Profile*, *Support* ke WhatsApp `+971502861769`, *Logout*), halaman login bersih tanpa header, tombol *Install App*, dan toast notifikasi berikon Zero Harm.

---

## 2. Arsitektur Sistem

```text
┌──────────────────────────────────────────────────────────────────────────┐
│                 FRONTEND PWA (Cloudflare Workers Assets)                 │
│  public/index.html + Tailwind CSS + Native ES Modules (public/js/*)      │
│  ├── Auth Flow: Headerless Login -> First-Time Profile -> Auto-Fill      │
│  ├── Menu Screen: 2-Col Mobile Grid + Colorful SVGs + Bottom Tab Switch  │
│  ├── Form Screen: Dynamic Cards + High-DPI Signature + Thumb Bottom Bar  │
│  └── PWA: manifest.webmanifest + icon.png + Service Worker (v11)         │
└───────────────────────────────────┬──────────────────────────────────────┘
                                    │ POST /api/gateway?portal=meram|hse
                                    ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                CLOUDFLARE WORKER GATEWAY (src/index.js)                  │
│  ├── Zero Secret Exposure (Endpoint GAS tersimpan di Env / Secrets)      │
│  ├── Auth Pass-Through (login & completeProfile bebas kuota harian)      │
│  ├── Edge Anti-Spam Guard (Maks. 30 checklist/hari via Cache API)        │
│  └── Multi-Node Quota Failover (redirect: 'follow' ke GAS Web App)       │
└───────────────────────────────────┬──────────────────────────────────────┘
                                    │ HTTP POST (text/plain;charset=utf-8)
                                    ▼
┌──────────────────────────────────────────────────────────────────────────┐
│            UNIFIED GOOGLE APPS SCRIPT BACKEND (gas/Code.gs)              │
│  ├── Auth & Profile: handleLogin_() & handleCompleteProfile_() (`user`)  │
│  ├── One-Time Setup: setupAllMasterSheets() (20 tab + Master_Data)       │
│  ├── Atomic Daily Limit Check (30/hari zona waktu Asia/Dubai)            │
│  ├── Google Docs Template -> Inject Checkmarks, Remarks & Signatures     │
│  └── Export PDF -> 1 Central Drive Folder + Batch Log ke 1 Spreadsheet   │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Daftar 20 Checklist Aktif

### A. Site Inspection (MERAM — 10 Checklist)
| Key (`formType`) | Nama Checklist | Opsi | Item | Fitur Khusus |
| :--- | :--- | :--- | :---: | :--- |
| `protection` | Collective & Individual Protection | `YesNoAction` | 20 | - |
| `waste` | Waste Management | `YesNoNARemarks` | 14 | - |
| `welfare` | Labour Welfare Spot Check | `YesNoNARemarks` | 33 | Wajib `worker_references` |
| `excavation` | Excavation Inspection | `YesNoAction` | 14 | - |
| `machinery` | Machinery & Tools Inspection | `YesNoAction` | 24 | 5 kategori |
| `environmental` | Environmental Inspection | `YesNoAction` | 31 | - |
| `worksite` | Worksite Inspection | `YesNoNARemarks` | 18 | - |
| `vehicle` | Vehicle Inspection | `YesNoNARemarks` | 22 | Metadata kendaraan + Driver Signature |
| `wah` | Working at Height Inspection | `YesNoNARemarks` | 11 | - |
| `electrical` | Electrical Inspection | `YesNoNARemarks` | 17 | - |

### B. HSE LSR (10 Checklist)
| Key (`formType`) | Nama Checklist | Opsi | Item | Fitur Khusus |
| :--- | :--- | :--- | :---: | :--- |
| `confined_space` | Confined Space | `YesNoNA` | 16 | - |
| `lifting` | Lifting Operations | `YesNoNA` | 14 | - |
| `ptw_jsa_fra` | PTW & JSA/FRA | `YesNoNAAction` | 23 | Extra PTW metadata + `other_findings` + Inspector 2 Signature (Opsional) |
| `protection_h2s` | Protection Against H2S | `YesNoNA` | 14 | - |
| `gas_cylinders` | Gas Cylinders Safety | `YesNoNA` | 14 | - |
| `blasting_painting` | Blasting & Painting | `YesNoNA` | 16 | - |
| `welding` | Welding & Cutting | `YesNoNA` | 21 | - |
| `ptw` | Permit to Work | `YesNo` | 15 | Tanpa N/A |
| `land_transportation` | Land Transportation | `YesNoNA` | 12 | - |
| `ionizing_radiation` | Ionizing Radiation | `YesNoNA` | 17 | - |

---

## 4. Struktur Direktori Modular

```text
Zero Harm/
├── .dev.vars                 # Env lokal Wrangler (di-gitignore)
├── .env                      # Master referensi seluruh variabel Worker & GAS (di-gitignore)
├── .env.example              # Template variabel aman untuk repository
├── .gitignore                # Mengecualikan node_modules, .wrangler, .dev.vars, .env, *.zip
├── package.json              # Zero Harm v1.0.0 scripts (dev, deploy, zip)
├── wrangler.jsonc            # Konfigurasi Cloudflare Workers & Assets
├── build-zip.js              # Generator arsip distribusi PWA
├── src/
│   └── index.js              # Worker API Gateway (/api/gateway, /api/health, 30/hari limit)
├── gas/
│   ├── Code.gs               # Backend GAS Unified berstandar Ponytail (Auth + 20 Forms + Setup)
│   └── appsscript.json       # Manifes GAS V8 (Asia/Dubai, Sheets/Drive/Docs scopes)
└── public/
    ├── index.html            # Shell HTML utama (Headerless Login, Menu, Form, Modals)
    ├── icon.png              # Brand icon resmi Zero Harm (543x541)
    ├── manifest.webmanifest  # Konfigurasi PWA standalone
    ├── sw.js                 # Service Worker (zero-harm-shell-v11)
    ├── css/app.css           # Touch targets 56px, anti-zoom 16px, safe-area
    └── js/
        ├── app.js            # Controller utama, auth state, navigasi, & install prompt PWA
        ├── auth.js           # Client auth whitelist & first-time profile setup
        ├── config.js         # Registry tab portal & endpoint gateway
        ├── renderer.js       # Renderer kartu menu (20 SVG berwarna) & pertanyaan dinamis
        ├── validator.js      # Mesin validasi & progres real-time
        ├── signature.js      # Engine kanvas tanda tangan High-DPI + Undo
        ├── api.js            # Payload builder & handler response/limit
        ├── ui.js             # Toast berikon Zero Harm, modal profil, support WA, & error retry
        └── data/
            ├── master-data.js  # 24 Contractors, 16 Locations, Permit Types
            ├── meram-forms.js  # 10 checklist Site Inspection (MERAM)
            └── hse-forms.js    # 10 checklist HSE LSR
```

---

## 5. Panduan Setup, Preview Lokal & Deployment

### A. Preview Lokal
1. `npm install`
2. Pastikan `.dev.vars` terisi (`GAS_UNIFIED_URL` / `GAS_MERAM_URL` / `GAS_HSE_URL` dan `DAILY_CHECKLIST_LIMIT=30`).
3. Jalankan `npm run dev`, lalu buka **`http://localhost:8787`** dan cek **`http://localhost:8787/api/health`**.

### B. Setup Google Apps Script (`gas/Code.gs`)
1. Salin [gas/Code.gs](./gas/Code.gs) dan [gas/appsscript.json](./gas/appsscript.json) ke proyek GAS Anda.
2. Jalankan fungsi **`setupAllMasterSheets()`** sekali di editor GAS untuk auto-seed *Script Properties* (`SPREADSHEET_ID`, `DRIVE_FOLDER_ID`, `TEMPLATE_DOCS_JSON`, `DAILY_CHECKLIST_LIMIT`) serta membuat tab `user`, `Master_Data`, dan seluruh 20 tab checklist.
3. Deploy sebagai **Web App** (*Execute as: Me*, *Who has access: Anyone*).

### C. Deploy Cloudflare Workers
1. Jalankan `npm run deploy`.
2. Di **Cloudflare Dashboard > Workers & Pages > `zero-harm-inspection` > Settings > Variables and Secrets**, tambahkan `GAS_UNIFIED_URL` (atau `GAS_MERAM_URL` & `GAS_HSE_URL`) dan `DAILY_CHECKLIST_LIMIT=30`.

---

## 6. Indeks Dokumentasi Enterprise
- [ANTIGRAVITY_MASTER_GUIDE.md](./ANTIGRAVITY_MASTER_GUIDE.md) — Panduan Vibe Coding di Antigravity & peta modul cepat.
- [prd_system_architecture_adnoc_digital_inspection_suite.md](./prd_system_architecture_adnoc_digital_inspection_suite.md) — PRD, kontrak payload JSON API, dan Golden Rules.
- [QA_DEPLOYMENT_AUDIT.md](./QA_DEPLOYMENT_AUDIT.md) — Laporan audit kesiapan QA & Project Manager.
- [google_apps_script_ponytail_skill.md](./google_apps_script_ponytail_skill.md) — Standar engineering Ponytail.
- [Google_Apps_Script_Consumer_Quotas_and_Limits_Reference-v2.md](./Google_Apps_Script_Consumer_Quotas_and_Limits_Reference-v2.md) — Referensi kuota resmi akun Consumer (`@gmail.com`).
