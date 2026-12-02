// Potrivirea numelor din football-data.org cu numele din teams.js (folosit de incarca-fd.mjs și meciuri-azi.mjs).
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const T = require(path.join(root, "teams.js"));
export const ALL = [...new Set(T.COMPS.flatMap(c => c.groups.flatMap(g => g[1])))];
const norm = s => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
  .replace(/ø/g, "o").replace(/&/g, " ").replace(/[^a-z0-9 ]/g, " ")
  .replace(/\b(fc|cf|sc|ac|afc|cfc|ssc|ss|us|rc|rcd|ud|cd|sd|ca|sv|vfb|vfl|tsg|bc|calcio|club|de|del|da|of|1|04|05|07|1846|1848|1899|1900|1901|1904|1907|1909|1913|1919|29|ogc|sco|osc|as|hsc|fk|sk|hove|albion|futbol|balompie|football|stade)\b/g, " ")
  .replace(/\s+/g, " ").trim();
const ALIAS = {
  "atletico madrid": "Atlético Madrid", "athletic": "Athletic Bilbao", "deportivo la coruna": "Deportivo A Coruña",
  "real racing santander": "Racing Santander", "racing santander": "Racing Santander", "real betis": "Real Betis", "betis": "Real Betis",
  "espanyol barcelona": "Espanyol", "rayo vallecano madrid": "Rayo Vallecano", "celta vigo": "Celta Vigo", "osasuna": "Osasuna",
  "internazionale milano": "Inter", "inter": "Inter", "milan": "AC Milan", "roma": "Roma", "lazio": "Lazio", "napoli": "Napoli",
  "bayern munchen": "Bayern München", "borussia monchengladbach": "Borussia Mönchengladbach", "koln": "1. FC Köln",
  "fsv mainz": "Mainz 05", "mainz": "Mainz 05", "union berlin": "Union Berlin", "werder bremen": "Werder Bremen",
  "hoffenheim": "TSG Hoffenheim", "freiburg": "SC Freiburg", "paderborn": "SC Paderborn", "elversberg": "SV Elversberg",
  "augsburg": "FC Augsburg", "stuttgart": "VfB Stuttgart", "rb leipzig": "RB Leipzig", "bayer leverkusen": "Bayer Leverkusen",
  "schalke": "Schalke 04", "hamburger": "Hamburger SV", "eintracht frankfurt": "Eintracht Frankfurt", "borussia dortmund": "Borussia Dortmund",
  "paris saint germain": "Paris Saint-Germain", "brestois": "Brest", "rennais": "Rennes", "olympique lyonnais": "Lyon",
  "olympique marseille": "Marseille", "racing lens": "Lens", "lille": "Lille", "monaco": "Monaco", "nice": "Nice",
  "strasbourg alsace": "Strasbourg", "troyes": "Troyes", "le mans": "Le Mans", "le havre": "Le Havre", "auxerre": "Auxerre", "angers": "Angers",
  "brighton": "Brighton", "tottenham hotspur": "Tottenham Hotspur", "newcastle united": "Newcastle", "bournemouth": "Bournemouth",
  "sporting cp": "Sporting CP", "sporting clube portugal": "Sporting CP", "porto": "Porto", "benfica": "Benfica", "sport lisboa e benfica": "Benfica",
  "braga": "Braga", "sporting braga": "Braga", "psv": "PSV Eindhoven", "psv eindhoven": "PSV Eindhoven", "feyenoord rotterdam": "Feyenoord",
  "feyenoord": "Feyenoord", "az": "AZ Alkmaar", "az alkmaar": "AZ Alkmaar", "ajax": "Ajax", "afc ajax": "Ajax", "twente": "Twente",
  "twente enschede": "Twente", "nec": "NEC Nijmegen", "nec nijmegen": "NEC Nijmegen", "club brugge kv": "Club Brugge", "club brugge": "Club Brugge",
  "galatasaray": "Galatasaray", "fenerbahce": "Fenerbahçe", "shakhtar donetsk": "Shakhtar Donetsk", "slavia praha": "Slavia Praga",
  "slovan bratislava": "Slovan Bratislava", "aek athens": "AEK Atena", "aek": "AEK Atena", "pae aek": "AEK Atena", "pae aek athens": "AEK Atena", "lask": "LASK", "bodo glimt": "Bodø/Glimt",
  "viking": "Viking", "viking stavanger": "Viking", "sabah": "Sabah", "sabah baku": "Sabah", "como": "Como"
};
export function ourName(team) {
  for (const cand of [team.name, team.shortName]) {
    if (!cand) continue;
    const n = norm(cand);
    if (ALIAS[n]) return ALIAS[n];
    const ex = ALL.find(t => norm(t) === n); if (ex) return ex;
  }
  const n = norm(team.name);
  const part = ALL.filter(t => { const m = norm(t); return m.length > 3 && (n.split(" ").includes(m) || n === m); });
  return part.length === 1 ? part[0] : null;
}

