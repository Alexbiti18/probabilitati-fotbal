// Face „Biletele zilei”: 3 bilete (cota ~2, cota 3–4, cota 6+) din meciurile din data/meciuri.json care n-au început,
// alegând selecțiile cu cea mai mare probabilitate (nu cotele mari). Le adaugă în istoricul data/bilete.json.
// Șansele: din cotele medii ale caselor (m.market, pus de cote-medii.mjs), care în testul pe 2.111 meciuri au fost mai precise
// decât modelul; doar unde lipsesc cotele se folosește modelul. Calculul e în bilete.js (același ca în pagină).
// Rulare: node tools/bilete-zilei.mjs [--force] [--note=text]   (--force refă biletele zilei dacă există deja)
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { root, computeFor } from "./calc.mjs";
const TG = createRequire(import.meta.url)(path.join(root, "bilete.js"));
const mf = path.join(root, "data", "meciuri.json"), bf = path.join(root, "data", "bilete.json");
const day = JSON.parse(fs.readFileSync(mf, "utf8")), H = fs.existsSync(bf) ? JSON.parse(fs.readFileSync(bf, "utf8")) : { days: [] };
if (H.days.some(d => d.day === day.day) && !process.argv.includes("--force")) { console.log(`Biletele pentru ${day.day} există deja (folosește --force ca să le refaci).`); process.exit(0); }
const { tickets, skipped, rules } = TG.build(day.matches, m => computeFor(m.comp, m.home, m.away), { startMin: 30 });
H.days = H.days.filter(d => d.day !== day.day);
const note = (process.argv.find(a => a.startsWith("--note=")) || "").slice(7);
H.days.unshift({ day: day.day, created: new Date().toISOString(), rules: { ...rules, n: 38 }, ...(note ? { note } : {}), skipped, tickets });
H.updated = new Date().toISOString();
fs.writeFileSync(bf, JSON.stringify(H, null, 1));
for (const t of tickets) console.log(`${t.name}: ${t.legs.length} selecții, cotă ${t.est ? t.est.toFixed(2) : "–"}, șansa ${t.p ? (t.p * 100).toFixed(1) + "%" : "–"}\n  ` + t.legs.map(l => `${l.home} – ${l.away}: ${l.mk} (${(l.p * 100).toFixed(0)}% ${l.src}, ${l.real ? "" : "~"}${l.est.toFixed(2)})`).join("\n  "));
if (skipped.length) console.log("sărite:", skipped.join(" | "));
