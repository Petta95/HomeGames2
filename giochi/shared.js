/* Pulsante schermo intero, uguale in tutti i giochi (si nasconde se il browser non lo supporta, es. Safari su iPhone). */
(function(){
  try { localStorage.removeItem("hg2:homeGamesTvZoom"); } catch(e){}   // vecchio ingrandimento, tolto

  var css = document.createElement("style");
  css.textContent =
    ".hg-tools{ position:fixed; left:64px; bottom:calc(18px + env(safe-area-inset-bottom, 0px)); z-index:99998; display:flex; gap:6px; font-family:'Rubik',sans-serif; }" +
    ".hg-tools button{ height:32px; min-width:32px; padding:0 10px; border-radius:999px; cursor:pointer;" +
    "  font:700 0.75rem 'Rubik',sans-serif; color:var(--inchiostro); background:var(--bianco);" +
    "  border:1px solid var(--linea); backdrop-filter:blur(10px); -webkit-backdrop-filter:blur(10px);" +
    "  opacity:0.85; transition:opacity .2s ease, border-color .2s ease; }" +
    ".hg-tools:hover button, .hg-tools button:focus-visible{ opacity:1; }" +
    ".hg-tools button:hover{ border-color:var(--accento); color:var(--accento); }" +
    ".hg-tools button.on{ opacity:1; color:var(--su-accento); background:var(--accento); border-color:var(--accento); }" +
    ".hg-tools .hg-fs{ font-size:1rem; padding:0 8px; }" +
    "@media (max-width:560px){ .hg-tools{ left:58px; bottom:calc(14px + env(safe-area-inset-bottom, 0px)); } }";
  document.head.appendChild(css);

  function fsElement(){ return document.fullscreenElement || document.webkitFullscreenElement; }
  function canFs(){
    var el = document.documentElement;
    return !!(el.requestFullscreen || el.webkitRequestFullscreen);
  }
  function toggleFs(){
    if (fsElement()){
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else {
      var el = document.documentElement;
      var p = (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
      if (p && p.catch) p.catch(function(){});
    }
  }

  function build(){
    if (!canFs()) return;
    var box = document.createElement("div");
    box.className = "hg-tools";
    box.innerHTML = '<button type="button" class="hg-fs">⛶</button>';
    document.body.appendChild(box);
    var fs = box.firstChild;
    function sync(){
      fs.classList.toggle("on", !!fsElement());
      fs.title = fsElement() ? "Esci da schermo intero" : "Schermo intero";
      fs.setAttribute("aria-label", fs.title);
    }
    fs.addEventListener("click", function(){ toggleFs(); fs.blur(); });
    document.addEventListener("fullscreenchange", sync);
    document.addEventListener("webkitfullscreenchange", sync);
    sync();
  }
  if (document.body) build(); else document.addEventListener("DOMContentLoaded", build);
})();
