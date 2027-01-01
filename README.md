# Mirta

Front-end prototype of a multichannel order-management CRM: orders from social networks and messengers (Instagram, Facebook, Telegram, Viber, WhatsApp, TikTok), marketplaces (Amazon, Etsy, eBay, Prom, Rozetka, OLX, Epicentr, Kasta, Allo) and your own stores (Shopify, Horoshop, website) in one list.

"Mirta" and the "Hearth & Loom" store are placeholder names. All data is generated locally in `src/data.ts`; there is no backend yet.

## Run

```bash
npm install
npm run dev            # http://localhost:5173
npm run build          # production build in dist/
npm run build:single   # one self-contained HTML file in dist-single/
```

Requires Node 18 or newer.

## What is inside

| Screen | File | Works in the prototype |
| --- | --- | --- |
| Today | `src/screens/Dashboard.tsx` | 7/30-day switch, channel strip filters the revenue chart |
| Orders | `src/screens/Orders.tsx` | status tabs, search, filters, sorting, bulk status change, order panel, new order form |
| Pipeline | `src/screens/Pipeline.tsx` | board with drag and drop, list view |
| Chats | `src/screens/Chats.tsx` | reading, sending, quick replies, creating an order from a chat |
| Customers, Products and stock | `src/screens/Lists.tsx` | search, filters, customer panel, list and grid |
| Money, Analytics | `src/screens/Insights.tsx` | charts are plain SVG, no chart library |
| Settings | `src/screens/Settings.tsx` | channels, business details, statuses, team, automations |

Shell, sidebar, search palette (Ctrl/Cmd K), theme switch and mobile tab bar live in `src/App.tsx`. Shared parts are in `src/ui.tsx`.

## Killer features (first wave)

| Feature | Where to try it | How it is simulated |
| --- | --- | --- |
| Order from a chat in one click | Chats: open Zofia Byrne's or Mia Marchetti's chat, press "Create order" in the hint | `draftFromChat()` looks for product names, quantities and places in the buyer's messages |
| What is left from every order | Orders table column, order panel, Analytics | `orderProfit()` with demo fee, delivery and ads rates in `FEES` |
| Oversell guard | Products and stock: click a product row, move the "Keep back" slider | `allocation()` pauses automatic channels at the safety buffer |
| Action queue | Today: "What to do now" | Buttons call the same store actions as the rest of the app |
| Automations in plain words with a dry run | Settings, Automations | `parseRule()` keyword matching, tested on the last 30 days of demo orders |
| Replies in the buyer's language | Chats: German, French and Spanish chats | `suggestReply()` templates filled from the order and stock |

## The full journey: Instagram chat to a shipped parcel

Open Chats, the first chat (a buyer asking for the glass reindeer ornament):

1. "Create order" in the hint: items, pickup point and carrier are filled in from the chat, with the delivery date promise.
2. The buyer gets a confirmation with a pay link in the chat.
3. Open the order, "Mark as paid": it is confirmed automatically.
4. "Start packing", then "Create shipment": tick the items, pick a carrier, create the label.
5. The tracking number is sent to the buyer's chat in their language.

Carrier prices, transit times, the pay link and the label are demo values (`CARRIERS` in `src/data.ts`, `src/screens/Shipment.tsx`). Carriers include Nova Poshta, Ukrposhta and Meest; the pay page offers card, Apple Pay, Google Pay, monobank, Privat24 and PayPal, and nothing is charged. Brand marks come from Simple Icons (CC0) and Wikimedia Commons files marked public domain; the logos are trademarks of their owners.

There is no AI model or channel API behind these yet. Every "smart" step is a rule over demo data in `src/data.ts`, written so that the function can later be replaced by a real service without touching the screens.

## A Direct manager's day (Chats)

1. Owner: a new chat belongs to nobody until someone presses Take or replies. A chat can be passed to a colleague; replying in someone else's chat shows a warning. Filters: All chats, Mine, Unassigned.
2. Queue: buyers who wait longest come first. The waiting time turns red after 15 minutes.
3. Stage: the same stages as Pipeline, plus "Lost" with a reason and "Not a sale" for returns and delivery questions. A sales chat is a card in Pipeline, and moving it there changes the chat. Stages also move by themselves: a reply starts the conversation, an order from the chat means waiting for payment, payment means won.
4. Write again: a reminder for an hour, tomorrow or three days. The buyer's reply cancels it. Due reminders show on Today with a drafted message; the manager sends it.
5. Instagram chats show how much of the 24-hour reply window is left. This is a hint over demo data: re-check Meta's current rules before a real integration.
6. Templates: ready answers of the shop, inserted into the reply field with the buyer's first name. Type an answer and save it as a new one. They are not translated.
7. Notes: switch the field to "Note" to leave a line for the team inside the thread. The buyer never sees it.
8. Figures in Analytics, "Chats and managers": first reply (median), share of late chats, share of sales chats that became an order, revenue per manager, and why buyers leave. Built from a generated 30-day history plus the chats open now.

To try it: open Oskar Keller's chat (reminder is due, has a note), or Lena Bennett's (nobody owns it).

## Clinic workspace

Switch between Shop and Clinic at the top of the sidebar. The clinic ("Brightside Dental", a placeholder name) has its own menu and demo data.

1. Requests: "Open the website form", send a request as a patient, then "Book" it into a free time.
2. Calendar: day by doctor or week; click a free cell to book, click a visit to move, cancel or mark it.
3. Reminders: pick a visit and answer from the patient's phone (confirm, move, cancel). The calendar changes at once.
4. Today and Patients: what needs attention, no-shows per patient.
5. Settings (gear at the bottom of the sidebar): working days, hours, break and services of each doctor, service lengths, reminder times. Visits that stop fitting are listed, never cancelled.
6. Waiting list (Requests): add someone from the booking form when a day is full. Cancel a visit on that day and "Offer" holds the time for them. To try it, cancel the Fri 25 Dec, 14:00 whitening.

Nothing is really sent, and data resets on reload. Message texts never name the service, and patients without consent get no messages. Scheduling rules are in `src/clinic.ts`; run `npm run check` to test them (needs Node 22.18 or newer). Consent and data retention rules differ by country and must be reviewed before real use.

### Messages in the clinic

Patients write from Instagram and Telegram; those who wait longest come first. When a message names a service ("a cleaning tomorrow morning"), free times appear under the conversation: one click books the visit and confirms it in the chat. If the day is full, the patient goes to the waiting list. A person who is not a patient yet is saved with a phone number first. Confirmations name the clinic, date and time, never the service. To try it: Maya Shah (free times today), Lucia Romano (full day), Mila Sorensen (new person).

### Customer and patient cards

- Customer (Customers): open the chat, add and remove tags, a note for the team, and a summary from the orders: last order, what they buy most, returns and cancellations, what is left after costs, delivery addresses of shipped orders.
- Patient (Patients): open the chat, next visit and waiting list on top, phone and consent for reminders can be changed, a note for the team that never goes into a message.

### Money and documents

- Pay link. "Send pay link" in an order (or under the buyer's orders in a chat) sends the link in the buyer's language. "Open as the buyer" shows the pay page; paying there marks the order paid, confirms a new one, thanks the buyer in the chat and adds the income to Money. The order shows whether the link was sent, opened or paid.
- Documents. Invoice (with prices) and packing slip (without) open from the order and print through the browser, which can also save a PDF. The invoice can be sent in the chat. It carries the seller's details from Settings, Business details (name, tax number, IBAN), made up until you type yours; they stay in the browser. A demo receipt can be issued for a payment or a refund: it is not fiscal and is registered nowhere.
- Refund. A paid order can be refunded in full or in part with a reason; the amount goes to Money as an expense and comes out of "what is left" on the order.

All of it is a demo: no payment provider is connected, no card is asked, no money moves, and the invoice shows no tax.

### Products on several shops

- Status per shop. A product row in Products opens "Shops": one line per channel with a status (not listed, draft, in review, active, paused, out of stock, rejected with the reason, archived), the price on that channel and the next step (publish, pause, resume, fix and resend, archive, restore). "Out of stock" and a pause by the oversell guard are worked out from stock. The list shows "Active on 4 of 6" and can be filtered to products whose shops need attention.
- Adding products. "Add products" has three ways: by hand (the SKU is suggested and checked for duplicates), a pasted list from a sheet or CSV with a row-by-row preview where only good rows are imported, and a demo catalogue of a connected shop. New products start as drafts; a product without a photo cannot be published.

Demo: nothing is sent to a marketplace, "Approve (demo)" stands in for its review, no file is uploaded for a photo.

### Templates and labels

- Templates: 37 ready answers for the shop in nine groups and 24 for the clinic in seven, with search. Fields in braces are filled from what is known ({name}, {order}, {total}, {tracking}, {product}; in the clinic {name}, {clinic}, {address}, {time}); an unknown one stays in braces for the manager. Clinic templates never name a service.
- Labels: a ready coloured set for buyers and another for patients, plus any text of your own; both lists can be filtered by label. Patient labels do not describe health, because the whole team sees them in the list.

## Design tokens

All colours, radii and the typeface are CSS variables at the top of `src/styles.css`. The dark and light themes use the same variable names, so a component never needs to know which theme is on. To rebrand, change `--accent`, `--accent-strong` and the channel colours in `src/data.ts`.

Typeface: Onest (bundled through `@fontsource-variable/onest`, supports Latin and Cyrillic).

Layout switches to the mobile version below 860 px: the sidebar becomes a drawer, tables become lists, a bottom tab bar appears.

## Not done yet

- Backend, authentication, real channel integrations
- Product card, calls, tasks, print templates
- Second-wave features: pay links in chat, packing mode with barcode scanning, restock forecast, buyer risk score, merged buyer profiles, import from other tools
- Interface translations (all strings are in English, inline)

## Languages

The interface is Ukrainian with hryvnias by default; the UA/EN button in the top bar switches to English with dollars. Amounts are stored in hryvnias to the kopiyka; dollars are counted at a fixed demo rate (42 ₴), not a live one. The demo has five Ukrainian buyers with four chats in Ukrainian; the other buyers and chats, and the automation rules, stay in English.

## Live part: real Telegram chats

Optional. The app stays a demo until you copy `.env.example` to `.env.local` and fill in the address and the publishable key of a Supabase project that has the migration from `supabase/migrations/` and the three functions from `supabase/functions/` (`telegram-webhook` is deployed without JWT verification: it checks Telegram's own secret). Then Settings, Telegram: create the first account (it becomes the owner), paste the bot token from @BotFather. Messages to the bot arrive in Chats marked "live", replies go back to the buyer. Everything else in the app is still demo data.
