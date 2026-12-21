/* =====================================================================
   Elevate Web — pagina Despre noi
   - constelația „EW” din hero (Canvas 2D): liniile se desenează, stelele
     sclipesc, cele de lângă cursor se leagă de el, din când în când o stea căzătoare
   - misiunea: cuvintele se aprind pe rând la scroll
   - procesul: linia aurie se umple când secțiunea apare
   Dezactivare efecte: ?fx=off în URL.
   ===================================================================== */

const doc = document;
const mq = (q) => window.matchMedia(q).matches;
const reduceMotion = mq("(prefers-reduced-motion: reduce)");
const finePointer = mq("(hover: hover) and (pointer: fine)");
const fxOff = new URLSearchParams(location.search).get("fx") === "off";
const staticFx = reduceMotion || fxOff;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

initConstellation();
initMissionWords();
initSteps();

/* =====================================================================
   Constelația EW
   ===================================================================== */
function initConstellation() {
  const stage = doc.querySelector("[data-ab-stage]");
  const canvas = doc.querySelector("[data-ab-canvas]");
  const pauseBtn = doc.querySelector("[data-ab-pause]");
  const pauseLabel = doc.querySelector("[data-ab-pause-label]");
  if (!stage || !canvas || !canvas.getContext) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const small = window.innerWidth < 760;
  const OFF = 0.06; // centrăm monograma
  const P = {
    A: [-0.9, -0.55], B: [-0.9, 0], C: [-0.9, 0.55], D: [-0.38, -0.55], E: [-0.48, 0], F: [-0.38, 0.55],
    G: [-0.18, -0.55], H: [0.06, 0.55], I: [0.3, -0.12], J: [0.54, 0.55], K: [0.78, -0.55],
  };
  const SEGS = [["A", "B"], ["B", "C"], ["A", "D"], ["B", "E"], ["C", "F"], ["G", "H"], ["H", "I"], ["I", "J"], ["J", "K"]];

  // stelele constelației: vârfurile (mari) + câteva mici pe fiecare segment
  const stars = [];
  const vIndex = {};
  Object.entries(P).forEach(([k, [x, y]]) => {
    vIndex[k] = stars.length;
    stars.push({ x: x + OFF, y, z: (Math.random() - 0.5) * 0.12, size: 1, main: true, ph: Math.random() * 6.28 });
  });
  SEGS.forEach(([a, b], si) => {
    const [x1, y1] = P[a], [x2, y2] = P[b];
    const len = Math.hypot(x2 - x1, y2 - y1);
    const n = Math.max(1, Math.round(len * 5));
    for (let i = 1; i < n; i++) {
      const t = i / n;
      stars.push({
        x: x1 + (x2 - x1) * t + OFF + (Math.random() - 0.5) * 0.02,
        y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * 0.02,
        z: (Math.random() - 0.5) * 0.12, size: 0.45 + Math.random() * 0.25, main: false, seg: si, t, ph: Math.random() * 6.28,
      });
    }
  });

  // cerul din fundal
  const BG = small ? 90 : 150;
  const bg = [];
  for (let i = 0; i < BG; i++) {
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 1.35;
    const k = Math.random();
    bg.push({ x: Math.cos(a) * r, y: Math.sin(a) * r * 0.9, z: (Math.random() - 0.5) * 1.6, size: 0.25 + Math.random() * 0.45, ph: Math.random() * 6.28, sp: 0.6 + Math.random() * 1.6, c: k < 0.6 ? 3 : k < 0.85 ? 2 : 1 });
  }

  const sprites = [makeSprite(224, 182, 110), makeSprite(255, 232, 180), makeSprite(150, 205, 255), makeSprite(235, 235, 245)];

  let W = 0, H = 0, dpr = 1;
  function resize() {
    const r = canvas.getBoundingClientRect();
    if (!r.width) return;
    dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2);
    W = r.width;
    H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    if (staticFx || paused || !armed) draw(performance.now(), true);
  }

  let mx = 0, my = 0, tmx = 0, tmy = 0;
  let mouse = { x: -9999, y: -9999, on: false };
  let startT = 0;
  let shoot = null, nextShoot = 0;

  function project(x, y, z, rotY, rotX) {
    const cy = Math.cos(rotY), sy = Math.sin(rotY), cx = Math.cos(rotX), sx = Math.sin(rotX);
    const x1 = x * cy + z * sy;
    const z1 = -x * sy + z * cy;
    const y1 = y * cx - z1 * sx;
    const z2 = y * sx + z1 * cx;
    const s = 3 / (3 + z2);
    const R = Math.min(W, H) * 0.42;
    return [W / 2 + x1 * s * R, H / 2 + y1 * s * R, s];
  }

  function draw(now, full) {
    if (!W) return;
    const t = (now - startT) / 1000;
    mx += (tmx - mx) * 0.06;
    my += (tmy - my) * 0.06;
    const rotY = full && staticFx ? -0.18 : Math.sin(t * 0.25) * 0.22 + mx * 0.35;
    const rotX = full && staticFx ? 0.05 : -my * 0.18;
    const prog = full ? 99 : t / 2.6; // desenarea liniilor: 0 → 1 (+ segmentele pe rând)

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter";

    // fundal
    for (const s of bg) {
      const [px, py, sc] = project(s.x, s.y, s.z, rotY * 0.6, rotX * 0.6);
      const tw = staticFx ? 0.7 : 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * s.sp + s.ph));
      const sz = s.size * sc * (small ? 7 : 8);
      ctx.globalAlpha = tw * 0.8;
      ctx.drawImage(sprites[s.c], px - sz / 2, py - sz / 2, sz, sz);
    }

    // poziții proiectate ale constelației
    const proj = stars.map((s) => project(s.x, s.y, s.z, rotY, rotX));

    // liniile EW (fiecare segment începe puțin după cel anterior)
    ctx.lineWidth = 1.2;
    ctx.lineCap = "round";
    SEGS.forEach(([a, b], si) => {
      const f = clamp((prog - si * 0.08) * 1.6, 0, 1);
      if (f <= 0) return;
      const [x1, y1] = proj[vIndex[a]], [x2, y2] = proj[vIndex[b]];
      const g = ctx.createLinearGradient(x1, y1, x2, y2);
      g.addColorStop(0, "rgba(246,227,174,0.75)");
      g.addColorStop(1, "rgba(200,164,93,0.55)");
      ctx.strokeStyle = g;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 + (x2 - x1) * f, y1 + (y2 - y1) * f);
      ctx.stroke();
    });

    // legături spre cursor
    if (mouse.on) {
      ctx.lineWidth = 1;
      proj.forEach(([px, py], i) => {
        const d = Math.hypot(px - mouse.x, py - mouse.y);
        if (d < 130) {
          ctx.globalAlpha = (1 - d / 130) * (stars[i].main ? 0.7 : 0.35);
          ctx.strokeStyle = "rgba(168,212,255,1)";
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.stroke();
        }
      });
    }

    // stelele constelației
    stars.forEach((s, i) => {
      const [px, py, sc] = proj[i];
      let vis = 1;
      if (!s.main) vis = clamp((prog - s.seg * 0.08) * 1.6 - s.t + 0.15, 0, 1) * (full ? 1 : 1);
      else vis = clamp(prog * 3, 0, 1);
      if (vis <= 0) return;
      const near = mouse.on ? clamp(1 - Math.hypot(px - mouse.x, py - mouse.y) / 130, 0, 1) : 0;
      const pulse = staticFx ? 1 : 0.8 + 0.2 * Math.sin(t * 2 + s.ph);
      const base = s.main ? (small ? 16 : 20) : small ? 8 : 10;
      const sz = base * s.size * sc * pulse * (1 + near * 0.6);
      ctx.globalAlpha = vis * (s.main ? 1 : 0.85);
      ctx.drawImage(sprites[s.main ? 1 : 0], px - sz / 2, py - sz / 2, sz, sz);
    });

    // stea căzătoare
    if (!staticFx && !full) {
      if (!shoot && t > nextShoot) {
        const fromLeft = Math.random() < 0.5;
        shoot = { x: fromLeft ? W * 0.1 : W * 0.9, y: H * (0.08 + Math.random() * 0.2), vx: (fromLeft ? 1 : -1) * W * 0.55, vy: H * 0.32, t0: t };
        nextShoot = t + 5 + Math.random() * 4;
      }
      if (shoot) {
        const k = (t - shoot.t0) / 0.9;
        if (k >= 1) shoot = null;
        else {
          const hx = shoot.x + shoot.vx * k, hy = shoot.y + shoot.vy * k;
          const tx = hx - shoot.vx * 0.18, ty = hy - shoot.vy * 0.18;
          const g = ctx.createLinearGradient(tx, ty, hx, hy);
          g.addColorStop(0, "rgba(255,255,255,0)");
          g.addColorStop(1, "rgba(255,244,214,0.9)");
          ctx.globalAlpha = Math.sin(k * Math.PI);
          ctx.strokeStyle = g;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(hx, hy);
          ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  /* --- rulare doar când e pe ecran --- */
  // pe mobil pornim bucla abia la prima interacțiune (scroll/atingere): până atunci un cadru static
  let armed = !small;
  let running = false, visible = true, pageVisible = !doc.hidden, paused = false, raf = 0;
  const frame = (now) => {
    raf = 0;
    if (!running) return;
    draw(now, false);
    raf = requestAnimationFrame(frame);
  };
  const setRunning = () => {
    const should = armed && !staticFx && visible && pageVisible && !paused;
    if (should && !running) {
      running = true;
      raf = requestAnimationFrame(frame);
    } else if (!should && running) {
      running = false;
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };

  if (staticFx) stage.classList.add("is-static");

  const start = () => {
    startT = performance.now();
    resize();
    if ("ResizeObserver" in window) new ResizeObserver(resize).observe(canvas);
    if (staticFx) {
      draw(performance.now(), true);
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
    if (!armed) {
      draw(performance.now(), true);
      const evs = ["scroll", "touchstart", "pointerdown", "keydown"];
      const arm = () => {
        evs.forEach((ev) => window.removeEventListener(ev, arm));
        armed = true;
        startT = performance.now() - 3000; // monograma e deja desenată: fără reluarea introului
        setRunning();
      };
      evs.forEach((ev) => window.addEventListener(ev, arm, { passive: true }));
    }
    setRunning();
  };
  const idle = () => ("requestIdleCallback" in window ? requestIdleCallback(start, { timeout: 1500 }) : setTimeout(start, 300));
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
}

function makeSprite(r, g, b) {
  const s = 32;
  const c = doc.createElement("canvas");
  c.width = c.height = s;
  const x = c.getContext("2d");
  const grd = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  grd.addColorStop(0, `rgba(${r},${g},${b},1)`);
  grd.addColorStop(0.2, `rgba(${r},${g},${b},0.8)`);
  grd.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.fillStyle = grd;
  x.fillRect(0, 0, s, s);
  return c;
}

/* =====================================================================
   Misiunea: cuvintele se aprind la scroll
   ===================================================================== */
function initMissionWords() {
  const el = doc.querySelector("[data-ab-reveal-words]");
  if (!el) return;
  const KEY = /^(credibile|valoroase|calitate|siguranță)/i;

  // împărțim textul în cuvinte (spațiile rămân text normal)
  const text = el.textContent.replace(/\s+/g, " ").trim();
  el.textContent = "";
  const words = [];
  text.split(" ").forEach((w, i) => {
    if (i) el.appendChild(doc.createTextNode(" "));
    const s = doc.createElement("span");
    s.className = "ab-word" + (KEY.test(w) ? " ab-word-key" : "");
    s.textContent = w;
    el.appendChild(s);
    words.push(s);
  });

  if (staticFx || !("IntersectionObserver" in window)) return;

  // estompăm cuvintele abia la primul scroll al vizitatorului
  // (textul rămâne complet lizibil pentru cine nu derulează și pentru unelte automate)
  let raf = 0, active = false, armed = false;
  const update = () => {
    raf = 0;
    const r = el.getBoundingClientRect();
    const vh = window.innerHeight;
    const p = clamp((vh * 0.85 - r.top) / (r.height + vh * 0.35), 0, 1);
    const lit = Math.round(p * words.length);
    words.forEach((w, i) => w.classList.toggle("is-lit", i < lit));
  };
  const onScroll = () => {
    if (!active || raf) return;
    if (!armed) {
      // dacă textul e deja trecut de ecran, nu mai are rost animația
      if (el.getBoundingClientRect().bottom < 0) return;
      armed = true;
      el.classList.add("is-armed");
    }
    raf = requestAnimationFrame(update);
  };
  new IntersectionObserver(([e]) => {
    active = e.isIntersecting;
    if (active && armed) onScroll();
  }, { rootMargin: "120px 0px" }).observe(el);
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", () => armed && onScroll(), { passive: true });
}

/* =====================================================================
   Procesul: linia se umple când secțiunea apare
   ===================================================================== */
function initSteps() {
  const list = doc.querySelector("[data-ab-steps]");
  if (!list || staticFx || !("IntersectionObserver" in window)) return;
  // dacă e deja pe ecran la încărcare, o lăsăm plină (fără animație)
  if (list.getBoundingClientRect().top < window.innerHeight) return;
  list.classList.add("is-armed");
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    list.classList.add("is-in");
  }, { threshold: 0.35 });
  io.observe(list);
}
