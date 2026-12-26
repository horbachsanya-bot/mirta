# Mirta — handoff for Claude Code

Reply to the user in Ukrainian only. Interface copy is written in English in the code and shown in Ukrainian by default (switch UA/EN in the top bar).

## What this is

A clickable front-end prototype of a multichannel CRM for online sellers, modelled on keyCRM but with a fresher design and its own "killer features". Audience: admins of Instagram shops who also sell on Amazon, Etsy, eBay, Shopify, Prom, Rozetka. "Mirta" and "Hearth & Loom" are placeholder names, not checked for availability.

There is no backend, no auth, no real integrations and no AI model. All data is generated in `src/data.ts`; every "smart" step is a rule over that demo data. Be honest about this in anything user-facing.

## Commands

```bash
npm install
npm run dev            # http://localhost:5173
npm run build          # tsc --noEmit + vite build -> dist/
npm run check          # rules of the clinic schedule and of the chat queue (Node 22.18+)
npm run build:single   # one self-contained HTML -> dist-single/index.html (used for the hosted preview)
```

Node 18+. No test runner is configured; so far flows were checked with ad-hoc Playwright scripts against `vite preview`.

## Architecture

- `src/App.tsx` — shell (sidebar, top bar, mobile tab bar), hash router, theme, command palette (Ctrl/Cmd K), the store.
- `src/ui.tsx` — `StoreCtx`/`useStore()` and shared parts: `Avatar`, `Channel`, `Badge`, `StatusSelect`, `Seg`, `Drawer`, `Modal` (`top` prop stacks it above a drawer), SVG charts.
- `src/data.ts` — types, seeded demo data, helpers, and the feature logic: `orderProfit`, `draftFromChat`, `suggestReply`, `allocation`, `parseRule`, `CARRIERS`, `etaOf`, and the Direct manager's rules at the end of the file: `chatQueue`, `waitingSince`, `stageOf`, `followUpDue`, `igWindowEnd`, `chatDeal`. A sales chat is also a pipeline card: `deals` in the store is hand-made deals plus `chatDeal()` of each chat, and `moveDeal` moves either. Checks: `checks/chats.ts`.
- `src/screens/` — `Dashboard` (Today), `Orders` (+ `OrderDrawer`, `NewOrder`), `ProductParts` (`Listings`: a product's status in every shop; `AddProducts`: by hand, pasted list, from a shop), `OrderMoney` (pay link, pay page, invoice, packing slip, refund: a section of the order drawer), `Shipment`, `Pipeline`, `Chats`, `Lists` (Customers, Products), `Insights` (Money, Analytics), `Settings`.
- Clinic workspace (routes starting with `c-`): `src/clinic.ts` (demo data, booking rules, reminder texts; no React), `src/clinicStore.tsx` (`useClinic()`), `src/screens/ClinicCalendar.tsx` (calendar, `BookVisit`, `VisitDrawer`), `src/screens/Clinic.tsx` (Today, Requests with the waiting list, Reminders, Patients), `src/screens/ClinicSettings.tsx`, `src/screens/ClinicChats.tsx` (Messages: `wishFromChat` reads a booking request from the words, `wishSlots` finds free times, booking from the chat sends `bookedText`). Doctors, services and reminder hours live in `cfg` (defaults: `DEFAULTS`); rules take it as the first argument. A visit keeps its own `mins`, so changing a service length does not touch booked visits. Its clock is `C_NOW`, not `NOW`. Plan: `docs/clinic-mode.md`.
- `src/styles.css` — design tokens as CSS variables at the top; dark and light themes share names. Mobile layout below 860 px.

Store actions: `setStatus`, `addOrder`, `patchOrder`, `setListing`, `addProducts`, `sendPayLink`, `openPayLink`, `payOrder`, `sendInvoice`, `refundOrder`, `moveDeal`, `sendMessage`, `readChat`, `patchChat`, `openChat`, `openOrder`, `newOrder(customerId?, preset?)`, `go`, `toast`.

## Conventions and gotchas

- Plain CSS classes, no CSS framework, no chart library, no new dependencies without a reason.
- Do not name a class `top` — `.top` is the page header. (A modal modifier called `top` broke layout once; it is `over` now.)
- The route id is `settings` but its URL hash is `#store-settings` (`settings` is reserved by the preview host).
- Demo data is seeded (`seed` in `data.ts`): adding `rnd()` calls before existing generators reshuffles everything. Append new fixtures after the generators (see how `p19` and chat `ch0` are added).
- `NOW` is a fixed date (25 Dec 2026) so the demo is stable.
- Money on the Money screen comes from `txns` in the store (seeded `TXNS` plus what happens in the demo), not from `TXNS` directly. Pay and refund rules are pure functions at the end of `data.ts` (`paidPatch`, `refundPatch`, `refundLeft`, `payLinkState`); refunds are counted in cents.
- Product statuses per shop live in `listings` in the store (`LISTINGS` at start); show them through `listingStatus()`, which lets stock override an active listing. New products are pushed into `PRODUCTS` by `addProducts` (ids `n…`).
- Shared parts in `ui.tsx`: `Tag`/`TagEditor` (presets: `TAG_PRESETS`, `P_TAG_PRESETS`) and `TemplatePanel` (shop `TEMPLATES`, clinic `C_TEMPLATES`). A check fails if a clinic template names a service.
- Tables render twice: `<table>` for desktop and `.mlist` for mobile; keep both in sync.
- Look: the app is a window floating on a pastel wallpaper (`--wall`), light theme by default (storage key `mirta-theme-2`), icon rail by default, primary buttons and other strong marks use `--cta`/`--on-cta` (dark pills), not the accent. On a wide screen `.app` has a transform, so drawers, dialogs and toasts (`position: fixed`) stay inside the window; size them in % of it, not in `vw`/`vh`. Both Today screens are bento grids (`.bento`, `.bento-main`, `.bento-rail`, `.kpi-cards`); `AreaChart` takes `mark`, `Bars` has a hover tooltip; the Ctrl K palette groups results, has scope chips and a key legend. The new-look overrides sit at the end of `styles.css` in blocks by stage, so a later rule there wins over the older one above.
- Channels: 18 ids in `CHANNELS` with `kindOf()` (social networks and messengers, marketplaces, own stores). Product listings use `SHOP_IDS` (no messengers). The ten ids added after the generators (Facebook, Telegram, Viber, WhatsApp, TikTok, OLX, Epicentr, Kasta, Allo, Horoshop) get their demo orders and chats by moving generated ones right after generation (`NEW_MIX`), so the seed is untouched: do not add them to `chanWeights`. Clinic: reminders by SMS, Telegram, Viber; messages also from WhatsApp and Facebook. Research behind the list: `reports/`. Marks: `src/logos.ts` holds brand paths from Simple Icons (CC0) and from Wikimedia Commons files marked public domain, each fitted to its own `vb` box (no dependency); `LOGOS` is for channels (`Channel`), `BRANDS` for carriers and payment services (`Mark`, letters when there is no open logo). Do not copy logos from company sites.
- Delivery and payments: carriers are the keys of `CARRIERS` (Nova Poshta, Ukrposhta, Meest added; Ukrposhta orders are moved after generation). `PAY_METHODS` is what the buyer picks on the pay page (`payOrder(id, byLink, method)` writes it to the event and to `txns`), `PAY_SERVICES` is the Settings list; part of the seeded card payments is relabelled to monobank, Privat24, LiqPay, WayForPay after `TXNS` is built.
- Two languages: `src/i18n.ts`. English text in the code is the key: `t('Sent to {0}', name)`, `tn(n, 'order', 'orders')` (word only, Ukrainian forms in `PL`), `money()` (dollars stored, hryvnias shown at the fixed demo rate `UAH_RATE` = 42), `cur()`, `toShown`/`fromShown` for money inputs, `dateLocale()`. Dictionaries are `src/i18n/uk-*.ts`, merged in order; `uk-fixes.ts` is last and settles shared words. A key with `{0}` also works as a pattern for text built earlier (order history, deal titles), and `$` amounts inside such text are converted. Data labels (statuses, product names, tags through `tagText`) stay English in the data and are translated when shown. Locale: `localStorage['mirta-locale']`, Ukrainian by default in the browser, English in Node, so the checks read English. Text for a buyer is built inside `forBuyer()` (dollars, English dates); shop reply templates are inserted untranslated (`asIs`). Refunds are counted in the smallest coin of the shown currency. Stays English: demo buyers and chats, automation rules (`parseRule`), reading a booking wish from a clinic chat. Screens remount on a language switch (`key={locale}`). Imports in files the checks load need the `.ts` extension (`./i18n.ts`): a folder `src/i18n/` sits next to the file.
- Typeface: Onest via `@fontsource-variable/onest`.
- Copy: sentence case, plain verbs, no all-caps labels. Every new visible string goes through `t()` and gets a Ukrainian entry.
- Fields that save on blur (names in Settings, phone and notes on cards) do not react to scripted `blur()` in a test: type into them for real.

## Done so far

1. Base screens: Today, Orders, Pipeline, Chats, Customers, Products and stock, Money, Analytics, Settings. Dark and light themes, desktop and mobile.
2. Killer features, first wave: order from a chat in one click; "what is left" profit per order; oversell guard; action queue on Today; automations in plain words with a dry run; replies in the buyer's language.
3. Full journey "Instagram chat -> order -> payment -> packing -> shipment -> tracking in chat" (try the first chat, Hugo Jensen, glass reindeer ornament).
4. Clinic mode as a second workspace: website request form, calendar, booking without overlaps, simulated SMS and Telegram reminders, no-shows, per-doctor schedules and services, settings, waiting list, messages from Instagram and Telegram with booking from the chat.
5. Direct manager's day in Chats: owner of each chat, queue by waiting time (late after 15 min), sale stage shared with Pipeline, lost reasons, reminders to write again, Instagram 24-hour reply window hint. Reply templates (`templates` in the store, `fillTemplate`) and team notes (`chat.notes`, each keeps `after` = message count when written, so it holds its place in the thread). Manager figures in Analytics: `chatStats` over `PAST_CHATS` (generated history with its own generator, not `rnd()`) plus live chats via `chatRecord`. Not done: lead source, manager metrics, chats in the clinic.
6. Money and documents: pay link with a buyer's pay page, invoice and packing slip (browser print), full and partial refunds. Demo only: no provider, no tax.
7. Products on several shops (status per channel, adding products three ways), a template library for shop and clinic chats, coloured labels for buyers and patients.

## Next

1. Second-wave features: a real payment provider behind the pay link, packing mode with barcode scanning, restock forecast, buyer risk score, merged buyer profiles, import from other tools.
2. The user's 30-function backlog (messengers, telephony, email, documents and e-invoicing, bank and accounting sync, SMS, auto-calls, Telegram bot commands, lead routing, mailings, permissions, self-booking). Russian-specific items were mapped to international equivalents. Suggested order: money and documents, team, channels, accounting and analytics.
3. Backend, auth, real channel integrations.

Cards: customer tags and notes changed in the UI live in `custEdits` in the store (read tags through it, not `customer.tags`); a patient's `note` is for the team only and must never reach a message text.

## Figma

File "Mirta CRM — UI kit and screens" (key `JCfwVSgw1xtEbSigBI5m9t`) holds three screens (Today, Orders, Chats) in dark and light, built with the Figma plugin API: editable text, auto-layout, vector icons, but hard-coded colours and no components or variables. The other screens, mobile versions and the shipment journey are not in Figma.
