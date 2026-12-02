/* Culorile echipelor (culorile tricourilor), pentru scuturile generice din pagină.
   NU sunt logo-urile cluburilor: doar un scut simplu cu două culori și inițialele.
   [culoare principală, culoare secundară, model] — model: s = dungi, h = jumătăți, b = bandă, d = diagonală, p = simplu */
(function (root) {
  const C = {
    // Premier League
    "Arsenal": ["#db0007", "#ffffff", "b"], "Aston Villa": ["#670e36", "#95bfe5", "h"], "Bournemouth": ["#da291c", "#111111", "s"],
    "Brentford": ["#e30613", "#ffffff", "s"], "Brighton": ["#0057b8", "#ffffff", "s"], "Chelsea": ["#034694", "#ffffff", "p"],
    "Coventry City": ["#59cbe8", "#ffffff", "d"], "Crystal Palace": ["#1b458f", "#c4122e", "s"], "Everton": ["#003399", "#ffffff", "p"],
    "Fulham": ["#ffffff", "#111111", "b"], "Hull City": ["#f5a12d", "#111111", "s"], "Ipswich Town": ["#0044a9", "#ffffff", "b"],
    "Leeds United": ["#ffffff", "#1d428a", "b"], "Liverpool": ["#c8102e", "#f6eb61", "p"], "Manchester City": ["#6cabdd", "#ffffff", "p"],
    "Manchester United": ["#da291c", "#fbe122", "p"], "Newcastle": ["#111111", "#ffffff", "s"], "Nottingham Forest": ["#dd0000", "#ffffff", "p"],
    "Sunderland": ["#eb172b", "#ffffff", "s"], "Tottenham Hotspur": ["#ffffff", "#132257", "b"],
    // La Liga
    "Alavés": ["#0761af", "#ffffff", "s"], "Athletic Bilbao": ["#ee2523", "#ffffff", "s"], "Atlético Madrid": ["#cb3524", "#ffffff", "s"],
    "Barcelona": ["#a50044", "#004d98", "s"], "Celta Vigo": ["#8ac3ee", "#ffffff", "p"], "Deportivo A Coruña": ["#0055a5", "#ffffff", "s"],
    "Elche": ["#ffffff", "#05642c", "b"], "Espanyol": ["#007fc8", "#ffffff", "s"], "Getafe": ["#005999", "#ffffff", "p"],
    "Levante": ["#004d98", "#b4053f", "s"], "Málaga": ["#ffffff", "#0067b1", "s"], "Osasuna": ["#d91a21", "#0a346f", "h"],
    "Racing Santander": ["#ffffff", "#00843d", "b"], "Rayo Vallecano": ["#ffffff", "#e53027", "d"], "Real Betis": ["#00954c", "#ffffff", "s"],
    "Real Madrid": ["#ffffff", "#febe10", "b"], "Real Sociedad": ["#0067b1", "#ffffff", "s"], "Sevilla": ["#ffffff", "#d81920", "b"],
    "Valencia": ["#ffffff", "#ee3524", "b"], "Villarreal": ["#ffe667", "#005187", "p"],
    // Serie A
    "AC Milan": ["#fb090b", "#111111", "s"], "Atalanta": ["#1e71b8", "#111111", "s"], "Bologna": ["#1a2f48", "#a21c26", "h"],
    "Cagliari": ["#002350", "#a6192e", "h"], "Como": ["#1b3f8f", "#ffffff", "p"], "Fiorentina": ["#482e92", "#ffffff", "p"],
    "Frosinone": ["#ffd200", "#0050a0", "h"], "Genoa": ["#a51d2d", "#002d62", "h"], "Inter": ["#0068a8", "#111111", "s"],
    "Juventus": ["#ffffff", "#111111", "s"], "Lazio": ["#87d8f7", "#ffffff", "p"], "Lecce": ["#ffd200", "#d71920", "s"],
    "Monza": ["#e2001a", "#ffffff", "b"], "Napoli": ["#12a0d7", "#ffffff", "p"], "Parma": ["#ffd200", "#003d7c", "b"],
    "Roma": ["#8e1f2f", "#f0bc42", "p"], "Sassuolo": ["#00a650", "#111111", "s"], "Torino": ["#8a1e03", "#ffffff", "p"],
    "Udinese": ["#ffffff", "#111111", "s"], "Venezia": ["#111111", "#f37021", "d"],
    // Bundesliga
    "1. FC Köln": ["#ffffff", "#ed1c24", "b"], "Bayer Leverkusen": ["#e32221", "#111111", "h"], "Bayern München": ["#dc052d", "#0066b2", "p"],
    "Borussia Dortmund": ["#fde100", "#111111", "b"], "Borussia Mönchengladbach": ["#ffffff", "#111111", "b"], "Eintracht Frankfurt": ["#e1000f", "#111111", "h"],
    "FC Augsburg": ["#ba3733", "#46714d", "s"], "Hamburger SV": ["#ffffff", "#0a3f86", "b"], "Mainz 05": ["#c3141e", "#ffffff", "p"],
    "RB Leipzig": ["#ffffff", "#dd0741", "b"], "SC Freiburg": ["#e2001a", "#111111", "p"], "SC Paderborn": ["#0b3a7e", "#111111", "s"],
    "Schalke 04": ["#004d9d", "#ffffff", "p"], "SV Elversberg": ["#111111", "#ffffff", "b"], "TSG Hoffenheim": ["#1961b5", "#ffffff", "p"],
    "Union Berlin": ["#eb1923", "#ffffff", "p"], "VfB Stuttgart": ["#ffffff", "#e32219", "b"], "Werder Bremen": ["#1d9053", "#ffffff", "p"],
    // Ligue 1
    "Angers": ["#111111", "#ffffff", "s"], "Auxerre": ["#ffffff", "#0b4b9b", "b"], "Brest": ["#e30613", "#ffffff", "p"],
    "Le Havre": ["#93c4e9", "#003770", "h"], "Le Mans": ["#e30613", "#fdd800", "h"], "Lens": ["#fdd800", "#e30613", "b"],
    "Lille": ["#e01e13", "#1e2c5c", "p"], "Lorient": ["#f58113", "#111111", "p"], "Lyon": ["#ffffff", "#da0812", "d"],
    "Marseille": ["#ffffff", "#2faee0", "b"], "Monaco": ["#e51b22", "#ffffff", "d"], "Nice": ["#c8102e", "#111111", "s"],
    "Paris FC": ["#0b1f41", "#6fb4e5", "p"], "Paris Saint-Germain": ["#004170", "#da291c", "b"], "Rennes": ["#e13327", "#111111", "h"],
    "Strasbourg": ["#009fe3", "#ffffff", "p"], "Toulouse": ["#5b2c8a", "#ffffff", "p"], "Troyes": ["#0060a9", "#ffffff", "p"],
    // SuperLiga
    "Corvinul Hunedoara": ["#0055a4", "#ffffff", "s"], "CFR Cluj": ["#7a1f2b", "#ffffff", "s"], "Csikszereda Miercurea Ciuc": ["#ffffff", "#e30613", "b"],
    "Dinamo": ["#e30613", "#ffffff", "p"], "Farul Constanța": ["#0055a4", "#111111", "s"], "FC Argeș": ["#7a1f2b", "#5bc2e7", "h"],
    "FC Botoșani": ["#ffffff", "#e30613", "b"], "FC Voluntari": ["#ffd200", "#111111", "s"], "FCSB": ["#e30613", "#0055a4", "h"],
    "Oțelul Galați": ["#e30613", "#ffffff", "s"], "Petrolul Ploiești": ["#ffd200", "#0055a4", "b"], "Rapid": ["#8a1538", "#ffffff", "p"],
    "Sepsi Sfântu Gheorghe": ["#e30613", "#ffffff", "d"], "Universitatea Cluj": ["#111111", "#ffffff", "s"], "Universitatea Craiova": ["#0077c8", "#ffffff", "p"],
    "UTA Arad": ["#e30613", "#ffffff", "s"],
    // Europa
    "AEK Atena": ["#ffd200", "#111111", "p"], "Bodø/Glimt": ["#ffd200", "#111111", "p"], "Club Brugge": ["#0067b1", "#111111", "s"],
    "Fenerbahçe": ["#ffed00", "#002d72", "s"], "Feyenoord": ["#e30613", "#ffffff", "h"], "Galatasaray": ["#a90432", "#fdb912", "h"],
    "LASK": ["#111111", "#ffffff", "s"], "Porto": ["#0055a4", "#ffffff", "s"], "PSV Eindhoven": ["#ed1c24", "#ffffff", "s"],
    "Sabah": ["#0c2340", "#ffffff", "p"], "Shakhtar Donetsk": ["#f58220", "#111111", "s"], "Slavia Praga": ["#e30613", "#ffffff", "h"],
    "Slovan Bratislava": ["#5bc2e7", "#ffffff", "p"], "Sporting CP": ["#008057", "#ffffff", "b"], "Viking": ["#002f6c", "#ffffff", "p"],
    "Anderlecht": ["#5c2d91", "#ffffff", "p"], "Ararat-Armenia": ["#e30613", "#ffd200", "p"], "AZ Alkmaar": ["#e30613", "#ffffff", "p"],
    "Benfica": ["#e30613", "#ffffff", "p"], "Beșiktaș": ["#111111", "#ffffff", "s"], "Celje": ["#ffd200", "#0055a4", "p"],
    "Celtic": ["#018749", "#ffffff", "b"], "Dinamo Zagreb": ["#0055a4", "#ffffff", "p"], "Ferencváros": ["#008d36", "#ffffff", "s"],
    "Hapoel Be'er Sheva": ["#e30613", "#ffffff", "p"], "Jagiellonia Białystok": ["#ffd200", "#e30613", "h"], "Lech Poznań": ["#0055a4", "#ffffff", "p"],
    "Levski Sofia": ["#0055a4", "#ffffff", "p"], "Lillestrøm": ["#ffd200", "#111111", "p"], "NEC Nijmegen": ["#e30613", "#008d36", "h"],
    "OFI Creta": ["#111111", "#ffffff", "s"], "Olympiacos": ["#e30613", "#ffffff", "s"], "Omonia": ["#008d36", "#ffffff", "p"],
    "RB Salzburg": ["#ffffff", "#e30613", "b"], "Sparta Praga": ["#8a1538", "#ffffff", "p"], "Sturm Graz": ["#111111", "#ffffff", "s"],
    "Torreense": ["#0055a4", "#ffffff", "p"], "Union Saint-Gilloise": ["#ffd200", "#0055a4", "h"], "Viktoria Plzeň": ["#e30613", "#0055a4", "h"],
    "AGF Aarhus": ["#ffffff", "#0055a4", "b"], "Ajax": ["#ffffff", "#d2122e", "b"], "Borac Banja Luka": ["#e30613", "#0055a4", "s"],
    "Braga": ["#e30613", "#ffffff", "p"], "Brann": ["#e30613", "#ffffff", "p"], "CSKA Sofia": ["#e30613", "#ffffff", "p"],
    "Egnatia": ["#e30613", "#111111", "s"], "FC Copenhaga": ["#ffffff", "#0055a4", "b"], "Gent": ["#0055a4", "#ffffff", "p"],
    "Hajduk Split": ["#ffffff", "#0055a4", "b"], "Hearts": ["#8a1538", "#ffffff", "p"], "Iberia 1999": ["#0055a4", "#ffffff", "p"],
    "Inter Club d'Escaldes": ["#111111", "#0055a4", "s"], "Jablonec": ["#008d36", "#111111", "s"], "Kairat": ["#ffd200", "#111111", "p"],
    "Kauno Žalgiris": ["#008d36", "#ffffff", "p"], "KuPS": ["#ffd200", "#111111", "p"], "Lincoln Red Imps": ["#e30613", "#ffffff", "p"],
    "Lugano": ["#111111", "#ffffff", "s"], "Midtjylland": ["#111111", "#e30613", "b"], "Mjällby": ["#ffd200", "#111111", "p"],
    "Nordsjælland": ["#e30613", "#ffd200", "p"], "Pafos": ["#0055a4", "#ffffff", "p"], "Panathinaikos": ["#008d36", "#ffffff", "p"],
    "Riga FC": ["#0055a4", "#111111", "p"], "Sint-Truiden": ["#ffd200", "#0055a4", "h"], "Steaua Roșie Belgrad": ["#e30613", "#ffffff", "s"],
    "Thun": ["#e30613", "#ffffff", "p"], "Trabzonspor": ["#8a1538", "#5bc2e7", "s"], "Twente": ["#e30613", "#ffffff", "p"]
  };
  if (root) root.TeamColors = C;
})(typeof window !== "undefined" ? window : null);
