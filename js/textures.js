"use strict";
/**
 * Astral Atlas — Texturas procedurais dos astros.
 * Cada astro tem um "padrão" fn(x, y, z) => [r, g, b, alfa, relevo], onde (x, y, z) é um ponto
 * na esfera unitária. Primeiro gera-se uma versão leve; ao se aproximar do astro, versões
 * maiores são geradas aos poucos (sem travar a tela). Não são fotografias reais.
 */

// ---------- geradores de textura esférica ----------

/** Textura equirretangular (síncrona), usada para versões pequenas. */
function makeTexture(w, h, fn) {
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d"), image = ctx.createImageData(w, h), d = image.data;
  for (let j = 0; j < h; j++) {
    const phi = (j + 0.5) / h * Math.PI, y = Math.cos(phi), r = Math.sin(phi);
    for (let i = 0; i < w; i++) {
      const theta = i / w * Math.PI * 2, p = fn(Math.cos(theta) * r, y, Math.sin(theta) * r), k = (j * w + i) * 4;
      d[k] = p[0]; d[k + 1] = p[1]; d[k + 2] = p[2]; d[k + 3] = p[3] ?? 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 8;
  return texture;
}

/** Versão em fatias de tempo: devolve (mapa de cor, mapa auxiliar de relevo/brilho). */
function makeTextureAsync(w, h, fn, done) {
  const color = document.createElement("canvas"), aux = document.createElement("canvas");
  color.width = aux.width = w; color.height = aux.height = h;
  const cc = color.getContext("2d"), ca = aux.getContext("2d");
  const imgC = cc.createImageData(w, h), imgA = ca.createImageData(w, h);
  let row = 0;
  (function step() {
    const start = performance.now();
    while (row < h && performance.now() - start < 10) {
      const phi = (row + 0.5) / h * Math.PI, y = Math.cos(phi), r = Math.sin(phi);
      for (let i = 0; i < w; i++) {
        const theta = i / w * Math.PI * 2, p = fn(Math.cos(theta) * r, y, Math.sin(theta) * r), k = (row * w + i) * 4, q = p[4] ?? 128;
        imgC.data[k] = p[0]; imgC.data[k + 1] = p[1]; imgC.data[k + 2] = p[2]; imgC.data[k + 3] = 255;
        imgA.data[k] = imgA.data[k + 1] = imgA.data[k + 2] = q; imgA.data[k + 3] = 255;
      }
      row++;
    }
    if (row < h) return requestAnimationFrame(step);
    cc.putImageData(imgC, 0, 0); ca.putImageData(imgA, 0, 0);
    const map = new THREE.CanvasTexture(color), bump = new THREE.CanvasTexture(aux);
    map.anisotropy = bump.anisotropy = 8;
    done(map, bump);
  })();
}

// ---------- padrões de superfície ----------
const GAS_PALETTES = {
  "Júpiter": { a: "#e8d2ae", b: "#a5683f", freq: 22, turb: 3.2 },
  "Saturno": { a: "#f1e4ba", b: "#c4a36b", freq: 15, turb: 1.0 },
  "Urano": { a: "#bff2f4", b: "#8fd8df", freq: 7, turb: 0.35 },
  "Netuno": { a: "#6a8cff", b: "#2845c0", freq: 11, turb: 1.4 },
};
const longitude = (x, z) => Math.atan2(z, x);

function sunPattern() {
  const dark = hexToRgb("#c63a05"), mid = hexToRgb("#ff9a22"), hot = hexToRgb("#fff0b0");
  return (x, y, z) => {
    const t = clamp(fbm(x * 7, y * 7, z * 7, 5) * 0.9 + fbm(x * 2, y * 2, z * 2, 4) * 0.5 - 0.15, 0, 1.2);
    let c = t < 0.6 ? mixColor(dark, mid, t / 0.6) : mixColor(mid, hot, clamp((t - 0.6) / 0.5, 0, 1));
    const spot = fbm(x * 3 + 11, y * 3, z * 3, 3);
    if (Math.abs(y) < 0.45 && spot > 0.66) c = shade(c, 1 - clamp((spot - 0.66) * 6, 0, 0.7));
    return [...c, 255, 128];
  };
}

function gasPattern(b) {
  const pal = GAS_PALETTES[b.n], A = hexToRgb(pal.a), B = hexToRgb(pal.b);
  return (x, y, z) => {
    const turbulence = (fbm(x * 2.2, y * 7, z * 2.2, 5) - 0.5) * pal.turb * 2;
    const bands = 0.5 + 0.5 * Math.sin(y * pal.freq + turbulence);
    const detail = noise3(3.7, y * pal.freq * 0.9 + turbulence * 0.7, 1.3);
    let c = shade(mixColor(A, B, clamp(bands * 0.6 + detail * 0.4, 0, 1)), 0.88 + 0.24 * fbm(x * 9, y * 60, z * 9, 3));
    if (b.n === "Júpiter") {
      const d = Math.hypot((longitude(x, z) + 0.6) * 1.7, (y + 0.32) * 3.4); // Grande Mancha Vermelha
      c = mixColor(c, [181, 71, 44], clamp(1 - d / 0.4, 0, 1) * 0.85);
      c = mixColor(c, [245, 228, 200], Math.exp(-Math.pow((d - 0.45) * 14, 2)) * 0.45);
      const oval = fbm(x * 6 + 4, y * 13, z * 6, 3);
      if (Math.abs(y) < 0.6 && oval > 0.64) c = mixColor(c, [248, 238, 222], clamp((oval - 0.64) * 8, 0, 0.7));
    } else if (b.n === "Netuno") {
      const cirrus = ridged(x * 2.5, y * 12, z * 2.5 + 1, 3);
      if (cirrus > 0.86) c = mixColor(c, [235, 245, 255], clamp((cirrus - 0.86) * 6, 0, 0.8));
      const d = Math.hypot((longitude(x, z) - 0.8) * 1.6, (y + 0.3) * 3);
      c = mixColor(c, [20, 30, 110], clamp(1 - d / 0.35, 0, 1) * 0.7);
    }
    return [...c, 255, 128];
  };
}

function earthPattern() {
  const deepSea = hexToRgb("#06275c"), shallow = hexToRgb("#2f9ad6"), forest = hexToRgb("#2c6a2a"), grass = hexToRgb("#6a9a3e");
  const desert = hexToRgb("#c2a96c"), tundra = hexToRgb("#8d9a78"), rock = hexToRgb("#8a7f72");
  return (x, y, z) => {
    const warp = fbm(x * 1.5 + 3, y * 1.5, z * 1.5, 3) - 0.5;
    const n = fbm(x * 2 + warp * 0.9, y * 2 + warp * 0.9, z * 2 + warp * 0.9 + 7, 6), lat = Math.abs(y);
    if (lat > 0.88 + (n - 0.5) * 0.1) return [244, 247, 251, 255, 60];
    if (n < 0.54) return [...mixColor(shallow, deepSea, clamp((0.54 - n) * 7, 0, 1)), 255, 255];
    const height = (n - 0.54) * 4, moist = fbm(x * 3 + 9, y * 3, z * 3, 4), mountains = ridged(x * 5, y * 5, z * 5 + 3, 4);
    let c = mixColor(forest, grass, moist);
    c = mixColor(c, desert, clamp((0.55 - moist) * 3, 0, 1) * clamp(1 - Math.abs(lat - 0.3) * 3, 0, 1));
    c = mixColor(c, tundra, clamp((lat - 0.65) * 5, 0, 1));
    c = mixColor(c, rock, clamp((mountains - 0.72 + height * 0.5) * 3, 0, 1) * clamp(height, 0, 1));
    if (mountains > 0.86 && height > 0.35) c = mixColor(c, [236, 238, 240], 0.8);
    return [...shade(c, 0.85 + 0.3 * fbm(x * 30, y * 30, z * 30, 2)), 255, 40];
  };
}

function venusPattern() {
  const dark = hexToRgb("#b98a3e"), light = hexToRgb("#f4e2a8");
  return (x, y, z) => {
    const warp = fbm(x * 1.5, y * 1.5, z * 1.5, 3) - 0.5;
    return [...mixColor(dark, light, fbm(x * 2 + warp * 2, y * 5 + warp, z * 2, 6)), 255, 128];
  };
}

function marsPattern() {
  const dark = hexToRgb("#5e2c1a"), rust = hexToRgb("#c9774a"), bright = hexToRgb("#e3a877");
  return (x, y, z) => {
    if (Math.abs(y) > 0.93 + fbm(x * 6, y * 6, z * 6, 2) * 0.03) return [244, 244, 248, 255, 150];
    const albedo = fbm(x * 3, y * 3, z * 3, 5), canyon = ridged(x * 8, y * 8, z * 8, 3);
    const cr = craters(x, y, z, 6, 0.5) + craters(x, y, z, 15, 0.45) * 0.5;
    let c = mixColor(dark, rust, clamp(albedo * 1.6 - 0.2, 0, 1));
    c = mixColor(c, bright, clamp((fbm(x * 2 + 5, y * 2, z * 2, 3) - 0.55) * 4, 0, 1));
    return [...shade(c, 0.85 + 0.2 * canyon + 0.12 * cr), 255, clamp(128 + cr * 70 + canyon * 40, 0, 255)];
  };
}

/** Corpos rochosos/gelados (Mercúrio, Ceres, Plutão, anões…): crateras, albedo e detalhes. */
function rockyPattern(b, fine) {
  const base = hexToRgb(b.c);
  return (x, y, z) => {
    let cr = craters(x, y, z, 5, 0.55) + craters(x, y, z, 12, 0.5) * 0.6;
    if (fine) cr += craters(x, y, z, 28, 0.45) * 0.35;
    const albedo = fbm(x * 3, y * 3, z * 3, fine ? 5 : 3), detail = fine ? fbm(x * 24, y * 24, z * 24, 3) : 0.5;
    let c = shade(base, 0.5 + 0.7 * albedo + 0.22 * cr + 0.18 * detail);
    if (b.n === "Plutão") {
      const heart = Math.hypot((longitude(x, z) - 0.35) * 1.15, (y + 0.05) * 2.3); // Tombaugh Regio
      c = mixColor(c, [244, 232, 214], clamp(1 - heart / 0.5, 0, 1) * 0.85);
      c = mixColor(c, [96, 60, 44], clamp(1 - Math.abs(y + 0.15) * 5, 0, 1) * clamp(fbm(x * 4, y * 4, z * 4, 3) * 2 - 0.7, 0, 1) * 0.7);
    }
    return [...c.map((v) => clamp(v, 0, 255)), 255, clamp(128 + cr * 80 + (albedo - 0.5) * 60, 0, 255)];
  };
}

/** Escolhe o padrão do astro. `fine` liga os detalhes mais caros (usado nas versões grandes). */
function surfacePattern(b, fine = true) {
  if (b.sun) return sunPattern();
  if (GAS_PALETTES[b.n]) return gasPattern(b);
  if (b.n === "Terra") return earthPattern();
  if (b.n === "Vênus") return venusPattern();
  if (b.n === "Marte") return marsPattern();
  return rockyPattern(b, fine);
}

/** Textura leve usada na primeira exibição do astro. */
function lowResTexture(b) {
  // Corpos pequenos aparecem como pontos no início, então ganham menos pixels (carrega mais rápido).
  const width = b.sun || b.size > 1.5 ? 256 : b.size > 0.8 ? 192 : 128;
  return makeTexture(width, width / 2, surfacePattern(b, false));
}

// ---------- melhoria progressiva ao se aproximar ----------
const TEXTURE_STEPS = { b: [512], m: [512, 1024], a: [512, 2048] };
const hasRelief = (b) => !b.sun && !GAS_PALETTES[b.n] && b.n !== "Terra" && b.n !== "Vênus";

function applyTexture(b, map, aux, first) {
  let material = b.mesh.material;
  if (b.n === "Terra" && !material.isMeshPhongMaterial) {
    material = b.mesh.material = new THREE.MeshPhongMaterial({ specular: 0x557799, shininess: 40 });
  }
  const oldMap = material.map, oldAux = material.specularMap || material.bumpMap;
  material.map = map;
  if (b.n === "Terra") material.specularMap = aux;
  else if (hasRelief(b)) { material.bumpMap = aux; material.bumpScale = 3; }
  material.needsUpdate = true;
  if (oldMap) oldMap.dispose();
  if (oldAux) oldAux.dispose();
  if (first) { b.mesh.geometry.dispose(); b.mesh.geometry = new THREE.SphereGeometry(b.size, 128, 64); }
}

/** Gera, em etapas e sem travar, texturas maiores (tamanho depende da qualidade dos Ajustes). */
function upgradeTexture(b) {
  if (b.upgrading) return;
  b.upgrading = true;
  const steps = TEXTURE_STEPS[settings.q] || TEXTURE_STEPS.m;
  const run = (i) => {
    if (i >= steps.length) return;
    makeTextureAsync(steps[i], steps[i] / 2, surfacePattern(b, true), (map, aux) => {
      applyTexture(b, map, aux, i === 0);
      run(i + 1);
    });
  };
  run(0);
}

// ---------- luas, nuvens e sprites ----------
function moonTexture(name, hex) {
  const base = hexToRgb(hex);
  return makeTexture(160, 80, (x, y, z) => {
    const albedo = fbm(x * 4, y * 4, z * 4, 4);
    if (name === "Io") {
      let c = mixColor([226, 196, 90], [196, 120, 50], clamp((fbm(x * 5, y * 5, z * 5, 4) - 0.45) * 4, 0, 1));
      return fbm(x * 9 + 3, y * 9, z * 9, 3) > 0.62 ? [50, 35, 30] : c;
    }
    if (name === "Europa") {
      const crack = ridged(x * 6, y * 6, z * 6, 3);
      return mixColor(shade(base, 0.9 + 0.2 * albedo), [150, 100, 70], crack > 0.9 ? clamp((crack - 0.9) * 8, 0, 0.8) : 0);
    }
    return shade(base, 0.55 + 0.6 * albedo + 0.22 * (craters(x, y, z, 6, 0.55) + craters(x, y, z, 15, 0.45) * 0.5));
  });
}

/** Camada de nuvens da Terra (branca, com transparência). */
function cloudTexture() {
  return makeTexture(512, 256, (x, y, z) => {
    const warp = fbm(x * 1.6 + 9, y * 1.6, z * 1.6, 3) - 0.5;
    const n = fbm(x * 2.6 + warp * 1.4, y * 4 + warp * 0.8, z * 2.6 + 3, 6);
    return [255, 255, 255, clamp((n - 0.48) * 3.6, 0, 1) * 235];
  });
}

/** Ponto de luz suave (estrelas e partículas). */
const dot = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d"), g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "#fff"); g.addColorStop(0.3, "rgba(255,255,255,.5)"); g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();

/** Sprite radial de brilho (Sol, núcleo galáctico, galáxias). */
function glowTexture(color) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d"), g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, color + "ff"); g.addColorStop(0.25, color + "66"); g.addColorStop(1, color + "00");
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/** Sprite de nebulosa de fundo. */
function nebulaTexture(color, seed) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d"), image = ctx.createImageData(256, 256), rgb = hexToRgb(color);
  for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) {
    const r = Math.hypot(i - 128, j - 128) / 128, falloff = Math.pow(Math.max(0, 1 - r), 1.4), n = fbm(i / 55, j / 55, seed, 5), k = (j * 256 + i) * 4;
    image.data[k] = rgb[0]; image.data[k + 1] = rgb[1]; image.data[k + 2] = rgb[2];
    image.data[k + 3] = clamp(falloff * n * n * 3.4, 0, 1) * 255;
  }
  ctx.putImageData(image, 0, 0);
  return new THREE.CanvasTexture(c);
}
