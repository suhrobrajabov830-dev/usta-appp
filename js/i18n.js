// Til: o'zbekcha (asosiy, kodda yozilgan) va ruscha (tarjima shu yerda).
// Ekranlar o'zbekcha matn chizadi, ruscha tanlansa shu fayl matnni almashtiradi.
// Yangi matn qo'shsangiz, ruscha tarjimasini RU lug'atiga yozing.
(function () {
  'use strict';
  var KEY = 'usta_lang';
  var tg = window.Telegram && window.Telegram.WebApp;
  var lang = 'uz';
  var onChange = null;

  // Apostrof va tirnoq turlarini bir xil qiladi, shunda lug'at kalitlari oson yoziladi.
  function norm(s) {
    return String(s).replace(/[\u2018\u2019\u02BB\u02BC`\u00B4]/g, "'").replace(/[\u201C\u201D]/g, '"');
  }

  var RU = {
    // menyu
    "Ustalar": "Мастера", "Smeta": "Смета", "Buyurtmalar": "Заказы", "Profil": "Профиль",
    "Asosiy menyu": "Главное меню", "Orqaga": "Назад", "Xorazm": "Хорезм", "Til": "Язык",
    // umumiy
    "Hammasi": "Все", "Tanlang": "Выберите", "Tasdiqlangan": "Подтверждён", "Tekshirilmoqda": "На проверке",
    "so'm": "сум",
    // bosh sahifa
    "Ishonchli ustani toping, narxni oldindan biling.": "Найдите надёжного мастера, узнайте цену заранее.",
    "Usta topish": "Найти мастера", "Narxni hisoblash": "Рассчитать цену",
    "Tasdiqlangan ustalar": "Проверенные мастера", "Ish rasmlari bor": "Есть фото работ", "Narx oldindan": "Цена заранее",
    "Ta'mir bosqichlari: korobkadan topshirishgacha": "Этапы ремонта: от коробки до сдачи",
    "Beton holat": "Бетон", "Boshlanish: bo'sh korobka": "Начало: пустая коробка",
    "Suvoq": "Штукатурка", "Suvoqchi ishlaydi": "Работает штукатур",
    "Elektr ishlari": "Электрика", "Elektrik ishlaydi": "Работает электрик",
    "Potolok va LED": "Потолок и LED", "Gipsokarton ustasi ishlaydi": "Работает мастер по гипсокартону",
    "Eshik, moulding, pol": "Двери, молдинги, пол", "Plotnik ishlaydi": "Работает плотник",
    "Bo'yash": "Покраска", "Malyar ishlaydi": "Работает маляр",
    "Tayyor uy": "Готовый дом", "Tozalash va jihozlash": "Уборка и расстановка мебели",
    "Uy egasi qabul qildi": "Хозяин принял работу", "Hammasi kelishilgandek": "Всё как договаривались",
    // ustalar
    "Usta toping": "Найдите мастера", "Usta yoki xizmat nomi": "Имя мастера или услуга",
    "Usta yoki xizmat qidirish": "Поиск мастера или услуги", "Mos ustalar": "Подходящие мастера",
    "Hech narsa topilmadi": "Ничего не найдено",
    "Santexnik": "Сантехник", "Elektrik": "Электрик", "Kafel": "Плитка", "Shpaklyovka": "Шпаклёвка",
    "shpaklyovka": "шпаклёвка", "Gipsokarton": "Гипсокартон", "Mebel": "Мебель",
    "Aziz Rahimov": "Азиз Рахимов", "Bobur Karimov": "Бобур Каримов", "Dilshod Yusupov": "Дилшод Юсупов",
    "Urganch": "Ургенч", "Xiva": "Хива", "Xonqa": "Ханка", "Shovot": "Шават", "Bog'ot": "Багат",
    "Qo'shko'pir": "Кошкупыр", "Yangiariq": "Янгиарык", "Gurlan": "Гурлен", "Hazorasp": "Хазарасп", "Boshqa": "Другой",
    // usta profili
    "Usta profili": "Профиль мастера", "Tasdiqlangan: telefoni tekshirilgan": "Подтверждён: телефон проверен",
    "Oldingi ishlar": "Предыдущие работы", "Ish rasmi": "Фото работы", "Narxlar": "Цены", "Sharhlar": "Отзывы",
    "Smesitel almashtirish": "Замена смесителя", "Kanalizatsiya tozalash": "Прочистка канализации",
    "Suv isitgich ulash": "Подключение водонагревателя",
    "Narxlar hali kiritilmagan": "Цены ещё не указаны", "Sharhlar hali yo'q": "Отзывов пока нет",
    "Dilnoza": "Дильноза", "Aytilgan vaqtda keldi, narx kelishilgandek chiqdi.": "Пришёл вовремя, цена вышла как договаривались.",
    "Qo'ng'iroq qilish": "Позвонить", "Telegramda yozish": "Написать в Telegram",
    "Bu usta uchun aloqa ma'lumoti hali kiritilmagan.": "Контактные данные этого мастера ещё не указаны.",
    // smeta
    "Ish narxini taxminan hisoblang": "Примерно рассчитайте стоимость работы", "Ish turi": "Вид работы",
    "Maydon, kv.m": "Площадь, м²", "Taxminiy narx": "Примерная цена", "Material narxi kirmaydi": "Стоимость материалов не включена",
    "Kafel yotqizish": "Укладка плитки", "Pol": "Пол",
    "Bu taxminiy hisob. O'rtacha narx ustalar kiritgan ma'lumotdan olinadi, aniq narxni usta o'lchab aytadi.":
      "Это приблизительный расчёт. Средняя цена берётся из данных, указанных мастерами; точную цену мастер назовёт после замера.",
    "Ustaga yuborish": "Отправить мастеру", "PDF qilib saqlash": "Сохранить в PDF",
    "Ustaga yuborish tez orada qo'shiladi.": "Отправка мастеру скоро появится.",
    // buyurtmalar
    "Mijozlar va ish holati bir joyda": "Клиенты и статус работ в одном месте",
    "Jarayonda": "В работе", "Tugagan": "Завершённые",
    "Sardor": "Сардор", "Malika": "Малика", "Jasur": "Жасур",
    "Elektr o'tkazish": "Прокладка электрики", "Hammom ta'miri": "Ремонт ванной",
    "Bugun": "Сегодня", "Ertaga": "Завтра", "Kecha": "Вчера", "7/7 bosqich tugadi": "7/7 этапов завершено",
    "Avans olindi": "Аванс получен", "Zamer": "Замер", "Qabulni kutmoqda": "Ждёт приёмки",
    "Topshirildi": "Сдано", "Qabul qilindi": "Принято",
    "Yangi buyurtma": "Новый заказ", "Buyurtma yo'q": "Заказов нет",
    "Yangi buyurtma qo'shish tez orada qo'shiladi.": "Добавление нового заказа скоро появится.",
    // buyurtma bosqichlari
    "Orqaga, buyurtmalar ro'yxatiga": "Назад к списку заказов", "Usta yuklagan rasm": "Фото от мастера",
    "Qora suvoq": "Черновая штукатурка", "Suvoq ishlari": "Штукатурные работы",
    "Santexnika va elektr": "Сантехника и электрика", "Gidroizolyatsiya va shift": "Гидроизоляция и потолок",
    "Kafel yotqizildi": "Плитка уложена", "Jihozlar o'rnatildi": "Оборудование установлено", "Tayyor hammom": "Готовая ванная",
    "Suvoqchi": "Штукатур", "Santexnik va elektrik": "Сантехник и электрик",
    "Gipsokarton va gidroizolyatsiya ustasi": "Мастер по гипсокартону и гидроизоляции",
    "Plitkachi": "Плиточник", "Elektrik (LED va oyna)": "Электрик (LED и зеркало)",
    "Rasmlarni ko'rib chiqing. Hammasi kelishilgandek bo'lsa, ishni qabul qiling.": "Просмотрите фото. Если всё как договаривались, примите работу.",
    "Muammo bor": "Есть проблема", "Qabul qilish": "Принять", "Qaytarish": "Отменить",
    "Muammo haqida xabar yuborish tez orada qo'shiladi.": "Сообщение о проблеме скоро появится.",
    // profil va forma
    "Xush kelibsiz": "Добро пожаловать", "Siz ustamisiz?": "Вы мастер?",
    "Ro'yxatdan o'ting: mijozlar sizni topadi, narxlaringiz va ish rasmlaringizni ko'radi.": "Зарегистрируйтесь: клиенты найдут вас и увидят ваши цены и фото работ.",
    "Usta bo'lib ro'yxatdan o'tish": "Зарегистрироваться как мастер", "Arizani ko'rish": "Посмотреть заявку",
    "Ariza qoralamasi shu qurilmada saqlangan. Hali ko'rib chiqishga yuborilmagan.": "Черновик заявки сохранён на этом устройстве. Пока не отправлен на рассмотрение.",
    "Ma'lumotlaringizni to'g'ri kiriting. Ariza tekshirilgandan keyin profilingizda \"Tasdiqlangan\" belgisi chiqadi.":
      "Вводите данные верно. После проверки заявки в вашем профиле появится значок «Подтверждён».",
    "Ism va familiya": "Имя и фамилия", "Kasbi": "Профессия", "Shahar": "Город", "Telefon raqami": "Номер телефона",
    "Telegram nomi": "Имя в Telegram", "Necha yillik tajriba": "Стаж (лет)", "Narxlar (ixtiyoriy)": "Цены (по желанию)",
    "Ish nomi": "Название работы", "Narxi, so'm": "Цена, сум",
    "Ish rasmlarini keyingi qadamda yuborasiz. Faqat o'zingiz bajargan ishlarning haqiqiy rasmlarini yuklang.":
      "Фото работ вы отправите на следующем шаге. Загружайте только настоящие фото своих работ.",
    "Arizani saqlash": "Сохранить заявку", "Raqamni Telegramdan olish": "Взять номер из Telegram",
    "Raqam ulashilmadi. Uni qo'lda kiritishingiz mumkin.": "Номер не передан. Можно ввести его вручную.", "Arizani yuborish": "Отправить заявку",
    "Ismingizni kiriting": "Введите имя", "Kasbni tanlang": "Выберите профессию", "Shaharni tanlang": "Выберите город",
    "Telefonni to'liq kiriting": "Введите номер полностью", "Masalan: @nomingiz": "Например: @имя",
    "Raqam kiriting (0-60)": "Введите число (0-60)",
    "Yuborilmoqda...": "Отправка...", "Ariza yuborilgan. Ko'rib chiqilmoqda.": "Заявка отправлена. Рассматривается.",
    "Ariza yuborildi. Tez orada siz bilan bog'lanamiz.": "Заявка отправлена. Скоро мы свяжемся с вами.",
    "Ariza yaqinda yuborilgan. Bir daqiqadan keyin qayta urinib ko'ring.": "Заявка уже недавно отправлена. Повторите через минуту.",
    "Yuborib bo'lmadi. Birozdan keyin qayta urinib ko'ring.": "Не удалось отправить. Повторите попытку чуть позже.",
    "Yuborib bo'lmadi. Internetni tekshirib, qayta urinib ko'ring.": "Не удалось отправить. Проверьте интернет и повторите.",
    "Ariza shu qurilmada saqlandi. Ko'rib chiqishga yuborish tez orada qo'shiladi.": "Заявка сохранена на этом устройстве. Отправка на рассмотрение скоро появится."
  };

  Object.assign(RU, {
    'Material olish uchun do‘konlar': 'Магазины для покупки материалов', 'Narxlar taxminiy. Aniq narxni do‘kondan so‘rang.': 'Цены примерные. Точную цену уточняйте в магазине.',
    'Tuman yoki shahar': 'Район или город', 'Barcha tumanlar': 'Все районы',
    'Usta chaqirish': 'Вызвать мастера', 'Qaysi usta kerak?': 'Какой мастер нужен?', 'Nima bo‘ldi?': 'Что случилось?',
    'Muammoni qisqa yozing. Rasm ustaga tushunishga yordam beradi.': 'Коротко опишите проблему. Фото поможет мастеру понять.',
    'Masalan: oshxonada kran oqyapti': 'Например: на кухне течёт кран', 'Muammoni qisqacha yozing.': 'Коротко напишите проблему.',
    'Usta qabul qilgach, sizga shu raqamga qo‘ng‘iroq qiladi.': 'Когда мастер примет заказ, он позвонит на этот номер.',
    'Ustalarga yuborish': 'Отправить мастерам', 'Buyurtma yuborildi!': 'Заказ отправлен!', 'Bosh sahifaga': 'На главную',
    'Hozircha bu hududda mos usta topilmadi. Buyurtmangiz saqlandi, tez orada siz bilan bog‘lanamiz.': 'Пока в этом регионе подходящих мастеров нет. Заказ сохранён, мы скоро свяжемся с вами.',
    'Ustalar ro‘yxatini ko‘rish': 'Смотреть список мастеров', 'Buyurtma berish faqat Telegram ichida ishlaydi.': 'Заказ работает только внутри Telegram.',
    'Muammo': 'Проблема', 'Rasm': 'Фото', 'Usta': 'Мастер',
    'Loyihalar': 'Проекты', 'Loyiha': 'Проект', 'Loyiha qo‘shish': 'Добавить проект', '+ Loyiha qo‘shish': '+ Добавить проект',
    'Uy loyihalari, chizmalar va dizayn. Yoqqanini tanlab, muallifga yozing.': 'Проекты домов, чертежи и дизайн. Выберите понравившийся и напишите автору.',
    'Hozircha loyihalar yo‘q. Birinchi bo‘lib qo‘shing!': 'Пока проектов нет. Добавьте первым!',
    'Loyihalar faqat Telegram ichida ko‘rinadi.': 'Проекты видны только внутри Telegram.',
    'Yuklab bo‘lmadi. Internetni tekshiring.': 'Не удалось загрузить. Проверьте интернет.',
    'Rasm yo‘q': 'Нет фото', 'Narx kelishiladi': 'Цена договорная', 'Muallif:': 'Автор:', 'Loyihani o‘chirish': 'Удалить проект',
    'Faqat o‘zingiz yaratgan loyiha rasmlari. 6 tagacha.': 'Только фото ваших проектов. До 6 штук.',
    'Nomi': 'Название', 'Narxi': 'Цена', 'Tavsif': 'Описание', 'Telefon': 'Телефон', 'E‘lon qilish': 'Опубликовать',
    'Masalan: 2 xonali uy dizayni': 'Например: дизайн 2-комнатной квартиры', 'Masalan: 500 000 so‘m': 'Например: 500 000 сум',
    'Nima kiradi? Maydon, uslub, qancha muddatda tayyor bo‘ladi': 'Что входит? Площадь, стиль, срок готовности',
    'Loyiha nomini yozing.': 'Напишите название проекта.', 'Telefon raqamni to‘liq yozing.': 'Введите номер телефона полностью.',
    'Sizda 10 ta loyiha bor. Avval eskisini o‘chiring.': 'У вас уже 10 проектов. Сначала удалите старый.',
    'Yuborib bo‘lmadi. Internetni tekshiring.': 'Не удалось отправить. Проверьте интернет.',
    'Shikoyat qilish': 'Пожаловаться', 'Shikoyat': 'Жалоба', 'Nima bo‘ldi?': 'Что случилось?',
    'Soxta yoki yolg‘on': 'Ложь или обман', 'Yomon xizmat': 'Плохая работа', 'Haqorat yoki spam': 'Оскорбления или спам', 'Boshqa': 'Другое',
    'Rahmat! Shikoyatingiz yuborildi.': 'Спасибо! Жалоба отправлена.', 'Yuborib bo‘lmadi. Keyinroq urinib ko‘ring.': 'Не удалось отправить. Попробуйте позже.',
    "Ishchi kerak": "Нужен работник", "E'lon berish": "Дать объявление", "+ E'lon berish": "+ Дать объявление",
    "E'lonlar faqat Telegram ichida ko'rinadi.": "Объявления видны только внутри Telegram.",
    "E'lonlarni yuklab bo'lmadi. Internetni tekshiring.": "Не удалось загрузить объявления. Проверьте интернет.",
    "Hozircha e'lonlar yo'q": "Пока объявлений нет", "E'lonni o'chirish": "Удалить объявление",
    "O'chirib bo'lmadi. Internetni tekshiring.": "Не удалось удалить. Проверьте интернет.",
    "Ishchi kerakmi? E'lon bering": "Нужен работник? Дайте объявление",
    "Kim kerak?": "Кто нужен?", "Nechta odam kerak?": "Сколько человек нужно?", "Qaysi viloyatda?": "В какой области?",
    "Qaysi tuman yoki shaharda?": "В каком районе или городе?", "Qachon kerak?": "Когда нужно?",
    "Bugun": "Сегодня", "Ertaga": "Завтра", "Shu hafta": "На этой неделе", "Kelishamiz": "По договорённости",
    "10 va undan ko'p": "10 и больше", "Ishchilar sizga shu raqamga qo'ng'iroq qiladi.": "Работники будут звонить вам на этот номер.",
    "Qisqacha izoh": "Короткое пояснение", "Ixtiyoriy. Masalan: \"Kafel ishiga yordamchi kerak\".": "Необязательно. Например: «Нужен помощник для укладки плитки».",
    "Ixtiyoriy. Masalan: “Kafel ishiga yordamchi kerak”.": "Необязательно. Например: «Нужен помощник для укладки плитки».",
    "Kim kerak": "Кто нужен", "Nechta": "Сколько", "Qachon": "Когда", "Izoh": "Пояснение", "E'lonni joylash": "Разместить объявление",
    "E'lon joylandi!": "Объявление размещено!", "Ishchilar sizga qo'ng'iroq qiladi yoki Telegramda yozadi.": "Работники позвонят вам или напишут в Telegram.",
    "E'lonlarga o'tish": "К объявлениям", "Sizda 5 ta e'lon bor. Avval eskisini o'chiring.": "У вас уже 5 объявлений. Сначала удалите старое.",
    "Mening profilim": "Мой профиль", "Narx va rasmlarni tahrirlash": "Изменить цены и фото",
    "Narxlaringiz va ish rasmlaringizni qo'shing: mijozlar ko'proq ishonadi.": "Добавьте цены и фото работ: клиенты будут больше доверять.",
    "Ish rasmlari": "Фото работ", "Faqat o'zingiz bajargan ishlarning haqiqiy rasmlarini qo'shing. 6 tagacha.": "Добавляйте только настоящие фото своих работ. До 6 штук.",
    "Rasm": "Фото", "Narxlar": "Цены", "Ish nomi": "Название работы", "Narxi, so'm": "Цена, сум", "+ Narx qo'shish": "+ Добавить цену",
    "Narxlarni saqlash": "Сохранить цены", "Saqlandi.": "Сохранено.", "O'chirish": "Удалить",
    "Saqlab bo'lmadi. Birozdan keyin qayta urinib ko'ring.": "Не удалось сохранить. Повторите позже.",
    "Saqlab bo'lmadi. Internetni tekshiring.": "Не удалось сохранить. Проверьте интернет.",
    "Rasmni o'chirib bo'lmadi.": "Не удалось удалить фото.", "Rasmni o'qib bo'lmadi. Boshqa rasm tanlang.": "Не удалось прочитать фото. Выберите другое.",
    "Rasmni yuklab bo'lmadi. Birozdan keyin qayta urinib ko'ring.": "Не удалось загрузить фото. Повторите позже.",
    "Rasmni yuklab bo'lmadi. Internetni tekshiring.": "Не удалось загрузить фото. Проверьте интернет.",
    "Ish rasmlari hali yo'q": "Фото работ пока нет", "Ish rasmi": "Фото работы"
  });
  Object.assign(RU, {
    "O'zbekiston": "Узбекистан", "Butun O'zbekiston": "Весь Узбекистан", "Hudud tanlang": "Выберите регион", "Hudud": "Регион",
    "Yana": "Ещё", "Kamroq": "Меньше", "Qaysi viloyatda ishlaysiz?": "В какой области вы работаете?",
    "Qaysi tuman yoki shaharda ishlaysiz?": "В каком районе или городе вы работаете?",
    "Toshkent viloyati": "Ташкентская область", "Andijon": "Андижанская область", "Buxoro": "Бухарская область",
    "Farg'ona": "Ферганская область", "Jizzax": "Джизакская область", "Namangan": "Наманганская область",
    "Navoiy": "Навоийская область", "Qashqadaryo": "Кашкадарьинская область", "Qoraqalpog'iston": "Каракалпакстан",
    "Samarqand": "Самаркандская область", "Sirdaryo": "Сырдарьинская область", "Surxondaryo": "Сурхандарьинская область",
    "Suvoqchi": "Штукатур", "Malyar": "Маляр", "Natyajnoy shift": "Натяжные потолки", "Duradgor": "Плотник",
    "Eshik va deraza": "Двери и окна", "Parket va laminat": "Паркет и ламинат", "Payvandchi": "Сварщик", "G'ishtchi": "Каменщик",
    "Tom yopish": "Кровля", "Konditsioner": "Кондиционеры", "Isitish va gaz": "Отопление и газ", "Oboy yopishtirish": "Поклейка обоев",
    "Maishiy texnika": "Бытовая техника", "Qulf ustasi": "Мастер по замкам", "Tozalash": "Уборка",
    "Kvartira ta‘miri (podklyuch)": "Ремонт квартиры под ключ", "Yordamchi usta": "Помощник мастера", "Uy yumushlariga yordam": "Помощь по дому (уборка и др.)", "Kunlik ishchi": "Разнорабочий (на день)", "Do‘kon xizmatlari": "Услуги для магазинов (ремонт и оснащение)"
  });
  Object.assign(RU, {
    "Kerak bo‘ladigan material": "Необходимые материалы", "Kafel (10% zaxira bilan)": "Плитка (с запасом 10%)", "Kafel yelimi": "Плиточный клей", "Fuga (chok to‘ldiruvchi)": "Затирка (фуга)", "Grunt": "Грунтовка", "Shpaklyovka (2 qatlam)": "Шпатлёвка (2 слоя)", "Bo‘yoq (2 qatlam)": "Краска (2 слоя)", "Gips suvoq (1,5 sm qalinlik)": "Гипсовая штукатурка (слой 1,5 см)", "Gipsokarton list": "Лист гипсокартона", "Profil": "Профиль", "Vint": "Саморезы", "Styazhka aralashmasi (5 sm qalinlik)": "Стяжка (слой 5 см)", "Laminat (10% zaxira bilan)": "Ламинат (с запасом 10%)", "Taglik (podlojka)": "Подложка", "Plintus": "Плинтус", "Oboy (10% zaxira bilan)": "Обои (с запасом 10%)", "Oboy yelimi": "Клей для обоев", "Natyajnoy polotno": "Натяжное полотно", "Profil (xona perimetri bo‘yicha)": "Профиль (по периметру комнаты)", "Sarf me‘yori taxminiy. Aniq miqdor mahsulot qadog‘idagi yozuvga va devor/pol holatiga qarab farq qiladi.": "Нормы расхода примерные. Точное количество зависит от надписи на упаковке и состояния стен/пола.",
    "kv.m": "м²", "kg": "кг", "l": "л", "m": "м", "dona": "шт.", "qop": "меш.", "paket": "пак.", "kanistr": "канистр", "chelak": "вед.", "qadoq": "упак.",
    "Uy haqida": "О доме", "← Bosh sahifaga": "← На главную", "Telefon (ixtiyoriy)": "Телефон (необязательно)", "Maydon, kv.m": "Площадь, м²", "Qavat": "Этажей", "Xona": "Комнат",
    "Jami taxminiy xarajat": "Итого примерные расходы", "Suvoq": "Штукатурка", "Pol (styazhka)": "Пол (стяжка)", "Laminat yotqizish": "Укладка ламината", "Oboy yopishtirish": "Поклейка обоев",
    "Bu taxminiy hisob. Usta ishi va do'kondan olinadigan material narxi alohida ko'rsatilgan. Aniq narxni usta o'lchab aytadi.": "Это примерный расчёт. Работа мастера и материалы из магазина показаны отдельно. Точную цену назовёт мастер после замера.",
    "Yuklanmoqda...": "Загрузка...", "Ustalarni yuklab bo'lmadi. Internetni tekshiring.": "Не удалось загрузить мастеров. Проверьте интернет.",
    "Qayta urinish": "Повторить", "Hozircha ustalar yo'q": "Пока мастеров нет", "Usta bo'lib ro'yxatdan o'ting": "Зарегистрируйтесь как мастер",
    "Yangi usta": "Новый мастер", "Baho bering": "Оцените мастера", "Fikringiz (ixtiyoriy)": "Ваш отзыв (необязательно)",
    "Yuborish": "Отправить", "Bu sizning profilingiz.": "Это ваш профиль.", "Avval yulduzchani bosing.": "Сначала выберите звёзды.",
    "Rahmat! Bahoingiz qabul qilindi.": "Спасибо! Ваша оценка принята.",
    "Bir necha soniyadan keyin qayta urinib ko'ring.": "Повторите через несколько секунд.",
    "Bahoni yuborib bo'lmadi. Keyinroq urinib ko'ring.": "Не удалось отправить оценку. Попробуйте позже."
  });
  Object.assign(RU, {
    "Ismingiz nima?": "Как вас зовут?", "Mijozlar sizni shu ism bilan ko'radi.": "Клиенты увидят вас под этим именем.",
    "Ismingizni yozing": "Напишите имя", "Davom etish": "Продолжить", "Bittasini bosing.": "Нажмите на один вариант.",
    "Qanday ish qilasiz?": "Какую работу вы делаете?", "Qaysi shaharda ishlaysiz?": "В каком городе вы работаете?",
    "Telefon raqamingiz": "Ваш номер телефона", "Mijozlar sizga shu raqamga qo'ng'iroq qiladi.": "Клиенты будут звонить вам на этот номер.",
    "Raqamimni Telegramdan olish": "Взять мой номер из Telegram", "yoki raqamni o'zingiz yozing": "или впишите номер сами",
    "Raqamni to'liq yozing": "Впишите номер полностью",
    "Necha yildan beri ishlaysiz?": "Сколько лет вы работаете?", "1 yildan kam": "Меньше 1 года", "1–3 yil": "1–3 года",
    "3–5 yil": "3–5 лет", "5–10 yil": "5–10 лет", "10 yildan ko'p": "Больше 10 лет",
    "Tekshirib ko'ring": "Проверьте", "Hammasi to'g'rimi? Kerak bo'lsa o'zgartiring.": "Всё верно? При необходимости измените.",
    "O'zgartirish": "Изменить", "Ism": "Имя", "Kasb": "Профессия", "Telefon": "Телефон", "Tajriba": "Опыт",
    "Ariza yuborildi!": "Заявка отправлена!", "Tez orada siz bilan Telegram yoki telefon orqali bog'lanamiz.": "Скоро свяжемся с вами в Telegram или по телефону.",
    "Bosh sahifaga": "На главную", "Siz ustamisiz? Ro'yxatdan o'ting": "Вы мастер? Зарегистрируйтесь"
  });
  var DICT = {};
  Object.keys(RU).forEach(function (k) { DICT[norm(k)] = RU[k]; });

  function plural(n, one, few, many) {
    var a = n % 100, b = n % 10;
    if (a >= 11 && a <= 14) return many;
    if (b === 1) return one;
    if (b >= 2 && b <= 4) return few;
    return many;
  }

  // Joy nomlari (tuman, shahar): lug'atda bo'lmasa lotindan kirillga o'giriladi
  var PLACE = { "Toshkent": "Ташкент", "Buxoro": "Бухара", "Samarqand": "Самарканд", "Farg'ona": "Фергана", "Andijon": "Андижан",
    "Namangan": "Наманган", "Qarshi": "Карши", "Termiz": "Термез", "Jizzax": "Джизак", "Navoiy": "Навои", "Nukus": "Нукус",
    "Guliston": "Гулистан", "Urganch": "Ургенч", "Xiva": "Хива", "Qo'qon": "Коканд", "Marg'ilon": "Маргилан",
    "Shahrisabz": "Шахрисабз", "Chirchiq": "Чирчик", "Olmaliq": "Алмалык", "Bekobod": "Бекабад", "Nurafshon": "Нурафшан",
    "Zarafshon": "Зарафшан", "Kattaqo'rg'on": "Каттакурган", "Denov": "Денау", "Xonobod": "Ханабад", "Yangiyo'l": "Янгиюль",
    "Quvasoy": "Кувасай", "Yangiyer": "Янгиер", "Shirin": "Ширин", "Kogon": "Каган", "Angren": "Ангрен", "Ohangaron": "Ахангаран" };
  function translit(w) {
    var t = norm(w).toLowerCase();
    var map = [["o'", 'о'], ["g'", 'г'], ['sh', 'ш'], ['ch', 'ч'], ['ng', 'нг'], ['ya', 'я'], ['yu', 'ю'], ['yo', 'йо'], ['ye', 'е'],
      ['a', 'а'], ['b', 'б'], ['d', 'д'], ['e', 'е'], ['f', 'ф'], ['g', 'г'], ['h', 'х'], ['i', 'и'], ['j', 'дж'], ['k', 'к'],
      ['l', 'л'], ['m', 'м'], ['n', 'н'], ['o', 'о'], ['p', 'п'], ['q', 'к'], ['r', 'р'], ['s', 'с'], ['t', 'т'], ['u', 'у'],
      ['v', 'в'], ['x', 'х'], ['y', 'й'], ['z', 'з'], ["'", '']];
    var out = '', i = 0;
    while (i < t.length) {
      var hit = false;
      for (var k = 0; k < map.length; k++) {
        if (t.substr(i, map[k][0].length) === map[k][0]) {
          var r = map[k][1];
          if (map[k][0] === 'e' && (i === 0 || t.charAt(i - 1) === ' ')) r = 'э';
          out += r; i += map[k][0].length; hit = true; break;
        }
      }
      if (!hit) { out += t.charAt(i); i++; }
    }
    return out.replace(/(^|[\s-])([а-яё])/g, function (m, a, b) { return a + b.toUpperCase(); });
  }
  function place(name) { return PLACE[name] || translit(name); }

  var MONTHS = { dekabr: 'декабря' };
  var PATTERNS = [
    [/^Buyurtma (\d+) ta ustaga yuborildi\./, function (m) { return 'Заказ отправлен ' + m[1] + ' мастерам. Мастер, принявший заказ, напишет вам в Telegram и позвонит.'; }],
    [/^(\d+) ta$/, function (m) { return m[1] + ' чел.'; }],
    [/^(\d+) kishi$/, function (m) { return m[1] + ' чел.'; }],
    [/^([^·,]+) shahri$/, function (m) { return 'г. ' + place(m[1]); }],
    [/^([^·,]+) tumani$/, function (m) { return 'район ' + place(m[1]); }],
    [/^([\d ]+|—) so'mdan$/, function (m) { return 'от ' + m[1] + ' сум'; }],
    [/^([\d ]+|—) so'm$/, function (m) { return m[1] + ' сум'; }],
    [/^\((\d+) sharh\)$/, function (m) { return '(' + m[1] + ' ' + plural(+m[1], 'отзыв', 'отзыва', 'отзывов') + ')'; }],
    [/^· (\d+) sharh · (\d+) yil tajriba$/, function (m) {
      return '· ' + m[1] + ' ' + plural(+m[1], 'отзыв', 'отзыва', 'отзывов') + ' · ' + m[2] + ' ' + plural(+m[2], 'год', 'года', 'лет') + ' опыта';
    }],
    [/^Yangi usta · (\d+) yil tajriba$/, function (m) { return 'Новый мастер · ' + m[1] + ' ' + plural(+m[1], 'год', 'года', 'лет') + ' опыта'; }],
    [/^(\d+) hafta oldin$/, function (m) { return m[1] + ' ' + plural(+m[1], 'неделю', 'недели', 'недель') + ' назад'; }],
    [/^(\d+(?:[.,]\d+)?) kv\.m$/, function (m) { return m[1] + ' м²'; }],
    [/^(\d+) xona$/, function (m) { return m[1] + ' ' + plural(+m[1], 'комната', 'комнаты', 'комнат'); }],
    [/^Usta ishi: (.+) so'm$/, function (m) { return 'Работа мастера: ' + m[1] + ' сум'; }],
    [/^Material \(do'kondan\): (.+) so'm$/, function (m) { return 'Материалы (из магазина): ' + m[1] + ' сум'; }],
    [/^Bosqich (\d+\/\d+)$/, function (m) { return 'Этап ' + m[1]; }],
    [/^Hamma (\d+) bosqich tugadi$/, function (m) { return 'Все ' + m[1] + ' ' + plural(+m[1], 'этап', 'этапа', 'этапов') + ' завершены'; }],
    [/^Usta: (.+)$/, function (m) { return 'Мастер: ' + tr(m[1]); }],
    [/^(\d+)-bosqich: (.+)$/, function (m) { return m[1] + '-й этап: ' + tr(m[2]); }],
    [/^(\d+)-dekabr$/, function (m) { return m[1] + ' ' + MONTHS.dekabr; }],
    [/^(\d+) yulduz$/, function (m) { return m[1] + ' ' + plural(+m[1], 'звезда', 'звезды', 'звёзд'); }],
    [/^(\d+) \/ (\d+): (.+)$/, function (m) { return m[1] + ' / ' + m[2] + ': ' + tr(m[3]); }],
    [/^(\d+)-ish nomi$/, function (m) { return 'Название ' + m[1] + '-й работы'; }],
    [/^(\d+)-ish narxi$/, function (m) { return 'Цена ' + m[1] + '-й работы'; }]
  ];

  // Bitta matnni ruschaga o'giradi (topilmasa o'zini qaytaradi)
  function tr(text) {
    var s = norm(text), lead = s.match(/^\s*/)[0], tail = s.match(/\s*$/)[0], core = s.trim();
    if (!core) return text;
    var out = translateCore(core);
    return out === core ? text : lead + out + tail;
  }
  function translateCore(core) {
    if (DICT.hasOwnProperty(core)) return DICT[core];
    for (var i = 0; i < PATTERNS.length; i++) {
      var m = core.match(PATTERNS[i][0]);
      if (m) return PATTERNS[i][1](m);
    }
    var seps = [' · ', ', '];
    for (var j = 0; j < seps.length; j++) {
      if (core.indexOf(seps[j]) !== -1) {
        return core.split(seps[j]).map(function (p) { return translateCore(p); }).join(seps[j]);
      }
    }
    return core;
  }

  var ATTRS = ['placeholder', 'aria-label', 'aria-valuetext', 'title'];

  function walk(node) {
    if (lang !== 'ru' || !node) return;
    if (node.nodeType === 3) {
      var v = tr(node.nodeValue);
      if (v !== node.nodeValue) node.nodeValue = v;
      return;
    }
    if (node.nodeType !== 1) return;
    var tag = node.tagName;
    if (tag === 'SCRIPT' || tag === 'STYLE' || node.hasAttribute('data-no-i18n')) return;
    if (node.hasAttribute('data-ru-html')) {
      node.innerHTML = node.getAttribute('data-ru-html');
      node.removeAttribute('data-ru-html');
      return;
    }
    ATTRS.forEach(function (a) {
      if (node.hasAttribute(a)) {
        var cur = node.getAttribute(a), nv = tr(cur);
        if (nv !== cur) node.setAttribute(a, nv);
      }
    });
    for (var c = node.firstChild; c; c = c.nextSibling) walk(c);
  }

  function observe() {
    var obs = new MutationObserver(function (records) {
      if (lang !== 'ru') return;
      records.forEach(function (r) {
        if (r.type === 'childList') { for (var i = 0; i < r.addedNodes.length; i++) walk(r.addedNodes[i]); }
        else if (r.type === 'characterData') walk(r.target);
        else if (r.type === 'attributes') walk(r.target);
      });
    });
    ['screen', 'tabbar'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) obs.observe(el, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    });
  }

  function setLang(l, silent) {
    lang = l === 'ru' ? 'ru' : 'uz';
    try { localStorage.setItem(KEY, lang); } catch (e) {}
    document.documentElement.lang = lang;
    if (!silent && onChange) onChange();
    walk(document.getElementById('tabbar'));
  }

  function init(cb) {
    onChange = cb;
    var saved = null;
    try { saved = localStorage.getItem(KEY); } catch (e) {}
    var user = tg && tg.initDataUnsafe && tg.initDataUnsafe.user;
    var guess = user && user.language_code === 'ru' ? 'ru' : 'uz';
    lang = saved === 'ru' || saved === 'uz' ? saved : guess;
    document.documentElement.lang = lang;
    observe();
    walk(document.getElementById('tabbar'));
  }

  // Ekran tepasidagi "UZ | RU" almashtirgich (tema: 'dark' rasm ustida, 'light' oddiy fonda)
  function switcherHTML(theme) {
    return '<div class="lsw ' + theme + '" data-no-i18n="1" role="group" aria-label="Til / Язык">' +
      ['uz', 'ru'].map(function (l) {
        return '<button type="button" data-setlang="' + l + '" class="' + (lang === l ? 'on' : '') + '" aria-pressed="' + (lang === l) + '">' + l.toUpperCase() + '</button>';
      }).join('') + '</div>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-setlang]');
    if (b && b.getAttribute('data-setlang') !== lang) setLang(b.getAttribute('data-setlang'));
  });

  window.UstaI18n = {
    switcher: switcherHTML,
    init: init, setLang: setLang,
    lang: function () { return lang; },
    // Dastur ichidan chaqiriladigan xabarlar uchun (alert va h.k.)
    t: function (s) { return lang === 'ru' ? tr(s) : s; },
    apply: function (root) { walk(root); }
  };
})();
