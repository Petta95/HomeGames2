/* Stanza con i telefoni per i giochi a squadre, sopra trivial-net.js.
   Host: HGStanza.apri({gioco, pagina, el, inizia, vista(player), ricevi(player, msg), cambia(), chiudi})
   Telefono: HGStanza.entra({gioco, pagina, codice, el, disegna(v, manda)}) */
(() => {
  const esc = HG.esc, squadre = () => { const d = HGSquadre.leggi(); return d.teams.slice(0, d.count).map(t => ({ name: t.name, color: t.color })); };
  const rete = o => TrivialNet.configure({ prefix: "homegames2-" + o.gioco + "-v1-", play: o.pagina });
  const pronti = () => TrivialNet.players().filter(p => p.team !== null && p.online);
  function apri(o){
    rete(o); let codice = "", avviso = "Preparo la stanza…", qr = "", partita = false;
    const lobby = () => {
      if (partita) return;
      const pl = TrivialNet.players();
      o.el.innerHTML = '<h1>Entrate con i telefoni</h1>' + (codice ? '<div class="qr">' + qr + '</div><p class="sotto">Inquadrate il codice, oppure aprite questo gioco e scrivete:</p><p class="codice">' + codice + '</p>' : '') +
        '<p class="esito" role="status">' + esc(avviso) + '</p><div class="cp-squadre">' + squadre().map((t, i) => '<div style="border-color:' + esc(t.color) + '"><b>' + esc(t.name) + '</b><span>' + (pl.filter(p => p.team === i).map(p => esc(p.name || "Giocatore") + (p.online ? "" : " (scollegato)")).join(", ") || "ancora nessuno") + '</span></div>').join("") + '</div>' +
        '<button type="button" class="hg-btn via" data-via' + (pronti().length ? "" : " disabled") + '>Inizia</button><div><button type="button" class="testuale" data-indietro>Torna indietro</button></div>';
      o.el.querySelector("[data-via]").onclick = () => { partita = true; o.inizia(); TrivialNet.broadcast(); };
      o.el.querySelector("[data-indietro]").onclick = () => { TrivialNet.closeRoom(); o.chiudi(); };
    };
    lobby();
    TrivialNet.openRoom({
      onReady(c){ codice = c; avviso = ""; lobby(); TrivialNet.qrSvg(TrivialNet.joinUrl(c)).then(x => { qr = x; lobby(); }); },
      onError(m){ avviso = m; lobby(); },
      onPlayers(){ lobby(); if (partita) o.cambia && o.cambia(); },
      onMessage(p, m){
        if (m.t === "team") { const n = Number(m.team); if (!(n >= 0 && n < squadre().length)) return; p.team = n; if (typeof m.name === "string" && m.name.trim()) p.name = m.name.trim().slice(0, 18); lobby(); TrivialNet.sendState(p); if (partita) o.cambia && o.cambia(); }
        else if (partita && p.team !== null) o.ricevi(p, m);
      },
      stateFor: p => ({ t: "state", squadre: squadre(), io: p.team, ...(partita && p.team !== null ? o.vista(p) : { fase: "lobby" }) })
    });
  }
  function entra(o){
    HGSuoni.telefono();                    // l'audio esce solo dallo schermo grande
    document.body.classList.add("telefono"); rete(o); let pid = null, nome = ""; try { pid = localStorage.getItem("hg2:stanza-pid"); nome = localStorage.getItem("hg2:stanza-nome") || ""; } catch(e){}
    if (!pid) { pid = Math.random().toString(36).slice(2) + Date.now().toString(36); try { localStorage.setItem("hg2:stanza-pid", pid); } catch(e){} }
    o.el.innerHTML = '<h1>Mi collego…</h1>'; const stato = document.createElement("p"); stato.className = "esito cp-rete"; stato.setAttribute("role", "status"); o.el.before(stato); stato.hidden = true;
    let scelta = "";
    const c = TrivialNet.client({ code: o.codice, pid, name: nome, onStatus(t, k){ stato.textContent = k === "ok" ? "" : t; stato.hidden = !stato.textContent; },
      onState(v){
        if (v.io === null) {
          const firma = JSON.stringify(v.squadre); if (scelta === firma) return; scelta = firma;
          o.el.innerHTML = '<h1>Con chi giochi?</h1><div class="nomi"><input id="mioNome" maxlength="18" placeholder="Il tuo nome" aria-label="Il tuo nome" value="' + esc(nome) + '"></div><div class="opzioni" style="margin-top:18px">' + v.squadre.map((t, i) => '<button type="button" data-t="' + i + '" style="border-color:' + esc(t.color) + '">' + esc(t.name) + '</button>').join("") + '</div>';
          o.el.querySelector(".opzioni").onclick = e => { const b = e.target.closest("[data-t]"); if (!b) return; nome = o.el.querySelector("#mioNome").value.trim() || "Giocatore"; try { localStorage.setItem("hg2:stanza-nome", nome); } catch(x){} c.setName(nome); c.send({ t: "team", team: +b.dataset.t, name: nome }); };
          return;
        }
        scelta = "";
        if (v.fase === "lobby") o.el.innerHTML = '<h1>Ci sei!</h1><p class="sotto">Giochi con <b>' + esc(v.squadre[v.io].name) + '</b>. La partita parte dallo schermo grande.</p>';
        o.disegna(v, m => c.send(m));
      } });
  }
  // modulo "Hai un codice?" da mettere in fondo alla schermata iniziale
  const codiceHtml = '<form class="nomi" id="entra"><input maxlength="4" autocapitalize="characters" autocomplete="off" placeholder="Hai un codice?" aria-label="Codice della partita"><button class="hg-btn bordo">Entra</button></form>';
  const codiceVia = () => { document.getElementById("entra").onsubmit = e => { e.preventDefault(); const k = TrivialNet.cleanCode(e.target.firstChild.value); if (k.length === 4) location.search = "?r=" + k; }; };
  const punti = (i, n) => { const d = HGSquadre.leggi(); if (!d.teams[i]) return; d.teams[i].score = (Number(d.teams[i].score) || 0) + n; HGSquadre.scrivi(d); window.renderGlobalScoreWidget && renderGlobalScoreWidget(); };
  window.HGStanza = { apri, entra, squadre, pronti, codiceHtml, codiceVia, punti, invito: TrivialNet.cleanCode(new URLSearchParams(location.search).get("r")) };
})();
