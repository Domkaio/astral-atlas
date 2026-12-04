"use strict";
/**
 * Astral Atlas — Utilitários: ruído de gradiente 3D (Perlin), fbm, crateras e cores.
 * Todas as funções de ruído retornam valores em ~[0, 1].
 */

/** Tabela de permutação do ruído (embaralhada com semente fixa, resultado sempre igual). */
const PERMUTATION = (() => {
  const p = [...Array(256).keys()];
  let seed = 1337;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  return new Uint8Array([...p, ...p]);
})();

const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const lerp = (a, b, t) => a + (b - a) * t;

function gradient(hash, x, y, z) {
  const h = hash & 15;
  const u = h < 8 ? x : y;
  const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
  return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
}

/** Ruído de Perlin 3D normalizado para ~[0, 1]. */
function noise3(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  x -= X; y -= Y; z -= Z;
  const xi = X & 255, yi = Y & 255, zi = Z & 255;
  const u = fade(x), v = fade(y), w = fade(z), P = PERMUTATION;
  const A = P[xi] + yi, AA = P[A] + zi, AB = P[A + 1] + zi;
  const B = P[xi + 1] + yi, BA = P[B] + zi, BB = P[B + 1] + zi;
  const n = lerp(
    lerp(lerp(gradient(P[AA], x, y, z), gradient(P[BA], x - 1, y, z), u),
         lerp(gradient(P[AB], x, y - 1, z), gradient(P[BB], x - 1, y - 1, z), u), v),
    lerp(lerp(gradient(P[AA + 1], x, y, z - 1), gradient(P[BA + 1], x - 1, y, z - 1), u),
         lerp(gradient(P[AB + 1], x, y - 1, z - 1), gradient(P[BB + 1], x - 1, y - 1, z - 1), u), v),
    w);
  return clamp(0.5 + 0.55 * n, 0, 1);
}

/** Soma de oitavas de ruído (relevo natural), normalizada para ~[0, 1]. */
function fbm(x, y, z, octaves = 4) {
  let sum = 0, amp = 0.5, total = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * noise3(x, y, z);
    total += amp;
    x *= 2.03; y *= 2.03; z *= 2.03;
    amp /= 2;
  }
  return sum / total;
}

/** Ruído "em cristas": linhas de montanhas, rachaduras e faixas de nuvens (~[0, 1]). */
function ridged(x, y, z, octaves = 3) {
  let sum = 0, amp = 0.5, total = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * (1 - Math.abs(2 * noise3(x, y, z) - 1));
    total += amp;
    x *= 2.1; y *= 2.1; z *= 2.1;
    amp /= 2;
  }
  return sum / total;
}

/** Hash inteiro rápido: devolve um número em [0, 1) para a célula (i, j, k) e uma "semente". */
function cellRandom(i, j, k, seed) {
  let h = (i * 374761393 + j * 668265263 + k * 1274126177 + seed * 144665) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/**
 * Relevo de crateras (ruído celular): negativo dentro da cratera, positivo na borda.
 * `scale` controla o tamanho e `density` (0–1) quantas células têm cratera.
 */
function craters(x, y, z, scale, density) {
  x *= scale; y *= scale; z *= scale;
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  // A borda de uma cratera alcança no máximo 0,45 de uma célula: só vizinhos próximos importam.
  const x0 = x - xi < 0.45 ? -1 : 0, x1 = x - xi > 0.55 ? 1 : 0;
  const y0 = y - yi < 0.45 ? -1 : 0, y1 = y - yi > 0.55 ? 1 : 0;
  const z0 = z - zi < 0.45 ? -1 : 0, z1 = z - zi > 0.55 ? 1 : 0;
  let height = 0;
  for (let dx = x0; dx <= x1; dx++) for (let dy = y0; dy <= y1; dy++) for (let dz = z0; dz <= z1; dz++) {
    const cx = xi + dx, cy = yi + dy, cz = zi + dz;
    if (cellRandom(cx, cy, cz, 0) > density) continue;
    const px = cx + cellRandom(cx, cy, cz, 1), py = cy + cellRandom(cx, cy, cz, 2), pz = cz + cellRandom(cx, cy, cz, 3);
    const radius = 0.12 + 0.18 * cellRandom(cx, cy, cz, 4);
    const d = Math.hypot(x - px, y - py, z - pz) / radius;
    if (d < 1) height -= (1 - d * d) * 0.9;
    else if (d < 1.5) height += Math.exp(-Math.pow((d - 1) * 5, 2)) * 0.35;
  }
  return height;
}

const hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mixColor = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const shade = (color, k) => color.map((v) => clamp(v * k, 0, 255));
