// clothes.js — les vêtements des bonshommes bâtons (la personne qui crochète et les passagers).
// Le squelette reste un trait d'encre (on voit encore les mains, les chevilles, le cou) ; par-dessus, des vêtements
// en volume doux, cerclés d'encre (une coque noire un peu plus grande, vue de dos) : un pull crocheté, un pantalon,
// des chaussures, parfois des mitaines. Les motifs viennent de ses références : le pull pomme (rayures rouge et
// moutarde), le pull en granny squares soleil et lune, le gilet pêche à carreaux et à fleurs, un gilet sans manches
// en granny squares. Les bonnets et écharpes restent des images à plat (decor.js).
import * as THREE from 'three'
import { TAU, canvasTex, repeat, rr, seeded, granny, stitches } from './draw.js'

export const INK = '#6d6058' // le trait des bonshommes (plus d'encre noire : style clay)

const V = (x, y, z) => new THREE.Vector3(x, y, z)
const UP = V(0, 1, 0)
// le contour d'un vêtement : une teinte plus foncée de sa couleur (ton sur ton), pas de noir
const hulls = new Map(), tc = new THREE.Color()
export const hull = (col = INK, k = 0.66) => { const key = col + k; if (!hulls.has(key)) hulls.set(key, new THREE.MeshBasicMaterial({ color: tc.set(col).multiplyScalar(k).clone(), side: THREE.BackSide })); return hulls.get(key) }
const HULL = hull(INK, 1)
const GEO = { tube: new THREE.CylinderGeometry(1, 1, 1, 20, 1, true).translate(0, 0.5, 0), ball: new THREE.SphereGeometry(1, 20, 14) }

// ------------------------------------------------------------------ un membre habillé (manche, jambe de pantalon…)
// un tube aux bouts arrondis, et sa coque d'encre (w = l'épaisseur du trait)
export function cloth(r, mat, w = 0.02, hm = HULL) {
  const m = new THREE.Group(), parts = []
  for (const [rad, mt] of [[r, mat], [r + w, hm]]) {
    const t = new THREE.Mesh(GEO.tube, mt), a = new THREE.Mesh(GEO.ball, mt), b = new THREE.Mesh(GEO.ball, mt)
    a.scale.setScalar(rad); b.scale.setScalar(rad); m.add(t, a, b); parts.push({ t, b, rad })
  }
  m.traverse((o) => { o.castShadow = false })
  m.userData.parts = parts
  return m
}
export function setCloth(m, a, b) {
  const d = b.clone().sub(a), L = Math.max(1e-4, d.length())
  m.position.copy(a); m.quaternion.setFromUnitVectors(UP, d.divideScalar(L))
  for (const p of m.userData.parts) { p.t.scale.set(p.rad, L, p.rad); p.b.position.y = L }
}

// ------------------------------------------------------------------ une manche, une jambe de pantalon : d'un seul tenant
// Un tube souple qui passe par l'épaule (ou la hanche), le coude (ou le genou) et le poignet (ou la cheville), en
// courbe douce : pas de coupure ni de rotule visible au coude ou au genou, comme un vrai vêtement. prof(t) donne
// son rayon le long du membre (manches bouffantes, resserrées au poignet ; pantalon large et droit).
// Le bout (poignet, ourlet) reste ouvert : on voit l'encre à l'intérieur, comme une ouverture.
const RINGS = 16, SEG = 18
const ss = THREE.MathUtils.smootherstep
// une manche : r0 à l'épaule, rm au plus large (en tm), puis le poignet côtelé (rc) sur la longueur cl
const sleeveProf = (r0, rm, tm, rc, cl) => (t) => (t < tm ? r0 + (rm - r0) * ss(t, 0, tm) : t < 1 - cl ? rm - (rm - rc) * ss(t, tm, 1 - cl) : rc)
export const PROF = {
  // la coupe des manches de chaque vêtement, d'après ses modèles
  apple: sleeveProf(0.092, 0.1, 0.45, 0.07, 0.16), // pull pomme : manche large et droite, poignet côtelé moutarde
  granny: sleeveProf(0.085, 0.155, 0.72, 0.064, 0.12), // pull granny : grosse manche ballon, resserrée au poignet
  peach: sleeveProf(0.095, 0.165, 0.68, 0.068, 0.13), // gilet pêche : manche ballon très ample
  vest: sleeveProf(0.068, 0.07, 0.5, 0.06, 0.06), // chemise : manche fine
  // la coupe des pantalons
  wide: (t) => 0.112 - 0.004 * t,
  straight: (t) => 0.092 - 0.008 * t,
  slim: (t) => 0.082 - 0.024 * t,
  flare: (t) => 0.078 + 0.038 * ss(t, 0.45, 1),
}
// la forme du haut de chaque vêtement : largeur (w), épaisseur (d), longueur sous la hanche (below, négatif = court), col ;
// under = ce qu'on porte dessous (le gilet pêche, court et ouvert, laisse voir un tee-shirt)
// la couleur principale de chaque haut (pour son contour)
const MAIN = { apple: '#d9a02a', granny: '#7189ad', peach: '#f29a5f', vest: '#b9a66a', tee: '#e9dcc6' }
export const SHAPES = {
  apple: { w: 0.28, d: 0.17, below: 0.17, collar: 'crew' },
  granny: { w: 0.32, d: 0.2, below: 0.24, collar: 'roll' },
  peach: { w: 0.34, d: 0.21, below: -0.14, collar: 'cardi', under: 'tee' },
  vest: { w: 0.24, d: 0.16, below: 0.12, collar: 'shirt' },
  tee: { w: 0.225, d: 0.15, below: 0.12, collar: 'tee' },
}
export function garment(prof, mat, w = 0.02, hm = HULL) {
  const g = new THREE.Group(), meshes = []
  for (const [add, mt] of [[0, mat], [w, hm]]) {
    const geo = new THREE.BufferGeometry(), n = (RINGS + 1) * (SEG + 1)
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
    geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
    const uv = []; for (let j = 0; j <= RINGS; j++) for (let i = 0; i <= SEG; i++) uv.push(i / SEG, j / RINGS)
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    const idx = []
    for (let j = 0; j < RINGS; j++) for (let i = 0; i < SEG; i++) { const a = j * (SEG + 1) + i, b = a + 1, c = a + SEG + 1, d = c + 1; idx.push(a, b, c, b, d, c) }
    geo.setIndex(idx)
    const m = new THREE.Mesh(geo, mt); m.frustumCulled = false; m.castShadow = false; g.add(m); meshes.push({ m, add })
  }
  g.userData = { prof, meshes }
  return g
}
const gP = V(0, 0, 0), gT = V(0, 0, 0), gN = V(0, 0, 0), gB = V(0, 0, 0), gC = V(0, 0, 0), gR = V(0, 0, 0)
export function setGarment(g, a, j, b, ref) {
  gC.copy(j).multiplyScalar(2).addScaledVector(a, -0.5).addScaledVector(b, -0.5) // la courbe passe par j au milieu
  const { prof, meshes } = g.userData
  gR.copy(ref)
  for (let k = 0; k <= RINGS; k++) {
    const t = k / RINGS, u = 1 - t
    gP.set(0, 0, 0).addScaledVector(a, u * u).addScaledVector(gC, 2 * u * t).addScaledVector(b, t * t)
    gT.copy(gC).sub(a).multiplyScalar(2 * u).addScaledVector(V(0, 0, 0).copy(b).sub(gC), 2 * t).normalize()
    gN.copy(gR).addScaledVector(gT, -gR.dot(gT))
    if (gN.lengthSq() < 1e-6) gN.set(0, 1, 0).addScaledVector(gT, -gT.y)
    gN.normalize(); gR.copy(gN) // (transport du repère d'un anneau au suivant : pas de torsion)
    gB.crossVectors(gT, gN)
    const r = prof(t)
    for (const { m, add } of meshes) {
      const pos = m.geometry.attributes.position, nor = m.geometry.attributes.normal
      for (let i = 0; i <= SEG; i++) {
        const th = (i / SEG) * TAU, c = Math.cos(th), s = Math.sin(th), q = k * (SEG + 1) + i
        const nx = gN.x * c + gB.x * s, ny = gN.y * c + gB.y * s, nz = gN.z * c + gB.z * s
        pos.setXYZ(q, gP.x + nx * (r + add), gP.y + ny * (r + add), gP.z + nz * (r + add)); nor.setXYZ(q, nx, ny, nz)
      }
    }
  }
  for (const { m } of meshes) { m.geometry.attributes.position.needsUpdate = true; m.geometry.attributes.normal.needsUpdate = true }
}

// ------------------------------------------------------------------ le buste (le pull)
// Un volume tourné, aplati d'avant en arrière, de la hanche (y = 0) au cou (y = len). L'avant (+z) est au milieu
// de la texture (u = 0,5) : c'est là qu'on dessine la pomme, les granny squares, l'ouverture du gilet.
// Le pull, de profil (rayon en unités de w, hauteur en unités du monde) : le bas côte resserré, le corps ample,
// des ÉPAULES carrées (un angle arrondi, puis le dessus presque plat jusqu'au col), puis le col :
//  - crew : un col rond côtelé, court ;  - roll : un col roulé, gonflé ;  - tee : une encolure de tee-shirt, basse ;
//  - shirt : un col de chemise, un peu relevé.
// La texture est posée selon la hauteur (v = 0 en bas, 1 en haut du col) : le haut du dessin (les côtes) tombe sur le col.
const COLLARS = { cardi: { r: 0.52, h: 0.045, roll: 0.05 }, crew: { r: 0.4, h: 0.075, roll: 0 }, roll: { r: 0.42, h: 0.13, roll: 0.07 }, tee: { r: 0.46, h: 0.03, roll: 0 }, shirt: { r: 0.42, h: 0.07, roll: 0.03 } }
export const SHOULDER_DROP = 0.1 // les épaules sont 0,1 sous le cou
function torsoGeo(len, w, d, collar = 'crew', below = 0.16) {
  const C = COLLARS[collar], top = len - SHOULDER_DROP, cy = 0.07, cr = 0.26
  const pts = [new THREE.Vector2(0.001, -below)]
  const S = top - cy
  for (let i = 0; i <= 20; i++) {
    const t = i / 20, y = -below + t * (S + below)
    pts.push(new THREE.Vector2((t < 0.08 ? 0.9 + 0.1 * THREE.MathUtils.smoothstep(t, 0.04, 0.08) : 1.0 + 0.03 * Math.sin(t * Math.PI * 0.8)) , y))
  }
  const R0 = pts[pts.length - 1].x
  for (let i = 1; i <= 6; i++) { const f = (i / 6) * Math.PI / 2; pts.push(new THREE.Vector2(R0 - cr * (1 - Math.cos(f)), S + cy * Math.sin(f))) }
  // le dessus des épaules, presque plat (une légère pente vers le col)
  const Rs = R0 - cr
  for (let i = 1; i <= 4; i++) { const t = i / 4; pts.push(new THREE.Vector2(Rs + (C.r - Rs) * t, top + 0.012 * t)) }
  // le col
  const y0 = top + 0.012
  pts.push(new THREE.Vector2(C.r + C.roll * 0.6, y0 + C.h * 0.3), new THREE.Vector2(C.r + C.roll, y0 + C.h * 0.65), new THREE.Vector2(C.r + C.roll * 0.4, y0 + C.h), new THREE.Vector2(C.r * 0.8, y0 + C.h), new THREE.Vector2(0.001, y0 + C.h - 0.05))
  const geo = new THREE.LatheGeometry(pts, 40, Math.PI, TAU)
  // v selon la hauteur
  const pos = geo.attributes.position, uv = geo.attributes.uv, y1 = y0 + C.h
  for (let i = 0; i < pos.count; i++) uv.setY(i, Math.min(1, (pos.getY(i) + below) / (y1 + below)))
  geo.scale(w, 1, d); geo.computeVertexNormals()
  return geo
}
function hullOf(geo, w) {
  const h = geo.clone(), p = h.attributes.position, n = h.attributes.normal
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * w, p.getY(i) + n.getY(i) * w, p.getZ(i) + n.getZ(i) * w)
  return h
}
export const TORSO_LEN = 1.16
export function torso(mat, shape, bw = 1, w = 0.02, hm = HULL) {
  const g = new THREE.Group(), geo = torsoGeo(TORSO_LEN, shape.w * bw, shape.d * bw, shape.collar, shape.below)
  g.add(new THREE.Mesh(geo, mat), new THREE.Mesh(hullOf(geo, w), hm))
  g.traverse((o) => { o.castShadow = false })
  return g
}
// pose le buste de la hanche au cou, l'avant tourné vers fwd
const bx = V(0, 0, 0), by = V(0, 0, 0), bz = V(0, 0, 0), basis = new THREE.Matrix4()
export function setTorso(g, hip, neck, fwd = V(0, 0, 1)) {
  by.copy(neck).sub(hip).normalize()
  bz.copy(fwd).addScaledVector(by, -fwd.dot(by)).normalize()
  bx.crossVectors(by, bz)
  basis.makeBasis(bx, by, bz)
  g.position.copy(hip); g.quaternion.setFromRotationMatrix(basis)
}

// ------------------------------------------------------------------ les motifs (au canvas)
const cache = new Map()
const tex = (key, w, h, draw, rep) => {
  if (!cache.has(key)) { const t = canvasTex(w, h, (g) => { g.lineJoin = 'round'; g.lineCap = 'round'; draw(g, w, h) }); cache.set(key, rep ? repeat(t, rep[0], rep[1]) : t) }
  return cache.get(key)
}
const knit = (g, w, h, n = 26) => stitches(g, w, h, { cols: n, rows: n, a: 0.16, dark: 0.13 })
function ribs(g, y0, y1, col, w = 512) {
  g.fillStyle = col; g.fillRect(0, y0, w, y1 - y0)
  g.strokeStyle = 'rgba(40,20,20,.22)'; g.lineWidth = 3
  for (let x = 4; x < w; x += 10) { g.beginPath(); g.moveTo(x, y0 + 2); g.lineTo(x, y1 - 2); g.stroke() }
}
function applePath(g, cx, cy, s) {
  g.beginPath(); g.moveTo(cx, cy - s * 0.55)
  g.bezierCurveTo(cx + s * 0.35, cy - s * 0.85, cx + s * 1.0, cy - s * 0.6, cx + s * 0.95, cy + s * 0.05)
  g.bezierCurveTo(cx + s * 0.9, cy + s * 0.65, cx + s * 0.45, cy + s * 0.95, cx + s * 0.2, cy + s * 0.85)
  g.quadraticCurveTo(cx, cy + s * 0.78, cx - s * 0.2, cy + s * 0.85)
  g.bezierCurveTo(cx - s * 0.45, cy + s * 0.95, cx - s * 0.9, cy + s * 0.65, cx - s * 0.95, cy + s * 0.05)
  g.bezierCurveTo(cx - s * 1.0, cy - s * 0.6, cx - s * 0.35, cy - s * 0.85, cx, cy - s * 0.55)
  g.closePath()
}
function flower(g, x, y, r, petal = '#fffaf2', heart = '#e8833f') {
  g.fillStyle = petal; g.strokeStyle = 'rgba(40,20,20,.35)'; g.lineWidth = 2
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; g.beginPath(); g.ellipse(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.5, r * 0.32, a, 0, TAU); g.fill(); g.stroke() }
  g.fillStyle = heart; g.beginPath(); g.arc(x, y, r * 0.32, 0, TAU); g.fill()
}
const C = { rouge: '#c8323f', moutarde: '#e3a92b', sable: '#e9cfa3', brun: '#4a2a1c', bleu: '#7189ad', rouille: '#b8543a', creme: '#f4e8d6', peche: '#f29a5f', pecheC: '#f8d7b5', vert: '#8fb04a', olive: '#6b7a3e', rose: '#e39a92', marron: '#6b4a35' }

// le pull : bas côte (hem), torse, col ; front = l'avant (x = 256)
const TOPS = {
  // le pull pomme : rayures moutarde et rouges, une grosse pomme crème cerclée de rouge sur le devant
  apple: (g) => {
    for (let y = 0, i = 0; y < 512; i++) { const hh = i % 2 ? 26 : 50; g.fillStyle = i % 2 ? C.rouge : C.moutarde; g.fillRect(0, y, 512, hh); y += hh }
    knit(g, 512, 512)
    applePath(g, 256, 250, 118); g.fillStyle = C.rouge; g.fill()
    applePath(g, 256, 252, 98); g.fillStyle = C.moutarde; g.fill()
    applePath(g, 256, 254, 80); g.fillStyle = C.sable; g.fill()
    g.fillStyle = C.brun; rr(g, 246, 150, 22, 44, 8); g.fill()
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(256 + s * 26, 262, 11, 16, s * 0.3, 0, TAU); g.fill() }
    knit(g, 512, 512)
    ribs(g, 0, 30, C.moutarde); ribs(g, 478, 512, C.moutarde)
  },
  // le pull granny : bleu, trois carrés empilés sur le devant (soleil, lune, soleil-lune), des bandes de grappes sur les côtés
  granny: (g) => {
    g.fillStyle = C.bleu; g.fillRect(0, 0, 512, 512)
    const bands = [C.rouille, C.moutarde, C.creme, C.marron, C.bleu, C.moutarde, C.creme]
    for (const x0 of [96, 350]) bands.forEach((c, i) => { g.fillStyle = c; g.fillRect(x0 + i * 10, 40, 10, 440) })
    knit(g, 512, 512)
    const rnd = seeded(5)
    granny(g, 196, 330, 120, [C.creme, C.rouille, C.moutarde, C.rouille], rnd)
    granny(g, 196, 200, 120, [C.rouille, C.bleu, C.creme, C.creme], rnd)
    granny(g, 196, 70, 120, [C.bleu, C.moutarde, C.creme, C.moutarde], rnd)
    // la lune, sur le carré du milieu
    g.fillStyle = C.creme; g.beginPath(); g.arc(256, 260, 30, 0, TAU); g.fill(); g.fillStyle = C.bleu; g.beginPath(); g.arc(270, 252, 26, 0, TAU); g.fill()
    ribs(g, 0, 52, C.bleu); g.fillStyle = 'rgba(30,20,40,.18)'; g.fillRect(0, 30, 512, 4); ribs(g, 482, 512, C.bleu)
  },
  // le gilet pêche : carreaux pêche et crème, ouvert sur un tee-shirt crème, des fleurs blanches, deux poches à pêche
  peach: (g) => {
    g.fillStyle = C.peche; g.fillRect(0, 0, 512, 512)
    g.fillStyle = C.pecheC; for (let y = 0; y < 512; y += 64) for (let x = 0; x < 512; x += 64) { g.fillRect(x, y, 32, 32); g.globalAlpha = 0.5; g.fillRect(x + 32, y + 32, 32, 32); g.globalAlpha = 1 }
    knit(g, 512, 512)
    g.fillStyle = C.creme; g.fillRect(232, 0, 48, 512)
    g.fillStyle = '#e07c43'; g.fillRect(222, 0, 12, 512); g.fillRect(278, 0, 12, 512)
    for (const x of [150, 362]) {
      g.fillStyle = C.creme; rr(g, x - 40, 300, 80, 80, 8); g.fill()
      g.fillStyle = '#f08a4b'; g.beginPath(); g.arc(x, 345, 24, 0, TAU); g.fill()
      g.fillStyle = C.vert; g.beginPath(); g.ellipse(x + 8, 316, 14, 6, -0.4, 0, TAU); g.fill()
    }
    for (const [x, y] of [[60, 120], [440, 200], [130, 220], [390, 90], [20, 400], [480, 420]]) flower(g, x, y, 22)
    ribs(g, 476, 512, '#e07c43')
    ribs(g, 0, 14, C.creme) // l'encolure du tee-shirt
  },
  // le tee-shirt crème (sous le gilet pêche)
  tee: (g) => { g.fillStyle = C.creme; g.fillRect(0, 0, 512, 512); knit(g, 512, 512, 30); ribs(g, 0, 22, '#efe2cf') },
  // une chemise crème sous un gilet sans manches en granny squares (col en V)
  vest: (g) => {
    g.fillStyle = C.creme; g.fillRect(0, 0, 512, 512)
    const rnd = seeded(9), pal = [C.olive, C.creme, C.rose, C.moutarde]
    g.save(); g.beginPath(); g.moveTo(0, 30); g.lineTo(212, 30); g.lineTo(256, 230); g.lineTo(300, 30); g.lineTo(512, 30); g.lineTo(512, 512); g.lineTo(0, 512); g.closePath(); g.clip()
    for (let y = 30; y < 512; y += 72) for (let x = -20; x < 512; x += 72) granny(g, x, y, 72, pal.map((_, i) => pal[(i + Math.floor(x / 72) + Math.floor(y / 72) + 4) % 4]), rnd)
    g.restore()
    g.fillStyle = '#fffaf2'; g.fillRect(0, 0, 512, 28); g.strokeStyle = 'rgba(40,20,20,.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 28); g.lineTo(512, 28); g.moveTo(256, 0); g.lineTo(256, 60); g.stroke() // le col de chemise
    g.strokeStyle = C.olive; g.lineWidth = 12; g.beginPath(); g.moveTo(212, 30); g.lineTo(256, 230); g.lineTo(300, 30); g.stroke()
    knit(g, 512, 512)
  },
}
// les manches, assorties (u autour du bras, v le long)
const SLEEVES = {
  // (le haut du dessin = le poignet)
  apple: (g) => { for (let y = 256, i = 0; y > 0; i++) { const hh = i % 2 ? 22 : 34; g.fillStyle = i % 2 ? C.rouge : C.moutarde; g.fillRect(0, y - hh, 256, hh); y -= hh } knit(g, 256, 256, 14); ribs(g, 0, 42, C.moutarde, 256) },
  granny: (g) => {
    g.fillStyle = C.bleu; g.fillRect(0, 0, 256, 256)
    // la longue bande de grappes le long du bras (rouille, moutarde, crème, marron), puis les rangs de couleur avant le poignet
    ;[C.marron, C.moutarde, C.creme, C.rouille, C.creme, C.moutarde, C.marron].forEach((c, i) => { g.fillStyle = c; g.fillRect(96 + i * 10, 90, 10, 166) })
    ;[C.creme, C.marron, C.rouille, '#9db67e', C.moutarde, C.marron].forEach((c, i) => { g.fillStyle = c; g.fillRect(0, 34 + i * 9, 256, 9) })
    knit(g, 256, 256, 14); ribs(g, 0, 32, C.bleu, 256)
  },
  peach: (g) => {
    g.fillStyle = C.peche; g.fillRect(0, 0, 256, 256); g.fillStyle = C.pecheC; for (let y = 0; y < 256; y += 64) for (let x = 0; x < 256; x += 64) { g.fillRect(x, y, 32, 32); g.globalAlpha = 0.5; g.fillRect(x + 32, y + 32, 32, 32); g.globalAlpha = 1 }
    knit(g, 256, 256, 14); flower(g, 128, 100, 28); flower(g, 0, 170, 22); flower(g, 256, 170, 22); ribs(g, 0, 36, '#e07c43', 256)
  },
  vest: (g) => { g.fillStyle = C.creme; g.fillRect(0, 0, 256, 256); knit(g, 256, 256, 14); g.fillStyle = 'rgba(40,20,20,.15)'; g.fillRect(0, 20, 256, 3) },
}
export const topTex = (kind) => tex('top|' + kind, 512, 512, TOPS[kind])
export const sleeveTex = (kind) => tex('sleeve|' + kind, 256, 256, SLEEVES[kind])
// un pantalon : une couleur, de fines côtes dans la longueur (velours)
export const pantsTex = (col) => tex('pants|' + col, 128, 128, (g) => {
  g.fillStyle = col; g.fillRect(0, 0, 128, 128)
  g.strokeStyle = 'rgba(20,10,10,.16)'; g.lineWidth = 3; for (let x = 4; x < 128; x += 9) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke() }
  g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 2; for (let x = 8; x < 128; x += 9) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke() }
})
// des mitaines en zigzag (marron, sable, noir), d'après la référence
export const mittTex = () => tex('mitts', 128, 128, (g) => {
  const cols = ['#3a2620', '#7a4a32', '#c9a27b', '#ead7bb', '#c9a27b', '#7a4a32']
  for (let i = 0; i < 8; i++) {
    g.fillStyle = cols[i % cols.length]; g.beginPath(); g.moveTo(0, 128)
    for (let x = 0; x <= 128; x += 16) g.lineTo(x, 112 - i * 18 + ((x / 16) % 2 ? -8 : 8))
    g.lineTo(128, 128); g.closePath(); g.fill()
  }
  knit(g, 128, 128, 10)
})

// ------------------------------------------------------------------ habiller un bonhomme
// K : la trousse de matières (en couleurs). Renvoie les pièces ; dress.update(J, fwd) les pose sur les articulations.
// J : hip, neck, knee±1, foot±1, toe±1, elb±1, hand±1 (même repère que le squelette)
const SIDES = [-1, 1]
export function dress(K, parent, outfit) {
  const parts = { top: null, legs: {}, arms: {}, mitts: {} }
  const mats = {}
  const mat = (key, make) => mats[key] || (mats[key] = make())
  function build(o) {
    for (const c of parent.children.filter((c) => c.userData.cloth)) parent.remove(c)
    const add = (m) => { m.userData.cloth = true; parent.add(m); return m }
    const shape = SHAPES[o.top], bw = o.build ?? 1
    bodyW = shape.w * bw
    parts.top = add(torso(mat('top' + o.top, () => K.ink('#ffffff', { map: topTex(o.top), rough: 1 })), shape, bw, 0.02, hull(MAIN[o.top])))
    parts.under = shape.under ? add(torso(mat('top' + shape.under, () => K.ink('#ffffff', { map: topTex(shape.under), rough: 1 })), SHAPES[shape.under], bw, 0.02, hull(MAIN[shape.under]))) : null
    const sk = 0.85 + 0.15 * bw, sp = PROF[o.top], lp = PROF[o.fit || 'straight']
    const sl = mat('sl' + o.top, () => K.ink('#ffffff', { map: sleeveTex(o.top), rough: 1 }))
    const pa = mat('pa' + o.pants, () => K.ink('#ffffff', { map: pantsTex(o.pants), rough: 1 }))
    const sh = mat('sh' + o.shoes, () => K.ink(o.shoes, { rough: 0.6 }))
    const mt = mat('mitts', () => K.ink('#ffffff', { map: mittTex(), rough: 1 }))
    for (const s of SIDES) {
      parts.legs[s] = { leg: add(garment((t) => lp(t) * sk, pa, 0.02, hull(o.pants))), shoe: add(cloth(lp(1) * sk * 0.97, pa, 0.02, hull(o.pants))) } // (pas de pieds : la jambe finit en bout arrondi)
      parts.arms[s] = { sleeve: add(garment((t) => sp(t) * sk, sl, 0.02, hull(MAIN[o.top]))) }
      parts.mitts[s] = o.mitts ? add(cloth(0.064, mt, 0.02, hull('#7a4a32'))) : null
    }
  }
  let bodyW = 0.28
  build(outfit)
  const a = V(0, 0, 0), b = V(0, 0, 0), side = V(0, 0, 0)
  // l'épaule : sous le cou, sur le côté (side = la direction +x du bonhomme, s = −1 ou 1 comme ses jambes)
  const shoulderOf = (J, s, fwd = V(0, 0, 1)) => J.neck.clone().add(V(0, -SHOULDER_DROP - 0.075, 0)).addScaledVector(V(0, 0, 0).crossVectors(UP, fwd).normalize(), s * bodyW * 0.8)
  function update(J, fwd = V(0, 0, 1)) {
    setTorso(parts.top, J.hip, J.neck, fwd)
    if (parts.under) setTorso(parts.under, J.hip, J.neck, fwd)
    side.crossVectors(UP, fwd).normalize()
    for (const s of SIDES) {
      const L = parts.legs[s]
      a.copy(J.hip).addScaledVector(side, s * (0.06 + bodyW * 0.12))
      setGarment(L.leg, a, J['knee' + s], J['foot' + s], fwd)
      setCloth(L.shoe, b.copy(J['knee' + s]).lerp(J['foot' + s], 0.9), J['foot' + s])
      const A = parts.arms[s], sh = shoulderOf(J, s, fwd)
      setGarment(A.sleeve, sh, J['elb' + s], b.copy(J['elb' + s]).lerp(J['hand' + s], 0.84), fwd)
      if (parts.mitts[s]) setCloth(parts.mitts[s], b.copy(J['elb' + s]).lerp(J['hand' + s], 0.72), J['hand' + s])
    }
  }
  return { update, rebuild: build, shoulderOf, parts }
}
