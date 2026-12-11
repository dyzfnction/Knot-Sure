// mannequin.js — le corps des persos : un stickman tout simple, comme dans un carnet de croquis.
// Une tête ronde, pleine, à l'encre, un trait pour le buste et pour les bras, et des jambes en triangles
// noirs qui s'évasent vers le bas (comme un pantalon large). Tout est à plat, à l'encre : pas d'ombre, pas de visage.
// Même usage qu'avant : buildMannequin(parent) → { pose(J, fwd, shoulderOf), head }.
import * as THREE from 'three'

export const MQ = { INK: '#231b1d', HEAD: '#231b1d' } // l'encre du site (--ink) ; la tête aussi est noire
const INK = new THREE.MeshBasicMaterial({ color: MQ.INK })
const HEAD_IN = new THREE.MeshBasicMaterial({ color: MQ.HEAD })
const HEAD_RING = new THREE.MeshBasicMaterial({ color: MQ.INK, side: THREE.BackSide })
const BALL = new THREE.SphereGeometry(1, 28, 20)
export const HEAD_R = 0.2
const LINE = 0.024 // l'épaisseur d'un trait (bras, buste)
const SIDES = [-1, 1]

// un segment de a à b, de rayon ra côté a et rb côté b (un trait, ou un triangle de jambe)
function seg(ra, rb) {
  const geo = new THREE.CylinderGeometry(rb, ra, 1, 12, 1); geo.translate(0, 0.5, 0)
  return new THREE.Mesh(geo, INK)
}
const UP = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3()
function setSeg(m, a, b) {
  d.subVectors(b, a); const L = d.length()
  m.position.copy(a); m.scale.set(1, Math.max(L, 1e-4), 1)
  if (L > 1e-6) m.quaternion.setFromUnitVectors(UP, d.multiplyScalar(1 / L))
}
// une articulation : une petite boule d'encre, pour que deux traits se raccordent sans trou
function dot(r) { const m = new THREE.Mesh(BALL, INK); m.scale.setScalar(r); return m }

export function buildMannequin(parent) {
  // la tête : un rond d'encre (la face arrière, un peu plus grande) autour d'un rond clair
  const head = new THREE.Group()
  const fill = new THREE.Mesh(BALL, HEAD_IN); fill.scale.setScalar(HEAD_R)
  const ring = new THREE.Mesh(BALL, HEAD_RING); ring.scale.setScalar(HEAD_R + LINE * 1.3)
  head.add(fill, ring)
  const torso = seg(LINE, LINE), neck = dot(LINE)
  const arms = {}, legs = {}
  for (const s of SIDES) {
    arms[s] = { up: seg(LINE, LINE), low: seg(LINE, LINE * 0.9), elb: dot(LINE) }
    // la jambe : fine à la hanche, elle s'élargit jusqu'au pied (le triangle du dessin)
    legs[s] = { up: seg(0.03, 0.06), low: seg(0.06, 0.13), knee: dot(0.06) }
  }
  parent.add(head, torso, neck, ...SIDES.flatMap((s) => [arms[s].up, arms[s].low, arms[s].elb, legs[s].up, legs[s].low, legs[s].knee]))
  parent.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false } })

  const sh = new THREE.Vector3(), top = new THREE.Vector3()
  function pose(J) {
    head.position.copy(J.head)
    // le cou : juste sous la tête ; les bras partent tous les deux d'un même point, un peu plus bas
    top.copy(J.head).addScaledVector(UP, -HEAD_R)
    setSeg(torso, J.hip, top); neck.position.copy(top)
    sh.copy(J.hip).lerp(top, 0.82)
    for (const s of SIDES) {
      const a = arms[s]
      setSeg(a.up, sh, J['elb' + s]); setSeg(a.low, J['elb' + s], J['hand' + s]); a.elb.position.copy(J['elb' + s])
      const l = legs[s]
      if (J['knee' + s] && J['foot' + s]) {
        const foot = J['toe' + s] ? J['foot' + s].clone().lerp(J['toe' + s], 0.3) : J['foot' + s]
        setSeg(l.up, J.hip, J['knee' + s]); setSeg(l.low, J['knee' + s], foot); l.knee.position.copy(J['knee' + s])
      }
    }
  }
  return { pose, head }
}