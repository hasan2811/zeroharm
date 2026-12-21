# Zero Harm — Unified Digital HSE & Site Inspection Suite (`v1.0`)

> **Release:** `v1.0` (`1.0.0`)  
> **Architecture:** Modular Zero-Build PWA (`public/`, `sw.js v39`) + Cloudflare Workers Gateway (`src/index.js`) + Unified Google Apps Script V8 (`gas/Code.gs`) + ADNOC Mirror Read-Only API (`gas/MirrorKpiCode.gs`)  
> **Copyright:** `© 2026 MERAM Zero Harm`

---

## 1. Executive Overview

**Zero Harm v1.0** adalah sistem inspeksi keselamatan kerja digital (*Digital HSE & Site Inspection*) berstandar enterprise yang menggabungkan **36 checklist** (**10 Site Inspection MERAM**, **11 HSE Life Saving Rules** termasuk `wah_lsr`, dan **15 ADNOC Corporate Audit Standards**) dalam satu **Progressive Web App (PWA)** bertema **Calm Field Utility** (`#006A45` / `#F6FBF4`).

### Kapabilitas Utama `v1.0`
- **36 Active Checklists (`All (36)` / `MERAM (10)` / `HSE LSR (11)` / `ADNOC (15)`):** 10 MERAM (`meram-forms.js`), 11 HSE LSR (`hse-forms.js`), dan 15 ADNOC Audit (`adnoc-forms.js`) dengan 3-column Chrome-style Hub tiles, pill search, dan custom `<select>` dropdowns.
- **Whitelist Auth & Auto-Fill Profile (`user` sheet `A:G`):** Login terverifikasi sheet `user`; profil (`name`, `role`, `company`, `location`, `contact`) terisi otomatis ke form dan dapat diperbarui kapan saja dari halaman **Profile & KPI** (`action=updateProfile`).
- **HSEO Weekly KPI System (`public/js/kpi.js`):** Menghitung target mingguan per role (`HSE Officer: 20`, `HSE Engineer: 15`, `HSE Team Leader: 12`, `HSE Manager: 8`), skor komposit `1.00–5.00`, grade bintang `1★–5★`, serta integrasi data `Mirroring KPI` (`This Week`, `This Month`, `All Time`).
- **Private Live Dashboard & Date Range Filter (`public/js/dashboard.js`):** Menampilkan log **privat per user** dengan default **`Today`** agar ringan, tombol cepat **`Today` / `This Week` / `This Month` / `All`**, pemilih rentang **`Start Date → End Date`**, filter portal (`All`, `MERAM`, `HSE LSR`, `ADNOC`, `With "No"`), lokasi, perusahaan/kontraktor, shimmer skeleton loader, kuota harian (`X / 100 today`), dan tombol `Open PDF`.
- **Ponytail & Consumer-Safe GAS Backend (`gas/Code.gs` + `gas/MirrorKpiCode.gs`):**
  - **Caching 3 Lapis:** Browser `localStorage` (`120s`) → Cloudflare Edge `caches.default` (`120s`) → GAS Chunked `CacheService` (`<= 90.000` char/chunk, TTL `600s` feed / `1800s` user & stats).
  - **Tail-Window Read:** Membaca 400–500 baris terakhir untuk preset `Today` & `This Week`, sehingga waktu baca tetap cepat meski sheet sudah ribuan baris.
  - **Zero `LockService` pada `doGet`**, `LockService` hanya saat tulis Sheets, anti-spam `100/hari` (`Asia/Dubai`), dan failover multi-node di Cloudflare Worker.
- **Awaited PDF Submit, Fixed User Lock & Support Langsung:** Field **Conducted / Inspected By \*** terkunci otomatis ke nama user yang login (`Fixed User`), submit menunggu PDF selesai dibuat (`YES`/`NO`/`N/A` uppercase & tanda tangan transparan `120×48` proporsional untuk ADNOC via `toAdnocDataURL()`), modal unduh PDF langsung, WhatsApp Support (`+971502861769`), Install PWA App, dan High-DPI Signature (`ResizeObserver` + Undo).

---

## 2. Arsitektur Sistem

```text
┌──────────────────────────────────────────────────────────────────────────┐
│                 FRONTEND PWA (Cloudflare Workers Assets)                 │
│  public/index.html + Tailwind CSS + Native ES Modules (public/js/*)      │
│  ├── Auth Flow: Headerless Corporate Login -> Profile Setup -> Auto-Fill  │
│  ├── Hub Screen: Chrome Pill Search + Filter Chips + 3-Col Shortcut Tiles│
│  ├── Dashboard & KPI: Filter Logs (dashboard.js) + Weekly KPI (kpi.js)   │
│  ├── Form Screen: Dynamic Cards + High-DPI Signature + Thumb Bottom Bar  │
│  └── PWA: manifest.webmanifest + icon.png + Service Worker (v35)         │
└───────────────────────────────────┬──────────────────────────────────────┘
                                    │ POST/GET /api/gateway
                                    ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                CLOUDFLARE WORKER GATEWAY (src/index.js)                  │
│  ├── Zero Secret Exposure (Endpoint GAS tersimpan di Env / Secrets)      │
│  ├── Private Feed Filter + Edge Cache (caches.default 120s per range)    │
│  ├── Edge Anti-Spam Guard (Maks. 100 checklist/hari via Cache API)       │
│  └── Multi-Node Quota Failover (MERAM/HSE + ADNOC + Mirroring KPI)       │
└───────────────────────────────────┬──────────────────────────────────────┘
                                    │ HTTP POST / GET
                                    ▼
┌──────────────────────────────────────────────────────────────────────────┐
│     GOOGLE APPS SCRIPT BACKEND (gas/Code.gs + gas/MirrorKpiCode.gs)      │
│  ├── Auth & Profile: handleLogin_(), handleCompleteProfile_(), Update    │
│  ├── Tail-Window Read (Today/Week) + Chunked CacheService (90KB, 600s)   │
│  ├── Atomic Daily Limit Check (100/hari zona waktu Asia/Dubai)           │
│  ├── Google Docs Template -> Inject Checkmarks, Remarks & Signatures     │
│  └── Export PDF -> 1 Central Drive Folder + Batch Log ke Spreadsheet     │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Daftar 36 Checklist Aktif (`10 MERAM + 11 HSE LSR + 15 ADNOC`)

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

### B. HSE LSR (11 Checklist)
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
| `wah_lsr` | Work at Height LSR | `YesNoNAAction` | 21 | 2 kategori + Permit No & Permit Type + `other_findings` |

### C. ADNOC Corporate Audit Standards (15 Checklist)
Dikelola di `public/js/data/adnoc-forms.js` dengan payload jawaban `"YES"` / `"NO"` / `"N/A"` uppercase ke backend ADNOC masing-masing dan agregasi read-only melalui `gas/MirrorKpiCode.gs`.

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
│   └── index.js              # Worker API Gateway (/api/gateway, /api/health, 100/hari limit, private filter)
├── gas/                      # (Di-gitignore untuk menjaga privasi konfigurasi produksi)
│   ├── Code.gs               # Backend GAS Unified berstandar Ponytail (Auth + 21 Forms + Tail Read)
│   ├── MirrorKpiCode.gs      # Read-only API untuk Mirroring KPI (13 tab ADNOC)
│   └── appsscript.json       # Manifes GAS V8 (Asia/Dubai, Sheets/Drive/Docs scopes)
└── public/
    ├── index.html            # Shell HTML utama (Headerless Login, Hub, Dashboard, Profile, Form)
    ├── icon.png              # Brand icon resmi Zero Harm (543x541)
    ├── manifest.webmanifest  # Konfigurasi PWA standalone
    ├── sw.js                 # Service Worker (zero-harm-shell-v39)
    ├── css/app.css           # Touch targets 56px, shimmer skeleton, indeterminate bar, 0ms tap
    └── js/
        ├── app.js            # Controller utama, auth state, navigasi tab, & state filter
        ├── auth.js           # Client auth whitelist & first-time profile setup
        ├── config.js         # Registry tab portal & endpoint gateway
        ├── dashboard.js      # Private Dashboard, Today default, Start-End Date Range, & Skeleton UI
        ├── kpi.js            # Weekly/Monthly/All-Time KPI & Profile management
        ├── renderer.js       # Renderer kartu menu & pertanyaan dinamis
        ├── validator.js      # Mesin validasi & progres real-time
        ├── signature.js      # Engine kanvas tanda tangan High-DPI + Undo
        ├── api.js            # Payload builder (awaited submit) & handler response/limit
        ├── ui.js             # Toast berikon Zero Harm, modal PDF, support WA, & error retry
        └── data/
            ├── master-data.js  # 24 Contractors, 16 Locations, Permit Types
            ├── meram-forms.js  # 10 checklist Site Inspection (MERAM)
            ├── hse-forms.js    # 11 checklist HSE LSR (termasuk wah_lsr)
            └── adnoc-forms.js  # 15 checklist ADNOC Corporate Audit
```

---

## 5. Panduan Setup, Preview Lokal & Deployment

### A. Preview Lokal
1. `npm install`
2. Pastikan `.dev.vars` terisi (`GAS_MERAM_URL`, `GAS_HSE_URL`, `GAS_ADNOC_MIRROR_URL`, endpoint ADNOC, dan `DAILY_CHECKLIST_LIMIT=100`).
3. Jalankan `npm run dev`, lalu buka **`http://localhost:8787`** dan cek **`http://localhost:8787/api/health`**.

### B. Setup & Update Google Apps Script (`gas/Code.gs` & `gas/MirrorKpiCode.gs`)
1. Salin [gas/Code.gs](./gas/Code.gs) ke proyek GAS utama (dan [gas/MirrorKpiCode.gs](./gas/MirrorKpiCode.gs) ke proyek GAS Spreadsheet `Mirroring KPI`).
2. Untuk instalasi awal saja: jalankan **`setupAllMasterSheets()`** sekali di editor GAS.
3. Setiap kali ada pembaruan `.gs`: pilih **Deploy > Manage deployments > Edit (ikon pensil) > Version: New version > Deploy** (*Execute as: Me*, *Who has access: Anyone*).

### C. Deploy Cloudflare Workers & Daftar Variabel Lingkungan
1. Pastikan variabel & secret di **Cloudflare Dashboard > Workers & Pages > `zero-harm-inspection` > Settings > Variables and Secrets** sesuai `.dev.vars`:
   - `DAILY_CHECKLIST_LIMIT` = `100`
   - `GAS_MERAM_URL` = URL Web App GAS utama (`gas/Code.gs`), mendukung multi-URL dipisah koma untuk failover kuota
   - `GAS_HSE_URL` = URL Web App GAS untuk portal HSE LSR (dapat sama dengan `GAS_MERAM_URL`)
   - `GAS_ADNOC_MIRROR_URL` = URL Web App GAS `Mirroring KPI` (`gas/MirrorKpiCode.gs`), mendukung multi-URL dipisah koma
2. Jalankan `npm run deploy` (`npx wrangler deploy`).

---

## 6. Indeks Dokumentasi Enterprise
- [ANTIGRAVITY_MASTER_GUIDE.md](./ANTIGRAVITY_MASTER_GUIDE.md) — Panduan Vibe Coding di Antigravity & peta modul cepat.
- [prd_system_architecture_adnoc_digital_inspection_suite.md](./prd_system_architecture_adnoc_digital_inspection_suite.md) — PRD, kontrak payload JSON API, dan Golden Rules.
- [QA_DEPLOYMENT_AUDIT.md](./QA_DEPLOYMENT_AUDIT.md) — Laporan audit kesiapan QA & Project Manager.
- [google_apps_script_ponytail_skill.md](./google_apps_script_ponytail_skill.md) — Standar engineering Ponytail.
- [Google_Apps_Script_Consumer_Quotas_and_Limits_Reference-v2.md](./Google_Apps_Script_Consumer_Quotas_and_Limits_Reference-v2.md) — Referensi kuota resmi akun Consumer (`@gmail.com`).


---

## Cleanup & Bundle Optimization Guide (File Tidak Terpakai)

Untuk menjaga repository ringan dan bebas file duplikat, berikut daftar file/folder yang **tidak dipakai saat runtime/deploy** dan aman untuk dihapus:

| Target | Ukuran | Status | Keterangan |
|---|---|---|---|
| `UI UX Zero Harm/` (seluruh folder) | ~645 KB | **Aman dihapus** | Berisi prototype HTML (`code.html`) dan duplikat `package_lock_9ba3b3.json` (412 KB), `index_5b7706.html`, `icon_53080e.svg`, serta file `.md` hasil ekspor Stitch. Tidak pernah di-deploy oleh Wrangler. |
| `public/icon.svg` | 1.1 KB | **Aman dihapus** | Seluruh HTML, manifest, SW, dan toast kini menggunakan `public/icon.png`. |
| `FORM_VISUALS` di `public/js/renderer.js` | ~10 KB | **Legacy code** | Sudah digantikan oleh `HUB_TILE_META` (`Material Symbols Outlined`); blok `FORM_VISUALS` bisa dihapus jika tidak lagi dibutuhkan. |
| `zero-harm-inspection-pwa.zip` (jika ada) | - | **Opsional** | Artefak build ZIP lokal; generate ulang kapan saja via `node build-zip.js`. |
