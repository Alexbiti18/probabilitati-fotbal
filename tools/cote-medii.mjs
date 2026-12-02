// Pune în data/meciuri.json cotele medii ale caselor pentru meciurile zilei, din football-data.co.uk/fixtures.csv
// (1X2 și Peste/Sub 2.5; fișierul e actualizat de obicei marțea și vinerea, pentru ligile mari).
// Pentru fiecare meci găsit: m.market = { at, src, odds, p: șansele fără marjă pentru toate piețele, lam } și m.hint = cotele medii 1X2.
// Rulare: NODE_USE_ENV_PROXY=1 node tools/cote-medii.mjs [fișier]   (implicit data/meciuri.json)
import fs from "node:fs";
import path from "node:path";
import { ours } from "./nume-csv.mjs";
import { fitMarket, MARKETS } from "./calc.mjs";
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const mf = path.resolve(root, process.argv[2] || "data/meciuri.json"), M = JSON.parse(fs.readFileSync(mf, "utf8"));
const r = await fetch("https://football-data.co.uk/fixtures.csv"); if (!r.ok) throw new Error("fixtures.csv HTTP " + r.status);
const txt = Buffer.from(await r.arrayBuffer()).toString("latin1").replace(/^﻿|^ï»¿/, "");
const lines = txt.split(/\r?\n/).filter(Boolean), head = lines.shift().split(",").map(h => h.trim());
const rows = lines.map(l => { const v = l.split(","), o = {}; head.forEach((h, i) => o[h] = (v[i] ?? "").trim()); return o; });
const num = v => { const x = parseFloat(v); return x > 1 ? x : null; };
const now = new Date().toISOString(); let found = 0; const miss = [];
for (const m of M.matches) {
  const row = rows.find(x => ours(x.HomeTeam) === m.home && ours(x.AwayTeam) === m.away);
  if (!row) { miss.push(`${m.home} – ${m.away}`); continue; }
  const o1 = num(row.AvgH), ox = num(row.AvgD), o2 = num(row.AvgA), ov = num(row["Avg>2.5"]), un = num(row["Avg<2.5"]);
  if (!(o1 && ox && o2)) { miss.push(`${m.home} – ${m.away} (fără cote 1X2)`); continue; }
  const s = 1 / o1 + 1 / ox + 1 / o2, f = [1 / o1 / s, 1 / ox / s, 1 / o2 / s];
  const fo = ov && un ? (1 / ov) / (1 / ov + 1 / un) : null;
  const fit = fitMarket(f[0], f[1], f[2], fo), p = {};
  const rr = { p1: f[0], px: f[1], p2: f[2], gg: fit.r.gg, over: { ...fit.r.over, 2.5: fo ?? fit.r.over[2.5] } };
  for (const [k, fn] of Object.entries(MARKETS)) p[k] = Math.round(fn(rr) * 1e4) / 1e4;
  m.market = { at: now, src: "https://www.football-data.co.uk/", odds: { "1": o1, "X": ox, "2": o2, ...(ov ? { o25: ov } : {}), ...(un ? { u25: un } : {}) },
    b365: { "1": num(row.B365H), "X": num(row.B365D), "2": num(row.B365A) }, margin: Math.round((s - 1) * 1e4) / 1e4, p, lam: [Math.round(fit.h * 100) / 100, Math.round(fit.a * 100) / 100] };
  m.hint = { o1: String(o1), ox: String(ox), o2: String(o2) }; // explicația stă o singură dată, deasupra listei (ordine.js)
  found++;
}
fs.writeFileSync(mf, JSON.stringify(M, null, 1));
console.log(`cote medii găsite: ${found} din ${M.matches.length}`); if (miss.length) console.log("fără cote:", miss.join(" | "));
