/* Squadre della serata: nomi, colori, punti match e punti gioco, letti da tutti i giochi.
   La chiave ha il prefisso hg2: per non toccare i dati del vecchio HomeGames. */
(function(){
  const KEY = "hg2:homeGamesTeams", COLORI = ["#c9410c", "#0f6e74", "#7b2d5b", "#8a6100", "#2f5da8", "#5a3a2a"];
  const nuova = i => ({ name: `Squadra ${i + 1}`, color: COLORI[i % COLORI.length], score: 0, gamePoints: 0 });
  function leggi(){
    try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && Array.isArray(d.teams) && d.teams.length >= 2) return { ...d, count: d.count || d.teams.length }; } catch(e){}
    const d = { count: 2, teams: [nuova(0), nuova(1)] }; scrivi(d); return d;
  }
  function scrivi(d){ try { localStorage.setItem(KEY, JSON.stringify(d)); } catch(e){} }
  function azzeraMatch(){ const d = leggi(); d.teams.forEach(t => t.score = 0); scrivi(d); }
  window.HGSquadre = { leggi, scrivi, nuova, azzeraMatch, MAX: 6 };
  leggi();                                    // alla prima visita crea le due squadre
})();
