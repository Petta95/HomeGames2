/* Dilli tutti: trovare tutte le voci di una lista. Le liste sono in dilli-dati.js.
   Tre modi: telefoni (tutte le squadre insieme), a turno su una tastiera, tutti insieme contro il tempo. */
(() => {
  const el = document.getElementById("gioco"), conta = document.getElementById("conta"), esc = HG.esc, $ = i => document.getElementById(i);
  const LISTE = DILLI_LISTE.map(l => ({ ...l, voci: l.v.split("/").map(x => { const v = x.split("|"), s = v[0].replace(/\s*\([^)]*\)/g, ""); return s && s !== v[0] ? [...v, s] : v; }) })), VITE = 3, TURNO = 20;
  const norma = s => { const x = String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, " e ").replace(/[^a-z0-9]+/g, " ").trim(); return x.replace(/^(il|lo|la|i|gli|le|l|the) (?=.)/, "").replace(/ /g, ""); };
  function distanza(a, b){ let r = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(r[j] + 1, n[j - 1] + 1, r[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); r = n; } return r[b.length]; }
  // indice della voce, -1 se non c'è; perdona un errore di battitura (due nelle parole lunghe) se il risultato è uno solo
  function cerca(lista, testo, trovate = {}){
    const t = norma(testo); if (!t) return -1;
    const esatte = lista.voci.map((v, i) => v.some(x => norma(x) === t) ? i : -1).filter(i => i >= 0);
    if (esatte.length) return esatte.find(i => trovate[i] === undefined) ?? esatte[0];     // stesso nome per due voci (Nidoran): prima quella che manca
    if (t.length < 5) return -1;
    const vicine = lista.voci.map((v, i) => [Math.min(...v.map(x => { const y = norma(x), numeri = /\d/.test(y + t); return y.length < 5 || numeri ? 9 : distanza(y, t); })), i]).filter(x => x[0] <= (t.length >= 8 ? 2 : 1)).sort((a, b) => a[0] - b[0]);
    return vicine.length && (vicine.length === 1 || vicine[0][0] < vicine[1][0]) ? vicine[0][1] : -1;
  }
  // le voci con una parte tra parentesi valgono anche senza parentesi
  let scelta = { modo: "telefoni", min: 2, lista: 0 }, S = null, orologio = null;
  const lista = () => LISTE[scelta.lista], squadre = HGStanza.squadre, resta = () => Math.max(0, Math.ceil((S.fine - Date.now()) / 1000));
  const nTrovate = i => Object.values(S.trovate).filter(x => i === undefined || x === i).length;
  const ferma = () => { clearInterval(orologio); orologio = null; HGSuoni.fermaTic(); };
  const tempo = s => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");

  // tempo proposto secondo la lunghezza della lista
  const adatta = () => { const n = lista().voci.length; scelta.min = n > 100 ? 15 : n > 60 ? 10 : n > 40 ? 5 : n > 20 ? 3 : n > 9 ? 2 : 1; };
  adatta();
  function setup(){
    ferma(); S = null; conta.hidden = true; const d = HGSquadre.leggi();
    const temi = [...new Set(LISTE.map(l => l.t))];
    el.innerHTML = '<h1>Riuscite a dirli tutti?</h1><p class="sotto">Una lista, il tempo che corre e un tabellone da riempire.</p><h2>Come giocate?</h2><div class="scelte" data-k="modo">' +
      [["telefoni", "Con i telefoni"], ["turno", "A turno, una tastiera"], ["insieme", "Tutti insieme"]].map(x => '<button type="button" data-v="' + x[0] + '">' + x[1] + '</button>').join("") + '</div><p class="sotto" id="spiega" style="margin-top:10px"></p>' +
      '<div id="tempoBox"><h2>Quanto tempo?</h2><div class="scelte" data-k="min">' + [1, 2, 3, 5, 10, 15].map(x => '<button type="button" data-v="' + x + '">' + x + (x === 1 ? " minuto" : " minuti") + '</button>').join("") + '</div></div>' +
      '<h2><label for="lista">Quale lista?</label></h2><div class="nomi"><select id="lista">' + temi.map(t => '<optgroup label="' + esc(t) + '">' + LISTE.map((l, i) => l.t === t ? '<option value="' + i + '">' + esc(l.n) + " (" + l.voci.length + ")</option>" : "").join("") + "</optgroup>").join("") + '</select><button type="button" class="hg-btn bordo" id="caso">A caso</button></div>' +
      '<button type="button" class="hg-btn via" id="via">Inizia</button>' + HGStanza.codiceHtml;
    const segna = () => { el.querySelectorAll(".scelte").forEach(g => g.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(scelta[g.dataset.k]) === b.dataset.v)));
      $("spiega").textContent = { telefoni: "Tutte le squadre scrivono insieme dal telefono: ogni voce va a chi la trova per primo.", turno: d.count + " squadre, una risposta a testa in " + TURNO + " secondi. Dopo " + VITE + " errori si è fuori.", insieme: "Una squadra sola contro il tempo, senza punti." }[scelta.modo]; $("tempoBox").hidden = scelta.modo === "turno"; $("lista").value = scelta.lista; };
    el.querySelectorAll(".scelte").forEach(g => g.onclick = e => { const v = e.target.dataset.v; if (!v) return; scelta[g.dataset.k] = g.dataset.k === "min" ? +v : v; segna(); }); segna();
    $("lista").onchange = e => { scelta.lista = +e.target.value; adatta(); segna(); };
    $("caso").onclick = () => { let n; do n = Math.floor(Math.random() * LISTE.length); while (n === scelta.lista); scelta.lista = n; adatta(); segna(); };
    HGStanza.codiceVia();
    $("via").onclick = () => scelta.modo === "telefoni" ? HGStanza.apri({ gioco: "dilli", pagina: "dilli-tutti.html", el, inizia: parti, vista, ricevi, chiudi: setup }) : parti();
  }
  function parti(){
    S = { trovate: {}, fase: "gioco", ultimo: {}, tocca: 0, vite: squadre().map(() => VITE), iniziali: false, fine: Date.now() + (scelta.modo === "turno" ? TURNO : scelta.min * 60) * 1000, msg: "" };
    schermo(); ferma(); orologio = setInterval(battito, 250);
  }
  function battito(){
    const r = resta(), t = $("tempo"); if (t) { t.textContent = tempo(r); t.classList.toggle("no", r <= 10); }
    HGSuoni.tic(r);
    if (r > 0) return;
    HGSuoni.tempo();
    if (scelta.modo === "turno") sbaglia("Tempo scaduto"); else finito();
  }
  function trova(i, chi){
    HGSuoni.giusta(); S.trovate[i] = chi; if (scelta.modo !== "insieme") HGStanza.punti(chi, 1);
    if (nTrovate() === lista().voci.length) finito(); 
  }
  /* ---- a turno e tutti insieme: si scrive su questo schermo ---- */
  function prova(testo){
    const i = cerca(lista(), testo, S.trovate); if (!norma(testo)) return;
    if (i >= 0 && S.trovate[i] !== undefined) { S.msg = lista().voci[i][0] + ": già detto, riprovate."; HGSuoni.clic(); return schermo(); }
    if (i < 0) { if (scelta.modo === "turno") return sbaglia("«" + testo.trim() + "» non c'è"); S.msg = "«" + testo.trim() + "» non c'è."; HGSuoni.sbagliata(); return schermo(); }
    S.msg = "✓ " + lista().voci[i][0]; trova(i, scelta.modo === "turno" ? S.tocca : 0);
    if (S.fase === "gioco") { if (scelta.modo === "turno") passa(); schermo(); }
  }
  function sbaglia(perche){ HGSuoni.sbagliata(); S.vite[S.tocca]--; S.msg = "✗ " + perche + (S.vite[S.tocca] ? "" : ". " + squadre()[S.tocca].name + " è fuori!"); if (S.vite.every(v => v <= 0)) return finito(); passa(); schermo(); }
  function passa(){ do S.tocca = (S.tocca + 1) % S.vite.length; while (S.vite[S.tocca] <= 0); S.fine = Date.now() + TURNO * 1000; }
  /* ---- telefoni ---- */
  function ricevi(p, m){
    if (m.t !== "parola" || S.fase !== "gioco") return; const testo = String(m.x || "").slice(0, 60), i = cerca(lista(), testo, S.trovate); if (!norma(testo)) return;
    const u = S.ultimo[p.pid] = { n: ((S.ultimo[p.pid] || {}).n || 0) + 1, ok: false, x: "" };
    if (i < 0) { u.x = "✗ «" + testo + "» non c'è"; return TrivialNet.sendState(p); }
    if (S.trovate[i] !== undefined) { u.x = lista().voci[i][0] + ": già preso da " + squadre()[S.trovate[i]].name; return TrivialNet.sendState(p); }
    u.ok = true; u.x = "✓ " + lista().voci[i][0]; S.msg = p.name + ": " + lista().voci[i][0]; trova(i, p.team);
    if (S.fase === "gioco") { TrivialNet.broadcast(); schermo(); }
  }
  const vista = p => ({ fase: S.fase, titolo: lista().n, tot: lista().voci.length, resta: resta(), punti: squadre().map((_, i) => nTrovate(i)), prese: Object.entries(S.trovate).map(([i, t]) => [lista().voci[i][0], t]), ultimo: S.ultimo[p.pid] || null });

  /* ---- schermo grande ---- */
  function griglia(fine){
    const q = squadre(); return '<div class="dt-griglia' + (lista().voci.length > 60 ? " fitta" : "") + '">' + lista().voci.map((v, i) => { const t = S.trovate[i];
      return t !== undefined ? '<span class="presa" style="background:' + (scelta.modo === "insieme" ? "var(--giusto)" : esc(q[t].color)) + '">' + esc(v[0]) + "</span>" : '<span class="' + (fine ? "persa" : "") + '">' + (fine ? esc(v[0]) : S.iniziali ? esc(v[0][0]) + "…" : i + 1) + "</span>"; }).join("") + "</div>";
  }
  const classifica = () => '<div class="cp-squadre">' + squadre().map((t, i) => '<div class="' + (scelta.modo === "turno" && S.fase === "gioco" && S.tocca === i ? "tocca" : "") + '" style="border-color:' + esc(t.color) + '"><b>' + esc(t.name) + '</b><span>' + nTrovate(i) + (scelta.modo === "turno" ? " · " + (S.vite[i] > 0 ? "♥".repeat(S.vite[i]) : "fuori") : "") + "</span></div>").join("") + "</div>";
  function schermo(){
    const l = lista(), tastiera = scelta.modo !== "telefoni"; conta.hidden = false; conta.textContent = nTrovate() + " di " + l.voci.length;
    const scritto = $("parola") ? $("parola").value : ""; void scritto;
    el.innerHTML = '<div class="dt-testa"><h1>' + esc(l.n) + '</h1><b id="tempo" role="timer">' + tempo(resta()) + "</b></div>" + (l.nota ? '<p class="dt-nota">' + esc(l.nota) + "</p>" : "") + (scelta.modo === "insieme" ? "" : classifica()) +
      (tastiera ? '<form class="nomi" id="scrivi"><input id="parola" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + (scelta.modo === "turno" ? "Tocca a " + esc(squadre()[S.tocca].name) : "Scrivete e premete Invio") + '" aria-label="Risposta"><button class="hg-btn">Invia</button></form>' : "") +
      '<p class="esito" role="status">' + esc(S.msg) + "</p>" + griglia(false) + '<div class="riga">' + (S.iniziali ? "" : '<button type="button" class="testuale" id="ini">Mostra le iniziali</button>') + '<button type="button" class="testuale" id="stop">Basta, mostra tutto</button></div>';
    if (tastiera) { $("scrivi").onsubmit = e => { e.preventDefault(); prova($("parola").value); }; $("parola").focus({ preventScroll: true }); }
    if ($("ini")) $("ini").onclick = () => { S.iniziali = true; schermo(); }; $("stop").onclick = finito;
  }
  function finito(){
    if (!S || S.fase === "fine") return; ferma(); S.fase = "fine"; const l = lista(), tutte = nTrovate() === l.voci.length, q = squadre().map((t, i) => ({ n: t.name, p: nTrovate(i) })), max = Math.max(...q.map(x => x.p)), primi = q.filter(x => x.p === max);
    if (max) HGSuoni.fanfara(scelta.modo === "insieme" ? [] : squadre().filter((_, i) => nTrovate(i) === max).map(t => t.color));
    if (scelta.modo === "telefoni") TrivialNet.broadcast();
    conta.textContent = "Fine";
    el.innerHTML = "<h1>" + (scelta.modo === "insieme" ? tutte ? "Tutti! Bravissimi" : nTrovate() + " su " + l.voci.length : primi.length > 1 ? "Pareggio!" : "Vincono " + esc(primi[0].n)) + '</h1><p class="sotto">' + esc(l.n) + (tutte ? ": lista completata." : ": in chiaro quelle che mancavano.") + "</p>" + (scelta.modo === "insieme" ? "" : classifica()) + griglia(true) + '<div class="riga"><button type="button" class="hg-btn via" id="altra">Altra lista a caso</button><button type="button" class="hg-btn bordo via" id="menu">Scegli tu</button></div>';
    $("altra").onclick = () => {  let n; do n = Math.floor(Math.random() * LISTE.length); while (n === scelta.lista); scelta.lista = n; adatta(); parti(); if (scelta.modo === "telefoni") TrivialNet.broadcast(); };
    $("menu").onclick = () => { if (scelta.modo !== "telefoni") return setup(); scegli(); };
  }
  // con i telefoni si cambia lista senza chiudere la stanza
  function scegli(){
    el.innerHTML = '<h1>Quale lista?</h1><div id="tutteListe">' + [...new Set(LISTE.map(l => l.t))].map(t => "<h2>" + esc(t) + '</h2><div class="dt-liste">' + LISTE.map((l, i) => l.t === t ? '<button type="button" data-i="' + i + '">' + esc(l.n) + " <small>" + l.voci.length + "</small></button>" : "").join("") + "</div>").join("") + '</div><button type="button" class="testuale" id="chiudi">Chiudi la partita</button>';
    $("tutteListe").onclick = e => { const b = e.target.closest("[data-i]"); if (b) { scelta.lista = +b.dataset.i; adatta(); parti(); TrivialNet.broadcast(); } }; $("chiudi").onclick = () => { TrivialNet.closeRoom(); setup(); };
  }

  /* ---- telefono ---- */
  let fineTel = 0, visto = 0, clock = null, manda = null;
  function telefono(v, m){
    manda = m; if (v.fase === "lobby") { conta.hidden = true; return; }
    conta.hidden = false; conta.textContent = v.prese.length + " di " + v.tot; fineTel = Date.now() + v.resta * 1000;
    const q = v.squadre, elenco = v.prese.slice().reverse().map(x => '<span class="presa" style="background:' + esc(q[x[1]].color) + '">' + esc(x[0]) + "</span>").join(""), punti = q.map((t, i) => '<div class="' + (i === v.io ? "tocca" : "") + '" style="border-color:' + esc(t.color) + '"><b>' + esc(t.name) + "</b><span>" + v.punti[i] + "</span></div>").join("");
    if (v.fase === "fine") { clearInterval(clock); clock = null; el.innerHTML = '<h1>' + (v.punti[v.io] === Math.max(...v.punti) ? "Bravi!" : "Partita finita") + '</h1><p class="sotto">Sullo schermo grande c\'è la lista completa.</p><div class="cp-squadre">' + punti + '</div><div class="dt-griglia">' + elenco + "</div>"; return; }
    if (!$("telParola")) {
      visto = v.ultimo ? v.ultimo.n : 0;
      el.innerHTML = '<div class="dt-testa"><h1 id="telTit"></h1><b id="tempo" role="timer"></b></div><form class="nomi" id="telForm"><input id="telParola" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="send" placeholder="Scrivi una risposta" aria-label="Risposta"><button class="hg-btn">Invia</button></form><p class="esito" id="telEsito" role="status"></p><div class="cp-squadre" id="telPunti"></div><div class="dt-griglia" id="telPrese"></div>';
      $("telForm").onsubmit = e => { e.preventDefault(); const c = $("telParola"); if (c.value.trim() && manda({ t: "parola", x: c.value })) c.value = ""; c.focus(); };
      clearInterval(clock); clock = setInterval(() => { const t = $("tempo"); if (t) { const r = Math.max(0, Math.ceil((fineTel - Date.now()) / 1000)); t.textContent = tempo(r); t.classList.toggle("no", r <= 10); } }, 250);
    }
    $("telTit").textContent = v.titolo; $("telPunti").innerHTML = punti; $("telPrese").innerHTML = elenco;
    if (v.ultimo && v.ultimo.n !== visto) { visto = v.ultimo.n; $("telEsito").textContent = v.ultimo.x; $("telEsito").className = "esito " + (v.ultimo.ok ? "ok" : "no"); }
    if (!v.ultimo) { visto = 0; $("telEsito").textContent = ""; }
  }
  window.DILLI = { LISTE, cerca };          // per i controlli
  if (HGStanza.invito.length === 4) HGStanza.entra({ gioco: "dilli", pagina: "dilli-tutti.html", codice: HGStanza.invito, el, disegna: telefono }); else setup();
})();
