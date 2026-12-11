// draw.js — petits dessins au canvas : granny squares, mailles, fil enroulé, symboles de patrons.
import * as THREE from 'three'

export const TAU = Math.PI * 2

// la palette chaude de l'ancien webdoc (bordeaux, rouille, moutarde, olive, prune, crème) : la déco l'a dès le départ,
// les objets du sac la prennent au fil de la lecture. (Les noms d'avant sont gardés, les teintes ont changé.)
export const PAL = {
  bordeaux: '#6e1f2e', rouille: '#b5532a', marron: '#5a3420', orange: '#c9702e', moutarde: '#e0b52f', prune: '#4a1a2a',
  creme: '#f3e6d8', olive: '#5b6a30', rose: '#d98a86', jaune: '#f2d36b', caramel: '#c9a27b',
}
export const PASTEL = {
  rose: PAL.rose, peche: '#e8a26b', miel: PAL.moutarde, menthe: '#8f9a58', ciel: PAL.rouille, lilas: '#8c3b4f',
  creme: PAL.creme, ecru: '#ece0cb', corail: PAL.orange, sauge: PAL.olive, lavande: PAL.bordeaux, encre: '#231b1d',
}
// des couleurs douces : les patchs de la banquette ; les barres du train sont noires
export const SOFT = { sauge: '#bfcfa6', ciel: '#bfd5e8', rose: '#f3c9c3', beurre: '#f5e3a4', lilas: '#d4c8e8', peche: '#f7cba6', creme: '#fbf5ea', menthe: '#c4e3d3', vieuxRose: '#d99a95', brun: '#9a7a66' }
export const POLE_COLS = ['#cdb79c', '#cdb79c'] // les barres du train : un beige chaud, uni
export const GRANNY_PALETTES = [
  [PAL.bordeaux, PAL.rouille, PAL.orange, PAL.moutarde],
  [PAL.prune, PAL.marron, PAL.rouille, PAL.moutarde],
  [PAL.olive, PAL.creme, PAL.rose, PAL.moutarde],
  [PAL.prune, PAL.rose, PAL.creme, PAL.orange],
  [PAL.marron, PAL.orange, PAL.moutarde, PAL.creme],
]

export function seeded(seed) {
  let a = seed
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export const hexA = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})` }

export function canvasTex(w, h, draw, { data = false } = {}) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = data ? THREE.NoColorSpace : THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}
export const repeat = (t, x, y) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t }

export function rr(g, x, y, w, h, r) {
  g.beginPath()
  g.moveTo(x + r, y)
  g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r)
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r)
  g.closePath()
}
// tache douce : la brique de base des reliefs de mailles
export function blob(g, x, y, rx, ry, ang, c0, c1) {
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(1, ry / rx)
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx)
  gr.addColorStop(0, c0); gr.addColorStop(1, c1)
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, TAU); g.fill(); g.restore()
}

// des mailles serrées vues de près (deux jambes en V) : relief clair par-dessus un dessin
export function stitches(g, w, h, { cols = 8, rows = 8, a = 0.28, dark = 0.18 } = {}) {
  const cw = w / cols, ch = h / rows
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = (c + 0.5) * cw, y = (r + 0.5) * ch
    for (const s of [-1, 1]) {
      const lx = x + s * cw * 0.22, ang = s * 0.48
      blob(g, lx + cw * 0.03, y + ch * 0.1, cw * 0.27, ch * 0.5, ang, `rgba(40,20,20,${dark})`, 'rgba(40,20,20,0)')
      blob(g, lx - cw * 0.04, y - ch * 0.08, cw * 0.16, ch * 0.34, ang, `rgba(255,255,255,${a})`, 'rgba(255,255,255,0)')
    }
  }
}

// carte de relief des mailles (pour bumpMap)
export function stitchBump(cols = 8, rows = 8) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#303030'; g.fillRect(0, 0, w, h)
    const cw = w / cols, ch = h / rows
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      for (const s of [-1, 1]) blob(g, (c + 0.5) * cw + s * cw * 0.22, (r + 0.5) * ch, cw * 0.25, ch * 0.52, s * 0.48, '#ffffff', 'rgba(255,255,255,0)')
    }
  }, { data: true })
}

// un granny square : 5 tours de couleurs + un soleil au centre
export function granny(g, x, y, s, cols, rnd = Math.random) {
  for (let i = 0; i < 5; i++) {
    const ins = i * s * 0.062, w = s - 2 * ins
    g.fillStyle = cols[Math.min(2, Math.floor(i / 1.7))]
    rr(g, x + ins, y + ins, w, w, s * 0.035); g.fill()
    g.strokeStyle = 'rgba(40,20,20,.3)'; g.lineWidth = Math.max(1, s * 0.011); g.lineCap = 'round'
    const len = w - s * 0.024, n = Math.max(4, Math.floor(len / (s * 0.04))), L = s * 0.04
    g.beginPath()
    for (let side = 0; side < 4; side++) for (let k = 0; k < n; k++) {
      const u = ((k + 0.5) / n) * len + s * 0.012 + (rnd() - 0.5) * 1.2
      let px, py, nx, ny
      if (side === 0) { px = x + ins + u; py = y + ins; nx = 0; ny = 1 }
      else if (side === 1) { px = x + ins + w; py = y + ins + u; nx = -1; ny = 0 }
      else if (side === 2) { px = x + ins + w - u; py = y + ins + w; nx = 0; ny = -1 }
      else { px = x + ins; py = y + ins + w - u; nx = 1; ny = 0 }
      g.moveTo(px, py); g.lineTo(px + nx * L, py + ny * L)
    }
    g.stroke()
  }
  const cx = x + s / 2, cy = y + s / 2, R = s * 0.22
  g.fillStyle = cols[0]; g.beginPath(); g.arc(cx, cy, R * 1.05, 0, TAU); g.fill()
  g.fillStyle = cols[3]
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU
    g.beginPath(); g.ellipse(cx + Math.cos(a) * R * 0.68, cy + Math.sin(a) * R * 0.68, R * 0.34, R * 0.16, a, 0, TAU); g.fill()
  }
  g.beginPath(); g.arc(cx, cy, R * 0.55, 0, TAU); g.fill()
  g.fillStyle = cols[1]; g.beginPath(); g.arc(cx, cy, R * 0.22, 0, TAU); g.fill()
}

export function grannyTex(pal, seed = 1, size = 256) {
  return canvasTex(size, size, (g, w) => { g.fillStyle = pal[0]; g.fillRect(0, 0, w, w); granny(g, 0, 0, w, pal, seeded(seed)); stitches(g, w, w, { cols: 13, rows: 13, a: 0.22, dark: 0.12 }) })
}

// les couleurs du tote bag (d'après la photo : sac marron, fleurs crème et caramel)
export const TOTE = { brun: '#6e4a32', fonce: '#4b3123', caramel: '#b9814f', sable: '#dcc39a', creme: '#f3e8d2', olive: '#8f8b52', rouille: '#a65a35' }
export const TOTE_SQUARES = [
  { out: TOTE.brun, ring: TOTE.sable, back: TOTE.brun, petal: TOTE.creme, center: TOTE.caramel },
  { out: TOTE.brun, ring: TOTE.caramel, back: TOTE.creme, petal: TOTE.rouille, center: TOTE.fonce },
  { out: TOTE.brun, ring: TOTE.olive, back: TOTE.sable, petal: TOTE.creme, center: TOTE.rouille },
  { out: TOTE.brun, ring: TOTE.creme, back: TOTE.fonce, petal: TOTE.caramel, center: TOTE.creme },
]
// un granny square à fleur : une fleur à 8 pétales, un tour qui la rend carrée (en groupes de 3 brides), une bordure
export function flowerGranny(g, x, y, s, p, rnd = Math.random) {
  const cx = x + s / 2, cy = y + s / 2
  g.fillStyle = p.out; g.fillRect(x, y, s, s)
  g.fillStyle = p.ring; rr(g, x + s * 0.07, y + s * 0.07, s * 0.86, s * 0.86, s * 0.05); g.fill()
  // les groupes de brides du tour carré
  g.strokeStyle = 'rgba(40,20,10,.28)'; g.lineWidth = Math.max(1, s * 0.012); g.lineCap = 'round'
  g.beginPath()
  for (let side = 0; side < 4; side++) for (let k = 0; k < 4; k++) for (let b = 0; b < 3; b++) {
    const u = s * (0.17 + k * 0.22 + (b - 1) * 0.045) + (rnd() - 0.5) * 1.5
    const a0 = s * 0.09, a1 = s * 0.19
    const pts = [[x + u, y + a0, x + u, y + a1], [x + s - a0, y + u, x + s - a1, y + u], [x + s - u, y + s - a0, x + s - u, y + s - a1], [x + a0, y + s - u, x + a1, y + s - u]][side]
    g.moveTo(pts[0], pts[1]); g.lineTo(pts[2], pts[3])
  }
  g.stroke()
  g.fillStyle = p.back; g.beginPath(); g.arc(cx, cy, s * 0.33, 0, TAU); g.fill()
  g.strokeStyle = 'rgba(40,20,10,.22)'; g.beginPath(); g.arc(cx, cy, s * 0.33, 0, TAU); g.stroke()
  // les pétales, gonflés (des « puff stitches »)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.2, px = cx + Math.cos(a) * s * 0.18, py = cy + Math.sin(a) * s * 0.18
    g.save(); g.translate(px, py); g.rotate(a)
    g.fillStyle = p.petal; g.beginPath(); g.ellipse(0, 0, s * 0.13, s * 0.075, 0, 0, TAU); g.fill()
    g.strokeStyle = 'rgba(40,20,10,.32)'; g.lineWidth = Math.max(1, s * 0.01); g.stroke()
    g.strokeStyle = 'rgba(40,20,10,.16)'; g.beginPath(); g.moveTo(-s * 0.09, 0); g.lineTo(s * 0.09, 0); g.stroke()
    g.restore()
  }
  g.fillStyle = p.center; g.beginPath(); g.arc(cx, cy, s * 0.085, 0, TAU); g.fill()
  g.fillStyle = 'rgba(40,20,10,.25)'
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; g.beginPath(); g.arc(cx + Math.cos(a) * s * 0.045, cy + Math.sin(a) * s * 0.045, s * 0.012, 0, TAU); g.fill() }
}
export function flowerGrannyTex(p, seed = 1, size = 256) {
  return canvasTex(size, size, (g, w) => { flowerGranny(g, 0, 0, w, p, seeded(seed)); stitches(g, w, w, { cols: 12, rows: 12, a: 0.18, dark: 0.12 }) })
}

// fil enroulé : brins parallèles, un sur trois dans la couleur secondaire
export function yarnTex(colA, colB) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = colA; g.fillRect(0, 0, w, h)
    g.lineCap = 'round'
    for (let i = -12; i < 40; i++) {
      const x0 = i * 10
      g.strokeStyle = i % 3 === 0 ? colB : colA; g.lineWidth = 8
      g.beginPath(); g.moveTo(x0, 0); g.lineTo(x0 + 120, h); g.stroke()
      g.strokeStyle = 'rgba(60,30,30,.22)'; g.lineWidth = 1.5
      g.beginPath(); g.moveTo(x0 + 3.5, 0); g.lineTo(x0 + 123.5, h); g.stroke()
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2
      g.beginPath(); g.moveTo(x0 - 1.5, 0); g.lineTo(x0 + 118.5, h); g.stroke()
    }
  })
}

// une pelote d'une seule couleur : des paquets de brins enroulés dans tous les sens, dessinés ton sur ton
// (un trait un peu plus foncé, un reflet clair), sans rayures de couleur. Raccord à gauche et à droite.
export function woolTex(col, seed = 3, size = 512) {
  return canvasTex(size, size, (g, w, h) => {
    const rnd = seeded(seed)
    g.fillStyle = col; g.fillRect(0, 0, w, h)
    g.lineCap = 'round'
    for (let k = 0; k < 9; k++) {
      const a = rnd() * Math.PI, cx = rnd() * w, cy = h * (0.15 + rnd() * 0.7), band = 50 + rnd() * 60
      const dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx
      for (let s = -band / 2; s < band / 2; s += 6) {
        for (const ox of [-w, 0, w]) {
          const x = cx + nx * s + ox, y = cy + ny * s, L = w * 0.9
          g.strokeStyle = col; g.lineWidth = 5.5
          g.beginPath(); g.moveTo(x - dx * L, y - dy * L); g.lineTo(x + dx * L, y + dy * L); g.stroke()
          g.strokeStyle = 'rgba(120,90,60,.2)'; g.lineWidth = 1.3
          g.beginPath(); g.moveTo(x - dx * L + nx * 2.6, y - dy * L + ny * 2.6); g.lineTo(x + dx * L + nx * 2.6, y + dy * L + ny * 2.6); g.stroke()
          g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 1.2
          g.beginPath(); g.moveTo(x - dx * L - nx * 1.5, y - dy * L - ny * 1.5); g.lineTo(x + dx * L - nx * 1.5, y + dy * L - ny * 1.5); g.stroke()
        }
      }
    }
  })
}

// symboles de diagramme : maille serrée (×), bride (T barré), maille en l'air (ovale)…
export function chartSymbol(g, kind, x, y, s) {
  g.save(); g.translate(x, y); g.lineCap = 'round'
  g.beginPath()
  if (kind === 'ms') { g.moveTo(-s, -s); g.lineTo(s, s); g.moveTo(s, -s); g.lineTo(-s, s) }
  else if (kind === 'ml') { g.ellipse(0, 0, s * 1.1, s * 0.55, 0, 0, TAU) }
  else if (kind === 'b') { g.moveTo(0, -s * 1.4); g.lineTo(0, s * 1.4); g.moveTo(-s * 0.8, -s * 1.4); g.lineTo(s * 0.8, -s * 1.4); g.moveTo(-s * 0.45, -s * 0.1); g.lineTo(s * 0.45, s * 0.35) }
  else if (kind === 'db') { g.moveTo(0, -s * 1.2); g.lineTo(0, s * 1.2); g.moveTo(-s * 0.8, -s * 1.2); g.lineTo(s * 0.8, -s * 1.2) }
  else if (kind === 'mc') { g.arc(0, 0, s * 0.45, 0, TAU) }
  g.stroke(); g.restore()
}

// ------------------------------------------------------------------ les granny squares « funky » (patchs de la banquette)
// un carré : une bordure de mailles, un fond, et un motif simple (fleur, pomme, abeille, escargot, poisson, cœur…),
// tout en couleurs douces, d'après sa planche de granny squares
const softLine = 'rgba(70,40,40,.38)'
const MOTIFS = {
  fleur(g, c, s) { g.fillStyle = '#fffdf8'; for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; g.beginPath(); g.ellipse(c + Math.cos(a) * s * 0.17, c + Math.sin(a) * s * 0.17, s * 0.12, s * 0.055, a, 0, TAU); g.fill(); g.strokeStyle = softLine; g.lineWidth = s * 0.012; g.stroke() } g.fillStyle = SOFT.beurre; g.beginPath(); g.arc(c, c, s * 0.08, 0, TAU); g.fill(); g.stroke() },
  pomme(g, c, s) { g.fillStyle = SOFT.vieuxRose; g.beginPath(); g.arc(c - s * 0.08, c + s * 0.03, s * 0.17, 0, TAU); g.arc(c + s * 0.08, c + s * 0.03, s * 0.17, 0, TAU); g.fill(); g.fillStyle = '#fffaf0'; g.beginPath(); g.ellipse(c, c + s * 0.04, s * 0.13, s * 0.12, 0, 0, TAU); g.fill(); g.fillStyle = '#6b5040'; for (const k of [-1, 1]) { g.beginPath(); g.ellipse(c + k * s * 0.04, c + s * 0.04, s * 0.015, s * 0.028, 0, 0, TAU); g.fill() } g.fillRect(c - s * 0.012, c - s * 0.22, s * 0.024, s * 0.08); g.fillStyle = '#9db67e'; g.beginPath(); g.ellipse(c + s * 0.07, c - s * 0.19, s * 0.06, s * 0.03, -0.5, 0, TAU); g.fill() },
  abeille(g, c, s) { g.fillStyle = '#ffffff'; for (const k of [-1, 1]) { g.beginPath(); g.ellipse(c + k * s * 0.09, c - s * 0.12, s * 0.08, s * 0.06, k * 0.5, 0, TAU); g.fill(); g.strokeStyle = softLine; g.lineWidth = s * 0.012; g.stroke() } g.save(); g.beginPath(); g.ellipse(c, c + s * 0.02, s * 0.14, s * 0.18, 0, 0, TAU); g.clip(); g.fillStyle = SOFT.beurre; g.fillRect(0, 0, c * 2, c * 2); g.fillStyle = '#8a6f5c'; for (let i = -1; i <= 1; i++) g.fillRect(c - s * 0.2, c + i * s * 0.09 - s * 0.02, s * 0.4, s * 0.045); g.restore() },
  escargot(g, c, s) { g.fillStyle = SOFT.beurre; g.beginPath(); g.ellipse(c + s * 0.02, c + s * 0.14, s * 0.24, s * 0.05, 0, 0, TAU); g.fill(); g.fillStyle = SOFT.peche; g.beginPath(); g.arc(c - s * 0.02, c, s * 0.15, 0, TAU); g.fill(); g.strokeStyle = SOFT.brun; g.lineWidth = s * 0.035; g.beginPath(); for (let t = 0; t < 14; t += 0.2) { const r = s * 0.012 * t, x = c - s * 0.02 + Math.cos(t * 0.9) * r, y = c + Math.sin(t * 0.9) * r; t ? g.lineTo(x, y) : g.moveTo(x, y) } g.stroke(); g.strokeStyle = softLine; g.lineWidth = s * 0.012; for (const k of [0, 1]) { g.beginPath(); g.moveTo(c + s * 0.2, c + s * 0.1); g.lineTo(c + s * (0.23 + k * 0.06), c - s * 0.05); g.stroke() } },
  poisson(g, c, s) { g.fillStyle = SOFT.ciel; g.beginPath(); g.ellipse(c - s * 0.03, c, s * 0.18, s * 0.11, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(c + s * 0.12, c); g.lineTo(c + s * 0.26, c - s * 0.1); g.lineTo(c + s * 0.26, c + s * 0.1); g.closePath(); g.fill(); g.fillStyle = '#5f7f9e'; g.beginPath(); g.arc(c - s * 0.12, c - s * 0.02, s * 0.022, 0, TAU); g.fill(); g.strokeStyle = '#8fb0cc'; g.lineWidth = s * 0.014; for (const k of [-0.03, 0.04]) { g.beginPath(); g.arc(c + k * s, c, s * 0.07, -1, 1); g.stroke() } },
  coeur(g, c, s) { g.fillStyle = SOFT.vieuxRose; g.beginPath(); g.moveTo(c, c + s * 0.17); g.bezierCurveTo(c - s * 0.3, c - s * 0.02, c - s * 0.12, c - s * 0.24, c, c - s * 0.08); g.bezierCurveTo(c + s * 0.12, c - s * 0.24, c + s * 0.3, c - s * 0.02, c, c + s * 0.17); g.fill() },
  champignon(g, c, s) { g.fillStyle = '#fffaf0'; rr(g, c - s * 0.05, c - s * 0.02, s * 0.1, s * 0.18, s * 0.03); g.fill(); g.fillStyle = SOFT.vieuxRose; g.beginPath(); g.ellipse(c, c - s * 0.02, s * 0.2, s * 0.13, 0, Math.PI, 0); g.fill(); g.fillStyle = '#fffaf0'; for (const [dx, dy] of [[-0.09, -0.07], [0.04, -0.1], [0.11, -0.04]]) { g.beginPath(); g.arc(c + dx * s, c + dy * s, s * 0.025, 0, TAU); g.fill() } },
}
function funkySquare(g, x, y, s, bg, border, motif, rnd) {
  g.fillStyle = border; rr(g, x + s * 0.02, y + s * 0.02, s * 0.96, s * 0.96, s * 0.08); g.fill()
  g.fillStyle = bg; rr(g, x + s * 0.11, y + s * 0.11, s * 0.78, s * 0.78, s * 0.05); g.fill()
  // les brides du tour (groupes de trois)
  g.strokeStyle = 'rgba(70,40,40,.2)'; g.lineWidth = Math.max(1, s * 0.012); g.beginPath()
  for (let side = 0; side < 4; side++) for (let k = 0; k < 12; k++) {
    const u = s * (0.1 + (k + 0.5) * 0.067) + (rnd() - 0.5) * 1.2, a0 = s * 0.035, a1 = s * 0.1
    const pts = [[x + u, y + a0, x + u, y + a1], [x + s - a0, y + u, x + s - a1, y + u], [x + s - u, y + s - a0, x + s - u, y + s - a1], [x + a0, y + s - u, x + a1, y + s - u]][side]
    g.moveTo(pts[0], pts[1]); g.lineTo(pts[2], pts[3])
  }
  g.stroke()
  g.save(); g.translate(x, y); MOTIFS[motif](g, s / 2, s); g.restore()
}
// une bande de patchs (cols x rows carrés), qui se répète en largeur
export function patchworkTex(cols = 8, rows = 2, seed = 1, px = 128) {
  const names = Object.keys(MOTIFS)
  const pairs = [[SOFT.creme, SOFT.sauge], [SOFT.ciel, SOFT.creme], [SOFT.creme, SOFT.rose], [SOFT.sauge, SOFT.beurre], [SOFT.creme, SOFT.lilas], [SOFT.peche, SOFT.creme], [SOFT.menthe, SOFT.creme], [SOFT.beurre, SOFT.ciel]]
  return canvasTex(cols * px, rows * px, (g) => {
    const rnd = seeded(seed)
    g.fillStyle = SOFT.creme; g.fillRect(0, 0, cols * px, rows * px)
    g.lineJoin = 'round'; g.lineCap = 'round'
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = (c * 3 + r * 5 + seed) % pairs.length, m = names[(c * 2 + r * 3 + seed) % names.length]
      funkySquare(g, c * px, r * px, px, pairs[i][0], pairs[i][1], m, rnd)
    }
    stitches(g, cols * px, rows * px, { cols: cols * 9, rows: rows * 9, a: 0.2, dark: 0.08 })
  })
}
