// Adaugă în data/meciuri.json meciuri pe care football-data.org nu le are (SuperLiga, Europa League, Conference League, cupe).
// Rulare: node tools/adauga-meciuri.mjs fisier.json [lista]   (lista implicită: data/meciuri.json)
// fisier.json: { "matches": [ {"utc":"2026-12-03T17:30:00Z","comp":"sl","home":"FCSB","away":"Rapid","source":"https://..."} ] }
// comp = id-ul din teams.js (sl, cro, uel, uecl, facup, cdr, cit, dfb, cdf ...). Numele trebuie să fie exact cele din teams.js.
import fs from "node:fs";
import path from "node:path";
import { ALL } from "./nume.mjs";
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const inp = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const mf = path.resolve(root, process.argv[3] || "data/meciuri.json"), M = JSON.parse(fs.readFileSync(mf, "utf8"));
let added = 0;
for (const m of inp.matches || []) {
  const bad = [m.home, m.away].filter(t => !ALL.includes(t));
  if (bad.length) { console.log("SĂRIT (nume necunoscut):", bad.join(", "), "→ folosește numele din teams.js"); continue; }
  if (M.matches.some(x => x.home === m.home && x.away === m.away)) continue;
  M.matches.push({ utc: new Date(m.utc).toISOString(), comp: m.comp, home: m.home, away: m.away, status: "TIMED", ...(m.source ? { source: m.source } : {}) });
  added++;
}
M.matches.sort((a, b) => a.utc.localeCompare(b.utc));
fs.writeFileSync(mf, JSON.stringify(M, null, 1));
console.log(`adăugate: ${added}; total azi: ${M.matches.length}`);
