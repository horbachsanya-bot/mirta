// Run with `npm run check`. The Today board: no holes, no overlaps, whatever the order and the sizes.
import { GAP, arrange, lay, type Box } from '../src/board.ts'

const ok = (cond: boolean, what: string) => { if (!cond) throw new Error('FAILED: ' + what) }
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647
let slowest = 0
for (let n = 0; n < 400; n++) {
  const cols = 1 + n % 4
  const boxes: Box[] = Array.from({ length: 1 + Math.floor(rnd() * (n % 40 ? 11 : 28)) }, (_, i) => ({ span: i === 0 && n % 2 ? 4 : rnd() < .35 ? 2 : 1, h: 120 + Math.floor(rnd() * 600) }))
  const t0 = performance.now(), plan = arrange(boxes, cols); slowest = Math.max(slowest, performance.now() - t0)
  const r = lay(boxes, cols, plan.order, plan.cols), say = `board ${n} (${cols} columns)`
  ok([...plan.order].sort((a, b) => a - b).every((v, i) => v === i), say + ': every widget is laid once')
  ok(r.holes === 0, say + ': no hole that a widget cannot fill')
  // each column is a chain without gaps from the top down
  for (let c = 0; c < cols; c++) {
    const l = boxes.map((b, i) => ({ ...r.spots[i], h: b.h, span: Math.min(b.span, cols) })).filter(s => s.x <= c && c < s.x + s.span).sort((a, b) => a.y - b.y)
    let y = 0
    for (const s of l) { ok(s.y === y, `${say}: column ${c} goes on at ${y}, not at ${s.y}`); y = s.y + s.h + s.grow + GAP }
  }
}
// an even board stays in the user's order
ok(arrange([{ span: 1, h: 200 }, { span: 1, h: 200 }, { span: 2, h: 100 }], 2).order.join() === '0,1,2', 'nothing moves without a need')
console.log(`Board checks passed. The slowest layout took ${slowest.toFixed(0)} ms.`)
