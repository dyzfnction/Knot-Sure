// mannequin.js — le corps des persos, d'après sa référence « La promenade des persos » : un mannequin chauve,
// SANS visage, en cel-shading (deux gris à plat, la lumière en haut à gauche), au trait fin comme le reste du webdoc.
// Les vêtements (clothes.js) se posent par-dessus : on voit la tête ronde, le bout des bras (les mains).
import * as THREE from 'three'
import { garment, setGarment } from './clothes.js'

export const MQ = { INK: '#6d6058', LIGHT: '#d4d0cb', DARK: '#aea8a1' }
const CEL = new THREE.ShaderMaterial({
  uniforms: { uL: { value: new THREE.Color(MQ.LIGHT) }, uD: { value: new THREE.Color(MQ.DARK) } },
  vertexShader: 'varying vec3 vN;\nvoid main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'uniform vec3 uL, uD;\nvarying vec3 vN;\nvoid main(){ float l = dot(normalize(vN), normalize(vec3(-0.8, 0.45, 0.5)));\n gl_FragColor = vec4(l > -0.25 ? uL : uD, 1.0);\n #include <colorspace_fragment>\n}',
})
const INK_M = new THREE.MeshBasicMaterial({ color: MQ.INK, side: THREE.BackSide })
const LINE = 0.016 // le trait : aussi fin que celui des vêtements et des objets
const BALL = new THREE.SphereGeometry(1, 28, 20)
function ball(r) {
  const g = new THREE.Group()
  const m = new THREE.Mesh(BALL, CEL); m.scale.setScalar(r)
  const h = new THREE.Mesh(BALL, INK_M); h.scale.setScalar(r + LINE)
  g.add(m, h); return g
}
const SIDES = [-1, 1]
export const HEAD_R = 0.34

// J : hip, neck, head, knee±1, foot±1, elb±1, hand±1 ; shoulderOf(J, s, fwd) : le départ des bras (celui des vêtements)
export function buildMannequin(parent) {
  const arms = {}, hands = {} // (pas de jambes : le pantalon et les chaussures les couvrent)
  for (const s of SIDES) {
    arms[s] = garment(() => 0.045, CEL, LINE, INK_M); hands[s] = ball(0.06)
  }
  const head = ball(HEAD_R)
  parent.add(head, ...SIDES.flatMap((s) => [arms[s], hands[s]]))
  function pose(J, fwd, shoulderOf) {
    head.position.copy(J.head)
    for (const s of SIDES) {
      setGarment(arms[s], shoulderOf(J, s, fwd), J['elb' + s], J['hand' + s], fwd); hands[s].position.copy(J['hand' + s])
    }
  }
  return { pose, head }
}
