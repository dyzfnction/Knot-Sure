// train.js — on est dans un train, sans le dessiner : c'est la lumière qui le raconte.
// La banquette est au fond du wagon ; derrière elle, une longue fenêtre (qu'on ne voit pas) laisse passer le soleil :
// il pose des taches de lumière crème pâle, d'une couleur unie, sans contour, sur le sol et sur les objets.
// Le train avance : elles glissent lentement vers la gauche, et le soleil tourne doucement (elles s'étirent et se
// déplacent), chaque fenêtre s'éclaire et s'assombrit à son rythme. (Pas de roulis : l'image ne bouge pas.)
// La paroi des fenêtres est le plan z = uWinZ ; le train roule dans le sens des x.
// La même fonction GLSL (winLight) sert au sol (buildSunFloor) et aux objets (injectée par look.js dans toutes les matières).
import * as THREE from 'three'

// la direction des rayons du soleil (de la vitre vers le sol) : venus de derrière la banquette, plongeants.
// Elle tourne lentement (tickSun) : les taches glissent et s'étirent, comme si le soleil se déplaçait.
export const SUN_DIR = new THREE.Vector3(0.18, -1, 1.03).normalize()

// uWinZ : le plan des vitres (z), réglé par main.js derrière la banquette ; uWinT : le temps ;
// uWinOn : 0 = pas de soleil (pendant le logo), 1 = le soleil entre
export const WIN = {
  uWinT: { value: 0 }, uWinOn: { value: 0 }, uWinZ: { value: -5.4 }, uWinL: { value: SUN_DIR.clone() },
}
export function tickSun(t) {
  WIN.uWinT.value = t
  WIN.uWinL.value.set(0.18 + 0.45 * Math.sin(t * 0.05), -1, 1.03 + 0.2 * Math.sin(t * 0.037 + 1)).normalize()
}

// les fenêtres, en unités de la scène (1 ≈ 25 cm) : une tous les 5, de largeurs irrégulières, assez basses (de 4,3 à 5,7) ;
// la lumière de chacune monte et baisse doucement (un nuage, des arbres), et le tout glisse vers la gauche
export const WIN_GLSL = /* glsl */ `
uniform float uWinT;
uniform float uWinOn;
uniform float uWinZ;
uniform vec3 uWinL;
#define WIN_P 5.0
#define WIN_YC 5.0
#define WIN_HH 0.7
float winHash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
// la part de soleil qui arrive au point p (0 : à l'ombre, 1 : en plein soleil)
float winLight(vec3 p) {
  float t = (p.z - uWinZ) / uWinL.z;
  if (t <= 0.0 || uWinOn <= 0.0) return 0.0;
  vec3 w = p - uWinL * t;                                   // le point de la vitre par où ce rayon est entré
  w.x += uWinT * 0.45;                                      // le train avance : les taches glissent vers la gauche
  float k = floor(w.x / WIN_P), h = winHash(k);
  float hw = WIN_P * (0.22 + 0.2 * h);                      // chaque fenêtre a sa largeur
  float px = w.x - (k + 0.5) * WIN_P - (winHash(k + 7.0) - 0.5) * 0.8;
  vec2 q = abs(vec2(px, w.y - WIN_YC)) - vec2(hw, WIN_HH);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
  float pen = 0.004 + fwidth(d) * 0.8;                      // un bord NET (juste lissé d'un pixel, sans crénelage)
  float lit = 1.0 - smoothstep(-pen, pen, d);
  float glow = 0.55 + 0.45 * smoothstep(-0.4, 0.7, sin(uWinT * 0.11 + h * 6.283)); // chaque fenêtre, plus ou moins claire
  return lit * glow * uWinOn;
}`

// ajoute la lumière des fenêtres à une matière déjà modifiée par look.js (MeshStandardMaterial)
export function addSunlight(sh) {
  Object.assign(sh.uniforms, WIN)
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vWinP;')
    .replace('#include <project_vertex>', '#include <project_vertex>\nvWinP = (modelMatrix * vec4(transformed, 1.0)).xyz;')
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vWinP;\n' + WIN_GLSL)
    .replace('#include <opaque_fragment>', /* glsl */ `
{
  // seules les faces tournées vers les fenêtres reçoivent le soleil : un peu plus clair, d'un crème très pâle
  vec3 Lv = normalize((viewMatrix * vec4(-uWinL, 0.0)).xyz);
  float wl = winLight(vWinP) * smoothstep(-0.05, 0.35, dot(normal, Lv));
  vec3 sunny = min(outgoingLight * vec3(1.05, 1.03, 0.97) + vec3(0.05, 0.045, 0.02), vec3(1.0));
  outgoingLight = mix(outgoingLight, sunny, wl);
}
#include <opaque_fragment>`)
}

// le sol : un calque transparent, juste au-dessus du sol des ombres : des taches de soleil crème pâle, rien ailleurs
// (une seule couleur, seule l'opacité varie : pas de contour plus sombre autour des taches)
export function buildSunFloor() {
  const m = new THREE.ShaderMaterial({
    uniforms: { ...WIN },
    transparent: true, depthWrite: false,
    vertexShader: /* glsl */ `
varying vec3 vP;
void main() { vec4 wp = modelMatrix * vec4(position, 1.0); vP = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: /* glsl */ `
varying vec3 vP;
${WIN_GLSL}
void main() {
  float wl = winLight(vP);
  float fade = 1.0 - smoothstep(10.0, 18.0, length(vP.xz - vec2(-1.0, -1.5)));   // pas de bord visible au loin
  gl_FragColor = vec4(1.0, 0.94, 0.78, 0.5 * wl * fade);
}`,
  })
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(60, 60, 40, 40), m) // subdivisé : deux grands triangles faussaient la position au loin
  mesh.rotation.x = -Math.PI / 2; mesh.position.y = 0.004; mesh.renderOrder = 1
  return mesh
}
