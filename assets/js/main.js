(function () {
  'use strict';

  var CONFIG = window.CONFIG || {};
  var Logic = window.UndanganLogic;

  // Pratinjau dari halaman Editor: gabungkan config hasil edit di browser ini
  // (hanya bila URL memuat ?preview=1, disimpan di localStorage peramban ini).
  try {
    if (new URLSearchParams(window.location.search).get('preview') === '1') {
      var overrideRaw = window.localStorage.getItem('undangan:config-override')
        || window.localStorage.getItem('undangan:editor-draft');
      if (overrideRaw) {
        var parsedOverride = JSON.parse(overrideRaw);
        CONFIG = Logic.mergeConfig(CONFIG, parsedOverride.config || parsedOverride);
      }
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
  function setSectionBg(id, src, opacityPct) {
    var el = byId(id);
    if (!el) return;
    el.hidden = !src;
    if (src) el.src = src;
    var pct = parseInt(opacityPct, 10);
    var fraction = isNaN(pct) ? 1 : Math.max(0, Math.min(100, pct)) / 100;
    el.style.opacity = String(fraction);
    var wrap = el.parentElement;
    var shade = wrap ? wrap.querySelector('.slide-shade, .cover-shade') : null;
    var effective = src ? fraction : 0;
    if (shade) shade.style.opacity = String(0.05 + effective * 0.95);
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
    return String(d.getDate()).padStart(2, '0') + ' . ' + String(d.getMonth() + 1).padStart(2, '0') + ' . ' + String(d.getFullYear()).slice(2);
  }
  function calendarUrl(ev) {
    var start = new Date(ev.startISO);
    var end = ev.endISO ? new Date(ev.endISO) : new Date(start.getTime() + 2 * 3600000);
    function stamp(d) { return d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'; }
    var location = [ev.venue, ev.address].filter(Boolean).join(', ');
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE'
      + '&text=' + encodeURIComponent('The Wedding of ' + (CONFIG.coupleNickNames || ''))
      + '&dates=' + stamp(start) + '/' + stamp(end)
      + '&location=' + encodeURIComponent(location);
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
    setSectionBg(prefix + 'Photo', data.photo || '', (CONFIG.photoOpacity || {})[prefix]);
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
    var calendar = byId('event-' + ev.key + '-calendar');
    if (calendar) {
      calendar.href = calendarUrl(ev);
      calendar.hidden = false;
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

  function renderMap() {
    var section = byId('mapSection');
    var firstEvent = (CONFIG.events || []).find(function (e) { return e.startISO; });
    if (!section || !firstEvent) { if (section) section.hidden = true; return; }
    var query = firstEvent.address || firstEvent.venue || '';
    // Alamat contoh template tidak bisa di-geocode Google; pakai landmark demo.
    var embedQuery = /contoh/i.test(query) ? 'Monumen Nasional Jakarta' : query;
    var embed = byId('mapEmbed');
    if (embed && query) {
      embed.src = 'https://www.google.com/maps?q=' + encodeURIComponent(embedQuery) + '&z=15&output=embed';
    } else if (section) {
      section.hidden = true;
      return;
    }
    setText('mapVenue', firstEvent.venue);
    setText('mapAddress', firstEvent.address);
    var link = byId('mapLink');
    if (link) link.href = firstEvent.mapsUrl || ('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query));
  }

  function copyTextFallback(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    try { document.execCommand('copy'); } catch (e) { /* abaikan */ }
    area.remove();
  }

  function renderGifts() {
    var section = byId('giftSection');
    var list = byId('giftList');
    if (!section || !list) return;
    var gifts = (CONFIG.gifts || []).filter(function (g) { return g && g.number && String(g.number).trim(); });
    if (!gifts.length) { section.hidden = true; return; }
    gifts.forEach(function (gift) {
      var block = document.createElement('div');
      block.className = 'gift-block';
      var bank = document.createElement('p');
      bank.className = 'gift-bank font-accent';
      bank.textContent = gift.bank || '';
      var number = document.createElement('p');
      number.className = 'gift-number';
      number.textContent = gift.number;
      var name = document.createElement('p');
      name.className = 'gift-name';
      name.textContent = gift.name || '';
      var copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'btn btn-light btn-sm';
      copyBtn.textContent = 'Salin Rekening';
      copyBtn.setAttribute('data-copy', String(gift.number));
      block.appendChild(bank);
      block.appendChild(number);
      block.appendChild(name);
      block.appendChild(copyBtn);
      list.appendChild(block);
    });
    list.addEventListener('click', function (ev) {
      var btn = ev.target.closest ? ev.target.closest('[data-copy]') : null;
      if (!btn) return;
      var num = btn.getAttribute('data-copy');
      function done() {
        btn.textContent = 'Tersalin';
        window.setTimeout(function () { btn.textContent = 'Salin Rekening'; }, 2000);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(num).then(done, function () { copyTextFallback(num); done(); });
      } else {
        copyTextFallback(num);
        done();
      }
    });
  }

  function renderPageBackground() {
    var mode = CONFIG.pageBackgroundMode === 'image' ? 'image' : 'color';
    var color = mode === 'image' ? '#000000' : (CONFIG.pageBackgroundColor || '#4e5b41');
    document.documentElement.style.setProperty('--page-bg', color);
    var img = byId('pageBgPhoto');
    if (img) {
      var pagePct = parseInt(CONFIG.pageBackgroundOpacity, 10);
      img.style.opacity = isNaN(pagePct) ? '1' : String(Math.max(0, Math.min(100, pagePct)) / 100);
      if (mode === 'image' && CONFIG.pageBackgroundPhoto) {
        img.src = CONFIG.pageBackgroundPhoto;
        img.hidden = false;
        document.body.classList.add('page-bg-image');
      } else {
        img.hidden = true;
        document.body.classList.remove('page-bg-image');
      }
    }
  }

  function renderAll() {
    renderPageBackground();
    var guestName = Logic.getGuestName(window.location.search);
    setText('guestName', guestName);

    setText('coverNames', CONFIG.coupleNickNames);
    setText('heroNames', CONFIG.coupleNickNames);
    setText('closingNames', CONFIG.coupleNickNames);
    setSectionBg('coverPhoto', CONFIG.coverPhoto || '', (CONFIG.photoOpacity || {}).cover);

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
    setText('galleryNames', CONFIG.coupleNickNames);
    renderMap();
    renderGifts();

    var backgrounds = CONFIG.backgrounds || {};
    var bgOpacity = CONFIG.backgroundOpacity || {};
    setSectionBg('heroBg', backgrounds.hero || '', bgOpacity.hero);
    setSectionBg('saveBg', backgrounds.saveDate || '', bgOpacity.saveDate);
    setSectionBg('quoteBg', backgrounds.quote || '', bgOpacity.quote);
    setSectionBg('akadBg', backgrounds.akad || '', bgOpacity.akad);
    setSectionBg('resepsiBg', backgrounds.resepsi || '', bgOpacity.resepsi);
    setSectionBg('countBg', backgrounds.countdown || '', bgOpacity.countdown);
    setSectionBg('rsvpBg', backgrounds.rsvp || '', bgOpacity.rsvp);
    setSectionBg('giftBg', backgrounds.gift || '', bgOpacity.gift);
    setSectionBg('closingBg', backgrounds.closing || '', bgOpacity.closing);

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
    document.documentElement.classList.add('is-locked');
    document.body.style.position = 'fixed';
    document.body.style.top = '0';
    document.body.style.left = '0';
    document.body.style.right = '0';
    document.body.style.width = '100%';
    byId('openButton').addEventListener('click', function () {
      document.documentElement.classList.remove('is-locked');
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.left = '';
      document.body.style.right = '';
      document.body.style.width = '';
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

  function setupReveal() {
    document.documentElement.classList.add('js');
    var items = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    items.forEach(function (el) { observer.observe(el); });
  }

  renderAll();
  startCountdown();
  setupCover();
  setupMusic();
  setupRsvp();
  setupReveal();
})();
