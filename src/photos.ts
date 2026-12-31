// Pictures of the demo products. They are drawn here, not photographed: the demo ships no image files. A photo the user adds is a file from their computer, kept while the app is open.
const bg = (h: number) => `<rect width='64' height='64' fill='hsl(${h} 38% 90%)'/>`
const p = (d: string, fill: string, more = '') => `<path d='${d}' fill='${fill}' ${more}/>`
const line = (d: string, c: string, w = 2) => `<path d='${d}' fill='none' stroke='${c}' stroke-width='${w}' stroke-linecap='round' stroke-linejoin='round'/>`
const shirt = (c: string, dark: string) => p('M22 14l-11 6 5 11 5-2v23h22V29l5 2 5-11-11-6c-2 5-18 5-20 0z', c) + line('M32 19v33M24 14l8 6 8-6', dark, 1.5) + `<g fill='${dark}'><circle cx='34.500' cy='28' r='1'/><circle cx='34.500' cy='36' r='1'/><circle cx='34.500' cy='44' r='1'/></g>`
const diffuser = (y: number) => line('M30 32L22 9M32 32V7M34 32l8-22', '#9a7350') + p(`M27 ${y - 8}h10v8h-10z`, '#c9a27a') + p(`M22 ${y}h20a4 4 0 0 1 4 4v${50 - y}a3 3 0 0 1-3 3H21a3 3 0 0 1-3-3V${y + 4}a4 4 0 0 1 4-4z`, '#d9a866') + p('M23 42h18v9H23z', '#fff8ec')
const ART: Record<string, [number, string]> = {
  p1: [38, p('M23 10h18l2 16c5 2 6 5 6 9v19H15V35c0-4 1-7 6-9z', '#d8c09a') + line('M23 10c-2-4 20-4 18 0M22 38h20v9H22z', '#a88b5f')],
  p2: [205, p('M16 18h28v30a5 5 0 0 1-5 5H21a5 5 0 0 1-5-5z', '#7d98a8') + line('M44 25h5a5 5 0 0 1 5 5v5a5 5 0 0 1-5 5h-5', '#7d98a8', 4) + p('M16 18h28v7H16z', '#a9bfcb')],
  p3: [28, p('M14 16a5 5 0 0 1 5-5h26a5 5 0 0 1 5 5v32a5 5 0 0 1-5 5H19a5 5 0 0 1-5-5z', '#c08a54') + line('M20 20h24M20 30h24M20 40h24', '#a87341', 1.5) + `<circle cx='32' cy='16' r='2' fill='#efe0cd'/>`],
  p4: [46, p('M13 34h11v19H13zM27 24h11v29H27zM41 38h11v15H41z', '#e8b64c') + line('M18.500 34v-4M32.500 24v-4M46.500 38v-4', '#7a5a1e') + p('M18.500 22c3 4 2 7 0 7s-3-3 0-7zM32.500 12c3 4 2 7 0 7s-3-3 0-7zM46.500 26c3 4 2 7 0 7s-3-3 0-7z', '#f07f3c')],
  p5: [95, p('M12 20h40v10H12z', '#8a9a62') + p('M12 32h40v10H12z', '#76874f') + p('M12 44h40v8H12z', '#66763f') + line('M16 52v4M22 52v4M28 52v4M34 52v4M40 52v4M46 52v4', '#66763f')],
  p6: [130, line('M32 34V16', '#5b8a5a', 3) + p('M32 24c-12 0-14-8-14-12 9 0 14 4 14 12zM32 20c0-8 5-12 13-13 0 6-3 13-13 13z', '#6ea56c') + p('M17 34h30l-4 20H21z', '#cf8460') + p('M15 32h34v6H15z', '#dd9873')],
  p7: [40, p('M15 24h34l3 30H12z', '#eadfc8') + line('M23 30V19a9 9 0 0 1 18 0v11', '#bda981', 3)],
  p8: [20, p('M10 20h44v28a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3z', '#8a5637') + p('M16 14h32v8H16z', '#dfe6ee') + line('M14 25h36M14 47h36', '#b98763', 1.5)],
  p9: [48, `<circle cx='25' cy='24' r='12' fill='none' stroke='#c79a3b' stroke-width='4'/>` + line('M33 32l17 17M43 42l5-5M48 47l5-5', '#c79a3b', 4)],
  p10: [260, p('M16 9h30a3 3 0 0 1 3 3v40a3 3 0 0 1-3 3H16z', '#6f6aa8') + p('M16 9h6v46h-6z', '#55508a') + p('M28 18h15v9H28z', '#fff')],
  p11: [220, p('M43 9l12 12-26 26-12-12z', '#33394a') + p('M17 35l12 12-18 7z', '#cfa552') + line('M11 54l9-9', '#33394a', 1.5)],
  p12: [30, p('M10 30h44v22H10z', '#8b5e3c') + p('M14 34h16v14H14zM34 34h16v14H34z', '#6f4829') + line('M20 30V15M26 30V11M42 30V17', '#5876a8', 3)],
  p13: [150, p('M18 26h28v25a3 3 0 0 1-3 3H21a3 3 0 0 1-3-3z', '#e9e2d2') + p('M22 35h20v11H22z', '#4e7a62') + line('M32 26v-5', '#555') + p('M32 9c4 5 3 10 0 10s-4-5 0-10z', '#f0913c')],
  p14: [200, p('M14 14h20v36H14z', '#f7f7f4') + line('M14 22h20M14 26h20M14 42h20', '#c8574e') + p('M32 18h18v34H32z', '#e4edf2') + line('M32 26h18M32 30h18M32 44h18', '#4d7fa3')],
  p15: [190, p('M26 9h12v13c8 5 11 12 11 19 0 9-6 13-17 13s-17-4-17-13c0-7 3-14 11-19z', '#cfe4ec') + p('M17 36h30c4 12-3 16-15 16s-19-4-15-16z', '#92c1d3')],
  p16: [80, p('M10 22h44v26a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4z', '#7c8450') + line('M10 28h44', '#d9d3a4') + line('M46 28v7', '#d9d3a4', 3)],
  p17: [0, p('M12 14h40v38H12z', '#fff') + p('M12 14h40v11H12z', '#d25f55') + line('M21 10v8M43 10v8', '#7b3a34', 3) + `<g fill='#8a93a3'><circle cx='20' cy='33' r='2'/><circle cx='28' cy='33' r='2'/><circle cx='36' cy='33' r='2'/><circle cx='44' cy='33' r='2'/><circle cx='20' cy='43' r='2'/><circle cx='28' cy='43' r='2'/><circle cx='36' cy='43' r='2'/></g>`],
  p18: [280, line('M22 42L46 14', '#9b6b45', 2.500) + line('M47 12c-4-3 3-4 0-8', '#a9a3b8', 1.500) + p('M10 42h44c0 7-7 11-22 11s-22-4-22-11z', '#6b6480')],
  p19: [350, line('M32 6v8', '#8c96a8') + `<circle cx='32' cy='36' r='20' fill='#c94f5d'/><circle cx='32' cy='36' r='20' fill='none' stroke='#fff' stroke-opacity='.35' stroke-width='2'/>` + line('M26 47V37h12v10M38 37l4-6M41 31l4-3M42 31l-1-6M29 47v-6M35 47v-6', '#fff', 2.500) + p('M29 12h6v5h-6z', '#d9b45a')],
  shirtSand: [38, shirt('#d9c39d', '#a98d62')], shirtBlack: [220, shirt('#30343f', '#7c8393')],
  diffuser50: [25, diffuser(34)], diffuser100: [330, diffuser(26)],
}
export const artOf = (id: string): string | undefined => { const a = ART[id]; return a && 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'>${bg(a[0])}${a[1]}</svg>`) }

/** The pictures behind the addresses, so they can be kept in the browser (src/keep.ts). */
export const FILES = new Map<string, Blob>()
/** Files picked on this computer as addresses for <img>. What the browser cannot show as a picture is counted in `bad`. Nothing is uploaded. */
export async function readPhotos(files: Iterable<File>): Promise<{ urls: string[]; bad: number }> {
  const got = await Promise.all([...files].map(f => new Promise<string | null>(done => {
    const url = URL.createObjectURL(f), img = new Image()
    img.onload = () => { FILES.set(url, f); done(url) }; img.onerror = () => { URL.revokeObjectURL(url); done(null) }; img.src = url })))
  return { urls: got.filter(u => u !== null), bad: got.filter(u => u === null).length }
}
