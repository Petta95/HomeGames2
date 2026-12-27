/* Domande, consigli ed errori mandati dai giocatori.
   Ogni proposta è salvata subito sul dispositivo; se in config.js c'è
   PROPOSTE_URL viene mandata anche al Foglio Google (e ritentata se manca rete). */
(function(){
  const KEY = "hg2:proposte";
  function leggi(){ try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch(e){ return []; } }
  function scrivi(l){ try { localStorage.setItem(KEY, JSON.stringify(l)); return true; } catch(e){ return false; } }
  function segna(id){ scrivi(leggi().map(p => p.id === id ? { ...p, inviata: true } : p)); }
  async function manda(p){
    const url = (window.HG_CONFIG || {}).PROPOSTE_URL;
    if (!url) return "locale";
    try {
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(p) });
      const j = await r.json();
      if (!j.ok) throw new Error(j.errore || "rifiutata");
      segna(p.id); dispatchEvent(new CustomEvent("hg-proposta")); return "inviata";
    } catch(e){ return "in attesa"; }
  }
  async function aggiungi({ gioco, tipo, testo, nome }){
    const p = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), quando: new Date().toISOString(),
      gioco, tipo, testo: testo.trim().slice(0, 2000), nome: (nome || "").trim().slice(0, 60), inviata: false };
    const salvata = scrivi([...leggi(), p]);
    const esito = await manda(p);
    return !salvata && esito !== "inviata" ? "errore" : esito;
  }
  async function riprova(){ for (const p of leggi().filter(p => !p.inviata)) if (await manda(p) !== "inviata") break; }
  window.HGProposte = { leggi, aggiungi, riprova, elimina: id => scrivi(leggi().filter(p => p.id !== id)) };
  if ((window.HG_CONFIG || {}).PROPOSTE_URL) riprova();
})();
