// Delivery rules: tracking numbers, pickup points to pick from, parcels that came back. No React.
// Demo only: no carrier is asked. The pickup points below are made up; the real list comes from the carrier once it is linked.
import { getLocale, t, kop } from './i18n.ts'
import { orderProfit, type Order, type Txn } from './data.ts'
import { imported, notShipped } from './stock.ts'

/** Handed over in person or by the shop's own courier: no carrier, so no tracking number. */
export const OWN = 'Own delivery'
/** An order cannot be called shipped while it has neither a tracking number nor own delivery. */
export const needsTracking = (o: Pick<Order, 'id' | 'tracking' | 'carrier' | 'status'>) => o.status !== 'shipped' && !o.tracking && o.carrier !== OWN && !imported(o)
/** The parcel never left the shop, so there is nothing to return: such an order is cancelled. */
export const neverLeft = (o: Pick<Order, 'id' | 'tracking' | 'status' | 'left'>) => !imported(o) && (notShipped(o) || o.status === 'cancelled' && !o.tracking && !o.left)
export const cleanTracking = (s: string) => s.replace(/[\s-]/g, '').toUpperCase()
/** Why the number does not fit the carrier, or ''. `orders`: a number belongs to one parcel. */
export function trackError(carrier: string, text: string, orders: Pick<Order, 'id' | 'num' | 'tracking'>[] = [], id = ''): string {
  if (carrier === OWN) return ''
  const n = cleanTracking(text)
  if (!n) return 'Enter the tracking number'
  if (carrier === 'Nova Poshta' && !/^\d{14}$/.test(n)) return 'A Nova Poshta number has 14 digits'
  if (carrier === 'Ukrposhta' && !/^(\d{13}|[A-Z]{2}\d{9}[A-Z]{2})$/.test(n)) return 'A Ukrposhta number has 13 digits, or looks like RB123456789UA'
  if (!/^[A-Z0-9]{8,30}$/.test(n) || !/\d/.test(n)) return 'A tracking number has from 8 to 30 letters and digits'
  const twin = orders.find(o => o.id !== id && o.tracking === n)
  return twin ? `This number is already on order #${twin.num}` : ''
}
/** A made-up number in the shape of the carrier. */
export function demoTracking(carrier: string): string {
  const d = (n: number) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join('')
  return carrier === OWN ? '' : carrier === 'Nova Poshta' ? '2045' + d(10) : carrier === 'Ukrposhta' ? '05' + d(11) : '1' + d(11)
}

// --- Pickup points
type Two = [uk: string, en: string]
export interface Point { id: string; city: Two; kind: 'branch' | 'locker'; no: number | string; street: Two }
const CITIES: [Two, index: string, streets: Two[]][] = [
  [['Київ', 'Kyiv'], '010', [['вул. Хрещатик, 22', '22 Khreshchatyk St'], ['вул. Саксаганського, 40', '40 Saksahanskoho St'], ['просп. Берестейський, 67', '67 Beresteiskyi Ave'], ['вул. Оболонська, 15', '15 Obolonska St'], ['вул. Драгоманова, 31', '31 Drahomanova St']]],
  [['Львів', 'Lviv'], '790', [['вул. Городоцька, 120', '120 Horodotska St'], ['просп. Свободи, 8', '8 Svobody Ave'], ['вул. Стрийська, 45', '45 Stryiska St'], ['вул. Наукова, 7', '7 Naukova St']]],
  [['Одеса', 'Odesa'], '650', [['вул. Дерибасівська, 14', '14 Derybasivska St'], ['вул. Канатна, 52', '52 Kanatna St'], ['вул. Корольова, 30', '30 Korolova St'], ['просп. Небесної Сотні, 3', '3 Nebesnoi Sotni Ave']]],
  [['Дніпро', 'Dnipro'], '490', [['просп. Яворницького, 61', '61 Yavornytskoho Ave'], ['вул. Робоча, 23', '23 Robocha St'], ['вул. Титова, 9', '9 Tytova St']]],
  [['Харків', 'Kharkiv'], '610', [['вул. Сумська, 37', '37 Sumska St'], ['просп. Науки, 19', '19 Nauky Ave'], ['вул. Полтавський Шлях, 56', '56 Poltavskyi Shliakh St']]],
  [['Вінниця', 'Vinnytsia'], '210', [['вул. Соборна, 24', '24 Soborna St'], ['вул. Келецька, 78', '78 Keletska St']]],
  [['Запоріжжя', 'Zaporizhzhia'], '690', [['просп. Соборний, 142', '142 Sobornyi Ave'], ['вул. Перемоги, 33', '33 Peremohy St']]],
  [['Івано-Франківськ', 'Ivano-Frankivsk'], '760', [['вул. Незалежності, 46', '46 Nezalezhnosti St'], ['вул. Галицька, 67', '67 Halytska St']]],
]
/** Carriers with points to pick: Nova Poshta has branches and lockers, the others branches only. */
export const hasPoints = (carrier: string) => carrier === 'Nova Poshta' || carrier === 'Ukrposhta' || carrier === 'Meest'
export const pointsOf = (carrier: string): Point[] => !hasPoints(carrier) ? [] : CITIES.flatMap(([city, index, streets], c) => streets.flatMap((street, i): Point[] => {
  const no = carrier === 'Ukrposhta' ? index + String(i + 1).padStart(2, '0') : (i + 1) * 3 + c, branch: Point = { id: `${c}-${i}`, city, kind: 'branch', no, street }
  return carrier === 'Nova Poshta' && i % 2 === 0 ? [branch, { ...branch, id: `${c}-${i}l`, kind: 'locker', no: 4100 + c * 100 + i * 7 }] : [branch] }))
const side = () => getLocale() === 'uk' ? 0 : 1
/** The point as it goes into the address, in the language of the interface. */
export const pointText = (p: Point) => `${p.city[side()]}, ${t(p.kind === 'locker' ? 'parcel locker No. {0}' : 'branch No. {0}', p.no)}, ${p.street[side()]}`
/** Words in any order, in either language: the city, the number, the street. */
export const findPoints = (list: Point[], q: string) => { const w = q.toLowerCase().split(/[\s,№#]+/).filter(Boolean)
  return list.filter(p => { const s = [...p.city, ...p.street, p.no, t('branch No. {0}', ''), t('parcel locker No. {0}', '')].join(' ').toLowerCase(); return w.every(x => s.includes(x)) }) }
/** The city of a buyer as a first search, when there are points in it. */
export const cityIn = (address: string) => CITIES.find(([c]) => c.some(n => address.toLowerCase().includes(n.toLowerCase())))?.[0][side()] ?? ''

// --- Parcels that came back
/** What the carrier took for bringing parcels back: an expense per order, read from the orders, so a return set back takes it away. */
export const backTxns = (orders: Order[]): Txn[] => orders.filter(o => (o.status === 'returned' || o.status === 'cancelled') && o.received?.back).map(o => ({ id: 'back' + o.id, at: o.received!.at ?? o.createdAt, kind: 'expense', category: 'Carrier fees', amount: o.received!.back!, method: 'Bank transfer', ref: '#' + o.num }))
/** What returned orders cost the shop: delivery, ads and fees with nothing to cover them, and goods that did not come back whole. Goods nobody has checked yet are not counted. */
export const returnLoss = (orders: Order[]) => kop(orders.filter(o => o.status === 'returned').reduce((s, o) => { const p = orderProfit(o); return s + Math.max(0, -p.profit - (o.received ? 0 : p.goods)) }, 0))
