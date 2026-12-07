# Zero Harm `v1.0` — QA & Project Manager Deployment Audit Report

> **Application:** Zero Harm — Digital HSE & Site Inspection Suite  
> **Release Version:** `v1.0` (`1.0.0`)  
> **Target Platforms:** Cloudflare Workers (Frontend PWA + Edge Gateway) & Google Apps Script V8 (Unified Backend)  
> **Copyright:** `© 2026 MERAM Zero Harm`

---

## 1. Executive Readiness Summary

Aplikasi **Zero Harm v1.0** telah diaudit secara menyeluruh dari sisi arsitektur modular, kontrak payload API, kontrol akses pengguna, proteksi anti-spam, ergonomi mobile (*thumb-zone*), serta kesiapan deployment produksi.

| Area Audit | Status | Detail Implementasi |
| :--- | :---: | :--- |
| **Unified Portal (20 Checklists)** | `PASS` | 10 Site Inspection (MERAM) + 10 HSE LSR aktif penuh di `public/js/data/meram-forms.js` dan `hse-forms.js`. |
| **Whitelist Auth & First-Time Profile** | `PASS` | Login berbasis tab `user` (`A:G`) di Google Sheets; user baru melengkapi profil (`name`, `role`, `company`, `location`, `contact`) sekali dan otomatis terisi di form. |
| **Specific Location Mapping** | `PASS` | Input `meta_specificLocation` muncul setelah `Location / Area` dipilih dan tersimpan di kolom `Specific_Location` tepat di sebelah `Location`. |
| **Anti-Spam Daily Limit (30/Hari)** | `PASS` | Diterapkan di Edge Worker (`src/index.js`, HTTP `429`) dan secara atomik di `gas/Code.gs` (`LockService` + `PropertiesService` zona waktu `Asia/Dubai`). |
| **Central Storage (1 Sheet + 1 Drive)** | `PASS` | Seluruh 20 tab checklist + `Master_Data` + `user` berada di 1 Spreadsheet pusat dan seluruh PDF tersimpan di 1 Drive Folder pusat. |
| **Security & Secret Hygiene** | `PASS` | `.dev.vars` & `.env` ter-gitignore; nol rahasia/API key di kode frontend; XSS di-escape (`escapeHtml`) dan formula Sheets disanitasi (`sanitizeSheetText_`). |
| **Mobile-First & PWA** | `PASS` | Login tanpa header, tombol Install PWA berikon, WhatsApp Support (`+971502861769`), avatar dropdown, toast berikon Zero Harm, touch target `56px`, input `16px`. |
| **Ponytail & Consumer GAS Guardrails** | `PASS` | Batch I/O (`setValues`), `LockService` hanya membungkus penulisan Sheet, pembuatan PDF/Docs di luar lock, serta `PropertiesService` dibaca 1x per eksekusi. |

---

## 2. QA Functional Test Matrix (Pre-Production Sign-Off)

Silakan tim QA menandai setiap skenario berikut saat UAT (*User Acceptance Testing*) di `http://localhost:8787` atau URL staging Cloudflare Workers:

1. **Authentication & Profile Setup**
   - [ ] Login dengan email/password yang tidak ada di tab `user` $\rightarrow$ ditolak dengan pesan error jelas.
   - [ ] Login pertama kali dengan email yang kolom `C..G`-nya kosong $\rightarrow$ masuk halaman *Complete Your Profile* $\rightarrow$ setelah simpan, kolom `C..G` terisi di Google Sheets.
   - [ ] Login ulang dengan akun yang profilnya sudah lengkap $\rightarrow$ langsung masuk Menu Checklist tanpa prompt profil ulang.
   - [ ] Klik Avatar di kanan atas $\rightarrow$ cek **Profile**, **Support** (link WhatsApp `+971502861769`), dan **Logout**.
2. **Checklist Execution & Payload**
   - [ ] Buka checklist **Vehicle Inspection** $\rightarrow$ cek *Auto-Fill* Contractor, Location, Conducted By; cek munculnya *Specific Location*, *Vehicle Details*, dan *Driver Signature*.
   - [ ] Buka checklist **PTW & JSA/FRA** $\rightarrow$ cek metadata PTW, `other_findings`, dan *Inspector 2 Signature* opsional.
   - [ ] Pilih **"No"** pada salah satu pertanyaan $\rightarrow$ cek kolom *Remarks / Action* wajib muncul dan tombol **Next Empty** melompat ke item yang kosong.
   - [ ] Submit laporan $\rightarrow$ cek modal sukses memiliki tombol **Download PDF Report** & **View in Google Drive**, file PDF tersimpan di Drive Folder pusat, dan baris baru tercatat di tab Sheet terkait dengan `Specific_Location` tepat di sebelah `Location`.
3. **PWA, Security & Rate Limit**
   - [ ] Cek tombol **Install Zero Harm App** di halaman login / header pada Chrome/Android/Edge.
   - [ ] Cek `/api/health` mengembalikan `"status":"ok"`, `dailyLimit: 30`, dan kedua portal `configured: true`.
   - [ ] Verifikasi pengiriman ke-31 dalam satu hari (`Asia/Dubai`) diblokir dengan pesan *Daily Limit Reached*.

---

## 3. Project Manager Deployment Checklist

1. **Google Apps Script (`gas/Code.gs`)**
   - Pastikan versi terbaru [gas/Code.gs](./gas/Code.gs) & [gas/appsscript.json](./gas/appsscript.json) sudah disalin ke editor GAS.
   - Jalankan `setupAllMasterSheets()` sekali jika belum dijalankan untuk memastikan tab `user`, `Master_Data`, dan 20 tab checklist terbentuk rapi.
   - Deploy Web App (*Execute as: Me*, *Who has access: Anyone*) dan catat URL `/exec`.
2. **Cloudflare Workers (`npm run deploy`)**
   - Jalankan `npm run deploy` dari root proyek.
   - Di **Cloudflare Dashboard > Workers & Pages > `zero-harm-inspection` > Settings > Variables and Secrets**, isi:
     - `GAS_UNIFIED_URL` (atau `GAS_MERAM_URL` & `GAS_HSE_URL`)
     - `DAILY_CHECKLIST_LIMIT=30`
3. **GitHub Repository**
   - Pastikan kredensial Git aktif memiliki akses ke `https://github.com/semonpungkot-hsse/zeroharm.git` lalu jalankan `git push -u origin main` (file `.env` dan `.dev.vars` otomatis dikecualikan oleh `.gitignore`).
