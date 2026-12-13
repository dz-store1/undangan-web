# Template Undangan Pernikahan Digital — GitHub Pages

Template undangan pernikahan satu halaman (mobile-first) yang siap
dijual dan diterbitkan gratis lewat GitHub Pages. Tanpa server, tanpa
database, tanpa proses build: edit file konfigurasi, ganti foto,
unggah ke GitHub, selesai.

## Fitur

- Cover “Buka Undangan” dengan sapaan tamu per-nama lewat parameter
  tautan, contoh: `index.html?to=Budi%20Santoso`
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
