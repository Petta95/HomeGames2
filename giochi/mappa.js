/* Mappa muta toccabile: zoom con due dita, rotella o pulsanti; un tocco mette la puntina.
   new HGMappa(contenitore, serie, {tocco(x, y)}) - coordinate: vedi mappa-forme.js */
(() => {
  const NS = "http://www.w3.org/2000/svg", RAD = Math.PI / 180;
  const y = lat => -125 * Math.log(Math.tan(Math.PI / 4 + .4 * lat * RAD)) / RAD, x = lon => lon * 100;
  const lat = v => (Math.atan(Math.exp(-v * RAD / 125)) - Math.PI / 4) / .4 / RAD;
  const km = (a, b) => { const p = lat(a[1]) * RAD, q = lat(b[1]) * RAD, h = Math.sin((q - p) / 2) ** 2 + Math.cos(p) * Math.cos(q) * Math.sin((a[0] - b[0]) / 100 * RAD / 2) ** 2; return 12742 * Math.asin(Math.min(1, Math.sqrt(h))); };
  // punti lungo il confine, con qualche punto intermedio sui lati lunghi
  function bordo(d){ const o = []; let px = 0, py = 0; for (const m of d.matchAll(/([Ml])(-?\d+)[ ]?(-?\d+)/g)) { const l = m[1] === "l", nx = l ? px + +m[2] : +m[2], ny = l ? py + +m[3] : +m[3]; if (l) { const n = Math.min(12, Math.ceil(Math.hypot(nx - px, ny - py) / 25)); for (let i = 1; i < n; i++) o.push([px + (nx - px) * i / n, py + (ny - py) * i / n]); } o.push([nx, ny]); px = nx; py = ny; } return o; }
  class HGMappa {
    constructor(box, serie, op = {}){
      this.op = op; this.box = box; const [o, s, e, n] = serie.box; this.casa = { x: x(o), y: y(n), w: x(e) - x(o), h: y(s) - y(n) };
      box.classList.add("mappa"); box.innerHTML = '<svg role="img" aria-label="Mappa muta: tocca per mettere la puntina"><g class="terre"></g><g class="segni"></g></svg><div class="mappa-zoom"><button type="button" data-z="0.6" aria-label="Ingrandisci">+</button><button type="button" data-z="1.7" aria-label="Riduci">−</button></div>';
      this.svg = box.querySelector("svg"); this.terre = box.querySelector(".terre"); this.segni = box.querySelector(".segni"); this.forme = {};
      for (const [nome, d] of MAPPA_FORME[serie.m]) { const p = document.createElementNS(NS, "path"); p.setAttribute("d", d); this.terre.append(p); if (!this.forme[nome]) this.forme[nome] = { p, d }; }
      this.lista = []; this.intera(); this.gesti();
      box.querySelector(".mappa-zoom").onclick = ev => { const z = +ev.target.dataset.z; if (z) this.zoom(z, this.v.x + this.v.w / 2, this.v.y + this.v.h / 2); };
      if (window.ResizeObserver) { this.ro = new ResizeObserver(() => { if (!box.isConnected) return this.ro.disconnect(); this.intera(); }); this.ro.observe(box); }
    }
    // adatta il riquadro alla forma del contenitore, senza tagliare la zona di gioco
    intera(){ const r = (this.svg.clientWidth || 4) / (this.svg.clientHeight || 3), c = this.casa; let w = c.w, h = c.h; if (w / h < r) w = h * r; else h = w / r; this.max = w; this.metti({ x: c.x + (c.w - w) / 2, y: c.y + (c.h - h) / 2, w, h }); }
    metti(v){ this.v = v; this.svg.setAttribute("viewBox", [v.x, v.y, v.w, v.h].join(" ")); this.disegna(); }
    zoom(k, cx, cy){ const v = this.v, w = Math.min(this.max, Math.max(this.max / 14, v.w * k)); k = w / v.w; const n = { x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k, w, h: v.h * k }; this.metti(this.dentro(n)); }
    dentro(v){ const c = this.casa, mx = c.x + c.w / 2, my = c.y + c.h / 2, H = this.max * v.h / v.w, lim = (p, l, m, T) => l >= T ? m - l / 2 : Math.min(m + T / 2 - l, Math.max(m - T / 2, p)); return { ...v, x: lim(v.x, v.w, mx, this.max), y: lim(v.y, v.h, my, H) }; }
    punto(ev){ const r = this.svg.getBoundingClientRect(); return [this.v.x + (ev.clientX - r.left) / r.width * this.v.w, this.v.y + (ev.clientY - r.top) / r.height * this.v.h]; }
    gesti(){
      const s = this.svg, dita = new Map(); let mosso = false, dist = 0;
      s.addEventListener("pointerdown", e => { dita.set(e.pointerId, [e.clientX, e.clientY, e.clientX, e.clientY]); try { s.setPointerCapture(e.pointerId); } catch(x){} if (dita.size === 1) mosso = false; else { mosso = true; dist = 0; } });
      s.addEventListener("pointermove", e => {
        const d = dita.get(e.pointerId); if (!d) return; const dx = e.clientX - d[0], dy = e.clientY - d[1];
        if (dita.size === 1) { if (!mosso && Math.hypot(e.clientX - d[2], e.clientY - d[3]) < 9) return; mosso = true; const k = this.v.w / s.clientWidth; this.metti(this.dentro({ ...this.v, x: this.v.x - dx * k, y: this.v.y - dy * k })); }
        d[0] = e.clientX; d[1] = e.clientY;
        if (dita.size === 2) { const [a, b] = [...dita.values()], n = Math.hypot(a[0] - b[0], a[1] - b[1]); if (dist && n) { const c = this.punto({ clientX: (a[0] + b[0]) / 2, clientY: (a[1] + b[1]) / 2 }); this.zoom(dist / n, c[0], c[1]); } dist = n; }
      });
      const su = e => { const c = dita.has(e.pointerId); dita.delete(e.pointerId); dist = 0; if (c && !mosso && !dita.size && e.type === "pointerup" && this.op.tocco) this.op.tocco(...this.punto(e).map(Math.round)); };
      s.addEventListener("pointerup", su); s.addEventListener("pointercancel", su);
      s.addEventListener("wheel", e => { e.preventDefault(); this.zoom(e.deltaY > 0 ? 1.25 : .8, ...this.punto(e)); }, { passive: false });
    }
    // segni: [{x, y, colore, testo, stella}]
    mostra(l){ this.lista = l; this.disegna(); }
    disegna(){
      const k = this.v.w / (this.svg.clientWidth || 800); this.segni.replaceChildren(...(this.lista || []).map(m => {
        const g = document.createElementNS(NS, "g"); g.setAttribute("transform", "translate(" + m.x + " " + m.y + ") scale(" + k + ")");
        const p = document.createElementNS(NS, "path"); p.setAttribute("d", m.stella ? "M0-13l3.8 8.3l9 1l-6.7 6.1l1.8 8.9l-7.9-4.5l-7.9 4.5l1.8-8.9l-6.7-6.1l9-1z" : "M0 0c-3-8-10-11-10-19a10 10 0 0 1 20 0c0 8-7 11-10 19z"); p.setAttribute("fill", m.colore); p.setAttribute("stroke", "#fff"); p.setAttribute("stroke-width", "2"); g.append(p);
        if (m.testo) { const t = document.createElementNS(NS, "text"); t.setAttribute("y", m.stella ? 27 : -33); t.setAttribute("text-anchor", "middle"); t.textContent = m.testo; g.append(t); }
        return g; }));
    }
    accendi(nome){ Object.values(this.forme).forEach(f => f.p.classList.remove("giusta")); if (nome && this.forme[nome]) this.forme[nome].p.classList.add("giusta"); }
    // distanza in km dal bersaglio: 0 se il punto è dentro l'area
    distanza(obiettivo, px, py){
      if (Array.isArray(obiettivo)) return km([px, py], [x(obiettivo[2]), y(obiettivo[1])]);
      const f = this.forme[obiettivo], q = this.svg.createSVGPoint(); q.x = px; q.y = py; if (f.p.isPointInFill(q)) return 0;
      return Math.min(...(f.b = f.b || bordo(f.d)).map(b => km([px, py], b)));
    }
  }
  HGMappa.x = x; HGMappa.y = y; window.HGMappa = HGMappa;
})();
