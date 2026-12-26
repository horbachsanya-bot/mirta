# Канали продажів в українських CRM для онлайн-продавців (стан на грудень 2026)

Примітка щодо методу. Позначки достовірності в тексті:
- **[офіц. сторінка]** — сторінку продукту відкрито й прочитано напряму.
- **[офіц. домен, фрагмент пошуку]** — твердження взяте з пошукового фрагмента сторінки на домені продукту; саму сторінку відкрити не вдалося (HTTP 429/404).
- **[стороннє]** — огляд, медіа або сторонній конектор.
Сторінки інтеграцій SalesDrive і Sitniks повертали HTTP 429, тож їх не прочитано напряму. Сторінки показують логотипи/назви, але майже ніде не кажуть, що саме синхронізується — це окрема прогалина.

## 1. Маркетплейси по кожному продукту

### Takeaway
Prom і Rozetka є у 9 з 10 продуктів, для яких знайшлися дані (немає лише в NetHunt). Друге кільце — Kasta, Allo, Епіцентр, OLX (5–6 з 10). Etsy/eBay/Amazon має лише KeyCRM, SalesDrive (без Amazon) і OneBox; AliExpress, Allegro, eMAG, Kaufland, Temu, TikTok Shop, Makeup, Shafa, Bigl не знайдено в жодного.

### Cited Findings
- **KeyCRM** [офіц. сторінка]: Etsy, eBay, Amazon, Rozetka, Prom, Allo, Епіцентр, Kasta, OLX, RIA.com (запчастини). Окремо лід-форми Facebook Leads і TikTok Leads. — [keycrm.app/integrations](https://keycrm.app/integrations)
- **SalesDrive** [офіц. домен, фрагмент пошуку]: Prom, Rozetka, Епіцентр, Kasta, OLX, Алло, Eva, Zakupka, Monomarket, Hubber, Etsy, eBay (перелік зі сторінки «Про нас»; головна називає Rozetka, Prom, Епіцентр, Kasta, Алло, Eva, Zakupka, Hubber). — [salesdrive.ua/about-us](https://salesdrive.ua/about-us/), [salesdrive.ua/features/integrations](https://salesdrive.ua/features/integrations/)
- SalesDrive: Kasta й eBay додано у 2022 році [стороннє, пресреліз]. — [news.liga.net](https://news.liga.net/all/pr/kak-izmenilsya-reyting-crm-v-ukraine-za-vremya-voyny-v-2022-godu)
- **KeepinCRM** [офіц. сторінка, головна; групування моє]: Rozetka, Prom, Zakupivli.Pro, Allo, Епіцентр, Kasta, OLX, Hubber, F.ua. Сторінка інтеграцій: keepincrm.com/modulnist (не відкривав). — [keepincrm.com](https://keepincrm.com/)
- **Asteril** [офіц. сторінка]: Prom.ua, Rozetka, Епіцентр, Kasta, Allo, EVA, Maudau, Shop Express, Zakupka.com, Hubber, Allbiz, Skidka.ua, TyreClub. — [asteril.com/integrations](https://asteril.com/integrations/)
- **HugeProfit** [офіц. сторінка]: Prom, Rozetka, Епіцентр, Kasta — замовлення + залишки + ціни; OLX — лише чати; Etsy — лише в підписі до скриншота, без опису. — [h-profit.com/?p=10840](https://h-profit.com/?p=10840)
- **OneBox** [офіц. домен, фрагмент пошуку]: Rozetka, Prom.ua, Allo, Amazon, eBay, Etsy «та інші»; вбудовані Hotline і Price.ua. Епіцентр у результатах не знайдено. — [1b.app/ua/crm-for/store-online-stores](https://1b.app/ua/crm-for/store-online-stores/), [1b.app/de/integrations](https://1b.app/de/integrations/), [1b.app/ua/app/rozetka](https://1b.app/ua/app/rozetka/)
- **Uspacy** [офіц. домен, фрагмент пошуку]: Prom, Rozetka, ALLO, Kasta — через «Крамницю застосунків» Uspacy; є також RozetkaPay. — [uspacy.com/features/integrations](https://uspacy.com/features/integrations/), [стаття про Rozetka](https://uspacy.ua/blog/integration-crm-rozetka-how-simplify-work-seller-marketplace/), [стаття про Prom](https://uspacy.ua/blog/how-connect-crm-promua-instructions-configuration-and-integration-capabilities/)
- **Perfectum CRM** [офіц. сторінка, сітка логотипів]: Prom, Rozetka, Amazon; у версії Retail згадано «інтеграцію з маркетплейсами» без назв. — [perfectum.ua](https://perfectum.ua/)
- **LP-CRM** [офіц. домен, блог, фрагмент пошуку; матеріалам 1–3+ роки]: Prom і Rozetka — автоматичне отримання замовлень, вбудований модуль, кілька кабінетів, безкоштовно. На головній сторінці названо лише Нову Пошту. — [блог LP-CRM, порівняння з KeyCRM](https://blog.lp-crm.biz/crm-system/keycrm-chi-lp-crm-yaka-crm-krashha-dlya-biznesu/), [lp-crm.biz](https://lp-crm.biz/)
- **NetHunt CRM** [офіц. сторінка]: з маркетплейсів лише OLX; Prom згадано тільки як приклад у формі, Rozetka немає. Це B2B-CRM у Gmail, не інструмент обробки замовлень. — [nethunt.ua/integrations](https://nethunt.ua/integrations)
- **Sitniks CRM**: конкретних маркетплейсів підтвердити не вдалося. Сторонні сторінки кажуть лише загально, що вона «об'єднує соцмережі, месенджери, маркетплейси та онлайн-магазини». — [Viber for Business](https://www.forbusiness.viber.com/en/messaging-partners.old/sitniks-crm/), [Interfax (промо)](https://interfax.com.ua/news/promo/1063797.html)
- Сторонній огляд (без розкритої методології, читається як промо, 7 травня 2026) називає KeyCRM продуктом із «найглибшою зв'язкою з Amazon, Etsy та локальними майданчиками». — [fakty.com.ua](https://fakty.com.ua/ua/ukraine/20260507-5-crm-system-dlya-internet-magazynu-2026-shho-obyrayut-prodavtsi-na-prom-i-rozetka-v-ukrayini/)

### Inferences
- Зведена частота серед 10 продуктів із даними (KeyCRM, SalesDrive, KeepinCRM, Asteril, HugeProfit, OneBox, Uspacy, Perfectum, LP-CRM, NetHunt): Prom 9, Rozetka 9, Kasta 6, Allo 6, Епіцентр 5, OLX 5 (у HugeProfit лише чати), Hubber 3, Etsy 3 (+1 непідтверджено), eBay 3, Amazon 3, Zakupka 2, EVA 2; по одному — Maudau, Monomarket, Zakupivli.Pro, RIA.com, F.ua, Allbiz, Skidka.ua, TyreClub.
- Міжнародні майданчики — це вузька ніша: повний набір Etsy + eBay + Amazon офіційно показує лише KeyCRM (і OneBox, за власним твердженням).
- F.ua в переліку KeepinCRM, імовірно, застарів (див. розділ 4).

### Gaps
- Sitniks: офіційну сторінку інтеграцій прочитати не вдалося (429); перелік маркетплейсів невідомий.
- SalesDrive: повний офіційний перелік не прочитано напряму, лише фрагменти пошуку.
- Жодного підтвердження AliExpress, Allegro, eMAG, Kaufland, Temu, TikTok Shop, Makeup, Shafa, Bigl у будь-якому продукті; це «не знайдено», а не «точно немає».

## 2. Платформи магазинів, конструктори сайтів і прайс-агрегатори

### Takeaway
Стандарт — Хорошоп, OpenCart і WordPress/WooCommerce; Shopify, Shop-Express, Magento, PrestaShop — у половини. Прайс-агрегатори (Hotline, Price.ua) знайдено лише в OneBox; Google Merchant і каталог Facebook/Instagram як інтеграцію не показує ніхто.

### Cited Findings
- **KeyCRM** [офіц. сторінка]: Shopify, Weblium, Webflow, Хорошоп, Shop-Express, WordPress, OpenCart, WIX, Magento, PrestaShop, CS.cart, OkayCMS, Tilda. — [keycrm.app/integrations](https://keycrm.app/integrations)
- **SalesDrive** [офіц. домен, фрагмент пошуку]: OpenCart, WordPress/WooCommerce (власний плагін), Хорошоп, Weblium, Shopify, PrestaShop, Wix, OkayCMS. — [salesdrive.ua/features/integrations](https://salesdrive.ua/features/integrations/), [WooCommerce](https://salesdrive.ua/blog/woocommerce-wordpress-integration-crm/), [Хорошоп](https://salesdrive.ua/blog/integration-horoshop-crm-salesdrive/)
- **KeepinCRM** [офіц. сторінка]: Хорошоп, WooCommerce, Contact Form 7, Weblium, Webflow, Wix, OpenCart, Simpla CMS, Magento, Joomla CMS; Shop-Express теж у переліку. — [keepincrm.com](https://keepincrm.com/)
- **Asteril** [офіц. сторінка]: Хорошоп, Shopify, Tilda, OpenCart, WooCommerce, OkayCMS, PrestaShop, Magento, InSales, Flexbe, Wezom CMS, Advantshop CMS, посадкові сторінки, Facebook Lead Ads. Агрегаторів цін немає. — [asteril.com/integrations](https://asteril.com/integrations/)
- **HugeProfit** [офіц. сторінка]: Хорошоп, Shop-Express, WooCommerce (плагін на WordPress.org), OpenCart. — [h-profit.com/?p=10840](https://h-profit.com/?p=10840), [wordpress.org/plugins/hugeprofit](https://wordpress.org/plugins/hugeprofit/)
- **Perfectum CRM** [офіц. сторінка]: PrestaShop, CodeIgniter, Joomla, Laravel, Magento, MODX, OpenCart, OWOX Engine, WordPress, Yii, Shop-Express, Хорошоп. — [perfectum.ua/store/integration](https://perfectum.ua/store/integration)
- **Uspacy** [офіц. домен, фрагмент пошуку]: Хорошоп (замовлення створює контакт і угоду; кілька магазинів в одному просторі). — [uspacy.ua, стаття про Хорошоп](https://uspacy.ua/blog/what-changes-operation-online-store-when-khoroshop-and-crm-work-one-system/)
- **OneBox** [офіц. домен, фрагмент пошуку]: вбудовані інтеграції з Hotline і Price.ua. — [1b.app/de/integrations](https://1b.app/de/integrations/), [1b.app/ua/crm-for/store-online-stores](https://1b.app/ua/crm-for/store-online-stores/)
- **Sitniks** [офіц. домен, стара версія сайту v1, дата невідома]: Хорошоп, OpenCart, Shopify — як додаткові платні опції. — [v1.sitniks.com/tarif](https://v1.sitniks.com/tarif)
- **NetHunt**: Shopify і WooCommerce не згадано. — [nethunt.ua/integrations](https://nethunt.ua/integrations)
- **LP-CRM**: Хорошоп згадано лише в загальних фразах, Shopify — тільки через ApiX-Drive. — [блог LP-CRM](https://blog.lp-crm.biz/crm-system/yak-obrati-crm-dlya-internet-magazinu/), [apix-drive.com](https://apix-drive.com/ua/lp-crm/shopify)

### Inferences
- Частота (з 8 продуктів, що мають e-commerce-платформи: KeyCRM, SalesDrive, KeepinCRM, Asteril, HugeProfit, Perfectum, Uspacy, Sitniks): Хорошоп 8, OpenCart 7, WordPress/WooCommerce 6, Shop-Express 5, Shopify 4, Magento 4, PrestaShop 4, Weblium 3, Wix 3, OkayCMS 3, Tilda 2, Webflow 2, CS-Cart 1.
- Хорошоп — фактично обов'язковий локальний канал; Shopify — ознака орієнтації на експорт.

### Gaps
- Google Merchant, каталог Facebook/Instagram, Hotline (крім OneBox): жодної офіційної згадки не знайдено. Можливо, це робиться через товарні фіди (XML/YML), але джерела цього не підтверджують.
- «Сайт на Prom» як окрему інтеграцію ніхто не виділяє — вона, найімовірніше, входить в інтеграцію з Prom (не перевірено).

## 3. Що саме синхронізується: замовлення, залишки, ціни, API, конектори

### Takeaway
Сторінки інтеграцій здебільшого показують лише назви; детально глибину розписує тільки HugeProfit (замовлення + залишки + ціни для Prom, Rozetka, Епіцентр, Kasta). Для решти надійно підтверджено імпорт замовлень, а синхронізація залишків — частково й переважно зі сторонніх джерел.

### Cited Findings
- **HugeProfit** [офіц. сторінка]: Prom — замовлення, кількість, ціна й акції; Rozetka — замовлення, кількість, лише поточна ціна; Епіцентр — замовлення, лише наявність (є/немає), ціна і стара ціна; Kasta — замовлення, кількість, ціна, стара ціна, промо; OLX — лише чати. — [h-profit.com/?p=10840](https://h-profit.com/?p=10840)
- HugeProfit і Хорошоп: товари зв'язуються за артикулом (SKU); різні артикули — зв'язку немає [фрагмент пошуку з офіц. блогу]. — [h-profit.com](https://h-profit.com/?p=4581)
- **KeyCRM** [офіц. сторінка]: про синхронізацію залишків чи цін нічого; є лише «авто-подвязка товаров из маркетплейсов» (зіставлення товарів). — [keycrm.app/integrations](https://keycrm.app/integrations)
- **Asteril** [офіц. сторінка]: імпорт замовлень описано для більшості майданчиків (Prom, Rozetka, Епіцентр, Хорошоп, Tilda), статуси й ТТН передаються; «каталог» згадано для Prom, Rozetka, Kasta, Hubber, Хорошоп без напрямку обміну. — [asteril.com/integrations](https://asteril.com/integrations/)
- **OneBox + Rozetka** [офіц. домен, фрагмент пошуку]: імпорт замовлень, двостороння синхронізація товарів, способи доставки/оплати, ТТН. — [1b.app/ua/app/rozetka](https://1b.app/ua/app/rozetka/)
- OneBox: користувач на форумі писав, що ТТН Rozetka Delivery для замовлень із Prom доводиться прикріплювати вручну (допис приблизно 3-місячної давності на момент пошуку). — [форум OneBox](https://1b.app/ua/forum/logistics-and-delivery-management/20539-chi-bude-dorobka-rozetka-delivery-dlya-avtomatizatsii-z-prom-/)
- **Uspacy** [офіц. домен, фрагмент пошуку]: Rozetka — логін/пароль або токен кабінету продавця, зіставлення за SKU; Prom — API-ключ; підключення через Крамницю застосунків, є відкритий API. — [Rozetka](https://uspacy.ua/blog/integration-crm-rozetka-how-simplify-work-seller-marketplace/), [Prom](https://uspacy.ua/blog/how-connect-crm-promua-instructions-configuration-and-integration-capabilities/), [Крамниця](https://uspacy.ua/support/knowledgebase/kramnytsya-uspacy/)
- **SalesDrive** [стороннє, кейс фрилансера]: двостороння синхронізація через API, замовлення з Prom і Rozetka в одному вікні, залишки в реальному часі. — [freelancehunt.com](https://freelancehunt.com/en/showcase/work/launch-vitamin-brand/2051392.html)
- **Сторонні конектори (ApiX-Drive)** [стороннє]: KeepinCRM↔Prom (ТТН, статус, повідомлення), KeepinCRM↔Rozetka (оновити замовлення), LP-CRM↔Prom/Rozetka/Shopify, OneBox↔Prom/Rozetka. — [KeepinCRM+Prom](https://apix-drive.com/ua/keepincrm/prom), [LP-CRM+Prom](https://apix-drive.com/ua/lp-crm/prom), [OneBox+Rozetka](https://apix-drive.com/ua/crm-onebox/rozetka)
- KeyCRM і Asteril самі показують ApiX-Drive серед інтеграцій; Asteril ще й Integromat (Make) і власний API. NetHunt називає Zapier, Make, Apiant. — [keycrm.app/integrations](https://keycrm.app/integrations), [asteril.com/integrations](https://asteril.com/integrations/), [nethunt.ua/integrations](https://nethunt.ua/integrations)
- Орієнтир поза вибіркою (SendPulse CRM, українська команда): Rozetka — товари в обидва боки, замовлення кожні 15 хвилин; Prom — напрям синхронізації на вибір [фрагмент пошуку]. — [sendpulse.com](https://sendpulse.com/ru/knowledge-base/app-directory/rozetka)

### Inferences
- Три рівні глибини: (1) лише замовлення + статус/ТТН назад — базовий рівень майже всюди; (2) + залишки й ціни — складські продукти (HugeProfit, OneBox, імовірно SalesDrive і KeyCRM); (3) лише через конектор/API — універсальні CRM (NetHunt, частково LP-CRM, Uspacy через застосунки).
- Епіцентр приймає лише «є/немає», а не кількість (за HugeProfit) — це варто показати в інтерфейсі статусів по каналах.
- Зіставлення за SKU — спільний механізм у HugeProfit і Uspacy.

### Gaps
- KeyCRM, SalesDrive, KeepinCRM: офіційної таблиці «що синхронізується по кожному каналу» не знайдено; довідкові центри не читав.
- Частоту обміну (інтервали) офіційно не наводить ніхто з вибірки.

## 4. Які маркетплейси найважливіші у 2025–2026, цифри, зміни

### Takeaway
За обігом лідирує Rozetka (група Rozetka–EVO, до якої входить Prom), за трафіком — OLX; далі Prom, Епіцентр, Allo, Maudau, Kasta. Підтверджена зміна — тихе зникнення F.ua на початку 2026; з'являються нові майданчики (маркетплейс Comfy, вересень 2026).

### Cited Findings
- Українці купили онлайн товарів на 256 млрд грн у 2025 (+7% р/р, дані WayForPay); топ-10 майданчиків — 38,4%, або 98,3 млрд грн. №1 за виручкою Rozetka, №2 Comfy з розривом «більше ніж удвічі»; лідер за трафіком OLX — близько 649 млн відвідувань з України за 2025 (Promodo). Рейтинг опубліковано 29 липня 2026. — [Forbes Ukraine](https://forbes.ua/ratings/10-naybilshikh-e-commerce-maydanchikiv-ukraini-29072026-40733)
- Група Rozetka–EVO завершила 2025 рік з оборотом понад 110 млрд грн (заголовок новини від 16 березня 2026; статтю не відкривав). — [Forbes Ukraine](https://forbes.ua/news/grupa-rozetka-evo-zavershila-2025-y-iz-oborotom-ponad-110-mlrd-grn-16032026-36843)
- Rozetka: 30,2 млрд грн виручки за січень–вересень 2025, близько 76% сукупної виручки топ-10 онлайн-ритейлерів [фрагмент пошуку]. — [Interfax-Україна](https://interfax.com.ua/news/economic/1179198.html)
- Rozetka: «понад 80 мільйонів відвідувань на місяць», разом із Prom «майже 50% українського онлайн-ринку» — слова співзасновниці, 2026. — [dev.ua](https://dev.ua/news/liudyna-iaka-zamovliaie-kavu-v-kramatorsk-holosuie-za-zhyttia-iryna-chechetkina-pro-hlobalnyi-e-commerce-shi-personalizatsiiu-ta-fenomen-ukrainskoho-ryteilu-1782395875)
- Трафік за вереснем 2025 (SimilarWeb, за статтею від 30 червня 2026): Rozetka ~45,4 млн на місяць; Prom 32,9 млн; Епіцентр ~14,5 млн (дата не вказана); Allo 2,25 млн; Maudau понад 2 млн (дата не вказана). У статті є внутрішні розбіжності щодо комісій і метрики Rozetka. — [sendpulse.ua/blog/marketplaces](https://sendpulse.ua/blog/marketplaces)
- Умови для продавців (та сама стаття): Rozetka — 120 грн/міс + комісія 3–27%; Епіцентр — 120 грн/міс + 5–25%; Allo — 120 грн/міс з 5 березня 2025 + 3–25%; Prom — тариф від 7 500 грн/рік (в таблиці 5 900). — [sendpulse.ua/blog/marketplaces](https://sendpulse.ua/blog/marketplaces)
- Prom (власні дані): близько 60 тис. підприємців-продавців, 6 млн покупців, понад 120 млн товарів [фрагмент пошуку]. — [prom.ua/about_us](https://prom.ua/about_us)
- Prom: близько 70 тис. замовлень на день; абонплата від 3 750 грн, комісія 1–18% [стороннє, фрагмент пошуку]. — [The Page](https://thepage.ua/ua/economy/skilki-vitrachayut-prodavci-na-marketplejsah-komisiya-abonplati-reklama)
- Bigl.ua: понад 38 000 продавців, входить в екосистему Prom (сторінка без дати); група EVO також має Shafa, Satu, Kabanchik [фрагмент пошуку]. — [bigl.ua/about_us](https://bigl.ua/about_us)
- Опитування покупців 2026: найчастіше називали Rozetka, далі EVA, OLX, Prom, Temu; серед лідерів за активністю покупців також Епіцентр, Allo, Makeup, Kasta. — [The Page](https://thepage.ua/ua/news/sho-ukrayinci-kupuyut-onlajn-u-2026-roci)
- **Зміна:** F.ua зник без оголошення, адреса перенаправляє на Епіцентр; «Епіцентр К» заявив, що магазин йому не належить, а редирект — партнерська угода (3 лютого 2026). — [ITC.ua](https://itc.ua/news/gde-delsya-f-ua-v-sety-rassleduyut-tyhuyu-smert-togo-samogo-magazyna/)
- **Зміна:** Pampik (Fozzy Group) закривається як окремий проєкт з 31 січня 2026, категорія переходить до Maudau. — [Forbes Ukraine](https://forbes.ua/news/fozzy-group-zakrie-odin-zi-svoikh-biznesiv-na-pochatku-2026-go-pampik-obednayut-z-maudau-30122025-35191)
- **Нове:** Comfy запускає маркетплейс із товарами партнерів (новина від 23 вересня 2026; відома лише за заголовком). — [Forbes Ukraine](https://forbes.ua/news/comfy-zapuskaje-marketpleis-iz-tovarami-vid-partneriv-23092026-42298)
- Monobazar відкрив продаж товарів для українських ФОП (відомо лише за заголовком, дата не встановлена). — [The Page](https://thepage.ua/ua/news/monobazar-vidkriv-prodazh-tovariv-dlya-ukrayinskih-fop)

### Inferences
- Пріоритет для показу: Rozetka і Prom (одна група, найбільший обіг і найбільша кількість продавців), далі OLX (трафік), Епіцентр, Allo, Kasta, Maudau; Shafa й Bigl — частина родини Prom.
- Цифри трафіку Rozetka розходяться (45,4 млн за SimilarWeb проти «понад 80 млн» від компанії) — різні метрики й періоди; наводити обидві з джерелом.
- F.ua слід прибрати з будь-якого переліку каналів.

### Gaps
- Кількість продавців на Rozetka, Епіцентрі, Kasta, OLX, Shafa: не знайдено.
- Повний топ-10 Forbes (місця 3–10 і цифри по кожному) не витягнуто зі сторінки.
- Статус Kasta, Shafa, Zakupki у 2026: повідомлень про закриття не знайдено, але й окремо не перевіряв.
- Temu/AliExpress: є лише в опитуванні покупців; даних про продавців з України немає.

## 5. Доставка, оплата й каси, які вважаються стандартом

### Takeaway
Нова пошта, Укрпошта й Meest — у всіх товарних CRM; Rozetka Delivery — вже у чотирьох. З оплат стандарт — ПриватБанк, monobank, LiqPay, WayForPay, NovaPay; каса Checkbox є майже скрізь, Вчасно.Каса — у половини.

### Cited Findings
- **KeyCRM** [офіц. сторінка]: доставка — Нова пошта, Укрпошта, Meest, DHL, UPS, Rozetka Delivery; фулфілмент — WesternBid, SkladUSA, SellerOnline, rePost, MTP Group, Unipost; оплата — PrivatBank, Monobank, àbank, WayForPay, Fondy, LiqPay, Rozetka Pay, NovaPay; каси — Checkbox, Вчасно.Каса, пРРО; месенджери — Instagram, Messenger, Telegram, Viber, WhatsApp, TikTok, Email. — [keycrm.app/integrations](https://keycrm.app/integrations)
- **SalesDrive** [офіц. домен, фрагмент пошуку]: Нова Пошта, Meest, Rozetka Delivery; Приватбанк, Монобанк, LiqPay, WayForPay, NovaPay; 1С/BAS. — [salesdrive.ua/features/integrations](https://salesdrive.ua/features/integrations/)
- SalesDrive: «найкраща сумісність» із Checkbox і Вчасно.Каса, автоматична обробка повернень Нової пошти [стороннє, промо-огляд]. — [fakty.com.ua](https://fakty.com.ua/ua/ukraine/20260507-5-crm-system-dlya-internet-magazynu-2026-shho-obyrayut-prodavtsi-na-prom-i-rozetka-v-ukrayini/)
- **KeepinCRM** [офіц. сторінка]: Нова пошта, Укрпошта, Meest; Monobank, Приватбанк, ПУМБ, UnexBank, NovaPay, Plata by mono, LiqPay; Checkbox; месенджери — Facebook Messenger, Instagram, Viber, Telegram, E-chat. — [keepincrm.com](https://keepincrm.com/)
- **Asteril** [офіц. сторінка]: Нова пошта, Укрпошта, Meest, Rozetka Delivery; ПриватБанк, monobank, NovaPay, LiqPay, WayForPay; пРРО Checkbox; Instagram, Facebook Messenger, Telegram, Viber. — [asteril.com/integrations](https://asteril.com/integrations/)
- **HugeProfit** [офіц. сторінка]: Нова пошта, Укрпошта, Meest, Rozetka Delivery (ТТН і статуси); каси Checkbox і Вчасно.Каса; платіжних провайдерів не названо; чати Instagram, Telegram, Viber. — [h-profit.com/?p=10840](https://h-profit.com/?p=10840)
- **Perfectum CRM** [офіц. сторінка]: Нова пошта, Meest, Укрпошта; PayPal, LiqPay, Portmone, WayForPay; ПриватБанк, monobank, ПУМБ; Checkbox, Вчасно. — [perfectum.ua](https://perfectum.ua/)
- **NetHunt** [офіц. сторінка]: доставка — лише Укрпошта (Нової пошти як інтеграції немає); оплата — WayForPay, àbank, Finmap. — [nethunt.ua/integrations](https://nethunt.ua/integrations)
- **Uspacy** [офіц. домен, фрагмент пошуку]: Нова пошта (відправлення з картки угоди, ТТН і статуси), RozetkaPay. — [uspacy.com/features/integrations](https://uspacy.com/features/integrations/), [RozetkaPay](https://uspacy.ua/support/knowledgebase/oplaty-cherez-rozetkapay/)
- **LP-CRM** [офіц. домен, фрагмент пошуку]: вбудовані безкоштовні інтеграції з Новою Поштою й Укрпоштою (ТТН, відстеження). — [блог LP-CRM](https://blog.lp-crm.biz/crm-system/zoho-crm-abo-lp-crm-shho-krashhe-dlya-avtomatizaczi%D1%97/)
- **OneBox** [офіц. домен, фрагмент пошуку]: окремий застосунок Rozetka Delivery. — [1b.app/ua/app/rozetka-delivery](https://1b.app/ua/app/rozetka-delivery/)
- **Sitniks** [стара версія сайту]: Нова пошта в базовому тарифі. — [v1.sitniks.com/tarif](https://v1.sitniks.com/tarif)

### Inferences
- Обов'язковий набір для демо: Нова пошта, Укрпошта, Meest, Rozetka Delivery; ПриватБанк, monobank (включно з Plata by mono), LiqPay, WayForPay, NovaPay; Checkbox, Вчасно.Каса.
- Fondy офіційно показує лише KeyCRM; Rozetka Pay — KeyCRM і Uspacy (нова хвиля).
- Міжнародна доставка (DHL, UPS) і фулфілмент для Etsy/eBay (WesternBid, SkladUSA тощо) — відмінна риса KeyCRM.

### Gaps
- Повні переліки оплат і доставки OneBox, Sitniks, Uspacy не прочитано.
- Чи є Fondy у SalesDrive та інших — не підтверджено.

## 6. Що є майже в усіх, а що — рідкісна відмінність

### Takeaway
Ядро, без якого CRM для продавця не сприймається: Prom, Rozetka, Хорошоп, OpenCart/WooCommerce, Нова пошта, Укрпошта, ПриватБанк/monobank, Checkbox, Instagram/Telegram/Viber. Відмінності: Etsy/eBay/Amazon, Shopify, синхронізація цін, прайс-агрегатори, фулфілмент.

### Cited Findings
- Усі кількісні твердження цього розділу — підрахунок за джерелами розділів 1, 2 і 5: [KeyCRM](https://keycrm.app/integrations), [SalesDrive](https://salesdrive.ua/features/integrations/), [KeepinCRM](https://keepincrm.com/), [Asteril](https://asteril.com/integrations/), [HugeProfit](https://h-profit.com/?p=10840), [OneBox](https://1b.app/ua/crm-for/store-online-stores/), [Uspacy](https://uspacy.com/features/integrations/), [Perfectum](https://perfectum.ua/), [NetHunt](https://nethunt.ua/integrations), [LP-CRM](https://blog.lp-crm.biz/crm-system/keycrm-chi-lp-crm-yaka-crm-krashha-dlya-biznesu/).

### Inferences
Рейтинг каналів за частотою (мій підрахунок; знаменник — 10 продуктів для маркетплейсів, 8 для платформ):
1. Prom — 9/10
2. Rozetka — 9/10
3. Хорошоп — 8/8
4. OpenCart — 7/8
5. WordPress/WooCommerce — 6/8
6. Kasta — 6/10
7. Allo — 6/10
8. Епіцентр — 5/10
9. OLX — 5/10 (в одному з них лише чати)
10. Shop-Express — 5/8
11. Shopify — 4/8
12. Magento, PrestaShop — по 4/8
13. Etsy, eBay, Amazon, Hubber — по 3/10
14. Weblium, Wix, OkayCMS — по 3/8
15. Zakupka, EVA — по 2/10; Tilda, Webflow — по 2/8
16. Поодинокі: Maudau, Monomarket, Zakupivli.Pro, RIA.com, Allbiz, Skidka.ua, TyreClub, CS-Cart, Hotline, Price.ua

Рідкісні відмінності:
- Etsy + eBay + Amazon разом із міжнародним фулфілментом і DHL/UPS (KeyCRM).
- Розписана по каналах синхронізація цін, старих цін і акцій (HugeProfit).
- Прайс-агрегатори Hotline і Price.ua (OneBox).
- Maudau, Monomarket, EVA — нові локальні майданчики, які підключили лише Asteril і SalesDrive.
- Rozetka Pay як спосіб оплати (KeyCRM, Uspacy).

Чого немає ні в кого (можлива ніша або просто відсутність попиту): TikTok Shop, Temu, AliExpress, Allegro, eMAG, Kaufland, Makeup, Shafa, Bigl, Google Merchant, каталог Facebook/Instagram.

### Gaps
- Рейтинг спирається на неповні дані щодо Sitniks, LP-CRM, OneBox, Uspacy і на фрагменти пошуку для SalesDrive; місця 6–9 можуть помінятися після перевірки.
- Не досліджено інші українські інструменти (SendPulse CRM, Torgsoft, Dilovod, CRM Хорошоп, Salesbox) — вони траплялися лише побіжно.
- Сторінки партнерів маркетплейсів (списки підтримуваних CRM у Prom/Rozetka) не перевірено.
