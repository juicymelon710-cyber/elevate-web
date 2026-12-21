/* =====================================================================
   Elevate Web — prețurile și regulile de estimare (o singură sursă)
   Folosit de calculatorul de pe /pricing/ și de Estimatorul de pe /solutions/.
   Dacă se schimbă un preț, se schimbă aici (și în textul paginii Prețuri).
   ===================================================================== */

export const PLANS = {
  start: { name: "Site Start", slug: "site-start", min: 100, max: 250, days: "7–14 zile" },
  premium: { name: "Site Premium", slug: "site-premium", min: 300, max: 700, days: "7–14 zile" },
  business: { name: "Business & E\u2011Commerce", slug: "business", min: 800, max: 2000, plus: true, days: "14–30 zile" },
  redesign: { name: "Redesign de site", slug: "redesign", min: 150, max: null, days: null },
};

export const EXTRAS = {
  seo: { name: "Optimizare SEO", min: 100 },
  logo: { name: "Design de logo", min: 50 },
  mentenanta: { name: "Mentenanță lunară", monthly: 80 },
};

export const SCALE_MAX = 2000;

export const euro = (n) => "€" + Math.round(n);

export function fmtRange(r) {
  if (r.max === null) return `de la ${euro(r.min)}`;
  return `${euro(r.min)} – ${euro(r.max)}${r.plus ? "+" : ""}`;
}

const pagini = (n) => `${n} ${n === 1 ? "pagină" : "pagini"}`;

/**
 * s = { tip: "prezentare" | "magazin" | "redesign", pagini: număr, stil: "simplu" | "premium", extras: ["seo", ...] }
 */
export function computeEstimate(s) {
  let key, why;
  if (s.tip === "magazin") {
    key = "business";
    why = "Magazin online";
  } else if (s.tip === "redesign") {
    key = "redesign";
    why = "Site existent, imagine nouă";
  } else if (s.pagini >= 8) {
    key = "business";
    why = `${pagini(s.pagini)}, structură avansată`;
  } else if (s.pagini >= 4 || s.stil === "premium") {
    key = "premium";
    why = `${pagini(s.pagini)}, ${s.stil === "premium" ? "design premium cu animații" : "design elegant"}`;
  } else {
    key = "start";
    why = `${pagini(s.pagini)}, design elegant și simplu`;
  }
  const plan = PLANS[key];
  let min = plan.min;
  let max = plan.max;
  const lines = [{ label: `${plan.name} · ${why}`, value: fmtRange(plan) }];
  let monthly = 0;
  (s.extras || []).forEach((k) => {
    const x = EXTRAS[k];
    if (!x) return;
    if (x.monthly) {
      monthly += x.monthly;
      lines.push({ label: `+ ${x.name}`, value: `${euro(x.monthly)} / lună` });
      return;
    }
    min += x.min;
    if (max !== null) max += x.min;
    lines.push({ label: `+ ${x.name}`, value: `de la ${euro(x.min)}` });
  });
  return { key, plan, min, max, plus: !!plan.plus, monthly, lines };
}
