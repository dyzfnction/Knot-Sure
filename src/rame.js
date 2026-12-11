// rame.js — l'intérieur de la rame, dans la DA de sa référence (« Intérieur de train – semi 3D ») :
// un rendu « clay » à plat (beige-gris, pas de trait noir), une paroi percée de fenêtres derrière la banquette,
// et dehors un paysage AU CROCHET (ciel, nuages, collines, champs, prairie, arbres, murets), fait de mailles,
// qui défile sur deux plans (le lointain plus lent que le proche). Les taches de soleil (une par fenêtre, crème,
// nettes, aux coins arrondis, en biais) tombent sur le sol, d'un seul côté : devant la banquette.
// Un rail au plafond, au-dessus de l'allée, porte des poignées qui se balancent.
// Repère : le monde de main.js (sol en y = 0) ; P = la personne, S = son échelle (1 m ≈ 3,7 unités).
import * as THREE from 'three'
import { BENCH } from './objects.js'
import { GRANNY_PALETTES, granny, seeded, stitches } from './draw.js'
import fleisherUrl from './assets/img/fleisher.jpg' // « Fleisher's Knitting & Crocheting Manual » (couverture d'époque)

const M = 3.7 // un mètre de la référence, en unités de la scène
const LM = 1.3 // un mètre du paysage (plus petit : des mailles fines, et tout reste dans le champ de la caméra)
const C = { wall: '#bea486', frame: '#dcc6a6', sill: '#e2ceb0', chamfer: '#a88b6e', ceil: '#806452', rail: '#cdb79c', strap: '#c2a98c', handle: '#dcc8ad', sun: '#fae0ac' }
const flat = (col) => new THREE.MeshBasicMaterial({ color: col })

// ------------------------------------------------------------------ le paysage en mailles (d'après sa référence)
function hash(a, b) { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295 }
const TAU = Math.PI * 2, mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
const pick = (arr, i) => arr[((i % arr.length) + arr.length) % arr.length]
function stitch(g, x, y, cs, c, j) {
  const k = 0.9 + j * 0.2, f = (m) => `rgb(${Math.min(255, c[0] * k * m) | 0},${Math.min(255, c[1] * k * m) | 0},${Math.min(255, c[2] * k * m) | 0})`
  g.fillStyle = f(0.72); g.fillRect(x, y, cs, cs)
  g.lineCap = 'round'; g.lineJoin = 'round'
  g.strokeStyle = f(1); g.lineWidth = cs * 0.32
  g.beginPath(); g.moveTo(x + cs * 0.24, y + cs * 0.22); g.lineTo(x + cs * 0.5, y + cs * 0.78); g.lineTo(x + cs * 0.76, y + cs * 0.22); g.stroke()
  g.strokeStyle = f(1.22); g.lineWidth = cs * 0.1
  g.beginPath(); g.moveTo(x + cs * 0.22, y + cs * 0.2); g.lineTo(x + cs * 0.46, y + cs * 0.68); g.stroke()
}
// une bande de variantes mises bout à bout (cols colonnes chacune), cs pixels par maille, mps mètres par maille
function strip(n, cols, rows, cs, mps, top, fn) {
  const cv = document.createElement('canvas'); cv.width = n * cols * cs; cv.height = rows * cs
  const g = cv.getContext('2d')
  for (let v = 0; v < n; v++) for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const col0 = fn(c, r, top - (r + 0.5) * mps, v), col = col0 && mixc(col0, [250, 226, 190], 0.3)
    if (col) stitch(g, (v * cols + c) * cs, r * cs, cs, col, hash(c + v * 1000, r))
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4
  return { tex: t, w: n * cols * mps, h: rows * mps, top }
}
const farFn = (c, r, y, v) => {
  const e = Math.sin(Math.PI * c / 100), p = (n, o) => e * Math.sin(TAU * n * c / 100 + o + v * 1.9)
  const hA = 3.5 + (1.2 + v % 3 * 0.5) * p(2, 1) + 0.8 * p(5, 2), hB = 2 + (0.9 + v % 2 * 0.5) * p(3, 0.5) + 0.5 * p(7, 1), hC = 0.4 + 0.5 * p(4, 2) + 0.3 * p(9, 0)
  if (v % 2 === 1) { const hc = 22 + v * 17, h0 = hC + 0.2, d = Math.abs(c - hc)
    if (d <= 2 && y > h0 && y < h0 + 2.4) return [248, 226, 196]
    if (d <= 3 && y >= h0 + 2.4 && y < h0 + 2.4 + (3 - d) * 0.9) return [206, 116, 88] }
  if (y > hA) {
    for (const [cc, cy] of [[14 + v * 7, 8 + v % 3 * 1.5], [56 + v * 3, 10.5 - v % 2 * 2], [88 - v * 4, 6.5 + v % 2 * 1.5]]) if (((c - cc) / 9) ** 2 + ((y - cy) / 1.8) ** 2 < 1) return [252, 250, 242]
    return mixc([252, 230, 204], [146, 198, 236], Math.min(1, (y - hA) / 9))
  }
  const pc = 30 + v * 14 + 5 * Math.sin(y * 0.4), w = 2.8 - (y + 5) * 0.12
  if (v % 2 === 0 && y < hB && w > 0.4 && Math.abs(c - pc) < w) return [236, 212, 150]
  if (y > hB) return ((r + (c >> 2)) % 3 === 0) ? [150, 168, 160] : [170, 182, 168]
  if (y > hC) return pick([[150, 176, 100], [182, 192, 104], [134, 164, 96], [220, 192, 112]], Math.floor(c / 9 + Math.floor(y * 0.5) * 7) + v)
  return pick([[236, 208, 124], [208, 210, 112], [142, 172, 96], [246, 228, 180], [176, 186, 94]], Math.floor(c / 8 + Math.floor((y + 10) / 1.5) * 3) + v * 2)
}
const NV = [
  { t: [[16, 1.5, 1.1], [56, 2, 1.4], [100, 1.5, 1]], w: [[30, 82]], f: null, b: [124], fl: [240, 160, 176] },
  { t: [[30, 2.2, 1.5]], w: [], f: [50, 130], b: [10, 100], fl: [250, 200, 120] },
  { t: [[12, 1.3, 1], [44, 1.8, 1.2], [78, 1.4, 1], [112, 2, 1.3]], w: [[90, 136]], f: null, b: [], fl: [236, 140, 120] },
  { t: [], w: [[10, 60]], f: [70, 128], b: [30, 66, 100], fl: [226, 170, 200] },
]
const nearFn = (c, r, y, v) => {
  const V = NV[v], e = Math.sin(Math.PI * c / 140), p = (n, o) => e * Math.sin(TAU * n * c / 140 + o + v * 1.3)
  const g = -1 + 0.4 * p(3, 1) + 0.2 * p(8, 0), h = hash(c + v * 211, r)
  if (y < g) {
    if (h > 0.94) return V.fl
    if (h > 0.9) return [250, 240, 214]
    return y < g - 1.2 ? [128, 156, 84] : ((r + c) % 5 ? [150, 178, 88] : [172, 190, 96])
  }
  for (const [a, b] of V.w) if (c >= a && c <= b && y < g + 0.85 + 0.3 * hash(c >> 1, v)) { const k = 110 + hash(c >> 1, r + v) * 70 | 0; return [k + 10, k, k - 14] }
  if (V.f && c >= V.f[0] && c <= V.f[1]) { if (c % 6 < 1 && y < g + 0.9) return [196, 152, 108]; if (Math.abs(y - (g + 0.35)) < 0.17 || Math.abs(y - (g + 0.7)) < 0.17) return [206, 166, 122] }
  for (const bc of V.b) { const dx = (c + 0.5 - bc) * 0.33, dy = y - (g + 0.15); if (Math.hypot(dx, dy * 1.3) < 0.8) return hash(c, r) > 0.82 ? V.fl : [132, 168, 92] }
  for (const [tc, ht, rad] of V.t) {
    const dx = (c + 0.5 - tc) * 0.33, cy = g + ht + rad * 0.6, dy = y - cy
    if (Math.abs(dx) < 0.36 && y < cy && y > g) return [140, 98, 66]
    const d = Math.hypot(dx, dy)
    if (d < rad) { const l = (-dx * 0.6 + dy * 0.8) / rad; return d > rad * 0.82 ? [96, 128, 70] : (l > 0.35 || h > 0.9) ? [170, 190, 96] : [118, 156, 80] }
  }
  return null
}

// ------------------------------------------------------------------ une forme plate aux coins arrondis (les taches de soleil)
function roundQuad(pts, r) {
  const s = new THREE.Shape(), n = pts.length
  for (let i = 0; i < n; i++) {
    const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n]
    const d1 = Math.hypot(a[0] - b[0], a[1] - b[1]), d2 = Math.hypot(c[0] - b[0], c[1] - b[1]), rr = Math.min(r, d1 * 0.4, d2 * 0.4)
    const sx = b[0] + (a[0] - b[0]) / d1 * rr, sy = b[1] + (a[1] - b[1]) / d1 * rr, ex = b[0] + (c[0] - b[0]) / d2 * rr, ey = b[1] + (c[1] - b[1]) / d2 * rr
    i ? s.lineTo(sx, sy) : s.moveTo(sx, sy); s.quadraticCurveTo(b[0], b[1], ex, ey)
  }
  s.closePath()
  return new THREE.ShapeGeometry(s, 6)
}

// des affiches dessinées dans l'esprit de la couverture : bandeau vert d'eau, titre en lettres d'époque, une illustration au crochet
function posterTex(kind) {
  const W = 483, H = 670, cv = document.createElement('canvas'); cv.width = W; cv.height = H
  const g = cv.getContext('2d')
  g.fillStyle = '#f0e6cb'; g.fillRect(0, 0, W, H)
  g.fillStyle = '#b8c99c'; g.fillRect(8, 8, W - 16, 112)
  g.strokeStyle = '#7f9264'; g.lineWidth = 3; g.strokeRect(8, 8, W - 16, 112)
  g.textAlign = 'center'; g.textBaseline = 'middle'
  const T = [['Le Crochet', 'pour tous'], ['Mailles', '& Pelotes']][kind]
  g.fillStyle = '#5b3a2a'; g.font = 'bold 50px Georgia, "Times New Roman", serif'; g.fillText(T[0], W / 2, 48)
  g.fillStyle = '#b5452f'; g.font = 'italic bold 40px Georgia, "Times New Roman", serif'; g.fillText(T[1], W / 2, 94)
  g.save(); g.beginPath(); g.rect(24, 140, W - 48, H - 164); g.clip()
  g.fillStyle = kind ? '#dfe6d2' : '#d9e3ea'; g.fillRect(24, 140, W - 48, H - 164)
  if (kind === 0) { // un plaid de granny squares, 3 × 4
    const s = 130, x0 = (W - 3 * s) / 2, y0 = 170
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { const i = r * 3 + c, pal = GRANNY_PALETTES[i % GRANNY_PALETTES.length]; g.save(); g.translate(x0 + c * s, y0 + r * s); granny(g, 0, 0, s, pal, seeded(i + 5)); g.restore() }
  } else { // un grand carré, et des pelotes dans un panier
    const s = 300; g.save(); g.translate((W - s) / 2, 170); granny(g, 0, 0, s, GRANNY_PALETTES[1 % GRANNY_PALETTES.length], seeded(21)); g.restore()
    const cols = ['#e58f8f', '#f1c977', '#9fc79a', '#9fb0e0', '#c9a6d8']
    cols.forEach((c, i) => { const x = 90 + i * 76, y = 560 + (i % 2) * 14; g.fillStyle = c; g.beginPath(); g.arc(x, y, 34, 0, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, 22, 0.3, 2.6); g.stroke() })
  }
  g.restore()
  g.strokeStyle = '#7f9264'; g.lineWidth = 3; g.strokeRect(24, 140, W - 48, H - 164)
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
  return t
}

export function buildRame({ P, S }) {
  const g = new THREE.Group()
  const wallZ = P.z + (BENCH.back - 0.16) * S // la paroi, juste derrière le dossier
  const x0 = -45, x1 = 60 // la paroi se prolonge loin des deux côtés (le wagon continue)
  const SILL = 0.92 * M + 0.9, WTOP = 1.95 * M + 0.9, WALLTOP = 2.05 * M + 0.9, CEIL = 2.45 * M + 0.9
  const BAY = 2.2 * M, WIN0 = 0.2 * M // une travée : une fenêtre, et un trumeau de WIN0 de chaque côté
  const add = (geo, col, x, y, z, ry = 0) => { const m = new THREE.Mesh(geo, flat(col)); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m }
  const rect = (xa, xb, ya, yb, z, col) => { if (xb - xa > 1e-3 && yb - ya > 1e-3) add(new THREE.PlaneGeometry(xb - xa, yb - ya), col, (xa + xb) / 2, (ya + yb) / 2, z) }

  // la paroi : sous les fenêtres, au-dessus, et les trumeaux ; un cadre plus clair autour de chaque vitre, un rebord
  rect(x0, x1, 0, SILL, wallZ, C.wall); rect(x0, x1, WTOP, WALLTOP, wallZ, C.wall)
  const wins = []
  for (let xa = x0; xa < x1; xa += BAY) {
    const a = xa + WIN0, b = xa + BAY - WIN0
    rect(xa, a, SILL, WTOP, wallZ, C.wall); rect(b, Math.min(x1, xa + BAY), SILL, WTOP, wallZ, C.wall)
    // le cadre
    const f = 0.12 * M, z = wallZ + 0.02
    rect(a, b, SILL, SILL + f, z, C.frame); rect(a, b, WTOP - f, WTOP, z, C.frame); rect(a, a + f, SILL, WTOP, z, C.frame); rect(b - f, b, SILL, WTOP, z, C.frame)
    wins.push([a + f, b - f])
  }
  const sill = add(new THREE.BoxGeometry(x1 - x0, 0.15, 0.3), C.sill, (x0 + x1) / 2, SILL + 0.075, wallZ + 0.15)
  // le chanfrein entre la paroi et le plafond, puis le plafond (visibles seulement d'en dessous : vus d'en haut, ils disparaissent)
  const chamfer = add(new THREE.PlaneGeometry(x1 - x0, Math.hypot(CEIL - WALLTOP, 0.4 * M)), C.chamfer, (x0 + x1) / 2, (WALLTOP + CEIL) / 2, wallZ + 0.2 * M)
  chamfer.rotation.x = Math.atan2(0.4 * M, CEIL - WALLTOP)
  const ceil = add(new THREE.PlaneGeometry(x1 - x0, 30), C.ceil, (x0 + x1) / 2, CEIL, wallZ + 0.4 * M + 15); ceil.rotation.x = Math.PI / 2

  // dehors : deux plans de paysage au crochet, parallèles au train (le lointain, puis le proche)
  const far = strip(4, 100, 75, 8, 1.2, 60, farFn), near = strip(4, 140, 40, 8, 0.33, 8, nearFn)
  // (opaques, découpés par alphaTest : le sol transparent de la scène se dessine bien par-dessus)
  // base : la hauteur du sol du paysage, calée pour que collines, champs et prairie se voient à travers les vitres
  const plane = (L, D, base) => {
    const w = 260, h = L.h * LM, m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: L.tex, alphaTest: 0.5 }))
    L.tex.repeat.set(w / (L.w * LM), 1)
    m.position.set(0, base + L.top * LM - h / 2, wallZ - D); g.add(m)
    return m
  }
  plane(far, 62, SILL + 3.2); plane(near, 14, SILL + 2.2)
  // un fond de ciel derrière tout (au cas où)
  add(new THREE.PlaneGeometry(400, 200), '#f1ddc4', 0, 60, wallZ - 66)

  // au mur : des affiches (comme la couverture d'un vieux manuel de tricot et de crochet), une par trumeau
  const PW = 1.15, PH = PW * 670 / 483 // le format de la couverture
  const POSTERS = [
    () => { const t = new THREE.TextureLoader().load(fleisherUrl); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t },
    () => posterTex(0), () => posterTex(1),
  ]
  const posterMats = POSTERS.map((f) => new THREE.MeshBasicMaterial({ map: f() }))
  const posterGeo = new THREE.PlaneGeometry(PW, PH)
  for (let xa = x0 + BAY, n = 0; xa < 40; xa += BAY, n++) {
    const py = (SILL + WTOP) / 2
    rect(xa - PW / 2 - 0.07, xa + PW / 2 + 0.07, py - PH / 2 - 0.07, py + PH / 2 + 0.07, wallZ + 0.01, C.frame)
    const poster = new THREE.Mesh(posterGeo, posterMats[n % posterMats.length])
    poster.position.set(xa, py, wallZ + 0.02); g.add(poster)
  }

  // le rail du plafond, au-dessus de l'allée, et ses poignées (sangle + poignée) qui se balancent un peu
  const top = new THREE.Group(); g.add(top)
  const railZ = P.z + 1.6 * S, railY = CEIL - 0.3 * M
  const railM = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.13, 0.13), flat(C.rail)); railM.position.set((x0 + x1) / 2, railY, railZ); top.add(railM)
  const straps = []
  for (let x = x0 + 1.5; x < 30; x += 0.55 * M) {
    const s = new THREE.Group(); s.position.set(x, railY, railZ); top.add(s)
    for (const d of [-1, 1]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.42 * M, 0.025), flat(C.strap)); st.position.set(d * 0.1 * M, -0.21 * M, 0); st.rotation.z = -d * 0.14; s.add(st) }
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.23 * M, 0.035 * M, 0.044 * M), flat(C.handle)); h.position.y = -0.43 * M; s.add(h)
    straps.push(s)
  }

  // le défilement : le paysage glisse (le proche plus vite à l'écran, par la perspective), au rythme du train
  let ext = 0
  function update(t, dt, speed, camera) {
    ext += 4 * dt * speed // (en mètres du paysage)
    far.tex.offset.x = (ext / far.w) % 1; near.tex.offset.x = (ext / near.w) % 1
    straps.forEach((s, i) => { s.rotation.x = Math.sin(t * 1.4 + i * 1.7) * 0.06 * (0.3 + 0.7 * speed) })
    // vu d'en haut (les objets au sol), le rail et les poignées passeraient devant : on ne les montre que d'en dessous
    if (camera) top.visible = camera.position.y < railY - 0.5
  }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false } })
  return { group: g, update, wallZ }
}