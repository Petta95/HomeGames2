/* Tabellone delle squadre: punti match, punti gioco e fine partita. */
(function(){
  var KEY = "hg2:homeGamesTeams";
  var MENU_URL = "../index.html";
  var helpOpen = false;
  var ridotto = (sessionStorage.getItem("hg2:puntiRidotti") || (innerWidth < 700 ? "1" : "0")) === "1";
  function load(){
    try {
      var raw = localStorage.getItem(KEY);
      if (raw){
        var d = JSON.parse(raw);
        if (d && Array.isArray(d.teams) && d.teams.length >= 2) return d;
      }
    } catch(e) {}
    return null;
  }
  function save(d){ localStorage.setItem(KEY, JSON.stringify(d)); }
  function esc(s){
    var div = document.createElement("div");
    div.textContent = s == null ? "" : s;
    return div.innerHTML;
  }
  function isHub(){
    var el = document.getElementById("globalScoreWidget");
    return !!(el && el.hasAttribute("data-gsw-hub"));
  }
  var flashIndex = -1, visti = null;
  /* "pling" quando una squadra sale; un effetto più importante (giusta, fanfara) lo copre */
  function suonaPunto(teams, zitto){
    var ora = teams.map(function(t){ return [Number(t.score) || 0, Number(t.gamePoints) || 0]; });
    if (!zitto && visti && window.HGSuoni && ora.some(function(p, i){ return visti[i] && (p[0] > visti[i][0] || p[1] > visti[i][1]); })) HGSuoni.punto();
    visti = ora;
  }
  window.renderGlobalScoreWidget = function(zitto){
    var el = document.getElementById("globalScoreWidget");
    if (!el) return;
    var data = load();
    if (!data){ el.innerHTML = ""; return; }
    var hub = isHub();
    var n = data.count || data.teams.length;
    suonaPunto(data.teams.slice(0, n), zitto === true);
    var head = '<div class="gsw-head">' +
      '<span class="gsw-h-name"><button type="button" class="gsw-info" id="gswInfoBtn" title="Cosa sono questi punti?">?</button><button type="button" class="gsw-riduci">Riduci</button></span>' +
      (hub ? '' : '<span class="gsw-col gsw-col-m" title="Punti della partita in corso: si azzerano tornando al menu">⚡ Punti match<small>questa partita</small></span>') +
      '<span class="gsw-col gsw-col-g" title="Partite vinte nella serata: +1 a chi vince un gioco">🏆 Punti gioco<small>partite vinte</small></span>' +
    '</div>';
    var rows = data.teams.slice(0, n).map(function(t, i){
      return '<div class="gsw-team">' +
        '<span class="gsw-dot" style="background:' + esc(t.color || "#c9410c") + '"></span>' +
        '<span class="gsw-name">' + esc(t.name) + '</span>' +
        (hub ? '' :
        '<span class="gsw-cell gsw-match" title="⚡ Punti match di questa partita">' +
          '<button type="button" class="gsw-btn" data-gsw-i="' + i + '" data-gsw-d="-1" aria-label="Togli un punto match">−</button>' +
          '<span class="gsw-score">' + (t.score || 0) + '</span>' +
          '<button type="button" class="gsw-btn" data-gsw-i="' + i + '" data-gsw-d="1" aria-label="Aggiungi un punto match">+</button>' +
        '</span>') +
        '<span class="gsw-cell gsw-game' + (i === flashIndex ? ' gsw-flash' : '') + '" title="🏆 Punti gioco: partite vinte nella serata">' +
          '<button type="button" class="gsw-btn" data-gsw-i="' + i + '" data-gsw-g="-1" aria-label="Togli un punto gioco">−</button>' +
          '<span class="gsw-score">' + (t.gamePoints || 0) + '</span>' +
          '<button type="button" class="gsw-btn" data-gsw-i="' + i + '" data-gsw-g="1" aria-label="Aggiungi un punto gioco">+</button>' +
        '</span>' +
      '</div>';
    }).join("");
    var help = !helpOpen ? '' : '<div class="gsw-help">' +
      '<p><b class="m">⚡ Punti match</b>: i punti della partita che state giocando adesso. Ripartono da 0 ogni volta che tornate al menu dei giochi.</p>' +
      '<p><b class="g">🏆 Punti gioco</b>: quante partite ha vinto ogni squadra stasera. Restano tra un gioco e l\'altro: è la classifica della serata.</p>' +
      '<p>A fine gioco premete <b>🏁 Termina Partita</b>: chi ha più punti match prende +1 punto gioco.</p>' +
    '</div>';
    var foot = hub ? '' : '<div class="gsw-foot"><button type="button" class="gsw-reset" id="gswResetBtn" title="Rimette a 0 i punti match (i punti gioco restano)">↺ azzera match</button></div>';
    var html = '<div class="gsw-panel">' + head + rows + foot + help + '</div>';
    if (!hub) html = '<button type="button" class="gsw-end" id="gswEndBtn">🏁 Termina Partita</button>' + html;
    if (ridotto && !hub) html = '<button type="button" class="gsw-riduci gsw-pillola">Punti: ' + data.teams.slice(0, n).map(function(t){ return Number(t.score) || 0; }).join(' · ') + '</button>';
    el.innerHTML = html;
    flashIndex = -1;
  };
  document.addEventListener("click", function(e){
    if (e.target.closest && e.target.closest(".gsw-riduci")){ ridotto = !ridotto; sessionStorage.setItem("hg2:puntiRidotti", ridotto ? "1" : "0"); window.renderGlobalScoreWidget(); return; }
    var btn = e.target.closest ? e.target.closest(".gsw-btn") : null;
    if (btn){
      var data = load();
      if (!data) return;
      var i = Number(btn.getAttribute("data-gsw-i"));
      if (!data.teams[i]) return;
      if (btn.hasAttribute("data-gsw-g")){
        var g = Number(btn.getAttribute("data-gsw-g"));
        data.teams[i].gamePoints = Math.max(0, (data.teams[i].gamePoints || 0) + g);
        if (g > 0) flashIndex = i;
      } else {
        var d = Number(btn.getAttribute("data-gsw-d"));
        data.teams[i].score = Math.max(0, (data.teams[i].score || 0) + d);
      }
      save(data);
      window.renderGlobalScoreWidget();
      window.dispatchEvent(new CustomEvent("globalScoreChanged"));
      return;
    }
    if (e.target && e.target.id === "gswInfoBtn"){ helpOpen = !helpOpen; window.renderGlobalScoreWidget(); return; }
    if (e.target && e.target.id === "gswEndBtn"){ terminaPartita(); return; }
    if (e.target && e.target.id === "gswEndStay"){ document.getElementById("gswEndOverlay").classList.remove("show"); return; }
    if (e.target && e.target.id === "gswResetBtn"){
      var data2 = load();
      if (!data2) return;
      if (!confirm("Azzerare i ⚡ punti match di tutte le squadre? (i 🏆 punti gioco restano)")) return;
      data2.teams.forEach(function(t){ t.score = 0; });
      save(data2);
      window.renderGlobalScoreWidget();
      window.dispatchEvent(new CustomEvent("globalScoreChanged"));
    }
  });
  /* 🏁 Termina Partita: +1 punto gioco a chi ha più punti match (a tutti i primi se pari) */
  function terminaPartita(){
    var data = load();
    if (!data) return;
    var n = data.count || data.teams.length;
    var teams = data.teams.slice(0, n);
    var top = Math.max.apply(null, teams.map(function(t){ return t.score || 0; }));
    if (top <= 0){ flashEndBtn("Nessun punto match ancora"); return; }
    var winners = [];
    teams.forEach(function(t, i){
      if ((t.score || 0) === top){ t.gamePoints = (t.gamePoints || 0) + 1; winners.push(i); flashIndex = i; }
    });
    save(data);
    window.renderGlobalScoreWidget();
    showEndOverlay(teams, winners, top);
    if (window.HGSuoni) HGSuoni.fanfara(winners.map(function(i){ return teams[i].color; }));
    window.dispatchEvent(new CustomEvent("gameTerminated", { detail: { winners: winners } }));
  }
  window.terminaPartita = terminaPartita;
  function flashEndBtn(msg){
    var b = document.getElementById("gswEndBtn");
    if (!b) return;
    b.textContent = msg;
    setTimeout(function(){ var b2 = document.getElementById("gswEndBtn"); if (b2) b2.textContent = "🏁 Termina Partita"; }, 1800);
  }
  function showEndOverlay(teams, winners, top){
    var ov = document.getElementById("gswEndOverlay");
    if (!ov){
      ov = document.createElement("div");
      ov.id = "gswEndOverlay"; ov.className = "gsw-end-overlay";
      document.body.appendChild(ov);
    }
    var names = winners.map(function(i){ return esc(teams[i].name); });
    var order = teams.map(function(t, i){ return i; }).sort(function(a, b){ return (teams[b].score || 0) - (teams[a].score || 0); });
    ov.innerHTML = '<div class="gsw-end-card">' +
      '<div class="gsw-end-trophy">🏆</div>' +
      '<div class="gsw-end-title">' + (names.length > 1 ? names.join(" e ") + " vincono a pari merito!" : names[0] + " vince la partita!") + '</div>' +
      '<div class="gsw-end-sub">+1 punto gioco 🏆 · con ' + top + ' punti match ⚡</div>' +
      '<div class="gsw-end-list">' + order.map(function(i){
        var t = teams[i];
        return '<div class="gsw-end-row' + (winners.indexOf(i) >= 0 ? ' win' : '') + '">' +
          '<span><span class="gsw-dot" style="display:inline-block;margin-right:8px;background:' + esc(t.color || "#c9410c") + '"></span>' + esc(t.name) + '</span>' +
          '<span><span class="m">⚡ ' + (t.score || 0) + ' match</span><span class="g">🏆 ' + (t.gamePoints || 0) + ' gioco</span></span></div>';
      }).join("") + '</div>' +
      '<div class="gsw-end-note">Tornando al menu i ⚡ punti match ripartono da 0, i 🏆 punti gioco restano.</div>' +
      '<div class="gsw-end-actions">' +
        '<a href="' + MENU_URL + '">← Torna al Menu</a>' +
        '<button type="button" id="gswEndStay">Resta qui</button>' +
      '</div></div>';
    ov.classList.add("show");
  }
  /* nel menu (fuori dai giochi) i punti match ripartono da zero; i punti gioco restano */
  function resetMatchIfHub(){
    if (!isHub()) return;
    var data = load();
    if (!data) return;
    var changed = false;
    data.teams.forEach(function(t){ if (t.score){ t.score = 0; changed = true; } });
    if (changed) save(data);
  }
  resetMatchIfHub();
  window.addEventListener("pageshow", function(e){ if (e.persisted){ resetMatchIfHub(); window.renderGlobalScoreWidget(true); } });
  window.addEventListener("storage", function(e){ if (e.key === KEY) window.renderGlobalScoreWidget(true); });
  window.renderGlobalScoreWidget();
})();
