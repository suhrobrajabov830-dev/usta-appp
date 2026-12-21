// Ustalar ro'yxati (Main) va Usta profili (Profile) ekranlari (2-bosqich)
(function () {
  'use strict';
  var D = window.USTA_DATA;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"></path></svg>';
  var CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"></path></svg>';

  // ---- Ustalar ekrani ----
  var RKEY = 'usta_region'; // tanlangan viloyat shu qurilmada eslab qolinadi
  var TOP_CATS = 10;         // kasblardan nechtasi doim ko'rinadi, qolganlari "Yana" ortida
  var CKEY = 'usta_city';   // tanlangan tuman/shahar ('' = hammasi)
  var state = { cat: 'Hammasi', q: '', more: false, region: 'Xorazm', city: '' };
  try {
    var sr = localStorage.getItem(RKEY);
    if (sr !== null) { state.region = sr; state.city = localStorage.getItem(CKEY) || ''; } // birinchi marta: Xorazm
  } catch (e) {}

  // Viloyat tanlash (Bosh sahifa va Ustalar ekrani uchun umumiy)
  window.UstaRegion = {
    get: function () { return state.region; },
    city: function () { return state.city; },
    label: function () { return state.city || state.region || 'O‘zbekiston'; },
    pick: function (host, done) {
      var names = window.UstaPlaces.regions();
      var box = document.createElement('div');
      box.className = 'rback';
      box.innerHTML = '<div class="rsheet" role="dialog" aria-label="Hudud tanlang"><div class="rtitle">Hudud tanlang</div>' +
        ['Butun O‘zbekiston'].concat(names).map(function (n, i) {
          var v = i ? n : '';
          return '<button type="button" class="ropt' + (state.region === v ? ' on' : '') + '" data-r="' + esc(v) + '">' + esc(n) + '</button>';
        }).join('') + '</div>';
      host.appendChild(box);
      box.addEventListener('click', function (e) {
        var b = e.target.closest('.ropt');
        var c = e.target.closest('.copt');
        if (c) {
          state.city = c.getAttribute('data-c');
          try { localStorage.setItem(CKEY, state.city); } catch (x) {}
          if (done) done();
          return box.remove();
        }
        if (b) {
          var nr = b.getAttribute('data-r');
          state.region = nr; state.city = '';
          try { localStorage.setItem(RKEY, state.region); localStorage.setItem(CKEY, ''); } catch (x) {}
          if (!nr) { if (done) done(); return box.remove(); }
          // 2-qadam: tuman yoki shahar
          var sheet = box.querySelector('.rsheet');
          sheet.innerHTML = '<div class="rtitle">Tuman yoki shahar</div>' +
            ['Barcha tumanlar'].concat(window.UstaPlaces.list(nr).filter(function (x) { return x !== 'Boshqa'; })).map(function (n, i) {
              return '<button type="button" class="ropt copt" data-c="' + esc(i ? n : '') + '">' + esc(n) + '</button>';
            }).join('');
          return;
        }
        if (e.target === box) { if (done) done(); box.remove(); }
      });
    }
  };

  function masterCard(m) {
    return '<button type="button" class="card mcard" data-id="' + esc(m.id) + '">' +
      '<div class="avatar" aria-hidden="true">' + esc(m.initials) + '</div>' +
      '<div class="info">' +
        '<span class="mname">' + esc(m.name) + '</span>' +
        '<span class="mjob">' + esc(m.jobLabel) + ' · ' + esc(m.city) + '</span>' +
        (m.reviewCount ? '<div class="rate">' + STAR + '<b>' + esc(m.rating) + '</b><span>(' + m.reviewCount + ' sharh)</span></div>'
          : '<div class="rate"><span>Yangi usta</span></div>') +
        '<div class="mfoot">' +
          '<span class="badge' + (m.verified ? ' ok' : '') + '">' + (m.verified ? CHECK : '') + (m.verified ? 'Tasdiqlangan' : 'Tekshirilmoqda') + '</span>' +
          '<span class="mprice">' + esc(m.priceFrom) + '</span>' +
        '</div>' +
      '</div></button>';
  }

  function filtered() {
    var q = state.q.trim().toLowerCase();
    return D.masters.filter(function (m) {
      var okCat = state.cat === 'Hammasi' || m.trades.indexOf(state.cat) !== -1;
      var okReg = (!state.region || m.region === state.region) && (!state.city || m.city === state.city);
      var okQ = !q || (m.name + ' ' + m.jobLabel + ' ' + m.city + ' ' + m.region).toLowerCase().indexOf(q) !== -1;
      return okCat && okQ && okReg;
    });
  }

  function renderList(el) {
    var list = filtered();
    var box = el.querySelector('#mlist');
    var api = window.UstaAPI;
    if (api.on && api.state !== 'ok') {
      box.innerHTML = api.state === 'fail'
        ? '<p class="empty">Ustalarni yuklab bo‘lmadi. Internetni tekshiring.</p><button type="button" class="btn big" id="retry">Qayta urinish</button>'
        : '<p class="empty">Yuklanmoqda...</p>';
    } else if (!list.length) {
      var none = api.on && !D.masters.length;
      box.innerHTML = '<p class="empty">' + (none ? 'Hozircha ustalar yo‘q' : 'Hech narsa topilmadi') + '</p>' +
        (none ? '<button type="button" class="btn big" id="reg">Usta bo‘lib ro‘yxatdan o‘ting</button>' : '');
    } else {
      box.innerHTML = list.map(masterCard).join('');
    }
    drawChips(el);
  }

  // Kasb tugmalari: dastlab 10 tasi, "Yana" bosilsa hammasi. Tanlangan kasb doim ko'rinadi.
  function drawChips(el) {
    var all = D.categories;
    var shown = state.more ? all : all.filter(function (c, i) { return i < TOP_CATS || c === state.cat; });
    el.querySelector('.chips').innerHTML = shown.map(function (c) {
      return '<button type="button" class="chip' + (c === state.cat ? ' active' : '') + '" data-cat="' + esc(c) + '">' + esc(c) + '</button>';
    }).join('') + '<button type="button" class="chip more" data-more="1">' + (state.more ? 'Kamroq' : 'Yana') + '</button>';
  }

  function renderMain(el) {
    el.className = 'screen';
    el.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center"><button type="button" class="loc"><svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg><span class="regtxt">' + esc(window.UstaRegion.label()) + '</span>' +
      '<svg class="arrow" viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"></path></svg></button>' + window.UstaI18n.switcher('light') + '</div>' +
      '<div class="seg"><button type="button" class="on">Ustalar</button><button type="button" data-job="1">Ishchi kerak</button><button type="button" data-proj="1">Loyihalar</button></div>' +
      '<h1>Usta toping</h1>' +
      '<label class="search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M21 21l-4.3-4.3"></path></svg>' +
      '<input type="text" id="q" aria-label="Usta yoki xizmat qidirish" placeholder="Usta yoki xizmat nomi"></label>' +
      '<div class="chips wrap"></div>' +
      '<h2>Mos ustalar</h2><div id="mlist" style="display:flex;flex-direction:column;gap:12px"></div>';
    var input = el.querySelector('#q');
    input.value = state.q;
    input.addEventListener('input', function () { state.q = input.value; renderList(el); });
    el.querySelector('.chips').addEventListener('click', function (e) {
      var b = e.target.closest('.chip');
      if (!b) return;
      if (b.getAttribute('data-more')) { state.more = !state.more; drawChips(el); return; }
      state.cat = b.getAttribute('data-cat'); renderList(el);
    });
    el.querySelector('.seg').addEventListener('click', function (e) {
      if (e.target.closest('[data-job]')) window.UstaApp.go('/elonlar');
      if (e.target.closest('[data-proj]')) window.UstaApp.go('/loyihalar');
    });
    el.querySelector('.loc').addEventListener('click', function () {
      window.UstaRegion.pick(el, function () {
        el.querySelector('.regtxt').textContent = window.UstaRegion.label();
        renderList(el);
      });
    });
    el.querySelector('#mlist').addEventListener('click', function (e) {
      var c = e.target.closest('.mcard');
      if (c) window.UstaApp.go('/usta/' + c.getAttribute('data-id'));
    });
    el.querySelector('#mlist').addEventListener('click', function (e) {
      if (e.target.closest('#retry')) { window.UstaAPI.ensure(function () { if (document.contains(el)) renderList(el); }, true); renderList(el); }
      if (e.target.closest('#reg')) window.UstaApp.go('/royxat');
    });
    renderList(el);
    window.UstaAPI.ensure(function () { if (document.contains(el.querySelector('#mlist'))) renderList(el); });
  }

  // ---- Baho berish (faqat server ulangan bo'lsa) ----
  function rateBox(m) {
    if (!window.UstaAPI.on) return '';
    if (m.mine) return '<section class="sec"><p class="hint">Bu sizning profilingiz.</p><button type="button" class="btn btn-outline" id="editme" style="height:48px">Narx va rasmlarni tahrirlash</button></section>';
    var st = ''; for (var i = 1; i <= 5; i++) st += '<button type="button" class="star" data-s="' + i + '" aria-label="' + i + '">' + STAR + '</button>';
    return '<section class="sec"><h2>Baho bering</h2><div class="card rbox"><div class="starpick" role="group">' + st + '</div>' +
      '<input type="text" id="rtext" maxlength="300" placeholder="Fikringiz (ixtiyoriy)" aria-label="Fikringiz (ixtiyoriy)">' +
      '<button type="button" class="btn" id="rsend">Yuborish</button></div></section>';
  }

  function bindRate(el, route, id, m) {
    var pick = el.querySelector('.starpick');
    if (!pick) return;
    var val = 0;
    pick.addEventListener('click', function (e) {
      var b = e.target.closest('.star'); if (!b) return;
      val = Number(b.getAttribute('data-s'));
      var all = pick.querySelectorAll('.star');
      for (var i = 0; i < all.length; i++) all[i].classList.toggle('on', i < val);
    });
    var tg = window.Telegram && window.Telegram.WebApp;
    function say(msg) { msg = window.UstaI18n.t(msg); if (tg && tg.showAlert) tg.showAlert(msg); else alert(msg); }
    var btn = el.querySelector('#rsend');
    btn.addEventListener('click', function () {
      if (!val) return say('Avval yulduzchani bosing.');
      btn.disabled = true;
      window.UstaAPI.review(m.id, val, el.querySelector('#rtext').value.trim()).then(function (res) {
        if (res.body && res.body.ok) {
          say('Rahmat! Bahoingiz qabul qilindi.');
          window.UstaAPI.ensure(function () { if (location.hash === '#/usta/' + id) renderProfile(el, route, id); }, true);
        } else if (res.status === 429) {
          say('Bir necha soniyadan keyin qayta urinib ko‘ring.');
        } else {
          say('Bahoni yuborib bo‘lmadi. Keyinroq urinib ko‘ring.');
        }
      }).catch(function () { say('Bahoni yuborib bo‘lmadi. Keyinroq urinib ko‘ring.'); })
        .then(function () { btn.disabled = false; });
    });
  }

  // ---- Usta profili ----
  function renderProfile(el, route, id) {
    var api = window.UstaAPI;
    if (api.on && api.state === 'fail') { window.UstaApp.go('/ustalar'); return; }
    if (api.on && api.state !== 'ok') {
      // sahifa yangilanganda (to'g'ridan-to'g'ri havola) avval ro'yxat yuklanadi
      el.className = 'screen';
      el.innerHTML = '<p class="empty">Yuklanmoqda...</p>';
      api.ensure(function () { if (location.hash === '#/usta/' + id) renderProfile(el, route, id); });
      return;
    }
    var m = D.masters.filter(function (x) { return x.id === id; })[0];
    if (!m) { window.UstaApp.go('/ustalar'); return; }
    el.className = 'screen flush';

    var slots = '';
    var urls = m.works.map(function (w) { return typeof w === 'string' ? w : w.url; });
    if (urls.length) {
      slots = urls.map(function (u, i) {
        return '<button type="button" class="slot" data-view="' + i + '" aria-label="Ish rasmi"><img src="' + esc(u) + '" alt="Ish rasmi"></button>';
      }).join('');
    } else if (window.UstaAPI.on) {
      slots = '<p class="empty" style="grid-column:1/-1;padding:8px 0">Ish rasmlari hali yo‘q</p>';
    } else {
      for (var i = 0; i < 3; i++) slots += '<div class="slot">Ish rasmi</div>';
    }
    var prices = m.prices.length ? '<div class="card ptable">' + m.prices.map(function (p) {
      return '<div class="prow"><span>' + esc(p.name) + '</span><b>' + esc(p.price) + '</b></div>';
    }).join('') + '</div>' : '<p class="empty">Narxlar hali kiritilmagan</p>';
    var reviews = m.reviews.length ? m.reviews.map(function (r) {
      var stars = ''; for (var s = 0; s < r.stars; s++) stars += STAR;
      return '<article class="card review"><div class="top"><b>' + esc(r.author) + '</b><span>' + esc(r.when) + '</span></div>' +
        '<div class="stars" aria-label="' + r.stars + ' yulduz">' + stars + '</div><p>' + esc(r.text) + '</p></article>';
    }).join('') : '<p class="empty">Sharhlar hali yo‘q</p>';

    el.innerHTML =
      '<div class="topbar"><button type="button" id="back" aria-label="Orqaga"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"></path></svg></button><span>Usta profili</span></div>' +
      '<div class="pbody">' +
        '<section class="card phead"><div class="row"><div class="avatar lg" aria-hidden="true">' + esc(m.initials) + '</div>' +
          '<div style="display:flex;flex-direction:column;gap:3px;min-width:0"><h1>' + esc(m.name) + '</h1>' +
          '<span class="sub">' + esc(m.jobLabel) + ' · ' + esc(m.city) + (m.region ? ', ' + esc(m.region) : '') + '</span>' +
          (m.reviewCount
            ? '<div class="rate">' + STAR + '<b>' + esc(m.rating) + '</b><span>· ' + m.reviewCount + ' sharh · ' + m.years + ' yil tajriba</span></div>'
            : '<div class="rate"><span>Yangi usta · ' + m.years + ' yil tajriba</span></div>') + '</div></div>' +
          (m.verified
            ? '<div class="verify">' + CHECK + 'Tasdiqlangan: telefoni tekshirilgan</div>'
            : '<div class="verify pending">Tekshirilmoqda</div>') +
        '</section>' +
        '<section class="sec"><h2>Oldingi ishlar</h2><div class="works">' + slots + '</div></section>' +
        '<section class="sec"><h2>Narxlar</h2>' + prices + '</section>' +
        rateBox(m) +
        '<section class="sec"><h2>Sharhlar</h2>' + reviews + '</section>' +
        (window.UstaAPI.on && !m.mine ? '<div style="text-align:center"><button type="button" class="linkbtn" id="report">Shikoyat qilish</button></div>' : '') +
      '</div>' +
      '<div class="actions"><button type="button" class="btn call" id="call"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>Qo‘ng‘iroq qilish</button>' +
      '<button type="button" class="btn btn-outline write" id="write">Telegramda yozish</button></div>';

    el.querySelector('#back').addEventListener('click', function () { history.back(); });
    var tg = window.Telegram && window.Telegram.WebApp;
    bindRate(el, route, id, m);
    var rep = el.querySelector('#report');
    if (rep) rep.addEventListener('click', function () { window.UstaAPI.report('master', m.id); });
    var wk = el.querySelector('.works');
    if (wk) wk.addEventListener('click', function (e) {
      var b = e.target.closest('[data-view]'); if (!b) return;
      var ov = document.createElement('div');
      ov.className = 'rback viewer';
      ov.innerHTML = '<img src="' + esc(urls[Number(b.getAttribute('data-view'))]) + '" alt="Ish rasmi">';
      ov.addEventListener('click', function () { ov.remove(); });
      el.appendChild(ov);
    });
    var ed = el.querySelector('#editme');
    if (ed) ed.addEventListener('click', function () { window.UstaApp.go('/profilim'); });
    function notReady() {
      var msg = 'Bu usta uchun aloqa ma’lumoti hali kiritilmagan.';
      msg = window.UstaI18n.t(msg);
      if (tg && tg.showAlert) tg.showAlert(msg); else alert(msg);
    }
    el.querySelector('#call').addEventListener('click', function () {
      if (m.phone) location.href = 'tel:' + m.phone; else notReady();
    });
    el.querySelector('#write').addEventListener('click', function () {
      if (!m.telegram) return notReady();
      var url = 'https://t.me/' + m.telegram.replace(/^@/, '');
      if (tg && tg.openTelegramLink) tg.openTelegramLink(url); else window.open(url, '_blank');
    });
  }

  window.UstaScreens = window.UstaScreens || {};
  window.UstaScreens.main = renderMain;
  window.UstaScreens.profile = renderProfile;
})();
