/* =====================================================================
   Elevate Web — pagina Recenzii
   - carusel 3D cu testimoniale (tragere, săgeți, tastatură, rotire automată)
   - bandă cu clienții reali
   - textul „De ce ne aleg” se aprinde la scroll
   ===================================================================== */

const doc = document;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const staticFx = reduceMotion || new URLSearchParams(location.search).get("fx") === "off";
const flatMq = window.matchMedia("(max-width: 640px)");

initCarousel();
initMarquee();
initWords();

/* ---------- Carusel ---------- */
function initCarousel() {
  const stage = doc.querySelector("[data-rv-stage]");
  if (!stage) return;
  const carousel = stage.querySelector("[data-rv-carousel]");
  const ring = stage.querySelector("[data-rv-ring]");
  const cards = [...ring.querySelectorAll(".rv-card")];
  const dotsBox = stage.querySelector("[data-rv-dots]");
  const live = stage.querySelector("[data-rv-live]");
  const pauseBtn = stage.querySelector("[data-rv-pause]");
  const pauseLabel = stage.querySelector("[data-rv-pause-label]");
  const N = cards.length;
  const STEP = 360 / N;
  if (!N) return;

  if (staticFx) stage.classList.add("is-static");

  cards.forEach((c, i) => c.style.setProperty("--i", i));
  const dots = cards.map(() => {
    const d = doc.createElement("i");
    dotsBox && dotsBox.appendChild(d);
    return d;
  });

  let pos = 0; // poziție continuă (poate trece de N, ca rotirea să meargă mereu în aceeași direcție)
  const mod = (n) => ((n % N) + N) % N;
  const current = () => mod(Math.round(pos));

  const paint = () => {
    const cur = current();
    cards.forEach((c, i) => {
      const d = Math.min(mod(i - cur), mod(cur - i));
      c.classList.toggle("is-front", d === 0);
      c.classList.toggle("is-side", d === 1);
    });
    dots.forEach((d, i) => d.classList.toggle("is-on", i === cur));
  };

  const announce = () => {
    if (live) live.textContent = `Testimonialul ${current() + 1} din ${N}`;
  };

  const go = (to, user) => {
    if (flatMq.matches) {
      const i = mod(to);
      const c = cards[i];
      ring.scrollTo({ left: c.offsetLeft - (ring.clientWidth - c.offsetWidth) / 2, behavior: reduceMotion ? "auto" : "smooth" });
      pos = i;
    } else {
      pos = to;
      ring.style.setProperty("--angle", `${(-pos * STEP).toFixed(2)}deg`);
    }
    paint();
    if (user) announce();
  };

  stage.querySelector("[data-rv-prev]").addEventListener("click", () => go(Math.round(pos) - 1, true));
  stage.querySelector("[data-rv-next]").addEventListener("click", () => go(Math.round(pos) + 1, true));

  carousel.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); go(Math.round(pos) - 1, true); }
    else if (e.key === "ArrowRight") { e.preventDefault(); go(Math.round(pos) + 1, true); }
    else if (e.key === "Home") { e.preventDefault(); go(Math.round(pos) - current(), true); }
    else if (e.key === "End") { e.preventDefault(); go(Math.round(pos) - current() + N - 1, true); }
  });

  // click pe un card din lateral îl aduce în față
  cards.forEach((c, i) => {
    c.addEventListener("click", () => {
      if (flatMq.matches || moved) return;
      const cur = current();
      let delta = mod(i - cur);
      if (delta > N / 2) delta -= N;
      if (delta) go(Math.round(pos) + delta, true);
    });
  });

  // tragere cu mouse-ul / degetul (doar în modul 3D)
  let dragging = false, startX = 0, startPos = 0, moved = false;
  carousel.addEventListener("pointerdown", (e) => {
    if (flatMq.matches || e.button !== 0) return;
    dragging = true;
    moved = false;
    startX = e.clientX;
    startPos = pos;
    carousel.setPointerCapture(e.pointerId);
  });
  carousel.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 4 && !moved) {
      moved = true;
      carousel.classList.add("is-dragging");
    }
    if (!moved) return;
    pos = startPos - dx / 220;
    ring.style.setProperty("--angle", `${(-pos * STEP).toFixed(2)}deg`);
    paint();
  });
  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    carousel.classList.remove("is-dragging");
    if (moved) go(Math.round(pos), true);
    setTimeout(() => (moved = false), 0);
  };
  carousel.addEventListener("pointerup", endDrag);
  carousel.addEventListener("pointercancel", endDrag);

  // mobil: cardurile se derulează orizontal, punctele urmează
  let scrollRaf = 0;
  ring.addEventListener(
    "scroll",
    () => {
      if (!flatMq.matches || scrollRaf) return;
      scrollRaf = requestAnimationFrame(() => {
        scrollRaf = 0;
        const mid = ring.scrollLeft + ring.clientWidth / 2;
        let best = 0, bestD = Infinity;
        cards.forEach((c, i) => {
          const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid);
          if (d < bestD) { bestD = d; best = i; }
        });
        pos = best;
        paint();
      });
    },
    { passive: true }
  );

  const onMode = () => {
    if (flatMq.matches) {
      ring.style.removeProperty("--angle");
      pos = 0;
      ring.scrollLeft = 0;
    } else {
      go(current());
    }
    paint();
  };
  flatMq.addEventListener ? flatMq.addEventListener("change", onMode) : flatMq.addListener(onMode);
  go(0);

  /* rotire automată: doar pe desktop, doar când e pe ecran și nimeni nu interacționează */
  if (staticFx) return;
  let visible = true, pageVisible = !doc.hidden, hover = false, paused = false, timer = 0;
  const schedule = () => {
    clearInterval(timer);
    timer = 0;
    if (!flatMq.matches && visible && pageVisible && !hover && !paused) {
      timer = setInterval(() => go(Math.round(pos) + 1, false), 4800);
    }
  };
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; schedule(); }).observe(stage);
  }
  doc.addEventListener("visibilitychange", () => { pageVisible = !doc.hidden; schedule(); });
  stage.addEventListener("pointerenter", () => { hover = true; schedule(); });
  stage.addEventListener("pointerleave", () => { hover = false; schedule(); });
  stage.addEventListener("focusin", () => { hover = true; schedule(); });
  stage.addEventListener("focusout", () => { hover = false; schedule(); });
  if (pauseBtn) {
    pauseBtn.addEventListener("click", () => {
      paused = !paused;
      stage.classList.toggle("is-paused", paused);
      if (pauseLabel) pauseLabel.textContent = paused ? "Pornește rotirea" : "Oprește rotirea";
      schedule();
    });
  }
  flatMq.addEventListener ? flatMq.addEventListener("change", schedule) : flatMq.addListener(schedule);
  schedule();
}

/* ---------- Bandă cu clienții ---------- */
function initMarquee() {
  const box = doc.querySelector("[data-rv-marquee]");
  if (!box || staticFx) return;
  const track = box.querySelector(".rv-track");
  const items = [...track.children];

  // a doua copie (decorativă) face bucla continuă
  items.forEach((li) => {
    const clone = li.cloneNode(true);
    clone.setAttribute("aria-hidden", "true");
    clone.querySelectorAll("a").forEach((a) => a.setAttribute("tabindex", "-1"));
    track.appendChild(clone);
  });

  const measure = () => {
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    const first = items[0].getBoundingClientRect();
    const last = items[items.length - 1].getBoundingClientRect();
    const setW = last.right - first.left + gap;
    track.style.setProperty("--shift", `${-setW}px`);
    track.style.setProperty("--dur", `${Math.max(18, setW / 45)}s`);
  };
  box.classList.add("is-running");
  measure();
  if ("ResizeObserver" in window) new ResizeObserver(measure).observe(box);

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => box.classList.toggle("is-off", !e.isIntersecting)).observe(box);
  }
  doc.addEventListener("visibilitychange", () => box.classList.toggle("is-off", doc.hidden));
}

/* ---------- Cuvintele se aprind la scroll ---------- */
function initWords() {
  const el = doc.querySelector("[data-rv-words]");
  if (!el || staticFx || !("IntersectionObserver" in window)) return;

  const words = el.textContent.trim().split(/\s+/);
  el.textContent = "";
  const spans = words.map((w, i) => {
    const s = doc.createElement("span");
    s.className = "rv-word";
    s.textContent = w;
    el.appendChild(s);
    if (i < words.length - 1) el.appendChild(doc.createTextNode(" "));
    return s;
  });

  let armed = false;
  const update = () => {
    const r = el.getBoundingClientRect();
    const vh = window.innerHeight;
    const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.35)));
    const n = Math.round(p * spans.length);
    spans.forEach((s, i) => s.classList.toggle("is-lit", i < n));
  };

  // se activează abia la primul scroll (ca textul să fie lizibil pentru oricine nu derulează)
  const arm = () => {
    if (armed) return;
    armed = true;
    el.classList.add("is-armed");
    update();
  };

  let raf = 0;
  window.addEventListener(
    "scroll",
    () => {
      arm();
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; update(); });
    },
    { passive: true }
  );
}
