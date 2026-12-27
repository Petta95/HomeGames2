/* Sfide della caccia al tesoro. Una sfida è {tipo, seme, chi, prova?, domanda?, risposta?}:
   dallo stesso seme nasce sempre la stessa sfida, così il link della caccia resta corto.
   HGSfide.monta(elemento, sfida, vinta) la fa giocare; HGSfide.carta(sfida) dà la versione
   stampabile {html, soluzione}, oppure null se esiste solo sul telefono. */
(() => {
  const esc = HG.esc, IMG = "giochi/assets/img/colore-esatto/", ANI = "giochi/assets/img/indovina-chi/animali/";
  // [nome, file]: personaggi riconoscibili a ogni età, poi quelli per i più grandi
  const FACILI = [["Saetta McQueen","saetta-mcqueen"],["Genio di Aladdin","genio"],["Grinch","grinch"],["Minions","minions"],["Nemo","nemo"],["Pantera Rosa","pantera-rosa"],["Pikachu","pikachu"],["Stitch","stitch"],["Winnie the Pooh","winnie"],["Aladdin","aladdin"],["Ariel","ariel"],["Bart Simpson","bart"],["Biancaneve","biancaneve"],["Dora","dora"],["Doraemon","doraemon"],["Dory","dory"],["Elsa","elsa"],["Flash","flash"],["Garfield","garfield"],["Hello Kitty","hello-kitty"],["Hulk","hulk"],["Jasmine","jasmine"],["Super Mario","mario"],["Olaf","olaf"],["Principessa Peach","peach"],["Shrek","shrek"],["Sonic","sonic"],["Superman","superman"],["Titti","titti"],["Topolino","topolino"],["Yoshi","yoshi"],["Spider-Man","spiderman"],["Pumbaa","pumbaa"],["Barbie","barbie"],["Toad","toad"],["Mike Wazowski","mike"]];
  const GRANDI = [["Charlie Brown","charlie-brown"],["Crash Bandicoot","crash"],["Daphne","daphne"],["Fred Flintstone","fred"],["Homer Simpson","homer"],["Lisa Simpson","lisa"],["Rufy","luffy"],["Naruto","naruto"],["Patrick Stella","patrick"],["Shaggy","shaggy"],["Velma","velma"],["Wario","wario"],["Donkey Kong","donkey-kong"],["Goku","goku"],["Daffy Duck","daffy"],["The Mask","the-mask"],["Mr. Incredibile","mr-incredible"],["Signor Burns","burns"],["Cartman","cartman"],["Dottor Eggman","eggman"],["Ned Flanders","flanders"],["Peter Griffin","peter"],["Spyro","spyro"],["Perry l'ornitorinco","perry"],["Jessie","jessie"],["Rick","rick"]];
  const ANIMALI = [["Giraffa","giraffa"],["Lupo","lupo"],["Pavone","pavone"],["Koala","koala"],["Iguana","iguana"],["Ghepardo","ghepardo"],["Coccinella","coccinella"],["Polpo","polpo"],["Procione","procione"],["Tricheco","tricheco"],["Camaleonte","camaleonte"],["Riccio","riccio"],["Fenicottero","fenicottero"],["Pellicano","pellicano"],["Panda rosso","panda-rosso"],["Tucano","tucano"],["Bradipo","bradipo"],["Alpaca","alpaca"],["Cobra","cobra"],["Puma","puma"]];
  const PAROLE = {
    facili: ["TESORO","PIRATA","FORZIERE","BUSSOLA","ISOLA","NAVE","CHIAVE","CORONA","MISTERO","PREMIO"],
    difficili: ["LABIRINTO","CROCEVIA","NASCONDIGLIO","ESPLORATORE","PERGAMENA","CASSAFORTE","DETECTIVE","AVVENTURA","INDIZIO","SPEDIZIONE"]
  };
  const COPPIE = [["🐶","🐺"],["🍎","🍅"],["😀","😃"],["🐵","🙈"],["🌕","🌝"],["🚗","🚙"],["🐭","🐹"],["🍋","🍌"],["⭐","🌟"],["🐸","🐢"]];
  const SEGNI = ["★","●","▲","■","♥","♣","♦","✚","☾","☀","♪","⚑","✿","☂","♠","◐"];
  const COLORI = [["Rosso","#b3261e","▲"],["Blu","#2f5da8","◆"],["Ocra","#8a6100","●"],["Verde","#2e7d32","■"]];

  const BAN = "giochi/assets/img/indovina-chi/bandiere/";
  const BANDIERE = [["Italia","italia"],["Francia","francia"],["Germania","germania"],["Spagna","spagna"],["Portogallo","portogallo"],["Irlanda","irlanda"],["Belgio","belgio"],["Svizzera","svizzera"],["Austria","austria"],["Danimarca","danimarca"],["Svezia","svezia"],["Norvegia","norvegia"],["Finlandia","finlandia"],["Islanda","islanda"],["Polonia","polonia"],["Grecia","grecia"],["Ucraina","ucraina"],["Cina","cina"],["Giappone","giappone"],["India","india"],["Turchia","turchia"],["Egitto","egitto"],["Marocco","marocco"],["Kenya","kenya"],["Canada","canada"],["Messico","messico"],["Cuba","cuba"],["Brasile","brasile"],["Argentina","argentina"],["Australia","australia"]];
  const ORDINI = [
    ["Dal meno al più calorico, a parità di peso", ["Cetriolo","Banana","Pane","Zucchero","Burro"]],
    ["Dal pianeta più vicino al Sole al più lontano", ["Mercurio","Terra","Marte","Giove","Nettuno"]],
    ["Dal più lento al più veloce", ["Lumaca","Tartaruga","Elefante","Cavallo","Ghepardo"]],
    ["Dal film Disney più vecchio al più recente", ["Biancaneve","Cenerentola","La sirenetta","Il re leone","Frozen"]],
    ["Dalla città più a nord alla più a sud", ["Bolzano","Bologna","Roma","Napoli","Palermo"]],
    ["Dall'invenzione più antica alla più recente", ["Ruota","Stampa","Lampadina","Televisione","Smartphone"]],
    ["Dall'animale più leggero al più pesante", ["Topo","Gatto","Pecora","Cavallo","Balena"]],
    ["Dal monte più basso al più alto", ["Vesuvio","Etna","Cervino","Monte Bianco","Everest"]]
  ];
  // definizioni per lettera: le iniziali delle risposte formano la parola
  const DEFINIZIONI = {
    A: ["Produce il miele (Ape)","È la capitale della Grecia (Atene)","Frutto invernale pieno di spicchi (Arancia)"], B: ["Frutto giallo e curvo (Banana)"], C: ["Il migliore amico dell'uomo (Cane)","La capitale della Danimarca (Copenaghen)"],
    E: ["Ha la proboscide (Elefante)","Il vulcano più alto della Sicilia (Etna)","La stagione più calda (Estate)"], F: ["Il mese più corto (Febbraio)"], H: ["Il nome del maghetto Potter (Harry)"], I: ["Ha per capitale Roma (Italia)","Ha per capitale Reykjavík (Islanda)"],
    L: ["Ulula alla luna (Lupo)"], M: ["Il quinto mese dell'anno (Maggio)"], N: ["Bianca, cade dal cielo d'inverno (Neve)"], O: ["Lo porti al polso (Orologio)","Viene dopo il sette (Otto)","Il mese di Halloween (Ottobre)"],
    P: ["Uccello in bianco e nero che non vola (Pinguino)"], R: ["Il colore delle fragole (Rosso)","La città del Colosseo (Roma)","Gracida nello stagno (Rana)"], S: ["Ci scalda di giorno (Sole)","Rettile senza zampe (Serpente)"], T: ["Lenta, con il guscio (Tartaruga)"], U: ["Lo fa la gallina (Uovo)"], V: ["Ha quattro corde e un archetto (Violino)"], Z: ["Animale africano a strisce (Zebra)"]
  };
  const PROVINCE = { P: ["Pisa","Perugia","Padova"], I: ["Imperia","Isernia"], R: ["Roma","Ravenna","Rieti"], A: ["Asti","Ancona","Aosta"], T: ["Torino","Treviso","Trento"], S: ["Siena","Savona","Salerno"], O: ["Oristano"], N: ["Napoli","Novara"], V: ["Verona","Varese"], M: ["Modena","Matera"], L: ["Lecce","Lucca"], B: ["Bari","Bergamo"], U: ["Udine"], E: ["Enna"] };
  const NON_PROVINCE = ["Rapallo","Merano","Jesolo","Assisi","Pompei","Sassuolo","Gubbio","Sanremo","Faenza","Gallipoli","Ostuni","Alghero","Sirmione","Monopoli","Carpi"];
  const RICETTE = [["Pesto","basilico, pinoli, aglio, parmigiano, pecorino, olio"],["Carbonara","spaghetti, guanciale, tuorli, pecorino, pepe"],["Tiramisù","savoiardi, mascarpone, uova, zucchero, caffè, cacao"],["Caprese","mozzarella, pomodoro, basilico, olio"],["Guacamole","avocado, lime, cipolla, coriandolo, pomodoro"],["Hummus","ceci, tahina, limone, aglio, olio"],["Panna cotta","panna, zucchero, gelatina, vaniglia"],["Tzatziki","yogurt, cetriolo, aglio, olio, aneto"]];
  const INTRUSI = { A: ["acciughe","ananas"], B: ["banana"], C: ["cavolfiore"], E: ["emmental"], I: ["indivia"], L: ["lenticchie"], M: ["melanzane"], N: ["nocciole"], O: ["ostriche","orzo"], P: ["polpo"], R: ["ravanelli","rucola"], S: ["salmone","seppie"], T: ["tonno"], U: ["uvetta"], V: ["verza"] };
  const FATTI = [["Occhi di un ciclope",1],["Ruote di una bici",2],["Lati di un triangolo",3],["Case di Hogwarts",4],["Dita di una mano",5],["Corde di una chitarra",6],["Nani di Biancaneve",7],["Zampe di un ragno",8],["Mesi di una gravidanza",9],["Comandamenti",10],["Giocatori di una squadra di calcio in campo",11],["Mesi di un anno",12]];
  const ALFABETO = "ABCDEFGHILMNOPQRSTUVZ";
  const NASCOSTE = ["MAPPA","PALA","VELA","REMO","ONDA","PORTO","GROTTA","MONETA","STELLA","SABBIA","ANCORA","TIMONE","ORO","MARE","PALMA","BARCA","FARO","CORDA","BAULE","GEMMA","DADO","LUNA","VENTO","SCOGLIO"];
  const SEGRETE = ["ISOLA","PIRATA","CORONA","BUSSOLA","MISTERO","SCRIGNO","FORZIERE","CAPITANO"];
  const CERCARE = ["una cosa rossa","una cosa gialla","una cosa verde","una cosa blu","una cosa rotonda","una cosa di legno","una cosa di metallo","una cosa profumata","una cosa morbida","una cosa più vecchia di voi","una cosa che fa rumore","una cosa trasparente","una cosa che inizia con la C","una cosa più piccola di un'unghia","un libro con un animale in copertina","una cosa che non serve a niente"];
  const NATALE = [["Come si chiamano i due ladri di «Mamma, ho perso l'aereo»?","Harry e Marv",["Joe e Frank","Buzz e Johnny","Ale e Franz"]],["Quale canzone di Natale fu suonata nello spazio nel 1965?","Jingle Bells",["Silent Night","White Christmas","Let It Snow"]],["Quale dolce veronese brevettò Domenico Melegatti?","Pandoro",["Panettone","Zelten","Panforte"]],["Quale dolce di mandorle, miele e spezie è tipico di Siena?","Panforte",["Pandoro","Strudel","Struffoli"]],["Quale pasta ripiena si mangia in brodo a Natale a Bologna e Modena?","Tortellini",["Agnolotti","Culurgiones","Casoncelli"]],["Che cosa si serve con le lenticchie a Capodanno?","Cotechino",["Capitone","Baccalà","Polenta"]],["Con che cosa si va a messa a Caracas prima di Natale?","Pattini a rotelle",["Monociclo","Skateboard","Cavallo"]]];
  const PASS = ["PIRATA","ISOLA","NAVE","PREMIO","MISTERO","BUSSOLA"];

  function caso(seme){ let a = seme >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const mescola = (l, r) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  const piccoli = s => s.chi === "bambini";
  const personaggi = s => piccoli(s) || s.chi === "family" ? FACILI : [...FACILI, ...GRANDI];
  const semplice = t => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const quiz = (lista, r, n, dir, est) => mescola(lista, r).slice(0, n).map(g => ({ nome: g[0], img: dir + g[1] + est, opzioni: mescola([g[0], ...mescola(lista.filter(x => x !== g), r).slice(0, 3).map(x => x[0])], r) }));

  // prende voci diverse da un elenco per lettera, una per ogni lettera della parola
  const perLettera = (parola, elenco, r) => { const usate = {}; return [...parola].map(c => { usate[c] = usate[c] || mescola(elenco[c], r); return usate[c].shift(); }); };
  // riempie la griglia di parole finché le caselle rimaste sono tante quante le lettere di una parola segreta
  function crucipuzzle(r){
    const L = 7;
    for (let prova = 0; ; prova++) {
      const g = Array(L * L).fill(""), messe = [];
      for (const p of mescola(NASCOSTE, r)) {
        for (let k = 0; k < 40; k++) {
          const giu = r() < .5, a = Math.floor(r() * L), b = Math.floor(r() * (L - p.length + 1)), celle = [...p].map((_, i) => giu ? (b + i) * L + a : a * L + b + i);
          if (celle.every((c, i) => !g[c] || g[c] === p[i]) && celle.some(c => !g[c])) { celle.forEach((c, i) => g[c] = p[i]); messe.push({ p, celle }); break; }
        }
        const vuote = g.map((x, i) => x ? -1 : i).filter(i => i >= 0);
        if (vuote.length < 5) break;
        const adatte = SEGRETE.filter(x => x.length === vuote.length);
        if (adatte.length) { const parola = mescola(adatte, r)[0]; vuote.forEach((c, i) => g[c] = parola[i]); return { parola, griglia: g, messe }; }
      }
    }
  }

  const DATI = {
    bandiere: (s, r) => quiz(piccoli(s) ? BANDIERE.filter(b => ["Italia","Francia","Germania","Spagna","Svizzera","Giappone","Canada","Brasile","Cina","Grecia","Argentina","Svezia"].includes(b[0])) : BANDIERE, r, piccoli(s) ? 3 : 5, BAN, ".jpg"),
    ordina: (s, r) => { const [regola, giusto] = mescola(ORDINI, r)[0]; let l; do l = mescola(giusto, r); while (l.join() === giusto.join()); return { regola, giusto, lista: l }; },
    iniziali: (s, r) => { const p = mescola(piccoli(s) ? PASS : [...PASS, "TESORO", "CORONA", "FORZIERE", "CHIAVE"], r)[0]; return { parola: p, voci: perLettera(p, DEFINIZIONI, r).map(v => v.match(/^(.*) \((.*)\)$/).slice(1)) }; },
    province: (s, r) => { const p = mescola(PASS, r)[0], buone = perLettera(p, PROVINCE, r), finte = mescola(NON_PROVINCE, r).slice(0, 5), l = [...buone]; finte.forEach(f => l.splice(Math.floor(r() * (l.length + 1)), 0, f)); return { parola: p, lista: l }; },
    ricette: (s, r) => { const p = mescola(PASS, r)[0], x = perLettera(p, INTRUSI, r), ric = mescola(RICETTE, r); return { parola: p, lista: x.map((i, k) => [ric[k][0], mescola([...ric[k][1].split(", "), i], r).join(", ")]) }; },
    numeri: (s, r) => {
      const p = mescola(PASS, r)[0];
      return { parola: p, righe: [...p].map(c => {
        const v = ALFABETO.indexOf(c) + 1, modi = [];
        for (const [a, x] of FATTI) for (const [b, y] of FATTI) if (a !== b) { if (x + y === v) modi.push(`${a} + ${b}`); if (x - y === v) modi.push(`${a} − ${b}`); }
        return mescola(modi, r)[0];
      }) };
    },
    crucipuzzle: (s, r) => crucipuzzle(r),
    specchio: (s, r) => { const p = mescola(PASS, r)[0]; return { parola: p, frase: mescola([`Bravi! Lo specchio non mente mai. La parola d'ordine è ${p}.`, `Leonardo da Vinci scriveva così. Scrivete ${p} per passare.`, `Chi legge al contrario va dritto al tesoro. La chiave è ${p}.`], r)[0] }; },
    trovarobe: (s, r) => mescola(CERCARE, r).slice(0, 6),
    natale: (s, r) => mescola(NATALE, r).slice(0, 3).map(([testo, nome, altre]) => ({ testo, nome, opzioni: mescola([nome, ...altre], r) })),
    personaggio: (s, r) => quiz(personaggi(s), r, 3, IMG, ".webp"),
    particolare: (s, r) => quiz(ANIMALI, r, 2, ANI, ".jpg").map(q => ({ ...q, x: 35 + Math.floor(r() * 30), y: 35 + Math.floor(r() * 30) })),
    memory: (s, r) => { const l = mescola(personaggi(s), r).slice(0, piccoli(s) ? 6 : 8); return mescola([...l, ...l], r); },
    sequenza: (s, r) => Array.from({ length: piccoli(s) ? 4 : 6 }, () => Math.floor(r() * 4)),
    anagramma: (s, r) => { const p = mescola(PAROLE[piccoli(s) ? "facili" : "difficili"], r)[0]; let l; do l = mescola(p, r).join(""); while (l === p); return { parola: p, lettere: l }; },
    codice: (s, r) => {
      const p = mescola(PAROLE[piccoli(s) ? "facili" : "difficili"], r)[0], segni = mescola(SEGNI, r);
      const mie = [...new Set(p)], altre = mescola([..."ABCDEFGHILMNOPQRSTUVZ"].filter(x => !mie.includes(x)), r).slice(0, 3);
      const legenda = [...mie, ...altre].sort().map((l, i) => [l, segni[i]]);
      return { parola: p, legenda, scritta: [...p].map(c => legenda.find(x => x[0] === c)[1]) };
    },
    conto: (s, r) => {
      const n = (a, b) => a + Math.floor(r() * (b - a + 1));
      if (piccoli(s)) { const a = n(4, 9), b = n(3, 8), c = n(2, 3); return { testo: `Un pirata trova ${a} monete, poi altre ${b}. Ne perde ${c} in mare. Quante gliene restano?`, ris: a + b - c }; }
      const a = n(6, 12), b = n(4, 9), c = n(11, 25), d = n(2, 4); return { testo: `In un forziere ci sono ${a} sacchi da ${b} monete e ${c} monete sciolte. ${d} compagni prendono 5 monete a testa. Quante ne restano?`, ris: a * b + c - d * 5 };
    },
    intruso: (s, r) => { const [a, b] = mescola(mescola(COPPIE, r)[0], r), n = piccoli(s) ? 24 : 48; return { a, b, n, dove: Math.floor(r() * n) }; }
  };
  const TIPI = {
    personaggio: { nome: "Riconosci il personaggio", dai: "Chi sono? Indovinatene tre." },
    memory: { nome: "Memory", dai: "Trovate tutte le coppie.", soloTelefono: true },
    sequenza: { nome: "Sequenza di colori", dai: "Guardate la sequenza e ripetetela.", soloTelefono: true },
    particolare: { nome: "Animale da vicino", dai: "Che animale è? Ne vedete solo un pezzetto." },
    anagramma: { nome: "Parola mescolata", dai: "Rimettete in ordine le lettere." },
    codice: { nome: "Codice segreto", dai: "Ogni simbolo è una lettera: decifrate la parola." },
    intruso: { nome: "Trova l'intruso", dai: "Uno è diverso da tutti gli altri." },
    conto: { nome: "Il conto del pirata", dai: "Fate i conti a mente." },
    bandiere: { nome: "Bandiere", dai: "Di che Paese è?" },
    ordina: { nome: "Metti in ordine", dai: "Usate le frecce per mettere tutto al posto giusto." },
    iniziali: { nome: "Iniziali segrete", dai: "Risolvete le definizioni: le iniziali formano una parola." },
    crucipuzzle: { nome: "Crucipuzzle", dai: "Barrate le parole: le lettere rimaste, in ordine, ne formano un'altra." },
    specchio: { nome: "Scritta allo specchio", dai: "Leggetela al contrario e trovate la parola d'ordine." },
    trovarobe: { nome: "Trovarobe", dai: "Portate qui tutte queste cose." },
    province: { nome: "Province vere", dai: "Scartate le città che non sono capoluogo di provincia: le iniziali delle altre formano una parola.", grandi: true },
    ricette: { nome: "Ricette con l'intruso", dai: "In ogni ricetta c'è un ingrediente di troppo: le iniziali degli intrusi formano una parola.", grandi: true },
    numeri: { nome: "Numeri in lettere", dai: "Ogni risultato è una lettera: A=1, B=2, C=3, D=4, E=5, F=6, G=7, H=8, I=9, L=10, M=11, N=12, O=13, P=14, Q=15, R=16, S=17, T=18, U=19, V=20, Z=21.", grandi: true },
    natale: { nome: "Quiz di Natale", dai: "Tre domande sulle feste.", natale: true },
    prova: { nome: "Prova dal vivo", dai: "Superatela tutti insieme." },
    domanda: { nome: "Domanda", scelta: "Domanda scritta da te", dai: "Rispondete per andare avanti." }
  };
  const dati = s => DATI[s.tipo] ? DATI[s.tipo](s, caso(s.seme)) : null;
  const codiceHtml = d => `<p class="sf-segni">${d.scritta.map(x => `<span>${x}</span>`).join("")}</p><p class="sf-legenda">${d.legenda.map(([l, x]) => `<span>${x} = <b>${l}</b></span>`).join("")}</p>`;
  const griglia = (d, tag) => Array.from({ length: d.n }, (_, i) => `<${tag}${tag === "button" ? ` type="button" data-i="${i}" aria-label="Figura ${i + 1}"` : ""}>${i === d.dove ? d.b : d.a}</${tag}>`).join("");

  const elenco = d => `<ol class="sf-elenco">${d.map(x => `<li>${x}</li>`).join("")}</ol>`;
  const TESTI = {     // stesso contenuto sul telefono e su carta
    iniziali: d => elenco(d.voci.map(v => v[0])),
    province: d => `<p class="sf-parole">${d.lista.map(x => `<span>${x}</span>`).join("")}</p>`,
    ricette: d => elenco(d.lista.map(x => `<b>${x[0]}:</b> ${x[1]}`)),
    numeri: d => elenco(d.righe),
    specchio: d => `<p class="sf-specchio">${d.frase}</p>`,
    crucipuzzle: d => `<div class="sf-puzzle">${d.griglia.map((x, i) => `<span data-c="${i}">${x}</span>`).join("")}</div><p class="sf-parole">${d.messe.map(m => `<span>${m.p}</span>`).join("")}</p>`
  };

  function monta(el, s, vinta){
    const t = TIPI[s.tipo], d = dati(s), vivo = () => el.isConnected && el.dataset.giro === giro;
    const giro = el.dataset.giro = String(Math.random());
    el.innerHTML = `<div class="sf"><h2>${t.nome}</h2><p class="sf-dai">${t.dai}</p><div class="sf-area"></div><p class="sf-esito" role="status"></p></div>`;
    const area = el.querySelector(".sf-area"), esito = el.querySelector(".sf-esito");
    const dopo = (f, ms) => setTimeout(() => vivo() && f(), ms);
    const dici = (x, ok) => { esito.textContent = x; esito.className = "sf-esito " + (ok ? "ok" : "no"); if (window.HGSuoni && /^[✓✗]/.test(x)) ok ? HGSuoni.giusta() : HGSuoni.sbagliata(); };
    const fine = () => { dici("✓ Sfida superata!", true); area.inert = true; dopo(vinta, 1100); };
    const scrivi = (html, giusta, tipo = "text") => {
      area.innerHTML = html + `<form class="sf-scrivi"><input class="hg-campo" ${tipo === "numero" ? 'inputmode="numeric"' : 'autocapitalize="characters"'} autocomplete="off" spellcheck="false" aria-label="La vostra risposta" placeholder="La vostra risposta"><button class="hg-btn">Controlla</button></form>`;
      area.querySelector("form").onsubmit = e => { e.preventDefault(); const v = semplice(area.querySelector("input").value); if (!v) return; v === semplice(giusta) ? fine() : dici("✗ Non è giusto, riprovate.", false); };
    };
    ({
      personaggio(){ scelte(0, q => `<div class="sf-foto"><img src="${q.img}" alt="Personaggio da indovinare"></div>`); },
      particolare(){ scelte(0, q => `<div class="sf-pezzo" role="img" aria-label="Un particolare dell'animale" style="background-image:url('${q.img}');background-position:${q.x}% ${q.y}%"></div>`); },
      bandiere(){ scelte(0, q => `<div class="sf-foto sf-bandiera"><img src="${q.img}" alt="Bandiera da indovinare"></div>`); },
      natale(){ scelte(0, q => `<p class="sf-testo">${q.testo}</p>`); },
      ordina(){
        const l = [...d.lista];
        const disegna = () => { area.innerHTML = `<p class="sf-testo">${d.regola}</p><ol class="sf-ordina">${l.map((x, i) => `<li><span>${x}</span><button type="button" data-da="${i}" data-a="${i - 1}" aria-label="Sposta su ${x}"${i ? "" : " disabled"}>↑</button><button type="button" data-da="${i}" data-a="${i + 1}" aria-label="Sposta giù ${x}"${i < l.length - 1 ? "" : " disabled"}>↓</button></li>`).join("")}</ol><button type="button" class="hg-btn" data-ok>Controlla</button>`; };
        disegna();
        area.onclick = e => { const b = e.target.closest("button"); if (!b) return;
          if (b.dataset.ok !== undefined) { const n = l.filter((x, i) => x === d.giusto[i]).length; return n === l.length ? fine() : dici(`✗ ${n === 1 ? "1 al posto giusto" : n + " al posto giusto"} su ${l.length}.`, false); }
          const i = +b.dataset.da, j = +b.dataset.a; [l[i], l[j]] = [l[j], l[i]]; esito.textContent = ""; disegna(); };
      },
      iniziali(){ scrivi(TESTI.iniziali(d), d.parola); },
      ricette(){ scrivi(TESTI.ricette(d), d.parola); },
      numeri(){ scrivi(TESTI.numeri(d), d.parola); },
      specchio(){ scrivi(TESTI.specchio(d), d.parola); },
      province(){ scrivi(TESTI.province(d), d.parola); area.querySelector(".sf-parole").onclick = e => e.target.matches("span") && e.target.classList.toggle("via"); },
      crucipuzzle(){ scrivi(TESTI.crucipuzzle(d), d.parola); area.querySelector(".sf-puzzle").onclick = e => e.target.matches("span") && e.target.classList.toggle("via"); },
      trovarobe(){
        area.innerHTML = `<div class="sf-lista">${d.map(x => `<label><input type="checkbox"> ${x}</label>`).join("")}</div><button type="button" class="hg-btn" disabled>Abbiamo tutto!</button>`;
        const ok = area.querySelector("button"); area.onchange = () => ok.disabled = !!area.querySelector("input:not(:checked)"); ok.onclick = fine;
      },
      memory(){
        let prima = null, fermo = false, trovate = 0;
        area.innerHTML = `<div class="sf-memory${d.length > 12 ? " tante" : ""}">${d.map((p, i) => `<button type="button" data-i="${i}" aria-label="Carta ${i + 1} coperta"><img src="${IMG + p[1]}.webp" alt=""></button>`).join("")}</div>`;
        const gira = (b, su) => { b.classList.toggle("su", su); b.setAttribute("aria-label", su ? d[b.dataset.i][0] : `Carta ${+b.dataset.i + 1} coperta`); };
        area.onclick = e => {
          const b = e.target.closest("button"); if (!b || fermo || b.classList.contains("su")) return;
          gira(b, true); if (!prima) { prima = b; return; }
          const a = prima; prima = null;
          if (d[a.dataset.i][1] === d[b.dataset.i][1]) { a.classList.add("presa"); b.classList.add("presa"); trovate++; dici(`${trovate} coppie su ${d.length / 2}`, true); if (trovate === d.length / 2) fine(); }
          else { fermo = true; dopo(() => { gira(a, false); gira(b, false); fermo = false; }, 900); }
        };
      },
      sequenza(){
        let passo = 0, ascolta = false;
        area.innerHTML = `<div class="sf-colori">${COLORI.map(([n, c, f], i) => `<button type="button" data-i="${i}" style="--c:${c}" aria-label="${n}">${f}</button>`).join("")}</div><button type="button" class="hg-btn bordo" data-via>Mostra la sequenza</button>`;
        const tasti = area.querySelectorAll("[data-i]"), via = area.querySelector("[data-via]");
        const lampo = (i, ms) => { tasti[i].classList.add("acceso"); dopo(() => tasti[i].classList.remove("acceso"), ms); };
        via.onclick = () => { ascolta = false; via.disabled = true; dici("Guardate bene…", true); d.forEach((c, i) => dopo(() => lampo(c, 420), 500 + i * 700)); dopo(() => { passo = 0; ascolta = true; via.disabled = false; via.textContent = "Rivedi la sequenza"; dici(`Tocca a voi: ${d.length} colori.`, true); }, 500 + d.length * 700); };
        area.firstElementChild.onclick = e => { const b = e.target.closest("[data-i]"); if (!b || !ascolta) return; lampo(+b.dataset.i, 180);
          if (+b.dataset.i !== d[passo]) { ascolta = false; return dici("✗ Colore sbagliato: rivedete la sequenza.", false); }
          if (++passo === d.length) { ascolta = false; fine(); } else dici(`${passo} su ${d.length}`, true); };
      },
      anagramma(){ scrivi(`<p class="sf-segni">${[...d.lettere].map(x => `<span>${x}</span>`).join("")}</p>`, d.parola); },
      codice(){ scrivi(codiceHtml(d), d.parola); },
      conto(){ scrivi(`<p class="sf-testo">${d.testo}</p>`, d.ris, "numero"); },
      intruso(){ area.innerHTML = `<div class="sf-griglia">${griglia(d, "button")}</div>`; area.onclick = e => { const b = e.target.closest("button"); if (b) +b.dataset.i === d.dove ? (b.classList.add("trovato"), fine()) : dici("✗ Non è lui, guardate meglio.", false); }; },
      prova(){ area.innerHTML = `<p class="sf-testo">${esc(s.prova)}</p><button type="button" class="hg-btn">Fatto!</button>`; area.querySelector("button").onclick = fine; },
      domanda(){ scrivi(`<p class="sf-testo">${esc(s.domanda)}</p>`, s.risposta); }
    })[s.tipo]();
    function scelte(i, figura){
      const q = d[i];
      area.innerHTML = `<p class="sf-conta">${i + 1} di ${d.length}</p>${figura(q)}<div class="sf-opzioni">${q.opzioni.map(o => `<button type="button">${esc(o)}</button>`).join("")}</div>`;
      area.querySelector(".sf-opzioni").onclick = e => { const b = e.target.closest("button"); if (!b) return;
        if (b.textContent !== q.nome) { b.disabled = true; b.classList.add("no"); return dici("✗ No, riprovate.", false); }
        b.classList.add("ok"); area.querySelectorAll("button").forEach(x => x.disabled = true);
        if (i + 1 === d.length) fine(); else { dici(`✓ È proprio ${q.nome}!`, true); dopo(() => { esito.textContent = ""; scelte(i + 1, figura); }, 900); } };
    }
  }

  function carta(s){
    if (TIPI[s.tipo].soloTelefono) return null;
    const d = dati(s), nomi = l => l.map(q => q.nome).join(", ");
    if (TESTI[s.tipo]) return { html: TESTI[s.tipo](d), soluzione: d.parola };
    return {
      personaggio: () => ({ html: `<div class="sf-foto-carta">${d.map(q => `<img src="${q.img}" alt="">`).join("")}</div>`, soluzione: nomi(d) }),
      particolare: () => ({ html: `<div class="sf-foto-carta">${d.map(q => `<span><img src="${q.img}" alt="" style="object-position:${q.x}% ${q.y}%;transform-origin:${q.x}% ${q.y}%"></span>`).join("")}</div>`, soluzione: nomi(d) }),
      bandiere: () => ({ html: `<div class="sf-foto-carta">${d.map(q => `<img src="${q.img}" alt="">`).join("")}</div>`, soluzione: nomi(d) }),
      natale: () => ({ html: elenco(d.map(q => `${q.testo}<br><small>${q.opzioni.join(" · ")}</small>`)), soluzione: nomi(d) }),
      ordina: () => ({ html: `<p>${d.regola}: ${d.lista.join(", ")}.</p>`, soluzione: d.giusto.join(", ") }),
      trovarobe: () => ({ html: elenco(d), soluzione: "" }),
      anagramma: () => ({ html: `<p class="sf-segni">${[...d.lettere].map(x => `<span>${x}</span>`).join("")}</p>`, soluzione: d.parola }),
      codice: () => ({ html: codiceHtml(d), soluzione: d.parola }),
      conto: () => ({ html: `<p>${d.testo}</p>`, soluzione: String(d.ris) }),
      intruso: () => ({ html: `<div class="sf-griglia">${griglia(d, "span")}</div>`, soluzione: `${d.b} al posto ${d.dove + 1}, contando per righe` }),
      prova: () => ({ html: `<p>${esc(s.prova)}</p>`, soluzione: "" }),
      domanda: () => ({ html: `<p>${esc(s.domanda)}</p>`, soluzione: s.risposta })
    }[s.tipo]();
  }

  // la caccia compressa dentro il link: nessun server, e i posti non ci sono
  const flusso = async (b, x) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(x)).arrayBuffer());
  async function impacca(o){ const b = await flusso(new TextEncoder().encode(JSON.stringify(o)), new CompressionStream("deflate-raw")); return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  async function spacca(t){ const b = Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0)); return JSON.parse(new TextDecoder().decode(await flusso(b, new DecompressionStream("deflate-raw")))); }

  window.HGSfide = { TIPI, monta, carta, dati, impacca, spacca, semplice };
})();
