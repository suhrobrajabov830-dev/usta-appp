// Loyihalar: uy loyihalari, chizmalar, dizayn. Ro'yxat (#/loyihalar), ko'rish (#/loyiha/<id>), qo'shish (#/loyiha-qosh)
(function () {
  'use strict';
  var tg = window.Telegram && window.Telegram.WebApp;
  var SLOTS = 6;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function say(msg) { msg = window.UstaI18n.t(msg); if (tg && tg.showAlert) tg.showAlert(msg); else alert(msg); }
  function find(id) { return window.UstaAPI.projects.list.filter(function (p) { return p.id === id; })[0]; }
  function call(p) { location.href = 'tel:' + p.phone; }
  function write(p) {
    var url = 'https://t.me/' + String(p.telegram).replace(/^@/, '');
    if (tg && tg.openTelegramLink) tg.openTelegramLink(url); else window.open(url, '_blank');
  }

  // ---- Ro'yxat ----
  function card(p) {
    var img = p.urls[0] ? '<img src="' + esc(p.urls[0]) + '" alt="Loyiha rasmi" loading="lazy">' : '<div class="pnone">Rasm yo‘q</div>';
    return '<article class="card pcard" data-open="' + esc(p.id) + '"><div class="pimg">' + img + '</div>' +
      '<div class="pinfo"><b data-no-i18n="1">' + esc(p.title) + '</b>' +
      (p.price ? '<span class="pprice" data-no-i18n="1">' + esc(p.price) + '</span>' : '<span class="pprice">Narx kelishiladi</span>') +
      '<span class="jsub" data-no-i18n="1">' + esc(p.author) + '</span></div></article>';
  }

  function renderList(el) {
    var api = window.UstaAPI;
    el.onclick = null;
    el.className = 'screen';
    el.innerHTML =
      '<div style="display:flex;justify-content:flex-end">' + window.UstaI18n.switcher('light') + '</div>' +
      '<div class="seg"><button type="button" data-go="/ustalar">Ustalar</button><button type="button" data-go="/elonlar">Ishchi kerak</button><button type="button" class="on">Loyihalar</button></div>' +
      '<h1>Loyihalar</h1><p class="hint">Uy loyihalari, chizmalar va dizayn. Yoqqanini tanlab, muallifga yozing.</p>' +
      '<button type="button" class="btn big" data-go="/loyiha-qosh" style="flex:none">+ Loyiha qo‘shish</button>' +
      '<div id="plist" style="display:flex;flex-direction:column;gap:12px"></div>';

    function draw() {
      var P = api.projects, box = el.querySelector('#plist');
      if (!box) return;
      if (!api.on) { box.innerHTML = '<p class="empty">Loyihalar faqat Telegram ichida ko‘rinadi.</p>'; return; }
      if (P.state === 'fail') { box.innerHTML = '<p class="empty">Yuklab bo‘lmadi. Internetni tekshiring.</p><button type="button" class="btn big" id="retry">Qayta urinish</button>'; return; }
      if (P.state !== 'ok') { box.innerHTML = '<p class="empty">Yuklanmoqda...</p>'; return; }
      box.innerHTML = P.list.length ? P.list.map(card).join('') : '<p class="empty">Hozircha loyihalar yo‘q. Birinchi bo‘lib qo‘shing!</p>';
    }
    el.addEventListener('click', function (e) {
      var g = e.target.closest('[data-go]');
      if (g) return window.UstaApp.go(g.getAttribute('data-go'));
      if (e.target.closest('#retry')) { api.loadProjects(draw, true); return draw(); }
      var o = e.target.closest('[data-open]');
      if (o) window.UstaApp.go('/loyiha/' + o.getAttribute('data-open'));
    });
    draw();
    api.loadProjects(function () { if (document.contains(el.querySelector('#plist'))) draw(); });
  }

  // ---- Ko'rish ----
  function renderView(el, route, id) {
    var api = window.UstaAPI;
    el.onclick = null;
    el.className = 'screen flush';
    function go() {
      var p = find(id);
      if (!p) { window.UstaApp.go('/loyihalar'); return; }
      var imgs = p.urls.map(function (u, i) { return '<img src="' + esc(u) + '" alt="Loyiha rasmi" data-view="' + i + '">'; }).join('');
      el.innerHTML =
        '<div class="topbar"><button type="button" id="back" aria-label="Orqaga"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"></path></svg></button><span>Loyiha</span></div>' +
        '<div class="pbody">' +
          (imgs ? '<div class="pgal">' + imgs + '</div>' : '') +
          '<section class="sec"><h1 data-no-i18n="1">' + esc(p.title) + '</h1>' +
          '<p class="pprice big" data-no-i18n="1">' + esc(p.price || '') + '</p>' +
          '<p class="jnote" data-no-i18n="1">' + esc(p.descr) + '</p>' +
          '<p class="jsub">Muallif: <span data-no-i18n="1">' + esc(p.author) + '</span></p></section>' +
          (p.mine ? '<button type="button" class="btn btn-outline" id="del" style="height:48px">Loyihani o‘chirish</button>'
                  : '<div style="text-align:center"><button type="button" class="linkbtn" id="report">Shikoyat qilish</button></div>') +
        '</div>' +
        (p.mine ? '' : '<div class="actions">' + (p.phone ? '<button type="button" class="btn call" id="call">Qo‘ng‘iroq qilish</button>' : '') +
          (p.telegram ? '<button type="button" class="btn' + (p.phone ? ' btn-outline' : '') + ' write" id="write">Telegramda yozish</button>' : '') + '</div>');
      el.querySelector('#back').addEventListener('click', function () { history.back(); });
      var c = el.querySelector('#call'); if (c) c.addEventListener('click', function () { call(p); });
      var w = el.querySelector('#write'); if (w) w.addEventListener('click', function () { write(p); });
      var r = el.querySelector('#report'); if (r) r.addEventListener('click', function () { api.report('project', p.id); });
      var d = el.querySelector('#del');
      if (d) d.addEventListener('click', function () {
        d.disabled = true;
        api.post('/project/delete', { id: p.id }).then(function () { api.loadProjects(function () { window.UstaApp.go('/loyihalar'); }, true); })
          .catch(function () { say('O‘chirib bo‘lmadi. Internetni tekshiring.'); d.disabled = false; });
      });
      var g = el.querySelector('.pgal');
      if (g) g.addEventListener('click', function (e) {
        var im = e.target.closest('[data-view]'); if (!im) return;
        var v = document.createElement('div'); v.className = 'viewer';
        v.innerHTML = '<img src="' + esc(im.getAttribute('src')) + '" alt="Loyiha rasmi">';
        v.addEventListener('click', function () { v.remove(); });
        document.body.appendChild(v);
      });
    }
    if (api.projects.state === 'ok') return go();
    el.innerHTML = '<p class="empty">Yuklanmoqda...</p>';
    api.loadProjects(function () { if (location.hash.indexOf('#/loyiha/') === 0) go(); });
  }

  // ---- Qo'shish ----
  function renderForm(el) {
    var api = window.UstaAPI;
    el.onclick = null;
    el.className = 'screen flush form';
    if (!api.on) { window.UstaApp.go('/loyihalar'); return; }
    var mine = api.mine(), draft = null;
    try { draft = JSON.parse(localStorage.getItem('usta_royxat_qoralama')); } catch (e) {}
    var phone = (mine && mine.phone) || (draft && draft.phone) || '';
    var pics = []; // data URL lar

    el.innerHTML =
      '<div class="topbar"><button type="button" id="back" aria-label="Orqaga"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"></path></svg></button><span>Loyiha qo‘shish</span></div>' +
      '<div class="pbody">' +
        '<section class="sec"><h2>Rasmlar</h2><p class="hint">Faqat o‘zingiz yaratgan loyiha rasmlari. 6 tagacha.</p><div class="works" id="slots"></div></section>' +
        '<section class="sec"><h2>Nomi</h2><input type="text" class="bigin" id="title" maxlength="60" placeholder="Masalan: 2 xonali uy dizayni" aria-label="Loyiha nomi"></section>' +
        '<section class="sec"><h2>Uy haqida</h2><div style="display:flex;gap:8px"><input type="text" inputmode="decimal" class="bigin" id="sarea" maxlength="6" placeholder="Maydon, kv.m" aria-label="Maydon" style="flex:1;min-width:0"><input type="text" inputmode="numeric" class="bigin" id="sfloors" maxlength="1" placeholder="Qavat" aria-label="Qavat" style="flex:1;min-width:0"><input type="text" inputmode="numeric" class="bigin" id="srooms" maxlength="2" placeholder="Xona" aria-label="Xona" style="flex:1;min-width:0"></div></section>' +
        '<section class="sec"><h2>Narxi</h2><input type="text" class="bigin" id="price" maxlength="30" placeholder="Masalan: 500 000 so‘m" aria-label="Narxi"></section>' +
        '<section class="sec"><h2>Tavsif</h2><textarea class="bigin" id="descr" maxlength="400" rows="4" placeholder="Nima kiradi? Masalan: 1-2 qavat rejalari, o‘lchamlar, fasad. Uslub va tayyor bo‘lish muddati" aria-label="Tavsif" style="height:auto;padding:12px"></textarea></section>' +
        '<section class="sec"><h2>Telefon (ixtiyoriy)</h2><input type="tel" class="bigin" id="phone" maxlength="20" value="' + esc(phone) + '" placeholder="+998 90 123 45 67" aria-label="Telefon"></section>' +
        '<input type="file" id="file" accept="image/*" multiple hidden>' +
      '</div>' +
      '<div class="actions"><button type="button" class="btn big" id="save" style="flex:1">E‘lon qilish</button></div>';

    var grid = el.querySelector('#slots'), file = el.querySelector('#file');
    function drawSlots() {
      var h = '';
      for (var i = 0; i < SLOTS; i++) {
        h += pics[i] ? '<div class="slot"><img src="' + pics[i] + '" alt="Loyiha rasmi"><button type="button" class="pdel2" data-rm="' + i + '" aria-label="O‘chirish">×</button></div>'
                     : '<button type="button" class="slot add" data-add="1"><span>+</span>Rasm</button>';
      }
      grid.innerHTML = h;
    }
    drawSlots();
    el.querySelector('#back').addEventListener('click', function () { history.back(); });
    grid.addEventListener('click', function (e) {
      var r = e.target.closest('[data-rm]');
      if (r) { pics.splice(Number(r.getAttribute('data-rm')), 1); return drawSlots(); }
      if (e.target.closest('[data-add]')) { file.value = ''; file.click(); }
    });
    file.addEventListener('change', function () {
      var list = Array.prototype.slice.call(file.files || []).slice(0, SLOTS - pics.length);
      (function next() {
        var f = list.shift(); if (!f) return drawSlots();
        window.UstaCompress(f, function (d) { if (d) pics.push(d); else say('Rasmni o‘qib bo‘lmadi. Boshqa rasm tanlang.'); next(); });
      })();
    });
    function composeDescr() {
      var a = el.querySelector('#sarea').value.replace(/[^0-9.,]/g, ''), f = el.querySelector('#sfloors').value.replace(/\D/g, ''), r = el.querySelector('#srooms').value.replace(/\D/g, '');
      var parts = [];
      if (a) parts.push(a + ' kv.m'); if (f) parts.push(f + ' qavat'); if (r) parts.push(r + ' xona');
      var d = el.querySelector('#descr').value.trim();
      return (parts.join(' · ') + (parts.length && d ? '\n' : '') + d).slice(0, 400);
    }
    el.querySelector('#save').addEventListener('click', function () {
      var btn = this;
      var title = el.querySelector('#title').value.trim(), ph = el.querySelector('#phone').value.trim();
      if (!title) return say('Loyiha nomini yozing.');
      var hasUser = tg && tg.initDataUnsafe && tg.initDataUnsafe.user && tg.initDataUnsafe.user.username;
      if (ph.replace(/\D/g, '').length < 9 && (ph || !hasUser)) return say('Telefon raqamni to‘liq yozing.');
      btn.disabled = true; btn.textContent = window.UstaI18n.t('Yuklanmoqda...');
      api.post('/project', { project: { title: title, price: el.querySelector('#price').value.trim(), descr: composeDescr(), phone: ph } }).then(function (res) {
        if (res.status === 409) { say('Sizda 10 ta loyiha bor. Avval eskisini o‘chiring.'); throw 0; }
        if (res.status === 429) { say('Bir necha soniyadan keyin qayta urinib ko‘ring.'); throw 0; }
        if (!(res.body && res.body.ok && res.body.id)) { say('Yuborib bo‘lmadi. Keyinroq urinib ko‘ring.'); throw 0; }
        var id = res.body.id, i = 0;
        return (function up() {
          if (i >= pics.length) return;
          var idx = i++;
          return api.post('/project/photo', { id: id, idx: idx, data: pics[idx] }).then(up);
        })();
      }).then(function () {
        api.loadProjects(function () { window.UstaApp.go('/loyihalar'); }, true);
      }).catch(function (e) {
        if (e !== 0) say('Yuborib bo‘lmadi. Internetni tekshiring.');
        btn.disabled = false; btn.textContent = window.UstaI18n.t('E‘lon qilish');
        api.loadProjects(function () {}, true);
      });
    });
  }

  window.UstaScreens = window.UstaScreens || {};
  window.UstaScreens.projects = renderList;
  window.UstaScreens.projectView = renderView;
  window.UstaScreens.projectForm = renderForm;
})();
