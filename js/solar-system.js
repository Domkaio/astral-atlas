"use strict";
/**
 * Astral Atlas — Construção da cena: fundo estelar, Sol, planetas, cinturões, Via Láctea, Grupo Local e luas.
 */
let mode = "sys", focused = null, focusedObject = null, simTime = Date.now(), paused = false, isLive = true, moonClock = 0, shown = null;
const hitSpheres = [], scenery = {};
/** Textura de anéis (faixas com a divisão de Cassini). */
function ringTexture(hex) {
  const W = 1024, canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = 4;
  const ctx = canvas.getContext("2d"), tint = hexToRgb(hex);
  for (let i = 0; i < W; i++) {
    const t = i / W;
    // Anel C (tênue), B (denso), divisão de Cassini, anel A com a divisão de Encke.
    let density = t < 0.08 ? 0 : t < 0.2 ? 0.25 : t < 0.45 ? 0.9 : t < 0.5 ? 0.04 : t < 0.95 ? 0.65 : 0;
    if (Math.abs(t - 0.88) < 0.008) density *= 0.1;
    const ringlets = 0.62 + 0.38 * noise3(t * 140, 3.3, 1.1) + 0.12 * Math.sin(t * 420);
    const c = mixColor(tint, [150, 130, 105], 0.35 + 0.3 * noise3(t * 30, 9, 2));
    ctx.fillStyle = `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${clamp(density * ringlets, 0, 1)})`;
    ctx.fillRect(i, 0, 1, 4);
  }
  return new THREE.CanvasTexture(canvas);
}
/** Monta toda a cena 3D uma única vez. */
function buildScene() {
  const stars = makePoints(9e3, (i, p, c, col) => {
    const v = new THREE.Vector3(gauss(), gauss(), gauss()).normalize().multiplyScalar(1800);
    p.set([v.x, v.y, v.z], i * 3);
    col.setHSL(Math.random() < 0.5 ? 0.6 : 0.1, 0.5, 0.6 + Math.random() * 0.4);
    c.set([col.r, col.g, col.b], i * 3);
  }, 1.7, 0.9);
  const mw = makePoints(26e3, (i, p, c, col) => {
    const a = Math.random() * 6.283, v = new THREE.Vector3(Math.cos(a), gauss() * 0.1 * (1 + Math.abs(Math.cos(a * 3)) * 0.5), Math.sin(a)).normalize().multiplyScalar(1700);
    p.set([v.x, v.y, v.z], i * 3);
    col.setHSL(0.12 + Math.random() * 0.1, 0.35, 0.35 + Math.random() * 0.3);
    c.set([col.r, col.g, col.b], i * 3);
  }, 1.3, 0.45);
  mw.rotation.set(0.9, 0, 0.35);
  backdropGroup.add(stars, mw);
  [["#6a2a40", 1, [-900, 300, -900]], ["#2a4f7a", 7, [1e3, -200, -700]], ["#5a3a8a", 13, [200, 500, 1200]], ["#7a4a2a", 21, [-1100, -400, 500]]].forEach(([c, s, p]) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: nebulaTexture(c, s), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
    sp.scale.set(1100, 1100, 1);
    sp.position.set(...p);
    backdropGroup.add(sp);
  });
  scene.add(new THREE.AmbientLight(1712176, 0.9));
  solarGroup.add(new THREE.PointLight(16773341, 2.1, 0, 0));
  ALL.forEach((b) => {
    b.size = b.sun ? 5 : Math.max(0.35, 0.5 + 0.9 * Math.log10(b.r / 1e3));
    const o = new THREE.Group(), tilt = new THREE.Group(), tex = lowResTexture(b);
    tilt.rotation.z = (AXIAL_TILT[b.n] || 0) * DEG;
    b.mesh = new THREE.Mesh(new THREE.SphereGeometry(b.size, b.sun ? 64 : 48, b.sun ? 48 : 32), b.sun ? new THREE.MeshBasicMaterial({ map: tex }) : new THREE.MeshStandardMaterial({ map: tex, roughness: 1, metalness: 0 }));
    tilt.add(b.mesh);
    o.add(tilt);
    if (b.n === "Terra") {
      const cl = new THREE.Mesh(new THREE.SphereGeometry(b.size * 1.02, 40, 28), new THREE.MeshStandardMaterial({ map: cloudTexture(), transparent: true, depthWrite: false }));
      b.clouds = cl;
      tilt.add(cl);
    }
    if (b.ring) {
      const inn = b.size * (b.n === "Saturno" ? 1.4 : 1.8), out = b.size * (b.n === "Saturno" ? 2.5 : 2.1), g = new THREE.RingGeometry(inn, out, 128), u = g.attributes.uv, p = g.attributes.position;
      for (let i = 0; i < p.count; i++) u.setXY(i, (Math.hypot(p.getX(i), p.getY(i)) - inn) / (out - inn), 0.5);
      const r = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: ringTexture(b.c), transparent: true, side: THREE.DoubleSide, depthWrite: false, opacity: b.n === "Saturno" ? 1 : 0.35 }));
      r.rotation.x = -Math.PI / 2;
      tilt.add(r);
    }
    if (ATMOSPHERE_COLORS[b.n]) o.add(new THREE.Mesh(new THREE.SphereGeometry(b.size * 1.14, 40, 28), new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color(ATMOSPHERE_COLORS[b.n]) } }, vertexShader: "varying vec3 vN;varying float vLit;void main(){vN=normalize(normalMatrix*normal);vec3 wN=normalize(mat3(modelMatrix)*normal);vec3 toSun=normalize(-modelMatrix[3].xyz);vLit=clamp(dot(wN,toSun)*.8+.35,0.,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform vec3 c;varying vec3 vN;varying float vLit;void main(){float rim=pow(max(0.,.72-dot(vN,vec3(0.,0.,1.))),2.6);gl_FragColor=vec4(c,1.)*rim*2.*vLit;}", side: THREE.BackSide, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })));
    if (b.sun) {
      [["#ffb347", 26, 0.9], ["#ff8a30", 70, 0.35]].forEach(([c, s, op]) => {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(c), transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false }));
        sp.scale.set(s, s, 1);
        o.add(sp);
      });
    } else {
      const q = [];
      for (let i = 0; i < 256; i++) q.push(compressDistance(ellipsePoint(b, i / 256 * 6.2832)));
      b.line = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(q), new THREE.LineBasicMaterial({ color: 15251301, transparent: true, opacity: 0.2 }));
      solarGroup.add(b.line);
    }
    const h = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
    h.scale.setScalar(Math.max(b.size * 1.5, b.sun ? 7 : 1.3));
    h.userData.o = b;
    o.add(h);
    hitSpheres.push(h);
    b.obj = o;
    b.AU = new THREE.Vector3();
    solarGroup.add(o);
    b.lab = makeLabel(b.n, "p", () => selectBody(b));
  });
  const belt = (n, a, z, s2, op, col) => makePoints(n, (i, p, c, cl) => {
    const d = a[0] + Math.random() * (a[1] - a[0]), t = Math.random() * 6.283, v = new THREE.Vector3(Math.cos(t) * d, gauss() * z, Math.sin(t) * d), l = v.length(), m = DIST_SCALE * Math.sqrt(l) / l;
    p.set([v.x * m, v.y * m, v.z * m], i * 3);
    cl.set(col).offsetHSL(0, 0, Math.random() * 0.15);
    c.set([cl.r, cl.g, cl.b], i * 3);
  }, s2, op);
  scenery.belt = belt(5e3, [2.2, 3.3], 0.18, 1.5, 0.8, "#9c8f80");
  scenery.kb = belt(4e3, [32, 52], 5, 1.3, 0.55, "#7e98b4");
  solarGroup.add(scenery.belt, scenery.kb);
  const GS = 14, sunX = Math.cos(4.12) * 26, sunZ = Math.sin(4.12) * 26, N = 38e3, gal = makePoints(N, (i, p, c, col) => {
    let x, y, z;
    if (i < N * 0.2) {
      const r = Math.pow(Math.random(), 2) * 9, t = Math.random() * 6.283, f = Math.acos(2 * Math.random() - 1);
      x = r * Math.sin(f) * Math.cos(t) * 1.7;
      y = r * Math.cos(f) * 0.55;
      z = r * Math.sin(f) * Math.sin(t) * 0.8;
      col.set("#ffd9a0").offsetHSL(0, 0, Math.random() * 0.1 - 0.1);
    } else {
      const arm = i % 4 * Math.PI / 2, t = Math.pow(Math.random(), 0.65), r = 4 + t * 46, a = arm + Math.log(r / 4) * 2.2 + gauss() * 0.3;
      x = Math.cos(a) * r;
      z = Math.sin(a) * r;
      y = gauss() * 0.7 * (1 - t * 0.5);
      col.set("#ffcf90").lerp(new THREE.Color("#7ea6ff"), t);
    }
    p.set([x, y, z], i * 3);
    c.set([col.r, col.g, col.b], i * 3);
  }, 2.2, 0.8);
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture("#ffc070"), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  core.scale.set(26, 26, 1);
  scenery.mk = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture("#ffffff"), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  scenery.mk.position.set(sunX, 0, sunZ);
  const gg = new THREE.Group();
  gg.scale.setScalar(GS);
  gg.position.set(-sunX * GS, 0, -sunZ * GS);
  gg.add(gal, core, scenery.mk);
  galaxyGroup.add(gg);
  galaxyGroup.rotation.x = 1.05;
  scenery.gg = gg;
  scenery.gal = gal;
  scenery.core = core;
  const u0 = new THREE.Vector3(-Math.cos(4.12), 0, -Math.sin(4.12)), u9 = new THREE.Vector3(u0.z, 0, -u0.x), lg = new THREE.Group();
  galaxyGroup.add(lg);
  scenery.lg = lg;
  scenery.lgs = [];
  scenery.lgl = [];
  [["Via L\xE1ctea", 0, 0, 26.1, 100, "#ffd9a0"], ["Andr\xF4meda (M31)", 121.2, -21.6, 2537, 220, "#cdd8ff"], ["Tri\xE2ngulo (M33)", 133.6, -31.3, 2730, 60, "#bcd0ff"], ["Grande Nuvem de Magalh\xE3es", 280.5, -32.9, 163, 32, "#d7e0ff"], ["Pequena Nuvem de Magalh\xE3es", 302.8, -44.3, 200, 19, "#d7e0ff"]].forEach(([n, l, b, d, dia, c]) => {
    const L = l * DEG, B = b * DEG, v = u0.clone().multiplyScalar(Math.cos(B) * Math.cos(L)).add(u9.clone().multiplyScalar(Math.cos(B) * Math.sin(L))).add(new THREE.Vector3(0, Math.sin(B), 0)).multiplyScalar(d * 0.5), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    s.position.copy(v);
    s.scale.set(Math.max(dia * 0.5, 14), Math.max(dia * 0.5, 14), 1);
    lg.add(s);
    scenery.lgs.push(s);
    const dt = d >= 1e3 ? (d / 1e3).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " milh\xF5es de al" : d.toLocaleString("pt-BR") + " mil al", l2 = makeLabel(n + " \xB7 " + dt, "g");
    l2.style.display = "none";
    scenery.lgl.push({ o: s, l: l2 });
  });
  scenery.gl = [[core, "Sagit\xE1rio A* \u2014 centro gal\xE1ctico"], [scenery.mk, "\u2609 Voc\xEA est\xE1 aqui \xB7 bra\xE7o de \xD3rion \xB7 26.000 al do centro"]].map(([o, t]) => {
    const l = makeLabel(t, "g");
    l.style.display = "none";
    return { o, l };
  });
}
/** Cria (sob demanda) as luas e órbitas de um planeta. */
function buildMoons(b) {
  if (b.mg || !b.ml.length) return b.mg;
  const g = new THREE.Group(), ls = b.ml.map((m) => m[1]), a0 = Math.min(...ls), a1 = Math.max(...ls);
  b.moons = b.ml.map((m, i) => {
    const k = a1 > a0 ? Math.log(m[1] / a0) / Math.log(a1 / a0) : 0.3, rr = b.size * (2.4 + k * 7.5), r = MOON_RADIUS_KM[m[0]] || 18, ms = Math.max(0.045, b.size * r / b.r * 2.5), inc = (i % 5 - 2) * 0.035, col = hexToRgb(MOON_COLORS[m[0]] || "#a8a39a"), mesh = new THREE.Mesh(new THREE.SphereGeometry(ms, 20, 14), new THREE.MeshStandardMaterial({ map: moonTexture(m[0], MOON_COLORS[m[0]] || "#a8a39a"), roughness: 1 })), pp = [];
    for (let j = 0; j <= 90; j++) {
      const a = j / 90 * 6.2832;
      pp.push(new THREE.Vector3(Math.cos(a) * rr, Math.sin(a) * rr * Math.sin(inc), Math.sin(a) * rr * Math.cos(inc)));
    }
    g.add(mesh, new THREE.Line(new THREE.BufferGeometry().setFromPoints(pp), new THREE.LineBasicMaterial({ color: 16777215, transparent: true, opacity: 0.12 })));
    const mo = { n: m[0], a: m[1], P: m[2], moon: true, parent: b, mesh, rr, inc, ph: i * 1.7, size: ms, t: "Lua" };
    mo.lab = makeLabel(m[0], "m", () => selectBody(mo));
    mo.lab.style.display = "none";
    return mo;
  });
  b.mg = g;
  b.obj.add(g);
  return g;
}
/** Exibe as luas apenas do planeta em foco. */
function showMoons(b) {
  if (shown && shown !== b && shown.mg) {
    shown.mg.visible = false;
    shown.moons.forEach((m) => m.lab.style.display = "none");
  }
  shown = b;
  if (b) {
    buildMoons(b);
    if (b.mg) b.mg.visible = $("#lMoon").checked;
  }
}
