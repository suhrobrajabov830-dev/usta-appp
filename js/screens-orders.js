// Buyurtmalar (Orders) va Buyurtma bosqichlari (OrderDetail) "Qabul qilish" tugmasi bilan (5-bosqich)
(function () {
  'use strict';
  var D = window.USTA_DATA;
  var filter = 'Hammasi';
  var accepted = {};          // { orderId: true }
  var selected = {};          // { orderId: tanlangan bosqich indeksi }
  var tg = window.Telegram && window.Telegram.WebApp;

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function say(msg) { msg = window.UstaI18n.t(msg); if (tg && tg.showAlert) tg.showAlert(msg); else alert(msg); }
  function find(id) { return D.orders.filter(function (o) { return o.id === id; })[0]; }
  function view(o) { // qabul qilingan bo'lsa holatni almashtiramiz
    return accepted[o.id] ? { status: 'Qabul qilindi', tone: 'green', done: true } : { status: o.status, tone: o.tone, done: o.done };
  }

  // ---- Buyurtmalar ro'yxati ----
  function renderOrders(el) {
    el.onclick = null;
    el.className = 'screen orders';
    el.innerHTML =
      '<div><h1>Buyurtmalar</h1><p class="sub">Mijozlar va ish holati bir joyda</p></div>' +
      '<div class="filters" id="filters">' + ['Hammasi', 'Jarayonda', 'Tugagan'].map(function (f) {
        return '<button type="button" class="chip" data-f="' + f + '">' + f + '</button>';
      }).join('') + '</div>' +
      '<div id="olist" style="display:flex;flex-direction:column;gap:16px"></div>' +
      '<button type="button" class="btn" id="new"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14 M5 12h14"></path></svg>Yangi buyurtma</button>';

    function paint() {
      var chips = el.querySelectorAll('.chip');
      for (var i = 0; i < chips.length; i++) chips[i].classList.toggle('active', chips[i].getAttribute('data-f') === filter);
      var list = D.orders.filter(function (o) {
        var v = view(o);
        return filter === 'Hammasi' || (filter === 'Tugagan' ? v.done : !v.done);
      });
      el.querySelector('#olist').innerHTML = list.length ? list.map(function (o) {
        var v = view(o), tag = o.stages ? 'button' : 'div';
        return '<' + tag + (o.stages ? ' type="button"' : '') + ' class="card ocard" data-id="' + esc(o.id) + '" data-open="' + (o.stages ? 1 : 0) + '">' +
          '<div class="l"><b>' + esc(o.client) + '</b><span>' + esc(o.job) + '</span><span>' + esc(o.date) + '</span></div>' +
          '<div class="r"><b>' + esc(o.amount) + '</b><span class="status tone-' + v.tone + '">' + esc(v.status) + '</span></div></' + tag + '>';
      }).join('') : '<p class="empty">Buyurtma yo‘q</p>';
    }
    el.querySelector('#filters').addEventListener('click', function (e) {
      var b = e.target.closest('.chip'); if (b) { filter = b.getAttribute('data-f'); paint(); }
    });
    el.querySelector('#olist').addEventListener('click', function (e) {
      var c = e.target.closest('.ocard');
      if (c && c.getAttribute('data-open') === '1') window.UstaApp.go('/buyurtma/' + c.getAttribute('data-id'));
    });
    el.querySelector('#new').addEventListener('click', function () { say('Yangi buyurtma qo‘shish tez orada qo‘shiladi.'); });
    paint();
  }

  // ---- Buyurtma bosqichlari ----
  function renderDetail(el, route, id) {
    var o = find(id);
    if (!o || !o.stages) { window.UstaApp.go('/buyurtmalar'); return; }
    el.className = 'screen od';
    var n = o.stages.length;
    if (typeof selected[id] !== 'number') selected[id] = n - 1;

    var imgs = o.stages.map(function (s, i) {
      return '<img src="' + esc(s.img) + '" alt="" aria-hidden="true" data-i="' + i + '">';
    }).join('');
    var thumbs = o.stages.map(function (s, i) {
      return '<button type="button" class="thumb" data-i="' + i + '" aria-label="' + (i + 1) + '-bosqich: ' + esc(s.title) + '"><img src="' + esc(s.img) + '" alt=""></button>';
    }).join('');

    el.innerHTML =
      '<div class="od-head"><button type="button" class="od-back" aria-label="Orqaga, buyurtmalar ro‘yxatiga"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"></path></svg></button>' +
        '<div class="t"><h1>' + esc(o.detailTitle) + '</h1><div>' + esc(o.client) + ' · ' + esc(o.area) + '</div></div><span class="status" id="chip"></span></div>' +
      '<div class="photo" role="img" id="photo">' + imgs +
        '<span class="cap tl" id="num"></span>' +
        '<span class="cap bl"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><path d="M12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"></path></svg>Usta yuklagan rasm</span></div>' +
      '<div class="thumbs" id="thumbs">' + thumbs + '</div>' +
      '<div class="stage"><div><b id="st-title"></b><small id="st-who"></small></div><span class="status tone-grey" id="st-date"></span></div>' +
      '<div id="box"></div>';

    var photos = el.querySelectorAll('#photo img'), tb = el.querySelectorAll('.thumb');
    function paint() {
      var sel = selected[id], s = o.stages[sel], v = view(o);
      for (var i = 0; i < n; i++) {
        photos[i].style.opacity = i === sel ? 1 : 0;
        tb[i].classList.toggle('sel', i === sel);
        tb[i].setAttribute('aria-pressed', i === sel ? 'true' : 'false');
      }
      el.querySelector('#photo').setAttribute('aria-label', o.detailTitle + ', ' + (sel + 1) + '-bosqich: ' + s.title);
      el.querySelector('#num').textContent = 'Bosqich ' + (sel + 1) + '/' + n;
      el.querySelector('#st-title').textContent = s.title;
      el.querySelector('#st-who').textContent = 'Usta: ' + s.who;
      el.querySelector('#st-date').textContent = s.date;
      var chip = el.querySelector('#chip');
      chip.textContent = v.status; chip.className = 'status tone-' + v.tone;
      var last = o.stages[n - 1].date;
      el.querySelector('#box').outerHTML = accepted[id]
        ? '<div class="accepted" id="box"><div class="row"><span class="ok"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"></path></svg></span><div><b>Uy egasi qabul qildi</b><small>' + esc(last) + ' · Hammasi kelishilgandek</small></div></div><button type="button" class="undo" id="undo">Qaytarish</button></div>'
        : '<div class="accept" id="box"><b>Hamma ' + n + ' bosqich tugadi</b><p>Rasmlarni ko‘rib chiqing. Hammasi kelishilgandek bo‘lsa, ishni qabul qiling.</p><div class="row"><button type="button" class="btn btn-outline" id="problem">Muammo bor</button><button type="button" class="btn" id="accept"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"></path></svg>Qabul qilish</button></div></div>';
    }
    el.onclick = function (e) {
      var t = e.target.closest('.thumb');
      if (t) { selected[id] = Number(t.getAttribute('data-i')); paint(); return; }
      if (e.target.closest('.od-back')) { history.back(); return; }
      if (e.target.closest('#accept')) { accepted[id] = true; paint(); return; }
      if (e.target.closest('#undo')) { delete accepted[id]; paint(); return; }
      if (e.target.closest('#problem')) say('Muammo haqida xabar yuborish tez orada qo‘shiladi.');
    };
    paint();
  }

  window.UstaScreens = window.UstaScreens || {};
  window.UstaScreens.orders = renderOrders;
  window.UstaScreens.orderDetail = renderDetail;
})();
