/* Logic Games: una prova di logica alla volta, mai due dello stesso tipo di fila.
   Tre modi: insieme, uno contro uno con i telefoni, uno contro uno passandosi un dispositivo.
   Prove in logica-prove.js (solo schermo principale), campi di risposta in logica-campi.js. */
(() => {
  const el = document.getElementById("gioco"), conta = document.getElementById("conta"), esc = HG.esc, $ = i => document.getElementById(i), L = LogicaCampi, VISTE = "hg2:logica-viste";
  const squadre = HGStanza.squadre, scelta = { modo: "insieme", gruppo: "tutto", quante: 10, min: 0 };
  const tempo = s => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  let S = null, orologio = null;
  const leggi = () => { try { const x = JSON.parse(localStorage.getItem(VISTE)); return Array.isArray(x) ? x : []; } catch (e) { return []; } };
  const scrivi = x => { try { localStorage.setItem(VISTE, JSON.stringify(x)); } catch (e) {} };
  const ferma = () => { clearInterval(orologio); orologio = null; HGSuoni.fermaTic(); };
  const resta = () => S.fine ? Math.max(0, Math.ceil((S.fine - Date.now()) / 1000)) : null;
  const solo = () => scelta.modo === "insieme", telefoni = () => scelta.modo === "telefoni";

  const indovinello = p => LOGICA_INDOVINELLI.includes(p.tipo), scelte = () => LOGICA_PROVE.filter(p => scelta.gruppo === "tutto" || indovinello(p) === (scelta.gruppo === "indovinelli"));
  const totale = () => Math.min(scelta.quante, scelte().length);      // mai più prove di quelle che ci sono

  /* ---- scelta della prova: prima le mai viste, e tra queste i tipi non ancora usciti nella partita ---- */
  function pesca(){
    const tutte = scelte(); let viste = leggi(); const ultimo = S.tipi[S.tipi.length - 1], diverse = tutte.filter(p => p.tipo !== ultimo && !S.usate.includes(p.id));
    let c = diverse.filter(p => !viste.includes(p.id));
    if (!c.length) { if (tutte.every(p => viste.includes(p.id))) { viste = viste.filter(id => !tutte.some(p => p.id === id)).concat(S.usate); scrivi(viste); } c = diverse.length ? diverse : tutte.filter(p => p.tipo !== ultimo); }
    if (!c.length) c = tutte.filter(p => !S.usate.includes(p.id)); if (!c.length) c = tutte;
    // tra i tipi meno usciti nella partita, a caso: chi ha più prove da vedere esce un po' più spesso, così finiscono insieme
    const volte = t => S.tipi.filter(x => x === t).length, min = Math.min(...c.map(p => volte(p.tipo))), q = c.filter(p => volte(p.tipo) === min), p = q[Math.floor(Math.random() * q.length)];
    S.tipi.push(p.tipo); S.usate.push(p.id); if (!viste.includes(p.id)) scrivi([...viste, p.id]); return p;
  }
  const pubblica = p => ({ tipo: p.tipo, titolo: p.titolo, testo: p.testo, fig: p.fig || null, in: p.in });   // mai la soluzione

  function setup(){
    inProva(false); ferma(); S = null; conta.hidden = true;
    const gruppo = (k, t, v) => "<h2>" + t + '</h2><div class="scelte" data-k="' + k + '">' + v.map(x => '<button type="button" data-v="' + x[0] + '">' + x[1] + "</button>").join("") + "</div>";
    el.innerHTML = '<h1>Mettete in moto la testa</h1><p class="sotto">' + LOGICA_PROVE.length + " prove di " + new Set(LOGICA_PROVE.map(p => p.tipo)).size + " tipi, una alla volta. Tenete a portata di mano carta e penna.</p>" +
      gruppo("modo", "Come giocate?", [["insieme", "Insieme"], ["telefoni", "Uno contro uno, con i telefoni"], ["passa", "Uno contro uno, un dispositivo"]]) + '<p class="sotto" id="spiega" style="margin-top:10px"></p>' +
      gruppo("gruppo", "Che prove volete?", [["tutto", "Tutto"], ["indovinelli", "Solo indovinelli"], ["rompicapi", "Solo griglie e rompicapi"]]) + '<p class="sotto" id="spiega2" style="margin-top:10px"></p>' +
      gruppo("quante", "Quante prove?", [5, 10, 15, 20].map(x => [x, x])) + gruppo("min", "Tempo per prova", [[0, "Senza limite"], [3, "3 minuti"], [5, "5 minuti"], [10, "10 minuti"]]) +
      '<button type="button" class="hg-btn via" id="via">Inizia</button>' + HGStanza.codiceHtml;
    const segna = () => { el.querySelectorAll(".scelte").forEach(g => g.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(scelta[g.dataset.k]) === b.dataset.v)));
      $("spiega").textContent = { insieme: "Uno schermo, una risposta condivisa. Potete riprovare quante volte volete.", telefoni: "Ognuno risponde in segreto dal proprio telefono. Un punto a chi indovina; se indovinano in più, uno extra al più veloce.", passa: "Vi passate il dispositivo: chi risponde non vede la risposta dell'altro. Un punto a chi indovina." }[scelta.modo];
      const n = scelte().length; $("spiega2").textContent = { tutto: "Storie da ragionare e griglie da riempire, mescolate.", indovinelli: "Cappelli, prigionieri, bugiardi, pirati: " + n + " storie da risolvere ragionando.", rompicapi: "Griglie, codici, circuiti, scacchi, travasi: " + n + " prove da risolvere sullo schermo." }[scelta.gruppo] + (scelta.quante > n ? " Ne giocherete " + n + "." : ""); };
    el.querySelectorAll(".scelte").forEach(g => g.onclick = e => { const v = e.target.dataset.v; if (v === undefined) return; scelta[g.dataset.k] = typeof scelta[g.dataset.k] === "number" ? +v : v; segna(); }); segna(); HGStanza.codiceVia();
    $("via").onclick = () => telefoni() ? HGStanza.apri({ gioco: "logica", pagina: "logic-games.html", el, inizia: parti, vista, ricevi, cambia: aggiorna, chiudi: setup }) : parti();
  }
  function parti(){
    S = { n: 0, tipi: [], usate: [], fase: "prova", punti: squadre().map(() => 0), risolte: 0, colpo: 0, saltate: 0, aiutiTot: 0, fatte: 0 }; prossima();
  }
  function prossima(){
    if (S.n >= totale()) return finito();
    S.n++; S.p = pesca(); Object.assign(S, { fase: "prova", aiuti: 0, errori: 0, risposte: {}, tempi: {}, bozza: undefined, fine: 0, chiude: 0 });
    conta.hidden = false; conta.textContent = S.n + " di " + totale();
    if (scelta.modo === "passa") { const n = squadre().length; S.giro = Array.from({ length: n }, (_, i) => (i + S.n - 1) % n); S.turno = 0; return copertina(); }
    inizia(); if (telefoni()) TrivialNet.broadcast();
  }
  function inizia(){ S.via = Date.now(); S.fine = scelta.min ? Date.now() + scelta.min * 60000 : 0; schermo(); ferma(); if (scelta.min) orologio = setInterval(battito, 250); window.scrollTo(0, 0); }
  function battito(){
    const r = resta(), t = $("tempo"); if (t) { t.textContent = tempo(r); t.classList.toggle("no", r <= 10); } HGSuoni.tic(r); if (r > 0) return;
    // i telefoni hanno due secondi per mandare quello che c'è scritto
    if (telefoni()) { if (!S.chiude) { S.chiude = Date.now() + 2000; HGSuoni.tempo(); } if (Date.now() < S.chiude) return; ferma(); return rivela(); }
    ferma(); HGSuoni.tempo(); if (solo()) return rivela(false); consegna(L.pronto(S.p.in, S.bozza) ? S.bozza : null);
  }

  /* ---- schermo principale ---- */
  const testa = (p, r) => '<div class="lg-testa"><span class="lg-tipo">' + esc(p.tipo) + "</span>" + (r === null ? "" : '<b id="tempo" role="timer">' + tempo(r) + "</b>") + "</div>";
  const prova = (p, aiuti) => '<div class="lg-foglio"><section class="lg-testo"><h1>' + esc(p.titolo) + "</h1>" + L.testo(p.testo) + L.figura(p.fig) + '<div id="aiuti">' + suggeriti(aiuti) + '</div></section><section class="lg-campo"><div id="campo"></div><p class="esito" id="esito" role="status"></p>';
  const suggeriti = a => a.map((x, i) => '<p class="lg-aiuto"><b>Suggerimento ' + (i + 1) + "</b> " + esc(x) + "</p>").join("");
  const classifica = () => '<div class="cp-squadre">' + squadre().map((t, i) => '<div style="border-color:' + esc(t.color) + '"><b>' + esc(t.name) + "</b><span>" + (S.punti[i] || 0) + "</span></div>").join("") + "</div>";
  const btn = (id, t, cl = "bordo") => '<button type="button" class="hg-btn ' + cl + '" id="' + id + '">' + t + "</button>";
  function copertina(){
    inProva(false); ferma(); const t = squadre()[S.giro[S.turno]];
    el.innerHTML = '<p class="sotto">Prova ' + S.n + " di " + totale() + '</p><h1>Tocca a <span style="border-bottom:5px solid ' + esc(t.color) + '">' + esc(t.name) + '</span></h1><p class="sotto">Passate il dispositivo. Gli altri non guardano lo schermo.</p>' + (S.n > 1 ? classifica() : "") + '<button type="button" class="hg-btn via" id="via">Mostra la prova</button><div><button type="button" class="testuale" id="chiudi">Chiudi la partita</button></div>';
    $("via").onclick = () => { S.bozza = undefined; inizia(); }; $("chiudi").onclick = chiudi;
  }
  const inProva = x => document.body.classList.toggle("lg-prova", x);      // durante la prova il tabellone non copre il campo
  function schermo(){
    inProva(true);
    const p = S.p, chi = scelta.modo === "passa" ? squadre()[S.giro[S.turno]] : null, primo = scelta.modo !== "passa" || S.turno === 0;
    el.innerHTML = testa(p, resta()) + (chi ? '<p class="lg-chi">Risponde <b>' + esc(chi.name) + "</b></p>" : "") + prova(p, p.aiuti.slice(0, S.aiuti)) +
      (telefoni() ? '<div id="stato"></div>' : '<div class="lg-principale">' + btn("ok", "Conferma", "via") + "</div>") +
      '<div class="riga">' + (primo ? btn("aiuto", "Suggerimento") : "") + (solo() ? btn("soluzione", "Soluzione") : "") + (telefoni() ? btn("mostra", "Rivela adesso") : "") + (scelta.modo === "passa" ? btn("passo", "Non lo so") : btn("salta", "Salta")) + "</div>" + (scelta.modo === "passa" ? '<p class="lg-nota">' + (primo ? "I suggerimenti che aprite li vedranno anche gli altri." : "In questa prova i suggerimenti li decide chi risponde per primo.") + "</p>" : "") + "</section></div>" +
      (scelta.modo === "passa" ? "" : '<button type="button" class="testuale" id="chiudi">Chiudi la partita</button>');
    if (telefoni()) { if (!["numero", "testo"].includes(p.in.w)) L.monta($("campo"), p.in, undefined, null, true); stato(); }
    else {
      const segna = () => { $("ok").disabled = !L.pronto(p.in, S.bozza); }; L.monta($("campo"), p.in, S.bozza, v => { S.bozza = v; $("esito").textContent = ""; segna(); }); if (S.bozza === undefined && p.in.w === "circuito") S.bozza = "0".repeat(p.in.porte[0].length + 1); segna();
      $("campo").addEventListener("invio", () => $("ok").disabled || $("ok").click()); $("ok").onclick = conferma;
    }
    if ($("aiuto")) { const a = $("aiuto"), s = () => { const m = p.aiuti.length - S.aiuti; a.disabled = !m; a.textContent = m ? "Suggerimento (" + m + ")" : "Suggerimenti finiti"; }; s(); a.onclick = () => { S.aiuti++; S.aiutiTot++; $("aiuti").innerHTML = suggeriti(p.aiuti.slice(0, S.aiuti)); s(); HGSuoni.clic(); if (telefoni()) TrivialNet.broadcast(); }; }
    if ($("soluzione")) $("soluzione").onclick = () => { ferma(); rivela(false); };
    if ($("mostra")) $("mostra").onclick = () => { ferma(); rivela(); };
    if ($("salta")) $("salta").onclick = () => { ferma(); S.saltate++; S.fatte++; prossima(); };
    if ($("passo")) $("passo").onclick = () => { ferma(); consegna(null); };
    if ($("chiudi")) $("chiudi").onclick = chiudi;
  }
  function conferma(){
    if (!L.pronto(S.p.in, S.bozza)) return;
    if (scelta.modo === "passa") { ferma(); HGSuoni.clic(); return consegna(S.bozza); }
    if (L.giusta(S.p, S.bozza)) { ferma(); return rivela(true); }
    S.errori++; HGSuoni.sbagliata(); const e = $("esito"); e.className = "esito no"; e.textContent = "✗ Non è giusta. Riprovate, o chiedete un suggerimento.";
  }
  function consegna(v){ const t = S.giro[S.turno]; S.risposte[t] = v; if (++S.turno < S.giro.length) copertina(); else rivela(); }
  function chiudi(){ if (S.n > 1 || S.fase === "rivela") return finito(); if (telefoni()) TrivialNet.closeRoom(); setup(); }

  /* ---- telefoni ---- */
  const inGioco = () => [...new Set(HGStanza.pronti().map(p => p.team))].sort();
  function stato(){ const s = $("stato"); if (s) s.innerHTML = '<p class="lg-nota">Rispondete dai telefoni. Le risposte si vedono solo alla fine.</p><div class="cp-squadre">' + squadre().map((t, i) => inGioco().includes(i) || i in S.risposte ? '<div style="border-color:' + esc(t.color) + '"><b>' + esc(t.name) + "</b><span>" + (i in S.risposte ? "✓ pronta" : "sta pensando") + "</span></div>" : "").join("") + "</div>"; }
  function aggiorna(){ if (!S || S.fase !== "prova") return; stato(); tutti(); }
  function tutti(){ const q = inGioco(); if (S.fase === "prova" && q.length && q.every(i => i in S.risposte)) { ferma(); rivela(); return true; } return false; }
  function ricevi(p, m){
    if (m.t !== "risposta" || S.fase !== "prova" || m.n !== S.n || p.team in S.risposte) return;
    S.risposte[p.team] = m.v === null || m.v === undefined ? null : L.pulisci(S.p.in, m.v); S.tempi[p.team] = Date.now() - S.via; HGSuoni.clic();
    if (!tutti()) { stato(); TrivialNet.broadcast(); }
  }
  function vista(p){
    if (S.fase === "fine") return { fase: "fine", punti: S.punti };
    const v = { fase: S.fase, n: S.n, tot: totale(), prova: pubblica(S.p), aiuti: S.p.aiuti.slice(0, S.aiuti), resta: S.fase === "prova" ? resta() : null, fatta: p.team in S.risposte, punti: S.punti };
    if (S.fase === "rivela") Object.assign(v, { ok: !!S.esiti[p.team], extra: S.veloce === p.team, sol: L.valoreSol(S.p), perche: S.p.perche });
    return v;
  }

  /* ---- soluzione ---- */
  function rivela(ok){
    if (S.fase !== "prova") return; inProva(solo()); S.fase = "rivela"; S.fatte++; S.esiti = {}; S.veloce = -1; const p = S.p, q = squadre(); let alto;
    if (solo()) {
      if (ok) { S.risolte++; if (!S.errori && !S.aiuti) S.colpo++; HGSuoni.giusta(); }
      alto = "<h1>" + (ok ? '<span class="ok">✓ Risolta!</span>' : "Ecco la soluzione") + "</h1>";
    } else {
      const chi = Object.keys(S.risposte).map(Number); chi.forEach(i => S.esiti[i] = S.risposte[i] !== null && L.giusta(p, S.risposte[i])); const buoni = chi.filter(i => S.esiti[i]);
      if (telefoni() && buoni.length > 1) S.veloce = buoni.reduce((a, i) => S.tempi[i] < S.tempi[a] ? i : a);
      buoni.length ? HGSuoni.giusta() : HGSuoni.sbagliata();
      buoni.forEach(i => { const n = i === S.veloce ? 2 : 1; S.punti[i] = (S.punti[i] || 0) + n; HGStanza.punti(i, n); });
      const ordine = telefoni() ? q.map((_, i) => i).filter(i => inGioco().includes(i) || chi.includes(i)) : chi;
      alto = "<h1>" + (buoni.length ? buoni.length === ordine.length && buoni.length > 1 ? "Giusta per tutti" : buoni.map(i => esc(q[i].name)).join(" e ") + (buoni.length > 1 ? " hanno" : " ha") + " indovinato" : "Nessuno ha indovinato") + '</h1><div class="lg-risposte">' + ordine.map(i => '<div style="border-color:' + esc(q[i].color) + '"><b>' + esc(q[i].name) + '</b><span class="' + (S.esiti[i] ? "ok" : "no") + '">' + (S.esiti[i] ? "✓ Giusta" : S.risposte[i] == null ? "✗ Nessuna risposta" : "✗ Sbagliata") + "</span><small>" + (S.esiti[i] ? "+1" + (S.veloce === i ? " e +1 più veloce" : "") : "+0") + '</small><div class="lg-data" data-r="' + i + '"></div></div>').join("") + "</div>";
    }
    el.innerHTML = testa(p, null) + alto + '<div class="lg-foglio"><section class="lg-testo"><h2>Soluzione</h2><div id="sol"></div>' + '</section><section class="lg-perche"><h2>Perché</h2>' + L.testo(p.perche) + (solo() ? "" : classifica()) + '<div class="lg-principale">' + btn("avanti", S.n < totale() ? "Prossima prova" : "Risultato finale", "via") + '</div></section></div><details class="lg-rileggi"><summary>Rileggi la prova</summary><h2>' + esc(p.titolo) + "</h2>" + L.testo(p.testo) + L.figura(p.fig) + '</details><button type="button" class="testuale" id="chiudi">Chiudi la partita</button>';
    disegnaSol($("sol"), p.in, L.valoreSol(p));
    el.querySelectorAll("[data-r]").forEach(d => { const v = S.risposte[d.dataset.r]; if (v == null) return; const b = L.breve(p.in, v); if (b !== null) d.textContent = b; else if (!S.esiti[d.dataset.r]) L.monta(d, p.in, v, null, "sol"); });
    $("avanti").onclick = prossima; $("chiudi").onclick = chiudi; $("avanti").focus({ preventScroll: true }); window.scrollTo(0, 0); if (telefoni()) TrivialNet.broadcast();
  }
  function disegnaSol(d, c, v){ if (["numero", "testo"].includes(c.w)) d.innerHTML = '<p class="grande lg-sol">' + esc(L.breve(c, v)) + "</p>"; else L.monta(d, c, v, null, "sol"); }

  function finito(){
    inProva(false); ferma(); S.fase = "fine"; conta.textContent = "Fine"; const fatte = S.fatte, q = squadre(), max = Math.max(...S.punti), primi = q.filter((_, i) => S.punti[i] === max);
    if (solo() ? S.risolte : max) HGSuoni.fanfara(solo() ? [] : primi.map(t => t.color));
    el.innerHTML = (solo() ? "<h1>" + S.risolte + " su " + fatte + '</h1><p class="sotto">' + (S.risolte === fatte ? "Tutte risolte: complimenti." : S.risolte * 2 >= fatte ? "Bella squadra." : "Prove toste: la prossima andrà meglio.") + '</p><ul class="lista lg-conti">' + [["Risolte al primo colpo e senza aiuti", S.colpo], ["Suggerimenti usati", S.aiutiTot], ["Prove saltate", S.saltate]].map(x => "<li><span>" + x[0] + "</span><b>" + x[1] + "</b></li>").join("") + "</ul>" :
      "<h1>" + (!max ? "Nessun punto, stavolta" : primi.length > 1 ? "Pareggio!" : "Vince " + esc(primi[0].name)) + '</h1><p class="sotto">Punti di questa partita. Sono già nel tabellone.</p>' + classifica()) + '<div class="riga">' + btn("ancora", "Altre prove", "via") + btn("menu", "Cambia modo", "bordo via") + "</div>";
    if (telefoni()) TrivialNet.broadcast();
    $("ancora").onclick = parti; $("menu").onclick = () => { if (telefoni()) TrivialNet.closeRoom(); setup(); };
  }

  /* ---- telefono ---- */
  let tel = {}, clock = null;
  function telefono(v, manda){
    if (v.fase === "lobby") { conta.hidden = true; return; }
    if (v.fase === "fine") { clearInterval(clock); tel = {}; conta.hidden = true; const m = Math.max(...v.punti); el.innerHTML = "<h1>" + (m && v.punti[v.io] === m ? "Avete vinto!" : "Partita finita") + '</h1><div class="cp-squadre">' + v.squadre.map((t, i) => '<div style="border-color:' + esc(t.color) + '"><b>' + esc(t.name) + "</b><span>" + v.punti[i] + "</span></div>").join("") + "</div>"; return; }
    conta.hidden = false; conta.textContent = v.n + " di " + v.tot; const p = v.prova;
    if (v.fase === "rivela") {
      if (tel.chiave === v.n + "r") return; clearInterval(clock); tel = { chiave: v.n + "r" };
      el.innerHTML = testa(p, null) + '<h1><span class="' + (v.ok ? "ok" : "no") + '">' + (v.ok ? "✓ Giusta!" : v.fatta ? "✗ Non è giusta" : "Tempo scaduto") + "</span></h1>" + (v.extra ? '<p class="sotto">Più veloci di tutti: un punto in più.</p>' : "") + '<h2>Soluzione</h2><div id="sol"></div><section class="lg-perche"><h2>Perché</h2>' + L.testo(v.perche) + "</section>"; disegnaSol($("sol"), p.in, v.sol); window.scrollTo(0, 0); return;
    }
    tel.fine = v.resta === null ? 0 : Date.now() + v.resta * 1000;
    if (tel.chiave !== v.n) {
      clearInterval(clock); tel = { chiave: v.n, fine: tel.fine, bozza: p.in.w === "circuito" ? "0".repeat(p.in.porte[0].length + 1) : undefined };
      el.innerHTML = testa(p, v.resta) + prova(p, []) + '<div class="lg-principale">' + btn("ok", "Conferma", "via") + '</div><div class="riga">' + btn("passo", "Non lo so") + "</div></section></div>";
      const invia = x => { if (tel.inviata) return; if (manda({ t: "risposta", n: v.n, v: x }) === false) return; tel.inviata = true; chiuso(); };
      const chiuso = () => { L.monta($("campo"), p.in, tel.bozza, null, true); $("esito").className = "esito ok"; $("esito").textContent = "✓ Risposta inviata. Aspettate gli altri."; $("ok").hidden = $("passo").hidden = true; }; tel.chiuso = chiuso;
      const segna = () => { $("ok").disabled = !L.pronto(p.in, tel.bozza); }; L.monta($("campo"), p.in, undefined, x => { tel.bozza = x; segna(); }); segna();
      $("campo").addEventListener("invio", () => $("ok").disabled || $("ok").click()); $("ok").onclick = () => invia(tel.bozza); $("passo").onclick = () => invia(null);
      if (v.resta !== null) clock = setInterval(() => { const r = Math.max(0, Math.ceil((tel.fine - Date.now()) / 1000)), t = $("tempo"); if (t) { t.textContent = tempo(r); t.classList.toggle("no", r <= 10); } if (!r) { clearInterval(clock); invia(L.pronto(p.in, tel.bozza) ? tel.bozza : null); } }, 250);
      window.scrollTo(0, 0);
    }
    $("aiuti").innerHTML = suggeriti(v.aiuti); if (v.fatta && !tel.inviata) { tel.inviata = true; tel.chiuso(); }
  }

  if (HGStanza.invito.length === 4) HGStanza.entra({ gioco: "logica", pagina: "logic-games.html", codice: HGStanza.invito, el, disegna: telefono });
  else { const s = document.createElement("script"); s.src = "logica-prove.js"; s.onload = setup; s.onerror = () => { el.innerHTML = '<h1>Le prove non si caricano</h1><p class="sotto">Controllate la connessione e ricaricate la pagina.</p>'; }; document.body.append(s); }
})();
