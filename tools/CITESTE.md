# Rutina zilnică (actualizarea de dimineață)

Site: artefactul `23d0af0e-9aaa-4318-b8fb-c551a743f77e`. Fișierele lui sunt copia de siguranță a proiectului.
Dacă `/home/user/fotbal-v2` lipsește, refă-l așa: `list_files`, apoi `read_file` pentru fiecare fișier text (index.html, model.js, teams.js, source.js, data/*.json, tools/*).

0. Înainte de toate, cât `data/meciuri.json` e încă lista de ieri: `NODE_USE_ENV_PROXY=1 node tools/verifica-bilete.mjs`. Închide biletele de ieri și scrie `data/rezultate.json` (scorurile meciurilor de ieri), din care Simulatorul închide pariurile virtuale. Scorurile pe care football-data.org nu le are (de ex. SuperLiga) le cauți pe web și le dai într-un fișier: `{"Gazde|Oaspeți":"2-1"}`.
1. Meciurile zilei, din football-data.org (PL, La Liga, Serie A, Bundesliga, Ligue 1, Champions League): `NODE_USE_ENV_PROXY=1 node tools/meciuri-azi.mjs`
2. SuperLiga, Europa League, Conference League și cupele de azi: caută-le pe web (ora de start în UTC și numele exact din teams.js), apoi `node tools/adauga-meciuri.mjs fisier.json`.
3. Rezultatele (38 de meciuri pe echipă, 16 cereri, durează ~2 min): `NODE_USE_ENV_PROXY=1 node tools/incarca-fd.mjs 38`
4. Cornere și galbene (top 5), plus rezultatele SuperLigii: `NODE_USE_ENV_PROXY=1 node tools/incarca-csv.mjs 38`. Necesită football-data.co.uk (și www.) în rețea. Pentru numele afișate ca „NEPOTRIVITE” care sunt echipele noastre, completează ALIAS.
4a. Cornere și galbene pentru SuperLiga (după pasul 4, care rescrie meciurile SuperLigii fără ele): `NODE_USE_ENV_PROXY=1 node tools/incarca-lpf.mjs`. Le ia de pe lpf.ro (site-ul ligii, date Hudl, apar ~24 h după meci); meciurile citite rămân în `data/lpf-statistici.json`. Numele afișate ca „NEPOTRIVITE” se adaugă în ALIAS din `nume-csv.mjs`.
4b. Cotele medii ale caselor (după pașii 1–2, ca meciurile să fie deja în listă): `NODE_USE_ENV_PROXY=1 node tools/cote-medii.mjs`. Ia `fixtures.csv` de la football-data.co.uk (actualizat de obicei marți și vineri) și pune la fiecare meci găsit `market` (șansele fără marjă pentru toate piețele) și `hint` (cotele medii 1/X/2, scrise automat în căsuțe). Site-ul și biletele folosesc aceste șanse: în testul pe 2.111 meciuri, media caselor a fost mai precisă decât modelul. Meciurile fără cote (de obicei SuperLiga, cupele) rămân pe model.
4c. Zilele următoare (tab-urile „Mâine” și „Poimâine” de pe prima pagină), pentru fiecare dintre cele 2 zile (D = AAAA-LL-ZZ):
   `NODE_USE_ENV_PROXY=1 node tools/meciuri-azi.mjs D data/zile/D.json`; cupele găsite pe web: `node tools/adauga-meciuri.mjs fisier.json data/zile/D.json`; apoi `NODE_USE_ENV_PROXY=1 node tools/cote-medii.mjs data/zile/D.json`. Fișierele zilelor trecute pot rămâne.
5. Absenții pentru echipele care joacă azi: caută pe web (accidentări, suspendări), apoi `node tools/seteaza-absenti.mjs fisier.json`. Impact: 2 = cheie, 1 = titular, 0 = rezervă; `out:false` = incert.
5b. Biletele de ieri: verificate deja la pasul 0.
5c. Biletele zilei: `node tools/bilete-zilei.mjs`. Programul face 3 bilete (cota ~2, 3–4, 6+) din meciurile care încep peste cel puțin 30 de minute, după probabilitate (din cotele caselor, unde există; altfel din model), și le adaugă în `data/bilete.json`. Odată publicate, nu se mai refac.
5d. Biletul site-ului (un bilet pe zi, cota totală 2–4, secțiunea „Biletul site-ului” cu tab-urile Ieri / Azi / Mâine / Poimâine): pentru azi, mâine și poimâine, caută meciurile și cotele caselor (1X2, Peste/Sub 2.5, GG dacă există), scrie-le într-un fișier ca în exemplul din `tools/bilet-site.mjs` și rulează `node tools/bilet-site.mjs fisier.json`. O zi care are deja bilet nu se mai schimbă (fără `--force`); dacă dai fișierul cu `"score"` la meciuri, programul pune doar rezultatele (câștigat/pierdut). Biletele se salvează în `data/bilet-site.json`.
6. Orele la care se caută echipele de start: `node tools/ore-verificari.mjs`. Pentru fiecare oră afișată, programează cu send_later o verificare, în care:
   - cauți echipele oficiale pe web;
   - rulezi `node tools/seteaza-echipe.mjs fisier.json`;
   - publici;
   - îi scrii utilizatorului pe scurt.
7. Publicare: `list_files`, apoi `publish_files` cu `data/meciuri.json`, `data/zile/*.json` (cele 2 zile următoare), `data/echipe-date.json`, `data/bilete.json`, `data/rezultate.json` și `data/lpf-statistici.json` (și `index.html` / `tools/*`, dacă s-au schimbat).
8. Mesajul pentru utilizator, în română simplă:
   - biletele de ieri (câștigat/pierdut) și cele 3 bilete de azi;
   - câte meciuri sunt azi și ce s-a actualizat;
   - ce nu s-a putut face și de ce;
   - orele verificărilor pentru echipele de start;
   - fără sfaturi de pariere sigure.

7b. Seara: programează cu send_later o verificare la ~30 de minute după ultimul meci al zilei (nu doar al biletelor), în care rulezi `verifica-bilete.mjs` și publici `data/bilete.json` și `data/rezultate.json`.
9. O dată pe lună: `NODE_USE_ENV_PROXY=1 node tools/istoric-cote.mjs` reface `data/istoric.json` (meciurile și cotele pentru „Simulator → Testează o strategie”); publică-l.

10. Live (secțiunea „Live”): cât se joacă meciurile zilei, pornește cu Monitor `NODE_USE_ENV_PROXY=1 node tools/live.mjs --watch` (re-armează-l când expiră). La fiecare linie „SCHIMBARE” publică doar `data/live.json` (patch, shared_live „public”); la „GATA” te oprești. Pagina nu poate cere singură date de pe alte site-uri, iar baza de date a paginii nu primește scrieri de la Claude cât site-ul e public, de aceea fișierul se republică.

11. Prima pagină arată ca un site de pariuri (`pariuri.js`, încărcat ultimul): ligile în stânga, meciurile în mijloc (zilele Azi / Mâine / Poimâine din `data/meciuri.json` și `data/zile/`), „Biletul meu” în dreapta. Pe buton e cota casei (media sau cea scrisă de utilizator); cu „≈” e cota corectă, unde casele nu au încă cote. Butonul „Generează cota 2” face un bilet de cota ~2 (TicketGen din bilete.js, banda c2) din meciurile neîncepute de azi, mâine și poimâine; „Altă variantă” exclude selecțiile date deja. Culorile: ale lui Olympique de Marseille, cerute de utilizator (bleumarin, albastru-deschis #2FAEE0, alb; în pariuri.js, `html:root`).

Pe site, `confirm()`, `prompt()` și `alert()` sunt blocate (răspund mereu „nu”, fără nicio fereastră): întrebările se pun în pagină.

Nu inventa nimic: ce nu găsești rămâne gol.
