"use strict";
/**
 * Astral Atlas — Configurações globais: constantes, preferências do usuário (localStorage) e tabelas de apoio.
 */
const $ = (s) => document.querySelector(s);
const DEG = Math.PI / 180, J2000_MS = 946728e6, DIST_SCALE = 14, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const store = { get(k, d) {
  try {
    const v = localStorage.getItem("aa:" + k);
    return v == null ? d : JSON.parse(v);
  } catch (e) {
    return d;
  }
}, set(k, v) {
  try {
    localStorage.setItem("aa:" + k, JSON.stringify(v));
  } catch (e) {
  }
} };
const settings = { q: store.get("q", "m"), rm: store.get("rm", false), cc: store.get("cc", true) };
let favs = store.get("fav", []);
const ORBIT_INCLINATION = { "Merc\xFArio": [7.005, 48.33], "V\xEAnus": [3.395, 76.68], "Marte": [1.85, 49.56], "Ceres": [10.59, 80.3], "J\xFApiter": [1.303, 100.46], "Saturno": [2.489, 113.67], "Urano": [0.773, 74], "Netuno": [1.77, 131.78], "Plut\xE3o": [17.14, 110.3], "Haumea": [28.2, 122.1], "Makemake": [29, 79.4], "\xC9ris": [44, 35.9] };
const AXIAL_TILT = { "Terra": 23.4, "Marte": 25.2, "J\xFApiter": 3.1, "Saturno": 26.7, "Urano": 97.8, "Netuno": 28.3, "V\xEAnus": 177.4 }, ATMOSPHERE_COLORS = { "Terra": "#5aa8ff", "V\xEAnus": "#ffd28a", "Marte": "#ff9a6a", "J\xFApiter": "#ffd9a8", "Saturno": "#ffe6b0", "Urano": "#9feaf0", "Netuno": "#6a8cff" };
const MOON_RADIUS_KM = { Lua: 1737, Fobos: 11, Deimos: 6, Io: 1822, Europa: 1561, Ganimedes: 2634, Calisto: 2410, "Tit\xE3": 2575, "Enc\xE9lado": 252, Mimas: 198, "T\xE9tis": 531, Dione: 561, Reia: 764, "J\xE1peto": 735, "Trit\xE3o": 1353, Caronte: 606, "Tit\xE2nia": 788, Oberon: 761, Ariel: 579, Umbriel: 585, Miranda: 236 }, MOON_COLORS = { Io: "#d9c25a", Europa: "#cdbfa6", "Tit\xE3": "#d9a24a", "Trit\xE3o": "#cfc9c0", Lua: "#b5b2aa" };
