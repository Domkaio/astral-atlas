"use strict";
/**
 * Astral Atlas — Renderer, cena, grupos principais e ajudantes (rótulos HTML, nuvens de pontos).
 */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: $("#gl"), antialias: true });
} catch (e) {
  $("#lt").textContent = "Seu navegador n\xE3o suporta WebGL.";
}
const PIXEL_RATIOS = { b: 1, m: Math.min(devicePixelRatio, 1.5), a: Math.min(devicePixelRatio, 2) };
/** Ajusta renderer e câmera ao tamanho da janela e à qualidade escolhida. */
function resize() {
  renderer.setPixelRatio(PIXEL_RATIOS[settings.q]);
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, 0.05, 9e3), solarGroup = new THREE.Group(), galaxyGroup = new THREE.Group(), backdropGroup = new THREE.Group();
scene.add(solarGroup, galaxyGroup, backdropGroup);
galaxyGroup.visible = false;
const tmpVec = new THREE.Vector3(), tmpWorld = new THREE.Vector3(), ORIGIN = new THREE.Vector3(), labs = $("#labels");
/** Cria um rótulo HTML flutuante (planeta, lua ou ponto da galáxia). */
function makeLabel(t, cls, fn) {
  const d = document.createElement("div");
  d.className = "lab " + cls;
  d.innerHTML = "<span>" + t + "</span>";
  if (fn) d.onclick = fn;
  labs.appendChild(d);
  return d;
}
/** Projeta uma posição 3D na tela e move o rótulo até lá. */
function placeLabel(el, v) {
  tmpVec.copy(v).project(camera);
  if (tmpVec.z > 1 || Math.abs(tmpVec.x) > 1.1 || Math.abs(tmpVec.y) > 1.1) {
    el.style.display = "none";
    return;
  }
  el.style.display = "block";
  el.style.transform = `translate(${(tmpVec.x * 0.5 + 0.5) * innerWidth}px,${(-tmpVec.y * 0.5 + 0.5) * innerHeight}px)`;
}
/** Cria uma nuvem de pontos coloridos; fn preenche posição/cor de cada ponto. */
function makePoints(n, fn, size, op) {
  const p = new Float32Array(n * 3), c = new Float32Array(n * 3), col = new THREE.Color();
  for (let i = 0; i < n; i++) fn(i, p, c, col);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(p, 3));
  g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ size, sizeAttenuation: false, vertexColors: true, map: dot, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending }));
}
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
