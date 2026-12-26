# Visual language and interface design of Ukrainian-made CRMs (state: 2025 to Dec 2026)

How to read these notes:
- **[screenshot]** = my own reading of an official image (marketing render or app screenshot) opened on 26 Dec 2026. It is not a statement by the vendor. Marketing renders can be idealised.
- **[site CSS]** = the most frequent hex values and font names in the vendor's public marketing site CSS (counted on 26 Dec 2026). These are the *website* colours; the app may differ.
- Vendor-written or sponsored sources are marked. Anything not marked as verified in the Gaps is not verified.

## 1. Per product: theme, colours, typeface, navigation, density, cards, illustrations

### Takeaway
Almost every product is light by default with a dark navy or charcoal left navigation; blue is the dominant brand colour (KeyCRM, NetHunt, HugeProfit, Asteril, OneBox), with a few exceptions: mint green (KeepinCRM), turquoise (Sitniks), violet (Uspacy), lime green (Perfectum), green (Ringostat). Only KeyCRM (web, since Dec 2022) and Sitniks (mobile, since Sep 2025) have a confirmed dark theme; the freshest looks are KeyCRM, Sitniks and Uspacy, the most dated are Asteril, SalesDrive, OneBox and Perfectum.

### Cited Findings

**KeyCRM**
- Site theme colour is `#1f3076` (navy); most frequent site colours `#00a6f2` (light blue), `#1f3076`, `#165bfb`, greys `#eff3f7`, `#edf0f5`; site fonts Montserrat (headings) and Open Sans (text) [site CSS] — [keycrm.app](https://keycrm.app/)
- App look [screenshot]: light theme; page background pale grey-blue; a **narrow navy icon rail** with rounded corners (keyhole logo on top, 5 section icons, then bell, help, settings, wallet, avatar at the bottom); white rounded cards; light-blue primary button "+ Додати замовлення" as a split button at top right; a square blue refresh button left of the page title; tiny **uppercase** pastel pills for statuses and for staff roles under each manager's name — [orders render](https://res2.weblium.site/res/627b804f6873ef002335ef34/69aad7bf1a707f910ec847a8_optimized_1295), [kanban render](https://res2.weblium.site/res/627b804f6873ef002335ef34/68ebe8afda4c2b5715448405_optimized_1316_e1336x1002-10x7)
- Dark theme: released 20 Dec 2022, "one click", also in the mobile version; the vendor claimed to be the first Ukrainian CRM with a dark theme (vendor press release, 2022) — [liga.net](https://news.liga.net/all/pr/srm-protiv-blekauta-podklyuchayte-temnuyu-temu-v-keycrm)
- The vendor calls the interface "friendly", needing no special training; site languages UA, GB, PL — [keycrm.app](https://keycrm.app/)
- Marketing uses photo case-study banners on navy with marketplace logos (Etsy, Amazon, Shopify, Prom); no cartoon illustrations seen [screenshot] — [case banner](https://res2.weblium.site/res/5c8978ffc599b900256d42c4/63d28c8ed35801000d65465a_optimized_1520)

**SalesDrive**
- Menu bar is on the left, or on top if changed in settings (older review, undated) — [adwservice.com.ua](https://adwservice.com.ua/en/salesdrive-crm-system-overview)
- Users describe the interface as somewhat outdated and overloaded with elements, with weak onboarding (review roundup, Sep 2026) — [spilnoagency.com.ua](https://spilnoagency.com.ua/instructions/ukrainski-crm-systemy-2026); another roundup calls it simple and clear for an owner without technical background — [search summary of 2026 roundups, e.g. fakty.com.ua](https://fakty.com.ua/ua/ukraine/20260507-5-crm-system-dlya-internet-magazynu-2026-shho-obyrayut-prodavtsi-na-prom-i-rozetka-v-ukrayini/)
- App look on a phone [screenshot, image uploaded Jan 2025]: light, Bootstrap-like; grey hamburger button, green "Додати" button, grey square icon buttons for search/filter/settings, small glyph icons before every line, solid rectangular colour tags for statuses (orange "На відправку", blue "Відправлений", yellow "В дорозі") — [order list screenshot](https://salesdrive.ua/wp-content/uploads/2025/01/order_list_screenshot_2.jpg)
- Site is a WordPress theme with default WordPress palette in CSS; no brand hex could be read reliably [site CSS] — [salesdrive.ua](https://salesdrive.ua/)

**KeepinCRM**
- Site colours: mint green `#00cc99` (most frequent), `#f4f7f9`, `#3d485b`, yellow `#ffbe00`; fonts Roboto / Roboto Light [site CSS] — [keepincrm.com](https://keepincrm.com/)
- App look [screenshot]: light; **narrow dark-navy icon rail**, active item on a mint-green tile, red count badges; small type and dense forms; green "won" and red "lost" buttons; white panels with slight rounding — [deal card](https://keepincrm.com/media/1/deals1-min.webp), [stock picker](https://keepincrm.com/media/1/warehouse-7-min.webp)
- Described as harder for beginners than KeyCRM, "many buttons and fields" (Sep 2026) — [spilnoagency.com.ua](https://spilnoagency.com.ua/instructions/ukrainski-crm-systemy-2026); a different 2026 roundup calls the interface simple, needing no long training — [fakty.com.ua](https://fakty.com.ua/ua/ukraine/20260507-5-crm-system-dlya-internet-magazynu-2026-shho-obyrayut-prodavtsi-na-prom-i-rozetka-v-ukrayini/)

**LP-CRM**
- Marketing site is dark, Apple-like: `#1d1d1f` and `#f5f5f7`, font Roboto plus a custom "lp-font"; hero is a monitor mock-up with a video inside [site CSS, screenshot] — [lp-crm.biz](https://lp-crm.biz/)
- Sections of the app named in the vendor's overview video: orders, statistics, product, warehouse, settings, history — [lp-crm.biz](https://lp-crm.biz/)
- Positioned for goods business, one-page sites, dropshipping and call centres (video reviews on the homepage are mostly from call centres) — [lp-crm.biz](https://lp-crm.biz/), [sourceforge.net](https://sourceforge.net/software/product/LP-CRM/)

**Sitniks CRM**
- Site colours: near-black teal `#001823`, turquoise `#39bcd9` / `#31b9d4`, violet `#7360f2`; fonts Lato and Inter (a face named "CRM Inter" is declared) [site CSS] — [sitniks.com](https://sitniks.com/)
- App look [screenshot, 2026 marketing renders with dates 10.11.2026]: light; **narrow charcoal icon rail** with small chevrons under icons; turquoise as the only accent (active tab, links, "Додати" buttons on pale-turquoise fill); white cards with thin grey borders and medium rounding; geometric sans (Montserrat-like in the web renders) — [chats render](https://wscdn.sitniks.com/website/6992db871bd7f90772132722/6af743d9e95774f1dc75975a_crm-solution-1-desktop.webp), [products render](https://wscdn.sitniks.com/website/6992db871bd7f90772132722/6af743dbad132665f2f93b29_crm-solution-4-desktop.webp)
- Dark theme added to the mobile app in version 1.1.41 (18 Sep 2025) — [App Store](https://apps.apple.com/cz/app/sitniks/id6443676644)

**NetHunt CRM**
- Site: theme colour `#2196f3`, main blue `#1766ff`, navy `#141f34` / `#08255c`; fonts Suisse Intl and Inter Tight [site CSS] — [nethunt.com](https://nethunt.com/)
- The vendor says it follows Material Design guidelines; a later update added a navigation bar above list and card views (vendor blog, undated, older) — [nethunt.com blog](https://nethunt.com/blog/whats-new-in-nethunt-crm-the-may-update), [nethunt.com blog](https://nethunt.com/blog/whats-new-in-nethunt-crm-google-drive-calendar-sheets-new-ui-and-more/)
- Works inside the mailbox (Gmail); mobile app noticeably weaker than desktop (Sep 2026) — [spilnoagency.com.ua](https://spilnoagency.com.ua/instructions/ukrainski-crm-systemy-2026)
- Marketing art [screenshot]: flat white cards on grey, blue/violet/pink chart palette, soft-rounded pills — [dashboard render](https://nethunt.com/static/images/mainPage/analyze/main-img.webp)

**Uspacy**
- Site colours: near-black `#070707`, violet-blue `#452af4`, violet `#9747ff`, coral `#f38374`; fonts Montserrat, Manrope, Fixel Display [site CSS] — [uspacy.ua](https://uspacy.ua/)
- App look [screenshot, hero image]: light, on a **pastel pink-lilac-peach gradient background**; a **wide sidebar with text labels** and chevrons, active item as a solid violet pill; violet primary button; very rounded white cards — [hero image](https://uspacy.ua/_next/image/?url=https%3A%2F%2Fuspacy-stage-s3-bucket.s3.eu-west-1.amazonaws.com%2Fhero_image_desktop_ua_b3d7c1cb9b.png&w=1920&q=75)

**HugeProfit**
- Site colours: blues `#3e8ed0`, `#0e87de`, `#008eff`, orange `#ff9800`; font Roboto [site CSS] — [h-profit.com](https://h-profit.com/)
- App look [screenshot]: light content area with a **wide dark-charcoal sidebar with labels**, logo underlined with a Ukrainian flag, blue count badges, a plan-usage meter at the bottom; top bar with a green "+ Продаж" and a pink "+ Витрата" button; section titles in small **uppercase**; white cards, medium rounding — [dashboard](https://h-profit.com/land/home/images/holovna-prybutok.webp)
- Described as simple and clear even for owners without technical background (Sep 2026) — [spilnoagency.com.ua](https://spilnoagency.com.ua/instructions/ukrainski-crm-systemy-2026)

**Asteril**
- Site colours: blues `#0871cd`, `#007bff` (Bootstrap default), font Exo 2 [site CSS] — [asteril.com](https://asteril.com/)
- App look [screenshot]: light; a dark-navy top strip plus **horizontal top navigation** with icons and uppercase labels; square corners, Material-style underlined inputs, a 10+ field filter form above the table; statuses as wide solid colour blocks (olive, maroon, blue, red, grey) — [orders screenshot](https://asteril.com/images/home-orders.jpg)

**OneBox**
- Site CSS is stock Bootstrap 4 (`#007bff`, `#dc3545`, `#28a745`, `#343a40`), fonts Roboto and Verdana [site CSS] — [1b.app](https://1b.app/ua/)
- Users report technical and stylistic interface errors; setup nearly impossible without an integrator (Sep 2026) — [spilnoagency.com.ua](https://spilnoagency.com.ua/instructions/ukrainski-crm-systemy-2026)

**Perfectum CRM+ERP**
- Site colours: lime green `#89bd08` / `#73c000` on dark `#262624`; display fonts Akrobat, Bebas Neue, Exo 2; site uses stock photos and award medals heavily [site CSS, screenshot] — [perfectum.ua](https://perfectum.ua/)
- Interface not described in reviews; often needs an integrator (Sep 2026) — [spilnoagency.com.ua](https://spilnoagency.com.ua/instructions/ukrainski-crm-systemy-2026)

**Others**
- Ringostat: green `#12b878`, fonts Manrope and Inter [site CSS] — [ringostat.com](https://ringostat.com/ua/). A 2026 roundup excludes Ringostat and Binotel as telephony platforms, not CRMs — [spilnoagency.com.ua](https://spilnoagency.com.ua/instructions/ukrainski-crm-systemy-2026)
- SendPulse CRM: orange `#ff9234` appears in page CSS; white theme colour [site CSS] — [sendpulse.ua](https://sendpulse.ua/features/crm)
- Voiptime: teal `#03556a` and amber `#ffbd3e` [site CSS] — [voiptime.net](https://voiptime.net/)
- CleverBox:CRM (beauty and medical): interface described as modern and clear, with small issues such as needing a page refresh to see changes (Sep 2026) — [spilnoagency.com.ua](https://spilnoagency.com.ua/instructions/ukrainski-crm-systemy-2026)
- Creatio (Ukrainian-founded): "Freedom UI" described as modern, next-generation — [spilnoagency.com.ua](https://spilnoagency.com.ua/instructions/ukrainski-crm-systemy-2026)

### Inferences
- Navigation splits into three camps: narrow icon rail (KeyCRM, KeepinCRM, Sitniks), wide labelled dark sidebar (HugeProfit, Uspacy), top navigation (Asteril; optional in SalesDrive).
- No product in the group uses dark as the default. A prototype that is light by default with an icon rail matches the leaders (KeyCRM, Sitniks); a pastel wallpaper behind the window is closest to Uspacy only.
- Dark "CTA pill" primary buttons are not used by anyone here: primaries are brand-coloured (blue, turquoise, violet, green). That is a point of difference, not a convention.
- Tiny uppercase labels on statuses and roles are common (KeyCRM, HugeProfit, Sitniks mobile, Asteril). Sentence-case labels would read as calmer than the group.
- Emoji in the product UI were not seen in any screenshot; illustrations are confined to marketing.

### Gaps
- Typeface inside each app is not stated by any vendor; only marketing-site fonts were read. KeyCRM's app font looks like an Inter-style sans in renders, unverified.
- Whether SalesDrive, KeepinCRM, LP-CRM, HugeProfit, Uspacy, NetHunt, Asteril, OneBox, Perfectum offer a dark theme on the web: not found either way.
- LP-CRM app screens could not be viewed (the site shows them inside a video); OneBox, Perfectum, Voiptime, SendPulse CRM, Ringostat and CleverBox app screens were not viewed at all (CleverBox site returned an empty response).
- Whether KeyCRM's dark theme (2022) is still offered in the current build was not re-verified.

## 2. How they present orders, pipeline, chats, dashboards, products and stock

### Takeaway
Orders are a table everywhere (KeyCRM softens it into separate rounded row-cards with status chips on top; Asteril and SalesDrive keep dense classic grids), the pipeline is a kanban with colour-coded columns, and chat is the area of real variation: Sitniks shows chats as a kanban of chat cards, HugeProfit as three columns with a client panel on the right, KeyCRM puts a comments thread on the right of the deal card.

### Cited Findings

**Orders**
- KeyCRM [screenshot]: table where each row is its own white rounded card with a gap between rows; first row is a strip of status filter chips with counts (нові 13, погодження 234, виробництво 11, доставка 150, виконано 309, відмінено 24); columns: checkbox + expand chevron, Джерело, Створено (clock icon + time), Статус, Менеджер (avatar, name, role badge), Покупець, Служба доставки (carrier logo), products with thumbnail, row menu — [orders render](https://res2.weblium.site/res/627b804f6873ef002335ef34/69aad7bf1a707f910ec847a8_optimized_1295)
- HugeProfit [screenshot]: status tabs with counts across the top, a strip of 7 small KPI cards (count, sales, earned, not paid, margin and so on), then a table with buyer, delivery (carrier logo + waybill number + status icons), amount with **profit per row in green**, and a solid coloured status pill; small coloured tags under the order number — [sales screenshot](https://h-profit.com/land/home/images/prodazhi-ttn-prybutok.webp)
- Asteril [screenshot]: left panel listing every status grouped (Новий, Погодження, Доставка, Відміна) with coloured count squares, a large filter form, a dense table with product photo, balance due, amount, source; classic numbered pagination — [orders screenshot](https://asteril.com/images/home-orders.jpg)
- SalesDrive mobile [screenshot]: orders as stacked text blocks: name, phone with messenger icons, payment type, carrier and waybill with a small status tag, items, amount, status tag — [order list](https://salesdrive.ua/wp-content/uploads/2025/01/order_list_screenshot_2.jpg)
- Sitniks mobile [screenshot]: order cards with status as a coloured dot plus uppercase text ("Чекаємо на оплату", "В дорозі"), marketplace logo next to the order number, buyer, responsible, comment — [mobile render](https://wscdn.sitniks.com/website/6992db871bd7f90772132722/6af743dc06ee5a0deac558fd_crm-solution-6-desktop.webp)
- KeepinCRM has no mass search or bulk processing of orders (Sep 2026) — [spilnoagency.com.ua](https://spilnoagency.com.ua/instructions/ukrainski-crm-systemy-2026)

**Pipeline**
- KeyCRM [screenshot]: kanban "Ліди"; column header = coloured square + name + count pill; card = left colour stripe, title, manager avatar and name, a time chip coloured by urgency (green, orange, red), bold amount, and at the bottom a small channel icon with the source name and date; a funnel with conversion percentages (100, 86, 61, 49, 32 %) shown beside it — [kanban render](https://res2.weblium.site/res/627b804f6873ef002335ef34/68ebe8afda4c2b5715448405_optimized_1316_e1336x1002-10x7)
- KeyCRM deal card [screenshot]: modal of panels: "Про угоду" (source dropdown with marketplace logo, next-contact chip, manager, note, paid progress bar), "Покупець" (avatar, discount pill, Call and Write buttons, phones with country flags, Telegram and WhatsApp icons by the numbers), products table with thumbnails and quantity steppers; a comments column on the right with role badges and @mentions; footer with red "Відхилити угоду" and blue "Успішно завершити обробку" — [deal render](https://res2.weblium.site/res/627b804f6873ef002335ef34/69aeccc2065d3a896d58fa11_optimized_1288_e1294x1013-3x2)
- KeyCRM funnels are "flexible", with coloured labels and success / fail marks — [keycrm.app](https://keycrm.app/)
- KeepinCRM [screenshot]: deal page with a row of pill-shaped stage steps across the top (active one green), details list on the left, payment totals and a notes / chat tab with a rich-text editor and an activity feed on the right — [deal card](https://keepincrm.com/media/1/deals1-min.webp)
- Uspacy [screenshot]: kanban with **fully coloured column headers** (lilac, blue, violet, coral), list / kanban switch, a row of filter dropdowns (status, stage, source, date, responsible), cards with counters and avatars — [hero image](https://uspacy.ua/_next/image/?url=https%3A%2F%2Fuspacy-stage-s3-bucket.s3.eu-west-1.amazonaws.com%2Fhero_image_desktop_ua_b3d7c1cb9b.png&w=1920&q=75)

**Chats**
- Sitniks [screenshot]: chats page is a **kanban of chat cards** by status (Новий, В роботі, Вибір товару) with tabs Всі / Мої / Непрочитані / Без відповіді; each card: avatar with a channel badge on its corner, handle, date, "Відповідальний" dropdown, status dropdown, last message, connected account name (e.g. "TikTok_shop"), note and tags with "Додати" buttons — [chats render](https://wscdn.sitniks.com/website/6992db871bd7f90772132722/6af743d9e95774f1dc75975a_crm-solution-1-desktop.webp)
- Sitniks: a kanban funnel sits inside chats, orders are created from the dialogue (likely promotional article, May 2026) — [fraza.ua](https://fraza.ua/?p=6243); mobile chat has tabs Чат / Замовлення / Завдання and auto-messages with pay link, waybill number and receipt [screenshot] — [mobile chat render](https://wscdn.sitniks.com/website/6992db871bd7f90772132722/6af743da34188219e0068d7d_crm-solution-3-desktop.webp)
- HugeProfit [screenshot]: three columns: chat list, thread, and a right panel with "Прив'язати до існуючого", "Додати клієнта" and a status — [chats screenshot](https://h-profit.com/land/home/images/chaty-v-odnomu-vikni.webp)
- SalesDrive mobile chat [screenshot]: header with the client's name as a link, phone, messenger nick, responsible manager and the bot / account name with a Telegram icon; blue bubbles for the client, grey for the manager with an initials avatar — [chat screenshot](https://salesdrive.ua/wp-content/uploads/2025/01/chat_screenshot_2.jpg)
- KeyCRM: chats can create requests, funnel cards and client profiles, with templates, auto-replies and manager assignment (sponsored, Dec 2025) — [dev.ua](https://dev.ua/news/top-kliuchovykh-onovlen-keycrm-za-2025-rik-1767021196)
- Sitniks added internal chat notes (v1.1.119) and message replies, reactions, deletion, up to 3 files in a note (v1.1.120) — [App Store](https://apps.apple.com/cz/app/sitniks/id6443676644)

**Dashboards and analytics**
- HugeProfit [screenshot]: 4 KPI cards (sales today, sales this month, profit and loss, "your money") each with a large green number, a period dropdown and 4 to 5 breakdown rows; a grouped bar chart of sales / profit / quantity; a "Потребують уваги" block (unprocessed orders, chats without reply); recent sales; tasks — [dashboard](https://h-profit.com/land/home/images/holovna-prybutok.webp)
- KeyCRM reports: funnel conversion by status, reasons for failures, manager performance, profit and loss, plus sales, communication, products, branches — [keycrm.app](https://keycrm.app/)
- Sitniks [screenshot]: multi-line smoothed chart "відповіді на чати по менеджеру", one colour per manager — [analytics render](https://wscdn.sitniks.com/website/6992db871bd7f90772132722/6af743daf53a98f6ac4cec6a_crm-solution-2-desktop.webp)
- NetHunt marketing [screenshot]: funnel of stacked pills, donut "Deals by Source", grouped and stacked bars, line chart, a map, one big-number card — [dashboard render](https://nethunt.com/static/images/mainPage/analyze/main-img.webp)
- Uspacy [screenshot]: funnel as horizontal bars in violet, pink, orange, blue with counts — [analytics card](https://uspacy-stage-s3-bucket.s3.eu-west-1.amazonaws.com/analytics_card_83925aa3cd.png); mobile got an AI-organised main page (v2.2, 2 Dec 2025) and Analytics (v2.4.0) — [App Store](https://apps.apple.com/app/id1666943208)

**Products and stock**
- Sitniks [screenshot]: table with expand chevron, checkbox, thumbnail, name, quantity; a popover shows stock per warehouse or channel ("Prom 58, Основний 240") — [products render](https://wscdn.sitniks.com/website/6992db871bd7f90772132722/6af743dbad132665f2f93b29_crm-solution-4-desktop.webp); four stock figures per item (in stock, available, reserved, incoming) and separate balances for Prom, Rozetka, Хорошоп — [fraza.ua](https://fraza.ua/?p=6243)
- KeepinCRM [screenshot]: product picker with a folder tree on the left, rows with thumbnail, SKU, quantity stepper, warehouse dropdown showing stock, price-type dropdown (base, drop, wholesale, retail), currency — [stock picker](https://keepincrm.com/media/1/warehouse-7-min.webp)
- KeyCRM [screenshot]: "Товари на складі" list with thumbnail, name, id, colour property, quantity and price — [orders render](https://res2.weblium.site/res/627b804f6873ef002335ef34/69aad7bf1a707f910ec847a8_optimized_1295)
- HugeProfit: stock, cost and profit per product; stock sync across Prom, Rozetka, Хорошоп, WooCommerce — [spilnoagency.com.ua](https://spilnoagency.com.ua/instructions/ukrainski-crm-systemy-2026), [finance.ua](https://finance.ua/ua/goodtoknow/top-crm-system-ukrainy-2025-shcho-zminylosia-za-dva-roky)

### Inferences
- Profit shown directly in the order row is HugeProfit's signature; a "what is left" figure per order is therefore not unique in this market, but nobody else in the group shows it in the list.
- An "attention" block on the home screen (unprocessed orders, unanswered chats) exists in HugeProfit; an action queue is expected, not novel.
- Chat-as-kanban (Sitniks) and chat-as-pipeline-card (KeyCRM) confirm that tying a chat to a sale stage is a local norm.
- None of the viewed screens shows a waiting-time queue or an Instagram 24-hour window hint in the chat list.

### Gaps
- KeyCRM's actual chat screen (column count, where the customer card sits) was not seen; only the deal card with a comments column.
- SalesDrive, LP-CRM, OneBox, Perfectum desktop order tables were not seen.
- No dashboard screenshot for KeyCRM, SalesDrive, KeepinCRM or Sitniks home was found.

## 3. How sales channels and messengers are shown

### Takeaway
The convention is the real brand logo in full colour: a "Джерело" (source) column with logo plus name leads the KeyCRM order row, Sitniks puts a channel badge on the avatar corner and a marketplace logo beside the order number, and messenger icons sit next to phone numbers. Text-only source columns (Asteril) look dated next to this.

### Cited Findings
- KeyCRM [screenshot]: "Джерело" is the first data column: logo + name (Etsy, Prom UA, Shopify, Хорошоп, Rozetka); marketing zooms in on exactly this column; the source is also a dropdown with a logo in the deal card; kanban cards end with a small Instagram or email icon and the source name; delivery services shown by logo (Нова пошта, Укрпошта, DHL) — [orders render](https://res2.weblium.site/res/627b804f6873ef002335ef34/69aad7bf1a707f910ec847a8_optimized_1295), [laptop render](https://res2.weblium.site/res/627b804f6873ef002335ef34/69aec4b333135b5173cefcfe_optimized_1288_e1547x1211-185x45)
- KeyCRM integration settings [screenshot]: cards with a logo, name and an "Active" badge or toggle (Instagram, WhatsApp, Messenger; WooCommerce, Magento, OpenCart, PrestaShop, Webflow) — same renders as above
- KeyCRM channels named on the site: marketplaces Amazon, Etsy, eBay, Rozetka, Prom, ALLO, OLX, Kasta; stores Shopify, Horoshop, Wix, Weblium, Shop-Express, WooCommerce, Magento, PrestaShop, OpenCart, CS-Cart, Okay CMS; messengers Telegram, Viber, WhatsApp, Instagram, Facebook Messenger, TikTok, email — [keycrm.app](https://keycrm.app/)
- KeyCRM 2025 additions: WhatsApp Business and number-based WhatsApp, TikTok Lead Forms (sponsored) — [dev.ua](https://dev.ua/news/top-kliuchovykh-onovlen-keycrm-za-2025-rik-1767021196)
- Sitniks [screenshot]: channel badge (Instagram, TikTok) overlapping the avatar's corner in chat cards and notifications; marketplace logo square (Prom violet, Shopify green) before the order number — [chats render](https://wscdn.sitniks.com/website/6992db871bd7f90772132722/6af743d9e95774f1dc75975a_crm-solution-1-desktop.webp), [mobile render](https://wscdn.sitniks.com/website/6992db871bd7f90772132722/6af743dc06ee5a0deac558fd_crm-solution-6-desktop.webp)
- Sitniks channels: Telegram, Viber, WhatsApp, Instagram, Facebook in one feed; TikTok Ads (claimed first official integration among Ukrainian CRMs), Shopify, Rozetka, Prom — [fraza.ua](https://fraza.ua/?p=6243), [finance.ua](https://finance.ua/ua/goodtoknow/top-crm-system-ukrainy-2025-shcho-zminylosia-za-dva-roky); Viber Business via Direct Hub — [Viber for Business](https://www.forbusiness.viber.com/en/messaging-partners/sitniks-crm/)
- SalesDrive [screenshot]: round Viber, Telegram and WhatsApp icons right after the phone number in each order; in chat, a Telegram icon before the client's nick and before the bot name — [order list](https://salesdrive.ua/wp-content/uploads/2025/01/order_list_screenshot_2.jpg), [chat](https://salesdrive.ua/wp-content/uploads/2025/01/chat_screenshot_2.jpg)
- SalesDrive channels: Prom, Rozetka, Epicentr, Allo, Etsy, eBay; chat from Telegram, Instagram, Facebook Messenger; SMS and Viber automation — [App Store](https://apps.apple.com/ua/app/salesdrive-crm/id6743698492); also Kasta, OLX — [finance.ua](https://finance.ua/ua/goodtoknow/top-crm-system-ukrainy-2025-shcho-zminylosia-za-dva-roky)
- HugeProfit [screenshot]: carrier logos (Нова Пошта, Meest, Укрпошта) in the delivery column; channels Instagram, Facebook, Viber, Telegram, OLX in one chat — [sales screenshot](https://h-profit.com/land/home/images/prodazhi-ttn-prybutok.webp), [finance.ua](https://finance.ua/ua/goodtoknow/top-crm-system-ukrainy-2025-shcho-zminylosia-za-dva-roky)
- Asteril [screenshot]: "Джерело замовлення" as a filter dropdown and a plain text column ("По телефону") — [orders screenshot](https://asteril.com/images/home-orders.jpg)
- Uspacy [screenshot]: "Джерела" as one of the filter dropdowns above the kanban — [hero image](https://uspacy.ua/_next/image/?url=https%3A%2F%2Fuspacy-stage-s3-bucket.s3.eu-west-1.amazonaws.com%2Fhero_image_desktop_ua_b3d7c1cb9b.png&w=1920&q=75)
- NetHunt marketing [screenshot]: 3×3 grid of channel icons (Gmail, phone, Intercom, Instagram, WhatsApp, web form, Messenger, Viber, Telegram) feeding a lead card — [channel render](https://nethunt.com/static/images/mainPage/channel/main-img-1x.webp)

### Inferences
- Three placements are standard and worth matching: (1) source column with logo + name at the start of the order row, (2) channel badge on the avatar in chats, (3) messenger icons beside the phone number as "write here" shortcuts.
- Local channels a Ukrainian buyer expects to see as logos: Prom, Rozetka, OLX, Хорошоп, Kasta, Epicentr, Allo; Viber is as prominent as Telegram and WhatsApp; TikTok is now shown as a chat channel and lead source (Sitniks, KeyCRM).
- Carrier logos (Нова пошта, Укрпошта, Meest) are treated as visually equal to channel logos.

### Gaps
- Whether KeyCRM, SalesDrive or HugeProfit offer a per-channel filter chip row (as opposed to a dropdown) was not seen.
- No vendor documents a colour system for channels; all use the brands' own colours.

## 4. Mobile apps

### Takeaway
KeyCRM, SalesDrive (since June 2025), Sitniks, Uspacy and HugeProfit have store apps; Sitniks ships the most often and positions its app as full-function, while SalesDrive's app looks like the web UI on a phone and draws complaints. NetHunt's mobile app is rated as clearly weaker than its desktop.

### Cited Findings
- KeyCRM: iOS and Android apps ("управляйте на ходу!") — [keycrm.app](https://keycrm.app/), [App Store](https://apps.apple.com/us/app/keycrm-business-automation/id6469622721); 2025 additions: create orders with all fields, edit buyer data, add tracking number, tasks, expenses in a few taps (sponsored) — [dev.ua](https://dev.ua/news/top-kliuchovykh-onovlen-keycrm-za-2025-rik-1767021196)
- SalesDrive: iOS app version 1.0 on 17 Jun 2025, version 6.0 on 15 Apr (2026 by sequence); rating 3.8 from 26 ratings; reviews: periodic logouts (Nov 2025), top-left menu not working on the start page (Dec 2025), "lacks a proper mobile version", an invoice window that cannot be closed on iPad — [App Store](https://apps.apple.com/ua/app/salesdrive-crm/id6743698492); iOS and Android with chats, orders, waybills, tasks, documents — [finance.ua](https://finance.ua/ua/goodtoknow/top-crm-system-ukrainy-2025-shcho-zminylosia-za-dva-roky)
- Sitniks: iOS app, 25 releases listed from 6 Jun 2025 to 11 Nov (2026 by sequence); dark theme (Sep 2025), bulk status change, bundles (Dec 2025), chat notes, "Draft" status, WhatsApp Business and Viber Business chat initiation; not enough ratings to show a score — [App Store](https://apps.apple.com/cz/app/sitniks/id6443676644); claims full function for orders, chats and stock on iOS and Android — [fraza.ua](https://fraza.ua/?p=6243)
- Sitniks' claim that KeyCRM and KeepinCRM have limited or no mobile versions is the company's own framing (Aug 2025) — [finance.ua](https://finance.ua/ua/goodtoknow/top-crm-system-ukrainy-2025-shcho-zminylosia-za-dva-roky)
- Uspacy: iOS app (iOS 16+); v2.2 (2 Dec 2025) "refreshed the interface design" and added an AI-organised main page; later: voice assistant, task card refresh, analytics, CRM card history; no ratings shown — [App Store](https://apps.apple.com/app/id1666943208)
- HugeProfit: App Store and Google Play QR codes on the homepage; images of the home screen, order packing and goods receiving on a phone — [h-profit.com](https://h-profit.com/)
- NetHunt: App Store and Google Play badges in the site footer — [nethunt.com](https://nethunt.com/); mobile app noticeably weaker than desktop — [spilnoagency.com.ua](https://spilnoagency.com.ua/instructions/ukrainski-crm-systemy-2026)
- Mobile UI differences [screenshot]: Sitniks uses a hamburger header, search, stacked order cards, and tabs Чат / Замовлення / Завдання inside a conversation; SalesDrive keeps the web's hamburger, glyph icons and tags — [Sitniks mobile](https://wscdn.sitniks.com/website/6992db871bd7f90772132722/6af743dc06ee5a0deac558fd_crm-solution-6-desktop.webp), [SalesDrive mobile](https://salesdrive.ua/wp-content/uploads/2025/01/order_list_screenshot_2.jpg)

### Inferences
- A bottom tab bar was not visible in any of the viewed mobile screens (Sitniks and SalesDrive use a hamburger); a prototype with a mobile tab bar would be ahead of both on reachability.
- Conversation tabs "chat / order / tasks" (Sitniks) is a neat pattern for the phone, where a side panel does not fit.

### Gaps
- KeyCRM App Store page returned HTTP 429: rating, review texts and release notes not read. Google Play pages were not checked for any product.
- KeepinCRM, LP-CRM, Asteril, OneBox, Perfectum native apps: not verified either way.
- HugeProfit and KeyCRM mobile screens were not viewed.

## 5. Redesigns 2024 to 2026, design systems, and what users say

### Takeaway
No vendor in the group has published a design system, UI kit or redesign case study that I could find; the only dated visual changes are KeyCRM's dark theme (2022), Sitniks' mobile dark theme (2025), Uspacy's refreshed mobile interface and new website homepage (2025). Review roundups praise KeyCRM, HugeProfit and CleverBox for simplicity and criticise SalesDrive (dated, overloaded), KeepinCRM (many buttons and fields) and OneBox (interface errors).

### Cited Findings
- KeyCRM's 2025 year review lists only functional changes (WhatsApp, TikTok lead forms, NovaPay, finance module, mobile, AI call analysis), no visual redesign (sponsored, 29 Dec 2025) — [dev.ua](https://dev.ua/news/top-kliuchovykh-onovlen-keycrm-za-2025-rik-1767021196)
- KeyCRM: "Простий інтерфейс" listed as a pro; cons are mixed support reviews and limited deep customisation (Sep 2026) — [spilnoagency.com.ua](https://spilnoagency.com.ua/instructions/ukrainski-crm-systemy-2026); a user review calls the interface simple, set up without a programmer, while 2025 reviews complain about support and outages — [vidhuk.ua](https://www.vidhuk.ua/uk/keycrmapp)
- SalesDrive: "more than 100 updates" in a year plus mobile apps (Aug 2025) — [finance.ua](https://finance.ua/ua/goodtoknow/top-crm-system-ukrainy-2025-shcho-zminylosia-za-dva-roky); still described as outdated and overloaded (Sep 2026) — [spilnoagency.com.ua](https://spilnoagency.com.ua/instructions/ukrainski-crm-systemy-2026)
- Uspacy rolled out a new website homepage because the old one "could no longer tell the full story" (employee post, undated) — [LinkedIn](https://ua.linkedin.com/in/stanislav-sheikin); image paths on the site are named `home-redesign` — [uspacy.ua](https://uspacy.ua/)
- NetHunt's UI refresh posts (Material Design, navigation bar above lists) are older and undated — [nethunt.com blog](https://nethunt.com/blog/whats-new-in-nethunt-crm-google-drive-calendar-sheets-new-ui-and-more/)
- Brand-search interest, June 2025 vs June 2023: KeyCRM 9,220 (+48%), LP-CRM 6,210 (+309%), Sitniks 3,770 (+209%), KeepinCRM 2,400 (+3%), NetHunt 1,800 (+50%), Uspacy 1,410 (+96%), OneBox 1,260 (−24%), Perfectum 450 (−58%) — [finance.ua](https://finance.ua/ua/goodtoknow/top-crm-system-ukrainy-2025-shcho-zminylosia-za-dva-roky)
- Sitniks sells on quick setup (1 to 3 hours) and "simple use"; says KeyCRM and LP-CRM are criticised for outages (company framing) — [finance.ua](https://finance.ua/ua/goodtoknow/top-crm-system-ukrainy-2025-shcho-zminylosia-za-dva-roky)

### Inferences
- The products gaining search interest fastest (LP-CRM, Sitniks, Uspacy) are not all the best-looking: LP-CRM grows on call-centre and dropshipping fit. Visual polish is a differentiator mainly against SalesDrive, Asteril, OneBox and Perfectum.
- Since nobody publishes a design system, a documented token set and UI kit would itself be unusual in this market.

### Gaps
- Behance and Dribbble case studies for these products: not searched successfully, none found.
- G2, Capterra and Product Hunt review texts about look and usability: not fetched.
- Official changelogs and help centres (KeyCRM, SalesDrive, KeepinCRM, Sitniks) were not read; several official pages returned HTTP 429.
- No YouTube demos were watched.

## 6. Common visual patterns, and where the group looks dated or cluttered

### Takeaway
The shared recipe is: light canvas, dark left navigation, blue-family accent, white cards, coloured status pills, brand logos for channels and carriers, kanban for the funnel. Datedness shows up as Bootstrap-era controls, solid saturated status blocks, uppercase micro-labels, glyph-icon lists, filter forms with ten fields above a table, and marketing sites full of stock photos and medals.

### Cited Findings
- Dark left navigation on a light canvas: KeyCRM, KeepinCRM, Sitniks, HugeProfit [screenshot] — [KeyCRM](https://res2.weblium.site/res/627b804f6873ef002335ef34/69aad7bf1a707f910ec847a8_optimized_1295), [KeepinCRM](https://keepincrm.com/media/1/deals1-min.webp), [Sitniks](https://wscdn.sitniks.com/website/6992db871bd7f90772132722/6af743d9e95774f1dc75975a_crm-solution-1-desktop.webp), [HugeProfit](https://h-profit.com/land/home/images/holovna-prybutok.webp)
- Status as a coloured pill or block in every product; pastel with dark text in KeyCRM, solid saturated in HugeProfit, SalesDrive, Asteril [screenshot] — same images, plus [Asteril](https://asteril.com/images/home-orders.jpg), [SalesDrive](https://salesdrive.ua/wp-content/uploads/2025/01/order_list_screenshot_2.jpg)
- Green for money in, red for money out or lost: HugeProfit numbers and buttons, KeepinCRM "won / lost" and totals, KeyCRM "reject / complete" footer [screenshot] — [HugeProfit](https://h-profit.com/land/home/images/holovna-prybutok.webp), [KeepinCRM](https://keepincrm.com/media/1/deals1-min.webp), [KeyCRM deal](https://res2.weblium.site/res/627b804f6873ef002335ef34/69aeccc2065d3a896d58fa11_optimized_1288_e1294x1013-3x2)
- Stock Bootstrap palette in OneBox and Asteril site CSS (`#007bff`, `#dc3545`, `#28a745`) [site CSS] — [1b.app](https://1b.app/ua/), [asteril.com](https://asteril.com/)
- Clutter named by reviewers: SalesDrive "overloaded with elements", KeepinCRM "many buttons and fields", OneBox "technical and stylistic interface errors" (Sep 2026) — [spilnoagency.com.ua](https://spilnoagency.com.ua/instructions/ukrainski-crm-systemy-2026)
- "Made in Ukraine" signalling: flag under the HugeProfit logo in the app, "made in Ukraine" and heart badges on SalesDrive's site, KeyCRM's page title "Украинская СРМ система" — [h-profit.com](https://h-profit.com/land/home/images/holovna-prybutok.webp), [salesdrive.ua](https://salesdrive.ua/), [keycrm.app](https://keycrm.app/)

### Inferences
- Where the group is weakest, and a prototype can stand apart: (1) calm typography in sentence case instead of uppercase micro-labels; (2) one neutral primary action colour instead of several saturated buttons side by side (HugeProfit green + pink, KeyCRM red + blue, KeepinCRM green + red); (3) a home screen built around one large figure with a chart rather than four equal KPI cards; (4) chart tooltips and a consistent chart palette (only static charts were visible); (5) dialogs and drawers with generous spacing instead of dense multi-panel modals.
- Where the group sets expectations that a prototype should meet: real brand logos for channels and carriers, status chips with counts above the order table, kanban with colour-coded stages, messenger shortcuts next to the phone number, profit visible near the order.
- KeyCRM's row-as-card table trades density for clarity: roughly 9 to 10 rows per screen in the render. Sellers with hundreds of orders a day may prefer a compact mode; none of the viewed products showed a density switch.
- Clinic and beauty CRMs made in Ukraine (CleverBox) were only confirmed at the level of a one-line review; no visual comparison for a clinic workspace is possible from these notes.

### Gaps
- No quantitative usability data (task time, satisfaction scores) exists in the sources found.
- The dated/cluttered judgement for Asteril rests on one official screenshot; for OneBox and Perfectum on site CSS and one review roundup, not on app screens.
