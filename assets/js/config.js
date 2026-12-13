/*
 * ============================================================
 *  PENGATURAN UNDANGAN — EDIT BAGIAN INI SAJA
 * ============================================================
 * Ganti semua teks di bawah dengan data mempelai yang sebenarnya,
 * lalu ganti berkas gambar di folder ../img/ dengan foto asli
 * (jaga nama berkasnya tetap sama, atau sesuaikan path di sini).
 * Contoh nama di bawah adalah data dummy untuk pratinjau.
 * ============================================================
 */
window.CONFIG = {
  // Footer kecil di akhir undangan (merek/penjual template).
  brandFooter: 'Undangan digital oleh BrandAnda',

  // Label mode demo di cover. Kosongkan ('') setelah teks dan foto diganti
  // dengan data asli, agar label ini tidak tampil ke tamu.
  demoBadge: 'Pratinjau template',

  // Nama singkat pasangan untuk judul dan teks RSVP.
  coupleNickNames: 'Raka & Sinta',

  mempelaiPria: {
    nickName: 'Raka',
    fullName: 'Rakha Aditya Pratama',
    parentsLine: 'Putra pertama dari',
    fatherName: 'Bapak Bambang Sutrisno',
    motherName: 'Ibu Dewi Lestari',
    photo: 'assets/img/groom.svg',       // ganti file ini dengan foto asli
    instagram: '',                        // isi username IG tanpa @, kosongkan bila tidak ada
  },

  mempelaiWanita: {
    nickName: 'Sinta',
    fullName: 'Sinta Maharani Putri',
    parentsLine: 'Putri kedua dari',
    fatherName: 'Bapak Joko Prasetyo',
    motherName: 'Ibu Ratna Wulandari',
    photo: 'assets/img/bride.svg',       // ganti file ini dengan foto asli
    instagram: '',
  },

  coverPhoto: 'assets/img/cover.svg',    // ganti file ini dengan foto cover asli

  // Tanggal & jam memakai format ISO dengan zona waktu Indonesia:
  // YYYY-MM-DDTHH:mm:ss+07:00  (WIB) / +08:00 (WITA) / +09:00 (WIT)
  events: [
    {
      key: 'akad',
      title: 'Akad',
      startISO: '2026-12-28T07:00:00+07:00',
      endISO: '2026-12-28T09:00:00+07:00',
      venue: 'Gedung Serbaguna Contoh',
      address: 'Jl. Contoh Raya No. 1, Kota Contoh',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Gedung+Serbaguna+Contoh',
    },
    {
      key: 'resepsi',
      title: 'Resepsi',
      startISO: '2026-12-28T09:30:00+07:00',
      endISO: '2026-12-28T11:30:00+07:00',
      venue: 'Gedung Serbaguna Contoh',
      address: 'Jl. Contoh Raya No. 1, Kota Contoh',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Gedung+Serbaguna+Contoh',
    },
  ],

  // Galeri: tambah/hapus baris di bawah sesuai jumlah foto.
  gallery: [
    { photo: 'assets/img/galeri-1.svg', caption: '' },
    { photo: 'assets/img/galeri-2.svg', caption: '' },
    { photo: 'assets/img/galeri-3.svg', caption: '' },
    { photo: 'assets/img/galeri-4.svg', caption: '' },
  ],

  // Nomor WhatsApp tujuan RSVP, format internasional tanpa + atau spasi.
  // Contoh: '6281234567890'. Kosongkan ('') untuk menyembunyikan formulir RSVP.
  whatsappNumber: '6281234567890',

  // Musik latar opsional: isi path/URL file audio milik sendiri, atau '' bila tidak dipakai.
  musicUrl: '',
};
