// Where the widgets of a Today board stand (no React). Text for people is not here.
export const GAP = 14
export interface Box { span: number; h: number }
/** `x` is the first column, `grow` the pixels added so that the column ends where the wide widget under it starts. */
export interface Spot { x: number; y: number; grow: number }
/** The order the widgets are laid in (indexes) and the first column of each. */
export interface Plan { order: number[]; cols: number[] }

/** Lays the widgets one by one, each into the shortest column, or into the columns of `at`. `holes` counts the empty pixels that no widget can grow into. */
export function lay(boxes: Box[], cols: number, order: number[], at?: number[]) {
  const end = Array<number>(cols).fill(0), run: number[][] = end.map(() => [])   // run: the narrow widgets of a column since the last wide one
  const spots: Spot[] = boxes.map(() => ({ x: 0, y: 0, grow: 0 }))
  let holes = 0, stretch = 0
  for (const i of order) {
    const span = Math.min(boxes[i].span, cols)
    let x = at ? at[i] : 0
    if (!at) for (let c = 0, best = Infinity; c + span <= cols; c++) {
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
  return { spots, holes, stretch, height: Math.max(0, height - GAP), uneven: end.reduce((s, v) => s + height - v, 0) }
}

/** The order closest to the user's one that leaves no holes and stretches the widgets least: one widget is moved at a time while it helps. */
export function arrange(boxes: Box[], cols: number): Plan {
  const cost = (o: number[]) => { const r = lay(boxes, cols, o)
    return r.holes * 1000 + r.stretch / 40 + r.uneven / 2 + o.reduce((s, i, at) => s + Math.abs(i - at), 0) * 15 }
  const improve = (o: number[]) => {
    for (let c = cost(o); ;) {
      let best = o, low = c
      for (let from = 0; from < o.length; from++) for (let to = 0; to < o.length; to++) if (from !== to) {
        const n = o.filter((_, k) => k !== from); n.splice(to, 0, o[from])
        const v = cost(n); if (v < low - 1e-6) { low = v; best = n }
      }
      if (best === o) return { o, c }
      o = best; c = low
    }
  }
  const own = boxes.map((_, i) => i)
  let r = improve(own)
  // the widest first never leaves a hole, so there is always a way out
  if (lay(boxes, cols, r.o).holes) r = improve([...own].sort((a, b) => boxes[b].span - boxes[a].span))
  return { order: r.o, cols: lay(boxes, cols, r.o).spots.map(s => s.x) }
}
