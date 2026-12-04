"use strict";
/**
 * Astral Atlas — Laço de animação (tempo, fades entre escalas, rótulos) e inicialização.
 */
let last = performance.now(), tick = 0;
/** Laço principal: relógio, escalas/fades, órbitas, rótulos e render. */
function frame(now) {
  const dt = Math.min((now - last) / 1e3, 0.1);
  last = now;
  if (!paused) {
    isLive ? simTime = Date.now() : simTime += dt * simSpeed * 1e3;
    moonClock += dt;
  }
  const fG = smoothstep(260, 900, camDist) * (1 - smoothstep(2200, 3400, camDist)), fL = smoothstep(2200, 3400, camDist), near = camDist < 500;
  solarGroup.visible = camDist < 1700;
  solarGroup.scale.setScalar(Math.max(0.02, 1 - smoothstep(250, 1500, camDist) * 0.98));
  galaxyGroup.visible = fG + fL > 0.01;
  scenery.gg.visible = fG > 0.01;
  scenery.lg.visible = fL > 0.01;
  scenery.gal.material.opacity = 0.8 * fG;
  scenery.core.material.opacity = 0.9 * fG;
  scenery.mk.material.opacity = fG;
  scenery.lgs.forEach((s) => s.material.opacity = fL * 0.9);
  scenery.mk.scale.setScalar(1.6 + Math.sin(now / 300) * 0.5);
  if (solarGroup.visible) {
    const lb = $("#lLab").checked && near, orb = $("#lOrb").checked;
    ALL.forEach((b) => {
      if (!b.sun) {
        b.AU = keplerPosition(b, simTime);
        b.obj.position.copy(compressDistance(b.AU));
        b.line.visible = orb;
      }
      if (!settings.rm && !paused) b.mesh.rotation.y += dt * (b.n === "V\xEAnus" ? -0.1 : b.sun ? 0.05 : 0.35);
      if (b.clouds) b.clouds.rotation.y += dt * 0.02;
      b.obj.getWorldPosition(tmpWorld);
      if (lb || b === focused) {
        placeLabel(b.lab, tmpWorld);
        b.lab.classList.toggle("on", b === focused);
      } else b.lab.style.display = "none";
    });
    if (!settings.rm) {
      scenery.belt.rotation.y += dt * 4e-3;
      scenery.kb.rotation.y += dt * 6e-4;
    }
    if (shown && shown.mg && shown.mg.visible) shown.moons.forEach((m) => {
      const a = m.ph + moonClock * 6.2832 / (1.4 * Math.pow(m.P, 0.6));
      m.mesh.position.set(Math.cos(a) * m.rr, Math.sin(a) * m.rr * Math.sin(m.inc), Math.sin(a) * m.rr * Math.cos(m.inc));
      m.mesh.getWorldPosition(tmpWorld);
      placeLabel(m.lab, tmpWorld);
      m.lab.classList.toggle("on", m === focused);
    });
    if (!focused && now > noAuto && now > introEnd && camDist < 260) {
      let bs = null, bd = 1e9;
      ALL.forEach((b) => {
        b.obj.getWorldPosition(tmpWorld);
        const d = camera.position.distanceTo(tmpWorld);
        if (d < b.size * 6 && d < bd) {
          bd = d;
          bs = b;
        }
      });
      if (bs) selectBody(bs);
    }
  } else ALL.forEach((b) => b.lab.style.display = "none");
  scenery.gl.forEach((x) => {
    if (fG > 0.35) {
      x.o.getWorldPosition(tmpWorld);
      placeLabel(x.l, tmpWorld);
    } else x.l.style.display = "none";
  });
  scenery.lgl.forEach((x) => {
    if (fL > 0.35) {
      x.o.getWorldPosition(tmpWorld);
      placeLabel(x.l, tmpWorld);
    } else x.l.style.display = "none";
  });
  if ((tick += dt) > 0.25) {
    tick = 0;
    updateLiveData();
    const k = currentLevel() + (focused ? focused.n : "");
    if (k !== lastCrumbKey) {
      lastCrumbKey = k;
      updateBreadcrumbs();
    }
    const d = new Date(simTime), y = d.getFullYear();
    $("#clock").innerHTML = d.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "medium" }) + (isLive && !paused ? " <b>\u25CF AO VIVO</b>" : paused ? " <b>\u275A\u275A PAUSADO</b>" : "") + (y < 1800 || y > 2050 ? " <b>fora da validade</b>" : "");
  }
  updateCamera(dt, now);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
setTimeout(() => {
  if (!renderer) return;
  try {
    buildScene();
    resize();
    updateBreadcrumbs();
    if (settings.rm) camDist = 150;
    requestAnimationFrame(frame);
    $("#loader").classList.add("off");
    if (!store.get("hint", 0)) {
      $("#hint").classList.add("on");
      setTimeout(() => $("#hint").classList.remove("on"), 9e3);
      store.set("hint", 1);
    }
  } catch (err) {
    $("#lt").textContent = "Erro ao iniciar: " + err.message;
    console.error(err);
  }
}, 80);
