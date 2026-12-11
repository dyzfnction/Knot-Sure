// main.js — les objets posés au sol (crochet, catalogue, scrapbook, téléphone, pelote), le fil, l'intro (le logo, tout doux, sur la rame
// un peu floutée dont le paysage défile), le sac beige qui se renverse par la droite (les objets en tombent, la pelote roule en déroulant
// le fil), la narration (cartes, frise, écran du téléphone), et pour décor la rame vue de face : la banquette, la paroi percée de fenêtres
// sur un paysage au crochet (rame.js), et une personne qui crochète sur la banquette : en balançant les jambes, elle fait tomber le sac.
// Retirés : les passagers, le rangement dans le sac et les taches de soleil au sol.
// Fichiers : main.js (ce fichier) · objects.js (les objets 3D) · look.js (style gravure) · draw.js (dessins au canvas)
//            phone-apps.js (l'écran du téléphone) · ui.js (cartes, frise…) · content.js (tous les textes) · style.css
import './style.css'
import * as THREE from 'three'
import { bakeStitches } from './look.js'
import { buildLogo, buildBag, buildHook, buildCatalogue, CAT_SPREADS, buildScrapbook, buildPhone, buildPelote, buildThread, buildBench, buildPerson, hitBox, V } from './objects.js'
import { buildRame } from './rame.js'
import { createPhoneApps } from './phone-apps.js'
import { CHAPTERS, TIMELINE } from './content.js'
import { TAU, seeded } from './draw.js'
import { UI, RM } from './ui.js'
import logoUrl from './assets/img/logo-knot-sure-2l.svg' // le logo du dossier (KNOT / SURE?)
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
const hemi = new THREE.HemisphereLight('#ffffff', '#ece8e4', 1.7)
scene.add(hemi)
const sun = new THREE.DirectionalLight('#ffffff', 1.9)
sun.position.set(-3.5, 9, 5)
sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048)
Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 30 })
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02
scene.add(sun)
// le sol : invisible, il ne garde que les ombres douces
const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.13, depthWrite: false }))
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true
scene.add(floor)
// le sol : un beige chaud, à peine coloré (un ton sous le fond), sous les ombres douces ; il apparaît avec le décor
const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshBasicMaterial({ color: '#e8d6bc', transparent: true, opacity: 0, depthWrite: false }))
ground.rotation.x = -Math.PI / 2; ground.position.y = -0.002; ground.renderOrder = -1
scene.add(ground)
// l'ambiance douce et chaude du train (e : 0 = studio blanc, 1 = cosy)
const WHITE = new THREE.Color('#ffffff'), BG_WARM = new THREE.Color('#f1e4d0'), HEMI_WARM = new THREE.Color('#fff0dc'), SUN_WARM = new THREE.Color('#ffe6c8')
function cosy(e) {
  scene.background.lerpColors(WHITE, BG_WARM, e); hemi.color.lerpColors(WHITE, HEMI_WARM, e); sun.color.lerpColors(WHITE, SUN_WARM, e)
  document.body.style.setProperty('--cosy', e.toFixed(3))
}

// le logo vit dans son propre calque transparent, au-dessus de la rame : on floute le décor, pas le logo
const logoR = new THREE.WebGLRenderer({ antialias: true, alpha: true })
logoR.setPixelRatio(Math.min(devicePixelRatio, 2))
logoR.shadowMap.enabled = true; logoR.shadowMap.type = THREE.PCFSoftShadowMap; logoR.localClippingEnabled = true
Object.assign(logoR.domElement.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: '0', opacity: '0' })
renderer.domElement.after(logoR.domElement)
const logoScene = new THREE.Scene()
logoScene.add(new THREE.HemisphereLight('#ffffff', '#ece8e4', 1.7))
const logoSun = new THREE.DirectionalLight('#ffffff', 1.9)
logoSun.position.set(-3.5, 9, 5); logoSun.castShadow = true; logoSun.shadow.mapSize.set(1024, 1024)
Object.assign(logoSun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 30 })
logoSun.shadow.bias = -0.0004; logoSun.shadow.normalBias = 0.02; logoSun.shadow.radius = 6
logoScene.add(logoSun)
const logoFloor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.1, depthWrite: false }))
logoFloor.rotation.x = -Math.PI / 2; logoFloor.receiveShadow = true; logoScene.add(logoFloor)
const logoCam = new THREE.PerspectiveCamera(30, 1, 0.1, 100)
let logo = null, logoOn = false, logoFloat = false, logoBase = 0
const BLUR = 5 // le flou du décor pendant l'intro (px)
function setBlur(px) {
  const st = renderer.domElement.style
  st.filter = px > 0.05 ? `blur(${px.toFixed(2)}px)` : ''
  st.transform = px > 0.05 ? `scale(${(1 + px * 0.008).toFixed(4)})` : '' // (les bords floutés ne laissent pas de liseré)
}
function logoPose() {
  const { W, H } = logo.userData, top = 0.9, bottom = 1.7 // de la place en bas pour la phrase et le bouton
  const d = Math.max((W / 2 + 1.6) / (FOV_T * logoCam.aspect), (H + top + bottom) / (2 * FOV_T))
  const ty = (H + top - bottom) / 2
  logoCam.position.set(0, ty + d * 0.05, d); logoCam.lookAt(0, ty, 0)
}

const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100)
const camTarget = V(0, 1.3, 0)

// ---------------------------------------------------------------- les poses de caméra
const FOV_T = Math.tan(THREE.MathUtils.degToRad(15)) // tan(fov / 2)
const DIR_FRONT = V(0, 0.5, 0.866).normalize() // la rame vue de face, caméra un peu en hauteur
const DIR_FOCUS = V(0, 0.68, 0.73).normalize()
const DIR_SIDE = V(0.6, 0.8, 0).normalize()
const poses = {
  over: () => {
    // écran en hauteur (mobile) : on regarde depuis le côté, les objets se lisent de haut en bas
    if (camera.aspect < 0.8) { const d = Math.max(3.9 / FOV_T, 2.25 / (FOV_T * camera.aspect)); return { pos: DIR_SIDE.clone().multiplyScalar(d).add(V(-0.6, 0, 0)), target: V(-0.6, 0, 0) } }
    // de face, un peu en hauteur : les objets au sol devant, la banquette et les fenêtres de la rame derrière
    const t = V(-0.6, 2.4, -1.3), d = Math.max(20, 5.6 / (FOV_T * camera.aspect)); return { pos: DIR_FRONT.clone().multiplyScalar(d).add(t), target: t }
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
  logoR.setSize(innerWidth, innerHeight); logoCam.aspect = innerWidth / innerHeight; logoCam.updateProjectionMatrix()
  camera.aspect = innerWidth / innerHeight
  applyShift()
  if (!busy || !introDone) setPose(poses.over())
  if (logo && logoOn) logoPose()
}

// ---------------------------------------------------------------- petites animations (tweens)
const tweens = new Set()
const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)
const easeOut = (x) => 1 - Math.pow(1 - x, 3)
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
// L'état des objets (voir look.js) : dessinés en noir et blanc, puis crochetés et en couleurs dès qu'on les touche
// (chacun pour soi : on clique, il se colore aussitôt). Le fil se colore avec la pelote. (Le sac reste beige, en couleurs dès le départ.)
function colorItem(i, ms = 900) {
  const o = items[i]
  if (o.lit) return
  o.lit = true
  const kits = i === 4 ? [o.kit, thread.userData.kit] : [o.kit]
  tween(ms, (e) => kits.forEach((k) => { k.setCro(e); k.setTint(e) }), easeInOut)
}

// ---------------------------------------------------------------- interface
let busy = true
let introDone = false, beginning = false
const ui = new UI({ onStart: () => begin(), onSkip: () => skipIntro(), onPick: (i) => openChapter(i) })

// ---------------------------------------------------------------- les objets, posés au sol dans l'ordre des chapitres
// Le fil passe près de chacun, fait une boucle et finit dans la pelote.
const LAYOUT = [
  { x: -3.3, z: 0.95, ry: 0.25, lift: 0.35, hit: [1.3, 0.35, 0.5] },
  { x: -1.55, z: -0.85, ry: -0.18, lift: 0.35, hit: [1.2, 0.3, 1.6] },
  { x: 0.15, z: 0.85, ry: 0.12, lift: 0.35, hit: [1.35, 0.35, 1.15] },
  { x: 1.75, z: -0.8, ry: -0.22, lift: 0.55, hit: [0.6, 0.3, 0.95] },
  { x: 3.35, z: 0.55, ry: 0, lift: 0.45, hit: [1, 0.95, 1] },
]
// le fil commence au premier point, passe près de chaque objet, et le dernier point remonte dans la pelote ([x, z, hauteur])
const THREAD = [[-3.55, -0.05], [-3.75, 0.45], [-4.35, 0.7], [-4.8, 1.2], [-4.45, 1.8], [-3.6, 1.75], [-2.8, 1.65], [-2.15, 1.1], [-2.3, 0.2], [-2.55, -0.6], [-2.45, -1.75], [-1.5, -1.98], [-0.75, -1.5],
  [-0.6, -0.5], [-0.2, -0.15], [0.25, -0.45], [-0.05, -0.85], [-0.45, -0.45], [-0.7, 0.3], [-0.78, 1.5], [0.2, 1.78], [1.0, 1.38], [1.05, 0.35],
  // derrière le téléphone (loin de la caméra), puis retour vers la pelote
  [0.95, -0.5], [1.0, -1.35], [1.4, -1.95], [2.1, -2.0], [2.7, -1.5], [2.95, -0.6], [2.85, 0.4], [3.04, 0.5, 0.05], [3.12, 0.52, 0.12], [3.24, 0.54, 0.3]]

const items = [] // { holder, model, kit, lift, done }
let thread, phone, phoneApps, pelote, rame, bag, person
// la banquette, au fond : on la place comme avant (repère P, échelle S) ; les fenêtres de la rame sont derrière
const P = { x: -2.2, z: -3.4 }, S = 2.0 // x : la banquette (de -8,6 à 7,4) est centrée sur les objets (x ≈ -0,6)
const HOOK_S = 0.5
let wound = 0
const tmpV = V(0, 0, 0), ballRest = V(LAYOUT[4].x, 0.42, LAYOUT[4].z) // la pelote au repos (rayon 0,42)

async function build() {
  // les textes dessinés sur les objets (scrapbook, écran du téléphone) ont besoin de Sour Gummy déjà chargée
  // (mais on n'attend pas plus de 2,5 s : si le réseau est lent, la page démarre quand même)
  const fonts = Promise.all(['400', '600'].map((w) => document.fonts.load(`${w} 40px "Sour Gummy"`))).catch(() => {})
  await Promise.race([fonts, new Promise((r) => setTimeout(r, 2500))])
  const models = [buildHook(), buildCatalogue(), await buildScrapbook(gravureUrl), buildPhone(), buildPelote()]
  phone = models[3]; pelote = models[4]
  models[0].scale.setScalar(HOOK_S) // un crochet à sa vraie taille
  // chaque objet reçoit sa grille de mailles, collée à sa surface (look.js)
  models.forEach((m) => bakeStitches(m))
  models.forEach((model, i) => {
    const L = LAYOUT[i], holder = new THREE.Group()
    holder.position.set(L.x, 0, L.z); holder.rotation.y = L.ry
    holder.add(model)
    const hb = hitBox(...L.hit); hb.userData.i = i; holder.add(hb)
    scene.add(holder)
    const h = new THREE.Box3().setFromObject(model).max.y // sa hauteur (pour que la pelote passe par-dessus)
    items.push({ holder, model, hb, kit: model.userData.kit, lift: L.lift, done: false, h, stored: false, base: holder.position.clone(), off: { x: 0, z: 0 } })
  })
  // le décor : la banquette (en couleurs dès le départ, comme la déco) et la paroi de la rame
  const bench = buildBench(); bakeStitches(bench); bench.position.set(P.x, 0, P.z); bench.scale.setScalar(S); bench.visible = false; scene.add(bench)
  rame = buildRame({ P, S }); rame.group.visible = false; scene.add(rame.group); rame.bench = bench
  // le sac beige, debout à gauche : il va se renverser par la droite ; le fil part de son ouverture
  bag = buildBag(); bakeStitches(bag); bag.scale.setScalar(BAG_S); bag.visible = false; scene.add(bag)
  // la personne qui crochète, assise sur la banquette, derrière le sac et à sa gauche : on la place pour que son coup
  // de pied (jambe gauche, KICK_A) touche le devant du sac debout, à mi-hauteur
  person = buildPerson({ bench: false, ballX: -0.6 }); bakeStitches(person)
  person.position.set(personX(), 0, P.z); person.scale.setScalar(S); person.visible = false; scene.add(person)
  person.userData.state.kickA = KICK_A
  bag.userData.body.scale.z = 0.7; bagTip(BAG_TIP)
  const mouth = bagMouth()
  thread = buildThread([[mouth.x, mouth.z], ...THREAD]); bakeStitches(thread); scene.add(thread)
  threadT0 = threadStart(); thread.userData.setStart(threadT0)
  thread.userData.setWound(0); thread.userData.setLaid(0)
  logo = await buildLogo(logoUrl); bakeStitches(logo); logo.position.set(0, logo.userData.H / 2 + 0.005, 0); logoScene.add(logo)
  phoneApps = createPhoneApps(); document.body.append(phoneApps.el)
}

// ---------------------------------------------------------------- l'intro
// La rame est là dès le début (son paysage défile), un peu floutée ; le logo, tout doux, apparaît par-dessus avec
// le bouton « Commencer ». Ensuite le logo s'envole, le décor redevient net, les objets se posent un à un, puis la
// pelote roule d'un bout à l'autre du fil en le déroulant derrière elle, jusqu'à sa place.
async function intro() {
  setPose(poses.over())
  cosy(1); ground.material.opacity = 1; floor.material.opacity = 0.13
  rame.group.visible = true; rame.bench.visible = true; person.visible = true
  items.forEach((o) => { o.holder.visible = false; o.holder.scale.setScalar(0.01) })
  thread.visible = false; bag.visible = false
  setBlur(BLUR)
  logoPose(); logoOn = true; logoBase = logo.position.y; logo.scale.setScalar(0.01)
  ui.showSkip(true)
  await wait(250)
  logoFloat = true
  tween(700, (e) => { logoR.domElement.style.opacity = e.toFixed(3) }, easeOut)
  await tween(900, (e) => logo.scale.setScalar(Math.max(0.01, e)), easeOut) // un pop sans rebond : plus doux
  await wait(300)
  if (!beginning) ui.showPop(true)
}
async function begin() {
  if (introDone || beginning) return
  beginning = true
  ui.showPop(false); logoFloat = false
  const y0 = logo.position.y
  tween(1100, (e) => { logo.position.y = y0 + e * 7; logoR.domElement.style.opacity = (1 - e).toFixed(3) }, easeInOut).then(() => { logoOn = false; logoR.domElement.style.display = 'none' })
  tween(1400, (e) => setBlur(BLUR * (1 - e)))
  // le sac beige arrive, debout et plein
  const { body } = bag.userData
  body.scale.z = 1.3; bagTip(0); bag.visible = true; bag.scale.setScalar(0.01)
  await wait(500)
  await tween(700, (e) => bag.scale.setScalar(Math.max(0.01, e * BAG_S)), easeBack)
  await wait(1300)
  await spill()
  finishIntro()
}
function finishIntro() { introDone = true; ui.showSkip(false); busy = false; updateHint() }
function skipIntro() {
  if (introDone || !logo) return
  tweens.clear(); beginning = true
  ui.showPop(false)
  logoOn = false; logoFloat = false; logoR.domElement.style.display = 'none'; setBlur(0)
  person.visible = true; person.userData.state.kick = 0
  bag.visible = true; bag.scale.setScalar(BAG_S); bag.userData.body.scale.z = 0.7; bag.userData.sway.value = 0; bagShove = 0; bagTip(BAG_TIP)
  items.forEach((o, i) => { const L = LAYOUT[i]; o.holder.visible = true; o.holder.scale.setScalar(1); o.holder.position.set(L.x, 0, L.z); o.holder.rotation.set(0, L.ry, 0); o.base.copy(o.holder.position); o.exiting = false; o.stored = false; o.off.x = o.off.z = 0 })
  solid = false
  thread.visible = true; thread.userData.setWound(0); thread.userData.setLaid(1); thread.userData.endOff.set(0, 0, 0); rolling = false
  finishIntro()
}

// ---------------------------------------------------------------- le sac beige
// Il est de profil dès le départ (l'ouverture vers la gauche, le dos vers la droite) : quand il se renverse, il tombe
// directement sur le dos, en pivotant sur son coin du bas à droite, sans tourner sur lui-même. Le coin de pivot et la
// pose finale (couché sur le dos, l'ouverture vers le bas à droite, là où part le fil) sont les mêmes qu'avant.
const BAG_S = 0.7, BAG_K = BAG_S / 0.6, BAG_TIP = 1.52, BAG_BASE = V(-7.5, 0, 0.04) // (plus à gauche qu'avant : couché sur le dos, il ne recouvre plus le crochet, posé en x = -3,3)
const BAG_PROFILE = -1.35, BAG_TURN = -0.55 // de profil (autour de lui-même) ; et un peu tourné vers le fil (le sens où il tombe)
const FWD = V(0, 0, 1), SIDE = V(1, 0, 0)
const qTip = new THREE.Quaternion(), qRoll = new THREE.Quaternion(), AX_Y = V(0, 1, 0), AX_Z = V(0, 0, 1)
const BAG_DIR = SIDE.clone().applyAxisAngle(AX_Y, BAG_TURN), BAG_AXIS = AX_Z.clone().applyAxisAngle(AX_Y, BAG_TURN)
let bagShove = 0 // (le sac glisse un peu vers l'avant quand il vacille)
// La personne : son coup de pied. Debout et plein, le sac présente son devant (la face qui regarde vers -BAG_DIR) à la
// banquette. On choisit l'angle de la jambe au moment du contact (KICK_HIT), on en déduit où arrive le pied, on cherche
// ce point sur le devant du sac, et on assoit la personne juste là. KICK_A va un peu plus loin : le pied pousse le sac.
const KICK_HIT = 0.72, KICK_A = 0.82
function personX() {
  const { W, D } = bag.userData, half = (D * 1.3 / 2) * BAG_S // (le sac plein : body.scale.z = 1,3)
  const face = BAG_BASE.clone().addScaledVector(SIDE, (W / 2) * BAG_S).addScaledVector(BAG_DIR, -2 * half) // au pied du devant
  const T = V(-BAG_DIR.z, 0, BAG_DIR.x) // le long du devant
  const footZ = P.z + S * (0.66 + 0.74 * Math.sin(KICK_HIT) + 0.03 * Math.cos(KICK_HIT)) // genou en z = 0,66, jambe de 0,74
  const x = face.x + T.x * (footZ - face.z) / T.z
  return x + 0.16 * S // la jambe gauche est à 0,16 à gauche de son milieu
}
function bagTip(a) {
  // le coin du bas sur lequel il bascule ; debout, sa base est à une demi-épaisseur de ce coin (il est de profil :
  // c'est son épaisseur, et non sa largeur, qui est face à nous), et couché, son centre est à cette hauteur-là
  const pivot = BAG_BASE.clone().addScaledVector(SIDE, (bag.userData.W / 2) * BAG_S)
  const half = (bag.userData.D * bag.userData.body.scale.z / 2) * BAG_S
  bag.quaternion.setFromAxisAngle(BAG_AXIS, -a).multiply(qRoll.setFromAxisAngle(AX_Y, BAG_PROFILE + BAG_TURN))
  bag.position.copy(BAG_DIR).multiplyScalar(-half).applyAxisAngle(BAG_AXIS, -a).add(pivot)
  if (bagShove) bag.position.addScaledVector(FWD, bagShove)
}
const bagMouth = () => { bag.updateMatrixWorld(true); return bag.localToWorld(V(0, bag.userData.top * 0.92, 0)) }
let threadT0 = 0 // où le fil sort de dessous le sac
// le fil part de l'ouverture du sac : on cache ce qui est dessous (on tire un rayon vers le bas, du ciel vers le fil)
function threadStart() {
  bag.updateMatrixWorld(true)
  const rc = new THREE.Raycaster(), down = V(0, -1, 0), o = V(0, 0, 0), c = thread.userData.curve
  let miss = 0
  for (let t = 0; t <= 0.4; t += 0.004) {
    c.getPointAt(t, o); rc.set(V(o.x, 4, o.z), down)
    if (rc.intersectObject(bag, true).length) miss = 0
    else if (++miss >= 5) return Math.max(0, t - 0.016)
  }
  return 0
}

// ---------------------------------------------------------------- les objets ne se traversent pas
// Chacun occupe un disque au sol (FOOT : son rayon). Pendant que les objets tombent (solid), on part des positions
// voulues (o.base), puis on écarte ceux qui se chevauchent ; la pelote qui roule passe par-dessus (voir ballLift),
// et personne n'entre dans le sac couché. Quand plus rien ne se touche, l'écart disparaît.
const FOOT = [0.55, 0.68, 0.57, 0.42, 0.42]
let solid = false
const bagDisc = () => { const c = bag.userData.body.getWorldPosition(V(0, 0, 0)); return { x: c.x, z: c.z, r: 0.62 * BAG_K } }
function separate(dt = 1 / 60) {
  const P = items.map((o, i) => (i === 4 ? { x: o.holder.position.x, z: o.holder.position.z } : { x: o.base.x, z: o.base.z }))
  const on = items.map((o, i) => o.holder.visible && !o.stored && (i === 4 || o.base.y < 0.35))
  const B = bagDisc()
  for (let it = 0; it < 8; it++) {
    for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) {
      if (!on[i] || !on[j]) continue
      if (j === 4) continue // (la pelote ne pousse pas les objets : elle passe par-dessus)
      const dx = P[j].x - P[i].x, dz = P[j].z - P[i].z, d = Math.hypot(dx, dz) || 1e-4, over = FOOT[i] + FOOT[j] - d
      if (over <= 0) continue
      P[i].x -= (dx / d) * over * 0.5; P[i].z -= (dz / d) * over * 0.5
      P[j].x += (dx / d) * over * 0.5; P[j].z += (dz / d) * over * 0.5
    }
    for (let i = 0; i < 4; i++) {
      if (!on[i] || items[i].exiting) continue
      const dx = P[i].x - B.x, dz = P[i].z - B.z, d = Math.hypot(dx, dz) || 1e-4, over = FOOT[i] * 0.7 + B.r - d
      if (over > 0) { P[i].x += (dx / d) * over; P[i].z += (dz / d) * over }
    }
  }
  // l'écart voulu n'est pas appliqué d'un coup : l'objet le rejoint en douceur (sinon, il saute d'une image à l'autre)
  const k = 1 - Math.exp(-dt * 20)
  items.forEach((o, i) => {
    if (i === 4 || !o.holder.visible) return
    o.off.x += (P[i].x - o.base.x - o.off.x) * k; o.off.z += (P[i].z - o.base.z - o.off.z) * k
    o.holder.position.set(o.base.x + o.off.x, o.base.y, o.base.z + o.off.z)
  })
}

// ---------------------------------------------------------------- le sac se renverse, tout en tombe
// Il vacille un instant, puis se renverse sur le côté droit. Tout ce qu'il contient en sort en même temps ; la pelote
// d'abord, qui roule en déroulant le fil. Les objets glissent chacun jusqu'à sa place.
async function spill() {
  const { body, sway: soft } = bag.userData, st = person.userData.state
  // elle balance les jambes en crochetant… et d'un coup, la gauche part trop loin : le pied touche le sac
  tween(380, (e) => { st.kick = e }, (x) => x * x)
  await wait(380 * Math.sqrt(KICK_HIT / KICK_A)) // (le moment où la jambe atteint KICK_HIT)
  wait(250).then(() => tween(800, (e) => { st.kick = 1 - e }, easeInOut)) // la jambe revient, et se remet à se balancer
  tween(1800, (e) => { body.scale.z = 1.3 - 0.6 * e }, easeInOut) // il se vide, il s'aplatit
  await tween(700, (e) => { bagTip(BAG_TIP * e); soft.value = -Math.sin(e * Math.PI) * 0.12 }, (x) => x * x * x)
  // il touche le sol, sur le dos : deux petits rebonds qui s'amortissent
  tween(1000, (e, k) => bagTip(BAG_TIP - Math.exp(-4.5 * k) * Math.abs(Math.sin(k * Math.PI * 3)) * 0.14), linear)
  const ORDER = [3, 1, 4, 2, 0], rnd = seeded(77)
  items.forEach((o) => { o.holder.visible = false; o.stored = false; o.exiting = true })
  solid = true
  const falls = items.map((o, i) => (async () => {
    // la pelote sort la première et file tout de suite le long du fil ; les objets suivent, et tombent encore
    // quand le fil a déjà atteint le bout
    await wait(i === 4 ? 0 : 1600 + ORDER[i] * 420)
    const mouth = bagMouth().addScaledVector(FWD, (ORDER[i] - 2) * 0.12)
    o.off.x = o.off.z = 0; o.holder.visible = true; o.base.copy(mouth); o.holder.position.copy(mouth); o.holder.scale.setScalar(0.42)
    o.holder.rotation.set(rnd() * 0.6, rnd() * TAU, 0.3 + rnd())
    if (i === 4) { o.exiting = false; await dropPelote(o, mouth); return rollPelote(o) } // elle tombe du sac, puis roule en déroulant le fil
    // il glisse hors du sac et rebondit…
    const land = mouth.clone().addScaledVector(SIDE, 1.2 + rnd() * 0.6).addScaledVector(FWD, (ORDER[i] - 2) * 0.3), r0 = o.holder.rotation.clone()
    land.y = 0
    await tween(480, (e, k) => {
      o.base.set(mouth.x + (land.x - mouth.x) * k, mouth.y * (1 - k) + Math.sin(k * Math.PI) * 0.3, mouth.z + (land.z - mouth.z) * k)
      o.holder.rotation.set(r0.x * (1 - k), r0.y + k * 1.5, r0.z * (1 - k))
      o.holder.scale.setScalar(0.42 + 0.38 * k)
    }, linear)
    o.exiting = false
    // …puis glisse jusqu'à sa place
    const p2 = o.holder.position.clone(), ry = o.holder.rotation.y, L = LAYOUT[i]
    await tween(1300, (e, k) => {
      o.base.set(p2.x + (L.x - p2.x) * e, Math.abs(Math.sin(k * Math.PI * 2)) * 0.25 * (1 - k), p2.z + (L.z - p2.z) * e)
      o.holder.rotation.set(0, ry + (L.ry - ry) * e, 0)
      o.holder.scale.setScalar(0.8 + 0.2 * e)
    }, easeOut)
  })())
  await Promise.all(falls) // les objets sont posés à leur place, la pelote est au bout du fil
  solid = false; items.forEach((o) => { o.exiting = false; o.base.copy(o.holder.position); o.off.x = o.off.z = 0 })
  await wait(300)
}

// la pelote tombe de l'ouverture du sac : elle part de la bouche (en hauteur), tombe, rebondit de plus en plus bas
// et finit de rouler jusqu'à l'endroit où le fil sort de dessous le sac. Elle ne suit pas encore le fil.
async function dropPelote(o, mouth) {
  const s0 = thread.userData.curve.getPointAt(threadT0), G = 8, E = 0.45
  const from = V(mouth.x, 0, mouth.z), to = V(s0.x, 0, s0.z), y0 = Math.max(0.35, mouth.y - 0.3)
  // les rebonds, calculés d'avance : une chute libre, puis des vols de plus en plus courts
  const segs = []; let T = Math.sqrt((2 * y0) / G), v = G * T * E
  const fall = T
  while (v > 0.45) { const d = (2 * v) / G; segs.push({ t0: T, d, v }); T += d; v *= E }
  const heightAt = (t) => {
    if (t <= fall) return y0 - 0.5 * G * t * t
    const sg = segs.find((q) => t < q.t0 + q.d); if (!sg) return 0
    const u = t - sg.t0; return sg.v * u - 0.5 * G * u * u
  }
  o.holder.rotation.set(0, 0, 0)
  const prev = from.clone(), p = V(0, 0, 0)
  // elle sort de l'ouverture en glissant vers la droite, puis ralentit en roulant (l'horizontale freine, la hauteur suit la gravité)
  const ms = Math.max(900, T * 1000 + 250), tt = ms / 1000
  await tween(ms, (e) => {
    const t = Math.min(T, e * tt), k = 1 - (1 - Math.min(1, t / T)) ** 2.2
    p.set(from.x + (to.x - from.x) * k, Math.max(0, heightAt(t)), from.z + (to.z - from.z) * k)
    o.holder.scale.setScalar(0.42 + 0.38 * Math.min(1, t / 0.45))
    rollStep(o, p, prev, true)
  }, linear)
  o.holder.position.y = 0
}

// ---------------------------------------------------------------- la pelote roule en déroulant le fil
// Elle sort du sac renversé, roule jusqu'au bout libre du fil, puis le long de la courbe (le fil se pose derrière elle),
// passe par-dessus les objets que le fil croise, et se pose à sa place : le fil rentre dedans.
let rolling = false
const rollAxis = V(0, 0, 0), rollQ = new THREE.Quaternion(), _q = V(0, 0, 0)
// un point du fil, adouci : moyenne de quelques points voisins (la pelote ne suit pas les virages serrés à la lettre)
function smoothAt(curve, t, out) {
  out.set(0, 0, 0); let n = 0
  for (let k = -3; k <= 3; k++) { const u = Math.min(0.999, Math.max(0, t + k * 0.003)); out.add(curve.getPointAt(u, _q)); n++ }
  return out.multiplyScalar(1 / n)
}
// quand le fil passe sous un objet, la pelote monte dessus en douceur (rampe) au lieu de le pousser ou de le traverser
function ballLift(p) {
  const r = pelote.userData.r * items[4].holder.scale.x; let y = 0
  for (let i = 0; i < 4; i++) {
    const o = items[i]; if (!o.holder.visible || o.stored) continue
    const [hx, , hz] = LAYOUT[i].hit, ry = o.holder.rotation.y, c = Math.cos(ry), s = Math.sin(ry)
    const dx = p.x - o.holder.position.x, dz = p.z - o.holder.position.z, lx = c * dx - s * dz, lz = s * dx + c * dz
    const d = Math.hypot(lx - Math.max(-hx / 2, Math.min(hx / 2, lx)), lz - Math.max(-hz / 2, Math.min(hz / 2, lz)))
    const k = 1 - Math.min(1, Math.max(0, d / (r * 1.2)))
    y = Math.max(y, k * k * (3 - 2 * k) * o.h * o.holder.scale.x)
  }
  return y
}
// fait rouler la pelote d'un point à l'autre : elle tourne d'autant qu'elle avance
function rollStep(o, p, prev, keepY = false) {
  if (!keepY) p.y = ballLift(p)
  const d = p.clone().sub(prev); if (keepY) d.y = 0 // (en l'air, elle ne tourne que de ce qu'elle avance au sol)
  const dist = d.length(), r = o.model.userData.r * o.holder.scale.x
  if (dist > 1e-5) { rollAxis.set(d.z, 0, -d.x).normalize(); rollQ.setFromAxisAngle(rollAxis, dist / r); o.model.userData.ball.quaternion.premultiply(rollQ) }
  o.holder.position.copy(p); prev.copy(p)
}
async function rollPelote(o) {
  const { curve, setLaid, setWound } = thread.userData
  const p0 = o.holder.position.clone(), s0 = curve.getPointAt(threadT0), prev = p0.clone(), p = V(0, 0, 0), s1 = o.holder.scale.x
  p0.y = 0
  setWound(0); setLaid(0); thread.userData.endOff.set(0, 0, 0); thread.visible = true; rolling = true
  o.holder.rotation.set(0, 0, 0); o.holder.position.y = 0
  // elle sort du sac en roulant jusqu'au début du fil
  await tween(300, (e) => {
    o.holder.scale.setScalar(s1 + (1 - s1) * e)
    rollStep(o, p.set(p0.x + (s0.x - p0.x) * e, 0, p0.z + (s0.z - p0.z) * e), prev)
  }, easeOut)
  // puis le long du fil, qui apparaît derrière elle
  const END = 0.975
  await tween(1900, (e) => { // (vite : le fil doit être déroulé avant que les derniers objets aient fini de tomber)
    const t = threadT0 + e * (END - threadT0)
    smoothAt(curve, t, p); p.y = 0
    rollStep(o, p, prev)
    setLaid(t)
  }, easeInOut)
  // les derniers centimètres : elle se pose à sa place, le fil rentre dedans
  const L = LAYOUT[4], pa = o.holder.position.clone()
  await tween(500, (e) => {
    rollStep(o, p.set(pa.x + (L.x - pa.x) * e, 0, pa.z + (L.z - pa.z) * e), prev)
    setLaid(END + (1 - END) * e)
  }, easeOut)
  rolling = false
}

// ---------------------------------------------------------------- les chapitres : ramasser un objet
const nextIndex = () => items.findIndex((o) => !o.done)
function updateHint() {
  const n = nextIndex()
  if (n < 0) { ui.setHint('Clique sur un objet pour le rouvrir'); return }
  const c = CHAPTERS[n]
  const started = items.some((o) => o.done)
  ui.setHint(started ? `Objet suivant : ${c.label.toLowerCase()}` : `Ramasse ${c.label.toLowerCase()} pour commencer`)
}

async function openChapter(i) {
  if (busy) return
  busy = true
  ui.setHint(''); ui.tip(null); renderer.domElement.style.cursor = ''
  colorItem(i) // il se colore dès qu'on le touche
  const o = items[i], ch = CHAPTERS[i], isPhone = i === 3, book = i === 1 ? o.model.userData.book : null
  const mobile = innerWidth < 900
  shift.tx = mobile ? 0 : 0.17; shift.ty = mobile ? 0.3 : 0.02
  // l'objet se soulève (le téléphone, tombé à l'envers, se retourne sur le côté et se redresse vers nous), la caméra s'approche
  const y0 = o.model.position.y
  tween(1100, (e) => {
    o.model.position.y = y0 + (o.lift - y0) * e
    if (isPhone) { o.model.rotation.set(0.72 * e, 0, Math.PI * e); o.model.position.y += Math.sin(e * Math.PI) * 0.2 }
    if (i === 4) o.model.rotation.y = e * 0.6
  }, easeInOut)
  if (book) book.setSpread(1) // le catalogue s'ouvre
  await fly(poses.focus(i), 1300)
  if (isPhone) { phoneOn = true; phoneShow(ch.cards[0].app) }
  ui.setTint(1)
  const r = await ui.playCards(i, (k) => {
    if (isPhone) { phoneShow(ch.cards[k].app); phoneApps.notify(TIMELINE.filter((m) => m.card[0] === i && m.card[1] === k)) }
    if (book) book.setSpread(CAT_SPREADS[k] ?? CAT_SPREADS.at(-1))
  })
  if (book) book.setSpread(0)
  if (isPhone) { phoneOn = false; phoneApps.stop(); phoneToken++; phoneLand = false; const s0 = phoneSpin; tween(600, (e) => { phoneSpin = s0 * (1 - e) }, easeInOut) }
  if (r === 'done') o.done = true
  shift.tx = 0; shift.ty = 0
  tween(1000, (e) => {
    o.model.position.y = o.lift + (0 - o.lift) * e
    if (isPhone) { o.model.rotation.set(0.72 * (1 - e), 0, Math.PI * (1 - e)); o.model.position.y += Math.sin(e * Math.PI) * 0.2 }
    if (i === 4) o.model.rotation.y = 0.6 * (1 - e)
  }, easeInOut)
  await fly(poses.over(), 1300)
  // le fil qui se ré-enroule et les textures qui apparaissent se jouent en fond : on peut déjà ramasser l'objet suivant
  if (r === 'done') rewind()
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
  if (count === items.length) ui.toast('Tout a repris ses couleurs : la pelote est refermée. Rouvre un objet d\'un clic.', 8000)
}

// ---------------------------------------------------------------- survol et clic
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2()
function hitAt(x, y) {
  ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1)
  ray.setFromCamera(ndc, camera)
  const hit = ray.intersectObjects(items.filter((o) => o.holder.visible && !o.stored).map((o) => o.hb), false)[0]
  return hit ? hit.object.userData.i : -1
}
let down = null, hover = -1
renderer.domElement.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY } })
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!down) return
  const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y); down = null
  if (moved > 8 || busy) return
  const i = hitAt(e.clientX, e.clientY)
  if (i >= 0) openChapter(i)
})
renderer.domElement.addEventListener('pointermove', (e) => {
  if (busy) { hover = -1; return }
  hover = hitAt(e.clientX, e.clientY)
  renderer.domElement.style.cursor = hover >= 0 ? 'pointer' : ''
  ui.tip(hover >= 0 ? `${CHAPTERS[hover].label} · ${CHAPTERS[hover].sub}` : null, e.clientX, e.clientY)
})

// ---------------------------------------------------------------- l'écran du téléphone (HTML recollé sur l'écran 3D)
let phoneOn = false, phoneOp = 0
// la vidéo du tuto se regarde en paysage : le téléphone se tourne d'un quart de tour (autour de la normale de son écran,
// phoneSpin en radians), l'écran HTML disparaît pendant le virage puis revient en plein écran, couché
let phoneSpin = 0, phoneLand = false, phoneTurning = false, phoneToken = 0
async function phoneShow(app) {
  const land = app === 'video', my = ++phoneToken
  if (land === phoneLand) { phoneApps.show(app); return }
  phoneLand = land; phoneTurning = true
  const from = phoneSpin, to = land ? Math.PI / 2 : 0
  await tween(700, (e) => { if (my === phoneToken) phoneSpin = from + (to - from) * e }, easeInOut)
  if (my !== phoneToken) return
  phoneTurning = false
  phoneApps.show(app)
}
const toScreen = (v) => { const p = v.clone().project(camera); return { x: ((p.x + 1) / 2) * innerWidth, y: ((1 - p.y) / 2) * innerHeight, z: p.z } }
const busyTween = () => tweens.size > 0
function placePhoneScreen(dt) {
  phoneOp += ((phoneOn && !phoneTurning ? 1 : 0) - phoneOp) * Math.min(1, dt * (phoneTurning ? 25 : 6))
  phone.userData.phone.rotation.z = phoneSpin
  const el = phoneApps.el
  if (phoneOp < 0.01) { el.style.display = 'none'; return }
  phone.updateMatrixWorld(true)
  const [a, b, c] = phone.userData.screenCorners().map(toScreen)
  const W = +el.dataset.w, H = +el.dataset.h
  el.style.display = 'block'
  el.style.opacity = phoneOp.toFixed(3)
  el.style.pointerEvents = phoneOn && !busyTween() ? 'auto' : 'none'
  // couché (le téléphone a tourné d'un quart de tour vers la gauche), le coin en haut à gauche de l'écran HTML est le coin haut-droit de l'écran 3D
  const land = el.classList.contains('land')
  const o = land ? b : a, u = land ? { x: b.x + c.x - a.x, y: b.y + c.y - a.y } : b, w = land ? a : c
  el.style.transform = `matrix(${(u.x - o.x) / W},${(u.y - o.y) / W},${(w.x - o.x) / H},${(w.y - o.y) / H},${o.x},${o.y})`
}

// de temps en temps, le téléphone (tombé à l'envers) vibre au sol : deux petites salves, et l'écran caché dessous
// éclaire le sol autour de lui (une notification), tant qu'on ne l'a pas ouvert
let nextNotif = 6, notifT = -1
const BZZ = [[0, 0.45], [0.7, 1.15]] // les salves de vibration (début, fin), en secondes
function phoneNotif(t, dt) {
  const { halo, buzz, phone: body } = phone.userData
  if (phoneOn || items[3].done) { halo.material.opacity += (0 - halo.material.opacity) * Math.min(1, dt * 6); buzz.opacity = 0; body.position.x = 0; body.rotation.z = phoneSpin; return }
  if (notifT < 0 && t > nextNotif && !busy) { notifT = t }
  if (notifT >= 0) {
    const k = t - notifT, on = BZZ.some(([a, b]) => k >= a && k < b)
    body.position.x = on ? Math.sin(k * 95) * 0.014 : 0 // bzz
    body.rotation.z = phoneSpin + (on ? Math.sin(k * 71) * 0.025 : 0)
    buzz.opacity = on ? 0.85 : Math.max(0, buzz.opacity - dt * 6)
    halo.material.opacity = 0.7 * (k < 0.25 ? k / 0.25 : k < 2.6 ? 1 : Math.max(0, 1 - (k - 2.6) / 0.6))
    if (k > 3.2) { notifT = -1; nextNotif = t + 9 + Math.random() * 6 }
  }
}

// ---------------------------------------------------------------- boucle
let last = performance.now()
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now
  items[1]?.model.userData.book.update(dt)
  const t = now / 1000
  stepTweens(now)
  if (solid) separate(dt)
  // l'objet suivant (et l'objet survolé) se soulève un tout petit peu, pour inviter à le ramasser
  const n = nextIndex()
  if (introDone) items.forEach((o, i) => {
    if ((busy && o.model.position.y > 0.02) || (rolling && i === 4) || o.stored) return
    const want = (i === hover ? 0.07 : 0) + (i === n && !busy ? 0.04 + Math.sin(t * 2.6) * 0.03 : 0)
    o.holder.position.y += (want - o.holder.position.y) * Math.min(1, dt * 6)
  })
  phoneNotif(t, dt)
  if (rame?.group.visible) rame.update(t, dt, 1, camera)
  if (person?.visible) person.userData.update(t)
  // la pelote tourne doucement, et le bout du fil la suit
  pelote.userData.ball.rotation.y += dt * 0.15
  if (thread.visible && !rolling) thread.userData.endOff.copy(pelote.userData.ball.getWorldPosition(tmpV)).sub(ballRest)
  // décalage doux de l'image quand une carte s'affiche
  if (Math.abs(shift.tx - shift.x) > 0.0005 || Math.abs(shift.ty - shift.y) > 0.0005) {
    shift.x += (shift.tx - shift.x) * Math.min(1, dt * 4); shift.y += (shift.ty - shift.y) * Math.min(1, dt * 4); applyShift()
  }
  if (logoFloat) { logo.position.y = logoBase + Math.sin(t * 1.3) * 0.05; logo.rotation.z = Math.sin(t * 0.8) * 0.01 }
  if (logoOn) logoR.render(logoScene, logoCam)
  camera.lookAt(camTarget)
  if (phoneApps) placePhoneScreen(dt)
  renderer.render(scene, camera)
  requestAnimationFrame(loop)
}

addEventListener('resize', fit)
fit()
build().then(() => { fit(); requestAnimationFrame(loop); intro() })