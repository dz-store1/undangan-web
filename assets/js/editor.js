(function () {
  'use strict';

  /*
   * Login statis editor.
   * PASSWORD_HASH adalah SHA-256 dari kata sandi default "undangan123".
   * Untuk mengganti kata sandi: hitung SHA-256 kata sandi baru, misalnya
   * di konsol browser: await crypto.subtle.digest('SHA-256', new TextEncoder().encode('KATA_SANDI_BARU'))
   * lalu salin hex-nya ke konstanta ini. Ingat: ini hanya pengunci halaman
   * di browser, bukan keamanan server; kode situs bersifat publik.
   */
  var PASSWORD_HASH = '0ee5197979c3c153480e8d3e51fe2db79d2b495b227f3b5208fb8508cc9d94ab';
  // Sesi login hanya di variabel memori halaman ini (tidak disimpan di
  // peramban): setiap refresh halaman meminta kata sandi lagi.

  var Logic = window.UndanganLogic;
  var baseConfig = JSON.parse(JSON.stringify(window.CONFIG || {}));
  var currentConfig = JSON.parse(JSON.stringify(baseConfig));
  var photoData = {}; // key -> dataURL sesudah dikecilkan, kosong = pakai path config
  var deletedPhotos = {}; // key -> true bila foto dikosongkan pengguna (transparan)
  var DRAFT_KEY = 'undangan:editor-draft';
  var draftTimer = null;
  var MAX_PHOTO_BYTES = 200 * 1024;
  var MAX_INPUT_BYTES = 15 * 1024 * 1024;

  function byId(id) { return document.getElementById(id); }
  function val(id) { var el = byId(id); return el ? el.value.trim() : ''; }
  function setVal(id, value) { var el = byId(id); if (el) el.value = value == null ? '' : value; }
  function setStatus(msg) { var el = byId('editorStatus'); if (el) el.textContent = msg || ''; }
  function setPublishStatus(msg) {
    setStatus(msg);
    if (byId('editorStatus')) byId('editorStatus').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  function syncPageBgControls() {
    var modeEl = byId('f-pageBgMode');
    var colorEl = byId('f-pageBgColor');
    var fieldset = byId('pageBgFieldset');
    if (!modeEl || !colorEl || !fieldset) return;
    var isImage = modeEl.value === 'image';
    fieldset.classList.toggle('mode-image', isImage);
    fieldset.classList.toggle('mode-color', !isImage);
    var hexEl = byId('pageBgHex');
    if (hexEl) hexEl.textContent = colorEl.value.toUpperCase();
    var opEl = byId('f-pageBgOpacity');
    var opLabel = byId('pageBgOpacityLabel');
    if (opEl && opLabel) opLabel.textContent = opEl.value + '%';
    var preview = byId('preview-page-bg');
    if (preview && opEl) preview.style.opacity = String(parseInt(opEl.value, 10) / 100);
  }
  function opacityVal(key) {
    var el = byId('opacity-' + key);
    if (!el) return 100;
    var v = parseInt(el.value, 10);
    return isNaN(v) ? 100 : Math.max(0, Math.min(100, v));
  }
  function setOpacity(key, pct) {
    var el = byId('opacity-' + key);
    var parsed = parseInt(pct, 10);
    var value = isNaN(parsed) ? 100 : Math.max(0, Math.min(100, parsed));
    if (el) el.value = String(value);
    var label = byId('opacitylabel-' + key);
    if (label) label.textContent = value + '%';
    var preview = byId('preview-' + key);
    if (preview) preview.style.opacity = String(value / 100);
    return value;
  }
  function bindOpacity(key) {
    var el = byId('opacity-' + key);
    if (el) el.addEventListener('input', function () { setOpacity(key, el.value); });
  }
  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }
  function tzMinutes() { return parseInt(byId('f-tzOffset').value, 10) || 420; }

  async function sha256Hex(text) {
    var buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map(function (b) {
      return b.toString(16).padStart(2, '0');
    }).join('');
  }

  function showEditor() {
    byId('loginView').hidden = true;
    byId('editorView').hidden = false;
  }

  function showLogin() {
    byId('editorView').hidden = true;
    byId('loginView').hidden = false;
  }

  /* ---------- Galeri: bangun 4 slot dari konfigurasi ---------- */
  function buildGalleryFields(gallery) {
    var wrap = byId('galleryFields');
    wrap.innerHTML = '';
    for (var i = 0; i < 4; i++) {
      (function (idx) {
        var item = (gallery && gallery[idx]) || { photo: '', caption: '' };
        var box = document.createElement('div');
        box.className = 'photo-row';
        box.innerHTML =
          '<img class="photo-thumb" id="preview-gallery' + idx + '" alt="Pratinjau galeri ' + (idx + 1) + '">' +
          '<div class="field-grid">' +
          '<label class="photo-picker" for="photo-gallery' + idx + '">' +
          '<span class="photo-picker-title" id="pickertitle-gallery' + idx + '">Pilih foto galeri ' + (idx + 1) + '</span>' +
          '<span class="photo-picker-name" id="filename-gallery' + idx + '">Foto bawaan template</span>' +
          '</label>' +
          '<input type="file" id="photo-gallery' + idx + '" accept="image/*" hidden>' +
          '<button type="button" class="btn-text-danger photo-clear-btn" id="btn-clear-gallery' + idx + '" aria-label="Hapus foto galeri ' + (idx + 1) + '" disabled>✕ Hapus foto</button>' +
          '<label>Keterangan (opsional)<input type="text" id="gallery-caption' + idx + '"></label>' +
          '</div>';
        wrap.appendChild(box);
        setVal('gallery-caption' + idx, item.caption || '');
        updatePhotoPreview('gallery' + idx, item.photo || '');
        byId('photo-gallery' + idx).addEventListener('change', function (ev) {
          handlePhoto('gallery' + idx, ev.target.files[0]);
        });
        byId('btn-clear-gallery' + idx).addEventListener('click', function () {
          clearPhoto('gallery' + idx, 'galeri ' + (idx + 1));
        });
      })(i);
    }
  }

  var BG_SLOTS = [
    { key: 'bg-hero', field: 'hero', label: 'Pembuka', fallback: '' },
    { key: 'bg-save', field: 'saveDate', label: 'Save the Date', fallback: '' },
    { key: 'bg-quote', field: 'quote', label: 'Kutipan', fallback: '' },
    { key: 'bg-akad', field: 'akad', label: 'Akad', fallback: '' },
    { key: 'bg-resepsi', field: 'resepsi', label: 'Resepsi', fallback: '' },
    { key: 'bg-countdown', field: 'countdown', label: 'Hitung Mundur', fallback: '' },
    { key: 'bg-rsvp', field: 'rsvp', label: 'RSVP', fallback: '' },
    { key: 'bg-gift', field: 'gift', label: 'Amplop Digital', fallback: '' },
    { key: 'bg-closing', field: 'closing', label: 'Penutup', fallback: '' },
  ];

  function buildBgFields(config) {
    var wrap = byId('bgFields');
    if (!wrap) return;
    wrap.innerHTML = '';
    var bgs = (config && config.backgrounds) || {};
    BG_SLOTS.forEach(function (slot) {
      var box = document.createElement('div');
      box.className = 'photo-slot-card';
      box.innerHTML =
        '<div class="photo-slot-head">' +
        '<span class="photo-slot-title">Foto latar ' + slot.label + '</span>' +
        '<span class="photo-slot-state" id="filename-' + slot.key + '">Foto bawaan template</span>' +
        '</div>' +
        '<div class="photo-row">' +
        '<img class="photo-thumb" id="preview-' + slot.key + '" alt="Pratinjau latar ' + slot.label + '">' +
        '<div class="field-grid photo-actions">' +
        '<label class="photo-picker" for="photo-' + slot.key + '">' +
        '<span class="photo-picker-title" id="pickertitle-' + slot.key + '">Pilih foto latar ' + slot.label + '</span>' +
        '</label>' +
        '<button type="button" class="btn-text-danger photo-clear-btn" id="btn-clear-' + slot.key + '" aria-label="Hapus foto latar ' + slot.label + '" disabled>✕ Hapus foto</button>' +
        '</div>' +
        '</div>' +
        '<label class="opacity-control">' +
        '<span class="opacity-head"><span>Opasitas foto latar ' + slot.label + '</span><span class="opacity-value" id="opacitylabel-' + slot.key + '">100%</span></span>' +
        '<input type="range" id="opacity-' + slot.key + '" min="0" max="100" step="1" value="100">' +
        '<span class="opacity-scale"><span>0% transparan</span><span>100% utuh</span></span>' +
        '</label>' +
        '<input type="file" id="photo-' + slot.key + '" accept="image/*" hidden>';
      wrap.appendChild(box);
      updatePhotoPreview(slot.key, bgs[slot.field] || slot.fallback);
      byId('photo-' + slot.key).addEventListener('change', function (ev) {
        handlePhoto(slot.key, ev.target.files[0]);
      });
      byId('btn-clear-' + slot.key).addEventListener('click', function () {
        clearPhoto(slot.key, 'latar ' + slot.label);
      });
      bindOpacity(slot.key);
      setOpacity(slot.key, config && config.backgroundOpacity ? config.backgroundOpacity[slot.field] : undefined);
    });
  }

  function updatePhotoPreview(key, fallbackPath) {
    var img = byId('preview-' + key);
    if (img) {
      if (photoData[key] || fallbackPath) {
        img.hidden = false;
        img.src = photoData[key] || fallbackPath;
      } else {
        img.removeAttribute('src');
        img.alt = '';
        img.hidden = true;
      }
    }
    var hasPhoto = !!(photoData[key] || fallbackPath);
    var clearBtn = byId('btn-clear-' + key);
    if (clearBtn) { clearBtn.hidden = !hasPhoto; clearBtn.disabled = !hasPhoto; }
    var opacityInput = byId('opacity-' + key);
    if (opacityInput) opacityInput.disabled = !hasPhoto;
    var fileName = byId('filename-' + key);
    if (fileName && !photoData[key]) {
      var pickerTitle = byId('pickertitle-' + key);
      if (deletedPhotos[key] || !fallbackPath) {
        fileName.textContent = 'Tidak ada foto (transparan)';
      } else {
        var isSavedPhoto = fallbackPath.indexOf('data:') === 0;
        fileName.textContent = isSavedPhoto ? 'Foto tersimpan (draf terakhir)' : 'Foto bawaan template';
        if (pickerTitle && isSavedPhoto) pickerTitle.textContent = pickerTitle.textContent.replace(/^Pilih/, 'Ganti');
      }
    }
  }

  function clearPhoto(key, label) {
    delete photoData[key];
    deletedPhotos[key] = true;
    var input = byId('photo-' + key);
    if (input) input.value = '';
    updatePhotoPreview(key, '');
    var pickerTitle = byId('pickertitle-' + key);
    if (pickerTitle) pickerTitle.textContent = 'Pilih foto ' + (label || key);
    scheduleSaveDraft();
    setStatus('Foto ' + (label || key) + ' dihapus. Latar sesi ini kini transparan dan menembus ke background halaman. Klik Terbitkan bila sudah selesai.');
  }

  function handlePhoto(key, file) {
    if (!file) return;
    if (file.size > MAX_INPUT_BYTES) {
      setStatus('Foto terlalu besar (maksimal 15MB). Pilih foto yang lebih kecil.');
      return;
    }
    downscaleImage(file).then(function (dataUrl) {
      delete deletedPhotos[key];
      photoData[key] = dataUrl;
      updatePhotoPreview(key, '');
      var fileNameEl = byId('filename-' + key);
      if (fileNameEl) fileNameEl.textContent = file.name;
      var pickerTitle = byId('pickertitle-' + key);
      if (pickerTitle) pickerTitle.textContent = pickerTitle.textContent.replace(/^Pilih/, 'Ganti');
      scheduleSaveDraft();
      setStatus('Foto dimuat dari berkas Anda. Klik Pratinjau untuk melihat, atau Terbitkan untuk mengunggah ke GitHub.');
    }).catch(function () {
      setStatus('Gagal membaca berkas gambar. Coba berkas JPG/PNG lain.');
    });
  }

  function jpegBytes(dataUrl) {
    var comma = dataUrl.indexOf(',');
    return Math.floor(((dataUrl.length - comma - 1) * 3) / 4);
  }

  function downscaleImage(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        function attempt(maxDim, quality) {
          var scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          var canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          var ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          var dataUrl = canvas.toDataURL('image/jpeg', quality);
          if (jpegBytes(dataUrl) <= MAX_PHOTO_BYTES || (quality <= 0.5 && maxDim <= 480)) {
            resolve(dataUrl);
          } else if (quality > 0.5) {
            attempt(maxDim, Math.round((quality - 0.08) * 100) / 100);
          } else {
            attempt(Math.round(maxDim * 0.8), quality);
          }
        }
        URL.revokeObjectURL(url);
        attempt(1000, 0.82);
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('gambar rusak')); };
      img.src = url;
    });
  }

  /* ---------- Isi formulir dari konfigurasi ---------- */
  var BULAN_ID = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

  function splitDateTime(iso, tz) {
    var local = Logic.toLocalInputValue(iso, tz);
    if (!local) return { date: '', time: '' };
    var parts = local.split('T');
    return { date: parts[0] || '', time: parts[1] || '' };
  }

  function setEventTimes(ev) {
    if (!ev) return;
    var tz = tzMinutes();
    var start = splitDateTime(ev.startISO, tz);
    var end = splitDateTime(ev.endISO, tz);
    var startDateEl = byId('event-' + ev.key + '-startdate');
    if (startDateEl) { startDateEl.dataset.iso = ev.startISO || ''; startDateEl.value = start.date; }
    setVal('event-' + ev.key + '-starttime', start.time);
    var endDateEl = byId('event-' + ev.key + '-enddate');
    if (endDateEl) { endDateEl.dataset.iso = ev.endISO || ''; endDateEl.value = end.date; }
    setVal('event-' + ev.key + '-endtime', end.time);
  }

  function updateEventSummary(key) {
    var el = byId('event-' + key + '-summary');
    if (!el) return;
    var date = val('event-' + key + '-startdate');
    var startTime = val('event-' + key + '-starttime');
    var endTime = val('event-' + key + '-endtime');
    if (!date || !startTime) { el.textContent = ''; return; }
    var p = date.split('-');
    var tzLabel = (byId('f-tzOffset').selectedOptions[0].textContent || '').split(' ')[0];
    var month = BULAN_ID[parseInt(p[1], 10) - 1] || '';
    // Bangun via DOM (bukan innerHTML): rentang waktu dibungkus span agar
    // tidak putus di tanda pisah, tetapi kalimat tetap boleh membungkus baris.
    el.textContent = '';
    el.appendChild(document.createTextNode(
      parseInt(p[2], 10) + ' ' + month + ' ' + p[0] + ', Pukul '
    ));
    var rangeSpan = document.createElement('span');
    rangeSpan.className = 'time-range';
    rangeSpan.textContent = startTime.replace(':', '.')
      + (endTime ? '–' + endTime.replace(':', '.') : '') + ' ' + tzLabel;
    el.appendChild(rangeSpan);
  }

  function populate(config) {
    currentConfig = clone(config);
    photoData = {};
    deletedPhotos = {};

    setVal('f-coupleNickNames', config.coupleNickNames);
    setVal('f-demoBadge', config.demoBadge);
    setVal('f-brandFooter', config.brandFooter);
    setVal('f-whatsappNumber', config.whatsappNumber);
    setVal('f-musicUrl', config.musicUrl);
    setVal('f-pageBgMode', config.pageBackgroundMode || 'color');
    setVal('f-pageBgColor', config.pageBackgroundColor || '#4e5b41');
    updatePhotoPreview('page-bg', config.pageBackgroundPhoto || '');
    setVal('f-pageBgOpacity', config.pageBackgroundOpacity != null ? config.pageBackgroundOpacity : 100);
    var photoOp = config.photoOpacity || {};
    setOpacity('cover', photoOp.cover);
    setOpacity('groom', photoOp.groom);
    setOpacity('bride', photoOp.bride);
    BG_SLOTS.forEach(function (slot) {
      setOpacity(slot.key, config.backgroundOpacity ? config.backgroundOpacity[slot.field] : undefined);
    });
    syncPageBgControls();

    updatePhotoPreview('cover', config.coverPhoto || '');
    var p = config.mempelaiPria || {};
    updatePhotoPreview('groom', p.photo || '');
    setVal('groom-nickName', p.nickName); setVal('groom-fullName', p.fullName);
    setVal('groom-parentsLine', p.parentsLine); setVal('groom-fatherName', p.fatherName);
    setVal('groom-motherName', p.motherName); setVal('groom-instagram', p.instagram);

    var b = config.mempelaiWanita || {};
    updatePhotoPreview('bride', b.photo || '');
    setVal('bride-nickName', b.nickName); setVal('bride-fullName', b.fullName);
    setVal('bride-parentsLine', b.parentsLine); setVal('bride-fatherName', b.fatherName);
    setVal('bride-motherName', b.motherName); setVal('bride-instagram', b.instagram);

    ['akad', 'resepsi'].forEach(function (key) {
      var ev = (config.events || []).find(function (e) { return e.key === key; });
      byId('event-' + key + '-enabled').checked = !!ev;
      setVal('event-' + key + '-title', ev ? ev.title : (key === 'akad' ? 'Akad' : 'Resepsi'));
      setVal('event-' + key + '-venue', ev && ev.venue);
      setVal('event-' + key + '-address', ev && ev.address);
      setVal('event-' + key + '-mapsUrl', ev && ev.mapsUrl);
      setEventTimes(ev || { key: key, startISO: '', endISO: '' });
      updateEventSummary(key);
    });

    buildGalleryFields(config.gallery || []);
    buildBgFields(config);

    [0, 1].forEach(function (i) {
      var gift = (config.gifts && config.gifts[i]) || {};
      setVal('gift' + i + '-bank', gift.bank);
      setVal('gift' + i + '-number', gift.number);
      setVal('gift' + i + '-name', gift.name);
    });
  }

  function refreshEventTimesFromDataset() {
    ['akad', 'resepsi'].forEach(function (key) {
      var startDateEl = byId('event-' + key + '-startdate');
      var endDateEl = byId('event-' + key + '-enddate');
      if (startDateEl && startDateEl.dataset.iso) {
        var s = splitDateTime(startDateEl.dataset.iso, tzMinutes());
        startDateEl.value = s.date; setVal('event-' + key + '-starttime', s.time);
      }
      if (endDateEl && endDateEl.dataset.iso) {
        var e = splitDateTime(endDateEl.dataset.iso, tzMinutes());
        endDateEl.value = e.date; setVal('event-' + key + '-endtime', e.time);
      }
      updateEventSummary(key);
    });
  }

  function eventIso(key, part) {
    var date = val('event-' + key + '-' + part + 'date');
    var time = val('event-' + key + '-' + part + 'time');
    return (date && time) ? Logic.fromLocalInputValue(date + 'T' + time, tzMinutes()) : '';
  }

  /* ---------- Kumpulkan konfigurasi dari formulir ---------- */
  function spouseFromForm(prefix, existing) {
    var out = clone(existing || {});
    out.nickName = val(prefix + '-nickName');
    out.fullName = val(prefix + '-fullName');
    out.parentsLine = val(prefix + '-parentsLine');
    out.fatherName = val(prefix + '-fatherName');
    out.motherName = val(prefix + '-motherName');
    out.instagram = val(prefix + '-instagram');
    return out;
  }

  function collectConfig() {
    var cfg = clone(currentConfig);
    cfg.coupleNickNames = val('f-coupleNickNames');
    cfg.demoBadge = val('f-demoBadge');
    cfg.brandFooter = val('f-brandFooter');
    cfg.whatsappNumber = Logic.sanitizePhone(val('f-whatsappNumber'));
    cfg.musicUrl = val('f-musicUrl');
    cfg.pageBackgroundMode = val('f-pageBgMode') === 'image' ? 'image' : 'color';
    cfg.pageBackgroundColor = val('f-pageBgColor') || '#4e5b41';
    cfg.pageBackgroundPhoto = deletedPhotos['page-bg'] ? '' : (photoData['page-bg'] || cfg.pageBackgroundPhoto || '');

    if (deletedPhotos.cover) cfg.coverPhoto = '';
    else if (photoData.cover) cfg.coverPhoto = photoData.cover;

    cfg.mempelaiPria = spouseFromForm('groom', cfg.mempelaiPria);
    if (deletedPhotos.groom) cfg.mempelaiPria.photo = '';
    else if (photoData.groom) cfg.mempelaiPria.photo = photoData.groom;
    cfg.mempelaiWanita = spouseFromForm('bride', cfg.mempelaiWanita);
    if (deletedPhotos.bride) cfg.mempelaiWanita.photo = '';
    else if (photoData.bride) cfg.mempelaiWanita.photo = photoData.bride;

    var tz = tzMinutes();
    cfg.events = [];
    ['akad', 'resepsi'].forEach(function (key) {
      if (!byId('event-' + key + '-enabled').checked) return;
      cfg.events.push({
        key: key,
        title: val('event-' + key + '-title'),
        startISO: eventIso(key, 'start'),
        endISO: eventIso(key, 'end'),
        venue: val('event-' + key + '-venue'),
        address: val('event-' + key + '-address'),
        mapsUrl: val('event-' + key + '-mapsUrl'),
      });
    });

    cfg.gallery = [];
    for (var i = 0; i < 4; i++) {
      var existing = (currentConfig.gallery && currentConfig.gallery[i]) || {};
      cfg.gallery.push({
        photo: deletedPhotos['gallery' + i] ? '' : (photoData['gallery' + i] || existing.photo || ''),
        caption: val('gallery-caption' + i),
      });
    }
    cfg.gallery = cfg.gallery.filter(function (g) { return g.photo; });

    cfg.backgrounds = {};
    BG_SLOTS.forEach(function (slot) {
      cfg.backgrounds[slot.field] = deletedPhotos[slot.key] ? ''
        : (photoData[slot.key]
        || (currentConfig.backgrounds && currentConfig.backgrounds[slot.field])
        || slot.fallback);
    });

    cfg.backgroundOpacity = {};
    BG_SLOTS.forEach(function (slot) {
      cfg.backgroundOpacity[slot.field] = opacityVal(slot.key);
    });
    cfg.photoOpacity = {
      cover: opacityVal('cover'),
      groom: opacityVal('groom'),
      bride: opacityVal('bride'),
    };
    var pageOp = parseInt(val('f-pageBgOpacity'), 10);
    cfg.pageBackgroundOpacity = isNaN(pageOp) ? 100 : Math.max(0, Math.min(100, pageOp));

    cfg.gifts = [0, 1].map(function (i) {
      return {
        bank: val('gift' + i + '-bank'),
        number: val('gift' + i + '-number'),
        name: val('gift' + i + '-name'),
      };
    }).filter(function (g) { return g.number; });
    return cfg;
  }

  function collectValidConfig() {
    var cfg = collectConfig();
    var errors = Logic.validateConfigForExport(cfg);
    if (errors.length) {
      setStatus('Belum bisa disimpan: ' + errors.join(' '));
      return null;
    }
    return cfg;
  }

  /* ---------- Draf editor: tersimpan otomatis di browser ini ---------- */
  function saveDraft(cfgToSave) {
    try {
      var cfg = cfgToSave || collectConfig();
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify({ savedAt: new Date().toISOString(), config: cfg }));
      return true;
    } catch (e) {
      setStatus('Draf tidak dapat disimpan di browser (penyimpanan penuh?). Foto terlalu besar: coba gambar yang lebih kecil.');
      return false;
    }
  }

  function scheduleSaveDraft() {
    if (draftTimer) window.clearTimeout(draftTimer);
    draftTimer = window.setTimeout(function () { saveDraft(); }, 300);
  }

  function clearDraft() {
    try { window.localStorage.removeItem(DRAFT_KEY); } catch (e) { /* abaikan */ }
  }

  function restoreDraft() {
    try {
      var raw = window.localStorage.getItem(DRAFT_KEY);
      if (!raw) return false;
      var data = JSON.parse(raw);
      if (!data || !data.config) return false;
      populate(Logic.mergeConfig(baseConfig, data.config));
      setStatus('Draf editan terakhir dipulihkan dari browser ini. Klik Terbitkan untuk mengunggah ke GitHub, atau Muat Ulang dari config.js untuk membuang draf.');
      return true;
    } catch (e) { return false; }
  }

  function download(filename, text, mime) {
    var blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }

  // ============================================================
  // FITUR: Terbitkan konfigurasi langsung ke GitHub Pages
  // ============================================================

  // Minta token GitHub user (disimpan di penyimpanan browser ini saja,
  // hanya dikirim ke api.github.com; hapus lewat Kelola data bila perlu)
  function promptGitHubToken() {
    var stored = localStorage.getItem('gh-token');
    if (stored && stored.trim()) return Promise.resolve(stored.trim());
    return new Promise(function (resolve) {
      var token = prompt('Masukkan Personal Access Token GitHub Anda (scope: repo).\nBuat di: https://github.com/settings/tokens/new');
      token = token ? token.trim() : '';
      if (!token) return resolve(null);
      localStorage.setItem('gh-token', token);
      resolve(token);
    });
  }

  // Terbitkan lewat Git Data API (ref -> blob -> tree -> commit -> ref),
  // sama seperti git push biasa dan tahan berkas besar berisi foto.
  // GitHub Pages menerbitkan ulang situs dari commit baru (±1 menit).
  async function deployToGitHub(cfg) {
    var token = await promptGitHubToken();
    if (!token) {
      setPublishStatus('Terbit dibatalkan: token GitHub tidak dimasukkan.');
      return false;
    }
    setPublishStatus('Sedang menerbitkan ke GitHub...');
    var encoded = btoa(unescape(encodeURIComponent(Logic.serializeConfig(cfg))));
    var apiBase = 'https://api.github.com/repos/dz-store1/undangan-web';
    var headers = { 'Authorization': 'Bearer ' + token, 'Accept': 'application/vnd.github+json' };
    function postJson(urlPath, body) {
      return fetch(apiBase + urlPath, {
        method: 'POST', headers: headers, body: JSON.stringify(body)
      });
    }
    try {
      var refRes = await fetch(apiBase + '/git/ref/heads/main', { headers: headers });
      if (refRes.status !== 200) {
        setPublishStatus('Gagal menerbitkan: token tidak valid atau tidak punya izin repo ini. Hapus token lama di Kelola data, lalu coba lagi.');
        return false;
      }
      var headSha = (await refRes.json()).object.sha;
      var headCommitRes = await fetch(apiBase + '/git/commits/' + headSha, { headers: headers });
      if (!headCommitRes.ok) throw new Error('commit');
      var baseTree = (await headCommitRes.json()).tree.sha;

      var blobRes = await postJson('/git/blobs', { content: encoded, encoding: 'base64' });
      if (!blobRes.ok) throw new Error('blob');
      var blobSha = (await blobRes.json()).sha;

      var treeRes = await postJson('/git/trees', {
        base_tree: baseTree,
        tree: [{ path: 'assets/js/config.js', mode: '100644', type: 'blob', sha: blobSha }]
      });
      if (!treeRes.ok) throw new Error('tree');
      var newTree = (await treeRes.json()).sha;

      var commitRes = await postJson('/git/commits', {
        message: 'feat: update config dari editor statis',
        tree: newTree,
        parents: [headSha]
      });
      if (!commitRes.ok) throw new Error('commit baru');
      var newCommit = (await commitRes.json()).sha;

      var patchRes = await fetch(apiBase + '/git/refs/heads/main', {
        method: 'PATCH', headers: headers, body: JSON.stringify({ sha: newCommit, force: false })
      });
      if (!patchRes.ok) throw new Error('ref');
    } catch (e) {
      setPublishStatus('Gagal menerbitkan ke GitHub: periksa koneksi internet dan token Anda, lalu coba Terbitkan lagi.');
      return false;
    }
    setPublishStatus('Berhasil diterbitkan! Situs live update dalam ±1 menit.');
    return true;
  }

  /* ---------- Pasang semua handler ---------- */
  function initEditor() {
    var photoClearLabels = {
      cover: 'cover',
      groom: 'mempelai pria',
      bride: 'mempelai wanita',
      'page-bg': 'background halaman',
    };
    ['cover', 'groom', 'bride', 'page-bg'].forEach(function (key) {
      byId('photo-' + key).addEventListener('change', function (ev) {
        handlePhoto(key, ev.target.files[0]);
      });
      var clearBtn = byId('btn-clear-' + key);
      if (clearBtn) {
        clearBtn.addEventListener('click', function () {
          clearPhoto(key, photoClearLabels[key] || key);
        });
      }
    });
    byId('f-tzOffset').addEventListener('change', refreshEventTimesFromDataset);
    byId('f-pageBgMode').addEventListener('change', syncPageBgControls);
    byId('f-pageBgColor').addEventListener('input', syncPageBgControls);
    byId('f-pageBgOpacity').addEventListener('input', syncPageBgControls);
    ['cover', 'groom', 'bride'].forEach(bindOpacity);
    byId('editorForm').addEventListener('input', scheduleSaveDraft);
    byId('editorForm').addEventListener('change', scheduleSaveDraft);
    ['akad', 'resepsi'].forEach(function (key) {
      ['startdate', 'starttime', 'enddate', 'endtime'].forEach(function (part) {
        byId('event-' + key + '-' + part).addEventListener('input', function () { updateEventSummary(key); });
      });
    });

    byId('btnPreview').addEventListener('click', function () {
      var cfg = collectValidConfig();
      if (!cfg) return;
      try { window.localStorage.removeItem('undangan:config-override'); } catch (e) { /* abaikan */ }
      if (!saveDraft(cfg)) {
        setStatus('Pratinjau gagal disimpan di peramban (penyimpanan penuh?). Kurangi jumlah atau ukuran foto latar yang diunggah, lalu coba lagi.');
        return;
      }
      var guest = val('previewGuest') || 'Tamu Contoh';
      byId('previewFrame').src = 'index.html?preview=1&to=' + encodeURIComponent(guest) + '&t=' + Date.now();
      byId('previewSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
      setStatus('Pratinjau diperbarui di bawah. Belum terbit: klik Terbitkan di bawah untuk langsung mengunggah ke GitHub.');
    });

    byId('btnPublish').addEventListener('click', function () {
      var cfg = collectValidConfig();
      if (!cfg) return;
      var btn = byId('btnPublish');
      btn.disabled = true;
      btn.textContent = 'Menerbitkan...';
      deployToGitHub(cfg).then(function (ok) {
        btn.disabled = false;
        btn.textContent = 'Terbitkan';
        if (ok) { baseConfig = clone(cfg); currentConfig = clone(cfg); saveDraft(cfg); }
      }, function () {
        btn.disabled = false;
        btn.textContent = 'Terbitkan';
      });
    });

    byId('btnDownloadManual').addEventListener('click', function () {
      var cfg = collectValidConfig();
      if (!cfg) return;
      download('config.js', Logic.serializeConfig(cfg));
      setStatus('config.js terunduh manual. Ganti berkas assets/js/config.js di repo, commit, lalu push untuk menerbitkan.');
    });

    byId('btnClearToken').addEventListener('click', function () {
      if (!window.confirm('Hapus token GitHub yang tersimpan di browser ini?')) return;
      window.localStorage.removeItem('gh-token');
      setStatus('Token GitHub dihapus dari browser ini. Lain kali klik Terbitkan, Anda akan diminta memasukkan token lagi.');
    });

    byId('btnDownloadJson').addEventListener('click', function () {
      var cfg = collectValidConfig();
      if (!cfg) return;
      download('undangan-config.json', JSON.stringify(cfg, null, 2), 'application/json');
      setStatus('Cadangan JSON terunduh. Impor berkas ini nanti untuk melanjutkan mengedit.');
    });

    byId('importJson').addEventListener('change', function (ev) {
      var file = ev.target.files[0];
      if (!file) return;
      file.text().then(function (text) {
        var imported = JSON.parse(text);
        populate(Logic.mergeConfig(baseConfig, imported));
        setStatus('JSON terimpor. Periksa formulir, lalu klik Pratinjau atau Terbitkan.');
      }).catch(function () {
        setStatus('Berkas JSON tidak valid.');
      });
      ev.target.value = '';
    });

    byId('btnReset').addEventListener('click', function () {
      clearDraft();
      populate(baseConfig);
      setStatus('Formulir dimuat ulang dari config.js situs ini. Draf tersimpan dibuang.');
    });

    byId('btnLogout').addEventListener('click', function () {
      if (!window.confirm('Keluar dari editor? Draf editan tetap tersimpan di browser ini dan dipulihkan setelah Anda masuk lagi.')) return;
      byId('loginPassword').value = '';
      showLogin();
    });

    byId('editorForm').addEventListener('submit', function (ev) { ev.preventDefault(); });

    if (!restoreDraft()) populate(baseConfig);
  }

  byId('loginForm').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var password = byId('loginPassword').value;
    sha256Hex(password).then(function (hex) {
      if (hex === PASSWORD_HASH) {
        byId('loginNote').textContent = '';
        showEditor();
        if (!byId('editorView').dataset.ready) {
          byId('editorView').dataset.ready = '1';
          initEditor();
        }
      } else {
        byId('loginNote').textContent = 'Kata sandi salah.';
      }
    });
  });

  // Selalu mulai dari form login pada setiap pemuatan halaman (termasuk
  // setelah refresh): status masuk tidak pernah disimpan di peramban.
  showLogin();
})();
