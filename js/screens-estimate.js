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
      '<section class="result" aria-live="polite"><span class="l">Taxminiy narx</span>' +
        '<div class="big"><b id="range"></b><span>so‘m</span></div><hr>' +
        '<small id="calc"></small><small>Material narxi kirmaydi</small></section>' +
      '<div class="note"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><path d="M12 16v-4 M12 8h.01"></path></svg>' +
      '<span>Bu taxminiy hisob. O‘rtacha narx ustalar kiritgan ma’lumotdan olinadi, aniq narxni usta o‘lchab aytadi.</span></div>' +
      '<div class="btns"><button type="button" class="btn" id="send">Ustaga yuborish</button>' +
      '<button type="button" class="btn btn-outline" id="pdf">PDF qilib saqlash</button></div>';

    var input = el.querySelector('#area');
    input.value = state.area;

    function paint() {
      var j = D.estimateJobs[state.job], a = areaNum();
      el.querySelector('#jobs').innerHTML = D.estimateJobs.map(function (x, i) {
        return '<button type="button" class="chip' + (i === state.job ? ' active' : '') + '" data-i="' + i + '">' + esc(x.name) + '</button>';
      }).join('');
      el.querySelector('#range').textContent = a ? money(a * j.min) + ' – ' + money(a * j.max) : '—';
      el.querySelector('#calc').textContent = 'Ish haqi: ' + (a ? areaText(a) : '0') + ' kv.m × ' + money(j.min) + '–' + money(j.max) + ' so‘m';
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
      window.UstaOrderDraft = { text: 'Smeta: ' + j.name + ', ' + areaText(areaNum()) + ' kv.m, taxminan ' + el.querySelector('#range').textContent + ' so‘m' };
      window.UstaApp.go('/chaqirish');
    });
    el.querySelector('#pdf').addEventListener('click', function () { window.print(); });
    paint();
  }

  window.UstaScreens = window.UstaScreens || {};
  window.UstaScreens.estimate = renderEstimate;
})();
