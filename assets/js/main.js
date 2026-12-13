(function () {
  'use strict';

  var CONFIG = window.CONFIG || {};
  var Logic = window.UndanganLogic;

  // Pratinjau dari halaman Editor: gabungkan config hasil edit di browser ini
  // (hanya bila URL memuat ?preview=1, disimpan di localStorage peramban ini).
  try {
    if (new URLSearchParams(window.location.search).get('preview') === '1') {
      var overrideRaw = window.localStorage.getItem('undangan:config-override');
      if (overrideRaw) CONFIG = Logic.mergeConfig(CONFIG, JSON.parse(overrideRaw));
    }
  } catch (e) { /* abaikan override yang rusak, pakai config.js apa adanya */ }
  var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

  function byId(id) { return document.getElementById(id); }
  function setText(id, value) { var el = byId(id); if (el) el.textContent = value || ''; }
  function setImg(id, src, alt) {
    var el = byId(id);
    if (el && src) { el.src = src; if (alt) el.alt = alt; }
  }
  function formatDay(iso) {
    var d = new Date(iso);
    return HARI[d.getDay()] + ', ' + d.getDate() + ' ' + BULAN[d.getMonth()] + ' ' + d.getFullYear();
  }
  function formatTime(iso) {
    var d = new Date(iso);
    var hh = String(d.getHours()).padStart(2, '0');
    var mm = String(d.getMinutes()).padStart(2, '0');
    return 'Pukul ' + hh + '.' + mm + ' WIB';
  }
  function formatShortDate(iso) {
    var d = new Date(iso);
    return String(d.getDate()).padStart(2, '0') + ' . ' + String(d.getMonth() + 1).padStart(2, '0') + ' . ' + d.getFullYear();
  }
  function setInstagram(linkId, handle) {
    var el = byId(linkId);
    if (!el) return;
    var clean = (handle || '').trim().replace(/^@/, '');
    if (!clean) { el.hidden = true; return; }
    el.hidden = false;
    el.href = 'https://instagram.com/' + encodeURIComponent(clean);
    el.textContent = '@' + clean;
  }

  function renderSpouse(prefix, data) {
    if (!data) return;
    setText(prefix + 'Nick', data.nickName);
    setText(prefix + 'Full', data.fullName);
    setText(prefix + 'ParentsLine', data.parentsLine);
    var parentsEl = byId(prefix + 'Parents');
    if (parentsEl) {
      var parentLines = [];
      if (data.fatherName) parentLines.push(data.fatherName);
      if (data.motherName) parentLines.push('& ' + data.motherName);
      parentsEl.textContent = parentLines.join('\n');
    }
    setImg(prefix + 'Photo', data.photo, 'Foto ' + (data.fullName || 'mempelai'));
    setInstagram(prefix + 'Ig', data.instagram);
  }

  function renderEvent(ev) {
    if (!ev || !ev.startISO) return;
    var card = byId('event-' + ev.key);
    if (!card) return;
    card.hidden = false;
    setText('event-' + ev.key + '-title', ev.title || '');
    setText('event-' + ev.key + '-day', formatDay(ev.startISO));
    setText('event-' + ev.key + '-time', formatTime(ev.startISO) + (ev.endISO ? ' – selesai' : ''));
    setText('event-' + ev.key + '-venue', ev.venue);
    setText('event-' + ev.key + '-address', ev.address);
    var maps = byId('event-' + ev.key + '-maps');
    if (maps) {
      if (ev.mapsUrl) maps.href = ev.mapsUrl; else maps.hidden = true;
    }
  }

  function renderGallery(items) {
    var wrap = byId('galleryGrid');
    if (!wrap) return;
    if (!items || !items.length) {
      var section = byId('gallerySection');
      if (section) section.hidden = true;
      return;
    }
    (items || []).forEach(function (item, i) {
      var figure = document.createElement('figure');
      var img = document.createElement('img');
      img.src = item.photo;
      img.alt = item.caption || ('Foto galeri ' + (i + 1));
      img.loading = 'lazy';
      figure.appendChild(img);
      if (item.caption) {
        var cap = document.createElement('figcaption');
        cap.textContent = item.caption;
        figure.appendChild(cap);
      }
      wrap.appendChild(figure);
    });
  }

  function renderAll() {
    var guestName = Logic.getGuestName(window.location.search);
    setText('guestName', guestName);

    setText('coverNames', CONFIG.coupleNickNames);
    setText('heroNames', CONFIG.coupleNickNames);
    setText('closingNames', CONFIG.coupleNickNames);
    setImg('coverPhoto', CONFIG.coverPhoto, 'Foto cover ' + (CONFIG.coupleNickNames || ''));

    renderSpouse('groom', CONFIG.mempelaiPria);
    renderSpouse('bride', CONFIG.mempelaiWanita);
    (CONFIG.events || []).forEach(renderEvent);

    var firstEvent = (CONFIG.events || []).find(function (e) { return e.startISO; });
    if (firstEvent) {
      setText('heroDate', formatShortDate(firstEvent.startISO));
      setText('coverDate', formatDay(firstEvent.startISO));
    }

    var demoBadge = byId('demoBadge');
    if (demoBadge) {
      if (CONFIG.demoBadge) { demoBadge.textContent = CONFIG.demoBadge; demoBadge.hidden = false; }
      else { demoBadge.hidden = true; }
    }

    renderGallery(CONFIG.gallery);
    setText('brandFooter', CONFIG.brandFooter || '');

    var rsvpName = byId('rsvpName');
    if (rsvpName && guestName !== 'Nama Tamu') rsvpName.value = guestName;

    document.title = 'Undangan Pernikahan: ' + (CONFIG.coupleNickNames || '');
  }

  function startCountdown() {
    var events = CONFIG.events || [];
    function tick() {
      var target = Logic.pickCountdownTarget(events, Date.now());
      var parts = target
        ? Logic.countdownParts(Date.parse(target.startISO), Date.now())
        : { days: 0, hours: 0, minutes: 0, seconds: 0 };
      setText('countDays', String(parts.days).padStart(2, '0'));
      setText('countHours', String(parts.hours).padStart(2, '0'));
      setText('countMinutes', String(parts.minutes).padStart(2, '0'));
      setText('countSeconds', String(parts.seconds).padStart(2, '0'));
      if (target) setText('countTargetText', 'Menuju ' + (target.title || 'acara') + ': ' + formatDay(target.startISO));
    }
    tick();
    window.setInterval(tick, 1000);
  }

  function setupMusic() {
    var audio = byId('bgMusic');
    var toggle = byId('musicToggle');
    if (!audio || !toggle || !CONFIG.musicUrl) return;
    audio.src = CONFIG.musicUrl;
    toggle.classList.add('is-visible');
    toggle.addEventListener('click', function () {
      if (audio.paused) { audio.play().catch(function () {}); }
      else { audio.pause(); }
    });
    byId('openButton').addEventListener('click', function () { audio.play().catch(function () {}); });
  }

  function setupCover() {
    byId('openButton').addEventListener('click', function () {
      byId('cover').classList.add('is-open');
      window.scrollTo(0, 0);
      setTimeout(function () { byId('cover').style.display = 'none'; }, 750);
    });
  }

  function setupRsvp() {
    var form = byId('rsvpForm');
    if (!form) return;
    var note = byId('rsvpNote');
    if (!CONFIG.whatsappNumber) {
      byId('rsvpSection').hidden = true;
      return;
    }
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var digits = String(CONFIG.whatsappNumber).replace(/\D/g, '');
      var text = Logic.buildWhatsappText({
        guestName: byId('rsvpName').value.trim(),
        attendance: byId('rsvpAttendance').value,
        message: byId('rsvpMessage').value,
        coupleNames: CONFIG.coupleNickNames,
      });
      note.textContent = 'Membuka WhatsApp…';
      window.open('https://wa.me/' + digits + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
    });
  }

  renderAll();
  startCountdown();
  setupCover();
  setupMusic();
  setupRsvp();
})();
