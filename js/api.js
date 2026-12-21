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

  // "60 000" kabi matnlardan eng arzon narxni topib "60 000 so'mdan" qiladi
  function priceFrom(prices) {
    var nums = (prices || []).map(function (p) { return parseInt(String(p.price).replace(/\D/g, ''), 10); })
      .filter(function (n) { return n > 0; });
    if (!nums.length) return '';
    return String(Math.min.apply(null, nums)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' so‘mdan';
  }

  function map(m) {
    var prices = Array.isArray(m.prices) ? m.prices : [];
    return {
      id: m.id, name: m.name, initials: initials(m.name), trades: [m.trade], jobLabel: m.trade, city: m.city,
      region: m.region || '',
      rating: m.review_count ? String(m.rating).replace('.', ',') : '', reviewCount: m.review_count, years: m.years,
      priceFrom: priceFrom(prices), verified: m.status === 'verified', phone: m.phone, telegram: m.telegram, mine: !!m.mine,
      works: (m.photos || []).map(function (p) { return { idx: p.idx, url: cfg.apiUrl + '/photo/' + m.id + '/' + p.idx + '?v=' + p.v }; }),
      prices: prices,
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

  // Shikoyat: sabab tanlanadi, egasiga botda boradi
  A.report = function (kind, id) {
    var T = window.UstaI18n ? window.UstaI18n.t : function (x) { return x; };
    var reasons = ['Soxta yoki yolg‘on', 'Yomon xizmat', 'Haqorat yoki spam', 'Boshqa'];
    function say(m) { if (tg.showAlert) tg.showAlert(T(m)); else alert(T(m)); }
    function send(reason) {
      A.post('/report', { kind: kind, id: id, reason: reason }).then(function (r) {
        if (r.body && r.body.ok) say('Rahmat! Shikoyatingiz yuborildi.');
        else if (r.status === 429) say('Bir necha soniyadan keyin qayta urinib ko‘ring.');
        else say('Yuborib bo‘lmadi. Keyinroq urinib ko‘ring.');
      }).catch(function () { say('Yuborib bo‘lmadi. Keyinroq urinib ko‘ring.'); });
    }
    if (tg.showPopup) {
      var btns = reasons.map(function (r, i) { return { id: String(i), type: 'default', text: T(r) }; });
      btns.push({ id: 'x', type: 'cancel' });
      tg.showPopup({ title: T('Shikoyat'), message: T('Nima bo‘ldi?'), buttons: btns }, function (id) {
        if (id && id !== 'x' && reasons[Number(id)]) send(reasons[Number(id)]);
      });
    } else send(reasons[3]);
  };

  // Umumiy POST. Natija: { status, body }
  A.post = function (path, body) {
    body.initData = tg.initData;
    return fetch(cfg.apiUrl + path, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; });
    });
  };

  // Mening usta profilim (agar ro'yxatdan o'tgan bo'lsa)
  A.mine = function () {
    if (!A.on || A.state !== 'ok') return null;
    return D.masters.filter(function (m) { return m.mine; })[0] || null;
  };

  // "Ishchi kerak" e'lonlari
  A.jobs = { list: [], state: 'idle', t: 0 };
  A.loadJobs = function (done, force) {
    var J = A.jobs;
    if (!A.on) return done();
    if (J.state === 'ok' && !force && Date.now() - J.t < 15000) return done();
    J.state = 'loading';
    fetch(cfg.apiUrl + '/jobs', { headers: { 'X-Init-Data': tg.initData } })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (j && j.ok) { J.list = j.jobs; J.state = 'ok'; J.t = Date.now(); } else J.state = 'fail'; })
      .catch(function () { J.state = 'fail'; })
      .then(done);
  };

  // Hamkor do'konlar (Smeta ekrani)
  A.stores = { list: [], state: 'idle', t: 0 };
  A.loadStores = function (done) {
    var S = A.stores;
    if (!A.on) return done();
    if (S.state === 'ok' && Date.now() - S.t < 60000) return done();
    S.state = 'loading';
    fetch(cfg.apiUrl + '/stores', { headers: { 'X-Init-Data': tg.initData } })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (j && j.ok) { S.list = j.stores; S.state = 'ok'; S.t = Date.now(); } else S.state = 'fail'; })
      .catch(function () { S.state = 'fail'; })
      .then(done);
  };

  // Loyihalar (uy loyihalari, chizmalar, dizayn)
  A.projects = { list: [], state: 'idle', t: 0 };
  A.loadProjects = function (done, force) {
    var P = A.projects;
    if (!A.on) return done();
    if (P.state === 'ok' && !force && Date.now() - P.t < 15000) return done();
    P.state = 'loading';
    fetch(cfg.apiUrl + '/projects', { headers: { 'X-Init-Data': tg.initData } })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (j && j.ok) {
          P.list = j.projects.map(function (x) {
            x.urls = x.photos.map(function (ph) { return cfg.apiUrl + '/pphoto/' + x.id + '/' + ph.idx + '?v=' + ph.v; });
            return x;
          });
          P.state = 'ok'; P.t = Date.now();
        } else P.state = 'fail';
      })
      .catch(function () { P.state = 'fail'; })
      .then(done);
  };

  window.UstaAPI = A;
  A.ensure(function () {}); // ilova ochilishi bilan serverni uyg'otamiz va ro'yxatni oldindan olamiz
})();
