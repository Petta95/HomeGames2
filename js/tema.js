/* Colori del sito. Va nell'<head>, prima dei fogli di stile: mette il tema scelto in html[data-tema]
   prima che la pagina si disegni, poi crea il pulsante in basso a sinistra.
   Un tema nuovo: un blocco in css/temi.css e una riga qui sotto (id, nome, sfondo, tinta, accento dell'anteprima). */
(function(){
  const KEY = "hg2:tema", html = document.documentElement;
  const TEMI = [
    ["chiaro", "Chiaro", "#ffffff", "#ffe9d6", "#c9410c"],
    ["scuro", "Scuro", "#0a0e1a", "#1a2547", "#4dd9ff"],
    ["brace", "Brace", "#1a100c", "#43281b", "#ff9d5c"],
    ["bosco", "Bosco", "#0c1a14", "#1f3f30", "#f2c14e"],
    ["mare", "Mare", "#ffffff", "#d9edf7", "#0b5c8c"],
    ["lavanda", "Lavanda", "#ffffff", "#eae1f8", "#6a35b0"]
  ];
  const leggi = () => { try { const t = localStorage.getItem(KEY); return TEMI.some(x => x[0] === t) ? t : "chiaro"; } catch(e){ return "chiaro"; } };
  let attuale = "", box = null;
  html.dataset.pagina = (location.pathname.split("/").pop() || "index").replace(/\.html$/, "");   // nel tema Scuro ogni gioco ha il suo accento

  function applica(id){
    if (id === attuale) return;
    attuale = id; html.dataset.tema = id;
    let m = document.querySelector('meta[name="theme-color"]');
    if (!m) { m = document.createElement("meta"); m.name = "theme-color"; document.head.append(m); }
    m.content = TEMI.find(x => x[0] === id)[2];
    if (box) box.querySelectorAll("input").forEach(i => { i.checked = i.value === id; });
    window.dispatchEvent(new Event("hg-tema"));                    // per i disegni su canvas
  }
  applica(leggi());
  window.addEventListener("storage", e => { if (e.key === KEY || e.key === null) applica(leggi()); });   // altre schede aperte
  window.addEventListener("pageshow", () => applica(leggi()));      // pagina ripresa con "indietro"

  // colore di una variabile, per canvas: HGTema.colore("--accento")
  window.HGTema = { colore: v => getComputedStyle(html).getPropertyValue(v).trim(), attuale: () => attuale };

  function crea(){
    box = document.createElement("div"); box.className = "hg-colori";
    box.innerHTML = `<button type="button" aria-label="Colori del sito" title="Colori del sito" aria-expanded="false" aria-controls="hgColori">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.5C6.6 2.5 2.5 6.6 2.5 12s4.2 9.5 9.4 9.5c1.3 0 2.1-.9 2.1-2 0-.6-.2-1-.5-1.4-.9-1.3 0-2.9 1.5-2.9h2.3c2.5 0 4.2-1.7 4.2-4.300C21.5 6 17.2 2.5 12 2.500zM6.8 13.200a1.6 1.6 0 1 1 0-3.2 1.6 1.6 0 0 1 0 3.200zm3-4.400a1.6 1.6 0 1 1 0-3.2 1.6 1.6 0 0 1 0 3.200zm5 .2a1.6 1.6 0 1 1 0-3.2 1.6 1.6 0 0 1 0 3.200zm2.9 3.500a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"/></svg></button>
      <div class="hg-colori-menu" id="hgColori" role="radiogroup" aria-label="Colori del sito" hidden><b>Colori del sito</b>${TEMI.map(([id, nome, a, b, c]) =>
        `<label><input type="radio" name="hg-tema" value="${id}"${id === attuale ? " checked" : ""}><i aria-hidden="true"><span style="background:${a}"></span><span style="background:${b}"></span><span style="background:${c}"></span></i>${nome}</label>`).join("")}</div>`;
    const b = box.firstElementChild, menu = box.lastElementChild;
    const apri = si => { menu.hidden = !si; b.setAttribute("aria-expanded", String(si)); if (si) menu.querySelector("input:checked").focus(); };
    b.onclick = () => apri(menu.hidden);
    menu.onchange = e => { try { localStorage.setItem(KEY, e.target.value); } catch(x){} applica(e.target.value); };
    window.addEventListener("keydown", e => {
      if (!box.contains(e.target)) return;
      if (e.key === "Escape" && !menu.hidden) { apri(false); b.focus(); }
      e.stopPropagation();                                         // frecce e spazio non devono arrivare al gioco
    }, true);
    document.addEventListener("pointerdown", e => { if (!menu.hidden && !box.contains(e.target)) apri(false); }, true);
    box.addEventListener("focusout", e => { if (e.relatedTarget && !box.contains(e.relatedTarget)) apri(false); });
    document.body.append(box);
  }
  if (document.body) crea(); else document.addEventListener("DOMContentLoaded", crea);
})();
