# Zero Harm (`v1.0`) — Antigravity Vibe Coding Master Guide

Dokumen ini menjadi titik masuk utama bagi developer maupun **AI Coding Assistant (Antigravity)** sebelum memodifikasi atau menambah fitur pada aplikasi **Zero Harm v1.0** agar arsitektur produksi tetap aman, rapi, dan bebas regresi.

---

## 1. Indeks Dokumentasi Resmi (Single Source of Truth)

1. **[`README.md`](./README.md)** — Gambaran arsitektur sistem, daftar 36 checklist, struktur direktori modular, dan alur deployment.
2. **[`prd_system_architecture_adnoc_digital_inspection_suite.md`](./prd_system_architecture_adnoc_digital_inspection_suite.md)** — Spesifikasi PRD, kontrak payload JSON (`login`, `completeProfile`, `formType`, `metadata`, `answers`, `signatureData`), dan **Golden Rules**.
3. **[`QA_DEPLOYMENT_AUDIT.md`](./QA_DEPLOYMENT_AUDIT.md)** — Laporan audit QA & checklist *sign-off* Project Manager sebelum rilis produksi.
4. **[`google_apps_script_ponytail_skill.md`](./google_apps_script_ponytail_skill.md)** — Standar engineering **Ponytail** (*Zero Over-Engineering*, *Zero Secret Exposure*, *Batch I/O*, `LockService`, `PropertiesService`).
5. **[`Google_Apps_Script_Consumer_Quotas_and_Limits_Reference-v2.md`](./Google_Apps_Script_Consumer_Quotas_and_Limits_Reference-v2.md)** — Referensi batas kuota harian akun Consumer (`@gmail.com`) dan strategi *multi-node failover*.

---

## 2. Peta Tanggung Jawab Modul (1 File = 1 Peran)

Saat menambah fitur baru lewat *vibe coding*, patuhi pemisahan modul berikut agar kode tidak kembali menjadi monolitik:

| Kebutuhan Perubahan | File Tujuan | Catatan Kritis |
| :--- | :--- | :--- |
| Tambah/ubah pertanyaan checklist | `public/js/data/meram-forms.js` / `hse-forms.js` / `adnoc-forms.js` | Jangan ubah urutan key `"1"`, `"2"` tanpa menyesuaikan Google Docs Template. |
| Ubah Dashboard filter, range tanggal, atau skeleton | `public/js/dashboard.js` & `public/css/app.css` | Pertahankan default `timeRange: "today"` dan range `startDate`/`endDate`. |
| Ubah logika KPI atau profil user | `public/js/kpi.js` | Sinkronkan perhitungan dengan `gas/Code.gs` dan `gas/MirrorKpiCode.gs`. |
| Tambah Contractor / Location / Permit Type | `public/js/data/master-data.js` | Dipakai bersama oleh dropdown Form, Dashboard, dan Profile. |
| Ubah ikon SVG atau tema kartu menu | `public/js/renderer.js` | Gunakan ikon konsisten dan tetap ringan tanpa dependensi eksternal. |
| Ubah aturan validasi atau hitungan progres | `public/js/validator.js` | Pastikan `runValidationCheck()` dan `computeProgress()` selalu sinkron. |
| Ubah kanvas tanda tangan & ekspor ADNOC | `public/js/signature.js` | Pertahankan `ResizeObserver` offscreen backup, `#FFFFFF` untuk MERAM/HSE, dan `toAdnocDataURL()` (`120×48` transparan) untuk ADNOC. |
| Ubah toast, modal error, profile, atau support WA | `public/js/ui.js` | Selalu gunakan `escapeHtml()` untuk teks dinamis dari input/server. |
| Ubah alur login/session whitelist | `public/js/auth.js` & `gas/Code.gs` | Jangan pernah menyimpan password di `localStorage`. |
| Ubah form metadata, lock `Fixed User`, atau layout modal | `public/index.html` & `public/js/app.js` | `#meta_conductedBy` disetel `readonly` dan diisi otomatis dari `state.currentUser.name`. |
| Ubah routing gateway, edge cache, failover, atau limit harian | `src/index.js`, `gas/Code.gs`, & `gas/MirrorKpiCode.gs` | Pertahankan `DAILY_CHECKLIST_LIMIT=100`, `filterDashboardForUser`, dan Tail-Window Read. |

---

## 3. Aturan Keras AI Vibe Coding (`ENTERPRISE GUARDRAILS`)

1. **Zero Secret Exposure:** Jangan pernah menuliskan URL Web App GAS produksi, API key, atau kredensial di dalam `public/` atau file yang di-commit ke Git. Simpan seluruh endpoint di `.dev.vars` / Cloudflare Variables & Secrets.
2. **Jangan Ubah Kontrak Payload GAS:** Struktur JSON `metadata` (termasuk `specificLocation`), `answers`, `signatureData`, `driverSignatureData`, `inspector2SignatureData`, serta `action: 'login'` / `'completeProfile'` harus tetap kompatibel dengan `gas/Code.gs` dan Google Docs Template.
3. **Mobile-First Ergonomics:** Pertahankan input minimal `16px` (`text-base` untuk cegah auto-zoom), target sentuh minimal `56px` pada tombol aksi utama, dan halaman login bebas header.
4. **Update Cache Service Worker:** Setiap kali mengubah file di `public/`, naikkan nomor versi `APP_SHELL_CACHE` di [public/sw.js](./public/sw.js) (saat ini `zero-harm-shell-v39`).
5. **Verifikasi Wajib Sebelum Commit:**
   - Cek sintaks JS (`node --check`) & GAS (`vm.Script`)
   - Jalankan `npx wrangler deploy --dry-run`
   - Pastikan `.dev.vars` dan `.env` tidak ikut ter-stage di `git status`.

---

## 4. Prompt Template Siap Pakai untuk Antigravity

> *"Baca `README.md`, `ANTIGRAVITY_MASTER_GUIDE.md`, `prd_system_architecture_adnoc_digital_inspection_suite.md`, dan `google_apps_script_ponytail_skill.md`. Saya ingin menambahkan/mengubah **[JELASKAN FITUR]** pada Zero Harm v1.0 tanpa melanggar kontrak payload GAS, aturan Ponytail, dan standar UI mobile-first yang sudah ada. Setelah selesai, naikkan versi `sw.js` dan verifikasi dengan `wrangler deploy --dry-run`."*
