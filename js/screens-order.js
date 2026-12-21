// Usta chaqirish: mijoz muammoni yozadi (rasm bilan), buyurtma mos ustalarning Telegramiga boradi (#/chaqirish)
(function () {
  'use strict';
  var D = window.USTA_DATA;
  var tg = window.Telegram && window.Telegram.WebApp;
  var WHEN = ['Bugun', 'Ertaga', 'Shu hafta', 'Kelishamiz'];
  var STEPS = ['trade', 'region', 'city', 'text', 'when', 'phone', 'review'];
  var CHECKBIG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"></path></svg>';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function say(msg) { msg = window.UstaI18n.t(msg); if (tg && tg.showAlert) tg.showAlert(msg); else alert(msg); }

  function render(el) {
    var api = window.UstaAPI;
    el.onclick = null;
    el.className = 'screen flush form';
    if (!api.on) { say('Buyurtma berish faqat Telegram ichida ishlaydi.'); window.UstaApp.go('/'); return; }
    var draft = null, mine = api.mine(), pre = window.UstaOrderDraft || {};
    window.UstaOrderDraft = null;
    try { draft = JSON.parse(localStorage.getItem('usta_royxat_qoralama')); } catch (e) {}
    var d = { trade: pre.trade || '', text: pre.text || '', pics: [], when: '',
              phone: (mine && mine.phone) || (draft && draft.phone) || '', region: window.UstaRegion.get() || 'Xorazm', city: window.UstaRegion.city() || '' };
    var canContact = !!(tg && tg.requestContact && tg.isVersionAtLeast && tg.isVersionAtLeast('6.9'));
    var trades = D.categories.filter(function (c) { return c !== 'Hammasi'; });
    var step = 0;

    function opts(list, cur) {
      return '<div class="opts">' + list.map(function (x) {
        return '<button type="button" class="opt' + (String(cur) === String(x) ? ' on' : '') + '" data-v="' + esc(x) + '">' + esc(x) + '</button>';
      }).join('') + '</div>';
    }
    function frame(q, hint, body, btn) {
      var n = STEPS.length, dots = ''; for (var i = 0; i < n; i++) dots += '<i class="' + (i <= step ? 'on' : '') + '"></i>';
      el.innerHTML =
        '<div class="topbar"><button type="button" id="back" aria-label="Orqaga"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"></path></svg></button><span>Usta chaqirish</span><em data-no-i18n="1">' + (step + 1) + ' / ' + n + '</em></div>' +
        '<div class="pbody wz"><div class="prog" aria-hidden="true">' + dots + '</div><h1 class="q">' + q + '</h1>' + (hint ? '<p class="hint big">' + hint + '</p>' : '') + body + '</div>' +
        (btn ? '<div class="actions"><button type="button" class="btn big" id="next" style="flex:1">' + btn + '</button></div>' : '');
      el.querySelector('#back').addEventListener('click', function () { if (step > 0) { step--; draw(); } else history.back(); });
    }
    function go(n) { step = n; draw(); }
    function pick(key) {
      el.querySelector('.opts').addEventListener('click', function (e) {
        var b = e.target.closest('[data-v]'); if (!b) return;
        var v = b.getAttribute('data-v');
        if (key === 'region' && v !== d.region) d.city = '';
        d[key] = v; go(step + 1);
      });
    }
    function slots() {
      var h = '';
      for (var i = 0; i < 3; i++) {
        h += d.pics[i] ? '<div class="slot"><img src="' + d.pics[i] + '" alt="Rasm"><button type="button" class="pdel2" data-rm="' + i + '" aria-label="O‘chirish">×</button></div>'
                       : '<button type="button" class="slot add" data-add="1"><span>+</span>Rasm</button>';
      }
      return h;
    }

    function draw() {
      var s = STEPS[step];
      if (s === 'trade') { frame('Qaysi usta kerak?', 'Bittasini bosing.', opts(trades, d.trade)); pick('trade'); }
      else if (s === 'region') { frame('Qaysi viloyatda?', 'Bittasini bosing.', opts(window.UstaPlaces.regions(), d.region)); pick('region'); }
      else if (s === 'city') { frame('Qaysi tuman yoki shaharda?', 'Bittasini bosing.', opts(window.UstaPlaces.list(d.region), d.city)); pick('city'); }
      else if (s === 'text') {
        frame('Nima bo‘ldi?', 'Muammoni qisqa yozing. Rasm ustaga tushunishga yordam beradi.',
          '<label class="field"><textarea id="text" class="bigin" maxlength="500" rows="4" aria-label="Muammo" placeholder="Masalan: oshxonada kran oqyapti" style="height:auto;padding:12px">' + esc(d.text) + '</textarea></label>' +
          '<div class="works" id="slots" style="margin-top:12px">' + slots() + '</div><input type="file" id="file" accept="image/*" multiple hidden>', 'Davom etish');
        var grid = el.querySelector('#slots'), file = el.querySelector('#file'), ta = el.querySelector('#text');
        ta.addEventListener('input', function () { d.text = ta.value; });
        grid.addEventListener('click', function (e) {
          var r = e.target.closest('[data-rm]');
          if (r) { d.pics.splice(Number(r.getAttribute('data-rm')), 1); grid.innerHTML = slots(); return; }
          if (e.target.closest('[data-add]')) { file.value = ''; file.click(); }
        });
        file.addEventListener('change', function () {
          var list = Array.prototype.slice.call(file.files || []).slice(0, 3 - d.pics.length);
          (function next() {
            var f = list.shift(); if (!f) { grid.innerHTML = slots(); return; }
            window.UstaCompress(f, function (x) { if (x) d.pics.push(x); else say('Rasmni o‘qib bo‘lmadi. Boshqa rasm tanlang.'); next(); });
          })();
        });
        el.querySelector('#next').addEventListener('click', function () {
          d.text = ta.value.trim();
          if (!d.text) return say('Muammoni qisqacha yozing.');
          go(step + 1);
        });
      }
      else if (s === 'when') { frame('Qachon kerak?', 'Bittasini bosing.', opts(WHEN, d.when)); pick('when'); }
      else if (s === 'phone') {
        frame('Telefon raqamingiz', 'Usta qabul qilgach, sizga shu raqamga qo‘ng‘iroq qiladi.',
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
      } else {
        var rows = [['Usta', d.trade, 0], ['Hudud', [d.city, d.region].filter(Boolean).join(', '), 1], ['Muammo', d.text, 3, 1],
          ['Rasm', d.pics.length ? d.pics.length + ' ta' : '', 3], ['Qachon', d.when, 4], ['Telefon', d.phone, 5, 1]];
        frame('Tekshirib ko‘ring', 'Hammasi to‘g‘rimi? Kerak bo‘lsa o‘zgartiring.',
          '<div class="card rv">' + rows.map(function (r) {
            return '<div class="rvrow"><div><small>' + r[0] + '</small><b' + (r[3] ? ' data-no-i18n="1"' : '') + '>' + esc(r[1] || '—') + '</b></div><button type="button" class="linkbtn" data-edit="' + r[2] + '">O‘zgartirish</button></div>';
          }).join('') + '</div>', 'Ustalarga yuborish');
        el.querySelector('.rv').addEventListener('click', function (e) { var b = e.target.closest('[data-edit]'); if (b) go(Number(b.getAttribute('data-edit'))); });
        el.querySelector('#next').addEventListener('click', submit);
      }
    }

    function done(n) {
      el.innerHTML = '<div class="pbody wz okscreen"><div class="bigok">' + CHECKBIG + '</div><h1 class="q" style="text-align:center">Buyurtma yuborildi!</h1>' +
        '<p class="hint big" style="text-align:center">' + (n ? 'Buyurtma ' + n + ' ta ustaga yuborildi. Qabul qilgan usta sizga Telegramda xabar yozadi va qo‘ng‘iroq qiladi.' :
          'Hozircha bu hududda mos usta topilmadi. Buyurtmangiz saqlandi, tez orada siz bilan bog‘lanamiz.') + '</p></div>' +
        '<div class="actions"><button type="button" class="btn big" id="home" style="flex:1">Bosh sahifaga</button></div>';
      el.querySelector('#home').addEventListener('click', function () { window.UstaApp.go('/'); });
    }

    function submit() {
      var btn = el.querySelector('#next'), label = btn.textContent, ok = false;
      btn.disabled = true; btn.textContent = 'Yuborilmoqda...';
      api.post('/order', { order: { trade: d.trade, region: d.region, city: d.city, text: d.text, when: d.when, phone: d.phone } }).then(function (res) {
        if (res.status === 429) { say('Bir necha soniyadan keyin qayta urinib ko‘ring.'); throw 0; }
        if (!(res.body && res.body.ok && res.body.id)) { say('Yuborib bo‘lmadi. Birozdan keyin qayta urinib ko‘ring.'); throw 0; }
        var id = res.body.id, i = 0;
        return (function up() {
          if (i >= d.pics.length) return api.post('/order/send', { id: id });
          var idx = i++;
          return api.post('/order/photo', { id: id, idx: idx, data: d.pics[idx] }).then(up);
        })();
      }).then(function (r) {
        ok = true; done(r && r.body && r.body.sent || 0);
      }).catch(function (e) {
        if (e !== 0) say('Yuborib bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.');
      }).then(function () { if (!ok && el.contains(btn)) { btn.disabled = false; btn.textContent = label; } });
    }
    draw();
  }

  window.UstaScreens = window.UstaScreens || {};
  window.UstaScreens.order = render;
})();
