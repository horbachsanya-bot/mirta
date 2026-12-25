// Run with `npm run check`. Rules of the Direct manager's day in src/data.ts.
import { CHATS, NOW, TEMPLATES, customer, fillTemplate, ORDERS, STAGES, chatDeal, chatQueue, draftFromChat, followUpDue, igWindowEnd, isLate, span, stageOf, waitingSince, type Chat, type Message } from '../src/data.ts'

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

// demo data
ok(CHATS[0].id === 'ch0' && CHATS[0].managerId === 'm1', 'the journey chat is first and belongs to the owner')
ok(CHATS.every(x => STAGES.some(s => s.id === x.stage) || x.stage === 'none' || x.stage === 'lost'), 'every demo chat has a known stage')
ok(CHATS.some(x => !x.managerId && waitingSince(x) !== null), 'the demo has an unassigned buyer waiting')
ok(TEMPLATES.length > 0 && CHATS.some(x => x.notes?.every(n => n.after <= x.messages.length)), 'the demo has templates and a note placed inside its thread')
ok(CHATS.filter(followUpDue).length === 2, 'the demo has two reminders due')
console.log(`Chat checks passed. ${CHATS.length} demo chats.`)
