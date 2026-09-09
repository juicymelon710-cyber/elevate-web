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
  document.querySelectorAll(".btn.gold").forEach((btn) => {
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

const contactForm = document.querySelector(".contact-form");

if (contactForm) {
  const contactStatus = contactForm.querySelector(".form-status");
  const submitButton = contactForm.querySelector('button[type="submit"]');
  const contactApiUrl =
    window.ELEVATE_CONTACT_API_URL ||
    (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
      ? "http://localhost:3000/api/contact"
      : "https://elevate-web-production.up.railway.app/api/contact");

  function showContactStatus(message, type) {
    if (!contactStatus) return;
    contactStatus.textContent = message;
    contactStatus.className = `form-status ${type}`;
  }

  contactForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const data = {
      name: contactForm.querySelector('input[placeholder="Numele Tău"]').value,
      email: contactForm.querySelector('input[placeholder="Emailul Tău"]').value,
      phone: contactForm.querySelector('input[placeholder="Număr de Telefon"]').value,
      service: contactForm.querySelectorAll("select")[0].value,
      budget: contactForm.querySelectorAll("select")[1].value,
      message: contactForm.querySelector("textarea").value,
    };

    try {
      showContactStatus("Se trimite cererea ta de proiect...", "loading");
      if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = "Se trimite...";
      }

      const response = await fetch(contactApiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      const result = await response.json().catch(() => ({}));

      if (response.ok) {
        showContactStatus(
          result.message || "Mesaj trimis cu succes. Te vom contacta în curГўnd.",
          "success"
        );
        contactForm.reset();
      } else {
        showContactStatus(
          result.error || "Ceva nu a funcționat. Te rugăm să încerci din nou sau să ne scrii pe Telegram.",
          "error"
        );
      }
    } catch (error) {
      showContactStatus(
        "Eroare de conexiune la server. Te rugăm să încerci mai tГўrziu sau să ne scrii direct pe Telegram.",
        "error"
      );
      console.log(error);
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = "Trimite Mesajul";
      }
    }
  });

  const WHATSAPP_NUMBER = "37378443428";
  const TELEGRAM_USERNAME = "layraaao";

  function buildFormMessage() {
    const name = contactForm.querySelector('input[placeholder="Numele Tău"]').value.trim();
    const email = contactForm.querySelector('input[placeholder="Emailul Tău"]').value.trim();
    const phone = contactForm.querySelector('input[placeholder="Număr de Telefon"]').value.trim();
    const service = contactForm.querySelectorAll("select")[0].value;
    const budget = contactForm.querySelectorAll("select")[1].value;
    const message = contactForm.querySelector("textarea").value.trim();

    const lines = ["Salut! Vreau să încep un proiect."];
    if (service) lines.push(`Serviciu: ${service}`);
    if (budget) lines.push(`Buget: ${budget}`);
    if (name) lines.push(`Nume: ${name}`);
    if (email) lines.push(`Email: ${email}`);
    if (phone) lines.push(`Telefon: ${phone}`);
    if (message) lines.push(`Mesaj: ${message}`);

    return lines.join("\n");
  }

  const whatsappBtn = document.getElementById("whatsappSend");
  if (whatsappBtn) {
    whatsappBtn.addEventListener("click", () => {
      const text = encodeURIComponent(buildFormMessage());
      window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${text}`, "_blank");
    });
  }

  const telegramBtn = document.getElementById("telegramSend");
  if (telegramBtn) {
    telegramBtn.addEventListener("click", () => {
      const text = encodeURIComponent(buildFormMessage());
      window.open(`https://t.me/${TELEGRAM_USERNAME}?text=${text}`, "_blank");
    });
  }
}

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
    alert("Te rugăm să completezi toate cГўmpurile.");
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

  let pages = ["Acasă", "Despre", "Servicii", "Recenzii", "Contact"];
  let features = ["Design Responsive", "Formular de Contact", "Structură SEO", "Viteză Mare de Încărcare"];
  let packageName = "Site de Business";

  if (type === "restaurant") {
    pages = ["Acasă", "Meniu", "Galerie", "Rezervări", "Recenzii", "Contact"];
    features.push("Rezervare Online", "Secțiune Meniu", "Hartă Locație");
  }

  if (type === "beauty") {
    pages = ["Acasă", "Servicii", "Prețuri", "Portofoliu", "Rezervări", "Recenzii", "Contact"];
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
    pages = ["Acasă", "Proiecte", "Servicii", "Proces", "Testimoniale", "Contact"];
    features.push("Galerie de Proiecte", "Secțiune Înainte / După", "Formular de Lead");
  }

  if (type === "personal") {
    pages = ["Acasă", "Despre", "Portofoliu", "Media", "Contact"];
    features.push("Branding Personal", "Prezentare Portofoliu", "Linkuri Social Media");
  }

  if (goal === "sell") {
    features.push("Layout Orientat spre VГўnzări");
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
    packageName = "Site Orientat spre VГўnzări";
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

