// backgammon.js -- Backgammon contro il computer.
//
// Regole ufficiali complete: tiro iniziale per chi comincia, barra e rientro
// obbligatorio, cattura delle pedine scoperte (blot), doppi (4 mosse),
// obbligo di giocare il massimo numero di dadi e il dado piu' alto se se ne
// puo' usare uno solo, uscita (bear-off) con regola del dado superiore,
// vittoria semplice (1 pt), Gammon (2 pt) e Backgammon (3 pt).

(function () {
    'use strict';

    var BIANCO = 1;  // Giocatore umano: muove 24 -> 1, casa 1..6, barra 25, uscita 0
    var NERO = -1;   // Computer: muove 1 -> 24, casa 19..24, barra 0, uscita 25

    // ── Testi ────────────────────────────────────────────────────────────
    var TESTI = {
        it: {
            facile: 'Facile',
            medio: 'Medio',
            difficile: 'Difficile',
            formatoSingola: 'Partita singola',
            formatoPunti: function (n) { return 'Partita a ' + n + ' punti'; },
            tiroInizialeTu: function (b, n) { return 'Tiro iniziale: tu ' + b + ', CPU ' + n + '. Tocca a te!'; },
            tiroInizialeCpu: function (b, n) { return 'Tiro iniziale: CPU ' + n + ', tu ' + b + '. Inizia il computer...'; },
            tuoTurnoTira: 'Tocca a te: premi TIRA I DADI (o Spazio).',
            tuoTurnoMuovi: 'Scegli una pedina evidenziata da muovere.',
            tuoTurnoBarra: 'Hai una pedina sulla barra: devi farla rientrare prima di muovere altro.',
            tuoTurnoBloccato: 'Nessuna mossa possibile: passi il turno.',
            cpuTira: 'Il computer tira i dadi...',
            cpuPensa: 'Il computer sta muovendo...',
            cpuBloccato: 'Il computer non ha mosse valide e passa il turno.',
            suggerimento: function (da, a) {
                var sDa = (da === 25) ? 'Barra' : ('punta ' + da);
                var sA = (a === 0) ? 'Uscita' : ('punta ' + a);
                return 'Suggerimento: sposta da ' + sDa + ' a ' + sA + '.';
            },
            vittoriaSemplice: 'Vittoria semplice (+1 punto)',
            gammon: 'Gammon! (+2 punti)',
            backgammon: 'Backgammon! (+3 punti)',
            mancheVinta: 'Hai vinto la manche!',
            manchePersa: 'Il computer ha vinto la manche',
            punteggioMatch: function (tu, cpu, target) {
                return 'Punteggio: Tu ' + tu + ' \u2013 ' + cpu + ' CPU (a ' + target + ')';
            },
            haiVinto: 'Hai vinto!',
            haiPerso: 'Ha vinto il computer',
            fineTestoVinta: function (tipo, tu, cpu, target) {
                if (target === 1) return tipo + '. Ottima partita!';
                return tipo + '. Hai chiuso il match ' + tu + ' a ' + cpu + '!';
            },
            fineTestoPersa: function (tipo, tu, cpu, target) {
                if (target === 1) return tipo + '. Riprova con un\'altra partita!';
                return tipo + '. Il computer ha chiuso il match ' + cpu + ' a ' + tu + '.';
            }
        },
        en: {
            facile: 'Easy',
            medio: 'Medium',
            difficile: 'Hard',
            formatoSingola: 'Single game',
            formatoPunti: function (n) { return n + '-point match'; },
            tiroInizialeTu: function (b, n) { return 'Opening roll: You ' + b + ', CPU ' + n + '. Your turn!'; },
            tiroInizialeCpu: function (b, n) { return 'Opening roll: CPU ' + n + ', You ' + b + '. Computer goes first...'; },
            tuoTurnoTira: 'Your turn: press ROLL DICE (or Space).',
            tuoTurnoMuovi: 'Select a highlighted checker to move.',
            tuoTurnoBarra: 'You have a checker on the bar: you must re-enter it first.',
            tuoTurnoBloccato: 'No legal moves available: turn passed.',
            cpuTira: 'Computer rolls the dice...',
            cpuPensa: 'Computer is moving...',
            cpuBloccato: 'Computer has no legal moves and passes.',
            suggerimento: function (da, a) {
                var sDa = (da === 25) ? 'Bar' : ('point ' + da);
                var sA = (a === 0) ? 'Bear off' : ('point ' + a);
                return 'Hint: move from ' + sDa + ' to ' + sA + '.';
            },
            vittoriaSemplice: 'Single win (+1 point)',
            gammon: 'Gammon! (+2 points)',
            backgammon: 'Backgammon! (+3 points)',
            mancheVinta: 'You won this game!',
            manchePersa: 'Computer won this game',
            punteggioMatch: function (tu, cpu, target) {
                return 'Match score: You ' + tu + ' \u2013 ' + cpu + ' CPU (to ' + target + ')';
            },
            haiVinto: 'You won!',
            haiPerso: 'Computer won',
            fineTestoVinta: function (tipo, tu, cpu, target) {
                if (target === 1) return tipo + '. Well played!';
                return tipo + '. You won the match ' + tu + ' to ' + cpu + '!';
            },
            fineTestoPersa: function (tipo, tu, cpu, target) {
                if (target === 1) return tipo + '. Try another game!';
                return tipo + '. Computer won the match ' + cpu + ' to ' + tu + '.';
            }
        }
    };

    function t(chiave) {
        var l = (window.currentLang === 'en') ? 'en' : 'it';
        return TESTI[l][chiave];
    }

    // ── Stato di gioco ───────────────────────────────────────────────────
    var difficolta = 'medio';
    var targetPunti = 1;
    var punteggio = { '1': 0, '-1': 0 };
    var sessione = { vinte: 0, perse: 0 };

    var stato = null;          // { punti: Int[25], barra: {1, -1}, uscite: {1, -1} }
    var turno = BIANCO;
    var fase = 'idle';         // 'idle' | 'attesa_tiro' | 'muovi' | 'cpu' | 'manche_finita' | 'finita'
    var partitaIniziata = false;
    var mosseUmano = 0;

    var dadiVisivi = [];       // [{ val, usato }]
    var dadiRimasti = [];      // es. [5, 2] o [4, 4, 4, 4]
    var cronologiaTurno = [];  // stack per Annulla nel turno corrente

    var selezionata = null;    // null | 1..24 | 25 (barra)
    var mosseLegaliCorrenti = []; // lista mosse singole valide in questo istante
    var suggerimentoAttivo = null; // { da, a } | null
    var ultimaMossa = null;    // { da, a } | null
    var timerIds = [];

    // ── Suoni ────────────────────────────────────────────────────────────
    var audioCtx = null;

    function assicuraAudioCtx() {
        if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
            var AudioCtx = window.AudioContext || window.webkitAudioContext;
            audioCtx = new AudioCtx();
        }
        if (audioCtx && audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
    }

    // Suono sintetizzato del lancio dadi (come in scorciatoie.js)
    function suonaDadi() {
        if (window.audioMuted) return;
        assicuraAudioCtx();
        if (!audioCtx) return;

        var now = audioCtx.currentTime;
        // Rotolamento (playDiceRoll)
        for (var i = 0; i < 4; i++) {
            var osc = audioCtx.createOscillator();
            var gain = audioCtx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(140 + Math.random() * 80, now + i * 0.05);
            gain.gain.setValueAtTime(0.18, now + i * 0.05);
            gain.gain.exponentialRampToValueAtTime(0.01, now + i * 0.05 + 0.04);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start(now + i * 0.05);
            osc.stop(now + i * 0.05 + 0.05);
        }

        // Rimbalzo finale sul tavolo (playDiceDrop)
        var baseDrop = now + 0.22;
        var freqs = [220, 170, 130];
        for (var j = 0; j < freqs.length; j++) {
            var o2 = audioCtx.createOscillator();
            var g2 = audioCtx.createGain();
            o2.type = 'triangle';
            o2.frequency.setValueAtTime(freqs[j] + Math.random() * 30, baseDrop + j * 0.04);
            g2.gain.setValueAtTime(0.2 / (j + 1), baseDrop + j * 0.04);
            g2.gain.exponentialRampToValueAtTime(0.01, baseDrop + j * 0.04 + 0.05);
            o2.connect(g2);
            g2.connect(audioCtx.destination);
            o2.start(baseDrop + j * 0.04);
            o2.stop(baseDrop + j * 0.04 + 0.06);
        }
    }

    function suona(id) {
        var a = document.getElementById(id);
        if (!a) return;
        try {
            a.currentTime = 0;
            var p = a.play();
            if (p && p.catch) p.catch(function () { });
        } catch (e) { }
    }

    function programma(fn, ms) {
        var id = setTimeout(fn, ms);
        timerIds.push(id);
        return id;
    }

    function cancellaTimer() {
        for (var i = 0; i < timerIds.length; i++) clearTimeout(timerIds[i]);
        timerIds = [];
    }

    // ── Motore Backgammon ────────────────────────────────────────────────

    function statoIniziale() {
        var p = new Array(25);
        for (var i = 0; i <= 24; i++) p[i] = 0;
        // Pedine del giocatore (Bianco = +1, muove 24 -> 1)
        p[24] = 2;
        p[13] = 5;
        p[8] = 3;
        p[6] = 5;
        // Pedine del computer (Nero = -1, muove 1 -> 24)
        p[1] = -2;
        p[12] = -5;
        p[17] = -3;
        p[19] = -5;
        return {
            punti: p,
            barra: { '1': 0, '-1': 0 },
            uscite: { '1': 0, '-1': 0 }
        };
    }

    function clonaStato(s) {
        return {
            punti: s.punti.slice(),
            barra: { '1': s.barra[1], '-1': s.barra[-1] },
            uscite: { '1': s.uscite[1], '-1': s.uscite[-1] }
        };
    }

    function hashStato(s) {
        return s.punti.join(',') + '|' + s.barra[1] + ',' + s.barra[-1] + '|' + s.uscite[1] + ',' + s.uscite[-1];
    }

    function contaPip(s, giocatore) {
        var pip = 0;
        if (giocatore === BIANCO) {
            pip += s.barra[1] * 25;
            for (var i = 1; i <= 24; i++) {
                if (s.punti[i] > 0) pip += s.punti[i] * i;
            }
        } else {
            pip += s.barra[-1] * 25;
            for (var j = 1; j <= 24; j++) {
                if (s.punti[j] < 0) pip += (-s.punti[j]) * (25 - j);
            }
        }
        return pip;
    }

    function puoUscire(s, giocatore) {
        if (s.barra[giocatore] > 0) return false;
        if (giocatore === BIANCO) {
            for (var i = 7; i <= 24; i++) {
                if (s.punti[i] > 0) return false;
            }
            return true;
        } else {
            for (var j = 1; j <= 18; j++) {
                if (s.punti[j] < 0) return false;
            }
            return true;
        }
    }

    function applicaMossa(s, giocatore, mossa) {
        var ns = clonaStato(s);
        var cattura = false;
        var uscita = false;

        // Rimozione dalla sorgente
        if (giocatore === BIANCO && mossa.da === 25) {
            ns.barra[1]--;
        } else if (giocatore === NERO && mossa.da === 0) {
            ns.barra[-1]--;
        } else {
            ns.punti[mossa.da] -= giocatore;
        }

        // Posizionamento a destinazione
        if ((giocatore === BIANCO && mossa.a === 0) || (giocatore === NERO && mossa.a === 25)) {
            ns.uscite[giocatore]++;
            uscita = true;
        } else {
            if (ns.punti[mossa.a] === -giocatore) {
                ns.punti[mossa.a] = 0;
                ns.barra[-giocatore]++;
                cattura = true;
            }
            ns.punti[mossa.a] += giocatore;
        }

        return { stato: ns, cattura: cattura, uscita: uscita };
    }

    function mosseSingolePerDado(s, giocatore, dado) {
        var lista = [];

        // Obbligo di rientro dalla barra
        if (s.barra[giocatore] > 0) {
            var daB = (giocatore === BIANCO) ? 25 : 0;
            var aB = (giocatore === BIANCO) ? (25 - dado) : dado;
            if (s.punti[aB] * giocatore >= -1) {
                lista.push({ da: daB, a: aB, dado: dado });
            }
            return lista;
        }

        var bearOff = puoUscire(s, giocatore);
        var puntaPiuAlta = 0;
        if (bearOff) {
            if (giocatore === BIANCO) {
                for (var h = 6; h >= 1; h--) {
                    if (s.punti[h] > 0) { puntaPiuAlta = h; break; }
                }
            } else {
                for (var k = 19; k <= 24; k++) {
                    if (s.punti[k] < 0) { puntaPiuAlta = k; break; }
                }
            }
        }

        for (var p = 1; p <= 24; p++) {
            if (s.punti[p] * giocatore <= 0) continue;
            var dest = (giocatore === BIANCO) ? (p - dado) : (p + dado);

            if (dest >= 1 && dest <= 24) {
                if (s.punti[dest] * giocatore >= -1) {
                    lista.push({ da: p, a: dest, dado: dado });
                }
            } else if (bearOff) {
                if (giocatore === BIANCO) {
                    if (p === dado || (dado > p && p === puntaPiuAlta)) {
                        lista.push({ da: p, a: 0, dado: dado });
                    }
                } else {
                    var dist = 25 - p;
                    if (dist === dado || (dado > dist && p === puntaPiuAlta)) {
                        lista.push({ da: p, a: 25, dado: dado });
                    }
                }
            }
        }
        return lista;
    }

    function chiaveDadi(arr) {
        if (arr.length === 0) return '';
        if (arr.length === 1) return String(arr[0]);
        return arr.slice().sort().join('-');
    }

    // Restituisce il numero massimo di dadi giocabili a partire da (s, dadi),
    // con memoizzazione e uscita anticipata appena raggiunge dadi.length.
    function maxMosseGiocabili(s, giocatore, dadi, memo) {
        if (dadi.length === 0) return 0;
        var key = chiaveDadi(dadi) + ':' + hashStato(s);
        if (memo[key] !== undefined) return memo[key];

        var best = 0;
        var provati = {};
        for (var i = 0; i < dadi.length; i++) {
            var d = dadi[i];
            if (provati[d]) continue;
            provati[d] = true;

            var mosse = mosseSingolePerDado(s, giocatore, d);
            if (mosse.length === 0) continue;

            var prossimi = dadi.slice();
            prossimi.splice(i, 1);

            for (var j = 0; j < mosse.length; j++) {
                var res = applicaMossa(s, giocatore, mosse[j]);
                var tot = 1 + maxMosseGiocabili(res.stato, giocatore, prossimi, memo);
                if (tot > best) best = tot;
                if (best === dadi.length) {
                    memo[key] = best;
                    return best;
                }
            }
        }
        memo[key] = best;
        return best;
    }

    // Calcola TUTTE le prime mosse singole legali per il giocatore umano,
    // rispettando l'obbligo di usare il massimo numero di dadi e il dado piu'
    // alto se se ne puo' giocare uno solo. Valuta ogni mossa indipendentemente
    // per evitare che la deduplicazione degli stati tra permutazioni nasconda
    // mosse valide (es. con i doppi).
    function calcolaPrimeMosseLegali(s, giocatore, dadi) {
        if (!dadi || dadi.length === 0) return [];

        var memo = {};
        var provati = {};
        var candidate = [];
        var maxLen = 0;

        for (var i = 0; i < dadi.length; i++) {
            var d = dadi[i];
            if (provati[d]) continue;
            provati[d] = true;

            var mosse = mosseSingolePerDado(s, giocatore, d);
            if (mosse.length === 0) continue;

            var prossimi = dadi.slice();
            prossimi.splice(i, 1);

            for (var j = 0; j < mosse.length; j++) {
                var m = mosse[j];
                var res = applicaMossa(s, giocatore, m);
                var len = 1 + maxMosseGiocabili(res.stato, giocatore, prossimi, memo);
                if (len > maxLen) maxLen = len;
                candidate.push({ mossa: m, len: len });
            }
        }

        if (maxLen === 0) return [];

        var valide = [];
        for (var k = 0; k < candidate.length; k++) {
            if (candidate[k].len === maxLen) valide.push(candidate[k].mossa);
        }

        if (maxLen === 1 && dadi.length === 2 && dadi[0] !== dadi[1]) {
            var dMax = Math.max(dadi[0], dadi[1]);
            var soloMax = [];
            for (var n = 0; n < valide.length; n++) {
                if (valide[n].dado === dMax) soloMax.push(valide[n]);
            }
            if (soloMax.length > 0) valide = soloMax;
        }

        return valide;
    }

    // Genera una sequenza rappresentativa per ogni stato finale raggiungibile
    // con il massimo numero di dadi (usata dall'AI e dal suggerimento).
    function calcolaSequenzeLegali(s, giocatore, dadi) {
        if (!dadi || dadi.length === 0) return [];

        var tutte = [];
        var maxLen = 0;
        var visitati = {};

        function esplora(statoCorr, dadiCorr, seqCorr) {
            if (seqCorr.length > maxLen) maxLen = seqCorr.length;
            if (dadiCorr.length === 0) {
                tutte.push({ seq: seqCorr.slice(), stato: statoCorr });
                return;
            }

            // Se dadi uguali, basta provarne uno; se diversi, si provano entrambi gli ordini
            var provati = {};
            var trovataAlmenoUna = false;

            for (var i = 0; i < dadiCorr.length; i++) {
                var d = dadiCorr[i];
                if (provati[d]) continue;
                provati[d] = true;

                var mosse = mosseSingolePerDado(statoCorr, giocatore, d);
                if (mosse.length === 0) continue;
                trovataAlmenoUna = true;

                var prossimiDadi = dadiCorr.slice();
                prossimiDadi.splice(i, 1);

                for (var j = 0; j < mosse.length; j++) {
                    var m = mosse[j];
                    var res = applicaMossa(statoCorr, giocatore, m);
                    var chiave = seqCorr.length + ':' + chiaveDadi(prossimiDadi) + ':' + hashStato(res.stato);
                    if (visitati[chiave]) continue;
                    visitati[chiave] = true;

                    seqCorr.push(m);
                    esplora(res.stato, prossimiDadi, seqCorr);
                    seqCorr.pop();
                }
            }

            if (!trovataAlmenoUna && seqCorr.length > 0) {
                tutte.push({ seq: seqCorr.slice(), stato: statoCorr });
            }
        }

        esplora(s, dadi, []);

        if (maxLen === 0) return [];

        // Filtra solo le sequenze di lunghezza massima
        var valide = [];
        for (var k = 0; k < tutte.length; k++) {
            if (tutte[k].seq.length === maxLen) valide.push(tutte[k]);
        }

        // Regola del dado piu' alto: se si puo' usare 1 solo dado su 2 diversi,
        // e' obbligatorio usare il dado maggiore.
        if (maxLen === 1 && dadi.length === 2 && dadi[0] !== dadi[1]) {
            var dMax = Math.max(dadi[0], dadi[1]);
            var soloMax = [];
            for (var m = 0; m < valide.length; m++) {
                if (valide[m].seq[0].dado === dMax) soloMax.push(valide[m]);
            }
            if (soloMax.length > 0) valide = soloMax;
        }

        return valide;
    }

    // ── Intelligenza Artificiale (valutazione posizionale) ───────────────

    function eCorsaPura(s) {
        // Corsa pura se nessuna pedina bianca e' dietro una pedina nera
        if (s.barra[1] > 0 || s.barra[-1] > 0) return false;
        var maxBianco = 0;
        var minNero = 25;
        for (var i = 1; i <= 24; i++) {
            if (s.punti[i] > 0 && i > maxBianco) maxBianco = i;
            if (s.punti[i] < 0 && i < minNero) minNero = i;
        }
        return maxBianco < minNero;
    }

    function contaMinacce(s, giocatore, punto) {
        // Quante pedine avversarie possono colpire 'punto' con un tiro diretto (1..6)
        var avv = -giocatore;
        var minacce = 0;
        if (s.barra[avv] > 0) {
            var distBarra = (avv === BIANCO) ? (25 - punto) : punto;
            if (distBarra >= 1 && distBarra <= 6) minacce += 2;
        }
        for (var d = 1; d <= 6; d++) {
            var src = (avv === BIANCO) ? (punto + d) : (punto - d);
            if (src >= 1 && src <= 24 && s.punti[src] * avv > 0) {
                minacce++;
            }
        }
        return minacce;
    }

    function valutaStato(s, giocatore) {
        var avv = -giocatore;
        if (s.uscite[giocatore] === 15) return 100000;
        if (s.uscite[avv] === 15) return -100000;

        var corsa = eCorsaPura(s);
        var pipPropri = contaPip(s, giocatore);
        var pipAvv = contaPip(s, avv);

        var score = 0;

        // 1. Vantaggio nella corsa (pip count)
        score += (pipAvv - pipPropri) * (corsa ? 3.2 : 1.05);

        // 2. Pedine gia' uscite
        score += s.uscite[giocatore] * (corsa ? 16 : 10);
        score -= s.uscite[avv] * (corsa ? 16 : 10);

        // 3. Pedine sulla barra
        var punteCasaProprie = 0;
        var punteCasaAvv = 0;
        for (var p = 1; p <= 24; p++) {
            var v = s.punti[p] * giocatore;
            var inCasaPropria = (giocatore === BIANCO) ? (p <= 6) : (p >= 19);
            var inCasaAvv = (giocatore === BIANCO) ? (p >= 19) : (p <= 6);
            if (v >= 2 && inCasaPropria) punteCasaProprie++;
            if (v <= -2 && inCasaAvv) punteCasaAvv++;
        }

        score += s.barra[avv] * (26 + punteCasaProprie * 7);
        score -= s.barra[giocatore] * (28 + punteCasaAvv * 7);

        if (corsa) {
            // In corsa pura conta anche non sprecare pip sulle punte alte
            for (var c = 1; c <= 24; c++) {
                var vc = s.punti[c] * giocatore;
                if (vc > 0) {
                    var distUscita = (giocatore === BIANCO) ? c : (25 - c);
                    if (distUscita <= 6) score += vc * (7 - distUscita) * 0.4;
                }
            }
            return score;
        }

        // 4. Fase di contatto: punte fatte, prime, ancore, blot scoperti
        var catena = 0;
        var maxCatena = 0;

        for (var i = 1; i <= 24; i++) {
            var q = s.punti[i] * giocatore;
            var dist = (giocatore === BIANCO) ? i : (25 - i); // 1..6 = casa propria, 19..24 = casa avv

            if (q >= 2) {
                catena++;
                if (catena > maxCatena) maxCatena = catena;

                // Valore della punta fatta
                if (dist >= 1 && dist <= 6) {
                    // Casa propria: punto 5 (dist 5) e punto 4 (dist 4) sono oro
                    score += (dist === 5 || dist === 4) ? 14 : (dist === 3 || dist === 6 ? 11 : 7);
                } else if (dist === 7 || dist === 8) {
                    // Bar point e punto 8
                    score += 11;
                } else if (dist >= 19 && dist <= 22) {
                    // Ancora difensiva in casa avversaria
                    score += 10;
                } else {
                    score += 5;
                }

                // Leggera penalita' per pile troppo alte (> 4 pedine)
                if (q > 4) score -= (q - 4) * 2.2;
            } else {
                catena = 0;
                if (q === 1) {
                    // Blot scoperto: penalita' proporzionale al rischio e alla distanza persa
                    var minacce = contaMinacce(s, giocatore, i);
                    if (minacce > 0) {
                        var pesoDist = 0.7 + (25 - dist) / 24; // piu' avanti e', piu' fa male essere mangiati
                        score -= (8 + minacce * 7.5) * pesoDist;
                    } else {
                        score -= 2.5;
                    }
                }
            }
        }

        // Bonus per prime (muro di 3..6 punte consecutive)
        if (maxCatena >= 3) {
            score += (maxCatena - 2) * (maxCatena - 2) * 8;
        }

        return score;
    }

    function scegliSequenzaAI(s, giocatore, dadi, livello) {
        var sequenze = calcolaSequenzeLegali(s, giocatore, dadi);
        if (sequenze.length === 0) return null;
        if (sequenze.length === 1) return sequenze[0].seq;

        var valutate = [];
        for (var i = 0; i < sequenze.length; i++) {
            var base = valutaStato(sequenze[i].stato, giocatore);
            var rumore = 0;
            if (livello === 'medio') rumore = (Math.random() - 0.5) * 14;
            else if (livello === 'facile') rumore = (Math.random() - 0.5) * 48;
            valutate.push({ seq: sequenze[i].seq, score: base + rumore, base: base });
        }

        valutate.sort(function (a, b) { return b.score - a.score; });
        return valutate[0].seq;
    }

    // ── Costruzione DOM tavola ───────────────────────────────────────────

    var DISPOSIZIONE_PIP = {
        1: [4],
        2: [0, 8],
        3: [0, 4, 8],
        4: [0, 2, 6, 8],
        5: [0, 2, 4, 6, 8],
        6: [0, 2, 3, 5, 6, 8]
    };

    function creaElementoDado(val, coloreClasse, usato, anima) {
        var d = document.createElement('div');
        d.className = 'dado ' + coloreClasse + (usato ? ' usato' : '') + (anima ? ' rotola' : '');
        var posizioni = DISPOSIZIONE_PIP[val] || [];
        for (var i = 0; i < 9; i++) {
            var cell = document.createElement('span');
            if (posizioni.indexOf(i) !== -1) cell.className = 'pip';
            d.appendChild(cell);
        }
        return d;
    }

    function costruisciTavola() {
        var gruppi = [
            { numId: 'numeri-alto-sx', punteId: 'punte-alto-sx', indici: [13, 14, 15, 16, 17, 18], alto: true },
            { numId: 'numeri-alto-dx', punteId: 'punte-alto-dx', indici: [19, 20, 21, 22, 23, 24], alto: true },
            { numId: 'numeri-basso-sx', punteId: 'punte-basso-sx', indici: [12, 11, 10, 9, 8, 7], alto: false },
            { numId: 'numeri-basso-dx', punteId: 'punte-basso-dx', indici: [6, 5, 4, 3, 2, 1], alto: false }
        ];

        for (var g = 0; g < gruppi.length; g++) {
            var gr = gruppi[g];
            var contNum = document.getElementById(gr.numId);
            var contPunte = document.getElementById(gr.punteId);
            contNum.innerHTML = '';
            contPunte.innerHTML = '';

            for (var i = 0; i < gr.indici.length; i++) {
                var idx = gr.indici[i];

                var np = document.createElement('div');
                np.className = 'numero-punta';
                np.textContent = String(idx);
                contNum.appendChild(np);

                var punta = document.createElement('div');
                punta.id = 'punta-' + idx;
                punta.className = 'punta ' + (idx % 2 === 1 ? 'scura' : 'chiara');
                punta.setAttribute('data-punta', String(idx));

                var tri = document.createElement('div');
                tri.className = 'triangolo';
                punta.appendChild(tri);

                (function (n) {
                    punta.addEventListener('click', function () { clickSuPunta(n); });
                })(idx);

                contPunte.appendChild(punta);
            }
        }

        var barraBianco = document.getElementById('barra-bianco');
        if (barraBianco) {
            barraBianco.addEventListener('click', function () { clickSuPunta(25); });
        }

        var uscitaBianco = document.getElementById('uscita-bianco');
        if (uscitaBianco) {
            uscitaBianco.addEventListener('click', function () { clickSuPunta(0); });
        }
    }

    // ── Disegno a video ──────────────────────────────────────────────────

    function disegna(animaDadi) {
        if (!stato) return;

        // Calcola sorgenti e destinazioni valide per l'umano
        var sorgenti = {};
        var destinazioni = {};
        if (turno === BIANCO && fase === 'muovi') {
            for (var i = 0; i < mosseLegaliCorrenti.length; i++) {
                var m = mosseLegaliCorrenti[i];
                sorgenti[m.da] = true;
                if (selezionata !== null && m.da === selezionata) {
                    destinazioni[m.a] = true;
                }
            }
        }

        // 1. Disegna le 24 punte
        for (var p = 1; p <= 24; p++) {
            var el = document.getElementById('punta-' + p);
            if (!el) continue;

            // Rimuovi pedine precedenti
            var vecchie = el.querySelectorAll('.pedina');
            for (var r = 0; r < vecchie.length; r++) el.removeChild(vecchie[r]);

            el.className = 'punta ' + (p % 2 === 1 ? 'scura' : 'chiara')
                + (sorgenti[p] ? ' sorgente' : '')
                + (selezionata === p ? ' selezionata' : '')
                + (destinazioni[p] ? ' destinazione' : '')
                + (suggerimentoAttivo && suggerimentoAttivo.da === p ? ' suggerita-da' : '')
                + (suggerimentoAttivo && suggerimentoAttivo.a === p ? ' suggerita-a' : '')
                + (ultimaMossa && (ultimaMossa.da === p || ultimaMossa.a === p) ? ' ultima-mossa' : '');

            var q = stato.punti[p];
            if (q !== 0) {
                var colore = (q > 0) ? 'bianca' : 'nera';
                var count = Math.abs(q);
                var visibili = Math.min(count, 5);
                var alto = (p >= 13);
                var passo = (visibili <= 4) ? 40 : 37;

                for (var c = 0; c < visibili; c++) {
                    var ped = document.createElement('div');
                    var eCima = (c === visibili - 1);
                    ped.className = 'pedina ' + colore + (eCima ? ' cima' : '');
                    if (alto) {
                        ped.style.top = (2 + c * passo) + 'px';
                    } else {
                        ped.style.bottom = (2 + c * passo) + 'px';
                    }
                    if (eCima && count > 5) {
                        ped.textContent = String(count);
                    }
                    el.appendChild(ped);
                }
            }
        }

        // 2. Disegna la barra
        disegnaBarra('barra-bianco', stato.barra[1], 'bianca', !!sorgenti[25], selezionata === 25,
            !!(suggerimentoAttivo && suggerimentoAttivo.da === 25));
        disegnaBarra('barra-nero', stato.barra[-1], 'nera', false, false, false);

        // 3. Disegna vaschette di uscita
        disegnaUscita('uscita-bianco', 'pile-bianco', 'conteggio-bianco', stato.uscite[1], 'bianca',
            !!destinazioni[0], !!(suggerimentoAttivo && suggerimentoAttivo.a === 0));
        disegnaUscita('uscita-nero', 'pile-nero', 'conteggio-nero', stato.uscite[-1], 'nera',
            false, false);

        // 4. Disegna i dadi
        var zTu = document.getElementById('dadi-giocatore');
        var zCpu = document.getElementById('dadi-cpu');
        if (zTu && zCpu) {
            zTu.innerHTML = '';
            zCpu.innerHTML = '';
            if (dadiVisivi.length > 0) {
                if (dadiVisivi[0].apertura) {
                    // Tiro di apertura: un dado bianco a destra e un dado nero a sinistra
                    zTu.appendChild(creaElementoDado(dadiVisivi[0].val, 'bianco', dadiVisivi[0].usato, animaDadi));
                    zCpu.appendChild(creaElementoDado(dadiVisivi[1].val, 'nero', dadiVisivi[1].usato, animaDadi));
                } else {
                    var zona = (turno === BIANCO) ? zTu : zCpu;
                    var colDado = (turno === BIANCO) ? 'bianco' : 'nero';
                    for (var d = 0; d < dadiVisivi.length; d++) {
                        zona.appendChild(creaElementoDado(dadiVisivi[d].val, colDado, dadiVisivi[d].usato, animaDadi));
                    }
                }
            }
        }

        // 5. Pannello laterale e pulsanti
        aggiornaPannello();
    }

    function disegnaBarra(id, count, colore, sorgente, sel, sugg) {
        var el = document.getElementById(id);
        if (!el) return;
        var vecchie = el.querySelectorAll('.pedina');
        for (var i = 0; i < vecchie.length; i++) el.removeChild(vecchie[i]);

        el.className = 'barra-meta'
            + (sorgente ? ' sorgente' : '')
            + (sel ? ' selezionata' : '')
            + (sugg ? ' suggerita-da' : '');

        var visibili = Math.min(count, 3);
        for (var c = 0; c < visibili; c++) {
            var ped = document.createElement('div');
            var eCima = (c === visibili - 1);
            ped.className = 'pedina ' + colore + (eCima ? ' cima' : '');
            if (eCima && count > 1) ped.textContent = String(count);
            el.appendChild(ped);
        }
    }

    function disegnaUscita(boxId, pileId, cntId, count, colore, dest, sugg) {
        var box = document.getElementById(boxId);
        var pile = document.getElementById(pileId);
        var cnt = document.getElementById(cntId);
        if (box) {
            box.className = 'uscita-meta'
                + (dest ? ' destinazione' : '')
                + (sugg ? ' suggerita-a' : '');
        }
        if (cnt) cnt.textContent = count + '/15';
        if (pile) {
            pile.innerHTML = '';
            for (var i = 0; i < count; i++) {
                var p = document.createElement('div');
                p.className = 'pedina-uscita ' + colore;
                pile.appendChild(p);
            }
        }
    }

    function aggiornaPannello() {
        var ef = document.getElementById('etichetta-formato');
        var vd = document.getElementById('valore-difficolta');
        var pt = document.getElementById('punti-tu');
        var pc = document.getElementById('punti-cpu');
        var vp = document.getElementById('valore-pip');
        var vs = document.getElementById('valore-sessione');

        if (ef) ef.textContent = (targetPunti === 1) ? t('formatoSingola') : t('formatoPunti')(targetPunti);
        if (vd) vd.textContent = t(difficolta);
        if (pt) pt.textContent = String(punteggio[1]);
        if (pc) pc.textContent = String(punteggio[-1]);
        if (vp && stato) vp.textContent = contaPip(stato, BIANCO) + ' / ' + contaPip(stato, NERO);
        if (vs) vs.textContent = sessione.vinte + ' / ' + sessione.perse;

        var bTira = document.getElementById('btn-tira');
        var bAnnulla = document.getElementById('btn-annulla');
        var bHint = document.getElementById('btn-hint');

        var puoTirare = (turno === BIANCO && fase === 'attesa_tiro');
        if (bTira) {
            bTira.disabled = !puoTirare;
            bTira.className = 'pulsante2 btn-tira' + (puoTirare ? ' pronto' : '');
        }
        if (bAnnulla) {
            bAnnulla.disabled = !(turno === BIANCO && fase === 'muovi' && cronologiaTurno.length > 0);
        }
        if (bHint) {
            bHint.disabled = !(turno === BIANCO && fase === 'muovi' && mosseLegaliCorrenti.length > 0);
        }
    }

    function scriviMessaggio(testo) {
        var m = document.getElementById('messaggio');
        if (m) m.textContent = testo;
    }

    // ── Modali ───────────────────────────────────────────────────────────

    function modaleAperta() {
        var s = document.getElementById('schermo');
        return !!(s && s.style.display === 'block');
    }

    function apri(id) {
        var s = document.getElementById('schermo');
        var m = document.getElementById(id);
        if (s) s.style.display = 'block';
        if (m) m.style.display = 'block';
    }

    function chiudi(id) {
        var s = document.getElementById('schermo');
        var m = document.getElementById(id);
        if (m) m.style.display = 'none';
        if (s) s.style.display = 'none';
    }

    function valoreScelto(nome, perDifetto) {
        var caselle = document.querySelectorAll('input[name="' + nome + '"]');
        for (var i = 0; i < caselle.length; i++) {
            if (caselle[i].checked) return caselle[i].value;
        }
        return perDifetto;
    }

    function impostaRadio(nome, valore) {
        var caselle = document.querySelectorAll('input[name="' + nome + '"]');
        for (var i = 0; i < caselle.length; i++) {
            caselle[i].checked = (caselle[i].value === String(valore));
        }
    }

    // ── Flusso della partita ─────────────────────────────────────────────

    function variante() {
        return difficolta + '/' + (targetPunti === 1 ? 'singola' : String(targetPunti));
    }

    function lanciaDado() {
        return 1 + Math.floor(Math.random() * 6);
    }

    function iniziaMatch() {
        cancellaTimer();
        punteggio[1] = 0;
        punteggio[-1] = 0;
        partitaIniziata = true;
        mosseUmano = 0;
        if (window.sitoPartita) window.sitoPartita.inizio(variante());
        iniziaManche();
    }

    function iniziaManche() {
        cancellaTimer();
        stato = statoIniziale();
        selezionata = null;
        suggerimentoAttivo = null;
        ultimaMossa = null;
        cronologiaTurno = [];
        mosseLegaliCorrenti = [];

        // Tiro di apertura: un dado a testa, si ritira in caso di parita'
        var dBianco = lanciaDado();
        var dNero = lanciaDado();
        while (dBianco === dNero) {
            dBianco = lanciaDado();
            dNero = lanciaDado();
        }

        suonaDadi();
        dadiVisivi = [
            { val: dBianco, usato: false, apertura: true },
            { val: dNero, usato: false, apertura: true }
        ];
        dadiRimasti = [dBianco, dNero];

        if (dBianco > dNero) {
            turno = BIANCO;
            fase = 'muovi';
            scriviMessaggio(t('tiroInizialeTu')(dBianco, dNero));
            preparaMosseUmano(true);
        } else {
            turno = NERO;
            fase = 'cpu';
            scriviMessaggio(t('tiroInizialeCpu')(dBianco, dNero));
            disegna(true);
            programma(eseguiTurnoCpu, 950);
        }
    }

    function preparaDadiTurno(d1, d2) {
        if (d1 === d2) {
            dadiRimasti = [d1, d1, d1, d1];
            dadiVisivi = [
                { val: d1, usato: false },
                { val: d1, usato: false },
                { val: d1, usato: false },
                { val: d1, usato: false }
            ];
        } else {
            dadiRimasti = [d1, d2];
            dadiVisivi = [
                { val: d1, usato: false },
                { val: d2, usato: false }
            ];
        }
    }

    function tiraDadiUmano() {
        if (turno !== BIANCO || fase !== 'attesa_tiro' || modaleAperta()) return;
        suonaDadi();
        var d1 = lanciaDado();
        var d2 = lanciaDado();
        preparaDadiTurno(d1, d2);
        cronologiaTurno = [];
        selezionata = null;
        suggerimentoAttivo = null;
        ultimaMossa = null;
        fase = 'muovi';
        preparaMosseUmano(true);
    }

    function preparaMosseUmano(animaDadi) {
        mosseLegaliCorrenti = calcolaPrimeMosseLegali(stato, BIANCO, dadiRimasti);

        if (mosseLegaliCorrenti.length === 0) {
            selezionata = null;
            fase = 'cpu';
            scriviMessaggio(t('tuoTurnoBloccato'));
            disegna(animaDadi);
            programma(avviaTurnoCpu, 1250);
            return;
        }

        // Se ha pedine sulla barra, seleziona automaticamente la barra
        if (stato.barra[1] > 0) {
            selezionata = 25;
            scriviMessaggio(t('tuoTurnoBarra'));
        } else {
            // Se c'e' una sola punta sorgente possibile, pre-selezionala
            var uniche = {};
            var listaSrc = [];
            for (var i = 0; i < mosseLegaliCorrenti.length; i++) {
                var d = mosseLegaliCorrenti[i].da;
                if (!uniche[d]) { uniche[d] = true; listaSrc.push(d); }
            }
            if (listaSrc.length === 1) selezionata = listaSrc[0];
            if (!animaDadi || !dadiVisivi[0].apertura) {
                scriviMessaggio(t('tuoTurnoMuovi'));
            }
        }

        disegna(animaDadi);
    }

    function segnaDadoUsato(valore) {
        for (var i = 0; i < dadiVisivi.length; i++) {
            if (!dadiVisivi[i].usato && dadiVisivi[i].val === valore) {
                dadiVisivi[i].usato = true;
                return;
            }
        }
    }

    function eseguiMossaUmano(mossa) {
        // Salva snapshot per Annulla
        cronologiaTurno.push({
            stato: clonaStato(stato),
            dadiRimasti: dadiRimasti.slice(),
            dadiVisivi: JSON.parse(JSON.stringify(dadiVisivi)),
            ultimaMossa: ultimaMossa
        });

        var res = applicaMossa(stato, BIANCO, mossa);
        stato = res.stato;
        mosseUmano++;
        ultimaMossa = { da: mossa.da, a: mossa.a };
        selezionata = null;
        suggerimentoAttivo = null;

        // Rimuovi il dado usato
        var idxDado = dadiRimasti.indexOf(mossa.dado);
        if (idxDado !== -1) dadiRimasti.splice(idxDado, 1);
        segnaDadoUsato(mossa.dado);

        if (res.uscita) suona('snd-uscita');
        else if (res.cattura) suona('snd-cattura');
        else suona('snd-mossa');

        // Controllo vittoria
        if (stato.uscite[1] === 15) {
            disegna(false);
            chiudiManche(BIANCO);
            return;
        }

        // Controlla se restano dadi giocabili
        if (dadiRimasti.length === 0) {
            mosseLegaliCorrenti = [];
            fase = 'cpu';
            disegna(false);
            programma(avviaTurnoCpu, 550);
            return;
        }

        mosseLegaliCorrenti = calcolaPrimeMosseLegali(stato, BIANCO, dadiRimasti);
        if (mosseLegaliCorrenti.length === 0) {
            fase = 'cpu';
            scriviMessaggio(t('tuoTurnoBloccato'));
            disegna(false);
            programma(avviaTurnoCpu, 1100);
            return;
        }

        if (stato.barra[1] > 0) {
            selezionata = 25;
            scriviMessaggio(t('tuoTurnoBarra'));
        } else {
            scriviMessaggio(t('tuoTurnoMuovi'));
        }
        disegna(false);
    }

    function clickSuPunta(idx) {
        if (turno !== BIANCO || fase !== 'muovi' || modaleAperta()) return;

        // 1. Se una sorgente e' selezionata e il click e' una destinazione valida -> muovi
        if (selezionata !== null) {
            var candidate = [];
            for (var i = 0; i < mosseLegaliCorrenti.length; i++) {
                var m = mosseLegaliCorrenti[i];
                if (m.da === selezionata && m.a === idx) candidate.push(m);
            }
            if (candidate.length > 0) {
                // Se piu' dadi portano alla stessa uscita, usa il piu' piccolo sufficiente
                candidate.sort(function (a, b) { return a.dado - b.dado; });
                eseguiMossaUmano(candidate[0]);
                return;
            }
        }

        // 2. Se si riclicca la sorgente gia' selezionata -> mossa rapida col dado piu' alto
        if (selezionata !== null && idx === selezionata) {
            var rapide = [];
            for (var j = 0; j < mosseLegaliCorrenti.length; j++) {
                if (mosseLegaliCorrenti[j].da === selezionata) rapide.push(mosseLegaliCorrenti[j]);
            }
            if (rapide.length > 0) {
                rapide.sort(function (a, b) { return b.dado - a.dado; });
                eseguiMossaUmano(rapide[0]);
                return;
            }
        }

        // 3. Altrimenti, se idx e' una sorgente valida -> selezionala
        var eSorgente = false;
        for (var k = 0; k < mosseLegaliCorrenti.length; k++) {
            if (mosseLegaliCorrenti[k].da === idx) { eSorgente = true; break; }
        }
        if (eSorgente) {
            selezionata = idx;
            disegna(false);
        } else if (selezionata !== null && stato.barra[1] === 0) {
            selezionata = null;
            disegna(false);
        }
    }

    function annullaMossa() {
        if (turno !== BIANCO || fase !== 'muovi' || cronologiaTurno.length === 0) return;
        var snap = cronologiaTurno.pop();
        stato = snap.stato;
        dadiRimasti = snap.dadiRimasti;
        dadiVisivi = snap.dadiVisivi;
        ultimaMossa = snap.ultimaMossa;
        selezionata = null;
        suggerimentoAttivo = null;
        preparaMosseUmano(false);
    }

    function mostraSuggerimento() {
        if (turno !== BIANCO || fase !== 'muovi' || mosseLegaliCorrenti.length === 0) return;
        var seqMigliore = scegliSequenzaAI(stato, BIANCO, dadiRimasti, 'difficile');
        if (!seqMigliore || seqMigliore.length === 0) return;
        var m = seqMigliore[0];
        suggerimentoAttivo = { da: m.da, a: m.a };
        selezionata = m.da;
        scriviMessaggio(t('suggerimento')(m.da, m.a));
        disegna(false);
    }

    // ── Turno del Computer ───────────────────────────────────────────────

    function avviaTurnoCpu() {
        if (fase === 'manche_finita' || fase === 'finita') return;
        turno = NERO;
        fase = 'cpu';
        selezionata = null;
        suggerimentoAttivo = null;
        ultimaMossa = null;
        cronologiaTurno = [];

        var d1 = lanciaDado();
        var d2 = lanciaDado();
        suonaDadi();
        preparaDadiTurno(d1, d2);
        scriviMessaggio(t('cpuTira'));
        disegna(true);

        programma(eseguiTurnoCpu, 650);
    }

    function eseguiTurnoCpu() {
        if (fase !== 'cpu') return;
        var seq = scegliSequenzaAI(stato, NERO, dadiRimasti, difficolta);

        if (!seq || seq.length === 0) {
            scriviMessaggio(t('cpuBloccato'));
            disegna(false);
            programma(passaAUmano, 1050);
            return;
        }

        scriviMessaggio(t('cpuPensa'));
        animaMosseCpu(seq, 0);
    }

    function animaMosseCpu(seq, indice) {
        if (fase !== 'cpu') return;
        if (indice >= seq.length) {
            programma(passaAUmano, 500);
            return;
        }

        var m = seq[indice];
        var res = applicaMossa(stato, NERO, m);
        stato = res.stato;
        ultimaMossa = { da: m.da, a: m.a };

        var idxDado = dadiRimasti.indexOf(m.dado);
        if (idxDado !== -1) dadiRimasti.splice(idxDado, 1);
        segnaDadoUsato(m.dado);

        if (res.uscita) suona('snd-uscita');
        else if (res.cattura) suona('snd-cattura');
        else suona('snd-mossa');

        disegna(false);

        if (stato.uscite[-1] === 15) {
            chiudiManche(NERO);
            return;
        }

        programma(function () { animaMosseCpu(seq, indice + 1); }, 580);
    }

    function passaAUmano() {
        if (fase === 'manche_finita' || fase === 'finita') return;
        turno = BIANCO;
        fase = 'attesa_tiro';
        dadiVisivi = [];
        dadiRimasti = [];
        mosseLegaliCorrenti = [];
        selezionata = null;
        suggerimentoAttivo = null;
        scriviMessaggio(t('tuoTurnoTira'));
        disegna(false);
    }

    // ── Chiusura manche e fine match ─────────────────────────────────────

    function calcolaMoltiplicatore(vincitore) {
        var perdente = -vincitore;
        if (stato.uscite[perdente] > 0) return 1; // vittoria semplice

        // Gammon o Backgammon
        if (stato.barra[perdente] > 0) return 3;
        var daCasa = (vincitore === BIANCO) ? 1 : 19;
        var aCasa = (vincitore === BIANCO) ? 6 : 24;
        for (var i = daCasa; i <= aCasa; i++) {
            if (stato.punti[i] * perdente > 0) return 3;
        }
        return 2;
    }

    function testoMoltiplicatore(m) {
        if (m === 3) return t('backgammon');
        if (m === 2) return t('gammon');
        return t('vittoriaSemplice');
    }

    function chiudiManche(vincitore) {
        cancellaTimer();
        var molt = calcolaMoltiplicatore(vincitore);
        punteggio[vincitore] += molt;
        aggiornaPannello();

        var tipo = testoMoltiplicatore(molt);

        if (vincitore === BIANCO) suona('snd-vinta');
        else suona('snd-persa');

        if (punteggio[vincitore] >= targetPunti) {
            fase = 'finita';
            partitaIniziata = false;
            if (vincitore === BIANCO) sessione.vinte++;
            else sessione.perse++;
            aggiornaPannello();

            var titolo = (vincitore === BIANCO) ? t('haiVinto') : t('haiPerso');
            var testo = (vincitore === BIANCO)
                ? t('fineTestoVinta')(tipo, punteggio[1], punteggio[-1], targetPunti)
                : t('fineTestoPersa')(tipo, punteggio[1], punteggio[-1], targetPunti);

            scriviMessaggio(titolo);
            var ti = document.getElementById('fine-titolo');
            var te = document.getElementById('fine-testo');
            if (ti) ti.textContent = titolo;
            if (te) te.textContent = testo;

            if (window.sitoPartita) {
                window.sitoPartita.fine(vincitore === BIANCO ? 'won' : 'lost', {
                    dettagli: 'tu=' + punteggio[1] + ';cpu=' + punteggio[-1]
                });
            }

            programma(function () {
                if (typeof window.setupAmazonFinishBanner === 'function') {
                    window.setupAmazonFinishBanner('modal-fine', {
                        modalStyle: { overflow: 'visible' },
                        targetTop: 375,
                        applyModalTop: false,
                        bannerWidth: 700,
                        bannerHeight: 250,
                        bannerTopOffset: 265,
                        leftOffset: -150
                    });
                }
                apri('modal-fine');
            }, 700);
        } else {
            fase = 'manche_finita';
            var mt = document.getElementById('manche-titolo');
            var mte = document.getElementById('manche-testo');
            var mp = document.getElementById('manche-punteggio');
            if (mt) mt.textContent = (vincitore === BIANCO) ? t('mancheVinta') : t('manchePersa');
            if (mte) mte.textContent = tipo;
            if (mp) mp.textContent = t('punteggioMatch')(punteggio[1], punteggio[-1], targetPunti);
            programma(function () { apri('modal-manche'); }, 650);
        }
    }

    // ── Ripartenza tramite reloadWithInterstitial (11.3 del canonico) ────
    var SEGNO_RIPARTENZA = 'backgammon_ripartenza';

    function altraPartita() {
        try {
            sessionStorage.setItem(SEGNO_RIPARTENZA, JSON.stringify({
                difficolta: difficolta,
                targetPunti: targetPunti,
                sessione: sessione
            }));
        } catch (e) { }
        if (typeof window.reloadWithInterstitial === 'function') {
            window.reloadWithInterstitial();
        } else {
            location.reload();
        }
    }

    function leggiRipartenza() {
        var grezzo = null;
        try {
            grezzo = sessionStorage.getItem(SEGNO_RIPARTENZA);
            sessionStorage.removeItem(SEGNO_RIPARTENZA);
        } catch (e) { return null; }
        if (!grezzo) return null;
        try { return JSON.parse(grezzo); } catch (e) { return null; }
    }

    // ── Tastiera ─────────────────────────────────────────────────────────
    function gestisciTastiera(e) {
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        if (modaleAperta()) return;

        if (e.code === 'Space') {
            if (turno === BIANCO && fase === 'attesa_tiro') {
                e.preventDefault();
                tiraDadiUmano();
            }
        } else if (e.key === 'z' || e.key === 'Z') {
            if (turno === BIANCO && fase === 'muovi' && cronologiaTurno.length > 0) {
                e.preventDefault();
                annullaMossa();
            }
        } else if (e.key === 'h' || e.key === 'H') {
            if (turno === BIANCO && fase === 'muovi' && mosseLegaliCorrenti.length > 0) {
                e.preventDefault();
                mostraSuggerimento();
            }
        }
    }

    // ── Collegamento controlli e avvio ───────────────────────────────────

    function collega() {
        document.addEventListener('keydown', gestisciTastiera);

        var bTira = document.getElementById('btn-tira');
        if (bTira) bTira.addEventListener('click', tiraDadiUmano);

        var bAnnulla = document.getElementById('btn-annulla');
        if (bAnnulla) bAnnulla.addEventListener('click', annullaMossa);

        var bHint = document.getElementById('btn-hint');
        if (bHint) bHint.addEventListener('click', mostraSuggerimento);

        var bn = document.getElementById('btn-nuova');
        if (bn) bn.addEventListener('click', function () {
            if (partitaIniziata && fase !== 'finita' && (mosseUmano > 0 || punteggio[1] > 0 || punteggio[-1] > 0)) {
                apri('modal-conferma');
                return;
            }
            impostaRadio('difficolta', difficolta);
            impostaRadio('formato', targetPunti);
            apri('modal-nuova');
        });

        var bSi = document.getElementById('btn-conferma-si');
        if (bSi) bSi.addEventListener('click', function () {
            chiudi('modal-conferma');
            cancellaTimer();
            if (partitaIniziata && window.sitoPartita) {
                window.sitoPartita.fine('abandoned', {
                    dettagli: 'tu=' + punteggio[1] + ';cpu=' + punteggio[-1]
                });
            }
            partitaIniziata = false;
            fase = 'idle';
            impostaRadio('difficolta', difficolta);
            impostaRadio('formato', targetPunti);
            apri('modal-nuova');
        });

        var bNo = document.getElementById('btn-conferma-no');
        if (bNo) bNo.addEventListener('click', function () {
            chiudi('modal-conferma');
        });

        var bi = document.getElementById('btn-inizia');
        if (bi) bi.addEventListener('click', function () {
            difficolta = valoreScelto('difficolta', 'medio');
            targetPunti = parseInt(valoreScelto('formato', '1'), 10) || 1;
            chiudi('modal-nuova');
            iniziaMatch();
        });

        var bpm = document.getElementById('btn-prossima-manche');
        if (bpm) bpm.addEventListener('click', function () {
            chiudi('modal-manche');
            iniziaManche();
        });

        var br = document.getElementById('btn-rigioca');
        if (br) br.addEventListener('click', altraPartita);

        var bc = document.getElementById('btn-cambia');
        if (bc) bc.addEventListener('click', function () {
            chiudi('modal-fine');
            impostaRadio('difficolta', difficolta);
            impostaRadio('formato', targetPunti);
            apri('modal-nuova');
        });
    }

    function init() {
        costruisciTavola();
        collega();

        var torna = leggiRipartenza();
        if (torna) {
            difficolta = torna.difficolta || 'medio';
            targetPunti = Number(torna.targetPunti) || 1;
            impostaRadio('difficolta', difficolta);
            impostaRadio('formato', targetPunti);
            if (torna.sessione) {
                sessione.vinte = Number(torna.sessione.vinte) || 0;
                sessione.perse = Number(torna.sessione.perse) || 0;
            }
            iniziaMatch();
            return;
        }

        stato = statoIniziale();
        disegna(false);
        scriviMessaggio('');
        apri('modal-nuova');
    }

    function avvia() {
        if (typeof window.waitForInterstitial === 'function') {
            window.waitForInterstitial(init);
        } else {
            init();
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', avvia);
    } else {
        avvia();
    }

})();
