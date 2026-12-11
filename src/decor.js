// decor.js — la vie du train, en couleurs dès le départ (la palette chaude de l'ancien webdoc), au trait comme le reste :
// - les barres de maintien, gris clair et unies ;
// - la paroi au bout de la banquette et ses panneaux (voiture, places, pictogrammes, sortie, la ligne) ;
// - les autres passagers : des bonshommes bâtons comme la personne, avec leurs affaires crochetées (bonnet, bob,
//   écharpe, gilet, tote bag, sac à dos). Certains sont assis, un autre se tient à la barre, et à chaque arrêt
//   quelqu'un descend et un autre monte. Le train ralentit, s'arrête, puis repart (life.speed).
// Les accessoires sont dessinés à plat, toujours tournés vers nous (comme la tête), avec leur contour d'encre.
// Repère : le monde de main.js (le sol en y = 0) ; les passagers sont construits à l'échelle 1, puis agrandis (S).
import * as THREE from 'three'
import { kit, place } from './look.js'
import { PAL, TAU, POLE_COLS, canvasTex, rr, seeded, granny, stitches, woolTex, repeat } from './draw.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { HEAD_R } from './mannequin.js'
import { limb, setLimb, BENCH } from './objects.js'
import { buildMannequin } from './mannequin.js'
import { dress } from './clothes.js'

const V = (x, y, z) => new THREE.Vector3(x, y, z)
const INK = '#5e514a' // (plus d'encre noire : un brun-gris foncé, style clay)
const ease = (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2)

// ------------------------------------------------------------------ les accessoires, dessinés au canvas
// (un fond de couleur, les mailles par-dessus, un contour d'encre épais : comme les objets dessinés)
const texCache = new Map()
function accTex(key, draw) {
  if (!texCache.has(key)) texCache.set(key, canvasTex(256, 256, (g, w, h) => { g.lineJoin = 'round'; g.lineCap = 'round'; draw(g, w, h) }))
  return texCache.get(key)
}
// remplit le tracé courant de granny squares (côté s), puis les mailles
function fillGranny(g, pal, s, seed) {
  g.save(); g.clip()
  const rnd = seeded(seed)
  for (let y = 0; y < 256; y += s) for (let x = 0; x < 256; x += s) granny(g, x, y, s, pal.map((_, i) => pal[(i + Math.floor(x / s) + Math.floor(y / s)) % pal.length]), rnd)
  stitches(g, 256, 256, { cols: 18, rows: 18, a: 0.2, dark: 0.14 })
  g.restore()
}
function fillKnit(g, col, rows = 14) {
  g.save(); g.clip(); g.fillStyle = col; g.fillRect(0, 0, 256, 256); stitches(g, 256, 256, { cols: rows, rows, a: 0.22, dark: 0.16 }); g.restore()
}
function fillStripes(g, cols, band = 22) {
  g.save(); g.clip()
  for (let y = 0, i = 0; y < 256; y += band, i++) { g.fillStyle = cols[i % cols.length]; g.fillRect(0, y, 256, band) }
  stitches(g, 256, 256, { cols: 16, rows: 16, a: 0.2, dark: 0.14 }); g.restore()
}
const inkStroke = (g, w = 7) => { g.strokeStyle = INK; g.lineWidth = w; g.stroke() }

const ACC = {
  // un bonnet à pompon (le bas du bonnet en y = 200 sur le dessin)
  beanie: ([a, b]) => accTex(`beanie|${a}|${b}`, (g) => {
    const dome = () => { g.beginPath(); g.moveTo(36, 170); g.bezierCurveTo(36, 60, 220, 60, 220, 170); g.closePath() }
    dome(); fillKnit(g, a, 12); dome(); inkStroke(g)
    g.beginPath(); rr(g, 26, 152, 204, 50, 16); g.fillStyle = b; g.fill()
    g.strokeStyle = 'rgba(30,15,15,.3)'; g.lineWidth = 3; for (let x = 38; x < 224; x += 11) { g.beginPath(); g.moveTo(x, 158); g.lineTo(x, 196); g.stroke() }
    rr(g, 26, 152, 204, 50, 16); inkStroke(g)
    g.beginPath(); g.arc(128, 62, 32, 0, TAU); g.fillStyle = b; g.fill()
    g.strokeStyle = 'rgba(30,15,15,.35)'; g.lineWidth = 3
    for (let i = 0; i < 18; i++) { const t = (i / 18) * TAU; g.beginPath(); g.moveTo(128 + Math.cos(t) * 8, 62 + Math.sin(t) * 8); g.lineTo(128 + Math.cos(t) * 28, 62 + Math.sin(t) * 28); g.stroke() }
    g.beginPath(); g.arc(128, 62, 32, 0, TAU); inkStroke(g)
  }),
  // un bob en granny squares
  bucket: (pal) => accTex(`bucket|${pal.join()}`, (g) => {
    const crown = () => { g.beginPath(); g.moveTo(70, 160); g.lineTo(84, 92); g.quadraticCurveTo(128, 64, 172, 92); g.lineTo(186, 160); g.closePath() }
    const brim = () => { g.beginPath(); g.moveTo(66, 150); g.lineTo(190, 150); g.quadraticCurveTo(236, 168, 240, 200); g.quadraticCurveTo(128, 214, 16, 200); g.quadraticCurveTo(20, 168, 66, 150); g.closePath() }
    brim(); fillGranny(g, pal, 64, 3); brim(); inkStroke(g)
    crown(); fillGranny(g, pal, 56, 7); crown(); inkStroke(g)
  }),
  // une écharpe rayée : le tour du cou, et un pan qui pend, avec ses franges
  scarf: (cols) => accTex(`scarf|${cols.join()}`, (g) => {
    const end = () => { g.beginPath(); rr(g, 146, 56, 52, 160, 18) }
    end(); fillStripes(g, cols); end(); inkStroke(g)
    g.strokeStyle = INK; g.lineWidth = 4; for (let x = 154; x <= 192; x += 9) { g.beginPath(); g.moveTo(x, 216); g.lineTo(x + 2, 240); g.stroke() }
    const band = () => { g.beginPath(); rr(g, 46, 22, 164, 58, 28) }
    band(); fillStripes(g, cols.slice().reverse(), 19); band(); inkStroke(g)
  }),
  // une casquette gavroche en grosses mailles (d'après la référence : bombée, visière, tresse et bouton)
  newsboy: ([a, b]) => accTex(`newsboy|${a}|${b}`, (g) => {
    const crown = () => { g.beginPath(); g.moveTo(24, 176); g.bezierCurveTo(0, 70, 150, 34, 234, 118); g.bezierCurveTo(248, 150, 232, 176, 206, 178); g.closePath() }
    crown(); fillKnit(g, a, 9); crown(); inkStroke(g)
    g.strokeStyle = b; g.lineWidth = 10; g.beginPath(); g.moveTo(34, 160); g.quadraticCurveTo(120, 132, 214, 146); g.stroke()
    g.strokeStyle = 'rgba(30,15,15,.35)'; g.lineWidth = 2; for (let x = 44; x < 208; x += 12) { g.beginPath(); g.moveTo(x, 150 - (x - 34) * 0.1); g.lineTo(x + 8, 160 - (x - 34) * 0.1); g.stroke() }
    const visor = () => { g.beginPath(); g.moveTo(104, 176); g.quadraticCurveTo(196, 150, 250, 180); g.quadraticCurveTo(204, 208, 112, 196); g.closePath() }
    visor(); fillKnit(g, a, 12); visor(); g.fillStyle = 'rgba(30,15,15,.18)'; g.fill(); visor(); inkStroke(g, 6)
    g.beginPath(); g.arc(200, 144, 14, 0, TAU); g.fillStyle = '#8a3b1c'; g.fill(); inkStroke(g, 4)
  }),
  // le bonnet pomme : rouge, côtelé, une queue et une feuille
  apple: () => accTex('apple-hat', (g) => {
    g.beginPath(); rr(g, 120, 26, 18, 52, 7); g.fillStyle = '#5a3420'; g.fill(); inkStroke(g, 5)
    const dome = () => { g.beginPath(); g.moveTo(40, 172); g.bezierCurveTo(34, 56, 222, 56, 216, 172); g.closePath() }
    dome(); g.save(); g.clip(); g.fillStyle = '#b8323a'; g.fillRect(0, 0, 256, 256)
    g.strokeStyle = 'rgba(40,10,10,.3)'; g.lineWidth = 4; for (let x = 30; x < 230; x += 14) { g.beginPath(); g.moveTo(128 + (x - 128) * 0.35, 70); g.quadraticCurveTo(x, 110, x, 180); g.stroke() }
    stitches(g, 256, 256, { cols: 14, rows: 14, a: 0.16, dark: 0.12 }); g.restore(); dome(); inkStroke(g)
    g.beginPath(); rr(g, 30, 150, 196, 50, 16); g.fillStyle = '#a52a33'; g.fill()
    g.strokeStyle = 'rgba(40,10,10,.3)'; g.lineWidth = 3; for (let x = 40; x < 222; x += 10) { g.beginPath(); g.moveTo(x, 156); g.lineTo(x, 194); g.stroke() }
    g.beginPath(); rr(g, 30, 150, 196, 50, 16); inkStroke(g)
    g.beginPath(); g.ellipse(96, 66, 30, 13, -0.45, 0, TAU); g.fillStyle = '#7d9a4f'; g.fill(); inkStroke(g, 5)
    g.strokeStyle = 'rgba(30,40,10,.4)'; g.lineWidth = 3; g.beginPath(); g.moveTo(72, 78); g.lineTo(120, 54); g.stroke()
  }),
  // l'écharpe rouge à volants crème
  ruffle: ([a, c]) => accTex(`ruffle|${a}|${c}`, (g) => {
    const puff = (x, y) => { g.beginPath(); g.arc(x, y, 10, 0, TAU); g.fillStyle = c; g.fill(); g.strokeStyle = 'rgba(30,15,15,.55)'; g.lineWidth = 3; g.stroke() }
    for (let y = 70; y <= 212; y += 13) { puff(147, y); puff(199, y) }
    for (let x = 150; x <= 198; x += 12) puff(x, 220)
    const end = () => { g.beginPath(); rr(g, 150, 60, 48, 156, 12) }
    end(); fillKnit(g, a, 12); end(); inkStroke(g, 5)
    for (let x = 50; x <= 206; x += 13) { puff(x, 24); puff(x, 78) }
    const band = () => { g.beginPath(); rr(g, 46, 24, 164, 54, 26) }
    band(); fillKnit(g, a, 12); band(); inkStroke(g, 6)
  }),
  // un gilet sans manches en granny squares, col en V
  vest: (pal) => accTex(`vest|${pal.join()}`, (g) => {
    const body = () => { g.beginPath(); g.moveTo(54, 24); g.lineTo(104, 24); g.lineTo(128, 112); g.lineTo(152, 24); g.lineTo(202, 24); g.lineTo(220, 244); g.lineTo(36, 244); g.closePath() }
    body(); fillGranny(g, pal, 64, 11); body(); inkStroke(g, 8)
  }),
  // un tote bag en granny squares, deux anses
  tote: (pal) => accTex(`tote|${pal.join()}`, (g) => {
    g.beginPath(); g.moveTo(84, 104); g.bezierCurveTo(84, 10, 172, 10, 172, 104); g.strokeStyle = INK; g.lineWidth = 22; g.stroke(); g.strokeStyle = pal[0]; g.lineWidth = 12; g.stroke()
    const body = () => { g.beginPath(); rr(g, 44, 96, 168, 150, 14) }
    body(); fillGranny(g, pal, 84, 5); body(); inkStroke(g)
  }),
  // un sac à dos (vu de face, posé à côté de son propriétaire) : rabat, poche en granny square
  backpack: ([a, b, ...pal]) => accTex(`backpack|${a}|${b}|${pal.join()}`, (g) => {
    g.beginPath(); g.arc(128, 40, 22, Math.PI, 0); g.strokeStyle = INK; g.lineWidth = 16; g.stroke(); g.strokeStyle = b; g.lineWidth = 7; g.stroke()
    const body = () => { g.beginPath(); rr(g, 52, 44, 152, 200, 42) }
    body(); fillKnit(g, a, 13); body(); inkStroke(g)
    const flap = () => { g.beginPath(); g.moveTo(52, 100); g.lineTo(52, 86); g.quadraticCurveTo(52, 44, 94, 44); g.lineTo(162, 44); g.quadraticCurveTo(204, 44, 204, 86); g.lineTo(204, 100); g.quadraticCurveTo(128, 136, 52, 100); g.closePath() }
    flap(); fillKnit(g, b, 13); flap(); inkStroke(g)
    const pocket = () => { g.beginPath(); rr(g, 86, 146, 84, 74, 10) }
    pocket(); fillGranny(g, [b, ...pal], 84, 9); pocket(); inkStroke(g, 6)
  }),
}


// ------------------------------------------------------------------ les accessoires, en volume (d'après ses références 3D :
// un tote en corde tressée, un sac à dos crocheté, un bonnet à oreilles de chat, un petit chat amigurumi tricoté)
const woolM = (K, col, rep = 2) => K.ink('#ffffff', { map: repeat(woolTex(col, 7, 256), rep, rep), rough: 1 })
// le tote : son origine est le haut des anses (dans la main)
export function tote3D(K, cols) {
  const g = new THREE.Group()
  const tex = canvasTex(256, 256, (c, w) => {
    c.fillStyle = cols[0]; c.fillRect(0, 0, w, w); const r = seeded(3)
    for (let i = 0; i < 300; i++) { c.fillStyle = cols[1 + (i % (cols.length - 1))]; c.fillRect(r() * w, r() * w, 8, 5) }
    stitches(c, w, w, { cols: 18, rows: 18, a: 0.28, dark: 0.16 })
  })
  const bodyM = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.16, 0.44, 24), K.ink('#ffffff', { map: tex, rough: 1 }))
  bodyM.scale.z = 0.38; g.add(place(bodyM, 0, -0.18 - 0.22, 0, 0.01))
  const hm = woolM(K, cols[0], 4)
  for (const d of [-1, 1]) g.add(place(new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.017, 6, 24, Math.PI), hm), 0, -0.18, d * 0.045, 0.008))
  return g
}
// le sac à dos : posé au sol (origine en bas)
export function backpack3D(K, cols) {
  const g = new THREE.Group()
  g.add(place(new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.52, 0.24, 3, 0.08), woolM(K, cols[0])), 0, 0.26, 0, 0.01))
  g.add(place(new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.2, 0.27, 3, 0.07), woolM(K, cols[1])), 0, 0.46, 0.01, 0.01))
  g.add(place(new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.16, 0.06, 2, 0.03), woolM(K, cols[2])), 0, 0.17, 0.13, 0.008))
  return g
}
// le bonnet à oreilles de chat : son origine est le centre de la tête
export function catBeanie3D(K, col, R) {
  const g = new THREE.Group(), m = woolM(K, col, 3)
  g.add(place(new THREE.Mesh(new THREE.SphereGeometry(R * 1.07, 28, 14, 0, TAU, 0, Math.PI / 2), m), 0, 0.02, 0, 0.01))
  g.add(place(new THREE.Mesh(new THREE.CylinderGeometry(R * 1.1, R * 1.1, R * 0.32, 28, 1, true), m), 0, 0.02, 0, 0.01)) // le revers
  for (const s of [-1, 1]) { const e = place(new THREE.Mesh(new THREE.ConeGeometry(R * 0.26, R * 0.45, 4), m), s * R * 0.7, R * 0.82, 0, 0.01); e.rotation.z = -s * 0.55; g.add(e) }
  return g
}
// le petit chat amigurumi, tricoté en blanc : posé (origine en bas), il regarde vers +z
export function cat3D(K) {
  const g = new THREE.Group(), m = woolM(K, '#f4efe6', 3)
  const ball = (r, x, y, z, sx = 1, sy = 1, sz = 1) => { const b = place(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), m), x, y, z, 0.008); b.scale.set(sx, sy, sz); g.add(b); return b }
  ball(0.16, 0, 0.16, 0, 1, 1.05, 0.95) // le corps
  ball(0.15, 0, 0.42, 0.03) // la tête
  for (const s of [-1, 1]) {
    const e = place(new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.1, 4), m), s * 0.09, 0.56, 0.02, 0.008); e.rotation.z = -s * 0.4; g.add(e)
    ball(0.028, s * 0.06, 0.44, 0.165) // les yeux (des boules, comme sa référence)
    ball(0.05, s * 0.07, 0.04, 0.12, 1, 0.8, 1.2) // les pattes
  }
  ball(0.022, 0, 0.4, 0.18) // le museau
  const tail = place(new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.03, 8, 16, Math.PI * 1.1), m), 0.12, 0.16, -0.12, 0.008); tail.rotation.y = 1.2; g.add(tail)
  return g
}

// ------------------------------------------------------------------ les tenues des passagers
// (chacun a quelques affaires crochetées ; on les fait tourner à chaque arrêt)
// top : le pull (clothes.js) ; pants, shoes : des couleurs ; hat, scarf, hand (le sac tenu), side (le sac posé) : des images
export const OUTFITS = [
  // chacun son gabarit (build : plus ou moins large) et sa coupe de pantalon (fit)
  { top: 'apple', build: 1.12, fit: 'wide', pants: '#56708f', shoes: PAL.bordeaux, hat: ['beanie', [PAL.moutarde, PAL.bordeaux]], hand: ['tote', [PAL.bordeaux, PAL.rouille, PAL.orange, PAL.moutarde]] },
  { top: 'peach', build: 0.88, fit: 'flare', pants: '#efe2cf', shoes: PAL.rouille, hat: ['newsboy', ['#7c8a3c', '#5b4a22']], cap: '#9c8580', mitts: true },
  { top: 'vest', build: 0.95, fit: 'slim', pants: '#4b3a33', shoes: '#3a3230', hat: ['apple', []], scarf: ['ruffle', ['#b8283a', '#f6eedd']], side: ['backpack', [PAL.rouille, PAL.moutarde, PAL.olive, PAL.creme]] },
  { top: 'granny', build: 1.25, fit: 'straight', pants: '#6b7a3e', shoes: '#5a3420', hat: ['bucket', [PAL.olive, PAL.creme, PAL.rose, PAL.moutarde]], cap: PAL.moutarde, hand: ['tote', ['#e6c9ae', '#f2bfc8', '#9fbf7c', '#fff5ea']] },
  { top: 'apple', build: 0.85, fit: 'slim', pants: '#3e3a45', shoes: PAL.orange, hat: ['newsboy', ['#6b4a35', '#3a2620']], scarf: ['scarf', [PAL.moutarde, PAL.prune]], mitts: true },
]

// ------------------------------------------------------------------ un passager
// Ses articulations sont calculées à chaque image selon son mode (assis, assoupi, debout à la barre, en marche),
// avec un fondu d'une pose à l'autre. Il regarde vers +z (yaw le tourne) ; origin le déplace (repère du passager).
const SIDES = [-1, 1]
function seatedPose(t, doze) {
  const j = { hip: V(0, 0.82, -0.02), neck: V(0, 2.24, 0.06) }
  j.head = V(0, 2.47, 0.12).add(doze ? V(0.08, -0.05, 0.02) : V(0, Math.sin(t * 0.8) * 0.01, 0))
  for (const s of SIDES) {
    // les pieds devant la banquette (pas dedans) ; les mains posées AU-DESSUS des cuisses
    j['knee' + s] = V(s * 0.14, 0.86, 0.62); j['foot' + s] = V(s * 0.16, 0.13, 0.6); j['toe' + s] = V(s * 0.17, 0.12, 0.76)
    j['elb' + s] = V(s * 0.29, 1.58, 0.24); j['hand' + s] = V(s * 0.12, 1.24, 0.5)
  }
  return j
}
function standPose(t, hold) {
  const sway = Math.sin(t * 1.1) * 0.02
  const j = { hip: V(sway, 1.8, 0), neck: V(sway * 1.6, 3.12, 0.04) }
  j.head = j.neck.clone().add(V(0, 0.23, 0.05))
  for (const s of SIDES) {
    j['knee' + s] = V(s * 0.11, 0.93, 0.05); j['foot' + s] = V(s * 0.14, 0.11, 0.02); j['toe' + s] = V(s * 0.15, 0.1, 0.19)
    j['elb' + s] = V(s * 0.26, 2.5, 0.04); j['hand' + s] = V(s * 0.24, 1.86, 0.1)
  }
  // une main tient la barre, au-dessus de la tête
  if (hold) { j.elbH = V(hold.x * 0.55, 3.25, hold.z * 0.5 + 0.05); j.hold = hold.clone() }
  return j
}
function walkPose(t, ph) {
  const j = { hip: V(0, 1.8 + Math.cos(ph * 2) * 0.025, 0), neck: V(0, 3.18, 0.07) }
  j.head = j.neck.clone().add(V(0, 0.23, 0.06))
  for (const s of SIDES) {
    const p = ph + (s > 0 ? 0 : Math.PI), th = 0.42 * Math.sin(p), bend = Math.max(0, -Math.cos(p)) * 0.7
    j['knee' + s] = j.hip.clone().add(V(s * 0.1, -0.86 * Math.cos(th), 0.86 * Math.sin(th)))
    j['foot' + s] = j['knee' + s].clone().add(V(s * 0.02, -0.86 * Math.cos(th - bend), 0.86 * Math.sin(th - bend)))
    j['toe' + s] = j['foot' + s].clone().add(V(0, 0, 0.16))
    const a = -0.35 * Math.sin(p)
    j['elb' + s] = V(s * 0.24, 2.5, 0.04 + Math.sin(a) * 0.3); j['hand' + s] = V(s * 0.27, 1.84, 0.06 + Math.sin(a) * 0.55)
  }
  return j
}

export function buildPassenger(outfitIndex = 0, K = kit({ cro: 1, tint: 1, inked: true })) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body)
  const man = buildMannequin(body)
  const slim = (o) => ({ ...o, build: (o.build ?? 1) * 0.88 }) // des silhouettes plus fines
  const clothes = dress(K, body, slim(OUTFITS[outfitIndex % OUTFITS.length]))
  // le sac à la main, le sac posé à côté : des images toujours tournées vers nous (des affaires crochetées, en couleurs)
  const bag = new THREE.Group(), side = new THREE.Group(), hat = new THREE.Group(); body.add(bag, side, hat)
  const st = { mode: 'sit', from: null, b: 1, dur: 0.8, origin: V(0, 0, 0), yaw: 0, hold: null, ph: 0, outfit: -1, doze: false }

  // les vêtements ne sont plus affichés : les mannequins sont nus (on garde leur calcul, il donne la place des épaules)
  const bare = () => body.children.forEach((c) => { if (c.userData.cloth) c.visible = false })
  bare()
  function setOutfit(i) {
    const o = OUTFITS[i % OUTFITS.length]; st.outfit = i
    clothes.rebuild(slim(o)); bare()
    const use = (m, tex) => { m.visible = !!tex; if (tex) { m.material.map = tex; m.material.needsUpdate = true } }
    for (const grp of [bag, side, hat]) grp.clear()
    if (o.hand) bag.add(tote3D(K, o.hand[1]))
    if (o.side) side.add(backpack3D(K, o.side[1]))
    if (o.cap) hat.add(catBeanie3D(K, o.cap, HEAD_R))
    st.hasSide = !!o.side
  }
  function target(t) {
    if (st.mode === 'walk') return walkPose(t, st.ph)
    if (st.mode === 'stand') return standPose(t, st.hold)
    return seatedPose(t, st.mode === 'doze')
  }
  let cur = null
  function go(mode, opts = {}) {
    st.from = cur && Object.fromEntries(Object.entries(cur).map(([k, v]) => [k, v.clone()]))
    st.mode = mode; st.b = st.from ? 0 : 1; st.dur = opts.dur ?? 0.8
    if ('hold' in opts) st.hold = opts.hold
  }
  function update(t, dt, camera) {
    if (st.mode === 'walk') st.ph += dt * 6.5
    st.b = Math.min(1, st.b + dt / st.dur)
    const to = target(t), k = ease(st.b)
    // les poses sont dans le repère du corps (il regarde vers +z) : on les tourne (yaw) et on les déplace (origin)
    const q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), st.yaw)
    const J = {}
    for (const key of Object.keys(to)) {
      const p = to[key].clone().applyQuaternion(q).add(st.origin)
      J[key] = st.from && st.from[key] ? st.from[key].clone().lerp(p, k) : p
    }
    cur = J
    const fwd = V(Math.sin(st.yaw), 0, Math.cos(st.yaw)), Jc = { ...J }
    for (const s of SIDES) {
      // la main qui tient la barre (côté de la barre)
      const holding = J.hold && (s > 0) === (st.hold?.x > 0)
      if (holding) { Jc['elb' + s] = J.elbH; Jc['hand' + s] = J.hold }
    }
    man.pose(Jc, fwd, clothes.shoulderOf); clothes.update(Jc, fwd)
    // les images (les sacs) : un peu avancées vers la caméra, pour passer devant le corps
    // le tote : tenu à la main (de côté, contre la jambe) ; assis, il est posé debout par terre, à côté de ses jambes
    const seated = st.mode === 'sit' || st.mode === 'doze', rq = q
    if (seated) bag.position.copy(V(0.5, 0.62, 0.7).applyQuaternion(rq).add(st.origin))
    else { const hand = J.hold && st.hold.x > 0 ? Jc['hand-1'] : Jc['hand1']; bag.position.copy(hand).add(V(0.07, 0, 0).applyQuaternion(rq)) }
    bag.rotation.y = st.yaw + Math.PI / 2
    // le sac à dos reste posé par terre, contre ses jambes : on ne le voit que quand il est assis
    side.visible = st.hasSide && seated && st.b > 0.9
    side.position.copy(V(-0.5, 0, 0.72)); side.rotation.y = 0.3
    hat.position.copy(J.head); hat.rotation.y = st.yaw
  }
  setOutfit(outfitIndex)
  update(0, 0, null)
  g.traverse((o) => { o.castShadow = false })
  g.userData = { st, go, update, setOutfit }
  return g
}

// ------------------------------------------------------------------ les barres de maintien
// Une barre verticale, gris clair, unie (comme dans sa référence).
function buildPole(K, h, col) {
  const g = new THREE.Group(), paint = K.ink(col, { rough: 0.45 })
  g.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, h, 16), paint), 0, h / 2, 0, 0.008))
  g.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.06, 20), paint), 0, 0.03, 0, 0.008)) // le pied
  return g
}

// ------------------------------------------------------------------ la paroi au bout de la banquette
// Un panneau blanc au trait ; dessus, les indications d'un train : le numéro de la voiture, les places,
// des pictogrammes (ne pas fumer, wifi, bagages), la sortie, et la ligne avec ses arrêts.
function signTex() {
  return canvasTex(512, 1024, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h)
    g.lineJoin = 'round'; g.lineCap = 'round'
    const font = (wt, px) => `${wt} ${px}px "Sour Gummy", sans-serif`
    // la voiture
    g.fillStyle = PAL.bordeaux; rr(g, 70, 90, 372, 200, 28); g.fill(); g.strokeStyle = INK; g.lineWidth = 7; rr(g, 70, 90, 372, 200, 28); g.stroke()
    g.fillStyle = PAL.creme; g.textAlign = 'center'; g.textBaseline = 'middle'
    g.font = font(400, 40); g.fillText('voiture', 256, 140); g.font = font(600, 110); g.fillText('7', 256, 225)
    // les places
    g.fillStyle = PAL.moutarde; rr(g, 110, 320, 292, 84, 22); g.fill(); rr(g, 110, 320, 292, 84, 22); g.stroke()
    g.fillStyle = INK; g.font = font(600, 46); g.fillText('31 – 38', 256, 364)
    // les pictogrammes
    const pict = (x, y, draw) => { g.save(); g.translate(x, y); g.fillStyle = '#fbf6ee'; g.beginPath(); g.arc(0, 0, 54, 0, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = 6; g.stroke(); draw(); g.restore() }
    pict(130, 500, () => { // ne pas fumer
      g.fillStyle = INK; g.fillRect(-32, -8, 52, 16); g.fillStyle = PAL.orange; g.fillRect(20, -8, 12, 16)
      g.strokeStyle = '#c23a2b'; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 42, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(-30, -30); g.lineTo(30, 30); g.stroke()
    })
    pict(256, 500, () => { // wifi
      g.strokeStyle = INK; g.lineWidth = 7
      for (const r of [12, 26, 40]) { g.beginPath(); g.arc(0, 18, r, -Math.PI * 0.78, -Math.PI * 0.22); g.stroke() }
      g.fillStyle = INK; g.beginPath(); g.arc(0, 18, 6, 0, TAU); g.fill()
    })
    pict(382, 500, () => { // bagages
      g.fillStyle = PAL.rouille; rr(g, -24, -18, 48, 44, 8); g.fill(); g.strokeStyle = INK; g.lineWidth = 6; rr(g, -24, -18, 48, 44, 8); g.stroke()
      g.beginPath(); g.moveTo(-10, -18); g.lineTo(-10, -30); g.lineTo(10, -30); g.lineTo(10, -18); g.stroke()
    })
    // la sortie
    g.fillStyle = PAL.olive; rr(g, 90, 610, 332, 110, 26); g.fill(); g.strokeStyle = INK; g.lineWidth = 7; rr(g, 90, 610, 332, 110, 26); g.stroke()
    g.fillStyle = PAL.creme; g.font = font(600, 50); g.textAlign = 'left'; g.fillText('sortie', 130, 668)
    g.strokeStyle = PAL.creme; g.lineWidth = 10; g.beginPath(); g.moveTo(310, 665); g.lineTo(380, 665); g.moveTo(352, 640); g.lineTo(380, 665); g.lineTo(352, 690); g.stroke()
    // la ligne : des arrêts, celui où l'on est entouré
    g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.moveTo(80, 860); g.lineTo(432, 860); g.stroke()
    for (let i = 0; i < 6; i++) {
      const x = 80 + i * 70.4
      g.fillStyle = i === 3 ? PAL.moutarde : '#ffffff'; g.beginPath(); g.arc(x, 860, i === 3 ? 22 : 14, 0, TAU); g.fill(); g.lineWidth = 6; g.stroke()
    }
    g.fillStyle = INK; g.font = font(400, 30); g.textAlign = 'center'; g.fillText('vous êtes ici', 291, 920)
  })
}
function buildPartition(K, depth, h) {
  const g = new THREE.Group()
  g.add(place(new THREE.Mesh(new THREE.BoxGeometry(0.12, h, depth), K.ink('#d6bf9f', { rough: 0.9 })), 0, h / 2, 0, 0.01))
  // le panneau des indications, sur la face tournée vers la banquette (+x)
  const sign = place(new THREE.Mesh(new THREE.PlaneGeometry(1.5, 3.0), K.ink("#ffffff", { map: signTex(), rough: 1 })), 0.065, 3.1, 0.2, 0.008)
  sign.rotation.y = Math.PI / 2; g.add(sign)
  return g
}

// ------------------------------------------------------------------ la vie du train
// P : la personne { x, z } et son échelle S. Les places sont celles de la banquette (BENCH, repère de la personne).
export function buildTrainLife({ P, S }) {
  const K = kit({ cro: 1, tint: 1, inked: true })
  const group = new THREE.Group()
  const seatX = (lx) => P.x + lx * S // une place de la banquette, en x dans le monde
  // les barres : une près de la personne, une au bout de la banquette, contre la paroi
  const POLES = [{ x: -2.95, z: -2.3, col: POLE_COLS[0] }, { x: 3.95, z: -1.35, col: POLE_COLS[1] }]
  for (const p of POLES) { const pole = buildPole(K, 16, p.col); pole.position.set(p.x, 0, p.z); group.add(pole) }
  // la paroi au bout GAUCHE de la banquette : c'est celui qu'on voit quand on regarde la personne
  const endX = seatX(BENCH.x0) - 0.12, back = P.z + BENCH.back * S - 0.3, wallFront = P.z + 1.2 * S
  const wall = buildPartition(K, wallFront - back, 14); wall.position.set(endX, 0, (wallFront + back) / 2); group.add(wall)

  // les passagers : deux assis (un qui lit, un qui somnole), un debout à la barre du bout
  const mk = (outfit, x, z, mode) => { const p = buildPassenger(outfit, K); p.scale.setScalar(S); p.position.set(x, 0, z); group.add(p); p.userData.go(mode); p.userData.st.b = 1; return p }
  const seatA = mk(0, seatX(2.4), P.z, 'sit')
  const seatB = mk(2, seatX(4.2), P.z, 'doze')
  // et un troisième, de l'autre côté de la personne (il reste jusqu'au bout du trajet)
  const seatC = mk(4, seatX(-2.3), P.z, 'doze')
  // un petit chat amigurumi, posé sur la banquette entre la personne et son voisin
  // (le chat amigurumi est retiré : il n'avait rien à faire là) const cat = cat3D(K); cat.scale.setScalar(S); cat.position.set(seatX(1.25), BENCH.seat * S, P.z + 0.02 * S); cat.rotation.y = 0.35; group.add(cat)
  const holdAt = POLES[1]
  // debout à côté de la barre : sa main gauche la tient (le repère du passager est à l'échelle 1)
  const standBase = V(holdAt.x + 0.4, 0, holdAt.z + 0.3)
  const stander = mk(1, standBase.x, standBase.z, 'stand')
  const holdLocal = V((holdAt.x - standBase.x) / S, 3.45, (holdAt.z - standBase.z) / S)
  stander.userData.go('stand', { hold: holdLocal }); stander.userData.st.b = 1
  let nextOutfit = 3

  // ---- les arrêts : le train ralentit, quelqu'un descend (vers la droite, par la sortie), un autre monte
  const life = { group, speed: 1, obstacles: [] }
  // le couloir des places : juste devant la banquette, entre elle et le fil (il passe devant le bout de la paroi)
  const LANE_Z = P.z + 0.62 * S, EXIT_X = 12
  // un déplacement le long d'une ligne brisée (dans le monde), en marchant
  let gen = 0 // change quand on annule l'embarquement (les marcheurs en cours s'arrêtent)
  async function walk(p, pts, sleep, speed = 1.5) {
    const my = gen, u = p.userData, base = p.position
    u.go('walk', { dur: 0.35 })
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], d = Math.hypot(b.x - a.x, b.z - a.z)
      u.st.yaw = Math.atan2(b.x - a.x, b.z - a.z)
      const T = d / speed
      for (let e = 0; e < 1;) {
        const dt = await sleep()
        if (my !== gen) return
        e = Math.min(1, e + dt / T)
        u.st.origin.set((a.x + (b.x - a.x) * e - base.x) / S, 0, (a.z + (b.z - a.z) * e - base.z) / S)
      }
    }
  }
  // une petite file d'attente d'images : sleep() rend la main à la prochaine image (dt en secondes)
  const waiters = []
  const sleep = () => new Promise((r) => waiters.push(r))
  const wait = async (s) => { for (let e = 0; e < s;) e += await sleep() }
  const ramp = async (to, s) => { const from = life.speed; for (let e = 0; e < 1;) { e = Math.min(1, e + (await sleep()) / s); life.speed = from + (to - from) * ease(e) } }

  async function swapStander() {
    const u = stander.userData, here = V(standBase.x, 0, standBase.z)
    u.go('stand', { hold: null, dur: 0.5 }); await wait(0.6)
    await walk(stander, [here, V(EXIT_X, 0, here.z)], sleep)
    stander.visible = false
    u.setOutfit(nextOutfit++); u.st.origin.set(0, 0, 0); await wait(1.2)
    stander.visible = true
    u.st.origin.set((EXIT_X - here.x) / S, 0, 0)
    await walk(stander, [V(EXIT_X, 0, here.z), here], sleep)
    u.st.yaw = 0; u.st.origin.set(0, 0, 0); u.go('stand', { hold: holdLocal, dur: 0.7 })
  }
  async function swapSeat(p) {
    const u = p.userData, seat = V(p.position.x, 0, p.position.z), front = V(seat.x, 0, LANE_Z)
    u.go('stand', { hold: null, dur: 0.9 }); u.st.origin.set(0, 0, 0.62); await wait(1.0)
    // (pour se lever, il avance un peu : on garde ce petit pas dans origin)
    await walk(p, [front, V(EXIT_X, 0, LANE_Z)], sleep)
    p.visible = false
    u.setOutfit(nextOutfit++); await wait(1.2)
    p.visible = true
    u.st.origin.set((EXIT_X - seat.x) / S, 0, (LANE_Z - seat.z) / S)
    await walk(p, [V(EXIT_X, 0, LANE_Z), front], sleep)
    u.st.yaw = 0; u.go('stand', { dur: 0.4 }); await wait(0.4)
    u.st.origin.set(0, 0, 0); u.go(Math.random() < 0.5 ? 'sit' : 'doze', { dur: 1.0 })
  }
  // ---- l'embarquement (au début) : les gens montent par la droite, passent devant la banquette et vont s'asseoir ;
  // un passant traverse sans s'arrêter, un autre rejoint la barre
  const passer = mk(3, EXIT_X, LANE_Z, 'stand'); passer.visible = false
  const R = 9.5 // l'entrée, juste hors de l'image
  async function board() {
    const my = ++gen, SPD = 2.6
    const alive = () => my === gen
    const arrive = async (p, delay, mode) => {
      const u = p.userData, seat = V(p.position.x, 0, p.position.z), front = V(seat.x, 0, LANE_Z)
      p.visible = false; u.go('stand', { hold: null, dur: 0.01 }); u.st.origin.set((R - seat.x) / S, 0, (LANE_Z - seat.z) / S)
      await wait(delay); if (!alive()) return
      p.visible = true
      await walk(p, [V(R, 0, LANE_Z), front], sleep, SPD); if (!alive()) return
      u.st.yaw = 0; u.go('stand', { dur: 0.4 }); await wait(0.4); if (!alive()) return
      u.st.origin.set(0, 0, 0); u.go(mode, { dur: 1.0 })
    }
    const toPole = async (delay) => {
      const u = stander.userData, here = V(standBase.x, 0, standBase.z)
      u.go('stand', { hold: null, dur: 0.01 }); u.st.origin.set((R - here.x) / S, 0, 0); stander.visible = false
      await wait(delay); if (!alive()) return
      stander.visible = true
      await walk(stander, [V(R, 0, here.z), here], sleep, SPD); if (!alive()) return
      u.st.yaw = 0; u.st.origin.set(0, 0, 0); u.go('stand', { hold: holdLocal, dur: 0.7 })
    }
    const cross = async (delay) => { // un passant traverse devant la banquette, de droite à gauche, et sort de l'image
      const u = passer.userData
      u.go('stand', { dur: 0.01 }); u.st.origin.set((R - passer.position.x) / S, 0, 0); passer.visible = false
      await wait(delay); if (!alive()) return
      passer.visible = true
      await walk(passer, [V(R, 0, LANE_Z - 0.3), V(-14, 0, LANE_Z - 0.3)], sleep, SPD - 0.3)
      passer.visible = false
    }
    await Promise.all([arrive(seatB, 0.4, 'doze'), arrive(seatA, 1.0, 'sit'), toPole(0), cross(1.2)])
  }
  // tout le monde à sa place d'un coup (quand on passe l'intro)
  function settle() {
    gen++
    for (const [p, mode] of [[seatA, 'sit'], [seatB, 'doze'], [seatC, 'doze']]) { const u = p.userData; p.visible = true; u.st.yaw = 0; u.st.origin.set(0, 0, 0); u.go(mode, { dur: 0.01 }); u.st.b = 1 }
    const u = stander.userData; stander.visible = true; u.st.yaw = 0; u.st.origin.set(0, 0, 0); u.go('stand', { hold: holdLocal, dur: 0.01 }); u.st.b = 1
    passer.visible = false
  }
  life.board = board; life.settle = settle
  let k = 0, stopIn = 0
  async function stops() {
    for (;;) {
      stopIn = 38 + Math.random() * 14
      while (stopIn > 0) { const dt = await sleep(); stopIn -= dt } // (stopIn est relu après l'attente : stopSoon peut le mettre à 0)
      await ramp(0, 3.5) // le train freine…
      await wait(0.6)
      const turn = k++ % 3
      await (turn === 0 ? swapStander() : turn === 1 ? swapSeat(seatB) : swapSeat(seatA))
      await wait(0.8)
      await ramp(1, 4) // …et repart
    }
  }
  let started = false
  life.start = () => { if (!started) { started = true; stops() } }
  life.stopSoon = () => { stopIn = 0 } // (pour essayer)
  life.update = (t, dt, camera) => {
    for (const p of [seatA, seatB, seatC, stander, passer]) p.userData.update(t, dt, camera)
    const w = waiters.splice(0); for (const r of w) r(dt)
  }
  // les zones où l'on ne pose rien (les barres, la place debout, l'allée de la sortie)
  life.obstacles = [...POLES.map((p) => ({ x: p.x, z: p.z, r: 0.2 })), { x: standBase.x, z: standBase.z, r: 0.45 }]
  for (let x = seatA.position.x - 0.3; x < 4.8; x += 0.5) life.obstacles.push({ x, z: LANE_Z, r: 0.3 })
  group.traverse((o) => { if (o.isMesh && !o.userData.isLine && o.material?.userData?.stitch) { o.castShadow = false; o.receiveShadow = true } })
  life.kit = K
  return life
}