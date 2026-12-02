// Pune echipele de start ale unui meci în data/meciuri.json (pagina „Meciurile de azi”)
// și în data/echipe-date.json (fișa fiecărei echipe).
// Rulare: node tools/seteaza-echipe.mjs fisier.json
// fisier.json: { "home":"Real Sociedad", "away":"Real Madrid", "status":"oficial"|"probabil",
//   "homeXI":{"formation":"","players":[["GK","Nume"],...]}, "awayXI":{...}, "sources":["https://..."], "note":"" }
// Opțional: "checks":["2026-12-02T18:35:00Z",...] actualizează lista verificărilor programate.
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const inp = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const now = new Date().toISOString();
const mf = path.join(root, "data", "meciuri.json"), tf = path.join(root, "data", "echipe-date.json");
const M = JSON.parse(fs.readFileSync(mf, "utf8")), T = JSON.parse(fs.readFileSync(tf, "utf8"));
M.lineupChecked = now;
if (Array.isArray(inp.checks)) M.lineupChecks = inp.checks;
if (inp.home) {
  const m = M.matches.find(x => x.home === inp.home && x.away === inp.away);
  if (!m) throw new Error("meciul nu e în data/meciuri.json: " + inp.home + " – " + inp.away);
  m.lineups = { status: inp.status || "oficial", at: now, home: inp.homeXI, away: inp.awayXI, sources: inp.sources || [], note: inp.note || "" };
  for (const [team, xi] of [[inp.home, inp.homeXI], [inp.away, inp.awayXI]]) {
    if (!T[team] || !xi) continue;
    T[team].lineup = { match: `${inp.home} – ${inp.away}`, date: M.day, formation: xi.formation || "", confirmed: inp.status !== "probabil",
      players: xi.players, note: inp.note || "", source: inp.sources || [] };
  }
  fs.writeFileSync(tf, JSON.stringify(T, null, 1));
}
fs.writeFileSync(mf, JSON.stringify(M, null, 1));
console.log("ok", inp.home ? inp.home + " – " + inp.away : "(doar verificarea)", now);
