/*
 * Fungsi murni undangan digital.
 * Dipakai browser (window.UndanganLogic) dan test Node (module.exports).
 */
(function (global) {
  'use strict';

  function getGuestName(search) {
    var params = new URLSearchParams(search || '');
    var name = (params.get('to') || '').trim().replace(/\s+/g, ' ');
    return name ? name.slice(0, 80) : 'Nama Tamu';
  }

  function pickCountdownTarget(events, nowMs) {
    var upcoming = (events || [])
      .filter(function (e) { return e && e.startISO && Date.parse(e.startISO) > nowMs; })
      .sort(function (a, b) { return Date.parse(a.startISO) - Date.parse(b.startISO); });
    return upcoming.length ? upcoming[0] : null;
  }

  function countdownParts(targetMs, nowMs) {
    var diff = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
    return {
      days: Math.floor(diff / 86400),
      hours: Math.floor((diff % 86400) / 3600),
      minutes: Math.floor((diff % 3600) / 60),
      seconds: diff % 60,
    };
  }

  function buildWhatsappText(data) {
    var lines = [
      'Assalamu\'alaikum, saya ' + (data.guestName || 'Nama Tamu') + '.',
      'Konfirmasi kehadiran undangan ' + (data.coupleNames || '') + ': ' + (data.attendance || ''),
    ];
    if (data.message && data.message.trim()) lines.push('Ucapan: ' + data.message.trim());
    lines.push('Terima kasih.');
    return lines.join('\n');
  }

  function isPlainObject(v) { return v && typeof v === 'object' && !Array.isArray(v); }

  function mergeConfig(base, override) {
    var result = Array.isArray(base) ? base.slice() : Object.assign({}, base || {});
    if (!isPlainObject(override)) return override === undefined ? result : override;
    Object.keys(override).forEach(function (key) {
      var value = override[key];
      result[key] = isPlainObject(value) && isPlainObject(result[key])
        ? mergeConfig(result[key], value)
        : value;
    });
    return result;
  }

  function serializeConfig(config) {
    var header = [
      '/* Dibuat dari halaman Editor (editor.html).',
      ' * Ganti berkas assets/js/config.js di repo dengan isi berkas ini,',
      ' * lalu commit dan push untuk menerbitkan perubahan. */',
      '',
    ].join('\n');
    return header + 'window.CONFIG = ' + JSON.stringify(config, null, 2) + ';\n';
  }

  function sanitizePhone(value) {
    return String(value || '').replace(/\D/g, '');
  }

  function validateConfigForExport(config) {
    var errors = [];
    if (!config.coupleNickNames || !String(config.coupleNickNames).trim()) {
      errors.push('Nama pasangan wajib diisi.');
    }
    var events = (config.events || []).filter(function (e) { return e && e.startISO; });
    if (!events.length) errors.push('Minimal satu acara wajib diisi.');
    var phone = sanitizePhone(config.whatsappNumber);
    if (config.whatsappNumber && (phone.length < 9 || phone.length > 15)) {
      errors.push('Nomor WhatsApp harus 9-15 digit angka (format internasional, contoh 62812...).');
    }
    return errors;
  }

  function formatOffset(offsetMinutes) {
    var sign = offsetMinutes < 0 ? '-' : '+';
    var abs = Math.abs(offsetMinutes);
    var hh = String(Math.floor(abs / 60)).padStart(2, '0');
    var mm = String(abs % 60).padStart(2, '0');
    return sign + hh + ':' + mm;
  }

  function fromLocalInputValue(value, offsetMinutes) {
    if (!value) return '';
    var parts = String(value).split('T');
    var time = (parts[1] || '00:00').split(':');
    var hh = (time[0] || '00').padStart(2, '0');
    var mm = (time[1] || '00').padStart(2, '0');
    var ss = (time[2] || '00').padStart(2, '0');
    return parts[0] + 'T' + hh + ':' + mm + ':' + ss + formatOffset(offsetMinutes);
  }

  function toLocalInputValue(iso, offsetMinutes) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    var shifted = new Date(d.getTime() + offsetMinutes * 60000);
    function pad(n) { return String(n).padStart(2, '0'); }
    return shifted.getUTCFullYear() + '-' + pad(shifted.getUTCMonth() + 1) + '-' + pad(shifted.getUTCDate())
      + 'T' + pad(shifted.getUTCHours()) + ':' + pad(shifted.getUTCMinutes());
  }

  var api = {
    getGuestName, pickCountdownTarget, countdownParts, buildWhatsappText,
    mergeConfig, serializeConfig, sanitizePhone, validateConfigForExport,
    fromLocalInputValue, toLocalInputValue,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.UndanganLogic = api;
})(typeof window !== 'undefined' ? window : globalThis);
