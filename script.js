window.addEventListener("load", () => {
  const loader = document.querySelector(".loader");

  if (loader) {
    setTimeout(() => {
      loader.classList.add("hidden");
    }, 1200);
  }
});

// Tween helper for animated number count-ups on the calculator tools
function tweenNumbers(pairs, duration, onUpdate) {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) {
    onUpdate(pairs.map((p) => p.to), 1);
    return;
  }

  const start = performance.now();
  function frame(now) {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    onUpdate(pairs.map((p) => p.from + (p.to - p.from) * eased), t);
    if (t < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Magnetic pull on primary gold buttons
if (window.matchMedia("(hover: hover)").matches) {
  document.querySelectorAll(".btn.gold:not(.ew-magnetic)").forEach((btn) => {
    btn.addEventListener("mousemove", (e) => {
      const rect = btn.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      btn.style.transform = `translate(${x * 0.25}px, ${y * 0.25 - 4}px)`;
    });

    btn.addEventListener("mouseleave", () => {
      btn.style.transform = "";
    });
  });
}

// Ensure nav spacer matches navbar height to avoid overlap
function setNavSpacer() {
  const navbar = document.querySelector('.navbar');
  const spacer = document.querySelector('.nav-spacer');
  if (navbar && spacer) {
    const h = navbar.getBoundingClientRect().height;
    spacer.style.height = h + 'px';
  }
}

window.addEventListener('load', setNavSpacer);
window.addEventListener('resize', setNavSpacer);

const reveals = document.querySelectorAll(".reveal");

function revealOnScroll() {
  reveals.forEach((el) => {
    const windowHeight = window.innerHeight;
    const elementTop = el.getBoundingClientRect().top;
    const revealPoint = 120;

    if (elementTop < windowHeight - revealPoint) {
      el.classList.add("active");
    }
  });
}

window.addEventListener("scroll", revealOnScroll);
revealOnScroll();

// Subtle tilt/parallax on the homepage hero preview card
const heroCard = document.querySelector(".hero-card");

if (heroCard && window.matchMedia("(hover: hover)").matches) {
  heroCard.addEventListener("mousemove", (e) => {
    const rect = heroCard.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    heroCard.style.transform = `perspective(1000px) rotateX(${y * -6}deg) rotateY(${x * 8}deg)`;
  });

  heroCard.addEventListener("mouseleave", () => {
    heroCard.style.transform = "perspective(1000px) rotateX(0) rotateY(0)";
  });
}

const hero3dScene = document.querySelector(".hero-3d-scene");
const hero3dCard = document.querySelector(".hero-3d-card");
const canTiltHero3d =
  hero3dScene &&
  hero3dCard &&
  window.matchMedia("(hover: hover)").matches &&
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (canTiltHero3d) {
  hero3dScene.addEventListener("pointermove", (e) => {
    const rect = hero3dScene.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;

    hero3dCard.style.setProperty("--rx", `${y * -4}deg`);
    hero3dCard.style.setProperty("--ry", `${x * 7}deg`);
  });

  hero3dScene.addEventListener("pointerleave", () => {
    hero3dCard.style.setProperty("--rx", "0deg");
    hero3dCard.style.setProperty("--ry", "0deg");
  });
}

window.addEventListener("scroll", () => {
  const navbar = document.querySelector(".navbar");
  if (!navbar) return;

  if (window.scrollY > 80) {
    navbar.style.background = "rgba(7,18,37,0.9)";
  } else {
    navbar.style.background = "rgba(7,18,37,0.5)";
  }
});

/* =====================================================================
   Comenzi pe Telegram (fără server)
   Butoanele de comandă sunt linkuri t.me/layraaao?text=... cu
   data-ew-send="telegram": deschid chatul cu mesajul deja scris, iar
   clientul doar apasă „Trimite”. Paginile (contact, prețuri, servicii,
   unelte) actualizează textul din link după opțiunile alese.
   Aici, la click: mesajul se copiază și în clipboard (în caz că Telegram
   nu îl preia) și apare o notificare scurtă cu pasul următor.
   data-ew-toast="off" = fără notificare (pagina afișează propriul mesaj).
   ===================================================================== */
(function () {
  const WHATSAPP_NUMBER = "37378443428";
  const TOAST_MS = 9000;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ICONS = {
    telegram:
      '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" focusable="false"><path d="M21.5 3.5 2.8 10.7c-.9.4-.9 1.6.1 1.9l4.6 1.5 1.8 5.6c.3.8 1.3 1 1.9.4l2.6-2.5 4.7 3.5c.7.5 1.7.1 1.9-.7l3.1-15.6c.2-1-.8-1.8-1.9-1.3z"/><path d="m7.5 14.1 10-7.1-7.6 8.6"/></svg>',
    whatsapp:
      '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" focusable="false"><path d="M3.5 20.5 5 16a8.5 8.5 0 1 1 3.2 3.1z"/><path d="M9 8.6c0 3.3 2.9 6.4 6.3 6.4l1.2-1.5-2-1-1 .9c-1.2-.5-2.3-1.6-2.8-2.8l.9-1-1-2z"/></svg>',
  };

  // textul mesajului stă chiar în link (parametrul text)
  function messageOf(link) {
    try {
      return new URL(link.href).searchParams.get("text") || "";
    } catch (e) {
      return "";
    }
  }

  function legacyCopy(text) {
    const active = document.activeElement;
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;";
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (e) {
      ok = false;
    }
    ta.remove();
    if (active && typeof active.focus === "function") active.focus({ preventScroll: true });
    return ok;
  }

  function copyText(text) {
    if (!text) return Promise.resolve(false);
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(
        () => true,
        () => legacyCopy(text)
      );
    }
    return Promise.resolve(legacyCopy(text));
  }

  /* ---------- notificarea (un singur element, refolosit) ---------- */
  let toast = null;
  let live = null;
  let lastLink = null;
  let timer = 0;
  let left = 0;
  let startedAt = 0;
  let hovering = false;

  // regiunea anunțată de cititoarele de ecran trebuie să existe înainte de primul mesaj
  function ensureLive() {
    if (live) return;
    live = document.createElement("p");
    live.className = "ew-sr-only";
    live.setAttribute("role", "status");
    document.body.appendChild(live);
  }

  // notificarea vizibilă se construiește abia la primul click
  function ensureToast() {
    ensureLive();
    if (toast) return;
    toast = document.createElement("div");
    toast.className = "ew-toast";
    toast.hidden = true;
    toast.innerHTML =
      '<span class="ew-toast-ico" aria-hidden="true"></span>' +
      '<div class="ew-toast-body">' +
      '<strong class="ew-toast-title"></strong>' +
      '<p class="ew-toast-text"></p>' +
      `<a class="ew-toast-alt" href="https://wa.me/${WHATSAPP_NUMBER}" target="_blank" rel="noopener noreferrer" data-ew-send="whatsapp"></a>` +
      "</div>" +
      '<button type="button" class="ew-toast-x" aria-label="Închide notificarea"><span aria-hidden="true">&times;</span></button>';
    document.body.appendChild(toast);

    toast.querySelector(".ew-toast-x").addEventListener("click", hideToast);
    toast.addEventListener("mouseenter", () => {
      hovering = true;
      pause();
    });
    toast.addEventListener("mouseleave", () => {
      hovering = false;
      resume();
    });
    toast.addEventListener("focusin", pause);
    toast.addEventListener("focusout", (e) => {
      if (!toast.contains(e.relatedTarget)) resume();
    });
    // cât timp clientul e în Telegram, notificarea așteaptă
    document.addEventListener("visibilitychange", () => (document.hidden ? pause() : resume()));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !toast.hidden) hideToast();
    });
  }

  function schedule(ms) {
    clearTimeout(timer);
    left = ms;
    startedAt = Date.now();
    timer = setTimeout(hideToast, ms);
  }

  function pause() {
    if (!toast || toast.hidden || !timer) return;
    clearTimeout(timer);
    timer = 0;
    left = Math.max(0, left - (Date.now() - startedAt));
  }

  function resume() {
    if (!toast || toast.hidden || timer || hovering || document.hidden) return;
    if (toast.contains(document.activeElement)) return;
    schedule(Math.max(left, 4000));
  }

  function showToast(channel, copied, text) {
    ensureToast();
    const tg = channel === "telegram";
    const title = tg ? "Se deschide Telegram" : "Se deschide WhatsApp";
    const body =
      "Mesajul e deja scris. Apasă „Trimite” în chat ca să ajungă la noi." +
      (copied ? " L-am copiat și în clipboard, în caz că nu apare." : "");

    toast.querySelector(".ew-toast-ico").innerHTML = ICONS[tg ? "telegram" : "whatsapp"];
    toast.querySelector(".ew-toast-title").textContent = title;
    toast.querySelector(".ew-toast-text").textContent = body;
    const alt = toast.querySelector(".ew-toast-alt");
    alt.hidden = !tg;
    if (tg) {
      alt.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
      alt.textContent = "Nu ai Telegram? Trimite pe WhatsApp";
    }

    toast.hidden = false;
    void toast.offsetWidth; // pornește tranziția de intrare
    toast.classList.add("is-on");

    live.textContent = "";
    setTimeout(() => (live.textContent = `${title}. ${body}`), 80);

    clearTimeout(timer);
    timer = 0;
    left = TOAST_MS;
    startedAt = Date.now();
    if (!document.hidden) schedule(TOAST_MS);
  }

  function hideToast() {
    if (!toast || toast.hidden) return;
    clearTimeout(timer);
    timer = 0;
    const hadFocus = toast.contains(document.activeElement);
    toast.classList.remove("is-on");
    const done = () => {
      if (!toast.classList.contains("is-on")) toast.hidden = true;
    };
    if (reduceMotion) done();
    else setTimeout(done, 320);
    if (hadFocus && lastLink && document.contains(lastLink)) lastLink.focus({ preventScroll: true });
  }

  document.addEventListener("click", (e) => {
    const link = e.target && e.target.closest ? e.target.closest("a[data-ew-send]") : null;
    if (!link || e.defaultPrevented) return; // pagina a oprit trimiterea (ex.: formular incomplet)
    const channel = link.dataset.ewSend === "whatsapp" ? "whatsapp" : "telegram";
    const text = messageOf(link);
    if (!toast || !toast.contains(link)) lastLink = link;
    copyText(text).then((copied) => {
      link.dispatchEvent(new CustomEvent("ew:sent", { bubbles: true, detail: { channel, copied, text } }));
      if (link.dataset.ewToast !== "off") showToast(channel, copied, text);
    });
  });

  if (document.querySelector("a[data-ew-send]")) ensureLive();
})();

let estMinDisplayed = 300;
let estMaxDisplayed = 600;

function calculateEstimate() {
  const businessType = document.getElementById("businessType").value;
  const pages = Number(document.getElementById("pages").value);

  const seo = document.getElementById("seo").checked;
  const logo = document.getElementById("logo").checked;
  const shop = document.getElementById("shop").checked;
  const support = document.getElementById("support").checked;

  let minPrice = 250;
  let maxPrice = 500;
  let daysMin = 7;
  let daysMax = 14;
  let packageName = "Site Premium";

  if (businessType === "landing") {
    minPrice = 150;
    maxPrice = 300;
    packageName = "Landing Page";
  }

  if (businessType === "store") {
    minPrice = 600;
    maxPrice = 1200;
    daysMin = 14;
    daysMax = 30;
    packageName = "Magazin Online";
  }

  if (businessType === "booking") {
    minPrice = 500;
    maxPrice = 1000;
    daysMin = 12;
    daysMax = 25;
    packageName = "Site cu Rezervări";
  }

  minPrice += pages * 40;
  maxPrice += pages * 80;

  if (seo) {
    minPrice += 100;
    maxPrice += 250;
  }

  if (logo) {
    minPrice += 80;
    maxPrice += 200;
  }

  if (shop) {
    minPrice += 200;
    maxPrice += 500;
    daysMax += 7;
  }

  if (support) {
    maxPrice += 150;
  }

  tweenNumbers(
    [
      { from: estMinDisplayed, to: minPrice },
      { from: estMaxDisplayed, to: maxPrice },
    ],
    600,
    ([curMin, curMax]) => {
      document.getElementById("price").textContent = `€${Math.round(curMin)} - €${Math.round(curMax)}`;
    }
  );
  estMinDisplayed = minPrice;
  estMaxDisplayed = maxPrice;

  document.getElementById("timeline").textContent = `Termen estimat: ${daysMin}-${daysMax} zile`;
  document.getElementById("package").textContent = `Pachet recomandat: ${packageName}`;
}

let auditDesignDisplayed = 0;
let auditSeoDisplayed = 0;
let auditMobileDisplayed = 0;
let auditSpeedDisplayed = 0;
let auditTotalDisplayed = 0;

function runAudit() {
  const url = document.getElementById("websiteUrl").value.trim();

  if (url === "") {
    alert("Te rugăm să introduci URL-ul site-ului tău.");
    return;
  }

  const design = Math.floor(Math.random() * 21) + 65;
  const seo = Math.floor(Math.random() * 21) + 55;
  const mobile = Math.floor(Math.random() * 21) + 60;
  const speed = Math.floor(Math.random() * 21) + 58;

  const total = Math.round((design + seo + mobile + speed) / 4);

  tweenNumbers(
    [
      { from: auditDesignDisplayed, to: design },
      { from: auditSeoDisplayed, to: seo },
      { from: auditMobileDisplayed, to: mobile },
      { from: auditSpeedDisplayed, to: speed },
      { from: auditTotalDisplayed, to: total },
    ],
    650,
    ([d, s, m, sp, t]) => {
      document.getElementById("designScore").textContent = Math.round(d);
      document.getElementById("seoScore").textContent = Math.round(s);
      document.getElementById("mobileScore").textContent = Math.round(m);
      document.getElementById("speedScore").textContent = Math.round(sp);
      document.getElementById("totalScore").textContent = Math.round(t) + "/100";
    }
  );
  auditDesignDisplayed = design;
  auditSeoDisplayed = seo;
  auditMobileDisplayed = mobile;
  auditSpeedDisplayed = speed;
  auditTotalDisplayed = total;

  document.getElementById("auditMessage").textContent =
    "Acesta este un exemplu ilustrativ, nu o scanare reală a URL-ului introdus. Un audit real verifică design-ul, SEO-ul, experiența mobilă și viteza site-ului tău — cere unul mai jos.";
}

const compareSlider = document.getElementById("compareSlider");
const beforeLayer = document.getElementById("beforeLayer");
const sliderLine = document.getElementById("sliderLine");

if (compareSlider && beforeLayer && sliderLine) {
  compareSlider.addEventListener("input", function () {
    const value = compareSlider.value;
    beforeLayer.style.width = value + "%";
    sliderLine.style.left = value + "%";
  });
}

let roiYearlyDisplayed = 0;
let roiMonthlyDisplayed = 0;
let roiClientsDisplayed = 0;

function calculateROI() {
  const visitors = Number(document.getElementById("visitors").value);
  const clientValue = Number(document.getElementById("clientValue").value);
  const currentRate = Number(document.getElementById("currentRate").value);
  const improvedRate = Number(document.getElementById("improvedRate").value);

  if (!visitors || !clientValue || !currentRate || !improvedRate) {
    alert("Te rugăm să completezi toate câmpurile.");
    return;
  }

  const currentClients = visitors * (currentRate / 100);
  const improvedClients = visitors * (improvedRate / 100);
  const extraClients = improvedClients - currentClients;

  const monthlyExtraRevenue = extraClients * clientValue;
  const yearlyExtraRevenue = monthlyExtraRevenue * 12;

  tweenNumbers(
    [
      { from: roiYearlyDisplayed, to: yearlyExtraRevenue },
      { from: roiMonthlyDisplayed, to: monthlyExtraRevenue },
      { from: roiClientsDisplayed, to: extraClients },
    ],
    700,
    ([y, m, c]) => {
      document.getElementById("roiRevenue").textContent = `€${Math.round(y).toLocaleString()}/an`;
      document.getElementById("monthlyRevenue").textContent = `Venit lunar suplimentar: €${Math.round(m).toLocaleString()}`;
      document.getElementById("extraClients").textContent = `Clienți suplimentari pe lună: ${Math.round(c)}`;
    }
  );
  roiYearlyDisplayed = yearlyExtraRevenue;
  roiMonthlyDisplayed = monthlyExtraRevenue;
  roiClientsDisplayed = extraClients;

  document.getElementById("roiMessage").textContent =
    "Un site mai bun poate transforma același trafic în mai mulți clienți, fără să crești bugetul de publicitate.";
}

function generateWebsitePlan() {
  const name = document.getElementById("plannerName").value.trim() || "Afacerea Ta";
  const type = document.getElementById("plannerType").value;
  const goal = document.getElementById("plannerGoal").value;
  const budget = document.getElementById("plannerBudget").value;

  let pages = ["Acasă", "Despre", "Servicii", "Contact"];
  let features = ["Design Responsive", "Formular de Contact", "Structură SEO", "Viteză Mare de Încărcare"];
  let packageName = "Site de Business";

  if (type === "restaurant") {
    pages = ["Acasă", "Meniu", "Galerie", "Rezervări", "Contact"];
    features.push("Rezervare Online", "Secțiune Meniu", "Hartă Locație");
  }

  if (type === "beauty") {
    pages = ["Acasă", "Servicii", "Prețuri", "Portofoliu", "Rezervări", "Contact"];
    features.push("Formular de Rezervare", "Galerie", "Integrare Instagram");
  }

  if (type === "medical") {
    pages = ["Acasă", "Medici", "Servicii", "Programări", "Întrebări Frecvente", "Contact"];
    features.push("Formular de Programare", "Secțiune de Încredere", "Întrebări Frecvente");
  }

  if (type === "store") {
    pages = ["Acasă", "Magazin", "Pagini de Produs", "Coș", "Finalizare Comandă", "Contact"];
    features.push("Plăți Online", "Catalog de Produse", "Gestionare Comenzi");
    packageName = "Magazin Online";
  }

  if (type === "realestate") {
    pages = ["Acasă", "Proprietăți", "Detalii Proprietate", "Despre", "Contact"];
    features.push("Listări de Proprietăți", "Formular de Lead", "Filtre de Căutare");
  }

  if (type === "construction") {
    pages = ["Acasă", "Proiecte", "Servicii", "Proces", "Contact"];
    features.push("Galerie de Proiecte", "Secțiune Înainte / După", "Formular de Lead");
  }

  if (type === "personal") {
    pages = ["Acasă", "Despre", "Portofoliu", "Media", "Contact"];
    features.push("Branding Personal", "Prezentare Portofoliu", "Linkuri Social Media");
  }

  if (goal === "sell") {
    features.push("Layout Orientat spre Vânzări");
  }

  if (goal === "booking") {
    features.push("Strategie de Rezervări");
  }

  if (goal === "premium") {
    features.push("Identitate Vizuală de Lux");
  }

  let timeline = "7 - 14 zile";

  if (budget === "premium") {
    timeline = "14 - 30 zile";
    features.push("UI/UX Avansat", "Optimizare SEO", "Configurare Analytics");
  }

  document.getElementById("plannerTitle").textContent = `Planul de Site pentru ${name}`;

  document.getElementById("plannerContent").innerHTML = `
    <div class="plan-card">
      <h3>Pachet Recomandat</h3>
      <p>${packageName}</p>
    </div>

    <div class="plan-card">
      <h3>Pagini Sugerate</h3>
      <ul>${pages.map(page => `<li>${page}</li>`).join("")}</ul>
    </div>

    <div class="plan-card">
      <h3>Funcționalități Recomandate</h3>
      <ul>${features.map(feature => `<li>${feature}</li>`).join("")}</ul>
    </div>

    <div class="plan-card">
      <h3>Termen Estimat</h3>
      <p>${timeline}</p>
    </div>
  `;
}

function generateRoadmap() {
  const name = document.getElementById("roadmapName").value.trim() || "Afacerea Ta";
  const industry = document.getElementById("roadmapIndustry").value;
  const website = document.getElementById("roadmapWebsite").value;
  const goal = document.getElementById("roadmapGoal").value;

  let score = 72;
  let packageName = "Site Business Premium";
  let growth = "+35% mai mulți clienți potențiali";
  let actions = ["Structură Modernă de Site", "Configurare SEO", "Optimizare Formular de Contact", "Configurare Google Search Console"];

  if (website === "no") {
    score = 48;
    growth = "+60% prezență online mai puternică";
    actions.unshift("Creează un Site Profesionist");
  }

  if (website === "old") {
    score = 58;
    growth = "+45% încredere și conversii mai bune";
    actions.unshift("Redesign de Site");
  }

  if (goal === "sales") {
    packageName = "Site Orientat spre Vânzări";
    actions.push("Strategie de Conversie", "Secțiuni de Produse / Oferte");
  }

  if (goal === "premium") {
    packageName = "Site de Brand de Lux";
    actions.push("Identitate Vizuală Premium", "Storytelling de Brand");
  }

  if (industry === "store") {
    packageName = "Magazin Online";
    actions.push("Catalog de Produse", "Experiență de Finalizare Comandă");
  }

  document.getElementById("roadmapTitle").textContent = `Foaia de Parcurs Digitală pentru ${name}`;

  document.getElementById("roadmapContent").innerHTML = `
    <div class="roadmap-card">
      <h3>Scor de Site</h3>
      <p>${score}/100</p>
    </div>

    <div class="roadmap-card">
      <h3>Pachet Recomandat</h3>
      <p>${packageName}</p>
    </div>

    <div class="roadmap-card">
      <h3>Potențial de Creștere</h3>
      <p>${growth}</p>
    </div>

    <div class="roadmap-card">
      <h3>Acțiuni Prioritare</h3>
      <ul>${actions.map(action => `<li>${action}</li>`).join("")}</ul>
    </div>
  `;
}

function toggleMenu() {
  const menu = document.getElementById("mainMenu");
  menu.classList.toggle("active");
}

window.addEventListener("pageshow", () => {
  const menu = document.getElementById("mainMenu");
  if (menu) {
    menu.classList.remove("active");
  }
});

// Solutions page: tabbed tools (Estimator / ROI / Planner / Score Preview / Before-After / Roadmap)
const toolTabs = document.querySelectorAll(".tool-tab");
const toolPanels = document.querySelectorAll(".tool-panel");

function activateTool(name) {
  toolTabs.forEach((tab) => tab.classList.toggle("active", tab.dataset.tool === name));
  toolPanels.forEach((panel) => {
    panel.hidden = panel.dataset.panel !== name;
  });
}

if (toolTabs.length) {
  toolTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      activateTool(tab.dataset.tool);
      history.replaceState(null, "", "#" + tab.dataset.tool);
    });
  });

  const validTools = ["estimator", "roi", "planner", "audit", "before-after", "roadmap"];
  const requestedTool = location.hash.replace("#", "") || new URLSearchParams(location.search).get("tool");
  activateTool(validTools.includes(requestedTool) ? requestedTool : "estimator");
}

// Portfolio page: category filter tabs
const portfolioTabs = document.querySelectorAll(".portfolio-tab");
const portfolioCards = document.querySelectorAll("[data-category]");

if (portfolioTabs.length) {
  portfolioTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      portfolioTabs.forEach((t) => t.classList.toggle("active", t === tab));
      const filter = tab.dataset.filter;

      portfolioCards.forEach((card) => {
        const categories = (card.dataset.category || "").split(/\s+/);
        const match = filter === "all" || categories.includes(filter);
        card.style.display = match ? "" : "none";
      });
    });
  });
}

