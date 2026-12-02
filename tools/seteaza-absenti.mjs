// Înlocuiește lista de absenți a unor echipe în data/echipe-date.json.
// Rulare: node tools/seteaza-absenti.mjs fisier.json
// fisier.json: { "Real Madrid": { "injuries": [ {"player":"Nume","pos":"ATK|MID|DEF|GK","impact":0|1|2,"reason":"accidentare","out":true} ],
//                                 "sources": ["https://..."] }, ... }
// impact: 2 = jucător cheie, 1 = titular, 0 = rezervă. out:false = incert (afișat, dar nu scade forța).
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const inp = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const tf = path.join(root, "data", "echipe-date.json"), T = JSON.parse(fs.readFileSync(tf, "utf8"));
const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Bucharest" }).format(new Date());
for (const [team, v] of Object.entries(inp)) {
  if (!T[team]) { console.log("SĂRIT (echipa nu are date):", team); continue; }
  const list = (v.injuries || []).filter(x => x && x.player).map(x => ({ player: String(x.player), pos: x.pos || "?", impact: [0, 1, 2].includes(x.impact) ? x.impact : 1, reason: x.reason || "", out: x.out !== false }));
  T[team].injuries = list; T[team].injuriesUpdated = today;
  if (Array.isArray(v.sources)) T[team].source = [...new Set([...(T[team].source || []), ...v.sources])];
  console.log(`${team}: ${list.length} absenți (${list.filter(x => x.out).length} siguri)`);
}
fs.writeFileSync(tf, JSON.stringify(T, null, 1));
