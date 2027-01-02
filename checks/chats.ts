// Run with `npm run check`. Rules of the Direct manager's day in src/data.ts.
import { usd } from '../src/i18n.ts'
import { CHANNELS, FEES, SHOP_IDS, kindOf, CHANNEL_IDS, LISTINGS, PRODUCTS, TAG_PRESETS, TEMPLATE_GROUPS, listingStatus, listingSummary, makeProduct, money, productErrors, productGaps, publishListing, sellingOn, suggestSku, type Listings, type Product, CHATS, NOW, PAY_LINK_TEXT, canSendPayLink, invoiceNo, paidPatch, payLinkState, payUrl, refundLeft, refundPatch, customerSummary, orderProfit, MANAGERS, PAST_CHATS, PAST_ORDERS, TXNS, periodBefore, growth, conversion, chatRecord, chatStats, sourceStats, sourceOf, TEMPLATES, customer, fillTemplate, ORDERS, STAGES, chatDeal, chatQueue, draftFromChat, followUpDue, igWindowEnd, isLate, span, stageOf, waitingSince, type Chat, type Message, type Order } from '../src/data.ts'

const ok = (cond: boolean, what: string) => { if (!cond) throw new Error('FAILED: ' + what) }
const MIN = 60e3
const m = (from: Message['from'], minsAgo: number): Message => ({ id: from + minsAgo, from, text: 'x', at: NOW - minsAgo * MIN })
const chat = (id: string, messages: Message[], more: Partial<Chat> = {}): Chat => ({ id, customerId: CHATS[0].customerId, channel: 'instagram', unread: 0, lang: 'en', stage: 'talk', messages, ...more })
const a = chat('a', [m('them', 50), m('us', 40), m('them', 30), m('them', 20)])   // waits 30 min
const b = chat('b', [m('them', 90)])                                              // waits 90 min
const c = chat('c', [m('them', 10), m('us', 5)])                                  // answered 5 min ago
const d = chat('d', [m('them', 300), m('us', 200)])                               // answered long ago

ok(waitingSince(a) === NOW - 30 * MIN && waitingSince(c) === null, 'waiting starts at the first unanswered message')
ok(chatQueue([c, a, d, b]).map(x => x.id).join('') === 'bacd', 'longest wait first, then answered chats, newest first')
ok(isLate(a) && !isLate(c) && !isLate(chat('e', [m('them', 10)])), 'late only after 15 minutes without an answer')
ok(span(30 * MIN) === '30 min' && span(90 * MIN) === '2 h' && span(72 * 60 * MIN) === '3 d', 'waiting time reads well')

ok(followUpDue({ ...c, followUpAt: NOW - 1 }), 'a passed reminder is due')
ok(!followUpDue({ ...c, followUpAt: NOW + MIN }), 'a future reminder is not due')
ok(!followUpDue({ ...a, followUpAt: NOW - 1 }), 'the buyer answered, so the reminder is off')
ok(!followUpDue(c), 'no reminder, nothing due')

ok(igWindowEnd(a) === NOW - 20 * MIN + 24 * 60 * MIN, 'Instagram window runs 24 h from the buyer’s last message')
ok(igWindowEnd({ ...a, channel: 'etsy' }) === null, 'other channels have no window')

ok(chatDeal({ ...a, stage: 'lost' }, []) === null && chatDeal({ ...a, stage: 'none' }, []) === null, 'lost and not-a-sale chats are not in the pipeline')
const hugo = chatDeal(CHATS[0], ORDERS)!, draft = draftFromChat(CHATS[0])!
ok(hugo.chatId === 'ch0' && hugo.stage === 'talk' && hugo.value === draft.items.reduce((s, i) => s + i.qty * i.price, 0) && hugo.value > 0, 'a chat card takes its value from the drafted order')
ok(chatDeal({ ...a, saleOrderId: ORDERS[0].id, stage: 'invoice' }, ORDERS)!.value === ORDERS[0].total, 'after the order exists, the card shows its total')
ok(stageOf({ ...a, stage: 'lost', lostReason: 'price' }).label === 'Lost: too expensive', 'a lost chat says why')

ok(fillTemplate('Hi {name}! {name}?', CHATS[0]) === `Hi ${customer(CHATS[0].customerId).name.split(' ')[0]}! ${customer(CHATS[0].customerId).name.split(' ')[0]}?`, 'a template takes the buyer’s first name')
ok(waitingSince({ ...a, notes: [{ id: 'n', at: NOW, by: 'm1', text: 'x', after: 4 }] }) === waitingSince(a), 'a note for the team is not an answer to the buyer')

// manager figures
const rec = chatRecord(chat('r', [m('them', 50), m('them', 45), m('us', 20)], { managerId: 'm2' }), [])!
ok(rec.replyMin === 30 && rec.late && rec.sale, 'first reply is counted from the buyer’s first message')
ok(chatRecord(a, []) === null, 'a chat nobody owns is in nobody’s figures')
ok(chatRecord(chat('w', [m('them', 40)], { managerId: 'm2' }), [])!.late && !chatRecord(chat('w', [m('them', 5)], { managerId: 'm2' }), [])!.late, 'an unanswered buyer is late after 15 minutes')
const live = [
  chat('s1', [m('them', 30), m('us', 28)], { managerId: 'm2', saleOrderId: ORDERS[0].id, stage: 'won' }),
  chat('s2', [m('them', 60), m('us', 20)], { managerId: 'm2', stage: 'lost', lostReason: 'price' }),
  chat('s3', [m('them', 9), m('us', 3)], { managerId: 'm2', stage: 'none' }),
  chat('s4', [m('them', 9), m('us', 8)], { managerId: 'm3', stage: 'lost' }),
]
const st = chatStats(live, ORDERS.map((o, i) => i ? o : { ...o, status: 'delivered' as const }), 30, []), marco = st.rows.find(r => r.m.id === 'm2')!
ok(marco.chats === 3 && marco.sales === 2 && marco.orders === 1 && marco.revenue === ORDERS[0].total, 'not-a-sale chats count as chats, not as sales')
ok(marco.replyMin === 6 && marco.late === 1, 'median first reply and late chats per manager')
ok(st.lostTotal === 2 && st.lost.map(x => x.id + x.n).join() === 'price1,other1', 'lost chats are grouped by reason')
ok(chatStats(live, ORDERS, 30, [{ ...rec, at: NOW - 40 * 24 * 60 * MIN }]).rows.find(r => r.m.id === 'm2')!.chats === 3, 'chats older than the period are left out')
const demo = chatStats(CHATS, ORDERS, 30), week = chatStats(CHATS, ORDERS, 7)
ok(demo.rows.length === MANAGERS.length && demo.rows.every(r => r.replyMin !== null && r.late <= r.chats && r.orders <= r.sales), 'the demo has sane figures for every manager')
ok(week.rows.every(r => r.chats < demo.rows.find(x => x.m.id === r.m.id)!.chats) && demo.lostTotal > 10, 'a week holds fewer chats than a month')
ok(PAST_CHATS.every(r => r.at < NOW && !(r.lost && r.revenue !== undefined)), 'a past chat is never both lost and paid')

// where buyers come from
{
  const l = [chat('q1', [m('them', 9)], { source: 'ad' }), chat('q2', [m('them', 9)], { managerId: 'm2', source: 'ad', saleOrderId: ORDERS[0].id }), chat('q3', [m('them', 9)], { stage: 'none', source: 'ad' }), chat('q4', [m('them', 9)], {})]
  const s = sourceStats(l, ORDERS.map((o, i) => i ? o : { ...o, status: 'delivered' as const }), 30, []), ad = s.find(x => x.id === 'ad')!
  ok(ad.chats === 2 && ad.orders === 1 && ad.revenue === ORDERS[0].total, 'a source counts sales chats, also those nobody owns yet')
  { const tx = (id: string, source: string | undefined, amount: number, daysAgo: number, category = 'Ads') => ({ id, at: NOW - daysAgo * 864e5, kind: 'expense' as const, category, amount, method: 'Card', ref: 'Invoice', source })
    const a = sourceStats(l, ORDERS, 30, [], [tx('a', 'ad', 40, 2), tx('b', 'ad', 10, 5), tx('c', 'ad', 99, 40), tx('d', 'blogger', 70, 3), tx('e', undefined, 5, 3), tx('f', undefined, 8, 3, 'Packaging')]), of = (id: string) => a.find(x => x.id === id)
    ok(of('ad')?.spent === 50 && of('')?.spent === 5, 'ad spend is added up by source inside the period, other expenses stay out')
    ok(of('blogger')?.spent === 70 && of('blogger')?.chats === 0, 'a source with spend and no chats is still shown') }
  ok(s.find(x => x.id === '')?.chats === 1, 'a chat without a source is shown as not set')
  ok(sourceOf({ ...l[3], channel: 'olx' }) === 'market' && sourceOf({ ...l[3], channel: 'olx', source: '' }) === '' && sourceOf({ ...l[3], channel: 'olx', source: 'ad' }) === 'ad', 'a marketplace chat names its source until a manager changes it')
  const d = sourceStats(CHATS, ORDERS, 30), sum = (k: 'orders' | 'revenue') => d.reduce((n, x) => n + x[k], 0)
  ok(d.length === 9 && sum('orders') === demo.rows.reduce((n, r) => n + r.orders, 0) && sum('revenue') === demo.rows.reduce((n, r) => n + r.revenue, 0), 'orders by source add up to orders by manager')
}

// customer card
{
  const [o1, o2, o3] = ORDERS, id = 'cx', mk = (o: typeof o1, more: object) => ({ ...o, customerId: id, ...more })
  const sum = customerSummary(id, [mk(o1, { status: 'delivered', createdAt: NOW - 5000, items: [{ productId: 'p1', qty: 1, price: 10 }, { productId: 'p2', qty: 3, price: 5 }], delivery: { name: 'A', phone: '1', address: 'Street 1' } }),
    mk(o2, { status: 'returned', createdAt: NOW - 1000, items: [{ productId: 'p1', qty: 9, price: 10 }], delivery: { name: 'A', phone: '1', address: 'Street 1' } }), mk(o3, { status: 'cancelled', createdAt: NOW - 9000 }), o1])
  ok(sum.last === NOW - 1000 && sum.returned === 1 && sum.cancelled === 1, 'the card counts the last order, returns and cancellations')
  ok(sum.favourite?.product.id === 'p2' && sum.favourite.qty === 3, 'returned orders do not count towards what the buyer likes')
  ok(sum.addresses.join() === 'Street 1' && Math.abs(sum.profit - orderProfit(mk(o1, { status: 'delivered', items: [{ productId: 'p1', qty: 1, price: 10 }, { productId: 'p2', qty: 3, price: 5 }] })).profit) < 1e-9, 'addresses are not repeated; profit counts kept orders only')
  ok(customerSummary('nobody', ORDERS).last === null && customerSummary('nobody', ORDERS).favourite === null, 'a buyer without orders has an empty summary')
}

// demo data
ok(CHATS[0].id === 'ch0' && CHATS[0].managerId === 'm1', 'the journey chat is first and belongs to the owner')
ok(CHATS.every(x => STAGES.some(s => s.id === x.stage) || x.stage === 'none' || x.stage === 'lost'), 'every demo chat has a known stage')
ok(CHATS.some(x => !x.managerId && waitingSince(x) !== null), 'the demo has an unassigned buyer waiting')
ok(TEMPLATES.length > 0 && CHATS.some(x => x.notes?.every(n => n.after <= x.messages.length)), 'the demo has templates and a note placed inside its thread')
ok(CHATS.filter(followUpDue).length === 3, 'the demo has three reminders due')
// money: pay link and refunds
{
  const o: Order = { ...ORDERS[0], pay: 'unpaid', status: 'new', total: 32.9, refunded: undefined, payLink: undefined }
  ok(canSendPayLink(o) && !canSendPayLink({ ...o, status: 'cancelled' }) && !canSendPayLink({ ...o, pay: 'paid' }), 'a pay link goes only to an unpaid order that is not cancelled')
  ok(payLinkState(o) === 'none' && payLinkState({ ...o, payLink: { sentAt: 1 } }) === 'sent' && payLinkState({ ...o, payLink: { sentAt: 1, openedAt: 2 } }) === 'opened' && payLinkState({ ...o, payLink: { sentAt: 1, openedAt: 2, paidAt: 3 } }) === 'paid', 'the link goes from sent to opened to paid')
  ok(paidPatch(o).status === 'confirmed' && paidPatch({ ...o, status: 'packing' }).status === 'packing', 'paying confirms a new order and leaves a later status alone')
  ok(refundLeft(o) === 0 && refundPatch(o, 5) === null, 'an unpaid order has nothing to refund')
  const paid = { ...o, ...paidPatch(o) }
  ok(refundPatch(paid, 0) === null && refundPatch(paid, -1) === null && refundPatch(paid, 32.91) === null, 'a refund must be positive and not above what was paid')
  const part = { ...paid, ...refundPatch(paid, 10.1)! }
  ok(part.pay === 'paid' && part.refunded === 10.1 && refundLeft(part) === 22.8, 'a partial refund keeps the order paid and lowers what is left')
  const full = { ...part, ...refundPatch(part, 22.8)! }
  ok(full.pay === 'refunded' && full.refunded === 32.9 && refundLeft(full) === 0 && refundPatch(full, 1) === null, 'refunding the rest marks the order refunded and closes further refunds')
  ok(Math.abs(orderProfit(paid).profit - orderProfit(part).profit - 10.1) < 1e-9, 'a refund comes out of what is left on the order')
  ok(PAY_LINK_TEXT.de(o.num, '$32.90', payUrl(o)).includes(payUrl(o)) && invoiceNo(o) === 'INV-' + o.num, 'the pay text carries the link and the invoice has its number')
}
// products on several shops
{
  const p: Product = { ...PRODUCTS[0], id: 'x', stock: 20, reserved: 0 }
  const all: Listings = { x: { instagram: { state: 'active' }, amazon: { state: 'active' }, etsy: { state: 'rejected', reason: 'r' }, ebay: { state: 'draft' } } }
  const st = (q: Product, ch: 'instagram' | 'amazon' | 'etsy' | 'ebay' | 'site') => listingStatus(q, ch, all, 3)
  ok(st(p, 'site') === 'none' && st(p, 'amazon') === 'active' && st(p, 'etsy') === 'rejected' && st(p, 'ebay') === 'draft', 'a listing shows what was set for its shop')
  ok(st({ ...p, stock: 3 }, 'amazon') === 'paused' && st({ ...p, stock: 3 }, 'instagram') === 'active', 'at the safety buffer marketplaces pause and chat sales go on')
  ok(st({ ...p, stock: 2, reserved: 2 }, 'amazon') === 'out' && st({ ...p, stock: 0 }, 'instagram') === 'out' && st({ ...p, stock: 0 }, 'ebay') === 'draft', 'no stock shows as out of stock only where the product was on sale')
  const s = listingSummary(p, all)
  ok(s.listed === 4 && s.active === 2 && s.attention === 2 && sellingOn(p, all).join() === 'instagram,amazon', 'the summary counts shops, active ones and those needing attention')
  ok(publishListing(p, 'amazon')?.state === 'review' && publishListing(p, 'site')?.state === 'active' && publishListing({ ...p, noPhoto: true }, 'site') === null && productGaps({ ...p, price: 0, noPhoto: true }).join() === 'price,photo', 'publishing needs a complete product and marketplaces review first')
  ok(PRODUCTS.every(q => CHANNEL_IDS.some(c => LISTINGS[q.id]?.[c])) && ['review', 'rejected', 'draft', 'paused', 'archived'].every(x => Object.values(LISTINGS).some(r => Object.values(r).some(l => l.state === x))), 'the demo has every product listed and one example of each status')
  // adding products
  const taken = PRODUCTS.map(q => q.sku)
  ok(suggestSku('Kitchen', taken) === 'KI-2027' && suggestSku('', []) === 'PR-1001', 'a suggested SKU takes the category letters and the next number')
  ok(productErrors({ name: 'A', sku: 'ki-1040', category: 'K', price: 5, cost: 1, stock: 1 }, taken).join().includes('already used') && productErrors({ name: '', sku: 'N-1', category: '', price: 0, cost: 0, stock: 1.5 }, taken).length === 3, 'a new product needs a name, a free SKU, a price and whole stock')
  const cg = await import('../src/catalog.ts'), file = (text: string) => cg.readProducts(cg.readSheet(text))
  const rows = file('Name;SKU;Category;Price;Cost;Stock\nNapkins;;Kitchen;26;11;48\nSpoon;KI-2050;Kitchen;abc;4;120\nPlate;;Kitchen;9,5;;\n\nCup;KI-2050;Kitchen;8;3;10\nCup two;ki-2050;Kitchen;8;3;10')
  ok(rows.length === 5 && rows[0].input!.sku === 'KI-2027' && !rows[0].errors.length && rows[0].input!.stock === 48 && rows[0].line === 2, 'a file gives an empty SKU a number')
  ok(rows[1].errors.join().includes('price') && !rows[2].errors.length && rows[2].input!.price === usd(9.5) && rows[2].input!.sku === 'KI-2028', 'bad rows are named and good ones keep going')
  ok(!rows[3].errors.length && rows[4].errors.join().includes('already used'), 'a SKU taken by an earlier row of the same file is refused')
  const plain = file('Mug\tMU-1\tKitchen\t$24.00\t9\t5\nBowl\tMU-2\tKitchen\t1,250.50\t9\t5'); ok(plain.length === 2 && plain.every(x => !x.errors.length) && plain[1].input!.price === usd(1250.5), 'without a header row the columns come in the usual order')
  const dress = file('Назва;Colour;Size;Ціна;Вага, кг;Габарити;Штрихкод\nСукня;Black;S;50;0,35;30x20x5;4006381333931\nСукня;Black;M;50;;;4006381333932\nСукня;Black;S;50;;;\nСукня;Black;;50;;;\nLinen shirt;Red;M;48;;;')
  ok(dress[0].input!.weight === 350 && dress[0].input!.size!.join() === '30,20,5' && dress[0].input!.group!.startsWith('f') && dress[0].input!.opts!.Size === 'S', 'rows with attributes are variants, kilograms become grams')
  ok(dress[1].errors.join().includes('has a mistake') && dress[2].errors.join().includes('already there') && dress[3].errors.join().includes('differ') && dress[4].input!.group === 'g1' && !dress[4].errors.length, 'a wrong barcode and a repeated variant are refused, a new colour joins the product that is here')
  const change = file('SKU;Price;Stock;Description;Barcode\nKI-1040;40;999;"Two lines\nand a ""quote""";\nKI-1047;24;1;;')
  ok(change.length === 2 && change[0].was!.sku === 'KI-1040' && change[0].patch!.price === usd(40) && change[0].patch!.desc!.includes('\n') && !('stock' in change[0].patch!) && !Object.keys(change[1].patch!).length, 'a known SKU changes its card, an empty cell and the stock change nothing')
  const back = file(cg.toCsv(PRODUCTS, true)); ok(back.length === PRODUCTS.length && back.every(x => x.was && !x.errors.length && !Object.keys(x.patch!).length), 'an exported file comes back without changes')
  // the rest of the card in a file: both languages, both ways
  { const { setLocale } = await import('../src/i18n.ts')
  const x0 = PRODUCTS[0], full = { status: 'waiting' as const, oldPrice: usd(59.9), minPrice: usd(20.05), minStock: 0, buyCur: 'EUR' as const, uktzed: '0901210000', vat: '20', unit: 'pack', brand: 'Hearth', country: 'Ukraine', packNote: 'Fragile' }, keep0 = { ...x0 }
  for (const lang of ['en', 'uk'] as const) { setLocale(lang); Object.assign(x0, full)
    const text = cg.toCsv([x0], true), same0 = file(text)[0]; ok(!same0.errors.length && !Object.keys(same0.patch!).length, 'every new field comes back without changes: ' + lang + ' ' + JSON.stringify(same0))
    for (const k of Object.keys(full)) delete x0[k as 'brand']
    const fresh = file(text)[0]; ok(!fresh.errors.length && Object.entries(full).every(([k, v]) => String(fresh.patch![k as 'brand']) === String(v)), 'an empty card takes every new field: ' + lang + ' ' + JSON.stringify(fresh.patch))
    Object.assign(x0, keep0) }
  setLocale('en')
  x0.status = 'archived'; const on = file(`SKU;Status\n${x0.sku};Active`)[0], on2 = file(`SKU;Status\n${x0.sku};`)[0]; ok('status' in on.patch! && on.patch!.status === undefined && !('status' in on2.patch!), 'a file brings a product back on sale, an empty cell does not'); delete x0.status
  const buy = file('Назва;Категорія;Ціна;Собівартість;Валюта закупівлі;Статус;Мін. ціна (РРЦ);Мін. залишок\nA;Home;50;9,25;€;Draft;40;5\nB;Home;50;9;біткоїн;;;\nC;Home;50;9;;;60;')
  ok(Math.abs(buy[0].input!.cost - usd(10)) < .01 && buy[0].input!.price === usd(50) && buy[0].input!.minPrice === usd(40) && buy[0].input!.minStock === 5 && buy[0].input!.status === 'draft' && buy[0].input!.stock === 0 && buy[1].errors.length === 1 && buy[2].errors.length === 1, 'the cost is read in the currency of the purchase, an unknown word and a price below the minimum are refused ' + JSON.stringify(buy)) }
  ok(cg.toCsv([{ ...PRODUCTS[0], desc: '=1+1' }], false).includes("'=1+1"), 'a text cannot run as a formula in Excel')
  ok(cg.movePrice(usd(10), 'up', 15, false) === usd(11.5) && cg.movePrice(usd(10), 'up', 15, true) === usd(12) && cg.movePrice(10, 'down', 100, false) === null && cg.movePrice(10, 'set', NaN, true) === null, 'prices move by percent and never to nothing')
  const L1 = { a: { site: { state: 'active' as const, price: 9 }, prom: { state: 'draft' as const } }, b: {} }, two = [{ ...PRODUCTS[0], id: 'a' }, { ...PRODUCTS[0], id: 'b', noPhoto: true }]
  const pub = cg.moveShops(two, L1, ['site', 'prom'], 'publish'); ok(pub.set.length === 1 && pub.set[0].l.state === 'review' && pub.lack.length === 1 && cg.moveShops(two, L1, ['site'], 'pause').set[0].l.price === 9, 'publishing skips what is on sale and names what lacks a photo')
  const see = (f: object) => PRODUCTS.filter(p => cg.fits(p, { ...cg.NO_PICK, ...f }, { listings: LISTINGS, promos: [], buffers: {}, options: [] }))
  ok(see({}).length === PRODUCTS.length && see({ lo: '20', hi: '40' }).every(p => p.price >= usd(20) && p.price <= usd(40)) && see({ mark: ['barcode'] }).every(p => !p.barcode) && see({ mark: ['barcode', 'weight'] }).length > see({ mark: ['barcode'] }).length && see({ q: PRODUCTS[0].barcode }).length === 1 && !see({ mlo: '99' }).length, 'price, margin, gaps in the card and the barcode find products')
  const cardErr = (x: object) => productErrors({ name: 'A', sku: 'ZZ-1', category: 'Home', price: 10, cost: 2, stock: 1, ...x }, []).length
  ok(!cardErr({ minPrice: 10, oldPrice: 12, minStock: 0, uktzed: '3307490000' }) && [{ minPrice: 11 }, { minStock: -1 }, { minStock: 1.5 }, { uktzed: '33A7' }, { uktzed: '330' }, { barcode: 'AB-12' }, { oldPrice: -1 }, { weight: -5 }, { cost: -1 }].every(x => cardErr(x) === 1), 'the new fields of a card take only what makes sense')
  const plainCard = { ...PRODUCTS[0], stock: 20, reserved: 0 }; ok(see({ mark: ['s-active'] }).length === PRODUCTS.length && !see({ mark: ['s-draft'] }).length && !sellingOn({ ...plainCard, status: 'archived' }, LISTINGS).length && sellingOn(plainCard, LISTINGS).length > 0 && listingStatus({ ...plainCard, status: 'waiting' }, 'site', LISTINGS) === 'paused' && productGaps({ ...plainCard, status: 'draft' }).length === 1, 'a product that is not on sale leaves the shops')
  const made = makeProduct(rows[0].input!, 99)
  ok(made.id === 'n99' && made.reserved === 0 && made.hue >= 0 && made.hue < 360, 'a new product starts with nothing reserved')
  // templates and labels
  const hugo = CHATS[0], o = ORDERS.filter(x => x.customerId === hugo.customerId).sort((a, b) => b.createdAt - a.createdAt)[0]
  ok(fillTemplate('Hi {name}, {product}', hugo, []).includes('Hugo') && !fillTemplate('Hi {name}, {product}', hugo, []).includes('{product}') && fillTemplate('{order} {tracking}', hugo, []) === '{order} {tracking}', 'a template fills what is known and leaves the rest in braces')
  ok(!o || fillTemplate('{order} {total}', hugo) === `#${o.num} ${money(o.total, 2)}`, 'order fields come from the latest order of the buyer')
  ok(TEMPLATES.length >= 30 && new Set(TEMPLATES.map(t => t.id)).size === TEMPLATES.length && TEMPLATES.every(t => TEMPLATE_GROUPS.includes(t.group!)) && TEMPLATE_GROUPS.every(g => TEMPLATES.some(t => t.group === g)), 'templates have unique ids and every group is used')
  ok(TEMPLATES.every(t => (t.text.match(/\{(\w+)\}/g) ?? []).every(f => ['{name}', '{order}', '{total}', '{tracking}', '{product}'].includes(f))), 'templates use only known fields')
  ok(new Set(TAG_PRESETS.map(t => t.name.toLowerCase())).size === TAG_PRESETS.length && TAG_PRESETS.length >= 12, 'ready labels are unique')
}
{ // channels: social networks and messengers, marketplaces, own stores
  ok(CHANNEL_IDS.every(c => FEES[c] && CHANNELS[c].name && ['social', 'market', 'store'].includes(kindOf(c))) && new Set(CHANNEL_IDS.map(c => CHANNELS[c].short)).size === CHANNEL_IDS.length, 'every channel has a kind, fees and its own mark')
  ok((['telegram', 'viber', 'whatsapp', 'facebook', 'tiktok'] as const).every(c => !SHOP_IDS.includes(c)) && SHOP_IDS.includes('instagram') && SHOP_IDS.includes('olx'), 'messengers hold no product listings')
  ok((['telegram', 'viber', 'olx', 'horoshop', 'epicentr', 'kasta', 'allo', 'tiktok', 'facebook', 'whatsapp'] as const).every(c => ORDERS.some(o => o.channel === c && o.events[0].text.includes(CHANNELS[c].name))) && ORDERS.length === 250, 'the demo has orders from every new channel and the same number of orders')
  ok(igWindowEnd({ ...CHATS[0], channel: 'whatsapp' }) !== null && igWindowEnd({ ...CHATS[0], channel: 'telegram' }) === null, 'the 24-hour window is for Meta channels only')
}
{ // Ukrainian buyers: chats in Ukrainian, replies and order drafts work on them, texts follow the buyer and not the interface
  const { setLocale } = await import('../src/i18n.ts')
  const { product, suggestReply, followUpReply } = await import('../src/data.ts')
  const ua = CHATS.filter(c => c.lang === 'uk'), by = (id: string) => ua.find(c => c.id === id)!
  ok(ua.length === 4 && ua.every(c => /[а-яіїє]/i.test(c.messages[0].text) && c.messages.every(m => m.tr)) && CHATS[0].id === 'ch0', 'four Ukrainian chats, each message with the English line the rules read')
  ok(ORDERS.length === 250 && ['ua1', 'ua3', 'ua4', 'ua5'].every(id => ORDERS.some(o => o.customerId === id)) && ORDERS.filter(o => o.customerId.startsWith('ua')).every(o => o.carrier === 'Nova Poshta' || o.carrier === 'Ukrposhta'), 'Ukrainian buyers have orders with Ukrainian carriers, the order count is unchanged')
  const d = draftFromChat(by('ua1'))!
  ok(d.items[0].qty === 1 && product(d.items[0].productId).name.startsWith('Wool throw') && d.carrier === 'Nova Poshta', 'an order is drafted from a Ukrainian chat')
  const stock = suggestReply(by('ua2'), ORDERS)!, where = suggestReply(by('ua3'), ORDERS)!
  ok(/є в наявності/.test(stock.text) && !/Stoneware/.test(stock.text) && /Ваше замовлення #\d+/.test(where.text), 'replies to a Ukrainian buyer are in Ukrainian, with the Ukrainian product name')
  ok(followUpDue(by('ua4')) && /^Добрий день, Андрій/.test(followUpReply(by('ua4')).text), 'a reminder to write again is in Ukrainian')
  ok(/₴$/.test(fillTemplate('{total}', by('ua3'))) && fillTemplate('{total}', CHATS.find(c => c.lang !== 'uk' && ORDERS.some(o => o.customerId === c.customerId))!).startsWith('$'), 'a Ukrainian buyer sees hryvnias in the English interface, the others dollars')
  setLocale('uk'); ok(chatDeal(by('ua2'), ORDERS)!.title.startsWith('Вітаю'), 'in the Ukrainian interface a deal is named by the buyer’s own words'); setLocale('en')
  ok(chatDeal(by('ua2'), ORDERS)!.title.startsWith('Hello'), 'in the English interface by their translation')
}
{ // connections and automations: every service has a spec, every text has a Ukrainian line, rules are read in Ukrainian too
  const { CONNECT, AUTOMATIONS, CARRIERS, PAY_SERVICES, parseRule } = await import('../src/data.ts')
  const { t, setLocale } = await import('../src/i18n.ts')
  const all = [...CHANNEL_IDS, ...Object.keys(CARRIERS), ...PAY_SERVICES.map(p => p[0])]
  ok(all.every(id => CONNECT[id] && (CONNECT[id].via || CONNECT[id].fields?.length)), 'every channel, carrier and payment service says how it is connected')
  ok(AUTOMATIONS.length >= 25 && new Set(AUTOMATIONS.map(r => r[1])).size === AUTOMATIONS.length, 'the automation library has 25 different rules')
  const en = parseRule('When an Instagram order over $150 is paid, tag the buyer as VIP and notify the owner')!
  setLocale('uk')
  const texts = [...Object.values(CONNECT).flatMap(c => [c.need, c.gives, ...(c.fields ?? [])]), ...AUTOMATIONS.flatMap(r => [r[0], r[1], r[2]])]
  ok(texts.every(x => t(x) !== x), 'connection and automation texts are translated: ' + texts.find(x => t(x) === x))
  const uk = parseRule('Коли замовлення з Instagram понад 6300 ₴ оплачено, додати мітку VIP і сповістити власника')!
  ok(uk.when.join() === en.when.join() && uk.then.join() === en.then.join() && ORDERS.filter(uk.test).length === ORDERS.filter(en.test).length, 'a rule written in Ukrainian with hryvnias means the same as in English with dollars')
  const pack = parseRule('Коли замовлення з Etsy оплачено, перевести в «Пакування» і написати покупцеві')!, late = parseRule('Коли замовлення не оплачено, нагадати покупцеві')!
  ok(pack.then.join() === 'move to Packing,message the customer' && late.when.join() === 'not paid yet' && late.then.join() === 'message the customer', 'Ukrainian rules name a status and a reminder')
  setLocale('en')
}
{ // logos, carriers and payment services
  const { LOGOS, BRANDS } = await import('../src/logos.ts')
  const { CARRIERS, PAY_METHODS, PAY_SERVICES, TXNS } = await import('../src/data.ts')
  const plain = (l?: { d: string; vb: string }) => !l || (/^M[0-9A-Za-z .-]+$/.test(l.d) && /^0 0 [\d.]+ [\d.]+$/.test(l.vb))
  ok(Object.keys(LOGOS).every(c => CHANNEL_IDS.includes(c as never)) && Object.values(LOGOS).every(plain) && Object.values(BRANDS).every(b => b.bg && b.short && plain(b.logo)), 'every logo belongs to a channel or a service and is a plain path')
  ok([...Object.keys(CARRIERS), ...PAY_METHODS.filter(m => m !== 'Card'), ...PAY_SERVICES.map(s => s[0]), 'Visa', 'Mastercard'].every(n => BRANDS[n]), 'every carrier and payment service has a mark')
  ok(ORDERS.every(o => o.carrier in CARRIERS) && ORDERS.some(o => o.carrier === 'Ukrposhta') && ORDERS.some(o => o.carrier === 'Nova Poshta') && ORDERS.length === 250, 'every order has a known carrier, Nova Poshta and Ukrposhta included')
  ok(['monobank', 'Privat24', 'LiqPay', 'WayForPay'].every(m => TXNS.some(t => t.method === m)) && TXNS.every(t => t.kind === 'income' || !BRANDS[t.method]), 'the demo has payments through Ukrainian services, expenses stay as they were')
}
{ // interface language: English in the checks, Ukrainian through the dictionary
  const { t, tn, money: m, setLocale, getLocale } = await import('../src/i18n.ts')
  ok(getLocale() === 'en' && t('Orders') === 'Orders' && t('Sent to {0}', 'Ann') === 'Sent to Ann' && tn(2, 'order', 'orders') === 'orders' && m(usd(1234.5), 2) === '$1,234.50', 'English text and dollars stay as written')
  setLocale('uk')
  ok(/₴$/.test(m(10)) && m(420).startsWith('420') && t('some text nobody translated') === 'some text nobody translated', 'Ukrainian shows hryvnias as they are stored and falls back to English text')
  { // a refund typed in hryvnias: 1000 ₴ stays 1000 ₴, the history line follows the currency, the limit holds
    const o = { ...ORDERS[0], total: 9198, pay: 'paid' as const, refunded: undefined }
    const p = refundPatch(o, 1000)!
    ok(m(p.refunded!, 2).startsWith('1') && /000,00/.test(m(p.refunded!, 2)) && p.pay === 'paid', 'a refund of 1000 hryvnias is booked as 1000 hryvnias')
    ok(refundPatch({ ...o, ...p }, refundLeft({ ...o, ...p }))?.pay === 'refunded' && refundPatch({ ...o, ...p }, refundLeft({ ...o, ...p }) + 0.01) === null, 'the rest can be refunded in full, and not a kopiyka more')
    ok(/^Повернено 1.000,00\u00a0₴: /.test(t('Refunded ₴1000.00: Item returned')), 'a refund line in the order history is shown in hryvnias')
  }
  ok(fillTemplate('{total}', CHATS.find(c => ORDERS.some(o => o.customerId === c.customerId))!).startsWith('$'), 'a template for the buyer keeps dollars in the Ukrainian interface')
  setLocale('en')
  ok(t('Refunded ₴1000.00: Item returned') === 'Refunded $23.81: Item returned' && t('Refunded ₴504.00: Item returned') === 'Refunded $12.00: Item returned', 'in English the same line reads in dollars')
}

// The live part: every text of the real Telegram dialog has a Ukrainian line, and the database keeps the token closed.
{
  const { readFileSync } = await import('node:fs')
  const { L } = await import('../src/i18n/uk-live.ts')
  const used = [...(readFileSync('src/screens/LiveTelegram.tsx', 'utf8') + readFileSync('src/App.tsx', 'utf8').split('sendLive')[1].split('\n')[0]).matchAll(/'((?:[^'\\]|\\.)*[a-z]{3}(?:[^'\\]|\\.)*)'/g)].map(m => m[1]).filter(s => /^[A-Z]/.test(s) && s.includes(' '))
  const missing = used.filter(s => !(s in L) && !['{0} is connected', 'Connect {0}', 'What you get', 'What you need'].includes(s))
  ok(missing.length === 0, 'live texts without Ukrainian: ' + missing.join(' | '))
  const sql = readFileSync('supabase/migrations/0001_live_chats.sql', 'utf8')
  for (const tbl of ['members', 'connections', 'connection_secrets', 'customers', 'chats', 'messages']) ok(sql.includes(`alter table public.${tbl} enable row level security`), `${tbl} is closed by default`)
  ok(!/create policy[^;]*connection_secrets/.test(sql), 'nobody but the server reads the bot token')
  ok(!/create policy[^;]*on public\.messages for (insert|update|delete|all)/.test(sql), 'messages are written only by the server')
  for (const fn of ['telegram-connect', 'telegram-send']) ok(readFileSync(`supabase/functions/${fn}/index.ts`, 'utf8').includes("from('members')"), `${fn} checks team membership`)
  ok(readFileSync('supabase/functions/telegram-webhook/index.ts', 'utf8').includes('X-Telegram-Bot-Api-Secret-Token'), 'the webhook checks the secret from Telegram')
}

// Second wave: restock forecast, buyer risk, packing by scanning.
{
  const { restock, restockList, buyerRisk, scanPack, RISK, PRODUCTS: PS, ORDERS: OS } = await import('../src/data.ts')
  const { W } = await import('../src/i18n/uk-wave2.ts')
  const p = (stock: number, sold30: number) => ({ ...PS[0], stock, reserved: 0, sold30, cost: 10 })
  ok(restock(p(100, 0)).level === 'ok' && restock(p(100, 0)).order === 0, 'a product that does not sell needs no order')
  ok(restock(p(0, 30)).level === 'out' && restock(p(0, 30)).order === 44, 'sold out: order lead plus cover days of sales')
  ok(restock(p(10, 30)).level === 'now' && restock(p(10, 30)).order === 34 && restock(p(10, 30)).cost === 340, 'ten days left with a 14 day delivery: order now')
  ok(restock({ ...p(20, 0), minStock: 25 }).level === 'now' && restock({ ...p(20, 0), minStock: 25 }).order === 5 && restock({ ...p(0, 300), status: 'archived' }).level === 'ok', 'the limit on the card asks for a purchase, the archive never does')
  ok(restock({ ...p(0, 30), reserved: 3 }).order === restock(p(0, 30)).order + 3, 'units sold beyond the stock are ordered too')
  ok(restock(p(0, 30), 14, 30, 44).level === 'ok' && restock(p(0, 30), 14, 30, 10).level === 'now' && restock(p(0, 30), 14, 30, 10).order === 34 && restock(p(0, 30), 14, 30, 10).free === 0, 'goods on the way are not ordered twice')
  ok(restock(p(18, 30)).level === 'soon' && restock(p(60, 30)).level === 'ok', 'a week of slack is soon, two months is fine')
  ok(restock(p(10, 30), 2, 30).level === 'ok', 'a faster supplier moves the line')
  const list = restockList(PS); ok(list.length > 0 && list.every((x, i) => !i || list[i - 1].r.days <= x.r.days), 'the list starts with what runs out first')
  const o = (id: string, status: string) => ({ ...OS[0], id, customerId: 'x', status }) as typeof OS[0]
  ok(buyerRisk('x', [o('1', 'delivered'), o('2', 'returned'), o('3', 'cancelled')]).level === 'high', 'two of three refused is high')
  ok(buyerRisk('x', [o('1', 'delivered'), o('2', 'returned')]).level === 'watch', 'one of two is worth a call')
  ok(buyerRisk('x', [o('1', 'delivered'), o('2', 'delivered'), o('3', 'delivered'), o('4', 'delivered'), o('5', 'returned')]).level === 'ok', 'one of five is fine')
  ok(buyerRisk('nobody', OS).level === 'ok', 'a new buyer is fine')
  const items = [{ productId: PS[0].id, qty: 2, price: 1 }, { productId: PS[1].id, qty: 1, price: 1 }]
  let s = scanPack(items, [0, 0], ' ' + PS[0].sku.toLowerCase() + ' '); ok(s.counts.join() === '1,0' && !s.error, 'a scan counts one unit, case and spaces ignored')
  s = scanPack(items, s.counts, PS[0].sku); ok(s.counts.join() === '2,0', 'the second unit')
  s = scanPack(items, s.counts, PS[0].sku); ok(s.error === 'full' && s.counts.join() === '2,0', 'a third unit is refused')
  ok(scanPack(items, [0, 0], 'NOPE').error === 'unknown' && !scanPack(items, [0, 0], '  ').error, 'a foreign code is refused, an empty one ignored')
  for (const k of [...Object.values(RISK).flatMap(r => [r.label, r.advice]), 'Sold out', 'Order now', 'Order this week']) ok(k in W, 'no Ukrainian for: ' + k)
}

// Merged buyer profiles.
{
  const { duplicateGroups, mergeInto, CUSTOMERS: CS, ORDERS: OS } = await import('../src/data.ts')
  const groups = duplicateGroups(CS)
  ok(groups.length === 3 && groups.map(g => g.why).sort().join() === 'email,phone,phone', 'the demo has three duplicate pairs: ' + groups.map(g => g.key + ':' + g.why).join(' '))
  ok(groups.every(g => g.list.length === 2 && g.list[0].orders >= g.list[1].orders && g.list[1].orders > 0), 'the card with more orders comes first, both have orders')
  const c = (id: string, phone: string, email: string) => ({ ...CS[0], id, phone, email, orders: 1, spent: 10, lastOrder: 5, tags: [id], also: undefined, mergedInto: undefined })
  ok(duplicateGroups([c('a', '+380 67 310 20 41', ''), c('b', '067 310 20 41', ''), c('x', '12345', ''), c('y', '12345', '')]).map(g => g.key).join() === 'a+b', 'a number with and without the country code matches, a short number does not')
  ok(duplicateGroups([c('a', '+380 67 310 20 41', ''), c('b', '0038 (067) 310-20-41', 'B@x.ua'), c('d', '', 'b@X.ua ')])[0].list.length === 3, 'phone formats and letter case do not matter')
  const [g] = groups, [keep, other] = g.list, total = keep.orders + other.orders, spent = keep.spent + other.spent
  mergeInto(keep, [other])
  ok(keep.orders === total && Math.abs(keep.spent - spent) < 1e-9 && other.orders === 0 && other.mergedInto === keep.id && keep.also?.join() === other.channel, 'merging adds the counts and remembers the second channel')
  ok(duplicateGroups(CS).length === 2, 'a merged pair is no longer offered')
  ok(OS.length === 250, 'orders are untouched by the rule itself')
}

// Import from another system.
{
  const { parseTable, guessColumns, readImport, countImported, EXAMPLES, FIELDS, fieldLabel } = await import('../src/importer.ts')
  const { CUSTOMERS: CS, ORDERS: OS, PRODUCTS: PS } = await import('../src/data.ts')
  const { W } = await import('../src/i18n/uk-wave2.ts')
  const tb = parseTable('\uFEFF"Name, full","Phone",Note\r\n"Ann ""Annie"" Lee","+1 555 010 2030",x\r\n\r\n')
  ok(tb.head.join('|') === 'Name, full|Phone|Note' && tb.rows.length === 1 && tb.rows[0][0] === 'Ann "Annie" Lee', 'quotes, commas inside quotes, the BOM and empty lines are handled')
  ok(parseTable('a\tb\n1\t2').rows[0].join() === '1,2' && parseTable('').head.length === 0, 'tabs work, an empty text gives nothing')
  const g = guessColumns(['Дата замовлення', 'Номер замовлення', 'Статус оплати', 'Статус замовлення', 'Назва товару', 'Ціна товару', 'Кількість', 'ПІБ клієнта', 'Номер телефону'], 'orders')
  ok(g.date === 0 && g.num === 1 && g.pay === 2 && g.status === 3 && g.product === 4 && g.price === 5 && g.qty === 6 && g.name === 7 && g.phone === 8 && g.sku === -1, 'columns are found by their names: ' + JSON.stringify(g))
  const run = (k: 'customers' | 'orders', text = EXAMPLES[k]) => { const t2 = parseTable(text); return readImport(t2, guessColumns(t2.head, k), k, 'site', CS, OS) }
  const c = run('customers')
  ok(c.customers.length === 2 && c.customers[0].tags.join() === 'VIP' && c.skipped.length === 2 && c.orders.length === 0, 'two new buyers, one already known by phone, one without a name')
  const o = run('orders'), top = Math.max(...OS.map(x => x.num))
  ok(o.orders.length === 2 && o.customers.length === 1 && o.skipped.length === 1 && o.skipped[0].line === 5, 'two orders, one new buyer, the order with an unknown product is skipped')
  ok(o.orders[0].items.length === 2 && o.orders[0].num === top + 1 && o.orders[0].status === 'delivered' && o.orders[0].pay === 'paid' && o.orders[0].customerId === o.customers[0].id, 'rows with one number make one order')
  ok(o.orders[1].status === 'cancelled' && o.orders[1].pay === 'unpaid' && CS.some(x => x.id === o.orders[1].customerId) && o.orders[1].events[0].text === 'Imported from a file, old number 7002', 'an existing buyer is found by phone, the old number is kept in the history')
  ok(new Date(o.orders[1].createdAt).getHours() === 14 && o.orders.every(x => x.createdAt <= NOW && x.total === x.items.reduce((s, i) => s + i.qty * i.price, 0)), 'dates and totals are read')
  const priced = run('orders', `SKU;Price;Buyer\n${PS[0].sku};84;Test Buyer`)
  ok(priced.orders[0].items[0].price === usd(84) && run('orders', 'Buyer;Phone\nA;1').skipped.length === 1, 'a price in the file wins over the product price; a row without a product is skipped')
  const all = [...CS, ...o.customers]; const before = all.find(x => x.id === o.orders[1].customerId)!.orders
  countImported(o, all)
  ok(o.customers[0].orders === 1 && o.customers[0].spent === o.orders[0].total && all.find(x => x.id === o.orders[1].customerId)!.orders === before + 1, 'buyers get their imported orders counted, a cancelled one adds no money')
  for (const f of [...FIELDS.customers, ...FIELDS.orders]) ok(fieldLabel(f) in W || fieldLabel(f) === 'Email' || fieldLabel(f) === 'SKU', 'no Ukrainian for the field: ' + fieldLabel(f))
}

// Automations that run in the demo.
{
  const { RULES_ON, RUNS, AUTO_LOG, CUSTOM, fire, ruleOn, runCustom, earnsRepeat } = await import('../src/automations.ts')
  const { AUTOMATIONS, ORDERS: OS, parseRule, REFUND_TEXT, LANGS } = await import('../src/data.ts')
  const { W } = await import('../src/i18n/uk-wave2.ts')
  ok(RUNS.every(w => AUTOMATIONS.some(r => r[1] === w)) && new Set(RUNS).size === RUNS.length, 'every rule that runs is in the library')
  const paid = AUTOMATIONS.findIndex(r => r[1] === 'When an order is paid'), was = AUTO_LOG.length
  RULES_ON[paid] = false; ok(!fire('When an order is paid', 'x') && AUTO_LOG.length === was, 'a rule that is off does nothing and logs nothing')
  RULES_ON[paid] = true; ok(fire('When an order is paid', 'Order #1 confirmed after payment', '#1') && AUTO_LOG[0].ref === '#1' && ruleOn('When an order is paid'), 'a rule that is on runs and is logged first')
  const rule = parseRule('When a paid order is over $150, move it to Packing and tell the warehouse')!
  CUSTOM.push({ when: rule.when, then: rule.then, on: true, test: rule.test, done: new Set() })
  const big = { ...OS[0], id: 'big', pay: 'paid' as const, status: 'confirmed' as const, total: usd(300) }
  ok(runCustom({ ...big, total: usd(100) }) === undefined && runCustom(big) === 'packing' && AUTO_LOG[0].custom?.then.includes('move to Packing') === true, 'the user rule moves a matching order and is logged')
  ok(runCustom(big) === undefined, 'a rule touches an order once')
  const poor = { ...big, id: 'poor' }
  ok(runCustom(poor, () => false) === 'packing' && AUTO_LOG[0].blocked === true && runCustom(poor) === 'packing' && !AUTO_LOG[0].blocked, 'a rule stopped by a lack of goods is logged as stopped and tries again later')
  CUSTOM[0].on = false; ok(runCustom({ ...big, id: 'big2' }) === undefined, 'a rule that is off does not run'); CUSTOM.length = 0
  const three = [1, 2, 3].map(i => ({ ...OS[0], id: 'r' + i, customerId: 'rep' }))
  ok(earnsRepeat('rep', three, []) && !earnsRepeat('rep', three, ['Repeat']) && !earnsRepeat('rep', three.slice(1), []), 'the third order earns the Repeat tag once')
  ok(Object.keys(LANGS).every(l => REFUND_TEXT[l as keyof typeof REFUND_TEXT](7, '10 ₴').includes('#7')), 'the refund message exists in every buyer language')
  for (const k of ['Order #{0} confirmed after payment', 'Automation: goods returned to stock', 'Automation: status changed to {0}', 'Runs in the demo']) ok(k in W, 'no Ukrainian for: ' + k)
}

// Chat distribution.
{
  const { routeChats, openChats } = await import('../src/automations.ts')
  const { W } = await import('../src/i18n/uk-wave2.ts')
  const mk = (id: string, managerId?: string, channel = 'instagram', stage = 'new') => ({ ...CHATS[0], id, managerId, channel, stage }) as typeof CHATS[0]
  const cfg = (mode: 'round' | 'load' | 'channel', on = true) => ({ on, mode, who: ['m2', 'm3'], byChannel: { telegram: 'm5' } as Record<string, string>, next: 0, done: new Set<string>() })
  const free = [mk('a'), mk('b'), mk('c'), mk('own', 'm1')]
  ok(routeChats(free, cfg('round', false)).length === 0, 'distribution that is off hands out nothing')
  const r = cfg('round'); ok(routeChats(free, r).map(x => x.to).join() === 'm2,m3,m2', 'in turn: managers alternate and an owned chat is left alone')
  ok(routeChats(free, r).length === 0 && routeChats([...free, mk('d')], r)[0].to === 'm3', 'a chat is handed out once and the turn goes on')
  const busy = [mk('x1', 'm2'), mk('x2', 'm2'), mk('x3', 'm2', 'instagram', 'won'), mk('y1', 'm3'), mk('n1'), mk('n2'), mk('n3')]
  ok(openChats('m2', busy) === 2 && routeChats(busy, cfg('load')).map(x => x.to).join() === 'm3,m2,m3', 'least busy: closed chats do not count, new ones even the load out')
  ok(routeChats([mk('t', undefined, 'telegram'), mk('i')], cfg('channel')).map(x => x.to).join() === 'm5,m2', 'by channel: the channel manager first, others in turn')
  const at = (...ids: string[]) => (id: string) => ids.includes(id), hrs = (mode: 'round' | 'load' | 'channel') => ({ ...cfg(mode), hours: true })
  ok(routeChats(free, hrs('round'), at('m3')).every(x => x.to === 'm3') && routeChats(busy, hrs('load'), at('m2')).every(x => x.to === 'm2'), 'people who are not at work are passed over')
  ok(routeChats([mk('t', undefined, 'telegram')], hrs('channel'), at('m3'))[0].to === 'm3', 'the channel manager is off: the chat goes in turn')
  const late = hrs('round'); ok(routeChats(free, late, at()).length === 0 && routeChats(free, late, at('m2')).length === 3, 'nobody is at work: chats wait and go out later')
  const { presence, nextShift, can, canOpen, canPassChat, HOURS, AWAY, RIGHTS } = await import('../src/team.ts'), { TEAM } = await import('../src/data.ts')
  ok(presence('m2') === 'on' && presence('m3') === 'off' && new Date(nextShift('m3')!).getDay() === 1, 'Friday 17:40: one manager is at work, another is back on Monday')
  AWAY.add('m2'); ok(presence('m2') === 'away', 'a person can step away'); AWAY.clear()
  const keep = HOURS.m2; HOURS.m2 = { ...keep, days: [] }; ok(presence('m2') === 'off' && nextShift('m2') === null, 'no working days'); HOURS.m2 = keep
  ok(canOpen('settings', TEAM[0]) && !canOpen('finance', TEAM[1]) && canOpen('chats', TEAM[1]) && canOpen('orders', TEAM[3]) && !can('refund', TEAM[3]), 'a role opens only its own sections')
  ok(canPassChat(undefined, TEAM[1]) && canPassChat('m2', TEAM[1]) && !canPassChat('m3', TEAM[1]) && canPassChat('m3', TEAM[0]), 'nobody takes a chat from its manager: only the manager or the owner hands it over')
  ok(!canOpen('c-home', TEAM[1]) && canOpen('c-settings', TEAM[0]), 'the shop team does not see the clinic, the owner does')
  for (const k of Object.values(RIGHTS)) ok(k in W || k === 'Settings', 'no Ukrainian for: ' + k)
  for (const k of ['Chat distribution', 'Chat with {0} assigned to {1}', 'A chat without an owner', 'To the least busy']) ok(k in W, 'no Ukrainian for: ' + k)
}

// Managers against their plans.
{
  const { managerResults, ORDERS: OS, NOW: N, DAY: DD } = await import('../src/data.ts')
  const { W } = await import('../src/i18n/uk-wave2.ts')
  const o = (id: string, managerId: string, total: number, ago: number, status = 'delivered') => ({ ...OS[0], id, managerId, total, status, createdAt: N - ago * DD }) as typeof OS[0]
  const list = [o('a', 'm2', 100, .5), o('b', 'm2', 200, 3), o('c', 'm2', 400, 20), o('x', 'm2', 999, 2, 'cancelled'), o('d', 'm3', 50, 40), o('e', 'm5', 30, 1.5)]
  const plans = { m2: 600, m3: 300 }
  const day = managerResults(list, 'day', plans), week = managerResults(list, 'week', plans), month = managerResults(list, 'month', plans)
  ok(day.find(r => r.id === 'm2')!.fact === 100 && day.find(r => r.id === 'm2')!.plan === 20 && day.find(r => r.id === 'm2')!.pct === 500, 'a day: one order against a thirtieth of the plan')
  ok(week.find(r => r.id === 'm2')!.fact === 300 && week.find(r => r.id === 'm2')!.plan === 140, 'a week: cancelled orders do not count, the plan is cut to 7 days')
  ok(month.find(r => r.id === 'm2')!.fact === 700 && month.find(r => r.id === 'm2')!.pct === 117 && month.find(r => r.id === 'm2')!.orders === 3, 'a month: the whole plan')
  ok(month.find(r => r.id === 'm3')!.fact === 0 && month.find(r => r.id === 'm3')!.pct === 0, 'a manager with a plan and no sales is listed with zero')
  ok(week.find(r => r.id === 'm5')!.pct === null && !day.some(r => r.id === 'm5') && !month.some(r => r.id === 'm1'), 'no plan: listed only with sales, without a percent')
  const all = managerResults(OS, 'month'); ok(all.length >= 3 && all.every(r => r.plan > 0 && r.fact > 0), 'the demo has plans and sales for the managers')
  for (const k of ['Managers: sales against the plan, {0}', '{0} left to the plan', 'Sales plans', 'no plan']) ok(k in W, 'no Ukrainian for: ' + k)
}

// --- Sections from the reference menu (src/work.ts)
{
  const w = await import('../src/work.ts')
  const d = await import('../src/data.ts'), L = await import('../src/i18n.ts')
  const day = 864e5, mk = (o: object) => ({ id: 'x', title: 'x', kind: 'todo', due: NOW, managerId: 'm1', ...o }) as never
  ok(w.taskBucket(mk({ due: NOW - 2 * day })) === 'overdue' && w.taskBucket(mk({ due: NOW + 60e3 })) === 'today' && w.taskBucket(mk({ due: NOW + 2 * day })) === 'upcoming', 'a task is late, due today or ahead')
  ok(w.taskBucket(mk({ due: NOW - 2 * day, done: NOW })) === 'done', 'a ticked task is done even when it was late')
  ok(w.taskBucket(mk({ due: NOW - 3 * 3600e3 })) === 'today', 'a task due earlier today is still for today, not late')
  const deal = (stage: string, value: number, age: number) => ({ id: stage, title: '', customerId: 'c1', channel: 'instagram', value, stage, managerId: 'm1', createdAt: NOW - age * day, next: '' }) as never
  const f = w.forecast([deal('offer', 1000, 2), deal('new', 500, 40), deal('won', 9000, 1), deal('lost', 700, 1)])
  ok(f.rows.length === 2 && f.pipeline === 1500, 'won and lost deals are not in the forecast')
  ok(Math.round(f.weighted) === 650, 'weighted forecast is amount times the chance of the stage')
  ok(f.pastDue.length === 1 && f.pastDue[0].d.stage === 'new' && f.atRisk.length === 1, 'an old deal is past its day and at risk')
  ok(f.weeks.reduce((s: number, x: { count: number }) => s + x.count, 0) === 2 && f.weeks[0].count === 1, 'every open deal falls into one week, a late one into this week')
  const inv = w.invoices([{ id: 'a', num: 1, status: 'new', pay: 'unpaid', createdAt: NOW - 5 * day, total: 10 }, { id: 'b', num: 2, status: 'cancelled', pay: 'unpaid', createdAt: NOW, total: 5 }, { id: 'c', num: 3, status: 'new', pay: 'unpaid', createdAt: NOW - day, total: 5 }] as never)
  ok(inv.length === 2 && inv[0].overdue && !inv[1].overdue && inv[0].no === 'INV-1', 'no invoice for a cancelled order, unpaid for over 3 days is overdue')
  ok(w.payments(d.TXNS).every((x: { kind: string; category: string }) => x.kind === 'income' || x.category === 'Refund') && w.payments(d.TXNS).length > 0, 'payments are money in and refunds only')
  const co = w.COMPANIES[0], st = w.companyStats(co, d.ORDERS, d.DEALS)
  ok(st.orders === d.ORDERS.filter((o: { customerId: string; status: string }) => co.contacts.includes(o.customerId) && o.status !== 'cancelled' && o.status !== 'returned').length, 'a company counts the orders of its people')
  ok(w.COMPANIES.every((c: { contacts: string[] }) => c.contacts.every(id => d.CUSTOMERS.some((x: { id: string }) => x.id === id))) && w.CONTRACTS.every((c: { companyId: string }) => w.COMPANIES.some((x: { id: string }) => x.id === c.companyId)), 'company people and contract companies exist')
  ok(w.endsSoon({ status: 'signed', to: NOW + 10 * day } as never) && !w.endsSoon({ status: 'signed', to: NOW + 90 * day } as never) && !w.endsSoon({ status: 'ended', to: NOW + 10 * day } as never), 'only a signed contract that ends within 30 days is marked')
  const cal = w.calendarItems(w.TASKS, CHATS, d.ORDERS)
  ok(cal.length >= w.TASKS.length && cal.every((x: { at: number }, i: number) => !i || cal[i - 1].at <= x.at), 'the calendar holds every task, in order of time')
  ok(cal.filter((x: { kind: string }) => x.kind === 'delivery').length === d.ORDERS.filter((o: { customerId: string; status: string }) => o.status === 'shipped').length, 'every shipped order has its delivery day')
  { const x = { id: 's1', at: NOW, to: 'main', by: '', lines: [{ productId: 'p1', qty: 2 }, { productId: 'p2', qty: 3 }] }, l = w.calendarItems([], [], [], NOW, [{ ...x, due: NOW - 1 }, x])
    ok(l.length === 1 && l[0].kind === 'supply' && l[0].text === '5' && l[0].late, 'goods from a supplier stand in the calendar on their expected day') }
  const act = w.activity(d.ORDERS, CHATS, w.TASKS, [])
  ok(act.length > 0 && act.every((x: { at: number }, i: number) => !i || act[i - 1].at >= x.at), 'the activity feed is newest first')
  const nt = w.notifications(d.ORDERS, CHATS, w.TASKS, [{ at: NOW, what: 'Stock returned' }])
  ok(nt.filter((n: { kind: string }) => n.kind === 'order').length === d.ORDERS.filter((o: { status: string }) => o.status === 'new').length, 'every new order is a notification')
  ok(nt.filter((n: { kind: string }) => n.kind === 'task').length === w.TASKS.filter((x: never) => w.taskBucket(x) === 'overdue').length && nt.some((n: { kind: string }) => n.kind === 'auto'), 'overdue tasks and automation runs are notifications')
  ok(nt.every((n: { at: number }, i: number) => !i || nt[i - 1].at >= n.at) && new Set(nt.map((n: { id: string }) => n.id)).size === nt.length, 'notifications are newest first and each has its own id')
  ok(w.notifications([], [{ id: 'q', customerId: d.CUSTOMERS[0].id, messages: [{ from: 'them', at: NOW - 3600e3, text: '' }] }] as never, [], []).some((n: { kind: string; late?: boolean }) => n.kind === 'chat' && n.late), 'a buyer who waits an hour is marked late')
  L.setLocale('uk')
  const two = ['q', 'r'].map((id, i) => ({ id, customerId: d.CUSTOMERS[i].id, messages: [{ from: 'them', at: NOW - (i + 1) * 3600e3, text: '' }] }))
  const g = w.notifications([], two as never, [], []).filter((n: { kind: string }) => n.kind === 'chat')
  ok(g.length === 1 && g[0].args[0] === '2' && g[0].since === NOW - 2 * 3600e3 && g[0].late && g[0].open.route === 'chats', 'several waiting buyers are one line with the longest wait')
  ok(d.sortBy([3, 1, 2], (x: number) => x).join() === '1,2,3' && d.sortBy([3, 1, 2], (x: number) => x, -1).join() === '3,2,1' && d.sortBy(['б', 'я', 'а'], (x: string) => x, 1, 'uk').join() === 'а,б,я', 'a column sorts numbers by value and text by the alphabet, both ways')
  { // Catalog: warehouses (src/stock.ts)
    const k = await import('../src/stock.ts')
    const ps = [{ id: 'a', stock: 10, cost: 2 }, { id: 'b', stock: 5, cost: 1 }] as never[]
    const sum = (e: never, id: string) => k.WAREHOUSES.reduce((n: number, x: { id: string }) => n + k.qtyAt((ps as { id: string }[]).find(p => p.id === id) as never, x.id, e), 0)
    const ex = k.splitStock(d.PRODUCTS)
    ok(d.PRODUCTS.every((p: never) => k.WAREHOUSES.reduce((n: number, x: { id: string }) => n + k.qtyAt(p, x.id, ex), k.qtyAt(p, k.ROAD, ex)) === (p as { stock: number }).stock && k.qtyAt(p, k.MAIN, ex) >= 0), 'stock of every product is split between warehouses without loss')
    { // a transfer on the way and the reserve of each warehouse
      const p = { id: 'r', stock: 10, reserved: 5, cost: 1 }, g = [p] as never[], L1 = (qty: number) => [{ productId: 'r', qty }], q = (e: unknown) => [k.MAIN, 'shop', k.ROAD].map(w => k.qtyAt(p as never, w, e as never)).join()
      const x = { id: 't', num: 1, at: 0, from: k.MAIN, to: 'shop', lines: L1(4), road: L1(4), by: '' }, e1 = k.moveStock(g, {}, k.MAIN, k.ROAD, L1(4)) as never
      ok(q(e1) === '6,0,4' && p.stock === 10, 'goods on the way are in no warehouse, the total stays')
      const a = k.arriveTransfer(g, e1, x, L1(3)), b = typeof a === 'string' ? a : k.returnTransfer(g, a.extra, a.transfer)
      ok(typeof a !== 'string' && q(a.extra) === '6,3,1' && a.transfer.road?.[0].qty === 1 && typeof b !== 'string' && q(b.extra) === '7,3,0' && !b.transfer.road && !b.transfer.undone && b.transfer.lines[0].qty === 3, 'a part comes, the rest stays on the way and can go back')
      const all = k.arriveTransfer(g, e1, x, L1(4)), none = k.returnTransfer(g, e1, x)
      ok(typeof all !== 'string' && !all.transfer.road && typeof none !== 'string' && none.transfer.undone === true && q(none.extra) === '10,0,0' && typeof k.arriveTransfer(g, e1, x, L1(5)) === 'string' && typeof k.arriveTransfer(g, e1, x, []) === 'string', 'all comes or all goes back; more than was sent is refused')
      const o = (id: string, status: string, warehouse?: string) => ({ id, status, warehouse, items: [{ productId: 'r', qty: 2 }] }), os = [o('1', 'new', 'shop'), o('2', 'shipped', 'shop'), o('3', 'packing'), o('imp1', 'new', 'shop')] as never[], e2 = { r: { shop: 1 } }
      ok(k.reservedAt(p as never, 'shop', os) === 2 && k.reservedAt(p as never, k.MAIN, os) === 3 && k.freeAt(p as never, k.MAIN, e2, os) === 6 && k.freeAt(p as never, 'shop', e2, os) === -1, 'the reserve is split by the warehouse an order ships from')
      ok(k.keptForOrders(L1(7), k.MAIN, g, e2, os) && !k.keptForOrders(L1(6), k.MAIN, g, e2, os), 'units kept for orders do not leave the warehouse')
      ok(k.whyKeep({ id: 'shop' } as never, [], {}, [], [], [x]).startsWith('A transfer'), 'a warehouse with a transfer on the way stays')
      ok(d.PRODUCTS.every((y: never) => k.WAREHOUSES.reduce((n: number, w: { id: string }) => n + k.reservedAt(y, w.id, d.ORDERS), 0) === (y as { reserved: number }).reserved), 'the reserve of every product is split without loss') }
    const m1 = k.moveStock(ps, {}, k.MAIN, 'shop', [{ productId: 'a', qty: 4 }]) as never
    ok(typeof m1 !== 'string' && k.qtyAt(ps[0], k.MAIN, m1) === 6 && k.qtyAt(ps[0], 'shop', m1) === 4 && sum(m1, 'a') === 10, 'a transfer moves units and keeps the total')
    const m2 = k.moveStock(ps, m1, 'shop', 'ff', [{ productId: 'a', qty: 1 }]) as never
    ok(k.qtyAt(ps[0], 'shop', m2) === 3 && k.qtyAt(ps[0], 'ff', m2) === 1 && k.qtyAt(ps[0], k.MAIN, m2) === 6, 'a transfer between two side warehouses does not touch the main one')
    ok(typeof k.moveStock(ps, m1, 'shop', k.MAIN, [{ productId: 'a', qty: 5 }]) === 'string' && typeof k.moveStock(ps, m1, 'shop', 'shop', [{ productId: 'a', qty: 1 }]) === 'string' && typeof k.moveStock(ps, m1, k.MAIN, 'shop', [{ productId: 'a', qty: 1.5 }]) === 'string', 'a transfer refuses more than there is, the same warehouse and a part of a unit')
    { const z = [{ id: 'z', stock: 0, cost: 1 }] as never[], got = k.receiveStock(z, {}, 'shop', [{ productId: 'z', qty: 3 }]) as never
      ok(k.qtyAt(z[0], 'shop', got) === 3 && k.qtyAt(z[0], k.MAIN, got) === 0 && k.qtyAt(z[0], k.MAIN, k.receiveStock(z, got, k.MAIN, [{ productId: 'z', qty: 2 }]) as never) === 2 && (z[0] as { stock: number }).stock === 5, 'received goods land in the picked warehouse, also of a product that had run out')
      ok([0, -1, 1.5].every(qty => typeof k.receiveStock(z, got, 'shop', [{ productId: 'z', qty }]) === 'string') && typeof k.receiveStock(z, got, 'shop', [{ productId: 'nope', qty: 1 }]) === 'string' && (z[0] as { stock: number }).stock === 5, 'a wrong receipt changes nothing') }
    { const [x, ...rest] = k.purchaseTxns([{ id: 'z', name: 'Linen apron, sand', cost: 2.35 }, { id: 'y', name: 'Free', cost: 0 }] as never[], 4, [{ productId: 'z', qty: 3 }, { productId: 'y', qty: 1 }])
      ok(!rest.length && x.kind === 'expense' && x.amount === 7.05 && d.EXPENSE_CATS.includes(x.category), 'a purchase writes its cost to Money, a product without a cost writes nothing')
      ok(Math.abs(k.purchaseTxns([{ id: 'z', name: 'Z', cost: 9 }] as never[], 5, [{ productId: 'z', qty: 3, cost: 33.33 }])[0].amount - 99.99) < 1e-9 && !k.purchaseTxns([{ id: 'z', name: 'Z', cost: 9 }] as never[], 5, [{ productId: 'z', qty: 3, cost: 0 }]).length, 'the price typed for a purchase wins over the cost on the card')
      ok(k.averageCost({ stock: 10, cost: 5 }, 10, 7) === 6 && k.averageCost({ stock: 0, cost: 5 }, 3, 7) === 7 && k.averageCost({ stock: 4, cost: 0 }, 3, 7) === 7 && k.averageCost({ stock: 10, cost: 5 }, 10, 0) === 5, 'a purchase moves the cost to the average over the stock')
      const os = ['delivered', 'packing'].map(status => ({ ...d.ORDERS[0], status, items: [{ productId: d.PRODUCTS[0].id, qty: 1, price: 50 }] })) as typeof d.ORDERS, kept = k.keepCost(os, { id: d.PRODUCTS[0].id, cost: 99 }), twice = k.keepCost(kept, { id: d.PRODUCTS[0].id, cost: 1 })
      ok(twice[0].items[0].cost === 99 && twice[1].items[0].cost === undefined && d.orderProfit(twice[0]).goods === 99, 'a shipped order keeps the cost it was sold at')
      const u = [{ id: 'z', stock: 13, cost: 6 }] as never[], buy = { to: 'shop', lines: [{ productId: 'z', qty: 3, cost: 7, was: 5 }] }, z = u[0] as { stock: number; cost: number }
      ok(typeof k.undoPurchase(u, { z: { shop: 2 } }, buy) === 'string' && z.stock === 13 && z.cost === 6, 'a purchase whose goods have left cannot be undone')
      { const c = k.undoneCosts(u, { num: 7, lines: buy.lines }, 'Me'), one = [{ id: 'z', cost: 5 }] as never[]
        ok(c.length === 1 && c[0].was === 6 && c[0].now === 5 && c[0].num === 7 && !k.undoneCosts(one, { num: 7, lines: buy.lines }, 'Me').length, 'undoing a purchase tells how the cost goes back, and nothing when it is the same') }
      const un = k.undoPurchase(u, { z: { shop: 4 } }, buy) as Record<string, Record<string, number>>; ok(un.z.shop === 1 && z.stock === 10 && z.cost === 5, 'an undone purchase takes its units and its cost back')
      { const q = [{ id: 'z', stock: 13, cost: 9 }] as never[], [y] = k.forgetCost([buy as never], 'z'), [same] = k.forgetCost([buy as never], 'y'); k.undoPurchase(q, { z: { shop: 4 } }, y)
        ok((q[0] as { cost: number }).cost === 9 && same === buy, 'undoing a purchase keeps the cost typed by hand after it') }
      const tr = (from: string, undone?: boolean) => ({ from, undone }) as never
      ok(!k.lastPurchase([tr('main'), tr('purchase')]) && !k.lastPurchase([tr('return')]) && !!k.lastPurchase([tr('purchase', true), tr('purchase')]), 'only the newest move can be undone, and only a purchase')
      const inc = { id: 'in1', at: 0, to: 'shop', by: '', lines: [{ productId: 'z', qty: 5 }, { productId: 'y', qty: 2 }] }, still = k.afterArrival(inc, [{ productId: 'z', qty: 3 }, { productId: 'y', qty: 4 }])
      { const o = { ...inc, due: NOW - 1 }, late = (x: object) => w.notifications([], [], [], [], NOW, [x]).filter((n: { kind: string }) => n.kind === 'supply').length
        ok(late(o) === 1 && late({ ...o, due: NOW + 1 }) === 0 && late(inc) === 0, 'only goods past their expected day are late') }
      ok(still?.lines.length === 1 && still.lines[0].qty === 2 && k.afterArrival(inc, inc.lines) === null && k.comingIn([inc, still]).z === 7, 'what has not come yet stays on the way')
      { const two = [{ id: 'z', name: 'Z', stock: 10, cost: 5 }, { id: 'y', name: 'Y', stock: 0, cost: 0 }] as never[], ls = [{ productId: 'z', qty: 2, cost: 7, was: 5 }, { productId: 'y', qty: 4, cost: 3, was: 0 }], got = k.receiveStock(two, {}, 'shop', ls) as never, st = () => (two as { stock: number }[]).map(q => q.stock).join()
        ok(st() === '12,4' && k.purchaseTxns(two, 6, ls).length === 2 && typeof k.undoPurchase(two, got, { to: 'shop', lines: ls }) === 'object' && st() === '10,0', 'a purchase of two products is received and undone whole') }
      const uk = L.t(x.ref); ok(uk.startsWith('Закупівля № 4') && !uk.includes('Linen'), 'the purchase line in Money is translated: ' + uk) }
    const c1 = k.applyCount(ps, m1, 'shop', [{ productId: 'a', was: 4, counted: 3 }]) as never
    ok(k.qtyAt(ps[0], 'shop', c1) === 3 && k.qtyAt(ps[0], k.MAIN, c1) === 6 && (ps[0] as { stock: number }).stock === 9, 'a count in a side warehouse changes it and the total, not the main one')
    const c2 = k.applyCount(ps, c1, k.MAIN, [{ productId: 'b', was: 5, counted: 7 }]) as never
    ok(k.qtyAt(ps[1], k.MAIN, c2) === 7 && (ps[1] as { stock: number }).stock === 7, 'a count in the main warehouse changes the total')
    { const c = (num: number, was: number, counted: number, wh = 'shop') => ({ id: 'c' + num, num, at: num, wh, by: '', lines: [{ productId: d.PRODUCTS[0].id, was, counted, cost: 10 }] }), sum = (...l: object[]) => k.shortTxns(l).map((x: { amount: number }) => x.amount).join()
      ok(sum(c(1, 5, 2)) === '30' && sum(c(1, 5, 7)) === '' && sum(c(1, 5, 5)) === '', 'missing units are a loss at cost, extra ones are not')
      ok(sum(c(2, 2, 4), c(1, 5, 2)) === '10' && sum(c(2, 2, 9, 'main'), c(1, 5, 2)) === '' && sum(c(2, 7, 4), c(1, 5, 7)) === '30', 'units found by a later count take the loss back, an earlier surplus does not')
      const x = k.shortTxns([c(3, 5, 4)])[0], led = d.ledger([x], {}), uk = L.t(x.ref); ok(led.loss === 10 && led.exp === 0 && uk.startsWith('Інвентаризація № 3') && L.t(x.category) !== x.category, 'a shortage is a loss in Money outside the totals: ' + uk) }
    const st = k.whStats('shop', ps, c2)
    ok(st.skus === 1 && st.units === 3 && st.value === 6 && k.countDiff([{ productId: 'a', was: 4, counted: 3 }, { productId: 'b', was: 5, counted: 7 }]).net === 1, 'a warehouse counts its products, units and value; a count shows the net difference')
    const tx = [...k.WAREHOUSES.flatMap((x: { name: string; city: string; note: string }) => [x.name, x.city, x.note]), 'Stock levels', 'Warehouses', 'Stock-taking', 'Transfers', 'Not enough units in that warehouse', ...Object.values(k.SOURCES as Record<string, string>)]
    ok(tx.every(x => L.t(x) !== x), 'catalog texts are translated: ' + tx.filter(x => L.t(x) === x).join('; '))
  }
  { // Exact statuses inside a group
    const k = await import('../src/stock.ts')
    ok(d.STATUS_IDS.every((g: never) => d.subsOf(g).length >= 3) && new Set(d.SUB_STATUSES.map((x: { id: string }) => x.id)).size === d.SUB_STATUSES.length, 'every group has exact statuses, ids do not repeat')
    ok(d.ORDERS.every((o: { sub?: string; status: never; pay: string }) => !o.sub || (d.subsOf(o.status).some((x: { id: string }) => x.id === o.sub) && (o.sub !== 'prepay' || o.pay === 'unpaid'))), 'an exact status belongs to the group of its order')
    ok(k.withStatus({ id: 'o', status: 'new', sub: 'noanswer', items: [] } as never, 'packing').sub === undefined && k.withStatus({ id: 'o', status: 'new', sub: 'noanswer', items: [] } as never, 'new').sub === 'noanswer', 'a new group clears the exact status')
    ok(d.statusLabel('new', 'noanswer') === 'No answer' && d.statusLabel('packing', 'noanswer') === 'Packing', 'a foreign exact status is not shown')
    ok(d.addSub('new', ' ') !== '' && d.addSub('new', 'no ANSWER') !== '' && d.addSub('new', 'VIP') === '' && d.statusLabel('new', 'own1') === 'VIP' && d.SUB_STATUSES.pop().own, 'own status: a name is needed and does not repeat in the group') }
  { // Pipelines
    const P = d.PIPELINES, ids = P.flatMap((p: { stages: { id: string }[] }) => p.stages.map(s => s.id)).filter((x: string) => x !== 'won'), wh = P[1]
    ok(new Set(ids).size === ids.length && P.every((p: { stages: { id: string }[] }) => p.stages[p.stages.length - 1].id === 'won'), 'stage ids do not repeat, every pipeline ends with Won')
    ok(d.DEALS.every((x: { stage: string; pipe?: string }) => d.pipeOf(x).stages.some((s: { id: string }) => s.id === x.stage)) && P.every((p: object) => d.DEALS.some((x: object) => d.pipeOf(x) === p)), 'every demo deal stands on a stage of its own pipeline')
    ok(d.addPipe(' ') !== '' && d.addPipe('wholesale') !== '' && d.addPipe('Markets') === '' && P.length === 4 && d.addStage(P[3], 'won') !== '' && d.addStage(P[3], 'Paid') === '' && P[3].stages.map((s: { label: string }) => s.label).join() === 'New request,In conversation,Offer sent,Paid,Won', 'a new pipeline and a new stage before Won, names do not repeat')
    const last = P[3].stages[3]; d.shiftStage(P[3], last, 1); ok(P[3].stages[3] === last, 'a stage does not go past Won'); d.shiftStage(P[3], last, -1); ok(P[3].stages[2] === last && d.renameStage(P[3], last, 'Offer sent') !== '' && d.renameStage(P[3], last, 'Money came') === '', 'a stage moves and gets a new name')
    ok(d.dropPipe(P[0], []) !== '' && d.dropPipe(wh, d.DEALS) !== '' && d.dropStage(wh, wh.stages[0], [{ stage: wh.stages[0].id }]) !== '' && d.dropPipe(P[3], d.DEALS) === '' && P.length === 3, 'a pipeline or a stage with deals stays, an empty one goes')
    ok([...P.map((p: { name: string }) => p.name), ...P.flatMap((p: { stages: { label: string }[] }) => p.stages.map(s => s.label))].every(x => L.t(x) !== x), 'pipelines and stages are translated')
    ok(w.forecast([{ id: 'z', title: '', customerId: 'c1', channel: 'instagram', value: 100, stage: 'w-terms', pipe: 'wholesale', managerId: 'm1', createdAt: NOW, next: '' }] as never).weighted === 60, 'the forecast takes the chance from the stage of any pipeline') }
  { // Prepayment and what is left
    const k = await import('../src/stock.ts'), o = { ...d.ORDERS[0], pay: 'unpaid', status: 'confirmed', total: 100, prepaid: undefined, refunded: undefined }
    ok(d.dueOf(o) === 100 && d.payKey(o) === 'unpaid' && [0, -5, 100, 101, NaN].every(n => d.prepayPatch(o, n) === null), 'a prepayment is above zero and below the total')
    const p = { ...o, ...d.prepayPatch(o, 30) }, p2 = { ...p, ...d.prepayPatch(p, 20.5) }
    ok(d.payKey(p) === 'part' && d.dueOf(p) === 70 && p2.prepaid === 50.5 && d.dueOf(p2) === 49.5 && d.isFull(p2, 49.5) && !d.isFull(p2, 49), 'prepayments add up, the rest closes the order')
    { const cod = { ...o, pay: 'cod' }, l = (ask?: number) => ({ ...o, payLink: { sentAt: 1, ask } })   // a part by the pay link
      ok(d.askFor(o) === undefined && d.askFor(o, 100) === undefined && d.askFor(o, 30) === 30 && [0, -1, 101, NaN].every(n => d.askFor(o, n) === null), 'a link asks for all or for a part that fits')
      ok(d.askFor(cod) === null && d.askFor(cod, 100) === null && d.askFor(cod, 30) === 30 && !d.canAskPart({ ...cod, status: 'shipped' }) && !d.canAskPart({ ...cod, prepaid: 10 }) && !d.canAskPart({ ...o, status: 'cancelled' }) && d.askFor({ ...o, status: 'cancelled' }, 30) === null, 'cash on delivery takes only a part, once, before the parcel leaves')
      ok(d.linkSum(l(30)) === 30 && d.linkSum(l()) === 100 && d.linkSum({ ...l(30), total: 25 }) === 25, 'the link asks for the part, or for all when the order got cheaper')
      ok(Object.keys(PAY_LINK_TEXT).every(x => [true, false].every(c => { const s = d.PART_LINK_TEXT[x](7, 'P1', 'L2', 'U3', c); return ['#7', 'P1', 'L2', 'U3'].every(y => s.includes(y)) }) && ['#7', 'P1', 'L2'].every(y => d.PART_PAID_TEXT[x](7, 'P1', 'L2').includes(y))), 'every language names the part and the rest')
      ok(['Prepayment link sent in the chat: ₴12.50', 'Prepayment link created: ₴12.50', 'Prepayment received by the pay link: ₴12.50, monobank'].every(x => !/[a-z]{5,}/i.test(L.t(x).replace('monobank', ''))), 'the history of a prepayment link is translated') }
    const paid = { ...p, ...d.paidPatch(p) }
    ok(paid.pay === 'paid' && paid.prepaid === undefined && d.dueOf(paid) === 0 && d.refundLeft(paid) === 100, 'a paid order can be refunded in full')
    ok(d.refundLeft(p) === 30 && d.refundPatch(p, 31) === null && d.refundPatch(p, 10).prepaid === 20 && 'prepaid' in d.refundPatch(p, 30) && d.refundPatch(p, 30).prepaid === undefined && d.refundPatch(p, 30).pay === undefined, 'a prepayment goes back in part or in full, the order stays unpaid')
    ok(d.payKey({ ...p, pay: 'cod' }) === 'part' && d.dueOf({ ...p, pay: 'cod' }) === 70, 'a prepayment lowers the cash on delivery')
    ok(typeof k.withItems({ ...p, items: [{ productId: 'a', qty: 1, price: 100 }], shipping: 0, discount: 0, promoCode: undefined } as never, [{ productId: 'a', qty: 1, price: 25 }], []) === 'string', 'the total cannot fall below the prepayment')
    const part = d.ORDERS.filter((x: { prepaid?: number }) => x.prepaid)
    ok(part.length > 2 && part.every((x: { num: number; prepaid: number; total: number }) => x.prepaid < x.total && d.TXNS.filter((y: { ref: string; category: string; amount: number }) => y.ref === '#' + x.num && y.category === 'Prepayment' && y.amount === x.prepaid).length === 1), 'demo prepayments are in the ledger: ' + part.length)
    ok(['Prepayment received: ₴12.50, monobank', 'Rest of the payment received: ₴20.00, confirmed automatically', 'Prepayment', 'Prepaid'].every(x => !/[a-z]{5,}/i.test(L.t(x).replace('monobank', ''))), 'prepayment texts are translated') }
  { // Changing the goods of an order
    const k = await import('../src/stock.ts')
    const o = { ...d.ORDERS[0], id: 'o1', status: 'new', pay: 'unpaid', items: [{ productId: 'a', qty: 2, price: 50 }], shipping: 5, discount: 10, total: 95, promoCode: 'TEN' }, codes = [{ code: 'TEN', pct: 10, min: 80 }]
    const it = (productId: string, qty: number, price: number) => ({ productId, qty, price }), up = k.withItems(o as never, [it('a', 3, 50)], codes) as { total: number; discount: number; promoCode?: string }, low = k.withItems(o as never, [it('a', 1, 50)], codes) as typeof up
    ok(up.total === 140 && up.discount === 15 && up.promoCode === 'TEN', 'the promo code is counted again over the new goods')
    ok(low.total === 55 && low.discount === 0 && low.promoCode === undefined, 'a promo code falls off below its least total')
    ok((k.withItems({ ...o, promoCode: undefined } as never, [it('b', 1, 8)], []) as typeof up).total === 5, 'a plain discount never goes below zero')
    ok([{ pay: 'paid' }, { status: 'shipped' }].every(x => typeof k.withItems({ ...o, ...x } as never, o.items, codes) === 'string') && typeof k.withItems(o as never, [], codes) === 'string' && typeof k.withItems(o as never, [it('a', 0, 5)], codes) === 'string', 'goods of a paid or shipped order stay, an order is never empty')
    ok(JSON.stringify(k.reserveShift(o as never, [it('a', 1, 50), it('b', 4, 8)])) === '[{"productId":"a","qty":-1},{"productId":"b","qty":4}]' && k.reserveShift({ ...o, id: 'imp1' } as never, []).length === 0, 'the reserve follows the goods, imported orders touch no stock')
    ok(L.t('Goods changed, total ₴95.00 → ₴140.00') !== 'Goods changed, total ₴95.00 → ₴140.00', 'the change is translated in the history') }
  { // Money: the ledger
    const tx = [{ id: 'a', at: NOW - 2 * d.DAY, kind: 'income', category: 'Order payment', amount: 100, method: 'Card', ref: '#1' }, { id: 'b', at: NOW - d.DAY, kind: 'expense', category: 'Ads', amount: 30, method: 'Card', ref: 'Invoice' }, { id: 'c', at: NOW - 20 * d.DAY, kind: 'expense', category: 'Packaging', amount: 10, method: 'Card', ref: 'Receipt' }] as never
    const all = d.ledger(tx, {}), week = d.ledger(tx, { days: 7 }), ads = d.ledger(tx, { kind: 'expense', category: 'Ads' })
    ok(all.rows.map((x: { id: string }) => x.id).join() === 'b,a,c' && all.inc === 100 && all.exp === 40, 'the ledger lists every line newest first and adds up in and out')
    ok(week.rows.length === 2 && week.exp === 30 && ads.rows.length === 1 && ads.inc === 0 && ads.exp === 30, 'the ledger narrows to a period, a kind and a category')
    const mix = [{ id: 'h', hand: true, amount: 5 }, { id: 'o', amount: 7 }] as never
    ok(d.editLine(mix, 'h', { amount: 6 })[0].amount === 6 && d.editLine(mix, 'h', null).length === 1 && d.editLine(mix, 'o', { amount: 1 })[1].amount === 7 && d.editLine(mix, 'o', null).length === 2, 'only a line typed by hand is changed or deleted')
    ok([...d.EXPENSE_CATS, ...d.INCOME_CATS, 'Cash', 'Added by hand'].every((x: string) => L.t(x) !== x), 'ledger categories are translated')
  }
  { // Promotions (src/stock.ts)
    const k = await import('../src/stock.ts')
    const now = 1000, pid = d.PRODUCTS[0].id, base = [{ id: 'x', productId: pid, pct: 20, from: 500, to: 1500 }]
    ok(k.promoPrice(19.99, 15) === 16.99 && k.priceNow(base, { ...d.PRODUCTS[0], price: 50 }, now) === 40 && k.priceNow(base, { ...d.PRODUCTS[0], price: 50 }, 2000) === 50, 'a promo price holds only between its days')
    ok(typeof k.addPromo(base, { productId: pid, pct: 10, from: 1400, to: 3000 }, now) === 'string' && typeof k.addPromo(base, { productId: pid, pct: 0, from: 2000, to: 3000 }, now) === 'string'
      && typeof k.addPromo(base, { productId: pid, pct: 10, from: 3000, to: 2000 }, now) === 'string' && Array.isArray(k.addPromo(base, { productId: pid, pct: 10, from: 2000, to: 3000 }, now)), 'a promotion needs a sane discount, days in order and no overlap')
    const cat = d.PRODUCTS[0].category, other = d.PRODUCTS.find((y: { category: string }) => y.category !== cat)!, mate = d.PRODUCTS.find((y: { id: string; category: string }) => y.category === cat && y.id !== pid)!, whole = [{ id: 'c', productId: '', category: cat, pct: 50, from: 500, to: 1500 }]
    ok(k.priceNow(whole, { ...mate, price: 50 }, now) === 25 && k.priceNow(whole, { ...other, price: 50 }, now) === 50 && k.promoProducts(whole[0]).length > 1, 'a promotion on a category discounts every product in it and no other')
    ok(typeof k.addPromo(base, { productId: '', category: cat, pct: 10, from: 1000, to: 3000 }, now) === 'string' && typeof k.addPromo(whole, { productId: mate.id, pct: 10, from: 1000, to: 3000 }, now) === 'string'
      && Array.isArray(k.addPromo(base, { productId: '', category: other.category, pct: 10, from: 1000, to: 3000 }, now)) && Array.isArray(k.addPromo(base, { productId: '', category: cat, pct: 10, from: 2000, to: 3000 }, now)), 'a product is never in two promotions at once, by itself or through its category')
    const ended = k.endPromo(base, 'x', now), soon = [{ ...base[0], from: 2000, to: 3000 }]
    ok(k.promoState(ended[0], now) === 'over' && k.endPromo(soon, 'x', now).length === 0, 'ending a promotion stops it now, cancelling a planned one removes it')
    ok(d.draftFromChat(d.CHATS[0], (p: { price: number }) => p.price / 2)!.items[0].price === d.draftFromChat(d.CHATS[0])!.items[0].price / 2 && d.chatDeal(d.CHATS[0], [], (p: { price: number }) => p.price / 2)!.value === d.chatDeal(d.CHATS[0], [])!.value / 2, 'an order drafted from a chat and its deal take the promo price')
    ok(k.PROMOS.filter((x: never) => k.promoState(x) === 'on').length === 1 && k.PROMOS.every((x: { productId: string; pct: number }) => { const pr = d.PRODUCTS.find((y: { id: string }) => y.id === x.productId)!; return k.promoPrice(pr.price, x.pct) > pr.cost }), 'the demo has one running promotion and none sells below cost')
  }
  { // Promo codes (src/stock.ts)
    const k = await import('../src/stock.ts')
    const codes = [{ code: 'A10', pct: 10, used: 0 }, { code: 'OLD', pct: 20, to: 500, used: 3 }]
    ok((k.readCode(codes, ' a10 ', 1000) as { pct: number }).pct === 10 && typeof k.readCode(codes, 'OLD', 1000) === 'string' && typeof k.readCode(codes, 'NOPE', 1000) === 'string', 'a promo code is read in any case, an ended or unknown one is refused')
    { const [a, b] = d.PRODUCTS, l = (p: { id: string }, qty: number, price: number) => ({ productId: p.id, qty, price }); a.minPrice = 95; b.minPrice = undefined
      ok(k.itemsOff([l(a, 2, 100)], 10) === 10 && k.itemsOff([l(a, 2, 100), l(b, 1, 50)], 10) === 15 && k.itemsOff([l(a, 1, 95)], 10) === 0 && k.itemsOff([l(a, 1, 90)], 10) === 0 && k.itemsOff([l(a, 1, 200)], 10) === 20 && k.itemsOff([l(b, 1, 19.99)], 15) === 3, 'a promo code stops at the minimum price, line by line')
      const o2 = { ...d.ORDERS[0], id: 'o1', status: 'new', pay: 'unpaid', prepaid: undefined, items: [l(b, 1, 100)], shipping: 0, discount: 10, total: 90, promoCode: 'TEN' }, ten = [{ code: 'TEN', pct: 10 }]
      const near = k.withItems(o2 as never, [l(a, 1, 100)], ten) as { discount: number; total: number; promoCode?: string }, none = k.withItems(o2 as never, [l(a, 1, 95)], ten) as typeof near, plain = k.withItems({ ...o2, promoCode: undefined } as never, [l(a, 1, 100)], ten) as typeof near
      ok(near.total === 95 && near.promoCode === 'TEN' && none.discount === 0 && none.promoCode === undefined && none.total === 95 && plain.total === 95, 'new goods in an order keep to the minimum price too')
      const pr = [{ id: 'z', productId: a.id, pct: 50, from: 0, to: d.NOW + 1 }]; ok(k.priceNow(pr, { ...a, price: 100 }) === 95 && k.priceNow(pr, { ...a, price: 90 }) === 90 && k.priceNow(pr, { ...a, price: 100, minPrice: undefined }) === 50, 'a promotion stops at the minimum price and never raises it'); delete a.minPrice }
    ok(k.codeOff(19.99, 15) === 3 && k.codeOff(100, 10) === 10, 'a promo code takes its percent off the goods, to the cent')
    ok(typeof k.addCode(codes, { code: 'a10', pct: 5 }, 1000) === 'string' && typeof k.addCode(codes, { code: 'ab', pct: 5 }, 1000) === 'string' && typeof k.addCode(codes, { code: 'NEW', pct: 95 }, 1000) === 'string'
      && typeof k.addCode(codes, { code: 'NEW', pct: 5, to: 900 }, 1000) === 'string' && (k.addCode(codes, { code: 'new5', pct: 5 }, 1000) as { code: string }[])[0].code === 'NEW5', 'a new promo code needs a sane name, discount and last day, and no twin')
    ok(k.CODES.some((c: never) => !k.codeOver(c)) && k.CODES.some((c: never) => k.codeOver(c)), 'the demo has a working promo code and an ended one')
    ok(typeof k.newWarehouse(k.WAREHOUSES, { name: ' ', city: 'Odesa' }) === 'string' && typeof k.newWarehouse(k.WAREHOUSES, { name: 'Odesa', city: '' }) === 'string' && typeof k.newWarehouse(k.WAREHOUSES, { name: 'showroom', city: 'Odesa' }) === 'string'
      && !k.WAREHOUSES.some((w: { id: string }) => w.id === (k.newWarehouse(k.WAREHOUSES, { name: 'Odesa hub', city: 'Odesa' }) as { id: string }).id), 'a new warehouse needs a name and a city, no twin, and gets its own id')
    { const a = { id: 'a', name: 'Showroom', city: 'Lviv', note: '' }, b = { id: 'b', name: 'Hub', city: 'Kyiv', note: 'x' }, ls = [a, b]
      const r = k.editWarehouse(ls, b, { name: ' Big  hub ', city: 'Odesa', note: '' }) as typeof b
      ok(r.id === 'b' && r.name === 'Big hub' && r.city === 'Odesa' && r.note === '' && b.name === 'Hub' && typeof k.editWarehouse(ls, b, b) !== 'string' && typeof k.editWarehouse(ls, b, { ...b, name: 'showroom' }) === 'string' && typeof k.editWarehouse(ls, b, { ...b, city: '' }) === 'string', 'a warehouse is edited by the same rules as a new one and may keep its name')
      const one = [{ id: 'p', stock: 5, cost: 1 }] as never[]
      ok(!!k.whyKeep(k.WAREHOUSES[0], one, {}, []) && !!k.whyKeep(b, one, { p: { b: 2 } }, []) && k.whyKeep(b, one, { p: { a: 2, b: 0 } }, [{ status: 'shipped', warehouse: 'b' }, { status: 'new' }]) === ''
        && !!k.whyKeep(b, one, {}, [{ status: 'packing', warehouse: 'b' }]), 'only an empty warehouse that is not the main one and has no orders to ship can be removed')
      const ex = { p: { b: 2 } }, line = (qty: number) => ({ productId: 'p', qty })
      ok(!k.shortAt([line(2)], 'b', one, ex).length && k.shortAt([line(2), line(1)], 'b', one, ex).length === 1 && !k.shortAt([line(3)], k.MAIN, one, ex).length && k.shortAt([line(4)], k.MAIN, one, ex).length === 1 && k.whOf().id === k.MAIN, 'an order sees whether its warehouse holds all its goods')
      const gone = [{ ...a, removed: true }, b]
      ok(k.openWh(gone).length === 1 && (k.newWarehouse(gone, { name: 'Showroom', city: 'Lviv' }) as { id: string }).id === 'w3', 'a removed warehouse leaves the lists, frees its name and never gives its id away') }
    { const cs = d.CUSTOMERS, one = cs.find(c => c.phone && !c.mergedInto)!, bad = (x: object) => typeof d.newCustomer(cs, { name: 'Test Buyer', phone: '', email: '', city: '', channel: 'instagram', ...x }) === 'string'
      const made = d.newCustomer(cs, { name: ' Test  Buyer ', phone: '+380 50 000 00 01', email: '', city: 'Kyiv', channel: 'telegram' })
      ok(bad({}) && bad({ name: ' ', phone: '0500000001' }) && bad({ phone: '12' }) && bad({ email: 'nope' }) && bad({ phone: one.phone }) && typeof made !== 'string' && made.name === 'Test Buyer' && made.id[0] === 'i' && !cs.some(c => c.id === made.id), 'a new buyer needs a name and a sane phone or email, and no card with the same contact') }
    { const c = { name: 'Oksana Hrytsenko', email: 'oksana@mail.example', city: 'Lutsk', phone: '+380 67 555 01 02' } as Parameters<typeof d.customerMatches>[0]
      ok(['', '067 555', '(067) 555-01', '+380 67', '0038067555', '0102', ' oksana ', 'lutsk'].every(q => d.customerMatches(c, q)) && ['050', '999', '+', 'kyiv 067'].every(q => !d.customerMatches(c, q)), 'a buyer is found by any way of writing the phone, and by name, email and city') }
    const lim = [{ code: 'FULL', pct: 5, used: 2, limit: 2 }, { code: 'ROOM', pct: 5, used: 1, limit: 2, min: 30 }]
    ok(typeof k.readCode(lim, 'FULL', 1000) === 'string' && typeof k.readCode(lim, 'ROOM', 1000) !== 'string', 'a promo code is refused once its limit of uses is reached')
    { const os = [{ promoCode: 'ROOM', customerId: 'a', status: 'new' }, { promoCode: 'ROOM', customerId: 'b', status: 'cancelled' }, { promoCode: 'ROOM', customerId: 'c', status: 'returned' }] as Parameters<typeof k.codeTaken>[2]
      ok(['a', 'c'].every(x => k.codeTaken(lim[1], x, os)) && ['b', 'z'].every(x => !k.codeTaken(lim[1], x, os)) && !k.codeTaken(lim[0], 'a', os), 'a buyer uses a promo code once, a cancelled order gives it back')
      ok(k.withUses(lim, os).map(c => c.used).join() === '2,3' && k.codeSpent(k.withUses(lim, os)[1]) && !k.codeSpent(k.withUses(lim, os.slice(1, 2))[1]), 'uses of a promo code are counted from orders that are not cancelled') }
    { const ps = [{ id: 'a', stock: 10, reserved: 3 }] as Parameters<typeof k.stockFor>[2], p = ps[0], ord = (status: string, warehouse?: string, qty = 2, id = 'o1') => ({ id, status, warehouse, items: [{ productId: 'a', qty, price: 1 }] }) as Parameters<typeof k.stockFor>[0]
      const at = (e: never) => [p.stock, p.reserved, k.qtyAt(p, 'shop', e), k.qtyAt(p, k.MAIN, e)].join(), e0 = { a: { shop: 4 } } as never
      const e1 = k.stockFor(ord('packing', 'shop'), 'shipped', ps, e0) as never; ok(at(e1) === '8,1,2,6', 'shipping takes units and reserve off the warehouse of the order')
      ok(k.stockFor(ord('shipped', 'shop'), 'delivered', ps, e1) === e1 && k.stockFor(ord('delivered', 'shop'), 'returned', ps, e1) === e1 && k.stockFor(ord('packing', 'shop', 2, 'imp1'), 'shipped', ps, e1) === e1 && at(e1) === '8,1,2,6', 'delivery, a return and imported orders do not touch the stock')
      ok(typeof k.stockFor(ord('packing', 'shop', 3), 'shipped', ps, e1) === 'string' && at(e1) === '8,1,2,6', 'an order that lacks goods in its warehouse cannot ship')
      const e2 = k.stockFor(ord('shipped', 'shop'), 'packing', ps, e1) as never; ok(at(e2) === '10,3,4,6', 'a status set back returns units and reserve')
      const e3 = k.stockFor(ord('new'), 'shipped', ps, e2) as never; ok(at(e3) === '8,1,4,4', 'without a warehouse the main one ships')
      const e4 = k.stockFor(ord('shipped'), 'cancelled', ps, e3) as never; ok(at(e4) === '8,1,4,4', 'a cancelled shipment does not return to stock by itself'); p.stock += 2   // taken back
      ok(at(k.stockFor(ord('new'), 'cancelled', ps, e4) as never) === '10,0,4,6', 'a cancelled order frees its reserve, never below zero')
      const back = { ...ord('returned'), received: { wh: 'shop', units: 1, lines: [{ productId: 'a', qty: 1 }] } }, now = at(e4)
      ok(k.toReceive(ord('returned')) && !k.toReceive(back) && !k.toReceive(ord('delivered')) && !k.toReceive(ord('returned', undefined, 2, 'imp1')), 'goods are taken back once, only for a returned order of ours')
      ok(k.stockFor(back, 'returned', ps, e4) === e4 && k.stockFor(back, 'cancelled', ps, e4) === e4 && at(e4) === now, 'goods taken back are not returned twice')
      const its = [{ productId: 'a', qty: 3 }, { productId: 'b', qty: 1 }], part = k.goodUnits(its, ['2', '0'])
      ok(part?.length === 1 && part[0].qty === 2 && k.goodUnits(its, ['0', '0'])?.length === 0 && [['4', '1'], ['-1', '1'], ['1.5', '1'], ['', '1']].every(x => k.goodUnits(its, x) === null), 'only good units come back, never more than was sold')
      const e5 = k.stockFor(back, 'shipped', ps, e4) as never; ok(p.stock === 8 && k.withStatus(back, 'shipped').received === undefined && k.withStatus(back, 'returned').received?.wh === 'shop' && at(k.stockFor(ord('shipped'), 'packing', ps, e5) as never).startsWith('10,2'), 'an order sent again takes its goods off the stock again')
      const before = [p.stock, k.qtyAt(p, 'shop', e5)], e6 = k.stockFor(back, 'delivered', ps, e5) as never; ok(p.stock === before[0] - 1 && k.qtyAt(p, 'shop', e6) === before[1] - 1, 'a return set back to delivered takes off only what came back')
      const s6 = p.stock, r6 = p.reserved; k.stockFor({ ...ord('cancelled'), held: 'packing' }, 'packing', ps, e6); ok(p.stock === s6 && p.reserved === r6, 'an order that kept its reserve is not reserved twice')
      { const off = k.withStatus(ord('shipped'), 'cancelled'), got = { ...off, received: { wh: 'shop', units: 1, lines: [{ productId: 'a', qty: 1 }] } }, s = p.stock
        ok(k.stockFor(ord('shipped'), 'cancelled', ps, e6) === e6 && k.stockFor(ord('delivered'), 'cancelled', ps, e6) === e6 && p.stock === s && k.toReceive(off) && !k.toReceive(k.withStatus(ord('packing'), 'cancelled')), 'goods of an order cancelled on the way wait to be taken back')
        ok(!k.toReceive(got) && k.stockFor(got, 'returned', ps, e6) === e6 && k.withStatus(got, 'returned').received?.units === 1 && p.stock === s, 'goods taken back are not taken twice when cancelled turns into returned')
        k.stockFor(off, 'packing', ps, e6); ok(p.stock === s + 2, 'set back to packing, the goods are in the warehouse again'); p.stock = s; p.reserved = r6 }
      k.stockFor({ ...ord('cancelled'), held: 'shipped' }, 'packing', ps, e6); ok(p.stock === s6 + 2 && p.reserved === r6 + 2, 'a cancelled shipment that was not put back returns when reopened')
      const sold = { ...d.ORDERS[0], items: [{ productId: d.PRODUCTS[0].id, qty: 3, price: 50, cost: 10 }] } as typeof d.ORDERS[0]; ok(d.orderProfit({ ...sold, received: { wh: 'main', units: 2, lines: [{ productId: d.PRODUCTS[0].id, qty: 2 }] } }).goods === 10, 'units that came back are not a cost of the order')
      const gone = { ...sold, status: 'returned' as const, received: { wh: 'main', units: 2, lines: [{ productId: d.PRODUCTS[0].id, qty: 2 }] } }, ls = d.lossTxns([gone, { ...gone, received: { ...gone.received, lines: [{ productId: d.PRODUCTS[0].id, qty: 3 }] } }, { ...gone, status: 'delivered' as const }, { ...gone, received: undefined }]), led = d.ledger(ls, {})
      ok(ls.length === 1 && ls[0].amount === 10 && led.loss === 10 && led.exp === 0 && led.inc === 0, 'only damaged units of a closed return are a loss, listed in Money but not in its totals') }
    ok(!k.codeFits(lim[1], 29.99) && k.codeFits(lim[1], 30) && k.codeFits(lim[0], 0), 'a promo code with a least total works from that total of goods')
    ok(typeof k.addCode(lim, { code: 'NEW', pct: 5, limit: 0 }, 1000) === 'string' && typeof k.addCode(lim, { code: 'NEW', pct: 5, limit: 1.5 }, 1000) === 'string' && typeof k.addCode(lim, { code: 'NEW', pct: 5, min: -1 }, 1000) === 'string'
      && (k.addCode(lim, { code: 'NEW', pct: 5, limit: 3, min: 0 }, 1000) as { limit?: number; min?: number }[])[0].limit === 3, 'a new promo code needs a sane limit and least total')
  }
  const texts = [...w.TASKS.map((x: { title: string }) => x.title), ...w.SEQUENCES.flatMap((x: { name: string; goal: string; steps: [number, string][] }) => [x.name, x.goal, ...x.steps.map(y => y[1])]), ...w.CONTRACTS.map((x: { title: string }) => x.title), ...w.SERVICES.flatMap((x: { name: string; note: string; unit: string }) => [x.name, x.note, x.unit]), 'Tasks', 'Companies', 'Message sequences', 'Proposals', 'Contracts', 'Invoices', 'Forecast', 'Activity']
  ok(Object.values(d.LOST_REASONS).every(r => !/[a-z]{3}/.test(L.t('Lost: ' + r))), 'a lost reason is translated whole: ' + Object.values(d.LOST_REASONS).map(r => L.t('Lost: ' + r)).join('; '))
  ok(texts.every(x => L.t(x) !== x), 'texts of the new sections are translated: ' + texts.filter(x => L.t(x) === x).join('; '))
  L.setLocale('en')
}
{ // a manager presses "Create order": one named product is enough, otherwise nothing is guessed
  const c = (m: [Message['from'], string][], more: Partial<Chat> = {}) => chat('asked', m.map(([from, text], i) => ({ from, text, at: NOW - 1000 + i })), more), read = (x: Chat, asked: boolean) => draftFromChat(x, undefined, asked)?.items.length ?? 0
  const mug = c([['them', 'Is the stoneware mug in stock?'], ['us', 'Yes, it is.']])
  ok(read(mug, true) === 1 && read(mug, false) === 0, 'a named product fills the form only when a manager asks')
  ok(read({ ...mug, saleOrderId: 'o1' }, true) === 0, 'a product already ordered in this chat is not taken again')
  ok(read(c([['them', 'Is the stoneware mug or the soy candle in stock?']]), true) === 0, 'two named products are not guessed')
  ok(read(c([['them', 'I want to return the stoneware mug']]), true) === 0, 'a return is not an order')
}
{ // growth and conversion
  ok(growth(120, 100) === 20 && growth(50, 100) === -50 && growth(5, 0) === undefined && growth(5, -3) === undefined, 'growth is a percent, and nothing without a period before')
  const H = 3600e3, week = periodBefore(ORDERS, 7)
  ok(week.length > 0 && week.every(o => NOW - o.createdAt >= 7 * 24 * H && NOW - o.createdAt < 14 * 24 * H && !o.id.startsWith('past')), 'the week before comes from the real list')
  ok(periodBefore(ORDERS, 30).every(o => o.id.startsWith('past')) && PAST_ORDERS.every(o => !ORDERS.includes(o)), 'the month before is history of its own')
  const r = (days: number, won: boolean, sale = true) => ({ managerId: 'm2', at: NOW - days * 24 * H, late: false, sale, revenue: won ? 10 : undefined })
  const c = conversion([], [], 7, [r(1, true), r(2, false), r(3, false, false), r(8, true), r(9, false), r(10, false), r(11, false), r(20, true)])
  ok(c.chats === 2 && c.won === 1 && c.rate === 50 && c.delta === 25, 'conversion counts sales chats only, the change is in points')
  ok(conversion([], [], 7, [r(1, true)]).delta === undefined, 'no change without earlier chats')
  ok(ORDERS.every(o => o.events.every(e => e.at <= NOW)) && TXNS.every(x => x.at <= NOW), 'nothing happens later than the demo clock')
}
{ // variants are products of their own, tied into one card
  const d = await import('../src/data.ts'), fams = d.families(d.PRODUCTS), shirt = fams.find(f => f.name === 'Linen shirt')!
  ok(shirt.list.length === 6 && fams.reduce((n, f) => n + f.list.length, 0) === d.PRODUCTS.length && new Set(d.PRODUCTS.map(p => p.sku)).size === d.PRODUCTS.length, 'variants share a card, each has its SKU')
  ok(d.combos([{ name: 'Colour', values: ['Red', 'Blue'] }, { name: 'Size', values: ['S', 'M', 'L'] }]).length === 6 && !d.combos([]).length && !d.combos([{ name: 'Size', values: [] }]).length, 'every combination once')
  ok(d.optionsOf(shirt.list).map(o => o.values.length).join() === '2,3', 'attributes are read from the variants')
  const sandM = shirt.list.find(p => p.opts!.Colour === 'Sand' && p.opts!.Size === 'M')!
  ok(d.switchTo(shirt.list, sandM, 'Colour', 'Black').name === 'Linen shirt (Black, M)' && d.switchTo(shirt.list.filter(p => p.opts!.Size !== 'M' || p === sandM), sandM, 'Colour', 'Black').opts!.Colour === 'Black', 'one attribute changes, the rest stays when it can')
  ok(d.ORDERS.some(o => o.items.some(i => i.productId === sandM.id)) && d.ORDERS.every(o => Math.abs(o.items.reduce((s, i) => s + i.qty * i.price, 0) + o.shipping - o.discount - o.total) < .01), 'demo orders have variants, totals hold')
  const ask = (text: string) => draftFromChat(chat('var', [{ from: 'them', text, at: NOW - 1000 }]), undefined, true)
  ok(ask('Is the linen shirt in stock?') === null && ask('I’m after the linen shirt in sand, size M')?.items[0].productId === sandM.id && ask('I’ll take the linen shirt in sand') === null, 'a variant is taken from the words only when they name one')
}
{ // the catalogue: a discount on all variants, prices and stock for the shops, removing, what the browser keeps. Last, because it changes the shared lists
  const d = await import('../src/data.ts'), k = await import('../src/stock.ts'), f = await import('../src/feed.ts'), kp = await import('../src/keep.ts')
  const shirt = d.families(d.PRODUCTS).find(x => x.name === 'Linen shirt')!, v = shirt.list[0], days = { from: NOW, to: NOW + d.DAY }
  const pr = k.addPromo([], { productId: '', group: shirt.key, pct: 25, ...days }) as import('../src/stock.ts').Promo[]
  ok(shirt.list.every(p => k.priceNow(pr, p) === k.promoPrice(p.price, 25)) && k.promoProducts(pr[0]).length === 6 && k.priceNow(pr, d.PRODUCTS[0]) === d.PRODUCTS[0].price, 'a promotion on a product covers all its variants and nothing else')
  ok(typeof k.addPromo(pr, { productId: v.id, pct: 5, ...days }) === 'string' && typeof k.addPromo([{ id: 'a', productId: v.id, pct: 5, ...days }], { productId: '', group: shirt.key, pct: 5, ...days }) === 'string', 'a variant is not in two promotions at once')
  const p: Product = { ...v, id: 'f1', price: 50, stock: 20, reserved: 5 }, L = { f1: { amazon: { state: 'active' as const, price: 60 }, instagram: { state: 'active' as const }, etsy: { state: 'paused' as const } } }
  const now = f.feedAll([p], L, []), promo = f.feedAll([p], L, [{ ...pr[0], pct: 10 }])
  ok(now.f1.amazon!.price === 60 && now.f1.amazon!.qty === 12 && now.f1.instagram!.qty === 15 && !now.f1.etsy && promo.f1.amazon!.price === 54, 'a shop gets its own price less the promotion, and what the guard leaves')
  ok(!f.toSend(now, now).length && f.toSend(now, promo).length === 2 && f.toSend(now, {}).every(l => l.was && !l.now) && f.grouped(f.toSend({}, { f1: { prom: { price: 1, qty: 2 }, etsy: { price: 1, qty: 2 } } })).length === 1, 'only changes are sent, equal ones in one row')
  const at = { orders: d.ORDERS, transfers: [], incoming: [], promos: [] }, one = { ...d.ORDERS[0], status: 'packing' as const, items: [{ productId: 'n900', qty: 1, price: 1 }] }, card: Product = { ...v, id: 'n900', sku: 'X-1', stock: 7, reserved: 0, group: undefined, opts: undefined, base: undefined }
  ok(k.whyStays(card, { ...at, orders: [one] }) !== '' && k.whyStays(card, { ...at, orders: [{ ...one, status: 'delivered' }] }) === '' && k.whyStays(card, { ...at, orders: [{ ...one, status: 'returned' }] }) !== '' && k.whyStays(v, { ...at, orders: [], promos: pr.map(x => ({ ...x, group: undefined, productId: v.id })) }) !== '', 'a product in an open order or a promotion stays')
  ok(k.whyStays(v, { ...at, orders: [], promos: pr }) === '' && shirt.list.every(p => k.whyStays(p, { ...at, orders: [], promos: pr }, d.NOW, shirt.list) !== ''), 'a promotion on all variants lets one go, not the whole product')
  ok(k.untouched(card, { orders: [], transfers: [], counts: [] }) && !k.untouched(card, { orders: [one], transfers: [], counts: [] }) && !k.untouched(v, { orders: [], transfers: [], counts: [] }), 'only an unused card of one’s own goes without a write-off')
  const back = d.offSale({ prom: { state: 'active' as const, price: 5 }, etsy: { state: 'draft' as const } }); ok(back.prom.state === 'paused' && back.prom.price === 5 && back.etsy.state === 'draft', 'a removed product that is back is not on sale by itself')
  const off = k.writeOff([card], { n900: { shop: 3 } }); ok(off.length === 2 && off.reduce((n, c) => n + c.lines[0].was, 0) === 7 && off.every(c => c.lines[0].counted === 0), 'what is left is written off in every warehouse')
  const sale = d.PRODUCTS.find(x => d.ORDERS.some(o => o.status === 'delivered' && o.items.some(i => i.productId === x.id)))!, was = sale.cost, done = d.ORDERS.find(o => o.status === 'delivered' && o.items.some(i => i.productId === sale.id))!, profit = d.orderProfit(done).goods
  const open = d.PRODUCTS.find(x => k.whyStays(x, at))!, free = d.PRODUCTS.find(x => x !== sale && !k.whyStays(x, at) && !x.opts)
  const kept = kp.applyKept({ own: { n900: { ...card, photos: ['blob:old', 'blob:lost'] }, n901: { ...card, id: 'n901' } }, edited: { [sale.id]: { price: 77, cost: was + 5 } }, removed: ['n901', open.id, ...(free ? [free.id] : [])], listings: { n900: { prom: { state: 'draft' } } }, photos: {} }, { 'blob:old': 'blob:new' })
  ok(d.product('n900').photos!.join() === 'blob:new' && !d.PRODUCTS.some(x => x.id === 'n901') && d.LISTINGS.n900.prom!.state === 'draft' && d.nextN() === 901, 'kept products come back with their photos and shops')
  ok(sale.price === 77 && sale.cost === was + 5 && Math.abs(d.orderProfit(d.ORDERS.find(o => o.id === done.id)!).goods - profit) < .001, 'a kept cost does not change orders that have shipped')
  ok(d.PRODUCTS.includes(open) && !kept.removed.includes(open.id) && (!free || (!d.PRODUCTS.includes(free) && d.product(free.id) === free)), 'a removed product is still found by old orders, one that open orders need comes back')
}
{ // money to the kopiyka, the phone, the address and the stock in a new order, a catalogue kept in dollars
  const d = await import('../src/data.ts'), k = await import('../src/stock.ts'), L = await import('../src/i18n.ts'), kp = await import('../src/keep.ts')
  const whole = (n: number) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6
  ok(d.ORDERS.every(o => whole(o.total) && whole(o.discount) && whole(o.shipping) && o.items.every(i => whole(i.price))) && d.PRODUCTS.every(p => whole(p.price) && whole(p.cost)) && d.TXNS.every(x => whole(x.amount)), 'all demo money is in whole kopiykas')
  const o = { ...d.ORDERS[0], id: 'kk', status: 'new', pay: 'unpaid', prepaid: undefined, promoCode: undefined, shipping: 0, discount: 0, items: [], total: 999 }, buy = (qty: number, price: number) => (k.withItems(o as never, [{ productId: 'zz', qty, price }], []) as { total: number }).total
  ok(buy(1, 999) === 999 && buy(2, 999) === 1998 && buy(3, 33.33) === 99.99 && buy(3, .1) === .3, 'a product for 999 hryvnias makes an order for 999, not 999.18')
  L.setLocale('uk'); ok(L.fromShown(999) === 999 && /^999,00/.test(L.money(999, 2)), 'a typed hryvnia price is stored as typed')
  L.setLocale('en'); ok(L.fromField(23.81, 1000) === 1000 && L.fromField(23.82, 1000) !== 1000 && L.money(1008) === '$24', 'in dollars an untouched amount stays whole')
  const same = '+380 67 123 45 67'
  ok(['0671234567', '067 123-45-67', '380671234567', '+38 (067) 123 45 67', '00380671234567'].every(x => d.normPhone(x) === same) && d.normPhone('+41 503 809 71') === '+41 503 809 71', 'a phone in any spelling is kept in one')
  ok(['', 'abc', '123456789', '000000000', '0000000000', '+38067123456789', '+38067123456', '067123456a', '+1234'].every(x => d.normPhone(x) === null), 'what is not a phone is refused')
  ok(d.CUSTOMERS.every(c => !c.phone || d.normPhone(c.phone)), 'every demo buyer has a real phone: ' + d.CUSTOMERS.find(c => c.phone && !d.normPhone(c.phone))?.phone)
  ok(Object.keys(d.deliveryErrors({ name: ' ', phone: 'abc', address: ' ' })).join() === 'name,phone,address' && !Object.keys(d.deliveryErrors({ name: 'Олена', phone: '0671234567', address: 'Київ, відділення 12' })).length, 'an order needs a recipient, a phone and an address')
  const ps = [{ id: 'a', stock: 5, reserved: 2 }] as Product[], l = (qty: number) => ({ productId: 'a', qty, price: 1 })
  ok(!k.lacksFree([l(3)], ps).length && k.lacksFree([l(4)], ps).length === 1 && k.lacksFree([l(2), l(2)], ps).length === 1 && !k.lacksFree([l(5)], ps, [l(2)]).length && k.lacksFree([l(6)], ps, [l(2)]).length === 1 && !k.lacksFree([l(9)], ps, [l(9)]).length, 'an order takes only free units, two lines of a product together')
  ok(k.mayLack('preorder') && k.mayLack('goods') && !k.mayLack('details') && !k.mayLack(), 'only a preorder goes on without goods')
  const old = { own: { n1: { ...d.PRODUCTS[0], id: 'n1', price: 999 / 42, cost: 10, minPrice: 20, stock: 7 } }, edited: { p1: { price: 999 / 42, sku: 'A' } }, removed: ['p3'], listings: { p1: { prom: { state: 'active' as const, price: 50 }, site: { state: 'draft' as const } } }, photos: {} }, got = kp.toUah(old)
  ok(got.own.n1.price === 999 && got.own.n1.cost === 420 && got.own.n1.minPrice === 840 && got.own.n1.stock === 7 && got.edited.p1.price === 999 && got.edited.p1.sku === 'A' && got.listings.p1.prom!.price === 2100 && got.listings.p1.site!.state === 'draft' && got.removed[0] === 'p3' && kp.toUah(got) === got && old.edited.p1.price < 24, 'a catalogue kept in dollars is turned into hryvnias once')
}
{ // tracking numbers, pickup points, a parcel that came back, a purchase in another currency, the seller's details and receipts
  const d = await import('../src/data.ts'), k = await import('../src/stock.ts'), v = await import('../src/delivery.ts'), f = await import('../src/seller.ts')
  const np = (s: string) => v.trackError('Nova Poshta', s)
  ok(!np('2045 0000 0000 01') && !np('20450000000001') && np('2045000000000') !== '' && np('') !== '' && !v.trackError('Ukrposhta', '0500000000001') && !v.trackError('Ukrposhta', 'rb123456789ua') && v.trackError('DHL', 'abcdefgh') !== '' && v.trackError(v.OWN, '') === '', 'a tracking number has the shape of its carrier')
  ok(Object.keys(d.CARRIERS).every(c => !v.trackError(c, v.demoTracking(c))) && v.trackError('DHL', '12345678', [{ id: 'a', num: 7, tracking: '12345678' }], 'b').includes('#7') && !v.trackError('DHL', '12345678', [{ id: 'a', num: 7, tracking: '12345678' }], 'a'), 'demo numbers fit, one number is one parcel')
  const base = { id: 'x1', status: 'packing' as const, tracking: '', carrier: 'DHL' }
  ok(v.needsTracking(base) && !v.needsTracking({ ...base, tracking: '12345678' }) && !v.needsTracking({ ...base, carrier: v.OWN }) && !v.needsTracking({ ...base, id: 'imp1' }) && !v.needsTracking({ ...base, status: 'shipped' }), 'only an order without a number is asked for one')
  const pts = v.pointsOf('Nova Poshta'); ok(!v.pointsOf('DHL').length && pts.some(p => p.kind === 'locker') && new Set(pts.map(p => p.id)).size === pts.length && v.findPoints(pts, 'київ').length === v.findPoints(pts, 'Kyiv').length && v.findPoints(pts, 'Lviv 12').every(p => p.city[1] === 'Lviv') && v.cityIn('Київ, UA') === 'Kyiv' && !v.findPoints(pts, 'zzz').length, 'a pickup point is found in either language')
  const p = d.PRODUCTS[0], o: Order = { ...d.ORDERS[0], id: 'rr', status: 'returned', sub: 'refused', pay: 'cod', prepaid: undefined, refunded: undefined, received: undefined, channel: 'instagram', discount: 0, shipping: 0, total: 1000, tracking: '1', items: [{ productId: p.id, qty: 2, price: 500, cost: 100 }] }
  const home = { ...o, received: { at: NOW, wh: 'main', units: 2, lines: [{ productId: p.id, qty: 2 }], back: 80 } }, r = d.orderProfit(home)
  ok(r.revenue === 0 && r.goods === 0 && r.fee === 0 && r.back === 80 && Math.abs(r.profit + d.deliveryCost(o) + 80 + r.ads) < 1e-9, 'a refused parcel costs delivery both ways and the ads')
  ok(d.orderProfit({ ...home, prepaid: 300 }).revenue === 300 && d.orderProfit({ ...o, status: 'cancelled', tracking: '' }).profit === -r.ads && d.orderProfit({ ...o, status: 'delivered' }).revenue === 1000, 'a prepayment stays, a cancelled order spends neither goods nor delivery')
  ok(d.orderProfit({ ...home, pay: 'refunded' }).profit < 0 && v.returnLoss([home]) === Math.round(-r.profit * 100) / 100 && v.returnLoss([o]) === Math.round((-d.orderProfit(o).profit - 200) * 100) / 100 && v.returnLoss([{ ...o, status: 'delivered' }]) === 0, 'the loss on returns leaves out goods nobody has checked')
  const tx = v.backTxns([home, o]); ok(tx.length === 1 && tx[0].amount === 80 && tx[0].kind === 'expense' && !v.backTxns([k.withStatus(home, 'delivered')]).length, 'the way back is an expense until the return is set back')
  const cost = k.atRate(4.5, 41.85), line = { productId: p.id, qty: 10, cost, buy: { cur: 'USD' as const, price: 4.5, rate: 41.85 } }, out = k.purchaseTxns(d.PRODUCTS, 3, [line])
  ok(cost === 188.33 && out[0].amount === 1883.3 && out[0].ref.endsWith('($4.50 × 41.85)') && Number.isNaN(k.atRate(4.5, 0)) && Number.isNaN(k.atRate(NaN, 41)), 'a purchase is counted at the rate of its day')
  ok(!Object.keys(f.sellerErrors(d.SELLER)).length && f.ibanOk('UA49 0000 0000 0002 6001 2345 6789 0') && !f.ibanOk('UA490000000000026001234567891') && !f.ibanOk('PL490000000000026001234567890'), 'an IBAN has to have the right check digits')
  ok(f.taxIdOk('1234567899', 'fop') && !f.taxIdOk('1234567890', 'fop') && !f.taxIdOk('0000000000', 'fop') && f.taxIdOk('12345678', 'company') && !f.taxIdOk('1234567899', 'company') && !f.saveSeller({ ...d.SELLER, iban: '' }) && d.SELLER.demo, 'wrong details are not saved')
  let m: Order = { ...o, status: 'confirmed', pay: 'unpaid', prepaid: 200 }; const give = () => { const x = f.nextReceipt(m, [m], 'Card', NOW); if (x) m = { ...m, receipts: [...m.receipts ?? [], x] }; return x && [x.kind, x.sum, x.no].join() }
  const seen = [give(), give()]; m = { ...m, pay: 'paid', prepaid: undefined }; seen.push(give()); m = { ...m, refunded: 150.5 }; seen.push(give()); m = { ...m, pay: 'refunded', refunded: 1000 }; seen.push(give(), give())
  ok(JSON.stringify(seen) === JSON.stringify(['sale,200,1', null, 'sale,800,2', 'return,150.5,3', 'return,849.5,4', null]), 'receipts follow the money: a prepayment, the rest, refunds ' + JSON.stringify(seen))
  { // what a return receipt names, and an order that never left
    const two: Order = { ...o, pay: 'paid', status: 'delivered', discount: 100, shipping: 60, total: 1560, items: [{ productId: p.id, qty: 2, price: 500 }, { productId: d.PRODUCTS[1].id, qty: 1, price: 600 }], receipts: [{ at: NOW, no: 1, kind: 'sale', sum: 1560, way: 'Card' }] }
    const step = (x: Order, back?: number[]) => { const r = f.nextReceipt(x, [x], 'Card', NOW, back)!; return { r, parts: f.returnParts(x, r, x.receipts!), next: { ...x, receipts: [...x.receipts!, r] } as Order } }
    const a = step({ ...two, refunded: 468.75 }, [1, 0]), b = step({ ...a.next, refunded: 518.75 }), c = step({ ...b.next, refunded: 1560, pay: 'refunded' })
    ok(a.parts.discount === 31.25 && !a.parts.other && !a.parts.withheld && b.r.back!.every(n => !n) && b.parts.other === 50, 'a return names the goods given back, with their share of the discount ' + JSON.stringify([a.parts, b.parts]))
    ok(c.r.back!.join() === '1,1' && f.backLeft(c.next).every(n => !n) && c.parts.discount === 68.75 && c.parts.other === 10 && !c.parts.earlier, 'the last return takes the goods that are left ' + JSON.stringify(c.parts))
    const all = step({ ...two, refunded: 1560, pay: 'refunded' }), cut = step({ ...two, status: 'returned', refunded: 1000 })
    ok(all.parts.other === 60 && cut.r.back!.join() === '2,1' && cut.parts.withheld === 500, 'a whole refund adds delivery, a smaller one shows what the shop kept')
    ok([a, b, c, all, cut].every(x => Math.abs(x.parts.goods - x.parts.discount + x.parts.other - x.parts.earlier - x.parts.withheld - x.r.sum) < .005), 'the lines of a return add up to its sum')
    ok(f.nextReceipt({ ...o, pay: 'unpaid', prepaid: undefined, receipts: [{ at: NOW, no: 1, kind: 'sale', sum: 200, way: 'Card' }] }, [], 'Card', NOW)!.back === undefined, 'a prepayment goes back without goods')
    ok(v.neverLeft({ ...o, status: 'new' }) && v.neverLeft({ ...o, status: 'cancelled', tracking: '' }) && !v.neverLeft({ ...o, status: 'cancelled' }) && !v.neverLeft({ ...o, status: 'delivered', tracking: '' }) && !v.neverLeft({ ...o, id: 'imp1', status: 'new' }), 'only what left the shop can come back')
    const own = { ...o, carrier: v.OWN, tracking: '', received: undefined, left: undefined }, gone = k.withStatus({ ...own, status: 'shipped' as const }, 'cancelled'), home = k.withStatus({ ...own, status: 'packing' as const }, 'cancelled')
    ok(!v.neverLeft(gone) && v.neverLeft(home) && d.orderProfit(gone).delivery > 0 && d.orderProfit(home).delivery === 0, 'own delivery cancelled on the way still costs and can come back')
    ok(v.neverLeft(k.withStatus(k.withStatus(gone, 'packing'), 'cancelled')) && !k.withStatus(gone, 'returned').left, 'an order set back to packing has not left')
  }
  ok(d.twinOf(d.CUSTOMERS, '0673102041')?.id === 'ua1' && !d.twinOf(d.CUSTOMERS, '', ''), 'a new buyer with a known phone is found')
}
console.log(`Chat checks passed. ${CHATS.length} demo chats.`)
