// Smeta (Estimate): ish narxini taxminan hisoblash (4-bosqich)
(function () {
  'use strict';
  var D = window.USTA_DATA;
  var state = { job: 0, area: String(D.estimateDefaultArea) };

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  // 1440000 -> "1 440 000" (oddiy bo'sh joy bilan)
  function money(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  function areaNum() { var a = parseFloat(String(state.area).replace(',', '.')); return isFinite(a) && a > 0 ? a : 0; }
  function areaText(a) { return String(a).replace('.', ','); }

  function renderEstimate(el) {
    el.className = 'screen est';
    el.innerHTML =
      '<div><h1>Smeta</h1><p class="sub">Ish narxini taxminan hisoblang</p></div>' +
      '<section class="sec"><h2>Ish turi</h2><div class="wrap" id="jobs"></div></section>' +
      '<label><span>Maydon, kv.m</span><input type="text" inputmode="decimal" id="area" autocomplete="off"></label>' +
      '<section class="result" aria-live="polite"><span class="l">Jami taxminiy xarajat</span>' +
        '<div class="big"><b id="range"></b><span>so‘m</span></div><hr>' +
        '<small id="calc"></small><small id="mat"></small></section>' +
      '<section class="sec" id="mats"></section>' +
      '<div class="note"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><path d="M12 16v-4 M12 8h.01"></path></svg>' +
      '<span>Bu taxminiy hisob. Usta ishi va do‘kondan olinadigan material narxi alohida ko‘rsatilgan. Aniq narxni usta o‘lchab aytadi.</span></div>' +
      '<section class="sec" id="stores" hidden></section>' +
      '<div class="btns"><button type="button" class="btn" id="send">Ustaga yuborish</button>' +
      '<button type="button" class="btn btn-outline" id="pdf">PDF qilib saqlash</button></div>';

    var input = el.querySelector('#area');
    input.value = state.area;

    function paint() {
      var j = D.estimateJobs[state.job], a = areaNum();
      el.querySelector('#jobs').innerHTML = D.estimateJobs.map(function (x, i) {
        return '<button type="button" class="chip' + (i === state.job ? ' active' : '') + '" data-i="' + i + '">' + esc(x.name) + '</button>';
      }).join('');
      var lo = a * (j.min + j.mmin), hi = a * (j.max + j.mmax);
      el.querySelector('#range').textContent = a ? money(lo) + ' – ' + money(hi) : '—';
      el.querySelector('#calc').textContent = 'Usta ishi: ' + (a ? money(a * j.min) : '0') + '–' + (a ? money(a * j.max) : '0') + ' so‘m';
      var mh = '';
      if (a && j.mats) {
        mh = '<h2>Kerak bo‘ladigan material</h2><ul class="sitems">' + j.mats.map(function (m) {
          var need = a * m.q, txt, T = window.UstaI18n.t, u = T(m.u), pn = m.pn ? T(m.pn) : '';
          if (m.pack) { var n = Math.ceil(need / m.pack); txt = money(Math.ceil(need)) + ' ' + u + ' (' + n + ' ' + pn + ')'; }
          else if (m.u === 'qadoq') txt = Math.max(1, Math.ceil(need)) + ' ' + u;
          else txt = (m.u === 'kv.m' || m.u === 'm' ? (Math.round(need * 10) / 10) : Math.ceil(need)).toString().replace('.', ',') + ' ' + u;
          return '<li><span>' + esc(m.n) + '</span><b data-no-i18n="1">' + esc(txt) + '</b></li>';
        }).join('') + '</ul><p class="hint">Sarf me‘yori taxminiy. Aniq miqdor mahsulot qadog‘idagi yozuvga va devor/pol holatiga qarab farq qiladi.</p>';
      }
      el.querySelector('#mats').innerHTML = mh;
      el.querySelector('#mat').textContent = 'Material (do‘kondan): ' + (a ? money(a * j.mmin) : '0') + '–' + (a ? money(a * j.mmax) : '0') + ' so‘m';
    }

    el.querySelector('#jobs').addEventListener('click', function (e) {
      var b = e.target.closest('.chip');
      if (b) { state.job = Number(b.getAttribute('data-i')); paint(); }
    });
    input.addEventListener('input', function () {
      // faqat raqam, vergul va nuqta
      input.value = input.value.replace(/[^0-9.,]/g, '');
      state.area = input.value;
      paint();
    });

    var tg = window.Telegram && window.Telegram.WebApp;
    function say(msg) { msg = window.UstaI18n.t(msg); if (tg && tg.showAlert) tg.showAlert(msg); else alert(msg); }
    el.querySelector('#send').addEventListener('click', function () {
      var j = D.estimateJobs[state.job];
      window.UstaOrderDraft = { text: 'Smeta: ' + j.name + ', ' + areaText(areaNum()) + ' kv.m, taxminan ' + el.querySelector('#range').textContent + ' so‘m (usta ishi + material)' };
      window.UstaApp.go('/chaqirish');
    });
    el.querySelector('#pdf').addEventListener('click', function () { window.print(); });
    // Hamkor do'konlar: ro'yxat bo'sh bo'lsa blok ko'rinmaydi
    var sbox = el.querySelector('#stores');
    function drawStores() {
      var reg = window.UstaRegion.get(), S = window.UstaAPI.stores;
      var list = S.list.filter(function (x) { return !reg || !x.region || x.region === reg; });
      if (!list.length) { sbox.hidden = true; return; }
      sbox.hidden = false;
      sbox.innerHTML = '<h2>Material olish uchun do‘konlar</h2><div style="display:flex;flex-direction:column;gap:10px">' + list.map(function (x) {
        var items = x.items.slice(0, 4).map(function (i) { return '<li><span data-no-i18n="1">' + esc(i.name) + '</span><b data-no-i18n="1">' + esc(i.price) + '</b></li>'; }).join('');
        return '<article class="card scard"><b data-no-i18n="1">' + esc(x.name) + '</b><span class="jsub" data-no-i18n="1">' + esc([x.city, x.address].filter(Boolean).join(', ')) + '</span>' +
          (items ? '<ul class="sitems">' + items + '</ul>' : '') +
          (x.phone ? '<button type="button" class="btn btn-outline" data-call="' + esc(x.phone) + '" style="height:46px">Qo‘ng‘iroq qilish</button>' : '') + '</article>';
      }).join('') + '</div><p class="hint">Narxlar taxminiy. Aniq narxni do‘kondan so‘rang.</p>';
    }
    sbox.addEventListener('click', function (e) { var c = e.target.closest('[data-call]'); if (c) location.href = 'tel:' + c.getAttribute('data-call'); });
    window.UstaAPI.loadStores(function () { if (document.contains(sbox)) drawStores(); });
    paint();
  }

  window.UstaScreens = window.UstaScreens || {};
  window.UstaScreens.estimate = renderEstimate;
})();
