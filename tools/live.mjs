#!/usr/bin/env node
/* Live: scor, pauză, goluri, cartonașe și schimbări pentru meciurile zilei, de la ESPN (API public, fără cheie, neoficial).
   node tools/live.mjs           → o citire, scrie data/live.json
   node tools/live.mjs --watch   → citește la 75 s (la 5 min când nu se joacă nimic); tipărește „SCHIMBARE …” când s-a schimbat
                                   ceva (cel mult o dată la 2 min) și „GATA” când s-au terminat toate meciurile.
   Claude urcă data/live.json în baza de date a paginii, la documentul live/azi (vezi CITESTE.md, pasul 10). */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(root, "data/live.json");
const LG = { epl: ["eng.1", "Premier League"], liga: ["esp.1", "La Liga"], seriea: ["ita.1", "Serie A"], bund: ["ger.1", "Bundesliga"],
  l1: ["fra.1", "Ligue 1"], ucl: ["uefa.champions", "Liga Campionilor"], ro: ["rou.1", "SuperLiga"] };
const TYPES = [[/own goal/i, "og"], [/penalty - scored/i, "pen"], [/^goal/i, "g"], [/penalty - (missed|saved)/i, "pm"],
  [/red card/i, "r"], [/yellow card/i, "y"], [/substitution/i, "s"], [/^halftime/i, "ht"]];
const watch = process.argv.includes("--watch");
// legătura cu meciurile de pe prima pagină: aceeași ligă, aceeași oră (±20 min) și numele care se potrivesc
const STOP = new Set(["fc", "afc", "cf", "sc", "ac", "as", "ss", "us", "rc", "cd", "ud", "sd", "club", "de", "la", "the", "and", "calcio", "hove", "albion"]);
const toks = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(t => t.length >= 3 && !STOP.has(t));
const same = (a, b) => toks(a).some(x => toks(b).some(y => x.slice(0, 4) === y.slice(0, 4)));
function ourKey(ours, lg, m) {
  const c = ours.filter(o => o.comp === (lg === "ro" ? "sl" : lg) && Math.abs(Date.parse(o.utc) - Date.parse(m.utc)) <= 20 * 60000);
  const hit = c.find(o => same(o.home, m.h) && same(o.away, m.a)) || (c.length === 1 && (same(c[0].home, m.h) || same(c[0].away, m.a)) ? c[0] : null);
  return hit ? hit.home + "|" + hit.away : null;
}
const day = (process.argv.find(a => /^\d{4}-\d{2}-\d{2}$/.test(a))) ||
  (j => j.date || j.day)(JSON.parse(fs.readFileSync(path.join(root, "data/meciuri.json"), "utf8")));

async function get(url) {
  const r = await fetch(url, { headers: { "user-agent": "Mozilla/5.0" } });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json();
}
const base = lg => `https://site.api.espn.com/apis/site/v2/sports/soccer/${LG[lg][0]}`;
const final = new Map(); // id → evenimentele unui meci terminat (nu se mai cer din nou)
try { for (const m of JSON.parse(fs.readFileSync(OUT, "utf8")).m || []) if (m.st === "post" && m.ev) final.set(m.id, m.ev); } catch {}

async function read() {
  const out = [];
  let ours = [];
  try { ours = JSON.parse(fs.readFileSync(path.join(root, "data/meciuri.json"), "utf8")).matches || []; } catch {}
  for (const lg of Object.keys(LG)) {
    let sb;
    try { sb = await get(`${base(lg)}/scoreboard?dates=${day.replace(/-/g, "")}`); } catch (e) { console.error(lg, e.message); continue; }
    for (const e of sb.events || []) {
      const c = e.competitions[0], H = c.competitors.find(x => x.homeAway === "home"), A = c.competitors.find(x => x.homeAway === "away");
      const st = e.status.type.state, ls = x => (x.linescores || [])[0];
      const m = { id: e.id, lg, ln: LG[lg][1], utc: e.date, st, sn: e.status.type.name.replace("STATUS_", ""), per: e.status.period,
        sec: Math.round(e.status.clock || 0), clk: e.status.displayClock, h: H.team.displayName, a: A.team.displayName,
        hs: +H.score || 0, as: +A.score || 0, ht: null, ev: [] };
      m.k = ourKey(ours, lg, { utc: e.date, h: m.h, a: m.a });
      if (st !== "pre") {
        if (final.has(m.id) && st === "post") m.ev = final.get(m.id);
        else {
          try {
            const sm = await get(`${base(lg)}/summary?event=${e.id}`);
            for (const k of sm.keyEvents || []) {
              const t = (TYPES.find(([re]) => re.test(k.type?.text || "")) || [])[1];
              if (!t) continue;
              const ps = (k.participants || []).map(p => p.athlete?.displayName).filter(Boolean);
              m.ev.push([k.clock?.displayValue || "", t, k.team?.id === H.team.id ? "h" : k.team?.id === A.team.id ? "a" : "", ps[0] || "", ps[1] || ""]);
            }
          } catch (err) { console.error(m.h, err.message); }
          if (st === "post" && m.ev.length) final.set(m.id, m.ev);
        }
        // pauza: scorul primei reprize de la ESPN; altfel, golurile de dinaintea evenimentului „Halftime”
        if (ls(H) && ls(A) && (m.per > 1 || m.sn === "HALFTIME" || st === "post")) m.ht = [+ls(H).value || 0, +ls(A).value || 0];
        else { const i = m.ev.findIndex(x => x[1] === "ht"); if (i >= 0) m.ht = m.ev.slice(0, i).reduce((s, x) => (/^(g|pen|og)$/.test(x[1]) && x[2] ? (s[x[2] === "h" ? 0 : 1]++, s) : s), [0, 0]); }
      }
      out.push(m);
    }
  }
  out.sort((x, y) => x.utc.localeCompare(y.utc) || x.h.localeCompare(y.h));
  return { updated: new Date().toISOString(), day, src: "ESPN", m: out };
}

const sig = d => JSON.stringify(d.m.map(({ sec, clk, ...r }) => r)); // ce contează, fără ceasul care merge în fiecare minut
const short = d => d.m.filter(m => m.st !== "pre").map(m => `${m.h} ${m.hs}-${m.as} ${m.a} (${m.st === "post" ? "final" : m.sn === "HALFTIME" ? "pauză" : m.clk})`).join("; ");

if (!watch) {
  const d = await read();
  fs.writeFileSync(OUT, JSON.stringify(d));
  console.log(`${d.m.length} meciuri, ${d.m.filter(m => m.st === "in").length} în desfășurare → data/live.json`);
} else {
  let sent = "", lastEmit = 0;
  for (;;) {
    let d;
    try { d = await read(); } catch (e) { console.error(e.message); await new Promise(r => setTimeout(r, 60000)); continue; }
    fs.writeFileSync(OUT, JSON.stringify(d));
    const s = sig(d), done = d.m.length && d.m.every(m => m.st === "post" || /POSTPONED|CANCELED|ABANDONED/.test(m.sn));
    if (s !== sent && (Date.now() - lastEmit >= 120000 || done)) { sent = s; lastEmit = Date.now(); console.log(`SCHIMBARE ${short(d)}`); }
    if (done) { console.log("GATA toate meciurile s-au terminat"); break; }
    const live = d.m.some(m => m.st === "in"), soon = d.m.some(m => m.st === "pre" && Date.parse(m.utc) - Date.now() < 10 * 60000);
    await new Promise(r => setTimeout(r, live || soon ? 75000 : 300000));
  }
}
