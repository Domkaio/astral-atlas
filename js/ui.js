"use strict";
/**
 * Astral Atlas — Interface: busca, catálogo, dock de tempo, camadas e ajustes.
 */
const allMoons = () => P.flatMap((b) => b.ml.map((m) => ({ n: m[0], parent: b, moon: true })));
$("#q").oninput = (e) => {
  const q = e.target.value.trim().toLowerCase(), r = $("#res");
  if (!q) {
    r.style.display = "none";
    return;
  }
  const l = [...ALL.map((b) => ({ o: b, s: b.t })), ...allMoons().map((m) => ({ o: m, s: "Lua de " + m.parent.n }))].filter((x) => x.o.n.toLowerCase().includes(q)).slice(0, 10);
  r.innerHTML = "";
  l.forEach((x) => {
    const li = document.createElement("li");
    li.innerHTML = `${x.o.n}<small>${x.s}</small>`;
    li.onclick = () => {
      let o = x.o;
      if (o.moon) {
        buildMoons(o.parent);
        o = o.parent.moons.find((m) => m.n === o.n);
      }
      selectBody(o);
      $("#q").value = "";
    };
    r.appendChild(li);
  });
  r.style.display = l.length ? "block" : "none";
};
/** Desenha a lista do catálogo (com filtro e favoritos). */
function renderDrawer() {
  const f = $("#df").value.trim().toLowerCase(), d = $("#dl");
  d.innerHTML = "";
  const grp = (t, l) => {
    l = l.filter((b) => !f || (b.n + b.t).toLowerCase().includes(f));
    if (!l.length) return;
    d.insertAdjacentHTML("beforeend", "<h4>" + t + "</h4>");
    l.forEach((b) => {
      const x = document.createElement("div");
      x.className = "it";
      x.innerHTML = `<i style="background:radial-gradient(circle at 30% 30%,#fff9,${b.c} 50%,#000b)"></i><div><b>${b.n}</b><small>${b.t}${b.mo ? " \xB7 " + b.mo + " luas" : ""}</small></div><button class="st" title="Favoritar">${isFav(b) ? "\u2605" : "\u2606"}</button>`;
      x.onclick = () => selectBody(b);
      x.querySelector(".st").onclick = (ev) => {
        ev.stopPropagation();
        toggleFav(b);
        renderDrawer();
      };
      d.appendChild(x);
    });
  };
  grp("Favoritos", ALL.filter(isFav));
  grp("Estrela", [SUN]);
  grp("Planetas", P.filter((b) => !/anão/.test(b.t)));
  grp("Planetas an\xF5es", P.filter((b) => /anão/.test(b.t)));
}
$("#bcat").onclick = () => {
  renderDrawer();
  $("#drawer").classList.toggle("on");
};
$("#df").oninput = renderDrawer;
$("#dx").onclick = () => $("#drawer").classList.remove("on");
$("#px").onclick = goHome;
$("#fav").onclick = () => {
  if (focused && !focused.moon) {
    toggleFav(focused);
    $("#fav").textContent = isFav(focused) ? "\u2605" : "\u2606";
  }
};
document.querySelectorAll(".tabs button").forEach((b) => b.onclick = () => showTab(b.dataset.t));
document.querySelectorAll("#rail button").forEach((b) => b.onclick = () => goToLevel(+b.dataset.l));
$("#crumbs").onclick = (e) => {
  const g = e.target.dataset.g;
  if (g === "p") selectBody(focused.parent);
  else if (g !== void 0 && +g > 0) goToLevel(+g);
};
const SPEED_STEPS = [["live", "Ao vivo"], [3600, "1 h/s"], [86400, "1 d/s"], [2592e3, "1 m\xEAs/s"], [31557600, "1 ano/s"], [315576e3, "10 anos/s"]];
/** Destaca a velocidade de tempo ativa no dock. */
function markSpeed() {
  document.querySelectorAll("#spd button").forEach((b) => b.classList.toggle("on", isLive ? b.dataset.v === "live" : +b.dataset.v === simSpeed));
  $("#pause").textContent = paused ? "\u25B6" : "\u275A\u275A";
}
SPEED_STEPS.forEach(([v, t]) => {
  const b = document.createElement("button");
  b.textContent = t;
  b.dataset.v = v;
  b.onclick = () => {
    if (v === "live") {
      isLive = true;
      simTime = Date.now();
    } else {
      isLive = false;
      simSpeed = +v;
    }
    paused = false;
    markSpeed();
  };
  $("#spd").appendChild(b);
});
$("#pause").onclick = () => {
  paused = !paused;
  markSpeed();
};
$("#now").onclick = () => {
  isLive = true;
  paused = false;
  simTime = Date.now();
  markSpeed();
};
$("#dt").onchange = (e) => {
  const t = new Date(e.target.value).getTime();
  if (!isNaN(t)) {
    simTime = t;
    isLive = false;
    paused = true;
    markSpeed();
  }
};
markSpeed();
$("#lMoon").onchange = () => {
  if (shown && shown.mg) {
    shown.mg.visible = $("#lMoon").checked;
    if (!shown.mg.visible) shown.moons.forEach((m) => m.lab.style.display = "none");
  }
};
$("#bfs").onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
$("#bset").onclick = () => $("#set").classList.toggle("on");
$("#sq").value = settings.q;
$("#srm").checked = settings.rm;
$("#scc").checked = settings.cc;
const hasFinePointer = matchMedia("(pointer:hasFinePointer)").matches, applyCursorSetting = () => document.documentElement.classList.toggle("cc", hasFinePointer && settings.cc);
applyCursorSetting();
$("#sq").onchange = (e) => {
  settings.q = e.target.value;
  store.set("q", settings.q);
  resize();
};
$("#srm").onchange = (e) => {
  settings.rm = e.target.checked;
  store.set("rm", settings.rm);
};
$("#scc").onchange = (e) => {
  settings.cc = e.target.checked;
  store.set("cc", settings.cc);
  applyCursorSetting();
};
$("#sclr").onclick = () => {
  try {
    Object.keys(localStorage).filter((k) => k.startsWith("aa:")).forEach((k) => localStorage.removeItem(k));
  } catch (e) {
  }
  location.reload();
};
addEventListener("resize", resize);
