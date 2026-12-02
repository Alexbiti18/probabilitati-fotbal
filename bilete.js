/* „Biletele zilei”: 3 bilete (cota ~2, 3–4, 6+) alese după probabilitate, nu după cote mari.
   Același cod în pagină (butoanele „Reîmprospătează” / „Altă variantă”) și în tools/bilete-zilei.mjs.
   window.TicketGen = { build, MARKETS, CONST } — funcționează și în Node (module.exports). */
(function (root) {
  "use strict";
  const M = 0.06;            // marja presupusă a casei pe fiecare selecție (pentru cota estimată)
  const P_MIN = 0.55;        // fiecare selecție trebuie să fie mai probabilă decât nu
  const EST_MIN = 1.10;      // selecțiile cu cotă sub 1.10 nu se folosesc
  const N_MIN = 20;          // fără cotele caselor: ambele echipe trebuie să aibă cel puțin 20 de meciuri încărcate
  const MAX_LEGS = 6;
  const MAX_MATCHES = 14;    // în zilele cu multe meciuri: doar cele 14 cu cele mai sigure selecții folositoare
  const BUDGET = 3e6;        // limită de calcul pe bilet, ca pagina să nu se blocheze
  const BANDS = [{ id: "c2", name: "Biletul de cota 2", lo: 2.0, hi: 2.35 }, { id: "c34", name: "Biletul de cota 3–4", lo: 3.0, hi: 4.0 }, { id: "c6", name: "Biletul de cota 6+", lo: 6.0, hi: 9.0 }];
  const MARKETS = {
    "1": r => r.p1, "X": r => r.px, "2": r => r.p2, "1X": r => r.p1 + r.px, "X2": r => r.px + r.p2, "12": r => r.p1 + r.p2,
    o15: r => r.over[1.5], u15: r => 1 - r.over[1.5], o25: r => r.over[2.5], u25: r => 1 - r.over[2.5], o35: r => r.over[3.5], u35: r => 1 - r.over[3.5],
    gg: r => r.gg, ng: r => 1 - r.gg
  };
  const r6 = x => Math.round(x * 1e4) / 1e4;
  const key = l => l.home + "|" + l.away + "|" + l.mk;

  // matches: meciurile zilei (cu m.market, dacă există); computeR(m): rezultatul modelului sau null.
  // opt: { now, startMin (implicit 30), excl: listă de „Gazde|Oaspeți|piață” de ocolit }
  function build(matches, computeR, opt) {
    opt = opt || {};
    const now = opt.now || Date.now(), startMin = opt.startMin == null ? 30 : opt.startMin, excl = new Set(opt.excl || []);
    const skipped = [], all = [];
    for (const m of matches) {
      if (Date.parse(m.utc) - now < startMin * 60000) { skipped.push(`${m.home} – ${m.away}: ${Date.parse(m.utc) <= now ? "a început" : "începe prea curând"}`); continue; }
      const r = computeR(m);
      const mkt = m.market && m.market.p;
      if (!r && !mkt) { skipped.push(`${m.home} – ${m.away}: fără date`); continue; }
      if (!mkt && (r.aH.n < N_MIN || r.aA.n < N_MIN)) { skipped.push(`${m.home} – ${m.away}: prea puține meciuri încărcate (${r.aH.n}/${r.aA.n})`); continue; }
      const legs = Object.entries(MARKETS).map(([mk, f]) => {
        const pm = r ? f(r) : null, p = mkt && mkt[mk] > 0 ? mkt[mk] : pm, real = m.market && m.market.odds && m.market.odds[mk];
        return { utc: m.utc, comp: m.comp, home: m.home, away: m.away, mk, p, pm, src: mkt && mkt[mk] > 0 ? "case" : "model", fair: 1 / p, est: real || 1 / p / (1 + M), real: !!real };
      }).filter(l => l.p > 0 && l.p >= P_MIN && l.est >= EST_MIN && !excl.has(key(l)));
      if (legs.length) all.push(legs);
    }
    // cele mai folositoare meciuri: cea mai mare șansă la o selecție cu cotă de cel puțin 1.30
    const useful = c => Math.max(0, ...c.filter(l => l.est >= 1.3).map(l => l.p));
    all.sort((a, b) => useful(b) - useful(a));
    const pool = all.slice(0, MAX_MATCHES);
    let cands = pool;
    // Toate combinațiile din banda de cotă au cam aceeași șansă (≈ 1 / cotă, minus marja), așa că:
    // 1) aflu șansa maximă posibilă; 2) dintre combinațiile aflate la cel mult 2% sub ea, aleg una cu cât mai puține
    // selecții (fiecare selecție în plus adaugă marja casei), apoi pe cea cu cea mai sigură selecție slabă.
    function walk(b, visit) {
      let n = 0;
      const rec = (i, chosen, prodP, prodEst) => {
        if (++n > BUDGET || prodEst > b.hi) return;
        if (chosen.length && prodEst >= b.lo) { visit(chosen, prodP, prodEst); return; }
        if (i >= cands.length || chosen.length >= MAX_LEGS) return;
        rec(i + 1, chosen, prodP, prodEst);
        for (const l of cands[i]) { chosen.push(l); rec(i + 1, chosen, prodP * l.p, prodEst * l.est); chosen.pop(); }
      };
      rec(0, [], 1, 1);
    }
    function best(b) {
      let bestP = 0; walk(b, (c, p) => { if (p > bestP) bestP = p; });
      if (!bestP) return null;
      let top = null;
      walk(b, (c, p, est) => {
        if (p < bestP * 0.98) return;
        const minP = Math.min(...c.map(l => l.p));
        const better = !top || c.length < top.legs.length || (c.length === top.legs.length && (minP > top.minP + 1e-9 || (Math.abs(minP - top.minP) <= 1e-9 && p > top.p)));
        if (better) top = { p, est, legs: c.slice(), minP };
      });
      return top;
    }
    // Biletele se fac pe rând. Un meci folosit deja păstrează aceeași alegere în biletele următoare,
    // ca biletele să nu se contrazică (de ex. „1X” pe un bilet și „X2” pe altul).
    const lock = new Map();
    const tickets = BANDS.map(b => {
      cands = pool.map(c => { const k = c[0].home + "|" + c[0].away; return lock.has(k) ? c.filter(l => l.mk === lock.get(k)) : c; });
      const t = best(b);
      if (!t) return { id: b.id, name: b.name, band: [b.lo, b.hi], legs: [], status: "lipsă", note: "Nu s-a găsit o combinație potrivită din meciurile rămase." };
      for (const l of t.legs) lock.set(l.home + "|" + l.away, l.mk);
      t.legs.sort((a, c) => a.utc.localeCompare(c.utc));
      return { id: b.id, name: b.name, band: [b.lo, b.hi],
        legs: t.legs.map(l => ({ utc: l.utc, comp: l.comp, home: l.home, away: l.away, mk: l.mk, p: r6(l.p), pm: l.pm == null ? null : r6(l.pm), src: l.src, fair: r6(l.fair), est: r6(l.est), real: l.real, res: null, score: null })),
        p: r6(t.p), fair: r6(t.legs.reduce((a, l) => a * l.fair, 1)), est: r6(t.est), status: "în joc" };
    });
    const source = all.some(c => c[0].src === "case") ? "cotele medii ale caselor" : "model";
    return { tickets, skipped, source, rules: { margin: M, pMin: P_MIN, estMin: EST_MIN, nMin: N_MIN, startMin, source } };
  }
  const api = { build, MARKETS, BANDS, key, CONST: { M, P_MIN, EST_MIN, N_MIN, MAX_LEGS, MAX_MATCHES } };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.TicketGen = api;
})(typeof window !== "undefined" ? window : null);
