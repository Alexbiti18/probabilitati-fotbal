# Probabilități meciuri fotbal

Site cu șansele meciurilor de fotbal (Premier League, La Liga, Serie A, Bundesliga, Ligue 1, SuperLiga, cupele europene): cotele medii ale caselor fără marjă, un model statistic pentru goluri, cornere și cartonașe, bilete recomandate, generator de bilet de cota 2, scoruri live și un simulator cu bani virtuali.

Site-ul public: https://claude.ai/artifact/5RWfHdmw3SQc4TXmgiLxXF

Repository-ul e o copie a fișierelor site-ului. Se deschide și local: `python3 -m http.server` în acest folder, apoi http://localhost:8000.

- `index.html` și `*.js`: pagina (fără biblioteci externe).
- `data/`: meciurile zilei și următoarelor 2 zile, datele echipelor, biletele, scorurile live.
- `tools/`: programele (Node.js) care actualizează datele; pașii zilnici sunt în `tools/CITESTE.md`.

Modelul estimează probabilități din statistici și nu garantează rezultate. 18+. Pariază doar cât îți permiți să pierzi.
