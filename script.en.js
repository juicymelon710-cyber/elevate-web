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
      name: contactForm.querySelector('input[placeholder="Your Name"]').value,
      email: contactForm.querySelector('input[placeholder="Your Email"]').value,
      phone: contactForm.querySelector('input[placeholder="Phone Number"]').value,
      service: contactForm.querySelectorAll("select")[0].value,
      budget: contactForm.querySelectorAll("select")[1].value,
      message: contactForm.querySelector("textarea").value,
    };

    try {
      showContactStatus("Sending your project request...", "loading");
      if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = "Sending...";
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
          result.message || "Message sent successfully. We will contact you soon.",
          "success"
        );
        contactForm.reset();
      } else {
        showContactStatus(
          result.error || "Something went wrong. Please try again or contact us on Telegram.",
          "error"
        );
      }
    } catch (error) {
      showContactStatus(
        "Server connection error. Please try again later or contact us directly on Telegram.",
        "error"
      );
      console.log(error);
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = "Send Message";
      }
    }
  });

  const WHATSAPP_NUMBER = "37378443428";
  const TELEGRAM_USERNAME = "layraaao";

  function buildFormMessage() {
    const name = contactForm.querySelector('input[placeholder="Your Name"]').value.trim();
    const email = contactForm.querySelector('input[placeholder="Your Email"]').value.trim();
    const phone = contactForm.querySelector('input[placeholder="Phone Number"]').value.trim();
    const service = contactForm.querySelectorAll("select")[0].value;
    const budget = contactForm.querySelectorAll("select")[1].value;
    const message = contactForm.querySelector("textarea").value.trim();

    const lines = ["Hi! I'd like to start a project."];
    if (service) lines.push(`Service: ${service}`);
    if (budget) lines.push(`Budget: ${budget}`);
    if (name) lines.push(`Name: ${name}`);
    if (email) lines.push(`Email: ${email}`);
    if (phone) lines.push(`Phone: ${phone}`);
    if (message) lines.push(`Message: ${message}`);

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
  let packageName = "Premium Website";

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
    packageName = "Online Store";
  }

  if (businessType === "booking") {
    minPrice = 500;
    maxPrice = 1000;
    daysMin = 12;
    daysMax = 25;
    packageName = "Booking Website";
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

  document.getElementById("timeline").textContent = `Estimated timeline: ${daysMin}-${daysMax} days`;
  document.getElementById("package").textContent = `Recommended package: ${packageName}`;
}

let auditDesignDisplayed = 0;
let auditSeoDisplayed = 0;
let auditMobileDisplayed = 0;
let auditSpeedDisplayed = 0;
let auditTotalDisplayed = 0;

function runAudit() {
  const url = document.getElementById("websiteUrl").value.trim();

  if (url === "") {
    alert("Please enter a website URL.");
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
    "This is an illustrative example, not a real scan of the URL you entered. A genuine audit checks your actual design, SEO, mobile experience and speed — request one below.";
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
    alert("Please complete all fields.");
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
      document.getElementById("roiRevenue").textContent = `€${Math.round(y).toLocaleString()}/year`;
      document.getElementById("monthlyRevenue").textContent = `Additional monthly revenue: €${Math.round(m).toLocaleString()}`;
      document.getElementById("extraClients").textContent = `Extra clients per month: ${Math.round(c)}`;
    }
  );
  roiYearlyDisplayed = yearlyExtraRevenue;
  roiMonthlyDisplayed = monthlyExtraRevenue;
  roiClientsDisplayed = extraClients;

  document.getElementById("roiMessage").textContent =
    "A better website can turn the same traffic into more clients without increasing your advertising budget.";
}

function generateWebsitePlan() {
  const name = document.getElementById("plannerName").value.trim() || "Your Business";
  const type = document.getElementById("plannerType").value;
  const goal = document.getElementById("plannerGoal").value;
  const budget = document.getElementById("plannerBudget").value;

  let pages = ["Home", "About", "Services", "Reviews", "Contact"];
  let features = ["Responsive Design", "Contact Form", "SEO Structure", "Fast Loading Speed"];
  let packageName = "Business Website";

  if (type === "restaurant") {
    pages = ["Home", "Menu", "Gallery", "Reservations", "Reviews", "Contact"];
    features.push("Online Reservation", "Menu Section", "Location Map");
  }

  if (type === "beauty") {
    pages = ["Home", "Services", "Prices", "Portfolio", "Booking", "Reviews", "Contact"];
    features.push("Booking Form", "Gallery", "Instagram Integration");
  }

  if (type === "medical") {
    pages = ["Home", "Doctors", "Services", "Appointments", "FAQ", "Contact"];
    features.push("Appointment Form", "Trust Section", "FAQ");
  }

  if (type === "store") {
    pages = ["Home", "Shop", "Product Pages", "Cart", "Checkout", "Contact"];
    features.push("Online Payments", "Product Catalog", "Order Management");
    packageName = "Online Store";
  }

  if (type === "realestate") {
    pages = ["Home", "Properties", "Property Details", "About", "Contact"];
    features.push("Property Listings", "Lead Form", "Search Filters");
  }

  if (type === "construction") {
    pages = ["Home", "Projects", "Services", "Process", "Testimonials", "Contact"];
    features.push("Project Gallery", "Before / After Section", "Lead Form");
  }

  if (type === "personal") {
    pages = ["Home", "About", "Portfolio", "Media", "Contact"];
    features.push("Personal Branding", "Portfolio Showcase", "Social Links");
  }

  if (goal === "sell") {
    features.push("Sales-Focused Layout");
  }

  if (goal === "booking") {
    features.push("Booking Strategy");
  }

  if (goal === "premium") {
    features.push("Luxury Visual Identity");
  }

  let timeline = "7 - 14 days";

  if (budget === "premium") {
    timeline = "14 - 30 days";
    features.push("Advanced UI/UX", "SEO Optimization", "Analytics Setup");
  }

  document.getElementById("plannerTitle").textContent = `${name} Website Plan`;

  document.getElementById("plannerContent").innerHTML = `
    <div class="plan-card">
      <h3>Recommended Package</h3>
      <p>${packageName}</p>
    </div>

    <div class="plan-card">
      <h3>Suggested Pages</h3>
      <ul>${pages.map(page => `<li>${page}</li>`).join("")}</ul>
    </div>

    <div class="plan-card">
      <h3>Recommended Features</h3>
      <ul>${features.map(feature => `<li>${feature}</li>`).join("")}</ul>
    </div>

    <div class="plan-card">
      <h3>Estimated Timeline</h3>
      <p>${timeline}</p>
    </div>
  `;
}

function generateRoadmap() {
  const name = document.getElementById("roadmapName").value.trim() || "Your Business";
  const industry = document.getElementById("roadmapIndustry").value;
  const website = document.getElementById("roadmapWebsite").value;
  const goal = document.getElementById("roadmapGoal").value;

  let score = 72;
  let packageName = "Premium Business Website";
  let growth = "+35% more leads";
  let actions = ["Modern Website Structure", "SEO Setup", "Contact Form Optimization", "Google Search Console Setup"];

  if (website === "no") {
    score = 48;
    growth = "+60% stronger online presence";
    actions.unshift("Create a Professional Website");
  }

  if (website === "old") {
    score = 58;
    growth = "+45% better trust and conversions";
    actions.unshift("Website Redesign");
  }

  if (goal === "sales") {
    packageName = "Sales-Focused Website";
    actions.push("Conversion Strategy", "Product / Offer Sections");
  }

  if (goal === "premium") {
    packageName = "Luxury Brand Website";
    actions.push("Premium Visual Identity", "Brand Storytelling");
  }

  if (industry === "store") {
    packageName = "Online Store";
    actions.push("Product Catalog", "Checkout Experience");
  }

  document.getElementById("roadmapTitle").textContent = `${name} Digital Roadmap`;

  document.getElementById("roadmapContent").innerHTML = `
    <div class="roadmap-card">
      <h3>Website Score</h3>
      <p>${score}/100</p>
    </div>

    <div class="roadmap-card">
      <h3>Recommended Package</h3>
      <p>${packageName}</p>
    </div>

    <div class="roadmap-card">
      <h3>Growth Potential</h3>
      <p>${growth}</p>
    </div>

    <div class="roadmap-card">
      <h3>Priority Actions</h3>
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
        const match = filter === "all" || card.dataset.category === filter;
        card.style.display = match ? "" : "none";
      });
    });
  });
}

