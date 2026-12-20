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
    el.innerHTML =
      '<div><h1>Profil</h1><p class="sub">' + (name ? esc(name) : 'Xush kelibsiz') + '</p></div>' +
      '<section class="card promo"><b>Siz ustamisiz?</b><p>Ro‘yxatdan o‘ting: mijozlar sizni topadi, narxlaringiz va ish rasmlaringizni ko‘radi.</p>' +
      '<button type="button" class="btn" id="go">' + (saved ? 'Arizani ko‘rish' : 'Usta bo‘lib ro‘yxatdan o‘tish') + '</button></section>' +
      '<section class="card promo"><b>Til</b><div class="langs" data-no-i18n="1" style="display:flex;gap:8px">' +
        ['uz', 'ru'].map(function (l) {
          return '<button type="button" class="chip' + (window.UstaI18n.lang() === l ? ' active' : '') + '" data-lang="' + l + '" style="flex:1">' + (l === 'uz' ? 'O‘zbekcha' : 'Русский') + '</button>';
        }).join('') + '</div></section>' +
      (saved ? '<p class="hint">' + (saved.sent ? 'Ariza yuborilgan. Ko‘rib chiqilmoqda.' : 'Ariza qoralamasi shu qurilmada saqlangan. Hali ko‘rib chiqishga yuborilmagan.') + '</p>' : '');
    el.querySelector('#go').addEventListener('click', function () { window.UstaApp.go('/royxat'); });
    el.querySelector('.langs').addEventListener('click', function (e) {
      var b = e.target.closest('[data-lang]');
      if (b) window.UstaI18n.setLang(b.getAttribute('data-lang'));
    });
  }

  // ---- Forma ----
  function field(id, label, input, msg) {
    return '<label class="field" data-f="' + id + '"><span>' + label + '</span>' + input + '<small class="msg">' + msg + '</small></label>';
  }

  function renderSignup(el) {
    el.onclick = null;
    el.className = 'screen flush form';
    var d = load() || { prices: [{}, {}, {}] };
    // Telegram akkauntidan ism va @username ni avtomatik olamiz (bo'sh bo'lsa)
    var tu = tg && tg.initDataUnsafe && tg.initDataUnsafe.user;
    if (tu) {
      if (!d.name) d.name = [tu.first_name, tu.last_name].filter(Boolean).join(' ');
      if (!d.telegram && tu.username) d.telegram = '@' + tu.username;
    }
    var canContact = !!(tg && tg.requestContact && tg.isVersionAtLeast && tg.isVersionAtLeast('6.9'));
    var trades = D.categories.filter(function (c) { return c !== 'Hammasi'; });
    var opt = function (list, cur, ph) {
      return '<option value="">' + ph + '</option>' + list.map(function (x) {
        return '<option value="' + esc(x) + '"' + (x === cur ? ' selected' : '') + '>' + esc(x) + '</option>';
      }).join('');
    };
    var prices = [0, 1, 2].map(function (i) {
      var p = (d.prices && d.prices[i]) || {};
      return '<div class="pricerow"><input type="text" data-pn="' + i + '" placeholder="Ish nomi" value="' + esc(p.name || '') + '" aria-label="' + (i + 1) + '-ish nomi" style="height:48px;border:1px solid var(--input-border);border-radius:12px;padding:0 14px;font-size:16px;font-family:inherit">' +
        '<input type="text" inputmode="numeric" data-pp="' + i + '" placeholder="Narxi, so‘m" value="' + esc(p.price || '') + '" aria-label="' + (i + 1) + '-ish narxi" style="height:48px;border:1px solid var(--input-border);border-radius:12px;padding:0 14px;font-size:16px;font-family:inherit"></div>';
    }).join('');

    el.innerHTML =
      '<div class="topbar"><button type="button" id="back" aria-label="Orqaga"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"></path></svg></button><span>Usta bo‘lib ro‘yxatdan o‘tish</span></div>' +
      '<div class="pbody">' +
        '<p class="hint">Ma’lumotlaringizni to‘g‘ri kiriting. Ariza tekshirilgandan keyin profilingizda “Tasdiqlangan” belgisi chiqadi.</p>' +
        field('name', 'Ism va familiya', '<input type="text" id="name" autocomplete="name" value="' + esc(d.name || '') + '">', 'Ismingizni kiriting') +
        '<div class="row2">' +
          field('trade', 'Kasbi', '<select id="trade">' + opt(trades, d.trade, 'Tanlang') + '</select>', 'Kasbni tanlang') +
          field('city', 'Shahar', '<select id="city">' + opt(D.cities, d.city, 'Tanlang') + '</select>', 'Shaharni tanlang') +
        '</div>' +
        field('phone', 'Telefon raqami', '<input type="tel" id="phone" inputmode="tel" placeholder="+998 90 123 45 67" value="' + esc(d.phone || '') + '">', 'Telefonni to‘liq kiriting') +
        (canContact ? '<button type="button" class="btn btn-outline" id="getphone" style="flex:none;height:44px;font-size:14px;border-width:1.5px;margin-top:-6px">Raqamni Telegramdan olish</button>' : '') +
        field('telegram', 'Telegram nomi', '<input type="text" id="telegram" placeholder="@nomingiz" value="' + esc(d.telegram || '') + '">', 'Masalan: @nomingiz') +
        field('years', 'Necha yillik tajriba', '<input type="text" inputmode="numeric" id="years" value="' + esc(d.years || '') + '">', 'Raqam kiriting (0-60)') +
        '<div class="field"><span>Narxlar (ixtiyoriy)</span>' + prices + '</div>' +
        '<p class="hint">Ish rasmlarini keyingi qadamda yuborasiz. Faqat o‘zingiz bajargan ishlarning haqiqiy rasmlarini yuklang.</p>' +
      '</div>' +
      '<div class="actions"><button type="button" class="btn" id="submit" style="flex:1">' + (((window.USTA_CONFIG && window.USTA_CONFIG.apiUrl) && tg && tg.initData) ? 'Arizani yuborish' : 'Arizani saqlash') + '</button></div>';

    var v = function (id) { return (el.querySelector('#' + id).value || '').trim(); };
    function collect() {
      var pr = [0, 1, 2].map(function (i) {
        return { name: el.querySelector('[data-pn="' + i + '"]').value.trim(), price: el.querySelector('[data-pp="' + i + '"]').value.trim() };
      }).filter(function (p) { return p.name || p.price; });
      return { name: v('name'), trade: v('trade'), city: v('city'), phone: v('phone'), telegram: v('telegram'), years: v('years'), prices: pr };
    }
    function mark(id, bad) { el.querySelector('[data-f="' + id + '"]').classList.toggle('err', bad); return bad; }

    el.querySelector('#back').addEventListener('click', function () { history.back(); });
    var gp = el.querySelector('#getphone');
    if (gp) gp.addEventListener('click', function () {
      // Telegram foydalanuvchidan raqamini ulashishga ruxsat so'raydi
      tg.requestContact(function (shared, res) {
        var c = res && res.responseUnsafe && res.responseUnsafe.contact;
        if (shared && c && c.phone_number) {
          var p = String(c.phone_number).replace(/[^\d+]/g, '');
          el.querySelector('#phone').value = p.charAt(0) === '+' ? p : '+' + p;
          mark('phone', false);
        } else if (!shared) {
          say('Raqam ulashilmadi. Uni qo‘lda kiritishingiz mumkin.');
        }
      });
    });
    el.querySelector('#submit').addEventListener('click', function () {
      var x = collect();
      var digits = x.phone.replace(/\D/g, '');
      var yearsOk = x.years === '' || (/^\d{1,2}$/.test(x.years) && Number(x.years) <= 60);
      var bad = [
        mark('name', x.name.length < 3),
        mark('trade', !x.trade),
        mark('city', !x.city),
        mark('phone', digits.length < 9),
        mark('telegram', x.telegram !== '' && !/^@?[A-Za-z0-9_]{5,32}$/.test(x.telegram)),
        mark('years', !yearsOk)
      ].some(Boolean);
      if (bad) { var first = el.querySelector('.field.err'); if (first) first.scrollIntoView({ block: 'center' }); return; }
      try { localStorage.setItem(KEY, JSON.stringify(x)); } catch (e) {}
      var api = (window.USTA_CONFIG && window.USTA_CONFIG.apiUrl) || '';
      var initData = tg && tg.initData;
      if (!api || !initData) {
        // Server ulanmagan yoki Telegram dan tashqarida ochilgan: faqat qurilmada saqlanadi.
        say('Ariza shu qurilmada saqlandi. Ko‘rib chiqishga yuborish tez orada qo‘shiladi.');
        window.UstaApp.go('/profil');
        return;
      }
      var btn = el.querySelector('#submit');
      var label = btn.textContent;
      btn.disabled = true;
      btn.textContent = 'Yuborilmoqda...';
      // Bepul server uxlab yotgan bo'lishi mumkin: uyg'onishi uchun 60 soniyagacha kutamiz.
      var ctrl = new AbortController();
      var timer = setTimeout(function () { ctrl.abort(); }, 60000);
      fetch(api + '/apply', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctrl.signal,
        body: JSON.stringify({ initData: initData, form: x })
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; });
      }).then(function (res) {
        if (res.body && res.body.ok) {
          x.sent = true;
          try { localStorage.setItem(KEY, JSON.stringify(x)); } catch (e) {}
          say('Ariza yuborildi. Tez orada siz bilan bog‘lanamiz.');
          window.UstaApp.go('/profil');
        } else if (res.status === 429) {
          say('Ariza yaqinda yuborilgan. Bir daqiqadan keyin qayta urinib ko‘ring.');
        } else {
          say('Yuborib bo‘lmadi. Birozdan keyin qayta urinib ko‘ring.');
        }
      }).catch(function () {
        say('Yuborib bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.');
      }).then(function () {
        clearTimeout(timer);
        if (el.contains(btn)) { btn.disabled = false; btn.textContent = label; }
      });
    });
  }

  window.UstaScreens = window.UstaScreens || {};
  window.UstaScreens.profil = renderProfil;
  window.UstaScreens.signup = renderSignup;
})();
