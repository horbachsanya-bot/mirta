// Run with `npm run check`. Rules of the Direct manager's day in src/data.ts.
import { CHANNELS, FEES, SHOP_IDS, kindOf, CHANNEL_IDS, LISTINGS, PRODUCTS, TAG_PRESETS, TEMPLATE_GROUPS, listingStatus, listingSummary, makeProduct, money, parseProductRows, productErrors, productGaps, publishListing, sellingOn, suggestSku, type Listings, type Product, CHATS, NOW, PAY_LINK_TEXT, canSendPayLink, invoiceNo, paidPatch, payLinkState, payUrl, refundLeft, refundPatch, customerSummary, orderProfit, MANAGERS, PAST_CHATS, chatRecord, chatStats, TEMPLATES, customer, fillTemplate, ORDERS, STAGES, chatDeal, chatQueue, draftFromChat, followUpDue, igWindowEnd, isLate, span, stageOf, waitingSince, type Chat, type Message, type Order } from '../src/data.ts'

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
ok(CHATS.filter(followUpDue).length === 2, 'the demo has two reminders due')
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
  const rows = parseProductRows('Name;SKU;Category;Price;Cost;Stock\nNapkins;;Kitchen;26;11;48\nSpoon;KI-1040;Kitchen;12;4;120\nBowl;;Kitchen;abc;4;1\nPlate;;Kitchen;9,5;;\n\nCup;KI-2027;Kitchen;8;3;10', taken)
  ok(rows.length === 5 && rows[0].input.sku === 'KI-2027' && !rows[0].errors.length && rows[0].input.stock === 48, 'a pasted list skips the header and gives an empty SKU a number')
  ok(rows[1].errors.join().includes('already used') && rows[2].errors.join().includes('price') && !rows[3].errors.length && rows[3].input.price === 9.5 && rows[3].input.sku === 'KI-2028', 'bad rows are named and good ones keep going')
  ok(rows[4].errors.join().includes('already used'), 'a SKU taken by an earlier row of the same list is refused')
  ok(parseProductRows('Mug\tMU-1\tKitchen\t$24.00\t9\t5', taken)[0].errors.length === 0, 'rows copied from a sheet are split by tabs')
  const made = makeProduct(rows[0].input, 99)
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
console.log(`Chat checks passed. ${CHATS.length} demo chats.`)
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
  ok(getLocale() === 'en' && t('Orders') === 'Orders' && t('Sent to {0}', 'Ann') === 'Sent to Ann' && tn(2, 'order', 'orders') === 'orders' && m(1234.5, 2) === '$1,234.50', 'English text and dollars stay as written')
  setLocale('uk')
  ok(/₴$/.test(m(10)) && m(10).startsWith('420') && t('some text nobody translated') === 'some text nobody translated', 'Ukrainian shows hryvnias at the demo rate and falls back to English text')
  { // a refund typed in hryvnias: 1000 ₴ stays 1000 ₴, the history line follows the currency, the limit holds
    const o = { ...ORDERS[0], total: 219, pay: 'paid' as const, refunded: undefined }
    const p = refundPatch(o, 1000 / 42)!
    ok(m(p.refunded!, 2).startsWith('1') && /000,00/.test(m(p.refunded!, 2)) && p.pay === 'paid', 'a refund of 1000 hryvnias is booked as 1000 hryvnias')
    ok(refundPatch({ ...o, ...p }, refundLeft({ ...o, ...p }))?.pay === 'refunded' && refundPatch({ ...o, ...p }, refundLeft({ ...o, ...p }) + 0.01) === null, 'the rest can be refunded in full, and not a kopiyka more')
    ok(/^Повернено 1.000,00 ₴: /.test(t('Refunded $23.8095: Item returned')), 'an old refund line in the order history is shown in hryvnias')
  }
  ok(fillTemplate('{total}', CHATS.find(c => ORDERS.some(o => o.customerId === c.customerId))!).startsWith('$'), 'a template for the buyer keeps dollars in the Ukrainian interface')
  setLocale('en')
  ok(t('Refunded $23.8095: Item returned') === 'Refunded $23.81: Item returned' && t('Refunded $12.00: Item returned') === 'Refunded $12.00: Item returned', 'in English the same line reads in dollars')
}
