/* Squadre della serata: nomi, colori, punti match e punti gioco, letti da tutti i giochi.
   Nei giochi va caricato nell'<head>, prima dello script del gioco: così le squadre esistono già quando le cerca.
   La chiave ha il prefisso hg2: per non toccare i dati del vecchio HomeGames. */
(function(){
  const KEY = "hg2:homeGamesTeams", COLORI = ["#c9410c", "#0f6e74", "#7b2d5b", "#8a6100", "#2f5da8", "#5a3a2a"];
  const nuova = i => ({ name: `Squadra ${i + 1}`, color: COLORI[i % COLORI.length], score: 0, gamePoints: 0 });
  // tiene tutto quello che trova (nomi, colori, punti) e aggiunge solo le squadre che mancano per arrivare a due
  function leggi(){
    let d = null;
    try { d = JSON.parse(localStorage.getItem(KEY)); } catch(e){}
    if (!d || !Array.isArray(d.teams)) d = { count: 2, teams: [] };
    d.teams = d.teams.map((t, i) => t && typeof t === "object" ? { ...nuova(i), ...t } : nuova(i));
    while (d.teams.length < 2) d.teams.push(nuova(d.teams.length));
    d.count = Math.min(Math.max(Math.floor(Number(d.count)) || d.teams.length, 2), d.teams.length);
    return d;
  }
  function scrivi(d){ try { localStorage.setItem(KEY, JSON.stringify(d)); } catch(e){} }
  function azzeraMatch(){ const d = leggi(); d.teams.forEach(t => t.score = 0); scrivi(d); }
  const attive = () => { const d = leggi(); return d.teams.slice(0, d.count).map(t => ({ name: t.name, color: t.color })); };
  // aggiunge n punti match alla squadra i e aggiorna il tabellone (che suona da solo)
  function punti(i, n){ const d = leggi(); if (!d.teams[i]) return; d.teams[i].score = (Number(d.teams[i].score) || 0) + n; scrivi(d); if (window.renderGlobalScoreWidget) renderGlobalScoreWidget(); }
  window.HGSquadre = { leggi, scrivi, nuova, azzeraMatch, attive, punti, MAX: 6 };
  // alla prima visita salva le due squadre. Il telefono entrato con un codice (?r=) usa quelle dello schermo grande
  if (!new URLSearchParams(location.search).get("r")) scrivi(leggi());
})();
