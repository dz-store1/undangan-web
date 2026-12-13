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

  var api = { getGuestName, pickCountdownTarget, countdownParts, buildWhatsappText };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.UndanganLogic = api;
})(typeof window !== 'undefined' ? window : globalThis);
