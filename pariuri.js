/* Aspect de site de pariuri pe prima pagină: ligile în stânga, meciurile în mijloc, „Biletul meu” în dreapta,
   plus zilele Azi / Mâine / Poimâine (data/zile/AAAA-LL-ZZ.json, făcute de tools/meciuri-azi.mjs).
   Nu schimbă calculele din index.html: mută ce randează el și schimbă lista afișată prin FP.today. Se încarcă ultimul. */
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const v = $("v-azi"), list = $("aziList"), hero = v && v.querySelector(".azihead");
  if (!v || !list || !hero || !window.FP) return;
  const top = hero.parentElement;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const roDay = d => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Bucharest" }).format(d);
  const plus = (day, n) => new Date(Date.parse(day + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
  const wk = day => new Intl.DateTimeFormat("ro-RO", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" }).format(new Date(day + "T12:00:00Z"));
  const rel = day => { const t = roDay(new Date()); return day === t ? "Azi" : day === plus(t, 1) ? "Mâine" : day === plus(t, 2) ? "Poimâine" : day < t ? "Ieri" : wk(day); };

  const css = `
  /* culorile lui Olympique de Marseille: bleumarin închis, albastru-deschis OM (#2FAEE0) și alb; fără logo sau nume de club */
  html:root{--bg:#071427;--top:#050f1f;--card:#0c1e38;--head:#11284a;--panel:#0a1a31;--tile:#16304f;--tileh:#1d3c62;--rowh:#10243f;
    --ink:#eef6fb;--mut:#93a9c2;--line:#1a3355;--in:#081629;--soft:#132a47;--acc:#2FAEE0;--acch:#62c6ee;--accink:#04172b;--yel:#f0c65a;--slate:#1d3c62;--warnbg:#1f2414}
  html .hero{border-color:#1c3d64;background:radial-gradient(90% 160% at 100% 0%,rgba(47,174,224,.22),rgba(47,174,224,0) 60%),linear-gradient(120deg,#11325a 0%,#0c1e38 48%,#071427 100%)}
  html .hero .sub{color:#c9d8e8}
  html .sitebox{border-color:#1c3d64}html .sitehead{background:radial-gradient(80% 160% at 100% 0%,rgba(47,174,224,.18),transparent 60%),linear-gradient(120deg,#11325a,#0c1e38 72%);border-bottom-color:#1a3355}html .sitefoot{border-top-color:#1a3355}
  html .dayseg .ind{box-shadow:0 4px 16px rgba(47,174,224,.3)}html .sitebox.won{box-shadow:0 0 0 1px var(--acc),0 10px 40px rgba(47,174,224,.22)}
  html .brand svg rect:first-child,html .sitehead h2 svg path:first-child{fill:#2FAEE0}html .brand svg [stroke]{stroke:#04172b}
  #ringG stop:first-child{stop-color:#2FAEE0}#ringG stop:last-child{stop-color:#a8e0f5}
  .appbar .wrap,#v-azi>.wrap{max-width:1440px}
  #v-azi .azihead{padding:14px 20px;gap:16px}#v-azi .azihead h1{font-size:clamp(24px,3vw,32px)}#v-azi .azihead .sub{font-size:14px;margin-top:2px}
  #v-azi .aziset{margin-top:8px}
  #v-azi .ordidx{display:none}
  /* grila: meciurile în mijloc și biletul în dreapta; ligile ca listă în stânga doar pe ecrane foarte late */
  .sb{display:grid;grid-template-columns:minmax(0,1fr) 300px;grid-template-areas:"days r" "l r" "main r";gap:12px 20px;align-items:start;margin-top:16px}
  .sb-days{grid-area:days}.sb-l{grid-area:l;min-width:0}.sb-c{grid-area:main;min-width:0}.sb-r{grid-area:r;position:sticky;top:76px}
  .sb-l h3,.sbq{display:none}
  .sb-l #aziFilter{display:flex;gap:6px;overflow-x:auto;padding:0;scrollbar-width:none}.sb-l #aziFilter::-webkit-scrollbar{display:none}
  .sb-l #aziFilter .chip{flex:none;min-height:36px}
  @media(min-width:1400px){.sb{grid-template-columns:200px minmax(0,1fr) 300px;grid-template-areas:"l days r" "l main r"}
    .sb-l{position:sticky;top:76px;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px}
    .sb-l h3{display:block;margin:6px 8px 8px;font:700 12px Barlow,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--mut)}
    .sbq{display:block;border-top:1px solid var(--line);margin-top:8px;padding-top:4px}
    .sb-l #aziFilter{flex-direction:column;gap:2px;overflow:visible}
    .sb-l #aziFilter .chip,.sbq a{display:flex;align-items:center;gap:8px;width:100%;min-height:38px;padding:0 10px;border:0;border-radius:8px;background:none;color:#c7d0de;font:600 14px Barlow,sans-serif;text-decoration:none;text-align:left}
    .sb-l #aziFilter .chip b{margin-left:auto;font-weight:600;color:var(--mut)}
    .sb-l #aziFilter .chip:hover,.sbq a:hover{background:var(--tile);color:#fff}
    .sb-l #aziFilter .chip[aria-pressed=true]{background:var(--tile);color:#fff;box-shadow:inset 3px 0 0 var(--acc)}.sb-l #aziFilter .chip[aria-pressed=true] b{color:var(--acch)}}
  .sbq a i{font-style:normal;width:18px;text-align:center}
  .sbq .dot{display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--red);box-shadow:0 0 0 3px rgba(255,91,79,.25)}
  @media(max-width:1099px){.sb{grid-template-columns:minmax(0,1fr);grid-template-areas:"days" "l" "main"}.sb-r{display:none}}
  .sb-days{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:6px}
  .sb-days::-webkit-scrollbar{display:none}
  .sb-days button,.sb-days a{flex:1 0 auto;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:50px;padding:4px 14px;border:0;border-radius:8px;background:none;color:#c7d0de;font:700 16px/1.1 "Barlow Condensed",sans-serif;text-decoration:none;cursor:pointer;white-space:nowrap}
  .sb-days small{font:600 12px Barlow,sans-serif;color:var(--mut);margin-top:2px}
  .sb-days button:hover,.sb-days a:hover{background:var(--tile);color:#fff}
  .sb-days button[aria-selected=true]{background:var(--acc);color:var(--accink)}.sb-days button[aria-selected=true] small{color:var(--accink)}
  .sb-days a{flex:0 0 auto;flex-direction:row;gap:7px;color:#fff}
  .sb-c>.lvstrip{margin-top:0}
  #v-azi[data-sbsel]:not([data-sbsel="0"]) #tixBox,#v-azi[data-sbsel]:not([data-sbsel="0"]) #xiBox,#v-azi[data-sbsel]:not([data-sbsel="0"]) #lvStrip{display:none}
  .sb-tix{margin-top:34px}
  .sbt{display:flex;align-items:center;gap:10px;margin:0;font:800 26px "Barlow Condensed",sans-serif}
  .sbt::before{content:"";width:6px;height:24px;border-radius:3px;background:var(--yel)}
  .sb-tix .sitebox{margin-top:14px}
  /* rândurile de meci: pe un rând când e loc, pe două (echipe sus, cote jos) când lista e îngustă */
  #aziList{container-type:inline-size}
  #aziList .lg{border-radius:12px;margin-top:12px}
  #aziList .lghead{font:700 15px/1.1 Barlow,sans-serif;padding:9px 14px;letter-spacing:.02em}
  #aziList .fx{grid-template-columns:54px minmax(0,1fr) minmax(230px,280px) 46px;grid-template-areas:"time teams odds more";gap:6px 14px;padding:10px 14px}
  #aziList .fx.open{grid-template-areas:"time teams odds more" "time verdict go go" "time note note note";background:var(--rowh)}
  #aziList .fx-teams{font:600 16px/1.3 Barlow,sans-serif;min-width:0}
  #aziList .fx-teams>div{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:2px 0}
  #aziList .fx-teams .crest.mini{margin-right:8px}
  #aziList .fx-teams>div.xist{font-size:12px;white-space:normal}
  #aziList .fx-time{min-width:0}#aziList .fx-time b{font-size:19px}
  #aziList .fx-odds{gap:5px;min-width:0}#aziList .oc{gap:4px;min-width:0}
  #aziList .ob{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;min-height:46px;padding:4px 9px 6px;border-radius:7px;background:#102846;border:1px solid #1c3d64;cursor:pointer;min-width:0}
  #aziList button.ob:hover{background:#16365c;border-color:#2a5a8a}
  #aziList .ob .ol{font:600 13px Barlow,sans-serif}
  #aziList .ob b{font-size:19px;color:#fff;white-space:nowrap}
  #aziList .ob small{width:100%;text-align:right;font-size:11px}
  #aziList .ob.sel,#aziList button.ob.sel:hover{background:var(--acc);border-color:var(--acc)}#aziList .ob.sel b{color:var(--accink)}
  #aziList .fx-more{grid-area:more;align-self:stretch;display:flex}
  .fx-more button{width:100%;min-height:46px;border-radius:7px;background:var(--tile);border:1px solid var(--line);color:#c7d0de;font:700 14px Barlow,sans-serif;cursor:pointer}
  .fx-more button:hover{color:#fff;background:var(--tileh)}.fx-more button[aria-expanded=true]{border-color:var(--acc);color:var(--acch)}
  #aziList .fx:not(.open) .fx-verdict,#aziList .fx:not(.open) .fx-go,#aziList .fx:not(.open) .fx-note,#aziList .fx:not(.open) .oi{display:none}
  #aziList .fx.open .fx-note:has(>span:empty:only-child){display:block}
  #aziList .fx.lvend{grid-template-columns:54px minmax(0,1fr) auto;grid-template-areas:"time teams go"}#aziList .fx.lvend .fx-go{display:block}#aziList .fx.lvend .fx-more{display:none}
  @container (max-width:680px){
    #aziList .fx,#aziList .fx.open{grid-template-columns:50px minmax(0,1fr) 46px;grid-template-areas:"time teams more" "odds odds odds"}
    #aziList .fx.open{grid-template-areas:"time teams more" "odds odds odds" "verdict verdict verdict" "note note note" "go go go"}
    #aziList .fx-go{justify-self:stretch}#aziList .fx-go button{width:100%}}
  /* bilet rapid de cota 2 */
  .gen{background:linear-gradient(120deg,#11325a,#0c1e38);border:1px solid #1f4a78;border-radius:12px;padding:12px 14px;margin-bottom:12px}
  .gen-h{display:flex;align-items:center;gap:10px 14px;flex-wrap:wrap}.gen-h>div{flex:1 1 220px}
  .gen-h b{display:block;font:800 21px/1.1 "Barlow Condensed",sans-serif}.gen-h span{font-size:13px;color:var(--mut)}
  .gen-h .go{min-height:46px;padding:0 20px}
  .gen-t{display:flex;gap:6px 18px;flex-wrap:wrap;align-items:baseline;margin-top:12px;font-size:14px;color:var(--mut)}.gen-t b{font:800 24px "Barlow Condensed",sans-serif;color:var(--yel)}
  .gen ul{list-style:none;margin:8px 0 0;padding:0}
  .gen li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;padding:7px 0;border-top:1px solid var(--line)}
  .gen li b{display:block;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.gen li small{color:var(--mut);font-size:13px}.gen li small i{font-style:normal;font-weight:700;color:var(--ink)}
  .gen li .o{font:800 20px "Barlow Condensed",sans-serif;color:var(--yel)}
  .gen p{margin:8px 0 0;font-size:12.5px;color:var(--mut)}
.gen .linkb{background:none;border:0;padding:0;color:var(--acc);font:inherit;font-weight:700;text-decoration:underline;cursor:pointer}
  /* biletul din dreapta */
  .bs{background:var(--card);border:1px solid var(--line);border-radius:12px;overflow:hidden}
  .bs-h{display:flex;align-items:center;gap:10px;padding:12px 14px;background:var(--head);border-bottom:2px solid var(--acc);font:800 20px "Barlow Condensed",sans-serif}
  .bs-h .n{display:grid;place-items:center;min-width:26px;height:26px;border-radius:13px;background:var(--acc);color:var(--accink);font-size:15px}
  .bs-h button{margin-left:auto;background:none;border:0;color:var(--mut);font:600 13px Barlow,sans-serif;cursor:pointer;text-decoration:underline}
  .bs-e{padding:18px 14px;color:var(--mut);font-size:14px;text-align:center}
  .bs-it{display:grid;grid-template-columns:24px minmax(0,1fr) auto;gap:8px;align-items:center;padding:9px 12px;border-bottom:1px solid var(--line);font-size:13px}
  .bs-it b{display:block;font-size:14px;color:var(--ink)}.bs-it small{display:block;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .bs-it .o{font:800 18px "Barlow Condensed",sans-serif;color:var(--yel)}
  .bs-it .x{width:24px;height:24px;min-height:0;padding:0;border-radius:50%;background:var(--tile);border:0;color:var(--mut);font-size:15px;line-height:1;cursor:pointer}.bs-it .x:hover{color:#fff;background:var(--red)}
  .bs-s{padding:12px 14px;display:grid;gap:8px;font-size:14px}
  .bs-s div{display:flex;justify-content:space-between;align-items:center;gap:10px}
  .bs-s b{font:800 19px "Barlow Condensed",sans-serif}.bs-s .g{color:var(--yel)}.bs-s .c{color:var(--acch)}
  .bs-s input{width:110px;min-height:38px;text-align:right;font-size:16px}
  .bs-s .go{display:flex;justify-content:center;align-items:center;min-height:46px;margin-top:4px;text-decoration:none}
  .bs-s p{margin:0;font-size:12px;color:var(--mut)}
  @media(min-width:1100px){body[data-view=azi] #slipBar{display:none!important}body[data-view=azi].hasslip{padding-bottom:0}}
  @media(max-width:760px){.appbar .nav{justify-content:flex-start}.appbar .nav a:first-child{margin-left:0}}
  @media(max-width:600px){#v-azi .azihead .sub,#v-azi #aziN,.sb-days .wd,.sb-days a{display:none}.sb-days button{flex:1 1 0;padding:4px 8px}}`;
  document.head.insertAdjacentHTML("beforeend", `<style>${css}</style>`);

  // etichete de casă de pariuri în meniul de sus
  const nl = (sel, l, s) => { const a = document.querySelector(sel); if (a) { const x = a.querySelector(".l"), y = a.querySelector(".s"); if (x) x.textContent = l; if (y) y.textContent = s; } };
  nl("#navAzi", "Pariuri", "Pariuri"); nl('.nav a[data-view="bilet"]', "Biletul meu", "Bilet");

  // scheletul: stânga (ligi + scurtături), sus zilele, mijloc meciurile, dreapta biletul
  const sb = document.createElement("div"); sb.className = "sb";
  sb.innerHTML = `<aside class="sb-l" aria-label="Ligi"><h3>⚽ Fotbal · ligi</h3></aside>
    <div class="sb-days" role="tablist" aria-label="Ziua"></div><div class="sb-c"></div>
    <aside class="sb-r" aria-label="Biletul meu"><div class="bs" id="bsBox"></div></aside>`;
  const L = sb.querySelector(".sb-l"), C = sb.querySelector(".sb-c"), dayBar = sb.querySelector(".sb-days");
  hero.after(sb);
  L.append($("aziFilter"));
  L.insertAdjacentHTML("beforeend", `<h3>Rapid</h3><nav class="sbq" aria-label="Scurtături"><a href="#live"><i><span class="dot"></span></i>Live acum</a><a href="#sbTix"><i>★</i>Bilete recomandate</a>
    <a href="#sim"><i>◎</i>Simulator</a><a href="#meci"><i>▤</i>Analiză meci</a><a href="#info"><i>ⓘ</i>Cum funcționează</a></nav>`);
  const foot = $("aziNote") && $("aziNote").nextElementSibling;
  for (const el of [$("lvStrip"), $("xiBox"), $("ordMatches"), $("ordLegend") || v.querySelector(".legend"), list, $("aziNote"), foot && foot.tagName === "P" ? foot : null]) if (el) C.append(el);
  // biletele recomandate pe toată lățimea, sub grilă (casetele lor sunt gândite late)
  const tx = document.createElement("section"); tx.className = "sb-tix"; tx.innerHTML = `<h2 class="sbt" id="sbTix">Bilete recomandate</h2>`; sb.after(tx);
  for (const el of [$("siteBox"), $("tixBox")]) if (el) tx.append(el);
  const h2 = $("ordMatches") && $("ordMatches").querySelector("h2"); if (h2) h2.textContent = "Meciuri";
  const leg = $("ordLegend") || v.querySelector(".legend");
  if (leg) leg.textContent = "Cifra mare de pe fiecare buton e cota casei: media caselor de pariuri sau cota scrisă de tine. Cu „≈” e cota corectă calculată, acolo unde casele nu au încă cote. Dedesubt e șansa reală. Apasă pe cotă ca s-o pui pe bilet; „+” deschide verdictul, căsuțele pentru cotele casei tale și alte piețe (Peste/Sub 2.5, GG/NG).";
  sb.addEventListener("click", e => { const a = e.target.closest('a[href="#sbTix"]'); if (a) { e.preventDefault(); $("sbTix").scrollIntoView({ behavior: "smooth", block: "start" }); } });

  // zilele
  let DAYS = null, sel = 0;
  async function loadDays() {
    const base = FP.today; DAYS = [{ day: base.day, d: base }];
    const got = await Promise.all([1, 2].map(n => fetch(`data/zile/${plus(base.day, n)}.json`, { cache: "no-store" }).then(r => r.ok ? r.json() : null).catch(() => null)));
    for (const j of got) if (j && Array.isArray(j.matches) && j.matches.length) DAYS.push({ day: j.day, d: j });
    FP.days = DAYS.map(x => x.d); drawDays();
  }
  function drawDays() {
    dayBar.innerHTML = DAYS.map((x, i) => `<button type="button" role="tab" aria-selected="${i === sel}" data-sbday="${i}">${rel(x.day)}<small><span class="wd">${esc(wk(x.day))} · </span>${x.d.matches.length} ${x.d.matches.length === 1 ? "meci" : "meciuri"}</small></button>`).join("") +
      `<a href="#live"><span class="dot" style="width:8px;height:8px;border-radius:50%;background:var(--red)"></span>Live</a>`;
  }
  function pick(i) {
    if (!DAYS || !DAYS[i] || i === sel) return;
    sel = i; v.dataset.sbsel = i; FP.today = DAYS[i].d; FP.renderAzi(); drawDays();
    const off = Math.round((Date.parse(DAYS[i].day) - Date.parse(roDay(new Date()))) / 864e5), t = $("sitetab" + (off + 1)); // biletul site-ului: aceeași zi
    if (t && t.getAttribute("aria-selected") !== "true") t.click();
  }
  dayBar.addEventListener("click", e => { const b = e.target.closest("[data-sbday]"); if (b) pick(+b.dataset.sbday); });

  // „Generează cota 2”: un bilet de cota ~2 din meciurile care n-au început (azi, mâine, poimâine); se refolosește TicketGen (bilete.js).
  // Meciurile începute nu intră: șansele de dinainte de meci nu mai sunt valabile după fluier.
  const gen = document.createElement("section"); gen.className = "gen"; gen.setAttribute("aria-label", "Bilet rapid de cota 2");
  gen.innerHTML = `<div class="gen-h"><div><b>⚡ Bilet rapid de cota 2</b><span>Din meciurile care n-au început încă: azi, mâine și poimâine.</span></div>
    <button type="button" class="go" data-gen>Generează cota 2</button></div><div id="genRes" aria-live="polite"></div>`;
  C.prepend(gen);
  const hm = u => new Intl.DateTimeFormat("ro-RO", { timeZone: "Europe/Bucharest", hour: "2-digit", minute: "2-digit" }).format(new Date(u));
  let genExcl = [], genLast = null, genPrev = null;
  function genRun(again) {
    const out = $("genRes"), btn = gen.querySelector("[data-gen]");
    if (!window.TicketGen || !FP.today) { out.innerHTML = `<p>Datele meciurilor nu s-au încărcat încă. Încearcă din nou în câteva secunde.</p>`; return; }
    const dayOf = new Map(), ms = [];
    for (const d of (DAYS ? DAYS.map(x => x.d) : [FP.today])) for (const m of d.matches) { const k = m.home + "|" + m.away; if (!dayOf.has(k)) { dayOf.set(k, d.day); ms.push(m); } }
    const res = TicketGen.build(ms, m => { try { return FP.computeFor(m.comp, m.home, m.away); } catch (e) { return null; } }, { excl: genExcl });
    const t = res.tickets.find(x => x.id === "c2");
    if (!t || !t.legs.length) {
      if (genExcl.length && !again) { genExcl = []; return genRun(true); } // s-au terminat variantele: o iau de la capăt
      out.innerHTML = `<p>Acum nu găsesc o combinație de cota 2 din meciurile care n-au început (fiecare selecție trebuie să aibă peste 55% șanse).</p>`; return;
    }
    const S = FP.S, cur = Array.isArray(S.slip) ? S.slip : [];
    const mine = genLast && cur.length === genLast.length && cur.every((x, i) => x.home === genLast[i].home && x.away === genLast[i].away && x.mk === genLast[i].mk);
    if (cur.length && !mine) genPrev = cur.slice(); // confirm() e blocat pe site: înlocuiesc direct și las „pune-l înapoi”
    genExcl.push(...t.legs.map(l => l.home + "|" + l.away + "|" + l.mk));
    S.slip = t.legs.map(l => ({ src: "azi", comp: l.comp, home: l.home, away: l.away, mk: l.mk, utc: l.utc, day: dayOf.get(l.home + "|" + l.away), odd: l.real ? l.est.toFixed(2) : "", est: +l.est.toFixed(2) }));
    genLast = S.slip.slice(); FP.save(); FP.slipMarks(); FP.slipBar();
    const allReal = t.legs.every(l => l.real);
    out.innerHTML = `<div class="gen-t"><span>Cota ${allReal ? "" : "aprox. "}<b>${allReal ? "" : "~"}${t.est.toFixed(2)}</b></span><span>Șansa reală <b>${Math.round(t.p * 100)}%</b></span><span>${t.legs.length} ${t.legs.length === 1 ? "selecție" : "selecții"}</span></div>
      <ul>${t.legs.map(l => { const mk = FP.MK[l.mk], d = dayOf.get(l.home + "|" + l.away);
        return `<li><span><b>${esc(l.home)} – ${esc(l.away)}</b><small>${esc(rel(d).toLowerCase())}, ${hm(l.utc)} · <i>${esc(mk ? mk.t : l.mk)}</i> ${esc(mk ? mk.d(l.home, l.away) : "")} · șansă ${Math.round(l.p * 100)}%</small></span><span class="o">${l.real ? "" : "~"}${l.est.toFixed(2)}</span></li>`; }).join("")}</ul>
      <p>✓ E pe biletul tău.${genPrev ? ` Biletul tău de dinainte (${genPrev.length} ${genPrev.length === 1 ? "selecție" : "selecții"}) e pus deoparte: <button type="button" class="linkb" data-genundo>pune-l înapoi</button>.` : ""}${allReal ? "" : " Cotele cu „~” sunt estimate (pentru piața asta nu avem media caselor): verifică-le la casa ta."} Apasă din nou pentru altă variantă. Nu e un pont sigur: un bilet de cota 2 iese cam o dată din două.</p>`;
    btn.textContent = "Altă variantă";
  }
  gen.addEventListener("click", e => { if (e.target.closest("[data-genundo]") && genPrev) { FP.S.slip = genPrev; genPrev = genLast = null; FP.save(); FP.slipMarks(); FP.slipBar();
      $("genRes").innerHTML = `<p>Am pus înapoi biletul tău de dinainte.</p>`; gen.querySelector("[data-gen]").textContent = "Generează cota 2"; return; }
    if (!e.target.closest("[data-gen]")) return; const b = e.target.closest("[data-gen]"); b.disabled = true; b.textContent = "Caut…"; setTimeout(() => { try { genRun(); } finally { b.disabled = false; if (b.textContent === "Caut…") b.textContent = "Generează cota 2"; } }, 30); });

  // „+” pe rând: verdictul, cotele casei tale și celelalte piețe; rămâne deschis după o nouă randare
  const open = new Set();
  const keyOf = fx => { const b = fx.querySelector("[data-azgo]"), m = b && FP.today && FP.today.matches[+b.dataset.azgo]; return m ? FP.today.day + "|" + m.home + "|" + m.away : ""; };
  list.addEventListener("click", e => {
    const b = e.target.closest("[data-fxmore]"); if (!b) return;
    const fx = b.closest(".fx"), on = !fx.classList.contains("open"), k = keyOf(fx);
    fx.classList.toggle("open", on); b.setAttribute("aria-expanded", String(on)); if (on) open.add(k); else open.delete(k);
  });

  // biletul meu (dreapta), din același bilet ca pagina „Bilet”
  const box = $("bsBox"), cnt = $("navSlipCount");
  function drawSlip() {
    const S = FP.S, L2 = S && Array.isArray(S.slip) ? S.slip : [];
    if (!L2.length) { box.innerHTML = `<div class="bs-h">Biletul meu</div><div class="bs-e">Apasă pe o cotă ca s-o pui pe bilet.<br>Aici vezi cota totală, câștigul posibil și șansa reală.</div>`; return; }
    const c = FP.slipCalc(), stake = parseFloat(S.stake);
    const est = !c.O && L2.every(x => parseFloat(x.odd) > 1 || x.est > 1) ? L2.reduce((a, x) => a * (parseFloat(x.odd) > 1 ? parseFloat(x.odd) : x.est), 1) : null; // cotă aproximativă
    const O = c.O || est, win = O && stake > 0 ? (est ? "~" : "") + (stake * O).toFixed(2) + " lei" : "–";
    box.innerHTML = `<div class="bs-h"><span class="n">${L2.length}</span>Biletul meu<button type="button" data-bsclear>Golește</button></div>` +
      L2.map((x, i) => { const mk = FP.MK[x.mk], q = c.ps[i], o = parseFloat(x.odd);
        return `<div class="bs-it"><button type="button" class="x" data-bsdel="${i}" aria-label="Scoate ${esc(x.home)} – ${esc(x.away)} de pe bilet">×</button>
        <div><b>${esc(mk ? mk.t : x.mk)} · ${esc(mk ? mk.d(x.home, x.away) : "")}</b><small>${esc(x.home)} – ${esc(x.away)}${x.day && x.day !== roDay(new Date()) ? " · " + esc(rel(x.day).toLowerCase()) : ""}</small></div>
        <span class="o" title="${q ? "șansa reală " + Math.round(q.pc * 100) + "%" : ""}">${o > 1 ? o.toFixed(2) : x.est > 1 ? "~" + x.est.toFixed(2) : "–"}</span></div>`; }).join("") +
      `<div class="bs-s"><div><span>Cota totală</span><b class="g">${c.O ? c.O.toFixed(2) : est ? "~" + est.toFixed(2) : "–"}</b></div>
       <div><label for="bsStake">Miza (lei)</label><input id="bsStake" type="number" min="0" step="1" inputmode="decimal" value="${esc(S.stake ?? "")}"></div>
       <div><span>Câștig posibil</span><b id="bsWin">${win}</b></div>
       <div><span>Șansa reală să iasă</span><b class="c">${c.pT !== null ? (c.pT * 100).toFixed(1) + "%" : "–"}</b></div>
       ${c.allOdds ? "" : est ? `<p>„~” = cotă estimată; scrie cotele casei tale în pagina „Bilet”.</p>` : `<p>Lipsesc cote pentru unele meciuri: scrie-le în pagina „Bilet”.</p>`}
       <a class="go" href="#bilet">Vezi biletul complet</a></div>`;
  }
  box.addEventListener("click", e => {
    const d = e.target.closest("[data-bsdel]"), cl = e.target.closest("[data-bsclear]"); if (!d && !cl) return;
    if (d) FP.S.slip.splice(+d.dataset.bsdel, 1); else FP.S.slip = [];
    FP.save(); FP.slipMarks(); FP.slipBar();
  });
  box.addEventListener("input", e => {
    if (e.target.id !== "bsStake") return; FP.S.stake = e.target.value; FP.save();
    drawSlip(); const i = $("bsStake"); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
  });
  if (cnt) new MutationObserver(drawSlip).observe(cnt, { childList: true, characterData: true, subtree: true });

  // după fiecare randare a listei
  function rendered() {
    if (!FP.today) return;
    if (!DAYS) { loadDays(); drawSlip(); }
    else if (!DAYS.some(x => x.d === FP.today)) { const k = DAYS.findIndex(x => x.day === FP.today.day); if (k >= 0) { DAYS[k].d = FP.today; FP.days = DAYS.map(x => x.d); } }
    list.querySelectorAll(".fx").forEach(fx => { if (open.has(keyOf(fx))) { fx.classList.add("open"); const b = fx.querySelector("[data-fxmore]"); if (b) b.setAttribute("aria-expanded", "true"); } });
  }
  new MutationObserver(rendered).observe(list, { childList: true });
  rendered();
})();
