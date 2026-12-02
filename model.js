/* Modelul de probabilități pe ultimele 20 de meciuri.
   window.FModel = { aggregate, rate, injuryFactors, formFactor, profile, predict, nbOver }
   Funcționează și în Node (module.exports), pentru teste și pentru site-ul automat. */
(function (root) {
  "use strict";
  const N_MATCHES = 20, DECAY = 0.92, OTHER_VENUE = 0.75;
  const XG_SHARE = 0.6, INJ_STEP = 0.03, INJ_CAP = 0.20, FORM_CAP = 0.06, FORM_K = 0.04;
  const PRIOR_W = 5; // greutatea mediei ligii, în „meciuri”; ales prin test pe 1.387 meciuri jucate (2025–2026)
  /* Totalul de goluri al meciului: din test, abaterea lui de la media ligii se repetă doar ~25%
     (diferența de forță dintre echipe se păstrează). Fără această corecție, peste/sub și GG ieșeau prea siguri. */
  const TOTAL_KEEP = 0.25;
  /* Forța ținând cont de adversari: greutate spre medie (în „meciuri”) și scădere pe vechime, alese tot prin test. */
  const RATE_K = 5, RATE_DECAY = 0.96, RATE_ITERS = 20;
  const RHO = -0.08, GRID = 11, CORNER_HOME = 1.04, CORNER_DISP = 1.25, CARD_DISP = 1.3, DERBY = 1.12;

  const isNum = v => typeof v === "number" && isFinite(v);
  const toNum = v => (v === null || v === undefined || v === "") ? null : (isFinite(+v) ? +v : null);
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  function lgamma(x) {
    const g = 7, c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
      -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lgamma(1 - x);
    x -= 1; let a = c[0]; const t = x + g + 0.5;
    for (let i = 1; i < 9; i++) a += c[i] / (x + i);
    return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
  }
  const pois = (k, l) => Math.exp(k * Math.log(l) - l - lgamma(k + 1));

  /* P(X > line) pentru binomiala negativă cu media m și varianța disp·m */
  function nbOver(m, line, disp) {
    if (!(m > 0)) return 0;
    if (!(disp > 1)) disp = 1.0001;
    const r = m / (disp - 1), p = r / (r + m);
    let cdf = 0;
    for (let k = 0; k <= Math.floor(line); k++)
      cdf += Math.exp(lgamma(k + r) - lgamma(k + 1) - lgamma(r) + r * Math.log(p) + k * Math.log(1 - p));
    return clamp(1 - cdf, 0, 1);
  }

  /* Agregă ultimele opt.n meciuri (implicit 20). venue: "H" (echipa joacă acasă în meciul analizat) sau "A".
     opt.adv: avantajul terenului pe goluri (√(lh/la)); statisticile fiecărui meci sunt aduse la
     „teren neutru” înainte de mediere, ca avantajul să nu fie numărat de două ori în predict(). */
  function aggregate(team, venue, opt) {
    opt = opt || {};
    const adv = opt.adv > 0 ? opt.adv : 1, cadv = opt.cornerAdv > 0 ? opt.cornerAdv : CORNER_HOME;
    const all = (team && Array.isArray(team.matches) ? team.matches : []).slice()
      .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
    const ms = all.slice(0, opt.n > 0 ? opt.n : N_MATCHES);
    const acc = {}; const add = (k, v, w) => {
      if (v === null) return; (acc[k] = acc[k] || [0, 0]); acc[k][0] += v * w; acc[k][1] += w;
    };
    const pts = [], form = [];
    ms.forEach((m, i) => {
      const home = m.venue === "H", away = m.venue === "A";
      const w = Math.pow(DECAY, i) * ((venue && (home || away) && m.venue !== venue) ? OTHER_VENUE : 1);
      const gF = home ? 1 / adv : away ? adv : 1, gA = home ? adv : away ? 1 / adv : 1;
      const cF = home ? 1 / cadv : away ? cadv : 1, cA = home ? cadv : away ? 1 / cadv : 1;
      const gf = toNum(m.gf), ga = toNum(m.ga), xg = toNum(m.xg), xga = toNum(m.xga);
      const cf = toNum(m.cf), ca = toNum(m.ca), yc = toNum(m.yc);
      add("gf", gf === null ? null : gf * gF, w); add("ga", ga === null ? null : ga * gA, w);
      add("xg", xg === null ? null : xg * gF, w); add("xga", xga === null ? null : xga * gA, w);
      add("cf", cf === null ? null : cf * cF, w); add("ca", ca === null ? null : ca * cA, w);
      add("yc", yc, w);
      add("rgf", gf, 1); add("rga", ga, 1); add("rxg", xg, 1); add("rxga", xga, 1);
      add("rcf", cf, 1); add("rca", ca, 1); add("ryc", yc, 1);
      if (gf !== null && ga !== null) {
        const p = gf > ga ? 3 : gf === ga ? 1 : 0; pts.push(p); form.push(p === 3 ? "V" : p === 1 ? "E" : "I");
      }
    });
    const mean = k => acc[k] && acc[k][1] > 0 ? acc[k][0] / acc[k][1] : null;
    const mix = (x, g) => x !== null && g !== null ? XG_SHARE * x + (1 - XG_SHARE) * g : (g !== null ? g : x);
    const avgP = a => a.length ? a.reduce((s, v) => s + v, 0) / a.length : null;
    const r = {
      n: ms.length, nResults: pts.length,
      gf: mean("gf"), ga: mean("ga"), xg: mean("xg"), xga: mean("xga"),
      cf: mean("cf"), ca: mean("ca"), yc: mean("yc"),
      w: Object.fromEntries(["gf", "ga", "xg", "xga", "cf", "ca", "yc"].map(k => [k, acc[k] ? acc[k][1] : 0])),
      raw: { gf: mean("rgf"), ga: mean("rga"), xg: mean("rxg"), xga: mean("rxga"), cf: mean("rcf"), ca: mean("rca"), yc: mean("ryc") },
      ppg5: avgP(pts.slice(0, 5)), ppg20: avgP(pts), form: form.join(""), matches: ms
    };
    r.att = mix(r.xg, r.gf); r.def = mix(r.xga, r.ga);
    r.hasXg = r.xg !== null;
    return r;
  }

  /* Forța echipelor ținând cont de cine le-au fost adversarii (model Maher, rezolvat iterativ).
     pool = { nume: { matches, lh, la, grp } }, opt = { n }.
     Rezultat: { nume: { a, d, n } } — a = atac, d = apărare (cât primește), 1 = media ligii proprii.
     Un adversar fără date în pool contează ca echipă medie. */
  function rate(pool, opt) {
    opt = opt || {}; const n = opt.n > 0 ? opt.n : N_MATCHES;
    const ids = Object.keys(pool), prep = {}, a = {}, d = {};
    for (const t of ids) {
      const P = pool[t], lh = P.lh > 0 ? P.lh : 1.5, la = P.la > 0 ? P.la : 1.2, Lm = (lh + la) / 2, adv = Math.sqrt(lh / la);
      const ms = (Array.isArray(P.matches) ? P.matches : []).slice()
        .sort((x, y) => String(y.date || "").localeCompare(String(x.date || ""))).slice(0, n);
      const rows = [];
      ms.forEach((m, i) => {
        const gf = toNum(m.gf), ga = toNum(m.ga), xg = toNum(m.xg), xga = toNum(m.xga);
        if (gf === null || ga === null) return;
        const g = xg !== null ? XG_SHARE * xg + (1 - XG_SHARE) * gf : gf, c = xga !== null ? XG_SHARE * xga + (1 - XG_SHARE) * ga : ga;
        rows.push({ opp: String(m.opp || ""), g, c, w: Math.pow(RATE_DECAY, i), h: m.venue === "H" ? adv : m.venue === "A" ? 1 / adv : 1 });
      });
      prep[t] = { rows, Lm, grp: P.grp || "" }; a[t] = 1; d[t] = 1;
    }
    for (let it = 0; it < RATE_ITERS; it++) {
      const na = {}, nd = {};
      for (const t of ids) {
        const { rows, Lm } = prep[t]; let g = 0, e = 0, c = 0, f = 0;
        for (const r of rows) {
          const od = r.opp in d ? d[r.opp] : 1, oa = r.opp in a ? a[r.opp] : 1;
          g += r.w * r.g; e += r.w * Lm * r.h * od; c += r.w * r.c; f += r.w * Lm / r.h * oa;
        }
        na[t] = (g + RATE_K * Lm) / (e + RATE_K * Lm); nd[t] = (c + RATE_K * Lm) / (f + RATE_K * Lm);
      }
      const groups = {};
      for (const t of ids) if (prep[t].grp && prep[t].rows.length) (groups[prep[t].grp] = groups[prep[t].grp] || []).push(t);
      for (const t of ids) { a[t] = na[t]; d[t] = nd[t]; }
      for (const g in groups) { // media fiecărei ligi rămâne 1
        const L = groups[g], ma = L.reduce((s, t) => s + a[t], 0) / L.length, md = L.reduce((s, t) => s + d[t], 0) / L.length;
        for (const t of L) { a[t] /= ma; d[t] /= md; }
      }
    }
    const out = {}; for (const t of ids) if (prep[t].rows.length) out[t] = { a: a[t], d: d[t], n: prep[t].rows.length };
    return out;
  }

  /* Absenți: impact 2 = cheie, 1 = titular, 0 = rezervă; un pas = 3%, plafon 20% pe fiecare parte. */
  function injuryFactors(injuries) {
    let a = 0, d = 0, count = 0;
    (Array.isArray(injuries) ? injuries : []).forEach(j => {
      if (!j || j.out === false) return;
      const imp = clamp(toNum(j.impact) === null ? 1 : toNum(j.impact), 0, 2), s = INJ_STEP * imp;
      const pos = String(j.pos || "").toUpperCase();
      if (pos === "ATK") a += s;
      else if (pos === "DEF" || pos === "GK") d += s;
      else if (pos === "MID") { a += s * 2 / 3; d += s / 3; }
      else { a += s / 2; d += s / 2; }
      count++;
    });
    return { att: 1 - Math.min(a, INJ_CAP), def: 1 + Math.min(d, INJ_CAP), count };
  }

  /* Forma: ±6% maxim, din diferența puncte/meci pe ultimele 5 față de ultimele 20 (minim 8 rezultate). */
  function formFactor(agg) {
    if (!agg || agg.nResults < 8 || !isNum(agg.ppg5) || !isNum(agg.ppg20)) return 1;
    return 1 + clamp(FORM_K * (agg.ppg5 - agg.ppg20), -FORM_CAP, FORM_CAP);
  }

  /* Profilul echipei pentru predict(): valoare manuală > date > media ligii.
     Datele sunt trase spre media ligii cu greutatea PRIOR_W (la 10 meciuri ~45%, la 20 ~30%).
     lg = { lh, la, c (cornere/meci), k (galbene/meci) } */
  function profile(agg, injuries, manual, lg) {
    manual = manual || {}; const Lm = (lg.lh + lg.la) / 2;
    const def = { att: Lm, def: Lm, cf: lg.c / 2, ca: lg.c / 2, yc: lg.k / 2 };
    const out = { src: {} };
    for (const k of ["att", "def", "cf", "ca", "yc"]) {
      const m = toNum(manual[k]), d = agg ? agg[k] : null, rt = agg && agg.rating;
      if (m !== null && m >= 0) { out[k] = m; out.src[k] = "manual"; }
      else if (rt && (k === "att" || k === "def")) { out[k] = Lm * (k === "att" ? rt.a : rt.d); out.src[k] = "date"; }
      else if (isNum(d)) {
        const w = agg.w ? (k === "att" ? Math.max(agg.w.xg, agg.w.gf) : k === "def" ? Math.max(agg.w.xga, agg.w.ga) : agg.w[k]) : Infinity;
        out[k] = isFinite(w) && w > 0 ? (w * d + PRIOR_W * def[k]) / (w + PRIOR_W) : d; out.src[k] = "date";
      }
      else { out[k] = def[k]; out.src[k] = "ligă"; }
    }
    out.form = agg && agg.rating ? 1 : formFactor(agg); // testul: forma nu mai ajută peste forța ajustată
    out.inj = injuryFactors(injuries);
    return out;
  }

  /* H, A: profile; opt = { lh, la, neutral, derby, ref } */
  function predict(H, A, opt) {
    const lh = opt.lh > 0 ? opt.lh : 1.5, la = opt.la > 0 ? opt.la : 1.2, Lm = (lh + la) / 2;
    const adv = opt.neutral ? 1 : Math.sqrt(lh / la);
    const hf = H.form || 1, af = A.form || 1;
    const hi = H.inj || { att: 1, def: 1 }, ai = A.inj || { att: 1, def: 1 };
    let lamH = H.att * A.def / Lm * adv * hf * hi.att * ai.def;
    let lamA = A.att * H.def / Lm / adv * af * ai.att * hi.def;
    const tot0 = lamH + lamA, Lt = Lm * (adv + 1 / adv), tot1 = Lt + TOTAL_KEEP * (tot0 - Lt);
    if (tot0 > 0 && tot1 > 0) { lamH *= tot1 / tot0; lamA *= tot1 / tot0; }
    lamH = clamp(lamH, 0.05, 6); lamA = clamp(lamA, 0.05, 6);

    const M = []; let tot = 0;
    for (let i = 0; i < GRID; i++) {
      M[i] = [];
      for (let j = 0; j < GRID; j++) {
        let t = 1;
        if (i === 0 && j === 0) t = 1 - lamH * lamA * RHO;
        else if (i === 0 && j === 1) t = 1 + lamH * RHO;
        else if (i === 1 && j === 0) t = 1 + lamA * RHO;
        else if (i === 1 && j === 1) t = 1 - RHO;
        const v = Math.max(0, pois(i, lamH) * pois(j, lamA) * t); M[i][j] = v; tot += v;
      }
    }
    let p1 = 0, px = 0, p2 = 0, gg = 0;
    const over = { 0.5: 0, 1.5: 0, 2.5: 0, 3.5: 0, 4.5: 0 }, hO = { 0.5: 0, 1.5: 0, 2.5: 0 }, aO = { 0.5: 0, 1.5: 0, 2.5: 0 };
    for (let i = 0; i < GRID; i++) for (let j = 0; j < GRID; j++) {
      const v = M[i][j] / tot; M[i][j] = v;
      if (i > j) p1 += v; else if (i === j) px += v; else p2 += v;
      if (i > 0 && j > 0) gg += v;
      for (const L in over) if (i + j > +L) over[L] += v;
      for (const L in hO) { if (i > +L) hO[L] += v; if (j > +L) aO[L] += v; }
    }

    const cadv = opt.neutral ? 1 : CORNER_HOME;
    const avg2 = (x, y) => isNum(x) && isNum(y) ? (x + y) / 2 : isNum(x) ? x : isNum(y) ? y : null;
    const cHb = avg2(H.cf, A.ca), cAb = avg2(A.cf, H.ca);
    const cH = cHb === null ? null : cHb * cadv, cA = cAb === null ? null : cAb / cadv;
    const cT = cH !== null && cA !== null ? cH + cA : null;
    const cornersOver = {}; if (cT) for (const L of [7.5, 8.5, 9.5, 10.5, 11.5]) cornersOver[L] = nbOver(cT, L, CORNER_DISP);

    let kT = (isNum(H.yc) ? H.yc : 0) + (isNum(A.yc) ? A.yc : 0);
    const ref = toNum(opt.ref);
    if (kT > 0 && ref !== null && ref > 0) kT = 0.5 * kT + 0.5 * ref;
    else if (!(kT > 0) && ref !== null && ref > 0) kT = ref;
    if (opt.derby) kT *= DERBY;
    const cardsOver = {}; if (kT > 0) for (const L of [2.5, 3.5, 4.5, 5.5, 6.5]) cardsOver[L] = nbOver(kT, L, CARD_DISP);

    return { lamH, lamA, adv, M, p1, px, p2, gg, over, hO, aO, cH, cA, cT, cornersOver, kT: kT > 0 ? kT : null, cardsOver,
      factors: { formH: hf, formA: af, injH: hi, injA: ai } };
  }

  const api = { aggregate, rate, injuryFactors, formFactor, profile, predict, nbOver,
    CONST: { PRIOR_W, TOTAL_KEEP, RATE_K, RATE_DECAY, CORNER_DISP, CARD_DISP, CORNER_HOME } };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.FModel = api;
})(typeof window !== "undefined" ? window : null);
