// Bosh sahifa (Home): bosqichli rasm almashishi va pastdagi slayder (3-bosqich)
(function () {
  'use strict';
  var D = window.USTA_DATA;
  var timer = null;
  var ICON = function (d, w) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"></path></svg>';
  };
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function stop() { if (timer) { clearInterval(timer); timer = null; } }

  function renderHome(el) {
    stop();
    el.className = 'screen flush';
    var stages = D.homeStages;
    var imgs = '';
    for (var i = 1; i <= 7; i++) {
      imgs += '<img src="img/home-' + i + '.jpg?v=15" alt="" class="' + (i === 7 ? 'last' : '') + '" style="opacity:' + (i === 1 ? 1 : 0) + '">';
    }
    var dots = stages.map(function () { return '<span class="dot" aria-hidden="true"></span>'; }).join('');
    el.innerHTML =
      '<div class="hero"><div class="kb">' + imgs + '</div><div class="shade" aria-hidden="true"></div><div class="shade2" aria-hidden="true"></div>' +
        '<div class="hchip hc1" id="hc1" aria-hidden="true"></div><div class="hchip hc2" id="hc2" aria-hidden="true"></div>' +
        '<div class="bar"><div class="capsule brand"><img class="blogo" src="img/logo.png?v=18" alt="">Top Usta</div>' +
        '<div style="display:flex;gap:8px;align-items:center">' + window.UstaI18n.switcher('dark') + '<button type="button" class="capsule loc2"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#F5C27A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg><span class="regtxt">' + esc(window.UstaRegion.label()) + '</span></button></div></div>' +
      '</div>' +
      '<div class="sheet">' +
        '<div><h1 data-ru-html="Пусть ваш дом будет <span>таким</span>">Uyingiz <span>shunday</span> bo‘lsin</h1><p class="lead">Ishonchli ustani toping, narxni oldindan biling.</p></div>' +
        '<div class="stepper">' +
          '<div class="st-top"><span class="st-num" aria-hidden="true"></span><div class="st-txt"><span class="st-title"></span><span class="st-who"></span></div>' +
          '<span class="st-done" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"></path></svg></span></div>' +
          '<div class="st-track"><div class="rail" aria-hidden="true"></div><div class="fill" aria-hidden="true"></div>' + dots +
          '<input class="sl2" type="range" min="0" max="700" step="1" value="0" aria-label="Ta‘mir bosqichlari: korobkadan topshirishgacha"></div>' +
        '</div>' +
        '<div class="cta"><button type="button" class="btn main" data-go="/chaqirish">Usta chaqirish</button>' +
        '<button type="button" class="btn btn-outline second" data-go="/smeta">Narxni hisoblash</button></div>' +
        '<div class="cta"><button type="button" class="btn btn-outline second ico" data-go="/ustalar"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75"/></svg><span>Ustalar</span></button><button type="button" class="btn btn-outline second ico" data-go="/elonlar"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/></svg><span>Ishchi kerak</span></button><button type="button" class="btn btn-outline second ico" data-go="/loyihalar"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/></svg><span>Loyihalar</span></button></div>' +
        '<div class="regline" style="flex-direction:column;align-items:center"><button type="button" class="linkbtn" data-go="/elon">Ishchi kerakmi? E‘lon bering</button><button type="button" class="linkbtn" data-go="/royxat">Siz ustamisiz? Ro‘yxatdan o‘ting</button></div>' +
        '<div class="trust">' + D.homeTrust.map(function (t) {
          return '<div><i aria-hidden="true">' + ICON(t.d) + '</i><span>' + esc(t.label) + '</span></div>';
        }).join('') + '</div>' +
      '</div>';

    var photos = el.querySelectorAll('.hero img');
    var dotEls = el.querySelectorAll('.st-track .dot');
    var fill = el.querySelector('.fill');
    var slider = el.querySelector('.sl2');

    function paint(v) {
      var t = v / 100, tt = Math.min(t, 6), f = Math.floor(tt);
      var fr = Math.round((tt - f) * 100) / 100;
      for (var i = 0; i < 7; i++) photos[i].style.opacity = i <= f ? 1 : (i === f + 1 ? fr : 0);
      var idx = Math.min(7, Math.round(t));
      el.querySelector('.st-num').textContent = (idx + 1) + '/8';
      el.querySelector('.st-title').textContent = stages[idx].title;
      el.querySelector('.st-who').textContent = stages[idx].who;
      el.querySelector('#hc1').textContent = 'Ta‘mir ' + (idx + 1) + '/8';
      el.querySelector('#hc2').textContent = stages[idx].title;
      el.querySelector('.st-done').classList.toggle('on', idx === 7);
      fill.style.width = (v / 7) + '%';
      slider.value = v;
      slider.setAttribute('aria-valuetext', (idx + 1) + ' / 8: ' + stages[idx].title);
      for (var j = 0; j < dotEls.length; j++) {
        var d = dotEls[j].style, cur = j === idx;
        d.left = (j * 100 / 7) + '%';
        d.width = d.height = cur ? '22px' : '14px';
        d.background = j < idx ? '#0E7C66' : '#FFFFFF';
        d.border = cur ? '4px solid #0E7C66' : (j < idx ? '2px solid #0E7C66' : '2px solid #8A969E');
      }
    }

    slider.addEventListener('input', function () { stop(); paint(Number(slider.value)); });
    el.querySelector('.loc2').addEventListener('click', function () {
      window.UstaRegion.pick(el, function () { el.querySelector('.regtxt').textContent = window.UstaRegion.label(); });
    });
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-go]');
      if (b) window.UstaApp.go(b.getAttribute('data-go'));
    });

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { paint(700); return; }
    var v = 0;
    paint(0);
    timer = setInterval(function () {
      if (!el.contains(slider)) { stop(); return; } // ekran almashgan
      v += 2.2;
      if (v >= 700) { v = 700; stop(); }
      paint(v);
    }, 30);
  }

  window.UstaScreens = window.UstaScreens || {};
  window.UstaScreens.home = renderHome;
})();
