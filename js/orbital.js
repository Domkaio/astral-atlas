"use strict";
/**
 * Astral Atlas — Mecânica orbital: equação de Kepler, posição 3D e compressão da escala de distâncias.
 */
/** Ponto da órbita (anomalia excêntrica E) em 3D, com inclinação e nó ascendente. */
function ellipsePoint(b, E) {
  const e = b.e, x = b.a * (Math.cos(E) - e), y = b.a * Math.sqrt(1 - e * e) * Math.sin(E), I = ORBIT_INCLINATION[b.n] || [0, 0], i = I[0] * DEG, O = I[1] * DEG, om = b.w * DEG - O, x1 = x * Math.cos(om) - y * Math.sin(om), y1 = x * Math.sin(om) + y * Math.cos(om), y2 = y1 * Math.cos(i), z2 = y1 * Math.sin(i);
  return new THREE.Vector3(x1 * Math.cos(O) - y2 * Math.sin(O), z2, -(x1 * Math.sin(O) + y2 * Math.cos(O)));
}
/** Posição heliocêntrica do corpo (UA) em uma data, resolvendo a equação de Kepler. */
function keplerPosition(b, t) {
  const d = (t - J2000_MS) / 864e5, M = ((b.L - b.w + 360 / b.P * d) % 360 + 360) % 360 * DEG;
  let E = M;
  for (let i = 0; i < 8; i++) E = M + b.e * Math.sin(E);
  return ellipsePoint(b, E);
}
const compressDistance = (v) => {
  const l = v.length();
  return l ? v.clone().multiplyScalar(DIST_SCALE * Math.sqrt(l) / l) : v.clone();
};
