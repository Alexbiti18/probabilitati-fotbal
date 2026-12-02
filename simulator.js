/* Simulator: 1) pariuri cu bani virtuali pe meciurile de azi, 2) o strategie testată pe meciurile din ultimele sezoane,
   cu cotele reale ale caselor, 3) un meci jucat de 10.000 de ori. Nimic de aici nu e un pariu adevărat.
   Se leagă de pagină prin window.FP (pus la sfârșitul scriptului principal din index.html). */
(function () {
  "use strict";
  const FP = window.FP; if (!FP) return;
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (x, d = 2) => Number(x).toLocaleString("ro-RO", { minimumFractionDigits: 0, maximumFractionDigits: d });
  const lei = x => fmt(x) + " lei", sg = x => (x > 0.004 ? "+" : x < -0.004 ? "−" : "") + lei(Math.abs(x));
  const pc0 = p => Math.round(p * 100) + "%", r2 = x => Math.round(x * 100) / 100;
  const roTime = s => new Intl.DateTimeFormat("ro-RO", { timeZone: "Europe/Bucharest", hour: "2-digit", minute: "2-digit" }).format(new Date(s));
  const roDT = s => new Intl.DateTimeFormat("ro-RO", { timeZone: "Europe/Bucharest", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(s));
  const roD = s => new Intl.DateTimeFormat("ro-RO", { day: "numeric", month: "short", year: "numeric" }).format(new Date(s + "T12:00:00Z"));
  const WIN = { "1": (h, a) => h > a, "X": (h, a) => h === a, "2": (h, a) => h < a, "1X": (h, a) => h >= a, "X2": (h, a) => h <= a, "12": (h, a) => h !== a,
    o15: (h, a) => h + a >= 2, u15: (h, a) => h + a <= 1, o25: (h, a) => h + a >= 3, u25: (h, a) => h + a <= 2, o35: (h, a) => h + a >= 4, u35: (h, a) => h + a <= 3,
    gg: (h, a) => h > 0 && a > 0, ng: (h, a) => !(h > 0 && a > 0) };
  const MKS = ["1", "X", "2", "1X", "X2", "o25", "u25", "gg", "ng"];

  // ===== starea simulatorului (doar în acest browser) =====
  const KEY = "fotbal-sim";
  const V = { start: 1000, bal: 1000, bets: [], draft: [], stake: "10", tab: "bani",
    st: { s: "fav", lo: "1.01", hi: "10", lg: "all", se: "all", mode: "fix", amt: "10", start: "1000" }, ms: { i: 0, h: 0, a: 0 } };
  try { const s = JSON.parse(localStorage.getItem(KEY) || "null"); if (s && typeof s === "object") Object.assign(V, s); } catch (e) {}
  const saveV = () => { try { localStorage.setItem(KEY, JSON.stringify(V)); } catch (e) {} };

  // ===== șanse și cote pentru meciurile de azi =====
  const rC = {};
  function pOf(m, k) {
    const q = m.market && m.market.p && m.market.p[k]; if (q > 0) return q;
    const key = m.home + "|" + m.away;
    if (!(key in rC)) { try { rC[key] = FP.computeFor(m.comp, m.home, m.away); } catch (e) { rC[key] = null; } }
    return rC[key] && FP.MK[k] ? FP.MK[k].p(rC[key]) : null;
  }
  function oddOf(m, k) { // cota medie reală a caselor, altfel cota corectă minus ~6% marjă
    const real = m.market && m.market.odds && m.market.odds[k]; if (real > 1) return { o: real, real: true };
    const p = pOf(m, k); return p > 0 ? { o: Math.max(1.01, Math.floor(100 / p / 1.06) / 100), real: false } : null;
  }
  const today = () => (FP.today && FP.today.matches) || [];
  const upcoming = () => today().filter(m => Date.parse(m.utc) > Date.now() + 60000);
  const findM = l => today().find(m => m.home === l.home && m.away === l.away);
  const mkT = k => FP.MK[k] ? FP.MK[k].t : k, mkD = (k, h, a) => FP.MK[k] ? FP.MK[k].d(h, a) : "";

  // probabilitatea de a fi pe plus după n bilete jucate cu aceeași cotă și șansă (binomial)
  function upAfter(n, p, o) {
    const need = Math.floor(n / o + 1e-9) + 1; if (need > n) return 0; if (p >= 1) return 1; if (p <= 0) return 0;
    let pm = Math.pow(1 - p, n), s = 0;
    for (let k = 0; k <= n; k++) { if (k >= need) s += pm; pm = pm * (n - k) / (k + 1) * p / (1 - p); }
    return Math.min(1, s);
  }

  // ===== rezultatele (puse de Claude după meciuri) =====
  let RES = null;
  async function loadRes() { try { const r = await fetch("data/rezultate.json", { cache: "no-store" }); if (r.ok) RES = (await r.json()).res || {}; } catch (e) {} }
  function settle() {
    if (!RES) return; let ch = false;
    for (const b of V.bets) {
      if (b.status !== "în joc") continue;
      for (const l of b.legs) {
        if (l.res) continue; const s = RES[`${l.home}|${l.away}|${l.utc.slice(0, 10)}`]; if (!s) continue;
        const [h, a] = s.split("-").map(Number); l.score = s; l.res = WIN[l.mk](h, a) ? "câștigat" : "pierdut"; ch = true;
      }
      if (b.legs.some(l => l.res === "pierdut")) { b.status = "pierdut"; b.ret = 0; b.done = new Date().toISOString(); ch = true; }
      else if (b.legs.every(l => l.res === "câștigat")) { b.status = "câștigat"; b.ret = r2(b.stake * b.odd); V.bal = r2(V.bal + b.ret); b.done = new Date().toISOString(); ch = true; }
    }
    if (ch) saveV();
  }

  // ===== grafic simplu al soldului =====
  function chart(vals, start, label) {
    if (vals.length < 2) return "";
    const step = Math.max(1, Math.ceil(vals.length / 400)), v = vals.filter((x, i) => i % step === 0 || i === vals.length - 1);
    const mn = Math.min(start, ...v), mx = Math.max(start, ...v), span = mx - mn || 1, W = 600, H = 150;
    const y = x => (H - 8 - (x - mn) / span * (H - 16)).toFixed(1), X = i => (i / (v.length - 1) * W).toFixed(1);
    const up = v[v.length - 1] >= start;
    return `<svg class="smchart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${esc(label)}">
      <line x1="0" x2="${W}" y1="${y(start)}" y2="${y(start)}" class="base"/>
      <polyline fill="none" stroke="${up ? "var(--acc)" : "var(--red)"}" stroke-width="2.5" vector-effect="non-scaling-stroke" points="${v.map((x, i) => X(i) + "," + y(x)).join(" ")}"/></svg>
      <div class="smaxis"><span>început: ${lei(start)}</span><span>acum: ${lei(v[v.length - 1])}</span></div>`;
  }

  // ===== 1) bani virtuali =====
  function stats() {
    const done = V.bets.filter(b => b.status !== "în joc"), open = V.bets.filter(b => b.status === "în joc");
    const staked = done.reduce((a, b) => a + b.stake, 0), ret = done.reduce((a, b) => a + (b.ret || 0), 0);
    return { done, open, staked, profit: ret - staked, exp: done.reduce((a, b) => a + b.stake * (b.p * b.odd - 1), 0),
      won: done.filter(b => b.status === "câștigat").length, pend: open.reduce((a, b) => a + b.stake, 0) };
  }
  function draftInfo() {
    const legs = V.draft.map(d => { const m = findM(d), q = m && oddOf(m, d.mk), p = m && pOf(m, d.mk); return m && q && p ? { ...d, m, o: q.o, real: q.real, p } : null; }).filter(Boolean);
    return { legs, o: r2(legs.reduce((a, l) => a * l.o, 1)), p: legs.reduce((a, l) => a * l.p, 1) };
  }
  let askReset = false; // prompt() e blocat pe site: suma se scrie în pagină
  function renderBani() {
    settle();
    const T = FP.today, ups = upcoming(), st = stats();
    V.draft = V.draft.filter(d => ups.some(m => m.home === d.home && m.away === d.away));
    const inD = (m, k) => V.draft.some(d => d.home === m.home && d.away === m.away && d.mk === k);
    const roi = st.staked ? st.profit / st.staked : 0;
    let h = `<dl class="smstats">
      <div><dt>Sold virtual</dt><dd>${lei(V.bal)}</dd><small>ai pornit cu ${lei(V.start)}</small></div>
      <div><dt>Profit</dt><dd class="${st.profit >= 0 ? "pos" : "neg"}">${st.done.length ? sg(st.profit) : "–"}</dd><small>${st.done.length ? "randament " + (roi * 100).toFixed(1) + "%" : "încă niciun bilet încheiat"}</small></div>
      <div><dt>Bilete</dt><dd>${st.done.length} încheiate</dd><small>${st.won} câștigate · ${st.open.length} în joc${st.pend ? " (" + lei(st.pend) + ")" : ""}</small></div>
      <div><dt>După șanse</dt><dd>${st.done.length ? sg(st.exp) : "–"}</dd><small>cât era de așteptat; diferența e noroc</small></div></dl>`;
    const list = ups.length ? ups.map(m => { const i = today().indexOf(m);
      return `<div class="smrow"><div class="smt"><b>${roTime(m.utc)}</b><span>${esc(m.home)} – ${esc(m.away)}</span></div><div class="smk">${MKS.map(k => { const q = oddOf(m, k); if (!q) return "";
        return `<button type="button" class="sob${inD(m, k) ? " sel" : ""}" data-sv="${i}" data-k="${k}" aria-pressed="${inD(m, k)}" title="${esc(mkD(k, m.home, m.away))}"><span>${esc(mkT(k))}</span><b>${q.real ? "" : "~"}${q.o.toFixed(2)}</b></button>`; }).join("")}</div></div>`; }).join("")
      : `<p class="small">${T && T.matches && T.matches.length ? "Toate meciurile de azi au început. Revino mâine, după actualizarea de dimineață." : "Încă nu sunt meciuri pentru azi."}</p>`;
    const d = draftInfo(), stake = parseFloat(String(V.stake).replace(",", ".")), sOk = stake >= 1 && stake <= V.bal;
    const slip = (FP.S && Array.isArray(FP.S.slip) ? FP.S.slip : []).filter(x => ups.some(m => m.home === x.home && m.away === x.away) && FP.MK[x.mk]);
    let dr = `<div class="smhd"><h2>Biletul virtual</h2>${slip.length ? `<button type="button" class="chip" data-simact="fromslip">Ia de pe „Bilet” (${slip.length})</button>` : ""}</div>`;
    if (!d.legs.length) dr += `<p class="small">Apasă pe cote, în stânga, ca să pui meciuri pe bilet. Cotele fără „~” sunt media reală a caselor; cele cu „~” sunt estimate.</p>`;
    else {
      const ev = d.p * d.o - 1, up = upAfter(100, d.p, d.o);
      dr += `<ol class="smlegs">${d.legs.map((l, j) => `<li><span><b>${esc(mkT(l.mk))}</b> · ${esc(l.home)} – ${esc(l.away)}<small>${esc(mkD(l.mk, l.home, l.away))} · șansa ${pc0(l.p)}</small></span><span class="o">${l.real ? "" : "~"}${l.o.toFixed(2)}</span><button type="button" class="x" data-simdel="${j}" aria-label="Scoate de pe bilet">×</button></li>`).join("")}</ol>
        <div class="smsum"><div><small>Cota totală</small><b class="o">${d.o.toFixed(2)}</b></div><div><small>Șansa să iasă</small><b>${(d.p * 100).toFixed(1)}%</b></div>
        <label><small>Miza (lei virtuali)</small><input id="simStake" inputmode="decimal" value="${esc(V.stake)}"></label><div><small>Câștig dacă iese</small><b>${sOk ? lei(r2(stake * d.o)) : "–"}</b></div></div>
        <p class="smlong">Dacă ai juca biletul ăsta de 100 de ori${sOk ? " cu " + lei(stake) : ""}: în medie ai termina cu <b class="${ev >= 0 ? "pos" : "neg"}">${sOk ? sg(100 * stake * ev) : (ev * 100).toFixed(1) + "% din bani"}</b> și ai fi pe plus în <b>${pc0(up)}</b> din cazuri.</p>
        <button type="button" class="go" data-simact="place"${sOk ? "" : " disabled"}>Joacă virtual</button>${sOk ? "" : `<p class="small neg">${stake > V.bal ? "Nu ai destui bani virtuali." : "Scrie o miză de cel puțin 1 leu."}</p>`}`;
    }
    const hist = V.bets.slice().reverse().slice(0, 40).map(b => { const can = b.status === "în joc" && b.legs.every(l => Date.parse(l.utc) > Date.now());
      return `<li class="${b.status === "câștigat" ? "ok" : b.status === "pierdut" ? "ko" : ""}"><div class="hh"><span>${roDT(b.at)}</span><span class="stt">${b.status === "câștigat" ? "Câștigat " + sg(b.ret - b.stake) : b.status === "pierdut" ? "Pierdut " + sg(-b.stake) : "În joc"}</span></div>
        <div class="hl">${b.legs.map(l => `<span>${esc(l.home)} – ${esc(l.away)}: <b>${esc(mkT(l.mk))}</b> ${l.res ? (l.res === "câștigat" ? "✓" : "✗") + " " + esc(l.score) : ""}</span>`).join("")}</div>
        <div class="hf">Miză ${lei(b.stake)} · cota ${b.odd.toFixed(2)} · șansa ${pc0(b.p)}${can ? ` · <button type="button" class="lnk" data-simcancel="${esc(b.id)}">anulează</button>` : ""}</div></li>`; }).join("");
    let vals = [V.start], cur = V.start; for (const b of V.bets) if (b.status !== "în joc") { cur += (b.ret || 0) - b.stake; vals.push(cur); }
    h += `<div class="smgrid"><section class="smcard"><h2>Meciurile de azi care n-au început</h2>${list}</section><section class="smcard smdraft">${dr}</section></div>
      <section class="smcard"><div class="smhd"><h2>Biletele tale virtuale</h2>${askReset ? `<span class="smreset"><label>Pornești cu <input id="simStart" type="number" min="1" step="1" inputmode="decimal" value="${V.start}"> lei</label> <button type="button" class="chip" data-simact="reset2">Șterge tot și pornește</button> <button type="button" class="chip" data-simact="reset0">Renunț</button></span>` : `<button type="button" class="chip" data-simact="reset">Începe de la zero</button>`}</div>${askReset ? `<p class="smnote">Biletele virtuale de până acum se șterg.</p>` : ""}
      ${chart(vals, V.start, "Evoluția soldului virtual")}
      ${hist ? `<ul class="smhist">${hist}</ul>` : `<p class="small">Încă n-ai jucat niciun bilet virtual.</p>`}
      <p class="small">Biletele se închid singure după ce Claude pune rezultatele (de obicei la miezul nopții și dimineața). Banii sunt virtuali și rămân doar în acest browser.</p></section>`;
    return h;
  }

  // ===== 2) strategie pe meciurile trecute =====
  let HIST = null;
  async function loadHist() { if (!HIST) { const r = await fetch("data/istoric.json"); if (!r.ok) throw new Error("HTTP " + r.status); HIST = await r.json(); } return HIST; }
  const BANDS = { t2: [2, 2.35], t3: [3, 4], t6: [6, 9] };
  const STRATS = [["fav", "Favorita câștigă (1 sau 2, cota cea mai mică)"], ["und", "Outsiderul câștigă (1 sau 2, cota cea mai mare)"], ["h", "Gazdele câștigă (1)"], ["d", "Egal (X)"],
    ["a", "Oaspeții câștigă (2)"], ["o", "Peste 2.5 goluri"], ["u", "Sub 2.5 goluri"], ["t2", "Biletul zilei de cota ~2"], ["t3", "Biletul zilei de cota 3–4"], ["t6", "Biletul zilei de cota 6+"]];
  function picks(r) { // selecțiile unui meci: [cotă, șansă fără marjă, a ieșit, nume]
    const [, , , , , hg, ag, o1, ox, o2, oo, ou] = r, s3 = 1 / o1 + 1 / ox + 1 / o2, s2 = oo && ou ? 1 / oo + 1 / ou : 0;
    const L = { h: [o1, 1 / o1 / s3, hg > ag, "1"], d: [ox, 1 / ox / s3, hg === ag, "X"], a: [o2, 1 / o2 / s3, hg < ag, "2"],
      o: s2 ? [oo, 1 / oo / s2, hg + ag >= 3, "Peste 2.5"] : null, u: s2 ? [ou, 1 / ou / s2, hg + ag <= 2, "Sub 2.5"] : null };
    L.fav = o1 <= o2 ? L.h : L.a; L.und = o1 <= o2 ? L.a : L.h; return L;
  }
  function bestTicket(legs, lo, hi) { // cea mai mare șansă cu cota totală în bandă, câte o selecție pe meci (șansa scade la fiecare selecție adăugată)
    legs.sort((x, y) => y.p - x.p); let best = null, n = 0;
    const rec = (i, used, o, p, ch) => {
      if (ch.length && o >= lo) { if (!best || p > best.p) best = { p, o, legs: ch.slice() }; return; }
      if (ch.length >= 6 || ++n > 200000) return;
      for (let k = i; k < legs.length; k++) { const l = legs[k]; if (used.has(l.mi)) continue; const no = o * l.odd, np = p * l.p;
        if (no > hi || (best && np <= best.p)) continue; used.add(l.mi); ch.push(l); rec(k + 1, used, no, np, ch); ch.pop(); used.delete(l.mi); }
    };
    rec(0, new Set(), 1, 1, []); return best;
  }
  function runStrat(H, o) {
    const rows = H.m.filter(r => (o.lg === "all" || r[1] === o.lg) && (o.se === "all" || r[2] === +o.se)), bets = [];
    if (BANDS[o.s]) {
      const [lo, hi] = BANDS[o.s]; let i = 0;
      while (i < rows.length) {
        const day = rows[i][0], legs = [];
        for (; i < rows.length && rows[i][0] === day; i++) { const L = picks(rows[i]);
          for (const k of ["h", "d", "a", "o", "u"]) { const x = L[k]; if (x && x[1] >= 0.55 && x[0] >= 1.1) legs.push({ mi: i, odd: x[0], p: x[1], win: x[2], txt: `${rows[i][3]} – ${rows[i][4]}: ${x[3]} (${rows[i][5]}-${rows[i][6]})` }); } }
        const t = bestTicket(legs, lo, hi);
        if (t) bets.push({ d: day, txt: t.legs.map(l => l.txt).join(" + "), odd: r2(t.legs.reduce((a, l) => a * l.odd, 1)), p: t.p, win: t.legs.every(l => l.win) });
      }
    } else {
      const lo = parseFloat(o.lo) || 1.01, hi = parseFloat(o.hi) || 1000;
      for (const r of rows) { const x = picks(r)[o.s]; if (!x || x[0] < lo || x[0] > hi) continue;
        bets.push({ d: r[0], txt: `${r[3]} – ${r[4]}: ${x[3]} (${r[5]}-${r[6]})`, odd: x[0], p: x[1], win: x[2] }); }
    }
    const start = Math.max(1, parseFloat(o.start) || 1000), amt = Math.max(0.01, parseFloat(o.amt) || 10);
    let bal = start, peak = start, dd = 0, run = 0, maxRun = 0, staked = 0, won = 0, exp = 0, played = 0, broke = null; const vals = [start];
    for (const b of bets) {
      const st = o.mode === "pct" ? r2(bal * amt / 100) : amt;
      if (st < 0.01 || st > bal + 1e-9) { broke = b.d; break; }
      played++; staked += st; exp += b.p; bal = r2(bal - st + (b.win ? st * b.odd : 0)); b.stake = st;
      if (b.win) { won++; run = 0; } else { run++; maxRun = Math.max(maxRun, run); }
      peak = Math.max(peak, bal); dd = Math.max(dd, (peak - bal) / peak); vals.push(bal);
    }
    return { bets: bets.slice(0, played), played, won, exp, staked, start, bal, profit: bal - start, dd, maxRun, broke, vals };
  }
  let lastRun = null;
  function renderStrat() {
    const o = V.st, sel = (id, opts, v) => `<select id="${id}">${opts.map(([k, t]) => `<option value="${k}"${String(v) === String(k) ? " selected" : ""}>${esc(t)}</option>`).join("")}</select>`;
    const H = HIST, lgs = H ? Object.entries(H.leagues) : [], ses = H ? H.seasons.map((s, i) => [i, s]) : [];
    let h = `<section class="smcard"><h2>Testează o strategie pe meciurile trecute</h2>
      <p class="small">Joci virtual, cu aceeași regulă, pe toate meciurile din ${H ? fmt(H.m.length, 0) : "cele ~4.000 de"} meciuri din top 5 campionate (${H ? H.seasons.join(", ") : "ultimele 3 sezoane"}), cu cotele medii reale ale caselor de dinainte de meci.</p>
      <div class="smform"><label class="w2">Strategia${sel("stS", STRATS, o.s)}</label>
        <label class="ou">Cota minimă<input id="stLo" inputmode="decimal" value="${esc(o.lo)}"></label><label class="ou">Cota maximă<input id="stHi" inputmode="decimal" value="${esc(o.hi)}"></label>
        <label>Campionatul${sel("stLg", [["all", "Toate cinci"], ...lgs], o.lg)}</label><label>Sezonul${sel("stSe", [["all", "Toate"], ...ses], o.se)}</label>
        <label>Miza${sel("stMode", [["fix", "Sumă fixă (lei)"], ["pct", "Procent din sold (%)"]], o.mode)}</label><label>${o.mode === "pct" ? "Procent" : "Lei pe pariu"}<input id="stAmt" inputmode="decimal" value="${esc(o.amt)}"></label>
        <label>Sold de pornire<input id="stStart" inputmode="decimal" value="${esc(o.start)}"></label>
        <button type="button" class="go" data-simact="run">Simulează</button></div>
      <p class="small">Cota minimă și maximă se aplică doar la strategiile cu un singur meci. Biletul zilei alege în fiecare zi selecțiile cu cea mai mare șansă (peste 55% fiecare), ca biletele de pe pagina de azi, dar doar din 1, X, 2, Peste 2.5 și Sub 2.5, unde există cote reale.</p></section>`;
    if (lastRun) { const R = lastRun, roi = R.staked ? R.profit / R.staked : 0;
      h += `<section class="smcard"><h2>Rezultat: ${lei(R.start)} → ${lei(R.bal)} <span class="${R.profit >= 0 ? "pos" : "neg"}">(${sg(R.profit)})</span></h2>
        ${R.played ? `<dl class="smstats">
          <div><dt>Pariuri</dt><dd>${fmt(R.played, 0)}</dd><small>${R.broke ? "ai rămas fără bani pe " + roD(R.broke) : "din " + roD(R.bets[0].d) + " până pe " + roD(R.bets[R.played - 1].d)}</small></div>
          <div><dt>Câștigate</dt><dd>${fmt(R.won, 0)} (${pc0(R.won / R.played)})</dd><small>după cote erau de așteptat ${fmt(R.exp, 0)}</small></div>
          <div><dt>Randament</dt><dd class="${roi >= 0 ? "pos" : "neg"}">${(roi * 100).toFixed(1)}%</dd><small>din ${lei(R.staked)} pariați în total</small></div>
          <div><dt>Cea mai mare scădere</dt><dd>${pc0(R.dd)}</dd><small>cel mai lung șir de pierderi: ${R.maxRun}</small></div></dl>
          ${chart(R.vals, R.start, "Evoluția soldului în simulare")}
          <p class="smlong">${R.profit < 0 ? `Strategia ar fi pierdut bani. E rezultatul obișnuit: casele păstrează o marjă de ~6% la fiecare meci, așa că, pe multe pariuri, aproape orice regulă pierde cam atât.` : `Strategia ar fi ieșit pe plus pe aceste meciuri. Pe date din trecut se poate întâmpla și din noroc: încearc-o și pe alt sezon sau alt campionat înainte să te bazezi pe ea.`} Cotele sunt media caselor; la casa ta pot fi puțin diferite.</p>
          <h3>Ultimele pariuri din simulare</h3><ul class="smlast">${R.bets.slice(-8).reverse().map(b => `<li class="${b.win ? "ok" : "ko"}"><span>${roD(b.d)}</span><span>${esc(b.txt)}</span><span>${b.odd.toFixed(2)}</span><span>${b.win ? "✓ " + sg(b.stake * (b.odd - 1)) : "✗ " + sg(-b.stake)}</span></li>`).join("")}</ul>`
        : `<p class="small">Niciun pariu nu se potrivește regulilor alese. Lărgește intervalul de cote sau alege alt campionat.</p>`}</section>`; }
    return h;
  }

  // ===== 3) meciul jucat de 10.000 de ori =====
  function simList() {
    const L = today().map(m => ({ label: `${roTime(m.utc)} · ${m.home} – ${m.away}`, home: m.home, away: m.away, comp: m.comp, lam: m.market && m.market.lam }));
    const S = FP.S; if (S && S.H && S.A && !L.some(x => x.home === S.H && x.away === S.A)) L.push({ label: `Din „Analiză meci”: ${S.H} – ${S.A}`, home: S.H, away: S.A, comp: S.comp });
    return L;
  }
  function lamOf(x) {
    if (x.lam) return { l: x.lam, src: "din cotele caselor" };
    let r = null; try { r = FP.computeFor(x.comp, x.home, x.away); } catch (e) {}
    return r ? { l: [r.lamH, r.lamA], src: "din model (nu avem cotele caselor)" } : null;
  }
  function sampler(lh, la, rho = -0.08) { // scoruri după Poisson + Dixon-Coles, ca în model
    const po = (k, l) => { let f = 1; for (let i = 2; i <= k; i++) f *= i; return Math.exp(-l) * l ** k / f; }, cells = []; let t = 0;
    for (let i = 0; i < 11; i++) for (let j = 0; j < 11; j++) {
      const tau = i === 0 && j === 0 ? 1 - lh * la * rho : i === 0 && j === 1 ? 1 + lh * rho : i === 1 && j === 0 ? 1 + la * rho : i === 1 && j === 1 ? 1 - rho : 1;
      t += Math.max(0, po(i, lh) * po(j, la) * tau); cells.push([i, j, t]); }
    return () => { const u = Math.random() * t; let lo = 0, hi = cells.length - 1; while (lo < hi) { const md = (lo + hi) >> 1; if (cells[md][2] < u) lo = md + 1; else hi = md; } return cells[lo]; };
  }
  let mres = null, timer = null;
  function curMatch() { const L = simList(); if (!L.length) return null; const x = L[Math.min(V.ms.i, L.length - 1)], q = lamOf(x); if (!q) return { x, q: null };
    return { x, q, lh: q.l[0] * (1 + V.ms.h / 100), la: q.l[1] * (1 + V.ms.a / 100) }; }
  function renderMeci() {
    const L = simList(), c = curMatch();
    if (!c) return `<section class="smcard"><h2>Simulează meciul</h2><p class="small">Nu e niciun meci de simulat. Alege unul în „Analiză meci” sau așteaptă lista de azi.</p></section>`;
    const pctT = v => (v > 0 ? "+" : "") + v + "%";
    let h = `<section class="smcard"><h2>Simulează meciul</h2>
      <div class="smform"><label class="w2">Meciul<select id="msSel">${L.map((x, i) => `<option value="${i}"${i === Math.min(V.ms.i, L.length - 1) ? " selected" : ""}>${esc(x.label)}</option>`).join("")}</select></label>
      ${c.q ? `<label class="w2">Forța ${esc(c.x.home)}: <b id="msHv">${pctT(V.ms.h)}</b><input type="range" id="msH" min="-30" max="30" step="5" value="${V.ms.h}"></label>
      <label class="w2">Forța ${esc(c.x.away)}: <b id="msAv">${pctT(V.ms.a)}</b><input type="range" id="msA" min="-30" max="30" step="5" value="${V.ms.a}"></label>` : ""}</div>
      ${c.q ? `<p class="small">Goluri așteptate ${esc(c.q.src)}: <b>${c.lh.toFixed(2)} – ${c.la.toFixed(2)}</b>. Mută forța în jos dacă lipsește un jucător important (de exemplu −10% pentru golgheter) sau în sus dacă echipa e în formă.</p>
      <div class="smbtns"><button type="button" class="go" data-simact="one">▶ Joacă meciul</button><button type="button" class="chip" data-simact="many">Joacă de 10.000 de ori</button></div>
      <div class="smboard" id="msBoard" hidden><div class="sb"><span>${esc(c.x.home)}</span><b id="msScore">0 – 0</b><span>${esc(c.x.away)}</span></div><div class="clk" id="msClk">0'</div><ul id="msEv" aria-live="polite"></ul></div>
      <div id="msRes">${mres && mres.key === c.x.label + "|" + V.ms.h + "|" + V.ms.a ? mres.html : ""}</div>` : `<p class="small">Nu am date pentru acest meci.</p>`}</section>`;
    return h;
  }
  function many() {
    const c = curMatch(); if (!c || !c.q) return; const s = sampler(c.lh, c.la), N = 10000;
    let w = [0, 0, 0], o25 = 0, gg = 0; const sc = {}, gh = [0, 0, 0, 0, 0, 0, 0];
    for (let n = 0; n < N; n++) { const [i, j] = s(); w[i > j ? 0 : i === j ? 1 : 2]++; if (i + j >= 3) o25++; if (i && j) gg++; sc[i + "-" + j] = (sc[i + "-" + j] || 0) + 1; gh[Math.min(6, i + j)]++; }
    const bar = (t, n) => `<div class="smbar"><span>${t}</span><div><i style="width:${(n / N * 100).toFixed(1)}%"></i></div><b>${fmt(n, 0)} <small>(${pc0(n / N)})</small></b></div>`;
    const top = Object.entries(sc).sort((a, b) => b[1] - a[1]).slice(0, 6);
    mres = { key: c.x.label + "|" + V.ms.h + "|" + V.ms.a, html: `<h3>Din 10.000 de meciuri jucate</h3>
      ${bar(esc(c.x.home) + " câștigă", w[0])}${bar("Egal", w[1])}${bar(esc(c.x.away) + " câștigă", w[2])}
      <div class="smcols"><div><h3>Cele mai dese scoruri</h3>${top.map(([k, n]) => bar(k, n)).join("")}</div>
      <div><h3>Goluri în total</h3>${gh.map((n, g) => bar(g === 6 ? "6+" : String(g), n)).join("")}</div></div>
      <p class="small">Peste 2.5 goluri: <b>${pc0(o25 / N)}</b> · Ambele marchează (GG): <b>${pc0(gg / N)}</b>. Fiecare apăsare joacă alte 10.000 de meciuri, așa că cifrele se mișcă puțin: atât e întâmplarea.</p>` };
    $("msRes").innerHTML = mres.html;
  }
  function one() {
    const c = curMatch(); if (!c || !c.q) return; clearInterval(timer);
    const [h, a] = sampler(c.lh, c.la)(), ev = [];
    for (let k = 0; k < h; k++) ev.push({ t: 1 + Math.floor(Math.random() * 90), s: 0 });
    for (let k = 0; k < a; k++) ev.push({ t: 1 + Math.floor(Math.random() * 90), s: 1 });
    ev.sort((x, y) => x.t - y.t);
    const b = $("msBoard"); b.hidden = false; let min = 0, sh = 0, sa = 0; $("msEv").innerHTML = ""; $("msScore").textContent = "0 – 0";
    const names = [c.x.home, c.x.away], fast = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tick = () => { min++;
      while (ev.length && ev[0].t <= min) { const e = ev.shift(); e.s ? sa++ : sh++; $("msEv").insertAdjacentHTML("afterbegin", `<li><b>${e.t}'</b> Gol ${esc(names[e.s])} · ${sh}–${sa}</li>`); }
      $("msClk").textContent = min >= 90 ? "Final" : min + "'"; $("msScore").textContent = `${sh} – ${sa}`;
      if (min >= 90) { clearInterval(timer); if (!sh && !sa) $("msEv").innerHTML = "<li>Niciun gol.</li>"; } };
    if (fast) { while (min < 90) tick(); } else timer = setInterval(tick, 45);
  }

  // ===== pagina =====
  const css = `
  #v-sim .smtabs{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0}
  #v-sim .smcard{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px;margin-bottom:14px;min-width:0}
  #v-sim .smcard h2{margin:0 0 10px;font:700 20px "Barlow Condensed",sans-serif}
  #v-sim .smcard h3{margin:14px 0 8px;font:700 16px "Barlow Condensed",sans-serif;color:var(--mut)}
  #v-sim .smhd{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px}#v-sim .smhd h2{margin:0}
  #v-sim .smreset{display:flex;flex-wrap:wrap;align-items:center;gap:6px}#v-sim .smreset label{display:flex;align-items:center;gap:6px;margin:0;font-size:14px}#v-sim .smreset input{width:90px;flex:none}#v-sim .smnote{margin:0 0 8px;color:var(--mut);font-size:13px}
  #v-sim .smgrid{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:14px;align-items:start}
  #v-sim .smdraft{position:sticky;top:76px}
  @media(max-width:900px){#v-sim .smgrid{grid-template-columns:minmax(0,1fr)}#v-sim .smdraft{position:static}}
  #v-sim .smstats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:0 0 14px}
  @media(max-width:700px){#v-sim .smstats{grid-template-columns:repeat(2,minmax(0,1fr))}}
  #v-sim .smstats>div{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:10px 12px;min-width:0}
  #v-sim .smstats dt{color:var(--mut);font-size:13px}#v-sim .smstats dd{margin:2px 0;font:700 22px "Barlow Condensed",sans-serif}#v-sim .smstats small{color:var(--mut);font-size:12px}
  #v-sim .pos{color:var(--acc)}#v-sim .neg{color:#ff8f86}
  #v-sim .smrow{padding:10px 0;border-top:1px solid var(--line)}#v-sim .smrow:first-of-type{border-top:0}
  #v-sim .smt{display:flex;gap:10px;align-items:baseline;margin-bottom:6px}#v-sim .smt b{color:var(--mut);font-weight:600}#v-sim .smt span{font-weight:700}
  #v-sim .smk{display:grid;grid-template-columns:repeat(auto-fill,minmax(68px,1fr));gap:6px}
  #v-sim .sob{display:flex;flex-direction:column;align-items:center;gap:1px;padding:6px 4px;border-radius:8px;border:1px solid var(--line);background:var(--tile);color:var(--ink);font:600 12px Barlow,sans-serif;cursor:pointer}
  #v-sim .sob b{font:700 15px Barlow,sans-serif;color:var(--yel)}#v-sim .sob:hover{border-color:var(--acc)}
  #v-sim .sob.sel{background:var(--acc);border-color:var(--acc);color:var(--accink)}#v-sim .sob.sel b{color:var(--accink)}
  #v-sim .smlegs{list-style:none;margin:0 0 10px;padding:0}
  #v-sim .smlegs li{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:8px;align-items:center;padding:8px 0;border-bottom:1px solid var(--line)}
  #v-sim .smlegs small{display:block;color:var(--mut);font-size:12px}#v-sim .o{color:var(--yel);font-weight:700}
  #v-sim .x{background:none;border:0;color:var(--mut);font-size:20px;cursor:pointer;min-width:32px;min-height:32px}
  #v-sim .smsum{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:8px 0}
  #v-sim .smsum small{display:block;color:var(--mut);font-size:12px}#v-sim .smsum b{font:700 20px "Barlow Condensed",sans-serif}
  #v-sim input,#v-sim select{width:100%;box-sizing:border-box;min-height:40px;padding:6px 10px;border-radius:8px;border:1px solid var(--line);background:var(--in);color:var(--ink);font:inherit}
  #v-sim input[type=range]{padding:0;accent-color:var(--acc)}
  #v-sim .smlong{background:var(--panel);border-left:3px solid var(--yel);padding:8px 12px;border-radius:6px;font-size:14px}
  #v-sim .go{width:100%}#v-sim .go[disabled]{opacity:.5;cursor:not-allowed}
  #v-sim .smhist{list-style:none;margin:10px 0 0;padding:0}
  #v-sim .smhist li{padding:10px 12px;border:1px solid var(--line);border-left:4px solid var(--mut);border-radius:10px;margin-bottom:8px;background:var(--panel)}
  #v-sim .smhist li.ok{border-left-color:var(--acc)}#v-sim .smhist li.ko{border-left-color:var(--red)}
  #v-sim .hh{display:flex;justify-content:space-between;gap:8px;font-size:13px;color:var(--mut)}#v-sim .stt{font-weight:700;color:var(--ink)}
  #v-sim .hl{display:flex;flex-direction:column;gap:2px;margin:4px 0;font-size:14px}#v-sim .hf{font-size:13px;color:var(--mut)}
  #v-sim .lnk{background:none;border:0;padding:0;color:var(--acc);text-decoration:underline;cursor:pointer;font:inherit}
  #v-sim .smchart{width:100%;height:150px;display:block;margin-top:6px;background:var(--panel);border-radius:10px}#v-sim .smchart .base{stroke:var(--line);stroke-dasharray:4 4}
  #v-sim .smaxis{display:flex;justify-content:space-between;font-size:12px;color:var(--mut);margin-top:4px}
  #v-sim .smform{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;align-items:end}
  #v-sim .smform label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--mut);min-width:0}#v-sim .smform .w2{grid-column:span 2}
  @media(max-width:700px){#v-sim .smform{grid-template-columns:repeat(2,minmax(0,1fr))}}
  #v-sim .smlast{list-style:none;margin:0;padding:0;font-size:13px}
  #v-sim .smlast li{display:grid;grid-template-columns:90px minmax(0,1fr) 44px 86px;gap:8px;padding:6px 0;border-bottom:1px solid var(--line)}
  #v-sim .smlast li.ok span:last-child{color:var(--acc)}#v-sim .smlast li.ko span:last-child{color:#ff8f86}
  @media(max-width:600px){#v-sim .smlast li{grid-template-columns:minmax(0,1fr) auto}#v-sim .smlast li span:first-child{grid-column:1/-1;color:var(--mut)}}
  #v-sim .smbtns{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;margin:10px 0}
  #v-sim .smboard{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:14px;margin-bottom:10px}
  #v-sim .sb{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:10px;align-items:center;font-weight:700}#v-sim .sb span:last-child{text-align:right}
  #v-sim .sb b{font:800 34px "Barlow Condensed",sans-serif;color:var(--yel)}#v-sim .clk{text-align:center;color:var(--acc);font-weight:700}
  #v-sim #msEv{list-style:none;margin:8px 0 0;padding:0;font-size:14px}#v-sim #msEv li{padding:3px 0}
  #v-sim .smbar{display:grid;grid-template-columns:minmax(90px,30%) minmax(0,1fr) 120px;gap:8px;align-items:center;margin:5px 0;font-size:14px}
  #v-sim .smbar div{height:12px;background:var(--tile);border-radius:6px;overflow:hidden}#v-sim .smbar i{display:block;height:100%;background:var(--acc)}
  #v-sim .smbar b{text-align:right}#v-sim .smbar small{color:var(--mut);font-weight:400}
  #v-sim .smcols{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}@media(max-width:700px){#v-sim .smcols{grid-template-columns:minmax(0,1fr)}}
  @media(max-width:440px){.nav a{padding:0 9px}.nav{gap:4px}}`;
  document.head.insertAdjacentHTML("beforeend", `<style>${css}</style>`);
  const info = document.querySelector('.nav a[data-view="info"]'), link = document.createElement("a");
  link.href = "#sim"; link.dataset.view = "sim"; link.innerHTML = `<span class="l">Simulator</span><span class="s">Sim</span>`;
  if (info) info.before(link); else { const nav = document.querySelector(".nav"); if (nav) nav.append(link); }
  link.addEventListener("click", e => { if (location.hash === "#sim") { e.preventDefault(); FP.show("sim"); } });
  const sec = document.createElement("section"); sec.className = "view"; sec.id = "v-sim"; sec.hidden = true;
  sec.innerHTML = `<div class="wrap top"><div class="hero"><h1>Simulator</h1><p class="sub">Exersezi fără bani reali: joci bilete cu bani virtuali, testezi o strategie pe meciurile din ultimele sezoane sau joci un meci de 10.000 de ori. Nimic de aici nu e un pariu adevărat.</p></div>
    <div class="smtabs" role="group" aria-label="Părțile simulatorului">${[["bani", "Bani virtuali"], ["strat", "Testează o strategie"], ["meci", "Simulează meciul"]].map(([k, t]) => `<button type="button" class="chip" data-simtab="${k}">${t}</button>`).join("")}</div>
    <div id="simPane"></div></div>`;
  (document.querySelector("main") || document.body).append(sec);
  FP.VIEWS.push("sim");

  async function render(fetchRes) {
    if (document.body.dataset.view !== "sim") return;
    document.querySelectorAll("[data-simtab]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.simtab === V.tab)));
    const pane = $("simPane");
    if (V.tab === "bani") { pane.innerHTML = renderBani(); if (fetchRes) { await loadRes(); if (document.body.dataset.view === "sim" && V.tab === "bani") pane.innerHTML = renderBani(); } }
    else if (V.tab === "strat") { pane.innerHTML = renderStrat(); if (!HIST) { try { await loadHist(); pane.innerHTML = renderStrat(); } catch (e) { pane.insertAdjacentHTML("beforeend", `<p class="small neg">Istoricul nu s-a încărcat (${esc(e.message)}).</p>`); } } }
    else pane.innerHTML = renderMeci();
  }
  new MutationObserver(() => { if (document.body.dataset.view === "sim") render(true); }).observe(document.body, { attributes: true, attributeFilter: ["data-view"] });

  sec.addEventListener("click", e => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.simtab) { V.tab = t.dataset.simtab; saveV(); render(true); return; }
    if (t.dataset.sv !== undefined) { const m = today()[+t.dataset.sv], k = t.dataset.k; if (!m) return;
      const j = V.draft.findIndex(d => d.home === m.home && d.away === m.away);
      if (j >= 0 && V.draft[j].mk === k) V.draft.splice(j, 1); else if (j >= 0) V.draft[j].mk = k; else V.draft.push({ utc: m.utc, comp: m.comp, home: m.home, away: m.away, mk: k });
      saveV(); render(); return; }
    if (t.dataset.simdel !== undefined) { V.draft.splice(+t.dataset.simdel, 1); saveV(); render(); return; }
    if (t.dataset.simcancel) { const b = V.bets.find(x => x.id === t.dataset.simcancel);
      if (b && b.status === "în joc" && b.legs.every(l => Date.parse(l.utc) > Date.now())) { V.bal = r2(V.bal + b.stake); V.bets = V.bets.filter(x => x !== b); saveV(); render(); } return; }
    const act = t.dataset.simact;
    if (act === "fromslip") { const ups = upcoming();
      V.draft = FP.S.slip.filter(x => ups.some(m => m.home === x.home && m.away === x.away) && FP.MK[x.mk]).map(x => { const m = ups.find(y => y.home === x.home && y.away === x.away); return { utc: m.utc, comp: m.comp, home: m.home, away: m.away, mk: x.mk }; });
      saveV(); render(); }
    else if (act === "place") { const d = draftInfo(), stake = r2(parseFloat(String(V.stake).replace(",", ".")));
      if (!d.legs.length || !(stake >= 1) || stake > V.bal || d.legs.some(l => Date.parse(l.utc) <= Date.now())) { render(); return; }
      V.bal = r2(V.bal - stake);
      V.bets.push({ id: Date.now().toString(36), at: new Date().toISOString(), stake, odd: d.o, p: d.p, status: "în joc",
        legs: d.legs.map(l => ({ utc: l.utc, comp: l.comp, home: l.home, away: l.away, mk: l.mk, o: l.o, real: l.real, p: l.p })) });
      V.draft = []; saveV(); render(); }
    else if (act === "reset" || act === "reset0") { askReset = act === "reset"; render(); }
    else if (act === "reset2") { const v = (document.getElementById("simStart") || {}).value; askReset = false;
      const s = Math.max(1, parseFloat(String(v).replace(",", ".")) || 1000); V.start = s; V.bal = s; V.bets = []; V.draft = []; saveV(); render(); }
    else if (act === "run") { readStrat(); t.disabled = true; t.textContent = "Calculez…";
      setTimeout(async () => { try { lastRun = runStrat(await loadHist(), V.st); } catch (er) { lastRun = null; } render(); }, 30); }
    else if (act === "one") one();
    else if (act === "many") many();
  });
  function readStrat() { const g = id => $(id) ? $(id).value : undefined;
    V.st = { s: g("stS"), lo: g("stLo"), hi: g("stHi"), lg: g("stLg"), se: g("stSe"), mode: g("stMode"), amt: g("stAmt"), start: g("stStart") }; saveV(); }
  sec.addEventListener("input", e => { const t = e.target;
    if (t.id === "simStake") { V.stake = t.value; saveV(); const pos = t.selectionStart; render().then(() => { const n = $("simStake"); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (er) {} } }); }
    else if (t.id === "msH" || t.id === "msA") { V.ms[t.id === "msH" ? "h" : "a"] = +t.value; $(t.id + "v").textContent = (t.value > 0 ? "+" : "") + t.value + "%"; saveV(); }
  });
  sec.addEventListener("change", e => { const t = e.target;
    if (t.id === "msSel") { V.ms = { i: +t.value, h: 0, a: 0 }; clearInterval(timer); saveV(); render(); }
    else if (t.id === "msH" || t.id === "msA") { clearInterval(timer); render(); }
    else if (t.id === "stMode") { readStrat(); render(); }
    else if (t.id && t.id.startsWith("st")) readStrat();
  });
  window.FSim = { runStrat, upAfter, sampler, picks }; // pentru verificări
  if (location.hash === "#sim" && FP.today) FP.show("sim");
})();
