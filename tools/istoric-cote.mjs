// Face data/istoric.json pentru „Simulator → Testează o strategie”: meciurile din top 5 campionate pe ultimele sezoane,
// cu scorul și cotele medii ale caselor de dinainte de meci (football-data.co.uk).
// Rulare: NODE_USE_ENV_PROXY=1 node tools/istoric-cote.mjs [2425,2526,2627] [dosar-cu-csv]
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const SEASONS = (process.argv[2] || "2425,2526,2627").split(","), DIR = process.argv[3];
const LG = { E0: "Premier League", SP1: "La Liga", I1: "Serie A", D1: "Bundesliga", F1: "Ligue 1" };
const out = { updated: new Date().toISOString(), src: "football-data.co.uk (cotele medii ale caselor, înainte de meci)", leagues: LG,
  seasons: SEASONS.map(s => `20${s.slice(0, 2)}–${s.slice(2)}`), cols: ["data", "camp", "sezon", "gazde", "oaspeți", "gol gazde", "gol oaspeți", "1", "X", "2", "peste 2.5", "sub 2.5"], m: [] };
const num = v => { const x = parseFloat(v); return x > 1 ? Math.round(x * 100) / 100 : null; };
for (const [si, s] of SEASONS.entries()) for (const lg of Object.keys(LG)) {
  const txt = DIR ? fs.readFileSync(path.join(DIR, `${lg}-${s}.csv`), "utf8") : await (await fetch(`https://football-data.co.uk/mmz4281/${s}/${lg}.csv`)).text();
  const [head, ...rows] = txt.replace(/^﻿/, "").trim().split(/\r?\n/); const H = head.split(","), c = n => H.indexOf(n);
  for (const r of rows) {
    const v = r.split(","), g = k => v[c(k)];
    if (g("FTHG") === "" || g("FTHG") === undefined) continue;
    const [d, mo, y] = g("Date").split("/"), date = `${y.length === 2 ? "20" + y : y}-${mo}-${d}`;
    const o = ["H", "D", "A"].map(k => num(g("Avg" + k)) || num(g("B365" + k)));
    if (o.some(x => !x)) continue; // fără cote 1X2 nu se poate juca
    out.m.push([date, lg, si, g("HomeTeam"), g("AwayTeam"), +g("FTHG"), +g("FTAG"), ...o, num(g("Avg>2.5")) || num(g("B365>2.5")), num(g("Avg<2.5")) || num(g("B365<2.5"))]);
  }
}
out.m.sort((a, b) => a[0].localeCompare(b[0]));
fs.writeFileSync(path.join(root, "data", "istoric.json"), JSON.stringify(out));
console.log("meciuri:", out.m.length, "de la", out.m[0][0], "la", out.m.at(-1)[0], "·", (fs.statSync(path.join(root, "data", "istoric.json")).size / 1024).toFixed(0), "KB");
