// Where the widgets of a Today board stand (no React). Text for people is not here.
export const GAP = 14
export interface Box { span: number; h: number }
/** `x` is the first column, `grow` the pixels added so that the column ends where the wide widget under it starts. */
export interface Spot { x: number; y: number; grow: number }
/** The order the widgets are laid in (indexes) and the first column of each. */
export interface Plan { order: number[]; cols: number[] }

/** Lays the widgets one by one, each into the shortest column, or into the columns of `at` where it is set. `holes` counts the empty pixels that no widget can grow into. */
export function lay(boxes: Box[], cols: number, order: number[], at: (number | undefined)[] = []) {
  const end = Array<number>(cols).fill(0), run: number[][] = end.map(() => [])   // run: the narrow widgets of a column since the last wide one
  const spots: Spot[] = boxes.map(() => ({ x: 0, y: 0, grow: 0 }))
  let holes = 0, stretch = 0
  for (const i of order) {
    const span = Math.min(boxes[i].span, cols)
    let x = at[i] ?? 0
    if (at[i] === undefined) for (let c = 0, best = Infinity; c + span <= cols; c++) {
      const e = end.slice(c, c + span), y = Math.max(...e)
      const score = y + e.reduce((s, v, k) => s + (y - v) * (run[c + k].length ? 1 : 1000), 0)
      if (score < best) { best = score; x = c }
    }
    const y = Math.max(...end.slice(x, x + span))
    if (span > 1) for (let c = x; c < x + span; c++) {
      const gap = y - end[c], n = run[c].length
      if (gap && !n) holes += gap
      else if (gap) { stretch += gap * gap / n; run[c].forEach((j, k) => { const from = Math.round(gap * k / n); spots[j].y += from; spots[j].grow = Math.round(gap * (k + 1) / n) - from }) }
    }
    spots[i] = { x, y, grow: 0 }
    for (let c = x; c < x + span; c++) { end[c] = y + boxes[i].h + GAP; run[c] = span > 1 ? [] : [...run[c], i] }
  }
  const height = Math.max(0, ...end)
  return { spots, holes, stretch, height: Math.max(0, height - GAP), uneven: end.reduce((s, v) => s + (height - v) ** 2, 0) }
}

/** The places closest to the user's order that leave no holes, no long empty column at the end, and stretch the widgets least: one widget is moved at a time while it helps. */
export function arrange(boxes: Box[], cols: number): Plan {
  type Try = { order: number[]; at: (number | undefined)[] }
  const cost = ({ order, at }: Try) => { const r = lay(boxes, cols, order, at)
    return r.holes * 1000 + r.stretch / 120 + r.uneven / 400 + order.reduce((s, i, k) => s + Math.abs(i - k), 0) * 100 }
  const improve = (best: Try) => {
    for (let low = cost(best), was: Try | null = null; was !== best;) {
      const { order, at } = was = best
      const test = (n: Try) => { const v = cost(n); if (v < low - 1e-6) { low = v; best = n } }
      for (let from = 0; from < order.length; from++) for (let to = 0; to < order.length; to++) if (from !== to) {
        const n = order.filter((_, k) => k !== from); n.splice(to, 0, order[from]); test({ order: n, at })
      }
      // a wide widget may also stand over other columns than the first ones that fit
      boxes.forEach((b, i) => { if (b.span > 1) for (let x = 0; x + b.span <= cols; x++) { const n = [...at]; n[i] = x; test({ order, at: n }) } })
    }
    return best
  }
  const own = boxes.map((_, i) => i)
  let r = improve({ order: own, at: [] })
  // the widest first never leaves a hole, so there is always a way out
  if (lay(boxes, cols, r.order, r.at).holes) r = improve({ order: [...own].sort((a, b) => boxes[b].span - boxes[a].span), at: [] })
  return { order: r.order, cols: lay(boxes, cols, r.order, r.at).spots.map(s => s.x) }
}
