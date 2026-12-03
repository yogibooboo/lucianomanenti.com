// cirulla.js -- Cirulla Genovese (variante ligure della Scopa) 1 contro 1.
// Versione di prova separata, pronta per collaudo e futura eventuale integrazione.
//
// Regole liguri implementate:
// - Mazzo 40 carte (Francesi o Napoletane); 3 carte a testa, 4 sul tavolo.
// - Tavolo iniziale: >= 2 Assi -> smazzata annullata e ridistribuita;
//   somma 15 -> 1 scopa al mazziere; somma 30 -> 2 scope al mazziere
//   (con la Matta a terra che puo' completare il 15 o il 30).
// - Prese: carta uguale, somma uguale, somma a 15 con la carta giocata,
//   Asso pigliatutto (se non c'e' un altro Asso a terra: prende tutto e fa
//   scopa solo se sul tavolo c'e' almeno una carta e non e' l'ultima presa;
//   in Liguria l'Asso pigliatutto vale Scopa).
// - Matta = 7 di Cuori (o 7 di Coppe nelle Napoletane): puo' assumere valore
//   1..10 per fare Buona da 3 (somma <= 9) o Buona da 10 (3 carte uguali)
//   prima di giocare la prima carta della mano; dichiarato il valore, lo tiene
//   per la presa/scarto di quella mano, poi torna 7 di Cuori per la Primiera.
// - Fine smazzata: Scope + Buone + Carte (>20) + Quadri/Denari (>5) +
//   Settebello + Primiera + Piccola (A-2-3..6 di Quadri/Denari = 3..6 pt) +
//   Grande (J-Q-K di Quadri/Denari = 5 pt). Tutti i 10 Quadri/Denari = Cappotto
//   (vittoria immediata della partita).

(function () {
    'use strict';

    var SEMI = ['F', 'Q', 'C', 'P']; // F=Fiori/Bastoni, Q=Quadri/Denari, C=Cuori/Coppe, P=Picche/Spade
    var VALORI_SEMI = { F: 0, Q: 1, C: 2, P: 3 };
    var PRIMIERA_VALORI = { 7: 21, 6: 18, 1: 16, 5: 15, 4: 14, 3: 13, 2: 12, 8: 10, 9: 10, 10: 10 };

    var AVVERSARI = [
        { nome: 'Anna', avatar: 'images/avatar/Anna.jpg' },
        { nome: 'Carla', avatar: 'images/avatar/Carla.jpg' },
        { nome: 'Francesca', avatar: 'images/avatar/Francesca.jpg' },
        { nome: 'Marco', avatar: 'images/avatar/Marco.jpg' },
        { nome: 'Paolo', avatar: 'images/avatar/Paolo.jpg' },
        { nome: 'Sergio', avatar: 'images/avatar/Sergio.jpg' }
    ];

    // ── Stato della partita ──────────────────────────────────────────────
    var traguardo = 51;
    var temaMazzo = 'francesi'; // 'francesi' | 'napoletane'
    var avversario = AVVERSARI[0];

    var puntiPartitaTu = 0;
    var puntiPartitaPC = 0;

    var mazzo = [];
    var manoTu = [];
    var manoPC = [];
    var tavolo = [];
    var preseTu = [];
    var presePC = [];

    var scopeTu = 0;
    var scopePC = 0;
    var buoneTu = 0;
    var buonePC = 0;

    var mazziere = 'pc';     // 'tu' | 'pc'
    var turno = 'tu';        // 'tu' | 'pc'
    var stato = 'inizio';    // 'inizio' | 'turno-tu' | 'turno-pc' | 'pausa' | 'finito'
    var ultimoCatturato = null;
    var carteScoperte = false;
    var manoTuScopertaDaBuona = false;
    var manoPCScopertaDaBuona = false;
    var buonaFattaTuInQuestaMano = false;
    var buonaFattaPCInQuestaMano = false;
    var turnoIniziatoNellaManoTu = false;
    var turnoIniziatoNellaManoPC = false;
    var partitaInCorso = false;
    var cappottoVincitore = null; // 'tu' | 'pc' | null

    // Selezione corrente del giocatore
    var cartaSelezionata = null;
    var tavoloSelezionate = [];
    var scelteDisponibili = [];
    var callbackMatta = null;
    var cartaInAttesaDiBuona = null;
    var buonaRifiutataTuInQuestaMano = false;
    var avvisoBuonaSuonatoInQuestaMano = false;

    // ── Utilità carte ────────────────────────────────────────────────────

    function isMatta(c) {
        return c && c.suit === 'C' && c.number === 7;
    }

    function valoreEffettivo(c) {
        if (!c) return 0;
        return (isMatta(c) && c.valoreDichiarato) ? c.valoreDichiarato : c.number;
    }

    function nomeValore(n) {
        if (n === 1) return 'Asso';
        if (n === 8) return temaMazzo === 'napoletane' ? 'Fante' : 'J';
        if (n === 9) return temaMazzo === 'napoletane' ? 'Cavallo' : 'Q';
        if (n === 10) return temaMazzo === 'napoletane' ? 'Re' : 'K';
        return String(n);
    }

    function nomeQuadri() {
        return temaMazzo === 'napoletane' ? 'Denari' : 'Quadri';
    }

    function nomeCuori() {
        return temaMazzo === 'napoletane' ? 'Coppe' : 'Cuori';
    }

    function creaCarta(suit, number) {
        return {
            suit: suit,
            number: number,
            valoreDichiarato: null,
            id: number + '_' + suit + '_' + Math.random().toString(36).slice(2, 7)
        };
    }

    function spritePos(c) {
        var stepX = -88.75;
        var stepY = -120;
        var col = (c.number <= 7) ? (c.number - 1) : (c.number + 2); // 8->10 (J), 9->11 (Q), 10->12 (K)
        var row = VALORI_SEMI[c.suit];
        return { x: stepX * col, y: stepY * row };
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

    // ── Regole Cirulla: prese, buone, matta, punteggi ────────────────────

    function trovaSomme(cards, target, start, curr, out) {
        var s = 0;
        for (var i = 0; i < curr.length; i++) s += valoreEffettivo(curr[i]);
        if (s === target) {
            out.push(curr.slice());
            return;
        }
        if (s > target) return;
        for (var j = start; j < cards.length; j++) {
            curr.push(cards[j]);
            trovaSomme(cards, target, j + 1, curr, out);
            curr.pop();
        }
    }

    function chiaveSet(set) {
        return set.map(function (c) { return c.id; }).sort().join('|');
    }

    // Tutte le prese valide per una carta giocata nella Cirulla:
    // 1) Asso (valore 1): se c'e' un Asso a terra, prende solo un Asso;
    //    altrimenti (se il tavolo non e' vuoto) PIGLIATUTTO (prende tutte le carte).
    // 2) Altre carte: carta uguale, somma uguale al valore, oppure somma a 15
    //    (carta + sottoinsieme del tavolo = 15).
    function calcolaSceltePresaCirulla(carta, tav) {
        if (!tav || tav.length === 0) return [];
        var val = valoreEffettivo(carta);

        if (val === 1) {
            var assiATerra = tav.filter(function (c) { return valoreEffettivo(c) === 1; });
            if (assiATerra.length > 0) {
                return assiATerra.map(function (c) { return [c]; });
            }
            return [tav.slice()];
        }

        var risultati = [];
        var visti = {};
        function aggiungi(set) {
            if (!set || set.length === 0) return;
            var k = chiaveSet(set);
            if (!visti[k]) {
                visti[k] = true;
                risultati.push(set);
            }
        }

        // a) Carta singola dello stesso valore e somme uguali al valore
        // Nella Cirulla non c'e' obbligo di prendere la carta singola uguale:
        // con 1, 3, 4 a terra e un 4 in mano si puo' scegliere liberamente
        // tra il 4 singolo e la somma 1+3.
        var sommeUguali = [];
        trovaSomme(tav, val, 0, [], sommeUguali);
        sommeUguali.forEach(aggiungi);

        // b) Somma a 15 (val + somma(subset) === 15)
        var target15 = 15 - val;
        if (target15 > 0) {
            var somme15 = [];
            trovaSomme(tav, target15, 0, [], somme15);
            somme15.forEach(aggiungi);
        }

        return risultati;
    }

    // Verifica se una mano di 3 carte permette una Buona (Decino=10 o Barsega=3).
    // Restituisce null oppure { tipo: 'decino'|'barsega', punti: 10|3, valoreMatta: number|null }
    function valutaBuona(mano) {
        if (!mano || mano.length !== 3) return null;
        var idxMatta = -1;
        for (var i = 0; i < 3; i++) {
            if (isMatta(mano[i])) idxMatta = i;
        }

        // Senza Matta
        if (idxMatta === -1) {
            var a = mano[0].number, b = mano[1].number, c = mano[2].number;
            if (a === b && b === c) {
                return { tipo: 'decino', punti: 10, valoreMatta: null };
            }
            if (a + b + c <= 9) {
                return { tipo: 'barsega', punti: 3, valoreMatta: null };
            }
            return null;
        }

        // Con la Matta: le altre due carte
        var altre = [];
        for (var j = 0; j < 3; j++) {
            if (j !== idxMatta) altre.push(mano[j].number);
        }
        // Decino: le altre due sono uguali -> Matta prende il loro valore
        if (altre[0] === altre[1]) {
            return { tipo: 'decino', punti: 10, valoreMatta: altre[0] };
        }
        // Barsega: somma delle altre due <= 8 -> Matta puo' valere da 1 fino a (9 - sommaAltre)
        var sommaAltre = altre[0] + altre[1];
        if (sommaAltre <= 8) {
            var maxVal = Math.min(10, 9 - sommaAltre);
            return { tipo: 'barsega', punti: 3, valoreMatta: 1, maxValMatta: maxVal };
        }
        return null;
    }

    // Controllo tavolo iniziale (4 carte):
    // - >= 2 Assi -> annulla smazzata
    // - somma 15 -> 1 scopa al mazziere; somma 30 -> 2 scope al mazziere
    //   (se c'e' la Matta tra le 4 carte, puo' assumere 1..10 per raggiungere 15 o 30).
    function controllaTavoloIniziale(carte4) {
        var nAssi = carte4.filter(function (c) { return c.number === 1; }).length;
        if (nAssi >= 2) return { stato: 'annulla' };

        var matta = null;
        var sommaSenzaMatta = 0;
        for (var i = 0; i < carte4.length; i++) {
            if (isMatta(carte4[i])) matta = carte4[i];
            else sommaSenzaMatta += carte4[i].number;
        }

        if (!matta) {
            if (sommaSenzaMatta === 15) return { stato: 'scopa', scope: 1 };
            if (sommaSenzaMatta === 30) return { stato: 'scopa', scope: 2 };
            return { stato: 'ok' };
        }

        // Con la Matta: prima prova 30 (2 scope), poi 15 (1 scopa)
        var diff30 = 30 - sommaSenzaMatta;
        if (diff30 >= 1 && diff30 <= 10) {
            matta.valoreDichiarato = diff30;
            return { stato: 'scopa', scope: 2, valoreMatta: diff30 };
        }
        var diff15 = 15 - sommaSenzaMatta;
        if (diff15 >= 1 && diff15 <= 10) {
            matta.valoreDichiarato = diff15;
            return { stato: 'scopa', scope: 1, valoreMatta: diff15 };
        }
        return { stato: 'ok' };
    }

    function calcolaPrimiera(prese) {
        var best = { F: 0, Q: 0, C: 0, P: 0 };
        for (var i = 0; i < prese.length; i++) {
            var c = prese[i];
            // La Matta torna 7 di Cuori per la Primiera
            var v = PRIMIERA_VALORI[c.number] || 0;
            if (v > best[c.suit]) best[c.suit] = v;
        }
        if (!best.F || !best.Q || !best.C || !best.P) return 0;
        return best.F + best.Q + best.C + best.P;
    }

    // Piccola: A-2-3 di Quadri/Denari = 3 pt, +1 per ogni carta consecutiva (4, 5, 6)
    function calcolaPiccola(prese) {
        var nums = {};
        for (var i = 0; i < prese.length; i++) {
            if (prese[i].suit === 'Q') nums[prese[i].number] = true;
        }
        if (!nums[1] || !nums[2] || !nums[3]) return 0;
        var pt = 3;
        for (var n = 4; n <= 6; n++) {
            if (nums[n]) pt++;
            else break;
        }
        return pt;
    }

    // Grande: J (8), Q (9), K (10) di Quadri/Denari = 5 pt
    function calcolaGrande(prese) {
        var has8 = false, has9 = false, has10 = false;
        for (var i = 0; i < prese.length; i++) {
            if (prese[i].suit === 'Q') {
                if (prese[i].number === 8) has8 = true;
                if (prese[i].number === 9) has9 = true;
                if (prese[i].number === 10) has10 = true;
            }
        }
        return (has8 && has9 && has10) ? 5 : 0;
    }

    function contaQuadri(prese) {
        var n = 0;
        for (var i = 0; i < prese.length; i++) if (prese[i].suit === 'Q') n++;
        return n;
    }

    function haSettebello(prese) {
        for (var i = 0; i < prese.length; i++) {
            if (prese[i].suit === 'Q' && prese[i].number === 7) return true;
        }
        return false;
    }

    // ── IA Cirulla (euristica mirata al regolamento ligure) ──────────────

    function valoreCartaCirulla(c, miePrese, oppPrese) {
        var v = 4; // base per punto Carte
        var n = c.number;

        if (c.suit === 'Q') {
            v += 20; // Quadri/Denari sono cruciali
            if (n === 7) v += 130; // Settebello

            // Piccola (1, 2, 3, 4, 5, 6 di Quadri)
            if (n >= 1 && n <= 6) {
                var oppHaBasso = oppPrese.some(function (x) { return x.suit === 'Q' && x.number <= 3; });
                var ioHoBasso = miePrese.some(function (x) { return x.suit === 'Q' && x.number <= 3; });
                if (n <= 3) {
                    if (!oppHaBasso) v += 95;       // ancora viva per noi
                    else if (!ioHoBasso) v += 105;  // serve a rompere la Piccola avversaria!
                } else {
                    if (!oppHaBasso) v += (n === 4 ? 50 : n === 5 ? 35 : 25);
                    else if (!ioHoBasso) v += (n === 4 ? 45 : 25);
                }
            }

            // Grande (8, 9, 10 di Quadri = 5 punti!)
            if (n >= 8 && n <= 10) {
                var oppHaFigura = oppPrese.some(function (x) { return x.suit === 'Q' && x.number >= 8; });
                var ioHaFigura = miePrese.some(function (x) { return x.suit === 'Q' && x.number >= 8; });
                if (!oppHaFigura && !ioHaFigura) v += 110;
                else if (ioHaFigura && !oppHaFigura) v += 140; // possiamo chiudere la Grande (+5 pt)
                else if (oppHaFigura && !ioHaFigura) v += 150; // dobbiamo rompere la Grande avversaria!
            }
        }

        // Primiera
        if (n === 7) v += 24;
        else if (n === 6) v += 16;
        else if (n === 1) v += 12;
        else if (n === 5) v += 7;

        return v;
    }

    function sommaTavoloVal(cards) {
        var s = 0;
        for (var i = 0; i < cards.length; i++) s += valoreEffettivo(cards[i]);
        return s;
    }

    function ultimaPresaDellaSmazzata() {
        return mazzo.length === 0 && (manoTu.length + manoPC.length) === 1;
    }

    function punteggioPresaIA(card, captureSet) {
        var score = 100;
        var all = [card].concat(captureSet);
        var val = valoreEffettivo(card);
        var eScopa = (captureSet.length === tavolo.length) && !ultimaPresaDellaSmazzata();

        if (eScopa) score += 260;

        // Non sprecare l'Asso pigliatutto su un tavolo povero (1 carta sola non di Quadri)
        if (val === 1 && !tavolo.some(function (x) { return valoreEffettivo(x) === 1; })) {
            if (tavolo.length === 1 && tavolo[0].suit !== 'Q' && tavolo[0].number !== 7) {
                score -= 120;
            } else if (tavolo.length >= 3) {
                score += 60;
            }
        }

        for (var i = 0; i < all.length; i++) {
            score += valoreCartaCirulla(all[i], presePC, preseTu);
        }

        // Valuta il tavolo residuo dopo la presa: nella Cirulla lasciare somma 1..14
        // espone a scopa (uguale o somma 15). Somma >= 15 e' piu' sicura.
        var residuo = tavolo.filter(function (c) {
            return !captureSet.some(function (p) { return p.id === c.id; });
        });
        if (residuo.length > 0 && !ultimaPresaDellaSmazzata()) {
            var sr = sommaTavoloVal(residuo);
            if (sr >= 15) score += 35;
            else if (sr >= 5 && sr <= 14) score -= 45;
            else score -= 30;
        }

        return score;
    }

    function punteggioScartoIA(card) {
        var score = 0;
        var val = valoreEffettivo(card);
        var nuovaSomma = sommaTavoloVal(tavolo) + val;

        // Difesa anti-scopa specifica per la Cirulla: superare 14 impedisce
        // sia la scopa per somma uguale (max 10) sia la scopa del 15!
        if (nuovaSomma >= 15) {
            score += 75;
        } else if (nuovaSomma === 14) {
            score -= 55; // 14 + Asso = 15 (scopa!)
        } else if (nuovaSomma >= 5 && nuovaSomma <= 13) {
            score -= 35;
        } else {
            score -= 25;
        }

        // Penalizza il regalare carte di valore all'avversario
        score -= valoreCartaCirulla(card, preseTu, presePC) * 0.65;

        // Non scartare mai un Asso a tavolo vuoto se si puo' evitare
        if (val === 1) score -= 45;

        return score;
    }

    // ── Rendering UI ─────────────────────────────────────────────────────

    function mostraNotifica(testo, durata) {
        var campo = document.getElementById('campogioco');
        if (!campo) return;
        var div = document.createElement('div');
        div.className = 'notifica-cirulla';
        div.textContent = testo;
        campo.appendChild(div);
        setTimeout(function () {
            if (div.parentNode) div.parentNode.removeChild(div);
        }, durata || 1800);
    }

    function aggiornaMessaggio(testo) {
        var el = document.getElementById('messaggio-stato');
        if (el) el.textContent = testo;
    }

    function creaElementoCarta(c, coperta) {
        var div = document.createElement('div');
        div.className = 'carta' + (coperta ? ' coperta-blu' : '');
        div.dataset.id = c.id;
        if (!coperta) {
            var pos = spritePos(c);
            div.style.backgroundPosition = pos.x + 'px ' + pos.y + 'px';
            if (isMatta(c)) {
                var badge = document.createElement('span');
                badge.className = 'badge-matta';
                badge.textContent = c.valoreDichiarato
                    ? ('MATTA = ' + nomeValore(c.valoreDichiarato))
                    : 'MATTA';
                div.appendChild(badge);
            }
        }
        return div;
    }

    function aggiornaStatoTurnoUI() {
        var campo = document.getElementById('campogioco');
        var aTu = document.getElementById('area-giocatore');
        var aPC = document.getElementById('area-computer');
        if (campo) campo.classList.toggle('turno-giocatore', stato === 'turno-tu');
        if (aTu) aTu.classList.toggle('attivo', stato === 'turno-tu');
        if (aPC) aPC.classList.toggle('attivo', stato === 'turno-pc');

        var bTu = document.getElementById('dealer-badge-tu');
        var bPC = document.getElementById('dealer-badge-pc');
        if (bTu) bTu.style.display = (mazziere === 'tu') ? 'block' : 'none';
        if (bPC) bPC.style.display = (mazziere === 'pc') ? 'block' : 'none';
    }

    function aggiornaPannelli() {
        document.getElementById('punti-noi').textContent = String(puntiPartitaTu);
        document.getElementById('punti-loro').textContent = String(puntiPartitaPC);
        document.getElementById('torneo-info').textContent = 'Traguardo: ' + traguardo + ' punti';

        document.getElementById('prog-label-quadri').textContent = nomeQuadri();
        document.getElementById('prog-scope-tu').textContent = String(scopeTu + buoneTu);
        document.getElementById('prog-scope-pc').textContent = String(scopePC + buonePC);
        document.getElementById('prog-carte-tu').textContent = String(preseTu.length);
        document.getElementById('prog-carte-pc').textContent = String(presePC.length);
        document.getElementById('prog-quadri-tu').textContent = String(contaQuadri(preseTu));
        document.getElementById('prog-quadri-pc').textContent = String(contaQuadri(presePC));
        document.getElementById('prog-settebello-tu').textContent = haSettebello(preseTu) ? 'S\u00ec' : 'No';
        document.getElementById('prog-settebello-pc').textContent = haSettebello(presePC) ? 'S\u00ec' : 'No';
        document.getElementById('prog-primiera-tu').textContent = String(calcolaPrimiera(preseTu));
        document.getElementById('prog-primiera-pc').textContent = String(calcolaPrimiera(presePC));

        // Aggiorna le due righe visive Piccola (A..6) e Grande (J/Q/K o F/C/R) di Quadri/Denari
        var carteSeq = [1, 2, 3, 4, 5, 6, 8, 9, 10];
        var etichetteFig = (temaMazzo === 'napoletane')
            ? { 8: 'F', 9: 'C', 10: 'R' }
            : { 8: 'J', 9: 'Q', 10: 'K' };
        for (var k = 0; k < carteSeq.length; k++) {
            var num = carteSeq[k];
            var elSeq = document.getElementById('seq-q-' + num);
            if (!elSeq) continue;
            if (etichetteFig[num]) elSeq.textContent = etichetteFig[num];
            var presaDaTu = preseTu.some(function (c) { return c.suit === 'Q' && c.number === num; });
            var presaDaPC = presePC.some(function (c) { return c.suit === 'Q' && c.number === num; });
            elSeq.className = 'seq-c' + (presaDaTu ? ' tu' : (presaDaPC ? ' pc' : ''));
        }

        document.getElementById('mazzo-count').textContent = String(mazzo.length);
        document.getElementById('mazzo-blocco').style.opacity = mazzo.length > 0 ? '1' : '0.25';
        document.getElementById('presa-count-player').textContent = 'Prese: ' + preseTu.length;
        document.getElementById('presa-count-pc').textContent = 'Prese: ' + presePC.length;

        // Mostra un dorso sulle pile prese se non vuote
        renderPilaPrese('presa-giocatore', preseTu.length, 'presa-count-player');
        renderPilaPrese('presa-computer', presePC.length, 'presa-count-pc');
    }

    function renderPilaPrese(elId, count, labelId) {
        var el = document.getElementById(elId);
        if (!el) return;
        var old = el.querySelector('.carta');
        if (old) old.remove();
        if (count > 0) {
            var dorso = document.createElement('div');
            dorso.className = 'carta coperta-blu';
            dorso.style.pointerEvents = 'none';
            el.insertBefore(dorso, document.getElementById(labelId));
        }
    }

    function renderManiETavolo() {
        var contTu = document.getElementById('carte-giocatore');
        var contPC = document.getElementById('carte-computer');
        var contTav = document.getElementById('tavolo');
        contTu.innerHTML = '';
        contPC.innerHTML = '';
        contTav.innerHTML = '';

        manoTu.forEach(function (c) {
            var el = creaElementoCarta(c, false);
            if (cartaSelezionata && cartaSelezionata.id === c.id) {
                el.classList.add('selezionata');
            }
            el.addEventListener('click', function () { clicCartaGiocatore(c); });
            contTu.appendChild(el);
        });

        var mostraPC = carteScoperte || manoPCScopertaDaBuona;
        manoPC.forEach(function (c) {
            var el = creaElementoCarta(c, !mostraPC);
            el.id = 'card-pc-' + c.id;
            contPC.appendChild(el);
        });

        tavolo.forEach(function (c) {
            var el = creaElementoCarta(c, false);
            el.id = 'card-tav-' + c.id;
            if (tavoloSelezionate.some(function (x) { return x.id === c.id; })) {
                el.classList.add('selezionata');
            }
            el.addEventListener('click', function () { clicCartaTavolo(c); });
            contTav.appendChild(el);
        });

        aggiornaPulsantiAzione();
    }

    function aggiornaPulsantiAzione() {
        var btnPrendi = document.getElementById('btn-prendi');
        var btnBuona = document.getElementById('btn-buona');

        // Pulsante PRENDI attivo se la selezione corrente corrisponde a una presa valida
        var presaValida = false;
        if (stato === 'turno-tu' && cartaSelezionata && tavoloSelezionate.length > 0) {
            var kSel = chiaveSet(tavoloSelezionate);
            presaValida = scelteDisponibili.some(function (s) { return chiaveSet(s) === kSel; });
        }
        btnPrendi.style.display = presaValida ? 'inline-block' : 'none';

        // Pulsante DICHIARA BUONA visibile solo prima della prima mossa della mano
        var buona = null;
        if (stato === 'turno-tu' && !buonaFattaTuInQuestaMano && !turnoIniziatoNellaManoTu && manoTu.length === 3) {
            buona = valutaBuona(manoTu);
        }
        if (buona) {
            btnBuona.textContent = buona.tipo === 'decino'
                ? 'BUSSA! DECINO (+10)'
                : 'BUSSA! BUONA DA 3 (+3)';
            btnBuona.style.display = 'inline-block';
        } else {
            btnBuona.style.display = 'none';
        }
    }

    // ── Modali ───────────────────────────────────────────────────────────

    function apriModale(id) {
        document.getElementById('schermo').style.display = 'block';
        document.getElementById(id).style.display = 'block';
    }

    function chiudiModale(id) {
        document.getElementById(id).style.display = 'none';
        document.getElementById('schermo').style.display = 'none';
    }

    function chiediValoreMatta(titolo, descrizione, valoriAmmessi, onScelta) {
        document.getElementById('matta-titolo').textContent = titolo;
        document.getElementById('matta-desc').textContent = descrizione;
        var cont = document.getElementById('matta-scelte');
        cont.innerHTML = '';
        callbackMatta = onScelta;

        valoriAmmessi.forEach(function (v) {
            var btn = document.createElement('button');
            btn.className = 'btn-matta-val';
            btn.textContent = nomeValore(v);
            btn.addEventListener('click', function () {
                chiudiModale('modal-matta');
                var cb = callbackMatta;
                callbackMatta = null;
                if (cb) cb(v);
            });
            cont.appendChild(btn);
        });
        apriModale('modal-matta');
    }

    // ── Flusso di gioco ──────────────────────────────────────────────────

    function creaEMescolaMazzo() {
        var m = [];
        for (var s = 0; s < SEMI.length; s++) {
            for (var n = 1; n <= 10; n++) {
                m.push(creaCarta(SEMI[s], n));
            }
        }
        for (var i = m.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var tmp = m[i];
            m[i] = m[j];
            m[j] = tmp;
        }
        return m;
    }

    function avviaNuovaSmazzata() {
        // Rimescola finche' il tavolo iniziale non ha meno di 2 Assi
        var tentativi = 0;
        var checkTavolo;
        do {
            mazzo = creaEMescolaMazzo();
            manoTu = [];
            manoPC = [];
            tavolo = [mazzo.pop(), mazzo.pop(), mazzo.pop(), mazzo.pop()];
            checkTavolo = controllaTavoloIniziale(tavolo);
            tentativi++;
        } while (checkTavolo.stato === 'annulla' && tentativi < 20);

        preseTu = [];
        presePC = [];
        scopeTu = 0;
        scopePC = 0;
        buoneTu = 0;
        buonePC = 0;
        ultimoCatturato = null;
        cappottoVincitore = null;
        cartaSelezionata = null;
        tavoloSelezionate = [];
        scelteDisponibili = [];

        // Distribuisci le prime 3 carte a testa
        distribuisciTreCarte();

        // Se le 4 carte iniziali sommano 15 o 30, il mazziere le incassa subito!
        if (checkTavolo.stato === 'scopa') {
            var sc = checkTavolo.scope;
            var msgChi = (mazziere === 'tu') ? 'Hai fatto ' : (avversario.nome + ' ha fatto ');
            if (mazziere === 'tu') {
                scopeTu += sc;
                preseTu = preseTu.concat(tavolo);
                ultimoCatturato = 'tu';
            } else {
                scopePC += sc;
                presePC = presePC.concat(tavolo);
                ultimoCatturato = 'pc';
            }
            tavolo = [];
            suona('snd-scopa');
            mostraNotifica(sc === 2 ? 'TRENTA A TERRA! (+2)' : 'QUINDICI A TERRA! (+1)', 2200);
            aggiornaMessaggio(msgChi + (sc === 2 ? '30 a terra: 2 scope al mazziere!' : '15 a terra: 1 scopa al mazziere!'));
        }

        // Inizia chi NON e' il mazziere
        turno = (mazziere === 'tu') ? 'pc' : 'tu';
        aggiornaPannelli();
        renderManiETavolo();

        if (checkTavolo.stato === 'scopa') {
            stato = 'pausa';
            aggiornaStatoTurnoUI();
            setTimeout(avviaTurnoCorrente, 1600);
        } else {
            avviaTurnoCorrente();
        }
    }

    function distribuisciTreCarte() {
        manoTu = [mazzo.pop(), mazzo.pop(), mazzo.pop()];
        manoPC = [mazzo.pop(), mazzo.pop(), mazzo.pop()];
        manoTuScopertaDaBuona = false;
        manoPCScopertaDaBuona = false;
        buonaFattaTuInQuestaMano = false;
        buonaFattaPCInQuestaMano = false;
        buonaRifiutataTuInQuestaMano = false;
        avvisoBuonaSuonatoInQuestaMano = false;
        cartaInAttesaDiBuona = null;
        turnoIniziatoNellaManoTu = false;
        turnoIniziatoNellaManoPC = false;
    }

    function avviaTurnoCorrente() {
        cartaSelezionata = null;
        tavoloSelezionate = [];
        scelteDisponibili = [];

        if (turno === 'tu') {
            stato = 'turno-tu';
            aggiornaStatoTurnoUI();
            renderManiETavolo();
            var b = (!buonaFattaTuInQuestaMano && !turnoIniziatoNellaManoTu) ? valutaBuona(manoTu) : null;
            if (b) {
                aggiornaMessaggio('Hai una Buona da ' + b.punti + ' punti! Premi BUSSA prima di giocare.');
                if (!avvisoBuonaSuonatoInQuestaMano) {
                    avvisoBuonaSuonatoInQuestaMano = true;
                    suona('snd-scopa');
                }
            } else {
                aggiornaMessaggio('Tocca a te: clicca una carta da giocare.');
            }
        } else {
            stato = 'turno-pc';
            aggiornaStatoTurnoUI();
            renderManiETavolo();
            aggiornaMessaggio('Turno di ' + avversario.nome + '...');
            setTimeout(eseguiTurnoPC, 700);
        }
    }

    // ── Dichiarazione Buona (Giocatore e PC) ─────────────────────────────

    function dichiaraBuonaTu() {
        if (stato !== 'turno-tu' || buonaFattaTuInQuestaMano || turnoIniziatoNellaManoTu) return;
        var b = valutaBuona(manoTu);
        if (!b) return;

        // Se e' una Barsega con la Matta e c'e' scelta sul valore (1..maxValMatta),
        // lascia scegliere al giocatore (cosi' puo' prepararsi un 15!)
        var matta = manoTu.filter(isMatta)[0];
        if (matta && b.tipo === 'barsega' && b.maxValMatta > 1) {
            var opzioni = [];
            for (var v = 1; v <= b.maxValMatta; v++) opzioni.push(v);
            chiediValoreMatta(
                'Buona da 3 con la Matta',
                'Scegli il valore del 7 di ' + nomeCuori() + ' (da 1 a ' + b.maxValMatta + ' per restare entro somma 9):',
                opzioni,
                function (valScelto) {
                    matta.valoreDichiarato = valScelto;
                    applicaBuonaTu(b);
                }
            );
            return;
        }
        if (matta && b.valoreMatta) {
            matta.valoreDichiarato = b.valoreMatta;
        }
        applicaBuonaTu(b);
    }

    function applicaBuonaTu(b) {
        buonaFattaTuInQuestaMano = true;
        manoTuScopertaDaBuona = true;
        buoneTu += b.punti;
        suona('snd-speciale');
        mostraNotifica(b.tipo === 'decino' ? 'BUONA DA 10! (+10)' : 'BUONA DA 3! (+3)', 2000);
        aggiornaMessaggio('Hai dichiarato ' + (b.tipo === 'decino' ? 'Decino (+10)' : 'Buona da 3 (+3)') + '. Ora gioca una carta.');
        aggiornaPannelli();
        renderManiETavolo();
    }

    function controllaBuonaPC() {
        if (buonaFattaPCInQuestaMano || turnoIniziatoNellaManoPC || manoPC.length !== 3) return false;
        var b = valutaBuona(manoPC);
        if (!b) return false;

        var matta = manoPC.filter(isMatta)[0];
        if (matta) {
            if (b.tipo === 'decino') {
                matta.valoreDichiarato = b.valoreMatta;
            } else {
                // Sceglie il valore della Matta (1..maxValMatta) che da' la presa migliore ora
                var bestVal = 1;
                var bestScore = -9999;
                for (var v = 1; v <= (b.maxValMatta || 1); v++) {
                    matta.valoreDichiarato = v;
                    var scelte = calcolaSceltePresaCirulla(matta, tavolo);
                    var s = (scelte.length > 0) ? punteggioPresaIA(matta, scelte[0]) : punteggioScartoIA(matta);
                    if (s > bestScore) { bestScore = s; bestVal = v; }
                }
                matta.valoreDichiarato = bestVal;
            }
        }

        buonaFattaPCInQuestaMano = true;
        manoPCScopertaDaBuona = true;
        buonePC += b.punti;
        suona('snd-speciale');
        mostraNotifica(avversario.nome + ': ' + (b.tipo === 'decino' ? 'DECINO (+10)!' : 'BUONA DA 3 (+3)!'), 2000);
        aggiornaMessaggio(avversario.nome + ' dichiara ' + (b.tipo === 'decino' ? 'Decino (+10)!' : 'Buona da 3 (+3)!'));
        aggiornaPannelli();
        renderManiETavolo();
        return true;
    }

    // ── Interazione Giocatore ────────────────────────────────────────────

    function clicCartaGiocatore(card) {
        if (stato !== 'turno-tu') return;

        // Paracadute anti-dimenticanza: se ha una Buona non ancora dichiarata
        // e non l'ha gia' rifiutata, chiede conferma prima di giocare la carta.
        if (!buonaFattaTuInQuestaMano && !buonaRifiutataTuInQuestaMano && !turnoIniziatoNellaManoTu && manoTu.length === 3) {
            var b = valutaBuona(manoTu);
            if (b) {
                cartaInAttesaDiBuona = card;
                var nomeB = (b.tipo === 'decino') ? 'un Decino (+10 punti)' : 'una Buona da 3 (+3 punti)';
                document.getElementById('buona-ricordo-titolo').textContent =
                    (b.tipo === 'decino') ? 'Hai un Decino (+10)!' : 'Hai una Buona da 3 (+3)!';
                document.getElementById('buona-ricordo-testo').textContent =
                    'Hai in mano ' + nomeB + '. Vuoi bussare prima di giocare?';
                document.getElementById('btn-buona-ricordo-si').textContent =
                    (b.tipo === 'decino') ? 'S\u00cc, BUSSA! (+10)' : 'S\u00cc, BUSSA! (+3)';
                apriModale('modal-buona-ricordo');
                return;
            }
        }

        // Se si clicca di nuovo la carta gia' selezionata -> deseleziona
        if (cartaSelezionata && cartaSelezionata.id === card.id) {
            cartaSelezionata = null;
            tavoloSelezionate = [];
            scelteDisponibili = [];
            renderManiETavolo();
            aggiornaMessaggio('Tocca a te: clicca una carta da giocare.');
            return;
        }

        cartaSelezionata = card;
        tavoloSelezionate = [];
        scelteDisponibili = calcolaSceltePresaCirulla(card, tavolo);

        if (scelteDisponibili.length === 0) {
            // Nessuna presa possibile: cala direttamente la carta sul tavolo
            eseguiMossa('tu', card, []);
            return;
        }

        if (scelteDisponibili.length === 1) {
            // Una sola presa possibile: eseguila subito
            eseguiMossa('tu', card, scelteDisponibili[0]);
            return;
        }

        // Piu' prese possibili (es. carta uguale vs somma a 15, o piu' combinazioni):
        // lascia selezionare sul tavolo e confermare con PRENDI
        renderManiETavolo();
        aggiornaMessaggio('Pi\u00f9 prese possibili: clicca le carte sul tavolo da prendere e premi PRENDI.');
    }

    function clicCartaTavolo(card) {
        if (stato !== 'turno-tu' || !cartaSelezionata || scelteDisponibili.length <= 1) return;

        var idx = -1;
        for (var i = 0; i < tavoloSelezionate.length; i++) {
            if (tavoloSelezionate[i].id === card.id) { idx = i; break; }
        }
        if (idx >= 0) tavoloSelezionate.splice(idx, 1);
        else tavoloSelezionate.push(card);

        renderManiETavolo();
    }

    function confermaPresaGiocatore() {
        if (stato !== 'turno-tu' || !cartaSelezionata || tavoloSelezionate.length === 0) return;
        var kSel = chiaveSet(tavoloSelezionate);
        var match = null;
        for (var i = 0; i < scelteDisponibili.length; i++) {
            if (chiaveSet(scelteDisponibili[i]) === kSel) {
                match = scelteDisponibili[i];
                break;
            }
        }
        if (!match) return;
        eseguiMossa('tu', cartaSelezionata, match);
    }

    // ── Turno del Computer ───────────────────────────────────────────────

    function eseguiTurnoPC() {
        if (stato !== 'turno-pc') return;

        if (controllaBuonaPC()) {
            setTimeout(eseguiTurnoPC, 1400);
            return;
        }

        var mosse = [];
        manoPC.forEach(function (card) {
            var scelte = calcolaSceltePresaCirulla(card, tavolo);
            if (scelte.length === 0) {
                mosse.push({ card: card, set: [], score: punteggioScartoIA(card) });
            } else {
                scelte.forEach(function (s) {
                    mosse.push({ card: card, set: s, score: punteggioPresaIA(card, s) });
                });
            }
        });

        mosse.sort(function (a, b) { return b.score - a.score; });
        var scelta = mosse[0];

        // Evidenzia brevemente la carta scelta dal PC e le carte prese sul tavolo
        var elPC = document.getElementById('card-pc-' + scelta.card.id);
        if (elPC) {
            elPC.classList.remove('coperta-blu');
            var pos = spritePos(scelta.card);
            elPC.style.backgroundPosition = pos.x + 'px ' + pos.y + 'px';
            elPC.classList.add('evidenziata-presa');
        }
        scelta.set.forEach(function (c) {
            var elT = document.getElementById('card-tav-' + c.id);
            if (elT) elT.classList.add('evidenziata-presa');
        });

        var valStr = nomeValore(valoreEffettivo(scelta.card));
        if (scelta.set.length === 0) {
            aggiornaMessaggio(avversario.nome + ' cala ' + valStr + '.');
        } else {
            aggiornaMessaggio(avversario.nome + ' gioca ' + valStr + ' e prende!');
        }

        stato = 'pausa';
        setTimeout(function () {
            eseguiMossa('pc', scelta.card, scelta.set);
        }, 900);
    }

    // ── Esecuzione mossa comune (Tu e PC) ────────────────────────────────

    function eseguiMossa(chi, card, captureSet) {
        stato = 'pausa';
        var eUltimaPresa = ultimaPresaDellaSmazzata();

        if (chi === 'tu') {
            turnoIniziatoNellaManoTu = true;
            manoTu = manoTu.filter(function (c) { return c.id !== card.id; });
        } else {
            turnoIniziatoNellaManoPC = true;
            manoPC = manoPC.filter(function (c) { return c.id !== card.id; });
        }

        cartaSelezionata = null;
        tavoloSelezionate = [];
        scelteDisponibili = [];

        if (captureSet.length === 0) {
            tavolo.push(card);
            suona('snd-carta');
        } else {
            tavolo = tavolo.filter(function (c) {
                return !captureSet.some(function (p) { return p.id === c.id; });
            });
            var preseOra = [card].concat(captureSet);
            if (chi === 'tu') {
                preseTu = preseTu.concat(preseOra);
                ultimoCatturato = 'tu';
            } else {
                presePC = presePC.concat(preseOra);
                ultimoCatturato = 'pc';
            }
            suona('snd-presa');

            // Scopa? (nella Cirulla ligure anche l'Asso pigliatutto fa Scopa,
            // ma mai sull'ultima carta della smazzata)
            if (tavolo.length === 0 && !eUltimaPresa) {
                if (chi === 'tu') scopeTu++;
                else scopePC++;
                suona('snd-scopa');
                mostraNotifica(chi === 'tu' ? 'SCOPA!' : (avversario.nome + ': SCOPA!'), 1500);
            } else if (preseOra.some(function (c) { return c.suit === 'Q' && c.number === 7; })) {
                suona('snd-speciale');
                mostraNotifica(chi === 'tu' ? 'SETTEBELLO!' : (avversario.nome + ': SETTEBELLO!'), 1400);
            }
        }

        aggiornaPannelli();
        renderManiETavolo();

        setTimeout(prossimoPasso, 550);
    }

    function prossimoPasso() {
        // Entrambi senza carte in mano?
        if (manoTu.length === 0 && manoPC.length === 0) {
            if (mazzo.length >= 6) {
                distribuisciTreCarte();
                suona('snd-carta');
                turno = (turno === 'tu') ? 'pc' : 'tu';
                aggiornaPannelli();
                renderManiETavolo();
                avviaTurnoCorrente();
                return;
            }
            // Fine smazzata: le carte rimaste sul tavolo vanno a chi ha preso per ultimo
            if (tavolo.length > 0) {
                if (ultimoCatturato === 'tu') preseTu = preseTu.concat(tavolo);
                else presePC = presePC.concat(tavolo);
                tavolo = [];
            }
            aggiornaPannelli();
            renderManiETavolo();
            chiudiSmazzata();
            return;
        }

        turno = (turno === 'tu') ? 'pc' : 'tu';
        avviaTurnoCorrente();
    }

    // ── Calcolo punteggio fine smazzata ──────────────────────────────────

    function chiudiSmazzata() {
        stato = 'pausa';
        var qTu = contaQuadri(preseTu);
        var qPC = contaQuadri(presePC);

        // Cappotto: tutti i 10 Quadri/Denari -> vittoria immediata
        if (qTu === 10) cappottoVincitore = 'tu';
        else if (qPC === 10) cappottoVincitore = 'pc';

        var ptCarteTu = preseTu.length > 20 ? 1 : 0;
        var ptCartePC = presePC.length > 20 ? 1 : 0;
        var ptQuadriTu = qTu > 5 ? 1 : 0;
        var ptQuadriPC = qPC > 5 ? 1 : 0;
        var pt7Tu = haSettebello(preseTu) ? 1 : 0;
        var pt7PC = haSettebello(presePC) ? 1 : 0;

        var prTu = calcolaPrimiera(preseTu);
        var prPC = calcolaPrimiera(presePC);
        var ptPrimTu = prTu > prPC ? 1 : 0;
        var ptPrimPC = prPC > prTu ? 1 : 0;

        var ptPicTu = calcolaPiccola(preseTu);
        var ptPicPC = calcolaPiccola(presePC);
        var ptGraTu = calcolaGrande(preseTu);
        var ptGraPC = calcolaGrande(presePC);

        var totTu = scopeTu + buoneTu + ptCarteTu + ptQuadriTu + pt7Tu + ptPrimTu + ptPicTu + ptGraTu;
        var totPC = scopePC + buonePC + ptCartePC + ptQuadriPC + pt7PC + ptPrimPC + ptPicPC + ptGraPC;

        puntiPartitaTu += totTu;
        puntiPartitaPC += totPC;
        aggiornaPannelli();

        var righe = [
            ['Scope', scopeTu, scopePC],
            ['Buone (Accuse)', buoneTu, buonePC],
            ['Carte (' + preseTu.length + ' vs ' + presePC.length + ')', ptCarteTu, ptCartePC],
            [nomeQuadri() + ' (' + qTu + ' vs ' + qPC + ')', ptQuadriTu, ptQuadriPC],
            ['Settebello', pt7Tu, pt7PC],
            ['Primiera (' + prTu + ' vs ' + prPC + ')', ptPrimTu, ptPrimPC],
            ['Piccola', ptPicTu, ptPicPC],
            ['Grande', ptGraTu, ptGraPC]
        ];

        var tbody = document.getElementById('smazzata-righe');
        tbody.innerHTML = '';
        righe.forEach(function (r) {
            var tr = document.createElement('tr');
            tr.innerHTML = '<td>' + r[0] + '</td><td>' + r[1] + '</td><td>' + r[2] + '</td>';
            tbody.appendChild(tr);
        });

        var trTot = document.createElement('tr');
        trTot.className = 'riga-totale';
        trTot.innerHTML = '<td>Totale smazzata</td><td>+' + totTu + '</td><td>+' + totPC + '</td>';
        tbody.appendChild(trTot);

        var trMatch = document.createElement('tr');
        trMatch.className = 'riga-totale';
        trMatch.innerHTML = '<td>Totale partita (a ' + traguardo + ')</td><td>' + puntiPartitaTu + '</td><td>' + puntiPartitaPC + '</td>';
        tbody.appendChild(trMatch);

        var partitaFinita = !!cappottoVincitore ||
            ((puntiPartitaTu >= traguardo || puntiPartitaPC >= traguardo) && puntiPartitaTu !== puntiPartitaPC);

        var btnProssima = document.getElementById('btn-prossima-smazzata');
        btnProssima.textContent = partitaFinita ? 'VEDI RISULTATO FINALE' : 'PROSSIMA SMAZZATA';
        document.getElementById('smazzata-titolo').textContent = cappottoVincitore
            ? 'Cappotto! Tutti i 10 ' + nomeQuadri() + '!'
            : 'Punteggio della smazzata';

        apriModale('modal-smazzata');
    }

    function continuaDopoSmazzata() {
        chiudiModale('modal-smazzata');

        var vintaTu = cappottoVincitore === 'tu' ||
            (!cappottoVincitore && puntiPartitaTu >= traguardo && puntiPartitaTu > puntiPartitaPC);
        var vintaPC = cappottoVincitore === 'pc' ||
            (!cappottoVincitore && puntiPartitaPC >= traguardo && puntiPartitaPC > puntiPartitaTu);

        if (vintaTu || vintaPC) {
            stato = 'finito';
            partitaInCorso = false;
            var esito = vintaTu ? 'won' : 'lost';
            suona(vintaTu ? 'snd-vinta' : 'snd-persa');

            document.getElementById('fine-titolo').textContent = vintaTu ? 'Hai vinto!' : 'Ha vinto ' + avversario.nome;
            var notaCappotto = cappottoVincitore ? ' Vittoria per Cappotto (tutti i 10 ' + nomeQuadri() + ')!' : '';
            document.getElementById('fine-testo').textContent =
                'Punteggio finale: Tu ' + puntiPartitaTu + ' — ' + avversario.nome + ' ' + puntiPartitaPC + '.' + notaCappotto;

            if (window.sitoPartita) {
                window.sitoPartita.fine(esito, {
                    dettagli: 'tu=' + puntiPartitaTu + ';pc=' + puntiPartitaPC
                });
            }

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
            apriModale('modal-fine');
            return;
        }

        // Alterna il mazziere e inizia la smazzata successiva
        mazziere = (mazziere === 'tu') ? 'pc' : 'tu';
        avviaNuovaSmazzata();
    }

    // ── Avvio partita, opzioni, tema mazzo, ripartenza ───────────────────

    function applicaTemaMazzo(tema) {
        temaMazzo = (tema === 'napoletane') ? 'napoletane' : 'francesi';
        var campo = document.getElementById('campogioco');
        if (campo) campo.classList.toggle('napoletane', temaMazzo === 'napoletane');
        var btn = document.getElementById('btn-mazzo');
        if (btn) btn.textContent = 'Mazzo: ' + (temaMazzo === 'napoletane' ? 'Napoletane' : 'Francesi');
        try { localStorage.setItem('cirulla-mazzo', temaMazzo); } catch (e) { }
    }

    function iniziaPartita() {
        puntiPartitaTu = 0;
        puntiPartitaPC = 0;
        partitaInCorso = true;
        mazziere = Math.random() < 0.5 ? 'tu' : 'pc';

        if (window.sitoPartita) {
            window.sitoPartita.inizio('ligure/' + traguardo);
        }
        avviaNuovaSmazzata();
    }

    var SEGNO_RIPARTENZA = 'cirulla_ripartenza';

    function altraPartita() {
        try {
            sessionStorage.setItem(SEGNO_RIPARTENZA, JSON.stringify({
                traguardo: traguardo,
                temaMazzo: temaMazzo
            }));
        } catch (e) { }
        if (typeof window.reloadWithInterstitial === 'function') {
            window.reloadWithInterstitial();
        } else {
            location.reload();
        }
    }

    function leggiRipartenza() {
        try {
            var raw = sessionStorage.getItem(SEGNO_RIPARTENZA);
            sessionStorage.removeItem(SEGNO_RIPARTENZA);
            return raw ? JSON.parse(raw) : null;
        } catch (e) { return null; }
    }

    function valoreRadio(nome, def) {
        var els = document.querySelectorAll('input[name="' + nome + '"]');
        for (var i = 0; i < els.length; i++) if (els[i].checked) return els[i].value;
        return def;
    }

    function impostaRadio(nome, val) {
        var els = document.querySelectorAll('input[name="' + nome + '"]');
        for (var i = 0; i < els.length; i++) els[i].checked = (els[i].value === String(val));
    }

    function collegaEventi() {
        document.getElementById('btn-inizia').addEventListener('click', function () {
            traguardo = parseInt(valoreRadio('traguardo', '51'), 10) || 51;
            applicaTemaMazzo(valoreRadio('mazzo', 'francesi'));
            chiudiModale('modal-nuova');
            iniziaPartita();
        });

        document.getElementById('btn-prendi').addEventListener('click', confermaPresaGiocatore);
        document.getElementById('btn-buona').addEventListener('click', dichiaraBuonaTu);
        document.getElementById('btn-prossima-smazzata').addEventListener('click', continuaDopoSmazzata);

        document.getElementById('btn-matta-annulla').addEventListener('click', function () {
            callbackMatta = null;
            chiudiModale('modal-matta');
        });

        document.getElementById('btn-mazzo').addEventListener('click', function () {
            applicaTemaMazzo(temaMazzo === 'francesi' ? 'napoletane' : 'francesi');
            aggiornaPannelli();
            renderManiETavolo();
        });

        document.getElementById('btn-scopri').addEventListener('click', function () {
            carteScoperte = !carteScoperte;
            document.getElementById('btn-scopri').textContent = carteScoperte ? 'Copri Carte' : 'Scopri Carte';
            renderManiETavolo();
        });

        document.getElementById('btn-nuova').addEventListener('click', function () {
            if (partitaInCorso && stato !== 'finito') {
                apriModale('modal-conferma');
            } else {
                impostaRadio('traguardo', traguardo);
                impostaRadio('mazzo', temaMazzo);
                apriModale('modal-nuova');
            }
        });

        document.getElementById('btn-conferma-si').addEventListener('click', function () {
            chiudiModale('modal-conferma');
            if (partitaInCorso && window.sitoPartita) {
                window.sitoPartita.fine('abandoned', {
                    dettagli: 'tu=' + puntiPartitaTu + ';pc=' + puntiPartitaPC
                });
            }
            partitaInCorso = false;
            impostaRadio('traguardo', traguardo);
            impostaRadio('mazzo', temaMazzo);
            apriModale('modal-nuova');
        });

        document.getElementById('btn-conferma-no').addEventListener('click', function () {
            chiudiModale('modal-conferma');
        });

        document.getElementById('btn-buona-ricordo-si').addEventListener('click', function () {
            chiudiModale('modal-buona-ricordo');
            cartaInAttesaDiBuona = null;
            dichiaraBuonaTu();
        });

        document.getElementById('btn-buona-ricordo-no').addEventListener('click', function () {
            chiudiModale('modal-buona-ricordo');
            buonaRifiutataTuInQuestaMano = true;
            var c = cartaInAttesaDiBuona;
            cartaInAttesaDiBuona = null;
            if (c) clicCartaGiocatore(c);
        });

        document.getElementById('btn-rigioca').addEventListener('click', altraPartita);

        document.getElementById('btn-cambia').addEventListener('click', function () {
            chiudiModale('modal-fine');
            impostaRadio('traguardo', traguardo);
            impostaRadio('mazzo', temaMazzo);
            apriModale('modal-nuova');
        });
    }

    function init() {
        avversario = AVVERSARI[Math.floor(Math.random() * AVVERSARI.length)];
        document.getElementById('nome-top').textContent = avversario.nome;
        document.getElementById('avatar-top').src = avversario.avatar;
        document.getElementById('label-loro').textContent = avversario.nome.slice(0, 5);

        try {
            var savedMazzo = localStorage.getItem('cirulla-mazzo');
            if (savedMazzo) applicaTemaMazzo(savedMazzo);
        } catch (e) { }

        collegaEventi();

        var torna = leggiRipartenza();
        if (torna) {
            traguardo = parseInt(torna.traguardo, 10) || 51;
            applicaTemaMazzo(torna.temaMazzo || temaMazzo);
            impostaRadio('traguardo', traguardo);
            impostaRadio('mazzo', temaMazzo);
            iniziaPartita();
            return;
        }

        impostaRadio('traguardo', traguardo);
        impostaRadio('mazzo', temaMazzo);
        aggiornaPannelli();
        aggiornaMessaggio('Scegli le opzioni e premi INIZIA.');
        apriModale('modal-nuova');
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
