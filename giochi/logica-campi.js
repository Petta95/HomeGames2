/* Logic Games: campi di risposta e figure, uguali su schermo e telefoni.
   LogicaCampi.monta(el, in, valore, cambia, fermo) disegna un campo (fermo = true non si tocca, "sol" mostra anche i risultati); i valori sono semplici stringhe o elenchi, così viaggiano sulla rete.
   LogicaCampi.pronto(in, v) dice se si può confermare; giusta(prova, v) confronta con la soluzione (solo sullo schermo principale). */
(() => {
  const esc = HG.esc, N = n => Array.from({ length: n }, (_, i) => i), COL = "ABCDEFGH";
  const luogo = (i, c) => "riga " + ((i / c | 0) + 1) + ", colonna " + (i % c + 1);
  const pul = (a, i, testo, cl = "", extra = "") => '<button type="button" class="' + cl + '" data-a="' + a + '" data-i="' + i + '" ' + extra + ">" + testo + "</button>";
  const barra = x => '<div class="lg-comandi">' + x + "</div>";
  // bordi spessi tra zone (o gabbie) diverse
  const bordi = (z, i, c, r) => { const x = i % c, y = i / c | 0; return (y && z[i - c] !== z[i] ? " bs" : "") + (x && z[i - 1] !== z[i] ? " bl" : ""); };

  /* ---- fiammiferi: cifre a sette segmenti ---- */
  const SEG = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcdfg" };
  const aBit = eq => [...eq].map(c => c === "=" ? "" : c === "+" ? "11" : c === "-" ? "10" : [..."abcdefg"].map(s => SEG[c].includes(s) ? 1 : 0).join("")).join("");
  const daBit = (eq, b) => { let k = 0; return [...eq].map(c => { if (c === "=") return "="; const n = "+-".includes(c) ? 2 : 7, x = b.slice(k, k + n); k += n; if (n === 2) return x === "11" ? "+" : x === "10" ? "-" : "?"; const d = N(10).find(d => aBit(String(d)) === x); return d === undefined ? "?" : d; }).join(""); };
  const spostati = (eq, v) => { const p = aBit(eq); return [...v].filter((c, i) => c === "1" && p[i] === "0").length; };
  const vera = s => { const m = s.match(/^(\d+)([+-])(\d+)=(\d+)$/); return !!m && (m[2] === "+" ? +m[1] + +m[3] : m[1] - m[3]) === +m[4] && ![m[1], m[3], m[4]].some(x => x.length > 1 && x[0] === "0"); };

  /* ---- regole dei campi da manovrare ---- */
  const accese = (c, v) => { const s = [...c.acc].map(Number); v.forEach(i => { const y = i / c.n | 0, x = i % c.n; [[0, 0], ...(c.forma === "+" ? [[0, 1], [1, 0], [0, -1], [-1, 0]] : [[1, 1], [1, -1], [-1, 1], [-1, -1]])].forEach(([a, b]) => { const Y = y + a, X = x + b; if (Y >= 0 && X >= 0 && Y < c.n && X < c.n) s[Y * c.n + X] ^= 1; }); }); return s; };
  const livelli = (c, v) => { const s = c.ini.slice(); v.forEach(([a, b]) => { if (a < 0) s[b] = c.cap[b]; else if (b < 0) s[a] = 0; else { const k = Math.min(s[a], c.cap[b] - s[b]); s[a] -= k; s[b] += k; } }); return s; };
  const VERSI = { U: [-1, 0, "↑", "Su"], L: [0, -1, "←", "Sinistra"], R: [0, 1, "→", "Destra"], D: [1, 0, "↓", "Giù"] };
  const scivola = (c, p, d) => { let y = p / c.n | 0, x = p % c.n; for (;;) { const Y = y + VERSI[d][0], X = x + VERSI[d][1]; if (Y < 0 || X < 0 || Y >= c.n || X >= c.n || c.mappa[Y * c.n + X] === "#") return y * c.n + x; y = Y; x = X; } };
  const arrivo = (c, v) => [...v].reduce((p, d) => scivola(c, p, d), c.da);
  const PORTE = { AND: (a, b) => a & b, OR: (a, b) => a | b, XOR: (a, b) => a ^ b, NAND: (a, b) => 1 - (a & b), NOR: (a, b) => 1 - (a | b), XNOR: (a, b) => 1 - (a ^ b) };
  const segnali = (c, v) => { const r = [[...v].map(Number)]; c.porte.forEach(l => { const s = r[r.length - 1]; r.push(l.map((g, i) => PORTE[g](s[i], s[i + 1]))); }); return r; };
  const tratti = c => { const I = c.isole, o = []; I.forEach((a, i) => I.forEach((b, j) => { if (j <= i) return; if (a[0] === b[0] && !I.some(z => z[0] === a[0] && z[1] > a[1] && z[1] < b[1])) o.push([i, j]); else if (a[1] === b[1] && !I.some(z => z[1] === a[1] && z[0] > a[0] && z[0] < b[0])) o.push([i, j]); })); return o; };
  const incrocia = (I, e, f) => { const h = z => I[z[0]][0] === I[z[1]][0], [o, v] = h(e) ? [e, f] : [f, e]; if (h(o) === h(v)) return false; const y = I[o[0]][0], x = I[v[0]][1]; return x > I[o[0]][1] && x < I[o[1]][1] && y > I[v[0]][0] && y < I[v[1]][0]; };
  const scacchiera = f => { const p = []; for (const c of f) if (c !== "/") { if (/\d/.test(c)) N(+c).forEach(() => p.push("")); else p.push(c); } return p; };
  const PEZZI = { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" }, NOMI = { k: "re", q: "donna", r: "torre", b: "alfiere", n: "cavallo", p: "pedone" }, casa = i => "abcdefgh"[i & 7] + (8 - (i >> 3));
  const luceDa = (c, v) => { const L = new Set(); [...v].forEach((k, i) => { if (k !== "1") return; L.add(i); [-c.c, -1, 1, c.c].forEach(d => { let j = i; for (;;) { if ((d === -1 && j % c.c === 0) || (d === 1 && j % c.c === c.c - 1)) break; j += d; if (j < 0 || j >= c.r * c.c || c.num[j] !== ".") break; L.add(j); } }); }); return L; };

  /* ---- disegni dentro le matrici ---- */
  function tassello(t){
    const L = { a: "10 10 90 10", b: "90 10 90 90", c: "10 90 90 90", d: "10 10 10 90", e: "10 10 90 90", f: "90 10 10 90", g: "50 10 50 90", h: "10 50 90 50" }; let x = "";
    if (t.s !== undefined) x += [...t.s].map(k => { const p = L[k].split(" "); return '<path d="M' + p[0] + " " + p[1] + "L" + p[2] + " " + p[3] + '" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>'; }).join("");
    if (t.p !== undefined) x += N(9).map(i => '<circle cx="' + (22 + i % 3 * 28) + '" cy="' + (22 + (i / 3 | 0) * 28) + '" r="' + (t.p.includes(i) ? 9 : 2) + '" fill="currentColor"/>').join("");
    if (t.f) {
      const alto = t.n !== undefined, F = { q: '<rect x="22" y="' + (alto ? 8 : 14) + '" width="56" height="56"', c: '<circle cx="50" cy="' + (alto ? 36 : 44) + '" r="30"', t: '<path d="M50 ' + (alto ? 4 : 8) + "L84 " + (alto ? 64 : 72) + "H16z\"" }[t.f[0]], y = alto ? 0 : 0;
      x += '<g transform="translate(0 ' + (alto ? 2 : t.r !== undefined ? 6 : 4) + ')">' + F + ' fill="' + ["none", "url(#lg-righe)", "currentColor"][t.f[1]] + '" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/>';
      if (t.r !== undefined) { const a = t.r * Math.PI / 4, cy = t.f[0] === "t" ? 50 : t.f[0] === "c" ? 44 : 42; x += '<path d="M50 ' + cy + "L" + (50 + 19 * Math.sin(a)).toFixed(1) + " " + (cy - 19 * Math.cos(a)).toFixed(1) + '" stroke="var(--accento)" stroke-width="7" stroke-linecap="round"/><circle cx="50" cy="' + cy + '" r="5" fill="currentColor"/>'; }
      x += "</g>"; void y;
    }
    if (t.n !== undefined) x += N(t.n).map(i => '<circle cx="' + (50 + (i - (t.n - 1) / 2) * 16) + '" cy="86" r="5.5" fill="currentColor"/>').join("");
    return '<svg viewBox="0 0 100 100" class="lg-tass" aria-hidden="true" fill="none"><defs><pattern id="lg-righe" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V9" stroke="currentColor" stroke-width="5"/></pattern></defs>' + x + "</svg>";
  }

  /* ---- figure che accompagnano il testo ---- */
  const FIG = {
    // persone in fila davanti a un muro: p = lettera + cappello (b bianco, n nero, ? ignoto); la prima è al di là del muro
    cappelli: f => {
      const uno = (t, i) => { const k = t[1], x = i ? 122 + (i - 1) * 66 : 40, y = 150 - Math.max(0, i - 1) * 26, v = i ? -1 : 1, buio = k === "n";
        return (i > 1 ? '<path d="M' + (x - 33) + " " + y + "h66V152h-66z" + '" fill="var(--pesca)" stroke="var(--inchiostro)" stroke-width="2"/>' : "") +
          '<path d="M' + (x - 17) + " " + y + "v-22a17 17 0 0 1 34 0v22z" + '" fill="var(--accento)"/><text x="' + x + '" y="' + (y - 9) + '" text-anchor="middle" fill="var(--su-accento)" font-size="19" font-weight="700">' + esc(t[0]) + "</text>" +
          '<circle cx="' + x + '" cy="' + (y - 52) + '" r="14" fill="var(--albicocca)"/><path d="M' + (x + v * 12) + " " + (y - 55) + "l" + v * 8 + ' 5l' + -v * 8 + ' 4z" fill="var(--albicocca)"/><circle cx="' + (x + v * 6) + '" cy="' + (y - 54) + '" r="2.2" fill="var(--inchiostro)"/>' +
          '<path d="M' + (x - 21) + " " + (y - 61) + "h42M" + (x - 13) + " " + (y - 62) + "v-24h26v24z" + '" fill="' + (buio ? "var(--inchiostro)" : "var(--bianco)") + '" stroke="var(--inchiostro)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"' + (k === "?" ? ' stroke-dasharray="4 5"' : "") + "/>" + (k === "?" ? '<text x="' + x + '" y="' + (y - 67) + '" text-anchor="middle" fill="var(--inchiostro)" font-size="18" font-weight="700">?</text>' : ""); };
      const nome = { b: "cappello bianco", n: "cappello nero", "?": "cappello ignoto" };
      return '<svg class="lg-cappelli" viewBox="0 0 300 158" role="img" aria-label="Da sinistra: ' + f.p.map((t, i) => esc(t[0]) + ", " + nome[t[1]] + (i ? "" : ", poi un muro")).join("; ") + '. B, C e D guardano verso il muro, su gradini sempre più alti."><path d="M4 152H296" stroke="var(--inchiostro)" stroke-width="3" stroke-linecap="round"/><path d="M72 22h16v130H72z" fill="var(--testo-2)"/><path d="M72 48h16M72 74h16M72 100h16M72 126h16" stroke="var(--pesca-chiara)" stroke-width="2"/>' + f.p.map(uno).join("") + "</svg>";
    },
    testo: f => '<pre class="lg-scritta">' + esc(f.t) + "</pre>",
    matrice: f => '<div class="lg-matrice" role="img" aria-label="Tabella tre per tre, l\'ultima figura manca">' + f.c.map(t => "<span>" + tassello(t) + "</span>").join("") + "<span><b>?</b></span></div>",
    celle: f => '<div class="lg-griglia lg-mini" style="--n:' + f.n + '">' + [...f.m].map(x => '<span class="lg-c' + (x === "1" ? " pieno" : "") + '"></span>').join("") + "</div>",
    bilance: f => '<div class="lg-bilance">' + f.b.map(([a, s, b]) => { const g = s === "<" ? 7 : s === ">" ? -7 : 0, box = (t, x, y) => [...t].map((c, i) => { const X = x + (i - t.length / 2) * 22; return '<rect x="' + X + '" y="' + (y - 21) + '" width="20" height="20" rx="4" fill="var(--accento)"/><text x="' + (X + 10) + '" y="' + (y - 6) + '" text-anchor="middle" fill="var(--su-accento)" font-size="14" font-weight="700">' + c + "</text>"; }).join(""); const l = 48 - g, r = 48 + g;
      return '<svg viewBox="0 0 200 92" role="img" aria-label="' + a.split("").join(" + ") + (s === "=" ? " pesa come " : s === "<" ? " pesa meno di " : " pesa più di ") + b.split("").join(" + ") + '"><path d="M50 ' + l + "L150 " + r + '" stroke="var(--inchiostro)" stroke-width="5" stroke-linecap="round"/><path d="M100 48L86 86H114z" fill="var(--inchiostro)"/><path d="M14 ' + l + "H86M114 " + r + 'H186" stroke="var(--inchiostro)" stroke-width="4" stroke-linecap="round"/>' + box(a, 50, l - 2) + box(b, 150, r - 2) + "</svg>"; }).join("") + "</div>",
    dado: f => {
      const V = { E: [0, 1], O: [0, -1], S: [1, 0], N: [-1, 0] }, p = [[0, 0]]; [...f.p].forEach(c => { const u = p[p.length - 1]; p.push([u[0] + V[c][0], u[1] + V[c][1]]); }); const ay = Math.min(...p.map(z => z[0])), ax = Math.min(...p.map(z => z[1])), H = Math.max(...p.map(z => z[0])) - ay + 1, W = Math.max(...p.map(z => z[1])) - ax + 1, c = 50, X = z => (z[1] - ax) * c + 25, Y = z => (z[0] - ay) * c + 25;
      const punti = n => ({ 1: [4], 2: [0, 8], 3: [0, 4, 8] })[n], faccia = (t, n) => '<g transform="' + t + '"><rect width="40" height="40" rx="5" fill="#fff" stroke="var(--inchiostro)" stroke-width="2.5"/>' + punti(n).map(i => '<circle cx="' + (10 + i % 3 * 10) + '" cy="' + (10 + (i / 3 | 0) * 10) + '" r="4" fill="var(--accento)"/>').join("") + "</g>";
      return '<div class="lg-dado"><figure><svg viewBox="0 0 90 90" role="img" aria-label="Dado: 1 sopra, 2 davanti, 3 a destra">' + faccia("matrix(.87 .5 -.87 .5 45 3)", 1) + faccia("matrix(.87 .5 0 1 10.200 23)", 2) + faccia("matrix(.87 -.5 0 1 45 43)", 3) + '</svg><figcaption>Il dado alla partenza</figcaption></figure><figure><svg viewBox="-2 -2 ' + (W * c + 4) + " " + (H * c + 4) + '" role="img" aria-label="Percorso: ' + [...f.p].map(d => ({ E: "destra", O: "sinistra", S: "verso di voi", N: "lontano da voi" })[d]).join(", ") + '">' + N(W * H).map(i => '<rect x="' + i % W * c + '" y="' + (i / W | 0) * c + '" width="' + c + '" height="' + c + '" fill="#fff" stroke="var(--linea)" stroke-width="2"/>').join("") +
        '<path d="M' + p.map(z => X(z) + " " + Y(z)).join("L") + '" fill="none" stroke="var(--accento)" stroke-width="4" stroke-linejoin="round"/>' + p.map((z, i) => '<circle cx="' + X(z) + '" cy="' + Y(z) + '" r="13" fill="' + (i ? i === p.length - 1 ? "var(--inchiostro)" : "#fff" : "var(--accento)") + '" stroke="var(--accento)" stroke-width="2"/><text x="' + X(z) + '" y="' + (Y(z) + 5) + '" text-anchor="middle" font-size="14" font-weight="700" fill="' + (i && i < p.length - 1 ? "var(--inchiostro)" : "#fff") + '">' + (i || "P") + "</text>").join("") + "</svg><figcaption>Visto dall'alto: voi siete in basso</figcaption></figure></div>";
    }
  };

  /* ---- campi: vuoto(c), html(c, v, u, fermo), tocca(c, v, u, azione, i) → nuovo valore, pronto(c, v) ---- */
  const opzDi = (c, i) => Array.isArray(c.opz[0]) ? c.opz[i] : c.opz;      // multipla: opzioni comuni, oppure un elenco per ogni voce
  const C = {
    griglia: {
      vuoto: c => c.dati, pronto: (c, v) => !v.includes("."),
      html(c, v, u, fermo){
        const z = c.reg || (c.gabbie ? N(c.n * c.n).map(i => c.gabbie.findIndex(g => g[1].includes(i))) : null), seg = {};
        (c.seg || []).forEach(([a, b]) => { const s = Math.min(a, b), or = Math.abs(a - b) === 1; seg[s] = (seg[s] || "") + '<i class="' + (or ? "sd" : "sg") + '" aria-hidden="true">' + (or ? a < b ? "&lt;" : "&gt;" : a < b ? "∧" : "∨") + "</i>"; });
        return '<div class="lg-griglia' + (c.seg ? " larga" : "") + '" style="--n:' + c.n + '" role="group" aria-label="Griglia">' + [...v].map((x, i) => { const dato = c.dati[i] !== ".", g = c.gabbie && c.gabbie.find(g => g[1][0] === i);
          return '<span class="lg-c' + (z ? bordi(z, i, c.n) : "") + '">' + pul("cella", i, (g ? "<small>" + esc(g[0]) + "</small>" : "") + (x === "." ? "" : x), (dato ? "dato" : "") + (u.sel === i ? " sel" : ""), 'aria-label="' + luogo(i, c.n) + (g ? ", gabbia " + g[0] : "") + ": " + (x === "." ? "vuota" : x) + '"' + (dato || fermo ? " disabled" : "")) + (seg[i] || "") + "</span>"; }).join("") + "</div>" +
          (fermo ? "" : barra(N(c.max - (c.min ?? 1) + 1).map(k => pul("num", k + (c.min ?? 1), k + (c.min ?? 1), "tasto")).join("") + pul("num", ".", "Cancella", "tasto")));
      },
      tocca(c, v, u, a, i){ if (a === "cella") { i = +i; if (c.max === 1) { u.sel = i; return v.slice(0, i) + ({ ".": "0", 0: "1", 1: "." })[v[i]] + v.slice(i + 1); } u.sel = i; return v; } if (u.sel === undefined || c.dati[u.sel] !== ".") return v; return v.slice(0, u.sel) + i + v.slice(u.sel + 1); },
      tasti(c, v, u, k){ if (u.sel === undefined) return; const m = { ArrowUp: -c.n, ArrowDown: c.n, ArrowLeft: -1, ArrowRight: 1 }[k]; if (m) { let s = u.sel + m; while (s >= 0 && s < v.length && c.dati[s] !== ".") s += m; if (s >= 0 && s < v.length) u.sel = s; return v; } if (/^\d$/.test(k) && +k >= (c.min ?? 1) && +k <= c.max) return this.tocca(c, v, u, "num", k); if (k === "Backspace" || k === "Delete") return this.tocca(c, v, u, "num", "."); }
    },
    celle: {
      vuoto: c => "0".repeat(c.r * c.c), pronto: (c, v) => { const n = [...v].filter(x => x === "1").length; return c.tipo === "regine" ? n === c.r : n > 0; },
      html(c, v, u, fermo){
        const luce = c.tipo === "lampade" ? luceDa(c, v) : null, segno = { nono: "", regine: "♛", lampade: "●", mine: "✹" }[c.tipo], nome = { nono: "nera", regine: "regina", lampade: "lampada", mine: "mina" }[c.tipo], n = [...v].filter(x => x === "1").length;
        const corpo = [...v].map((x, i) => { const num = c.num ? c.num[i] : "."; if (num !== ".") return '<span class="lg-c ' + (c.tipo === "mine" ? "nota" : "muro") + '">' + (num === "#" ? "" : num) + "</span>"; return '<span class="lg-c' + (c.reg ? bordi(c.reg, i, c.c) + ("ACEG".includes(c.reg[i]) ? " tinta" : "") : "") + '">' + pul("cella", i, x === "1" ? segno + (segno ? "\uFE0E" : "") : x === "2" ? "×" : "", (x === "1" ? c.tipo === "nono" ? "pieno" : "messo" : x === "2" ? "scarto" : "") + (luce && luce.has(i) ? " luce" : ""), 'aria-label="' + luogo(i, c.c) + ": " + (x === "1" ? nome : x === "2" ? "esclusa" : "vuota") + '"' + (fermo ? " disabled" : "")) + "</span>"; });
        const griglia = '<div class="lg-griglia" style="--n:' + c.c + '">' + corpo.join("") + "</div>";
        return (c.righe ? '<div class="lg-nono" style="--n:' + c.c + '"><div class="su">' + c.colonne.map(k => "<span>" + k.join("<br>") + "</span>").join("") + '</div><div class="lato">' + c.righe.map(k => "<span>" + k.join(" ") + "</span>").join("") + "</div>" + griglia + "</div>" : griglia) + (fermo ? "" : '<p class="lg-nota">Un tocco: ' + nome + ". Due tocchi: × per escludere. " + (c.tipo === "regine" ? "Messe " + n + " di " + c.r + "." : c.tipo === "nono" ? "" : "Messe finora: " + n + ".") + "</p>" + barra(pul("via", 0, "Ricomincia", "testuale")));
      },
      tocca: (c, v, u, a, i) => a === "via" ? C.celle.vuoto(c) : v.slice(0, +i) + (+v[i] + 1) % 3 + v.slice(+i + 1)
    },
    ponti: {
      vuoto: () => [], pronto: (c, v) => v.length > 0,
      html(c, v, u, fermo){
        const k = 50, P = i => [c.isole[i][1] * k + 25, c.isole[i][0] * k + 25], q = {}; v.forEach(s => { const m = s.split(/[-:]/); q[m[0] + "-" + m[1]] = +m[2]; });
        const T = tratti(c), somma = i => T.reduce((t, e) => t + (e.includes(i) ? q[e.join("-")] || 0 : 0), 0);
        return '<svg class="lg-svg" viewBox="0 0 ' + c.n * k + " " + c.n * k + '" role="group" aria-label="Isole">' + T.map(e => { const [x, y] = P(e[0]), [X, Y] = P(e[1]), n = q[e.join("-")] || 0, o = y === Y, off = n === 2 ? [-4, 4] : n ? [0] : [], d = o ? "M" + (x + 20) + " " + y + "H" + (X - 20) : "M" + x + " " + (y + 20) + "V" + (Y - 20);
          return "<g" + (fermo ? "" : ' data-a="ponte" data-i="' + e.join("-") + '" role="button" tabindex="0" aria-label="Da isola ' + c.isole[e[0]][2] + " (" + luogo(c.isole[e[0]][0] * c.n + c.isole[e[0]][1], c.n) + ") a isola " + c.isole[e[1]][2] + " (" + luogo(c.isole[e[1]][0] * c.n + c.isole[e[1]][1], c.n) + "): " + n + ' ponti"') + '><path class="zona" d="' + d + '"/><path class="guida" d="' + d + '"/>' + off.map(z => '<path class="ponte" d="' + d + '" transform="translate(' + (o ? "0 " + z : z + " 0") + ')"/>').join("") + "</g>"; }).join("") +
          c.isole.map((z, i) => { const [x, y] = P(i), s = somma(i); return '<circle cx="' + x + '" cy="' + y + '" r="19" class="isola' + (s === z[2] ? " piena" : s > z[2] ? " troppi" : "") + '"/><text x="' + x + '" y="' + (y + 7) + '" text-anchor="middle" class="' + (s === z[2] ? "su-pieno" : "") + '">' + z[2] + "</text>"; }).join("") + "</svg>" + (fermo ? "" : '<p class="lg-nota" role="status">' + (u.msg || "Toccate il tratto tra due isole: uno, due, nessun ponte. L'isola si scurisce quando il conto torna.") + "</p>" + barra(pul("via", 0, "Ricomincia", "testuale")));
      },
      tocca(c, v, u, a, i){ u.msg = ""; if (a === "via") return []; const q = {}; v.forEach(s => { const m = s.split(":"); q[m[0]] = +m[1]; }); if (!q[i]) { const e = i.split("-").map(Number); if (Object.keys(q).some(f => incrocia(c.isole, e, f.split("-").map(Number)))) { u.msg = "Lì incrocerebbe un altro ponte."; return v; } } const n = ((q[i] || 0) + 1) % 3; if (n) q[i] = n; else delete q[i]; return Object.entries(q).map(([e, n]) => e + ":" + n); }
    },
    luci: {
      vuoto: () => [], pronto: (c, v) => v.length <= c.max && !accese(c, v).some(Boolean),
      html: (c, v, u, fermo) => { const s = accese(c, fermo ? [] : v); return '<div class="lg-griglia lg-luci" style="--n:' + c.n + '">' + s.map((x, i) => '<span class="lg-c">' + pul("tocca", i, fermo && v.includes(i) ? "●" : "", x ? "accesa" : "", 'aria-label="' + luogo(i, c.n) + ": " + (x ? "accesa" : "spenta") + '"' + (fermo ? " disabled" : "")) + "</span>").join("") + "</div>" + '<p class="lg-nota" role="status">' + (fermo ? v.length ? "Toccando le caselle con il pallino si spegne tutto." : "" : "Tocchi " + v.length + " di " + c.max + (v.length > c.max ? ": troppi, tornate indietro." : ".")) + "</p>" + (fermo ? "" : barra(pul("indietro", 0, "Annulla", "testuale") + pul("via", 0, "Ricomincia", "testuale"))); },
      tocca: (c, v, u, a, i) => a === "via" ? [] : a === "indietro" ? v.slice(0, -1) : v.length > 60 ? v : [...v, +i]
    },
    travasi: {
      vuoto: () => [], pronto: (c, v) => v.length <= c.max && livelli(c, v).includes(c.meta),
      html(c, v, u, fermo){
        const s = livelli(c, v), M = Math.max(...c.cap), da = u.da;
        return '<div class="lg-secchi">' + c.cap.map((k, i) => pul("secchio", i, '<span class="vaso" style="height:' + (50 + 110 * k / M) + 'px"><i style="height:' + 100 * s[i] / k + '%"></i></span><b>' + s[i] + "</b><small>su " + k + " litri</small>", da === i ? "sel" : "", 'aria-label="Recipiente da ' + k + " litri, contiene " + s[i] + '"' + (fermo ? " disabled" : ""))).join("") + "</div>" +
          '<p class="lg-nota" role="status">' + (fermo ? "" : (da === undefined ? "Toccate il recipiente da cui versare. " : "Ora toccate dove versare. ") + "Mosse " + v.length + " di " + c.max + (v.length > c.max ? ": troppe, tornate indietro." : ".")) + "</p>" +
          (fermo ? "" : barra((c.rubinetto ? pul("riempi", 0, "Riempi", "tasto", da === undefined ? "disabled" : "") + pul("svuota", 0, "Svuota", "tasto", da === undefined ? "disabled" : "") : "") + pul("indietro", 0, "Annulla", "testuale") + pul("via", 0, "Ricomincia", "testuale")));
      },
      tocca(c, v, u, a, i){ i = +i; const s = livelli(c, v), da = u.da; if (a === "via") { u.da = undefined; return []; } if (a === "indietro") { u.da = undefined; return v.slice(0, -1); } if (v.length > 60) return v; if (a === "secchio") { if (da === undefined) { u.da = i; return v; } u.da = undefined; return da === i || !s[da] || s[i] === c.cap[i] ? v : [...v, [da, i]]; } u.da = undefined; if (a === "riempi") return s[da] === c.cap[da] ? v : [...v, [-1, da]]; if (a === "svuota") return s[da] ? [...v, [da, -1]] : v; return v; }
    },
    ghiaccio: {
      vuoto: () => "", pronto: (c, v) => v.length <= c.max && arrivo(c, v) === c.a,
      html(c, v, u, fermo){
        const p = arrivo(c, v); return '<div class="lg-griglia lg-ghiaccio" style="--n:' + c.n + '" role="img" aria-label="Pedina in ' + luogo(p, c.n) + ", bersaglio in " + luogo(c.a, c.n) + '">' + [...c.mappa].map((x, i) => '<span class="lg-c' + (x === "#" ? " muro" : "") + (i === c.a ? " meta" : "") + '">' + (i === p ? '<i class="pedina"></i>' : "") + "</span>").join("") + "</div>" + '<p class="lg-nota" role="status">' + (fermo ? "" : "Spinte " + v.length + " di " + c.max + (v.length > c.max ? ": troppe, tornate indietro." : ".")) + "</p>" +
          (fermo ? "" : '<div class="lg-frecce">' + Object.entries(VERSI).map(([d, x]) => pul("spingi", d, x[2], "tasto f" + d, 'aria-label="' + x[3] + '"')).join("") + "</div>" + barra(pul("indietro", 0, "Annulla", "testuale") + pul("via", 0, "Ricomincia", "testuale")));
      },
      tocca(c, v, u, a, i){ if (a === "via") return ""; if (a === "indietro") return v.slice(0, -1); const p = arrivo(c, v); return v.length > 80 || scivola(c, p, i) === p ? v : v + i; },
      tasti(c, v, u, k){ const d = { ArrowUp: "U", ArrowDown: "D", ArrowLeft: "L", ArrowRight: "R" }[k]; if (d) return this.tocca(c, v, u, "spingi", d); }
    },
    fiammiferi: {
      vuoto: c => aBit(c.eq), pronto: (c, v) => spostati(c.eq, v) === c.quanti && u0(c, v),
      html(c, v, u, fermo){
        const S = { a: "M12 8H48", b: "M53 13V47", c: "M53 57V91", d: "M12 96H48", e: "M7 57V91", f: "M7 13V47", g: "M12 52H48" }, F = { h: "M8 52H42", v: "M25 35V69" }; let k = 0, x = 0, out = "";
        for (const ch of c.eq) {
          if (ch === "=") { out += '<path class="fermo" d="M' + (x + 8) + " 44h34M" + (x + 8) + ' 60h34"/>'; x += 58; continue; }
          const op = "+-".includes(ch), pz = op ? [["h", F.h], ["v", F.v]] : Object.entries(S);
          pz.forEach(([n, d]) => { const i = k++, su = v[i] === "1"; out += '<g transform="translate(' + x + ' 0)"' + (fermo ? "" : ' data-a="' + (su ? "prendi" : "posa") + '" data-i="' + i + '" role="button" tabindex="0" aria-label="' + (su ? "Fiammifero" : "Posto vuoto") + " " + (i + 1) + '"') + '><path class="zona" d="' + d + '"/>' + (su ? '<path class="fiam' + (u.preso === i ? " preso" : "") + '" d="' + d + '"/>' : '<path class="buco' + (u.preso !== undefined ? " attivo" : "") + '" d="' + d + '"/>') + "</g>"; });
          x += op ? 58 : 72;
        }
        const n = spostati(c.eq, v); return '<svg class="lg-svg lg-fiam" viewBox="-6 0 ' + x + ' 106" role="group" aria-label="' + esc(daBit(c.eq, v)) + '">' + out + "</svg>" + (fermo ? "" : '<p class="lg-nota" role="status">' + (u.preso === undefined ? "Toccate un fiammifero, poi il posto dove metterlo. " : "Ora toccate un posto vuoto. ") + "Spostati " + n + " di " + c.quanti + ".</p>" + barra(pul("via", 0, "Ricomincia", "testuale")));
      },
      tocca(c, v, u, a, i){ i = +i; if (a === "via") { u.preso = undefined; return aBit(c.eq); } if (a === "prendi") { u.preso = u.preso === i ? undefined : i; return v; } if (u.preso === undefined) return v; const s = [...v]; s[u.preso] = "0"; s[i] = "1"; u.preso = undefined; return s.join(""); }
    },
    scacchi: {
      vuoto: () => "", pronto: (c, v) => v.length === 4,
      html(c, v, u, fermo){
        let p = scacchiera(c.fen); const da = v ? 8 * (8 - v[1]) + "abcdefgh".indexOf(v[0]) : u.da, a = v ? 8 * (8 - v[3]) + "abcdefgh".indexOf(v[2]) : -1; if (v) { p = p.slice(); p[a] = p[da]; p[da] = ""; }
        return '<div class="lg-griglia lg-scacchi" style="--n:8">' + p.map((x, i) => '<span class="lg-c">' + pul("casa", i, (x ? '<i class="' + (x === x.toUpperCase() ? "bianco" : "nero") + '">' + PEZZI[x.toLowerCase()] + "\uFE0E</i>" : "") + (i % 8 ? "" : "<small>" + (8 - (i >> 3)) + "</small>") + (i > 55 ? '<small class="col">' + "abcdefgh"[i & 7] + "</small>" : ""), ((i + (i >> 3)) % 2 ? "scura" : "") + (i === da || i === a ? " sel" : ""), 'aria-label="' + casa(i) + (x ? ", " + NOMI[x.toLowerCase()] + (x === x.toUpperCase() ? " bianco" : " nero") : "") + '"' + (fermo ? " disabled" : "")) + "</span>").join("") + '</div><p class="lg-nota" role="status">' + (v ? "Prima mossa: " + v.slice(0, 2) + " → " + v.slice(2) + "." : fermo ? "" : "Pezzi chiari: il bianco. Pezzi scuri: il nero.") + "</p>" + (fermo ? "" : barra(pul("via", 0, "Cambia mossa", "testuale", v ? "" : "disabled")));
      },
      tocca(c, v, u, a, i){ if (a === "via") { u.da = undefined; return ""; } if (v) return v; i = +i; const p = scacchiera(c.fen), b = p[i] && p[i] === p[i].toUpperCase(); if (b) { u.da = i; return v; } if (u.da === undefined) return v; const m = casa(u.da) + casa(i); u.da = undefined; return m; }
    },
    circuito: {
      vuoto: c => "0".repeat(c.porte[0].length + 1), pronto: () => true,
      html(c, v, u, fermo){
        const acceso = fermo === "sol";
        const n = v.length, W = 64, H = 66, s = segnali(c, v), X = (r, i) => W / 2 + r * W / 2 + i * W, Y = r => 24 + r * H; let fili = "", porte = "";
        c.porte.forEach((l, r) => l.forEach((g, i) => { [0, 1].forEach(k => { const on = acceso ? s[r][i + k] : r === 0 && +v[i + k]; fili += '<path class="filo' + (on ? " on" : "") + '" d="M' + X(r, i + k) + " " + (Y(r) + 16) + "L" + (X(r + 1, i) + (k ? 12 : -12)) + " " + (Y(r + 1) - 15) + '"/>'; }); porte += '<rect x="' + (X(r + 1, i) - 27) + '" y="' + (Y(r + 1) - 15) + '" width="54" height="31" rx="7" class="porta' + (acceso && s[r + 1][i] ? " on" : "") + '"/><text x="' + X(r + 1, i) + '" y="' + (Y(r + 1) + 5) + '" text-anchor="middle" class="piccolo">' + g + "</text>"; }));
        const ing = [...v].map((x, i) => "<g" + (fermo ? "" : ' data-a="int" data-i="' + i + '" role="button" tabindex="0" aria-pressed="' + (x === "1") + '" aria-label="Interruttore ' + (i + 1) + '"') + '><rect x="' + (X(0, i) - 25) + '" y="1" width="50" height="46" rx="12" class="int' + (x === "1" ? " on" : "") + '"/><text x="' + X(0, i) + '" y="31" text-anchor="middle" class="' + (x === "1" ? "su-pieno" : "") + '">' + x + "</text></g>").join("");
        const f = n - 1; return '<svg class="lg-svg lg-circ" viewBox="0 0 ' + n * W + " " + (Y(f) + 56) + '" role="group" aria-label="Circuito">' + fili + '<path class="filo' + (acceso && s[f][0] ? " on" : "") + '" d="M' + X(f, 0) + " " + (Y(f) + 16) + 'v18"/>' + ing + porte + '<text x="' + X(f, 0) + '" y="' + (Y(f) + 51) + '" text-anchor="middle" class="piccolo">USCITA' + (acceso ? " " + s[f][0] : "") + '</text></svg><p class="lg-nota lg-legenda">AND: 1 se entrambi 1 · OR: 1 se almeno uno · XOR: 1 se diversi<br>NAND, NOR, XNOR: il contrario di AND, OR, XOR</p>';
      },
      tocca: (c, v, u, a, i) => v.slice(0, +i) + (1 - v[i]) + v.slice(+i + 1)
    },
    nim: {
      vuoto: () => [], pronto: (c, v) => v.length === 2,
      html: (c, v, u, fermo) => '<div class="lg-mucchi">' + c.mucchi.map((k, m) => '<div><b>' + k + "</b>" + (c.ris ? '<span class="gettoni largo">' + N(k).map(i => '<i class="' + (v[0] === m && i >= k - v[1] ? "via" : "") + '"></i>').join("") + "</span>" : '<span class="gettoni">' + N(k).reverse().map(i => pul("togli", m + "-" + (k - i), "<i></i>", v[0] === m && k - i <= v[1] ? "via" : "", 'aria-label="Mucchio ' + (m + 1) + ", togli " + (k - i) + '"' + (fermo ? " disabled" : ""))).join("") + "</span>") + "</div>").join("") + "</div>" + (c.ris && !fermo ? barra(c.ris.map(k => pul("togli", "0-" + k, "Togli " + k, "tasto" + (v[1] === k ? " attivo" : ""))).join("")) : "") + '<p class="lg-nota" role="status">' + (v.length ? (c.mucchi.length > 1 ? "Dal mucchio " + (v[0] + 1) + " (da " + c.mucchi[v[0]] + ")" : "") + " si tolgono " + v[1] + "." : c.ris ? "" : "Toccate un gettone: si toglie con tutti quelli che ha sopra.") + "</p>",
      tocca: (c, v, u, a, i) => i.split("-").map(Number)
    },
    codice: {
      vuoto: () => "", pronto: (c, v) => v.length === c.lung,
      html: (c, v, u, fermo) => { const pal = s => N(c.lung).map(i => "<i>" + (s[i] || "") + "</i>").join(""); return '<div class="lg-codice">' + c.tent.map(([s, a, b]) => '<div><span class="pal">' + pal(s) + '</span><span class="segni" role="img" aria-label="' + a + " al posto giusto, " + b + ' fuori posto">' + N(a).map(() => '<i class="pieno"></i>').join("") + N(b).map(() => "<i></i>").join("") + "</span></div>").join("") + '<div class="mio"><span class="pal">' + pal(v) + "</span></div></div>" + (fermo ? "" : barra([...COL.slice(0, c.colori)].map(k => pul("let", k, k, "tasto")).join("") + pul("canc", 0, "Cancella", "tasto"))); },
      tocca: (c, v, u, a, i) => a === "canc" ? v.slice(0, -1) : v.length < c.lung ? v + i : v,
      tasti(c, v, u, k){ k = k.toUpperCase(); if (k.length === 1 && COL.slice(0, c.colori).includes(k)) return this.tocca(c, v, u, "let", k); if (k === "BACKSPACE") return v.slice(0, -1); }
    },
    tabella: {
      vuoto: c => c.col.map(() => c.righe.map(() => -1)), pronto: (c, v) => !v.flat().includes(-1),
      html: (c, v, u, fermo) => '<table class="lg-tabella"><tr><th>Posto</th>' + c.col.map(k => "<th>" + esc(k[0]) + "</th>").join("") + "</tr>" + c.righe.map((r, p) => "<tr><th>" + (p + 1) + "</th>" + c.col.map((k, j) => "<td>" + (fermo ? esc(k[1][v[j][p]] ?? "–") : '<select data-s="' + j + "-" + p + '" aria-label="' + esc(k[0]) + ", posto " + (p + 1) + '"><option value="-1">–</option>' + k[1].map((o, q) => '<option value="' + q + '"' + (v[j][p] === q ? " selected" : "") + ">" + esc(o) + "</option>").join("") + "</select>") + "</td>").join("") + "</tr>").join("") + "</table>",
      scegli(c, v, i, x){ const [j, p] = i.split("-").map(Number); return v.map((k, a) => k.map((z, b) => a !== j ? z : b === p ? x : x >= 0 && z === x ? -1 : z)); }
    },
    ordine: {
      vuoto: () => null, pronto: (c, v) => !!v,
      html: (c, v, u, fermo) => '<ol class="lg-ordine">' + (v || N(c.voci.length)).map((k, p, t) => "<li><b>" + (p + 1) + "</b><span>" + esc(c.voci[k]) + "</span>" + (fermo ? "" : pul("su", p, "↑", "tasto", 'aria-label="Sposta su ' + esc(c.voci[k]) + '"' + (p ? "" : " disabled")) + pul("giu", p, "↓", "tasto", 'aria-label="Sposta giù ' + esc(c.voci[k]) + '"' + (p < t.length - 1 ? "" : " disabled"))) + "</li>").join("") + "</ol>",
      tocca(c, v, u, a, i){ v = (v || N(c.voci.length)).slice(); i = +i; const j = a === "su" ? i - 1 : i + 1; [v[i], v[j]] = [v[j], v[i]]; return v; }
    },
    multipla: {
      vuoto: c => c.voci.map(() => -1), pronto: (c, v) => !v.includes(-1),
      html: (c, v, u, fermo) => '<div class="lg-multipla">' + c.voci.map((n, i) => '<div role="group" aria-label="' + esc(n) + '"><b>' + esc(n) + "</b><span>" + opzDi(c, i).map((o, k) => pul("dire", i + "-" + k, esc(o), "tasto" + (v[i] === k ? " attivo" : ""), 'aria-pressed="' + (v[i] === k) + '"' + (fermo ? " disabled" : ""))).join("") + "</span></div>").join("") + "</div>",
      tocca(c, v, u, a, i){ const [x, k] = i.split("-").map(Number); return v.map((z, j) => j === x ? k : z); }
    },
    spunte: {
      vuoto: c => c.voci.map(() => 0), pronto: (c, v) => v.includes(1),
      html: (c, v, u, fermo) => '<div class="lg-carte' + (c.frasi ? " frasi" : "") + '">' + c.voci.map((n, i) => pul("gira", i, "<b>" + esc(n) + "</b><small>" + (v[i] ? c.frasi ? "✓ scelta" : "✓ da girare" : "&nbsp;") + "</small>", v[i] ? "attivo" : "", 'aria-pressed="' + !!v[i] + '"' + (fermo ? " disabled" : ""))).join("") + "</div>",
      tocca: (c, v, u, a, i) => v.map((z, j) => j === +i ? 1 - z : z)
    },
    scelta: {
      vuoto: () => -1, pronto: (c, v) => v >= 0,
      html: (c, v, u, fermo) => '<div class="lg-scelta' + (c.fig ? " figure" : "") + '">' + c.opz.map((o, i) => pul("opz", i, c.fig ? tassello(o) + "<small>" + COL[i] + "</small>" : esc(o), v === i ? "attivo" : "", 'aria-pressed="' + (v === i) + '"' + (c.fig ? ' aria-label="Figura ' + COL[i] + '"' : "") + (fermo ? " disabled" : ""))).join("") + "</div>",
      tocca: (c, v, u, a, i) => +i
    },
    numero: { testo: true, vuoto: () => "", pronto: (c, v) => numero(c, v) !== null },
    testo: { testo: true, vuoto: () => "", pronto: (c, v) => piana(v).length > 1 }
  };
  // con i fiammiferi basta che ogni cifra sia leggibile: se l'uguaglianza è vera lo decide giusta()
  function u0(c, v){ return !daBit(c.eq, v).includes("?"); }
  const piana = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
  // «3.263.442», «0,8», «4/5», «80%», «12 minuti»
  function numero(c, s){
    s = String(s).toLowerCase().replace(/[a-zà-ù°]+/g, " ").trim(); let m;
    if (c.frazione && (m = s.match(/^(\d+)\s*\/\s*(\d+)$/))) return +m[2] ? m[1] / m[2] : null;
    if (c.frazione && (m = s.match(/^(\d+(?:[.,]\d+)?)\s*%$/))) return m[1].replace(",", ".") / 100;
    if (!c.frazione && /^\d{1,3}([.,'\s]\d{3})+$/.test(s)) return +s.replace(/\D/g, "");
    return /^-?\d+([.,]\d+)?$/.test(s) ? +s.replace(",", ".") : null;
  }
  function monta(el, c, v, cambia, fermo){
    const k = C[c.w], u = {}; if (v === undefined) v = k.vuoto(c);
    if (k.testo) {
      el.innerHTML = '<div class="lg-scrivi"><input ' + (c.w === "numero" && !c.frazione ? 'inputmode="numeric" ' : "") + 'autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="40" aria-label="La risposta" placeholder="' + (c.frazione ? "Per esempio 3/7" : "La risposta") + '" value="' + esc(v) + '"' + (fermo ? " disabled" : "") + ">" + (c.unita ? "<span>" + esc(c.unita) + "</span>" : "") + "</div>";
      const i = el.querySelector("input"); i.oninput = () => cambia(i.value); i.onkeydown = e => { if (e.key === "Enter") el.dispatchEvent(new Event("invio")); }; return;
    }
    const disegna = () => { const f = document.activeElement, q = el.contains(f) && f.dataset ? f.dataset : null; el.innerHTML = k.html(c, v, u, fermo); if (q && q.a) { const n = [...el.querySelectorAll("[data-a]")].find(x => x.dataset.i === q.i && (x.dataset.a === q.a || c.w === "fiammiferi")); n && n.focus({ preventScroll: true }); } };
    const nuovo = x => { if (x === undefined) return; const uguale = x === v; v = x; disegna(); if (!uguale && cambia) cambia(v); };
    disegna(); if (fermo) return;
    el.onclick = e => { const b = e.target.closest("[data-a]"); if (b && !b.disabled) nuovo(k.tocca(c, v, u, b.dataset.a, b.dataset.i)); };
    el.onchange = e => { if (e.target.dataset.s) { const s = e.target.dataset.s; nuovo(k.scegli(c, v, s, +e.target.value)); const n = el.querySelector('[data-s="' + s + '"]'); n && n.focus(); } };
    el.onkeydown = e => { if (e.target.tagName === "g" && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); const b = e.target.closest("[data-a]"); return nuovo(k.tocca(c, v, u, b.dataset.a, b.dataset.i)); } if (!k.tasti || e.ctrlKey || e.metaKey || e.altKey) return; const x = k.tasti(c, v, u, e.key); if (x !== undefined) { e.preventDefault(); nuovo(x); } };
  }
  const pronto = (c, v) => { try { return v !== undefined && v !== null && C[c.w].pronto(c, v); } catch (e) { return false; } };
  function giusta(p, v){
    const c = p.in, j = JSON.stringify; if (!pronto(c, v)) return false;
    switch (c.w) {
      case "celle": return v.replace(/2/g, "0") === p.sol;
      case "ponti": return j(v.slice().sort()) === j(p.sol.slice().sort());
      case "luci": case "travasi": case "ghiaccio": return true;       // pronto() ha già rifatto le mosse
      case "fiammiferi": return vera(daBit(c.eq, v)) && v.replace(/0/g, "").length === aBit(c.eq).replace(/0/g, "").length;
      case "numero": { const [a, b] = p.sol[0].split("/"), x = numero(c, v); return b ? Math.abs(x - a / b) < 0.005 : x === +a; }
      case "testo": return p.sol.some(s => piana(s) === piana(v));
      default: return j(v) === j(p.sol);
    }
  }
  // risposta corta da scrivere; null se conviene mostrarla disegnata
  function breve(c, v){
    if (!pronto(c, v)) return "nessuna risposta";
    switch (c.w) {
      case "numero": case "testo": return String(v) + (c.unita && /^\s*[\d.,]+\s*$/.test(v) ? " " + c.unita : "");
      case "scelta": return c.fig ? "Figura " + COL[v] : c.opz[v];
      case "nim": return "Togliere " + v[1] + (c.mucchi.length > 1 ? " dal mucchio da " + c.mucchi[v[0]] : "");
      case "codice": return v; case "scacchi": return v.slice(0, 2) + " → " + v.slice(2);
      case "ordine": return v.map(i => c.voci[i]).join(", ");
      case "spunte": return c.frasi ? null : c.voci.filter((_, i) => v[i]).join(", ");
      case "circuito": return "Accesi: " + ([...v].map((x, i) => x === "1" ? i + 1 : "").filter(Boolean).join(", ") || "nessuno");
      case "fiammiferi": return daBit(c.eq, v).replace("-", "−");
      case "multipla": return c.voci.map((n, i) => n.replace(/\?$/, "") + ": " + (Array.isArray(c.opz[0]) ? opzDi(c, i)[v[i]] : c.opz[v[i]].toLowerCase())).join(", ");
      default: return null;
    }
  }
  // un valore arrivato dalla rete: solo stringhe, numeri ed elenchi della forma attesa
  function pulisci(c, v){
    const ok = (x, l) => typeof x === "string" ? x.length <= 80 && /^[\p{L}\p{N} .,:\/%°'#-]*$/u.test(x) : typeof x === "number" ? Number.isInteger(x) && Math.abs(x) < 100 : Array.isArray(x) && l < 3 && x.length <= 80 && x.every(y => ok(y, l + 1));
    const m = C[c.w].vuoto(c), tipo = c.w === "ordine" ? Array.isArray(v) : m === null || (typeof m === typeof v && Array.isArray(m) === Array.isArray(v)); return tipo && ok(v, 0) && pronto(c, v) ? v : null;
  }
  const valoreSol = p => p.in.w === "fiammiferi" ? aBit(p.sol) : p.in.w === "numero" || p.in.w === "testo" ? p.sol[0] : p.sol;
  const testo = t => esc(t).split("\n").map(r => r.startsWith("•") || /^\d\. /.test(r) ? '<p class="voce">' + r + "</p>" : "<p>" + r + "</p>").join("");
  window.LogicaCampi = { monta, pronto, giusta, breve, pulisci, valoreSol, testo, figura: f => f ? '<div class="lg-fig">' + FIG[f.f](f) + "</div>" : "" };
})();
