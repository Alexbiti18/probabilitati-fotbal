// Același calcul ca în pagină (computeFor), pentru programele din tools/. Fără ajustările din browser.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
export const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
export const T = require(path.join(root, "teams.js"));
export const FM = require(path.join(root, "model.js"));
export const FILE = JSON.parse(fs.readFileSync(path.join(root, "data", "echipe-date.json"), "utf8"));
const HOME_LG = ["epl", "liga", "seriea", "bund", "l1", "sl"];
const homeLeague = name => { for (const id of HOME_LG) { const c = T.COMPS.find(x => x.id === id); if (c && c.groups.some(([, ts]) => ts.includes(name))) return c; } return null; };
const RC = {};
function ratingsFor(n) {
  if (RC[n]) return RC[n];
  const pool = {};
  for (const [name, d] of Object.entries(FILE)) { if (!d || !Array.isArray(d.matches) || !d.matches.length) continue; const c = homeLeague(name);
    pool[name] = { matches: d.matches, lh: c ? c.h : 1.5, la: c ? c.a : 1.2, grp: c ? c.id : "" }; }
  return (RC[n] = FM.rate ? FM.rate(pool, { n }) : {});
}
export function computeFor(cid, home, away, n = 38) {
  const c = T.COMPS.find(x => x.id === cid); if (!c) return null;
  const lg = { lh: c.h, la: c.a, c: c.c, k: c.k }, opt = { adv: Math.sqrt(lg.lh / lg.la), n }, R = ratingsFor(n);
  const one = (name, venue) => { const d = FILE[name]; if (!d || !Array.isArray(d.matches) || !d.matches.length) return null; const a = FM.aggregate(d, venue, opt); if (R[name]) a.rating = R[name]; return a; };
  const aH = one(home, "H"), aA = one(away, "A"); if (!aH || !aA) return null;
  const inj = name => (FILE[name] && Array.isArray(FILE[name].injuries) ? FILE[name].injuries : []);
  const pH = FM.profile(aH, inj(home), undefined, lg), pA = FM.profile(aA, inj(away), undefined, lg);
  return Object.assign(FM.predict(pH, pA, { lh: lg.lh, la: lg.la }), { aH, aA });
}
// Piețele folosite la bilete (aceleași chei ca în pagină)
export const MARKETS = {
  "1": r => r.p1, "X": r => r.px, "2": r => r.p2, "1X": r => r.p1 + r.px, "X2": r => r.px + r.p2, "12": r => r.p1 + r.p2,
  o15: r => r.over[1.5], u15: r => 1 - r.over[1.5], o25: r => r.over[2.5], u25: r => 1 - r.over[2.5], o35: r => r.over[3.5], u35: r => 1 - r.over[3.5],
  gg: r => r.gg, ng: r => 1 - r.gg
};
// Din cotele caselor (fără marjă) la 1X2 și Peste/Sub 2.5 → golurile așteptate ale fiecărei echipe (Poisson + Dixon-Coles,
// ca în model.js) → șansele pentru toate piețele de mai sus. Așa biletele folosesc ce „știe” piața, nu doar modelul.
const pois = (k, l) => { let f = 1; for (let i = 2; i <= k; i++) f *= i; return Math.exp(-l) * l ** k / f; };
export function gridProbs(lamH, lamA, RHO = -0.08) {
  const G = 11; let tot = 0; const M = [];
  for (let i = 0; i < G; i++) { M[i] = []; for (let j = 0; j < G; j++) { let t = 1;
    if (i === 0 && j === 0) t = 1 - lamH * lamA * RHO; else if (i === 0 && j === 1) t = 1 + lamH * RHO; else if (i === 1 && j === 0) t = 1 + lamA * RHO; else if (i === 1 && j === 1) t = 1 - RHO;
    const v = Math.max(0, pois(i, lamH) * pois(j, lamA) * t); M[i][j] = v; tot += v; } }
  let p1 = 0, px = 0, p2 = 0, gg = 0; const over = { 0.5: 0, 1.5: 0, 2.5: 0, 3.5: 0, 4.5: 0 };
  for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) { const v = M[i][j] / tot; if (i > j) p1 += v; else if (i === j) px += v; else p2 += v; if (i > 0 && j > 0) gg += v; for (const L in over) if (i + j > +L) over[L] += v; }
  return { p1, px, p2, gg, over };
}
export function fitMarket(f1, fx, f2, fo25) {
  let best = null;
  for (let h = 0.15; h <= 4.5; h += 0.025) for (let a = 0.15; a <= 4.5; a += 0.025) {
    const r = gridProbs(h, a); let e = (r.p1 - f1) ** 2 + (r.px - fx) ** 2 + (r.p2 - f2) ** 2; if (fo25) e += (r.over[2.5] - fo25) ** 2;
    if (!best || e < best.e) best = { e, h, a, r };
  }
  return best;
}
