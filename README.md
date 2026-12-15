# Easy Office — Panduan Membuat APK lewat GitHub

APK Easy Office dibangun otomatis oleh GitHub Actions, jadi kamu tidak perlu memasang Android Studio. Kerjakan dari **laptop** dengan Chrome.

Easy Office berisi dua versi untuk setiap aplikasi:

| Aplikasi | HP: versi ringan (buatan sendiri) | Tablet: versi lengkap |
|---|---|---|
| Easy Doc | Editor dokumen ringan | WordCraft |
| Easy Sheet | Grid + rumus dasar | GridCraft |
| Easy Deck | Slide sederhana + tayang | DeckCraft |
| Easy PDF | Baca, coret, stabilo, tanda tangan | PDFCraft |

Aplikasi memilih versi otomatis berdasarkan ukuran layar. Setiap editor punya tombol **putar layar** (Otomatis → Mendatar → Tegak) yang diingat per aplikasi. Pilihan bisa diubah di **Pengaturan → Mode aplikasi**, dan setiap file bisa dibuka di versi lain lewat menu ⋮.

---

## Langkah 1 — Perbarui repositori

1. Ekstrak ZIP ini di laptop.
2. Buka repo **naskah** di GitHub, klik **Add file → Upload files**.
3. Seret **semua isi** folder hasil ekstrak (bukan folder induknya), lalu **Commit changes**. File lama tertimpa otomatis.
4. Folder `.github` biasanya tidak ikut terseret. Buka file `.github/workflows/build-apk.yml` di GitHub, klik ikon pensil, hapus semua isinya, tempel isi `workflow-cadangan.txt`, lalu **Commit changes**.

## Langkah 2 — Tunggu proses build

Buka tab **Actions**, lalu klik proses **Build APK Easy Office** yang sedang berjalan.

- Ada **4 kotak "craft"** (WordCraft, GridCraft, DeckCraft, PDFCraft) yang dibangun bersamaan, lalu satu kotak **"apk"**.
- **Build pertama lama, sekitar 1–2 jam**, karena keempat aplikasi Craft dikompilasi dari nol. Build berikutnya lebih cepat karena hasilnya disimpan (cache).
- Kalau salah satu kotak craft gagal (merah), APK **tetap dibuat**. Aplikasi yang gagal otomatis memakai versi ringan saja.

**Build cepat tanpa versi lengkap** (sekitar 5 menit, untuk mencoba versi ringan): di tab Actions klik **Build APK Easy Office → Run workflow**, hilangkan centang **"Bangun juga versi lengkap"**, lalu klik **Run workflow**.

> Kalau repo-mu **private**, GitHub memberi kuota gratis 2.000 menit per bulan. Satu build lengkap bisa memakai 200–400 menit. Untuk percobaan berulang, pakai build cepat, atau jadikan repo **public** (gratis tanpa batas).

## Langkah 3 — Unduh dan pasang

1. Setelah kotak **apk** bercentang hijau, buka halaman ringkasan (**Summary**), lalu gulir ke **Artifacts → EasyOffice-APK**.
2. Ekstrak ZIP-nya, lalu kirim **EasyOffice.apk** ke HP atau tablet (Drive, kabel USB, atau WhatsApp sebagai Dokumen).
3. Buka file itu, izinkan **Instal aplikasi tak dikenal**, lalu pilih **Instal**. Kalau Play Protect memberi peringatan, pilih **Detail lainnya → Tetap instal**.

Syarat: **Android 8.0** atau lebih baru. Versi lengkap paling nyaman di tablet dengan RAM 4 GB ke atas.

---

## Isi folder

| File / folder | Fungsi |
|---|---|
| `www/index.html` | Beranda Easy Office + Easy Doc versi ringan |
| `www/img/` | Logo keempat aplikasi (pojok kiri atas editor) |
| `www/lite/` | Easy Sheet, Power Point, PDF versi ringan |
| `www/eo-store.js` | Penyimpanan file bersama (dipakai semua versi) |
| `www/craft-bridge.js` | Jembatan ke aplikasi Craft: buka, simpan, tombol Kembali |
| `www/lib/` | Library versi ringan (SheetJS, PptxGenJS, PDF.js, pdf-lib, Mammoth, JSZip) |
| `www/fonts/` | Huruf Poppins |
| `assets/` | Ikon dan layar pembuka |
| `keystore/debug.keystore` | Kunci tanda tangan APK, supaya update tidak perlu uninstall. **Jangan dihapus atau diganti.** |
| `.github/workflows/build-apk.yml` | Resep build GitHub |
| `workflow-cadangan.txt` | Salinan resep build, untuk langkah 1 |

Versi lengkap tidak disimpan di repo ini. Setiap kali build, kodenya diambil langsung dari github.com/storytold (wordcraft, gridcraft, deckcraft, pdfcraft).

## Lisensi pihak ketiga

- **WordCraft, GridCraft, DeckCraft, PDFCraft**: © ArtCraft Team dan kontributor, lisensi MIT atau Apache-2.0. Salinan lisensinya ikut masuk ke `www/apps/*/` di dalam APK. Nama dan logo ArtCraft **tidak** dipakai.
- **Versi ringan**: SheetJS CE (Apache-2.0), PptxGenJS (MIT), PDF.js (Apache-2.0), pdf-lib (MIT), Mammoth (BSD-2-Clause), JSZip (MIT), huruf Poppins (SIL OFL).

## Kalau gagal

- **Kotak merah**: klik kotaknya, buka langkah yang bertanda ✗, lalu salin pesan error-nya ke Claude.
- **"Ada masalah saat mengurai paket"**: pastikan yang dibuka `EasyOffice.apk`, bukan ZIP-nya, dan ukurannya tidak 0 KB. Cek juga versi Android-nya (minimal 8.0).
- **Update gagal dipasang**: hapus versi lama dulu. Ini hanya terjadi kalau file keystore pernah diganti.

## Versi 1.2
- Tampilan baru Navy & emas, ikon aplikasi Dua nada, logo Easy Office lembar biru-kuning
- Layar masuk dengan nama; dokumen "Selamat datang" dibuat otomatis
- Tombol Doc/Sheet/Deck langsung membuka file baru, PDF langsung memilih file
- Tombol ‹ seragam di semua editor; PDF menanyakan Simpan/Buang/Batal sebelum keluar
- Splash ditahan sampai Beranda siap (plugin @capacitor/splash-screen)
- Tablet: kanvas versi lengkap dibatasi 1,5x (`www/dpr.js`), Craft dibangun dengan wasm-opt -O3 (LTO bawaan Craft) + swap 8 GB di server build
- APK versi rilis, ditandatangani dengan `keystore/debug.keystore` yang sama, jadi bisa menimpa APK lama
