/* Crea la caccia al tesoro. Resta salvata sul dispositivo e ogni testo si può modificare.
   I giocatori la aprono dal link in caccia-gioca.html. */
(() => {
  const $ = i => document.getElementById(i), esc = HG.esc, KEY = "hg2:caccia", TIPI = HGSfide.TIPI;
  const SCELTE = {
    chi: [["bambini", "Bambini 6–10"], ["ragazzi", "Ragazzi 11–17"], ["family", "Family"], ["adulti", "Adulti"]],
    durata: [[5, "30 minuti"], [8, "1 ora"], [12, "2 ore"]],
    dove: [["casa", "Casa"], ["giardino", "Giardino"], ["parco", "Parco"], ["citta", "Città"]],
    squadre: [[1, "Tutti insieme"], [2, "2 squadre"], [3, "3 squadre"], [4, "4 squadre"]],
    modo: [["telefono", "Con il telefono"], ["carta", "Solo carta"]]
  };
  let s = { chi: "bambini", durata: 8, dove: "casa", squadre: 1, apertura: "", modo: "telefono", tema: "", tappe: [], inizio: "", fine: "" };
  try { const v = JSON.parse(localStorage.getItem(KEY)); if (v && CACCIA.TEMI[v.chi] && CACCIA.LUOGHI[v.dove] && Array.isArray(v.tappe)) { s = { ...s, ...v }; if (s.tappe.length && !s.tappe[0].tipo) { s.tappe = []; s.tema = ""; } } } catch(e){}
  const salva = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch(e){} };
  const mescola = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const seme = () => Math.floor(Math.random() * 1e6), n = () => s.tappe.length - 1;
  const riga = l => ({ posto: l[0], indizio: l[1] });
  const tipiUsabili = () => Object.keys(TIPI).filter(t => s.modo === "telefono" || !TIPI[t].soloTelefono);
  const sfida = t => ({ tipo: t.tipo, seme: t.seme, chi: s.chi, prova: t.prova, domanda: t.domanda, risposta: t.risposta });
  const manca = t => t.tipo === "domanda" && (!t.domanda.trim() || !HGSfide.semplice(t.risposta)) || t.tipo === "prova" && !t.prova.trim();

  // tipi estratti a caso: niente domanda da scrivere, quelli difficili non ai piccoli, il quiz di Natale solo a tema
  const casuali = () => tipiUsabili().filter(t => t !== "domanda" && !(TIPI[t].grandi && s.chi === "bambini") && !(TIPI[t].natale && s.tema !== "natale"));
  // ogni squadra fa le stesse tappe partendo da un punto diverso; il tesoro è per tutti l'ultimo
  const giro = j => { const N = n(), o = Math.floor(j * N / s.squadre); return [...Array.from({ length: N }, (_, i) => (i + o) % N), N]; };
  const nuoveAperture = () => mescola(CACCIA.APERTURA).slice(0, 3).map((x, i) => `${i + 1}. ${x}`).join("\n");
  // memory e personaggi per primi, poi tutti gli altri tipi prima di ripetersi
  function mazzo(){ const tutti = casuali(), primi = tutti.filter(t => t === "memory" || t === "personaggio" || t === "natale"); let l = [...mescola(primi), ...mescola(tutti.filter(t => !primi.includes(t)))]; l = mescola(l.slice(0, s.durata)); while (l.length < s.durata) { const altri = mescola(tutti); if (altri[0] === l[l.length - 1]) altri.push(altri.shift()); l.push(...altri); } return l.slice(0, s.durata); }
  function crea(tema){
    s.tema = tema; const t = CACCIA.TEMI[s.chi].find(x => x.id === tema), prove = mescola(CACCIA.PROVE[s.chi]), tipi = mazzo();
    const codici = mescola(Array.from({ length: 90 }, (_, i) => String(i + 10)));
    s.apertura = nuoveAperture(); s.inizio = t.inizio; s.fine = t.fine;
    // l'ultima voce è il nascondiglio del tesoro: niente sfida
    s.tappe = mescola(CACCIA.LUOGHI[s.dove]).slice(0, s.durata + 1).map((l, i) => ({ ...riga(l), tipo: tipi[i] || "prova", seme: seme(), codice: codici[i], prova: prove[i % prove.length], domanda: "", risposta: "" }));
    salva(); disegna(); $("caccia").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  const campo = (i, k, nome, righe = 2) => `<label>${nome}<textarea rows="${righe}" data-i="${i}" data-k="${k}">${esc(s.tappe[i][k])}</textarea></label>`;
  function boxSfida(x, i){
    const c = HGSfide.carta(sfida(x));
    return `<label>Sfida da superare<select data-i="${i}" data-tipo>${tipiUsabili().map(t => `<option value="${t}"${t === x.tipo ? " selected" : ""}>${TIPI[t].scelta || TIPI[t].nome}</option>`).join("")}</select></label>` +
      (x.tipo === "prova" ? campo(i, "prova", "Che cosa devono fare") : x.tipo === "domanda" ? campo(i, "domanda", "La domanda") + campo(i, "risposta", "La risposta", 1) : c ? `<p class="sol">Soluzione: ${esc(c.soluzione)}</p>` : "") +
      `<div class="azioni"><button type="button" class="cambia" data-vedi="${i}">Provala</button>${x.tipo !== "domanda" ? `<button type="button" class="cambia" data-altra="${i}">Cambia sfida</button>` : ""}<button type="button" class="cambia" data-cambia="${i}">Cambia posto</button></div>`;
  }
  function disegna(){
    for (const k in SCELTE) $(k).innerHTML = SCELTE[k].map(([v, nome]) => `<button type="button" data-v="${v}" aria-pressed="${s[k] === v}">${nome}</button>`).join("");
    $("modoNota").textContent = s.modo === "telefono" ? "Nascondete i biglietti con un numero: scritto sul telefono, apre la sfida e poi la filastrocca." : "Sfide e filastrocche sono stampate sui biglietti: non serve nessun telefono.";
    $("temi").innerHTML = CACCIA.TEMI[s.chi].map(t => `<article><h3>${esc(t.nome)}</h3><p>${esc(t.testo)}</p><button type="button" class="hg-btn${s.tema === t.id ? "" : " bordo"}" data-tema="${t.id}">${s.tema === t.id ? "Rimescola le tappe" : "Crea questa"}</button></article>`).join("");
    const c = $("caccia"); c.hidden = !s.tappe.length; if (c.hidden) return;
    $("titolo").textContent = CACCIA.TEMI[s.chi].find(x => x.id === s.tema).nome;
    $("riassunto").textContent = `${n()} tappe e un tesoro. Tocca un testo per cambiarlo: si salva da solo.`;
    $("inizio").value = s.inizio; $("fine").value = s.fine; $("gioca").hidden = $("copia").hidden = s.modo !== "telefono" || s.squadre > 1;
    $("boxApertura").hidden = $("boxSquadre").hidden = s.squadre === 1; $("apertura").value = s.apertura;
    $("linkSquadre").innerHTML = s.modo === "telefono" && s.squadre > 1 ? CACCIA.SQUADRE.slice(0, s.squadre).map(([nome, c], j) => `<button type="button" data-squadra="${j}" style="border-color:${c}">Copia il link dei ${nome}</button>`).join("") : "";
    $("tappe").innerHTML = s.tappe.map((x, i) => `<li><div class="num">${i < n() ? i + 1 : "★"}</div><div class="corpo"><h3>${i < n() ? "Tappa " + (i + 1) : "Il tesoro"}</h3>${campo(i, "indizio", "Filastrocca per arrivarci", 4)}${campo(i, "posto", "Dove nascondere " + (i < n() ? "il biglietto" : "il tesoro"), 1)}${s.modo === "telefono" ? `<p class="sol">Numero sul biglietto: ${x.codice}</p>` : ""}${i < n() ? boxSfida(x, i) : `<div class="azioni"><button type="button" class="cambia" data-cambia="${i}">Cambia posto</button></div>`}</div></li>`).join("");
    stampa();
  }
  function stampa(){
    const N = n(), tel = s.modo === "telefono", Q = s.squadre, rima = t => esc(t).replace(/\n/g, "<br>"), sq = CACCIA.SQUADRE;
    const regole = `<h3>Regole da dire prima di partire</h3><ul>${CACCIA.REGOLE.map(r => `<li>${r}</li>`).join("")}</ul>`;
    const quanti = !tel && Q > 1 ? ` In ogni posto va un biglietto per squadra.` : "";
    const dove = `<ol>${s.tappe.map((x, i) => { const c = i < N && HGSfide.carta(sfida(x)); return `<li>${tel ? `Biglietto numero <b>${x.codice}</b>` : i < N ? (Q > 1 ? `Posto ${i + 1}` : `Biglietto «Tappa ${i + 1}»`) : "Biglietto «Tesoro!»"}${i < N ? "" : " e premio"}: <b>${esc(x.posto)}</b>${c && c.soluzione ? `<br><small>Soluzione: ${esc(c.soluzione)}</small>` : ""}</li>`; }).join("")}</ol>`;
    const ordine = Q > 1 ? `<h3>Ordine delle squadre</h3><ul>${sq.slice(0, Q).map(([nome], j) => `<li>${nome}: posti ${giro(j).slice(0, N).map(i => i + 1).join(", ")}, poi il tesoro</li>`).join("")}</ul><h3>Prove iniziali</h3><p>${rima(s.apertura)}</p>` : "";
    const regia = `<section class="regia"><h2>Per chi organizza: non far leggere!</h2><p>${tel ? "Mandate il link ai giocatori e nascondete i biglietti qui sotto." : "Leggete ad alta voce il biglietto «Si parte!» e nascondete gli altri qui sotto."}${quanti}</p>${dove}${ordine}${regole}</section>`;
    const uno = (titolo, corpo, j) => `<section class="biglietto"${Q > 1 && !tel ? ` style="border-color:${sq[j][1]}"` : ""}><h3>${Q > 1 && !tel ? sq[j][0] + " · " : ""}${titolo}</h3>${corpo}</section>`;
    const big = tel ? s.tappe.map((x, i) => uno(i < N ? (Q > 1 ? "Caccia al tesoro" : "Tappa " + (i + 1)) : "Tesoro!", `<p>Scrivete questo numero sul telefono e lasciate qui il biglietto:</p><p class="numero">${x.codice}</p>`, 0))
      : Array.from({ length: Q }, (_, j) => { const g = giro(j); return [
          uno("Si parte!", `<p>${esc(s.inizio)}</p><p class="ind">${rima(s.tappe[g[0]].indizio)}</p>`, j),
          ...g.slice(0, N).map((k, i) => { const x = s.tappe[k]; return uno("Tappa " + (i + 1), `<p><b>${TIPI[x.tipo].nome}.</b> ${TIPI[x.tipo].dai}</p>${HGSfide.carta(sfida(x))?.html || ""}<p class="ind"><small>Sfida superata? Ecco dove andare:</small>${rima(s.tappe[g[i + 1]].indizio)}</p>`, j); })]; }).flat().concat(uno("Tesoro!", `<p>${esc(s.fine)}</p>`, 0).replace(Q > 1 ? sq[0][0] + " · " : "\u0000", ""));
    $("biglietti").innerHTML = regia + big.join("");
  }
  async function link(j = 0){
    const N = n(), z = await HGSfide.impacca({ v: 1, chi: s.chi, nome: $("titolo").textContent + (s.squadre > 1 ? " · " + CACCIA.SQUADRE[j][0] : ""), inizio: s.inizio, fine: s.fine, t: giro(j).map((k, i) => { const x = s.tappe[k]; return [x.indizio, x.codice, ...(i < N ? [x.tipo, x.seme, x.tipo === "prova" ? x.prova : "", x.tipo === "domanda" ? [x.domanda, x.risposta] : 0] : [])]; }) });
    return new URL("caccia-gioca.html", location.href).href + "#" + z;
  }
  async function copia(j, chi){ if (incompleta()) return; const l = await link(j); try { await navigator.clipboard.writeText(l); $("esito").textContent = `Link copiato: mandatelo ${chi}.`; } catch(e) { prompt("Copiate questo link:", l); } }
  const incompleta = () => { const i = s.tappe.slice(0, n()).findIndex(manca); if (i < 0) return false; $("esito").textContent = `Completate la sfida della tappa ${i + 1}: manca il testo o la risposta.`; $("tappe").children[i].scrollIntoView({ block: "center" }); return true; };

  for (const k in SCELTE) $(k).onclick = e => {
    const v = e.target.dataset.v; if (!v || String(s[k]) === v) return;
    if (k === "squadre") s.squadre = +v;
    else if (k === "modo") { s.modo = v; const ok = casuali(); s.tappe.forEach(t => { if (TIPI[t.tipo].soloTelefono && v === "carta") t.tipo = ok[Math.floor(Math.random() * ok.length)]; }); }
    else { if (s.tappe.length && !confirm("Cambiando questa scelta la caccia creata si perde. Continuare?")) return; s[k] = k === "durata" ? +v : v; s.tema = ""; s.tappe = []; }
    salva(); disegna();
  };
  $("temi").onclick = e => { const t = e.target.dataset.tema; if (t && (!s.tappe.length || confirm("Creare tappe nuove? Le modifiche fatte si perdono."))) crea(t); };
  $("caccia").addEventListener("input", e => { const d = e.target.dataset; if (d.k) s.tappe[d.i][d.k] = e.target.value; else if (["inizio", "fine", "apertura"].includes(e.target.id)) s[e.target.id] = e.target.value; else return; salva(); stampa(); });
  $("tappe").addEventListener("change", e => { const d = e.target.dataset; if (d.tipo === undefined) return; s.tappe[d.i].tipo = e.target.value; salva(); disegna(); });
  $("tappe").onclick = e => {
    const d = e.target.dataset;
    if (d.cambia !== undefined) { const usati = s.tappe.map(t => t.posto), l = CACCIA.LUOGHI[s.dove].filter(x => !usati.includes(x[0])); if (l.length) Object.assign(s.tappe[d.cambia], riga(l[Math.floor(Math.random() * l.length)])); }
    else if (d.altra !== undefined) { const x = s.tappe[d.altra]; x.seme = seme(); if (x.tipo === "prova") { const l = CACCIA.PROVE[s.chi].filter(p => p !== x.prova); x.prova = l[Math.floor(Math.random() * l.length)]; } }
    else if (d.vedi !== undefined) { const x = s.tappe[d.vedi], f = $("anteprima"); if (manca(x)) return incompleta(); HGSfide.monta(f.querySelector("div"), sfida(x), () => f.close()); return f.showModal(); }
    else return;
    salva(); disegna();
  };
  $("anteprima").querySelector(".chiudi").onclick = () => $("anteprima").close();
  $("stampa").onclick = async () => { if (incompleta()) return; await Promise.all([...$("biglietti").querySelectorAll("img")].map(i => i.decode().catch(() => {}))); print(); };
  $("gioca").onclick = async () => { if (!incompleta()) location.href = await link(); };
  $("copia").onclick = () => copia(0, "al telefono di chi gioca");
  $("linkSquadre").onclick = e => { const j = e.target.dataset.squadra; if (j !== undefined) copia(+j, "ai " + CACCIA.SQUADRE[j][0]); };
  $("altreProve").onclick = () => { s.apertura = nuoveAperture(); salva(); disegna(); };
  disegna();
})();
