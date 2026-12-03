// tombola.js — Tombola di Natale (Banco & Giocatore) — lucianomanenti.com
// 100% client-side: codice partita deterministico (seed) per mazzo condiviso di 96 cartelle,
// verifica vincite dal Banco senza server, Smorfia Napoletana, sintesi vocale, salvataggio locale.

(function () {
    'use strict';

    // ─── COSTANTI ────────────────────────────────────────────────────────────
    var MAX_SERIE = 16;          // 16 serie da 6 cartelle = 96 cartelle numerate (1..96)
    var MAX_CARTELLE = MAX_SERIE * 6;
    var STORAGE_BANCO = 'tombola_banco_v1';
    var STORAGE_GIOCATORE = 'tombola_giocatore_v1';

    var PREMI = [
        { id: 'ambo',     label: 'Ambo',     n: 2 },
        { id: 'terno',    label: 'Terno',    n: 3 },
        { id: 'quaterna', label: 'Quaterna', n: 4 },
        { id: 'cinquina', label: 'Cinquina', n: 5 },
        { id: 'tombola',  label: 'Tombola',  n: 15 }
    ];

    var PEDINE = [
        { id: 'fagiolo',   label: 'Fagiolo',   cls: 'pedina-fagiolo' },
        { id: 'cece',      label: 'Cece',      cls: 'pedina-cece' },
        { id: 'mandarino', label: 'Mandarino', cls: 'pedina-mandarino' },
        { id: 'stella',    label: 'Stella',    cls: 'pedina-stella' },
        { id: 'rosso',     label: 'Segno',     cls: 'pedina-rosso' }
    ];

    // ─── SMORFIA NAPOLETANA (1..90) ──────────────────────────────────────────
    var SMORFIA = [
        '',
        "L'Italia",
        "'A piccerella (La bambina)",
        "'A jatta (La gatta)",
        "'O puorco (Il maiale)",
        "'A mano",
        "Chella ca guarda 'nterra",
        "'O vasetto (Il vaso)",
        "'A Maronna (La Madonna)",
        "'A figliata (La figliolanza)",
        "'E fasule (I fagioli)",
        "'E suricille (I topolini)",
        "'E surdate (I soldati)",
        "Sant'Antonio",
        "'O 'mbriaco (L'ubriaco)",
        "'O guaglione (Il ragazzo)",
        "'O culo (La fortuna)",
        "'A disgrazia",
        "'O sango (Il sangue)",
        "'A resata (La risata)",
        "'A festa",
        "'A femmena annura (La donna nuda)",
        "'O pazzo",
        "'O scemo",
        "'E guardie",
        "Natale",
        "Nanninella (Sant'Anna)",
        "'O cantero (Il vaso da notte)",
        "'E zzizze",
        "'O pate d'e ccriature",
        "'E ppalle d'o tenente",
        "'O padrone 'e casa",
        "'O capitone",
        "Ll'anne 'e Cristo",
        "'A capa (La testa)",
        "L'auciello (L'uccellino)",
        "'E castagnelle",
        "'O monaco",
        "'E mmazzate (Le botte)",
        "'A funa 'nganna",
        "'A paposcia",
        "'O curtiello (Il coltello)",
        "'O ccafè (Il caffè)",
        "Onna pereta fore 'o barcone",
        "'E ccancelle (Le carceri)",
        "'O vino bbuono",
        "'E denare (I soldi)",
        "'O muorto (Il morto)",
        "'O muorto che pparla",
        "'O piezz' 'e carne",
        "'O ppane (Il pane)",
        "'O ciardino (Il giardino)",
        "'A mamma",
        "'O viecchio (Il vecchio)",
        "'O cappiello (Il cappello)",
        "'A musica",
        "'A caruta (La caduta)",
        "'O scartellato (Il gobbo)",
        "'O paccotto (Il pacco)",
        "'E pile (I peli)",
        "'O lamiento (Il lamento)",
        "'O cacciatore",
        "'O muorto acciso",
        "'A sposa",
        "'A sciammeria (La marsina)",
        "'O chianto (Il pianto)",
        "'E ddoie zetelle",
        "'O totaro int'a chitarra",
        "'A zuppa cotta",
        "Sott'e 'ncoppa (Sottosopra)",
        "'O palazzo",
        "L'ommo 'e mmerda",
        "'A meraviglia",
        "'O spitale (L'ospedale)",
        "'A rotta (La grotta)",
        "Pullecenella (Pulcinella)",
        "'A funtana (La fontana)",
        "'E diavulille (I diavoletti)",
        "'A bella figliola",
        "'O mariuolo (Il ladro)",
        "'A vocca (La bocca)",
        "'E sciure (I fiori)",
        "'A tavula 'mbandita",
        "'O maletiempo (Il maltempo)",
        "'A chiesa",
        "Ll'aneme d'o Priatorio",
        "'A puteca (La bottega)",
        "'E perucchie",
        "'E casecavalle (I caciocavalli)",
        "'A vecchia",
        "'A paura"
    ];

    // ─── PRNG DETERMINISTICO (Mulberry32) ────────────────────────────────────
    function mulberry32(seed) {
        var a = seed >>> 0;
        return function () {
            a |= 0;
            a = (a + 0x6D2B79F5) | 0;
            var t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    function hashCodice(codiceStr) {
        var s = String(codiceStr || '0').trim().toUpperCase();
        var h = 2166136261 >>> 0;
        for (var i = 0; i < s.length; i++) {
            h ^= s.charCodeAt(i);
            h = Math.imul(h, 16777619) >>> 0;
        }
        return h || 1;
    }

    function shuffle(arr, rng) {
        for (var i = arr.length - 1; i > 0; i--) {
            var j = Math.floor(rng() * (i + 1));
            var tmp = arr[i];
            arr[i] = arr[j];
            arr[j] = tmp;
        }
        return arr;
    }

    // ─── GENERATORE SERIE AUTENTICA DA 6 CARTELLE (1..90) ────────────────────
    // Regole rispettate:
    // - Le 6 cartelle coprono tutti i 90 numeri (1..90) senza ripetizioni.
    // - Colonna 0: 1..9 (9 numeri), Colonne 1..7: 10..19 .. 70..79 (10), Colonna 8: 80..90 (11).
    // - Ogni cartella: 3 righe x 9 colonne, 5 numeri per riga (15 totali),
    //   almeno 1 numero per colonna (1..3), ordinati verticalmente in modo crescente.
    function generaSerie6(rng) {
        var colSizes = [9, 10, 10, 10, 10, 10, 10, 10, 11];
        var colNums = [];
        var start = 1;
        for (var c = 0; c < 9; c++) {
            var arr = [];
            for (var n = start; n < start + colSizes[c]; n++) arr.push(n);
            shuffle(arr, rng);
            colNums.push(arr);
            start += colSizes[c];
        }

        // 1. Quanti numeri di ciascuna colonna c vanno in ciascuna cartella k (1..3)
        // Ogni cartella parte con 1 numero per colonna (9 numeri); restano 6 numeri extra
        // da distribuire su ciascuna cartella (36 extra totali, pari a sum(colSizes - 6)).
        var counts;
        var extraCol = colSizes.map(function (s) { return s - 6; }); // [3,4,4,4,4,4,4,4,5]

        while (true) {
            counts = [];
            for (var k = 0; k < 6; k++) counts.push([1, 1, 1, 1, 1, 1, 1, 1, 1]);
            var cardRem = [6, 6, 6, 6, 6, 6];
            var ok = true;

            // Ordina colonne per extra decrescente per facilitare la distribuzione
            var colOrder = [8, 1, 2, 3, 4, 5, 6, 7, 0];
            shuffle(colOrder, rng);
            colOrder.sort(function (a, b) { return extraCol[b] - extraCol[a]; });

            for (var ci = 0; ci < 9; ci++) {
                var col = colOrder[ci];
                var need = extraCol[col];
                for (var step = 0; step < need; step++) {
                    // Scegli tra le cartelle che hanno ancora posto (cardRem > 0 e counts[k][col] < 3)
                    var cands = [];
                    for (var kk = 0; kk < 6; kk++) {
                        if (cardRem[kk] > 0 && counts[kk][col] < 3) cands.push(kk);
                    }
                    if (!cands.length) { ok = false; break; }
                    // Favorisci leggermente cartelle con piu' cardRem per evitare vicoli ciechi
                    cands.sort(function (a, b) {
                        return (cardRem[b] - cardRem[a]) || (rng() - 0.5);
                    });
                    var maxRem = cardRem[cands[0]];
                    var top = cands.filter(function (x) { return cardRem[x] >= maxRem - 1; });
                    var pick = top[Math.floor(rng() * top.length)];
                    counts[pick][col]++;
                    cardRem[pick]--;
                }
                if (!ok) break;
            }
            if (ok) break;
        }

        // 2. Per ogni cartella, assegna i numeri alle 3 righe rispettando 5 numeri per riga
        var cards = [];
        var colCursor = [0, 0, 0, 0, 0, 0, 0, 0, 0];

        for (var cardIdx = 0; cardIdx < 6; cardIdx++) {
            var cCounts = counts[cardIdx];
            var grid = [
                [0, 0, 0, 0, 0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0, 0, 0, 0, 0]
            ];

            // Assegna quali righe (0,1,2) sono occupate in ogni colonna
            var rowSlots;
            while (true) {
                rowSlots = [];
                var rowTot = [0, 0, 0];
                var valid = true;

                // Prima piazza le colonne da 3 (tutte e 3 le righe)
                for (var c3 = 0; c3 < 9; c3++) {
                    if (cCounts[c3] === 3) {
                        rowSlots[c3] = [0, 1, 2];
                        rowTot[0]++; rowTot[1]++; rowTot[2]++;
                    }
                }
                // Poi colonne da 2 (scegli 2 righe tra quelle con meno numeri)
                var cols2 = [];
                for (var c2 = 0; c2 < 9; c2++) if (cCounts[c2] === 2) cols2.push(c2);
                shuffle(cols2, rng);
                for (var i2 = 0; i2 < cols2.length; i2++) {
                    var cc2 = cols2[i2];
                    var pairs = [[0, 1], [0, 2], [1, 2]].filter(function (p) {
                        return rowTot[p[0]] < 5 && rowTot[p[1]] < 5;
                    });
                    if (!pairs.length) { valid = false; break; }
                    pairs.sort(function (a, b) {
                        var sa = rowTot[a[0]] + rowTot[a[1]];
                        var sb = rowTot[b[0]] + rowTot[b[1]];
                        return (sa - sb) || (rng() - 0.5);
                    });
                    var minS = rowTot[pairs[0][0]] + rowTot[pairs[0][1]];
                    var bestPairs = pairs.filter(function (p) { return rowTot[p[0]] + rowTot[p[1]] === minS; });
                    var chosenP = bestPairs[Math.floor(rng() * bestPairs.length)];
                    rowSlots[cc2] = chosenP;
                    rowTot[chosenP[0]]++;
                    rowTot[chosenP[1]]++;
                }
                if (!valid) continue;

                // Infine colonne da 1 (riempiono esattamente le righe fino a 5)
                var cols1 = [];
                for (var c1 = 0; c1 < 9; c1++) if (cCounts[c1] === 1) cols1.push(c1);
                shuffle(cols1, rng);
                var needRows = [];
                for (var r = 0; r < 3; r++) {
                    for (var rep = rowTot[r]; rep < 5; rep++) needRows.push(r);
                }
                if (needRows.length !== cols1.length) continue;
                shuffle(needRows, rng);
                for (var i1 = 0; i1 < cols1.length; i1++) {
                    rowSlots[cols1[i1]] = [needRows[i1]];
                }
                break;
            }

            // Riempi i numeri della cartella ordinati verticalmente
            for (var colI = 0; colI < 9; colI++) {
                var cnt = cCounts[colI];
                var slice = colNums[colI].slice(colCursor[colI], colCursor[colI] + cnt);
                colCursor[colI] += cnt;
                slice.sort(function (a, b) { return a - b; });
                var rows = rowSlots[colI].slice().sort(function (a, b) { return a - b; });
                for (var j = 0; j < cnt; j++) {
                    grid[rows[j]][colI] = slice[j];
                }
            }
            cards.push(grid);
        }

        return cards;
    }

    // Genera il mazzo deterministico completo (96 cartelle) per un dato codice partita
    var _cacheCodice = null;
    var _cacheMazzo = null;

    function getMazzo(codice) {
        var norm = normalizzaCodice(codice);
        if (_cacheCodice === norm && _cacheMazzo) return _cacheMazzo;
        var rng = mulberry32(hashCodice(norm));
        var mazzo = [];
        for (var s = 0; s < MAX_SERIE; s++) {
            var serie = generaSerie6(rng);
            for (var i = 0; i < 6; i++) mazzo.push(serie[i]);
        }
        _cacheCodice = norm;
        _cacheMazzo = mazzo;
        return mazzo;
    }

    function getCartella(codice, numero1Based) {
        var idx = parseInt(numero1Based, 10) - 1;
        if (isNaN(idx) || idx < 0 || idx >= MAX_CARTELLE) return null;
        return getMazzo(codice)[idx];
    }

    function normalizzaCodice(c) {
        var s = String(c || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
        return s || '2026';
    }

    function generaCodiceCasuale() {
        return String(1000 + Math.floor(Math.random() * 9000));
    }

    // Parsing stringa numeri cartella: es. "1,2,3" o "4-6" o "1, 4-6, 12"
    function parseNumeriCartelle(str) {
        var out = [];
        var seen = {};
        var parti = String(str || '').split(/[\s,;]+/);
        for (var i = 0; i < parti.length; i++) {
            var p = parti[i].trim();
            if (!p) continue;
            var m = p.match(/^(\d+)-(\d+)$/);
            if (m) {
                var a = Math.max(1, Math.min(MAX_CARTELLE, parseInt(m[1], 10)));
                var b = Math.max(1, Math.min(MAX_CARTELLE, parseInt(m[2], 10)));
                var lo = Math.min(a, b), hi = Math.max(a, b);
                for (var k = lo; k <= hi && out.length < 6; k++) {
                    if (!seen[k]) { seen[k] = true; out.push(k); }
                }
            } else if (/^\d+$/.test(p)) {
                var num = parseInt(p, 10);
                if (num >= 1 && num <= MAX_CARTELLE && !seen[num] && out.length < 6) {
                    seen[num] = true;
                    out.push(num);
                }
            }
        }
        return out;
    }

    // Calcola il miglior premio ottenuto su una cartella dato un set di numeri segnati/estratti
    function valutaCartella(grid, setNumeri) {
        var tot = 0;
        var maxRiga = 0;
        var perRiga = [0, 0, 0];
        for (var r = 0; r < 3; r++) {
            for (var c = 0; c < 9; c++) {
                var v = grid[r][c];
                if (v && setNumeri[v]) {
                    perRiga[r]++;
                    tot++;
                }
            }
            if (perRiga[r] > maxRiga) maxRiga = perRiga[r];
        }
        var premio = null;
        if (tot === 15) premio = 'TOMBOLA!';
        else if (maxRiga === 5) premio = 'Cinquina!';
        else if (maxRiga === 4) premio = 'Quaterna!';
        else if (maxRiga === 3) premio = 'Terno!';
        else if (maxRiga === 2) premio = 'Ambo!';
        return { totale: tot, maxRiga: maxRiga, perRiga: perRiga, premio: premio };
    }

    // Esporta le funzioni core per test in Node.js (senza DOM)
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = {
            SMORFIA: SMORFIA,
            MAX_CARTELLE: MAX_CARTELLE,
            getMazzo: getMazzo,
            getCartella: getCartella,
            parseNumeriCartelle: parseNumeriCartelle,
            valutaCartella: valutaCartella
        };
        return;
    }

    // ─── AUDIO LEGGERO (Web Audio API) ───────────────────────────────────────
    var _audioCtx = null;
    function playTone(freq, dur, type, vol) {
        if (window.audioMuted) return;
        try {
            var AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return;
            if (!_audioCtx) _audioCtx = new AC();
            if (_audioCtx.state === 'suspended') _audioCtx.resume();
            var osc = _audioCtx.createOscillator();
            var gain = _audioCtx.createGain();
            osc.type = type || 'sine';
            osc.frequency.setValueAtTime(freq, _audioCtx.currentTime);
            gain.gain.setValueAtTime(vol || 0.12, _audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, _audioCtx.currentTime + (dur || 0.12));
            osc.connect(gain);
            gain.connect(_audioCtx.destination);
            osc.start();
            osc.stop(_audioCtx.currentTime + (dur || 0.12));
        } catch (e) { }
    }

    function suonoEstrazione() {
        playTone(520, 0.08, 'triangle', 0.14);
        setTimeout(function () { playTone(740, 0.14, 'sine', 0.12); }, 65);
    }

    function suonoFagiolo(messo) {
        playTone(messo ? 420 : 280, 0.07, 'triangle', 0.10);
    }

    function suonoPremio() {
        playTone(523, 0.10, 'sine', 0.12);
        setTimeout(function () { playTone(659, 0.10, 'sine', 0.12); }, 90);
        setTimeout(function () { playTone(784, 0.18, 'sine', 0.14); }, 180);
    }

    // ─── SINTESI VOCALE (Web Speech API) ─────────────────────────────────────
    var _voceIt = null;
    function cercaVoceIt() {
        if (!('speechSynthesis' in window)) return null;
        var voices = window.speechSynthesis.getVoices();
        for (var i = 0; i < voices.length; i++) {
            if (voices[i].lang && voices[i].lang.toLowerCase().indexOf('it') === 0) {
                return voices[i];
            }
        }
        return null;
    }
    if ('speechSynthesis' in window) {
        _voceIt = cercaVoceIt();
        window.speechSynthesis.onvoiceschanged = function () { _voceIt = cercaVoceIt(); };
    }

    function pronunciaNumero(n, conSmorfia) {
        if (!('speechSynthesis' in window) || window.audioMuted) return;
        try {
            window.speechSynthesis.cancel();
            var testo = String(n);
            if (conSmorfia && SMORFIA[n]) {
                testo += ', ' + SMORFIA[n].replace(/\([^)]*\)/g, '').trim();
            }
            var utt = new SpeechSynthesisUtterance(testo);
            utt.lang = 'it-IT';
            utt.rate = 0.95;
            if (_voceIt) utt.voice = _voceIt;
            window.speechSynthesis.speak(utt);
        } catch (e) { }
    }

    // ─── STATO APPLICAZIONE ──────────────────────────────────────────────────
    var statoBanco = null;
    var statoGiocatore = null;
    var _toastTimer = null;

    function nuovoStatoBanco(codice) {
        return {
            codice: normalizzaCodice(codice || generaCodiceCasuale()),
            estratti: [],          // in ordine di estrazione
            premi: { ambo: false, terno: false, quaterna: false, cinquina: false, tombola: false },
            smorfia: true,
            voce: false,
            manuale: false,
            prossimaCartella: 1    // contatore per distribuzione ordinata ai parenti
        };
    }

    function nuovoStatoGiocatore(codice, cartelleNums, pedina) {
        return {
            codice: normalizzaCodice(codice || generaCodiceCasuale()),
            cartelle: cartelleNums || [1, 2],
            segnati: {},           // mappa "num" -> true (i numeri segnati dal giocatore)
            pedina: pedina || 'fagiolo'
        };
    }

    function salvaBanco() {
        if (!statoBanco) return;
        try { localStorage.setItem(STORAGE_BANCO, JSON.stringify(statoBanco)); } catch (e) { }
    }

    function caricaBanco() {
        try {
            var raw = localStorage.getItem(STORAGE_BANCO);
            if (!raw) return null;
            var obj = JSON.parse(raw);
            if (obj && obj.codice && Array.isArray(obj.estratti)) return obj;
        } catch (e) { }
        return null;
    }

    function salvaGiocatore() {
        if (!statoGiocatore) return;
        try { localStorage.setItem(STORAGE_GIOCATORE, JSON.stringify(statoGiocatore)); } catch (e) { }
    }

    function caricaGiocatore() {
        try {
            var raw = localStorage.getItem(STORAGE_GIOCATORE);
            if (!raw) return null;
            var obj = JSON.parse(raw);
            if (obj && obj.codice && Array.isArray(obj.cartelle) && obj.cartelle.length) return obj;
        } catch (e) { }
        return null;
    }

    // ─── HELPER DOM ──────────────────────────────────────────────────────────
    function $(id) { return document.getElementById(id); }

    function mostraToast(msg) {
        var el = $('toast');
        if (!el) return;
        el.textContent = msg;
        el.classList.add('visibile');
        clearTimeout(_toastTimer);
        _toastTimer = setTimeout(function () { el.classList.remove('visibile'); }, 2400);
    }

    function mostraVista(idVista) {
        var viste = ['vista-home', 'vista-banco', 'vista-setup-giocatore', 'vista-giocatore'];
        for (var i = 0; i < viste.length; i++) {
            var el = $(viste[i]);
            if (el) el.style.display = (viste[i] === idVista) ? '' : 'none';
        }
        window.scrollTo(0, 0);
    }

    function apriModale(idModale) {
        var m = $(idModale);
        if (m) m.classList.add('aperta');
    }

    function chiudiModale(idModale) {
        var m = $(idModale);
        if (m) m.classList.remove('aperta');
    }

    // ─── VISTA HOME ──────────────────────────────────────────────────────────
    function aggiornaHome() {
        var b = caricaBanco();
        var g = caricaGiocatore();
        var boxRiprendi = $('box-riprendi');
        var btnRipBanco = $('btn-riprendi-banco');
        var btnRipGioc = $('btn-riprendi-giocatore');

        var haQualcosa = false;
        if (b && b.estratti.length > 0 && b.estratti.length < 90) {
            btnRipBanco.style.display = '';
            btnRipBanco.textContent = 'Riprendi Banco (Partita ' + b.codice + ' · ' + b.estratti.length + '/90)';
            haQualcosa = true;
        } else {
            btnRipBanco.style.display = 'none';
        }

        if (g && g.cartelle.length > 0) {
            var nSegni = Object.keys(g.segnati || {}).length;
            btnRipGioc.style.display = '';
            btnRipGioc.textContent = 'Riprendi Cartelle (Partita ' + g.codice + ' · #' + g.cartelle.join(', #') + (nSegni ? ' · ' + nSegni + ' segni' : '') + ')';
            haQualcosa = true;
        } else {
            btnRipGioc.style.display = 'none';
        }

        boxRiprendi.style.display = haQualcosa ? '' : 'none';
    }

    // ─── VISTA BANCO ─────────────────────────────────────────────────────────
    function entraBanco(riprendi) {
        var salvato = riprendi ? caricaBanco() : null;
        statoBanco = salvato || nuovoStatoBanco();
        salvaBanco();
        costruisciTabellone();
        aggiornaVistaBanco();
        mostraVista('vista-banco');
    }

    // Costruisce il tabellone 1..90 diviso nei 6 riquadri classici da 15 numeri
    function costruisciTabellone() {
        var cont = $('tabellone-grid');
        cont.innerHTML = '';
        // I 6 riquadri classici del tabellone:
        // Riquadro 0: righe 0..2, col 0..4 (1-5, 11-15, 21-25)
        // Riquadro 1: righe 0..2, col 5..9 (6-10, 16-20, 26-30)
        // Riquadro 2: righe 3..5, col 0..4 (31-35, 41-45, 51-55)
        // Riquadro 3: righe 3..5, col 5..9 (36-40, 46-50, 56-60)
        // Riquadro 4: righe 6..8, col 0..4 (61-65, 71-75, 81-85)
        // Riquadro 5: righe 6..8, col 5..9 (66-70, 76-80, 86-90)
        for (var q = 0; q < 6; q++) {
            var blocco = document.createElement('div');
            blocco.className = 'tabellone-cartella';
            var rBase = Math.floor(q / 2) * 3;
            var cBase = (q % 2) * 5;
            for (var r = 0; r < 3; r++) {
                for (var c = 0; c < 5; c++) {
                    var num = (rBase + r) * 10 + (cBase + c) + 1;
                    var cella = document.createElement('button');
                    cella.type = 'button';
                    cella.className = 'tab-num';
                    cella.id = 'tab-n-' + num;
                    cella.textContent = num;
                    cella.dataset.num = num;
                    cella.addEventListener('click', onClickNumeroTabellone);
                    blocco.appendChild(cella);
                }
            }
            cont.appendChild(blocco);
        }
    }

    function onClickNumeroTabellone(e) {
        if (!statoBanco) return;
        var num = parseInt(e.currentTarget.dataset.num, 10);
        var idx = statoBanco.estratti.indexOf(num);

        if (!statoBanco.manuale) {
            // In modalita' estrazione digitale, cliccare un numero gia' uscito ne rilegge la Smorfia
            if (idx !== -1) {
                mostraNumeroCorrente(num, false);
                if (statoBanco.voce) pronunciaNumero(num, statoBanco.smorfia);
            } else {
                mostraToast('Attiva "Sacchetto vero" per segnare numeri a mano');
            }
            return;
        }

        // Modalita' manuale (sacchetto di legno vero)
        if (idx === -1) {
            statoBanco.estratti.push(num);
            suonoEstrazione();
            if (statoBanco.voce) pronunciaNumero(num, statoBanco.smorfia);
        } else {
            statoBanco.estratti.splice(idx, 1);
            suonoFagiolo(false);
        }
        salvaBanco();
        aggiornaVistaBanco(true);
    }

    function estraiProssimoNumero() {
        if (!statoBanco) return;
        if (statoBanco.estratti.length >= 90) {
            mostraToast('Tutti i 90 numeri sono stati estratti!');
            return;
        }
        var presenti = {};
        for (var i = 0; i < statoBanco.estratti.length; i++) presenti[statoBanco.estratti[i]] = true;
        var rimasti = [];
        for (var n = 1; n <= 90; n++) if (!presenti[n]) rimasti.push(n);
        var scelto = rimasti[Math.floor(Math.random() * rimasti.length)];
        statoBanco.estratti.push(scelto);
        salvaBanco();
        suonoEstrazione();
        aggiornaVistaBanco(true);
        if (statoBanco.voce) pronunciaNumero(scelto, statoBanco.smorfia);
    }

    function mostraNumeroCorrente(num, anima) {
        var boxNum = $('bussolotto-num');
        var boxSmorfia = $('bussolotto-smorfia');
        if (!num) {
            boxNum.textContent = '—';
            boxSmorfia.textContent = 'Premi "Estrai numero" per iniziare';
            return;
        }
        boxNum.textContent = num;
        if (anima) {
            boxNum.classList.remove('pop');
            void boxNum.offsetWidth;
            boxNum.classList.add('pop');
        }
        if (statoBanco && statoBanco.smorfia) {
            boxSmorfia.textContent = SMORFIA[num] || '';
            boxSmorfia.style.display = '';
        } else {
            boxSmorfia.textContent = '';
            boxSmorfia.style.display = 'none';
        }
    }

    function aggiornaVistaBanco(animaUltimo) {
        if (!statoBanco) return;
        $('banco-codice').textContent = statoBanco.codice;
        $('banco-contatore').textContent = statoBanco.estratti.length + ' / 90';

        // Opzioni toggle
        $('chk-smorfia').checked = !!statoBanco.smorfia;
        $('chk-voce').checked = !!statoBanco.voce;
        $('chk-manuale').checked = !!statoBanco.manuale;
        $('btn-estrai').disabled = (statoBanco.estratti.length >= 90);
        $('btn-estrai').style.display = statoBanco.manuale ? 'none' : '';
        $('hint-manuale').style.display = statoBanco.manuale ? '' : 'none';

        // Numero corrente
        var ultimo = statoBanco.estratti.length ? statoBanco.estratti[statoBanco.estratti.length - 1] : null;
        mostraNumeroCorrente(ultimo, !!animaUltimo);

        // Ultimi 5 numeri precedenti
        var ultimiEl = $('ultimi-estratti');
        ultimiEl.innerHTML = '';
        var start = Math.max(0, statoBanco.estratti.length - 6);
        var fine = Math.max(0, statoBanco.estratti.length - 1);
        for (var i = fine - 1; i >= start; i--) {
            var chip = document.createElement('span');
            chip.className = 'chip-ultimo';
            chip.textContent = statoBanco.estratti[i];
            ultimiEl.appendChild(chip);
        }
        if (!ultimiEl.children.length) {
            var vuoto = document.createElement('span');
            vuoto.className = 'ultimi-vuoto';
            vuoto.textContent = 'Nessun numero precedente';
            ultimiEl.appendChild(vuoto);
        }

        // Aggiorna celle tabellone
        var setEstratti = {};
        for (var e = 0; e < statoBanco.estratti.length; e++) setEstratti[statoBanco.estratti[e]] = true;
        for (var n = 1; n <= 90; n++) {
            var cella = $('tab-n-' + n);
            if (!cella) continue;
            cella.classList.toggle('estratto', !!setEstratti[n]);
            cella.classList.toggle('ultimo', n === ultimo);
        }

        // Premi
        for (var p = 0; p < PREMI.length; p++) {
            var pid = PREMI[p].id;
            var btnP = $('premio-' + pid);
            if (btnP) btnP.classList.toggle('vinto', !!statoBanco.premi[pid]);
        }
    }

    // ─── MODALE ASSEGNA CARTELLE (BANCO) ─────────────────────────────────────
    function apriModaleAssegna() {
        if (!statoBanco) return;
        $('assegna-codice-lbl').textContent = statoBanco.codice;
        aggiornaAnteprimaAssegna();
        apriModale('modale-assegna');
    }

    function aggiornaAnteprimaAssegna() {
        if (!statoBanco) return;
        var quante = parseInt($('assegna-quante').value, 10) || 2;
        var da = statoBanco.prossimaCartella || 1;
        if (da > MAX_CARTELLE) da = 1;
        var a = Math.min(MAX_CARTELLE, da + quante - 1);
        var nums = [];
        for (var k = da; k <= a; k++) nums.push(k);

        var rangeTxt = nums.length === 1 ? ('#' + nums[0]) : ('#' + nums[0] + ' – #' + nums[nums.length - 1]);
        $('assegna-range').textContent = rangeTxt;

        var baseUrl = window.location.origin + window.location.pathname;
        var link = baseUrl + '?p=' + encodeURIComponent(statoBanco.codice) + '&c=' + nums.join(',');
        $('assegna-link').value = link;

        var msgWa = 'Giochiamo a Tombola! Ecco le tue cartelle (' + rangeTxt + ') per la partita ' + statoBanco.codice + ': ' + link;
        $('btn-assegna-wa').href = 'https://wa.me/?text=' + encodeURIComponent(msgWa);
    }

    function avanzaContatoreAssegna() {
        if (!statoBanco) return;
        var quante = parseInt($('assegna-quante').value, 10) || 2;
        statoBanco.prossimaCartella = (statoBanco.prossimaCartella || 1) + quante;
        if (statoBanco.prossimaCartella > MAX_CARTELLE) statoBanco.prossimaCartella = 1;
        salvaBanco();
        aggiornaAnteprimaAssegna();
    }

    // ─── MODALE VERIFICA CARTELLA (BANCO) ────────────────────────────────────
    function apriModaleVerifica() {
        if (!statoBanco) return;
        $('verifica-codice-lbl').textContent = statoBanco.codice;
        $('verifica-input').value = '';
        $('verifica-risultato').innerHTML = '<p class="verifica-hint">Inserisci il numero di cartella (1–' + MAX_CARTELLE + ') dichiarato dal giocatore.</p>';
        apriModale('modale-verifica');
        setTimeout(function () { $('verifica-input').focus(); }, 100);
    }

    function eseguiVerificaCartella() {
        if (!statoBanco) return;
        var num = parseInt($('verifica-input').value, 10);
        var out = $('verifica-risultato');
        if (isNaN(num) || num < 1 || num > MAX_CARTELLE) {
            out.innerHTML = '<p class="verifica-err">Inserisci un numero valido da 1 a ' + MAX_CARTELLE + '.</p>';
            return;
        }
        var grid = getCartella(statoBanco.codice, num);
        var setEstratti = {};
        for (var i = 0; i < statoBanco.estratti.length; i++) setEstratti[statoBanco.estratti[i]] = true;
        var evalRes = valutaCartella(grid, setEstratti);

        var statoTxt = evalRes.premio
            ? ('Risultato valido: <strong>' + evalRes.premio + '</strong> (' + evalRes.totale + '/15 numeri usciti)')
            : ('Nessun premio ancora (' + evalRes.totale + '/15 numeri usciti, max ' + evalRes.maxRiga + ' su una riga)');

        out.innerHTML = '';
        var banner = document.createElement('div');
        banner.className = 'verifica-esito ' + (evalRes.premio ? 'ok' : 'no');
        banner.innerHTML = statoTxt;
        out.appendChild(banner);

        out.appendChild(creaElementoCartella(num, grid, setEstratti, true, 'rosso'));
    }

    // ─── SETUP GIOCATORE ─────────────────────────────────────────────────────
    function apriSetupGiocatore(codicePrecompilato, cartellePrecompilate) {
        $('input-codice-partita').value = codicePrecompilato || '';
        $('input-quante-cartelle').value = '2';
        $('input-numeri-cartelle').value = cartellePrecompilate || '';
        mostraVista('vista-setup-giocatore');
    }

    function avviaGiocatoreDaSetup() {
        var codiceRaw = $('input-codice-partita').value.trim();
        var numeriRaw = $('input-numeri-cartelle').value.trim();
        var quante = Math.max(1, Math.min(6, parseInt($('input-quante-cartelle').value, 10) || 2));

        var codice = codiceRaw ? normalizzaCodice(codiceRaw) : generaCodiceCasuale();
        var cartelle;
        if (numeriRaw) {
            cartelle = parseNumeriCartelle(numeriRaw);
            if (!cartelle.length) {
                mostraToast('Numeri cartella non validi (usa es. 1, 2, 3 oppure 4-6)');
                return;
            }
        } else {
            // Sceglie una serie casuale (es. 1..6, 7..12, ...) e prende le prime `quante` cartelle
            var serieIdx = Math.floor(Math.random() * MAX_SERIE);
            var base = serieIdx * 6 + 1;
            cartelle = [];
            for (var i = 0; i < quante; i++) cartelle.push(base + i);
        }

        var pedinaPrev = (statoGiocatore && statoGiocatore.pedina) || 'fagiolo';
        statoGiocatore = nuovoStatoGiocatore(codice, cartelle, pedinaPrev);
        salvaGiocatore();
        renderVistaGiocatore();
        mostraVista('vista-giocatore');
    }

    // ─── VISTA GIOCATORE ─────────────────────────────────────────────────────
    function creaElementoCartella(numeroCartella, grid, setSegnati, solaLettura, pedinaId) {
        var card = document.createElement('div');
        card.className = 'cartella-box' + (solaLettura ? ' cartella-verifica' : '');

        var header = document.createElement('div');
        header.className = 'cartella-header';

        var titolo = document.createElement('span');
        titolo.className = 'cartella-titolo';
        titolo.textContent = 'Cartella #' + numeroCartella;
        header.appendChild(titolo);

        var evalRes = valutaCartella(grid, setSegnati);
        var badge = document.createElement('span');
        badge.className = 'cartella-badge' + (evalRes.premio ? ' attivo' : '');
        badge.textContent = evalRes.premio ? (evalRes.premio + ' (' + evalRes.totale + '/15)') : (evalRes.totale + '/15');
        header.appendChild(badge);

        card.appendChild(header);

        var tabella = document.createElement('div');
        tabella.className = 'cartella-griglia';

        var pedinaCls = 'pedina-fagiolo';
        for (var p = 0; p < PEDINE.length; p++) {
            if (PEDINE[p].id === pedinaId) { pedinaCls = PEDINE[p].cls; break; }
        }

        for (var r = 0; r < 3; r++) {
            var rigaCompleta = (evalRes.perRiga[r] === 5);
            for (var c = 0; c < 9; c++) {
                var val = grid[r][c];
                var cella = document.createElement(solaLettura || !val ? 'div' : 'button');
                if (!solaLettura && val) cella.type = 'button';
                cella.className = 'cartella-cella' + (val ? ' con-numero' : ' vuota');
                if (rigaCompleta && val) cella.classList.add('riga-cinquina');

                if (val) {
                    var spanN = document.createElement('span');
                    spanN.className = 'cella-valore';
                    spanN.textContent = val;
                    cella.appendChild(spanN);

                    if (setSegnati[val]) {
                        cella.classList.add('segnata', pedinaCls);
                    }

                    if (!solaLettura) {
                        cella.dataset.num = val;
                        cella.addEventListener('click', onClickCellaGiocatore);
                    }
                }
                tabella.appendChild(cella);
            }
        }

        card.appendChild(tabella);
        return card;
    }

    function onClickCellaGiocatore(e) {
        if (!statoGiocatore) return;
        var num = parseInt(e.currentTarget.dataset.num, 10);
        if (!num) return;

        // Controlla se questo click fa scattare un nuovo premio
        var primaMax = migliorLivelloGiocatore();

        if (statoGiocatore.segnati[num]) {
            delete statoGiocatore.segnati[num];
            suonoFagiolo(false);
        } else {
            statoGiocatore.segnati[num] = true;
            suonoFagiolo(true);
        }
        salvaGiocatore();
        renderVistaGiocatore();

        var dopoMax = migliorLivelloGiocatore();
        if (dopoMax > primaMax && dopoMax >= 2) {
            suonoPremio();
        }
    }

    function migliorLivelloGiocatore() {
        if (!statoGiocatore) return 0;
        var best = 0;
        for (var i = 0; i < statoGiocatore.cartelle.length; i++) {
            var g = getCartella(statoGiocatore.codice, statoGiocatore.cartelle[i]);
            if (!g) continue;
            var res = valutaCartella(g, statoGiocatore.segnati);
            var score = res.totale === 15 ? 15 : res.maxRiga;
            if (score > best) best = score;
        }
        return best;
    }

    function renderVistaGiocatore() {
        if (!statoGiocatore) return;
        $('giocatore-codice').textContent = statoGiocatore.codice;
        $('giocatore-elenco-cartelle').textContent = statoGiocatore.cartelle.map(function (n) { return '#' + n; }).join(', ');

        // Selettore pedine
        var selPedina = $('select-pedina');
        if (selPedina) selPedina.value = statoGiocatore.pedina || 'fagiolo';

        var cont = $('contenitore-cartelle');
        cont.innerHTML = '';
        for (var i = 0; i < statoGiocatore.cartelle.length; i++) {
            var numC = statoGiocatore.cartelle[i];
            var grid = getCartella(statoGiocatore.codice, numC);
            if (!grid) continue;
            cont.appendChild(creaElementoCartella(numC, grid, statoGiocatore.segnati, false, statoGiocatore.pedina));
        }
    }

    // ─── PARAMETRI URL (?p=4827&c=1,2,3) ─────────────────────────────────────
    function controllaParametriUrl() {
        try {
            var params = new URLSearchParams(window.location.search);
            var p = params.get('p');
            var c = params.get('c');
            if (p && c) {
                var nums = parseNumeriCartelle(c);
                if (nums.length) {
                    var codiceNorm = normalizzaCodice(p);
                    var salvato = caricaGiocatore();
                    // Se il giocatore ha gia' esattamente questa partita e queste cartelle salvate, mantieni i suoi segni!
                    if (salvato && salvato.codice === codiceNorm && salvato.cartelle.join(',') === nums.join(',')) {
                        statoGiocatore = salvato;
                    } else {
                        var pedinaPrev = (salvato && salvato.pedina) || 'fagiolo';
                        statoGiocatore = nuovoStatoGiocatore(codiceNorm, nums, pedinaPrev);
                        salvaGiocatore();
                    }
                    renderVistaGiocatore();
                    mostraVista('vista-giocatore');
                    return true;
                }
            } else if (p) {
                apriSetupGiocatore(normalizzaCodice(p), '');
                return true;
            }
        } catch (e) { }
        return false;
    }

    // ─── INIZIALIZZAZIONE EVENTI ─────────────────────────────────────────────
    function init() {
        if (typeof window.initAudioToggle === 'function') {
            window.initAudioToggle('#btn-audio');
        }

        // Home
        $('btn-scegli-banco').addEventListener('click', function () {
            var salvato = caricaBanco();
            if (salvato && salvato.estratti.length > 0 && salvato.estratti.length < 90) {
                entraBanco(true);
            } else {
                entraBanco(false);
            }
        });
        $('btn-scegli-giocatore').addEventListener('click', function () {
            apriSetupGiocatore('', '');
        });
        $('btn-riprendi-banco').addEventListener('click', function () { entraBanco(true); });
        $('btn-riprendi-giocatore').addEventListener('click', function () {
            statoGiocatore = caricaGiocatore();
            if (statoGiocatore) {
                renderVistaGiocatore();
                mostraVista('vista-giocatore');
            }
        });

        // Banco
        $('btn-estrai').addEventListener('click', estraiProssimoNumero);
        $('chk-smorfia').addEventListener('change', function (e) {
            statoBanco.smorfia = e.target.checked;
            salvaBanco();
            aggiornaVistaBanco(false);
        });
        $('chk-voce').addEventListener('change', function (e) {
            statoBanco.voce = e.target.checked;
            salvaBanco();
            if (statoBanco.voce && statoBanco.estratti.length) {
                pronunciaNumero(statoBanco.estratti[statoBanco.estratti.length - 1], statoBanco.smorfia);
            }
        });
        $('chk-manuale').addEventListener('change', function (e) {
            statoBanco.manuale = e.target.checked;
            salvaBanco();
            aggiornaVistaBanco(false);
        });

        // Premi cliccabili
        for (var p = 0; p < PREMI.length; p++) {
            (function (pid) {
                var btn = $('premio-' + pid);
                if (!btn) return;
                btn.addEventListener('click', function () {
                    statoBanco.premi[pid] = !statoBanco.premi[pid];
                    if (statoBanco.premi[pid]) suonoPremio();
                    salvaBanco();
                    aggiornaVistaBanco(false);
                });
            })(PREMI[p].id);
        }

        $('btn-assegna').addEventListener('click', apriModaleAssegna);
        $('assegna-quante').addEventListener('change', aggiornaAnteprimaAssegna);
        $('btn-assegna-copia').addEventListener('click', function () {
            var inp = $('assegna-link');
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(inp.value).then(function () {
                    mostraToast('Link copiato! Passa al prossimo giocatore');
                    avanzaContatoreAssegna();
                }).catch(function () {
                    inp.select();
                    document.execCommand('copy');
                    mostraToast('Link copiato!');
                    avanzaContatoreAssegna();
                });
            } else {
                inp.select();
                document.execCommand('copy');
                mostraToast('Link copiato!');
                avanzaContatoreAssegna();
            }
        });
        $('btn-assegna-wa').addEventListener('click', function () {
            setTimeout(avanzaContatoreAssegna, 300);
        });
        $('btn-assegna-prossimo').addEventListener('click', function () {
            avanzaContatoreAssegna();
            mostraToast('Cartelle assegnate, pronte le successive');
        });
        $('btn-assegna-reset').addEventListener('click', function () {
            statoBanco.prossimaCartella = 1;
            salvaBanco();
            aggiornaAnteprimaAssegna();
            mostraToast('Contatore cartelle riportato a #1');
        });

        $('btn-verifica').addEventListener('click', apriModaleVerifica);
        $('btn-verifica-go').addEventListener('click', eseguiVerificaCartella);
        $('verifica-input').addEventListener('keydown', function (e) {
            if (e.key === 'Enter') eseguiVerificaCartella();
        });

        $('btn-nuova-banco').addEventListener('click', function () {
            if (!statoBanco || statoBanco.estratti.length === 0 || window.confirm('Vuoi iniziare una nuova partita del Banco con un nuovo codice?')) {
                statoBanco = nuovoStatoBanco();
                salvaBanco();
                aggiornaVistaBanco(false);
                mostraToast('Nuova partita ' + statoBanco.codice + ' pronta!');
            }
        });
        $('btn-home-banco').addEventListener('click', function () {
            aggiornaHome();
            mostraVista('vista-home');
        });

        // Setup Giocatore
        $('btn-inizia-giocatore').addEventListener('click', avviaGiocatoreDaSetup);
        $('btn-indietro-setup').addEventListener('click', function () {
            aggiornaHome();
            mostraVista('vista-home');
        });
        $('input-codice-partita').addEventListener('keydown', function (e) {
            if (e.key === 'Enter') avviaGiocatoreDaSetup();
        });
        $('input-numeri-cartelle').addEventListener('keydown', function (e) {
            if (e.key === 'Enter') avviaGiocatoreDaSetup();
        });

        // Giocatore
        $('select-pedina').addEventListener('change', function (e) {
            statoGiocatore.pedina = e.target.value;
            salvaGiocatore();
            renderVistaGiocatore();
        });
        $('btn-pulisci-segni').addEventListener('click', function () {
            if (!Object.keys(statoGiocatore.segnati || {}).length) return;
            if (window.confirm('Togliere tutti i fagioli dalle tue cartelle per una nuova mano?')) {
                statoGiocatore.segnati = {};
                salvaGiocatore();
                renderVistaGiocatore();
                mostraToast('Cartelle pulite!');
            }
        });
        $('btn-cambia-cartelle').addEventListener('click', function () {
            apriSetupGiocatore(statoGiocatore ? statoGiocatore.codice : '', '');
        });
        $('btn-home-giocatore').addEventListener('click', function () {
            aggiornaHome();
            mostraVista('vista-home');
        });

        // Chiusura modali
        var closeBtns = document.querySelectorAll('[data-chiudi-modale]');
        for (var cb = 0; cb < closeBtns.length; cb++) {
            closeBtns[cb].addEventListener('click', function (e) {
                chiudiModale(e.currentTarget.getAttribute('data-chiudi-modale'));
            });
        }
        var overlays = document.querySelectorAll('.modale-overlay');
        for (var ov = 0; ov < overlays.length; ov++) {
            overlays[ov].addEventListener('click', function (e) {
                if (e.target === e.currentTarget) e.currentTarget.classList.remove('aperta');
            });
        }

        // Scorciatoia tastiera Spazio / Invio per estrarre quando si e' nel Banco
        document.addEventListener('keydown', function (e) {
            var vistaBanco = $('vista-banco');
            if (!vistaBanco || vistaBanco.style.display === 'none') return;
            if (document.querySelector('.modale-overlay.aperta')) return;
            if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA')) return;
            if (e.code === 'Space' && !statoBanco.manuale) {
                e.preventDefault();
                estraiProssimoNumero();
            }
        });

        // Avvio
        if (!controllaParametriUrl()) {
            aggiornaHome();
            mostraVista('vista-home');
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
