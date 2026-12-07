---
name: gas-ponytail
description: Standar pengembangan Google Apps Script (GAS) dan modul JS/Worker minimalis, cepat, dan tahan banting bergaya Ponytail. Aktifkan otomatis setiap kali membuat, mengedit, meninjau, atau merefaktor file .gs, .js, .html, atau appsscript.json, serta saat menjalankan sinkronisasi dan deployment.
---

# Ponytail + Google Apps Script Engineering Standard

Skill ini menyatukan filosofi **Ponytail** (minimalis, nol abstraksi berlebihan, memaksimalkan kapabilitas bawaan platform) dengan standar produksi **Google Apps Script (V8 Runtime)** dan **Cloudflare Workers**.

## 1. Filosofi & Arsitektur Ponytail
- **Platform-First (Bawaan Dulu):** Sebelum menulis logika kustom atau menambah dependensi pihak ketiga, evaluasi apakah masalah dapat diselesaikan langsung memakai kapabilitas bawaan platform (ES Modules native di browser, Cloudflare Workers `ASSETS` + `fetch`, rumus Google Sheets, serta layanan bawaan GAS `SpreadsheetApp`, `DriveApp`).
- **Prosedural & Datar (Zero Over-Engineering):** Hindari pembuatan `class`, *factory pattern*, atau *wrapper* berlapis jika fungsi murni (*pure functions*) atau modul datar yang dibaca dari atas ke bawah sudah mencukupi.
- **Modularitas Tegas (1 File = 1 Peran):**
  - Frontend **Zero Harm** dipisah secara bersih berdasarkan tanggung jawab: data statis (`js/data/*.js`), konfigurasi (`js/config.js`), rendering (`js/renderer.js`), validasi (`js/validator.js`), tanda tangan (`js/signature.js`), komunikasi API (`js/api.js`), dan feedback UI (`js/ui.js`).
  - Backend GAS di folder `gas/` dikemas ringkas dalam 2 file: `gas/Code.gs` (handler `doGet`/`doPost`, penulisan batch Sheet, pembuatan PDF Drive) dan `gas/appsscript.json`. Apabila berkembang, pecah dengan pola 1 file = 1 peran: `Code.gs`, `Config.gs`, `SheetRepo.gs`, `PdfService.gs`, dan `Utils.gs`.
- **Zero External Build Dependencies:** Manfaatkan JavaScript ES6+ modern secara native; hindari bundler berat atau *library* eksternal kecuali benar-benar mendesak.

## 2. Performa, Kuota & Konkurensi GAS
- **Batch I/O Mutlak:** DILARANG KERAS memanggil `getValue()`, `setValue()`, `getBackground()`, atau `appendRow()` di dalam perulangan (`for`, `while`, `forEach`, `map`).
  - *Pola Wajib:* Baca seluruh rentang sekaligus dengan `getValues()` $\rightarrow$ olah data di dalam *array* memori $\rightarrow$ tulis kembali sekali dengan `setValues()`.
- **Caching Data Panas (`Chunked CacheService`):** Untuk endpoint pembacaan berulang, gunakan `CacheService.getScriptCache()` dengan pola chunking `<= 90.000` karakter (`FEED_CACHE_CHUNK_SIZE = 90000`, batas hard Google 100 KB/key, TTL maksimal 6 jam) serta selalu siapkan fallback ke Google Sheets.
- **Anti-Timeout (Batas Eksekusi 6 Menit):** Untuk pemrosesan batch besar:
  - Simpan posisi *checkpoint* di `PropertiesService.getScriptProperties()`.
  - Hentikan eksekusi dengan aman di sekitar menit ke-4,5 (`Date.now() - startTime > 270000`) dan jadwalkan kelanjutan memakai trigger satu kali (`ScriptApp.newTrigger().timeBased().after(60 * 1000).create()`).
- **Kunci Konkurensi (`LockService`) & Pengecualiannya:**
  - Wajib bungkus proses penulisan data ke Google Sheets menggunakan `LockService.getScriptLock()` (`lock.tryLock(...)` / `lock.waitLock(...)`) dengan `lock.releaseLock()` di blok `finally`.
  - **Aturan Kritis:** Pembuatan file/PDF atau upload media ke Google Drive (`createInspectionPdf_()` / `uploadBase64ToDrive_()`) wajib dijalankan **sebelum** mengunci `ScriptLock`, agar durasi lock tetap singkat (< 30 detik batas `waitLock`).

## 3. Keamanan, Web App & Manajemen Rahasia
- **Tanpa Hardcode Rahasia (Zero Secret Exposure):** Dilarang keras menuliskan URL endpoint produksi rahasia, API Key, token, password, atau kredensial di dalam file `.gs`, `.html`, maupun JS sisi klien.
  - Di GAS: baca melalui `PropertiesService.getScriptProperties().getProperties()` sekali per eksekusi (hemat kuota 50.000/hari).
  - Di Cloudflare Workers: simpan di `.dev.vars` (lokal, di-gitignore) dan **Variables & Secrets** (produksi), lalu teruskan lewat `/api/gateway`.
- **Arsitektur Web App (`doGet` / `doPost`) & CORS:**
  - Gunakan proxy Cloudflare Worker (`redirect: 'follow'`, `Content-Type: text/plain;charset=utf-8`) agar bebas masalah CORS browser dan mendukung failover multi-node GAS jika kuota harian/konkurensi akun Consumer tercapai.
- **Validasi Input & Error Terstruktur:** Selalu parsing dan sanitasi input (`JSON.parse(e.postData.contents)` + sanitasi formula Sheet `^[=+\-@]`) di dalam blok `try...catch`, catat detail galat menggunakan `console.error()`, serta kembalikan respons JSON yang konsisten.

## 4. Konfigurasi Manifes & Alur Kerja Clasp
- **Struktur `appsscript.json`:** Pastikan `"runtimeVersion": "V8"` aktif, `"timeZone"` sesuai lokasi proyek (`Asia/Dubai`), dan `"oauthScopes"` didefinisikan secara eksplisit dengan prinsip hak akses minimal (*least privilege*).
- **Urutan Sinkronisasi Lokal:**
  1. Edit kode secara lokal di workspace Antigravity.
  2. Jalankan `clasp push` untuk mengirim perubahan ke server Google Apps Script.
  3. Jika memperbarui Web App produksi, perbarui deployment tetap menggunakan `clasp deploy -i <DEPLOYMENT_ID> -d "<catatan>"` agar URL Web App tidak berubah.
  4. Lakukan `git commit` hanya setelah `clasp push` berhasil tanpa galat.

## 5. Checklist Verifikasi Mandiri (Wajib Sebelum Selesai)
Sebelum menyelesaikan setiap tugas kode GAS/Worker, pastikan seluruh poin berikut terpenuhi:
1. [ ] Tidak ada panggilan layanan Google (Sheets/Drive/UrlFetch) di dalam perulangan (*loop*).
2. [ ] Seluruh API Key, URL rahasia, dan ID Spreadsheet/Drive tersimpan di `PropertiesService` atau `.dev.vars` / Worker Secrets, bukan *hardcode* di frontend.
3. [ ] Operasi penulisan konkuren terlindungi oleh `LockService` dengan `try...catch...finally`, dan operasi Drive dijalankan di luar lock.
4. [ ] Penanganan galat memakai `console.error()` dan mengembalikan status JSON yang jelas.
5. [ ] File `appsscript.json` selaras dengan layanan yang digunakan (`spreadsheets`, `drive`) tanpa scope berlebih.
