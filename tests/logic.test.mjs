import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const logic = require('../assets/js/logic.js');

test('sapaan tamu membaca parameter to dan ter-decode', () => {
  assert.equal(logic.getGuestName('?to=anak%20ambis'), 'anak ambis');
});

test('sapaan tamu jatuh ke Nama Tamu bila parameter kosong', () => {
  assert.equal(logic.getGuestName(''), 'Nama Tamu');
  assert.equal(logic.getGuestName('?to=%20%20'), 'Nama Tamu');
});

test('countdown memilih acara terdekat yang belum berlangsung', () => {
  const events = [
    { name: 'Akad', startISO: '2026-12-28T07:00:00+07:00' },
    { name: 'Resepsi', startISO: '2026-12-28T09:30:00+07:00' },
  ];
  const before = Date.parse('2026-12-28T06:00:00+07:00');
  assert.equal(logic.pickCountdownTarget(events, before)?.name, 'Akad');
  const between = Date.parse('2026-12-28T08:00:00+07:00');
  assert.equal(logic.pickCountdownTarget(events, between)?.name, 'Resepsi');
  const after = Date.parse('2026-12-29T00:00:00+07:00');
  assert.equal(logic.pickCountdownTarget(events, after), null);
});

test('countdown berhenti di nol setelah semua acara lewat', () => {
  const target = Date.parse('2026-12-28T07:00:00+07:00');
  assert.deepEqual(logic.countdownParts(target, target + 5000), {
    days: 0, hours: 0, minutes: 0, seconds: 0,
  });
  assert.deepEqual(logic.countdownParts(target, target - 90_000), {
    days: 0, hours: 0, minutes: 1, seconds: 30,
  });
});

test('teks RSVP WhatsApp memuat nama, kehadiran, dan ucapan', () => {
  const text = logic.buildWhatsappText({
    guestName: 'Budi',
    attendance: 'Hadir',
    message: 'Selamat ya!',
    coupleNames: 'Raka & Sinta',
  });
  assert.match(text, /Budi/);
  assert.match(text, /Hadir/);
  assert.match(text, /Selamat ya!/);
  assert.match(text, /Raka & Sinta/);
});

test('halaman utama dan konfigurasi template tersedia', () => {
  assert.ok(existsSync(new URL('../index.html', import.meta.url)));
  assert.ok(existsSync(new URL('../assets/js/config.js', import.meta.url)));
  assert.ok(existsSync(new URL('../assets/css/style.css', import.meta.url)));
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /Buka Undangan/);
  assert.match(html, /id="guestName"/);
  assert.match(html, /id="countDays"/);
});
