# Template Undangan Pernikahan Digital — GitHub Pages

Template undangan pernikahan satu halaman (mobile-first) yang siap
dijual dan diterbitkan gratis lewat GitHub Pages. Tanpa server, tanpa
database, tanpa proses build: edit file konfigurasi, ganti foto,
unggah ke GitHub, selesai.

## Fitur

- Cover “Buka Undangan” dengan sapaan tamu per-nama lewat parameter
  tautan, contoh: `index.html?to=Budi%20Santoso`. Halaman terkunci
  di cover (satu layar, tidak bisa di-scroll) sampai tombol
  “Buka Undangan” diklik.
- Hero + tanggal, hitung mundur otomatis ke acara terdekat
- Profil kedua mempelai: foto, nama lengkap, orang tua, tautan Instagram
- Kartu acara (akad/resepsi) dengan tombol petunjuk lokasi Google Maps
- Formulir RSVP yang terkirim lewat WhatsApp ke nomor di konfigurasi
- Galeri foto, musik latar opsional (isi sendiri berkas audionya)

## Cara mengedit (untuk penjual / pembeli)

Semua teks ada di **`assets/js/config.js`** — buka file itu, ganti:

1. `coupleNickNames` — nama singkat pasangan.
2. `mempelaiPria` / `mempelaiWanita` — nama panggilan, nama lengkap,
   nama orang tua, foto, dan username Instagram (opsional).
3. `events` — tanggal & jam (format `2026-12-28T07:00:00+07:00` untuk
   WIB; `+08:00` WITA, `+09:00` WIT), nama tempat, alamat, dan tautan
   Google Maps. Kosongkan satu acara dengan menghapus objeknya dari daftar.
4. `gallery` — daftar foto galeri.
5. `whatsappNumber` — nomor WhatsApp tujuan RSVP, format `6281234567890`.
6. `musicUrl` — path/URL file musik milik sendiri, atau kosongkan.
7. `brandFooter` — teks footer (merek Anda).
8. `demoBadge` — label mode demo di cover; **kosongkan (`''`) setelah
   teks dan foto diganti data asli** agar tidak tampil ke tamu.

Foto: ganti berkas di `assets/img/` (`cover.svg`, `groom.svg`,
`bride.svg`, `galeri-1.svg` … `galeri-4.svg`) dengan foto asli.
FOTO yang dipakai harus milik sendiri atau berizin. Nama berkas boleh
dipertahankan apa adanya, atau ubah path-nya di `config.js`.
Foto cover dan mempelai diposisikan dengan `object-position: center 20%`
(wajah di zona aman atas frame lengkung); bila wajah subjek terpotong,
geser posisi subjek ke atas saat memotong foto sebelum diunggah.

## Cara menerbitkan di GitHub Pages (gratis)

1. Buat repo baru di GitHub (mis. `undangan-rakasinta`), unggah seluruh
   isi folder ini ke root repo.
2. Buka **Settings → Pages**, pilih branch `main` dan folder `/ (root)`,
   simpan.
3. Undangan terbit di `https://<username-github>.github.io/<nama-repo>/`.
4. Bagikan tautan per tamu dengan akhiran `?to=Nama%20Tamu`, misalnya
   `https://<anda>.github.io/undangan-rakasinta/?to=Keluarga%20Budi`.

## Cara mencoba lokal

Jalankan server statis apa saja dari folder ini, misalnya:

```powershell
python -m http.server 8000
```

lalu buka `http://localhost:8000/?to=Tamu%20Contoh`.

## Editor statis (`editor.html`)

Halaman `editor.html` adalah web editor manual tanpa server:

1. Buka `editor.html` dari situs yang terbit (ada tautan “Editor undangan”
   di footer halaman undangan), lalu masuk dengan kata sandi editor.
   **Kata sandi bawaan: `undangan123`** — segera ganti (lihat bawah).
2. Ubah teks, tanggal/jam acara, nomor WhatsApp, dan foto (cover,
   kedua mempelai, galeri) dari formulir.
3. Klik **Pratinjau** untuk melihat hasilnya di panel bawah.
4. Klik **Terbitkan** di bottom bar: konfigurasi langsung diunggah ke
   repo GitHub (`assets/js/config.js`) tanpa perlu mengunduh berkas.
   Pertama kali, editor meminta Personal Access Token GitHub
   (scope `repo`; buat di https://github.com/settings/tokens/new).
   Token hanya disimpan di browser ini dan hanya dikirim ke
   `api.github.com`. Situs live terbit ulang dalam ±1 menit.
   Jika token salah atau kedaluwarsa, klik **Hapus token GitHub** di
   *Kelola data*, lalu klik **Terbitkan** lagi.
5. Cadangan manual tetap tersedia di *Kelola data*: **Unduh config.js**
   (ganti berkas di repo, commit, push sendiri), **Unduh JSON**, dan
   **Impor JSON** untuk melanjutkan mengedit kapan saja.
6. Draf editan (termasuk foto yang sudah dipilih) tersimpan otomatis
   di browser ini dan dipulihkan setelah refresh — login tetap diminta
   setiap kali halaman dimuat. Draf hanya ada di browser/perangkat
   ini; **Muat Ulang dari config.js** membuang draf dan kembali ke
   konfigurasi situs live. Setelah *Terbitkan* berhasil, draf tetap
   dipertahankan sampai situs live selesai terbit ulang.
7. Tampilan pemilih tanggal mengikuti locale browser/perangkat;
   selalu periksa ringkasan berbahasa Indonesia di bawah field
   tanggal (“28 Desember 2026, Pukul 07.00–09.00 WIB”) sebagai
   konfirmasi hasil akhir tanggal dan jam yang tersimpan.
8. **Amplop Digital:** isi bank, nomor, dan atas nama pada section
   *Amplop Digital* di editor (maksimal 2 rekening). Nomor contoh
   `1234 …` wajib diganti rekening asli milik sendiri, atau kosongkan
   nomor rekening agar section amplop tidak tampil.

### Latar foto tiap section

Halaman undangan memakai slide foto penuh layar mengikuti gaya tema
referensi, dan **setiap section memiliki foto latar sendiri** yang
berbeda. Cover memakai foto cover; Pembuka, Save the Date, Kutipan,
Akad, Resepsi, Hitung Mundur, RSVP, Amplop, dan Penutup masing-masing
memakai field `backgrounds` sendiri di konfigurasi — semuanya dapat
diunggah dari section *Foto Latar Section* di editor. Slide Groom dan
Bride memakai foto mempelai masing-masing. Ganti foto-foto itu lewat
editor (Foto Cover, Foto Latar Section, Mempelai) agar tidak ada dua
section yang berlatar sama. Denah lokasi tertanam otomatis dari alamat
acara pertama di konfigurasi. Background paling belakang seluruh
halaman juga dapat dipilih di section *Background Halaman* editor:
mode *Warna tetap* dengan warna pilihan sendiri, atau mode *Gambar*
dengan foto unggahan yang tampil di paling belakang. Slot foto yang
dikosongkan bersifat transparan, sehingga section tersebut tembus ke
background halaman di belakangnya. Tiap foto juga memiliki pengatur
*Opasitas* 0–100% di editor (cover, mempelai, semua latar section,
dan gambar background halaman): **100% = foto utuh, 0% = transparan**.
Setiap foto section dan cover duduk di atas base hitam
`rgb(0 0 0 / 40%)` (mengikuti pola referensi), sehingga pada 0% yang
terlihat adalah base hitam tipis itu di atas background undangan,
ditambah shade minimum 5%. Gambar background halaman pada mode
*Gambar* memudar ke hitam.
Tombol **Hapus foto** pada tiap slot
mengosongkan foto tersebut sehingga latar sesinya transparan. Foto yang diunggah lewat editor
otomatis dikecilkan hingga **maksimal 200KB per foto** (dimensi
maksimum 1000px, kualitas diturunkan adaptif bila perlu) supaya
seluruh slot foto — cover, mempelai, galeri, dan latar section —
muat di penyimpanan browser (±5MB) sebagai draf maupun pratinjau.

### Jika Terbitkan belum mengubah situs

- Baca pesan status yang muncul setelah klik **Terbitkan** (halaman
  otomatis bergeser ke pesan itu; tombol juga berubah menjadi
  *Menerbitkan...* selama proses).
- Token harus berupa classic token dengan scope `repo`, atau
  fine-grained token khusus repo ini dengan izin **Contents:
  Read and write**. Bila token lama salah/kedaluwarsa, klik
  **Hapus token GitHub** di *Kelola data*, lalu klik **Terbitkan**
  lagi dan masukkan token baru.
- Tunggu ±1–2 menit (GitHub Pages menerbitkan ulang dari commit
  baru), lalu hard refresh (`Ctrl+F5`) halaman undangan.
- Pastikan ada commit `feat: update config dari editor statis` di
  halaman commits repo; tanpa commit itu, terbit belum terjadi.

### Mengganti kata sandi editor

Login ini **statis** (diperiksa di peramban, bukan server) — hanya
pengunci halaman, bukan keamanan sungguhan, karena seluruh kode situs
bersifat publik. Jangan dipakai untuk data rahasia.

Kata sandi disimpan sebagai hash SHA-256 di `assets/js/editor.js`
(`PASSWORD_HASH`). Untuk mengganti: hitung SHA-256 kata sandi baru
(misalnya di konsol browser:
`await crypto.subtle.digest('SHA-256', new TextEncoder().encode('KATA_SANDI_BARU'))`
lalu ubah hasilnya ke hex), salin hex-nya ke konstanta itu, commit, push.

## Tes otomatis

```powershell
node --test tests/logic.test.mjs
```

## Catatan penting

- Template ini dibuat dari nol. Jangan memakai kode, foto, teks, atau
  branding dari template/situs undangan lain untuk dijual kembali.
- RSVP memakai WhatsApp (tanpa backend), jadi tidak ada daftar jawaban
  yang tersimpan di server. Project berikutnya: akun login + editor
  berbasis Supabase agar pembeli bisa mengedit dari dashboard.
- Pratinjau tautan WhatsApp (judul/deskripsi) memakai teks generik di
  `index.html`; itu keterbatasan hosting statis gratis.
- Ubah `brandFooter` dan nomor WhatsApp sebelum memakai data asli,
  dan selalu ganti foto placeholder sebelum undangan dibagikan.
