/* Trova sulla mappa: vince il punto la squadra che tocca più vicino. Serie in mappa-dati.js, mappa in mappa.js. */
(() => {
  const el = document.getElementById("gioco"), conta = document.getElementById("conta"), esc = HG.esc, $ = i => document.getElementById(i), SEC = 40;
  const mescola = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const squadre = HGStanza.squadre, nome = o => Array.isArray(o) ? o[0] : o, kmT = d => d === 0 ? "dentro!" : d < 10 ? d.toFixed(1).replace(".", ",") + " km" : Math.round(d).toLocaleString("it-IT") + " km";
  let scelta = { modo: "telefoni", n: 10, serie: 0 }, S = null, mappa = null, orologio = null, pin = null;
  const serie = () => MAPPA_SERIE[scelta.serie], ferma = () => { clearInterval(orologio); orologio = null; HGSuoni.fermaTic(); };

  function setup(){
    ferma(); S = null; conta.hidden = true; const gruppi = [...new Set(MAPPA_SERIE.map(s => s.g))];
    el.innerHTML = '<h1>Dove si trova?</h1><p class="sotto">Appare un nome, la mappa è muta. Toccate il punto: vince chi va più vicino.</p><h2>Come giocate?</h2><div class="scelte" data-k="modo"><button type="button" data-v="telefoni">Con i telefoni</button><button type="button" data-v="turno">Uno schermo, a turno</button></div>' +
      gruppi.map(g => "<h2>" + g + '</h2><div class="scelte" data-k="serie">' + MAPPA_SERIE.map((s, i) => s.g === g ? '<button type="button" data-v="' + i + '">' + esc(s.n) + "</button>" : "").join("") + "</div>").join("") +
      '<h2>Quanti luoghi?</h2><div class="scelte" data-k="n">' + [5, 10, 15].map(n => '<button type="button" data-v="' + n + '">' + n + "</button>").join("") + '</div><button type="button" class="hg-btn via" id="via">Inizia</button>' + HGStanza.codiceHtml + '<p class="sotto" style="margin:28px auto 0;font-size:14px">Confini: Natural Earth. Regioni: ISTAT, via <a href="https://github.com/openpolis/geojson-italy">openpolis</a> (CC BY 4.0).</p>';
    const segna = () => el.querySelectorAll(".scelte").forEach(g => g.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(scelta[g.dataset.k]) === b.dataset.v)));
    el.querySelectorAll(".scelte").forEach(g => g.onclick = e => { const v = e.target.dataset.v; if (!v) return; scelta[g.dataset.k] = g.dataset.k === "modo" ? v : +v; segna(); }); segna(); HGStanza.codiceVia();
    $("via").onclick = () => scelta.modo === "telefoni" ? HGStanza.apri({ gioco: "mappa", pagina: "trova-sulla-mappa.html", el, inizia: parti, vista, ricevi, cambia: tutti, chiudi: setup }) : parti();
  }
  function parti(){
    const s = serie(); S = { mazzo: mescola(s.aree || s.punti).slice(0, scelta.n), i: -1, punti: squadre().map(() => 0) };
    el.innerHTML = '<div class="dt-testa"><h1 id="dove"></h1><b id="tempo" role="timer"></b></div><p class="esito" id="chi" role="status"></p><div id="mappa"></div><div id="sotto"></div>';
    mappa = new HGMappa($("mappa"), s, { tocco: (x, y) => { if (scelta.modo !== "turno" || S.fase !== "domanda") return; pin = [x, y]; mappa.mostra([{ x, y, colore: squadre()[S.tocca].color }]); $("ok").disabled = false; } });
    prossimo();
  }
  function prossimo(){
    S.i++; if (S.i >= S.mazzo.length) return finito();
    S.fase = "domanda"; S.risp = {}; S.tocca = S.i % squadre().length; S.fatti = 0; S.fine = Date.now() + SEC * 1000; pin = null;
    conta.hidden = false; conta.textContent = (S.i + 1) + " di " + S.mazzo.length; $("dove").textContent = nome(S.mazzo[S.i]); mappa.accendi(null); mappa.mostra([]); mappa.intera();
    ferma();
    if (scelta.modo === "telefoni") { orologio = setInterval(() => { const r = Math.max(0, Math.ceil((S.fine - Date.now()) / 1000)); $("tempo").textContent = r + " s"; HGSuoni.tic(r); if (!r) { ferma(); HGSuoni.tempo(); S.fase = "raccolta"; TrivialNet.broadcast(); setTimeout(() => S && S.fase === "raccolta" && esito(), 900); } }, 250); $("sotto").innerHTML = '<div class="riga"><button type="button" class="testuale" id="salta">Mostra subito la risposta</button></div>'; $("salta").onclick = esito; TrivialNet.broadcast(); tutti(); }
    else turno();
  }
  function turno(){
    const t = squadre()[S.tocca]; pin = null; mappa.mostra([]); mappa.intera(); $("chi").textContent = "Tocca a " + t.name + (S.fatti ? ". Gli altri non dicano niente!" : "");
    $("sotto").innerHTML = '<div class="riga"><button type="button" class="hg-btn via" id="ok" disabled>Conferma la puntina</button></div>';
    $("ok").onclick = () => { S.risp["t" + S.tocca] = { team: S.tocca, nome: t.name, x: pin[0], y: pin[1], ok: true }; HGSuoni.clic(); S.fatti++; S.tocca = (S.tocca + 1) % squadre().length; S.fatti === squadre().length ? esito() : turno(); };
  }
  /* ---- telefoni ---- */
  function ricevi(p, m){ if (m.t !== "pin" || m.i !== S.i || !["domanda", "raccolta"].includes(S.fase) || !Number.isFinite(m.x) || !Number.isFinite(m.y)) return; const r = S.risp[p.pid]; if (r && r.ok) return; S.risp[p.pid] = { team: p.team, nome: p.name, x: m.x, y: m.y, ok: !!m.ok }; if (m.ok) { TrivialNet.sendState(p); tutti(); } }
  function tutti(){ if (!S || S.fase !== "domanda" || scelta.modo !== "telefoni") return; const p = HGStanza.pronti(), n = p.filter(x => S.risp[x.pid] && S.risp[x.pid].ok).length; $("chi").textContent = n + (n === 1 ? " risposta su " : " risposte su ") + p.length; if (p.length && n === p.length) esito(); }
  function vista(p){ const v = { fase: S.fase, serie: scelta.serie, i: S.i, n: S.mazzo.length, resta: Math.max(0, Math.ceil((S.fine - Date.now()) / 1000)), dove: S.i < S.mazzo.length ? nome(S.mazzo[S.i]) : "", ok: !!(S.risp[p.pid] && S.risp[p.pid].ok), punti: S.punti }; if (S.fase === "esito") { v.ord = S.ord.map(o => [o.team, o.nome, o.km, o.x, o.y]); v.obiettivo = S.mazzo[S.i]; v.vinc = S.vinc; } return v; }

  function segni(ob, ord, q){ const l = ord.map(o => ({ x: o.x, y: o.y, colore: q[o.team].color, testo: o.nome })); if (Array.isArray(ob)) l.push({ x: HGMappa.x(ob[2]), y: HGMappa.y(ob[1]), colore: "#2e7d32", stella: true }); return l; }
  function esito(){
    if (!S || S.fase === "esito" || S.fase === "fine") return; ferma(); S.fase = "esito"; const ob = S.mazzo[S.i], q = squadre(), migliori = {};
    // per ogni squadra conta il tocco più vicino
    Object.values(S.risp).forEach(r => { const km = mappa.distanza(ob, r.x, r.y); if (!migliori[r.team] || km < migliori[r.team].km) migliori[r.team] = { ...r, km }; });
    S.ord = Object.values(migliori).sort((a, b) => a.km - b.km); S.vinc = S.ord.filter(o => o.km === S.ord[0].km).map(o => o.team); S.vinc.forEach(t => { S.punti[t]++; HGStanza.punti(t, 1); }); S.vinc.length ? HGSuoni.giusta() : HGSuoni.sbagliata();
    $("tempo").textContent = ""; $("chi").textContent = S.vinc.length ? "Punto a " + S.vinc.map(t => q[t].name).join(" e ") : "Nessuna risposta"; mappa.intera(); mappa.accendi(Array.isArray(ob) ? null : ob); mappa.mostra(segni(ob, S.ord, q));
    $("sotto").innerHTML = '<div class="cp-squadre">' + S.ord.map(o => '<div style="border-color:' + esc(q[o.team].color) + '"><b>' + esc(q[o.team].name) + "</b><span>" + kmT(o.km) + "</span></div>").join("") + '</div><button type="button" class="hg-btn via" id="avanti">' + (S.i + 1 < S.mazzo.length ? "Prossimo luogo" : "Vedi la classifica") + "</button>";
    $("avanti").onclick = prossimo; if (scelta.modo === "telefoni") TrivialNet.broadcast();
  }
  function finito(){
    S.fase = "fine"; conta.textContent = "Fine"; const q = squadre().map((t, i) => ({ n: t.name, p: S.punti[i] })).sort((a, b) => b.p - a.p); HGSuoni.fanfara(); if (scelta.modo === "telefoni") TrivialNet.broadcast();
    el.innerHTML = "<h1>" + (q[0].p === q[1].p ? "Pareggio!" : "Vincono " + esc(q[0].n)) + '</h1><p class="sotto">' + esc(serie().n) + '</p><ul class="lista">' + q.map(x => "<li><span>" + esc(x.n) + "</span><b>" + x.p + (x.p === 1 ? " punto" : " punti") + '</b></li>').join("") + '</ul><h2>Ancora?</h2><div class="scelte" id="ancora">' + MAPPA_SERIE.map((s, i) => '<button type="button" data-v="' + i + '">' + esc(s.n) + "</button>").join("") + '</div><button type="button" class="testuale" id="menu" style="margin-top:16px">Torna all\'inizio</button>';
    $("ancora").onclick = e => { if (e.target.dataset.v) { scelta.serie = +e.target.dataset.v; parti(); } }; $("menu").onclick = () => { if (scelta.modo === "telefoni") TrivialNet.closeRoom(); setup(); };
  }

  /* ---- telefono ---- */
  let T = { serie: -1, i: -1, ok: false }, tm = null, tpin = null, fineTel = 0, clock = null, manda = null;
  function telefono(v, m){
    manda = m; const q = v.squadre;
    if (v.fase === "lobby" || v.fase === "fine") { clearInterval(clock); T = { serie: -1, i: -1 }; tm = null; conta.hidden = true; if (v.fase === "fine") el.innerHTML = "<h1>" + (v.punti[v.io] === Math.max(...v.punti) ? "Bravi!" : "Partita finita") + '</h1><ul class="lista">' + q.map((t, i) => "<li><span>" + esc(t.name) + "</span><b>" + v.punti[i] + "</b></li>").join("") + "</ul>"; return; }
    conta.hidden = false; conta.textContent = (v.i + 1) + " di " + v.n; fineTel = Date.now() + v.resta * 1000;
    if (T.serie !== v.serie || !tm) {
      T = { serie: v.serie, i: -1 }; el.innerHTML = '<div class="dt-testa"><h1 id="dove"></h1><b id="tempo" role="timer"></b></div><div id="mappa"></div><button type="button" class="hg-btn via" id="ok">Conferma</button><p class="esito" id="chi" role="status"></p>';
      tm = new HGMappa($("mappa"), MAPPA_SERIE[v.serie], { tocco: (x, y) => { if (T.ok || T.fase !== "domanda") return; tpin = [x, y]; tm.mostra([{ x, y, colore: T.colore }]); $("ok").disabled = false; manda({ t: "pin", i: T.i, x, y }); } });
      $("ok").onclick = () => { if (tpin && manda({ t: "pin", i: T.i, x: tpin[0], y: tpin[1], ok: true })) { T.ok = true; $("ok").disabled = true; } };
      clearInterval(clock); clock = setInterval(() => { const t = $("tempo"); if (t) t.textContent = T.fase === "domanda" ? Math.max(0, Math.ceil((fineTel - Date.now()) / 1000)) + " s" : ""; }, 250);
    }
    if (T.i !== v.i) { T.i = v.i; tpin = null; tm.accendi(null); tm.mostra([]); tm.intera(); $("ok").disabled = true; }
    T.fase = v.fase; T.ok = v.ok; T.colore = q[v.io].color; $("dove").textContent = v.dove; $("ok").hidden = v.fase === "esito" || v.ok; $("chi").className = "esito";
    if (v.fase === "esito") { const mia = v.ord.find(o => o[0] === v.io), si = v.vinc.includes(v.io); tm.intera(); tm.accendi(Array.isArray(v.obiettivo) ? null : v.obiettivo); tm.mostra(segni(v.obiettivo, v.ord.map(o => ({ team: o[0], nome: o[1], x: o[3], y: o[4] })), q)); $("chi").textContent = (si ? "✓ Punto vostro! " : "✗ ") + (mia ? "La vostra puntina: " + kmT(mia[2]) : "Nessuna puntina"); $("chi").className = "esito " + (si ? "ok" : "no"); }
    else $("chi").textContent = v.ok ? "Risposta inviata, aspettiamo gli altri…" : "Tocca la mappa, poi conferma";
  }
  if (HGStanza.invito.length === 4) HGStanza.entra({ gioco: "mappa", pagina: "trova-sulla-mappa.html", codice: HGStanza.invito, el, disegna: telefono }); else setup();
})();
