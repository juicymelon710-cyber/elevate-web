/* =====================================================================
   Elevate Web — pagina principală, secțiunile de sub hero
   - „Ce facem”: aceeași pagină, aglomerată vs. clară (comutator)
   - micro-graficele de la cifre
   - lumina de pe cardurile clienților
   - mini-machetele animate de la servicii
   - procesul: site-ul construit etapă cu etapă (cu derulare automată)
   (cifrele numărate și înclinarea cardurilor vin din /hero-3d.js)
   ===================================================================== */

const doc = document;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const staticFx = reduceMotion || new URLSearchParams(location.search).get("fx") === "off";
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const hasIO = "IntersectionObserver" in window;

/* „E sub ecran la încărcare?” — răspunsul vine din prima măsurare a
   IntersectionObserver, făcută de browser în ciclul normal de desenare.
   (getBoundingClientRect aici ar forța așezarea întregii pagini în timpul
   încărcării, adică un task lung în plus.) */
function measureOnce(el, cb) {
  if (!hasIO) return;
  const ob = new IntersectionObserver((entries) => {
    ob.disconnect();
    const e = entries[entries.length - 1];
    const bottom = e.rootBounds ? e.rootBounds.bottom : window.innerHeight;
    cb(!e.isIntersecting && e.boundingClientRect.top >= bottom);
  });
  ob.observe(el);
}

/* rulează cb o singură dată, când elementul apare pe ecran */
function onceVisible(el, threshold, cb) {
  if (!hasIO) {
    cb();
    return;
  }
  const ob = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      ob.disconnect();
      cb();
    },
    { threshold }
  );
  ob.observe(el);
}

initFocus();
initStats();
initClients();
initServices();
initProcess();

/* ---------- Ce facem: pagina aglomerată / clară ---------- */
function initFocus() {
  const tile = doc.querySelector("[data-hm-focus]");
  if (!tile) return;
  const page = tile.querySelector(".hm-page");
  const btns = [...tile.querySelectorAll("[data-hm-mode]")];
  let touched = false;

  const setMode = (mode, instant) => {
    if (instant) tile.classList.add("is-instant");
    tile.dataset.mode = mode;
    btns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.hmMode === mode)));
    // starea nouă se desenează fără tranziție; tranzițiile revin abia la cadrul următor
    if (instant) requestAnimationFrame(() => requestAnimationFrame(() => tile.classList.remove("is-instant")));
  };

  btns.forEach((b) =>
    b.addEventListener("click", () => {
      touched = true;
      setMode(b.dataset.hmMode);
    })
  );

  // legenda din text: zona respectivă iese în față
  doc.querySelectorAll("[data-hm-zone]").forEach((li) => {
    li.addEventListener("pointerenter", () => {
      page.dataset.focus = li.dataset.hmZone;
    });
    li.addEventListener("pointerleave", () => {
      delete page.dataset.focus;
    });
  });

  // demonstrația: pagina pornește aglomerată și se „curăță” când ajunge pe ecran
  // (contează macheta: pe unele ecrane marginea de sus a cardului se vede deja la încărcare)
  if (staticFx) return;
  measureOnce(page, (below) => {
    if (!below || touched) return;
    setMode("busy", true);
    onceVisible(tile, 0.5, () => {
      setTimeout(() => {
        if (!touched) setMode("clear");
      }, 700);
    });
  });
}

/* ---------- Cifrele: micro-graficele se completează la apariție ---------- */
function initStats() {
  const list = doc.querySelector(".hm-stats");
  if (!list || staticFx) return;
  measureOnce(list, (below) => {
    if (!below) return;
    list.classList.add("is-armed");
    onceVisible(list, 0.35, () => list.classList.add("is-in"));
  });
}

/* ---------- Clienți: conturul se aprinde sub cursor ---------- */
function initClients() {
  const grid = doc.querySelector("[data-hm-spot]");
  if (!grid || staticFx) return;
  const cards = [...grid.querySelectorAll(".client-logo-card")];

  // măsurăm secțiunea (are cutie chiar și cât conținutul ei e încă neașezat)
  measureOnce(grid.closest("section") || grid, (below) => {
    if (below) onceVisible(grid, 0.3, () => grid.classList.add("is-in"));
  });
  if (!finePointer) return;

  let raf = 0;
  let ev = null;
  const paint = () => {
    raf = 0;
    for (const c of cards) {
      const r = c.getBoundingClientRect();
      c.style.setProperty("--sx", `${(ev.clientX - r.left).toFixed(1)}px`);
      c.style.setProperty("--sy", `${(ev.clientY - r.top).toFixed(1)}px`);
    }
  };
  grid.addEventListener("pointermove", (e) => {
    ev = e;
    grid.classList.add("is-spot");
    if (!raf) raf = requestAnimationFrame(paint);
  });
  grid.addEventListener("pointerleave", () => grid.classList.remove("is-spot"));
}

/* ---------- Servicii: macheta rulează la hover/focus și o dată la apariție ---------- */
function initServices() {
  const cards = [...doc.querySelectorAll("[data-hm-svc]")];
  if (!cards.length || staticFx) return;
  const CYCLE = 4800;

  cards.forEach((card) => {
    let hover = false;
    let focus = false;
    let demo = 0;
    const sync = () => card.classList.toggle("is-play", hover || focus || demo !== 0);

    if (finePointer) {
      card.addEventListener("pointerenter", () => {
        hover = true;
        sync();
      });
      card.addEventListener("pointerleave", () => {
        hover = false;
        sync();
      });
    }
    card.addEventListener("focusin", () => {
      focus = true;
      sync();
    });
    card.addEventListener("focusout", () => {
      focus = false;
      sync();
    });

    onceVisible(card, 0.6, () => {
      demo = setTimeout(() => {
        demo = 0;
        sync();
      }, CYCLE);
      sync();
    });
  });
}

/* ---------- Procesul: etapele se derulează automat ---------- */
function initProcess() {
  const sec = doc.querySelector("[data-hm-process]");
  if (!sec) return;
  const stage = sec.querySelector("[data-hm-build]");
  const list = sec.querySelector("[data-hm-steps]");
  const btns = [...sec.querySelectorAll("[data-hm-step]")];
  const pauseBtn = sec.querySelector("[data-hm-pause]");
  const pauseLabel = sec.querySelector("[data-hm-pause-label]");
  const N = btns.length;
  if (!stage || !N) return;
  let cur = 0;

  const set = (i) => {
    cur = (i + N) % N;
    stage.dataset.stage = String(cur);
    btns.forEach((b, k) => {
      if (k === cur) b.setAttribute("aria-current", "step");
      else b.removeAttribute("aria-current");
      b.classList.toggle("is-done", k < cur);
    });
  };

  const setPaused = (p) => {
    sec.classList.toggle("is-paused", p);
    if (pauseLabel) pauseLabel.textContent = p ? "Pornește animația" : "Oprește animația";
  };

  btns.forEach((b, k) =>
    b.addEventListener("click", () => {
      set(k);
      // ai ales tu etapa: derularea automată se oprește (o pornești din nou din buton)
      if (!staticFx) setPaused(true);
    })
  );

  if (staticFx) {
    sec.classList.add("is-static");
    sec.classList.remove("is-off");
    return;
  }

  // bara aurie din pasul activ ține timpul: când se umple, trecem la etapa următoare
  sec.addEventListener("animationend", (e) => {
    if (e.animationName === "hmBar") set(cur + 1);
  });

  if (pauseBtn) pauseBtn.addEventListener("click", () => setPaused(!sec.classList.contains("is-paused")));

  // cât timp utilizatorul citește pașii sau privește scena, nu schimbăm etapa
  let hoverHold = false;
  let focusHold = false;
  const syncHold = () => sec.classList.toggle("is-hold", hoverHold || focusHold);
  if (finePointer) {
    [list, stage].forEach((el) => {
      el.addEventListener("pointerenter", () => {
        hoverHold = true;
        syncHold();
      });
      el.addEventListener("pointerleave", () => {
        hoverHold = false;
        syncHold();
      });
    });
  }
  list.addEventListener("focusin", () => {
    focusHold = true;
    syncHold();
  });
  list.addEventListener("focusout", () => {
    focusHold = false;
    syncHold();
  });

  // în afara ecranului sau cu tab-ul ascuns, totul stă pe loc
  let visible = !hasIO;
  const syncOff = () => sec.classList.toggle("is-off", !(visible && !doc.hidden));
  if (hasIO) {
    new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        syncOff();
      },
      { threshold: 0.25 }
    ).observe(sec);
  }
  doc.addEventListener("visibilitychange", syncOff);
  syncOff();
}
