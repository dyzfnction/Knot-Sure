// main.js — le moteur du webdoc : la scène blanche, l'intro (logo qui se crochète, sac qui se déchire),
// la vue plongée sur les objets tombés, le ramassage des objets (chapitres) et le fil qui se ré-enroule.
// Fichiers : main.js (ce fichier) · objects.js (les objets 3D) · look.js (style gravure) · draw.js (dessins au canvas)
//            phone-apps.js (l'écran du téléphone) · ui.js (cartes, frise…) · content.js (tous les textes) · style.css
import './style.css'
import * as THREE from 'three'
import { bakeStitches } from './look.js'
import { buildLogo, buildBag, buildHook, buildCatalogue, CAT_SPREADS, buildScrapbook, buildPhone, buildPelote, buildThread, buildPerson, BENCH, hitBox, V } from './objects.js'
import { WIN, tickSun } from './train.js'
import { buildTrainLife } from './decor.js'
import { buildRame } from './rame.js'
import { createPhoneApps } from './phone-apps.js'
import { CHAPTERS, TIMELINE } from './content.js'
import { TAU, seeded } from './draw.js'
import { UI, RM } from './ui.js'
import logoUrl from './assets/img/logo-knot-sure-2l.svg' // le logo du dossier (KNOT / SURE?), extrait du PDF
import gravureUrl from './assets/img/gravures/planche-p7.jpg'

const SPEED = RM ? 0.3 : 1

// ---------------------------------------------------------------- rendu : un studio tout blanc
const renderer = new THREE.WebGLRenderer({ antialias: true })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFShadowMap
renderer.localClippingEnabled = true
document.body.prepend(renderer.domElement)

const scene = new THREE.Scene()
scene.background = new THREE.Color('#ffffff')
scene.add(new THREE.HemisphereLight('#ffffff', '#ece8e4', 1.7))
// la lumière blanche du studio (les ombres douces) ; le soleil des fenêtres du train n'est qu'un effet de lumière (train.js)
const sun = new THREE.DirectionalLight('#ffffff', 1.9)
sun.position.set(-3.5, 9, 5)
sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048)
Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 30 })
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02
scene.add(sun)
// le sol : invisible, il ne garde que les ombres douces (aucune texture)
// (il n'écrit pas sa profondeur : sinon, imprécise sur un si grand plan, elle masquait par endroits les taches de soleil)
const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.13, depthWrite: false }))
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true
scene.add(floor)
// le sol du train : un beige-gris uni (style clay de sa référence) (sans lumière ni texture), sous les ombres douces ; il apparaît avec le sol des ombres
const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshBasicMaterial({ color: '#d4bc9c', transparent: true, opacity: 0, depthWrite: false }))
ground.rotation.x = -Math.PI / 2; ground.position.y = -0.002; ground.renderOrder = -1
scene.add(ground)
// les taches de soleil des fenêtres, sur le sol
// taches de soleil au sol retirées (2026-12-11, « enlève les carrés jaunes ») : buildSunFloor reste dans train.js

const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100)
const camTarget = V(0, 1.3, 0)

// ---------------------------------------------------------------- les poses de caméra
const FOV_T = Math.tan(THREE.MathUtils.degToRad(15)) // tan(fov / 2)
const DIR_OVER = V(0, 0.79, 0.62).normalize() // vue plongée : penchée, pas complètement au-dessus
const DIR_FOCUS = V(0, 0.68, 0.73).normalize()
const DIR_SIDE = V(0.6, 0.8, 0).normalize()
const poses = {
  // le logo, posé au sol ; on garde de la place en bas pour la petite phrase et le pop-up
  logo: () => {
    const { W, H } = logo.userData, top = 0.9, bottom = 1.7
    const d = Math.max((W / 2 + 1.6) / (FOV_T * camera.aspect), (H + top + bottom) / (2 * FOV_T))
    const ty = (H + top - bottom) / 2
    return { pos: V(0, ty + d * 0.05, d), target: V(0, ty, 0) }
  },
  // le sac tenu par ses anses : on le voit en entier, et grand
  front: () => { const d = Math.max(2.75 / FOV_T, (camera.aspect < 0.8 ? 1.7 : 2.6) / (FOV_T * camera.aspect)); return { pos: V(0, 3.15, d), target: V(0, 2.85, 0) } },
  // la personne qui crochète et son sac, vus de face (un peu de côté)
  person: () => {
    // de trois-quarts, un peu en hauteur : on voit ses mains qui crochètent, et le sac à côté de ses pieds
    const target = V(PERSON.x, 2.3, PERSON.z).addScaledVector(FWD, 1.3)
    const d = Math.max(3.2 / FOV_T, (camera.aspect < 0.8 ? 2.6 : 3.8) / (FOV_T * camera.aspect))
    const dir = FWD.clone().multiplyScalar(0.75).addScaledVector(SIDE, 0.75); dir.y = 0.55
    return { pos: target.clone().addScaledVector(dir.normalize(), d), target }
  },
  over: () => {
    // écran en hauteur (mobile) : on regarde depuis le côté, les objets se lisent de haut en bas
    if (camera.aspect < 0.8) { const d = Math.max(3.9 / FOV_T, 2.25 / (FOV_T * camera.aspect)); return { pos: DIR_SIDE.clone().multiplyScalar(d).add(V(-0.6, 0, 0)), target: V(-0.6, 0, 0) } }
    // (toujours le même angle sur les objets : la personne, au fond à gauche, peut sortir de l'image ;
    // on vise le milieu de l'ensemble, du sac (x ≈ -5) à la pelote (x ≈ 3,8), pour qu'il soit centré)
    const t = V(-0.6, 0, -0.05), d = Math.max(10.6, 5.1 / (FOV_T * camera.aspect)); return { pos: DIR_OVER.clone().multiplyScalar(d).add(t), target: t }
  },
  focus: (i) => {
    const o = items[i], p = o.holder.position.clone(), lift = o.lift
    const d = [3.9, 4.4, 4.4, 1.9, 4.2][i] * Math.max(1, 0.85 / camera.aspect)
    const target = p.clone().add(V(0, lift + (i === 3 ? 0.1 : 0.15), 0))
    return { pos: target.clone().addScaledVector(DIR_FOCUS, d), target }
  },
}
function setPose(p) { camera.position.copy(p.pos); camTarget.copy(p.target); camera.lookAt(camTarget) }

// décalage de l'image quand une carte est affichée (à gauche sur ordinateur, en bas sur mobile)
const shift = { x: 0, y: 0, tx: 0, ty: 0 }
function applyShift() {
  const w = innerWidth, h = innerHeight
  camera.setViewOffset(w, h, -Math.round(w * shift.x), Math.round(h * shift.y), w, h)
  camera.updateProjectionMatrix()
}
function fit() {
  renderer.setSize(innerWidth, innerHeight)
  camera.aspect = innerWidth / innerHeight
  applyShift()
  if (state === 'explore' && !busy) setPose(poses.over())
  // pendant le crochetage, les mailles sont calées sur l'écran : si la fenêtre change, on finit le logo d'un coup
  if (state === 'intro' && logo && !bagPhase && !skipped) { setPose(poses.logo()); }
}

// ---------------------------------------------------------------- petites animations (tweens)
const tweens = new Set()
const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)
const easeOut = (x) => 1 - Math.pow(1 - x, 3)
const easeIn = (x) => x * x * x
const easeBack = (x) => 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2)
const linear = (x) => x
function tween(ms, fn, ease = easeInOut) {
  return new Promise((res) => tweens.add({ t0: performance.now(), d: Math.max(1, ms * SPEED), fn, ease, res }))
}
const wait = (ms) => tween(ms, () => {}, linear)
function stepTweens(now) {
  for (const t of [...tweens]) {
    const k = Math.min(1, Math.max(0, (now - t.t0) / t.d)) // l'image peut dater d'un peu avant le début du tween
    t.fn(t.ease(k), k)
    if (k >= 1) { tweens.delete(t); t.res() }
  }
}
function fly(p, ms, ease = easeInOut) {
  const p0 = camera.position.clone(), t0 = camTarget.clone()
  return tween(ms, (e) => { camera.position.lerpVectors(p0, p.pos, e); camTarget.lerpVectors(t0, p.target, e) }, ease)
}
// L'état des objets (voir look.js) : dessinés → crochetés (après le chapitre du crochet) → en couleurs (après le catalogue).
// Chaque passage se fait maille par maille, sur tous les objets et le fil en même temps.
const look = { cro: 0, tint: 0 }
// (la déco, la personne et ses affaires sont en couleurs dès le départ : seuls les éléments du sac changent)
const lookKits = () => [...items.map((o) => o.kit), thread.userData.kit, bag.userData.kit]
function lookTo(key, ms) {
  const set = key === 'cro' ? 'setCro' : 'setTint', from = look[key]
  look[key] = 1
  return tween(ms, (e) => { const v = from + (1 - from) * e; lookKits().forEach((k) => k[set](v)) }, linear)
}
async function nextLook() {
  if (items[0].done && look.cro < 1) await lookTo('cro', 5200)
  if (items[0].done && items[1].done && look.tint < 1) { await wait(500); await lookTo('tint', 5200); ui.setTint(1) }
}

// ---------------------------------------------------------------- interface
let state = 'intro', busy = true, skipped = false
const ui = new UI({ onStart: () => openBag(), onSkip: () => skipIntro(), onPick: (i) => openChapter(i) })

// ---------------------------------------------------------------- les objets
// Disposés au sol dans l'ordre des chapitres ; le fil passe près de chacun, fait une boucle et finit dans la pelote.
const LAYOUT = [
  { x: -3.3, z: 0.95, ry: 0.25, lift: 0.35, hit: [1.3, 0.35, 0.5] },
  { x: -1.55, z: -0.85, ry: -0.18, lift: 0.35, hit: [1.2, 0.3, 1.6] },
  { x: 0.15, z: 0.85, ry: 0.12, lift: 0.35, hit: [1.35, 0.35, 1.15] },
  { x: 1.75, z: -0.8, ry: -0.22, lift: 0.55, hit: [0.6, 0.3, 0.95] },
  { x: 3.35, z: 0.55, ry: 0, lift: 0.45, hit: [1, 0.95, 1] },
]
// le dernier point remonte et rentre dans la pelote ([x, z, hauteur]) : le fil la touche
const THREAD = [[-3.55, -0.05], [-3.75, 0.45], [-4.35, 0.7], [-4.8, 1.2], [-4.45, 1.8], [-3.6, 1.75], [-2.8, 1.65], [-2.15, 1.1], [-2.3, 0.2], [-2.55, -0.6], [-2.45, -1.75], [-1.5, -1.98], [-0.75, -1.5],
  [-0.6, -0.5], [-0.2, -0.15], [0.25, -0.45], [-0.05, -0.85], [-0.45, -0.45], [-0.7, 0.3], [-0.78, 1.5], [0.2, 1.78], [1.0, 1.38], [1.05, 0.35],
  [1.0, -1.0], [1.2, -1.75], [2.0, -1.88], [2.45, -1.2], [2.55, -0.2], [2.85, 0.35], [3.04, 0.5, 0.05], [3.12, 0.52, 0.12], [3.24, 0.54, 0.3]]

const items = [] // { holder, model, kit, lift, done }
let logo, bag, thread, phone, phoneApps, pelote, person, life, rame
// la personne qui crochète, assise au fond à gauche sur la banquette du train, de face, dos à la fenêtre ;
// son sac est posé à ses pieds. Elle est à la taille de ses affaires (PERSON_S), donc grande : sa tête sort de l'image.
const PERSON = { x: -5.0, z: -3.4, ry: 0 }, PERSON_S = 2.0, BAG_S = 0.6, BAG_AT = 2.9, BAG_SIDE = -0.75, BAG_TIP = 1.52, HOOK_S = 0.5
WIN.uWinZ.value = PERSON.z + (BENCH.back - 0.12) * PERSON_S
// le coup de pied : le bout du pied vient juste toucher l'arrière du sac (sans passer au travers).
// Repère de la personne : genou à z 0,66, tibia de 0,78, pied de 0,17 ; le sac debout fait ~0,22 d'épaisseur de chaque côté.
const KICK_A = (() => { const back = (BAG_AT - 0.24) / PERSON_S - 0.66; let a = 0; while (Math.sin(a) * 0.78 + Math.cos(a) * 0.17 < back && a < 1.3) a += 0.01; return a })() // la fenêtre, juste derrière le dossier
const FWD = V(Math.sin(PERSON.ry), 0, Math.cos(PERSON.ry)), SIDE = V(Math.cos(PERSON.ry), 0, -Math.sin(PERSON.ry))
// le sac debout (a = 0) ou tombé sur le côté droit (a = BAG_TIP), en pivotant sur le coin du bas, à droite :
// son ouverture se tourne vers les objets, et tout ce qu'il contient glisse vers la droite.
// Souple, il ne reste pas sur la tranche : en touchant le sol, il roule sur le dos (le devant vers le haut).
const qTip = new THREE.Quaternion(), qRoll = new THREE.Quaternion(), AX_Y = V(0, 1, 0), AX_Z = V(0, 0, 1)
function bagTip(a, flop = a / BAG_TIP) {
  const base = V(PERSON.x, 0, PERSON.z).addScaledVector(FWD, BAG_AT).addScaledVector(SIDE, BAG_SIDE) // devant son pied gauche
  const edge = base.clone().addScaledVector(SIDE, (bag.userData.W / 2) * BAG_S)
  const roll = Math.min(1, Math.max(0, (a / BAG_TIP - 0.7) / 0.3)) ** 2
  bag.quaternion.setFromAxisAngle(AX_Y, PERSON.ry).multiply(qTip.setFromAxisAngle(AX_Z, -a)).multiply(qRoll.setFromAxisAngle(AX_Y, -1.35 * roll))
  bag.position.copy(base.sub(edge).applyAxisAngle(FWD, -a).add(edge))
  bag.position.y -= roll * ((bag.userData.W - bag.userData.D * 0.7) / 2) * BAG_S // à plat sur le dos, il est moins haut
  // en s'affalant, il pivote un peu sur le sol : son ouverture se tourne vers le bas à droite, là où part le fil
  const yaw = -0.55 * roll
  bag.quaternion.premultiply(qRoll.setFromAxisAngle(AX_Y, yaw))
  edge.y = bag.position.y; bag.position.sub(edge).applyAxisAngle(AX_Y, yaw).add(edge)
  bag.userData.flop.value = Math.max(0, flop) * (1 - roll) // sur la tranche, ses anses retombent ; à plat, elles sont au sol
}
const bagMouth = () => { bag.updateMatrixWorld(true); return bag.localToWorld(V(0, bag.userData.top * 0.92, 0)) }
let wound = 0 // part du fil déjà ré-enroulée
const tmpV = V(0, 0, 0), ballRest = V(LAYOUT[4].x, 0.42, LAYOUT[4].z) // la pelote au repos (rayon 0,42)

async function build() {
  // les textes dessinés sur les objets (scrapbook, écran du téléphone) ont besoin de Sour Gummy déjà chargée
  // (mais on n'attend pas plus de 2,5 s : si le réseau est lent, la page démarre quand même)
  const fonts = Promise.all(['400', '600'].map((w) => document.fonts.load(`${w} 40px "Sour Gummy"`))).catch(() => {})
  await Promise.race([fonts, new Promise((r) => setTimeout(r, 2500))])
  const models = [buildHook(), buildCatalogue(), await buildScrapbook(gravureUrl), buildPhone(), buildPelote()]
  phone = models[3]; pelote = models[4]
  models[0].scale.setScalar(HOOK_S) // un crochet à sa vraie taille (celui qu'elle tient dans la main)
  // chaque objet reçoit sa grille de mailles, collée à sa surface (look.js)
  models.forEach((m) => bakeStitches(m))
  models.forEach((model, i) => {
    const L = LAYOUT[i], holder = new THREE.Group()
    holder.position.set(L.x, 0, L.z); holder.rotation.y = L.ry
    holder.add(model)
    const hb = hitBox(...L.hit); hb.userData.i = i; holder.add(hb)
    scene.add(holder)
    // sa hauteur (pour passer par-dessus quand on en déplace un autre)
    const h = new THREE.Box3().setFromObject(model).max.y
    items.push({ holder, model, hb, kit: model.userData.kit, lift: L.lift, done: false, stored: false, h, base: holder.position.clone() })
  })
  person = buildPerson(); bakeStitches(person); person.userData.state.kickA = KICK_A; person.position.set(PERSON.x, 0, PERSON.z); person.rotation.y = PERSON.ry; person.scale.setScalar(PERSON_S); person.visible = false; scene.add(person)
  // la vie du train : les barres, la paroi et ses panneaux, les autres passagers (decor.js)
  life = buildTrainLife({ P: PERSON, S: PERSON_S }); bakeStitches(life.group); life.group.visible = false; scene.add(life.group)
  rame = buildRame({ P: PERSON, S: PERSON_S }); rame.group.visible = false; scene.add(rame.group)
  bag = buildBag(); bakeStitches(bag); bag.scale.setScalar(BAG_S); bag.visible = false; scene.add(bag)
  bag.userData.body.scale.z = 0.7; bagTip(BAG_TIP)
  const m = bagMouth()
  thread = buildThread([[m.x, m.z], ...THREAD]); bakeStitches(thread); scene.add(thread)
  logo = await buildLogo(logoUrl); bakeStitches(logo); logo.position.set(0, logo.userData.H / 2 + 0.005, 0); scene.add(logo)
  phoneApps = createPhoneApps(); document.body.append(phoneApps.el)
}

// ---------------------------------------------------------------- l'intro
// Le logo apparaît d'un petit « pop » doux, puis il flotte tranquillement, comme suspendu à un fil.
let bagPhase = false, logoFloat = false, logoBase = 0
async function intro() {
  floor.material.opacity = 0; ground.material.opacity = 0
  setPose(poses.logo())
  items.forEach((o) => { o.holder.visible = false })
  thread.visible = false; person.visible = false; bag.visible = false
  ui.showSkip(true)
  logoBase = logo.position.y
  logo.scale.setScalar(0.01)
  await wait(250); if (skipped) return
  logoFloat = true
  tween(800, (e) => { floor.material.opacity = 0.13 * e })
  await tween(750, (e) => logo.scale.setScalar(Math.max(0.01, e)), easeBack); if (skipped) return
  await wait(300)
  if (skipped || bagPhase) return
  ui.showPop(true)
}

// 3. on ouvre le sac : il arrive, la couture d'un coin lâche, les objets sortent un par un et le sac se vide
async function openBag() {
  if (state !== 'intro') return
  bagPhase = true
  ui.showSkip(true)
  logoFloat = false
  const lp0 = logo.position.clone()
  tween(1000, (e) => { logo.position.y = lp0.y + e * 7 }, easeIn).then(() => { logo.visible = false })
  // 1. on découvre la personne qui crochète, son sac posé à ses pieds (le fil de son ouvrage y descend)
  const { body, sway: soft } = bag.userData
  body.scale.z = 1.3; bagTip(0); bag.visible = true; person.visible = true; life.group.visible = true; rame.group.visible = true
  person.scale.setScalar(0.01); bag.scale.setScalar(0.01)
  fly(poses.person(), 1500)
  await wait(500); if (skipped) return
  tween(700, (e) => { person.scale.setScalar(Math.max(0.01, e * PERSON_S)); bag.scale.setScalar(Math.max(0.01, e * BAG_S)) }, easeBack)
  tween(900, (e) => { ground.material.opacity = e }) // le sol beige du train (le logo, lui, reste sur blanc)
  await wait(2600); if (skipped) return
  await spill(); if (skipped) return
  startExplore()
}

// 2. en balançant les jambes, elle donne un coup de pied dans le sac : il vacille, puis se renverse sur le côté
// 3. tout ce qu'il contient en sort en même temps ; la pelote d'abord, qui roule en déroulant le fil.
// Les objets ne se traversent pas (solid) : ceux qui se croisent s'écartent, la pelote les pousse en passant.
async function spill() {
  const { body, sway: soft } = bag.userData, ps = person.userData.state
  await tween(260, (e) => { ps.kick = e }, easeOut); if (skipped) return
  tween(600, (e) => { ps.kick = 1 - e }, easeInOut)
  await tween(380, (e, k) => { bagTip(-Math.sin(k * Math.PI) * 0.12, 0); soft.value = Math.sin(k * Math.PI) * 0.1 }, linear); if (skipped) return
  fly(poses.over(), 2800)
  tween(1800, (e) => { body.scale.z = 1.3 - 0.6 * e }, easeInOut) // il se vide, il s'aplatit
  await tween(650, (e) => { bagTip(BAG_TIP * e); soft.value = -Math.sin(e * Math.PI) * 0.12 }, easeIn); if (skipped) return
  tween(380, (e, k) => bagTip(BAG_TIP - Math.sin(k * Math.PI) * 0.12, 1), linear) // il rebondit un peu en touchant le sol
  const ORDER = [3, 1, 4, 2, 0], rnd = seeded(77)
  items.forEach((o) => { o.holder.visible = false; o.stored = false; o.exiting = true })
  solid = true
  const falls = items.map((o, i) => (async () => {
    await wait(ORDER[i] * 110); if (skipped) return
    const mouth = bagMouth().addScaledVector(FWD, (ORDER[i] - 2) * 0.12)
    o.holder.visible = true; o.base.copy(mouth); o.holder.position.copy(mouth); o.holder.scale.setScalar(0.42)
    o.holder.rotation.set(rnd() * 0.6, rnd() * TAU, 0.3 + rnd())
    if (i === 4) { o.exiting = false; o.holder.position.y = 0; o.holder.scale.setScalar(0.8); return rollPelote(o) }
    // il glisse hors du sac et rebondit…
    const land = mouth.clone().addScaledVector(SIDE, 0.6 + rnd() * 0.6).addScaledVector(FWD, (ORDER[i] - 2) * 0.3), r0 = o.holder.rotation.clone()
    land.y = 0
    await tween(480, (e, k) => {
      o.base.set(mouth.x + (land.x - mouth.x) * k, mouth.y * (1 - k) + Math.sin(k * Math.PI) * 0.3, mouth.z + (land.z - mouth.z) * k)
      o.holder.rotation.set(r0.x * (1 - k), r0.y + k * 1.5, r0.z * (1 - k))
      o.holder.scale.setScalar(0.42 + 0.38 * k)
    }, linear); if (skipped) return
    o.exiting = false
    // …puis glisse jusqu'à sa place
    const p2 = o.holder.position.clone(), ry = o.holder.rotation.y, L = LAYOUT[i]
    await tween(1300, (e, k) => {
      o.base.set(p2.x + (L.x - p2.x) * e, Math.abs(Math.sin(k * Math.PI * 2)) * 0.25 * (1 - k), p2.z + (L.z - p2.z) * e)
      o.holder.rotation.set(0, ry + (L.ry - ry) * e, 0)
      o.holder.scale.setScalar(0.8 + 0.2 * e)
    }, easeOut)
  })())
  await Promise.all(falls)
  solid = false; items.forEach((o) => { o.exiting = false; o.base.copy(o.holder.position) })
  if (skipped) return
  await wait(300)
}

// ---------------------------------------------------------------- les objets ne se traversent pas
// Chacun occupe un disque au sol (FOOT : son rayon). Pendant que les objets tombent (solid), on part des
// positions voulues (o.base), puis on écarte ceux qui se chevauchent ; la pelote qui roule ne dévie pas (elle
// pousse les autres), et personne n'entre dans le sac couché. Quand plus rien ne se touche, l'écart disparaît.
const FOOT = [0.55, 0.68, 0.57, 0.42, 0.42]
let solid = false
const bagDisc = () => { const c = bag.userData.body.getWorldPosition(V(0, 0, 0)); return { x: c.x, z: c.z, r: 0.62 } }
// la pelote contre un objet : on prend la vraie forme de l'objet (un rectangle tourné, celui de sa zone de clic),
// pas un disque, sinon elle mord sur ses coins en passant à côté
function pushFromBall(i, p, b) {
  const o = items[i], [hx, , hz] = LAYOUT[i].hit, ry = o.holder.rotation.y, c = Math.cos(ry), s = Math.sin(ry)
  const r = pelote.userData.r * items[4].holder.scale.x + 0.03
  // le centre de la pelote dans le repère de l'objet
  const dx = b.x - p.x, dz = b.z - p.z, lx = c * dx - s * dz, lz = s * dx + c * dz
  const qx = Math.max(-hx / 2, Math.min(hx / 2, lx)), qz = Math.max(-hz / 2, Math.min(hz / 2, lz))
  let nx = lx - qx, nz = lz - qz, d = Math.hypot(nx, nz), over
  if (d > 1e-4) { over = r - d; nx /= d; nz /= d } // dehors : vers la pelote
  else if (hx / 2 - Math.abs(lx) < hz / 2 - Math.abs(lz)) { nx = Math.sign(lx) || 1; nz = 0; over = r + hx / 2 - Math.abs(lx) } // dedans
  else { nx = 0; nz = Math.sign(lz) || 1; over = r + hz / 2 - Math.abs(lz) }
  if (over <= 0) return
  // on repasse en repère du monde, et l'objet s'écarte (la pelote, elle, suit son fil)
  const wx = c * nx + s * nz, wz = -s * nx + c * nz
  p.x -= wx * over; p.z -= wz * over
}
function separate() {
  const P = items.map((o, i) => (i === 4 ? { x: o.holder.position.x, z: o.holder.position.z } : { x: o.base.x, z: o.base.z }))
  const on = items.map((o, i) => o.holder.visible && !o.stored && (i === 4 || o.base.y < 0.35))
  const B = bagDisc()
  for (let it = 0; it < 4; it++) {
    for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) {
      if (!on[i] || !on[j]) continue
      if (j === 4) { pushFromBall(i, P[i], P[4]); continue }
      const dx = P[j].x - P[i].x, dz = P[j].z - P[i].z, d = Math.hypot(dx, dz) || 1e-4, over = FOOT[i] + FOOT[j] - d
      if (over <= 0) continue
      const wi = i === 4 ? 0 : 1, wj = j === 4 ? 0 : 1, w = wi + wj || 1
      P[i].x -= (dx / d) * over * (wi / w); P[i].z -= (dz / d) * over * (wi / w)
      P[j].x += (dx / d) * over * (wj / w); P[j].z += (dz / d) * over * (wj / w)
    }
    for (let i = 0; i < 4; i++) {
      if (!on[i] || items[i].exiting) continue
      const dx = P[i].x - B.x, dz = P[i].z - B.z, d = Math.hypot(dx, dz) || 1e-4, over = FOOT[i] * 0.7 + B.r - d
      if (over > 0) { P[i].x += (dx / d) * over; P[i].z += (dz / d) * over }
    }
  }
  items.forEach((o, i) => { if (i !== 4 && o.holder.visible) o.holder.position.set(P[i].x, o.base.y, P[i].z) })
}

// La pelote (comme dans ton dossier) sort du sac renversé et roule sur le sol jusqu'à sa place, en laissant traîner
// le fil derrière elle : il part du sac (relié à l'ouvrage) et passe près de chaque objet, dans l'ordre des chapitres.
let rolling = false
const rollAxis = V(0, 0, 0), rollQ = new THREE.Quaternion()
// fait rouler la pelote d'un point à l'autre : elle tourne d'autant qu'elle avance
function rollStep(o, p, prev) {
  const d = p.clone().sub(prev), dist = d.length(), r = o.model.userData.r * o.holder.scale.x
  if (dist > 1e-5) { rollAxis.set(d.z, 0, -d.x).normalize(); rollQ.setFromAxisAngle(rollAxis, dist / r); o.model.userData.ball.quaternion.premultiply(rollQ) }
  o.holder.position.copy(p); prev.copy(p)
}
async function rollPelote(o) {
  const { curve, setLaid, setWound } = thread.userData
  const p0 = o.holder.position.clone(), s0 = curve.getPointAt(0), prev = p0.clone(), p = V(0, 0, 0), s1 = o.holder.scale.x
  p0.y = 0
  setWound(0); setLaid(0); thread.userData.endOff.set(0, 0, 0); thread.visible = true; rolling = true
  o.holder.rotation.set(0, 0, 0); o.holder.position.y = 0
  // elle sort du sac en roulant jusqu'au début du fil
  await tween(450, (e) => {
    o.holder.scale.setScalar(s1 + (1 - s1) * e)
    rollStep(o, p.set(p0.x + (s0.x - p0.x) * e, 0, p0.z + (s0.z - p0.z) * e), prev)
  }, easeOut); if (skipped) return
  // puis le long du fil, qui apparaît derrière elle
  const END = 0.975
  await tween(5200, (e) => {
    const t = e * END
    p.copy(curve.getPointAt(t)); p.y = 0
    rollStep(o, p, prev)
    setLaid(t)
  }, easeInOut); if (skipped) return
  // les derniers centimètres : elle se pose à sa place, le fil rentre dedans
  const L = LAYOUT[4], pa = o.holder.position.clone()
  await tween(500, (e) => {
    rollStep(o, p.set(pa.x + (L.x - pa.x) * e, 0, pa.z + (L.z - pa.z) * e), prev)
    setLaid(END + (1 - END) * e)
  }, easeOut)
  rolling = false
}

function skipIntro() {
  if (state !== 'intro' || !logo) return // (pas encore construit)
  skipped = true
  tweens.clear()
  ui.showPop(false)
  floor.material.opacity = 0.13; ground.material.opacity = 1
  logo.visible = false
  bag.visible = true; bag.scale.setScalar(BAG_S); bag.userData.body.scale.z = 0.7; bag.userData.sway.value = 0; bagTip(BAG_TIP)
  person.visible = true; person.scale.setScalar(PERSON_S); person.userData.state.kick = 0; life.group.visible = true; rame.group.visible = true
  items.forEach((o, i) => {
    const L = LAYOUT[i]
    o.holder.visible = true; o.holder.position.set(L.x, 0, L.z); o.holder.rotation.set(0, L.ry, 0); o.holder.scale.setScalar(1)
    o.base.copy(o.holder.position); o.exiting = false; o.stored = false
  })
  solid = false
  thread.visible = true; thread.userData.setWound(0); thread.userData.setLaid(1); rolling = false
  setPose(poses.over())
  startExplore()
}

function startExplore() {
  state = 'explore'; busy = false
  ui.showSkip(false); ui.showPop(false)
  life.start() // les arrêts du train commencent
  updateHint()
}

// ---------------------------------------------------------------- les chapitres : ramasser un objet
const nextIndex = () => items.findIndex((o) => !o.done)
function updateHint() {
  const n = nextIndex()
  if (n < 0) { ui.setHint(state === 'packed' ? 'Clique sur le sac pour tout ressortir' : 'Glisse tes affaires dans le sac pour les ranger'); return }
  const c = CHAPTERS[n]
  const started = items.some((o) => o.done)
  ui.setHint(started ? `Objet suivant : ${c.label.toLowerCase()}` : `Ramasse ${c.label.toLowerCase()} pour commencer`)
}

async function openChapter(i) {
  if (busy || state !== 'explore') return
  busy = true
  ui.setHint(''); ui.tip(null); renderer.domElement.style.cursor = ''
  const o = items[i], ch = CHAPTERS[i], isPhone = i === 3, book = i === 1 ? o.model.userData.book : null
  const mobile = innerWidth < 900
  shift.tx = mobile ? 0 : 0.17; shift.ty = mobile ? 0.3 : 0.02
  // l'objet se soulève (le téléphone, tombé à l'envers, se retourne sur le côté et se redresse vers nous), la caméra s'approche
  const y0 = o.model.position.y
  tween(1100, (e) => {
    o.model.position.y = y0 + (o.lift - y0) * e
    // le téléphone se retourne autour de sa longueur (un petit saut) et finit penché vers nous
    if (isPhone) { o.model.rotation.set(0.72 * e, 0, Math.PI * e); o.model.position.y += Math.sin(e * Math.PI) * 0.2 }
    if (i === 4) o.model.rotation.y = e * 0.6
  }, easeInOut)
  if (book) book.setSpread(1) // le catalogue s'ouvre
  await fly(poses.focus(i), 1300)
  if (isPhone) { phoneOn = true; phoneApps.show(ch.cards[0].app) }
  const n = ch.cards.length
  ui.setTint(look.tint)
  const r = await ui.playCards(i, (k) => {
    if (isPhone) { phoneApps.show(ch.cards[k].app); phoneApps.notify(TIMELINE.filter((m) => m.card[0] === i && m.card[1] === k)) }
    if (book) book.setSpread(CAT_SPREADS[k] ?? CAT_SPREADS.at(-1))
  })
  if (book) book.setSpread(0)
  if (isPhone) { phoneOn = false; phoneApps.stop() }
  if (r === 'done') o.done = true
  shift.tx = 0; shift.ty = 0
  tween(1000, (e) => {
    o.model.position.y = o.lift + (0 - o.lift) * e
    if (isPhone) { o.model.rotation.set(0.72 * (1 - e), 0, Math.PI * (1 - e)); o.model.position.y += Math.sin(e * Math.PI) * 0.2 }
    if (i === 4) o.model.rotation.y = 0.6 * (1 - e)
  }, easeInOut)
  await fly(poses.over(), 1300)
  // le fil qui se ré-enroule et les textures qui apparaissent se jouent en fond : on peut déjà ramasser l'objet suivant
  if (r === 'done') rewind().then(nextLook)
  busy = false
  updateHint()
}

// le fil se ré-enroule dans la pelote : un cinquième du fil par chapitre terminé
async function rewind() {
  const count = items.filter((o) => o.done).length, from = wound, to = count / items.length
  if (to <= from) return
  wound = to
  const pk = pelote.userData
  await tween(1600, (e) => {
    const f = from + (to - from) * e
    thread.userData.setWound(f)
    pk.ball.rotation.x += 0.06
    pk.ball.scale.setScalar(1 + 0.22 * f)
    pk.ball.position.y = pk.r * (1 + 0.22 * f)
  }, easeInOut)
  if (count === items.length) ui.toast('Tout a repris ses couleurs : la pelote est refermée. Range tes affaires dans le sac, ou rouvre un objet d\'un clic.', 8000)
}

// ---------------------------------------------------------------- survol et clic
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2()
function hitAt(x, y) {
  ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1)
  ray.setFromCamera(ndc, camera)
  const hit = ray.intersectObjects(items.filter((o) => o.holder.visible && !o.stored).map((o) => o.hb), false)[0]
  return hit ? hit.object.userData.i : -1
}
const floorPlane = new THREE.Plane(V(0, 1, 0), 0)
function floorAt(x, y) {
  ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1)
  ray.setFromCamera(ndc, camera)
  return ray.ray.intersectPlane(floorPlane, V(0, 0, 0))
}
const allDone = () => items.every((o) => o.done)
let down = null, hover = -1, drag = null
renderer.domElement.addEventListener('pointerdown', (e) => {
  down = { x: e.clientX, y: e.clientY, i: state === 'explore' && !busy && allDone() ? hitAt(e.clientX, e.clientY) : -1 }
})
renderer.domElement.addEventListener('pointerup', (e) => {
  if (drag) { release(drag); drag = null; down = null; return }
  if (!down) return
  const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y); down = null
  if (moved > 8 || busy) return
  if (state === 'packed') { if (onBag(e.clientX, e.clientY)) respill(); return }
  if (state !== 'explore') return
  const i = hitAt(e.clientX, e.clientY)
  if (i >= 0) openChapter(i)
})
renderer.domElement.addEventListener('pointermove', (e) => {
  if (down && down.i >= 0 && !drag && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) startDrag(down.i)
  if (drag) { moveDrag(e.clientX, e.clientY); return }
  if (state === 'packed' && !busy) { renderer.domElement.style.cursor = onBag(e.clientX, e.clientY) ? 'pointer' : ''; return }
  if (busy || state !== 'explore') { hover = -1; return }
  hover = hitAt(e.clientX, e.clientY)
  renderer.domElement.style.cursor = hover >= 0 ? (allDone() ? 'grab' : 'pointer') : ''
  ui.tip(hover >= 0 ? `${CHAPTERS[hover].label} · ${CHAPTERS[hover].sub}` : null, e.clientX, e.clientY)
})

// ---------------------------------------------------------------- ranger ses affaires dans le sac
// Une fois tout lu, on peut attraper les objets et les glisser dans le sac. Tenu, un objet passe AU-DESSUS des
// autres (il monte juste assez) ; lâché ailleurs, il se pose à côté des autres, sans les traverser.
const MOUTH_R = 1.1
const nearBag = (p) => { const m = bagMouth(); return Math.hypot(p.x - m.x, p.z - m.z) < MOUTH_R }
function startDrag(i) {
  drag = { i, near: false }; hover = -1; ui.tip(null); ui.setHint('')
  renderer.domElement.style.cursor = 'grabbing'
}
function moveDrag(x, y) {
  const o = items[drag.i], p = floorAt(x, y)
  if (!p) return
  // il passe au-dessus de ce qu'il survole (les autres objets, le sac couché)
  let under = 0
  items.forEach((q, j) => { if (j !== drag.i && q.holder.visible && !q.stored && Math.hypot(q.holder.position.x - p.x, q.holder.position.z - p.z) < FOOT[j] + FOOT[drag.i]) under = Math.max(under, q.h) })
  const B = bagDisc(); if (Math.hypot(B.x - p.x, B.z - p.z) < B.r + FOOT[drag.i]) under = Math.max(under, 0.4)
  drag.y = Math.max(drag.y ?? 0, under + 0.25)
  if (!under) drag.y = 0.3
  o.holder.position.set(p.x, o.holder.position.y + (drag.y - o.holder.position.y) * 0.35, p.z)
  drag.near = nearBag(p)
  bag.userData.body.scale.x = drag.near ? 1.06 : 1 // le sac « s'ouvre » quand on l'approche
  ui.tip(drag.near ? 'Lâche-le dans le sac' : null, x, y)
}
async function release({ i, near }) {
  const o = items[i]
  ui.tip(null); bag.userData.body.scale.x = 1; renderer.domElement.style.cursor = ''
  if (near) return putAway(i)
  // posé ailleurs : on le pousse juste assez pour qu'il ne chevauche rien
  const p = { x: o.holder.position.x, z: o.holder.position.z }, B = bagDisc()
  for (let it = 0; it < 8; it++) {
    items.forEach((q, j) => {
      if (j === i || !q.holder.visible || q.stored) return
      const dx = p.x - q.holder.position.x, dz = p.z - q.holder.position.z, d = Math.hypot(dx, dz) || 1e-4, over = FOOT[i] + FOOT[j] - d
      if (over > 0) { p.x += (dx / d) * over; p.z += (dz / d) * over }
    })
    const dx = p.x - B.x, dz = p.z - B.z, d = Math.hypot(dx, dz) || 1e-4, over = FOOT[i] * 0.7 + B.r - d
    if (over > 0) { p.x += (dx / d) * over; p.z += (dz / d) * over }
    // ni sur les barres, ni là où les passagers marchent
    for (const q of life.obstacles) {
      const ex = p.x - q.x, ez = p.z - q.z, e = Math.hypot(ex, ez) || 1e-4, ov = FOOT[i] + q.r - e
      if (ov > 0) { p.x += (ex / e) * ov; p.z += (ez / e) * ov }
    }
  }
  const a = o.holder.position.clone()
  await tween(350, (e) => o.holder.position.set(a.x + (p.x - a.x) * e, a.y * (1 - e), a.z + (p.z - a.z) * e), easeOut)
  o.base.copy(o.holder.position)
  updateHint()
}
async function putAway(i) {
  const o = items[i], a = o.holder.position.clone(), s0 = o.holder.scale.x
  o.stored = true
  await tween(550, (e) => {
    const m = bagMouth()
    o.holder.position.set(a.x + (m.x - a.x) * e, a.y + (m.y - a.y) * e + Math.sin(e * Math.PI) * 0.4, a.z + (m.z - a.z) * e)
    o.holder.scale.setScalar(s0 * (1 - 0.75 * e))
  }, easeIn)
  o.holder.visible = false
  if (i === 4) thread.visible = false
  // le sac avale l'objet : un petit sursaut
  tween(300, (e, k) => { bag.userData.body.scale.z = 0.7 + Math.sin(k * Math.PI) * 0.15 }, linear)
  if (items.every((q) => q.stored)) packBag()
  else updateHint()
}
// tout est rangé : le sac se relève, plein, à ses pieds ; un clic dessus le renverse à nouveau
async function packBag() {
  busy = true; state = 'packed'; ui.setHint('')
  await wait(350)
  const { body } = bag.userData
  fly(poses.person(), 1800) // on va le voir de près : il est à ses pieds
  await tween(1400, (e) => { bagTip(BAG_TIP * (1 - e)); body.scale.z = 0.7 + 0.6 * e }, easeInOut)
  busy = false
  updateHint()
}
function onBag(x, y) {
  ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1)
  ray.setFromCamera(ndc, camera)
  return ray.intersectObject(bag, true).length > 0
}
async function respill() {
  busy = true; state = 'spill'; skipped = false; ui.setHint(''); renderer.domElement.style.cursor = ''
  // la pelote reprend sa taille (le fil va se dérouler à nouveau)
  const pk = pelote.userData; pk.ball.scale.setScalar(1); pk.ball.position.y = pk.r; wound = 0
  await wait(300)
  await spill()
  startExplore()
}

// ---------------------------------------------------------------- l'écran du téléphone (HTML recollé sur l'écran 3D)
let phoneOn = false, phoneOp = 0
const toScreen = (v) => { const p = v.clone().project(camera); return { x: ((p.x + 1) / 2) * innerWidth, y: ((1 - p.y) / 2) * innerHeight, z: p.z } }
function placePhoneScreen(dt) {
  phoneOp += ((phoneOn ? 1 : 0) - phoneOp) * Math.min(1, dt * 6)
  const el = phoneApps.el
  if (phoneOp < 0.01) { el.style.display = 'none'; return }
  phone.updateMatrixWorld(true)
  const [a, b, c] = phone.userData.screenCorners().map(toScreen)
  const W = +el.dataset.w, H = +el.dataset.h
  el.style.display = 'block'
  el.style.opacity = phoneOp.toFixed(3)
  el.style.pointerEvents = phoneOn && !busyTween() ? 'auto' : 'none'
  el.style.transform = `matrix(${(b.x - a.x) / W},${(b.y - a.y) / W},${(c.x - a.x) / H},${(c.y - a.y) / H},${a.x},${a.y})`
}
const busyTween = () => tweens.size > 0

// de temps en temps, le téléphone (tombé à l'envers) vibre au sol : deux petites salves, et l'écran caché dessous
// éclaire le sol autour de lui (une notification), tant qu'on ne l'a pas ouvert
let nextNotif = 6, notifT = -1
const BZZ = [[0, 0.45], [0.7, 1.15]] // les salves de vibration (début, fin), en secondes
function phoneNotif(t, dt) {
  const { halo, buzz, phone: body } = phone.userData
  if (state !== 'explore' || phoneOn || items[3].done) { halo.material.opacity += (0 - halo.material.opacity) * Math.min(1, dt * 6); buzz.opacity = 0; body.position.x = 0; body.rotation.z = 0; return }
  if (notifT < 0 && t > nextNotif && !busy) { notifT = t }
  if (notifT >= 0) {
    const k = t - notifT, on = BZZ.some(([a, b]) => k >= a && k < b)
    body.position.x = on ? Math.sin(k * 95) * 0.014 : 0 // bzz
    body.rotation.z = on ? Math.sin(k * 71) * 0.025 : 0
    buzz.opacity = on ? 0.85 : Math.max(0, buzz.opacity - dt * 6)
    halo.material.opacity = 0.7 * (k < 0.25 ? k / 0.25 : k < 2.6 ? 1 : Math.max(0, 1 - (k - 2.6) / 0.6))
    if (k > 3.2) { notifT = -1; nextNotif = t + 9 + Math.random() * 6 }
  }
}

// ---------------------------------------------------------------- boucle
let last = performance.now(), trainT = 0
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now
  items[1]?.model.userData.book.update(dt)
  const t = now / 1000
  stepTweens(now)
  if (solid) separate()
  // le train : les taches de soleil des fenêtres glissent lentement vers la gauche, le soleil tourne doucement ;
  // aux arrêts, le train ralentit (life.speed) et les taches s'arrêtent avec lui
  trainT += dt * (life ? life.speed : 1)
  tickSun(trainT)
  if (life?.group.visible) life.update(t, dt, camera)
  if (rame?.group.visible) rame.update(t, dt, life ? life.speed : 1, camera)
  // l'objet suivant (et l'objet survolé) se soulève un tout petit peu, pour inviter à le ramasser
  if (state === 'explore') {
    const n = nextIndex()
    items.forEach((o, i) => {
      if ((busy && o.model.position.y > 0.02) || drag?.i === i || o.stored) return
      const want = (i === hover ? 0.07 : 0) + (i === n && !busy ? 0.04 + Math.sin(t * 2.6) * 0.03 : 0)
      o.holder.position.y += (want - o.holder.position.y) * Math.min(1, dt * 6)
    })
    phoneNotif(t, dt)
  }
  // la personne crochète sans s'arrêter
  if (person?.visible) person.userData.update(t, camera)
  // le logo flotte (haut, bas, un tout petit balancement)
  if (logoFloat) { logo.position.y = logoBase + Math.sin(t * 1.3) * 0.07; logo.rotation.z = Math.sin(t * 0.8) * 0.012 }
  if (pelote) {
    pelote.userData.ball.rotation.y += dt * 0.15
    // le bout du fil suit la pelote
    if (thread.visible && !rolling) thread.userData.endOff.copy(pelote.userData.ball.getWorldPosition(tmpV)).sub(ballRest)
  }
  // décalage doux de l'image quand une carte s'affiche
  if (Math.abs(shift.tx - shift.x) > 0.0005 || Math.abs(shift.ty - shift.y) > 0.0005) {
    shift.x += (shift.tx - shift.x) * Math.min(1, dt * 4); shift.y += (shift.ty - shift.y) * Math.min(1, dt * 4); applyShift()
  }
  camera.lookAt(camTarget)
  if (phoneApps) placePhoneScreen(dt)
  renderer.render(scene, camera)
  requestAnimationFrame(loop)
}

addEventListener('resize', fit)
fit()
build().then(() => { fit(); requestAnimationFrame(loop); intro() })
