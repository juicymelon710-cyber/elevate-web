/* =====================================================================
   Elevate Web — pagina Unelte
   - roata uneltelor din hero (se rotește singură, click = deschide unealta)
   - tab-uri accesibile + link-uri #unealta (compatibile cu cele vechi)
   - 6 unelte care se actualizează pe loc
   - butonul fiecărei unelte deschide Telegram cu rezultatul deja scris
   Dezactivare efecte: ?fx=off în URL.
   ===================================================================== */

import { computeEstimate, fmtRange, euro, PLANS } from "/pricing/estimate.js?v=1";

const doc = document;
const mq = (q) => window.matchMedia(q).matches;
const reduceMotion = mq("(prefers-reduced-motion: reduce)");
const fxOff = new URLSearchParams(location.search).get("fx") === "off";
const staticFx = reduceMotion || fxOff;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const fmtNum = (n) => Math.round(n).toLocaleString("ro-RO");

/* mesajul gata scris pentru Telegram (rândurile goale se sar) */
const TELEGRAM_LINK = "https://t.me/layraaao?text=";
const sendLink = (key) => doc.querySelector(`[data-tl-send="${key}"]`);
function setTelegram(link, lines) {
  if (!link) return;
  const text = lines.filter(Boolean).join("\n").replace(/\u2011/g, "-");
  link.href = TELEGRAM_LINK + encodeURIComponent(text);
}
/* textul opțiunii alese dintr-un <select> */
const optionText = (form, name) => {
  const sel = form.querySelector(`select[name="${name}"]`);
  return sel && sel.selectedIndex >= 0 ? sel.options[sel.selectedIndex].text.trim() : "";
};

const TOOLS = [
  { id: "estimator", name: "Estimator de preț", desc: "Află în câteva secunde cât ar costa site-ul tău." },
  { id: "roi", name: "Calculator ROI", desc: "Vezi cât ar putea aduce un site mai bun." },
  { id: "planner", name: "Planner de site", desc: "Primește paginile și funcționalitățile potrivite." },
  { id: "audit", name: "Preview scor", desc: "Un exemplu de audit, în patru criterii." },
  { id: "before-after", name: "Înainte / După", desc: "Compară un site învechit cu unul premium." },
  { id: "roadmap", name: "Foaie de parcurs", desc: "Pașii următori pentru prezența ta online." },
];

/* anunț scurt pentru cititoarele de ecran (o dată, după ce utilizatorul se oprește) */
const liveEl = doc.querySelector("[data-tl-live]");
let liveTimer = 0;
function announce(text) {
  if (!liveEl) return;
  clearTimeout(liveTimer);
  liveTimer = setTimeout(() => (liveEl.textContent = text), 600);
}

/* animă numere de la valorile vechi la cele noi */
function tween(from, to, dur, draw) {
  if (staticFx) {
    draw(to);
    return 0;
  }
  const start = performance.now();
  let raf = 0;
  const step = (now) => {
    const t = Math.min(1, (now - start) / dur);
    const e = 1 - Math.pow(1 - t, 3);
    draw(to.map((v, i) => from[i] + (v - from[i]) * e));
    if (t < 1) raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  return () => cancelAnimationFrame(raf);
}

const wheel = initWheel();
const tabs = initTabs();
initEstimator();
initROI();
initPlanner();
initAudit();
initCompare();
initRoadmap();

/* =====================================================================
   Hero: roata uneltelor
   ===================================================================== */
function initWheel() {
  const stage = doc.querySelector("[data-tl-stage]");
  const api = { setActive() {} };
  if (!stage) return api;
  const nodes = [...stage.querySelectorAll("[data-tl-jump]")];
  const beam = stage.querySelector("[data-tl-beam]");
  const core = stage.querySelector(".tl-core");
  const coreNum = stage.querySelector("[data-tl-core-num]");
  const coreName = stage.querySelector("[data-tl-core-name]");
  const coreDesc = stage.querySelector("[data-tl-core-desc]");
  const pauseBtn = stage.querySelector("[data-tl-pause]");
  const pauseLabel = stage.querySelector("[data-tl-pause-label]");

  let active = 0;
  let beamDeg = -90;

  function setActive(i) {
    i = (i + TOOLS.length) % TOOLS.length;
    if (i === active) return;
    const target = -90 + 60 * i;
    const cur = ((beamDeg % 360) + 360) % 360;
    const delta = ((((target - cur) % 360) + 540) % 360) - 180; // drumul cel mai scurt
    beamDeg += delta;
    active = i;
    nodes.forEach((n, k) => n.classList.toggle("is-active", k === i));
    if (beam) beam.style.setProperty("--a", `${beamDeg}deg`);
    if (coreNum) coreNum.textContent = String(i + 1).padStart(2, "0");
    if (coreName) coreName.textContent = TOOLS[i].name;
    if (coreDesc) coreDesc.textContent = TOOLS[i].desc;
    if (core && !staticFx) {
      core.classList.remove("is-swap");
      void core.offsetWidth;
      core.classList.add("is-swap");
    }
  }
  api.setActive = setActive;

  nodes.forEach((n, k) => {
    n.addEventListener("pointerenter", () => setActive(k));
    n.addEventListener("focus", () => setActive(k));
    n.addEventListener("click", (e) => {
      e.preventDefault();
      tabs.select(k, { scroll: true, focus: true, updateHash: true });
    });
  });

  if (staticFx) {
    stage.classList.add("is-static");
    return api;
  }

  // se rotește singură cât timp e pe ecran și nu e oprită
  let visible = true, pageVisible = !doc.hidden, paused = false, hovering = false, timer = 0;
  const setRunning = () => {
    const should = visible && pageVisible && !paused && !hovering;
    if (should && !timer) timer = setInterval(() => setActive(active + 1), 3200);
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
  const wheelEl = stage.querySelector(".tl-wheel");
  if (wheelEl) {
    wheelEl.addEventListener("pointerenter", () => {
      hovering = true;
      setRunning();
    });
    wheelEl.addEventListener("pointerleave", () => {
      hovering = false;
      setRunning();
    });
    wheelEl.addEventListener("focusin", () => {
      hovering = true;
      setRunning();
    });
    wheelEl.addEventListener("focusout", () => {
      hovering = false;
      setRunning();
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
  setRunning();
  return api;
}

/* =====================================================================
   Tab-uri
   ===================================================================== */
function initTabs() {
  const list = doc.querySelector("[data-tl-tabs]");
  if (!list) return { select() {} };
  const tabEls = [...list.querySelectorAll("[data-tl-tab]")];
  const panels = [...doc.querySelectorAll("[data-tl-panel]")];
  const pathEl = doc.querySelector("[data-tl-path]");
  const section = doc.getElementById("unelte");
  let current = 0;

  function select(i, opts = {}) {
    i = (i + tabEls.length) % tabEls.length;
    if (i !== current) {
      tabEls.forEach((t, k) => {
        t.setAttribute("aria-selected", String(k === i));
        t.tabIndex = k === i ? 0 : -1;
      });
      panels.forEach((p, k) => {
        p.hidden = k !== i;
        p.classList.toggle("is-entering", k === i);
      });
      if (pathEl) pathEl.textContent = panels[i].dataset.path || "";
      current = i;
    }
    wheel.setActive(i);
    if (opts.updateHash) history.replaceState(null, "", "#" + TOOLS[i].id);
    if (opts.scroll && section) section.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    if (opts.focus) tabEls[i].focus({ preventScroll: !!opts.scroll });
  }

  tabEls.forEach((t, k) => t.addEventListener("click", () => select(k, { updateHash: true })));
  list.addEventListener("keydown", (e) => {
    const map = {
      ArrowRight: current + 1, ArrowDown: current + 1,
      ArrowLeft: current - 1, ArrowUp: current - 1,
      Home: 0, End: tabEls.length - 1,
    };
    if (!(e.key in map)) return;
    e.preventDefault();
    select(map[e.key], { focus: true, updateHash: true });
  });

  // deschidere directă: /solutions/#roi sau /solutions/?tool=roi (ca link-urile vechi)
  const wanted = location.hash.replace("#", "") || new URLSearchParams(location.search).get("tool");
  const fromUrl = TOOLS.findIndex((t) => t.id === wanted);
  if (fromUrl > 0) select(fromUrl);
  if (fromUrl >= 0 && location.hash) {
    const align = () => {
      // browserul pune focus pe panoul din #hash: îl scoatem (fără contur) și aliniem secțiunea
      if (doc.activeElement && doc.activeElement.matches(".tl-panel")) doc.activeElement.blur();
      if (section) section.scrollIntoView({ block: "start" });
    };
    if (doc.readyState === "complete") requestAnimationFrame(align);
    else window.addEventListener("load", () => requestAnimationFrame(align), { once: true });
  }

  // link #unealtă deschis cu pagina deja încărcată
  window.addEventListener("hashchange", () => {
    const i = TOOLS.findIndex((t) => "#" + t.id === location.hash);
    if (i >= 0) select(i, { scroll: true });
  });

  return { select };
}

/* =====================================================================
   1. Estimator (aceleași prețuri ca pagina Prețuri)
   ===================================================================== */
function initEstimator() {
  const form = doc.querySelector("[data-tl-est-form]");
  if (!form) return;
  const pages = form.querySelector("[data-tl-pages]");
  const pagesOut = form.querySelector("[data-tl-pages-out]");
  const onlyPres = [...form.querySelectorAll('[data-tl-only="prezentare"]')];
  const extraNum = form.querySelector("[data-tl-extra-num]");
  const planEl = doc.querySelector("[data-tl-est-plan]");
  const totalEl = doc.querySelector("[data-tl-est-total]");
  const monthlyEl = doc.querySelector("[data-tl-est-monthly]");
  const daysEl = doc.querySelector("[data-tl-est-days]");
  const linesEl = doc.querySelector("[data-tl-est-lines]");
  const link = sendLink("estimator");
  let shown = [300, 700];
  let stop = 0;

  function update(first) {
    const d = new FormData(form);
    const s = {
      tip: d.get("tip") || "prezentare",
      pagini: Number(d.get("pagini") || 5),
      stil: d.get("stil") || "premium",
      extras: d.getAll("extra"),
    };
    const r = computeEstimate(s);

    onlyPres.forEach((f) => (f.hidden = s.tip !== "prezentare"));
    if (extraNum) extraNum.textContent = s.tip === "prezentare" ? "4" : "2";
    if (pages) {
      pages.style.setProperty("--fill", `${(((s.pagini - pages.min) / (pages.max - pages.min)) * 100).toFixed(1)}%`);
      const label = `${s.pagini}${s.pagini >= Number(pages.max) ? "+" : ""} ${s.pagini === 1 ? "pagină" : "pagini"}`;
      if (pagesOut) pagesOut.textContent = label;
      pages.setAttribute("aria-valuetext", label);
    }

    planEl.textContent = r.plan.name;
    const to = [r.min, r.max === null ? r.min : r.max];
    if (stop) stop();
    if (first) totalEl.textContent = fmtRange(r);
    else {
      const from = shown;
      stop = tween(from, to, 600, ([a, b]) => {
        shown = [a, b];
        totalEl.textContent = fmtRange({ min: a, max: r.max === null ? null : b, plus: r.plus });
      });
    }
    shown = first ? to : shown;

    monthlyEl.hidden = !r.monthly;
    monthlyEl.textContent = `+ ${euro(r.monthly)} / lună mentenanță`;
    daysEl.textContent = r.plan.days || "după o scurtă analiză";

    linesEl.innerHTML = "";
    r.lines.forEach((ln) => {
      const li = doc.createElement("li");
      const a = doc.createElement("span");
      const b = doc.createElement("span");
      a.textContent = ln.label;
      b.textContent = ln.value;
      li.append(a, b);
      linesEl.appendChild(li);
    });

    setTelegram(link, [
      "Salut! Am făcut o estimare cu Estimatorul de preț de pe site:",
      ...r.lines.map((l) => `• ${l.label.replace(/^\+\s*/, "")} (${l.value})`),
      `Total orientativ: ${fmtRange(r)}${r.monthly ? `, plus ${euro(r.monthly)} / lună mentenanță` : ""}`,
      r.plan.days ? `Termen orientativ: ${r.plan.days}` : "",
      "Aș vrea să începem acest proiect.",
    ]);

    if (!first) announce(`${r.plan.name}: ${fmtRange(r)}${r.monthly ? `, plus ${euro(r.monthly)} pe lună` : ""}.`);
  }

  form.addEventListener("input", () => update(false));
  form.addEventListener("change", () => update(false));
  form.addEventListener("submit", (e) => e.preventDefault());
  update(true);
}

/* =====================================================================
   2. Calculator ROI
   ===================================================================== */
function initROI() {
  const form = doc.querySelector("[data-tl-roi-form]");
  if (!form) return;
  const keys = ["visitors", "value", "now", "new"];
  const range = Object.fromEntries(keys.map((k) => [k, form.querySelector(`[data-tl-roi="${k}"]`)]));
  const num = Object.fromEntries(keys.map((k) => [k, form.querySelector(`[data-tl-roi-num="${k}"]`)]));
  const out = {
    year: doc.querySelector("[data-tl-roi-year]"),
    month: doc.querySelector("[data-tl-roi-month]"),
    extra: doc.querySelector("[data-tl-roi-extra]"),
    now: doc.querySelector("[data-tl-roi-now]"),
    new: doc.querySelector("[data-tl-roi-new]"),
    barNow: doc.querySelector("[data-tl-roi-bar-now]"),
    barNew: doc.querySelector("[data-tl-roi-bar-new]"),
    msg: doc.querySelector("[data-tl-roi-msg]"),
  };
  const MSG_OK = out.msg ? out.msg.textContent : "";
  const link = sendLink("roi");
  const rate = (n) => n.toLocaleString("ro-RO", { maximumFractionDigits: 2 });
  let shown = [0, 0];
  let stop = 0;

  const fill = (r) => r.style.setProperty("--fill", `${(((Number(r.value) - r.min) / (r.max - r.min)) * 100).toFixed(1)}%`);
  const clients = (n) => (n > 0 && n < 10 ? n.toLocaleString("ro-RO", { maximumFractionDigits: 1 }) : fmtNum(n));

  function update(first) {
    const v = keys.map((k) => Math.max(0, Number(String(num[k].value).replace(",", ".")) || 0));
    const [visitors, value, rNow, rNew] = v;
    const cNow = (visitors * rNow) / 100;
    const cNew = (visitors * rNew) / 100;
    const extra = Math.max(0, cNew - cNow);
    const month = extra * value;
    const year = month * 12;

    if (stop) stop();
    const draw = ([y, m]) => {
      shown = [y, m];
      out.year.textContent = `€${fmtNum(y)} / an`;
      out.month.textContent = `€${fmtNum(m)}`;
    };
    if (first) draw([year, month]);
    else stop = tween(shown, [year, month], 650, draw);

    out.extra.textContent = clients(extra);
    out.now.textContent = clients(cNow);
    out.new.textContent = clients(cNew);
    const max = Math.max(cNow, cNew, 0.0001);
    out.barNow.style.setProperty("--w", (cNow / max).toFixed(3));
    out.barNew.style.setProperty("--w", (cNew / max).toFixed(3));

    const warn = rNew <= rNow;
    out.msg.classList.toggle("is-warn", warn);
    out.msg.textContent = warn
      ? "Alege pentru site-ul nou o rată de conversie mai mare decât cea de acum, ca să vezi creșterea."
      : MSG_OK;

    setTelegram(link, [
      "Salut! Am folosit Calculatorul ROI de pe site:",
      `• Vizitatori pe lună: ${fmtNum(visitors)}`,
      `• Valoarea medie a unui client: €${fmtNum(value)}`,
      `• Rata de conversie: ${rate(rNow)}% acum, ${rate(rNew)}% cu site nou`,
      warn ? "" : `Venit suplimentar estimat: €${fmtNum(year)} / an (€${fmtNum(month)} / lună)`,
      "Aș vrea să-mi îmbunătățesc site-ul.",
    ]);

    if (!first) announce(warn ? out.msg.textContent : `Venit suplimentar estimat: ${fmtNum(year)} euro pe an, ${fmtNum(month)} euro pe lună.`);
  }

  keys.forEach((k) => {
    range[k].addEventListener("input", () => {
      num[k].value = range[k].value;
      fill(range[k]);
      update(false);
    });
    num[k].addEventListener("input", () => {
      const n = Number(String(num[k].value).replace(",", "."));
      if (!Number.isNaN(n)) {
        range[k].value = String(clamp(n, Number(range[k].min), Number(range[k].max)));
        fill(range[k]);
      }
      update(false);
    });
    fill(range[k]);
  });
  form.addEventListener("submit", (e) => e.preventDefault());
  update(true);
}

/* =====================================================================
   3. Planner de site
   ===================================================================== */
function initPlanner() {
  const form = doc.querySelector("[data-tl-plan-form]");
  if (!form) return;
  const titleEl = doc.querySelector("[data-tl-plan-title]");
  const pkgEl = doc.querySelector("[data-tl-plan-package]");
  const daysEl = doc.querySelector("[data-tl-plan-days]");
  const treeEl = doc.querySelector("[data-tl-plan-tree]");
  const featEl = doc.querySelector("[data-tl-plan-features]");
  const link = sendLink("planner");
  let last = null; // pachetul și paginile calculate ultima dată

  function syncLink() {
    if (!last) return;
    const name = String(new FormData(form).get("nume") || "").trim();
    setTelegram(link, [
      "Salut! Am făcut un plan cu Planner-ul de site:",
      name ? `• Afacere: ${name}` : "",
      `• Tip: ${optionText(form, "tip")}`,
      `• Obiectiv: ${optionText(form, "obiectiv")}`,
      `• Buget: ${optionText(form, "buget")}`,
      `Pachet recomandat: ${last.plan.name} (${last.plan.days})`,
      `Pagini sugerate: ${last.pages.join(", ")}`,
      "Aș vrea să începem acest proiect.",
    ]);
  }

  const PAGES = {
    restaurant: ["Acasă", "Meniu", "Galerie", "Rezervări", "Contact"],
    beauty: ["Acasă", "Servicii", "Prețuri", "Portofoliu", "Rezervări", "Contact"],
    medical: ["Acasă", "Medici", "Servicii", "Programări", "Întrebări frecvente", "Contact"],
    store: ["Acasă", "Magazin", "Pagini de produs", "Coș", "Finalizare comandă", "Contact"],
    realestate: ["Acasă", "Proprietăți", "Detalii proprietate", "Despre", "Contact"],
    construction: ["Acasă", "Proiecte", "Servicii", "Proces", "Contact"],
    personal: ["Acasă", "Despre", "Portofoliu", "Media", "Contact"],
    other: ["Acasă", "Despre", "Servicii", "Contact"],
  };
  const TYPE_FEATURES = {
    restaurant: ["Rezervare online", "Secțiune meniu", "Hartă cu locația"],
    beauty: ["Formular de rezervare", "Galerie", "Integrare Instagram"],
    medical: ["Formular de programare", "Secțiune de încredere", "Întrebări frecvente"],
    store: ["Plăți online", "Catalog de produse", "Gestionare comenzi"],
    realestate: ["Listări de proprietăți", "Formular pentru cereri", "Filtre de căutare"],
    construction: ["Galerie de proiecte", "Secțiune înainte / după", "Formular pentru cereri"],
    personal: ["Branding personal", "Prezentare portofoliu", "Linkuri social media"],
    other: [],
  };
  const GOAL_FEATURES = {
    sell: ["Layout orientat spre vânzări"],
    booking: ["Strategie de rezervări"],
    premium: ["Identitate vizuală de lux"],
  };

  function update(first) {
    const d = new FormData(form);
    const name = String(d.get("nume") || "").trim();
    const type = d.get("tip") || "other";
    const goal = d.get("obiectiv") || "clients";
    const budget = d.get("buget") || "medium";

    const planKey = type === "store" || budget === "premium" ? "business" : budget === "small" ? "start" : "premium";
    const plan = PLANS[planKey];
    const features = ["Design responsive", "Formular de contact", "Structură SEO", "Încărcare rapidă"]
      .concat(TYPE_FEATURES[type] || [], GOAL_FEATURES[goal] || [])
      .concat(budget === "premium" ? ["UI/UX avansat", "Optimizare SEO", "Configurare Analytics"] : []);
    const uniq = [...new Set(features)];
    const pages = PAGES[type] || PAGES.other;

    titleEl.textContent = `Planul de site pentru ${name || "afacerea ta"}`;
    pkgEl.textContent = plan.name;
    daysEl.textContent = plan.days;

    treeEl.innerHTML = "";
    const root = doc.createElement("span");
    root.className = "tl-tree-root";
    root.textContent = pages[0];
    const kids = doc.createElement("ul");
    kids.className = "tl-tree-kids";
    pages.slice(1).forEach((p, k) => {
      const li = doc.createElement("li");
      li.textContent = p;
      li.style.setProperty("--k", k);
      kids.appendChild(li);
    });
    treeEl.append(root, kids);

    featEl.innerHTML = "";
    uniq.forEach((f, k) => {
      const li = doc.createElement("li");
      li.textContent = f;
      li.style.setProperty("--k", k);
      featEl.appendChild(li);
    });

    last = { plan, pages };
    syncLink();

    if (!first) announce(`Plan actualizat: ${plan.name}, ${pages.length} pagini, ${uniq.length} funcționalități.`);
  }

  // numele schimbă doar titlul (și mesajul); restul se reconstruiește la schimbarea opțiunilor
  const nameInput = form.querySelector('[name="nume"]');
  nameInput.addEventListener("input", () => {
    titleEl.textContent = `Planul de site pentru ${nameInput.value.trim() || "afacerea ta"}`;
    syncLink();
  });
  form.addEventListener("change", (e) => {
    if (e.target !== nameInput) update(false);
  });
  form.addEventListener("submit", (e) => e.preventDefault());
  update(true);
}

/* =====================================================================
   4. Preview scor (ilustrativ)
   ===================================================================== */
function initAudit() {
  const form = doc.querySelector("[data-tl-audit-form]");
  if (!form) return;
  const input = form.querySelector("input[name='url']");
  const err = doc.querySelector("[data-tl-url-err]");
  const ring = doc.querySelector("[data-tl-audit-ring]");
  const totalEl = doc.querySelector("[data-tl-audit-total]");
  const msg = doc.querySelector("[data-tl-audit-msg]");
  const KEYS = ["design", "seo", "mobile", "speed"];
  const RANGES = { design: [65, 85], seo: [55, 75], mobile: [60, 80], speed: [58, 78] };
  const valEls = Object.fromEntries(KEYS.map((k) => [k, doc.querySelector(`[data-tl-audit="${k}"]`)]));
  const barEls = Object.fromEntries(KEYS.map((k) => [k, doc.querySelector(`[data-tl-audit-bar="${k}"]`)]));
  let shown = [0, 0, 0, 0, 0];
  let stop = 0;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!input.value.trim()) {
      err.hidden = false;
      input.setAttribute("aria-invalid", "true");
      input.focus();
      return;
    }
    err.hidden = true;
    input.removeAttribute("aria-invalid");

    const vals = KEYS.map((k) => {
      const [a, b] = RANGES[k];
      return a + Math.floor(Math.random() * (b - a + 1));
    });
    const total = Math.round(vals.reduce((s, v) => s + v, 0) / vals.length);
    const to = [...vals, total];

    if (stop) stop();
    stop = tween(shown, to, 700, (cur) => {
      shown = cur;
      KEYS.forEach((k, i) => (valEls[k].textContent = Math.round(cur[i])));
      totalEl.textContent = Math.round(cur[4]);
    });
    KEYS.forEach((k, i) => barEls[k].style.setProperty("--w", (vals[i] / 100).toFixed(2)));
    ring.style.setProperty("--v", total);
    msg.textContent =
      "Acesta este un exemplu ilustrativ, nu o scanare reală a adresei introduse. Un audit real verifică designul, SEO-ul, experiența pe mobil și viteza site-ului tău.";
    announce(`Exemplu ilustrativ de scor: ${total} din 100.`);
  });

  // „Cere un audit real”: doar adresa site-ului, fără scorul ilustrativ
  const link = sendLink("audit");
  const syncLink = () => {
    const url = input.value.trim().slice(0, 200);
    setTelegram(link, [
      url ? `Salut! Aș vrea un audit real pentru site-ul meu: ${url}` : "Salut! Aș vrea un audit real pentru site-ul meu.",
    ]);
  };

  input.addEventListener("input", () => {
    if (input.value.trim() && !err.hidden) {
      err.hidden = true;
      input.removeAttribute("aria-invalid");
    }
    syncLink();
  });
  syncLink();
}

/* =====================================================================
   5. Înainte / După
   ===================================================================== */
function initCompare() {
  const box = doc.querySelector("[data-tl-compare]");
  const input = doc.querySelector("[data-tl-compare-input]");
  if (!box || !input) return;
  const set = () => {
    box.style.setProperty("--pos", `${input.value}%`);
    input.setAttribute("aria-valuetext", `${input.value}% înainte, ${100 - input.value}% după`);
  };
  input.addEventListener("input", set);
  set();
}

/* =====================================================================
   6. Foaie de parcurs
   ===================================================================== */
function initRoadmap() {
  const form = doc.querySelector("[data-tl-road-form]");
  if (!form) return;
  const titleEl = doc.querySelector("[data-tl-road-title]");
  const startEl = doc.querySelector("[data-tl-road-start]");
  const pkgEl = doc.querySelector("[data-tl-road-package]");
  const benefitEl = doc.querySelector("[data-tl-road-benefit]");
  const phasesEl = doc.querySelector("[data-tl-road-phases]");
  const link = sendLink("roadmap");
  let lastPkg = "";

  function syncLink() {
    if (!lastPkg) return;
    const name = String(new FormData(form).get("nume") || "").trim();
    setTelegram(link, [
      "Salut! Am făcut foaia de parcurs pe site:",
      name ? `• Afacere: ${name}` : "",
      `• Industrie: ${optionText(form, "industrie")}`,
      `• Site acum: ${optionText(form, "site")}`,
      `• Obiectiv: ${optionText(form, "obiectiv")}`,
      `Pachet recomandat: ${lastPkg}`,
      "Aș vrea să începem proiectul de creștere.",
    ]);
  }

  const START = { no: "Fără site", old: "Site învechit", yes: "Site existent" };
  const BENEFIT = {
    no: "Obiectiv: o prezență online profesională, de la zero, care să te facă ușor de găsit.",
    old: "Obiectiv: un site actual, care inspiră încredere și transformă vizitatorii în clienți.",
    yes: "Obiectiv: mai mulți clienți din traficul pe care îl ai deja.",
  };

  function update(first) {
    const d = new FormData(form);
    const name = String(d.get("nume") || "").trim();
    const industry = d.get("industrie") || "other";
    const site = d.get("site") || "no";
    const goal = d.get("obiectiv") || "clients";

    const pkg = industry === "store" ? PLANS.business.name : site === "old" ? PLANS.redesign.name : PLANS.premium.name;

    const f1 = [];
    if (site === "no") f1.push("Creează un site profesionist");
    if (site === "old") f1.push("Redesign de site");
    f1.push("Structură modernă de site");
    if (goal === "premium") f1.push("Identitate vizuală premium", "Storytelling de brand");
    if (industry === "store") f1.push("Catalog de produse");

    const f2 = ["Configurare SEO", "Configurare Google Search Console"];

    const f3 = ["Optimizare formular de contact"];
    if (goal === "sales") f3.push("Strategie de conversie", "Secțiuni de produse / oferte");
    if (industry === "store") f3.push("Experiență de finalizare comandă");

    titleEl.textContent = `Foaia de parcurs pentru ${name || "afacerea ta"}`;
    startEl.textContent = START[site];
    pkgEl.textContent = pkg;
    benefitEl.textContent = BENEFIT[site];

    phasesEl.innerHTML = "";
    [
      ["Etapa 1", "Fundația", f1],
      ["Etapa 2", "Vizibilitate", f2],
      ["Etapa 3", "Conversie", f3],
    ].forEach(([n, t, items], k) => {
      const li = doc.createElement("li");
      li.style.setProperty("--k", k * 2);
      const h = doc.createElement("h5");
      const sp = doc.createElement("span");
      sp.textContent = n;
      h.append(sp, t);
      const ul = doc.createElement("ul");
      items.forEach((it) => {
        const x = doc.createElement("li");
        x.textContent = it;
        ul.appendChild(x);
      });
      li.append(h, ul);
      phasesEl.appendChild(li);
    });

    lastPkg = pkg;
    syncLink();

    if (!first) announce(`Foaie de parcurs actualizată: ${pkg}, trei etape.`);
  }

  const nameInput = form.querySelector('[name="nume"]');
  nameInput.addEventListener("input", () => {
    titleEl.textContent = `Foaia de parcurs pentru ${nameInput.value.trim() || "afacerea ta"}`;
    syncLink();
  });
  form.addEventListener("change", (e) => {
    if (e.target !== nameInput) update(false);
  });
  form.addEventListener("submit", (e) => e.preventDefault());
  update(true);
}
