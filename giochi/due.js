/* Motore dei giochi per due: Sintonia e Quanto mi conosci.
   Chi apre la partita fa da arbitro e gioca; l'altro entra dal proprio telefono (trivial-net.js).
   Con "Un telefono solo" ci si passa il dispositivo e le risposte restano coperte. */
(() => {
  const TIPO = document.body.dataset.gioco === "sintonia" ? "sintonia" : "conosci", SIN = TIPO === "sintonia";
  const $ = i => document.getElementById(i), el = $("gioco"), esc = HG.esc, DOM = DUE_DOMANDE[TIPO];
  const leggi = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch(e){ return d; } }, scrivi = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} };
  const mescola = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const NOMI = "hg2:due-nomi", VISTE = "hg2:due-viste-" + TIPO;
  TrivialNet.configure({ prefix: "homegames2-" + TIPO + "-v1-", play: TIPO === "sintonia" ? "sintonia.html" : "quanto-mi-conosci.html" });

  let S = null, compagno = null, tocca = 0, coperto = false, stanza = "", avviso = "", scelta = { n: 10, modo: "due" };
  const invito = new URLSearchParams(location.search).get("r");

  /* ---- arbitro ---- */
  const soggetto = () => S.i % 2;                      // in "conosci": chi risponde su di sé
  function nuova(nomi, n){
    let viste = leggi(VISTE, []); if (DOM.length - viste.length < n) viste = [];
    const mazzo = mescola(DOM.map((_, i) => i).filter(i => !viste.includes(i))).slice(0, n);
    scrivi(VISTE, [...viste, ...mazzo]);
    S = { fase: "domanda", nomi, mazzo, i: 0, risp: [null, null], punti: [0, 0], storia: [] };
  }
  function rispondi(chi, i, o){
    if (!S || S.fase !== "domanda" || i !== S.i || S.risp[chi] !== null || !(o >= 0 && o < 4)) return;
    S.risp[chi] = o;
    if (S.risp[0] !== null && S.risp[1] !== null) { const pari = S.risp[0] === S.risp[1]; if (pari) S.punti[SIN ? 0 : 1 - soggetto()]++; S.storia.push(pari); S.fase = "esito"; pari ? HGSuoni.giusta() : HGSuoni.sbagliata(); }
    aggiorna();
  }
  function avanti(i){ if (!S || S.fase !== "esito" || i !== S.i) return; if (S.i + 1 === S.mazzo.length) { S.fase = "fine"; HGSuoni.fanfara(); } else { S.i++; S.risp = [null, null]; S.fase = "domanda"; tocca = 0; coperto = true; } aggiorna(); }
  // quello che può vedere il giocatore "chi": la risposta dell'altro solo a risposte date
  function vista(chi){
    if (!S) return { t: "state", fase: "attesa" };
    const [testo, opzioni] = DOM[S.mazzo[S.i]], v = { t: "state", fase: S.fase, chi, i: S.i, n: S.mazzo.length, nomi: S.nomi, punti: S.punti, testo, opzioni, mia: S.risp[chi], altro: S.risp[1 - chi] !== null, sogg: soggetto() };
    if (S.fase !== "domanda") v.risp = S.risp; return v;
  }
  const aggiorna = () => { if (compagno) TrivialNet.broadcast(); mostra(); };

  /* ---- schermate ---- */
  function disegna(v, rispondo, prosegui){
    const c = $("conta"); c.hidden = v.fase === "attesa"; if (!c.hidden) c.textContent = v.fase === "fine" ? "Fine" : `${v.i + 1} di ${v.n}`;
    if (v.fase === "attesa") return el.innerHTML = "<h1>Ci siete quasi</h1><p class='sotto'>La partita parte dall'altro telefono.</p>";
    if (v.fase === "piena") return el.innerHTML = "<h1>Siete già in due</h1><p class='sotto'>In questa partita ci sono già due giocatori.</p>";
    if (v.fase === "fine") return fine(v);
    const io = v.nomi[v.chi], altro = v.nomi[1 - v.chi], suDiMe = v.sogg === v.chi;
    const guida = SIN ? "Rispondi pensando a voi due" : suDiMe ? `${esc(io)}, rispondi su di te` : `Che cosa risponde ${esc(altro)}?`;
    const testa = `<div class="carta"><small>${v.fase === "esito" ? SIN ? "Le vostre risposte" : "Si parla di " + esc(v.nomi[v.sogg]) : guida}</small><p>${esc(v.testo)}</p></div>`;
    if (v.fase === "domanda") {
      el.innerHTML = testa + `<div class="opzioni">${v.opzioni.map((o, i) => v.mia === null ? `<button type="button" data-o="${i}">${esc(o)}</button>` : `<div class="${v.mia === i ? "mia" : ""}">${esc(o)}</div>`).join("")}</div><p class="esito" role="status">${v.mia !== null ? `Aspettiamo ${esc(altro)}…` : v.altro ? `${esc(altro)} ha già risposto.` : ""}</p>`;
      if (v.mia === null) el.querySelector(".opzioni").onclick = e => { const b = e.target.closest("[data-o]"); if (b) rispondo(v.i, +b.dataset.o); };
      return;
    }
    const pari = v.risp[0] === v.risp[1];
    el.innerHTML = testa + `<div class="opzioni">${v.opzioni.map((o, i) => `<div class="${v.risp.includes(i) ? pari ? "pari" : "mia" : ""}">${esc(o)}<span class="chi">${v.risp.map((r, k) => r === i ? `<b>${esc(v.nomi[k])}</b>` : "").join("")}</span></div>`).join("")}</div><p class="esito ${pari ? "ok" : "no"}" role="status">${pari ? SIN ? "✓ Siete in sintonia!" : `✓ ${esc(v.nomi[1 - v.sogg])} indovina!` : SIN ? "✗ Questa volta no: raccontatevi perché." : `✗ Sbagliato: ${esc(v.nomi[v.sogg])} racconta perché.`}</p><button type="button" class="hg-btn via">${v.i + 1 === v.n ? "Vedi il risultato" : "Prossima domanda"}</button>`;
    el.querySelector(".via").onclick = () => prosegui(v.i);
  }
  function fine(v){
    let corpo;
    if (SIN) { const p = Math.round(v.punti[0] / v.n * 100); corpo = `<h1>La vostra sintonia</h1><p class="grande">${p}%</p><p class="sotto">${v.punti[0]} risposte uguali su ${v.n}. ${p >= 70 ? "Vi leggete nel pensiero." : p >= 40 ? "Vi capite, con qualche sorpresa." : "Siete diversi: avete molto da raccontarvi."}</p>`; }
    else { const [a, b] = v.punti, giri = [Math.floor(v.n / 2), Math.ceil(v.n / 2)]; corpo = `<h1>${a === b ? "Pari: vi conoscete uguale" : `${esc(v.nomi[a > b ? 0 : 1])} conosce meglio l'altro`}</h1><ul class="lista">${[0, 1].map(k => `<li><span>${esc(v.nomi[k])} ha indovinato</span><b>${v.punti[k]} su ${giri[k]}</b></li>`).join("")}</ul>`; }
    el.innerHTML = corpo + (v.chi === 0 || !invito ? '<div class="riga"><button type="button" class="hg-btn via" data-ancora>Ancora</button><button type="button" class="hg-btn bordo via" data-cambia>Cambia partita</button></div>' : `<p class="sotto">Per rigiocare, ${esc(v.nomi[0])} preme Ancora.</p>`);
    const a = el.querySelector("[data-ancora]"); if (!a) return;
    a.onclick = () => { nuova(S.nomi, S.mazzo.length); tocca = 0; coperto = true; aggiorna(); };
    el.querySelector("[data-cambia]").onclick = () => { S = null; compagno = null; TrivialNet.closeRoom(); setup(); };
  }
  function mostra(){
    if (!S) return;
    if (scelta.modo === "due") return disegna(vista(0), (i, o) => rispondi(0, i, o), avanti);
    if (S.fase !== "domanda") return disegna(vista(0), null, avanti);
    if (coperto) { const c = $("conta"); c.hidden = false; c.textContent = `${S.i + 1} di ${S.mazzo.length}`; el.innerHTML = `<h1>Tocca a ${esc(S.nomi[tocca])}</h1><p class="sotto">${esc(S.nomi[1 - tocca])}, non guardare!</p><button type="button" class="hg-btn via">Eccomi</button>`; el.querySelector("button").onclick = () => { coperto = false; mostra(); }; return; }
    const v = vista(tocca); v.altro = false;           // l'altro è accanto: nessun indizio
    disegna(v, (i, o) => { const chi = tocca; tocca = 1; coperto = true; rispondi(chi, i, o); }, avanti);
  }

  /* ---- inizio ---- */
  function setup(){
    $("conta").hidden = true; const n = leggi(NOMI, ["", ""]);
    el.innerHTML = `<h1>${SIN ? "Quanto siete in sintonia?" : "Quanto mi conosci?"}</h1><p class="sotto">${SIN ? "Stessa domanda, risposte segrete. Se scegliete la stessa risposta è un punto per tutti e due." : "A turno uno risponde su di sé e l'altro prova a indovinare. Vince chi conosce meglio l'altro."}</p>
      <h2>Come vi chiamate?</h2><div class="nomi"><input id="n0" maxlength="16" placeholder="Chi apre la partita" aria-label="Nome di chi apre la partita" value="${esc(n[0])}"><input id="n1" maxlength="16" placeholder="L'altra persona" aria-label="Nome dell'altra persona" value="${esc(n[1])}"></div>
      <h2>Con che cosa giocate?</h2><div class="scelte" data-k="modo"><button type="button" data-v="due">Due telefoni</button><button type="button" data-v="uno">Un telefono solo</button></div>
      <h2>Quante domande?</h2><div class="scelte" data-k="n"><button type="button" data-v="10">10</button><button type="button" data-v="20">20</button><button type="button" data-v="30">30</button></div>
      <button type="button" class="hg-btn via" id="via">Inizia</button>
      <form class="nomi" id="entra"><input maxlength="4" autocapitalize="characters" autocomplete="off" placeholder="Hai un codice?" aria-label="Codice della partita"><button class="hg-btn bordo">Entra</button></form>`;
    $("entra").onsubmit = e => { e.preventDefault(); const k = TrivialNet.cleanCode(e.target.firstChild.value); if (k.length === 4) location.search = "?r=" + k; };
    const segna = () => el.querySelectorAll(".scelte").forEach(g => g.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(scelta[g.dataset.k]) === b.dataset.v)));
    el.querySelectorAll(".scelte").forEach(g => g.onclick = e => { const v = e.target.dataset.v; if (!v) return; scelta[g.dataset.k] = g.dataset.k === "n" ? +v : v; segna(); }); segna();
    $("via").onclick = () => { const nomi = [$("n0").value.trim() || "Giocatore 1", $("n1").value.trim() || "Giocatore 2"]; scrivi(NOMI, [$("n0").value.trim(), $("n1").value.trim()]); if (scelta.modo === "uno") { nuova(nomi, scelta.n); tocca = 0; coperto = true; mostra(); } else apri(nomi); };
  }
  function apri(nomi){
    stanza = ""; avviso = "Preparo la partita…"; compagno = null;
    const attesa = () => {
      if (S) return;
      el.innerHTML = `<h1>${esc(nomi[1])}, entra col tuo telefono</h1>${stanza ? `<div class="qr"></div><p class="sotto">Inquadra il codice, oppure apri questo gioco e scrivi:</p><p class="codice">${stanza}</p>` : ""}<p class="esito" role="status">${esc(avviso)}</p><button type="button" class="testuale">Torna indietro</button>`;
      el.querySelector(".testuale").onclick = () => { TrivialNet.closeRoom(); setup(); };
      if (stanza) { const q = el.querySelector(".qr"); TrivialNet.qrSvg(TrivialNet.joinUrl(stanza)).then(x => q.innerHTML = x); }
    };
    attesa();
    TrivialNet.openRoom({
      onReady(c){ stanza = c; avviso = ""; attesa(); }, onError(m){ avviso = m; attesa(); },
      onPlayers(){ const p = TrivialNet.players(); // se l'altro ha cambiato telefono, chi entra prende il suo posto
        const c = p.find(x => x.pid === compagno), nuovo = p.find(x => x.pid !== compagno && x.online);
        if (c && !c.online && nuovo) { compagno = nuovo.pid; return aggiorna(); }
        if (!compagno && p.length) { compagno = p[0].pid; if (!S) nuova(nomi, scelta.n); aggiorna(); } },
      onMessage(p, m){ if (p.pid !== compagno) return; if (m.t === "risp") rispondi(1, m.i, m.o); if (m.t === "avanti") avanti(m.i); },
      stateFor: p => compagno && p.pid !== compagno ? { t: "state", fase: "piena" } : vista(1)
    });
  }
  function entra(codice){
    HGSuoni.telefono();                    // l'audio esce solo da chi ha aperto la partita
    let pid = localStorage.getItem("hg2:due-pid"); if (!pid) { pid = Math.random().toString(36).slice(2) + Date.now().toString(36); try { localStorage.setItem("hg2:due-pid", pid); } catch(e){} }
    el.innerHTML = '<h1>Mi collego…</h1><p class="sotto" id="stato" role="status"></p>';
    const c = TrivialNet.client({ code: codice, pid, name: "", onStatus(t, k){ const x = $("stato") || el.querySelector(".esito"); if (x && k !== "ok") x.textContent = t; }, onState: v => disegna(v, (i, o) => c.send({ t: "risp", i, o }), i => c.send({ t: "avanti", i })) });
  }
  const cod = TrivialNet.cleanCode(invito); 
  if (cod.length === 4) entra(cod); else setup();
})();
