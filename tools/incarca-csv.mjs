// Completează din football-data.co.uk (fișiere CSV gratuite):
//  - pentru Premier League, La Liga, Serie A, Bundesliga, Ligue 1: cornerele (cf/ca) și galbenele (yc) fiecărui meci deja încărcat;
//  - pentru SuperLiga României: ultimele N meciuri ale fiecărei echipe (doar scorul; fișierul nu are cornere/cartonașe).
// Rulare: node tools/incarca-csv.mjs [N=38]      (proxy-ul mediului trebuie să permită www.football-data.co.uk)
// Test fără internet: CSV_DIR=dosar node tools/incarca-csv.mjs  (citește E0-2627.csv, ROU.csv etc. din dosar)
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const T = require(path.join(root, "teams.js"));
const N = +(process.argv[2] || 38);
const S = T.SEASON % 100, CUR = `${S}${S + 1}`, PREV = `${S - 1}${S}`; // 2026 -> "2627", "2526"
const LEAGUES = [["E0", "epl"], ["SP1", "liga"], ["I1", "seriea"], ["D1", "bund"], ["F1", "l1"]];
const BASE = "https://football-data.co.uk/"; // www. redirecționează aici

import { ALL, ours } from "./nume-csv.mjs";
async function getCsv(file) {
  if (process.env.CSV_DIR) { const f = path.join(process.env.CSV_DIR, file.replace(/\//g, "-")); return fs.existsSync(f) ? fs.readFileSync(f, "latin1") : null; }
  const r = await fetch(BASE + file); if (!r.ok) throw new Error(`${file}: HTTP ${r.status}`);
  return Buffer.from(await r.arrayBuffer()).toString("latin1");
}
function parse(txt) {
  const lines = txt.replace(/^﻿/, "").split(/\r?\n/).filter(l => l.trim());
  const head = lines.shift().split(",").map(h => h.trim());
  return lines.map(l => { const v = l.split(","); const o = {}; head.forEach((h, i) => o[h] = (v[i] ?? "").trim()); return o; });
}
const iso = d => { const m = String(d).match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/); if (!m) return null; const y = m[3].length === 2 ? "20" + m[3] : m[3]; return `${y}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`; };
const days = (a, b) => Math.abs(Date.parse(a) - Date.parse(b)) / 86400000;
const int = v => { const x = parseInt(v, 10); return isFinite(x) ? x : null; };

const outFile = path.join(root, "data", "echipe-date.json");
const out = JSON.parse(fs.readFileSync(outFile, "utf8"));
const report = [], unmatched = new Set();
let filled = 0, rowsSeen = 0;
for (const [code, cid] of LEAGUES) for (const season of [CUR, PREV]) {
  let txt; try { txt = await getCsv(`mmz4281/${season}/${code}.csv`); } catch (e) { report.push(`${code} ${season}: EROARE ${e.message}`); continue; }
  if (!txt) { report.push(`${code} ${season}: lipsă`); continue; }
  const rows = parse(txt); let here = 0;
  for (const r of rows) {
    const date = iso(r.Date), hg = int(r.FTHG), ag = int(r.FTAG); if (!date || hg === null) continue; rowsSeen++;
    const H = ours(r.HomeTeam), A = ours(r.AwayTeam);
    if (season === CUR) { if (!H) unmatched.add(r.HomeTeam); if (!A) unmatched.add(r.AwayTeam); }
    const st = { HC: int(r.HC), AC: int(r.AC), HY: int(r.HY), AY: int(r.AY) };
    for (const [team, venue, gf, ga, cf, ca, yc] of [[H, "H", hg, ag, st.HC, st.AC, st.HY], [A, "A", ag, hg, st.AC, st.HC, st.AY]]) {
      if (!team || !out[team] || !Array.isArray(out[team].matches)) continue;
      const m = out[team].matches.find(x => x.venue === venue && x.gf === gf && x.ga === ga && days(x.date, date) <= 1);
      if (!m) continue;
      if (cf !== null) m.cf = cf; if (ca !== null) m.ca = ca; if (yc !== null) m.yc = yc;
      here++; filled++;
    }
  }
  report.push(`${code} ${season}: ${rows.length} rânduri, ${here} meciuri completate`);
}
// SuperLiga României: rezultatele din fișierul „new/ROU.csv”
const SL = T.COMPS.find(c => c.id === "sl"), slTeams = SL ? SL.groups.flatMap(g => g[1]) : [];
try {
  const txt = await getCsv("new/ROU.csv");
  if (!txt) report.push("ROU: lipsă");
  else {
    const rows = parse(txt), by = new Map(), last = rows.map(r => r.Season).filter(Boolean).sort().pop();
    for (const r of rows) {
      const date = iso(r.Date), hg = int(r.HG), ag = int(r.AG); if (!date || hg === null || ag === null) continue;
      const H = ours(r.Home, slTeams), A = ours(r.Away, slTeams);
      if (r.Season === last) { if (!H) unmatched.add("RO: " + r.Home); if (!A) unmatched.add("RO: " + r.Away); }
      for (const [me, op, opRaw, venue, gf, ga] of [[H, A, r.Away, "H", hg, ag], [A, H, r.Home, "A", ag, hg]])
        if (me) (by.get(me) || by.set(me, []).get(me)).push({ date, comp: "SuperLiga", opp: op || opRaw, venue, gf, ga, xg: null, xga: null, cf: null, ca: null, yc: null });
    }
    let n = 0;
    for (const [team, list] of by) {
      list.sort((a, b) => b.date.localeCompare(a.date)); const ms = list.slice(0, N), prev = out[team];
      out[team] = { updated: new Date().toISOString().slice(0, 10), source: [BASE], matches: ms, injuries: (prev && prev.injuries) || [],
        ...(prev && prev.lineup ? { lineup: prev.lineup } : {}),
        note: `Ultimele ${ms.length} meciuri din SuperLiga (football-data.co.uk). Doar scoruri: fișierul nu are cornere și cartonașe pentru România.` };
      n++;
    }
    report.push(`ROU: ${rows.length} rânduri, ${n} echipe din SuperLiga actualizate (cel mai recent meci: ${[...by.values()].flat().map(m => m.date).sort().pop() || "–"})`);
  }
} catch (e) { report.push("ROU: EROARE " + e.message); }

fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
console.log(report.join("\n"));
console.log(`meciuri completate cu cornere/galbene: ${filled} (din ${rowsSeen} rânduri citite)`);
const top = [...unmatched].filter(x => !/^RO: /.test(x) || slTeams.length);
if (top.length) console.log("NEPOTRIVITE (adaugă în ALIAS dacă e o echipă de-a noastră):", top.join(" | "));
