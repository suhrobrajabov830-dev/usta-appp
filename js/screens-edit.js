// Usta o'z profilini tahrirlaydi: narxlar va ish rasmlari (faqat ro'yxatdan o'tgan ustalar)
(function () {
  'use strict';
  var tg = window.Telegram && window.Telegram.WebApp;
  var MAX_PRICES = 8, SLOTS = 6;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function say(msg) { msg = window.UstaI18n.t(msg); if (tg && tg.showAlert) tg.showAlert(msg); else alert(msg); }

  // Rasmni kichraytirib JPEG qiladi (telefon rasmlari katta bo'ladi). Natija: data URL yoki null.
  function compress(file, done) {
    var img = new Image(), url = URL.createObjectURL(file);
    img.onload = function () {
      var sc = Math.min(1, 900 / Math.max(img.width, img.height));
      var c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.width * sc)); c.height = Math.max(1, Math.round(img.height * sc));
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      var q = [0.72, 0.55, 0.4], out = null;
      for (var i = 0; i < q.length; i++) { out = c.toDataURL('image/jpeg', q[i]); if (out.length < 340000) return done(out); }
      done(null);
    };
    img.onerror = function () { URL.revokeObjectURL(url); done(null); };
    img.src = url;
  }

  function render(el) {
    var api = window.UstaAPI;
    el.onclick = null;
    el.className = 'screen flush form';
    if (!api.on) { window.UstaApp.go('/profil'); return; }
    if (api.state === 'fail') { window.UstaApp.go('/profil'); return; }
    if (api.state !== 'ok') {
      el.innerHTML = '<p class="empty">Yuklanmoqda...</p>';
      api.ensure(function () { if (location.hash === '#/profilim') render(el); });
      return;
    }
    var m = api.mine();
    if (!m) { window.UstaApp.go('/profil'); return; }

    var rows = m.prices.length ? m.prices.slice() : [{ name: '', price: '' }];
    function priceRows() {
      return rows.map(function (p, i) {
        return '<div class="prrow"><input type="text" data-pn="' + i + '" placeholder="Ish nomi" maxlength="60" value="' + esc(p.name) + '" aria-label="Ish nomi">' +
          '<input type="text" inputmode="numeric" data-pp="' + i + '" placeholder="Narxi, so‘m" maxlength="20" value="' + esc(p.price) + '" aria-label="Narxi, so‘m">' +
          '<button type="button" class="prdel" data-del="' + i + '" aria-label="O‘chirish">×</button></div>';
      }).join('');
    }
    function slots() {
      var html = '';
      for (var i = 0; i < SLOTS; i++) {
        var w = m.works.filter(function (x) { return x.idx === i; })[0];
        html += w
          ? '<div class="slot"><img src="' + esc(w.url) + '" alt="Ish rasmi"><button type="button" class="pdel2" data-rm="' + i + '" aria-label="O‘chirish">×</button></div>'
          : '<button type="button" class="slot add" data-add="' + i + '"><span>+</span>Rasm</button>';
      }
      return html;
    }

    el.innerHTML =
      '<div class="topbar"><button type="button" id="back" aria-label="Orqaga"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"></path></svg></button><span>Mening profilim</span></div>' +
      '<div class="pbody">' +
        '<section class="sec"><h2>Ish rasmlari</h2><p class="hint">Faqat o‘zingiz bajargan ishlarning haqiqiy rasmlarini qo‘shing. 6 tagacha.</p><div class="works" id="slots">' + slots() + '</div></section>' +
        '<section class="sec"><h2>Narxlar</h2><div id="prices" class="prbox">' + priceRows() + '</div>' +
        '<button type="button" class="btn btn-outline" id="addprice" style="height:48px">+ Narx qo‘shish</button></section>' +
        '<input type="file" id="file" accept="image/*" hidden>' +
      '</div>' +
      '<div class="actions"><button type="button" class="btn big" id="save" style="flex:1">Narxlarni saqlash</button></div>';

    el.querySelector('#back').addEventListener('click', function () { history.back(); });

    function readRows() {
      var out = [];
      el.querySelectorAll('#prices .prrow').forEach(function (r) {
        out.push({ name: r.querySelector('[data-pn]').value.trim(), price: r.querySelector('[data-pp]').value.trim() });
      });
      return out;
    }
    var box = el.querySelector('#prices');
    box.addEventListener('click', function (e) {
      var d = e.target.closest('[data-del]'); if (!d) return;
      rows = readRows(); rows.splice(Number(d.getAttribute('data-del')), 1);
      if (!rows.length) rows = [{ name: '', price: '' }];
      box.innerHTML = priceRows();
    });
    el.querySelector('#addprice').addEventListener('click', function () {
      rows = readRows();
      if (rows.length >= MAX_PRICES) return;
      rows.push({ name: '', price: '' }); box.innerHTML = priceRows();
    });
    el.querySelector('#save').addEventListener('click', function () {
      var btn = this; btn.disabled = true;
      window.UstaAPI.post('/profile', { prices: readRows().filter(function (p) { return p.name; }) }).then(function (res) {
        if (res.body && res.body.ok) { say('Saqlandi.'); window.UstaAPI.ensure(function () {}, true); }
        else say('Saqlab bo‘lmadi. Birozdan keyin qayta urinib ko‘ring.');
      }).catch(function () { say('Saqlab bo‘lmadi. Internetni tekshiring.'); }).then(function () { btn.disabled = false; });
    });

    // Rasmlar
    var file = el.querySelector('#file'), pending = -1, grid = el.querySelector('#slots');
    function refresh() {
      window.UstaAPI.ensure(function () {
        if (location.hash !== '#/profilim') return;
        m = window.UstaAPI.mine() || m; grid.innerHTML = slots();
      }, true);
    }
    grid.addEventListener('click', function (e) {
      var a = e.target.closest('[data-add]'), r = e.target.closest('[data-rm]');
      if (a) { pending = Number(a.getAttribute('data-add')); file.value = ''; file.click(); }
      if (r) {
        window.UstaAPI.post('/photo', { idx: Number(r.getAttribute('data-rm')), data: null }).then(refresh)
          .catch(function () { say('Rasmni o‘chirib bo‘lmadi.'); });
      }
    });
    file.addEventListener('change', function () {
      var f = file.files && file.files[0]; if (!f || pending < 0) return;
      var idx = pending;
      grid.querySelector('[data-add="' + idx + '"]').textContent = 'Yuklanmoqda...';
      compress(f, function (data) {
        if (!data) { say('Rasmni o‘qib bo‘lmadi. Boshqa rasm tanlang.'); return refresh(); }
        window.UstaAPI.post('/photo', { idx: idx, data: data }).then(function (res) {
          if (!(res.body && res.body.ok)) say('Rasmni yuklab bo‘lmadi. Birozdan keyin qayta urinib ko‘ring.');
          refresh();
        }).catch(function () { say('Rasmni yuklab bo‘lmadi. Internetni tekshiring.'); refresh(); });
      });
    });
  }

  window.UstaCompress = compress;
  window.UstaScreens = window.UstaScreens || {};
  window.UstaScreens.edit = render;
})();
