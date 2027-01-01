/* Motore di "Chi c'era nel film?" e "Che c'è dentro?": un'immagine, 20 opzioni, alcune giuste.
   A turno si tocca un'opzione: giusta +1 e si continua, sbagliata tocca agli altri. Il round finisce da solo.
   Con staffetta: true invece si cambia turno dopo ogni scelta e ogni passo, e il round finisce solo con "Svela tutto".
   Per una variante nuova bastano una pagina e un file di dati:
     CHICE = { id, cartella, uno, titolo, sotto, staffetta?, giusti(n), trovato, mancava, posti: "biglietti" | "ricetta",
               gruppi: [[id, nome]], voci: [{ id, g, n, s, si: [...], no: [...], nota?, fonte? }], nomeCrediti, crediti: "html" }; immagine = cartella + id + ".jpg"
   si + no fanno sempre 20. Le voci già uscite sono in hg2:<id>-viste e tornano solo a mazzo finito. */
(() => {
  const C = window.CHICE, el = document.getElementById("gioco"), conta = document.getElementById("conta"), esc = HG.esc, $ = i => document.getElementById(i);
  const mescola = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const VISTE = "hg2:" + C.id + "-viste", squadre = HGSquadre.attive, foto = v => C.cartella + v.id + ".jpg";
  const leggi = () => { try { const l = JSON.parse(localStorage.getItem(VISTE)); return Array.isArray(l) ? l : []; } catch(e){ return []; } }, scrivi = l => { try { localStorage.setItem(VISTE, JSON.stringify(l)); } catch(e){} };
  const plurale = (n, uno, tanti) => n + " " + (n === 1 ? uno : tanti);
  let scelta = { g: "tutti", n: 5 }, S = null, timer = null;

  /* ---------- inizio ---------- */
  function setup(){
    S = null; conta.hidden = true; clearTimeout(timer);
    el.innerHTML = `<h1>${esc(C.titolo)}</h1><p class="sotto">${esc(C.sotto)}</p>
      <h2>Cosa giocate?</h2><div class="scelte" data-k="g">${C.gruppi.map(([k, n]) => `<button type="button" data-v="${k}">${esc(n)}</button>`).join("")}</div>
      <h2>Quanti round?</h2><div class="scelte" data-k="n">${[3, 5, 10, 15].map(n => `<button type="button" data-v="${n}">${n}</button>`).join("")}</div>
      <h2>Chi gioca</h2><div class="cp-squadre">${squadre().map(t => `<div style="border-color:${esc(t.color)}"><b>${esc(t.name)}</b></div>`).join("")}</div>
      <a class="testuale cc-squadre" href="../squadre.html">Cambia nomi o numero</a>
      <button type="button" class="hg-btn via" id="via">Inizia</button>
      <details class="cc-crediti"><summary>${esc(C.nomeCrediti)}</summary>${C.crediti}</details>`;
    const segna = () => el.querySelectorAll(".scelte").forEach(g => g.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(String(scelta[g.dataset.k]) === b.dataset.v))));
    el.querySelectorAll(".scelte").forEach(g => g.onclick = e => { const v = e.target.dataset.v; if (!v) return; scelta[g.dataset.k] = g.dataset.k === "n" ? +v : v; segna(); }); segna();
    $("via").onclick = parti;
  }
  // prima le voci mai uscite; quando finiscono il mazzo di quel gruppo riparte, senza doppioni nella partita
  function pesca(){
    const tutte = C.voci.filter(v => scelta.g === "tutti" || v.g === scelta.g), viste = new Set(leggi());
    const nuove = mescola(tutte.filter(v => !viste.has(v.id))), n = Math.min(scelta.n, tutte.length);
    if (nuove.length >= n) return nuove.slice(0, n);
    scrivi([...viste].filter(id => !tutte.some(v => v.id === id)));
    return [...nuove, ...mescola(tutte.filter(v => viste.has(v.id)))].slice(0, n);
  }
  function parti(){ S = { mazzo: pesca(), i: -1, punti: squadre().map(() => 0) }; prossimo(); }

  /* ---------- round ---------- */
  function prossimo(){
    S.i++; if (S.i >= S.mazzo.length) return finito();
    const v = S.v = S.mazzo[S.i], q = squadre();
    scrivi([...new Set([...leggi(), v.id])]);
    Object.assign(S, { tocca: S.i % q.length, trovati: [], round: q.map(() => 0), passi: 0, serie: 0, chiuso: false, completo: false, fermo: 0, avviso: "" });
    S.opzioni = mescola([...v.si, ...v.no]);
    conta.hidden = false; conta.textContent = "Round " + (S.i + 1) + " di " + S.mazzo.length;
    el.innerHTML = `<div class="cc-turno" id="turno" role="status"></div>
      <div class="cc"><div class="cc-sx"><button type="button" class="cc-foto" id="foto" aria-label="Ingrandisci l'immagine"><img src="${foto(v)}" alt="${esc(C.uno)}: ${esc(v.n)}"></button>
        <div class="cc-info"><h1>${esc(v.n)}${v.s ? ` <small>${esc(v.s)}</small>` : ""}</h1><p id="quanti"></p><ol class="cc-posti ${C.posti}" id="posti"></ol></div></div>
      <div class="cc-dx"><div class="cc-griglia" id="griglia">${S.opzioni.map((o, i) => `<button type="button" data-i="${i}">${esc(o)}</button>`).join("")}</div>
        <div class="cc-sotto" id="sotto"></div></div></div>`;
    $("griglia").onclick = e => { const b = e.target.closest("button"); if (b) tocca(+b.dataset.i); };
    $("foto").onclick = ingrandisci;
    posti(); turno();
    const dopo = S.mazzo[S.i + 1]; if (dopo) new Image().src = foto(dopo);
    if (S.i) inAlto("auto");
  }
  // torna all'inizio del round solo se è già uscito dallo schermo (sul telefono)
  const inAlto = behavior => { if (el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: "start", behavior }); };
  function ingrandisci(){
    const d = document.createElement("dialog"); d.className = "cc-grande"; d.innerHTML = `<img src="${foto(S.v)}" alt="${esc(S.v.n)}"><button type="button" class="hg-btn">Chiudi</button>`;
    d.onclick = () => d.close(); d.onclose = () => d.remove(); document.body.append(d); d.showModal();
  }
  function posti(){
    const v = S.v, manca = v.si.length - S.trovati.length;
    $("quanti").textContent = S.chiuso || !manca ? "" : manca === v.si.length ? C.giusti(v.si.length) : "Ne " + (manca === 1 ? "manca 1" : "mancano " + manca) + " su " + v.si.length;
    const persi = S.chiuso ? v.si.filter(x => !S.trovati.some(t => t.x === x)) : [], q = squadre();
    $("posti").innerHTML = v.si.map((_, k) => { const t = S.trovati[k], p = persi[k - S.trovati.length];
      return t ? `<li class="preso" style="--sq:${esc((q[t.t] || q[0]).color)}">${esc(t.x)}</li>` : p ? `<li class="perso">${esc(p)}</li>` : `<li aria-label="ancora da trovare">?</li>`; }).join("");
  }
  function turno(){
    if (S.completo) return completo();
    const t = squadre()[S.tocca], fine = C.staffetta ? "Svela tutto" : "Chiudi il round", sicuro = C.staffetta ? "Tocca ancora per svelare" : "Tocca ancora: svelo tutto";
    $("turno").style.setProperty("--sq", t.color);
    $("turno").innerHTML = `<b>Tocca a ${esc(t.name)}</b><span>${esc(S.avviso)}</span>`;
    $("sotto").innerHTML = `<button type="button" class="hg-btn bordo" id="passa">${S.serie ? "Mi fermo, passo" : "Passo"}</button><button type="button" class="testuale" id="chiudi">${fine}</button>`;
    $("passa").onclick = passa;
    // due tocchi: chiudere mostra le risposte e non si torna indietro
    $("chiudi").onclick = e => { const b = e.currentTarget; if (b.dataset.sicuro) return chiudi(C.staffetta ? "Tutto svelato" : "Round chiuso"); b.dataset.sicuro = "1"; b.textContent = sicuro; setTimeout(() => { if (b.isConnected) { delete b.dataset.sicuro; b.textContent = fine; } }, 3000); };
  }
  // staffetta, tutto trovato: niente altre scelte, resta solo "Svela tutto" (un tocco: non c'è più niente da rovinare)
  function completo(){
    [...$("griglia").children].forEach(b => { b.disabled = true; });
    $("turno").style.setProperty("--sq", "var(--giusto)");
    $("turno").innerHTML = `<b>${esc(C.tutti)}</b><span>${esc(S.avviso)}</span>`;
    $("sotto").innerHTML = '<button type="button" class="hg-btn via" id="chiudi">Svela tutto</button>';
    $("chiudi").onclick = () => { if (Date.now() >= S.fermo) chiudi(C.tutti); };
    if (matchMedia("(max-width:899px)").matches) $("chiudi").scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  function cambia(avviso){ S.tocca = (S.tocca + 1) % squadre().length; S.serie = 0; S.avviso = avviso; S.fermo = Date.now() + 450; turno(); }
  function passa(){
    if (S.chiuso || Date.now() < S.fermo) return;
    const chi = squadre()[S.tocca].name; HGSuoni.clic();
    S.passi = S.serie ? 0 : S.passi + 1;                      // si contano solo i passi senza aver toccato niente
    if (!C.staffetta && S.passi >= squadre().length) return chiudi("Avete passato tutti");
    cambia(chi + (chi.startsWith("Squadra") ? " passa" : " ha passato"));
  }
  function tocca(i){
    const b = $("griglia").children[i];
    if (S.chiuso || b.disabled || Date.now() < S.fermo) return;  // un doppio tocco non deve valere per gli altri
    const x = S.opzioni[i], chi = squadre()[S.tocca].name; b.disabled = true; S.passi = 0;
    if (S.v.si.includes(x)) {
      b.className = "si"; b.style.setProperty("--sq", squadre()[S.tocca].color); S.trovati.push({ x, t: S.tocca }); S.serie++; S.punti[S.tocca]++; S.round[S.tocca]++;
      HGSquadre.punti(S.tocca, 1); HGSuoni.giusta(); posti();
      if (C.staffetta) { S.completo = S.trovati.length === S.v.si.length; return cambia("✓ " + x + " " + C.trovato + " Un punto a " + chi + "."); }
      if (S.trovati.length === S.v.si.length) return chiudi("Trovati tutti!");
      S.avviso = "✓ " + x + " " + C.trovato + (S.serie > 1 ? " " + S.serie + " di fila!" : " Continuate o passate."); turno();
    } else { b.className = "no"; HGSuoni.sbagliata(); cambia("✗ " + x + " non c'è." + (C.staffetta ? "" : " " + chi + " si ferma.")); }
  }
  function chiudi(perche){
    if (S.chiuso) return; S.chiuso = true; const q = squadre(), v = S.v, persi = v.si.length - S.trovati.length; posti();
    [...$("griglia").children].forEach((b, i) => { if (!b.className && v.si.includes(S.opzioni[i])) b.className = "mancava"; b.disabled = true; });
    $("turno").style.setProperty("--sq", "var(--inchiostro)");
    $("turno").innerHTML = `<b>${esc(perche)}</b><span>${persi ? esc(C.mancava(persi)) : ""}</span>`;
    $("sotto").innerHTML = `<div class="cp-squadre">${q.map((t, i) => `<div style="border-color:${esc(t.color)}"><b>${esc(t.name)}</b><span>+${S.round[i] || 0}</span></div>`).join("")}</div>
      <button type="button" class="hg-btn via" id="avanti">${S.i + 1 < S.mazzo.length ? "Prossimo round" : "Vedi la classifica"}</button>${v.nota ? `<p class="cc-nota">${v.fonte ? `<a href="${esc(v.fonte)}" target="_blank" rel="noopener">${esc(v.nota)}</a>` : esc(v.nota)}</p>` : ""}`;
    $("avanti").onclick = prossimo;
    el.querySelector(".cc-dx").classList.add("chiuso");           // sul telefono punti e pulsante passano sopra i 20 tasti
    inAlto(matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");
  }
  function finito(){
    conta.textContent = "Fine"; const q = squadre().map((t, i) => ({ n: t.name, c: t.color, p: S.punti[i] || 0 })).sort((a, b) => b.p - a.p), primi = q.filter(x => x.p === q[0].p);
    HGSuoni.fanfara(primi.map(x => x.c));
    el.innerHTML = `<div class="cc-fine"><h1>${primi.length > 1 ? "Pareggio!" : "Vince " + esc(q[0].n)}</h1><p class="sotto">${plurale(S.mazzo.length, "round giocato", "round giocati")}</p><ul class="lista">${q.map(x => `<li><span>${esc(x.n)}</span><b>${plurale(x.p, "punto", "punti")}</b></li>`).join("")}</ul>
      <button type="button" class="hg-btn via" id="ancora">Un'altra partita</button><div><button type="button" class="testuale" id="menu">Cambia scelte</button></div></div>`;
    $("ancora").onclick = parti; $("menu").onclick = setup; scrollTo(0, 0);
  }
  setup();
})();
