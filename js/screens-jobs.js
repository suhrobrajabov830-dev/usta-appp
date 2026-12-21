// "Ishchi kerak" e'lonlari: ro'yxat (#/elonlar) va e'lon berish (#/elon)
(function () {
  'use strict';
  var D = window.USTA_DATA;
  var tg = window.Telegram && window.Telegram.WebApp;
  var WHEN = ['Bugun', 'Ertaga', 'Shu hafta', 'Kelishamiz'];
  var QTY = [['1 kishi', '1'], ['2 kishi', '2'], ['3 kishi', '3'], ['4 kishi', '4'], ['5 kishi', '5'], ['10 va undan ko‘p', '10']];
  var STEPS = ['trade', 'qty', 'region', 'city', 'when', 'phone', 'note', 'review'];
  var CHECKBIG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"></path></svg>';
  var PIN = '<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function say(msg) { msg = window.UstaI18n.t(msg); if (tg && tg.showAlert) tg.showAlert(msg); else alert(msg); }
  function fmtDate(s) { var p = String(s).split('-'); return p.length === 3 ? p[2] + '.' + p[1] : ''; }

  // ---- E'lonlar ro'yxati ----
  function jobCard(j) {
    var where = [j.city, j.region].filter(Boolean).join(', ');
    return '<article class="card jcard" data-id="' + esc(j.id) + '">' +
      '<div class="jtop"><b><span>' + esc(j.qty) + ' ta</span> <span>' + esc(j.trade) + '</span></b><span class="jdate" data-no-i18n="1">' + esc(fmtDate(j.date)) + '</span></div>' +
      '<span class="jsub">' + esc(where) + (j.when ? ' · ' + esc(j.when) : '') + '</span>' +
      (j.note ? '<p class="jnote" data-no-i18n="1">' + esc(j.note) + '</p>' : '') +
      '<div class="jbtns">' +
        (j.mine
          ? '<button type="button" class="btn btn-outline" data-del="1">E‘lonni o‘chirish</button>'
          : '<button type="button" class="btn" data-call="' + esc(j.phone) + '">Qo‘ng‘iroq qilish</button>' +
            (j.telegram ? '<button type="button" class="btn btn-outline" data-tg="' + esc(j.telegram) + '">Telegramda yozish</button>' : '') +
            '<button type="button" class="linkbtn" data-rep="1">Shikoyat qilish</button>') +
      '</div></article>';
  }

  function renderJobs(el) {
    var api = window.UstaAPI;
    el.onclick = null;
    el.className = 'screen';
    el.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center"><button type="button" class="loc">' + PIN +
      '<span class="regtxt">' + esc(window.UstaRegion.label()) + '</span><svg class="arrow" viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"></path></svg></button>' +
      window.UstaI18n.switcher('light') + '</div>' +
      '<div class="seg"><button type="button" data-go="/ustalar">Ustalar</button><button type="button" class="on">Ishchi kerak</button><button type="button" data-go="/loyihalar">Loyihalar</button></div>' +
      '<h1>Ishchi kerak</h1>' +
      '<button type="button" class="btn big" data-go="/elon" style="flex:none">+ E‘lon berish</button>' +
      '<div id="jlist" style="display:flex;flex-direction:column;gap:12px"></div>';

    function draw() {
      var J = api.jobs, box = el.querySelector('#jlist');
      if (!box) return;
      if (!api.on) { box.innerHTML = '<p class="empty">E‘lonlar faqat Telegram ichida ko‘rinadi.</p>'; return; }
      if (J.state === 'fail') { box.innerHTML = '<p class="empty">E‘lonlarni yuklab bo‘lmadi. Internetni tekshiring.</p><button type="button" class="btn big" id="retry">Qayta urinish</button>'; return; }
      if (J.state !== 'ok') { box.innerHTML = '<p class="empty">Yuklanmoqda...</p>'; return; }
      var reg = window.UstaRegion.get();
      var list = J.list.filter(function (j) { return (!reg || j.region === reg) && (!window.UstaRegion.city() || j.city === window.UstaRegion.city()); });
      box.innerHTML = list.length ? list.map(jobCard).join('') : '<p class="empty">Hozircha e‘lonlar yo‘q</p>';
    }

    el.addEventListener('click', function (e) {
      var g = e.target.closest('[data-go]');
      if (g) return window.UstaApp.go(g.getAttribute('data-go'));
      if (e.target.closest('#retry')) { api.loadJobs(draw, true); return draw(); }
      var c = e.target.closest('[data-call]');
      if (c) { location.href = 'tel:' + c.getAttribute('data-call'); return; }
      var t = e.target.closest('[data-tg]');
      if (t) {
        var url = 'https://t.me/' + t.getAttribute('data-tg').replace(/^@/, '');
        if (tg && tg.openTelegramLink) tg.openTelegramLink(url); else window.open(url, '_blank');
        return;
      }
      var rp = e.target.closest('[data-rep]');
      if (rp) { api.report('job', rp.closest('.jcard').getAttribute('data-id')); return; }
      var d = e.target.closest('[data-del]');
      if (d) {
        var id = d.closest('.jcard').getAttribute('data-id');
        d.disabled = true;
        api.post('/job/delete', { id: id }).then(function () { api.loadJobs(draw, true); })
          .catch(function () { say('O‘chirib bo‘lmadi. Internetni tekshiring.'); d.disabled = false; });
      }
    });
    el.querySelector('.loc').addEventListener('click', function () {
      window.UstaRegion.pick(el, function () { el.querySelector('.regtxt').textContent = window.UstaRegion.label(); draw(); });
    });
    draw();
    api.loadJobs(function () { if (document.contains(el.querySelector('#jlist'))) draw(); });
  }

  // ---- E'lon berish (qadamma-qadam) ----
  function renderForm(el) {
    var api = window.UstaAPI;
    el.onclick = null;
    el.className = 'screen flush form';
    if (!api.on) { window.UstaApp.go('/elonlar'); return; }
    var mine = api.mine(), draft = null;
    try { draft = JSON.parse(localStorage.getItem('usta_royxat_qoralama')); } catch (e) {}
    var d = { phone: (mine && mine.phone) || (draft && draft.phone) || '', region: window.UstaRegion.get() || '' };
    var canContact = !!(tg && tg.requestContact && tg.isVersionAtLeast && tg.isVersionAtLeast('6.9'));
    var trades = D.categories.filter(function (c) { return c !== 'Hammasi'; });
    var step = 0;

    function opts(list, cur) {
      return '<div class="opts">' + list.map(function (x) {
        var v = Array.isArray(x) ? x[1] : x, t = Array.isArray(x) ? x[0] : x;
        return '<button type="button" class="opt' + (String(cur) === String(v) ? ' on' : '') + '" data-v="' + esc(v) + '">' + esc(t) + '</button>';
      }).join('') + '</div>';
    }
    function frame(q, hint, body, btn) {
      var n = STEPS.length, dots = ''; for (var i = 0; i < n; i++) dots += '<i class="' + (i <= step ? 'on' : '') + '"></i>';
      el.innerHTML =
        '<div class="topbar"><button type="button" id="back" aria-label="Orqaga"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"></path></svg></button><span>E‘lon berish</span><em data-no-i18n="1">' + (step + 1) + ' / ' + n + '</em></div>' +
        '<div class="pbody wz"><div class="prog" aria-hidden="true">' + dots + '</div><h1 class="q">' + q + '</h1>' + (hint ? '<p class="hint big">' + hint + '</p>' : '') + body + '</div>' +
        (btn ? '<div class="actions"><button type="button" class="btn big" id="next" style="flex:1">' + btn + '</button></div>' : '');
      el.querySelector('#back').addEventListener('click', function () { if (step > 0) { step--; draw(); } else history.back(); });
    }
    function go(n) { step = n; draw(); }
    function pick(list, cur, key, after) {
      var q = el.querySelector('.opts');
      q.addEventListener('click', function (e) {
        var b = e.target.closest('[data-v]'); if (!b) return;
        var v = b.getAttribute('data-v');
        if (key === 'region' && v !== d.region) d.city = '';
        d[key] = v; go(step + 1);
      });
    }

    function draw() {
      var s = STEPS[step];
      if (s === 'trade') { frame('Kim kerak?', 'Bittasini bosing.', opts(trades, d.trade)); pick(trades, d.trade, 'trade'); }
      else if (s === 'qty') { frame('Nechta odam kerak?', 'Bittasini bosing.', opts(QTY, d.qty)); pick(QTY, d.qty, 'qty'); }
      else if (s === 'region') { frame('Qaysi viloyatda?', 'Bittasini bosing.', opts(window.UstaPlaces.regions(), d.region)); pick(null, d.region, 'region'); }
      else if (s === 'city') { frame('Qaysi tuman yoki shaharda?', 'Bittasini bosing.', opts(window.UstaPlaces.list(d.region), d.city)); pick(null, d.city, 'city'); }
      else if (s === 'when') { frame('Qachon kerak?', 'Bittasini bosing.', opts(WHEN, d.when)); pick(WHEN, d.when, 'when'); }
      else if (s === 'phone') {
        frame('Telefon raqamingiz', 'Ishchilar sizga shu raqamga qo‘ng‘iroq qiladi.',
          (canContact ? '<button type="button" class="btn big" id="getphone" style="flex:none">Raqamimni Telegramdan olish</button><p class="hint" style="text-align:center">yoki raqamni o‘zingiz yozing</p>' : '') +
          '<label class="field" data-f="phone"><input type="tel" id="phone" class="bigin" inputmode="tel" placeholder="+998 90 123 45 67" value="' + esc(d.phone || '') + '"><small class="msg">Raqamni to‘liq yozing</small></label>', 'Davom etish');
        var gp = el.querySelector('#getphone');
        if (gp) gp.addEventListener('click', function () {
          tg.requestContact(function (shared, res) {
            var c = res && res.responseUnsafe && res.responseUnsafe.contact;
            if (shared && c && c.phone_number) { var p = String(c.phone_number).replace(/[^\d+]/g, ''); d.phone = p.charAt(0) === '+' ? p : '+' + p; go(step + 1); }
            else if (!shared) say('Raqam ulashilmadi. Uni qo‘lda kiritishingiz mumkin.');
          });
        });
        el.querySelector('#next').addEventListener('click', function () {
          var v = el.querySelector('#phone').value.trim();
          var bad = v.replace(/\D/g, '').length < 9;
          el.querySelector('[data-f=phone]').classList.toggle('err', bad);
          if (!bad) { d.phone = v; go(step + 1); }
        });
      } else if (s === 'note') {
        frame('Qisqacha izoh', 'Ixtiyoriy. Masalan: “Kafel ishiga yordamchi kerak”.',
          '<label class="field"><input type="text" id="note" class="bigin" maxlength="200" value="' + esc(d.note || '') + '" aria-label="Izoh"></label>', 'Davom etish');
        el.querySelector('#next').addEventListener('click', function () { d.note = el.querySelector('#note').value.trim(); go(step + 1); });
      } else {
        var rows = [['Kim kerak', d.trade, 0], ['Nechta', (QTY.filter(function (q) { return q[1] === d.qty; })[0] || [''])[0], 1],
          ['Hudud', [d.city, d.region].filter(Boolean).join(', '), 2], ['Qachon', d.when, 4], ['Telefon', d.phone, 5, 1], ['Izoh', d.note, 6, 1]];
        frame('Tekshirib ko‘ring', 'Hammasi to‘g‘rimi? Kerak bo‘lsa o‘zgartiring.',
          '<div class="card rv">' + rows.map(function (r) {
            return '<div class="rvrow"><div><small>' + r[0] + '</small><b' + (r[3] ? ' data-no-i18n="1"' : '') + '>' + esc(r[1] || '—') + '</b></div><button type="button" class="linkbtn" data-edit="' + r[2] + '">O‘zgartirish</button></div>';
          }).join('') + '</div>', 'E‘lonni joylash');
        el.querySelector('.rv').addEventListener('click', function (e) { var b = e.target.closest('[data-edit]'); if (b) go(Number(b.getAttribute('data-edit'))); });
        el.querySelector('#next').addEventListener('click', submit);
      }
    }

    function submit() {
      var btn = el.querySelector('#next'), label = btn.textContent, ok = false;
      btn.disabled = true; btn.textContent = 'Yuborilmoqda...';
      api.post('/job', { job: { trade: d.trade, qty: d.qty, region: d.region, city: d.city, when: d.when, note: d.note || '', phone: d.phone } }).then(function (res) {
        if (res.body && res.body.ok) {
          ok = true; api.jobs.t = 0;
          el.innerHTML = '<div class="pbody wz okscreen"><div class="bigok">' + CHECKBIG + '</div><h1 class="q" style="text-align:center">E‘lon joylandi!</h1>' +
            '<p class="hint big" style="text-align:center">Ishchilar sizga qo‘ng‘iroq qiladi yoki Telegramda yozadi.</p></div>' +
            '<div class="actions"><button type="button" class="btn big" id="home" style="flex:1">E‘lonlarga o‘tish</button></div>';
          el.querySelector('#home').addEventListener('click', function () { window.UstaApp.go('/elonlar'); });
        } else if (res.status === 429) say('Bir necha soniyadan keyin qayta urinib ko‘ring.');
        else if (res.status === 409) say('Sizda 5 ta e‘lon bor. Avval eskisini o‘chiring.');
        else say('Yuborib bo‘lmadi. Birozdan keyin qayta urinib ko‘ring.');
      }).catch(function () { say('Yuborib bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.'); })
        .then(function () { if (!ok && el.contains(btn)) { btn.disabled = false; btn.textContent = label; } });
    }
    draw();
  }

  window.UstaScreens = window.UstaScreens || {};
  window.UstaScreens.jobs = renderJobs;
  window.UstaScreens.jobForm = renderForm;
})();
