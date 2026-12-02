/* Live: scor, pauză, goluri, cartonașe și schimbări pentru meciurile zilei.
   Datele (ESPN) le aduce Claude cu tools/live.mjs și le republică în data/live.json cât urmărește meciurile;
   pagina nu poate cere singură date de pe alte site-uri. Se leagă de pagină prin window.FP, ca simulator.js. */
(function () {
  "use strict";
  const FP = window.FP; if (!FP) return;
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const roTime = s => new Intl.DateTimeFormat("ro-RO", { timeZone: "Europe/Bucharest", hour: "2-digit", minute: "2-digit" }).format(new Date(s));
  const roDay = d => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Bucharest" }).format(d);
  let D = null, err = "";

  async function load() {
    try {
      const r = await fetch("data/live.json", { cache: "no-store" });
      if (r.status === 404) { D = null; err = ""; }
      else if (!r.ok) throw new Error("HTTP " + r.status);
      else { const j = await r.json(); D = j && Array.isArray(j.m) ? j : null; err = ""; }
    } catch (e) { err = e.message; }
    dot(); render(); marks();
  }

  // minutul de acum: din ceasul ESPN la ultima citire + timpul trecut de atunci (cel mult 15 min)
  function minute(m) {
    if (m.sn === "HALFTIME") return "Pauză";
    if (/\+/.test(m.clk || "") || m.per > 2) return m.clk || "";
    const dt = Math.min(Math.max(0, (Date.now() - Date.parse(D.updated)) / 1000), 900), mn = Math.floor((m.sec + dt) / 60), cap = m.per === 1 ? 45 : 90;
    return mn > cap ? cap + "+'" : Math.max(1, mn) + "'";
  }
  const OFF = { POSTPONED: "Amânat", CANCELED: "Anulat", ABANDONED: "Abandonat", SUSPENDED: "Suspendat" };
  const status = m => m.st === "in" ? `<span class="lvs on">● ${esc(minute(m))}</span>`
    : m.st === "post" ? `<span class="lvs">${OFF[m.sn] || "Final"}</span>` : `<span class="lvs">${OFF[m.sn] || roTime(m.utc)}</span>`;
  const card = c => `<i class="lvcd ${c}" aria-hidden="true"></i>`;
  function evText(e, m) {
    const [, t, , p1, p2] = e, b = `<b>${esc(p1)}</b>`;
    if (t === "g") return `⚽ ${b}${p2 ? ` <small>pasă: ${esc(p2)}</small>` : ""}`;
    if (t === "pen") return `⚽ ${b} <small>(penalty)</small>`;
    if (t === "og") return `⚽ ${b} <small>(autogol)</small>`;
    if (t === "pm") return `✕ ${b} <small>ratează penalty</small>`;
    if (t === "y") return `${card("y")}<span class="sr">Galben: </span>${b}`;
    if (t === "r") return `${card("r")}<span class="sr">Roșu: </span>${b} <small>eliminat</small>`;
    if (t === "s") return `<span class="lvin">▲ ${esc(p1)}</span> <span class="lvout">▼ ${esc(p2)}</span><span class="sr"> (schimbare: intră ${esc(p1)}, iese ${esc(p2)})</span>`;
    return "";
  }
  function match(m) {
    const n = (t, s) => m.ev.filter(e => e[1] === t && e[2] === s).length;
    const cnt = s => `${card("y")}${n("y", s)} ${card("r")}${n("r", s)} <span class="lvsw">⇄ ${n("s", s)}</span>`;
    const rows = m.ev.map(e => e[1] === "ht"
      ? `<li class="lvhtr">Pauză${m.ht ? ` · ${m.ht[0]} – ${m.ht[1]}` : ""}</li>`
      : `<li><span>${e[2] === "h" ? evText(e, m) : ""}</span><b class="lvmin">${esc(e[0])}</b><span>${e[2] === "a" ? evText(e, m) : ""}</span></li>`).join("");
    const url = /^\d+$/.test(m.id) ? `https://www.espn.com/soccer/match/_/gameId/${m.id}` : "";
    return `<article class="lvm ${m.st}"><div class="lvh"><span>${esc(m.ln)} · ${roTime(m.utc)}</span>${status(m)}</div>
      <div class="lvsb"><span>${esc(m.h)}</span><b>${m.st === "pre" ? "–" : `${m.hs} – ${m.as}`}</b><span>${esc(m.a)}</span></div>
      ${m.st !== "pre" ? `<div class="lvsum"><span>${cnt("h")}</span><span>${m.ht && (m.per > 1 || m.st === "post") ? `Pauză: ${m.ht[0]} – ${m.ht[1]}` : ""}</span><span>${cnt("a")}</span></div>` : ""}
      ${rows ? `<details${m.st === "in" ? " open" : ""}><summary>Goluri, cartonașe, schimbări (${m.ev.filter(e => e[1] !== "ht").length})</summary><ol class="lvev">${rows}</ol></details>` : ""}
      ${url ? `<a class="lvx" href="${url}" target="_blank" rel="noopener">Pe ESPN, în timp real ↗</a>` : ""}</article>`;
  }
  function render() {
    if (document.body.dataset.view !== "live") return;
    const pane = $("livePane");
    if (!D) { pane.innerHTML = `<p class="lvnote">${err ? `Datele live nu s-au încărcat (${esc(err)}).` : "Scorurile live apar aici când Claude urmărește meciurile zilei."}</p>`; return; }
    const age = Math.round((Date.now() - Date.parse(D.updated)) / 60000), live = D.m.filter(m => m.st === "in");
    const old = D.day !== roDay(new Date());
    const grp = (t, ms) => ms.length ? `<h2 class="lvg">${t}</h2><div class="lvgrid">${ms.map(match).join("")}</div>` : "";
    pane.innerHTML = `<p class="lvnote">Ultima actualizare: <b>${roTime(D.updated)}</b> (${age < 1 ? "acum" : `acum ${age} min`}). Scorurile vin de la ESPN și nu sunt în timp real: Claude le aduce aici cam o dată la 2–3 minute, cât urmărește meciurile, iar pagina se actualizează singură.</p>
      ${old ? `<p class="lvwarn">Datele sunt din ${esc(D.day)}, nu de azi.</p>` : live.length && age >= 8 ? `<p class="lvwarn">Datele au ${age} minute: probabil Claude nu mai urmărește acum meciurile, așa că scorul de aici poate fi vechi. Pentru scorul exact, apasă „Pe ESPN” la meci.</p>` : ""}
      ${grp(`În desfășurare (${live.length})`, live)}${grp("Urmează", D.m.filter(m => m.st === "pre"))}${grp("Terminate", D.m.filter(m => m.st === "post"))}`;
  }
  // ===== pe prima pagină: banda „Se joacă acum” și scorul pe meciurile care au început =====
  let stripH = "";
  function marks() {
    const strip = $("lvStrip"), live = D ? D.m.filter(m => m.st === "in") : [];
    const h = live.length ? `<span class="lvsth"><span class="lvdot2"></span>Se joacă acum</span>` + live.map(m => { const [a, b] = (m.k || "").split("|");
      return `<a class="lvchip" href="#live"><span>${esc(a || m.h)}</span><b>${m.hs}–${m.as}</b><span>${esc(b || m.a)}</span><small>${esc(minute(m))}</small></a>`; }).join("") + `<a class="lvall" href="#live">Toate scorurile →</a>` : "";
    if (strip && h !== stripH) { stripH = h; strip.innerHTML = h; strip.hidden = !h; }
    const K = {}; if (D) for (const m of D.m) if (m.k) K[m.k] = m;
    const ms = FP.today && FP.today.matches; if (!ms) return;
    document.querySelectorAll("#aziList .fx").forEach(fx => {
      const b = fx.querySelector("[data-azgo]"), m = b && ms[+b.dataset.azgo]; if (!m) return;
      const L = K[m.home + "|" + m.away], c = !L || L.st === "pre" ? "" : L.st === "post" ? "lvend" : "lvon";
      const html = c ? `<span class="lvsc">${L.hs}–${L.as}</span><small class="lvst${c === "lvon" ? " on" : ""}">${c === "lvon" ? "● " + esc(minute(L)) : OFF[L.sn] || "Final"}</small>` : "";
      if (fx.dataset.lv === html) return; // nimic nou
      fx.dataset.lv = html; fx.classList.toggle("lvon", c === "lvon"); fx.classList.toggle("lvend", c === "lvend");
      const t = fx.querySelector(".fx-time"); if (!t) return;
      t.querySelectorAll(".lvx2").forEach(x => x.remove());
      if (html) t.insertAdjacentHTML("beforeend", `<span class="lvx2">${html}</span>`);
    });
  }
  function dot() { const d = document.querySelector(".nav .lvdot"); if (d) d.hidden = !(D && D.m.some(m => m.st === "in")); }

  const css = `
  #v-live .lvnote{color:var(--mut);font-size:14px;margin:12px 0}#v-live .lvnote b{color:var(--ink)}
  #v-live .lvwarn{background:var(--warnbg);border-left:3px solid var(--yel);padding:8px 12px;border-radius:6px;font-size:14px}
  #v-live .lvg{font:700 20px "Barlow Condensed",sans-serif;margin:20px 0 10px}
  #v-live .lvgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,380px),1fr));gap:12px;align-items:start}
  #v-live .lvm{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 14px;min-width:0}
  #v-live .lvm.in{border-color:color-mix(in srgb,var(--red) 55%,var(--line))}
  #v-live .lvh{display:flex;justify-content:space-between;gap:8px;font-size:13px;color:var(--mut)}
  #v-live .lvs{font-weight:700;color:var(--ink)}#v-live .lvs.on{color:var(--red)}
  #v-live .lvsb{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:10px;align-items:center;margin:8px 0 4px;font-weight:700}
  #v-live .lvsb span:last-child{text-align:right}#v-live .lvsb b{font:800 30px "Barlow Condensed",sans-serif;color:var(--yel);white-space:nowrap}
  #v-live .lvsum{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:8px;font-size:13px;color:var(--mut);align-items:center}
  #v-live .lvsum span:last-child{text-align:right}
  #v-live .lvcd{display:inline-block;width:9px;height:12px;border-radius:2px;margin:0 3px 0 6px;vertical-align:-1px}#v-live .lvcd.y{background:var(--yel)}#v-live .lvcd.r{background:var(--red)}
  #v-live .lvsw{margin-left:6px}
  #v-live details{margin-top:8px}#v-live summary{cursor:pointer;color:var(--acc);font-size:14px;min-height:32px;display:flex;align-items:center}
  #v-live .lvev{list-style:none;margin:4px 0 0;padding:0;font-size:13px}
  #v-live .lvev li{display:grid;grid-template-columns:minmax(0,1fr) 52px minmax(0,1fr);gap:6px;padding:5px 0;border-top:1px solid var(--line);align-items:baseline}
  #v-live .lvev li>span:last-child{text-align:right}#v-live .lvev small{color:var(--mut)}
  #v-live .lvmin{text-align:center;color:var(--mut);font-weight:600}
  #v-live .lvev li.lvhtr{display:block;text-align:center;color:var(--mut);font-weight:700;background:var(--panel);border-radius:6px}
  #v-live .lvin{color:var(--good)}#v-live .lvout{color:var(--mut)}
  #v-live .lvx{display:inline-block;margin-top:8px;font-size:13px;color:var(--acc)}
  #v-live .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
  .lvstrip{display:flex;align-items:center;gap:8px;overflow-x:auto;margin-top:14px;padding:2px 0 4px;scrollbar-width:thin}.lvstrip[hidden]{display:none}
  .lvsth{display:inline-flex;align-items:center;gap:7px;flex:none;font:700 15px Barlow,sans-serif;color:var(--red);margin-right:4px}
  .lvdot2{width:9px;height:9px;border-radius:50%;background:var(--red);box-shadow:0 0 0 0 rgba(255,91,79,.6);animation:lvp 1.6s ease-out infinite}
  @keyframes lvp{70%{box-shadow:0 0 0 7px rgba(255,91,79,0)}100%{box-shadow:0 0 0 0 rgba(255,91,79,0)}}
  @media(prefers-reduced-motion:reduce){.lvdot2{animation:none}}
  .lvchip{display:inline-flex;align-items:center;gap:7px;flex:none;min-height:40px;padding:0 12px;border-radius:10px;background:var(--card);border:1px solid var(--line);border-left:3px solid var(--red);color:var(--ink);text-decoration:none;font:600 14px Barlow,sans-serif;white-space:nowrap}
  .lvchip:hover{background:var(--rowh)}.lvchip b{font:800 19px "Barlow Condensed",sans-serif;color:var(--yel)}.lvchip small{color:var(--red);font-weight:700}
  .lvall{flex:none;font-size:14px;color:var(--acc);white-space:nowrap;padding:0 6px}
  .fx-time .lvx2{display:block;margin-top:6px}.fx-time .lvsc{display:block;font:800 22px/1 "Barlow Condensed",sans-serif;color:var(--yel)}
  .fx-time .lvst{display:block;font-size:12px;font-weight:700;color:var(--mut)}.fx-time .lvst.on{color:var(--red)}
  .fx.lvon .fx-time>small,.fx.lvend .fx-time>small{display:none}
  .fx.lvon{box-shadow:inset 3px 0 0 var(--red)}.fx.lvon .fx-odds,.fx.lvon .fx-verdict{opacity:.55}.fx.lvon .fx-note,.fx.lvend .fx-note{display:none}
  .fx.lvend{grid-template-columns:58px minmax(0,1fr) auto;grid-template-areas:"time teams go"}.fx.lvend .fx-odds,.fx.lvend .fx-verdict{display:none}
  @media(max-width:600px){.fx.lvend{grid-template-columns:46px minmax(0,1fr) auto;grid-template-areas:"time teams go"}.fx.lvend .fx-go button{width:auto}}
  .nav .lvdot{display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--red);margin-left:5px;vertical-align:middle}.nav .lvdot[hidden]{display:none}
  @media(max-width:760px){.nav{overflow-x:auto;min-width:0;justify-content:flex-start;scrollbar-width:none}.nav::-webkit-scrollbar{display:none}.nav a{flex:none}.nav a:first-child{margin-left:auto}}`;
  document.head.insertAdjacentHTML("beforeend", `<style>${css}</style>`);
  const before = document.querySelector('.nav a[data-view="sim"]') || document.querySelector('.nav a[data-view="info"]'), link = document.createElement("a");
  link.href = "#live"; link.dataset.view = "live";
  link.innerHTML = `<span class="l">Live</span><span class="s">Live</span><span class="lvdot" hidden title="Se joacă acum"></span>`;
  if (before) before.before(link); else { const nav = document.querySelector(".nav"); if (nav) nav.append(link); }
  link.addEventListener("click", e => { if (location.hash === "#live") { e.preventDefault(); FP.show("live"); } });
  const sec = document.createElement("section"); sec.className = "view"; sec.id = "v-live"; sec.hidden = true;
  sec.innerHTML = `<div class="wrap top"><div class="hero"><h1>Live</h1><p class="sub">Scor, pauză, goluri, cartonașe și schimbări la meciurile de azi.</p></div><div id="livePane"></div></div>`;
  (document.querySelector("main") || document.body).append(sec);
  FP.VIEWS.push("live");
  const azHero = document.querySelector("#v-azi .azihead"), strip = document.createElement("div");
  strip.id = "lvStrip"; strip.className = "lvstrip"; strip.hidden = true; strip.setAttribute("aria-label", "Meciuri care se joacă acum");
  if (azHero) azHero.after(strip);
  const azList = $("aziList"); if (azList) new MutationObserver(marks).observe(azList, { childList: true }); // lista se refă la fiecare randare

  new MutationObserver(() => {
    const cur = document.querySelector(".nav a[aria-current=page]"); if (cur) cur.scrollIntoView({ block: "nearest", inline: "nearest" }); // pe telefon meniul se derulează
    const vw = document.body.dataset.view;
    if (vw === "live") { render(); load(); } else if (vw === "azi") { marks(); load(); }
  }).observe(document.body, { attributes: true, attributeFilter: ["data-view"] });
  setInterval(() => { const vw = document.body.dataset.view; if (vw === "live") render(); else if (vw === "azi") marks(); }, 30000); // minutul merge mai departe
  setInterval(() => { const vw = document.body.dataset.view; if ((vw === "live" || vw === "azi") && !document.hidden) load(); }, 60000);
  load();
  if (location.hash === "#live" && FP.today) FP.show("live");
})();
