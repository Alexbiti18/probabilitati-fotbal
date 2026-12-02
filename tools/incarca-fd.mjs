// Încarcă din football-data.org (plan gratuit) ultimele N meciuri ale fiecărei echipe din teams.js,
// din toate competițiile acoperite (ligă + Champions League), și le scrie în data/echipe-date.json.
// Doar scoruri: xG, cornere și galbene rămân goale (null), cu excepția celor deja existente în fișier pentru aceeași dată.
// Rulare: NODE_USE_ENV_PROXY=1 node tools/incarca-fd.mjs [N=10]   (N=20 adaugă și sezonul trecut: 16 cereri)
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const T = require(path.join(root, "teams.js"));
const N = +(process.argv[2] || 10);
const TOKEN = process.env.FD_TOKEN || "proxy-injected"; // proxy-ul mediului înlocuiește valoarea
const COMPS = [["PL", "Premier League"], ["PD", "La Liga"], ["SA", "Serie A"], ["BL1", "Bundesliga"], ["FL1", "Ligue 1"],
  ["CL", "Champions League"], ["PPL", "Primeira Liga"], ["DED", "Eredivisie"]];

import { ALL, ourName } from "./nume.mjs";

let calls = 0;
async function fd(p) {
  calls++;
  const r = await fetch("https://api.football-data.org/v4" + p, { headers: { "X-Auth-Token": TOKEN } });
  const j = await r.json().catch(() => ({}));
  await new Promise(s => setTimeout(s, 7000)); // plan gratuit: 10 cereri/minut
  if (!r.ok) throw new Error(`HTTP ${r.status} ${j.message || ""}`);
  return j;
}

const byTeam = new Map(); // nume nostru -> listă meciuri
const unmatched = new Set(); const report = [];
// Pentru mai mult de 10 meciuri, la începutul sezonului e nevoie și de sezonul trecut.
const JOBS = COMPS.map(c => [...c, ""]).concat(N > 10 ? COMPS.map(c => [...c, `&season=${T.SEASON - 1}`]) : []);
for (const [code, label, season] of JOBS) {
  let j;
  try { j = await fd(`/competitions/${code}/matches?status=FINISHED${season}`); }
  catch (e) { report.push(`${label}: EROARE ${e.message}`); continue; }
  let used = 0;
  for (const m of j.matches || []) {
    const ft = m.score && (m.score.regularTime || m.score.fullTime);
    if (!ft || ft.home === null) continue;
    const H = ourName(m.homeTeam), A = ourName(m.awayTeam);
    for (const [me, op, home, teamObj] of [[H, A, true, m.homeTeam], [A, H, false, m.awayTeam]]) {
      if (!me) { if (["PL", "PD", "SA", "BL1", "FL1"].includes(code)) unmatched.add(teamObj.name); continue; }
      (byTeam.get(me) || byTeam.set(me, []).get(me)).push({
        date: m.utcDate.slice(0, 10), comp: label, opp: op || (home ? m.awayTeam : m.homeTeam).shortName || (home ? m.awayTeam : m.homeTeam).name,
        venue: home ? "H" : "A", gf: home ? ft.home : ft.away, ga: home ? ft.away : ft.home,
        xg: null, xga: null, cf: null, ca: null, yc: null
      });
      used++;
    }
  }
  report.push(`${label}${season ? " (sezonul trecut)" : ""}: ${(j.matches || []).length} meciuri terminate`);
}

const outFile = path.join(root, "data", "echipe-date.json");
const out = fs.existsSync(outFile) ? JSON.parse(fs.readFileSync(outFile, "utf8")) : {};
const today = new Date().toISOString().slice(0, 10);
let teams = 0;
for (const [name, list] of byTeam) {
  list.sort((a, b) => b.date.localeCompare(a.date));
  const seen = new Set(); const ms = [];
  for (const m of list) { const k = m.date + m.opp; if (seen.has(k)) continue; seen.add(k); ms.push(m); if (ms.length >= N) break; }
  const prev = out[name];
  let merged = 0;
  if (prev && Array.isArray(prev.matches)) // păstrează xG/cornere/galbene găsite anterior pentru aceeași dată
    for (const m of ms) { const p = prev.matches.find(x => x.date === m.date); if (p) { let any = false; for (const k of ["xg", "xga", "cf", "ca", "yc"]) if (p[k] !== null && p[k] !== undefined) { m[k] = p[k]; any = true; } if (any) merged++; } }
  const comps = [...new Set(ms.map(m => m.comp))].join(", ");
  out[name] = {
    updated: today,
    source: [...new Set(["https://www.football-data.org/", ...((prev && prev.source) || [])])],
    matches: ms,
    injuries: (prev && prev.injuries) || [],
    ...(prev && prev.lineup ? { lineup: prev.lineup } : {}),
    note: `Ultimele ${ms.length} meciuri (${comps}), scoruri din football-data.org. Fără xG, cornere și galbene pe meci, în afara celor completate separat.` + (merged ? ` Pentru ${merged} dintre ele, xG/cornere/galbene au fost completate din căutări web (ESPN și alte surse).` : "")
  };
  teams++;
}
fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
console.log(report.join("\n"));
console.log(`echipe actualizate: ${teams} | cereri: ${calls}`);
if (unmatched.size) console.log("NEPOTRIVITE (ligi principale):", [...unmatched].join(" | "));
const missing = ALL.filter(t => !out[t]);
console.log(`fără date (${missing.length}):`, missing.join(", "));
