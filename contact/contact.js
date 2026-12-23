/* =====================================================================
   Elevate Web — pagina Contact
   - statusul programului (ora Moldovei)
   - scena cu canalele de contact (pauză, oprire când nu e pe ecran)
   - formular: progres, previzualizarea mesajului, validare clară
   - trimitere fără server: butoanele deschid Telegram / WhatsApp cu
     mesajul din previzualizare deja scris (copierea în clipboard și
     evenimentul „ew:sent” vin din /script.js)
   ===================================================================== */

const TELEGRAM_LINK = "https://t.me/layraaao?text=";
const WHATSAPP_LINK = "https://wa.me/37378443428?text=";

const doc = document;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const staticFx = reduceMotion || new URLSearchParams(location.search).get("fx") === "off";

initStatus();
initHub();
initForm();
initCopy();

/* ---------- Program: deschis acum? (Europe/Chisinau) ---------- */
function initStatus() {
  const box = doc.querySelector("[data-ct-status]");
  const text = doc.querySelector("[data-ct-status-text]");
  if (!box || !text || !window.Intl) return;

  const update = () => {
    let parts;
    try {
      parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Europe/Chisinau",
        weekday: "short",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }).formatToParts(new Date());
    } catch (e) {
      return;
    }
    const get = (t) => (parts.find((p) => p.type === t) || {}).value;
    const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const day = days.indexOf(get("weekday")); // 0 = luni
    const mins = Number(get("hour")) * 60 + Number(get("minute"));
    if (day < 0 || Number.isNaN(mins)) return;

    const workday = day <= 4;
    const open = workday && mins >= 9 * 60 && mins < 18 * 60;
    let msg;
    if (open) msg = "Suntem în program acum · până la 18:00";
    else if (workday && mins < 9 * 60) msg = "Revenim azi la 09:00 · lasă-ne un mesaj";
    else if (day <= 3) msg = "Revenim mâine la 09:00 · lasă-ne un mesaj";
    else msg = "Revenim luni la 09:00 · lasă-ne un mesaj";

    box.classList.toggle("is-open", open);
    text.textContent = msg;
  };

  update();
  setInterval(update, 60000);
}

/* ---------- Scena: canalele de contact ---------- */
function initHub() {
  const hub = doc.querySelector("[data-ct-hub]");
  if (!hub) return;
  const beams = [...hub.querySelectorAll(".ct-beam")];
  const pauseBtn = hub.querySelector("[data-ct-pause]");
  const pauseLabel = hub.querySelector("[data-ct-pause-label]");

  if (staticFx) hub.classList.add("is-static");

  // liniile pleacă din nucleu exact spre centrul fiecărui card (poziții din layout, nu din animații)
  const scene = hub.querySelector(".ct-hub-scene");
  const nodes = [...hub.querySelectorAll(".ct-node")];
  const layoutBeams = () => {
    if (!scene || !scene.offsetWidth) return;
    const w = scene.offsetWidth, h = scene.offsetHeight;
    nodes.forEach((li, i) => {
      if (!beams[i]) return;
      const x = ((li.offsetLeft + li.offsetWidth / 2) / w) * 100;
      const y = ((li.offsetTop + li.offsetHeight / 2) / h) * 100;
      beams[i].setAttribute("d", `M50 50 L${x.toFixed(1)} ${y.toFixed(1)}`);
    });
  };
  layoutBeams();
  if ("ResizeObserver" in window) new ResizeObserver(layoutBeams).observe(hub);

  // linia spre canalul ales se aprinde
  hub.querySelectorAll("[data-node]").forEach((a) => {
    const i = Number(a.dataset.node);
    const on = () => beams[i] && beams[i].classList.add("is-on");
    const off = () => beams[i] && beams[i].classList.remove("is-on");
    a.addEventListener("pointerenter", on);
    a.addEventListener("pointerleave", off);
    a.addEventListener("focus", on);
    a.addEventListener("blur", off);
  });

  if (staticFx) return;

  // animațiile CSS stau pe loc când scena nu e pe ecran
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => hub.classList.toggle("is-off", !e.isIntersecting)).observe(hub);
  }

  if (pauseBtn) {
    pauseBtn.addEventListener("click", () => {
      const paused = hub.classList.toggle("is-paused");
      if (pauseLabel) pauseLabel.textContent = paused ? "Pornește animația" : "Oprește animația";
    });
  }
}

/* ---------- Formular ---------- */
function initForm() {
  const form = doc.querySelector("[data-ct-form]");
  if (!form) return;

  const f = {
    name: form.querySelector('input[name="name"]'),
    email: form.querySelector('input[name="email"]'),
    phone: form.querySelector('input[name="phone"]'),
    service: form.querySelector('select[name="service"]'),
    budget: form.querySelector('select[name="budget"]'),
    message: form.querySelector('textarea[name="message"]'),
  };
  const all = Object.values(f).filter(Boolean);
  const countEl = form.querySelector("[data-ct-count]");
  const bar = form.querySelector("[data-ct-bar]");
  const chars = form.querySelector("[data-ct-chars]");
  const errorEl = form.querySelector("[data-ct-error]");
  const preview = doc.querySelector("[data-ct-preview]");
  const hint = doc.querySelector("[data-ct-hint]");
  const status = form.querySelector(".form-status");
  const sendLinks = [...form.querySelectorAll("[data-ct-send]")];

  const labels = { name: "nume", email: "email", phone: "telefon", service: "serviciu", budget: "buget", message: "mesaj" };

  // preselectare din link: /contact/?serviciu=Magazin%20Online&buget=...
  const params = new URLSearchParams(location.search);
  const preselect = (sel, wanted) => {
    if (!sel || !wanted) return;
    const w = wanted.trim().toLowerCase();
    const opt = [...sel.options].find((o) => o.value && o.value.toLowerCase() === w);
    if (opt) sel.value = opt.value;
  };
  preselect(f.service, params.get("serviciu"));
  preselect(f.budget, params.get("buget"));

  // textul din previzualizare = exact mesajul care pleacă pe Telegram / WhatsApp
  const buildMessage = () => {
    const v = (el) => (el ? el.value.trim() : "");
    const lines = ["Salut! Vreau să încep un proiect."];
    if (v(f.service)) lines.push(`Serviciu: ${v(f.service)}`);
    if (v(f.budget)) lines.push(`Buget: ${v(f.budget)}`);
    if (v(f.name)) lines.push(`Nume: ${v(f.name)}`);
    if (v(f.email)) lines.push(`Email: ${v(f.email)}`);
    if (v(f.phone)) lines.push(`Telefon: ${v(f.phone)}`);
    if (v(f.message)) lines.push(`Mesaj: ${v(f.message)}`);
    return lines;
  };

  const update = () => {
    const filled = all.filter((el) => el.value.trim() !== "").length;
    if (countEl) countEl.textContent = String(filled);
    if (bar) bar.style.setProperty("--p", String(filled / all.length));

    all.forEach((el) => {
      const ok = el.value.trim() !== "" && el.validity.valid; // validity nu declanșează evenimente „invalid”
      el.classList.toggle("is-ok", ok);
      if (el.validity.valid) el.classList.remove("is-bad"); // și câmpurile opționale lăsate goale
    });

    const lines = buildMessage();
    const text = lines.join("\n");
    if (preview) preview.textContent = text;
    if (hint) hint.textContent = lines.length === 1 ? "Completează formularul și mesajul se scrie aici." : "";
    sendLinks.forEach((a) => {
      a.href = (a.dataset.ewSend === "whatsapp" ? WHATSAPP_LINK : TELEGRAM_LINK) + encodeURIComponent(text);
    });

    if (chars && f.message) {
      const n = f.message.value.length;
      chars.textContent = n ? `${n}/2000` : "";
    }
    if (errorEl && errorEl.textContent && !form.querySelector(".is-bad")) errorEl.textContent = "";
  };

  form.addEventListener("input", update);
  form.addEventListener("change", update);
  form.addEventListener("reset", () => setTimeout(update, 0));
  update();

  // validare: mesaj clar în pagină în locul bulelor browserului
  let invalid = [];
  let pending = false;
  form.addEventListener(
    "invalid",
    (e) => {
      e.preventDefault();
      const el = e.target;
      el.classList.add("is-bad");
      invalid.push(el);
      if (pending) return;
      pending = true;
      setTimeout(() => {
        pending = false;
        const names = invalid.map((x) => labels[x.name] || x.name);
        const emailBad = f.email && invalid.includes(f.email) && f.email.value.trim() !== "";
        let msg = `Completează: ${names.join(", ")}.`;
        if (emailBad && names.length === 1) msg = "Adresa de email nu pare corectă.";
        if (errorEl) errorEl.textContent = msg;
        invalid[0].focus();
        invalid = [];
      }, 0);
    },
    true
  );

  // Telegram / WhatsApp: întâi verificăm câmpurile obligatorii
  sendLinks.forEach((a) =>
    a.addEventListener("click", (e) => {
      update(); // linkul are sigur ultimele date scrise
      if (!form.reportValidity()) e.preventDefault(); // arată „Completează: …” și nu deschide chatul
    })
  );

  // chatul se deschide (evenimentul vine din /script.js): confirmare și pasul următor
  form.addEventListener("ew:sent", (e) => {
    const d = e.detail || {};
    const app = d.channel === "whatsapp" ? "WhatsApp" : "Telegram";
    if (status) {
      status.textContent =
        `Se deschide ${app} cu mesajul tău gata scris. Apasă „Trimite” în chat ca să ajungă la noi.` +
        (d.copied ? " L-am copiat și în clipboard, în caz că nu apare." : "");
      status.className = "form-status success";
    }
    form.classList.remove("is-sent");
    void form.offsetWidth;
    form.classList.add("is-sent");
  });
}

/* ---------- Copiere email / telefon ---------- */
function initCopy() {
  doc.querySelectorAll("[data-ct-copy]").forEach((btn) => {
    const label = btn.querySelector("span");
    const original = label ? label.textContent : "";
    btn.addEventListener("click", async () => {
      const value = btn.dataset.ctCopy;
      let ok = false;
      try {
        await navigator.clipboard.writeText(value);
        ok = true;
      } catch (e) {
        const ta = doc.createElement("textarea");
        ta.value = value;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        doc.body.appendChild(ta);
        ta.select();
        try {
          ok = doc.execCommand("copy");
        } catch (err) {
          ok = false;
        }
        ta.remove();
      }
      if (!ok) return;
      btn.classList.add("is-done");
      if (label) label.textContent = "Copiat ✓";
      setTimeout(() => {
        btn.classList.remove("is-done");
        if (label) label.textContent = original;
      }, 1800);
    });
  });
}
