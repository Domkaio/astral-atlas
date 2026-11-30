(() => {
  "use strict";

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const DEG = Math.PI / 180;
  const STORE_PREFIX = "aa:";

  if (typeof THREE === "undefined") {
    $("#loader-status").textContent = "Three.js não pôde ser carregado. Verifique sua conexão.";
    return;
  }

  const storage = {
    get(key, fallback) {
      try { return JSON.parse(localStorage.getItem(STORE_PREFIX + key)) ?? fallback; }
      catch (_) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(STORE_PREFIX + key, JSON.stringify(value)); } catch (_) {}
    },
    clear() {
      Object.keys(localStorage).filter((key) => key.startsWith(STORE_PREFIX)).forEach((key) => localStorage.removeItem(key));
    }
  };

  const settings = {
    quality: storage.get("quality", "medium"),
    reducedMotion: storage.get("reducedMotion", false),
    customCursor: storage.get("customCursor", false)
  };
  let favorites = storage.get("favorites", []);

  const canvas = $("#gl");
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  } catch (error) {
    $("#loader-status").textContent = "Seu navegador não oferece suporte a WebGL.";
    console.error(error);
    return;
  }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(48, 1, 0.05, 10000);
  const system = new THREE.Group();
  const background = new THREE.Group();
  scene.add(system, background);

  const labelsRoot = $("#labels");
  const clock = new THREE.Clock();
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const worldPosition = new THREE.Vector3();
  const targetPosition = new THREE.Vector3();
  let simulationTime = Date.now();
  let paused = false;
  let liveTime = true;
  let speed = 86400 * 1000;
  let distance = 150;
  let targetDistance = distance;
  let yaw = 0.55;
  let pitch = 0.42;
  let yawVelocity = 0;
  let pitchVelocity = 0;
  let focused = null;
  let hitMeshes = [];
  let pointers = new Map();
  let dragDistance = 0;
  let pinchDistance = 0;
  let lastFrame = performance.now();

  const colors = {
    Sun: "#ffcc55", Mercury: "#aaa397", Venus: "#e8c27a", Earth: "#4a9bff",
    Mars: "#d9663d", Ceres: "#9b9b9b", Jupiter: "#d8a56e", Saturn: "#e6cf94",
    Uranus: "#8fe3e8", Neptune: "#3f63ff", Pluto: "#c9a98a",
    Haumea: "#e4e4ee", Makemake: "#d99b7a", Eris: "#f1f1f7"
  };

  const orbitalTilt = { Mercury: [7.005, 48.33], Venus: [3.395, 76.68], Earth: [0, 0], Mars: [1.85, 49.56], Ceres: [10.59, 80.3], Jupiter: [1.303, 100.46], Saturn: [2.489, 113.67], Uranus: [0.773, 74], Neptune: [1.77, 131.78], Pluto: [17.14, 110.3], Haumea: [28.2, 122.1], Makemake: [29, 79.4], Eris: [44, 35.9] };

  function makeDotTexture() {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 32;
    const context = canvas.getContext("2d");
    const gradient = context.createRadialGradient(16, 16, 0, 16, 16, 16);
    gradient.addColorStop(0, "#ffffff");
    gradient.addColorStop(0.2, "#ffffffaa");
    gradient.addColorStop(1, "#ffffff00");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 32, 32);
    return new THREE.CanvasTexture(canvas);
  }

  const dotTexture = makeDotTexture();

  function createStars(count, radius) {
    const positions = new Float32Array(count * 3);
    const colorsArray = new Float32Array(count * 3);
    const color = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const vector = new THREE.Vector3(
        Math.random() * 2 - 1,
        Math.random() * 2 - 1,
        Math.random() * 2 - 1
      ).normalize().multiplyScalar(radius * (0.75 + Math.random() * 0.25));
      positions.set([vector.x, vector.y, vector.z], i * 3);
      color.setHSL(0.55 + Math.random() * 0.12, 0.35, 0.55 + Math.random() * 0.35);
      colorsArray.set([color.r, color.g, color.b], i * 3);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colorsArray, 3));
    return new THREE.Points(geometry, new THREE.PointsMaterial({
      size: 1.4, sizeAttenuation: false, vertexColors: true,
      map: dotTexture, transparent: true, opacity: 0.9, depthWrite: false
    }));
  }

  const starField = createStars(7000, 1800);
  background.add(starField);
  scene.add(new THREE.AmbientLight(0x9aa8c8, 0.65));
  scene.add(new THREE.PointLight(0xfff1d5, 2.5, 0, 0));

  function proceduralTexture(body) {
    const size = body.sun ? 512 : 256;
    const canvas = document.createElement("canvas");
    canvas.width = size * 2;
    canvas.height = size;
    const context = canvas.getContext("2d");
    const image = context.createImageData(canvas.width, canvas.height);
    const base = new THREE.Color(colors[body.n] || body.c || "#999999");

    for (let y = 0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) {
        const u = x / canvas.width;
        const v = y / canvas.height;
        const bands = Math.sin(v * Math.PI * (body.n === "Jupiter" ? 34 : 18) + Math.sin(u * 18) * 0.8);
        const noise = (Math.sin(u * 31 + v * 19) + Math.sin(u * 71 - v * 43)) * 0.08;
        let light = 0.78 + bands * 0.12 + noise;
        if (body.sun) light = 1.15 + bands * 0.18;
        const index = (y * canvas.width + x) * 4;
        image.data[index] = Math.min(255, base.r * 255 * light);
        image.data[index + 1] = Math.min(255, base.g * 255 * light);
        image.data[index + 2] = Math.min(255, base.b * 255 * light);
        image.data[index + 3] = 255;
      }
    }
    context.putImageData(image, 0, 0);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  }

  function createLabel(text, className = "") {
    const element = document.createElement("div");
    element.className = `object-label ${className}`;
    element.textContent = text;
    labelsRoot.appendChild(element);
    return element;
  }

  function placeLabel(element, position) {
    if (!element) return;
    worldPosition.copy(position).project(camera);
    const hidden = worldPosition.z > 1 || Math.abs(worldPosition.x) > 1.1 || Math.abs(worldPosition.y) > 1.1;
    element.style.display = hidden ? "none" : "block";
    if (!hidden) {
      element.style.left = `${(worldPosition.x * 0.5 + 0.5) * innerWidth}px`;
      element.style.top = `${(-worldPosition.y * 0.5 + 0.5) * innerHeight}px`;
    }
  }

  function keplerPosition(body, time) {
    if (!body.a || body.sun) return new THREE.Vector3();
    const days = (time - Date.UTC(2000, 0, 1, 12)) / 86400000;
    const meanLongitude = ((body.L + 360 / body.P * days - body.w) % 360) * DEG;
    let eccentricAnomaly = meanLongitude;
    for (let i = 0; i < 8; i++) eccentricAnomaly += (meanLongitude - (eccentricAnomaly - body.e * Math.sin(eccentricAnomaly))) / (1 - body.e * Math.cos(eccentricAnomaly));

    const x = body.a * (Math.cos(eccentricAnomaly) - body.e);
    const y = body.a * Math.sqrt(1 - body.e * body.e) * Math.sin(eccentricAnomaly);
    const tilt = orbitalTilt[body.n] || [0, 0];
    const inclination = tilt[0] * DEG;
    const ascendingNode = tilt[1] * DEG;
    const periapsis = (body.w * DEG - ascendingNode);
    const x1 = x * Math.cos(periapsis) - y * Math.sin(periapsis);
    const y1 = x * Math.sin(periapsis) + y * Math.cos(periapsis);

    const vx = x1 * Math.cos(ascendingNode) - y1 * Math.cos(inclination) * Math.sin(ascendingNode);
    const vy = y1 * Math.sin(inclination);
    const vz = x1 * Math.sin(ascendingNode) + y1 * Math.cos(inclination) * Math.cos(ascendingNode);

    const length = Math.sqrt(vx * vx + vy * vy + vz * vz);
    const visualDistance = length ? 14 * Math.sqrt(length) : 0;
    return new THREE.Vector3(vx * visualDistance / length, vy * visualDistance / length, -vz * visualDistance / length);
  }

  function buildSolarSystem() {
    ALL.forEach((body) => {
      body.size = body.sun ? 5 : Math.max(0.35, 0.55 + 0.85 * Math.log10(body.r / 1000));
      const geometry = new THREE.SphereGeometry(body.size, body.sun ? 48 : 36, body.sun ? 32 : 24);
      const material = body.sun
        ? new THREE.MeshBasicMaterial({ map: proceduralTexture(body) })
        : new THREE.MeshStandardMaterial({ map: proceduralTexture(body), roughness: 0.82 });
      body.mesh = new THREE.Mesh(geometry, material);
      body.object = new THREE.Group();
      body.object.add(body.mesh);

      if (body.ring) {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(body.size * 1.35, body.size * 2.45, 96),
          new THREE.MeshBasicMaterial({ color: body.n === "Saturn" ? "#d7c79c" : "#99dbe0", transparent: true, opacity: 0.65, side: THREE.DoubleSide })
        );
        ring.rotation.x = -Math.PI / 2;
        body.object.add(ring);
      }

      if (body.n === "Earth") {
        const atmosphere = new THREE.Mesh(
          new THREE.SphereGeometry(body.size * 1.06, 32, 20),
          new THREE.MeshBasicMaterial({ color: "#65aaff", transparent: true, opacity: 0.18, side: THREE.BackSide })
        );
        body.object.add(atmosphere);
      }

      if (!body.sun) {
        const orbitPoints = [];
        for (let i = 0; i <= 160; i++) {
          const sample = new THREE.Object3D();
          const a = i / 160 * Math.PI * 2;
          const oldDate = Date.now();
          const length = 14 * Math.sqrt(body.a);
          orbitPoints.push(new THREE.Vector3(Math.cos(a) * length * body.a, 0, Math.sin(a) * length * body.a));
        }
        body.orbit = new THREE.LineLoop(
          new THREE.BufferGeometry().setFromPoints(orbitPoints),
          new THREE.LineBasicMaterial({ color: 0xe8b765, transparent: true, opacity: 0.18 })
        );
        system.add(body.orbit);
      }

      const hit = new THREE.Mesh(
        new THREE.SphereGeometry(Math.max(body.size * 1.55, 1.2), 10, 8),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.userData.body = body;
      body.object.add(hit);
      hitMeshes.push(hit);

      body.label = createLabel(body.n);
      body.label.onclick = () => selectBody(body);
      system.add(body.object);
    });

    [
      [0.9, 3.4, 18, "#b5a58f"],
      [32, 52, 8, "#7086a1"]
    ].forEach(([inner, outer, countScale, color]) => {
      const count = countScale * 45;
      const positions = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const radius = inner + Math.random() * (outer - inner);
        const angle = Math.random() * Math.PI * 2;
        positions.set([Math.cos(angle) * 14 * Math.sqrt(radius), (Math.random() - 0.5) * 2, Math.sin(angle) * 14 * Math.sqrt(radius)], i * 3);
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      system.add(new THREE.Points(geometry, new THREE.PointsMaterial({ color, size: 1.2, transparent: true, opacity: 0.55, map: dotTexture, depthWrite: false })));
    });
  }

  function resize() {
    const pixelRatio = settings.quality === "high" ? Math.min(devicePixelRatio, 2) : settings.quality === "low" ? 1 : Math.min(devicePixelRatio, 1.5);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }

  function formatNumber(value) {
    return typeof value === "number" ? value.toLocaleString("pt-BR") : value;
  }

  function isFavorite(body) {
    return favorites.includes(body.n);
  }

  function toggleFavorite(body) {
    favorites = isFavorite(body) ? favorites.filter((name) => name !== body.n) : [...favorites, body.n];
    storage.set("favorites", favorites);
  }

  function stats(items) {
    return items.map(([label, value]) => `<div><small>${label}</small><b>${value}</b></div>`).join("");
  }

  function fillPanel(body) {
    $("#panel-name").textContent = body.n;
    $("#panel-type").textContent = body.t;
    $("#panel-description").textContent = body.s;
    $("#favorite").textContent = isFavorite(body) ? "★" : "☆";
    $("#favorite").setAttribute("aria-label", isFavorite(body) ? `Remover ${body.n} dos favoritos` : `Adicionar ${body.n} aos favoritos`);
    $("#summary-stats").innerHTML = stats([
      ["Raio", `${formatNumber(body.r)} km`], ["Dia", body.d], ["Temperatura", body.T], ["Luas", body.mo || "0"]
    ]);
    $("#data-stats").innerHTML = stats([
      ["Massa", body.m], ["Gravidade", body.g], ["Temperatura", body.T], ["Período", body.P ? `${formatNumber(body.P)} dias` : "—"]
    ]);
  }

  function selectBody(body) {
    focused = body;
    targetDistance = body.sun ? 24 : Math.max(body.size * 5, 8);
    fillPanel(body);
    $("#panel").classList.add("open");
    $("#drawer").classList.remove("open");
    $("#search-results").classList.remove("open");
  }

  function unfocus() {
    focused = null;
    targetDistance = 150;
    $("#panel").classList.remove("open");
  }

  function updateSearch() {
    const query = $("#search").value.trim().toLowerCase();
    const results = $("#search-results");
    if (!query) { results.classList.remove("open"); return; }
    const matches = ALL.filter((body) => body.n.toLowerCase().includes(query)).slice(0, 12);
    results.innerHTML = matches.map((body) => `
      <li><button type="button" data-body="${body.n}"><span>${body.n}</span><small>${body.t}</small></button></li>
    `).join("");
    results.classList.toggle("open", matches.length > 0);
  }

  function buildCatalog(filter = "") {
    const normalized = filter.trim().toLowerCase();
    const container = $("#catalog-content");
    const groups = [
      ["Favoritos", ALL.filter((body) => isFavorite(body))],
      ["Estrela", ALL.filter((body) => body.sun)],
      ["Planetas", P.filter((body) => !body.t.includes("anão"))],
      ["Planetas anões", P.filter((body) => body.t.includes("anão"))]
    ];
    container.innerHTML = groups.map(([title, bodies]) => {
      const matches = bodies.filter((body) => `${body.n} ${body.t}`.toLower
        ? `${body.n} ${body.t}`.toLowerCase().includes(normalized)
        : false);
      if (!matches.length) return "";
      return `<h3 class="catalog-group">${title}</h3>${matches.map((body) => `
        <button class="catalog-item" type="button" data-body="${body.n}">
          <span class="catalog-dot" style="background:${body.c}"></span>
          <span><b>${body.n}</b><small>${body.t}</small></span>
          <span>${isFavorite(body) ? "★" : "☆"}</span>
        </button>
      `).join("")}`;
    }).join("");
  }

  function setTab(name) {
    $$(".tabs button").forEach((button) => button.classList.toggle("active", button.dataset.tab === name));
    $$(".tab-panel").forEach((panel) => panel.classList.toggle("active", panel.dataset.panel === name));
  }

  function goToScale(scale) {
    unfocus();
    const distances = { 3: 1500, 2: 800, 1: 150, 0: 24 };
    targetDistance = distances[scale] || 150;
  }

  function pickObject(event) {
    pointer.set(event.clientX / innerWidth * 2 - 1, -(event.clientY / innerHeight) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const intersections = raycaster.intersectObjects(hitMeshes, false);
    return intersections[0]?.object.userData.body || null;
  }

  function zoom(factor) {
    targetDistance = Math.min(5000, Math.max(focused ? Math.max(focused.size * 1.5, 7) : 10, targetDistance * factor));
  }

  function updateCamera(delta) {
    const smoothing = 1 - Math.pow(0.0005, delta);
    if (focused) {
      focused.object.getWorldPosition(targetPosition);
    } else {
      targetPosition.lerp(new THREE.Vector3(), smoothing);
    }

    distance = THREE.MathUtils.lerp(distance, targetDistance, smoothing);
    yaw += yawVelocity;
    pitch = THREE.MathUtils.clamp(pitch + pitchVelocity, -1.48, 1.48);
    yawVelocity *= 0.92;
    pitchVelocity *= 0.92;

    camera.position.set(
      targetPosition.x + distance * Math.cos(pitch) * Math.sin(yaw),
      targetPosition.y + distance * Math.sin(pitch),
      targetPosition.z + distance * Math.cos(pitch) * Math.cos(yaw)
    );
    camera.lookAt(targetPosition);
  }

  function updateBodies() {
    ALL.forEach((body) => {
      if (!body.sun) {
        body.object.position.copy(keplerPosition(body, simulationTime));
      }
      body.object.getWorldPosition(worldPosition);
      placeLabel(body.label, worldPosition);
      body.label.classList.toggle("active", focused === body);

      if (!paused && !settings.reducedMotion) {
        body.mesh.rotation.y += 0.003;
      }
    });
  }

  function updateClock() {
    const date = new Date(simulationTime);
    const status = liveTime && !paused ? '<strong>● AO VIVO</strong>' : paused ? '<strong>❚❚ PAUSADO</strong>' : '';
    $("#clock").innerHTML = `${date.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "medium" })} ${status}`;
  }

  function animate(now) {
    const delta = Math.min((now - lastFrame) / 1000, 0.1);
    lastFrame = now;

    if (!paused) {
      if (liveTime) simulationTime = Date.now();
      else simulationTime += delta * speed;
    }

    updateCamera(delta);
    updateBodies();
    updateClock();
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }

  $("#search").addEventListener("input", updateSearch);
  $("#search-results").addEventListener("click", (event) => {
    const button = event.target.closest("[data-body]");
    if (!button) return;
    const body = ALL.find((item) => item.n === button.dataset.body);
    if (body) selectBody(body);
  });

  $("#catalog-button").addEventListener("click", () => {
    buildCatalog($("#catalog-filter").value);
    $("#drawer").classList.toggle("open");
    $("#catalog-button").setAttribute("aria-expanded", $("#drawer").classList.contains("open"));
  });
  $("#catalog-filter").addEventListener("input", (event) => buildCatalog(event.target.value));
  $("#catalog-close").addEventListener("click", () => $("#drawer").classList.remove("open"));
  $("#drawer").addEventListener("click", (event) => {
    const item = event.target.closest("[data-body]");
    if (!item) return;
    const body = ALL.find((candidate) => candidate.n === item.dataset.body);
    if (body) selectBody(body);
  });

  $("#settings-button").addEventListener("click", () => {
    $("#settings").classList.toggle("open");
  });
  $("#settings-close").addEventListener("click", () => $("#settings").classList.remove("open"));
  $("#panel-close").addEventListener("click", unfocus);
  $("#favorite").addEventListener("click", () => {
    if (!focused) return;
    toggleFavorite(focused);
    fillPanel(focused);
  });
  $$(".tabs button").forEach((button) => button.addEventListener("click", () => setTab(button.dataset.tab)));
  $$(".rail button").forEach((button) => button.addEventListener("click", () => goToScale(Number(button.dataset.level))));

  $("#pause").addEventListener("click", () => { paused = !paused; $("#pause").textContent = paused ? "▶" : "❚❚"; });
  $("#now").addEventListener("click", () => { liveTime = true; paused = false; simulationTime = Date.now(); });
  $("#date").addEventListener("change", (event) => {
    const timestamp = new Date(event.target.value).getTime();
    if (!Number.isNaN(timestamp)) { liveTime = false; paused = true; simulationTime = timestamp; }
  });

  $("#fullscreen").addEventListener("click", () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else document.documentElement.requestFullscreen?.();
  });

  $("#quality").value = settings.quality;
  $("#reduced-motion").checked = settings.reducedMotion;
  $("#quality").addEventListener("change", (event) => { settings.quality = event.target.value; storage.set("quality", settings.quality); resize(); });
  $("#reduced-motion").addEventListener("change", (event) => { settings.reducedMotion = event.target.checked; storage.set("reducedMotion", settings.reducedMotion); });
  $("#clear-data").addEventListener("click", () => { storage.clear(); location.reload(); });

  const speedButtons = $("#speed");
  [["live", "Ao vivo", 0], [3600, "1 h/s", 3600000], [86400, "1 d/s", 86400 * 1000], [2592000, "1 mês/s", 2592000 * 1000], [31557600, "1 ano/s", 31557600 * 1000]].forEach(([value, label, milliseconds]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.dataset.value = value;
    button.addEventListener("click", () => {
      if (value === "live") { liveTime = true; simulationTime = Date.now(); }
      else { liveTime = false; speed = milliseconds; }
      paused = false;
      $$("#speed button").forEach((item) => item.classList.toggle("active", item === button));
      $("#pause").textContent = "❚❚";
    });
    speedButtons.appendChild(button);
  });
  $$("#speed button")[0]?.classList.add("active");

  canvas.addEventListener("wheel", (event) => {
    event.preventDefault();
    zoom(Math.exp(event.deltaY * 0.0012));
  }, { passive: false });

  canvas.addEventListener("pointerdown", (event) => {
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    dragDistance = 0;
  });
  canvas.addEventListener("pointermove", (event) => {
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    const dx = event.clientX - previous.x;
    const dy = event.clientY - previous.y;
    dragDistance += Math.abs(dx) + Math.abs(dy);
    previous.x = event.clientX;
    previous.y = event.clientY;

    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const distanceBetween = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchDistance) zoom(pinchDistance / distanceBetween);
      pinchDistance = distanceBetween;
    } else {
      yawVelocity -= dx * 0.003;
      pitchVelocity += dy * 0.003;
    }
  });
  const endPointer = (event) => {
    pointers.delete(event.pointerId);
    pinchDistance = 0;
    if (!pointers.size && dragDistance < 6 && event.type === "pointerup") {
      const body = pickObject(event);
      if (body) selectBody(body);
    }
  };
  canvas.addEventListener("pointerup", endPointer);
  canvas.addEventListener("pointercancel", endPointer);

  window.addEventListener("keydown", (event) => {
    if (event.target.matches("input, select, textarea")) return;
    if (event.key === "Escape") unfocus();
    if (event.key === " ") { event.preventDefault(); $("#pause").click(); }
    if (event.key === "ArrowLeft") yawVelocity -= 0.025;
    if (event.key === "ArrowRight") yawVelocity += 0.025;
    if (event.key === "ArrowUp") pitchVelocity -= 0.02;
    if (event.key === "ArrowDown") pitchVelocity += 0.02;
    if (event.key === "+" || event.key === "=") zoom(0.8);
    if (event.key === "-") zoom(1.25);
    if (event.key === "1") goToScale(1);
    if (event.key === "2") goToScale(2);
    if (event.key === "3") goToScale(3);
  });

  addEventListener("resize", resize);
  buildSolarSystem();
  resize();
  buildCatalog();
  setTab("summary");
  requestAnimationFrame(animate);

  setTimeout(() => {
    $("#loader").classList.add("done");
  }, 500);
})();
