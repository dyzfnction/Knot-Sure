// look.js — trois états pour chaque objet, comme au crochet : on part d'une idée pour arriver à un objet réel.
// 1. Dessiné (au départ) : papier blanc, une ombre grise légère, un contour d'encre épais. Aucune texture.
// 2. Après le chapitre du crochet : la vraie texture de l'objet apparaît (en gris), et le contour épais disparaît.
// 3. En couleurs (après le catalogue) : les couleurs arrivent de la même façon.
// Le logo et le sac, eux, sont en mailles (kit({ stitch: true }), STITCH_DRAW) : des mailles dessinées à main levée,
// puis de vraies mailles en relief, au contour teinté.
// Chaque objet (sa « trousse », kit) a deux avancements partagés par toutes ses matières : uCro (dessin → mailles)
// et uTint (noir et blanc → couleurs), de 0 à 1. Les mailles se font par rangs, de bas en haut, en aller-retour.
// Les mailles sont collées à la surface des objets (comme un vrai tissu) : chaque objet garde sa propre grille de mailles,
// projetée sur ses faces (de face, de côté ou de dessus selon l'orientation de la face). Elles bougent et tournent avec lui.
// La grille est calculée une fois, au repos, par bakeStitches(objet) : attributs stp (position) et stn (normale).
import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { addSunlight } from './train.js'

// le trait : plus d'encre noire (style « clay » de sa référence) ; un taupe pour ce qui est blanc ou texturé,
// sinon une teinte plus foncée de la couleur de l'objet (ton sur ton)
export const INK = '#7f736a'
const tmpC = new THREE.Color()
export function clayLine(mat) {
  const m = Array.isArray(mat) ? mat[0] : mat
  const c = m?.color
  if (!c || m.map || c.r + c.g + c.b > 2.6) return INK
  return '#' + tmpC.copy(c).multiplyScalar(0.66).getHexString()
}
// une maille : w x h dans le dessin (unités du shader), cw x ch dans la scène (mètres de la scène)
export const STITCH = { w: 10, h: 8.5, cw: 0.05, ch: 0.05 * 0.85 }

const STITCH_VERT = /* glsl */ `
attribute vec3 stp;
attribute vec3 stn;
varying vec3 vStP;
varying vec3 vStN;`
const STITCH_VERT_MAIN = /* glsl */ `
vStP = stp; vStN = stn;`

const STITCH_GLSL = /* glsl */ `
uniform float uTint;
uniform float uCro;
uniform vec3 uBox0;         // la boîte qui contient les mailles de l'objet (dans son repère)
uniform vec3 uBox1;
varying vec3 vStP;
varying vec3 vStN;
#define ST_W ${STITCH.w.toFixed(1)}
#define ST_H ${STITCH.h.toFixed(1)}
#define ST_K ${(STITCH.w / STITCH.cw).toFixed(3)}
#define ST_INK vec3(0.42, 0.38, 0.35)
float stAA = 0.5; // demi-largeur de l'anticrénelage, en unités de maille (dépend de la distance)
float stHash(vec2 p, float s) { return fract(sin(dot(p, vec2(127.1, 311.7)) + s * 74.7) * 43758.5453); }
// distance (signée) au bord d'une ellipse de rayons r
float stEllipse(vec2 q, vec2 r) {
  float k0 = length(q / r), k1 = length(q / (r * r));
  return k0 * (k0 - 1.0) / max(k1, 1e-4);
}
float stSeg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
float stLine(float d, float w) { return 1.0 - smoothstep(w * 0.5 - stAA, w * 0.5 + stAA, d); }
// la grille de mailles sur la face : de face (xy), de côté (zy) ou de dessus (xz), en unités du dessin
vec2 stFace() {
  vec3 n = abs(vStN);
  vec2 uv = n.z >= max(n.x, n.y) ? vStP.xy : (n.x >= n.y ? vStP.zy : vStP.xz);
  return uv * ST_K;
}
// le numéro de la maille dans l'ordre de crochetage, de 0 à 1 : des rangs de bas en haut, en aller-retour
// (comme quand on tourne l'ouvrage). Sur le dessus d'un objet, le « bas » est le côté le plus proche de nous.
float stKey(vec2 cell) {
  vec3 n = abs(vStN);
  vec2 lo, hi; bool top = false;
  if (n.z >= max(n.x, n.y)) { lo = uBox0.xy; hi = uBox1.xy; }
  else if (n.x >= n.y) { lo = uBox0.zy; hi = uBox1.zy; }
  else { lo = uBox0.xz; hi = uBox1.xz; top = true; }
  vec2 c0 = floor(lo * ST_K / vec2(ST_W, ST_H)), c1 = floor(hi * ST_K / vec2(ST_W, ST_H));
  vec2 nc = max(c1 - c0 + 1.0, 1.0);
  float row = clamp(top ? c1.y - cell.y : cell.y - c0.y, 0.0, nc.y - 1.0);
  float col = clamp(cell.x - c0.x, 0.0, nc.x - 1.0);
  if (mod(row, 2.0) > 0.5) col = nc.x - 1.0 - col;
  return (row * nc.x + col + 0.5) / (nc.x * nc.y);
}
// dessiné : du papier blanc, une ombre grise légère, l'encre seulement pour ce qui est foncé (aucune texture)
vec3 stDrawn(float lum, vec3 albedo) {
  float alb = dot(albedo, vec3(0.299, 0.587, 0.114));
  float lit = lum / max(alb, 0.04);                                          // la lumière seule, sans la couleur
  float shadeD = 1.0 - smoothstep(0.5, 0.62, lit);
  float darkD = 1.0 - smoothstep(0.26, 0.32, alb);
  float midD = (1.0 - smoothstep(0.5, 0.56, alb)) * (1.0 - darkD);
  return mix(vec3(1.0), ST_INK, max(darkD * 0.9, max(midD * 0.16, shadeD * 0.1)));
}
float stNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(stHash(i, 9.0), stHash(i + vec2(1.0, 0.0), 9.0), f.x), mix(stHash(i + vec2(0.0, 1.0), 9.0), stHash(i + vec2(1.0, 1.0), 9.0), f.x), f.y);
}
#ifdef ST_REVEAL
uniform vec4 uRev;          // colonne et rang de départ de la grille du logo, (libre), nombre de mailles déjà faites
uniform sampler2D uOrder;   // pour chaque maille de la grille : son numéro dans l'ordre de crochetage
#endif`

const STITCH_DRAW = /* glsl */ `
{
  vec3 col = clamp(outgoingLight, 0.0, 1.0);
  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  vec2 p = stFace();
  vec2 fw = fwidth(p);
  float pxs = max(max(fw.x, fw.y), 1e-4);      // unités de maille par pixel de l'écran
  stAA = 0.5 * pxs;
  float near = smoothstep(2.5, 5.0, ST_W / pxs); // une maille de moins de ~4 pixels : on la lisse en aplat
  vec2 cell = floor(p / vec2(ST_W, ST_H));
  vec2 lp = p - cell * vec2(ST_W, ST_H);       // position dans la maille (0..ST_W, 0..ST_H)

  // --- noir et blanc : la maille « doodle », chaque maille tremble toujours de la même façon
  float cx = ST_W * 0.5 + (stHash(cell, 1.0) - 0.5) * ST_W * 0.08;
  float x0 = cx + (stHash(cell, 2.0) - 0.5) * ST_W * 0.1;
  float ey = ST_H * 0.7 + (stHash(cell, 3.0) - 0.5) * ST_W * 0.06;
  vec2 rr = ST_W * vec2(0.42 + (stHash(cell, 4.0) - 0.5) * 0.06, 0.24 + (stHash(cell, 5.0) - 0.5) * 0.05);
  float rot = (stHash(cell, 6.0) - 0.5) * 0.35;
  vec2 q = lp - vec2(cx, ey);
  q = mat2(cos(rot), sin(rot), -sin(rot), cos(rot)) * q;
  float de = stEllipse(q, rr);
  float dm = stSeg(lp, vec2(x0, -0.2), vec2(cx, ST_H * 0.5));
  float lw = clamp(1.2 * pxs, 0.45, 2.6);                                   // un trait de plume, ~1 pixel
  float inside = 1.0 - smoothstep(-stAA, stAA, de);
  float full = 1.0 - smoothstep(0.34, 0.4, lum);                            // ombre : maille pleine
  float dash = smoothstep(0.34, 0.4, lum) * (1.0 - smoothstep(0.52, 0.58, lum))
             * stLine(abs(q.y), lw) * (1.0 - smoothstep(rr.x * 0.42, rr.x * 0.5, abs(q.x)));  // demi-teinte : un trait
  float deep = 1.0 - smoothstep(0.05, 0.11, lum);
  float inkv = mix(stLine(dm, lw), max(full, dash), inside);                // le montant passe sous la boucle
  inkv = max(inkv, stLine(abs(de), lw));                                     // contour de la boucle
  inkv = max(inkv, deep);                                                    // noir profond : plein
  float flatInk = max(mix(0.14, 0.85, full), deep);                          // de loin : la même valeur, en aplat
  vec3 doodle = mix(vec3(1.0), ST_INK, mix(flatInk, inkv, near));

  // --- couleur : la maille serrée en relief (un montant, une boucle couchée), contour teinté
  // l'encre des mailles suit la couleur : jamais plus claire qu'elle (sinon un fil très foncé, comme le logo, vire au gris),
  // et le reflet est plus discret sur un fil foncé (sur un fil clair, comme le sac, rien ne change)
  vec3 ink = min(ST_INK, col * 0.5);
  vec3 edgeC = mix(col, ink, 0.58), lightC = mix(col, vec3(1.0), 0.08 + 0.32 * smoothstep(0.05, 0.45, lum));
  vec3 c = mix(col, ink, 0.32);                                              // le creux entre les mailles
  float lean = (mod(cell.y, 2.0) > 0.5 ? 1.0 : -1.0) * ST_W * 0.07;
  vec2 ma = vec2(ST_W * 0.5 - lean, -ST_H * 0.05), mb = vec2(ST_W * 0.5 + lean, ST_H * 0.65);
  float wm = ST_W * 0.42, ew = max(0.9 * pxs, ST_W * 0.08);
  float dmc = stSeg(lp, ma, mb);
  c = mix(c, edgeC, stLine(dmc, wm + ew));
  c = mix(c, mix(col, ink, 0.1), stLine(dmc, wm));
  c = mix(c, lightC, stLine(stSeg(lp + vec2(wm * 0.2, 0.0), ma, mb), wm * 0.25) * stLine(dmc, wm));
  vec2 q2 = lp - vec2(ST_W * 0.5, ST_H * 0.7);
  float dl = stEllipse(q2, vec2(ST_W * 0.5, ST_W * 0.24));
  float wl = ST_W * 0.28;
  c = mix(c, edgeC, stLine(abs(dl), wl + ew));
  c = mix(c, col, stLine(abs(dl), wl));
  c = mix(c, lightC, stLine(abs(stEllipse(q2 - vec2(0.0, wl * 0.2), vec2(ST_W * 0.5, ST_W * 0.24))), wl * 0.25) * stLine(abs(dl), wl));
  c = mix(mix(col, ink, 0.2), c, near);

  vec3 drawn = stDrawn(lum, diffuseColor.rgb);

  // chaque maille change d'état à son tour
  float k = stKey(cell);
  float isCro = step(k, uCro), isCol = step(k, uTint);
  outgoingLight = mix(drawn, mix(doodle, c, isCol), isCro);
}
`

// Les objets posés au sol ne deviennent pas des mailles : leur vraie texture apparaît.
// D'abord en gris (uCro, après le chapitre du crochet), puis en couleurs (uTint, après le catalogue).
// Elle monte comme une encre qui imbibe le papier : du bas vers le haut et de l'avant vers l'arrière, au bord irrégulier.
const PLAIN_DRAW = /* glsl */ `
{
  vec3 col = clamp(outgoingLight, 0.0, 1.0);
  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  vec3 drawn = stDrawn(lum, diffuseColor.rgb);
  vec3 f = clamp((vStP - uBox0) / max(uBox1 - uBox0, vec3(1e-3)), 0.0, 1.0);
  float n = 0.6 * stNoise(vStP.xz * 7.0 + vStP.y * 3.0) + 0.4 * stNoise(vStP.xz * 23.0 - vStP.y * 9.0);
  float k = clamp(0.5 * f.y + 0.5 * (1.0 - f.z), 0.0, 1.0) * 0.82 + n * 0.18;
  float aTex = smoothstep(k, k + 0.05, uCro * 1.05), aCol = smoothstep(k, k + 0.05, uTint * 1.05);
  outgoingLight = mix(drawn, mix(vec3(lum), col, aCol), aTex);
}
`

// le logo « se crochète » : chaque maille de sa face avant a un numéro (texture uOrder, calculée dans main.js) ;
// on ne montre que les mailles déjà faites. Lettre par lettre, en tours qui suivent la forme de la lettre.
const REVEAL = /* glsl */ `
#ifdef ST_REVEAL
{
  vec2 rp = vStP.xy * ST_K;
  ivec2 cc = ivec2(floor(rp / vec2(ST_W, ST_H))) - ivec2(uRev.xy);
  ivec2 sz = textureSize(uOrder, 0);
  float ord = 1e9;
  if (cc.x >= 0 && cc.y >= 0 && cc.x < sz.x && cc.y < sz.y) ord = texelFetch(uOrder, cc, 0).r;
  if (ord > uRev.w) discard;
}
#endif
`

// Une matière « en mailles » : une MeshStandardMaterial (lumière, ombres) dont on remplace la couleur finale.
// reveal : { rev, order } pour faire apparaître l'objet maille par maille (le logo, voir revealTexture).
// u : les avancements partagés de l'objet (voir kit) ; vtx : un petit ajout au vertex shader (le fil qui suit la pelote)
const ownUniforms = (cro = 1, tint = 1) => ({ uCro: { value: cro }, uTint: { value: tint }, uBox0: { value: new THREE.Vector3(-1, -1, -1) }, uBox1: { value: new THREE.Vector3(1, 1, 1) }, uLine: { value: 1 } })
function applyVtx(sh, vtx) {
  if (!vtx) return
  Object.assign(sh.uniforms, vtx.uniforms)
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\n' + vtx.decl)
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vtx.main)
}
export function ink(color = '#ffffff', { map = null, bumpMap = null, bumpScale = 1, rough = 0.85, side = THREE.FrontSide, reveal = null, u = ownUniforms(), vtx = null, plain = false } = {}) {
  const m = new THREE.MeshStandardMaterial({ color, map, bumpMap, bumpScale, roughness: rough, metalness: 0, side })
  m.userData.stitch = true
  m.userData.u = u
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTint = u.uTint; sh.uniforms.uCro = u.uCro; sh.uniforms.uBox0 = u.uBox0; sh.uniforms.uBox1 = u.uBox1
    if (reveal) { sh.uniforms.uRev = reveal.rev; sh.uniforms.uOrder = reveal.order }
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + STITCH_VERT)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + STITCH_VERT_MAIN)
    sh.fragmentShader = (reveal ? '#define ST_REVEAL\n' : '') + sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + STITCH_GLSL)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + REVEAL)
      .replace('#include <opaque_fragment>', (plain ? PLAIN_DRAW : STITCH_DRAW) + '#include <opaque_fragment>')
    addSunlight(sh) // le soleil des fenêtres du train (train.js)
    applyVtx(sh, vtx)
  }
  m.customProgramCacheKey = () => (reveal ? 'ink-rev' : 'ink') + (plain ? '-plain' : '') + (vtx ? '-' + vtx.key : '')
  return m
}
// l'ombre portée d'un objet déformé par vtx doit suivre la même déformation
export function depthMat(vtx) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })
  m.onBeforeCompile = (sh) => applyVtx(sh, vtx)
  m.customProgramCacheKey = () => 'depth-' + vtx.key
  return m
}

// La grille de mailles de chaque objet, calculée au repos : la position et la normale de chaque sommet,
// dans le repère de l'objet entier (root). Ainsi toutes ses pièces partagent la même grille.
const bakedBy = new WeakMap()
export function bakeStitches(root) {
  root.updateMatrixWorld(true)
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert()
  const m = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3()
  const boxes = new Map() // pour chaque trousse : la boîte de ses mailles
  root.traverse((o) => {
    // le contour d'un objet suit sa trousse : il s'efface quand l'objet devient des mailles
    if (o.isMesh && o.userData.isLine && !o.userData.keepLine && !o.material.userData.stitch) {
      const K = o.parent?.material?.userData?.kit
      if (K) { o.material = K.lineMat(o.material.userData.w.value); K.lines.push(o); o.visible = K.inked || K.u.uCro.value < 0.999 }
      return
    }
    if (!o.isMesh || !o.material?.userData?.stitch) return
    // une géométrie partagée par plusieurs pièces : chacune a besoin de sa propre grille
    if (bakedBy.has(o.geometry) && bakedBy.get(o.geometry) !== o) o.geometry = o.geometry.clone()
    bakedBy.set(o.geometry, o)
    m.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(m)
    const pos = o.geometry.attributes.position, nor = o.geometry.attributes.normal, n = pos.count
    const sp = new Float32Array(n * 3), sn = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m); sp[i * 3] = v.x; sp[i * 3 + 1] = v.y; sp[i * 3 + 2] = v.z
      if (nor) v.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize(); else v.set(0, 0, 1)
      sn[i * 3] = v.x; sn[i * 3 + 1] = v.y; sn[i * 3 + 2] = v.z
    }
    const u = o.material.userData.u
    if (u) {
      if (!boxes.has(u)) boxes.set(u, new THREE.Box3())
      const b = boxes.get(u)
      for (let i = 0; i < n; i++) b.expandByPoint(v.set(sp[i * 3], sp[i * 3 + 1], sp[i * 3 + 2]))
    }
    o.geometry.setAttribute('stp', new THREE.BufferAttribute(sp, 3))
    o.geometry.setAttribute('stn', new THREE.BufferAttribute(sn, 3))
  })
  for (const [u, b] of boxes) { u.uBox0.value.copy(b.min); u.uBox1.value.copy(b.max) }
}

// Le contour à l'encre : une copie de l'objet, un peu gonflée, dont on ne voit que l'arrière.
const smooth = new WeakMap()
function smoothGeo(geo) {
  if (!smooth.has(geo)) {
    const g = geo.clone()
    for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k)
    const s = mergeVertices(g, 1e-4)
    s.computeVertexNormals()
    smooth.set(geo, s)
  }
  return smooth.get(geo)
}
// k : l'épaisseur relative (uLine de la trousse : 1 = dessiné, 0 = plus de contour)
export function lineMat(w, { clip = null, color = INK, reveal = null, k = { value: 1 }, vtx = null } = {}) {
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide })
  if (clip) m.clippingPlanes = clip
  m.userData.w = { value: w }
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uW = m.userData.w
    sh.uniforms.uLine = k
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uW;\nuniform float uLine;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normalize(normal) * uW * uLine;')
    applyVtx(sh, vtx)
    if (reveal) {
      sh.uniforms.uRev = reveal.rev
      sh.uniforms.uOrder = reveal.order
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\n' + STITCH_VERT)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + STITCH_VERT_MAIN)
      sh.fragmentShader = '#define ST_REVEAL\n' + sh.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vStP;\nvarying vec3 vStN;\nuniform vec4 uRev;\nuniform sampler2D uOrder;\n#define ST_W ${STITCH.w.toFixed(1)}\n#define ST_H ${STITCH.h.toFixed(1)}\n#define ST_K ${(STITCH.w / STITCH.cw).toFixed(3)}`)
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + REVEAL)
    }
  }
  if (reveal) m.userData.stitch = true // le contour du logo a besoin de la grille de mailles, lui aussi
  m.customProgramCacheKey = () => (reveal ? 'line-rev' : 'line') + (vtx ? '-' + vtx.key : '')
  return m
}
const lineCache = new Map()
// w = épaisseur du contour dans les unités de l'objet (donc à diviser par son échelle)
export function outline(mesh, w = 0.012, opts = {}) {
  const color = opts.color || clayLine(mesh.material), key = w.toFixed(5) + color
  const mat = opts.clip || opts.reveal ? lineMat(w, { color, ...opts }) : (lineCache.get(key) || lineCache.set(key, lineMat(w, { color })).get(key))
  const o = new THREE.Mesh(smoothGeo(mesh.geometry), mat)
  o.raycast = () => {}
  o.castShadow = false
  o.userData.isLine = true
  if (opts.keep) o.userData.keepLine = true // garde son contour même quand l'objet est en mailles (le logo)
  mesh.add(o)
  return o
}

// Une « trousse » par objet : elle garde la liste de ses matières, pour lui rendre ses couleurs d'un coup.
// cro, tint : l'état de départ (0 = dessiné en noir et blanc ; le logo et le sac sont déjà crochetés, en couleurs)
// vtx : une déformation commune à toutes ses pièces (voir buildThread)
// stitch : les mailles (le logo, le sac) ; sinon (les objets au sol) c'est leur texture qui apparaît (PLAIN_DRAW)
// inked : la déco, en couleurs dès le départ, qui garde son contour d'encre (pseudo-2D)
export function kit({ cro = 0, tint = 0, vtx = null, stitch = false, inked = false } = {}) {
  const mats = [], lines = [], u = ownUniforms(cro, tint), lineMats = new Map()
  u.uLine.value = inked ? 1 : 1 - cro
  const K = {
    mats, lines, u, vtx, inked,
    ink(color, o = {}) { const m = ink(color, { ...o, u, vtx, plain: !stitch }); m.userData.kit = K; mats.push(m); return m },
    lineMat(w) { const key = w.toFixed(5); if (!lineMats.has(key)) lineMats.set(key, lineMat(w, { k: u.uLine, vtx })); return lineMats.get(key) },
    setCro(v) { u.uCro.value = v; if (inked) return; u.uLine.value = Math.max(0, 1 - v * 1.6); for (const l of lines) l.visible = u.uLine.value > 0.001 },
    setTint(v) { u.uTint.value = v },
  }
  return K
}

// pose une forme dans la scène : ombres + contour
export function place(mesh, x = 0, y = 0, z = 0, line = 0.012) {
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  mesh.receiveShadow = true
  if (line) outline(mesh, line)
  return mesh
}

// La texture d'ordre du logo : une case par maille de la grille, qui contient le numéro de la maille
// (1e9 = jamais). order : Float32Array de cols x rows, rang 0 en bas.
export function revealTexture(order, cols, rows) {
  const t = new THREE.DataTexture(order, cols, rows, THREE.RedFormat, THREE.FloatType)
  t.minFilter = t.magFilter = THREE.NearestFilter
  t.needsUpdate = true
  return t
}