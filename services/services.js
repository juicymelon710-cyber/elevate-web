/* =====================================================================
   Elevate Web — pagina Servicii
   - particule în Canvas 2D (fără Three.js) care formează iconița serviciului
   - selector de servicii accesibil (tab-uri) + link-uri #serviciu
   - quiz „Găsește serviciul potrivit” (rezultatul se trimite pe Telegram)
   - linia procesului care se desenează la scroll
   Dezactivare efecte: ?fx=off în URL.
   ===================================================================== */

const doc = document;
const mq = (q) => window.matchMedia(q).matches;
const reduceMotion = mq("(prefers-reduced-motion: reduce)");
const finePointer = mq("(hover: hover) and (pointer: fine)");
const fxOff = new URLSearchParams(location.search).get("fx") === "off";
const staticFx = reduceMotion || fxOff;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const TELEGRAM_LINK = "https://t.me/layraaao?text=";
const TELEGRAM_ICON =
  '<svg class="ew-send-ico" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M21.5 3.5 2.8 10.7c-.9.4-.9 1.6.1 1.9l4.6 1.5 1.8 5.6c.3.8 1.3 1 1.9.4l2.6-2.5 4.7 3.5c.7.5 1.7.1 1.9-.7l3.1-15.6c.2-1-.8-1.8-1.9-1.3z"/><path d="m7.5 14.1 10-7.1-7.6 8.6"/></svg>';

const SERVICES = [
  { slug: "site-premium", name: "Design premium de site" },
  { slug: "landing-page", name: "Landing page-uri" },
  { slug: "magazin-online", name: "Magazine online" },
  { slug: "redesign", name: "Redesign de site" },
  { slug: "seo", name: "Optimizare SEO" },
  { slug: "branding", name: "Branding & identitate" },
];

const particles = initParticles();
const picker = initPicker();
initQuiz();
initSteps();

/* =====================================================================
   Particule: iconițele serviciilor
   ===================================================================== */
function initParticles() {
  const stage = doc.querySelector("[data-sv-stage]");
  const canvas = doc.querySelector("[data-sv-canvas]");
  const capNum = doc.querySelector("[data-sv-cap-num]");
  const capName = doc.querySelector("[data-sv-cap-name]");
  const pauseBtn = doc.querySelector("[data-sv-pause]");
  const pauseLabel = doc.querySelector("[data-sv-pause-label]");
  const api = { setShape() {} };
  if (!stage || !canvas || !canvas.getContext) return api;

  const ctx = canvas.getContext("2d");
  if (!ctx) return api;

  const small = window.innerWidth < 760;
  const N = small ? 900 : 1600;
  const ORBIT = Math.round(N * 0.12);
  const shapes = SERVICES.map((_, i) => sampleIcon(i, N - ORBIT));

  // starea particulelor
  const px = new Float32Array(N), py = new Float32Array(N), pz = new Float32Array(N);
  const vx = new Float32Array(N), vy = new Float32Array(N), vz = new Float32Array(N);
  const seed = new Float32Array(N), kind = new Uint8Array(N), size = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 1.4 + Math.random() * 1.2;
    px[i] = Math.cos(a) * r;
    py[i] = Math.sin(a) * r;
    pz[i] = (Math.random() - 0.5) * 2;
    seed[i] = Math.random();
    const k = Math.random();
    kind[i] = i >= N - ORBIT ? 3 : k < 0.62 ? 0 : k < 0.86 ? 1 : 2; // 0 auriu, 1 auriu deschis, 2 albastru, 3 praf orbital
    size[i] = 0.7 + Math.random() * 0.9;
  }

  // sprite-uri luminoase pe culori
  const sprites = [
    makeSprite(224, 182, 110),
    makeSprite(255, 228, 170),
    makeSprite(150, 205, 255),
    makeSprite(200, 220, 235),
  ];

  let current = 0;
  let W = 0, H = 0, dpr = 1;
  function resize() {
    const r = canvas.getBoundingClientRect();
    if (!r.width) return;
    dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2);
    W = r.width;
    H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    if (staticFx) drawStatic();
  }

  function updateCaption(i) {
    if (capNum) capNum.textContent = String(i + 1).padStart(2, "0");
    if (capName) capName.textContent = SERVICES[i].name;
  }

  /* --- animație --- */
  let running = false, visible = true, pageVisible = !doc.hidden, paused = false;
  let raf = 0, last = 0, t = 0, cycleT = 0, holdUntil = 0;
  let mx = 0, my = 0, tmx = 0, tmy = 0;
  let mouse = { x: -9999, y: -9999, on: false };
  const CYCLE = 3.6;

  function project(x, y, z, rotY, rotX) {
    const cy = Math.cos(rotY), sy = Math.sin(rotY), cx = Math.cos(rotX), sx = Math.sin(rotX);
    const x1 = x * cy + z * sy;
    const z1 = -x * sy + z * cy;
    const y1 = y * cx - z1 * sx;
    const z2 = y * sx + z1 * cx;
    const s = 3 / (3 + z2);
    const R = Math.min(W, H) * 0.34;
    return [W / 2 + x1 * s * R, H / 2 + y1 * s * R, s, z2];
  }

  function targetOf(i, time) {
    if (kind[i] === 3) {
      // praf pe un inel orbital înclinat
      const a = seed[i] * Math.PI * 2 + time * (0.18 + seed[i] * 0.12);
      const rx = 1.25, ry = 0.36;
      const x = Math.cos(a) * rx, y = Math.sin(a) * ry;
      const tilt = -0.31;
      return [x * Math.cos(tilt) - y * Math.sin(tilt), x * Math.sin(tilt) + y * Math.cos(tilt), Math.sin(a) * 0.6];
    }
    const s = shapes[current];
    const j = i % s.length;
    return [s[j][0], s[j][1], s[j][2]];
  }

  function frame(now) {
    raf = 0;
    if (!running) return;
    raf = requestAnimationFrame(frame);
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    t += dt;

    if (!paused && now > holdUntil) {
      cycleT += dt;
      if (cycleT > CYCLE) {
        cycleT = 0;
        morph((current + 1) % SERVICES.length);
      }
    }

    mx += (tmx - mx) * 0.06;
    my += (tmy - my) * 0.06;
    const rotY = Math.sin(t * 0.45) * 0.38 + mx * 0.5;
    const rotX = -my * 0.3;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter";

    for (let i = 0; i < N; i++) {
      const [tx, ty, tz] = targetOf(i, t);
      const wob = 0.012 * Math.sin(t * 1.6 + seed[i] * 20);
      const k = 0.010 + seed[i] * 0.012;
      vx[i] = (vx[i] + (tx + wob - px[i]) * k) * 0.86;
      vy[i] = (vy[i] + (ty + wob - py[i]) * k) * 0.86;
      vz[i] = (vz[i] + (tz - pz[i]) * k) * 0.86;
      px[i] += vx[i];
      py[i] += vy[i];
      pz[i] += vz[i];

      let [sx, sy, s, z] = project(px[i], py[i], pz[i], rotY, rotX);

      // cursorul împinge particulele
      if (mouse.on) {
        const dx = sx - mouse.x, dy = sy - mouse.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 3600) {
          const d = Math.sqrt(d2) || 1;
          const f = (1 - d / 60) * 9;
          sx += (dx / d) * f;
          sy += (dy / d) * f;
        }
      }

      const sz = size[i] * s * (small ? 4.6 : 5.2);
      ctx.globalAlpha = clamp(0.35 + (1 - z) * 0.4, 0.2, 1) * (kind[i] === 3 ? 0.6 : 1);
      ctx.drawImage(sprites[kind[i]], sx - sz / 2, sy - sz / 2, sz, sz);
    }
    ctx.globalAlpha = 1;
  }

  function drawStatic() {
    if (!W) return;
    for (let i = 0; i < N; i++) {
      const [tx, ty, tz] = targetOf(i, 0);
      px[i] = tx; py[i] = ty; pz[i] = tz;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < N; i++) {
      const [sx, sy, s, z] = project(px[i], py[i], pz[i], -0.25, 0);
      const sz = size[i] * s * (small ? 4.6 : 5.2);
      ctx.globalAlpha = clamp(0.35 + (1 - z) * 0.4, 0.2, 1) * (kind[i] === 3 ? 0.6 : 1);
      ctx.drawImage(sprites[kind[i]], sx - sz / 2, sy - sz / 2, sz, sz);
    }
    ctx.globalAlpha = 1;
  }

  function morph(i) {
    if (i === current) return;
    current = i;
    updateCaption(i);
    if (staticFx) {
      drawStatic();
      return;
    }
    // un mic „impuls” ca particulele să curgă spre noua formă
    for (let p = 0; p < N; p++) {
      vx[p] += (Math.random() - 0.5) * 0.06;
      vy[p] += (Math.random() - 0.5) * 0.06;
    }
  }

  function setRunning() {
    const should = !staticFx && visible && pageVisible && !paused;
    if (should && !running) {
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    } else if (!should && running) {
      running = false;
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }

  if (staticFx) stage.classList.add("is-static");

  // pornim după load, când browserul e liber
  const start = () => {
    resize();
    if ("ResizeObserver" in window) new ResizeObserver(resize).observe(canvas);
    if (staticFx) {
      drawStatic();
      return;
    }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        setRunning();
      }).observe(stage);
    }
    doc.addEventListener("visibilitychange", () => {
      pageVisible = !doc.hidden;
      setRunning();
    });
    setRunning();
  };
  const idle = () => ("requestIdleCallback" in window ? requestIdleCallback(start, { timeout: 2000 }) : setTimeout(start, 400));
  if (doc.readyState === "complete") idle();
  else window.addEventListener("load", idle, { once: true });

  if (finePointer && !staticFx) {
    stage.addEventListener("pointermove", (e) => {
      const r = canvas.getBoundingClientRect();
      mouse = { x: e.clientX - r.left, y: e.clientY - r.top, on: true };
      tmx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      tmy = ((e.clientY - r.top) / r.height - 0.5) * 2;
    });
    stage.addEventListener("pointerleave", () => {
      mouse.on = false;
      tmx = tmy = 0;
    });
  }

  if (pauseBtn) {
    pauseBtn.addEventListener("click", () => {
      paused = !paused;
      stage.classList.toggle("is-paused", paused);
      if (pauseLabel) pauseLabel.textContent = paused ? "Pornește animația" : "Oprește animația";
      setRunning();
    });
  }

  api.setShape = (i) => {
    holdUntil = performance.now() + 9000; // rămâne pe serviciul ales câteva secunde
    cycleT = 0;
    morph(i);
  };
  return api;
}

/* Desenează iconița i pe un canvas mic și extrage punctele */
function sampleIcon(i, count) {
  const S = 220;
  const c = doc.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.strokeStyle = g.fillStyle = "#fff";
  g.lineWidth = 9;
  g.lineCap = g.lineJoin = "round";
  const P = Math.PI;
  const line = (pts) => {
    g.beginPath();
    pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
  };
  const circle = (x, y, r, fill) => {
    g.beginPath();
    g.arc(x, y, r, 0, P * 2);
    fill ? g.fill() : g.stroke();
  };

  switch (i) {
    case 0: // fereastră de browser
      g.beginPath();
      g.roundRect ? g.roundRect(28, 44, 164, 132, 16) : g.rect(28, 44, 164, 132);
      g.stroke();
      line([[28, 76], [192, 76]]);
      circle(46, 60, 4, true); circle(60, 60, 4, true); circle(74, 60, 4, true);
      line([[48, 98], [118, 98]]);
      line([[48, 120], [104, 120]]);
      line([[48, 142], [92, 142]]);
      g.strokeRect(132, 94, 42, 62);
      break;
    case 1: // țintă cu săgeată
      circle(104, 116, 70); circle(104, 116, 44); circle(104, 116, 18);
      circle(104, 116, 6, true);
      line([[104, 116], [176, 44]]);
      line([[176, 44], [154, 46]]);
      line([[176, 44], [174, 66]]);
      break;
    case 2: // sacoșă de cumpărături
      line([[48, 84], [172, 84], [182, 186], [38, 186], [48, 84]]);
      g.beginPath();
      g.arc(110, 84, 34, P, 0);
      g.stroke();
      circle(84, 110, 5, true); circle(136, 110, 5, true);
      break;
    case 3: { // săgeți circulare (redesign)
      g.beginPath(); g.arc(110, 110, 64, P * 0.1, P * 0.92); g.stroke();
      g.beginPath(); g.arc(110, 110, 64, P * 1.1, P * 1.92); g.stroke();
      const head = (a, dir) => {
        const x = 110 + Math.cos(a) * 64, y = 110 + Math.sin(a) * 64;
        const tx = -Math.sin(a) * dir, ty = Math.cos(a) * dir;
        line([[x - tx * 2 + Math.cos(a) * 16 - tx * 14, y - ty * 2 + Math.sin(a) * 16 - ty * 14], [x, y], [x - Math.cos(a) * 16 - tx * 14, y - Math.sin(a) * 16 - ty * 14]]);
      };
      head(P * 0.92, 1);
      head(P * 1.92, 1);
      break;
    }
    case 4: // lupă cu grafic în creștere
      circle(96, 96, 56);
      g.lineWidth = 16;
      line([[138, 138], [184, 184]]);
      g.lineWidth = 8;
      line([[68, 118], [88, 98], [104, 108], [126, 80]]);
      line([[126, 80], [112, 80]]);
      line([[126, 80], [126, 94]]);
      break;
    default: // diamant
      line([[52, 86], [80, 48], [140, 48], [168, 86], [110, 178], [52, 86]]);
      line([[52, 86], [168, 86]]);
      line([[80, 48], [96, 86], [110, 178]]);
      line([[140, 48], [124, 86], [110, 178]]);
      line([[110, 48], [96, 86]]);
      line([[110, 48], [124, 86]]);
  }

  const data = g.getImageData(0, 0, S, S).data;
  const pts = [];
  for (let y = 0; y < S; y += 2) {
    for (let x = 0; x < S; x += 2) {
      if (data[(y * S + x) * 4 + 3] > 120) pts.push([x / (S / 2) - 1, y / (S / 2) - 1]);
    }
  }
  // amestecăm și alegem exact `count` puncte (cu ușoară variație de adâncime)
  for (let k = pts.length - 1; k > 0; k--) {
    const j = Math.floor(Math.random() * (k + 1));
    [pts[k], pts[j]] = [pts[j], pts[k]];
  }
  const out = [];
  for (let k = 0; k < count; k++) {
    const p = pts[k % pts.length] || [0, 0];
    const extra = k >= pts.length ? 0.015 : 0;
    out.push([p[0] + (Math.random() - 0.5) * extra, p[1] + (Math.random() - 0.5) * extra, (Math.random() - 0.5) * 0.22]);
  }
  return out;
}

function makeSprite(r, g, b) {
  const s = 32;
  const c = doc.createElement("canvas");
  c.width = c.height = s;
  const x = c.getContext("2d");
  const grd = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  grd.addColorStop(0, `rgba(${r},${g},${b},1)`);
  grd.addColorStop(0.25, `rgba(${r},${g},${b},0.75)`);
  grd.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.fillStyle = grd;
  x.fillRect(0, 0, s, s);
  return c;
}

/* =====================================================================
   Selector de servicii (tab-uri)
   ===================================================================== */
function initPicker() {
  const list = doc.querySelector("[data-sv-tabs]");
  if (!list) return { select() {} };
  const tabs = [...list.querySelectorAll("[data-sv-tab]")];
  const panels = [...doc.querySelectorAll("[data-sv-panel]")];
  const pathEl = doc.querySelector("[data-sv-path]");
  const section = doc.getElementById("servicii");
  let current = 0;

  function select(i, opts = {}) {
    i = (i + tabs.length) % tabs.length;
    if (i !== current) {
      tabs.forEach((t, k) => {
        t.setAttribute("aria-selected", String(k === i));
        t.tabIndex = k === i ? 0 : -1;
      });
      panels.forEach((p, k) => {
        p.hidden = k !== i;
        p.classList.toggle("is-entering", k === i);
      });
      if (pathEl) pathEl.textContent = panels[i].dataset.path || "";
      current = i;
      particles.setShape(i);
    }
    if (opts.updateHash) history.replaceState(null, "", "#" + SERVICES[i].slug);
    if (opts.scroll && section) {
      section.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    }
    if (opts.focus) tabs[i].focus({ preventScroll: !!opts.scroll });
  }

  tabs.forEach((tab, k) => tab.addEventListener("click", () => select(k, { updateHash: true })));

  list.addEventListener("keydown", (e) => {
    const map = {
      ArrowDown: current + 1, ArrowRight: current + 1,
      ArrowUp: current - 1, ArrowLeft: current - 1,
      Home: 0, End: tabs.length - 1,
    };
    if (!(e.key in map)) return;
    e.preventDefault();
    select(map[e.key], { focus: true, updateHash: true });
  });

  // link-urile din hero (#site-premium, #seo, ...)
  doc.querySelectorAll("[data-sv-jump]").forEach((a) =>
    a.addEventListener("click", (e) => {
      e.preventDefault();
      select(Number(a.dataset.svJump), { scroll: true, focus: true, updateHash: true });
    })
  );

  // deschidere directă: /services/#magazin-online
  const fromHash = SERVICES.findIndex((s) => "#" + s.slug === location.hash);
  if (fromHash > 0) {
    select(fromHash);
    // browserul sare singur la #id (panoul, sub meniu): aliniem la începutul secțiunii
    const align = () => {
      if (doc.activeElement && doc.activeElement.matches(".sv-detail")) doc.activeElement.blur();
      if (section) section.scrollIntoView({ block: "start" });
    };
    if (doc.readyState === "complete") requestAnimationFrame(align);
    else window.addEventListener("load", () => requestAnimationFrame(align), { once: true });
  }

  return { select };
}

/* =====================================================================
   Quiz: „Găsește serviciul potrivit”
   ===================================================================== */
function initQuiz() {
  const form = doc.querySelector("[data-sv-quiz-form]");
  const result = doc.querySelector("[data-sv-result]");
  const bar = doc.querySelector("[data-sv-progress]");
  if (!form || !result) return;

  const REASONS = {
    vanzari: {
      nu: "Pornești de la zero și vrei să vinzi: un magazin online îți dă catalog, coș și comenzi într-un singur loc.",
      alt: "Vrei să vinzi online: un magazin cu pagini de produs și coș transformă vizitatorii în comenzi.",
    },
    campanie: "Pentru o ofertă sau o campanie, o pagină dedicată, cu un singur mesaj și un buton clar, aduce cele mai multe cereri.",
    google: {
      nu: "Ca să apari pe Google ai nevoie mai întâi de un site bine structurat. Baza SEO e inclusă de la început.",
      alt: "Ai deja un site: optimizarea SEO îi îmbunătățește structura, titlurile și conținutul ca să urce în căutări.",
    },
    prezentare: {
      nu: "Un site premium îți prezintă afacerea clar și elegant și face o primă impresie puternică.",
      vechi: "Site-ul tău are nevoie de o imagine nouă: un redesign îl face modern și de încredere, fără să pornești de la zero.",
      bun: "Pentru o prezentare și mai puternică: un site premium cu mai multe pagini și o direcție vizuală de lux.",
    },
  };

  function recommend({ site, scop, brand }) {
    let main, reason;
    if (scop === "vanzari") {
      main = 2;
      reason = site === "nu" ? REASONS.vanzari.nu : REASONS.vanzari.alt;
    } else if (scop === "campanie") {
      main = 1;
      reason = REASONS.campanie;
    } else if (scop === "google") {
      main = site === "nu" ? 0 : 4;
      reason = site === "nu" ? REASONS.google.nu : REASONS.google.alt;
    } else {
      main = site === "vechi" ? 3 : 0;
      reason = REASONS.prezentare[site] || REASONS.prezentare.nu;
    }
    return { main, reason, branding: brand === "nu" && main !== 5 };
  }

  function update() {
    const data = Object.fromEntries(new FormData(form));
    const answered = ["site", "scop", "brand"].filter((k) => data[k]).length;
    if (bar) bar.style.transform = `scaleX(${answered / 3})`;
    if (answered < 3) return;

    const r = recommend(data);
    const name = SERVICES[r.main].name;

    // mesajul gata scris pentru Telegram: răspunsurile + recomandarea
    const answer = (key) => {
      const input = form.querySelector(`input[name="${key}"]:checked`);
      const label = input && input.closest("label");
      return label ? label.textContent.replace(/\s+/g, " ").trim() : "";
    };
    const msg = [
      "Salut! Am completat testul „Găsește serviciul potrivit” de pe site:",
      `• Site: ${answer("site")}`,
      `• Obiectiv: ${answer("scop")}`,
      `• Logo și identitate: ${answer("brand")}`,
      `Recomandarea primită: ${name}${r.branding ? " + Branding & identitate" : ""}`,
      "Aș vrea o consultație.",
    ].join("\n");

    result.classList.remove("is-ready");
    void result.offsetWidth; // repornește animația
    result.classList.add("is-ready");
    result.innerHTML = `
      <p class="sv-result-label">Recomandarea noastră</p>
      <h3>${name}</h3>
      <p>${r.reason}${r.branding ? " În plus, îți recomandăm <strong>Branding &amp; identitate</strong>, ca site-ul să aibă un stil unitar de la început." : ""}</p>
      <div class="sv-detail-actions">
        <button type="button" class="btn gold" data-sv-goto="${r.main}">Vezi detaliile serviciului</button>
        <a href="${TELEGRAM_LINK}${encodeURIComponent(msg)}" class="btn outline" target="_blank" rel="noopener noreferrer" data-ew-send="telegram">${TELEGRAM_ICON}Primește consultație</a>
      </div>`;
  }

  form.addEventListener("change", update);
  result.addEventListener("click", (e) => {
    const b = e.target.closest("[data-sv-goto]");
    if (b) picker.select(Number(b.dataset.svGoto), { scroll: true, focus: true, updateHash: true });
  });
}

/* =====================================================================
   Procesul: linia aurie crește la scroll, pașii se aprind pe rând
   ===================================================================== */
function initSteps() {
  const list = doc.querySelector("[data-sv-steps]");
  if (!list) return;
  const steps = [...list.querySelectorAll(".sv-step")];

  if (staticFx || !("IntersectionObserver" in window)) {
    list.style.setProperty("--p", "1");
    steps.forEach((s) => s.classList.add("is-on"));
    return;
  }

  let raf = 0;
  let active = false;
  const update = () => {
    raf = 0;
    const vh = window.innerHeight;
    const r = list.getBoundingClientRect();
    const line = vh * 0.62;
    list.style.setProperty("--p", clamp((line - r.top) / r.height, 0, 1).toFixed(3));
    steps.forEach((s) => {
      const sr = s.getBoundingClientRect();
      s.classList.toggle("is-on", sr.top + 24 < line);
    });
  };
  const onScroll = () => {
    if (active && !raf) raf = requestAnimationFrame(update);
  };
  new IntersectionObserver(([e]) => {
    active = e.isIntersecting;
    if (active) onScroll();
  }, { rootMargin: "100px 0px" }).observe(list);
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
}
