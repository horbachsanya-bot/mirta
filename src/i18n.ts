// Interface language and currency. English text is the key: t('Orders') gives 'Замовлення' in Ukrainian and itself in English.
// Money is stored in hryvnias, to the kopiyka. Dollars (the English interface, buyers from abroad) are counted from them at one fixed demo rate.
import { UK as A, PL as AP } from './i18n/uk-app.ts'
import { UK as B, PL as BP } from './i18n/uk-data.ts'
import { UK as C, PL as CP } from './i18n/uk-orders.ts'
import { UK as D, PL as DP } from './i18n/uk-chats.ts'
import { UK as E, PL as EP } from './i18n/uk-insights.ts'
import { UK as F, PL as FP } from './i18n/uk-clinic-data.ts'
import { UK as G, PL as GP } from './i18n/uk-clinic.ts'
import { UK as H, PL as HP } from './i18n/uk-clinic2.ts'
import { UK as S, PL as SP } from './i18n/uk-settings.ts'
import { L } from './i18n/uk-live.ts'
import { W, WP } from './i18n/uk-wave2.ts'
import { UK as K, PL as KP } from './i18n/uk-catalog.ts'
import { UK as Z, PL as ZP } from './i18n/uk-fixes.ts'

export type Locale = 'uk' | 'en'
export const UAH_RATE = 42
const UK: Record<string, string> = { ...A, ...B, ...C, ...D, ...E, ...F, ...G, ...S, ...H, ...L, ...W, ...K, ...Z }
const PL: Record<string, [string, string, string]> = { ...AP, ...BP, ...CP, ...DP, ...EP, ...FP, ...GP, ...SP, ...HP, ...WP, ...KP, ...ZP }

// Node (the checks) has no storage and stays in English, so the rules are tested on the original text.
const stored = (): Locale => { try { const v = localStorage.getItem('mirta-locale'); return v === 'en' || v === 'uk' ? v : 'uk' } catch { return 'en' } }
let locale: Locale = stored()
export const getLocale = () => locale
export const setLocale = (l: Locale) => { locale = l; cache.clear(); try { localStorage.setItem('mirta-locale', l); document.documentElement.lang = l } catch { /* storage may be blocked */ } }
export const dateLocale = () => locale === 'uk' ? 'uk-UA' : 'en-GB'

const fill = (s: string, args: unknown[]) => s.replace(/\{(\d)\}/g, (_, i) => String(args[+i] ?? ''))
// The pattern with more fixed text is tried first, so "Lost: out of stock" reads as "Lost: {0}" and not as "{0} of {1}".
const fixed = (k: string) => k.replace(/\{\d\}/g, '').length
// A key with {0} also works as a pattern, so text that was built earlier ("Order received from Etsy") is translated too.
const patterns = Object.keys(UK).filter(k => /\{\d\}/.test(k)).sort((a, b) => fixed(b) - fixed(a) || b.length - a.length).map(k => {
  const order: number[] = []
  const re = new RegExp('^' + k.split(/(\{\d\})/).map(p => /^\{\d\}$/.test(p) ? (order.push(+p[1]), '(.+?)') : p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('') + '$', 's')
  return { re, order, to: UK[k] }
})
const cache = new Map<string, string>()

/** An amount inside stored text (order history, rule conditions): t() shows it in the currency of the interface. */
export const inText = (n: number) => '₴' + n.toFixed(2)
const sumsIn = (s: string) => s.replace(/₴(\d[\d,]*(?:\.\d+)?)/g, (_, n: string) => money(+n.replace(/,/g, ''), n.includes('.') ? 2 : 0))

/** Text in the interface language. Extra arguments fill {0}, {1}… */
export function t(s: string, ...args: unknown[]): string {
  if (locale === 'en' || !s) { const e = fill(s, args); return sumsIn(e) }
  if (args.length) return fill(UK[s] ?? s, args)
  const hit = UK[s] ?? cache.get(s)
  if (hit !== undefined) return hit
  let out = s
  for (const p of patterns) {
    const m = p.re.exec(s)
    if (m) { const a: string[] = []; p.order.forEach((n, i) => { a[n] = t(m[i + 1]) }); out = sumsIn(fill(p.to, a)); break }
  }
  cache.set(s, out)
  return out
}
/** The word for a count, without the number: tn(3, 'order', 'orders') gives 'orders' or 'замовлення'. */
export function tn(n: number, one: string, many: string): string {
  if (locale === 'en') return n === 1 ? one : many
  const f = PL[one]; if (!f) return t(n === 1 ? one : many)
  const a = Math.abs(n) % 100, b = a % 10
  return a > 10 && a < 20 ? f[2] : b === 1 ? f[0] : b >= 2 && b <= 4 ? f[1] : f[2]
}

/** Text for a buyer follows the buyer, not the interface: hryvnias and Ukrainian dates for a Ukrainian buyer, dollars and English dates for the rest. */
export function forBuyer<T>(f: () => T, lang = 'en'): T { const l = locale; locale = lang === 'uk' ? 'uk' : 'en'; try { return f() } finally { locale = l } }

// --- money: stored in hryvnias, shown in the currency of the interface
/** To the kopiyka: whatever is counted (a percent, an average, a sum) goes through it before it is stored. */
export const kop = (n: number) => Math.round(+(n * 100).toFixed(4)) / 100
/** Dollars as stored money. */
export const usd = (n: number) => kop(n * UAH_RATE)
export type BuyCur = 'UAH' | 'USD' | 'EUR'
/** Units of a currency in one hryvnia, fixed for the demo, for prices of suppliers. */
export const RATES: Record<BuyCur, number> = { UAH: 1, USD: 1 / UAH_RATE, EUR: .925 / UAH_RATE }, SIGN: Record<BuyCur, string> = { UAH: '₴', USD: '$', EUR: '€' }
export const homeCur = (): BuyCur => locale === 'uk' ? 'UAH' : 'USD'
export const cur = () => locale === 'uk' ? '₴' : '$'
export const toShown = (n: number) => locale === 'uk' ? n : n / UAH_RATE
export const fromShown = (shown: number) => locale === 'uk' ? kop(shown) : usd(shown)
/** The same for a field that was filled in with `was`: a figure nobody touched stays as it was, whatever its cents are. */
export const fromField = (shown: number, was: number) => Math.round(shown * 100) === Math.round(toShown(was) * 100) ? was : fromShown(shown)
export const money = (n: number, frac = 0) => locale === 'uk'
  ? n.toLocaleString('uk-UA', { minimumFractionDigits: frac, maximumFractionDigits: frac }) + '\u00a0₴'   // no-break space, as between the thousands: the sign never goes to a new line alone
  : '$' + (n / UAH_RATE).toLocaleString('en-US', { minimumFractionDigits: frac, maximumFractionDigits: frac })
