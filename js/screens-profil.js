// Profil tabi va "Usta bo'lib ro'yxatdan o'tish" formasi
(function () {
  'use strict';
  var D = window.USTA_DATA;
  var tg = window.Telegram && window.Telegram.WebApp;
  var KEY = 'usta_royxat_qoralama'; // faqat shu qurilmada saqlanadi, serverga yuborilmaydi

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function say(msg) { msg = window.UstaI18n.t(msg); if (tg && tg.showAlert) tg.showAlert(msg); else alert(msg); }
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return null; } }

  // ---- Profil tabi ----
  function renderProfil(el) {
    el.onclick = null;
    el.className = 'screen profil';
    var user = tg && tg.initDataUnsafe && tg.initDataUnsafe.user;
    var name = user ? [user.first_name, user.last_name].filter(Boolean).join(' ') : '';
    var saved = load();
    var api = window.UstaAPI;
    var mine = api && api.mine();
    if (api && api.on && (api.state === 'idle' || api.state === 'loading')) {
      // usta ekanligini bilish uchun ro'yxat yuklanadi, keyin ekran qayta chiziladi
      api.ensure(function () { if (location.hash === '#/profil') renderProfil(el); });
    }
    el.innerHTML =
      '<div><h1>Profil</h1><p class="sub">' + (name ? esc(name) : 'Xush kelibsiz') + '</p></div>' +
      (mine ? '<section class="card promo"><b>Mening profilim</b><p>' + (mine.verified ? 'Tasdiqlangan' : 'Tekshirilmoqda') + '. Narxlaringiz va ish rasmlaringizni qo‘shing: mijozlar ko‘proq ishonadi.</p>' +
        '<button type="button" class="btn" id="edit">Narx va rasmlarni tahrirlash</button></section>' : '') +
      (mine ? '' : '<section class="card promo"><b>Siz ustamisiz?</b><p>Ro‘yxatdan o‘ting: mijozlar sizni topadi, narxlaringiz va ish rasmlaringizni ko‘radi.</p>' +
      '<button type="button" class="btn" id="go">' + (saved ? 'Arizani ko‘rish' : 'Usta bo‘lib ro‘yxatdan o‘tish') + '</button></section>') +
      '<section class="card promo"><b>Til</b><div class="langs" data-no-i18n="1" style="display:flex;gap:8px">' +
        ['uz', 'ru'].map(function (l) {
          return '<button type="button" class="chip' + (window.UstaI18n.lang() === l ? ' active' : '') + '" data-lang="' + l + '" style="flex:1">' + (l === 'uz' ? 'O‘zbekcha' : 'Русский') + '</button>';
        }).join('') + '</div></section>' +
      (saved ? '<p class="hint">' + (saved.sent ? 'Ariza yuborilgan. Ko‘rib chiqilmoqda.' : 'Ariza qoralamasi shu qurilmada saqlangan. Hali ko‘rib chiqishga yuborilmagan.') + '</p>' : '');
    var go = el.querySelector('#go'), ed = el.querySelector('#edit');
    if (go) go.addEventListener('click', function () { window.UstaApp.go('/royxat'); });
    if (ed) ed.addEventListener('click', function () { window.UstaApp.go('/profilim'); });
    el.querySelector('.langs').addEventListener('click', function (e) {
      var b = e.target.closest('[data-lang]');
      if (b) window.UstaI18n.setLang(b.getAttribute('data-lang'));
    });
  }

  // ---- Ro'yxatdan o'tish: qadamma-qadam (har ekranda bitta savol) ----
  var STEPS = ['name', 'trade', 'region', 'city', 'phone', 'years', 'review'];
  var YEARS = [['1 yildan kam', '0'], ['1–3 yil', '2'], ['3–5 yil', '4'], ['5–10 yil', '7'], ['10 yildan ko‘p', '12']];
  var CHECKBIG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"></path></svg>';

  function renderSignup(el) {
    el.onclick = null;
    el.className = 'screen flush form';
    var d = load() || {};
    var tu = tg && tg.initDataUnsafe && tg.initDataUnsafe.user;
    if (tu) {
      if (!d.name) d.name = [tu.first_name, tu.last_name].filter(Boolean).join(' ');
      if (!d.telegram && tu.username) d.telegram = '@' + tu.username;
    }
    var canContact = !!(tg && tg.requestContact && tg.isVersionAtLeast && tg.isVersionAtLeast('6.9'));
    var trades = D.categories.filter(function (c) { return c !== 'Hammasi'; });
    var step = 0;

    function save() { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
    function opts(list, cur, attr) {
      return '<div class="opts">' + list.map(function (x) {
        var v = Array.isArray(x) ? x[1] : x, t = Array.isArray(x) ? x[0] : x;
        return '<button type="button" class="opt' + (String(cur) === String(v) ? ' on' : '') + '" data-' + attr + '="' + esc(v) + '">' + esc(t) + '</button>';
      }).join('') + '</div>';
    }
    function frame(q, hint, body, btnLabel) {
      var n = STEPS.length;
      var dots = ''; for (var i = 0; i < n; i++) dots += '<i class="' + (i <= step ? 'on' : '') + '"></i>';
      el.innerHTML =
        '<div class="topbar"><button type="button" id="back" aria-label="Orqaga"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"></path></svg></button><span>Usta bo‘lib ro‘yxatdan o‘tish</span><em data-no-i18n="1">' + (step + 1) + ' / ' + n + '</em></div>' +
        '<div class="pbody wz"><div class="prog" aria-hidden="true">' + dots + '</div>' +
          '<h1 class="q">' + q + '</h1>' + (hint ? '<p class="hint big">' + hint + '</p>' : '') + body + '</div>' +
        (btnLabel ? '<div class="actions"><button type="button" class="btn big" id="next" style="flex:1">' + btnLabel + '</button></div>' : '');
      el.querySelector('#back').addEventListener('click', function () { if (step > 0) { step--; draw(); } else history.back(); });
    }
    function go(n) { step = n; draw(); }
    function bad(box, on) { var f = el.querySelector(box); if (f) f.classList.toggle('err', on); return on; }

    function draw() {
      var s = STEPS[step];
      if (s === 'name') {
        frame('Ismingiz nima?', 'Mijozlar sizni shu ism bilan ko‘radi.',
          '<label class="field" data-f="name"><input type="text" id="name" class="bigin" autocomplete="name" value="' + esc(d.name || '') + '"><small class="msg">Ismingizni yozing</small></label>', 'Davom etish');
        el.querySelector('#next').addEventListener('click', function () {
          var v = el.querySelector('#name').value.trim();
          if (bad('[data-f=name]', v.length < 3)) return;
          d.name = v; save(); go(step + 1);
        });
      } else if (s === 'trade') {
        frame('Qanday ish qilasiz?', 'Bittasini bosing.', opts(trades, d.trade, 'v'));
        el.querySelector('.opts').addEventListener('click', function (e) {
          var b = e.target.closest('[data-v]'); if (!b) return;
          d.trade = b.getAttribute('data-v'); save(); go(step + 1);
        });
      } else if (s === 'region') {
        frame('Qaysi viloyatda ishlaysiz?', 'Bittasini bosing.', opts(window.UstaPlaces.regions(), d.region, 'v'));
        el.querySelector('.opts').addEventListener('click', function (e) {
          var b = e.target.closest('[data-v]'); if (!b) return;
          var r = b.getAttribute('data-v');
          if (r !== d.region) d.city = ''; // viloyat o'zgarsa, tuman qayta tanlanadi
          d.region = r; save(); go(step + 1);
        });
      } else if (s === 'city') {
        frame('Qaysi tuman yoki shaharda ishlaysiz?', 'Bittasini bosing.', opts(window.UstaPlaces.list(d.region), d.city, 'v'));
        el.querySelector('.opts').addEventListener('click', function (e) {
          var b = e.target.closest('[data-v]'); if (!b) return;
          d.city = b.getAttribute('data-v'); save(); go(step + 1);
        });
      } else if (s === 'phone') {
        frame('Telefon raqamingiz', 'Mijozlar sizga shu raqamga qo‘ng‘iroq qiladi.',
          (canContact ? '<button type="button" class="btn big" id="getphone" style="flex:none">Raqamimni Telegramdan olish</button><p class="hint" style="text-align:center">yoki raqamni o‘zingiz yozing</p>' : '') +
          '<label class="field" data-f="phone"><input type="tel" id="phone" class="bigin" inputmode="tel" placeholder="+998 90 123 45 67" value="' + esc(d.phone || '') + '"><small class="msg">Raqamni to‘liq yozing</small></label>', 'Davom etish');
        var gp = el.querySelector('#getphone');
        if (gp) gp.addEventListener('click', function () {
          tg.requestContact(function (shared, res) {
            var c = res && res.responseUnsafe && res.responseUnsafe.contact;
            if (shared && c && c.phone_number) {
              var p = String(c.phone_number).replace(/[^\d+]/g, '');
              d.phone = p.charAt(0) === '+' ? p : '+' + p; save(); go(step + 1);
            } else if (!shared) {
              say('Raqam ulashilmadi. Uni qo‘lda kiritishingiz mumkin.');
            }
          });
        });
        el.querySelector('#next').addEventListener('click', function () {
          var v = el.querySelector('#phone').value.trim();
          if (bad('[data-f=phone]', v.replace(/\D/g, '').length < 9)) return;
          d.phone = v; save(); go(step + 1);
        });
      } else if (s === 'years') {
        frame('Necha yildan beri ishlaysiz?', 'Bittasini bosing.', opts(YEARS, d.years, 'v'));
        el.querySelector('.opts').addEventListener('click', function (e) {
          var b = e.target.closest('[data-v]'); if (!b) return;
          d.years = b.getAttribute('data-v'); save(); go(step + 1);
        });
      } else {
        var online = !!((window.USTA_CONFIG && window.USTA_CONFIG.apiUrl) && tg && tg.initData);
        var rows = [['Ism', d.name, 0, 1], ['Kasb', d.trade, 1], ['Hudud', [d.city, d.region].filter(Boolean).join(', '), 2], ['Telefon', d.phone, 4, 1], ['Tajriba', (YEARS.filter(function (y) { return y[1] === String(d.years); })[0] || [''])[0], 5]];
        frame('Tekshirib ko‘ring', 'Hammasi to‘g‘rimi? Kerak bo‘lsa o‘zgartiring.',
          '<div class="card rv">' + rows.map(function (r) {
            return '<div class="rvrow"><div><small>' + r[0] + '</small><b' + (r[3] ? ' data-no-i18n="1"' : '') + '>' + esc(r[1] || '—') + '</b></div><button type="button" class="linkbtn" data-edit="' + r[2] + '">O‘zgartirish</button></div>';
          }).join('') + '</div>', online ? 'Arizani yuborish' : 'Arizani saqlash');
        el.querySelector('.rv').addEventListener('click', function (e) {
          var b = e.target.closest('[data-edit]'); if (b) go(Number(b.getAttribute('data-edit')));
        });
        el.querySelector('#next').addEventListener('click', function () { submit(); });
      }
    }

    function done(text) {
      el.innerHTML = '<div class="pbody wz okscreen"><div class="bigok">' + CHECKBIG + '</div><h1 class="q" style="text-align:center">Ariza yuborildi!</h1>' +
        '<p class="hint big" style="text-align:center">' + text + '</p></div>' +
        '<div class="actions"><button type="button" class="btn big" id="home" style="flex:1">Bosh sahifaga</button></div>';
      el.querySelector('#home').addEventListener('click', function () { window.UstaApp.go('/'); });
    }

    function submit() {
      var x = { name: d.name || '', trade: d.trade || '', region: d.region || '', city: d.city || '', phone: d.phone || '', telegram: d.telegram || '', years: d.years || '', prices: d.prices || [] };
      save();
      var api = (window.USTA_CONFIG && window.USTA_CONFIG.apiUrl) || '';
      var initData = tg && tg.initData;
      if (!api || !initData) {
        say('Ariza shu qurilmada saqlandi. Ko‘rib chiqishga yuborish tez orada qo‘shiladi.');
        window.UstaApp.go('/profil');
        return;
      }
      var btn = el.querySelector('#next');
      var label = btn.textContent;
      btn.disabled = true;
      btn.textContent = 'Yuborilmoqda...';
      // Bepul server uxlab yotgan bo'lishi mumkin: uyg'onishi uchun 60 soniyagacha kutamiz.
      var ctrl = new AbortController();
      var timer = setTimeout(function () { ctrl.abort(); }, 60000);
      var ok = false;
      fetch(api + '/apply', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctrl.signal,
        body: JSON.stringify({ initData: initData, form: x })
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; });
      }).then(function (res) {
        if (res.body && res.body.ok) {
          ok = true; d.sent = true; save();
          if (window.UstaAPI) window.UstaAPI.t = 0; // ro'yxat keyingi ochilishda yangilansin
          done('Tez orada siz bilan Telegram yoki telefon orqali bog‘lanamiz.');
        } else if (res.status === 429) {
          say('Ariza yaqinda yuborilgan. Bir daqiqadan keyin qayta urinib ko‘ring.');
        } else {
          say('Yuborib bo‘lmadi. Birozdan keyin qayta urinib ko‘ring.');
        }
      }).catch(function () {
        say('Yuborib bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.');
      }).then(function () {
        clearTimeout(timer);
        if (!ok && el.contains(btn)) { btn.disabled = false; btn.textContent = label; }
      });
    }

    draw();
  }

  window.UstaScreens = window.UstaScreens || {};
  window.UstaScreens.profil = renderProfil;
  window.UstaScreens.signup = renderSignup;
})();
