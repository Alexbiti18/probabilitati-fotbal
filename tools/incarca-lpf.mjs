// Cornerele și cartonașele galbene din SuperLiga, de pe lpf.ro (site-ul oficial al ligii; datele sunt de la Hudl, ~24 h după meci).
// Le pune la meciurile SuperLigii din data/echipe-date.json (cf/ca/yc), potrivite după dată, teren și scor.
// Rulare, DUPĂ incarca-csv.mjs (care rescrie meciurile SuperLigii): NODE_USE_ENV_PROXY=1 node tools/incarca-lpf.mjs
// Meciurile citite rămân în data/lpf-statistici.json, ca să nu fie cerute din nou. Test fără internet: LPF_DIR=dosar (etape-liga-1-N.html, statistici-ID.html).
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { ours } from "./nume-csv.mjs";
const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const T = require(path.join(root, "teams.js"));
const SL = T.COMPS.find(c => c.id === "sl"), slTeams = SL ? SL.groups.flatMap(g => g[1]) : [];
const BASE = "https://lpf.ro/";
const cacheFile = path.join(root, "data", "lpf-statistici.json"), outFile = path.join(root, "data", "echipe-date.json");
const cache = fs.existsSync(cacheFile) ? JSON.parse(fs.readFileSync(cacheFile, "utf8")) : {};
const out = JSON.parse(fs.readFileSync(outFile, "utf8"));

const wait = ms => new Promise(r => setTimeout(r, ms));
async function get(u) {
  if (process.env.LPF_DIR) { const f = path.join(process.env.LPF_DIR, u.replace(/\//g, "-") + ".html"); return fs.existsSync(f) ? fs.readFileSync(f, "utf8") : ""; }
  const r = await fetch(BASE + u, { headers: { "user-agent": "Mozilla/5.0" } }); if (!r.ok) throw new Error(`${u}: HTTP ${r.status}`);
  await wait(250); // site-ul ligii: fără grabă
  return r.text();
}
const ent = s => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&nbsp;/g, " ").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const text = h => ent(h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
const LUNI = { ian: 1, feb: 2, mar: 3, apr: 4, mai: 5, iun: 6, iul: 7, aug: 8, sep: 9, oct: 10, noi: 11, nov: 11, dec: 12 };
const iso = s => { const m = String(s).match(/(\d{1,2}) ([a-zăâî]+)\w* (\d{4})/i); if (!m) return null; const k = LUNI[m[2].slice(0, 3).toLowerCase()];
  return !k ? null : `${m[3]}-${String(k).padStart(2, "0")}-${m[1].padStart(2, "0")}`; };
const days = (a, b) => Math.abs(Date.parse(a) - Date.parse(b)) / 86400000;

// o etapă: data, echipele, scorul și id-ul paginii de statistici ale fiecărui meci
function parseEtapa(h) {
  return h.split('<td class="etapa-meci-data hiddenMobile">').slice(1).map(c => {
    const names = [...c.matchAll(/class="echipa-etapa-[12]"><a [^>]*><div class="hiddenMobile">([^<]+)</g)].map(x => ent(x[1]).trim());
    const g = (c.match(/rez-s hiddenMobile">\s*<div class="scor-goluri">\s*(\d+)\s*<\/div>\s*<div class="scor-goluri">\s*(\d+)/) || []).slice(1).map(Number);
    const id = (c.match(/href="statistici\/(\d+)"/) || [])[1];
    return { date: iso(c.slice(0, 40)), h: names[0], a: names[1], hg: g.length === 2 ? g[0] : null, ag: g.length === 2 ? g[1] : null, id };
  }).filter(m => m.h && m.a && m.id);
}
// pagina de statistici: galbenele și cornerele (gazde, oaspeți); lipsesc până intră datele de la Hudl
function parseStat(h) {
  const t = text(h), y = t.match(/Cartonașe galbene (\d+) (\d+)/), c = t.match(/Cornere (\d+) (\d+)/);
  return y && c ? { hy: +y[1], ay: +y[2], hc: +c[1], ac: +c[2] } : null;
}

const report = [];
{
  let gol = 0, cerute = 0;
  for (let r = 1; r <= 40 && gol < 2; r++) {
    let ms; try { ms = parseEtapa(await get(`etape-liga-1/${r}`)); } catch (e) { report.push(`etapa ${r}: EROARE ${e.message}`); break; }
    const jucate = ms.filter(m => m.hg !== null); gol = jucate.length ? 0 : gol + 1;
    for (const m of jucate) {
      if (cache[m.id]) { Object.assign(cache[m.id], m); continue; } // data/scorul se iau din nou din etapă
      let st; try { st = parseStat(await get(`statistici/${m.id}`)); cerute++; } catch (e) { report.push(`meciul ${m.id}: EROARE ${e.message}`); continue; }
      if (st) cache[m.id] = { ...m, ...st };
    }
  }
  report.push(`lpf.ro: ${cerute} pagini de statistici cerute acum, ${Object.keys(cache).length} meciuri cu cornere și galbene în total`);
  fs.writeFileSync(cacheFile, JSON.stringify(cache));

  const nepotrivite = new Set(); let puse = 0;
  for (const m of Object.values(cache)) {
    const H = ours(m.h, slTeams), A = ours(m.a, slTeams); if (!H) nepotrivite.add(m.h); if (!A) nepotrivite.add(m.a);
    for (const [team, venue, gf, ga, cf, ca, yc] of [[H, "H", m.hg, m.ag, m.hc, m.ac, m.hy], [A, "A", m.ag, m.hg, m.ac, m.hc, m.ay]]) {
      const x = team && out[team] && Array.isArray(out[team].matches) &&
        out[team].matches.find(x => x.comp === "SuperLiga" && x.venue === venue && x.gf === gf && x.ga === ga && days(x.date, m.date) <= 1);
      if (!x) continue;
      x.cf = cf; x.ca = ca; x.yc = yc; puse++;
      const o = out[team]; if (!o.source.includes(BASE)) o.source.push(BASE);
      if (o.note && !/lpf\.ro/.test(o.note)) o.note = o.note.replace(/ Doar scoruri:.*$/, "") + " Cornerele și galbenele: lpf.ro (date Hudl).";
    }
  }
  fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
  report.push(`meciuri din SuperLiga completate cu cornere/galbene: ${puse}`);
  if (nepotrivite.size) report.push("NEPOTRIVITE (adaugă în ALIAS din nume-csv.mjs): " + [...nepotrivite].join(" | "));
  console.log(report.join("\n"));
}
