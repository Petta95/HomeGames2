/* Header, menu, regole e proposte: uguali in tutte le pagine.
   Nelle pagine di gioco: <body class="in-gioco" data-gioco="id">. */
(function(){
  const base = new URL("..", document.currentScript.src).href;      // cartella del sito
  const corpo = document.body, idGioco = corpo.dataset.gioco || "", inGioco = corpo.classList.contains("in-gioco");
  const gioco = GIOCHI.find(g => g.id === idGioco);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
  const url = l => /^https?:/.test(l) ? l : base + l;
  // colori delle illustrazioni: ogni tema può cambiarli (css/temi.css)
  const ILL = { "#2e1a12": "var(--ill-scuro,#2e1a12)", "#fff": "var(--ill-chiaro,#fff)", "#c9410c": "var(--ill-1,#c9410c)", "#ffb36b": "var(--ill-2,#ffb36b)" };
  const icona = g => `<svg viewBox="0 0 100 100" aria-hidden="true">${(ICONE[g.id] || ICONE.trivial).map(([c, d]) => `<path fill="${ILL[c.toLowerCase()] || c}" d="${d}"/>`).join("")}</svg>`;
  const durata = g => [g.time === "libero" ? "Durata libera" : g.time, g.players].filter(Boolean).join(" · ");
  const card = g => `<a class="hg-card" href="${url(g.link)}"><span class="fig">${icona(g)}</span><span class="txt"><b>${esc(g.title)}</b><p>${esc(g.breve)}</p><small>${esc(durata(g))}</small></span></a>`;
  const trova = q => { q = q.trim().toLowerCase(); return GIOCHI.filter(g => (g.title + " " + g.breve + " " + g.desc).toLowerCase().includes(q)); };
  window.HG = { esc, url, icona, durata, card, trova, base };

  /* ---------- header ---------- */
  const t = document.createElement("header");
  t.className = "hg hg-testata";
  const pagina = corpo.dataset.pagina || "";
  t.innerHTML = `<div class="hg-larga hg-riga1">
    <a class="hg-logo" href="${base}index.html" aria-label="HomeGames, pagina iniziale"><svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="11" fill="var(--accento)"/><path fill="var(--su-accento)" d="M20 8L33 19H30V32H10V19H7z"/><g fill="var(--accento)"><circle cx="16" cy="21" r="2.3"/><circle cx="24" cy="21" r="2.3"/><circle cx="16" cy="28" r="2.3"/><circle cx="24" cy="28" r="2.3"/></g></svg><span>HomeGames</span></a>
    <input class="hg-cerca" id="hgCerca" type="search" placeholder="Cerca un gioco" aria-label="Cerca un gioco" autocomplete="off">
    <a class="hg-link${pagina === "squadre" ? " qui" : ""}" href="${base}squadre.html">Squadre</a>
    <a class="hg-link${pagina === "arbitro" ? " qui" : ""}" href="${base}giochi/arbitro.html">Arbitro</a>
    <button type="button" class="hg-btn" id="hgCaso">A caso</button></div>
    <nav class="hg-larga hg-cat" aria-label="Categorie">${CATEGORIE.map(c => `<button type="button" data-cat="${c.id}" aria-expanded="false" class="${gioco && gioco.cat.includes(c.id) ? "qui" : ""}">${esc(c.nome)}</button>`).join("")}</nav>
    <div class="hg-menu" hidden><div class="hg-larga"></div></div>`;
  corpo.prepend(t);
  const menu = t.querySelector(".hg-menu"), cerca = t.querySelector("#hgCerca");
  let aperta = null;
  function chiudi(){ aperta = null; menu.hidden = true; t.querySelectorAll("[aria-expanded]").forEach(b => b.setAttribute("aria-expanded", "false")); }
  function apri(titolo, lista){
    menu.hidden = false;
    menu.firstElementChild.innerHTML = `<div class="hg-menu-testa"><b>${esc(titolo)}</b><button type="button" data-chiudi>Chiudi</button></div><div class="hg-voci">${lista.map(g => `<a class="hg-voce" href="${url(g.link)}"><i>${icona(g)}</i><span><b>${esc(g.title)}</b><small>${esc(durata(g))}</small></span></a>`).join("")}</div>`;
  }
  t.addEventListener("click", e => {
    const b = e.target.closest("[data-cat]");
    if (e.target.closest("[data-chiudi]")) { cerca.value = ""; cerca.dispatchEvent(new Event("input")); chiudi(); }
    if (!b) return;
    const era = aperta; chiudi();
    if (era === b.dataset.cat) return;
    aperta = b.dataset.cat; b.setAttribute("aria-expanded", "true");
    apri(b.textContent, GIOCHI.filter(g => g.cat.includes(aperta)));
  });
  document.addEventListener("click", e => { if (!t.contains(e.target)) chiudi(); });
  document.addEventListener("keydown", e => {
    if (t.contains(e.target)) { if (e.key === "Escape") chiudi(); }
    // le scorciatoie dei giochi non devono scattare mentre si scrive in header e proposte
    if (e.target.closest && e.target.closest(".hg")) e.stopPropagation();
  }, true);
  cerca.addEventListener("input", () => {
    if (window.HGRicerca) return window.HGRicerca(cerca.value);     // la home filtra le sue righe
    const q = cerca.value.trim(); chiudi();
    if (q) { const l = trova(q); apri(l.length ? "Giochi trovati" : "Nessun gioco trovato", l); }
  });
  t.querySelector("#hgCaso").addEventListener("click", () => {
    const l = GIOCHI.filter(g => g.id !== idGioco && !/^https?:/.test(g.link));
    const g = l[Math.floor(Math.random() * l.length)];
    chiudi(); apri("Stasera tocca a…", [g]);
  });
  const misura = () => document.documentElement.style.setProperty("--testata", t.offsetHeight + "px");
  new ResizeObserver(misura).observe(t); misura();

  /* cambiando gioco i punti match ripartono da zero, come tornando alla home */
  document.addEventListener("click", e => {
    const a = e.target.closest && e.target.closest(".hg-testata a[href]");
    if (a && !a.href.includes("squadre.html")) azzeraMatch();
  });
  function azzeraMatch(){
    try { const d = JSON.parse(localStorage.getItem("hg2:homeGamesTeams"));
      if (d && Array.isArray(d.teams)) { d.teams.forEach(x => x.score = 0); localStorage.setItem("hg2:homeGamesTeams", JSON.stringify(d)); } } catch(e){}
  }
  window.HG.azzeraMatch = azzeraMatch;

  /* ---------- modulo proposte ---------- */
  function modulo(nome, tipi){
    const d = document.createElement("section");
    d.className = "hg-proponi";
    d.innerHTML = `<h2>Proponi per ${esc(nome)}</h2><p>Ogni idea viene salvata e può diventare parte del gioco.</p>
      <div class="hg-scelte">${tipi.map((x, i) => `<button type="button" aria-pressed="${!i}">${x}</button>`).join("")}</div>
      <label for="hgTesto">La tua proposta</label><textarea id="hgTesto" maxlength="2000"></textarea>
      <label for="hgNome">Il tuo nome (facoltativo)</label><input id="hgNome" maxlength="60" autocomplete="off">
      <div class="hg-invio"><button type="button" class="hg-btn">Invia la proposta</button><span role="status"></span></div>`;
    let tipo = tipi[0];
    const area = d.querySelector("textarea"), stato = d.querySelector("[role=status]"), eti = d.querySelector("label"), via = d.querySelector(".hg-btn");
    const testi = { "Nuova domanda": "Domanda e risposta giusta", "Consiglio": "Il tuo consiglio", "Errore": "Che cosa non va?", "Nuovo gioco": "Come funziona il gioco?" };
    const agg = () => { eti.textContent = testi[tipo] || "La tua proposta"; }; agg();
    d.querySelector(".hg-scelte").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return;
      tipo = b.textContent; d.querySelectorAll(".hg-scelte button").forEach(x => x.setAttribute("aria-pressed", String(x === b))); agg(); });
    via.addEventListener("click", async () => {
      if (!area.value.trim()) { stato.textContent = "Scrivi prima la tua proposta."; area.focus(); return; }
      via.disabled = true; stato.textContent = "Salvo…";
      const esito = await HGProposte.aggiungi({ gioco: idGioco || "sito", tipo, testo: area.value, nome: d.querySelector("input").value });
      via.disabled = false;
      if (esito === "errore") { stato.textContent = "Non riesco a salvare su questo dispositivo. Copia il testo e riprova."; return; }
      area.value = "";
      stato.textContent = { inviata: "Inviata, grazie!", locale: "Salvata su questo dispositivo, grazie!", "in attesa": "Salvata qui: la invio appena c'è rete." }[esito];
      window.dispatchEvent(new Event("hg-proposta"));
    });
    return d;
  }
  window.HG.modulo = modulo;

  if (!inGioco || !gioco) return;
  const sotto = document.createElement("div");
  sotto.className = "hg hg-sotto";
  sotto.innerHTML = `<div class="hg-larga"><section class="hg-regole"><h2>Come si gioca</h2><ol>${gioco.rules.map(r => `<li>${esc(r)}</li>`).join("")}</ol></section></div>`;
  sotto.firstElementChild.append(modulo(gioco.title, gioco.contenuti === false ? ["Consiglio", "Errore"] : ["Nuova domanda", "Consiglio", "Errore"]));
  let mostra;
  if (corpo.hasAttribute("data-pieno")) {                            // giochi a tutto schermo: in una finestra
    const w = document.createElement("dialog"); w.className = "hg hg-finestra";
    w.innerHTML = '<button type="button" class="hg-btn chiudi">Chiudi</button>'; w.append(sotto); corpo.append(w);
    w.addEventListener("click", e => { if (e.target === w || e.target.closest(".chiudi")) w.close(); });
    mostra = () => w.showModal();
  } else {
    corpo.append(sotto);
    mostra = q => { sotto.querySelector(q).scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };
  }
  const az = document.createElement("span"); az.className = "hg-azioni";
  az.innerHTML = '<button type="button">Regole</button><button type="button">Proponi</button>';
  az.children[0].onclick = () => mostra(".hg-regole"); az.children[1].onclick = () => mostra(".hg-proponi");
  const nav = document.querySelector(".navbar, body > nav, #barraGioco");
  (nav || corpo).append(az);
})();
