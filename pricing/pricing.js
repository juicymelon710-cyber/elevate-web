/* =====================================================================
   Elevate Web — pagina Prețuri
   - evantaiul de carduri din hero (se rotește singur, reacționează la mouse)
   - prețurile pachetelor numărate animat
   - calculatorul de preț + rezumatul fix de jos
   - butoanele „Adaugă în calculator” de la serviciile extra
   - „Cere oferta exactă” deschide Telegram cu estimarea deja scrisă
   Dezactivare efecte: ?fx=off în URL.
   ===================================================================== */

import { computeEstimate as compute, fmtRange, euro, SCALE_MAX } from "./estimate.js?v=1";

const doc = document;
const mq = (q) => window.matchMedia(q).matches;
const reduceMotion = mq("(prefers-reduced-motion: reduce)");
const finePointer = mq("(hover: hover) and (pointer: fine)");
const fxOff = new URLSearchParams(location.search).get("fx") === "off";
const staticFx = reduceMotion || fxOff;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const TELEGRAM_LINK = "https://t.me/layraaao?text=";
const plain = (t) => String(t).replace(/\u2011/g, "-"); // cratimă obișnuită în mesaj


initFan();
initCounters();
const calc = initCalculator();
initPresets();

/* =====================================================================
   Hero: trei carduri în evantai
   ===================================================================== */
function initFan() {
  const stage = doc.querySelector("[data-pr-stage]");
  const deck = doc.querySelector("[data-pr-deck]");
  if (!stage || !deck) return;
  const cards = [...deck.querySelectorAll("[data-pr-fan]")].sort((a, b) => a.dataset.prFan - b.dataset.prFan);
  const pauseBtn = stage.querySelector("[data-pr-pause]");
  const pauseLabel = stage.querySelector("[data-pr-pause-label]");

  // ordinea pozițiilor: cardul „front” e în mijloc
  let front = 1;
  const place = () => {
    cards.forEach((c, i) => {
      const rel = (i - front + 3) % 3; // 0 = față, 1 = dreapta, 2 = stânga
      c.classList.toggle("is-front", rel === 0);
      c.classList.toggle("is-right", rel === 1);
      c.classList.toggle("is-left", rel === 2);
    });
  };

  if (staticFx) {
    stage.classList.add("is-static");
    return;
  }

  let visible = true, pageVisible = !doc.hidden, paused = false, timer = 0;
  const STEP = 3400;
  const tick = () => {
    front = (front + 1) % 3;
    place();
  };
  const setRunning = () => {
    const should = visible && pageVisible && !paused;
    if (should && !timer) timer = setInterval(tick, STEP);
    else if (!should && timer) {
      clearInterval(timer);
      timer = 0;
    }
  };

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

  if (pauseBtn) {
    pauseBtn.addEventListener("click", () => {
      paused = !paused;
      stage.classList.toggle("is-paused", paused);
      if (pauseLabel) pauseLabel.textContent = paused ? "Pornește animația" : "Oprește animația";
      setRunning();
    });
  }

  // mouse: evantaiul se deschide și se înclină după cursor; cardul de sub cursor vine în față
  if (finePointer) {
    let raf = 0, ev = null;
    stage.addEventListener("pointerenter", () => stage.classList.add("is-open"));
    stage.addEventListener("pointermove", (e) => {
      ev = e;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const r = stage.getBoundingClientRect();
        const x = (ev.clientX - r.left) / r.width - 0.5;
        const y = (ev.clientY - r.top) / r.height - 0.5;
        deck.style.setProperty("--ry", `${(-8 + x * 16).toFixed(2)}deg`);
        deck.style.setProperty("--rx", `${(4 - y * 10).toFixed(2)}deg`);
      });
    });
    stage.addEventListener("pointerleave", () => {
      stage.classList.remove("is-open");
      deck.style.removeProperty("--ry");
      deck.style.removeProperty("--rx");
    });
    cards.forEach((c, i) =>
      c.addEventListener("pointerenter", () => {
        if (front === i) return;
        front = i;
        place();
        // repornim cronometrul ca să nu sară imediat la următorul
        if (timer) {
          clearInterval(timer);
          timer = 0;
          setRunning();
        }
      })
    );
  }
}

/* =====================================================================
   Prețurile pachetelor: cifre numărate când apar pe ecran
   ===================================================================== */
function initCounters() {
  const els = [...doc.querySelectorAll("[data-pr-count]")];
  if (!els.length || staticFx || !("IntersectionObserver" in window)) return;

  const run = (el) => {
    const to = Number(el.dataset.prCount);
    const start = performance.now();
    const DUR = 1300;
    const step = (now) => {
      const t = Math.min(1, (now - start) / DUR);
      const e = 1 - Math.pow(1 - t, 4);
      el.textContent = String(Math.round(to * e));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  // Textul real (prețul) rămâne în pagină până când vizitatorul derulează până la el:
  // când cifra intră pe ecran o punem pe 0 (lățimea rămâne cea finală), iar când e
  // aproape toată vizibilă începe numărătoarea. Dacă e deja vizibilă la prima
  // verificare (ex. pagina deschisă direct acolo), o lăsăm cum e.
  const armed = new WeakSet();
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        const el = en.target;
        if (!en.isIntersecting) {
          if (!armed.has(el)) el.dataset.prSeen = "1"; // a fost în afara ecranului
          return;
        }
        if (!el.dataset.prSeen) {
          io.unobserve(el); // vizibilă din prima: fără animație
          return;
        }
        if (!armed.has(el)) {
          armed.add(el);
          el.style.minWidth = `${Math.ceil(el.getBoundingClientRect().width)}px`;
          el.textContent = "0";
        }
        if (en.intersectionRatio >= 0.8) {
          io.unobserve(el);
          run(el);
        }
      });
    },
    { threshold: [0, 0.8] }
  );
  els.forEach((el) => io.observe(el));
}

/* =====================================================================
   Calculatorul de preț
   ===================================================================== */
function initCalculator() {
  const form = doc.querySelector("[data-pr-form]");
  const api = { set() {}, toggleExtra() {}, state: null };
  if (!form) return api;

  const pages = form.querySelector("[data-pr-pages]");
  const pagesOut = form.querySelector("[data-pr-pages-out]");
  const scaleSpans = [...doc.querySelectorAll(".pr-range-scale span")];
  const onlyPres = [...form.querySelectorAll('[data-pr-only="prezentare"]')];
  const extraNum = form.querySelector("[data-pr-extra-num]");
  const planEl = doc.querySelector("[data-pr-plan]");
  const totalEl = doc.querySelector("[data-pr-total]");
  const monthlyEl = doc.querySelector("[data-pr-monthly]");
  const gauge = doc.querySelector("[data-pr-gauge]");
  const breakdown = doc.querySelector("[data-pr-breakdown]");
  const live = doc.querySelector("[data-pr-live]");
  const pathEl = doc.querySelector("[data-pr-path]");
  const copyBtn = doc.querySelector("[data-pr-copy]");
  const sendLink = doc.querySelector("[data-pr-send]");
  const dock = doc.querySelector("[data-pr-dock]");
  const dockTotal = doc.querySelector("[data-pr-dock-total]");
  const calcSection = doc.getElementById("calculator");
  const addBtns = [...doc.querySelectorAll("[data-pr-add]")];

  let shown = { min: 300, max: 700 }; // ce e afișat acum (pentru animația cifrelor)
  let tween = 0;
  let liveTimer = 0;
  let touched = false;
  let calcInView = false;
  let summary = "";

  function read() {
    const data = new FormData(form);
    return {
      tip: data.get("tip") || "prezentare",
      pagini: Number(data.get("pagini") || 5),
      stil: data.get("stil") || "premium",
      extras: data.getAll("extra"),
    };
  }

  function animateTotal(r) {
    const from = { ...shown };
    const to = { min: r.min, max: r.max === null ? r.min : r.max };
    const draw = (a, b) => {
      totalEl.textContent = fmtRange({ min: a, max: r.max === null ? null : b, plus: r.plus });
    };
    cancelAnimationFrame(tween);
    if (staticFx) {
      draw(to.min, to.max);
      shown = to;
      return;
    }
    const start = performance.now();
    const DUR = 650;
    const step = (now) => {
      const t = Math.min(1, (now - start) / DUR);
      const e = 1 - Math.pow(1 - t, 3);
      draw(from.min + (to.min - from.min) * e, from.max + (to.max - from.max) * e);
      shown = { min: from.min + (to.min - from.min) * e, max: from.max + (to.max - from.max) * e };
      if (t < 1) tween = requestAnimationFrame(step);
      else shown = to;
    };
    tween = requestAnimationFrame(step);
    totalEl.classList.remove("is-bump");
    void totalEl.offsetWidth;
    totalEl.classList.add("is-bump");
  }

  function update(opts = {}) {
    const s = read();
    const r = compute(s);
    api.state = s;

    // întrebările despre pagini și stil apar doar la site de prezentare
    onlyPres.forEach((f) => (f.hidden = s.tip !== "prezentare"));
    if (extraNum) extraNum.textContent = s.tip === "prezentare" ? "4" : "2";

    // slider
    if (pages) {
      const p = (s.pagini - pages.min) / (pages.max - pages.min);
      pages.style.setProperty("--fill", `${(p * 100).toFixed(1)}%`);
      const label = `${s.pagini}${s.pagini >= Number(pages.max) ? "+" : ""} ${s.pagini === 1 ? "pagină" : "pagini"}`;
      if (pagesOut) pagesOut.textContent = label;
      pages.setAttribute("aria-valuetext", label);
      scaleSpans.forEach((sp, i) => sp.classList.toggle("is-on", i === (s.pagini <= 3 ? 0 : s.pagini <= 7 ? 1 : 2)));
    }

    planEl.textContent = r.plan.name;
    if (opts.instant) {
      totalEl.textContent = fmtRange(r);
      shown = { min: r.min, max: r.max === null ? r.min : r.max };
    } else {
      animateTotal(r);
    }

    if (monthlyEl) {
      monthlyEl.hidden = !r.monthly;
      monthlyEl.textContent = `+ ${euro(r.monthly)} / lună mentenanță`;
    }

    if (gauge) {
      const l = clamp(r.min / SCALE_MAX, 0, 1);
      const rr = r.max === null ? clamp(l + 0.12, 0, 1) : clamp(r.max / SCALE_MAX, 0, 1);
      gauge.style.setProperty("--l", l.toFixed(3));
      gauge.style.setProperty("--r", rr.toFixed(3));
      gauge.classList.toggle("is-open", r.max === null);
    }

    if (breakdown) {
      breakdown.innerHTML = "";
      r.lines.forEach((ln) => {
        const li = doc.createElement("li");
        const a = doc.createElement("span");
        const b = doc.createElement("span");
        a.textContent = ln.label;
        b.textContent = ln.value;
        li.append(a, b);
        breakdown.appendChild(li);
      });
    }

    if (pathEl) pathEl.textContent = `/estimare/${r.plan.slug}`;

    // sincronizăm butoanele de la serviciile extra
    addBtns.forEach((btn) => {
      const k = btn.dataset.prAdd;
      const on = k === "redesign" ? s.tip === "redesign" : s.extras.includes(k);
      btn.setAttribute("aria-pressed", String(on));
      const lab = btn.querySelector("[data-pr-add-label]");
      if (lab) lab.textContent = on ? "Adăugat în calculator" : "Adaugă în calculator";
      const card = btn.closest(".pr-extra");
      if (card) card.classList.toggle("is-added", on);
    });

    const total = fmtRange(r);
    summary =
      `Estimare Elevate Web: ${r.lines.map((l) => `${l.label} (${l.value})`).join("; ")}. ` +
      `Total orientativ: ${total}${r.monthly ? ` + ${euro(r.monthly)} / lună mentenanță` : ""}.`;

    // mesajul gata scris pentru Telegram
    if (sendLink) {
      const msg = [
        "Salut! Am făcut o estimare în calculatorul de pe site:",
        ...r.lines.map((l) => `• ${l.label.replace(/^\+\s*/, "")} (${l.value})`),
        `Total orientativ: ${total}${r.monthly ? `, plus ${euro(r.monthly)} / lună mentenanță` : ""}`,
        "Aș vrea o ofertă exactă.",
      ].join("\n");
      sendLink.href = TELEGRAM_LINK + encodeURIComponent(plain(msg));
    }

    if (dockTotal) dockTotal.textContent = total;

    // anunț pentru cititoarele de ecran, o singură dată după ce utilizatorul se oprește
    clearTimeout(liveTimer);
    if (!opts.silent && live) {
      liveTimer = setTimeout(() => {
        live.textContent = `${r.plan.name}: ${total}${r.monthly ? `, plus ${euro(r.monthly)} pe lună mentenanță` : ""}.`;
      }, 500);
    }

    if (!opts.silent) {
      touched = true;
      updateDock();
    }
  }

  function updateDock() {
    if (!dock || !touched) return;
    dock.hidden = false;
    dock.classList.toggle("is-away", calcInView);
    dock.setAttribute("aria-hidden", String(calcInView));
    dock.tabIndex = calcInView ? -1 : 0;
  }

  if (calcSection && "IntersectionObserver" in window) {
    new IntersectionObserver(
      ([e]) => {
        calcInView = e.isIntersecting;
        updateDock();
      },
      { threshold: 0.25 }
    ).observe(calcSection);
  }

  form.addEventListener("input", () => update());
  form.addEventListener("change", () => update());
  form.addEventListener("submit", (e) => e.preventDefault());

  // „Copiază estimarea”
  if (copyBtn) {
    const label = copyBtn.textContent;
    let t = 0;
    const done = (ok) => {
      copyBtn.textContent = ok ? "Copiat ✓" : "Nu s-a putut copia";
      clearTimeout(t);
      t = setTimeout(() => (copyBtn.textContent = label), 2200);
    };
    copyBtn.addEventListener("click", () => {
      const fallback = () => {
        const ta = doc.createElement("textarea");
        ta.value = summary;
        ta.setAttribute("readonly", "");
        ta.style.cssText = "position:fixed;top:0;left:0;opacity:0;";
        doc.body.appendChild(ta);
        ta.select();
        let ok = false;
        try {
          ok = doc.execCommand("copy");
        } catch (_) {
          ok = false;
        }
        ta.remove();
        done(ok);
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(summary).then(() => done(true), fallback);
      } else {
        fallback();
      }
    });
  }

  function setRadio(name, value) {
    const el = form.querySelector(`input[name="${name}"][value="${value}"]`);
    if (el) el.checked = true;
  }

  api.set = (preset) => {
    if (preset.tip) setRadio("tip", preset.tip);
    if (preset.stil) setRadio("stil", preset.stil);
    if (preset.pagini && pages) pages.value = String(preset.pagini);
    update();
  };

  api.toggleExtra = (k) => {
    if (k === "redesign") {
      const on = read().tip === "redesign";
      setRadio("tip", on ? "prezentare" : "redesign");
    } else {
      const box = form.querySelector(`input[data-pr-extra="${k}"]`);
      if (box) box.checked = !box.checked;
    }
    update();
  };

  update({ instant: true, silent: true });
  return api;
}

/* =====================================================================
   Butoane care completează calculatorul
   ===================================================================== */
function initPresets() {
  const section = doc.getElementById("calculator");
  const PRESETS = {
    start: { tip: "prezentare", pagini: 3, stil: "simplu" },
    premium: { tip: "prezentare", pagini: 5, stil: "premium" },
    business: { tip: "magazin" },
  };

  doc.querySelectorAll("[data-pr-preset]").forEach((btn) =>
    btn.addEventListener("click", () => {
      calc.set(PRESETS[btn.dataset.prPreset] || {});
      if (section) section.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      const first = section && section.querySelector('input[name="tip"]:checked');
      if (first) first.focus({ preventScroll: true });
    })
  );

  doc.querySelectorAll("[data-pr-add]").forEach((btn) =>
    btn.addEventListener("click", () => calc.toggleExtra(btn.dataset.prAdd))
  );
}
