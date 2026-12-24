// Namunaviy (HAQIQIY EMAS) ma'lumotlar. Ismlar, narxlar, sharhlar, telefonlar o'ylab topilgan.
// Haqiqiy ma'lumot kelganda faqat shu fayl almashtiriladi.
window.USTA_DATA = {
  // Bosh sahifa: ta'mir bosqichlari (rasmlar img/home-1..7.jpg, 8-holat oxirgi rasm ustida)
  // Diqqat: home-7.jpg endi home-6 bilan bir xil (oddiy zamonaviy ta’mir), keyin xonaning tayyor rasmi bilan almashtiriladi.
  homeStages: [
    { title: 'Beton holat', who: 'Boshlanish: bo‘sh korobka' },
    { title: 'Suvoq', who: 'Suvoqchi ishlaydi' },
    { title: 'Elektr ishlari', who: 'Elektrik ishlaydi' },
    { title: 'Potolok va LED', who: 'Gipsokarton ustasi ishlaydi' },
    { title: 'Eshik, moulding, pol', who: 'Plotnik ishlaydi' },
    { title: 'Bo‘yash', who: 'Malyar ishlaydi' },
    { title: 'Tayyor uy', who: 'Tozalash va jihozlash' },
    { title: 'Uy egasi qabul qildi', who: 'Hammasi kelishilgandek' }
  ],
  homeTrust: [
    { label: 'Tasdiqlangan ustalar', d: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z M9 12l2 2 4-4' },
    { label: 'Ish rasmlari bor', d: 'M3 3h18v18H3z M8.5 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z M21 15l-5-5L5 21' },
    { label: 'Narx oldindan', d: 'M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z M7 7h.01' }
  ],
  // Smeta: ish turlari va 1 kv.m uchun ish haqi oralig'i (so'm). Namunaviy, haqiqiy emas.
  // Faqat "Kafel yotqizish" narxi dizaynda berilgan, qolganlari taxminiy to'ldirilgan.
  estimateJobs: [
    // min/max: usta ishi, mmin/mmax: material narxi (1 kv.m uchun, so'm). Hammasi TAXMINIY, bozor narxiga qarab shu yerda tahrirlanadi.
    // mats: 1 kv.m ga umumiy sarf me'yori (taxminiy; aniq sarf mahsulot qadog'ida yoziladi). n: nomi, q: miqdor, u: birlik, pack: bitta qadoq hajmi, pn: qadoq nomi.
    { name: 'Kafel yotqizish', min: 60000, max: 80000, mmin: 120000, mmax: 250000, mats: [
      { n: 'Kafel (10% zaxira bilan)', q: 1.1, u: 'kv.m' }, { n: 'Kafel yelimi', q: 5, u: 'kg', pack: 25, pn: 'qop' },
      { n: 'Fuga (chok to‘ldiruvchi)', q: 0.5, u: 'kg', pack: 2, pn: 'paket' }, { n: 'Grunt', q: 0.2, u: 'l', pack: 10, pn: 'kanistr' }] },
    { name: 'Shpaklyovka', min: 25000, max: 35000, mmin: 15000, mmax: 25000, mats: [
      { n: 'Shpaklyovka (2 qatlam)', q: 1.5, u: 'kg', pack: 25, pn: 'qop' }, { n: 'Grunt', q: 0.15, u: 'l', pack: 10, pn: 'kanistr' }] },
    { name: 'Bo‘yash', min: 15000, max: 25000, mmin: 12000, mmax: 22000, mats: [
      { n: 'Bo‘yoq (2 qatlam)', q: 0.3, u: 'l', pack: 10, pn: 'chelak' }, { n: 'Grunt', q: 0.15, u: 'l', pack: 10, pn: 'kanistr' }] },
    { name: 'Suvoq', min: 35000, max: 55000, mmin: 25000, mmax: 40000, mats: [
      { n: 'Gips suvoq (1,5 sm qalinlik)', q: 13, u: 'kg', pack: 30, pn: 'qop' }, { n: 'Grunt', q: 0.2, u: 'l', pack: 10, pn: 'kanistr' }] },
    { name: 'Gipsokarton', min: 40000, max: 60000, mmin: 50000, mmax: 80000, mats: [
      { n: 'Gipsokarton list', q: 1.1, u: 'kv.m' }, { n: 'Profil', q: 2.5, u: 'm' }, { n: 'Vint', q: 20, u: 'dona' }] },
    { name: 'Pol (styazhka)', min: 30000, max: 50000, mmin: 35000, mmax: 55000, mats: [
      { n: 'Styazhka aralashmasi (5 sm qalinlik)', q: 100, u: 'kg', pack: 40, pn: 'qop' }] },
    { name: 'Laminat yotqizish', min: 20000, max: 35000, mmin: 110000, mmax: 220000, mats: [
      { n: 'Laminat (10% zaxira bilan)', q: 1.1, u: 'kv.m' }, { n: 'Taglik (podlojka)', q: 1.05, u: 'kv.m' }, { n: 'Plintus', q: 0.4, u: 'm' }] },
    { name: 'Oboy yopishtirish', min: 15000, max: 25000, mmin: 40000, mmax: 120000, mats: [
      { n: 'Oboy (10% zaxira bilan)', q: 1.1, u: 'kv.m' }, { n: 'Oboy yelimi', q: 0.01, u: 'qadoq' }] },
    { name: 'Natyajnoy shift', min: 40000, max: 60000, mmin: 70000, mmax: 130000, mats: [
      { n: 'Natyajnoy polotno', q: 1.0, u: 'kv.m' }, { n: 'Profil (xona perimetri bo‘yicha)', q: 0.9, u: 'm' }] }
  ],
  estimateDefaultArea: 24,
  // Buyurtmalar (namunaviy, haqiqiy emas). tone: amber | blue | grey. done: tugagan hisoblanadi.
  orders: [
    { id: 'dilnoza', client: 'Dilnoza', job: 'Kafel yotqizish, 24 kv.m', date: 'Bugun, 14:00', amount: '1 680 000 so‘m', status: 'Avans olindi', tone: 'amber', done: false },
    { id: 'sardor', client: 'Sardor', job: 'Elektr o‘tkazish, 2 xona', date: 'Ertaga, 10:00', amount: '— so‘m', status: 'Zamer', tone: 'blue', done: false },
    {
      id: 'malika', client: 'Malika', job: 'Hammom ta‘miri, 6 kv.m', date: '7/7 bosqich tugadi', amount: '4 800 000 so‘m',
      status: 'Qabulni kutmoqda', tone: 'amber', done: false, detailTitle: 'Hammom ta‘miri', area: '6 kv.m',
      // Namunaviy AI rasmlar. Haqiqiy buyurtmada usta yuklagan rasmlar bo'ladi.
      stages: [
        { title: 'Qora suvoq', who: 'Suvoqchi', date: '8-dekabr', img: 'img/bath-1.jpg' },
        { title: 'Suvoq ishlari', who: 'Suvoqchi', date: '10-dekabr', img: 'img/bath-2.jpg' },
        { title: 'Santexnika va elektr', who: 'Santexnik va elektrik', date: '12-dekabr', img: 'img/bath-3.jpg' },
        { title: 'Gidroizolyatsiya va shift', who: 'Gipsokarton va gidroizolyatsiya ustasi', date: '14-dekabr', img: 'img/bath-4.jpg' },
        { title: 'Kafel yotqizildi', who: 'Plitkachi', date: '16-dekabr', img: 'img/bath-5.jpg' },
        { title: 'Jihozlar o‘rnatildi', who: 'Santexnik', date: '18-dekabr', img: 'img/bath-6.jpg' },
        { title: 'Tayyor hammom', who: 'Elektrik (LED va oyna)', date: '20-dekabr', img: 'img/bath-7.jpg' }
      ]
    },
    { id: 'jasur', client: 'Jasur', job: 'Kanalizatsiya tozalash', date: 'Kecha', amount: '150 000 so‘m', status: 'Topshirildi', tone: 'grey', done: true }
  ],
  // Kasblar. Birinchi 10 tasi (Hammasi bilan) ro'yxatda ko'rinib turadi, qolganlari "Yana" tugmasi ortida.
  categories: ['Hammasi', 'Kvartira ta‘miri (podklyuch)', 'Santexnik', 'Elektrik', 'Kafel', 'Malyar', 'Gipsokarton', 'Shpaklyovka', 'Yordamchi usta', 'Kunlik ishchi', 'Uy yumushlariga yordam', 'Do‘kon xizmatlari',
    'Mebel', 'Suvoqchi', 'Natyajnoy shift', 'Duradgor', 'Eshik va deraza', 'Parket va laminat', 'Payvandchi', 'G‘ishtchi',
    'Tom yopish', 'Konditsioner', 'Isitish va gaz', 'Oboy yopishtirish', 'Maishiy texnika', 'Qulf ustasi', 'Tozalash', 'Boshqa'],
  masters: [
    {
      id: 'aziz-rahimov', name: 'Aziz Rahimov', initials: 'AR',
      trades: ['Santexnik'], jobLabel: 'Santexnik', city: 'Urganch', region: 'Xorazm',
      rating: '4,9', reviewCount: 23, years: 5, priceFrom: '80 000 so‘mdan',
      verified: true, phone: '', telegram: '',
      // Faqat ustaning HAQIQIY ish rasmlari yo'li shu yerga yoziladi. Hozircha yo'q.
      works: [],
      prices: [
        { name: 'Smesitel almashtirish', price: '60 000 so‘m' },
        { name: 'Kanalizatsiya tozalash', price: '150 000 so‘m' },
        { name: 'Suv isitgich ulash', price: '200 000 so‘m' }
      ],
      reviews: [
        { author: 'Dilnoza', when: '2 hafta oldin', stars: 5, text: 'Aytilgan vaqtda keldi, narx kelishilgandek chiqdi.' }
      ]
    },
    {
      id: 'bobur-karimov', name: 'Bobur Karimov', initials: 'BK',
      trades: ['Elektrik'], jobLabel: 'Elektrik', city: 'Xiva', region: 'Xorazm',
      rating: '4,7', reviewCount: 12, years: 3, priceFrom: '60 000 so‘mdan',
      verified: true, phone: '', telegram: '', works: [], prices: [], reviews: []
    },
    {
      id: 'dilshod-yusupov', name: 'Dilshod Yusupov', initials: 'DY',
      trades: ['Kafel', 'Shpaklyovka'], jobLabel: 'Kafel, shpaklyovka', city: 'Xonqa', region: 'Xorazm',
      rating: '4,6', reviewCount: 5, years: 2, priceFrom: '50 000 so‘mdan',
      verified: false, phone: '', telegram: '', works: [], prices: [], reviews: []
    }
  ]
};
