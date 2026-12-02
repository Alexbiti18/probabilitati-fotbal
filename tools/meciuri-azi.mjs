// Scrie în data/meciuri.json meciurile dintr-o zi (implicit azi, ora României) din competițiile acoperite de football-data.org.
// Rulare: NODE_USE_ENV_PROXY=1 node tools/meciuri-azi.mjs [AAAA-LL-ZZ] [fișier]   (fișier implicit: data/meciuri.json; pentru zilele următoare: data/zile/AAAA-LL-ZZ.json)
import fs from "node:fs";
import path from "node:path";
import { ourName } from "./nume.mjs";
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const TOKEN = process.env.FD_TOKEN || "proxy-injected";
const COMP = { PL: "epl", PD: "liga", SA: "seriea", BL1: "bund", FL1: "l1", CL: "ucl" };
const ro = d => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Bucharest" }).format(d); // AAAA-LL-ZZ
const day = process.argv[2] || ro(new Date());
const next = new Date(Date.parse(day + "T12:00:00Z") + 86400000).toISOString().slice(0, 10);
const r = await fetch(`https://api.football-data.org/v4/matches?dateFrom=${day}&dateTo=${next}`, { headers: { "X-Auth-Token": TOKEN } });
const j = await r.json(); if (!r.ok) throw new Error(`HTTP ${r.status} ${j.message || ""}`);
const matches = [], skipped = [];
for (const m of j.matches || []) {
  if (ro(new Date(m.utcDate)) !== day) continue;
  const comp = COMP[m.competition.code], home = ourName(m.homeTeam), away = ourName(m.awayTeam);
  if (!comp || !home || !away) { skipped.push(`${m.competition.code}: ${m.homeTeam.name} – ${m.awayTeam.name}`); continue; }
  matches.push({ utc: m.utcDate, comp, home, away, status: m.status });
}
matches.sort((a, b) => a.utc.localeCompare(b.utc));
const out = path.resolve(root, process.argv[3] || "data/meciuri.json"); fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify({ day, updated: new Date().toISOString(), source: "https://www.football-data.org/", matches }, null, 1));
console.log(`${day}: ${matches.length} meciuri`); if (skipped.length) console.log("sărite:", skipped.join(" | "));
