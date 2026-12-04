"use strict";
/**
 * Astral Atlas — Seleção de astros e painel de informações (resumo, dados, luas e dados ao vivo).
 */
/** Restaura a opacidade padrão das linhas de órbita. */
function dimOrbits() {
  ALL.forEach((b) => {
    if (b.line) b.line.material.opacity = 0.2;
  });
}
/** Solta o foco do astro atual. */
function unfocus() {
  focused = focusedObject = null;
  showMoons(null);
  $("#panel").classList.remove("on");
  dimOrbits();
  noAuto = performance.now() + 2500;
}
/** Volta à visão geral do Sistema Solar. */
function goHome() {
  unfocus();
  targetDist = 150;
}
/** Vai para uma escala: 0 corpo, 1 sistema, 2 galáxia, 3 Grupo Local. */
function goToLevel(l) {
  if (l === 0) selectBody(ALL[3]);
  else {
    unfocus();
    targetDist = [0, 150, 1500, 4500][l];
  }
}
const isFav = (o) => favs.includes(o.n), toggleFav = (o) => {
  favs = isFav(o) ? favs.filter((n) => n !== o.n) : [...favs, o.n];
  store.set("fav", favs);
};
/** Foca um astro/lua: câmera, órbitas, luas, painel e textura de alta resolução. */
function selectBody(o) {
  focused = o;
  focusedObject = o.moon ? o.mesh : o.obj;
  const pl = o.moon ? o.parent : o;
  showMoons(pl);
  dimOrbits();
  if (pl.line) pl.line.material.opacity = 0.75;
  upgradeTexture(pl);
  targetDist = o.moon ? o.size * 7 : o.sun ? 24 : o.size * 5;
  fillPanel(o);
  $("#panel").classList.add("on");
  $("#drawer").classList.remove("on");
  $("#q").blur();
  $("#res").style.display = "none";
  updateBreadcrumbs();
}
/** Alterna a aba do painel (r resumo, d dados, l luas). */
function showTab(t) {
  $("#panel").dataset.tab = t;
  document.querySelectorAll(".tabs button").forEach((b) => b.classList.toggle("on", b.dataset.t === t));
}
/** Preenche o painel com os dados do astro. */
function fillPanel(o) {
  const m = o.moon, pl = m ? o.parent : o, u = (v) => v.toLocaleString("pt-BR"), g = (a) => a.map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join("");
  $("#pn").textContent = o.n;
  $("#pt").textContent = m ? "Lua de " + pl.n : o.t;
  $("#pd").textContent = m ? "Sat\xE9lite natural de " + pl.n + ". Esta vers\xE3o traz apenas dados m\xE9dios de \xF3rbita." : o.s;
  $("#fav").textContent = isFav(o) ? "\u2605" : "\u2606";
  $("#fav").style.visibility = m ? "hidden" : "visible";
  $("#big").innerHTML = g(m ? [["Semi-eixo", u(o.a) + " mil km"], ["Per\xEDodo", u(o.P) + " d"], ["Planeta", pl.n]] : [["Raio", u(o.r) + " km"], ["Dia", o.d], ["Temp.", o.T]]);
  $("#st").innerHTML = g(m ? [["Semi-eixo maior", u(o.a) + " mil km"], ["Per\xEDodo orbital", u(o.P) + " dias"], ["Planeta", pl.n], ["Raio", MOON_RADIUS_KM[o.n] ? u(MOON_RADIUS_KM[o.n]) + " km" : "N\xE3o dispon\xEDvel"]] : [["Raio", u(o.r) + " km"], ["Massa", o.m], ["Dia", o.d], ["Gravidade", o.g], ["Temperatura", o.T], ["Luas conhecidas", o.mo]]);
  const has = pl.ml.length > 0;
  $("#tl").style.display = has ? "" : "none";
  $("#mn").textContent = has ? `${pl.ml.length} de ${pl.mo} luas conhecidas` : "";
  if (has) {
    buildMoons(pl);
    $("#chips").innerHTML = "";
    pl.moons.forEach((mo) => {
      const c = document.createElement("button");
      c.className = "chip" + (mo === o ? " on" : "");
      c.textContent = mo.n;
      c.onclick = () => selectBody(mo);
      $("#chips").appendChild(c);
    });
  }
  if (m && has) showTab("l");
  else if (!has && $("#panel").dataset.tab === "l") showTab("r");
  $("#panel").scrollTop = 0;
  updateLiveData();
}
/** Atualiza distâncias e tempo de luz em tempo real. */
function updateLiveData() {
  const o = focused;
  if (!o) return;
  const e = ALL[3].AU, p = o.moon ? o.parent : o;
  let r;
  if (o.moon) r = [["Dist\xE2ncia ao Sol", p.AU.length().toFixed(3) + " UA"], ["Dist\xE2ncia \xE0 Terra", p.AU.distanceTo(e).toFixed(3) + " UA"]];
  else if (o.sun) r = [["Dist\xE2ncia \xE0 Terra", e.length().toFixed(4) + " UA"], ["Luz at\xE9 a Terra", "\u2248 8 min 19 s"]];
  else {
    const ds = o.AU.length(), de = o.AU.distanceTo(e);
    r = [["Dist\xE2ncia ao Sol", ds.toFixed(3) + " UA"], ["Dist\xE2ncia \xE0 Terra", de.toFixed(3) + " UA"], ["Luz at\xE9 a Terra", o === ALL[3] ? "\u2014" : (de * 8.317).toFixed(1) + " min"], ["Ano", o.P > 730 ? (o.P / 365.256).toFixed(1) + " anos" : o.P.toFixed(0) + " dias"]];
  }
  $("#live").innerHTML = r.map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join("");
}
