/* Suoni di tutti i giochi: effetti (generati qui, nessun file) e musica di sottofondo (cartella musica/).
   Si carica nella <head> del gioco. Effetti: accesi di base. Musica: spenta di base, si scarica solo quando si accende.
   L'atmosfera di un gioco è il campo "musica" in js/giochi.js; senza campo il gioco ha solo gli effetti.
     HGSuoni.giusta()            qualcuno ha indovinato
     HGSuoni.sbagliata()         errore
     HGSuoni.tic(secondi)        a ogni giro del timer con i secondi rimasti: suona da sola negli ultimi 5
     HGSuoni.fermaTic()          timer in pausa
     HGSuoni.tempo()             tempo scaduto
     HGSuoni.punto()             punto a una squadra: la chiama già js/punti.js
     HGSuoni.fanfara(colori)     fine partita, con i coriandoli: js/punti.js la chiama a "Termina Partita"
     HGSuoni.coriandoli(colori)  solo i coriandoli
     HGSuoni.clic() via() nota(hz, sec) scivola(da, a) giro(ms)   piccoli suoni di servizio
     HGSuoni.telefono()          pagina aperta come telefono di un giocatore: niente audio
   Se nello stesso istante arrivano più eventi (risposta giusta + punto) suona solo il più importante. */
(() => {
  const base = new URL("..", document.currentScript.src).href;
  const AUTORE = "https://incompetech.com/music/royalty-free/index.html?isrc=";
  const BRANI = {
    suspense: [["Investigations", "investigations", "USUAN1100646"], ["Sneaky Snitch", "sneaky-snitch", "USUAN1100772"], ["Scheming Weasel (slower version)", "scheming-weasel", "USUAN1100084"]],
    allegra: [["Carefree", "carefree", "USUAN1400037"], ["Monkeys Spinning Monkeys", "monkeys-spinning-monkeys", "USUAN1400011"], ["Fluffing a Duck", "fluffing-a-duck", "USUAN1100768"]],
    lounge: [["Bossa Antigua", "bossa-antigua", "USUAN1700069"], ["Lobby Time", "lobby-time", "USUAN1600054"], ["Local Forecast", "local-forecast", "USUAN1300010"]]
  };
  const VOL_EFFETTI = .55, VOL_MUSICA = .26, VOL_SOTTO = .07;
  const K = { effetti: "hg2:suoni-effetti", musica: "hg2:suoni-musica" };
  const leggi = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch(e){ return d; } }, scrivi = (k, v) => { try { localStorage.setItem(k, v); } catch(e){} };
  const acceso = { effetti: leggi(K.effetti, "1") === "1", musica: leggi(K.musica, "0") === "1" };
  let muto = false, lista = null, box = null;

  const css = document.createElement("link"); css.rel = "stylesheet"; css.href = base + "css/suoni.css"; document.head.append(css);

  /* ---------- motore ---------- */
  let ctx = null, uscita = null;
  function motore(){
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
      ctx = new C(); const limite = ctx.createDynamicsCompressor();
      uscita = ctx.createGain(); uscita.gain.value = VOL_EFFETTI; uscita.connect(limite).connect(ctx.destination);
    }
    if (ctx.state !== "running") ctx.resume().catch(() => {});
    return ctx;
  }
  // prima di un tocco il browser blocca l'audio: meglio tacere che suonare in ritardo
  const toccato = () => !navigator.userActivation || navigator.userActivation.hasBeenActive;
  const puo = () => acceso.effetti && !muto && !document.hidden && toccato();
  function voce(f, quando, dur, o = {}){
    const t = ctx.currentTime + quando, osc = ctx.createOscillator(), g = ctx.createGain(), fine = [].concat(o.a || []);
    osc.type = o.tipo || "triangle"; osc.frequency.setValueAtTime(f, t);
    fine.forEach((x, i) => osc.frequency.exponentialRampToValueAtTime(x, t + dur * (i + 1) / fine.length));
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(o.vol || .4, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    let nodo = osc; if (o.filtro) { const l = ctx.createBiquadFilter(); l.type = "lowpass"; l.frequency.value = o.filtro; osc.connect(l); nodo = l; }
    nodo.connect(g).connect(uscita); osc.start(t); osc.stop(t + dur + .02);
  }

  /* ---------- gli effetti: [importanza, durata, suono] ---------- */
  const EFFETTI = {
    punto:     [2, .35, () => { voce(1047, 0, .12, { tipo: "sine", vol: .35 }); voce(1568, .07, .3, { tipo: "sine", vol: .35 }); }],
    sbagliata: [3, .5, () => { voce(210, 0, .42, { tipo: "sawtooth", vol: .5, a: [330, 90], filtro: 900 }); voce(105, 0, .42, { tipo: "sine", vol: .5, a: [165, 45] }); }],
    tempo:     [4, 1.1, () => [[1, .55, 2.4], [2.01, .3, 1.8], [2.74, .24, 1.4], [5.4, .1, .7]].forEach(([k, vol, d]) => voce(98 * k, 0, d, { tipo: "sine", vol }))],
    giusta:    [5, .7, () => { voce(784, 0, .12, { vol: .45 }); [1047, 1319, 1568].forEach(f => voce(f, .13, .55, { vol: .26 })); }],
    fanfara:   [6, 3.6, () => {
      [[523, 0, .16], [523, .18, .16], [523, .36, .16], [659, .54, .42], [523, .98, .2], [659, 1.2, .2], [784, 1.42, .5]].forEach(([f, t, d]) => { voce(f, t, d, { tipo: "sawtooth", vol: .26, filtro: 2400 }); voce(f / 2, t, d, { vol: .25 }); });
      [523, 659, 784, 1047].forEach(f => voce(f, 1.95, 1.65, { tipo: "sawtooth", vol: .16, filtro: 2600 })); voce(131, 1.95, 1.6, { vol: .4 });
    }]
  };
  let attesa = [], orologio = null, ora = { peso: 0, inizio: 0, fine: 0 };
  function chiedi(nome){ if (!puo()) return; attesa.push(nome); orologio = orologio || setTimeout(scegli, 30); }
  function scegli(){
    orologio = null; const l = attesa.sort((a, b) => EFFETTI[b][0] - EFFETTI[a][0]); attesa = []; if (!puo()) return;
    // allo scadere del tempo prima il gong, poi il risultato
    if (l.includes("tempo") && l[0] !== "tempo") { suona("tempo"); return void setTimeout(() => puo() && suona(l[0]), 1100); }
    suona(l[0]);
  }
  function suona(nome){
    const [peso, dur, fa] = EFFETTI[nome], t = performance.now();
    if (t < ora.fine && peso < ora.peso || peso === ora.peso && t < ora.inizio + 250) return;
    if (nome === "fanfara" && ora.peso === peso && t < ora.fine) return;
    fermaTic(); if (!motore()) return;
    ora = { peso, inizio: t, fine: t + dur * 1000 }; abbassa(dur); fa(); registra(nome);
  }
  const libero = () => performance.now() >= ora.fine;
  const piccolo = (nome, fa, dur = .15) => { if (!puo() || !libero() || !motore()) return; abbassa(dur); fa(); registra(nome); };
  const registra = nome => { S.ultimi.push(nome); if (S.ultimi.length > 40) S.ultimi.shift(); };

  let secondo = null, battiti = [];
  function fermaTic(){ battiti.forEach(clearTimeout); battiti = []; }
  function tic(resta){
    const s = Math.ceil(resta); if (s === secondo) return; secondo = s; fermaTic();
    if (s < 1 || s > 5) return;
    const quanti = s > 3 ? 1 : s > 1 ? 2 : 4, batti = () => piccolo("tic", () => voce(s > 3 ? 1250 : 1500, 0, .05, { tipo: "square", vol: .22, filtro: 4000 }), .1);
    batti(); for (let i = 1; i < quanti; i++) battiti.push(setTimeout(batti, i * 1000 / quanti));
  }

  /* ---------- coriandoli ---------- */
  let ultimi = 0;
  function coriandoli(colori){
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || performance.now() - ultimi < 1200 && ultimi) return;
    ultimi = performance.now(); const c = ["var(--accento)", "var(--albicocca)", "var(--pesca)", ...(colori || []).filter(Boolean)], r = Math.random, d = document.createElement("div");
    d.className = "hg-coriandoli"; d.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 120; i++) { const p = document.createElement("i"); p.style.cssText = `left:${r() * 100}%;width:${6 + r() * 7}px;height:${9 + r() * 9}px;animation-duration:${2 + r() * 1.8}s;animation-delay:${r() * .6}s;--dx:${(r() - .5) * 240}px;--giri:${r() * 1080 - 540}deg`; p.style.backgroundColor = c[Math.floor(r() * c.length)]; d.append(p); }
    document.body.append(d); setTimeout(() => d.remove(), 4600);
  }

  /* ---------- sottofondo ---------- */
  let audio = null, volume = null, brano = 0, errori = 0, rialza = null;
  const vuole = () => acceso.musica && !muto && !!lista && !document.hidden;
  function prepara(){
    audio = new Audio(); audio.preload = "auto"; brano = (Number(leggi("hg2:suoni-brano", "-1")) + 1) || 0;
    audio.addEventListener("ended", () => { errori = 0; cambia(); });
    audio.addEventListener("error", () => { if (++errori < lista.length) cambia(); else { acceso.musica = false; mostra(); } });   // brani non raggiungibili
    // su iPhone il volume dell'elemento non si può cambiare: si regola nel motore (aprendo i file dal disco non è permesso)
    if (location.protocol !== "file:" && motore()) { volume = ctx.createGain(); volume.gain.value = VOL_MUSICA; ctx.createMediaElementSource(audio).connect(volume).connect(ctx.destination); }
    else audio.volume = VOL_MUSICA;
    carica();
  }
  function carica(){ brano %= lista.length; scrivi("hg2:suoni-brano", String(brano)); audio.src = base + "musica/" + lista[brano][1] + ".mp3"; mostra(); }
  function cambia(){ brano++; carica(); parte(); }
  function parte(){
    if (!vuole() || !toccato()) return;
    if (!audio) prepara(); motore();
    if (audio.paused) audio.play().then(() => { if (!vuole()) audio.pause(); }).catch(() => {});      // se è bloccata riprova al prossimo tocco
  }
  function livello(v, sec){ if (volume) { volume.gain.cancelScheduledValues(0); volume.gain.setTargetAtTime(v, ctx.currentTime, sec); } else if (audio) audio.volume = v; }
  function abbassa(dur){ if (!audio || audio.paused) return; livello(VOL_SOTTO, .04); clearTimeout(rialza); rialza = setTimeout(() => livello(VOL_MUSICA, .35), dur * 1000 + 250); }
  const aggiorna = () => { vuole() ? parte() : audio && audio.pause(); };
  document.addEventListener("visibilitychange", aggiorna);
  addEventListener("pagehide", () => audio && audio.pause()); addEventListener("pageshow", e => { if (e.persisted) { rileggi(); aggiorna(); } });
  // il primo tocco sblocca l'audio; "capture" perché header e giochi possono fermare l'evento
  ["click", "keydown", "touchend"].forEach(t => addEventListener(t, () => { if (muto) return; if (ctx && ctx.state !== "running") ctx.resume().catch(() => {}); if (vuole() && (!audio || audio.paused)) parte(); }, true));

  /* ---------- comandi ---------- */
  const ICONE = { effetti: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15 9.2a4 4 0 0 1 0 5.6M17.6 6.8a7.4 7.4 0 0 1 0 10.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>', musica: '<path d="M9 5.6 19 3.5v11.8a2.9 2.6 0 1 1-2-2.5V7.4l-6 1.3v8.6a2.9 2.6 0 1 1-2-2.5z"/>' };
  const NOMI = { effetti: ["Effetti", "Effetti sonori"], musica: ["Musica", "Musica di sottofondo"] };
  const rileggi = () => { acceso.effetti = leggi(K.effetti, "1") === "1"; acceso.musica = leggi(K.musica, "0") === "1"; mostra(); };
  addEventListener("storage", e => { if (e.key === K.effetti || e.key === K.musica) { rileggi(); aggiorna(); } });
  function mostra(){
    if (box) box.querySelectorAll("button").forEach(b => { const k = b.dataset.audio, si = acceso[k]; b.setAttribute("aria-pressed", String(si));
      b.title = NOMI[k][1] + (k === "musica" ? si ? ": accesa" + (audio ? " (" + lista[brano][0] + ")" : "") : ": spenta" : si ? ": accesi" : ": spenti"); });
  }
  function commuta(k){
    acceso[k] = !acceso[k]; scrivi(K[k], acceso[k] ? "1" : "0"); mostra();
    if (k === "musica") { errori = 0; aggiorna(); } else if (acceso.effetti) chiedi("punto"); else fermaTic();
  }
  // "Titolo" Kevin MacLeod: la dicitura chiesta da incompetech.com, più il link e le modifiche come vuole la CC BY 4.0
  function crediti(brani = Object.values(BRANI).flat()){
    return `<div class="hg-crediti"><b>Musica di sottofondo</b><ul>${brani.map(b => `<li><a href="${AUTORE + b[2]}" target="_blank" rel="noopener">"${b[0]}"</a> Kevin MacLeod (incompetech.com)</li>`).join("")}</ul><p>Licensed under Creative Commons: By Attribution 4.0 License<br><a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener license">creativecommons.org/licenses/by/4.0</a><br>Brani modificati: compressi, in mono e con il volume livellato.</p></div>`;
  }
  document.addEventListener("DOMContentLoaded", () => {
    if (muto) return;
    const g = (window.GIOCHI || []).find(x => x.id === document.body.dataset.gioco); lista = g && BRANI[g.musica] || null;
    const dove = document.querySelector("[data-suoni]") || document.querySelector(".hg-azioni") || document.querySelector(".navbar"); if (!dove) return;
    box = document.createElement("span"); box.className = "hg hg-suoni";
    box.innerHTML = ["effetti", ...(lista ? ["musica"] : [])].map(k => `<button type="button" data-audio="${k}" aria-label="${NOMI[k][1]}"><svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">${ICONE[k]}<path class="barra" d="M4 3.5 20.5 20"/></svg><span>${NOMI[k][0]}</span></button>`).join("");
    box.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; commuta(b.dataset.audio); if (e.detail) b.blur(); });      // la barra spaziatrice torna al gioco
    dove.append(box); mostra();
    const regole = document.querySelector(".hg-regole"); if (lista && regole) regole.insertAdjacentHTML("beforeend", crediti(lista));
  });

  const S = window.HGSuoni = {
    ultimi: [],                                  // ultimi suoni usciti, per i controlli
    giusta: () => chiedi("giusta"), sbagliata: () => chiedi("sbagliata"), punto: () => chiedi("punto"), tempo: () => { secondo = 0; chiedi("tempo"); },
    fanfara: colori => { chiedi("fanfara"); coriandoli(colori); }, coriandoli, tic, fermaTic, crediti,
    clic: () => piccolo("clic", () => voce(720, 0, .06, { tipo: "sine", vol: .3 }), .08),
    via: () => piccolo("via", () => voce(988, 0, .22, { vol: .4 }), .2),
    nota: (hz, sec = .15) => piccolo("nota", () => voce(hz, 0, Math.max(.05, sec), { vol: .4 }), sec),
    scivola: (da, a) => piccolo("scivola", () => voce(da, 0, .3, { a, vol: .45 }), .3),
    giro: ms => { for (let i = 0; i < 34; i++) setTimeout(S.clic, ms * (1 - Math.pow(1 - i / 34, 1 / 3.2))); },
    telefono: () => { muto = true; fermaTic(); if (audio) audio.pause(); if (box) { box.remove(); box = null; } },
    stato: () => ({ ...acceso, muto, brani: lista && lista.map(b => b[0]), brano: audio ? lista[brano][0] : null, suona: !!audio && !audio.paused, volume: volume ? volume.gain.value : audio ? audio.volume : null })
  };
})();
