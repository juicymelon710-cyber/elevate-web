/* =====================================================================
   Elevate Web — hero 3D
   1) Imediat (fără WebGL): fereastra holografică, contur electric,
      butoane magnetice, cifre animate, carduri 3D, lumina cursorului.
   2) Lazy (după load + idle): racheta din particule cu Three.js.

   Dezactivare: ?fx=off în URL sau <body data-hero-fx="off">.
   ===================================================================== */

const doc = document;
const hero = doc.querySelector("[data-ew-hero]");

const mq = (q) => window.matchMedia(q).matches;
const reduceMotion = mq("(prefers-reduced-motion: reduce)");
const finePointer = mq("(hover: hover) and (pointer: fine)");
const fxOff =
  new URLSearchParams(location.search).get("fx") === "off" ||
  doc.body.dataset.heroFx === "off";
const conn = navigator.connection || {};
const weakDevice =
  !!conn.saveData ||
  (navigator.deviceMemory !== undefined && navigator.deviceMemory <= 2) ||
  (navigator.hardwareConcurrency !== undefined && navigator.hardwareConcurrency <= 2);

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- Starea comună: rulăm doar când hero-ul e pe ecran ---------- */
const state = { heroVisible: true, pageVisible: !doc.hidden, paused: false };
const listeners = new Set();
const running = () => state.heroVisible && state.pageVisible && !state.paused;
const notify = () => listeners.forEach((fn) => fn(running()));

if (hero) {
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      state.heroVisible = entry.isIntersecting;
      // și animațiile CSS (plutirea ferestrei, podiumul) stau pe loc în afara ecranului
      hero.classList.toggle("is-offscreen", !entry.isIntersecting);
      notify();
    }).observe(hero);
  }
  doc.addEventListener("visibilitychange", () => {
    state.pageVisible = !doc.hidden;
    notify();
  });

  if (fxOff || reduceMotion) hero.classList.add("is-static");

  initSlides();
  initPause();
  if (!fxOff) {
    initWindowTilt();
    initBolt();
    scheduleParticles();
  }
}

initMagnetic();
initCounters();
initCtaPause();
if (!fxOff) {
  initCardTilt();
  initCursorLight();
}

/* ---------- Blocul de contact: fundalul animat stă pe loc în afara ecranului ---------- */
function initCtaPause() {
  const wraps = [...doc.querySelectorAll(".ew-cta-wrap")];
  if (!wraps.length || !("IntersectionObserver" in window)) return;
  wraps.forEach((w) => w.classList.add("is-off"));
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => e.target.classList.toggle("is-off", !e.isIntersecting));
  });
  wraps.forEach((w) => io.observe(w));
}

/* =====================================================================
   Fereastra: proiecte care se schimbă pe rând (tab-uri accesibile)
   ===================================================================== */
function initSlides() {
  const tabs = [...hero.querySelectorAll("[data-ew-tab]")];
  const slides = [...hero.querySelectorAll("[data-ew-slide]")];
  const view = hero.querySelector("[data-ew-view]");
  const pathEl = hero.querySelector("[data-ew-path]");
  const holo = hero.querySelector("[data-ew-holo]");
  if (!tabs.length || slides.length !== tabs.length) return;

  const INTERVAL = 5200;
  let current = 0;
  let timer = 0;
  let hold = false;

  const ensure = (i) => {
    const img = slides[i].querySelector("img[data-src]");
    if (img) {
      img.src = img.dataset.src;
      img.removeAttribute("data-src");
    }
  };

  function show(i, focus) {
    i = (i + slides.length) % slides.length;
    if (i !== current) {
      ensure(i);
      ensure((i + 1) % slides.length);
      slides[current].classList.remove("is-active");
      slides[i].classList.add("is-active");
      tabs.forEach((t, k) => {
        t.setAttribute("aria-selected", String(k === i));
        t.tabIndex = k === i ? 0 : -1;
      });
      view.setAttribute("aria-labelledby", tabs[i].id);
      if (pathEl) pathEl.textContent = slides[i].dataset.path || "";
      current = i;
    }
    if (focus) tabs[i].focus();
  }

  function schedule() {
    clearTimeout(timer);
    if (reduceMotion || fxOff || hold || !running()) return;
    timer = setTimeout(() => {
      show(current + 1);
      schedule();
    }, INTERVAL);
  }

  tabs.forEach((tab, k) =>
    tab.addEventListener("click", () => {
      show(k);
      schedule();
    })
  );

  tabs[0].parentElement.addEventListener("keydown", (e) => {
    const map = { ArrowRight: current + 1, ArrowLeft: current - 1, Home: 0, End: tabs.length - 1 };
    if (!(e.key in map)) return;
    e.preventDefault();
    show(map[e.key], true);
    schedule();
  });

  // Pauză cât timp utilizatorul se uită / navighează în fereastră
  const setHold = (v) => {
    hold = v;
    schedule();
  };
  holo.addEventListener("pointerenter", () => setHold(true));
  holo.addEventListener("pointerleave", () => setHold(false));
  holo.addEventListener("focusin", () => setHold(true));
  holo.addEventListener("focusout", (e) => {
    if (!holo.contains(e.relatedTarget)) setHold(false);
  });

  listeners.add(schedule);
  onLoaded(() => setTimeout(() => ensure(1), 1200));
  schedule();
}

/* ---------- Buton „Oprește animația” (WCAG 2.2.2) ---------- */
function initPause() {
  const btn = hero.querySelector("[data-ew-pause]");
  const label = hero.querySelector("[data-ew-pause-label]");
  if (!btn) return;
  btn.addEventListener("click", () => {
    state.paused = !state.paused;
    hero.classList.toggle("is-paused", state.paused);
    if (label) label.textContent = state.paused ? "Pornește animația" : "Oprește animația";
    notify();
  });
}

/* =====================================================================
   Fereastra: înclinare 3D după mouse + reflex pe sticlă
   ===================================================================== */
function initWindowTilt() {
  const tilt = hero.querySelector("[data-ew-tilt]");
  if (!tilt || !finePointer || reduceMotion) return;

  let tx = 0, ty = 0, cx = 0, cy = 0;
  let tgx = 30, tgy = 20, gx = 30, gy = 20;
  let raf = 0;

  hero.addEventListener("pointermove", (e) => {
    const r = hero.getBoundingClientRect();
    tx = ((e.clientX - r.left) / r.width - 0.5) * 12;
    ty = -((e.clientY - r.top) / r.height - 0.5) * 9;
    const w = tilt.getBoundingClientRect();
    tgx = clamp(((e.clientX - w.left) / w.width) * 100, -20, 120);
    tgy = clamp(((e.clientY - w.top) / w.height) * 100, -20, 120);
    kick();
  });

  hero.addEventListener("pointerleave", () => {
    tx = ty = 0;
    tgx = 30;
    tgy = 20;
    kick();
  });

  function frame() {
    cx = lerp(cx, tx, 0.08);
    cy = lerp(cy, ty, 0.08);
    gx = lerp(gx, tgx, 0.1);
    gy = lerp(gy, tgy, 0.1);
    tilt.style.setProperty("--ry", `${cx.toFixed(2)}deg`);
    tilt.style.setProperty("--rx", `${cy.toFixed(2)}deg`);
    tilt.style.setProperty("--gx", `${gx.toFixed(1)}%`);
    tilt.style.setProperty("--gy", `${gy.toFixed(1)}%`);
    const moving = Math.abs(cx - tx) + Math.abs(cy - ty) + Math.abs(gx - tgx) + Math.abs(gy - tgy) > 0.05;
    raf = moving ? requestAnimationFrame(frame) : 0;
  }

  function kick() {
    if (!raf) raf = requestAnimationFrame(frame);
  }
}

/* =====================================================================
   Contur „electric” (canvas 2D, ~30 fps, doar desktop)
   ===================================================================== */
function initBolt() {
  const canvas = hero.querySelector("[data-ew-bolt]");
  if (!canvas || reduceMotion || !finePointer || window.innerWidth < 820) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  hero.classList.add("has-bolt");

  const PAD = 18;
  const R = 16;
  const STEP = 5;
  let W = 0, H = 0, dpr = 1, N = 0;
  let pts = [];

  function build() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = w;
    H = h;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);

    const x0 = PAD, y0 = PAD, x1 = w - PAD, y1 = h - PAD;
    pts = [];
    const line = (ax, ay, bx, by, nx, ny) => {
      const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / STEP));
      for (let i = 0; i < n; i++) {
        const t = i / n;
        pts.push([ax + (bx - ax) * t, ay + (by - ay) * t, nx, ny]);
      }
    };
    const arc = (cx, cy, a0, a1) => {
      const n = Math.max(2, Math.round((R * (a1 - a0)) / STEP));
      for (let i = 0; i < n; i++) {
        const a = a0 + ((a1 - a0) * i) / n;
        pts.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R, Math.cos(a), Math.sin(a)]);
      }
    };
    const P = Math.PI;
    line(x0 + R, y0, x1 - R, y0, 0, -1);
    arc(x1 - R, y0 + R, -P / 2, 0);
    line(x1, y0 + R, x1, y1 - R, 1, 0);
    arc(x1 - R, y1 - R, 0, P / 2);
    line(x1 - R, y1, x0 + R, y1, 0, 1);
    arc(x0 + R, y1 - R, P / 2, P);
    line(x0, y1 - R, x0, y0 + R, -1, 0);
    arc(x0 + R, y0 + R, P, P * 1.5);
    N = pts.length;
  }

  if ("ResizeObserver" in window) new ResizeObserver(build).observe(canvas);
  build();

  const bolts = [
    { s: Math.random(), v: 0.05, len: 0.15, rgb: "150,210,255" },
    { s: Math.random(), v: -0.034, len: 0.11, rgb: "224,199,131" },
    { s: Math.random(), v: 0.026, len: 0.09, rgb: "190,228,255" },
  ];

  const stroke = (path, width, rgb, alpha) => {
    ctx.beginPath();
    path.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.strokeStyle = `rgba(${rgb},${alpha})`;
    ctx.lineWidth = width;
    ctx.stroke();
  };

  let raf = 0;
  let last = 0;
  const t0 = performance.now();

  function draw(now) {
    raf = 0;
    if (!running() || !N) return;
    raf = requestAnimationFrame(draw);
    if (now - last < 33) return;
    const dt = clamp((now - last) / 1000, 0, 0.1);
    last = now;
    const t = (now - t0) / 1000;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter";
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    // linia de bază: o vibrație fină pe tot conturul
    const base = [];
    for (let i = 0; i <= N; i++) {
      const p = pts[i % N];
      const o = (Math.sin(i * 0.35 + t * 3) + Math.sin(i * 0.13 - t * 1.9)) * 0.55;
      base.push([p[0] + p[2] * o, p[1] + p[3] * o]);
    }
    stroke(base, 3, "150,205,255", 0.06);
    stroke(base, 1, "170,215,255", 0.3);

    // fulgerele care curg pe contur
    for (const b of bolts) {
      b.s = (b.s + b.v * dt + 1) % 1;
      const start = Math.floor(b.s * N);
      const len = Math.max(4, Math.floor(b.len * N));
      const path = [];
      for (let k = 0; k <= len; k++) {
        const p = pts[(start + k) % N];
        const env = Math.sin((Math.PI * k) / len);
        const o = ((Math.random() * 2 - 1) * 5 + Math.sin(k * 0.9 + t * 18) * 2) * env;
        path.push([p[0] + p[2] * o, p[1] + p[3] * o]);
      }
      stroke(path, 7, b.rgb, 0.06);
      stroke(path, 3, b.rgb, 0.2);
      stroke(path, 1.1, "255,255,255", 0.75);

      if (Math.random() < 0.3) {
        const k = Math.floor(len * (0.25 + Math.random() * 0.5));
        const p = pts[(start + k) % N];
        let [bx, by] = path[k];
        const fork = [[bx, by]];
        for (let j = 0; j < 4; j++) {
          bx += p[2] * (2 + Math.random() * 3) + (Math.random() - 0.5) * 6;
          by += p[3] * (2 + Math.random() * 3) + (Math.random() - 0.5) * 6;
          fork.push([bx, by]);
        }
        stroke(fork, 0.8, b.rgb, 0.45);
      }
    }
  }

  listeners.add((on) => {
    if (on && !raf) raf = requestAnimationFrame(draw);
  });
  raf = requestAnimationFrame(draw);
}

/* =====================================================================
   Butoane magnetice (hero)
   ===================================================================== */
function initMagnetic() {
  const btns = [...doc.querySelectorAll(".ew-magnetic")];
  if (!btns.length || !finePointer || reduceMotion) return;

  let ev = null;
  let raf = 0;
  window.addEventListener(
    "pointermove",
    (e) => {
      ev = e;
      if (!raf) raf = requestAnimationFrame(update);
    },
    { passive: true }
  );

  function update() {
    raf = 0;
    for (const btn of btns) {
      const r = btn.getBoundingClientRect();
      const dx = ev.clientX - (r.left + r.width / 2);
      const dy = ev.clientY - (r.top + r.height / 2);
      const reach = Math.max(r.width, r.height) * 0.9;
      const d = Math.hypot(dx, dy);
      if (d < reach) {
        const pull = 1 - d / reach;
        btn.classList.add("is-pulling");
        btn.style.transform = `translate(${(dx * 0.32 * pull).toFixed(1)}px, ${(dy * 0.42 * pull).toFixed(1)}px)`;
      } else if (btn.classList.contains("is-pulling")) {
        btn.classList.remove("is-pulling");
        btn.style.transform = "";
      }
    }
  }
}

/* =====================================================================
   Statistici: cifre numărate animat
   ===================================================================== */
function initCounters() {
  const els = [...doc.querySelectorAll(".agency-stats strong")];
  if (!els.length) return;

  const items = els.map((el) => {
    const txt = el.textContent.trim();
    const m = txt.match(/^(\d+)(?:\s*-\s*(\d+))?(%?)$/);
    if (!m) {
      el.classList.add("ew-shine");
      return { el, shine: true };
    }
    return { el, a: +m[1], b: m[2] !== undefined ? +m[2] : null, suf: m[3], txt };
  });

  const fmt = (it, p) => {
    const a = Math.round(it.a * p);
    return it.b === null ? `${a}${it.suf}` : `${a}-${Math.round(it.b * p)}${it.suf}`;
  };

  if (reduceMotion || fxOff || !("IntersectionObserver" in window)) {
    items.forEach((it) => it.el.classList.add("is-counted"));
    return;
  }

  const run = (it) => {
    it.el.classList.add("is-counted");
    if (it.shine || it.done) return;
    const start = performance.now();
    const DUR = 1500;
    const step = (now) => {
      if (it.done) return;
      const t = Math.min(1, (now - start) / DUR);
      const e = 1 - Math.pow(1 - t, 4);
      it.el.textContent = t < 1 ? fmt(it, e) : it.txt;
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        run(items.find((it) => it.el === en.target));
      });
    },
    { threshold: 0.6 }
  );

  items.forEach((it) => {
    // pornim de la 0 doar dacă cifra nu e încă pe ecran (fără „salt” vizibil)
    if (!it.shine && it.el.getBoundingClientRect().top > window.innerHeight) {
      it.el.textContent = fmt(it, 0);
    }
    io.observe(it.el);
  });

  // la tipărire pagina poate să nu fi fost derulată: cifrele apar direct cu valorile reale
  window.addEventListener("beforeprint", () => {
    items.forEach((it) => {
      if (it.shine) return;
      it.done = true;
      io.unobserve(it.el);
      it.el.textContent = it.txt;
      it.el.classList.add("is-counted");
    });
  });
}

/* =====================================================================
   Carduri cu înclinare 3D la hover
   ===================================================================== */
function initCardTilt() {
  if (!finePointer || reduceMotion) return;
  doc.querySelectorAll(".client-logo-card, .agency-service-grid article, [data-ew-tilt-card]").forEach((card) => {
    card.classList.add("ew-tilt-card");
    let raf = 0;
    let ev = null;
    card.addEventListener("pointermove", (e) => {
      ev = e;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const r = card.getBoundingClientRect();
        const x = (ev.clientX - r.left) / r.width;
        const y = (ev.clientY - r.top) / r.height;
        card.style.transform = `perspective(800px) rotateX(${((0.5 - y) * 8).toFixed(2)}deg) rotateY(${((x - 0.5) * 10).toFixed(2)}deg) translateY(-4px)`;
        card.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
        card.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
        card.classList.add("is-tilting");
      });
    });
    card.addEventListener("pointerleave", () => {
      cancelAnimationFrame(raf);
      raf = 0;
      card.style.transform = "";
      card.classList.remove("is-tilting");
    });
  });
}

/* =====================================================================
   Lumina fină care urmărește cursorul
   ===================================================================== */
function initCursorLight() {
  if (!finePointer || reduceMotion) return;
  const el = doc.createElement("div");
  el.className = "ew-cursor-light";
  el.setAttribute("aria-hidden", "true");
  doc.body.appendChild(el);

  let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y, raf = 0;
  window.addEventListener(
    "pointermove",
    (e) => {
      x = e.clientX;
      y = e.clientY;
      el.classList.add("is-on");
      if (!raf) raf = requestAnimationFrame(tick);
    },
    { passive: true }
  );
  doc.documentElement.addEventListener("pointerleave", () => el.classList.remove("is-on"));

  function tick() {
    cx = lerp(cx, x, 0.18);
    cy = lerp(cy, y, 0.18);
    el.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
    raf = Math.abs(cx - x) + Math.abs(cy - y) > 0.5 ? requestAnimationFrame(tick) : 0;
  }
}

/* =====================================================================
   Particule: racheta „Elevate”
   ===================================================================== */
function onLoaded(fn) {
  if (doc.readyState === "complete") fn();
  else window.addEventListener("load", fn, { once: true });
}

function scheduleParticles() {
  const canvas = hero.querySelector("[data-ew-canvas]");
  if (!canvas) return;
  let started = false;
  const go = () => {
    if (started) return;
    started = true;
    startParticles(canvas);
  };
  const idle = () => {
    if ("requestIdleCallback" in window) requestIdleCallback(go, { timeout: 2500 });
    else setTimeout(go, 600);
  };

  // Încărcarea paginii rămâne liberă pentru text și butoane: particulele pornesc la prima
  // interacțiune reală (mouse, scroll, atingere, tastă). Pe desktop există și o rezervă:
  // pornesc singure la 3,5 s după load, dacă utilizatorul nu a mișcat încă mouse-ul.
  const desktop = finePointer && window.innerWidth >= 1000;
  // doar acțiuni reale (un eveniment „scroll” poate apărea și singur la încărcare)
  const events = desktop
    ? ["pointermove", "pointerdown", "keydown", "wheel"]
    : ["touchstart", "pointerdown", "keydown", "wheel"];
  if (desktop) onLoaded(() => setTimeout(() => onFirst(), 3500));
  const stop = () => {
    events.forEach((ev) => window.removeEventListener(ev, onFirst));
    window.removeEventListener("scroll", onScroll);
  };
  const onFirst = () => {
    stop();
    onLoaded(idle);
  };
  const onScroll = () => {
    if (window.scrollY > 40) onFirst();
  };
  events.forEach((ev) => window.addEventListener(ev, onFirst, { passive: true }));
  window.addEventListener("scroll", onScroll, { passive: true });
}

function hasWebGL() {
  try {
    const c = doc.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/* Unde stă racheta (în pixeli CSS ai canvas-ului), în funcție de fereastră */
function rocketLayout(canvas) {
  const cr = canvas.getBoundingClientRect();
  const win = hero.querySelector(".ew-window");
  const wr = win ? win.getBoundingClientRect() : cr;
  const wide = cr.width >= 1000;
  if (wide) {
    return {
      W: cr.width,
      H: cr.height,
      cx: wr.left - cr.left - wr.width * 0.04,
      cy: wr.top - cr.top + wr.height * 0.02,
      h: wr.height * 0.86,
      rot: -0.52,
    };
  }
  // tabletă / mobil: racheta zboară în spațiul liber dintre text și fereastră
  const holo = hero.querySelector(".ew-holo");
  const gap = holo ? parseFloat(getComputedStyle(holo).paddingTop) || 0 : 0;
  return {
    W: cr.width,
    H: cr.height,
    cx: wr.left - cr.left + wr.width * 0.54,
    cy: wr.top - cr.top - gap * 0.5,
    h: Math.min(gap * 1.45, wr.width * 0.62),
    rot: -1.05,
  };
}

/* Geometria rachetei: axa Y, corp de la Y0 la Y1, flacără sub Y0 */
const Y0 = -2.0;
const Y1 = 2.4;
const BODY_H = Y1 - Y0;
const PORT_Y = 0.55;

function radiusAt(y) {
  const t = (y - Y0) / BODY_H;
  if (t <= 0) return 0.6;
  if (t < 0.07) return 0.6 + (t / 0.07) * 0.14;
  if (t < 0.5) return 0.74 + 0.05 * Math.sin((Math.PI * (t - 0.07)) / 0.43);
  const u = (t - 0.5) / 0.5;
  return 0.76 * Math.pow(Math.max(0, 1 - Math.pow(u, 1.9)), 0.62);
}

function buildRocket(count) {
  const pos = new Float32Array(count * 3);
  const nor = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const size = new Float32Array(count);
  const kind = new Float32Array(count);
  const seed = new Float32Array(count);
  const start = new Float32Array(count * 3);

  const C = {
    gold: [0.86, 0.64, 0.3],
    goldSoft: [1.0, 0.85, 0.55],
    amber: [1.0, 0.6, 0.24],
    blue: [0.38, 0.62, 1.0],
    ice: [0.72, 0.86, 1.0],
    teal: [0.46, 0.7, 0.64],
    white: [0.95, 0.97, 1.0],
  };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const rnd = Math.random;

  let i = 0;
  const put = (x, y, z, nx, ny, nz, c, s, k = 0) => {
    if (i >= count) return;
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    const nl = Math.hypot(nx, ny, nz) || 1;
    nor[i * 3] = nx / nl; nor[i * 3 + 1] = ny / nl; nor[i * 3 + 2] = nz / nl;
    const v = 0.82 + rnd() * 0.36;
    col[i * 3] = c[0] * v; col[i * 3 + 1] = c[1] * v; col[i * 3 + 2] = c[2] * v;
    size[i] = s;
    kind[i] = k;
    seed[i] = rnd();
    // de unde vin particulele: din toate direcțiile
    const th = rnd() * Math.PI * 2;
    const ph = Math.acos(2 * rnd() - 1);
    const rr = 9 + rnd() * 12;
    start[i * 3] = Math.sin(ph) * Math.cos(th) * rr;
    start[i * 3 + 1] = Math.cos(ph) * rr;
    start[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * rr * 0.6;
    i++;
  };

  const nFlame = Math.round(count * 0.2);
  const nFins = Math.round(count * 0.15);
  const nPort = Math.round(count * 0.09);
  const nRing = Math.round(count * 0.06);
  const nBody = count - nFlame - nFins - nPort - nRing;

  const slope = (y) => -(radiusAt(y + 0.01) - radiusAt(y - 0.01)) / 0.02;
  const PORT_R = 0.34;

  // corpul
  while (i < nBody) {
    const y = Y0 + rnd() * BODY_H;
    const r = radiusAt(y);
    if (rnd() * 0.8 > r) continue;
    const a = rnd() * Math.PI * 2;
    const arcD = (a - Math.PI / 2) * r;
    if (Math.abs(a - Math.PI / 2) < 1.2 && arcD * arcD + (y - PORT_Y) ** 2 < (PORT_R + 0.03) ** 2) continue;
    const rr = r * (1 - rnd() * rnd() * 0.14);
    const t = (y - Y0) / BODY_H;
    let c = rnd() < 0.14 ? C.goldSoft : C.gold;
    if (t > 0.84) c = mix(C.goldSoft, C.white, 0.35);
    put(Math.cos(a) * rr, y, Math.sin(a) * rr, Math.cos(a), slope(y), Math.sin(a), c, 0.8 + rnd() * 0.7);
  }

  // inele decorative + duza
  const ringEnd = i + nRing;
  while (i < ringEnd) {
    const a = rnd() * Math.PI * 2;
    if (rnd() < 0.6) {
      const t = rnd() < 0.5 ? 0.13 : 0.43;
      const y = Y0 + BODY_H * t + (rnd() - 0.5) * 0.07;
      const r = radiusAt(y) + 0.02;
      put(Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(a), 0, Math.sin(a), rnd() < 0.5 ? C.blue : C.ice, 1.0 + rnd() * 0.6);
    } else {
      const y = Y0 - rnd() * 0.32;
      const r = 0.42 + ((Y0 - y) / 0.32) * 0.14;
      put(Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(a), -0.4, Math.sin(a), mix(C.teal, C.blue, rnd()), 0.9 + rnd() * 0.5);
    }
  }

  // hubloul (sticlă bombată + ramă)
  const portEnd = i + nPort;
  while (i < portEnd) {
    const rho = PORT_R * Math.sqrt(rnd());
    const phi = rnd() * Math.PI * 2;
    const y = PORT_Y + rho * Math.sin(phi);
    const base = radiusAt(y);
    const a = Math.PI / 2 + (rho * Math.cos(phi)) / base;
    const glass = rho < PORT_R * 0.78;
    const bulge = glass ? 0.1 * (1 - (rho / (PORT_R * 0.78)) ** 2) : 0.05;
    const r = base + 0.03 + bulge;
    const shade = clamp(0.5 + Math.sin(phi) * 0.35 - Math.cos(phi) * 0.2, 0, 1);
    const c = glass ? mix(C.blue, C.white, shade) : mix(C.goldSoft, C.white, 0.5);
    put(Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(a), 0, Math.sin(a), c, glass ? 1.15 + rnd() * 0.5 : 1.3);
  }

  // aripioarele (3)
  const finAngles = [Math.PI / 6, (Math.PI * 5) / 6, (Math.PI * 3) / 2];
  const FIN_Y0 = Y0 - 0.4;
  const FIN_H = 1.85;
  const finEnd = i + nFins;
  while (i < finEnd) {
    const a = finAngles[Math.floor(rnd() * 3)];
    const y = FIN_Y0 + rnd() * FIN_H;
    const reach = 0.9 * Math.pow(1 - (y - FIN_Y0) / FIN_H, 1.15);
    if (rnd() > reach / 0.9 + 0.08) continue;
    const u = radiusAt(Math.max(y, Y0)) + rnd() * reach;
    const w = (rnd() - 0.5) * 0.05;
    const edge = reach > 0 ? (u - radiusAt(Math.max(y, Y0))) / reach : 0;
    const side = rnd() < 0.5 ? -1 : 1;
    put(
      Math.cos(a) * u - Math.sin(a) * w,
      y,
      Math.sin(a) * u + Math.cos(a) * w,
      -Math.sin(a) * side + Math.cos(a) * 0.3,
      0,
      Math.cos(a) * side + Math.sin(a) * 0.3,
      mix(C.blue, C.ice, edge * edge),
      0.9 + rnd() * 0.6
    );
  }

  // flacăra: poziția e calculată în shader (x = unghi, y = lungime, z = rază)
  while (i < count) {
    put(rnd() * Math.PI * 2, rnd(), Math.sqrt(rnd()), 0, 0, 0, C.amber, 1.0 + rnd() * 1.2, 1);
  }

  return { pos, nor, col, size, kind, seed, start, count };
}

async function startParticles(canvas) {
  const small = window.innerWidth < 760;
  const useWebGL = !reduceMotion && !weakDevice && hasWebGL();
  if (!useWebGL) {
    initStaticRocket(canvas, small);
    return;
  }

  let THREE;
  try {
    THREE = await import("three");
  } catch {
    initStaticRocket(canvas, small);
    return;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: "high-performance" });
  } catch {
    initStaticRocket(canvas, small);
    return;
  }

  const PR = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2);
  renderer.setPixelRatio(PR);
  renderer.setClearColor(0x000000, 0);

  const FOV = 40;
  const CAM_Z = 12;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  camera.position.set(0, 0, CAM_Z);

  /* --- stele --- */
  const starCount = small ? 500 : 1500;
  const sPos = new Float32Array(starCount * 3);
  const sCol = new Float32Array(starCount * 3);
  const sSeed = new Float32Array(starCount);
  for (let i = 0; i < starCount; i++) {
    sPos[i * 3] = (Math.random() - 0.5) * 60;
    sPos[i * 3 + 1] = (Math.random() - 0.5) * 34;
    sPos[i * 3 + 2] = -4 - Math.random() * 26;
    const r = Math.random();
    const c = r < 0.14 ? [1.0, 0.84, 0.55] : r < 0.26 ? [0.6, 0.78, 1.0] : [0.92, 0.94, 1.0];
    sCol.set(c, i * 3);
    sSeed[i] = Math.random();
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(sPos, 3));
  starGeo.setAttribute("aColor", new THREE.BufferAttribute(sCol, 3));
  starGeo.setAttribute("aSeed", new THREE.BufferAttribute(sSeed, 1));

  const starMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uPR: { value: PR } },
    vertexShader: /* glsl */ `
      uniform float uTime; uniform float uPR;
      attribute vec3 aColor; attribute float aSeed;
      varying vec3 vColor; varying float vAlpha;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float tw = 0.55 + 0.45 * sin(uTime * (0.6 + aSeed * 1.8) + aSeed * 40.0);
        vAlpha = tw * (0.35 + 0.65 * aSeed);
        vColor = aColor;
        gl_PointSize = (0.8 + aSeed * 1.6) * uPR * (16.0 / -mv.z);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vColor; varying float vAlpha;
      void main(){
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(vColor, a * vAlpha);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  /* --- racheta --- */
  const data = buildRocket(small ? 4000 : 12000);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(data.pos, 3));
  geo.setAttribute("aNormal", new THREE.BufferAttribute(data.nor, 3));
  geo.setAttribute("aColor", new THREE.BufferAttribute(data.col, 3));
  geo.setAttribute("aSize", new THREE.BufferAttribute(data.size, 1));
  geo.setAttribute("aKind", new THREE.BufferAttribute(data.kind, 1));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(data.seed, 1));
  geo.setAttribute("aStart", new THREE.BufferAttribute(data.start, 3));

  const uniforms = {
    uTime: { value: 0 },
    uForm: { value: 0 },
    uLaunch: { value: 0 },
    uPR: { value: PR },
    uSize: { value: small ? 5 : 3.4 },
    uMouse: { value: new THREE.Vector2(99, 99) },
    uMouseOn: { value: 0 },
    uScale: { value: 1 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      uniform float uTime, uForm, uLaunch, uPR, uSize, uMouseOn, uScale;
      uniform vec2 uMouse;
      attribute vec3 aNormal, aColor, aStart;
      attribute float aSize, aKind, aSeed;
      varying vec3 vColor; varying float vAlpha;

      void main(){
        vec3 target = position;
        vec3 col = aColor;
        float alpha = 0.9;
        float lit = 1.0;

        if (aKind > 0.5) {
          // flacăra: curge continuu în jos din duză
          float speed = 0.9 + aSeed * 0.7;
          float ph = fract(aSeed * 7.31 + uTime * speed);
          float len = (1.5 + position.y * 1.1) * (1.0 + uLaunch * 1.8);
          float ang = position.x + uTime * (aSeed - 0.5) * 3.0;
          float rr = position.z * mix(0.4, 0.06, ph) + 0.05 * sin(uTime * 11.0 + aSeed * 50.0) * ph;
          target = vec3(cos(ang) * rr, ${Y0.toFixed(2)} - 0.32 - ph * len, sin(ang) * rr);
          col = mix(vec3(1.0, 0.95, 0.78), vec3(1.0, 0.5, 0.16), smoothstep(0.0, 0.7, ph));
          col = mix(col, vec3(0.45, 0.65, 1.0), step(0.93, aSeed) * 0.8);
          alpha = (1.0 - ph) * 0.95;
        }

        // asamblarea: particulele vin din spațiu și formează racheta
        float d = clamp(uForm * 1.75 - aSeed * 0.75, 0.0, 1.0);
        float e = 1.0 - pow(1.0 - d, 3.0);
        vec3 p = mix(aStart, target, e);
        float sw = (1.0 - e) * 3.0;
        p.xz = mat2(cos(sw), -sin(sw), sin(sw), cos(sw)) * p.xz;

        // respirație fină
        p += aNormal * 0.018 * sin(uTime * 2.2 + aSeed * 30.0);

        // scroll: racheta decolează și se destramă în stele
        float L = uLaunch * uLaunch;
        p.y += L * (7.0 + aSeed * 5.0);
        p += normalize(aStart) * L * (1.0 + aSeed * 5.0);
        alpha *= 1.0 - smoothstep(0.35, 1.0, uLaunch) * (0.4 + aSeed * 0.6);

        vec4 mv = modelViewMatrix * vec4(p, 1.0);

        // cursorul împinge particulele din apropiere
        vec2 dm = mv.xy - uMouse;
        float dist = length(dm);
        float push = (1.0 - smoothstep(0.0, 1.25, dist)) * uMouseOn * e;
        mv.xy += (dm / max(dist, 0.001)) * push * 0.5;

        gl_Position = projectionMatrix * mv;

        if (aKind < 0.5) {
          vec3 n = normalize(normalMatrix * aNormal);
          float diff = max(dot(n, normalize(vec3(-0.45, 0.55, 0.75))), 0.0);
          float rim = pow(1.0 - abs(n.z), 2.0);
          lit = 0.55 + 0.8 * diff + 0.45 * rim;
          alpha *= 0.62 + 0.38 * smoothstep(-0.6, 0.4, n.z);
        }

        vColor = col * lit;
        vAlpha = alpha * mix(0.35, 1.0, e);
        gl_PointSize = aSize * uSize * uScale * uPR * (12.0 / -mv.z);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vColor; varying float vAlpha;
      void main(){
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.05, d);
        gl_FragColor = vec4(vColor, a * a * vAlpha);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  const spin = new THREE.Group();
  spin.position.y = -(Y0 + Y1) / 2;
  spin.add(points);
  const tiltG = new THREE.Group();
  tiltG.add(spin);
  const anchor = new THREE.Group();
  anchor.add(tiltG);
  scene.add(anchor);

  /* --- dimensiuni + poziționare după fereastră --- */
  let visH = 1, visW = 1, baseRot = 0.6, anchorCy = 0;
  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    visH = 2 * Math.tan(((FOV / 2) * Math.PI) / 180) * CAM_Z;
    visW = visH * camera.aspect;

    const L = rocketLayout(canvas);
    const s = ((L.h / L.H) * visH) / BODY_H;
    anchor.position.set((L.cx / L.W - 0.5) * visW, (0.5 - L.cy / L.H) * visH, 0);
    // pivotul e în mijlocul corpului; îl coborâm puțin pe axa rachetei
    anchor.scale.setScalar(s);
    uniforms.uScale.value = s;
    baseRot = L.rot;
    anchorCy = L.cy;
  }
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(canvas);
  resize();
  onLoaded(resize);
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(resize);

  /* --- mouse --- */
  let tmx = 0, tmy = 0, mx = 0, my = 0, mouseIn = 0, mouseOn = 0;
  let mouseNdc = { x: 9, y: 9 };
  if (finePointer) {
    hero.addEventListener("pointermove", (e) => {
      const r = canvas.getBoundingClientRect();
      const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
      const ny = -(((e.clientY - r.top) / r.height) * 2 - 1);
      mouseNdc = { x: nx, y: ny };
      tmx = nx;
      tmy = ny;
      mouseIn = 1;
    });
    hero.addEventListener("pointerleave", () => {
      tmx = tmy = 0;
      mouseIn = 0;
    });
  }

  // compilăm shaderele în paralel (fără să blocăm firul principal, unde e suportat)
  try {
    if (renderer.compileAsync) await renderer.compileAsync(scene, camera);
  } catch {
    /* se compilează la primul cadru */
  }

  /* --- bucla de randare (doar când hero-ul e vizibil) --- */
  let raf = 0;
  let last = performance.now();
  let t = 0;
  let form = 0;
  let formT0 = 0;
  let launch = 0;
  let first = true;

  function frame(now) {
    raf = 0;
    if (!running()) return;
    raf = requestAnimationFrame(frame);
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    t += dt;

    if (!formT0) formT0 = now;
    form = clamp((now - formT0) / 3200, 0, 1);
    // decolarea începe când racheta urcă în sfertul de sus al ecranului
    const vh = window.innerHeight;
    const rocketY = canvas.getBoundingClientRect().top + anchorCy;
    const prog = clamp((vh * 0.25 - rocketY) / (vh * 0.45), 0, 1);
    launch = lerp(launch, prog, 0.12);

    mx = lerp(mx, tmx, 0.05);
    my = lerp(my, tmy, 0.05);
    mouseOn = lerp(mouseOn, mouseIn, 0.08);

    tiltG.rotation.z = baseRot - mx * 0.12;
    tiltG.rotation.x = -my * 0.22;
    tiltG.rotation.y = mx * 0.3;
    spin.rotation.y = Math.sin(t * 0.28) * 0.75 - 0.15;
    anchor.position.y += Math.sin(t * 0.9) * 0.0009;

    stars.position.x = -mx * 0.5;
    stars.position.y = -my * 0.3 + launch * 2.5;
    stars.rotation.z = t * 0.004;

    uniforms.uTime.value = t;
    uniforms.uForm.value = form;
    uniforms.uLaunch.value = launch;
    uniforms.uMouse.value.set(mouseNdc.x * visW * 0.5, mouseNdc.y * visH * 0.5);
    uniforms.uMouseOn.value = mouseOn;
    starMat.uniforms.uTime.value = t;

    renderer.render(scene, camera);
    if (first) {
      first = false;
      hero.classList.add("is-canvas-on");
    }
  }

  listeners.add((on) => {
    if (on && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  });
  if (running()) raf = requestAnimationFrame(frame);
  else if (state.paused) {
    // dacă animația e oprită, desenăm un singur cadru final
    form = 1;
    uniforms.uForm.value = 1;
    renderer.render(scene, camera);
    hero.classList.add("is-canvas-on");
  }
}

/* =====================================================================
   Varianta statică: aceeași rachetă, desenată o singură dată (Canvas 2D)
   pentru mișcare redusă, fără WebGL sau dispozitive slabe.
   ===================================================================== */
function initStaticRocket(canvas, small) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const data = buildRocket(small ? 3000 : 9000);
  const stars = Array.from({ length: small ? 140 : 320 }, () => [Math.random(), Math.random(), Math.random()]);

  function draw() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";

    for (const [x, y, s] of stars) {
      ctx.fillStyle = `rgba(235,240,255,${(0.2 + s * 0.6).toFixed(2)})`;
      const r = 0.5 + s;
      ctx.fillRect(x * w, y * h, r, r);
    }

    const L = rocketLayout(canvas);
    const px = L.h / BODY_H;
    const spinA = -0.15;
    const cs = Math.cos(spinA), sn = Math.sin(spinA);
    const cz = Math.cos(L.rot), szn = Math.sin(L.rot);
    const mid = (Y0 + Y1) / 2;
    const lx = -0.45, ly = 0.55, lz = 0.75;
    const ll = Math.hypot(lx, ly, lz);

    for (let i = 0; i < data.count; i++) {
      let x = data.pos[i * 3], y = data.pos[i * 3 + 1], z = data.pos[i * 3 + 2];
      let nx = data.nor[i * 3], ny = data.nor[i * 3 + 1], nz = data.nor[i * 3 + 2];
      let r = data.col[i * 3], g = data.col[i * 3 + 1], b = data.col[i * 3 + 2];
      let a = 0.85;
      if (data.kind[i] > 0.5) {
        const ph = data.seed[i];
        const len = 1.5 + y * 1.1;
        const rr = z * (0.4 + (0.06 - 0.4) * ph);
        const ang = x;
        x = Math.cos(ang) * rr;
        z = Math.sin(ang) * rr;
        y = Y0 - 0.32 - ph * len;
        const k = Math.min(1, ph / 0.7);
        r = 1.0; g = 0.95 + (0.5 - 0.95) * k; b = 0.78 + (0.16 - 0.78) * k;
        a = (1 - ph) * 0.9;
      }
      y -= mid;
      // rotire în jurul axei (Y), apoi înclinare (Z)
      const x1 = x * cs + z * sn, z1 = -x * sn + z * cs;
      const nx1 = nx * cs + nz * sn, nz1 = -nx * sn + nz * cs;
      const x2 = x1 * cz - y * szn, y2 = x1 * szn + y * cz;
      const nx2 = nx1 * cz - ny * szn, ny2 = nx1 * szn + ny * cz;
      if (data.kind[i] < 0.5) {
        const diff = Math.max(0, (nx2 * lx + ny2 * ly + nz1 * lz) / ll);
        const rim = (1 - Math.abs(nz1)) ** 2;
        const lit = 0.55 + 0.8 * diff + 0.45 * rim;
        r *= lit; g *= lit; b *= lit;
        a *= 0.62 + 0.38 * clamp((nz1 + 0.6) / 1.0, 0, 1);
      }
      const sx = L.cx + x2 * px;
      const sy = L.cy - y2 * px;
      const rad = Math.max(0.6, data.size[i] * (small ? 0.9 : 1.0));
      ctx.fillStyle = `rgba(${Math.min(255, r * 255) | 0},${Math.min(255, g * 255) | 0},${Math.min(255, b * 255) | 0},${(a * 0.75).toFixed(2)})`;
      ctx.fillRect(sx - rad / 2, sy - rad / 2, rad, rad);
    }
    hero.classList.add("is-canvas-on");
  }

  draw();
  let tid = 0;
  window.addEventListener("resize", () => {
    clearTimeout(tid);
    tid = setTimeout(draw, 200);
  });
  onLoaded(draw);
}
