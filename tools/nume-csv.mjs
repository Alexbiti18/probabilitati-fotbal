// Potrivirea numelor din fișierele football-data.co.uk cu numele din teams.js (folosit de incarca-csv.mjs și cote-medii.mjs).
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const T = require(path.join(root, "teams.js"));
const norm = s => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
export const ALL = [...new Set(T.COMPS.flatMap(c => c.groups.flatMap(g => g[1])))];
const ALIAS = { // nume CSV (normalizat) -> nume din teams.js
  "man city": "Manchester City", "man united": "Manchester United", "nott m forest": "Nottingham Forest", "tottenham": "Tottenham Hotspur",
  "leeds": "Leeds United", "hull": "Hull City", "coventry": "Coventry City", "ipswich": "Ipswich Town", "newcastle": "Newcastle",
  "ath madrid": "Atlético Madrid", "ath bilbao": "Athletic Bilbao", "sociedad": "Real Sociedad", "betis": "Real Betis", "vallecano": "Rayo Vallecano",
  "espanol": "Espanyol", "celta": "Celta Vigo", "la coruna": "Deportivo A Coruña", "santander": "Racing Santander", "alaves": "Alavés", "malaga": "Málaga",
  "milan": "AC Milan", "bayern munich": "Bayern München", "dortmund": "Borussia Dortmund", "ein frankfurt": "Eintracht Frankfurt", "fc koln": "1. FC Köln",
  "m gladbach": "Borussia Mönchengladbach", "leverkusen": "Bayer Leverkusen", "hamburg": "Hamburger SV", "augsburg": "FC Augsburg", "mainz": "Mainz 05",
  "freiburg": "SC Freiburg", "paderborn": "SC Paderborn", "schalke 04": "Schalke 04", "elversberg": "SV Elversberg", "hoffenheim": "TSG Hoffenheim",
  "stuttgart": "VfB Stuttgart", "paris sg": "Paris Saint-Germain",
  // SuperLiga (nume posibile în ROU.csv; cele nepotrivite apar la final, ca să fie adăugate aici)
  "fcsb": "FCSB", "steaua bucuresti fcsb": "FCSB", "cfr cluj": "CFR Cluj", "u craiova": "Universitatea Craiova", "univ craiova": "Universitatea Craiova", "craiova": "Universitatea Craiova",
  "universitatea craiova": "Universitatea Craiova", "u cluj": "Universitatea Cluj", "univ cluj": "Universitatea Cluj", "universitatea cluj": "Universitatea Cluj",
  "dinamo bucuresti": "Dinamo", "dinamo": "Dinamo", "rapid bucuresti": "Rapid", "rapid": "Rapid", "farul": "Farul Constanța", "farul constanta": "Farul Constanța",
  "arges": "FC Argeș", "fc arges": "FC Argeș", "arges pitesti": "FC Argeș", "botosani": "FC Botoșani", "fc botosani": "FC Botoșani", "voluntari": "FC Voluntari", "fc voluntari": "FC Voluntari",
  "otelul": "Oțelul Galați", "otelul galati": "Oțelul Galați", "petrolul": "Petrolul Ploiești", "petrolul ploiesti": "Petrolul Ploiești",
  "sepsi": "Sepsi Sfântu Gheorghe", "sepsi sf gheorghe": "Sepsi Sfântu Gheorghe", "sepsi osk": "Sepsi Sfântu Gheorghe", "uta arad": "UTA Arad", "uta": "UTA Arad",
  // nume de pe lpf.ro
  "fc universitatea cluj": "Universitatea Cluj", "fc farul constanta": "Farul Constanța", "sc otelul galati": "Oțelul Galați", "fc cfr 1907 cluj": "CFR Cluj", "fc petrolul": "Petrolul Ploiești",
  "csikszereda": "Csikszereda Miercurea Ciuc", "csikszereda m ciuc": "Csikszereda Miercurea Ciuc", "fk csikszereda": "Csikszereda Miercurea Ciuc", "hunedoara": "Corvinul Hunedoara", "corvinul": "Corvinul Hunedoara", "corvinul hunedoara": "Corvinul Hunedoara"
};
export function ours(csv, list = ALL) {
  const n = norm(csv); if (ALIAS[n] && ALL.includes(ALIAS[n])) return ALIAS[n];
  const ex = list.find(t => norm(t) === n); if (ex) return ex;
  const part = list.filter(t => norm(t).split(" ").includes(n) || n.split(" ").includes(norm(t)));
  return part.length === 1 ? part[0] : null;
}
