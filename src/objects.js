// objects.js — les objets du webdoc. Chaque fonction build*() renvoie un groupe Three.js
// avec userData.kit (ses matières, pour lui rendre ses couleurs) et, si besoin, ses parties animées.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js'
import { kit, place, outline, lineMat, depthMat } from './look.js'
import { buildMannequin } from './mannequin.js'
import { dress } from './clothes.js'
import { TAU, PAL, PASTEL, SOFT, POLE_COLS, patchworkTex, GRANNY_PALETTES, canvasTex, repeat, rr, seeded, grannyTex, granny, yarnTex, woolTex, stitches, stitchBump, chartSymbol } from './draw.js'

export const V = (x, y, z) => new THREE.Vector3(x, y, z)
const loader = new THREE.TextureLoader()
export function photo(url) { const t = loader.load(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }
export const loadImg = (url) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = url })
export const rbox = (w, h, d, r = Math.min(w, h, d) * 0.3, seg = 3) => new RoundedBoxGeometry(w, h, d, seg, r)

// ------------------------------------------------------------------ le logo « Knot Sure? »
// Ton logo du dossier (logo-knot-sure-2l.svg) : KNOT en haut, SURE? en bas, sans le rond derrière.
// En 3D : les lettres crochetées en noir, le O est la pelote noire du dossier, avec son fil fin en boucle.
// Unités : celles du SVG (502 x 374), y vers le bas ; le groupe « art » les met à l'échelle.
export const LOGO = {
  W: 502, H: 374, box: [6, 6, 496, 369], // ce qu'occupe le dessin
  disk: { x: 224.5, y: 183.5, r: 177.5 }, shadow: { x: 251.5, y: 191.5 }, ring: 160.2,
  ball: { x: 226, y: 113, r: 45, z: 31 },
  tail: [[262, 147], [270, 160], [276, 171], [283, 160], [291, 170], [301, 169]],
  z: { shadow: [-14, -4], disk: [-6, 4], letters: [4, 26] },
}
const newReveal = () => ({ rev: { value: new THREE.Vector4(0, 0, 0, 1e9) }, order: { value: new THREE.DataTexture(new Float32Array([0]), 1, 1, THREE.RedFormat, THREE.FloatType) } })
export async function buildLogo(url) {
  const K = kit({ cro: 1, tint: 1, stitch: true }), L = LOGO
  const data = await new SVGLoader().loadAsync(url)
  const byId = Object.fromEntries(data.paths.map((p) => [p.userData.node.id, p]))
  // sans le rond du dossier : le logo, ce sont les lettres et la pelote ; on recadre sur elles
  const lettersShapes = SVGLoader.createShapes(byId.letters)
  const lp = lettersShapes.flatMap((sh) => sh.getPoints(6))
  L.box = [Math.min(L.ball.x - L.ball.r, ...lp.map((v) => v.x)) - 4, Math.min(L.ball.y - L.ball.r, ...lp.map((v) => v.y)) - 4, Math.max(...lp.map((v) => v.x)) + 4, Math.max(...lp.map((v) => v.y)) + 4]
  const [bx0, by0, bx1, by1] = L.box, cxu = (bx0 + bx1) / 2, cyu = (by0 + by1) / 2
  const s = 5.2 / (bx1 - bx0)
  const revText = newReveal()
  const g = new THREE.Group()
  const art = new THREE.Group() // en unités du SVG (y retourné) : x, -y, z
  art.scale.setScalar(s); art.position.set(-cxu * s, cyu * s, 0)
  g.add(art)
  const line = 0.0075 / s, SOFT_LINE = '#231b1d' // le trait : la même encre que le contour du bouton « Commencer » (--ink)
  // une forme plate extrudée, aux bords arrondis. La face avant garde exactement le dessin du SVG
  // (un biseau qui rentre dans la forme replie la face avant du E sur ses creux : le biseau déborde donc de size unités)
  const flat = (shapes, z0, z1, bevel, curveSegments = 12, size = Math.min(bevel, 2)) => {
    const geo = new THREE.ExtrudeGeometry(shapes, { depth: z1 - z0 - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: size, bevelOffset: 0, bevelSegments: 4, curveSegments })
    geo.scale(1, -1, 1); flipWinding(geo)
    geo.translate(0, 0, z0 + bevel)
    return geo
  }
  const add = (geo, mat, rev, withLine = true) => {
    const m = new THREE.Mesh(geo, mat); m.castShadow = true
    m.receiveShadow = true
    if (withLine) outline(m, line, { reveal: rev, color: SOFT_LINE })
    art.add(m); return m
  }
  // Le logo : toutes les lettres crochetées en noir (bombées), et le O est la pelote du dossier.
  const shapes = lettersShapes
  const black = K.ink('#231b1d', { rough: 1, reveal: revText }) // la couleur du contour du bouton (--ink dans style.css)
  const letters = add(flat(shapes, ...L.z.letters, 6, 10, 1.8), black, revText)

  // --- O : la pelote du dossier : une boule noire ronde, alignée sur KNOT, entourée de quelques tours de fil
  //     un peu décalés (le contour griffonné), de fins traits clairs entre les tours, et un fil fin qui part
  //     en bas à droite en petite boucle vers le T (tracés relevés sur le logo du dossier, en unités du SVG)
  // la pelote n'est pas un tissu crocheté : c'est du fil enroulé (pas de grille de mailles), éclairé comme une boule
  const B = { x: 229, y: 113, r: 45, z: 20 }, rb = seeded(9)
  const ball = new THREE.Group(); ball.position.set(B.x, -B.y, B.z); art.add(ball)
  // (crochetée en noir, comme les autres lettres)
  const core = new THREE.Mesh(new THREE.SphereGeometry(B.r, 48, 32), black)
  core.rotation.x = Math.PI / 2 // son pôle face à nous : les fins traits clairs dessinent des arcs autour du centre
  core.castShadow = true; core.receiveShadow = true; outline(core, line, { keep: true, color: SOFT_LINE }); ball.add(core)
  // des tours de fil qui se croisent sur la boule (comme la pelote du projet)…
  const wind = black // (les tours de fil : crochetés en noir, comme les lettres)
  for (let i = 0; i < 20; i++) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(B.r * 1.01, 3, 10, 96), wind)
    t.rotation.set(rb() * TAU, rb() * TAU, 0); t.castShadow = true; ball.add(t)
  }
  // …et, comme sur le dessin, quelques tours un peu décalés qui griffonnent le contour
  for (let i = 0; i < 6; i++) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(B.r * (1.03 + rb() * 0.04), 2.8, 8, 96), wind)
    t.rotation.set((rb() - 0.5) * 0.5, (rb() - 0.5) * 0.5, rb() * TAU); t.scale.y = 0.94 + rb() * 0.06
    t.position.set((rb() - 0.5) * 3, (rb() - 0.5) * 3, 0); t.castShadow = true; ball.add(t)
  }
  const strand = black
  const TAIL = [[244, 156], [251, 154.5], [259, 150], [267, 145], [275, 141.5], [279, 147], [276, 156], [273.5, 165], [277, 173.5], [283, 175.5], [289, 171], [293, 166.5], [298.5, 165.5], [302, 169.5], [300.5, 175.5]]
  const tailPts = TAIL.map(([x, y], i) => V(x, -y, B.z + B.r * 0.25 * (1 - i / (TAIL.length - 1)) + 2))
  const tail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tailPts), 140, 3.2, 10), strand)
  tail.castShadow = true; art.add(tail)
  L.tail = [TAIL[0], TAIL.at(-1)]

  const toLocal = (x, y, z) => V((x - cxu) * s, -(y - cyu) * s, z * s) // unités du SVG -> repère du logo
  const W = (bx1 - bx0) * s, H = (by1 - by0) * s
  g.userData = { kit: K, art, s, cx: cxu, cy: cyu, W, H, toLocal, letters: [letters] }
  return g
}
function flipWinding(geo) {
  // après un miroir, chaque triangle est à l'envers : on échange deux de ses sommets
  for (const name of ['position', 'normal', 'uv']) {
    const a = geo.attributes[name]; if (!a) continue
    const n = a.itemSize, arr = a.array
    for (let i = 0; i < a.count; i += 3) for (let k = 0; k < n; k++) { const t = arr[(i + 1) * n + k]; arr[(i + 1) * n + k] = arr[(i + 2) * n + k]; arr[(i + 2) * n + k] = t }
    a.needsUpdate = true
  }
}

// ------------------------------------------------------------------ le sac
// Un tote bag souple, dessiné comme les autres objets (pseudo 2D : blanc, ombre grise légère, contour d'encre), d'après
// tes références : un grand rectangle de toile un peu avachi (le bord du haut s'affaisse, des plis), deux longues anses
// plates ; celle de devant retombe sur le devant du sac. Après le chapitre du crochet, sa texture apparaît comme pour
// les autres objets (une toile crochetée écrue). Il est souple : il ondule quand il bouge (uSway, surtout le bas)
// et s'aplatit en se vidant (body.scale.z).
// ------------------------------------------------------------------ le sac de sa référence « Sac au crochet en semi 3D »
// Repris tel quel de son code : la forme molle (corps), les plis, le motif (une feuille d'automne par carré, érable et
// feuille ovale en alternance), les mailles en V, le col en côtes, les deux anses en arche, le champignon accroché.
// Unités de son dessin (y vers le bas, sol à y = 330) ; BS = taille d'une de ses unités dans la scène.
const BS = 0.0068
const PLIS = [[2.2, .3, .22, .07, -.16], [1.9, .43, .2, .08, .13], [1.2, .55, -.18, .06, -.17], [1, .67, -.15, .09, .14],
  [1.8, .78, .05, .05, -.12], [1.5, .88, 0, .08, .13], [.4, .35, .25, .07, -.14], [2.9, .7, -.2, .1, .15], [4.3, .5, .2, .09, -.15], [5.2, .7, -.15, .09, .13]]
function corps(a, v, r = 1) { // a = angle, v = 0 (haut) à 1 (sol)
  let pli = 1, tasse = 0
  for (const [a0, v0, m, w, d] of PLIS) {
    const da = Math.atan2(Math.sin(a - a0), Math.cos(a - a0)), f = Math.exp(-(((v - v0 - m * da) / w) ** 2) - (da / 0.75) ** 2)
    pli += d * f * 0.6; tasse += d * f * 40 * (1 - v)
  }
  const mou = Math.sin(Math.PI * Math.min(1, v * 0.82 + 0.06)), etale = Math.max(0, (v - 0.6) / 0.4)
  const A = 185 + 55 * v + 14 * mou + 22 * etale, B = 45 + 70 * v + 35 * mou
  const s = Math.sin(a), c = Math.cos(a)
  const bord = 75 + 30 * Math.sin(a * 2 + 0.9) + 16 * Math.sin(a * 3) + 45 * s * s // l'ouverture s'affaisse
  return [(A * c * r * pli) - (1 - v) ** 2 * 38, Math.min(330, bord + v * (330 - bord) + tasse * v * 2), B * Math.sign(s) * Math.abs(s) ** 0.75 * r * pli - (1 - v) ** 2 * 25]
}
const toScene = ([x, y, z]) => V(x * BS, (330 - y) * BS, z * BS)
const BRUN = [212, 188, 152], CREME = [232, 212, 176], ROUX = [138, 58, 30]
const FEUILLES = [[214, 98, 30], [222, 164, 46], [184, 52, 32], [138, 132, 52]]
function motif(a, v) {
  const cu = ((a / TAU * 8 + 0.5) % 8 + 8) % 8, cv_ = v * 2, p = cu % 1 * 2 - 1, q = cv_ % 1 * 2 - 1, n = (cu | 0) + (cv_ | 0) * 3
  const t = ((n * 5) % 7 - 3) * 0.17, x = p * Math.cos(t) - q * Math.sin(t), y = p * Math.sin(t) + q * Math.cos(t)
  const coul = FEUILLES[((cu | 0) + (cv_ | 0) * 2) % 4], nervure = coul.map((c) => c * 0.58)
  let dedans
  if (((cu | 0) + (cv_ | 0)) % 2) dedans = Math.abs(y + 0.05) < 0.75 && Math.abs(x) < 0.5 * (1 - ((y + 0.05) / 0.75) ** 2) ** 0.8
  else {
    const ang = Math.atan2(x, -y); let R = 0.34
    for (const [d, l] of [[0, 0.5], [1.15, 0.45], [-1.15, 0.45], [2.15, 0.2], [-2.15, 0.2]]) R = Math.max(R, 0.34 + l * Math.exp(-(((ang - d) / 0.3) ** 2)))
    dedans = Math.hypot(x, y) < R
  }
  if (dedans) return Math.abs(x) < 0.07 || (y < 0.35 && Math.abs(y + Math.abs(x) * 0.9 - 0.08) < 0.06) ? nervure : coul
  if (Math.abs(x) < 0.09 && y > 0 && y < 0.85) return nervure // tige
  const m = Math.max(Math.abs(p), Math.abs(q))
  return m > 0.9 ? [168, 138, 102] : (m * 5 | 0) % 2 ? BRUN : [226, 205, 172]
}
const rgb = (c, l = 1) => `rgb(${c.map((v) => Math.round(Math.min(255, v * l))).join(',')})`
// des mailles en V (comme sur son sac) : N colonnes, R rangs ; col(a, v) donne la couleur
function vStitchTex(N, R, cs, col) {
  return canvasTex(N * cs, R * cs, (g) => {
    g.lineCap = 'round'; g.lineJoin = 'round'
    for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) {
      const c = col((i + 0.5) / N * TAU, (j + 0.5) / R), x = i * cs, y = j * cs
      g.fillStyle = rgb(c, 0.72); g.fillRect(x, y, cs, cs)
      g.strokeStyle = rgb(c, 1); g.lineWidth = cs * 0.34
      g.beginPath(); g.moveTo(x + cs * 0.1, y + cs * 0.15); g.lineTo(x + cs * 0.5, y + cs * 0.85); g.lineTo(x + cs * 0.9, y + cs * 0.15); g.stroke()
    }
  })
}

export function buildBag() {
  const H0 = (330 - 110) * BS
  const vtx = {
    key: 'bag-soft',
    uniforms: { uSway: { value: 0 }, uBagH: { value: H0 } },
    decl: 'uniform float uSway;\nuniform float uBagH;',
    // le bas du sac part plus loin que le haut (le tissu suit avec un temps de retard)
    main: 'float hv = 1.0 - clamp(position.y / uBagH, 0.0, 1.6); transformed.x += uSway * hv * hv * 1.2; transformed.z += uSway * 0.4 * hv;',
  }
  const K = kit({ vtx, cro: 1, tint: 1, inked: true }), g = new THREE.Group(), body = new THREE.Group(), line = 0.02 // (en couleurs dès le départ, comme dans sa référence)
  g.add(body)
  // le corps : une boîte dont chaque face est replacée sur sa forme (angle autour du sac, hauteur) ;
  // le dessus devient l'intérieur, sombre, qui se creuse ; le dessous, le fond posé au sol
  const skin = K.ink('#ffffff', { map: vStitchTex(176, 48, 8, (a, v) => motif(a, v)), rough: 1 }); skin.map.wrapS = THREE.RepeatWrapping
  const inside = K.ink(rgb(BRUN, 0.32), { rough: 1 })
  const geo = new THREE.BoxGeometry(2, 1, 2, 32, 24, 32), p = geo.attributes.position, uv = geo.attributes.uv, nrm = geo.attributes.normal
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), y = p.getY(i), w = p.getZ(i), ny = nrm.getY(i)
    let a = Math.atan2(w, u)
    if (nrm.getX(i) < -0.5 || nrm.getZ(i) < -0.5) a = a < 0 ? a + TAU : a // (pas de couture au milieu d'une face)
    const cap = Math.abs(ny) > 0.5, r = cap ? Math.max(Math.abs(u), Math.abs(w)) : 1, hv = cap ? (ny > 0 ? 0 : 1) : 0.5 - y
    const q = toScene(corps(a, hv, r))
    if (ny > 0.5) q.y -= 0.28 * (1 - r * r) // l'intérieur du sac
    p.setXYZ(i, q.x, q.y, q.z); uv.setXY(i, cap ? 0.002 : a / TAU, 1 - hv)
  }
  geo.computeVertexNormals()
  const bag = place(new THREE.Mesh(geo, [skin, skin, inside, skin, skin, skin]), 0, 0, 0, line); bag.customDepthMaterial = depthMat(vtx)
  body.add(bag)
  const top = toScene(corps(0, 0)).y
  // le col : des côtes crochetées autour de l'ouverture
  const ribs = K.ink('#ffffff', { map: vStitchTex(150, 2, 10, () => BRUN.map((c) => c * 0.85)), rough: 1 })
  const band = (r0, r1) => {
    const NA = 150, pos = [], uvs = [], idx = []
    for (let j = 0; j <= 1; j++) for (let i = 0; i <= NA; i++) { const a = i / NA * TAU, q = toScene(corps(a, j ? 0.055 : 0, j ? r1 : r0)); pos.push(q.x, q.y, q.z); uvs.push(i / NA, 1 - j) }
    for (let i = 0; i < NA; i++) idx.push(i, i + 1, i + NA + 1, i + 1, i + NA + 2, i + NA + 1)
    const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g2.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g2.setIndex(idx); g2.computeVertexNormals()
    return g2
  }
  const col = new THREE.Mesh(band(1.02, 1.025), ribs); col.material.side = THREE.DoubleSide; body.add(col)
  // les deux anses en arche : elles partent du col, montent et ploient sous leur propre poids (une sangle plate, en mailles)
  const strapTex = K.ink('#ffffff', { map: repeat(vStitchTex(2, 46, 16, () => BRUN.map((c) => c * 0.82)), 1, 1), rough: 1 })
  const straps = new THREE.Group(); body.add(straps)
  for (const [a0, a1, penche] of [[2.15, 0.99, 65], [4.13, 5.29, -65]]) {
    const A = corps(a0, 0.05, 1.03), B = corps(a1, 0.05, 1.03)
    const P = [A, [A[0] + 5, A[1] - 250, A[2] + penche], [B[0] + 45, B[1] - 240, B[2] + penche], B].map(toScene)
    const curve = new THREE.CubicBezierCurve3(...P), sg = new THREE.TubeGeometry(curve, 60, 15 * BS, 10)
    // une sangle plate : on l'écrase dans l'épaisseur
    const sp = sg.attributes.position, c = new THREE.Vector3()
    for (let i = 0; i < sp.count; i++) { curve.getPoint(Math.min(1, Math.floor(i / 11) / 60), c); sp.setZ(i, c.z + (sp.getZ(i) - c.z) * 0.4) }
    sg.computeVertexNormals()
    const strap = place(new THREE.Mesh(sg, strapTex), 0, 0, 0, line); strap.customDepthMaterial = depthMat(vtx)
    straps.add(strap)
  }
  // le champignon, accroché au col par deux cordons
  const at0 = corps(0.8, 0.03, 1.12), haut = [at0[0] + 35, at0[1] + 80, at0[2] + 55]
  const cord = K.ink(rgb(CREME, 0.9), { rough: 1 })
  for (const d of [-7, 7]) body.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(...[at0, [at0[0] + d + 28, at0[1] + 35, at0[2] + 45], haut].map(toScene)), 12, 3 * BS, 5), cord))
  const lathe = (prof, mat) => { const m = new THREE.Mesh(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r * BS, -y * BS)), 20), mat); m.position.copy(toScene(haut)); body.add(place(m, m.position.x, m.position.y, m.position.z, line)); return m }
  const dots = canvasTex(64, 64, (g2, w) => { g2.fillStyle = rgb(ROUX); g2.fillRect(0, 0, w, w); g2.fillStyle = rgb(CREME); for (const [x, y] of [[10, 40], [36, 44], [52, 30], [24, 20]]) { g2.beginPath(); g2.arc(x, y, 5, 0, TAU); g2.fill() } })
  lathe([[2, 0], [28, 10], [50, 30], [56, 46], [24, 50]], K.ink('#ffffff', { map: dots, rough: 1 }))
  lathe([[24, 50], [22, 75], [27, 112], [20, 128], [2, 132]], K.ink(rgb(CREME), { rough: 1 }))
  const W = 2 * 267 * BS, H = top, D = 256 * BS
  g.userData = { kit: K, body, straps, W, H, D, top: top - 0.1, sway: vtx.uniforms.uSway, flop: { value: 0 } }
  return g
}

// ------------------------------------------------------------------ Ch1 : le crochet (l'outil)
export function buildHook({ small = false } = {}) {
  const K = kit(), g = new THREE.Group(), line = small ? 0.014 : 0.01
  const metal = K.ink('#d6d9de', { rough: 0.35 }), grip = K.ink(PASTEL.rose, { rough: 0.7 })
  // construit le long de y (de la poignée vers la tête), puis couché sur le côté
  const handle = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.72, 8, 24), grip)
  handle.scale.set(1, 1, 0.68); place(handle, 0, 0.44, 0, line); g.add(handle)
  const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 16), grip)
  thumb.scale.set(0.9, 1.5, 0.5); place(thumb, 0, 0.62, 0.02, line); g.add(thumb)
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.78, 20), metal)
  place(shaft, 0, 1.19, 0, line); g.add(shaft)
  const throat = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.032, 0.12, 20), metal)
  place(throat, 0, 1.64, 0, line); g.add(throat)
  const head = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.02, 10, 20, Math.PI * 1.15), metal)
  head.rotation.z = -0.3; place(head, -0.012, 1.72, 0, line); g.add(head)
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.026, 16, 12), metal)
  place(tip, 0.004, 1.735, 0, line); g.add(tip)
  // repère de taille gravé sur la poignée
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.083, 0.083, 0.03, 24), K.ink('#ffffff'))
  band.scale.set(1, 1, 0.68); place(band, 0, 0.2, 0, line); g.add(band)
  const out = new THREE.Group(); out.add(g)
  if (!small) { g.rotation.z = -Math.PI / 2; g.position.set(-0.88, 0.075, 0) } // couché sur le sol, centré
  out.userData = { kit: K }
  return out
}

// ------------------------------------------------------------------ Ch2 : le catalogue
// Le magazine de ton ancien webdoc : le vrai Godey's Lady's Book d'août 1872, posé à plat, qui s'ouvre et se feuillette.
// Chaque feuille tourne autour de la reliure (x = 0) en se courbant ; recto et verso ont leur propre page.
// book.setSpread(k) : les k premières feuilles sont tournées (0 = fermé, la couverture visible).
const GODEY = import.meta.glob('./assets/img/godey-1872-08/*.jpg', { eager: true, import: 'default' })
const godey = (n) => photo(GODEY[`./assets/img/godey-1872-08/page-${n}.jpg`])
function oldPaper(g, w, h, base = '#f1e4cc') {
  g.fillStyle = base; g.fillRect(0, 0, w, h)
  const rnd = seeded(9)
  for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(120,90,50,${rnd() * 0.05})`; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 3, 2 + rnd() * 3) }
  const gr = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75)
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(120,80,30,.18)')
  g.fillStyle = gr; g.fillRect(0, 0, w, h)
}
function textLines(g, x, y, w, n, h = 6, gap = 14, col = 'rgba(60,45,35,.55)', rnd = seeded(5)) {
  g.fillStyle = col
  for (let i = 0; i < n; i++) g.fillRect(x, y + i * gap, w * (i === n - 1 ? 0.55 : 0.88 + rnd() * 0.12), h)
}
function flipBook(K, { w, h, sheets, fillers = 6 }) {
  // feuilles intérieures (texte d'époque) : elles ne tournent pas, elles donnent l'épaisseur de la pile de droite
  const filler = canvasTex(320, 470, (g, W, H) => { oldPaper(g, W, H, '#ecdfc2'); textLines(g, 24, 40, 130, 26, 3, 15); textLines(g, 166, 40, 130, 26, 3, 15, undefined, seeded(14)) })
  const all = [...sheets, ...Array.from({ length: fillers }, () => ({ front: filler, back: filler }))]
  const g = new THREE.Group(), NU = 28, NV = 6, eps = 0.0014, N = all.length
  let open = 0, openTarget = 0
  const S = all.map((sh, i) => {
    const cnt = (NU + 1) * (NV + 1), pos = new Float32Array(cnt * 3), uv = new Float32Array(cnt * 2), idx = []
    for (let k = 0; k <= NU; k++) for (let j = 0; j <= NV; j++) { const v = k * (NV + 1) + j; uv[v * 2] = k / NU; uv[v * 2 + 1] = 1 - j / NV }
    for (let k = 0; k < NU; k++) for (let j = 0; j < NV; j++) { const a = k * (NV + 1) + j, b = a + 1, c = a + NV + 1, d = c + 1; idx.push(a, b, c, c, b, d) }
    const posAttr = new THREE.BufferAttribute(pos, 3)
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', posAttr); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx)
    const uvB = uv.slice(); for (let v = 0; v < uvB.length; v += 2) uvB[v] = 1 - uvB[v] // verso : image retournée
    const geoB = new THREE.BufferGeometry(); geoB.setAttribute('position', posAttr); geoB.setAttribute('uv', new THREE.BufferAttribute(uvB, 2)); geoB.setIndex(idx)
    // la couverture suit l'état du décor (dessinée, puis crochetée) ; l'intérieur reste du vrai papier, lisible
    const page = (map, side) => new THREE.MeshStandardMaterial({ map, roughness: 0.92, side })
    const front = new THREE.Mesh(geo, i === 0 ? K.ink('#ffffff', { map: sh.front, rough: 0.92 }) : page(sh.front, THREE.FrontSide))
    const back = new THREE.Mesh(geoB, page(sh.back, THREE.BackSide))
    ;[front, back].forEach((m) => { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m) })
    return { i, pos, geo, geoB, theta: 0, target: 0, dir: 1, turns: i < sheets.length }
  })
  // profil d'une page ouverte : creux dans la reliure, bosse douce, puis à plat vers le bord
  const profile = (u, depth) => (0.034 * (1 - Math.exp(-u * 11)) * Math.pow(1 - u, 0.8) + 0.0025 * Math.sin(u * 7 + depth) * (1 - u)) * (1 - depth * 0.06)
  const shape = (s) => {
    const flipped = s.theta >= Math.PI / 2
    const depth = flipped ? S.filter((o) => o.theta >= Math.PI / 2 && o.i > s.i).length : S.filter((o) => o.theta < Math.PI / 2 && o.i < s.i).length
    const base = eps * (flipped ? s.i + 1 : N - s.i), curl = -s.dir * 0.9 * Math.sin(s.theta)
    const lying = Math.abs(Math.cos(s.theta)) ** 2 * open // la page posée prend la forme « ouverte »
    let x = 0, y = base
    for (let k = 0; k <= NU; k++) {
      const u = k / NU
      if (k > 0) { const a = s.theta + curl * Math.pow((k - 0.5) / NU, 1.3); x += (Math.cos(a) * w) / NU; y += (Math.sin(a) * w) / NU }
      for (let j = 0; j <= NV; j++) {
        const v = j / NV, q = (k * (NV + 1) + j) * 3
        s.pos[q] = x
        s.pos[q + 1] = y + lying * (profile(u, depth) + 0.003 * Math.sin(Math.PI * v) * u)
        s.pos[q + 2] = (v - 0.5) * h
      }
    }
    s.geo.attributes.position.needsUpdate = true
    s.geo.computeVertexNormals(); s.geoB.computeVertexNormals()
  }
  S.forEach(shape)
  g.setSpread = (k) => {
    openTarget = k > 0 ? 1 : 0
    S.forEach((s) => { const t = s.turns && s.i < k ? Math.PI : 0; if (t !== s.target) { s.target = t; s.dir = t > s.theta ? 1 : -1 } })
  }
  g.update = (dt) => {
    let reshapeAll = false
    if (open !== openTarget) { open = openTarget > open ? Math.min(1, open + dt * 1.5) : Math.max(0, open - dt * 1.5); reshapeAll = true }
    let moved = false
    S.forEach((s) => {
      if (s.theta === s.target) return
      // les feuilles partent l'une après l'autre (pas toutes en même temps)
      const prev = s.dir > 0 ? S[s.i - 1] : S[s.i + 1]
      if (prev && prev.target === s.target && Math.abs(prev.theta - prev.target) > 1.9) return
      const sp = dt * 3.3
      s.theta = s.target > s.theta ? Math.min(s.target, s.theta + sp) : Math.max(s.target, s.theta - sp)
      moved = true
    })
    if (reshapeAll || moved) S.forEach(shape) // la profondeur dans chaque pile change quand une feuille passe
  }
  g.flipping = () => open !== openTarget || S.some((s) => s.theta !== s.target)
  g.closed = () => open === 0 && S.every((s) => s.theta === 0)
  g.thick = eps * (N + 1)
  return g
}
// carte n° k du chapitre -> double page : 1 = la gravure de mode dépliante, 2 = « Fashionable costumes »,
// 3 = les pages 173-174 du « Work Department » (avec « Infant's Boot : Crochet ») ; on n'ouvre jamais plus loin
// (il n'y a que ces pages-là : pas de page vide)
export const CAT_SPREADS = [1, 2, 3, 3]
export function buildCatalogue() {
  const K = kit(), g = new THREE.Group(), PW = 0.3, PH = 0.44, MS = 3.3 // mêmes pages que l'ancien webdoc, à l'échelle des objets
  const book = flipBook(K, { w: PW, h: PH, sheets: [
    { front: godey('000'), back: godey('078') },
    { front: godey('080'), back: godey('090') },
    { front: godey('094'), back: godey('048') },
    { front: godey('049'), back: godey('050') },
  ] })
  book.scale.setScalar(MS); book.position.x = -PW * MS / 2
  g.add(book)
  // le contour à l'encre du magazine fermé (état dessiné) : une boîte invisible, dont seul le contour se voit
  const shell = new THREE.Mesh(new THREE.BoxGeometry(PW * MS, book.thick * MS, PH * MS), K.ink('#ffffff'))
  shell.material.colorWrite = false; shell.material.depthWrite = false
  shell.position.y = book.thick * MS / 2; outline(shell, 0.011); g.add(shell)
  const update = book.update
  book.update = (dt) => { update(dt); shell.visible = book.closed() }
  g.userData = { kit: K, book }
  return g
}

// ------------------------------------------------------------------ Ch3 : le scrapbook (la transmission)
// Un carnet à spirale couvert de kraft : étiquettes, symboles de mailles, une gravure scotchée, du masking tape.
export async function buildScrapbook(gravureUrl) {
  const K = kit(), g = new THREE.Group(), W = 1.2, H = 0.15, D = 1.0
  const img = await loadImg(gravureUrl)
  const coverTex = canvasTex(768, 640, (c, w, h) => {
    c.fillStyle = '#d8b58e'; c.fillRect(0, 0, w, h)
    const rnd = seeded(3)
    for (let i = 0; i < 2600; i++) { c.fillStyle = rnd() < 0.5 ? 'rgba(255,240,215,.12)' : 'rgba(110,70,40,.08)'; c.fillRect(rnd() * w, rnd() * h, 2, 2) }
    // couture tout autour
    c.setLineDash([16, 10]); c.lineWidth = 4; c.strokeStyle = 'rgba(90,55,35,.7)'; rr(c, 60, 22, w - 82, h - 44, 18); c.stroke(); c.setLineDash([])
    // la gravure scotchée (planche d'un manuel du XIXe siècle)
    c.save(); c.translate(250, 300); c.rotate(-0.07)
    c.fillStyle = '#fbf6ec'; c.fillRect(-150, -205, 300, 410)
    if (img) c.drawImage(img, 30, 60, img.width - 60, img.height * 0.62, -135, -190, 270, 300)
    c.fillStyle = '#3a2c2a'; c.font = '400 24px "Sour Gummy", sans-serif'; c.textAlign = 'center'; c.fillText('Single crochet, 1880', 0, 160)
    c.fillStyle = hexTape(PASTEL.rose); c.save(); c.rotate(0.12); c.fillRect(-60, -222, 120, 34); c.restore()
    c.restore()
    // l'étiquette du titre
    c.save(); c.translate(495, 140); c.rotate(0.05)
    c.fillStyle = '#fbf6ec'; rr(c, -128, -52, 256, 104, 14); c.fill()
    c.fillStyle = '#3a2c2a'; c.font = '600 38px "Sour Gummy", sans-serif'; c.textAlign = 'center'; c.fillText('Mes patrons', 0, 0)
    c.font = '400 22px "Sour Gummy", sans-serif'; c.fillText('de main en main', 0, 32)
    c.restore()
    // une petite grille de symboles
    c.save(); c.translate(560, 420); c.rotate(-0.04)
    c.fillStyle = '#fbf6ec'; c.fillRect(-140, -120, 280, 240)
    c.strokeStyle = 'rgba(60,80,120,.25)'; c.lineWidth = 1
    for (let x = -130; x <= 130; x += 26) { c.beginPath(); c.moveTo(x, -110); c.lineTo(x, 110); c.stroke() }
    for (let y = -110; y <= 110; y += 26) { c.beginPath(); c.moveTo(-130, y); c.lineTo(130, y); c.stroke() }
    c.strokeStyle = '#3a2c2a'; c.lineWidth = 3
    const kinds = ['ml', 'ms', 'ms', 'b', 'b', 'db', 'ms', 'ml', 'mc']
    for (let r = 0; r < 7; r++) for (let k = 0; k < 9; k++) if ((r + k) % 2 === 0) chartSymbol(c, kinds[(r * 3 + k) % kinds.length], -104 + k * 26, -84 + r * 26, 7)
    c.fillStyle = hexTape(PASTEL.menthe); c.save(); c.rotate(-0.2); c.fillRect(70, -150, 110, 30); c.restore()
    c.restore()
  })
  const kraft = K.ink('#cfa77d', { rough: 0.95 })
  const pages = K.ink('#f6f0e3', { rough: 1 })
  g.add(place(new THREE.Mesh(rbox(W, 0.03, D, 0.01), kraft), 0, 0.015, 0, 0.008))
  g.add(place(new THREE.Mesh(rbox(W - 0.04, H - 0.05, D - 0.05, 0.008), pages), 0.01, H / 2, 0, 0.008))
  const top = place(new THREE.Mesh(rbox(W, 0.03, D, 0.01), kraft), 0, H - 0.015, 0, 0.008); g.add(top)
  const face = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.98, D * 0.98), K.ink('#ffffff', { map: coverTex, rough: 0.95 }))
  face.rotation.x = -Math.PI / 2; face.position.y = H + 0.001; face.receiveShadow = true; g.add(face)
  // la spirale
  const wire = K.ink('#c8ccd2', { rough: 0.3 })
  for (let i = 0; i < 11; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.012, 8, 20), wire)
    ring.rotation.x = Math.PI / 2; ring.rotation.y = Math.PI / 2
    place(ring, -W / 2 + 0.02, H / 2, -D / 2 + 0.07 + i * ((D - 0.14) / 10), 0.004)
    g.add(ring)
  }
  // un ruban qui ferme le carnet
  g.add(place(new THREE.Mesh(rbox(0.07, H + 0.02, D + 0.02, 0.01), K.ink(PASTEL.menthe, { rough: 0.8 })), W * 0.36, H / 2, 0, 0.006))
  g.userData = { kit: K }
  return g
}
const hexTape = (hex) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},.85)` }

// ------------------------------------------------------------------ Ch4 : le téléphone (le modèle de l'ancien webdoc)
// Ce n'est pas un objet en crochet : c'est un vrai téléphone, tombé à l'envers ; on voit sa coque en crochet (d'après ta photo).
// Il vibre quand une notification arrive (l'écran éclaire le sol), et quand on le ramasse il se retourne.
function roundRectShape(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r)
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r)
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y)
  return s
}
function roundRectGeo(w, h, r) {
  const g = new THREE.ShapeGeometry(roundRectShape(w, h, r), 10), p = g.attributes.position, uv = g.attributes.uv
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5)
  return g
}
export const SCREEN = { w: 0.84, h: 1.76 }
export function buildPhone() {
  const K = kit(), g = new THREE.Group()
  const phone = new THREE.Group(); g.add(phone) // construit debout (écran vers +z), puis couché à plat
  const frameMat = K.ink('#8e8f96', { rough: 0.3 }), backMat = K.ink('#5c5c63', { rough: 0.5 })
  const bodyGeo = new THREE.ExtrudeGeometry(roundRectShape(0.94, 1.88, 0.14), { depth: 0.06, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 4, curveSegments: 24 })
  bodyGeo.translate(0, 0, -0.03)
  const body = new THREE.Mesh(bodyGeo, [backMat, frameMat]); body.castShadow = body.receiveShadow = true
  outline(body, 0.012); phone.add(body)
  ;[[0.475, 0.45, 0.22], [0.475, 0.12, 0.14], [-0.475, 0.4, 0.14]].forEach(([x, y, h]) => phone.add(place(new THREE.Mesh(rbox(0.02, h, 0.035, 0.009), frameMat), x, y, 0, 0.004)))
  const glass = new THREE.Mesh(roundRectGeo(0.92, 1.86, 0.13), K.ink('#2b2b30', { rough: 0.2 }))
  glass.position.z = 0.0455; phone.add(glass)
  // l'écran éteint, et un calque lumineux pour les notifications
  const screen = new THREE.Mesh(roundRectGeo(SCREEN.w, SCREEN.h, 0.09), new THREE.MeshBasicMaterial({ color: '#16161a' }))
  screen.position.z = 0.047; phone.add(screen)
  const notifTex = canvasTex(336, 704, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3a3a44'); gr.addColorStop(1, '#1d1d22')
    c.fillStyle = gr; c.fillRect(0, 0, w, h)
    c.fillStyle = '#f5f5f5'; c.font = '400 66px "Sour Gummy", sans-serif'; c.textAlign = 'center'; c.fillText('9:41', w / 2, 150)
    c.font = '400 19px "Sour Gummy", sans-serif'; c.fillText('mardi 10 décembre', w / 2, 182)
    c.fillStyle = 'rgba(255,255,255,.88)'; rr(c, 18, 230, w - 36, 92, 22); c.fill()
    c.fillStyle = '#1d1d22'; c.textAlign = 'left'; c.font = '600 20px "Sour Gummy", sans-serif'; c.fillText('fil & co', 86, 266)
    c.font = '400 17px "Sour Gummy", sans-serif'; c.fillText('3 nouveaux patrons de granny square', 86, 296)
    c.beginPath(); c.arc(52, 276, 20, 0, TAU); c.fillStyle = '#d9d9d9'; c.fill()
  })
  const glow = new THREE.Mesh(roundRectGeo(SCREEN.w, SCREEN.h, 0.09), new THREE.MeshBasicMaterial({ map: notifTex, transparent: true, opacity: 0, depthWrite: false }))
  glow.position.z = 0.048; phone.add(glow)
  // le bloc photo au dos
  const cam = new THREE.Group(); cam.position.set(-0.25, 0.7, -0.045); cam.rotation.y = Math.PI; phone.add(cam)
  cam.add(place(new THREE.Mesh(rbox(0.38, 0.4, 0.03, 0.08), K.ink('#4a4a50', { rough: 0.3 })), 0, 0, 0.01, 0.006))
  ;[[-0.08, 0.09], [-0.08, -0.09], [0.085, 0]].forEach(([x, y]) => {
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.065, 0.04, 28), K.ink('#22232a', { rough: 0.1 }))
    lens.rotation.x = Math.PI / 2; cam.add(place(lens, x, y, 0.035, 0.005))
  })
  // la coque en crochet, d'après ta photo : crochetée en noir (mailles serrées), une fenêtre pour l'appareil photo,
  // une araignée rouge crochetée et cousue dessus, et un petit bijou en étoile (rouge, cœur noir) au bout d'un cordon.
  // (le téléphone est tombé à l'envers : c'est elle qu'on voit)
  const CW = 1.0, CH = 1.94, CR = 0.17, BACK = -0.085, NOIR = '#1d1b1e', ROUGE = '#c4182f'
  const knit = (col, cols, rows) => canvasTex(128, 128, (c, w) => { c.fillStyle = col; c.fillRect(0, 0, w, w); stitches(c, w, w, { cols, rows, a: 0.16, dark: 0.3 }) })
  const blackMat = K.ink('#ffffff', { map: repeat(knit(NOIR, 6, 6), 8, 16), bumpMap: repeat(stitchBump(6, 6), 8, 16), bumpScale: 1.2, rough: 1 })
  const redYarn = K.ink('#ffffff', { map: repeat(yarnTex(ROUGE, '#e0384b'), 10, 1), rough: 1 })
  const redKnit = K.ink('#ffffff', { map: repeat(knit(ROUGE, 6, 6), 3, 3), bumpMap: repeat(stitchBump(6, 6), 3, 3), bumpScale: 1.2, rough: 1 })
  // le dos, avec la fenêtre de l'appareil photo (un vrai trou : on voit le dos gris du téléphone et ses objectifs)
  const backShape = roundRectShape(CW, CH, CR)
  backShape.holes.push(new THREE.Path(roundRectShape(0.46, 0.5, 0.1).getPoints(8).map((v) => v.add(new THREE.Vector2(-0.25, 0.7)))))
  const back = new THREE.ExtrudeGeometry(backShape, { depth: 0.024, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 3, curveSegments: 24 })
  back.translate(0, 0, -0.077)
  const caseBack = new THREE.Mesh(back, blackMat)
  caseBack.castShadow = caseBack.receiveShadow = true; outline(caseBack, 0.012); phone.add(caseBack)
  const ring = roundRectShape(CW, CH, CR); ring.holes.push(roundRectShape(CW - 0.1, CH - 0.1, CR - 0.05))
  const rimGeo = new THREE.ExtrudeGeometry(ring, { depth: 0.11, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 3, curveSegments: 24 })
  rimGeo.translate(0, 0, -0.06)
  const rim = new THREE.Mesh(rimGeo, blackMat)
  rim.castShadow = rim.receiveShadow = true; outline(rim, 0.01); phone.add(rim)
  // l'araignée (vue de dos, x est retourné : elle est symétrique, peu importe) : un corps rond, une tête, huit pattes en cordon
  const spider = new THREE.Group(); spider.position.set(0, -0.12, BACK); phone.add(spider)
  const blob3 = (rx, ry, rz, x, y) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), redKnit); m.scale.set(rx, ry, rz); m.position.set(x, y, -rz * 0.6); m.castShadow = true; spider.add(m); return m }
  blob3(0.17, 0.2, 0.05, 0, -0.06); blob3(0.1, 0.09, 0.04, 0, 0.17)
  const LEGS = [[0.09, 0.14, 1.1, 1], [0.12, 0.05, 0.5, 1], [0.12, -0.08, -0.3, -1], [0.09, -0.18, -0.9, -1]] // départ (x, y), direction, pointe vers le haut / le bas
  for (const sd of [-1, 1]) for (const [x, y, a, up] of LEGS) {
    const p0 = V(sd * x, y, -0.03), k = V(sd * (x + Math.cos(a) * 0.29), y + Math.sin(a) * 0.29, -0.035), tip = V(k.x + sd * 0.04, k.y + up * 0.21, -0.03)
    const leg = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p0, p0.clone().lerp(k, 0.5).add(V(0, 0, -0.012)), k, k.clone().lerp(tip, 0.5), tip]), 24, 0.04, 8), redYarn)
    leg.castShadow = true; spider.add(leg)
  }
  // le cordon et l'étoile, posés au sol au-delà du bas du téléphone (le sol est du côté de l'écran : z > 0)
  const cordPts = [V(0.05, -0.95, BACK + 0.01), V(0.07, -1.08, -0.02), V(0.04, -1.22, 0.05), V(0.02, -1.36, 0.07)]
  const cord = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cordPts), 24, 0.016, 6), redYarn); cord.castShadow = true; phone.add(cord)
  const starShape = (R, r0) => { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, rr0 = i % 2 ? r0 : R; i ? sh.lineTo(Math.cos(a) * rr0, Math.sin(a) * rr0) : sh.moveTo(Math.cos(a) * rr0, Math.sin(a) * rr0) } return sh }
  const charm = new THREE.Group(); charm.position.set(0.0, -1.52, 0.07); charm.rotation.z = 0.2; phone.add(charm)
  const starGeo = (R, r0, d) => { const geo = new THREE.ExtrudeGeometry(starShape(R, r0), { depth: d, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.012, bevelSegments: 3 }); geo.translate(0, 0, -d); return geo }
  const star = new THREE.Mesh(starGeo(0.17, 0.09, 0.025), redKnit); star.castShadow = true; outline(star, 0.008); charm.add(star)
  const heart = new THREE.Mesh(starGeo(0.09, 0.05, 0.012), blackMat); heart.position.z = -0.03; charm.add(heart)

  // tombé à l'envers : l'écran contre le sol, le haut du téléphone (l'appareil photo) loin de nous, comme sur ta photo
  // (retourné autour de sa longueur : pour le ramasser, on le retourne autour du même axe, voir main.js)
  phone.rotation.set(-Math.PI / 2, Math.PI, 0)
  phone.position.y = 0.085
  const S = 0.42 // à la taille d'un vrai téléphone : nettement plus petit que le magazine
  g.scale.setScalar(S)
  // quand une notification arrive, l'écran (caché dessous) éclaire le sol autour du téléphone
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 3.3), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, map: canvasTex(128, 192, (c, w, h) => {
    // un rectangle arrondi flou, de la forme du téléphone : la lumière de l'écran qui file sous ses bords
    c.filter = 'blur(14px)'; c.fillStyle = 'rgba(60,120,255,1)'; rr(c, w * 0.22, h * 0.2, w * 0.56, h * 0.6, 20); c.fill()
  }) }))
  halo.rotation.x = -Math.PI / 2; halo.position.y = 0.015; halo.renderOrder = 5; g.add(halo)
  // et de petits traits de vibration dessinés de chaque côté (comme dans une BD), pendant qu'il vibre
  const buzz = new THREE.Group(), buzzMat = new THREE.MeshBasicMaterial({ color: '#231b1d', transparent: true, opacity: 0 })
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
    const x = side * (0.66 + i * 0.12), half = 0.32 - i * 0.07
    const arc = new THREE.QuadraticBezierCurve3(V(x, 0, -half), V(x + side * 0.07, 0, 0), V(x, 0, half))
    buzz.add(new THREE.Mesh(new THREE.TubeGeometry(arc, 16, 0.016, 6), buzzMat))
  }
  buzz.position.y = 0.02; g.add(buzz)
  g.userData = { kit: K, phone, glow, screen, halo, buzz: buzzMat }
  // coins de l'écran dans le monde (pour y coller les applis en HTML)
  g.userData.screenCorners = () => [V(-SCREEN.w / 2, SCREEN.h / 2, 0.049), V(SCREEN.w / 2, SCREEN.h / 2, 0.049), V(-SCREEN.w / 2, -SCREEN.h / 2, 0.049)].map((v) => phone.localToWorld(v))
  return g
}

// ------------------------------------------------------------------ Ch5 : la pelote
export function buildPelote(r = 0.42) {
  const K = kit(), g = new THREE.Group(), ball = new THREE.Group()
  // une seule couleur (écru), les brins dessinés dans la texture : le contour reste un rond net
  const mat = K.ink('#ffffff', { map: woolTex(PASTEL.ecru, 5), rough: 1 })
  ball.add(place(new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28), mat), 0, 0, 0, 0.012))
  ball.position.y = r
  g.add(ball)
  g.userData = { kit: K, ball, r }
  return g
}

// ------------------------------------------------------------------ la personne qui crochète
// Un bonhomme bâton (des traits d'encre, une tête ronde), assis sur une banquette de train, dos aux fenêtres.
// Il crochète sans s'arrêter (la main du crochet fait ses boucles, l'ouvrage bouge un peu) et balance ses jambes.
// userData.update(t) l'anime ; userData.state.kick (0 → 1 → 0) : un coup de pied vers l'avant. Repère : il regarde vers +z ; le sol est en y = 0.
// Construit à l'échelle 1 ; main.js l'agrandit (PERSON_S) pour qu'il soit à la bonne taille à côté de ses affaires.
// Un membre = un trait d'épaisseur constante (cylindre) fermé par deux petites boules de même rayon :
// deux membres qui se touchent partagent la même boule, la jointure reste ronde et nette, comme un coup de stylo.
// (Les capsules étirées d'avant déformaient leurs bouts : genoux cassés, pieds en pâté.)
const LIMB_GEO = { tube: new THREE.CylinderGeometry(1, 1, 1, 16, 1, true).translate(0, 0.5, 0), ball: new THREE.SphereGeometry(1, 16, 12) }
export function limb(r, mat) {
  const m = new THREE.Group()
  const tube = new THREE.Mesh(LIMB_GEO.tube, mat), a = new THREE.Mesh(LIMB_GEO.ball, mat), b = new THREE.Mesh(LIMB_GEO.ball, mat)
  for (const p of [tube, a, b]) { p.castShadow = true; m.add(p) }
  a.scale.setScalar(r); b.scale.setScalar(r)
  m.userData = { r, tube, b }
  return m
}
const UP = new THREE.Vector3(0, 1, 0)
// pose un membre exactement entre deux points
export function setLimb(m, a, b) {
  const d = b.clone().sub(a), L = Math.max(1e-4, d.length()), { r, tube } = m.userData
  m.position.copy(a)
  m.quaternion.setFromUnitVectors(UP, d.divideScalar(L))
  tube.scale.set(r, L, r); m.userData.b.position.y = L
}
// La banquette du train, toute simple : une longue assise et un long dossier d'un seul tenant, sur un socle.
// La personne est assise en x = 0 (vers la gauche du banc), à 0,78 de haut, dossier vers -z.
// C'est de la déco : en couleurs dès le départ (palette chaude), avec son contour. Une barre court en haut du dossier,
// chaque place a son numéro (sur le dossier et sur le socle), et des coussins au crochet sont posés ici et là.
export const BENCH = { x0: -3.2, x1: 4.8, seat: 0.78, front: 0.36, back: -0.6, top: 2.05 }
const SEATS = [-2.7, -1.7, -0.7, 0.3, 1.3, 2.3, 3.3, 4.3] // le milieu de chaque place
function numberTex(n, band) {
  return canvasTex(128, 72, (c, w, h) => {
    c.fillStyle = '#fbf6ee'; rr(c, 3, 3, w - 6, h - 6, 14); c.fill()
    c.fillStyle = band; rr(c, 3, 3, 22, h - 6, 10); c.fill(); c.fillRect(14, 3, 11, h - 6)
    c.strokeStyle = '#8a7f76'; c.lineWidth = 4; rr(c, 3, 3, w - 6, h - 6, 14); c.stroke()
    c.fillStyle = '#5e544d'; c.font = '600 40px "Sour Gummy", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n), 78, h / 2 + 2)
  })
}
// Le point tunisien (point simple) : chaque maille est une petite barre verticale, et le rang de retour fait une chaînette
// horizontale entre les rangs. 8 × 8 mailles par motif, qui se répète.
function tunisianTex(hex) {
  const base = new THREE.Color(hex), N = 8, cs = 32, rnd = seeded(hex.length * 31 + parseInt(hex.slice(1), 16) % 997)
  const col = (k) => `#${base.clone().multiplyScalar(k).getHexString()}`
  return repeat(canvasTex(N * cs, N * cs, (g) => {
    g.fillStyle = col(0.72); g.fillRect(0, 0, N * cs, N * cs) // le fond, entre les mailles
    g.lineCap = 'round'
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const x = c * cs + cs / 2, y = r * cs, j = 0.94 + rnd() * 0.12
      // la barre verticale : une boucle de fil, plus claire en haut à gauche (la lumière)
      g.strokeStyle = col(0.98 * j); g.lineWidth = cs * 0.46
      g.beginPath(); g.moveTo(x - cs * 0.02, y + cs * 0.3); g.lineTo(x + cs * 0.02, y + cs * 0.78); g.stroke()
      g.strokeStyle = col(1.12 * j); g.lineWidth = cs * 0.14
      g.beginPath(); g.moveTo(x - cs * 0.1, y + cs * 0.32); g.lineTo(x - cs * 0.07, y + cs * 0.68); g.stroke()
      // le rang de retour : une chaînette, de petites boucles couchées
      g.strokeStyle = col(0.86 * j); g.lineWidth = cs * 0.2
      g.beginPath(); g.ellipse(x, y + cs * 0.12, cs * 0.36, cs * 0.1, 0, 0, TAU); g.stroke()
    }
  }), 1, 1)
}
// des coordonnées de texture « vues de la face la plus proche » : la maille garde la même taille partout (size : un motif)
function boxUV(geo, size) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)), x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    if (ay >= ax && ay >= az) uv.setXY(i, x / size, z / size)
    else if (ax >= az) uv.setXY(i, z / size, y / size)
    else uv.setXY(i, x / size, y / size)
  }
  uv.needsUpdate = true
  return geo
}
export function buildBench() {
  const K = kit({ cro: 1, tint: 1, inked: true })
  const g = new THREE.Group(), line = 0.005, L = BENCH.x1 - BENCH.x0, mid = (BENCH.x0 + BENCH.x1) / 2
  // la banquette, recouverte de crochet tunisien (point simple), dans ses tons beige-caramel
  const T = 0.5 // un motif de 8 mailles : 0,5 (une maille ≈ 6 cm, banquette à l'échelle 1)
  const seatMat = K.ink('#ffffff', { map: tunisianTex('#cfb495'), rough: 1 }), backMat = K.ink('#ffffff', { map: tunisianTex('#c4a685'), rough: 1 })
  const baseMat = K.ink('#ffffff', { map: tunisianTex('#b0906f'), rough: 1 })
  // le socle, sous les places
  const D = BENCH.front - BENCH.back
  g.add(place(new THREE.Mesh(boxUV(rbox(L - 0.1, BENCH.seat - 0.17, D - 0.12, 0.04), T), baseMat), mid, (BENCH.seat - 0.17) / 2, (BENCH.front + BENCH.back) / 2 - 0.06, line))
  // l'assise
  g.add(place(new THREE.Mesh(boxUV(rbox(L, 0.18, D, 0.07), T), seatMat), mid, BENCH.seat - 0.09, (BENCH.front + BENCH.back) / 2, line))
  // le dossier, un peu penché en arrière
  const H = BENCH.top - BENCH.seat
  const back = new THREE.Group(); back.position.set(mid, BENCH.seat, BENCH.back + 0.09); back.rotation.x = -0.12; g.add(back)
  back.add(place(new THREE.Mesh(boxUV(rbox(L, H, 0.2, 0.08), T), backMat), 0, H / 2, 0, line))
  // la barre de maintien, tout en haut du dossier, sur ses petits pieds
  const metal = K.ink(POLE_COLS[0], { rough: 0.45 }) // la barre du dossier : gris clair, comme les barres du train
  const rail = place(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, L - 0.4, 12), metal), 0, H + 0.12, 0.05, 0.004); rail.rotation.z = Math.PI / 2; back.add(rail)
  for (const x of [-L / 2 + 0.4, -L / 4, 0, L / 4, L / 2 - 0.4]) back.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.14, 8), metal), x, H + 0.05, 0.05, 0.004))
  g.traverse((o) => { o.castShadow = false }) // pas de grande ombre grise sur le sol
  g.userData.kit = K
  return g
}
// un carré de crochet moelleux : coins bien ronds, bord en petites vagues (les mailles), bombé des deux côtés,
// comme un morceau de laine (pas une plaque). bend(x, y, z) le plie (voir drape) ; sans bend, il reste à plat.
export function softSquare(s, puff, bend = (x, y, z) => [x, y, z], N = 72, M = 8) {
  const pos = [], uv = [], idx = []
  const edge = (a) => {
    const c = Math.cos(a), si = Math.sin(a), r = s / (Math.abs(c) ** 3.2 + Math.abs(si) ** 3.2) ** (1 / 3.2)
    return r * (1 + 0.035 * Math.abs(Math.sin(a * 14))) // des festons arrondis (pas des dents)
  }
  const vert = (a, rho, side) => {
    const r = edge(a) * rho, x = Math.cos(a) * r, y = Math.sin(a) * r
    const z = side * puff * Math.sqrt(Math.max(0, 1 - rho * rho)) + 0.012 * Math.sin(x / s * 5.0 + y / s * 2.0) // un peu gondolé
    pos.push(...bend(x, y, z)); uv.push(x / (2 * s) + 0.5, y / (2 * s) + 0.5)
    return pos.length / 3 - 1
  }
  // le bord, commun aux deux faces
  const rim = []; for (let i = 0; i < N; i++) rim.push(vert((i / N) * TAU, 1, 0))
  for (const side of [1, -1]) {
    const center = vert(0, 0, side), rings = [[]]
    for (let j = 1; j < M; j++) { const ring = []; for (let i = 0; i < N; i++) ring.push(vert((i / N) * TAU, j / M, side)); rings.push(ring) }
    rings.push(rim)
    for (let i = 0; i < N; i++) {
      const i2 = (i + 1) % N
      side > 0 ? idx.push(center, rings[1][i], rings[1][i2]) : idx.push(center, rings[1][i2], rings[1][i])
      for (let j = 1; j < M; j++) {
        const a = rings[j][i], b = rings[j][i2], c = rings[j + 1][i], d = rings[j + 1][i2]
        side > 0 ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c)
      }
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx); geo.computeVertexNormals()
  return geo
}

// L'ouvrage tenu par son bord du haut, qui retombe sur les cuisses : il descend tout droit depuis les mains (drop),
// s'arrondit (rayon rb) en partant vers le corps (-z), puis s'étale à plat sur les genoux.
// (le bord du haut, en y = s, est à l'origine : là où les mains le tiennent)
function drape(s, drop, rb) {
  return (x, y, z) => {
    const L = s - y, phi = Math.min(Math.max(L - drop, 0) / rb, Math.PI / 2), flat = Math.max(0, L - drop - rb * Math.PI / 2)
    // la ligne du milieu de l'étoffe, puis l'épaisseur (z) le long de sa normale
    const cy = L <= drop ? -L : -drop - rb * Math.sin(phi), cz = L <= drop ? 0 : -rb + rb * Math.cos(phi)
    return [x, cy - z * Math.sin(phi), cz - flat + z * Math.cos(phi)]
  }
}

// options : bench (sa propre banquette, ou non s'il y en a déjà une dans la scène), ballX (où est posée sa pelote, sur la banquette)
export function buildPerson({ bench: withBench = true, ballX = -0.85 } = {}) {
  // ses affaires à elle (son ouvrage, sa pelote, son crochet) sont en couleurs dès le départ, comme la déco
  const K = kit({ cro: 1, tint: 1, inked: true }), g = new THREE.Group()
  if (withBench) g.add(buildBench())
  // le corps : un des mannequins de sa référence (« La promenade des persos »), sans vêtements
  const body = new THREE.Group(); g.add(body)
  const man = buildMannequin(body)
  // les jambes : le genou qui pivote (il les balance) ; le pied effleure le sol
  const FOOT = V(0, -0.74, 0.03), TOE = V(0, -0.76, 0.2)
  const legs = [-1, 1].map((s) => { const k = new THREE.Object3D(); k.position.set(s * 0.16, 0.86, 0.66); body.add(k); return { k, s } })
  const arms = [-1, 1].map((s) => ({ s, el: V(s * 0.3, 1.42, 0.3) }))
  // l'ouvrage (un granny square en cours), tenu dans les mains, qui retombe sur ses cuisses, et le crochet
  const work = new THREE.Group(); body.add(work)
  const sq = place(new THREE.Mesh(softSquare(0.25, 0.03, drape(0.25, 0.1, 0.07)), K.ink('#ffffff', { map: grannyTex(GRANNY_PALETTES[0], 8), rough: 1 })), 0, 0, 0, 0.008)
  work.add(sq)
  // sa pelote, posée sur la banquette à sa gauche ; le fil remonte jusqu'à sa main gauche (qui le tient tendu)
  const yarn = K.ink('#ffffff', { map: woolTex(PASTEL.ecru, 11), rough: 1 }), BR = 0.15, ballAt = V(ballX, BENCH.seat + BR, 0.05)
  const ball = place(new THREE.Mesh(new THREE.SphereGeometry(BR, 28, 20), yarn), ballAt.x, ballAt.y, ballAt.z, 0.006)
  ball.rotation.set(0.6, 0.4, 0.2); g.add(ball)
  const hook = new THREE.Group(); body.add(hook)
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.42, 8), K.ink('#c8ccd2', { rough: 0.3 })); shaft.position.y = 0.1; hook.add(shaft)
  hook.add(place(new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.12, 4, 8), K.ink(PASTEL.rose, { rough: 0.8 })), 0, -0.02, 0, 0.006))
  // les mains tiennent le haut de l'ouvrage, juste au-dessus des genoux (les cuisses sont à y ≈ 0,86)
  const WORK = V(0, 1.12, 0.6), LEFT = V(-0.2, 0.01, 0), tmp = V(0, 0, 0)
  const state = { kick: 0 }
  // ses vêtements : son pull en granny squares (soleil et lune), un pantalon en velours caramel, des chaussures bordeaux
  const clothes = dress(K, body, { top: 'granny', build: 1.0, fit: 'wide', pants: '#9a6a45', shoes: PAL.bordeaux })
  body.children.forEach((c) => { if (c.userData.cloth) c.visible = false }) // (mannequin nu : plus de vêtements)
  const J = { hip: V(0, 0.82, -0.02), neck: V(0, 2.24, 0.1), head: V(0, 2.47, 0.15) } // (buste allongé : plus grande, plus élancée)
  const fromBall = new THREE.CatmullRomCurve3([ballAt.clone().add(V(0.05, BR * 0.7, 0.03)), V((ballX - 0.32) / 2, BENCH.seat + 0.03, 0.25), V(-0.32, 0.96, 0.5), WORK.clone().add(LEFT)])
  const strand = new THREE.Mesh(new THREE.TubeGeometry(fromBall, 40, 0.011, 5), K.ink(PASTEL.ecru, { rough: 1 })); g.add(strand)
  function update(t, camera) {
    // crocheter : la main droite fait une petite boucle rapide (piquer, jeter le fil, tirer), la gauche tient l'ouvrage
    const w = t * 5.2, loop = V(Math.cos(w) * 0.08, Math.sin(w) * 0.06 + Math.max(0, Math.sin(w * 0.5)) * 0.03, Math.sin(w) * 0.06)
    const wc = WORK.clone().add(V(Math.sin(t * 0.9) * 0.02, Math.sin(t * 1.3) * 0.015, 0))
    work.position.copy(wc); work.rotation.set(Math.sin(t * 0.7) * 0.02, Math.sin(t * 0.5) * 0.03, 0)
    for (const a of arms) {
      const hand = a.s > 0 ? wc.clone().add(V(0.17, 0.04, 0.04)).add(loop) : wc.clone().add(LEFT)
      J['elb' + a.s] = a.el; J['hand' + a.s] = hand
      if (a.s > 0) { hook.position.copy(hand); hook.rotation.set(-0.9 + Math.sin(w) * 0.25, 0, 0.9 + Math.cos(w) * 0.15) }
    }
    J.head.x = Math.sin(t * 0.6) * 0.03
    body.rotation.x = Math.sin(t * 1.1) * 0.012
    // les jambes se balancent, chacune à son tour ; le coup de pied lance la jambe gauche vers l'avant
    for (const l of legs) {
      const sw = Math.sin(t * 3.1 + (l.s > 0 ? 0 : Math.PI)), swing = sw < 0 ? sw * 0.4 : sw * 0.14 // vers l'arrière, peu : le pouf est là
      l.k.rotation.x = l.s < 0 ? swing * (1 - state.kick) - (state.kickA ?? 1.25) * state.kick : swing // le coup de pied : la jambe côté sac
      J['knee' + l.s] = l.k.position
      J['foot' + l.s] = FOOT.clone().applyEuler(l.k.rotation).add(l.k.position)
      J['toe' + l.s] = TOE.clone().applyEuler(l.k.rotation).add(l.k.position)
    }
    man.pose(J, V(0, 0, 1), clothes.shoulderOf); clothes.update(J)
  }
  update(0)
  // pas d'ombre du bonhomme : à sa taille, elle dessinait au sol une grande forme grise qui brouillait la scène
  body.traverse((o) => { o.castShadow = false })
  g.userData = { kit: K, update, state }
  return g
}

// ------------------------------------------------------------------ le fil qui serpente entre les objets
// Il part d'un bout libre, passe près de chaque objet (dans l'ordre des chapitres), fait une petite boucle, et finit dans la pelote :
// le dernier point [x, z, y] remonte et rentre dans la pelote. Quand la pelote bouge (soulevée, survolée, qui grossit),
// le bout du fil la suit : uEndOff = son déplacement, appliqué en douceur sur le dernier mètre du fil.
// En se ré-enroulant, la partie visible raccourcit depuis le bout libre (drawRange).
export function buildThread(points) {
  const end = points[points.length - 1]
  const vtx = {
    key: 'thread-end',
    uniforms: { uEndOff: { value: V(0, 0, 0) }, uEndAt: { value: new THREE.Vector2(end[0], end[1]) } },
    decl: 'uniform vec3 uEndOff;\nuniform vec2 uEndAt;',
    main: 'transformed += uEndOff * (1.0 - smoothstep(0.0, 1.0, distance(position.xz, uEndAt)));',
  }
  const K = kit({ vtx })
  const curve = new THREE.CatmullRomCurve3(points.map(([x, z, y = 0.03]) => V(x, y, z)), false, 'centripetal')
  const SEG = 700, RAD = 6
  const geo = new THREE.TubeGeometry(curve, SEG, 0.024, RAD, false)
  const mesh = new THREE.Mesh(geo, K.ink(PASTEL.ecru, { rough: 1 }))
  mesh.castShadow = true; mesh.receiveShadow = true
  mesh.customDepthMaterial = depthMat(vtx)
  const line = outline(mesh, 0.009)
  const g = new THREE.Group(); g.add(mesh)
  // on ne montre que le fil entre wound et laid (en part de sa longueur, depuis le bout libre) :
  //  - laid : jusqu'où la pelote l'a déjà déposé en roulant (au début, elle roule depuis le bout libre)
  //  - wound : la part déjà ré-enroulée (0 = tout le fil est déroulé, 1 = tout est dans la pelote)
  let wound = 0, laid = 1, start = 0 // start : là où le fil sort de dessous le sac (avant, il est caché dessous)
  const clamp01 = (f) => Math.min(1, Math.max(0, f))
  const span = () => {
    const a = Math.floor(Math.max(wound, start) * SEG) * RAD * 6, b = Math.floor(laid * SEG) * RAD * 6
    geo.setDrawRange(a, Math.max(0, b - a)); line.geometry.setDrawRange(a, Math.max(0, b - a))
    mesh.visible = wound < 0.999 && laid > 0.001
  }
  const setWound = (f) => { wound = clamp01(f); span() }
  const setLaid = (f) => { laid = clamp01(f); span() }
  const setStart = (f) => { start = clamp01(f); span() }
  g.userData = { kit: K, curve, setWound, setLaid, setStart, endOff: vtx.uniforms.uEndOff.value }
  return g
}

// la zone cliquable (invisible) d'un objet
export function hitBox(w, h, d) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial())
  m.visible = false
  m.position.y = h / 2
  return m
}
export { lineMat }