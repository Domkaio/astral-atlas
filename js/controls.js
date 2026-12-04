"use strict";
/**
 * Astral Atlas — Entrada do usuário: mouse, toque, roda e teclado.
 */
/** Descobre qual astro está sob o cursor (raycast). */
function pickBody(e) {
  if (camDist > 500 || !solarGroup.visible) return null;
  ndc.set(e.clientX / innerWidth * 2 - 1, -e.clientY / innerHeight * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const h = raycaster.intersectObjects(hitSpheres, false);
  return h.length ? h[0].object.userData.o : null;
}
addEventListener("pointermove", (e) => {
  cursorEl.style.transform = `translate3d(${e.clientX}px,${e.clientY}px,0)`;
  cursorEl.classList.toggle("h", !!(e.target.closest("button,select,input,li,.lab,.it,a") || e.target === canvas && !pointers.size && pickBody(e)));
});
canvas.addEventListener("pointerdown", (e) => {
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  moved = 0;
  cursorEl.classList.add("p");
});
canvas.addEventListener("pointermove", (e) => {
  const p = pointers.get(e.pointerId);
  if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y;
  p.x = e.clientX;
  p.y = e.clientY;
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinch) zoomBy(pinch / d);
    pinch = d;
  } else {
    moved += Math.abs(dx) + Math.abs(dy);
    yv = -dx * 4e-3;
    pv = dy * 4e-3;
    yaw += yv;
    pitch = clamp(pitch + pv, -1.5, 1.5);
  }
});
const endPointer = (e) => {
  pointers.delete(e.pointerId);
  pinch = 0;
  cursorEl.classList.remove("p");
  if (!pointers.size && moved < 6 && e.type === "pointerup") {
    const o = pickBody(e);
    if (o) selectBody(o);
  }
};
canvas.addEventListener("pointerup", endPointer);
canvas.addEventListener("pointercancel", endPointer);
/** Multiplica a distância da câmera; ao se afastar muito de um corpo, volta ao sistema. */
function zoomBy(f) {
  targetDist = clamp(targetDist * f, minDistance(), maxDistance());
  if (focused && targetDist > Math.max(70, focused.size * 45)) {
    unfocus();
    targetDist = Math.max(targetDist, 150);
  }
}
canvas.addEventListener("wheel", (e) => {
  e.preventDefault();
  if (e.deltaY < 0 && !focused) {
    const o = pickBody(e);
    if (o) {
      selectBody(o);
      return;
    }
  }
  zoomBy(Math.exp(e.deltaY * 12e-4));
}, { passive: false });
addEventListener("keydown", (e) => {
  if (e.target.tagName === "INPUT") return;
  const k = e.key;
  if (k === "Escape") goHome();
  if (k === " ") {
    e.preventDefault();
    $("#pause").click();
  }
  if (k === "ArrowLeft") yv = -0.02;
  if (k === "ArrowRight") yv = 0.02;
  if (k === "ArrowUp") pv = -0.015;
  if (k === "ArrowDown") pv = 0.015;
  if (k === "+" || k === "=") zoomBy(0.8);
  if (k === "-") zoomBy(1.25);
  if (k === "1") goToLevel(1);
  if (k === "2") goToLevel(2);
  if (k === "3") goToLevel(3);
});
