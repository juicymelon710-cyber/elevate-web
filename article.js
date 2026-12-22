/* =====================================================================
   Elevate Web — pagini de citit (articol de blog, Confidențialitate, Termeni)
   - bara de progres a citirii
   - cuprins care urmărește secțiunea curentă
   - timp estimat de citire
   - lista de verificare din articol
   - la tipărire: cuprinsul și toate răspunsurile apar deschise
   - animațiile din hero stau pe loc când hero-ul nu e pe ecran
   ===================================================================== */

const doc = document;
const body = doc.querySelector("[data-ar-body]");

initHeroPause();
initReadTime();
initProgress();
initToc();
initChecklist();
initPrint();

/* documentul care plutește, podiumul și titlul auriu: pe loc în afara ecranului (vezi CSS .is-offscreen) */
function initHeroPause() {
  const hero = doc.querySelector(".ar-hero");
  if (!hero || !("IntersectionObserver" in window)) return;
  new IntersectionObserver(([entry]) => {
    hero.classList.toggle("is-offscreen", !entry.isIntersecting);
  }).observe(hero);
}

function initReadTime() {
  const out = doc.querySelector("[data-ar-read]");
  if (!out || !body) return;
  const words = body.textContent.trim().split(/\s+/).length;
  out.textContent = `${Math.max(1, Math.round(words / 200))} min de citit`;
}

function initProgress() {
  const bar = doc.querySelector("[data-ar-progress]");
  const fill = doc.querySelector("[data-ar-toc-fill]");
  if (!body || (!bar && !fill)) return;

  let raf = 0;
  const update = () => {
    raf = 0;
    const r = body.getBoundingClientRect();
    const vh = window.innerHeight;
    const total = r.height - vh * 0.6;
    const p = total > 0 ? Math.min(1, Math.max(0, (vh * 0.4 - r.top) / total)) : 1;
    if (bar) bar.style.setProperty("--p", p.toFixed(4));
    if (fill) fill.style.setProperty("--p", p.toFixed(4));
  };
  window.addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
  window.addEventListener("resize", update);
  update();
}

function initToc() {
  const toc = doc.querySelector("[data-ar-toc]");
  if (!toc) return;
  const links = [...toc.querySelectorAll("a[href^='#']")];
  const sections = links.map((a) => doc.getElementById(a.getAttribute("href").slice(1))).filter(Boolean);
  if (!sections.length) return;

  // pe ecrane mari cuprinsul e mereu deschis; pe mobil se deschide la cerere
  const mq = window.matchMedia("(min-width: 1001px)");
  const summary = toc.querySelector("summary");
  const syncOpen = () => {
    if (mq.matches) {
      toc.setAttribute("open", "");
      summary.setAttribute("tabindex", "-1"); // pe desktop e doar o etichetă
    } else {
      summary.removeAttribute("tabindex");
    }
  };
  syncOpen();
  mq.addEventListener ? mq.addEventListener("change", syncOpen) : mq.addListener(syncOpen);
  summary.addEventListener("click", (e) => { if (mq.matches) e.preventDefault(); });

  const setCurrent = (id) => {
    links.forEach((a) => {
      const on = a.getAttribute("href") === `#${id}`;
      if (on) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
    sections.forEach((s) => s.classList.toggle("is-current", s.id === id));
  };

  let raf = 0;
  const update = () => {
    raf = 0;
    const line = window.innerHeight * 0.35;
    let cur = sections[0].id;
    for (const s of sections) {
      if (s.getBoundingClientRect().top <= line) cur = s.id;
    }
    // la finalul paginii, ultima secțiune devine curentă
    if (window.innerHeight + window.scrollY >= doc.documentElement.scrollHeight - 4) cur = sections[sections.length - 1].id;
    setCurrent(cur);
  };
  window.addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
  update();

  // pe mobil, după alegerea unei secțiuni, cuprinsul se închide
  links.forEach((a) => a.addEventListener("click", () => { if (!mq.matches) toc.removeAttribute("open"); }));
}

function initChecklist() {
  const box = doc.querySelector("[data-ar-checklist]");
  if (!box) return;
  const btns = [...box.querySelectorAll("[data-ar-check]")];
  const count = doc.querySelector("[data-ar-check-count]");
  const ring = doc.querySelector("[data-ar-ring]");
  const ringText = ring && ring.querySelector("b");
  const note = doc.querySelector("[data-ar-check-note]");

  const update = () => {
    const done = btns.filter((b) => b.getAttribute("aria-pressed") === "true").length;
    if (count) count.textContent = `${done}/${btns.length}`;
    if (ring) ring.style.setProperty("--p", String(done / btns.length));
    if (ringText) ringText.textContent = `${Math.round((done / btns.length) * 100)}%`;
    if (note) {
      note.textContent =
        done === btns.length
          ? "Perfect: ai toate criteriile. Următorul pas e o discuție despre proiect."
          : "Bifează ce ai verificat deja la compania pe care o iei în calcul.";
    }
  };

  btns.forEach((b) => {
    b.addEventListener("click", () => {
      const on = b.getAttribute("aria-pressed") !== "true";
      b.setAttribute("aria-pressed", String(on));
      const label = b.querySelector("span");
      if (label) label.textContent = on ? "Verificat" : "Am verificat";
      const card = b.closest(".ar-check");
      if (card) card.classList.toggle("is-done", on);
      update();
    });
  });
  update();
}

/* pe hârtie nu se poate deschide nimic: deschidem tot, apoi revine cum era */
function initPrint() {
  const items = [...doc.querySelectorAll("[data-ar-toc], .ar-faq details")];
  if (!items.length) return;
  let opened = [];
  window.addEventListener("beforeprint", () => {
    opened = items.filter((d) => !d.open);
    opened.forEach((d) => (d.open = true));
  });
  window.addEventListener("afterprint", () => {
    opened.forEach((d) => (d.open = false));
    opened = [];
  });
}
