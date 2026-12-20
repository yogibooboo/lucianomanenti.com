/* ============================================================
   EIGHT OFF - Logica di gioco (JavaScript)
   Regole ufficiali Eight Off:
   - 8 colonne da 6 carte (48) + 8 celle di riserva (4 occupate all'inizio, 4 libere)
   - Sulle colonne si impila DECRESCENTE PER LO STESSO SEME
   - In una colonna vuota puo' andare SOLO un Re (o sequenza guidata da un Re)
   - Spostamento multiplo di sequenza dello stesso seme: max = 1 + celle libere
   - Auto-basi sicure + completamento automatico finale
   - Annulla illimitato (Ctrl+Z), Aiuto (H), Ripeti, Partite numerate (1..32000)
   - Integrazione canonica site.js (sitoPartita, interstitial, banner)
   ============================================================ */

(function () {
    'use strict';

    var EN = (document.documentElement.lang === 'en') || (window.currentLang === 'en');

    var T = EN ? {
        noMoves: 'No more legal moves available. Try Undo or Restart.',
        noHint: 'No useful move found. Try Undo.',
        hintMsg: 'Suggested move highlighted.',
        onlyKingEmpty: 'Only a King can be placed in an empty column.',
        tooManyCards: function (n, max) { return 'Cannot move ' + n + ' cards (max allowed: ' + max + ').'; },
        restarted: 'Deal restarted from the beginning.',
        winTitle: 'Congratulations! You won!',
        winStats: function (deal, moves, time) {
            return 'Deal #' + deal + ' completed in ' + moves + ' moves (' + time + ').';
        },
        sessionStats: function (w, p) { return 'Session: ' + w + ' won out of ' + p + ' played.'; }
    } : {
        noMoves: 'Nessuna mossa disponibile. Prova Annulla o Ripeti.',
        noHint: 'Nessuna mossa utile trovata. Prova Annulla.',
        hintMsg: 'Mossa suggerita evidenziata.',
        onlyKingEmpty: 'In una colonna vuota si può mettere solo un Re.',
        tooManyCards: function (n, max) { return 'Non puoi spostare ' + n + ' carte (massimo consentito: ' + max + ').'; },
        restarted: 'Partita riavviata dall\'inizio.',
        winTitle: 'Complimenti! Hai vinto!',
        winStats: function (deal, moves, time) {
            return 'Partita #' + deal + ' completata in ' + moves + ' mosse (' + time + ').';
        },
        sessionStats: function (w, p) { return 'Sessione: ' + w + ' vinte su ' + p + ' giocate.'; }
    };

    // Ordine semi nello sprite conjollyplus.png?v=2
    var SUIT_ROW = { C: 0, D: 1, H: 2, S: 3 };
    var SUIT_ORDER = ['S', 'H', 'D', 'C']; // Picche, Cuori, Quadri, Fiori per le 4 basi

    var stato = {
        dealNumber: 1,
        freeCells: [null, null, null, null, null, null, null, null], // 8 celle
        foundations: [[], [], [], []],
        tableau: [[], [], [], [], [], [], [], []],
        moves: 0,
        seconds: 0,
        started: false,
        finished: false,
        autoFoundation: true,
        autoRunning: false,
        undoStack: [],
        selection: null
    };

    var timerInterval = null;
    var msgTimeout = null;
    var hintTimeout = null;
    var hintEls = [];
    var dragState = null;
    var lastClickInfo = { cardId: null, time: 0 };
    var dealTimers = [];

    var STORAGE_PREFS = 'eightoff_prefs_v1';
    var STORAGE_RIPARTENZA = 'eightoff_ripartenza';
    var STORAGE_SESSION = 'eightoff_session_v1';

    // ── Suoni ───────────────────────────────────────────────────────────

    function suona(id) {
        var el = document.getElementById(id);
        if (!el) return;
        try {
            el.currentTime = 0;
            var p = el.play();
            if (p && typeof p.catch === 'function') p.catch(function () { });
        } catch (e) { }
    }

    // ── Preferenze e sessione ───────────────────────────────────────────

    function caricaPrefs() {
        try {
            var raw = localStorage.getItem(STORAGE_PREFS);
            if (raw) {
                var p = JSON.parse(raw);
                if (typeof p.autoFoundation === 'boolean') stato.autoFoundation = p.autoFoundation;
            }
        } catch (e) { }
    }

    function salvaPrefs() {
        try {
            localStorage.setItem(STORAGE_PREFS, JSON.stringify({
                autoFoundation: stato.autoFoundation
            }));
        } catch (e) { }
    }

    function leggiSessione() {
        try {
            var raw = sessionStorage.getItem(STORAGE_SESSION);
            if (raw) return JSON.parse(raw);
        } catch (e) { }
        return { vinte: 0, giocate: 0 };
    }

    function aggiornaSessione(vinta) {
        var s = leggiSessione();
        s.giocate += 1;
        if (vinta) s.vinte += 1;
        try { sessionStorage.setItem(STORAGE_SESSION, JSON.stringify(s)); } catch (e) { }
        return s;
    }

    // ── Generatore deterministico partite numerate (1..32000) ───────────

    function generaMazzo(dealNum) {
        var suits = ['C', 'D', 'H', 'S'];
        var deck = [];
        for (var r = 1; r <= 13; r++) {
            for (var s = 0; s < 4; s++) {
                deck.push({ rank: r, suit: suits[s], id: suits[s] + r });
            }
        }
        var seed = ((dealNum >>> 0) + 8000) & 0x7fffffff;
        function nextRand() {
            seed = (Math.imul(seed, 214013) + 2531011) & 0x7fffffff;
            return (seed >>> 16) & 0x7fff;
        }
        var dealt = [];
        while (deck.length > 0) {
            var idx = nextRand() % deck.length;
            dealt.push(deck[idx]);
            deck[idx] = deck[deck.length - 1];
            deck.pop();
        }
        return dealt;
    }

    function numeroCasuale() {
        return Math.floor(Math.random() * 32000) + 1;
    }

    // ── Regole Eight Off ────────────────────────────────────────────────

    function puoAndareSuBase(card, fIdx) {
        if (!card) return false;
        if (card.suit !== SUIT_ORDER[fIdx]) return false;
        var pile = stato.foundations[fIdx];
        var topRank = pile.length > 0 ? pile[pile.length - 1].rank : 0;
        return card.rank === topRank + 1;
    }

    function baseIndicePerSeme(suit) {
        return SUIT_ORDER.indexOf(suit);
    }

    // Eight Off: si impila decrescente dello STESSO SEME; su colonna vuota SOLO Re (13)
    function puoImpilareSuTableau(card, targetCard) {
        if (!targetCard) return card.rank === 13;
        return card.suit === targetCard.suit && card.rank === targetCard.rank - 1;
    }

    function eSequenzaValida(col, startIdx) {
        for (var i = startIdx; i < col.length - 1; i++) {
            if (col[i + 1].suit !== col[i].suit || col[i + 1].rank !== col[i].rank - 1) return false;
        }
        return true;
    }

    function contaCelleLibere() {
        var n = 0;
        for (var i = 0; i < 8; i++) if (!stato.freeCells[i]) n++;
        return n;
    }

    // In Eight Off le colonne vuote accettano solo Re, quindi le carte intermedie
    // possono appoggiarsi solo alle celle libere: max = 1 + celleLibere.
    function maxCarteSpostabili() {
        return 1 + contaCelleLibere();
    }

    function tutteColonneOrdinate() {
        for (var c = 0; c < 8; c++) {
            var col = stato.tableau[c];
            for (var i = 0; i < col.length - 1; i++) {
                if (col[i].rank < col[i + 1].rank) return false;
            }
        }
        return true;
    }

    function controllaVittoria() {
        var tot = 0;
        for (var i = 0; i < 4; i++) tot += stato.foundations[i].length;
        return tot === 52;
    }

    // ── Undo ────────────────────────────────────────────────────────────

    function clonaStato() {
        return {
            freeCells: stato.freeCells.slice(),
            foundations: stato.foundations.map(function (p) { return p.slice(); }),
            tableau: stato.tableau.map(function (c) { return c.slice(); }),
            moves: stato.moves
        };
    }

    function salvaUndo() {
        stato.undoStack.push(clonaStato());
        aggiornaPulsanti();
    }

    function eseguiUndo() {
        if (stato.autoRunning || stato.finished || stato.undoStack.length === 0) return;
        pulisciHint();
        stato.selection = null;
        var snap = stato.undoStack.pop();
        stato.freeCells = snap.freeCells;
        stato.foundations = snap.foundations;
        stato.tableau = snap.tableau;
        stato.moves = snap.moves;
        suona('snd-scarta');
        renderTutto();
    }

    // ── Esecuzione mosse ────────────────────────────────────────────────

    function eseguiMossa(src, dest, isAuto) {
        var cards = [];
        if (src.zone === 'free') {
            var c = stato.freeCells[src.index];
            if (!c) return false;
            cards = [c];
        } else if (src.zone === 'tab') {
            var col = stato.tableau[src.index];
            if (src.cardIndex < 0 || src.cardIndex >= col.length) return false;
            if (!eSequenzaValida(col, src.cardIndex)) return false;
            cards = col.slice(src.cardIndex);
        } else {
            return false;
        }

        if (dest.zone === 'free') {
            if (cards.length !== 1 || stato.freeCells[dest.index] !== null) return false;
        } else if (dest.zone === 'found') {
            if (cards.length !== 1 || !puoAndareSuBase(cards[0], dest.index)) return false;
        } else if (dest.zone === 'tab') {
            if (src.zone === 'tab' && src.index === dest.index) return false;
            var destCol = stato.tableau[dest.index];
            var topDest = destCol.length > 0 ? destCol[destCol.length - 1] : null;
            if (!topDest && cards[0].rank !== 13) {
                mostraMessaggio(T.onlyKingEmpty);
                return false;
            }
            if (!puoImpilareSuTableau(cards[0], topDest)) return false;
            var maxMov = maxCarteSpostabili();
            if (cards.length > maxMov) {
                mostraMessaggio(T.tooManyCards(cards.length, maxMov));
                return false;
            }
        } else {
            return false;
        }

        if (!isAuto) {
            salvaUndo();
            stato.moves += 1;
            avviaTimerSeServe();
        }

        if (src.zone === 'free') {
            stato.freeCells[src.index] = null;
        } else {
            stato.tableau[src.index].splice(src.cardIndex, cards.length);
        }

        if (dest.zone === 'free') {
            stato.freeCells[dest.index] = cards[0];
        } else if (dest.zone === 'found') {
            stato.foundations[dest.index].push(cards[0]);
        } else {
            for (var i = 0; i < cards.length; i++) {
                stato.tableau[dest.index].push(cards[i]);
            }
        }

        stato.selection = null;
        pulisciHint();
        suona(dest.zone === 'found' ? 'snd-base' : 'snd-carta');
        renderTutto();

        if (controllaVittoria()) {
            gestisciVittoria();
            return true;
        }

        if (!isAuto) {
            if (tutteColonneOrdinate()) {
                avviaAutoCompletamento();
            } else if (stato.autoFoundation) {
                avviaAutoBasi();
            } else if (!esisteMossaLegale()) {
                mostraMessaggio(T.noMoves);
            }
        }
        return true;
    }

    // ── Auto-basi (in Eight Off ogni carta legale per la base e' sicura!) ─

    function trovaProssimaAutoBase() {
        for (var f = 0; f < 8; f++) {
            var fc = stato.freeCells[f];
            if (fc) {
                var fi = baseIndicePerSeme(fc.suit);
                if (puoAndareSuBase(fc, fi)) {
                    return { src: { zone: 'free', index: f, cardIndex: 0 }, dest: { zone: 'found', index: fi }, card: fc };
                }
            }
        }
        for (var c = 0; c < 8; c++) {
            var col = stato.tableau[c];
            if (col.length > 0) {
                var tc = col[col.length - 1];
                var ti = baseIndicePerSeme(tc.suit);
                if (puoAndareSuBase(tc, ti)) {
                    return { src: { zone: 'tab', index: c, cardIndex: col.length - 1 }, dest: { zone: 'found', index: ti }, card: tc };
                }
            }
        }
        return null;
    }

    function avviaAutoBasi() {
        if (stato.autoRunning || stato.finished) return;
        var next = trovaProssimaAutoBase();
        if (!next) return;
        stato.autoRunning = true;
        function passo() {
            if (stato.finished) { stato.autoRunning = false; return; }
            var m = trovaProssimaAutoBase();
            if (!m) {
                stato.autoRunning = false;
                aggiornaPulsanti();
                if (tutteColonneOrdinate() && !controllaVittoria()) {
                    avviaAutoCompletamento();
                } else if (!esisteMossaLegale()) {
                    mostraMessaggio(T.noMoves);
                }
                return;
            }
            animaEApplicaAuto(m, 100, passo);
        }
        setTimeout(passo, 90);
    }

    function avviaAutoCompletamento() {
        if (stato.autoRunning || stato.finished) return;
        stato.autoRunning = true;
        function passo() {
            if (stato.finished) { stato.autoRunning = false; return; }
            var m = trovaProssimaAutoBase();
            if (!m) {
                stato.autoRunning = false;
                aggiornaPulsanti();
                return;
            }
            animaEApplicaAuto(m, 65, passo);
        }
        setTimeout(passo, 80);
    }

    function animaEApplicaAuto(m, delayMs, nextCb) {
        var srcEl = trovaElementoCarta(m.card.id);
        var destSlot = document.getElementById('base-' + m.dest.index);
        if (!srcEl || !destSlot) {
            eseguiMossa(m.src, m.dest, true);
            setTimeout(nextCb, delayMs);
            return;
        }
        var campoRect = document.getElementById('campogioco').getBoundingClientRect();
        var scaleX = campoRect.width / 1024;
        var scaleY = campoRect.height / 750;
        var r1 = srcEl.getBoundingClientRect();
        var r2 = destSlot.getBoundingClientRect();
        var x1 = (r1.left - campoRect.left) / scaleX;
        var y1 = (r1.top - campoRect.top) / scaleY;
        var x2 = (r2.left - campoRect.left) / scaleX;
        var y2 = (r2.top - campoRect.top) / scaleY;

        var fly = document.createElement('div');
        fly.className = 'carta-volante';
        applicaSprite(fly, m.card);
        fly.style.left = x1 + 'px';
        fly.style.top = y1 + 'px';
        document.getElementById('drag-layer').appendChild(fly);

        srcEl.style.visibility = 'hidden';

        requestAnimationFrame(function () {
            fly.style.left = x2 + 'px';
            fly.style.top = y2 + 'px';
        });

        setTimeout(function () {
            if (fly.parentNode) fly.parentNode.removeChild(fly);
            eseguiMossa(m.src, m.dest, true);
            if (!stato.finished) setTimeout(nextCb, delayMs);
        }, 165);
    }

    // ── Suggerimenti & controllo stallo ─────────────────────────────────

    function trovaMigliorSuggerimento() {
        // 1. Carta verso base
        var mBase = trovaProssimaAutoBase();
        if (mBase) return mBase;

        // 2. Carta da cella libera su colonna dello stesso seme
        for (var f = 0; f < 8; f++) {
            var fc = stato.freeCells[f];
            if (!fc) continue;
            for (var dc = 0; dc < 8; dc++) {
                var dcol = stato.tableau[dc];
                if (dcol.length > 0 && puoImpilareSuTableau(fc, dcol[dcol.length - 1])) {
                    return { src: { zone: 'free', index: f, cardIndex: 0 }, dest: { zone: 'tab', index: dc }, card: fc };
                }
            }
        }

        // 3. Sequenza su colonna non vuota dello stesso seme
        var maxMov = maxCarteSpostabili();
        for (var sc = 0; sc < 8; sc++) {
            var scol = stato.tableau[sc];
            if (scol.length === 0) continue;
            var start = scol.length - 1;
            while (start > 0 && puoImpilareSuTableau(scol[start], scol[start - 1])) start--;
            var len = scol.length - start;
            if (len <= maxMov) {
                var lead = scol[start];
                for (var tc = 0; tc < 8; tc++) {
                    if (tc === sc) continue;
                    var tcol = stato.tableau[tc];
                    if (tcol.length > 0 && puoImpilareSuTableau(lead, tcol[tcol.length - 1])) {
                        return { src: { zone: 'tab', index: sc, cardIndex: start }, dest: { zone: 'tab', index: tc }, card: lead };
                    }
                }
            }
        }

        // 4. Re in colonna vuota (da cella libera o da colonna dove non e' gia' in fondo)
        for (var ec = 0; ec < 8; ec++) {
            if (stato.tableau[ec].length !== 0) continue;
            for (var f2 = 0; f2 < 8; f2++) {
                if (stato.freeCells[f2] && stato.freeCells[f2].rank === 13) {
                    return { src: { zone: 'free', index: f2, cardIndex: 0 }, dest: { zone: 'tab', index: ec }, card: stato.freeCells[f2] };
                }
            }
            for (var sc2 = 0; sc2 < 8; sc2++) {
                var scol2 = stato.tableau[sc2];
                if (scol2.length <= 1) continue;
                var st2 = scol2.length - 1;
                while (st2 > 0 && puoImpilareSuTableau(scol2[st2], scol2[st2 - 1])) st2--;
                if (st2 > 0 && scol2[st2].rank === 13 && (scol2.length - st2) <= maxMov) {
                    return { src: { zone: 'tab', index: sc2, cardIndex: st2 }, dest: { zone: 'tab', index: ec }, card: scol2[st2] };
                }
            }
        }

        // 5. Carta in cima a una colonna verso cella libera
        for (var ef = 0; ef < 8; ef++) {
            if (stato.freeCells[ef] !== null) continue;
            for (var sc3 = 0; sc3 < 8; sc3++) {
                var scol3 = stato.tableau[sc3];
                if (scol3.length > 1) {
                    return { src: { zone: 'tab', index: sc3, cardIndex: scol3.length - 1 }, dest: { zone: 'free', index: ef }, card: scol3[scol3.length - 1] };
                }
            }
        }

        return null;
    }

    function esisteMossaLegale() {
        if (contaCelleLibere() > 0) return true;
        return trovaMigliorSuggerimento() !== null;
    }

    function mostraSuggerimento() {
        if (stato.autoRunning || stato.finished) return;
        pulisciHint();
        var h = trovaMigliorSuggerimento();
        if (!h) {
            mostraMessaggio(T.noHint);
            return;
        }
        var srcEl = trovaElementoCarta(h.card.id);
        var destEl = null;
        if (h.dest.zone === 'free') destEl = document.getElementById('free-' + h.dest.index);
        else if (h.dest.zone === 'found') destEl = document.getElementById('base-' + h.dest.index);
        else if (h.dest.zone === 'tab') {
            var dcol = stato.tableau[h.dest.index];
            if (dcol.length > 0) destEl = trovaElementoCarta(dcol[dcol.length - 1].id);
            else destEl = document.getElementById('col-' + h.dest.index);
        }
        if (srcEl) { srcEl.classList.add('hint-source'); hintEls.push(srcEl); }
        if (destEl) { destEl.classList.add(destEl.classList.contains('carta') ? 'hint-source' : 'hint-target'); hintEls.push(destEl); }
        mostraMessaggio(T.hintMsg);
        hintTimeout = setTimeout(pulisciHint, 2400);
    }

    function pulisciHint() {
        if (hintTimeout) { clearTimeout(hintTimeout); hintTimeout = null; }
        for (var i = 0; i < hintEls.length; i++) {
            hintEls[i].classList.remove('hint-source', 'hint-target');
        }
        hintEls = [];
    }

    // ── Rendering ───────────────────────────────────────────────────────

    function applicaSprite(el, card) {
        var x = -88.75 * (card.rank - 1);
        var y = -120 * SUIT_ROW[card.suit];
        el.style.backgroundPosition = x + 'px ' + y + 'px';
    }

    function trovaElementoCarta(cardId) {
        return document.querySelector('.carta[data-card-id="' + cardId + '"]');
    }

    function creaElementoCarta(card, zone, index, cardIndex, movable) {
        var el = document.createElement('div');
        el.className = 'carta' + (movable ? '' : ' bloccata');
        el.dataset.cardId = card.id;
        el.dataset.zone = zone;
        el.dataset.index = String(index);
        el.dataset.cardIndex = String(cardIndex);
        applicaSprite(el, card);

        if (stato.selection &&
            stato.selection.zone === zone &&
            stato.selection.index === index &&
            cardIndex >= stato.selection.cardIndex) {
            el.classList.add('selezionata');
        }

        el.addEventListener('pointerdown', function (e) {
            onCartaPointerDown(e, zone, index, cardIndex, movable);
        });
        el.addEventListener('dblclick', function (e) {
            e.stopPropagation();
            onCartaDblClick(zone, index, cardIndex);
        });
        el.addEventListener('contextmenu', function (e) {
            e.preventDefault();
            onCartaDblClick(zone, index, cardIndex);
        });
        return el;
    }

    function renderTutto() {
        // 8 celle di riserva
        for (var f = 0; f < 8; f++) {
            var slot = document.getElementById('free-' + f);
            var old = slot.querySelector('.carta');
            if (old) old.remove();
            var fc = stato.freeCells[f];
            if (fc) {
                var elF = creaElementoCarta(fc, 'free', f, 0, true);
                elF.style.top = '-2px';
                elF.style.left = '-2px';
                slot.appendChild(elF);
            }
        }

        // 4 basi
        for (var b = 0; b < 4; b++) {
            var bSlot = document.getElementById('base-' + b);
            var oldB = bSlot.querySelector('.carta');
            if (oldB) oldB.remove();
            var pile = stato.foundations[b];
            if (pile.length > 0) {
                var topCard = pile[pile.length - 1];
                var elB = document.createElement('div');
                elB.className = 'carta bloccata';
                elB.dataset.cardId = topCard.id;
                applicaSprite(elB, topCard);
                elB.style.top = '-2px';
                elB.style.left = '-2px';
                bSlot.appendChild(elB);
            }
        }

        // 8 colonne tableau
        var maxMov = maxCarteSpostabili();
        for (var c = 0; c < 8; c++) {
            var colEl = document.getElementById('col-' + c);
            colEl.innerHTML = '';
            var col = stato.tableau[c];
            if (col.length === 0) {
                colEl.classList.add('vuota');
                continue;
            }
            colEl.classList.remove('vuota');

            var step = 42;
            if (col.length > 1) {
                var maxStep = Math.floor((474 - 120) / (col.length - 1));
                if (maxStep < step) step = Math.max(16, maxStep);
            }

            for (var i = 0; i < col.length; i++) {
                var lenTail = col.length - i;
                var movable = eSequenzaValida(col, i) && (lenTail <= maxMov);
                var elC = creaElementoCarta(col[i], 'tab', c, i, movable);
                elC.style.top = (i * step) + 'px';
                elC.style.zIndex = String(10 + i);
                colEl.appendChild(elC);
            }
        }

        var badgeNum = document.getElementById('badge-max-num');
        if (badgeNum) badgeNum.textContent = String(maxMov);

        aggiornaStatsUI();
        aggiornaPulsanti();
    }

    function formattaTempo(sec) {
        var m = Math.floor(sec / 60);
        var s = sec % 60;
        return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
    }

    function aggiornaStatsUI() {
        var elDeal = document.getElementById('stat-deal');
        var elMoves = document.getElementById('stat-moves');
        var elTime = document.getElementById('stat-time');
        if (elDeal) elDeal.textContent = '#' + stato.dealNumber;
        if (elMoves) elMoves.textContent = String(stato.moves);
        if (elTime) elTime.textContent = formattaTempo(stato.seconds);
    }

    function aggiornaPulsanti() {
        var btnUndo = document.getElementById('btn-undo');
        var btnRestart = document.getElementById('btn-restart');
        if (btnUndo) btnUndo.disabled = (stato.undoStack.length === 0 || stato.finished || stato.autoRunning);
        if (btnRestart) btnRestart.disabled = (stato.moves === 0 || stato.autoRunning);
    }

    function mostraMessaggio(txt) {
        var el = document.getElementById('messaggio-stato');
        if (!el) return;
        el.textContent = txt;
        el.classList.add('visibile');
        if (msgTimeout) clearTimeout(msgTimeout);
        msgTimeout = setTimeout(function () {
            el.classList.remove('visibile');
        }, 2400);
    }

    // ── Interazione: Click, Doppio Click e Drag & Drop ──────────────────

    function onCartaDblClick(zone, index, cardIndex) {
        if (stato.autoRunning || stato.finished) return;
        var card = null;
        if (zone === 'free') {
            card = stato.freeCells[index];
        } else if (zone === 'tab') {
            var col = stato.tableau[index];
            if (cardIndex !== col.length - 1) return;
            card = col[cardIndex];
        }
        if (!card) return;

        // 1. Prova prima sulla base
        var fi = baseIndicePerSeme(card.suit);
        if (puoAndareSuBase(card, fi)) {
            eseguiMossa({ zone: zone, index: index, cardIndex: cardIndex }, { zone: 'found', index: fi }, false);
            return;
        }
        // 2. Se e' un Re e c'e' una colonna vuota, spostalo li' (se da cella libera o non gia' in fondo)
        if (card.rank === 13 && (zone === 'free' || cardIndex > 0)) {
            for (var c = 0; c < 8; c++) {
                if (stato.tableau[c].length === 0) {
                    eseguiMossa({ zone: zone, index: index, cardIndex: cardIndex }, { zone: 'tab', index: c }, false);
                    return;
                }
            }
        }
        // 3. Altrimenti se dal tableau, manda in una cella libera
        if (zone === 'tab') {
            for (var f = 0; f < 8; f++) {
                if (stato.freeCells[f] === null) {
                    eseguiMossa({ zone: 'tab', index: index, cardIndex: cardIndex }, { zone: 'free', index: f }, false);
                    return;
                }
            }
        }
    }

    function onCartaPointerDown(e, zone, index, cardIndex, movable) {
        if (e.button !== 0 || stato.autoRunning || stato.finished) return;
        e.stopPropagation();
        e.preventDefault();

        if (stato.selection && zone === 'tab' &&
            !(stato.selection.zone === 'tab' && stato.selection.index === index)) {
            if (eseguiMossa(stato.selection, { zone: 'tab', index: index }, false)) {
                return;
            }
        }

        if (!movable) {
            stato.selection = null;
            renderTutto();
            return;
        }

        var campo = document.getElementById('campogioco');
        var campoRect = campo.getBoundingClientRect();
        var scaleX = campoRect.width / 1024;
        var scaleY = campoRect.height / 750;
        var targetRect = e.currentTarget.getBoundingClientRect();

        var cards = (zone === 'free')
            ? [stato.freeCells[index]]
            : stato.tableau[index].slice(cardIndex);

        dragState = {
            src: { zone: zone, index: index, cardIndex: cardIndex },
            cards: cards,
            startX: e.clientX,
            startY: e.clientY,
            offsetX: (e.clientX - targetRect.left) / scaleX,
            offsetY: (e.clientY - targetRect.top) / scaleY,
            scaleX: scaleX,
            scaleY: scaleY,
            campoLeft: campoRect.left,
            campoTop: campoRect.top,
            active: false,
            stackEl: null,
            hiddenEls: []
        };

        window.addEventListener('pointermove', onPointerMove);
        window.addEventListener('pointerup', onPointerUp);
        window.addEventListener('pointercancel', onPointerUp);
    }

    function avviaDragVisivo() {
        dragState.active = true;
        var stack = document.createElement('div');
        stack.className = 'drag-stack';
        for (var i = 0; i < dragState.cards.length; i++) {
            var c = dragState.cards[i];
            var el = document.createElement('div');
            el.className = 'carta';
            applicaSprite(el, c);
            el.style.top = (i * 38) + 'px';
            el.style.left = '0px';
            stack.appendChild(el);

            var orig = trovaElementoCarta(c.id);
            if (orig) {
                orig.classList.add('nascosta-drag');
                dragState.hiddenEls.push(orig);
            }
        }
        document.getElementById('drag-layer').appendChild(stack);
        dragState.stackEl = stack;
    }

    function aggiornaPosizioneDrag(clientX, clientY) {
        var x = (clientX - dragState.campoLeft) / dragState.scaleX - dragState.offsetX;
        var y = (clientY - dragState.campoTop) / dragState.scaleY - dragState.offsetY;
        dragState.stackEl.style.left = x + 'px';
        dragState.stackEl.style.top = y + 'px';
    }

    function trovaDestinazioneSottoPunto(clientX, clientY, ds) {
        var cx = (clientX - ds.campoLeft) / ds.scaleX;
        var cy = (clientY - ds.campoTop) / ds.scaleY;
        var cardCx = cx - ds.offsetX + 44.5;
        var cardCy = cy - ds.offsetY + 60;

        function hitPoint(el, px, py) {
            var r = el.getBoundingClientRect();
            var x1 = (r.left - ds.campoLeft) / ds.scaleX;
            var y1 = (r.top - ds.campoTop) / ds.scaleY;
            var x2 = x1 + r.width / ds.scaleX;
            var y2 = y1 + r.height / ds.scaleY;
            return px >= x1 - 14 && px <= x2 + 14 && py >= y1 - 14 && py <= y2 + 14;
        }

        function hit(el) {
            return hitPoint(el, cx, cy) || hitPoint(el, cardCx, cardCy);
        }

        // 1. Basi (colonna destra)
        for (var b = 0; b < 4; b++) {
            if (hit(document.getElementById('base-' + b))) return { zone: 'found', index: b };
        }
        // 2. 8 Celle libere
        for (var f = 0; f < 8; f++) {
            if (hit(document.getElementById('free-' + f))) return { zone: 'free', index: f };
        }
        // 3. 8 Colonne tableau
        if ((cy >= 186 && cy <= 685 && cx <= 855) || (cardCy >= 186 && cardCy <= 685 && cardCx <= 855)) {
            var refX = (cy >= 186 && cy <= 685 && cx <= 855) ? cx : cardCx;
            var bestCol = -1, bestDist = 60;
            for (var c = 0; c < 8; c++) {
                var colEl = document.getElementById('col-' + c);
                var r = colEl.getBoundingClientRect();
                var centerX = (r.left - ds.campoLeft + r.width / 2) / ds.scaleX;
                var d = Math.abs(refX - centerX);
                if (d < bestDist) { bestDist = d; bestCol = c; }
            }
            if (bestCol >= 0) return { zone: 'tab', index: bestCol };
        }
        return null;
    }

    function onPointerMove(e) {
        if (!dragState) return;
        var dx = e.clientX - dragState.startX;
        var dy = e.clientY - dragState.startY;
        if (!dragState.active && (dx * dx + dy * dy) > 36) {
            avviaDragVisivo();
        }
        if (dragState.active) {
            aggiornaPosizioneDrag(e.clientX, e.clientY);
        }
    }

    function onPointerUp(e) {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);
        if (!dragState) return;

        var ds = dragState;
        dragState = null;

        if (ds.active) {
            if (ds.stackEl && ds.stackEl.parentNode) ds.stackEl.parentNode.removeChild(ds.stackEl);
            for (var i = 0; i < ds.hiddenEls.length; i++) ds.hiddenEls[i].classList.remove('nascosta-drag');
            var dest = trovaDestinazioneSottoPunto(e.clientX, e.clientY, ds);
            if (!dest || !eseguiMossa(ds.src, dest, false)) {
                renderTutto();
            }
        } else {
            var clickedCard = ds.cards && ds.cards[0];
            var now = Date.now();
            if (clickedCard && lastClickInfo.cardId === clickedCard.id && (now - lastClickInfo.time) < 380) {
                lastClickInfo = { cardId: null, time: 0 };
                stato.selection = null;
                onCartaDblClick(ds.src.zone, ds.src.index, ds.src.cardIndex);
                return;
            }
            lastClickInfo = { cardId: clickedCard ? clickedCard.id : null, time: now };
            if (stato.selection &&
                stato.selection.zone === ds.src.zone &&
                stato.selection.index === ds.src.index &&
                stato.selection.cardIndex === ds.src.cardIndex) {
                stato.selection = null;
            } else {
                stato.selection = ds.src;
            }
            renderTutto();
        }
    }

    function collegaClickSlot() {
        for (var f = 0; f < 8; f++) {
            (function (idx) {
                document.getElementById('free-' + idx).addEventListener('click', function () {
                    if (stato.selection && !stato.autoRunning && !stato.finished) {
                        eseguiMossa(stato.selection, { zone: 'free', index: idx }, false);
                    }
                });
            })(f);
        }
        for (var b = 0; b < 4; b++) {
            (function (idx) {
                document.getElementById('base-' + idx).addEventListener('click', function () {
                    if (stato.selection && !stato.autoRunning && !stato.finished) {
                        eseguiMossa(stato.selection, { zone: 'found', index: idx }, false);
                    }
                });
            })(b);
        }
        for (var c = 0; c < 8; c++) {
            (function (idx) {
                document.getElementById('col-' + idx).addEventListener('click', function (e) {
                    if (e.target !== this) return;
                    if (stato.selection && !stato.autoRunning && !stato.finished) {
                        eseguiMossa(stato.selection, { zone: 'tab', index: idx }, false);
                    }
                });
            })(c);
        }
        document.getElementById('campogioco').addEventListener('click', function (e) {
            if (e.target === this && stato.selection) {
                stato.selection = null;
                renderTutto();
            }
        });
    }

    // ── Timer ───────────────────────────────────────────────────────────

    function avviaTimerSeServe() {
        if (timerInterval || stato.finished) return;
        timerInterval = setInterval(function () {
            if (document.hidden || stato.finished) return;
            stato.seconds += 1;
            aggiornaStatsUI();
        }, 1000);
    }

    function fermaTimer() {
        if (timerInterval) {
            clearInterval(timerInterval);
            timerInterval = null;
        }
    }

    // ── Avvio, Riavvio e Vittoria ───────────────────────────────────────

    function fermaAnimazioneDistribuzione() {
        for (var i = 0; i < dealTimers.length; i++) clearTimeout(dealTimers[i]);
        dealTimers = [];
        var layer = document.getElementById('drag-layer');
        if (layer) {
            var flies = layer.querySelectorAll('.carta-volante');
            for (var j = 0; j < flies.length; j++) flies[j].remove();
        }
        var cards = document.querySelectorAll('.carta');
        for (var k = 0; k < cards.length; k++) cards[k].style.visibility = '';
    }

    function animaDistribuzione(deck, onFine) {
        fermaAnimazioneDistribuzione();
        var snd = document.getElementById('snd-distribuisci');
        var totalMs = (snd && isFinite(snd.duration) && snd.duration > 0.5)
            ? Math.round(snd.duration * 1000)
            : 5000;
        var campo = document.getElementById('campogioco');
        var layer = document.getElementById('drag-layer');
        var campoRect = campo.getBoundingClientRect();
        var scaleX = campoRect.width / 1024;
        var scaleY = campoRect.height / 750;

        var items = [];
        for (var i = 0; i < deck.length; i++) {
            var el = trovaElementoCarta(deck[i].id);
            if (!el) continue;
            var r = el.getBoundingClientRect();
            items.push({
                card: deck[i],
                el: el,
                x: (r.left - campoRect.left) / scaleX,
                y: (r.top - campoRect.top) / scaleY
            });
            el.style.visibility = 'hidden';
        }

        if (items.length === 0) {
            if (onFine) onFine();
            return;
        }

        stato.autoRunning = true;
        aggiornaPulsanti();

        var flightMs = 220;
        var intervalMs = items.length > 1 ? Math.max(15, (totalMs - flightMs) / (items.length - 1)) : 0;
        var startX = 415;
        var startY = 630;

        for (var idx = 0; idx < items.length; idx++) {
            (function (item, delay) {
                var t1 = setTimeout(function () {
                    var fly = document.createElement('div');
                    fly.className = 'carta-volante';
                    fly.style.transition = 'left ' + flightMs + 'ms ease-out, top ' + flightMs + 'ms ease-out';
                    applicaSprite(fly, item.card);
                    fly.style.left = startX + 'px';
                    fly.style.top = startY + 'px';
                    layer.appendChild(fly);
                    fly.offsetWidth;
                    fly.style.left = item.x + 'px';
                    fly.style.top = item.y + 'px';

                    var t2 = setTimeout(function () {
                        if (fly.parentNode) fly.parentNode.removeChild(fly);
                        item.el.style.visibility = '';
                    }, flightMs);
                    dealTimers.push(t2);
                }, delay);
                dealTimers.push(t1);
            })(items[idx], Math.round(idx * intervalMs));
        }

        var tEnd = setTimeout(function () {
            fermaAnimazioneDistribuzione();
            stato.autoRunning = false;
            aggiornaPulsanti();
            if (onFine) onFine();
        }, totalMs + 40);
        dealTimers.push(tEnd);
    }

    function distribuisciPartita(dealNum, isRestart) {
        fermaAnimazioneDistribuzione();
        fermaTimer();
        pulisciHint();
        stato.dealNumber = dealNum;
        stato.freeCells = [null, null, null, null, null, null, null, null];
        stato.foundations = [[], [], [], []];
        stato.tableau = [[], [], [], [], [], [], [], []];
        stato.moves = 0;
        stato.seconds = 0;
        stato.started = true;
        stato.finished = false;
        stato.autoRunning = false;
        stato.undoStack = [];
        stato.selection = null;

        // 48 carte nelle 8 colonne (6 ciascuna), ultime 4 nelle prime 4 celle libere
        var deck = generaMazzo(dealNum);
        for (var i = 0; i < 48; i++) {
            stato.tableau[i % 8].push(deck[i]);
        }
        for (var j = 0; j < 4; j++) {
            stato.freeCells[j] = deck[48 + j];
        }

        chiudiTutteLeModali();
        renderTutto();

        if (!isRestart && window.sitoPartita && typeof window.sitoPartita.inizio === 'function') {
            window.sitoPartita.inizio('standard');
        }
        if (isRestart) {
            mostraMessaggio(T.restarted);
            if (stato.autoFoundation) {
                avviaAutoBasi();
            }
        } else {
            suona('snd-distribuisci');
            animaDistribuzione(deck, function () {
                if (stato.autoFoundation) {
                    avviaAutoBasi();
                }
            });
        }
    }

    function gestisciVittoria() {
        if (stato.finished) return;
        stato.finished = true;
        stato.autoRunning = false;
        fermaTimer();
        suona('snd-tada');

        if (window.sitoPartita && typeof window.sitoPartita.fine === 'function') {
            window.sitoPartita.fine('vittoria');
        }

        var sess = aggiornaSessione(true);
        document.getElementById('vittoria-titolo').textContent = T.winTitle;
        document.getElementById('vittoria-stats').textContent = T.winStats(stato.dealNumber, stato.moves, formattaTempo(stato.seconds));
        document.getElementById('vittoria-sessione').textContent = T.sessionStats(sess.vinte, sess.giocate);

        apriModale('modal-vittoria');

        if (typeof window.setupAmazonFinishBanner === 'function') {
            window.setupAmazonFinishBanner('modal-vittoria', {
                modalStyle: { overflow: 'visible' },
                targetTop: 390,
                applyModalTop: false,
                bannerWidth: 700,
                bannerHeight: 250,
                bannerTopOffset: 265,
                leftOffset: -160
            });
        }
    }

    function altraPartitaConRicarica(dealNum) {
        try {
            sessionStorage.setItem(STORAGE_RIPARTENZA, JSON.stringify({
                dealNumber: dealNum || numeroCasuale(),
                autoFoundation: stato.autoFoundation
            }));
        } catch (e) { }
        if (typeof window.reloadWithInterstitial === 'function') {
            window.reloadWithInterstitial();
        } else {
            location.reload();
        }
    }

    // ── Modali ──────────────────────────────────────────────────────────

    function apriModale(id) {
        document.getElementById('schermo').style.display = 'block';
        document.getElementById(id).style.display = 'block';
    }

    function chiudiTutteLeModali() {
        document.getElementById('schermo').style.display = 'none';
        var mods = document.querySelectorAll('.modal');
        for (var i = 0; i < mods.length; i++) mods[i].style.display = 'none';
    }

    function collegaControlliUI() {
        var chkAuto = document.getElementById('chk-auto-basi');
        var radioCasuale = document.getElementById('radio-casuale');
        var radioNumero = document.getElementById('radio-numero');
        var inputNum = document.getElementById('input-numero-partita');

        if (chkAuto) chkAuto.checked = stato.autoFoundation;
        if (inputNum) {
            inputNum.value = String(numeroCasuale());
            inputNum.addEventListener('focus', function () {
                if (radioNumero) radioNumero.checked = true;
            });
        }

        document.getElementById('btn-inizia').addEventListener('click', function () {
            if (chkAuto) {
                stato.autoFoundation = chkAuto.checked;
                salvaPrefs();
            }
            var deal = numeroCasuale();
            if (radioNumero && radioNumero.checked && inputNum) {
                var parsed = parseInt(inputNum.value, 10);
                if (!isNaN(parsed) && parsed >= 1 && parsed <= 32000) deal = parsed;
            }
            distribuisciPartita(deal, false);
        });

        document.getElementById('btn-undo').addEventListener('click', eseguiUndo);
        document.getElementById('btn-hint').addEventListener('click', mostraSuggerimento);
        document.getElementById('btn-restart').addEventListener('click', function () {
            if (stato.autoRunning) return;
            distribuisciPartita(stato.dealNumber, true);
        });

        document.getElementById('btn-nuova').addEventListener('click', function () {
            if (stato.autoRunning) return;
            if (stato.started && !stato.finished && stato.moves > 0) {
                apriModale('modal-conferma');
                if (typeof window.setupAmazonFinishBanner === 'function') {
                    window.setupAmazonFinishBanner('modal-conferma', {
                        modalStyle: { overflow: 'visible' },
                        targetTop: 390,
                        applyModalTop: false,
                        bannerWidth: 700,
                        bannerHeight: 250,
                        bannerTopOffset: 265,
                        leftOffset: -160
                    });
                }
            } else {
                if (inputNum) inputNum.value = String(numeroCasuale());
                if (radioCasuale) radioCasuale.checked = true;
                apriModale('modal-nuova');
            }
        });

        document.getElementById('btn-conferma-si').addEventListener('click', function () {
            if (window.sitoPartita && typeof window.sitoPartita.fine === 'function') {
                window.sitoPartita.fine('abbandono');
            }
            aggiornaSessione(false);
            altraPartitaConRicarica(numeroCasuale());
        });

        document.getElementById('btn-conferma-no').addEventListener('click', chiudiTutteLeModali);

        document.getElementById('btn-vittoria-nuova').addEventListener('click', function () {
            altraPartitaConRicarica(numeroCasuale());
        });

        document.getElementById('btn-vittoria-opzioni').addEventListener('click', function () {
            chiudiTutteLeModali();
            if (inputNum) inputNum.value = String(numeroCasuale());
            if (radioCasuale) radioCasuale.checked = true;
            apriModale('modal-nuova');
        });

        document.addEventListener('keydown', function (e) {
            if (e.altKey) return;
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
                e.preventDefault();
                eseguiUndo();
            } else if (!e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'h' &&
                document.getElementById('schermo').style.display !== 'block') {
                mostraSuggerimento();
            }
        });
    }

    // ── Avvio ───────────────────────────────────────────────────────────

    function init() {
        caricaPrefs();
        collegaClickSlot();
        collegaControlliUI();

        if (typeof window.initAudioToggle === 'function') {
            window.initAudioToggle('#btn-audio');
        }

        var rip = null;
        try {
            var raw = sessionStorage.getItem(STORAGE_RIPARTENZA);
            if (raw) {
                sessionStorage.removeItem(STORAGE_RIPARTENZA);
                rip = JSON.parse(raw);
            }
        } catch (e) { }

        if (rip && rip.dealNumber) {
            if (typeof rip.autoFoundation === 'boolean') stato.autoFoundation = rip.autoFoundation;
            distribuisciPartita(rip.dealNumber, false);
        } else {
            var previewDeck = generaMazzo(1);
            for (var i = 0; i < 48; i++) stato.tableau[i % 8].push(previewDeck[i]);
            for (var j = 0; j < 4; j++) stato.freeCells[j] = previewDeck[48 + j];
            stato.dealNumber = 1;
            renderTutto();
            apriModale('modal-nuova');
        }
    }

    document.addEventListener('DOMContentLoaded', function () {
        if (typeof window.waitForInterstitial === 'function') {
            window.waitForInterstitial(init);
        } else {
            init();
        }
    });
})();
