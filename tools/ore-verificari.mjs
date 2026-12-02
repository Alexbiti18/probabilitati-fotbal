// Calculează orele la care trebuie căutate echipele de start pentru meciurile din data/meciuri.json
// și le scrie în câmpul lineupChecks (pagina le afișează).
// Meciurile care încep la cel mult 20 de minute unul de altul intră în aceeași verificare,
// programată cu 55 de minute înainte de ultimul start din grup (echipele apar de obicei cu 60 de minute înainte).
// Rulare: node tools/ore-verificari.mjs   → afișează JSON: [{ "at": "...Z", "ro": "HH:MM", "matches": ["A – B", ...] }]
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const mf = path.join(root, "data", "meciuri.json"), M = JSON.parse(fs.readFileSync(mf, "utf8"));
const now = Date.now(), ro = t => new Intl.DateTimeFormat("ro-RO", { timeZone: "Europe/Bucharest", hour: "2-digit", minute: "2-digit" }).format(new Date(t));
const todo = M.matches.filter(m => !(m.lineups && m.lineups.status !== "probabil")).map(m => ({ k: Date.parse(m.utc), name: `${m.home} – ${m.away}` }))
  .filter(m => m.k - 35 * 60000 > now).sort((a, b) => a.k - b.k);
const groups = [];
for (const m of todo) { const g = groups[groups.length - 1]; if (g && m.k - g.first <= 20 * 60000) { g.last = m.k; g.matches.push(m.name); } else groups.push({ first: m.k, last: m.k, matches: [m.name] }); }
const slots = groups.map(g => { const at = Math.max(g.last - 55 * 60000, now + 60000); return { at: new Date(at).toISOString().replace(/\.\d+Z$/, "Z"), ro: ro(at), matches: g.matches }; });
M.lineupChecks = slots.map(s => s.at);
fs.writeFileSync(mf, JSON.stringify(M, null, 1));
console.log(JSON.stringify(slots, null, 1));
