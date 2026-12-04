"use strict";
/**
 * Astral Atlas — Câmera orbital, níveis de escala (Corpo > Sistema > Galáxia > Grupo Local) e trilha de navegação.
 */
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
let yaw = 0.6, pitch = 0.5, camDist = 3600, targetDist = 150, yv = 0, pv = 0, noAuto = 0, simSpeed = 86400, lastCrumbKey = "", moved = 0, pinch = 0;
const introEnd = performance.now() + 6e3, camTarget = new THREE.Vector3(), canvas = $("#gl"), cursorEl = $("#cur"), pointers = /* @__PURE__ */ new Map(), raycaster = new THREE.Raycaster(), ndc = new THREE.Vector2();
/** Atualiza a câmera orbital: segue o alvo, suaviza o zoom em escala logarítmica e inércia. */
function updateCamera(dt, now) {
  let k = 1 - Math.pow(5e-4, dt);
  if (now < introEnd) k *= 0.3;
  if (focusedObject) {
    focusedObject.getWorldPosition(tmpWorld);
    camTarget.distanceTo(tmpWorld) < camDist * 0.6 ? camTarget.copy(tmpWorld) : camTarget.lerp(tmpWorld, k * 0.8);
  } else camTarget.lerp(ORIGIN, k);
  camDist *= Math.pow(targetDist / camDist, k);
  if (focused && !pointers.size && !settings.rm) yaw += dt * 0.04;
  yaw += yv;
  pitch = clamp(pitch + pv, -1.5, 1.5);
  yv *= 0.93;
  pv *= 0.93;
  camera.position.set(camTarget.x + camDist * Math.cos(pitch) * Math.sin(yaw), camTarget.y + camDist * Math.sin(pitch), camTarget.z + camDist * Math.cos(pitch) * Math.cos(yaw));
  camera.lookAt(camTarget);
  backdropGroup.position.copy(camera.position);
}
const minDistance = () => focused ? focused.moon ? focused.size * 2.5 : focused.size * 1.6 : 10, maxDistance = () => 5200, currentLevel = () => focused && camDist < Math.max(60, focused.size * 40) ? 0 : camDist < 500 ? 1 : camDist < 2800 ? 2 : 3;
/** Atualiza trilha de navegação e destaque da escala atual. */
function updateBreadcrumbs() {
  const l = currentLevel(), it = [["Universo", -1], ["Grupo Local", 3], ["Via L\xE1ctea", 2], ["Sistema Solar", 1]].slice(0, l === 3 ? 2 : l === 2 ? 3 : 4);
  if (l === 0) {
    if (focused.moon) it.push([focused.parent.n, "p"]);
    it.push([focused.n, -1]);
  }
  $("#crumbs").innerHTML = it.map((x, i) => i === it.length - 1 ? `<b>${x[0]}</b>` : `<a data-g="${x[1]}">${x[0]}</a>`).join("<i>\u203A</i>");
  document.querySelectorAll("#rail button").forEach((b) => b.classList.toggle("on", +b.dataset.l === l));
}
