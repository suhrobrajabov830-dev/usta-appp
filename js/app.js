// Usta yordamchisi: ekranlar orasida o'tish, pastki menyu, Telegram SDK (1-bosqich)
(function () {
  'use strict';

  // Telegram WebApp SDK
  var tg = window.Telegram && window.Telegram.WebApp;
  if (tg) { tg.ready(); tg.expand(); }

  var ICONS = {
    ustalar: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M22 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75',
    smeta: 'M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z M8 6h8 M8 10h.01 M12 10h.01 M16 10h.01 M8 14h.01 M12 14h.01 M16 14h.01 M8 18h.01 M12 18h.01 M16 18h.01',
    buyurtmalar: 'M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2 M9 3h6v4H9z M9 12h6 M9 16h4',
    profil: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z'
  };

  var TABS = [
    { id: 'ustalar', label: 'Ustalar', route: '/ustalar' },
    { id: 'smeta', label: 'Smeta', route: '/smeta' },
    { id: 'buyurtmalar', label: 'Buyurtmalar', route: '/buyurtmalar' },
    { id: 'profil', label: 'Profil', route: '/profil' }
  ];

  // Har bir marshrut: qaysi menyu faol bo'ladi va ekranni chizadigan funksiya.
  // Ekranlar keyingi bosqichlarda to'ldiriladi.
  var ROUTES = {
    '/': { tab: 'ustalar', title: 'Bosh sahifa', render: function (el, r, id) { window.UstaScreens.home(el, r, id); } },
    '/ustalar': { tab: 'ustalar', title: 'Usta toping', render: function (el, r, id) { window.UstaScreens.main(el, r, id); } },
    '/usta': { tab: 'ustalar', title: 'Usta profili', hideTabbar: true, render: function (el, r, id) { window.UstaScreens.profile(el, r, id); } },
    '/smeta': { tab: 'smeta', title: 'Smeta', render: function (el, r, id) { window.UstaScreens.estimate(el, r, id); } },
    '/buyurtmalar': { tab: 'buyurtmalar', title: 'Buyurtmalar', render: function (el, r, id) { window.UstaScreens.orders(el, r, id); } },
    '/buyurtma': { tab: 'buyurtmalar', title: 'Buyurtma bosqichlari', render: function (el, r, id) { window.UstaScreens.orderDetail(el, r, id); } },
    '/profil': { tab: 'profil', title: 'Profil', render: function (el, r, id) { window.UstaScreens.profil(el, r, id); } },
    '/profilim': { tab: 'profil', title: 'Mening profilim', hideTabbar: true, render: function (el, r, id) { window.UstaScreens.edit(el, r, id); } },
    '/elonlar': { tab: 'ustalar', title: 'Ishchi kerak', render: function (el, r, id) { window.UstaScreens.jobs(el, r, id); } },
    '/elon': { tab: 'ustalar', title: 'E‘lon berish', hideTabbar: true, render: function (el, r, id) { window.UstaScreens.jobForm(el, r, id); } },
    '/loyihalar': { tab: 'ustalar', title: 'Loyihalar', render: function (el, r, id) { window.UstaScreens.projects(el, r, id); } },
    '/loyiha': { tab: 'ustalar', title: 'Loyiha', hideTabbar: true, render: function (el, r, id) { window.UstaScreens.projectView(el, r, id); } },
    '/loyiha-qosh': { tab: 'ustalar', title: 'Loyiha qo‘shish', hideTabbar: true, render: function (el, r, id) { window.UstaScreens.projectForm(el, r, id); } },
    '/chaqirish': { tab: 'ustalar', title: 'Usta chaqirish', hideTabbar: true, render: function (el, r, id) { window.UstaScreens.order(el, r, id); } },
    '/royxat': { tab: 'profil', title: 'Usta bo‘lib ro‘yxatdan o‘tish', hideTabbar: true, render: function (el, r, id) { window.UstaScreens.signup(el, r, id); } }
  };

  var screen = document.getElementById('screen');
  var tabbar = document.getElementById('tabbar');

  function svg(d) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"></path></svg>';
  }

  function stub(el, route) {
    el.innerHTML = '<h1>' + route.title + '</h1><p class="placeholder">Bu ekran keyingi bosqichda qo‘shiladi.</p>';
  }

  function buildTabbar() {
    tabbar.innerHTML = TABS.map(function (t) {
      return '<button type="button" class="tab" data-route="' + t.route + '" data-tab="' + t.id + '">' + svg(ICONS[t.id]) + t.label + '</button>';
    }).join('');
    tabbar.onclick = function (e) {
      var b = e.target.closest('.tab');
      if (b) go(b.getAttribute('data-route'));
    };
  }

  function go(path) {
    if (location.hash !== '#' + path) location.hash = path;
    else render();
  }

  function parse() {
    var h = location.hash.replace(/^#/, '') || '/';
    var parts = h.split('/').filter(Boolean);
    var base = '/' + (parts[0] || '');
    return { base: base, id: parts[1] || null };
  }

  function render() {
    var p = parse();
    var route = ROUTES[p.base] || ROUTES['/'];
    var tabs = tabbar.querySelectorAll('.tab');
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].getAttribute('data-tab') === route.tab;
      tabs[i].classList.toggle('active', on);
      if (on) tabs[i].setAttribute('aria-current', 'page'); else tabs[i].removeAttribute('aria-current');
    }
    screen.className = 'screen';
    document.querySelector('.app').classList.toggle('no-tabbar', !!route.hideTabbar);
    route.render(screen, route, p.id);
    screen.scrollTop = 0;

    // Telegram "Orqaga" tugmasi: asosiy ekranlardan tashqarida ko'rinadi
    if (tg && tg.BackButton) {
      var isDeep = p.base === '/usta' || p.base === '/buyurtma' || p.base === '/royxat' || p.base === '/profilim' || p.base === '/elon' || p.base === '/loyiha' || p.base === '/loyiha-qosh' || p.base === '/chaqirish';
      if (isDeep) tg.BackButton.show(); else tg.BackButton.hide();
    }
  }

  if (tg && tg.BackButton) tg.BackButton.onClick(function () { history.back(); });

  window.UstaApp = { go: go };
  window.addEventListener('hashchange', render);
  window.UstaI18n.init(function () { buildTabbar(); render(); });
  buildTabbar();
  render();
})();
