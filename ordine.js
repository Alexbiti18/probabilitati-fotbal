/* Ordine pe prima pagină: un cuprins sus, un antet „Meciurile zilei”, explicațiile lungi strânse sub butoane „ⓘ”
   și echipele de start pe un singur rând. Nu schimbă codul din index.html: doar mută și pliază ce randează el.
   Se încarcă după live.js (folosește banda #lvStrip ca reper, dacă există). */
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const v = $("v-azi"), hero = v && v.querySelector(".azihead"), list = $("aziList"), filter = $("aziFilter");
  if (!v || !hero || !list || !filter) return;
  const legend = v.querySelector(".legend"), xi = $("xiBox"), tix = $("tixBox"), site = $("siteBox");

  const css = `
  #v-azi .sitebox,#v-azi .tixbox{margin-top:30px}
  .ordidx{display:flex;align-items:center;gap:8px;overflow-x:auto;margin-top:14px;padding:2px 0 4px;scrollbar-width:none}.ordidx::-webkit-scrollbar{display:none}
  .ordidx>span{flex:none;font-size:13px;color:var(--mut);margin-right:2px}
  .ordhead{display:flex;align-items:center;flex-wrap:wrap;gap:8px 14px;margin:34px 0 8px}.ordhead h2{margin:0}
  .ordinfo{display:inline-flex;align-items:center;gap:6px;min-height:34px;padding:0 12px;border-radius:999px;font:600 13px Barlow,sans-serif;background:var(--tile);border:1px solid var(--line);color:#c7d0de;white-space:nowrap}
  .ordinfo:hover{background:var(--tileh);color:#fff}.ordinfo[aria-expanded=true]{border-color:var(--acc);color:var(--ink)}
  #ordLegend{margin:0 0 10px;padding:10px 12px;border-left:3px solid var(--acc);background:var(--panel);border-radius:6px;font-size:14px;max-width:90ch}
  #v-azi .xibox{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;margin-top:10px;padding:10px 14px}
  #v-azi .xibox>h2{flex:1 1 auto;font-size:20px;margin:0}
  #v-azi .xibox>p,#v-azi .xibox>.xichips{flex-basis:100%}
  #tixBox .tixhead>p{flex-basis:100%;max-width:none}
  #xiBox:not(.ordopen)>p,#xiBox:not(.ordopen)>.xichips{display:none}
  #xiBox.ordopen>p{margin-top:8px}
  #tixBox .tixhead .ordinfo{margin-left:auto}
  #tixBox:not(.ordopen) .tixhead>p:not(.tixfix):not(.tixmsg),#tixBox:not(.ordopen) .tixnote{display:none}
  #v-azi .lgbar{padding-top:6px}
  .nav{overflow-x:auto;scrollbar-width:none}.nav::-webkit-scrollbar{display:none}.nav a{flex:none}`;
  document.head.insertAdjacentHTML("beforeend", `<style>${css}</style>`);

  // cuprinsul de sus și antetul listei de meciuri
  const idx = document.createElement("nav"); idx.className = "ordidx"; idx.setAttribute("aria-label", "Pe această pagină");
  ($("lvStrip") || hero).after(idx);
  const head = document.createElement("div"); head.className = "ordhead"; head.id = "ordMatches";
  head.innerHTML = `<h2>Meciurile zilei</h2><button type="button" class="ordinfo" data-ordt="leg" aria-expanded="false" aria-controls="ordLegend">Cum se citește ⓘ</button>`;
  filter.before(head);
  if (legend) {
    legend.id = "ordLegend"; legend.hidden = true;
    legend.append(" Cotele de sub căsuțe sunt media caselor de pariuri (football-data.co.uk); scrie peste ele cotele casei tale.");
    head.after(legend);
  }
  if (xi) (legend || head).after(xi);

  const fold = (box, label) => `<button type="button" class="ordinfo" data-ordt="${box.id}" aria-expanded="${box.classList.contains("ordopen")}">${label}</button>`;
  function tidy() {
    // butoanele „ⓘ” se pun din nou după fiecare randare a casetelor
    const th = tix && tix.querySelector(".tixhead");
    if (th && !th.querySelector("[data-ordt]")) { const h = th.querySelector("h2"); if (h) h.insertAdjacentHTML("afterend", fold(tix, "Cum sunt alese? ⓘ")); }
    if (xi) {
      xi.classList.add("ordfold");
      const h = xi.querySelector("h2"), n = xi.querySelector("p b");
      if (h && !xi.querySelector("[data-ordt]")) h.insertAdjacentHTML("afterend", fold(xi, (n ? n.textContent + " anunțate" : "Detalii") + " ▾"));
    }
    const items = [];
    if (site && !site.hidden && site.childElementCount) items.push(["siteBox", "Biletul site-ului"]);
    if (tix && tix.childElementCount) items.push(["tixBox", "Biletele zilei"]);
    const n = list.querySelectorAll(".fx").length;
    if (n) items.push(["ordMatches", `Meciurile <b>${n}</b>`]);
    const h = items.length > 1 ? `<span>Pe pagină:</span>` + items.map(([id, t]) => `<button type="button" class="chip" data-ordgo="${id}">${t}</button>`).join("") : "";
    if (idx.innerHTML !== h) idx.innerHTML = h;
  }
  const mo = new MutationObserver(() => { mo.disconnect(); tidy(); watch(); });
  const watch = () => { for (const el of [tix, xi, list]) if (el) mo.observe(el, { childList: true }); if (site) mo.observe(site, { childList: true, attributes: true, attributeFilter: ["hidden"] }); };
  tidy(); watch();

  v.addEventListener("click", e => {
    const g = e.target.closest("[data-ordgo]");
    if (g) { const t = $(g.dataset.ordgo); if (t) t.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); return; }
    const b = e.target.closest("[data-ordt]"); if (!b) return;
    const on = b.getAttribute("aria-expanded") !== "true"; b.setAttribute("aria-expanded", String(on));
    if (b.dataset.ordt === "leg") { if (legend) legend.hidden = !on; } else { const box = $(b.dataset.ordt); if (box) box.classList.toggle("ordopen", on); }
  });
})();
