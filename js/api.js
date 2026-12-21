// Server bilan aloqa: haqiqiy ustalar ro'yxati va baho berish.
// Telegram ichida (initData bor) va js/config.js da apiUrl bo'lsa, ustalar serverdan olinadi.
// Aks holda (oddiy brauzer) js/data.js dagi namunaviy ustalar ko'rsatiladi.
(function () {
  'use strict';
  var tg = window.Telegram && window.Telegram.WebApp;
  var cfg = window.USTA_CONFIG || {};
  var D = window.USTA_DATA;
  var A = { on: !!(cfg.apiUrl && tg && tg.initData), state: 'idle', t: 0 }; // state: idle | loading | ok | fail
  var waiters = [];

  function initials(name) {
    var p = String(name).trim().split(/\s+/);
    return ((p[0] || '').charAt(0) + (p[1] ? p[1].charAt(0) : '')).toUpperCase();
  }
  function fmtDate(s) { var p = String(s).split('-'); return p.length === 3 ? p[2] + '.' + p[1] + '.' + p[0] : ''; }

  function map(m) {
    return {
      id: m.id, name: m.name, initials: initials(m.name), trades: [m.trade], jobLabel: m.trade, city: m.city,
      region: m.city === 'Boshqa' ? '' : 'Xorazm',
      rating: m.review_count ? String(m.rating).replace('.', ',') : '', reviewCount: m.review_count, years: m.years,
      priceFrom: '', verified: m.status === 'verified', phone: m.phone, telegram: m.telegram, mine: !!m.mine,
      works: [], prices: [],
      reviews: (m.reviews || []).map(function (r) { return { author: r.author, stars: r.stars, when: fmtDate(r.date), text: r.text }; })
    };
  }

  // Ro'yxat yangi bo'lmasa (20 soniyadan eski) serverdan qayta oladi. done() tugagach chaqiriladi.
  A.ensure = function (done, force) {
    if (!A.on) return done();
    if (A.state === 'ok' && !force && Date.now() - A.t < 20000) return done();
    waiters.push(done);
    if (A.state === 'loading') return;
    A.state = 'loading';
    // Bepul server uxlab yotgan bo'lishi mumkin: uyg'onishi uchun 60 soniyagacha kutamiz.
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, 60000);
    fetch(cfg.apiUrl + '/masters', { headers: { 'X-Init-Data': tg.initData }, signal: ctrl.signal })
      .then(function (r) { if (r.status === 503) { A.on = false; } return r.json(); }) // 503: server hali bazaga ulanmagan, namunaviy ro'yxat
      .then(function (j) {
        if (!A.on) A.state = 'idle'; else if (j && j.ok) { D.masters = j.masters.map(map); A.state = 'ok'; A.t = Date.now(); } else A.state = 'fail';
      })
      .catch(function () { A.state = 'fail'; })
      .then(function () {
        clearTimeout(timer);
        var w = waiters; waiters = [];
        w.forEach(function (f) { f(); });
      });
  };

  // Baho yuborish. Natija: { status, body }
  A.review = function (id, stars, text) {
    return fetch(cfg.apiUrl + '/review', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ initData: tg.initData, master_id: id, stars: stars, text: text })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; });
    });
  };

  window.UstaAPI = A;
  A.ensure(function () {}); // ilova ochilishi bilan serverni uyg'otamiz va ro'yxatni oldindan olamiz
})();
