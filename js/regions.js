// O'zbekiston hududlari: viloyat -> shaharlar va tumanlar.
// Manba: Wikipedia "Districts of Uzbekistan" (tumanlar) va viloyat markazlari/yirik shaharlar.
// Ro'yxatda yo'q joy bo'lsa, ro'yxatdan o'tishda "Boshqa" tanlanadi.
window.USTA_REGIONS = [
  { name: 'Toshkent shahri', cities: [], districts: ['Bektemir', 'Chilonzor', 'Yashnobod', 'Mirobod', 'Mirzo Ulug‘bek', 'Sergeli', 'Shayxontohur', 'Olmazor', 'Uchtepa', 'Yakkasaroy', 'Yunusobod', 'Yangihayot'] },
  { name: 'Toshkent viloyati', cities: ['Nurafshon', 'Olmaliq', 'Angren', 'Chirchiq', 'Bekobod', 'Ohangaron', 'Yangiyo‘l'], districts: ['Bekobod', 'Bo‘stonliq', 'Bo‘ka', 'Chinoz', 'Qibray', 'Ohangaron', 'Oqqo‘rg‘on', 'Parkent', 'Piskent', 'Quyi Chirchiq', 'Zangiota', 'O‘rta Chirchiq', 'Yangiyo‘l', 'Yuqori Chirchiq', 'Toshkent'] },
  { name: 'Andijon', cities: ['Andijon', 'Xonobod'], districts: ['Andijon', 'Asaka', 'Baliqchi', 'Bo‘ston', 'Buloqboshi', 'Izboskan', 'Jalaquduq', 'Xo‘jaobod', 'Qo‘rg‘ontepa', 'Marhamat', 'Oltinko‘l', 'Paxtaobod', 'Shahrixon', 'Ulug‘nor'] },
  { name: 'Buxoro', cities: ['Buxoro', 'Kogon'], districts: ['Olot', 'Buxoro', 'G‘ijduvon', 'Jondor', 'Kogon', 'Qorako‘l', 'Qorovulbozor', 'Peshku', 'Romitan', 'Shofirkon', 'Vobkent'] },
  { name: 'Farg‘ona', cities: ['Farg‘ona', 'Marg‘ilon', 'Qo‘qon', 'Quvasoy'], districts: ['Oltiariq', 'Bag‘dod', 'Beshariq', 'Buvayda', 'Dang‘ara', 'Farg‘ona', 'Furqat', 'Qo‘shtepa', 'Quva', 'Rishton', 'So‘x', 'Toshloq', 'Uchko‘prik', 'O‘zbekiston', 'Yozyovon'] },
  { name: 'Jizzax', cities: ['Jizzax'], districts: ['Arnasoy', 'Baxmal', 'Do‘stlik', 'Forish', 'G‘allaorol', 'Sharof Rashidov', 'Mirzacho‘l', 'Paxtakor', 'Yangiobod', 'Zomin', 'Zafarobod', 'Zarbdor'] },
  { name: 'Xorazm', cities: ['Urganch', 'Xiva'], districts: ['Bog‘ot', 'Gurlan', 'Xonqa', 'Hazorasp', 'Xiva', 'Qo‘shko‘pir', 'Shovot', 'Urganch', 'Yangiariq', 'Yangibozor', 'Tuproqqal‘a'] },
  { name: 'Namangan', cities: ['Namangan'], districts: ['Chortoq', 'Chust', 'Kosonsoy', 'Mingbuloq', 'Namangan', 'Norin', 'Pop', 'To‘raqo‘rg‘on', 'Uchqo‘rg‘on', 'Uychi', 'Yangiqo‘rg‘on'] },
  { name: 'Navoiy', cities: ['Navoiy', 'Zarafshon'], districts: ['Konimex', 'Qiziltepa', 'Xatirchi', 'Navbahor', 'Karmana', 'Nurota', 'Tomdi', 'Uchquduq'] },
  { name: 'Qashqadaryo', cities: ['Qarshi', 'Shahrisabz'], districts: ['Chiroqchi', 'Dehqonobod', 'G‘uzor', 'Qamashi', 'Qarshi', 'Koson', 'Kasbi', 'Kitob', 'Mirishkor', 'Muborak', 'Nishon', 'Shahrisabz', 'Yakkabog‘', 'Ko‘kdala'] },
  { name: 'Qoraqalpog‘iston', cities: ['Nukus'], districts: ['Amudaryo', 'Beruniy', 'Chimboy', 'Ellikqal‘a', 'Kegeyli', 'Mo‘ynoq', 'Nukus', 'Qanliko‘l', 'Qo‘ng‘irot', 'Qorao‘zak', 'Shumanay', 'Taxtako‘pir', 'To‘rtko‘l', 'Xo‘jayli', 'Taxiatosh', 'Bo‘zatov'] },
  { name: 'Samarqand', cities: ['Samarqand', 'Kattaqo‘rg‘on'], districts: ['Bulung‘ur', 'Ishtixon', 'Jomboy', 'Kattaqo‘rg‘on', 'Qo‘shrabot', 'Narpay', 'Nurobod', 'Oqdaryo', 'Paxtachi', 'Payariq', 'Pastdarg‘om', 'Samarqand', 'Toyloq', 'Urgut'] },
  { name: 'Sirdaryo', cities: ['Guliston', 'Yangiyer', 'Shirin'], districts: ['Oqoltin', 'Boyovut', 'Guliston', 'Xovos', 'Mirzaobod', 'Sardoba', 'Sayxunobod', 'Sirdaryo'] },
  { name: 'Surxondaryo', cities: ['Termiz'], districts: ['Angor', 'Bandixon', 'Boysun', 'Denov', 'Jarqo‘rg‘on', 'Qiziriq', 'Qumqo‘rg‘on', 'Muzrabot', 'Oltinsoy', 'Sariosiyo', 'Sherobod', 'Sho‘rchi', 'Termiz', 'Uzun'] }
];

// Hudud tanlash uchun yordamchilar
window.UstaPlaces = {
  regions: function () { return window.USTA_REGIONS.map(function (r) { return r.name; }); },
  // Tanlangan viloyatdagi shaharlar ("X shahri") va tumanlar ("X tumani") + "Boshqa"
  list: function (region) {
    var r = window.USTA_REGIONS.filter(function (x) { return x.name === region; })[0];
    if (!r) return ['Boshqa'];
    return r.cities.map(function (c) { return c + ' shahri'; })
      .concat(r.districts.map(function (d) { return d + ' tumani'; }), ['Boshqa']);
  }
};
