/* Competiții, echipe (sezonul 2026-27, liste verificate pe 2 dec. 2026) și medii orientative pe ligă.
   h/a = goluri gazde/oaspeți pe meci, c = cornere/meci, k = galbene/meci (estimări, editabile în pagină).
   api = ID-ul ligii în API-Football (de confirmat cu GET /leagues). */
(function (root) {
  const L = {
    epl: ["Arsenal", "Aston Villa", "Bournemouth", "Brentford", "Brighton", "Chelsea", "Coventry City", "Crystal Palace", "Everton", "Fulham", "Hull City", "Ipswich Town", "Leeds United", "Liverpool", "Manchester City", "Manchester United", "Newcastle", "Nottingham Forest", "Sunderland", "Tottenham Hotspur"],
    liga: ["Alavés", "Athletic Bilbao", "Atlético Madrid", "Barcelona", "Celta Vigo", "Deportivo A Coruña", "Elche", "Espanyol", "Getafe", "Levante", "Málaga", "Osasuna", "Racing Santander", "Rayo Vallecano", "Real Betis", "Real Madrid", "Real Sociedad", "Sevilla", "Valencia", "Villarreal"],
    seriea: ["AC Milan", "Atalanta", "Bologna", "Cagliari", "Como", "Fiorentina", "Frosinone", "Genoa", "Inter", "Juventus", "Lazio", "Lecce", "Monza", "Napoli", "Parma", "Roma", "Sassuolo", "Torino", "Udinese", "Venezia"],
    bund: ["1. FC Köln", "Bayer Leverkusen", "Bayern München", "Borussia Dortmund", "Borussia Mönchengladbach", "Eintracht Frankfurt", "FC Augsburg", "Hamburger SV", "Mainz 05", "RB Leipzig", "SC Freiburg", "SC Paderborn", "Schalke 04", "SV Elversberg", "TSG Hoffenheim", "Union Berlin", "VfB Stuttgart", "Werder Bremen"],
    l1: ["Angers", "Auxerre", "Brest", "Le Havre", "Le Mans", "Lens", "Lille", "Lorient", "Lyon", "Marseille", "Monaco", "Nice", "Paris FC", "Paris Saint-Germain", "Rennes", "Strasbourg", "Toulouse", "Troyes"],
    sl: ["Corvinul Hunedoara", "CFR Cluj", "Csikszereda Miercurea Ciuc", "Dinamo", "Farul Constanța", "FC Argeș", "FC Botoșani", "FC Voluntari", "FCSB", "Oțelul Galați", "Petrolul Ploiești", "Rapid", "Sepsi Sfântu Gheorghe", "Universitatea Cluj", "Universitatea Craiova", "UTA Arad"]
  };
  const UCL = ["AEK Atena", "Arsenal", "Aston Villa", "Atlético Madrid", "Barcelona", "Bayern München", "Bodø/Glimt", "Borussia Dortmund", "Club Brugge", "Como", "Fenerbahçe", "Feyenoord", "Galatasaray", "Inter", "LASK", "Lens", "Lille", "Liverpool", "Manchester City", "Manchester United", "Napoli", "Paris Saint-Germain", "Porto", "PSV Eindhoven", "RB Leipzig", "Real Betis", "Real Madrid", "Roma", "Sabah", "Shakhtar Donetsk", "Slavia Praga", "Slovan Bratislava", "Sporting CP", "VfB Stuttgart", "Viking", "Villarreal"];
  const UEL = ["AC Milan", "Anderlecht", "Ararat-Armenia", "AZ Alkmaar", "Bayer Leverkusen", "Benfica", "Beșiktaș", "Bournemouth", "Celje", "Celta Vigo", "Celtic", "Crystal Palace", "Dinamo Zagreb", "Ferencváros", "Hapoel Be'er Sheva", "Jagiellonia Białystok", "Juventus", "Lech Poznań", "Levski Sofia", "Lillestrøm", "Lyon", "Marseille", "NEC Nijmegen", "OFI Creta", "Olympiacos", "Omonia", "RB Salzburg", "Real Sociedad", "Rennes", "Sparta Praga", "Sturm Graz", "Sunderland", "Torreense", "TSG Hoffenheim", "Union Saint-Gilloise", "Viktoria Plzeň"];
  const UECL = ["AGF Aarhus", "Ajax", "Atalanta", "Borac Banja Luka", "Braga", "Brann", "Brighton", "CSKA Sofia", "Egnatia", "FC Copenhaga", "Gent", "Getafe", "Hajduk Split", "Hearts", "Iberia 1999", "Inter Club d'Escaldes", "Jablonec", "Kairat", "Kauno Žalgiris", "KuPS", "Lincoln Red Imps", "Lugano", "Midtjylland", "Mjällby", "Monaco", "Nordsjælland", "Pafos", "Panathinaikos", "Riga FC", "SC Freiburg", "Sint-Truiden", "Steaua Roșie Belgrad", "Thun", "Trabzonspor", "Twente", "Universitatea Craiova"];

  const CUP = { h: 1.55, a: 1.20, c: 9.6, k: 4.4 };
  const COMPS = [
    { id: "epl", n: "Premier League", type: "league", api: 39, h: 1.62, a: 1.30, c: 10.3, k: 4.0, groups: [["Premier League", L.epl]] },
    { id: "liga", n: "La Liga", type: "league", api: 140, h: 1.47, a: 1.12, c: 9.4, k: 5.2, groups: [["La Liga", L.liga]] },
    { id: "seriea", n: "Serie A", type: "league", api: 135, h: 1.48, a: 1.20, c: 9.6, k: 4.7, groups: [["Serie A", L.seriea]] },
    { id: "bund", n: "Bundesliga", type: "league", api: 78, h: 1.75, a: 1.40, c: 9.6, k: 4.1, groups: [["Bundesliga", L.bund]] },
    { id: "l1", n: "Ligue 1", type: "league", api: 61, h: 1.55, a: 1.22, c: 9.3, k: 4.2, groups: [["Ligue 1", L.l1]] },
    { id: "sl", n: "SuperLiga României", type: "league", api: 283, h: 1.42, a: 1.08, c: 9.5, k: 5.0, groups: [["SuperLiga", L.sl]] },
    { id: "cro", n: "Cupa României", type: "cup", api: 285, ...CUP, groups: [["SuperLiga", L.sl]] },
    { id: "facup", n: "FA Cup", type: "cup", api: 45, ...CUP, groups: [["Premier League", L.epl]] },
    { id: "cdr", n: "Copa del Rey", type: "cup", api: 143, ...CUP, groups: [["La Liga", L.liga]] },
    { id: "cit", n: "Coppa Italia", type: "cup", api: 137, ...CUP, groups: [["Serie A", L.seriea]] },
    { id: "dfb", n: "DFB-Pokal", type: "cup", api: 81, ...CUP, groups: [["Bundesliga", L.bund]] },
    { id: "cdf", n: "Coupe de France", type: "cup", api: 66, ...CUP, groups: [["Ligue 1", L.l1]] },
    { id: "ucl", n: "UEFA Champions League", type: "euro", api: 2, h: 1.68, a: 1.32, c: 10.0, k: 3.9, groups: [["Faza principală", UCL]] },
    { id: "uel", n: "UEFA Europa League", type: "euro", api: 3, h: 1.58, a: 1.22, c: 9.8, k: 4.3, groups: [["Faza principală", UEL]] },
    { id: "uecl", n: "UEFA Conference League", type: "euro", api: 848, h: 1.58, a: 1.22, c: 9.8, k: 4.4, groups: [["Faza principală", UECL]] }
  ];
  const api = { COMPS, LEAGUES: L, SEASON: 2026 };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.FTeams = api;
})(typeof window !== "undefined" ? window : null);
