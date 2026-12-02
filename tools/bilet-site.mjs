// „Biletul site-ului”: UN bilet pe zi, cu cota totală între 2 și 4, ales după probabilitate.
// Intrare: un fișier JSON cu meciurile zilei și cotele caselor găsite (vezi exemplul de mai jos).
// Ieșire: data/bilet-site.json (o zi = un bilet; ziua existentă se înlocuiește doar cu --force).
// Reguli: fiecare selecție are șansă reală de cel puțin 50% și cotă de cel puțin 1.10; cota totală 2–4;
// dintre combinațiile cu șansa la cel mult 2% sub cea maximă se alege cea cu cele mai puține selecții.
// Șansa reală = cotele caselor fără marjă (1X2, Peste/Sub 2.5, GG/NG); restul piețelor din golurile așteptate potrivite pe cote.
// Rulare: node tools/bilet-site.mjs intrare.json [--force]
// intrare.json: { "day":"2026-12-03", "note":"…", "matches":[{ "utc":"…Z","comp":"epl","home":"…","away":"…",
//   "odds":{"1":1.73,"X":3.75,"2":4.6,"o25":1.8,"u25":2,"gg":1.8,"ng":1.95}, "src":["https://…"], "score":"2-0" }] }
import fs from "node:fs";
import path from "node:path";
import { root, fitMarket, gridProbs, MARKETS } from "./calc.mjs";
const LO = 2, HI = 4, P_MIN = 0.5, EST_MIN = 1.1, M = 0.06, MAX_LEGS = 5;
const r4 = x => Math.round(x * 1e4) / 1e4;
const WIN = { "1": (h, a) => h > a, "X": (h, a) => h === a, "2": (h, a) => h < a, "1X": (h, a) => h >= a, "X2": (h, a) => h <= a, "12": (h, a) => h !== a,
  o15: (h, a) => h + a >= 2, u15: (h, a) => h + a <= 1, o25: (h, a) => h + a >= 3, u25: (h, a) => h + a <= 2, o35: (h, a) => h + a >= 4, u35: (h, a) => h + a <= 3,
  gg: (h, a) => h > 0 && a > 0, ng: (h, a) => !(h > 0 && a > 0) };

export function marketOf(o) {
  const p = {};
  const pair = (a, b) => o[a] > 1 && o[b] > 1 ? (1 / o[a]) / (1 / o[a] + 1 / o[b]) : null;
  if (o["1"] > 1 && o.X > 1 && o["2"] > 1) {
    const s = 1 / o["1"] + 1 / o.X + 1 / o["2"], f = [1 / o["1"] / s, 1 / o.X / s, 1 / o["2"] / s], fo = pair("o25", "u25");
    const fit = fitMarket(f[0], f[1], f[2], fo);
    const rr = { p1: f[0], px: f[1], p2: f[2], gg: pair("gg", "ng") ?? fit.r.gg, over: { ...fit.r.over, 2.5: fo ?? fit.r.over[2.5] } };
    for (const [k, fn] of Object.entries(MARKETS)) p[k] = r4(fn(rr));
    return { p, lam: [r4(fit.h), r4(fit.a)], margin: r4(s - 1) };
  }
  for (const [k, v] of Object.entries(o)) if (v > 1) p[k] = r4(1 / v / (1 + M)); // o singură cotă: scădem marja presupusă
  return { p, lam: null, margin: null };
}

export function build(matches) {
  const cands = matches.map(m => {
    const mk = marketOf(m.odds || {});
    return Object.entries(mk.p).map(([k, p]) => {
      const real = m.odds && m.odds[k] > 1 ? m.odds[k] : null;
      return { utc: m.utc, comp: m.comp, home: m.home, away: m.away, mk: k, p, est: r4(real || 1 / p / (1 + M)), real: !!real };
    }).filter(l => l.p >= P_MIN && l.est >= EST_MIN);
  }).filter(c => c.length);
  const all = [];
  const rec = (i, ch, pp, oo) => {
    if (oo > HI) return;
    if (ch.length && oo >= LO) { all.push({ legs: ch.slice(), p: pp, est: oo }); return; }
    if (i >= cands.length || ch.length >= MAX_LEGS) return;
    rec(i + 1, ch, pp, oo);
    for (const l of cands[i]) { ch.push(l); rec(i + 1, ch, pp * l.p, oo * l.est); ch.pop(); }
  };
  rec(0, [], 1, 1);
  if (!all.length) return null;
  const bestP = Math.max(...all.map(t => t.p));
  const ok = all.filter(t => t.p >= bestP * 0.98).sort((a, b) => a.legs.length - b.legs.length || b.p - a.p);
  const t = ok[0];
  t.legs.sort((a, b) => a.utc.localeCompare(b.utc));
  return { legs: t.legs.map(l => ({ ...l, res: null, score: null })), p: r4(t.p), est: r4(t.est), status: "în joc" };
}

export function settle(day) {
  const t = day.ticket; if (!t) return;
  for (const l of t.legs) {
    const m = day.matches.find(x => x.home === l.home && x.away === l.away), s = m && m.score && String(m.score).match(/^(\d+)\s*-\s*(\d+)$/);
    if (!s) continue; l.score = `${s[1]}-${s[2]}`; l.res = WIN[l.mk](+s[1], +s[2]) ? "câștigat" : "pierdut";
  }
  t.status = t.legs.some(l => l.res === "pierdut") ? "pierdut" : t.legs.every(l => l.res === "câștigat") ? "câștigat" : "în joc";
}

if (process.argv[1] && process.argv[1].endsWith("bilet-site.mjs")) {
  const inp = JSON.parse(fs.readFileSync(process.argv[2], "utf8")), force = process.argv.includes("--force");
  const bf = path.join(root, "data", "bilet-site.json"), H = fs.existsSync(bf) ? JSON.parse(fs.readFileSync(bf, "utf8")) : { days: [] };
  const old = H.days.find(d => d.day === inp.day);
  if (old && old.ticket && !force) {
    old.matches.forEach(m => { const n = inp.matches.find(x => x.home === m.home && x.away === m.away); if (n && n.score) m.score = n.score; });
    settle(old); console.log(`${inp.day}: biletul există, am pus doar rezultatele → ${old.ticket.status}`);
  } else {
    const day = { day: inp.day, created: inp.created || new Date().toISOString(), ...(inp.note ? { note: inp.note } : {}), ...(inp.retro ? { retro: true } : {}),
      rules: { lo: LO, hi: HI, pMin: P_MIN, estMin: EST_MIN, margin: M },
      matches: inp.matches.map(m => ({ ...m, market: marketOf(m.odds || {}) })), ticket: inp.ticket || build(inp.matches) };
    settle(day);
    H.days = H.days.filter(d => d.day !== inp.day).concat(day).sort((a, b) => a.day.localeCompare(b.day));
    const t = day.ticket;
    console.log(`${inp.day}: ` + (t ? `cota ${t.est.toFixed(2)}, șansa ${(t.p * 100).toFixed(1)}%, ${t.status}\n  ` + t.legs.map(l => `${l.home} – ${l.away}: ${l.mk} ${(l.p * 100).toFixed(0)}% @${l.real ? "" : "~"}${l.est.toFixed(2)} ${l.res || ""} ${l.score || ""}`).join("\n  ") : "fără bilet"));
  }
  H.updated = new Date().toISOString();
  fs.writeFileSync(bf, JSON.stringify(H, null, 1));
}
