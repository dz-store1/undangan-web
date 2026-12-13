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

test('mergeConfig menimpa field override tanpa mengubah konfigurasi asal', () => {
  const base = { coupleNickNames: 'Raka & Sinta', mempelaiPria: { nickName: 'Raka', photo: 'a.svg' } };
  const merged = logic.mergeConfig(base, { mempelaiPria: { nickName: 'Raka Baru' } });
  assert.equal(merged.mempelaiPria.nickName, 'Raka Baru');
  assert.equal(merged.mempelaiPria.photo, 'a.svg');
  assert.equal(base.mempelaiPria.nickName, 'Raka');
});

test('serializeConfig menghasilkan berkas config.js yang valid', () => {
  const text = logic.serializeConfig({ coupleNickNames: 'Raka & Sinta' });
  assert.match(text, /window\.CONFIG = \{/);
  assert.match(text, /Raka & Sinta/);
});

test('validasi ekspor menolak nama pasangan kosong dan acara kosong', () => {
  const errors = logic.validateConfigForExport({ coupleNickNames: '', events: [] });
  assert.ok(errors.some((e) => e.includes('Nama pasangan')));
  assert.ok(errors.some((e) => e.includes('acara')));
});

test('validasi ekspor menerima konfigurasi lengkap', () => {
  const errors = logic.validateConfigForExport({
    coupleNickNames: 'Raka & Sinta',
    events: [{ key: 'akad', startISO: '2026-12-28T07:00:00+07:00' }],
    whatsappNumber: '6281234567890',
  });
  assert.deepEqual(errors, []);
});

test('sanitizePhone hanya menyisakan digit', () => {
  assert.equal(logic.sanitizePhone('+62 812-3456-7890'), '6281234567890');
});

test('konversi input datetime lokal ke ISO dengan offset WIB', () => {
  assert.equal(
    logic.fromLocalInputValue('2026-12-28T07:00', 420),
    '2026-12-28T07:00:00+07:00',
  );
  assert.equal(
    logic.toLocalInputValue('2026-12-28T07:00:00+07:00', 420),
    '2026-12-28T07:00',
  );
});

test('halaman editor tersedia', () => {
  assert.ok(existsSync(new URL('../editor.html', import.meta.url)));
  const html = readFileSync(new URL('../editor.html', import.meta.url), 'utf8');
  assert.match(html, /id="loginForm"/);
  assert.match(html, /id="editorForm"/);
});

test('cover memakai foto background full-bleed dengan tombol di blok tamu', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /<img class="cover-bg" id="coverPhoto"/);
  const guestIndex = html.indexOf('id="guestName"');
  const buttonIndex = html.indexOf('id="openButton"');
  assert.ok(guestIndex > -1 && buttonIndex > guestIndex, 'tombol Buka Undangan muncul setelah sapaan tamu');
  const css = readFileSync(new URL('../assets/css/style.css', import.meta.url), 'utf8');
  assert.match(css, /\.cover-bg\s*\{[^}]*object-fit:\s*cover/);
  assert.match(css, /--font-accent:\s*"Aboreto"/);
});

test('section slide foto, save the date, kutipan, denah, dan amplop tersedia', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /class="slide-bg" id="heroBg"/);
  assert.match(html, /id="quoteSection"/);
  assert.match(html, /id="mapEmbed"/);
  assert.match(html, /id="giftSection"/);
  assert.match(html, /id="giftList"/);
  const css = readFileSync(new URL('../assets/css/style.css', import.meta.url), 'utf8');
  assert.match(css, /\.slide-bg\s*\{[^}]*object-fit:\s*cover/);
  assert.match(css, /rgb\(0 0 0 \/ 30%\)/);
  const main = readFileSync(new URL('../assets/js/main.js', import.meta.url), 'utf8');
  assert.match(main, /calendar\.google\.com\/calendar\/render\?action=TEMPLATE/);
  assert.match(main, /CONFIG\.gifts/);
  assert.match(main, /google\.com\/maps\?q=/);
  const editorHtml = readFileSync(new URL('../editor.html', import.meta.url), 'utf8');
  assert.match(editorHtml, /id="gift0-number"/);
  const config = readFileSync(new URL('../assets/js/config.js', import.meta.url), 'utf8');
  assert.match(config, /"gifts":\s*\[|gifts:\s*\[/);
});

test('tombol bottom bar editor adalah Terbitkan dan tidak ada tombol unduh di bottom bar', () => {
  const html = readFileSync(new URL('../editor.html', import.meta.url), 'utf8');
  assert.match(html, /<button class="btn" type="button" id="btnPublish">Terbitkan<\/button>/);
  assert.equal(html.includes('id="btnDownloadConfig"'), false);
  const js = readFileSync(new URL('../assets/js/editor.js', import.meta.url), 'utf8');
  assert.match(js, /byId\('btnPublish'\)\.addEventListener\('click'/);
  assert.equal(js.includes('btnDownloadConfig'), false);
});

test('klik Terbitkan hanya deploy tanpa unduh, unduh manual tetap di Kelola data untuk cadangan', () => {
  const html = readFileSync(new URL('../editor.html', import.meta.url), 'utf8');
  assert.match(html, /id="btnDownloadManual"[^>]*>Unduh config\.js</);
  assert.match(html, /id="btnClearToken"[^>]*>Hapus token GitHub</);
  const js = readFileSync(new URL('../assets/js/editor.js', import.meta.url), 'utf8');
  const start = js.indexOf("byId('btnPublish')");
  const end = js.indexOf("\n    byId('btn", start + 10);
  const handler = js.slice(start, end);
  assert.match(handler, /deployToGitHub\(cfg\)/);
  assert.equal(handler.includes('download('), false);
  assert.equal(handler.includes('confirm('), false);
  assert.match(js, /byId\('btnDownloadManual'\)[\s\S]{0,300}download\('config\.js'/);
  assert.match(js, /localStorage\.removeItem\('gh-token'\)/);
});

test('draf editor tersimpan otomatis dan dipulihkan setelah refresh', () => {
  const js = readFileSync(new URL('../assets/js/editor.js', import.meta.url), 'utf8');
  assert.match(js, /undangan:editor-draft/);
  assert.match(js, /function saveDraft\(/);
  assert.match(js, /localStorage\.setItem\(DRAFT_KEY/);
  assert.match(js, /localStorage\.getItem\(DRAFT_KEY/);
  assert.match(js, /editorForm'\)\.addEventListener\('input', scheduleSaveDraft\)/);
  assert.match(js, /editorForm'\)\.addEventListener\('change', scheduleSaveDraft\)/);
  assert.match(js, /if \(!restoreDraft\(\)\) populate\(baseConfig\)/);
  const resetStart = js.indexOf("byId('btnReset')");
  const resetHandler = js.slice(resetStart, js.indexOf("byId('btnLogout')", resetStart));
  assert.match(resetHandler, /clearDraft\(\)/);
  const pubStart = js.indexOf("byId('btnPublish')");
  const pubHandler = js.slice(pubStart, js.indexOf("byId('btnDownloadManual')", pubStart));
  assert.match(pubHandler, /saveDraft\(cfg\)/);
});

test('hasil Terbitkan terlihat dari tombol dan memakai Git Data API untuk berkas besar', () => {
  const js = readFileSync(new URL('../assets/js/editor.js', import.meta.url), 'utf8');
  assert.match(js, /function setPublishStatus\(/);
  assert.match(js, /editorStatus'\)\.scrollIntoView/);
  assert.match(js, /btn\.textContent = 'Menerbitkan\.\.\.'/);
  assert.match(js, /btn\.textContent = 'Terbitkan'/);
  assert.match(js, /setPublishStatus\('Berhasil diterbitkan!/);
  assert.match(js, /\/git\/blobs/);
  assert.match(js, /\/git\/trees/);
  assert.match(js, /\/git\/commits/);
  assert.match(js, /\/git\/refs\/heads\//);
  assert.match(js, /'Authorization': 'Bearer ' \+ token/);
  assert.equal(js.includes("'/contents/'"), false);
});

test('setiap section punya slot foto latar sendiri yang berbeda dan bisa diunggah', () => {
  const config = readFileSync(new URL('../assets/js/config.js', import.meta.url), 'utf8');
  const bgStart = config.indexOf('"backgrounds": {');
  const bgEnd = config.indexOf('\n  },', bgStart);
  assert.ok(bgStart > -1 && bgEnd > bgStart, 'config memuat backgrounds');
  const block = config.slice(bgStart, bgEnd);
  const entries = [...block.matchAll(/"([a-zA-Z]+)":\s*"([^"]*)"/g)];
  assert.equal(entries.length, 9);
  assert.deepEqual(entries.map((m) => m[1]).sort(), ['akad', 'closing', 'countdown', 'gift', 'hero', 'quote', 'resepsi', 'rsvp', 'saveDate']);
  const editorForDefaults = readFileSync(new URL('../assets/js/editor.js', import.meta.url), 'utf8');
  assert.equal([...editorForDefaults.matchAll(/fallback: ''/g)].length, 9, 'bawaan sembilan slot latar harus kosong/transparan');
  for (const key of ['hero', 'saveDate', 'quote', 'akad', 'resepsi', 'countdown', 'rsvp', 'gift', 'closing']) {
    assert.match(block, new RegExp('"' + key + '":'));
  }
  const main = readFileSync(new URL('../assets/js/main.js', import.meta.url), 'utf8');
  assert.match(main, /CONFIG\.backgrounds/);
  assert.equal(main.includes("setImg('quoteBg', galleryPhotos"), false);
  assert.equal(main.includes("setImg('rsvpBg', galleryPhotos"), false);
  const editorJs = readFileSync(new URL('../assets/js/editor.js', import.meta.url), 'utf8');
  assert.match(editorJs, /bg-slots|BG_SLOTS/);
  assert.match(editorJs, /photoData\[slot\.key\]/);
  const editorHtml = readFileSync(new URL('../editor.html', import.meta.url), 'utf8');
  assert.match(editorHtml, /id="bgFields"/);
});

test('tiap foto punya pengatur transparansi dan slot kosong tampil transparan', () => {
  const main = readFileSync(new URL('../assets/js/main.js', import.meta.url), 'utf8');
  assert.match(main, /function setSectionBg\(/);
  assert.match(main, /el\.hidden = !src;/);
  assert.match(main, /CONFIG\.backgroundOpacity/);
  assert.match(main, /CONFIG\.photoOpacity/);
  assert.match(main, /CONFIG\.pageBackgroundOpacity/);
  const editorJs = readFileSync(new URL('../assets/js/editor.js', import.meta.url), 'utf8');
  assert.match(editorJs, /type="range"/);
  assert.match(editorJs, /cfg\.backgroundOpacity/);
  assert.match(editorJs, /cfg\.photoOpacity/);
  assert.match(editorJs, /cfg\.pageBackgroundOpacity/);
  const editorHtml = readFileSync(new URL('../editor.html', import.meta.url), 'utf8');
  assert.match(editorHtml, /id="opacity-cover"/);
  assert.match(editorHtml, /id="f-pageBgOpacity"/);
  const config = readFileSync(new URL('../assets/js/config.js', import.meta.url), 'utf8');
  assert.match(config, /backgroundOpacity/);
  assert.match(config, /photoOpacity/);
  assert.match(config, /pageBackgroundOpacity/);
});

test('tombol hapus foto tiap sesi mengosongkan foto agar transparan', () => {
  const editorHtml = readFileSync(new URL('../editor.html', import.meta.url), 'utf8');
  for (const id of ['btn-clear-cover', 'btn-clear-groom', 'btn-clear-bride', 'btn-clear-page-bg']) {
    assert.match(editorHtml, new RegExp('id="' + id + '"'));
  }
  assert.match(editorHtml, /class="[^"]*opacity-control[^"]*"/);
  const editorJs = readFileSync(new URL('../assets/js/editor.js', import.meta.url), 'utf8');
  assert.match(editorJs, /var deletedPhotos = \{\};/);
  assert.match(editorJs, /function clearPhoto\(/);
  assert.match(editorJs, /delete photoData\[key\];/);
  assert.match(editorJs, /deletedPhotos\[key\] = true;/);
  assert.match(editorJs, /if \(deletedPhotos\.cover\) cfg\.coverPhoto = '';/);
  assert.match(editorJs, /if \(deletedPhotos\.groom\) cfg\.mempelaiPria\.photo = '';/);
  assert.match(editorJs, /if \(deletedPhotos\.bride\) cfg\.mempelaiWanita\.photo = '';/);
  assert.match(editorJs, /cfg\.backgrounds\[slot\.field\] = deletedPhotos\[slot\.key\] \? ''/);
  assert.match(editorJs, /btn-clear-/);
  assert.match(editorJs, /removeAttribute\('src'\)/);
  assert.equal(editorJs.includes('TRANSPARENT_PIXEL'), false, 'slot kosong tidak boleh memuat gambar piksel transparan');
  const buildStart = editorJs.indexOf('function buildBgFields');
  const buildEnd = editorJs.indexOf('function updatePhotoPreview', buildStart);
  assert.ok(buildStart > -1 && buildEnd > buildStart, 'buildBgFields ditemukan');
  const buildBlock = editorJs.slice(buildStart, buildEnd);
  assert.match(buildBlock, /setOpacity\(slot\.key, .*backgroundOpacity/);
  assert.match(buildBlock, /btn-clear-/);
  assert.match(buildBlock, /photo-slot-card/);
  assert.match(buildBlock, /Opasitas foto latar/);
  assert.match(buildBlock, /100% utuh/);
  assert.match(editorJs, /preview\.style\.opacity/);
  assert.match(editorHtml, /Opasitas foto cover/);
  assert.match(editorHtml, /0% transparan/);
  const galleryStart = editorJs.indexOf('function buildGalleryFields');
  const galleryEnd = editorJs.indexOf('var BG_SLOTS', galleryStart);
  assert.match(editorJs.slice(galleryStart, galleryEnd), /btn-clear-/);
  const editorCss = readFileSync(new URL('../assets/css/editor.css', import.meta.url), 'utf8');
  assert.match(editorCss, /\.opacity-control/);
  assert.match(editorCss, /\.photo-clear-btn/);
  assert.match(editorCss, /\.photo-slot-card/);
  assert.match(editorCss, /::-webkit-slider-thumb/);
});

test('transparansi foto tembus ke background undangan, bukan warna tetap', () => {
  const css = readFileSync(new URL('../assets/css/style.css', import.meta.url), 'utf8');
  assert.match(css, /\.slide\s*\{[^}]*background:\s*transparent/);
  assert.match(css, /--section-base-black:\s*rgb\(0 0 0 \/ 40%\)/);
  assert.match(css, /\.slide-photo\s*\{[^}]*background-color:\s*var\(--section-base-black\)/);
  assert.match(css, /\.cover\s*\{[^}]*background:\s*var\(--section-base-black\)/);
  assert.match(css, /\.cover-top\s*\{[^}]*margin-top:\s*20vh/);
  assert.equal(/\.slide\s*\{[^}]*--color-sage-dark[^}]*\}/.test(css.split('\n').slice(164, 174).join('\n')), false);
  const main = readFileSync(new URL('../assets/js/main.js', import.meta.url), 'utf8');
  assert.match(main, /shade\.style\.opacity/);
  assert.match(main, /\.slide-shade, \.cover-shade/);
  assert.match(main, /src \? fraction : 0/);
  assert.match(main, /mode === 'image' \? '#000000'/);
  assert.match(main, /0\.05 \+ effective \* 0\.95/);
});

test('halaman terkunci di cover sampai tombol Buka Undangan diklik', () => {
  const css = readFileSync(new URL('../assets/css/style.css', import.meta.url), 'utf8');
  assert.match(css, /html\.is-locked[^{]*\{[^}]*overflow:\s*hidden/);
  const main = readFileSync(new URL('../assets/js/main.js', import.meta.url), 'utf8');
  assert.match(main, /classList\.add\('is-locked'\)/);
  assert.match(main, /classList\.remove\('is-locked'\)/);
  assert.match(main, /body\.style\.position = 'fixed'/);
  assert.match(main, /body\.style\.position = ''/);
  const setupStart = main.indexOf('function setupCover()');
  const setupEnd = main.indexOf('function setupRsvp()', setupStart);
  const setupBlock = main.slice(setupStart, setupEnd);
  assert.ok(setupBlock.indexOf("remove('is-locked')") < setupBlock.indexOf("scrollTo(0, 0)"), 'kunci dibuka sebelum scroll ke atas');
});

test('pratinjau memakai draf yang sama tanpa menggandakan penyimpanan foto', () => {
  const editorJs = readFileSync(new URL('../assets/js/editor.js', import.meta.url), 'utf8');
  const start = editorJs.indexOf("byId('btnPreview')");
  const end = editorJs.indexOf("byId('btnPublish')", start);
  const handler = editorJs.slice(start, end);
  assert.match(handler, /removeItem\('undangan:config-override'\)/);
  assert.match(handler, /saveDraft\(cfg\)/);
  assert.equal(handler.includes("setItem('undangan:config-override'"), false);
  assert.match(editorJs, /attempt\(1000, 0\.82\)/);
  const main = readFileSync(new URL('../assets/js/main.js', import.meta.url), 'utf8');
  assert.match(main, /getItem\('undangan:editor-draft'\)/);
  assert.match(main, /\.config \|\|/);
});

test('foto unggahan dibatasi maksimal 200KB per foto agar semua slot muat di penyimpanan browser', () => {
  const js = readFileSync(new URL('../assets/js/editor.js', import.meta.url), 'utf8');
  assert.match(js, /MAX_PHOTO_BYTES = 200 \* 1024/);
  assert.match(js, /MAX_INPUT_BYTES = 15 \* 1024 \* 1024/);
  assert.match(js, /jpegBytes\(dataUrl\) <= MAX_PHOTO_BYTES/);
  assert.match(js, /attempt\(1000, 0\.82\)/);
});

test('background halaman paling belakang bisa warna tetap atau gambar dari editor', () => {
  const config = readFileSync(new URL('../assets/js/config.js', import.meta.url), 'utf8');
  assert.match(config, /pageBackgroundMode/);
  assert.match(config, /pageBackgroundColor/);
  assert.match(config, /pageBackgroundPhoto/);
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /id="pageBgPhoto"/);
  const css = readFileSync(new URL('../assets/css/style.css', import.meta.url), 'utf8');
  assert.match(css, /--page-bg:/);
  assert.match(css, /\.page-bg-photo\s*\{/);
  assert.match(css, /\.slide-plain\s*\{[^}]*var\(--page-bg\)/);
  const main = readFileSync(new URL('../assets/js/main.js', import.meta.url), 'utf8');
  assert.match(main, /setProperty\('--page-bg'/);
  assert.match(main, /pageBackgroundMode/);
  const editorHtml = readFileSync(new URL('../editor.html', import.meta.url), 'utf8');
  assert.match(editorHtml, /id="f-pageBgMode"/);
  assert.match(editorHtml, /id="f-pageBgColor"/);
  assert.match(editorHtml, /id="photo-page-bg"/);
  const editorJs = readFileSync(new URL('../assets/js/editor.js', import.meta.url), 'utf8');
  assert.match(editorJs, /cfg\.pageBackgroundMode/);
  assert.match(editorJs, /photoData\['page-bg'\]/);
  assert.match(editorJs, /syncPageBgControls/);
  const editorCss = readFileSync(new URL('../assets/css/editor.css', import.meta.url), 'utf8');
  assert.match(editorCss, /mode-color/);
  assert.match(editorCss, /mode-image #pageBgColorLabel/);
});

test('sesi login editor tidak disimpan sehingga refresh meminta kata sandi lagi', () => {
  const js = readFileSync(new URL('../assets/js/editor.js', import.meta.url), 'utf8');
  assert.equal(js.includes('sessionStorage'), false);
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
