// Verifică biletele din data/bilete.json cu rezultatele finale de la football-data.org (scorul după 90 de minute).
// Meciurile pe care football-data.org nu le are (ex. SuperLiga) se pot da de mână: node tools/verifica-bilete.mjs scoruri.json
// scoruri.json: { "FCSB|Rapid": "2-1" }
// Scrie și data/rezultate.json (scorurile meciurilor din data/meciuri.json), din care Simulatorul închide pariurile virtuale.
// Rulare: NODE_USE_ENV_PROXY=1 node tools/verifica-bilete.mjs [scoruri.json]
import fs from "node:fs";
import path from "node:path";
import { ourName } from "./nume.mjs";
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const TOKEN = process.env.FD_TOKEN || "proxy-injected";
const bf = path.join(root, "data", "bilete.json"); if (!fs.existsSync(bf)) { console.log("nu există bilete"); process.exit(0); }
const H = JSON.parse(fs.readFileSync(bf, "utf8"));
const manual = process.argv[2] ? JSON.parse(fs.readFileSync(process.argv[2], "utf8")) : {};
const WIN = { "1": (h, a) => h > a, "X": (h, a) => h === a, "2": (h, a) => h < a, "1X": (h, a) => h >= a, "X2": (h, a) => h <= a, "12": (h, a) => h !== a,
  o15: (h, a) => h + a >= 2, u15: (h, a) => h + a <= 1, o25: (h, a) => h + a >= 3, u25: (h, a) => h + a <= 2, o35: (h, a) => h + a >= 4, u35: (h, a) => h + a <= 3,
  gg: (h, a) => h > 0 && a > 0, ng: (h, a) => !(h > 0 && a > 0) };
const open = H.days.filter(d => d.tickets.some(t => t.status === "în joc"));
const mf = path.join(root, "data", "meciuri.json"), DAY = fs.existsSync(mf) ? JSON.parse(fs.readFileSync(mf, "utf8")) : { matches: [] };
const days = [...new Set([...open.map(d => d.day), ...(DAY.day ? [DAY.day] : [])])];
const scores = {}; // "gazde|oaspeți" -> [h, a]
for (const [k, v] of Object.entries(manual)) { const m = String(v).match(/^(\d+)\s*-\s*(\d+)$/); if (m) scores[k] = [+m[1], +m[2]]; }
for (const day of days) { const d = { day };
  const next = new Date(Date.parse(d.day + "T12:00:00Z") + 86400000).toISOString().slice(0, 10);
  const prev = new Date(Date.parse(d.day + "T12:00:00Z") - 86400000).toISOString().slice(0, 10);
  try {
    const r = await fetch(`https://api.football-data.org/v4/matches?dateFrom=${prev}&dateTo=${next}`, { headers: { "X-Auth-Token": TOKEN } });
    const j = await r.json(); if (!r.ok) throw new Error(`HTTP ${r.status} ${j.message || ""}`);
    for (const m of j.matches || []) {
      if (m.status !== "FINISHED") continue;
      const ft = m.score && (m.score.regularTime || m.score.fullTime); if (!ft || ft.home === null) continue;
      const h = ourName(m.homeTeam), a = ourName(m.awayTeam); if (h && a) scores[`${h}|${a}`] = [ft.home, ft.away];
    }
  } catch (e) { console.log(`${d.day}: EROARE la rezultate: ${e.message}`); }
}
let changed = 0;
for (const d of open) for (const t of d.tickets) {
  if (t.status !== "în joc") continue;
  for (const l of t.legs) { const s = scores[`${l.home}|${l.away}`]; if (!s || l.res) continue; l.score = `${s[0]}-${s[1]}`; l.res = WIN[l.mk](s[0], s[1]) ? "câștigat" : "pierdut"; changed++; }
  if (t.legs.some(l => l.res === "pierdut")) t.status = "pierdut"; else if (t.legs.length && t.legs.every(l => l.res === "câștigat")) t.status = "câștigat";
}
// rezultatele pentru Simulator: „Gazde|Oaspeți|zi UTC” -> „2-1”, păstrate 60 de zile
const rf = path.join(root, "data", "rezultate.json"), R = fs.existsSync(rf) ? JSON.parse(fs.readFileSync(rf, "utf8")) : { res: {} };
for (const m of DAY.matches) { const s = scores[`${m.home}|${m.away}`]; if (s) R.res[`${m.home}|${m.away}|${m.utc.slice(0, 10)}`] = `${s[0]}-${s[1]}`; }
const cut = new Date(Date.now() - 60 * 86400000).toISOString().slice(0, 10);
for (const k of Object.keys(R.res)) if (k.split("|")[2] < cut) delete R.res[k];
R.updated = new Date().toISOString(); fs.writeFileSync(rf, JSON.stringify(R, null, 1));
console.log("rezultate pentru simulator:", DAY.matches.filter(m => scores[`${m.home}|${m.away}`]).length, "din", DAY.matches.length, "meciuri de azi");
H.updated = new Date().toISOString();
fs.writeFileSync(bf, JSON.stringify(H, null, 1));
for (const d of open) console.log(d.day + ": " + d.tickets.map(t => `${t.name} → ${t.status} (${t.legs.map(l => l.res ? (l.res === "câștigat" ? "✓" : "✗") : "·").join("")})`).join(" | "));
console.log("selecții verificate acum:", changed);
