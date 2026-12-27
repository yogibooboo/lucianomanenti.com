/* ============================================================================
   HEARTS (CUORI / PEPPA) - Interfaccia Utente & Controller
   Dipende da: hearts-core.js (HeartsCore), hearts-ai.js (HeartsAI), site.js
   ============================================================================ */
(function () {
    'use strict';

    var Core = window.HeartsCore;
    var AI = window.HeartsAI;

    var AVATAR_POOL = [
        { nome: 'Anna',      avatar: 'images/avatar/Anna.jpg' },
        { nome: 'Antonio',   avatar: 'images/avatar/Antonio.jpg' },
        { nome: 'Carla',     avatar: 'images/avatar/Carla.jpg' },
        { nome: 'Francesca', avatar: 'images/avatar/Francesca.jpg' },
        { nome: 'Giuseppe',  avatar: 'images/avatar/Giuseppe.jpg' },
        { nome: 'Lucia',     avatar: 'images/avatar/Lucia.jpg' },
        { nome: 'Marco',     avatar: 'images/avatar/Marco.jpg' },
        { nome: 'Maria',     avatar: 'images/avatar/Maria.jpg' },
        { nome: 'Paolo',     avatar: 'images/avatar/Paolo.jpg' },
        { nome: 'Rocco',     avatar: 'images/avatar/Rocco.jpg' },
        { nome: 'Sergio',    avatar: 'images/avatar/Sergio.jpg' },
        { nome: 'Teresa',    avatar: 'images/avatar/Teresa.jpg' }
    ];

    var SAVE_KEY  = 'hearts-save-v1';
    var STATS_KEY = 'hearts-stats-v1';

    var stato = null;
    var giocatori = [];             // [{ nome, avatar }] indici 0..3 (0=Tu, 1=Sinistra, 2=Alto, 3=Destra)
    var targetScelto = 100;         // 100 | 50 | 0 (mano singola)
    var maniScoperte = false;
    var passSelezionate = [];       // array di card.id selezionati dal giocatore (0..3)
    var ricevuteHighlight = {};     // map card.id -> true per evidenziare le 3 carte appena ricevute
    var presaInAttesa = false;      // true durante l'attesa del click per raccogliere la presa
    var pendingTrickRes = null;     // risultato della presa completata in attesa di click
    var animazioneInCorso = false;  // blocca click/AI mentre una carta sta volando
    var animGen = 0;                // contatore generazionale per annullare callback obsoleti
    var dealVisibleCounts = null;   // [n0, n1, n2, n3] durante l'animazione di distribuzione
    var dealTimers = [];            // timer attivi durante la distribuzione
    var undoStack = [];             // stato (in JSON) prima di ogni carta giocata da Tu nella mano in corso
    var ultimaPresaVisibile = null; // { cards, winner, points } durante la pausa
    var timerAI = null;
    var timerPresa = null;
    var timerToast = null;
    var timerRicevute = null;
    var stats = { vinte: 0, perse: 0 };

    // ─── AUDIO ──────────────────────────────────────────────────────────────

    function suona(id, volume) {
        if (window.audioMuted) return;
        var el = document.getElementById(id);
        if (!el) return;
        try {
            el.volume = (volume !== undefined) ? volume : 0.55;
            el.currentTime = 0;
            var p = el.play();
            if (p && typeof p.catch === 'function') p.catch(function () {});
        } catch (e) {}
    }

    // ─── STATISTICHE & SALVATAGGIO ──────────────────────────────────────────

    function caricaStats() {
        try {
            var raw = localStorage.getItem(STATS_KEY);
            if (raw) {
                var parsed = JSON.parse(raw);
                if (parsed && typeof parsed.vinte === 'number' && typeof parsed.perse === 'number') {
                    stats = parsed;
                }
            }
        } catch (e) {}
        aggiornaStatsUI();
    }

    function salvaStats() {
        try { localStorage.setItem(STATS_KEY, JSON.stringify(stats)); } catch (e) {}
        aggiornaStatsUI();
    }

    function aggiornaStatsUI() {
        var ev = document.getElementById('stat-vinte');
        var ep = document.getElementById('stat-perse');
        if (ev) ev.textContent = stats.vinte;
        if (ep) ep.textContent = stats.perse;
    }

    function salvaPartita() {
        if (!stato || stato.phase === 'init' || stato.phase === 'match_end') {
            cancellaSalvataggio();
            return;
        }
        try {
            localStorage.setItem(SAVE_KEY, JSON.stringify({
                stato: stato,
                giocatori: giocatori
            }));
        } catch (e) {}
    }

    function caricaSalvataggio() {
        try {
            var raw = localStorage.getItem(SAVE_KEY);
            if (!raw) return null;
            var obj = JSON.parse(raw);
            if (obj && obj.stato && obj.giocatori && obj.giocatori.length === 4) {
                return obj;
            }
        } catch (e) {}
        return null;
    }

    function cancellaSalvataggio() {
        try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
    }

    // ─── GIOCATORI / AVATAR ─────────────────────────────────────────────────

    function sorteggiaAvversari() {
        var pool = AVATAR_POOL.slice();
        for (var i = pool.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
        }
        giocatori = [
            { nome: Core.t('tu'), avatar: 'favicon/apple-touch-icon.png' },
            pool[0],
            pool[1],
            pool[2]
        ];
    }

    function nomeGiocatore(p) {
        if (p === 0) return Core.t('tu');
        return giocatori[p] ? giocatori[p].nome : ('Bot ' + p);
    }

    // ─── MESSAGGI & TOAST ───────────────────────────────────────────────────

    function setMessaggio(testo, classe) {
        var el = document.getElementById('messaggio-stato');
        if (!el) return;
        el.textContent = testo;
        el.classList.remove('msg-giallo', 'msg-rosso');
        if (classe) el.classList.add(classe);
    }

    function mostraToast(testo) {
        var el = document.getElementById('toast-avviso');
        if (!el) return;
        el.textContent = testo;
        el.style.display = 'block';
        clearTimeout(timerToast);
        timerToast = setTimeout(function () {
            el.style.display = 'none';
        }, 2200);
    }

    // ─── MODALI ─────────────────────────────────────────────────────────────

    function nascondiModali() {
        var ids = ['modale-inizio', 'modale-fine-mano', 'modale-fine-partita', 'modale-conferma-nuova'];
        for (var i = 0; i < ids.length; i++) {
            var el = document.getElementById(ids[i]);
            if (el) el.style.display = 'none';
        }
        var sch = document.getElementById('schermo');
        if (sch) sch.style.display = 'none';
    }

    function mostraModale(id) {
        nascondiModali();
        var sch = document.getElementById('schermo');
        var el = document.getElementById(id);
        if (sch) sch.style.display = 'block';
        if (el) el.style.display = 'block';
    }

    // ─── RENDERING CARTE ────────────────────────────────────────────────────

    function creaElementoCarta(card, coperta) {
        var div = document.createElement('div');
        div.className = 'carta';
        if (coperta) {
            var bp = Core.cardBackSpritePos();
            div.style.backgroundPosition = '-' + bp.x + 'px -' + bp.y + 'px';
        } else {
            var pos = Core.cardSpritePos(card.rank, card.suit);
            div.style.backgroundPosition = '-' + pos.x + 'px -' + pos.y + 'px';
            div.title = Core.cardLabel(card);
        }
        return div;
    }

    function renderAvatar() {
        var map = [
            { p: 0, id: 'avatar-basso',    manoId: 'mano-basso' },
            { p: 1, id: 'avatar-sinistra', manoId: 'mano-sinistra' },
            { p: 2, id: 'avatar-alto',     manoId: 'mano-alto' },
            { p: 3, id: 'avatar-destra',   manoId: 'mano-destra' }
        ];
        for (var i = 0; i < map.length; i++) {
            var item = map[i];
            var box = document.getElementById(item.id);
            var manoBox = document.getElementById(item.manoId);
            if (!box || !giocatori[item.p]) continue;
            var img = box.querySelector('img');
            var nome = box.querySelector('.nome-avatar');
            var badge = box.querySelector('.punti-badge');
            if (img) img.src = giocatori[item.p].avatar;
            if (nome) nome.textContent = nomeGiocatore(item.p);

            var isTurn = stato && stato.phase === 'play' && !presaInAttesa && stato.currentPlayer === item.p;
            box.classList.toggle('attivo', !!isTurn);
            if (manoBox) manoBox.classList.toggle('turno-attivo', !!isTurn);

            if (badge && stato) {
                var hp = stato.handPoints[item.p] || 0;
                badge.textContent = hp + ' pt';
                badge.classList.toggle('visibile', hp > 0);
            }
        }
    }

    function renderPunteggi() {
        var tbody = document.getElementById('tbody-punteggi');
        if (!tbody || !stato) return;
        tbody.innerHTML = '';
        for (var p = 0; p < 4; p++) {
            var tr = document.createElement('tr');
            if (p === 0) tr.classList.add('riga-tu');
            if (stato.phase === 'play' && !presaInAttesa && stato.currentPlayer === p) {
                tr.classList.add('riga-turno');
            }
            var tdNome = document.createElement('td');
            tdNome.textContent = nomeGiocatore(p);
            var tdMano = document.createElement('td');
            tdMano.className = 'col-mano';
            tdMano.textContent = stato.handPoints[p];
            var tdTot = document.createElement('td');
            tdTot.className = 'col-tot';
            tdTot.textContent = stato.matchScores[p];

            tr.appendChild(tdNome);
            tr.appendChild(tdMano);
            tr.appendChild(tdTot);
            tbody.appendChild(tr);
        }

        var elTrag = document.getElementById('info-traguardo');
        if (elTrag) {
            elTrag.textContent = stato.targetScore > 0 ? stato.targetScore : Core.t('mano-singola');
        }

        var elMano = document.getElementById('info-mano-num');
        if (elMano) elMano.textContent = '#' + (stato.handIndex + 1);

        var elPass = document.getElementById('info-passaggio');
        if (elPass) elPass.textContent = Core.t('pass-short-' + stato.passDir);

        var elPresa = document.getElementById('info-presa-num');
        if (elPresa) elPresa.textContent = Math.min(stato.trickNumber + (presaInAttesa ? 0 : 1), 13) + ' / 13';

        var badgeCuori = document.getElementById('badge-cuori');
        if (badgeCuori) {
            badgeCuori.classList.toggle('rotti', !!stato.heartsBroken);
            badgeCuori.textContent = Core.t(stato.heartsBroken ? 'cuori-rotti' : 'cuori-chiusi');
        }
    }

    function renderManiAvversari() {
        if (!stato) return;

        // Alto (Player 2): orizzontale, carte 82x110 dentro cornice con padding 8px
        var contAlto = document.getElementById('mano-alto');
        if (contAlto) {
            contAlto.innerHTML = '';
            var hand2Full = stato.hands[2];
            var len2 = dealVisibleCounts ? Math.min(dealVisibleCounts[2], hand2Full.length) : hand2Full.length;
            var stepH = maniScoperte ? 27 : 22;
            var innerW = len2 > 0 ? ((len2 - 1) * stepH + 82) : 82;
            contAlto.style.width = (innerW + 16) + 'px';
            for (var i = 0; i < len2; i++) {
                var wrap2 = document.createElement('div');
                wrap2.className = 'carta-alto-wrap';
                wrap2.style.left = (8 + i * stepH) + 'px';
                wrap2.style.zIndex = 10 + i;
                wrap2.appendChild(creaElementoCarta(hand2Full[i], !maniScoperte));
                contAlto.appendChild(wrap2);
            }
        }

        // Sinistra (Player 1) e Destra (Player 3): carte 82x110 ruotate 90° (110x82), centrate verticalmente in 344px
        var lati = [
            { p: 1, id: 'mano-sinistra' },
            { p: 3, id: 'mano-destra' }
        ];
        for (var l = 0; l < lati.length; l++) {
            var cont = document.getElementById(lati[l].id);
            if (!cont) continue;
            cont.innerHTML = '';
            var handFull = stato.hands[lati[l].p];
            var lenL = dealVisibleCounts ? Math.min(dealVisibleCounts[lati[l].p], handFull.length) : handFull.length;
            var stepV = 20;
            var totalH = lenL > 0 ? ((lenL - 1) * stepV + 82) : 0;
            var startTop = Math.max(8, Math.round((344 - totalH) / 2));
            for (var j = 0; j < lenL; j++) {
                var wrapL = document.createElement('div');
                wrapL.className = 'carta-lat-wrap';
                wrapL.style.top = (startTop + j * stepV) + 'px';
                wrapL.style.zIndex = 10 + j;
                wrapL.appendChild(creaElementoCarta(handFull[j], !maniScoperte));
                cont.appendChild(wrapL);
            }
        }
    }

    function renderManoGiocatore() {
        var cont = document.getElementById('mano-basso');
        if (!cont || !stato) return;
        cont.innerHTML = '';

        var handFull = stato.hands[0];
        var handLen = dealVisibleCounts ? Math.min(dealVisibleCounts[0], handFull.length) : handFull.length;
        var hand = dealVisibleCounts ? handFull.slice(0, handLen) : handFull;
        var isPass = (stato.phase === 'pass' && !dealVisibleCounts);
        var isMyTurn = (stato.phase === 'play' && !presaInAttesa && !dealVisibleCounts && stato.currentPlayer === 0);

        var legaliMap = {};
        if (isMyTurn) {
            var leg = Core.mosseLegali(stato, 0);
            for (var k = 0; k < leg.length; k++) legaliMap[leg[k].id] = true;
        }

        var selMap = {};
        for (var s = 0; s < passSelezionate.length; s++) selMap[passSelezionate[s]] = true;

        for (var i = 0; i < hand.length; i++) {
            (function (card, idx) {
                var wrap = document.createElement('div');
                wrap.className = 'carta-giocatore-wrap';
                wrap.style.zIndex = 20 + idx;

                if (isPass) {
                    wrap.classList.add('giocabile');
                    if (selMap[card.id]) wrap.classList.add('selezionata');
                } else if (isMyTurn) {
                    if (legaliMap[card.id]) {
                        wrap.classList.add('giocabile');
                    } else {
                        wrap.classList.add('non-giocabile');
                    }
                }

                if (ricevuteHighlight[card.id]) {
                    wrap.classList.add('ricevuta');
                }

                var elCarta = creaElementoCarta(card, false);
                wrap.appendChild(elCarta);

                wrap.setAttribute('data-card-id', card.id);
                wrap.addEventListener('click', function () {
                    onClickCartaGiocatore(card, wrap);
                });

                cont.appendChild(wrap);
            })(hand[i], i);
        }
    }

    function renderTavoloPresa() {
        for (var p = 0; p < 4; p++) {
            var slot = document.getElementById('slot-' + p);
            if (slot) {
                slot.innerHTML = '';
                slot.classList.remove('vincente', 'apertura');
            }
        }
        var campo = document.getElementById('campogioco');
        if (campo) campo.classList.toggle('attesa-raccolta', !!(presaInAttesa && !animazioneInCorso));

        if (!stato) return;

        var cardsToShow = presaInAttesa && ultimaPresaVisibile
            ? ultimaPresaVisibile.cards
            : stato.currentTrick;

        for (var i = 0; i < cardsToShow.length; i++) {
            var entry = cardsToShow[i];
            var slotEl = document.getElementById('slot-' + entry.player);
            if (!slotEl) continue;
            slotEl.appendChild(creaElementoCarta(entry.card, false));
            // Prima carta giocata nella presa: bordino rosso
            if (i === 0) {
                slotEl.classList.add('apertura');
            }
            // Carta vincente quando la presa è completa: bordo animato ciano/nero
            if (presaInAttesa && ultimaPresaVisibile && entry.player === ultimaPresaVisibile.winner) {
                slotEl.classList.add('vincente');
            }
        }
    }

    function renderPannelloPassaggio() {
        var pan = document.getElementById('pannello-passaggio');
        if (!pan || !stato) return;

        if (stato.phase !== 'pass' || dealVisibleCounts) {
            pan.style.display = 'none';
            return;
        }

        pan.style.display = 'block';
        var tit = document.getElementById('passaggio-titolo');
        var sub = document.getElementById('passaggio-sottotitolo');
        var btn = document.getElementById('btn-conferma-passaggio');

        if (tit) tit.textContent = Core.t('pass-' + stato.passDir);
        if (sub) {
            sub.textContent = passSelezionate.length === 0
                ? Core.t('seleziona-3')
                : Core.t('selezionate-n', { n: passSelezionate.length });
        }
        if (btn) {
            btn.textContent = Core.t('btn-passa');
            btn.disabled = (passSelezionate.length !== 3);
        }
    }

    // ─── COORDINATE & ANIMAZIONI CARTE VOLANTI ──────────────────────────────

    function coordsInCampo(el) {
        var campo = document.getElementById('campogioco');
        if (!campo || !el) return { cx: 512, cy: 375 };
        var cr = campo.getBoundingClientRect();
        var r = el.getBoundingClientRect();
        var scale = (cr.width > 0) ? (cr.width / 1024) : 1;
        return {
            cx: (r.left + r.width / 2 - cr.left) / scale,
            cy: (r.top + r.height / 2 - cr.top) / scale
        };
    }

    function pulisciCarteVolanti() {
        animGen++;
        animazioneInCorso = false;
        dealVisibleCounts = null;
        for (var t = 0; t < dealTimers.length; t++) clearTimeout(dealTimers[t]);
        dealTimers = [];
        var campo = document.getElementById('campogioco');
        if (!campo) return;
        var nodes = campo.querySelectorAll('.carta-volante, .mazzo-distribuzione');
        for (var i = 0; i < nodes.length; i++) {
            if (nodes[i].parentNode) nodes[i].parentNode.removeChild(nodes[i]);
        }
    }

    function creaCartaVolante(card, coperta) {
        var div = document.createElement('div');
        div.className = 'carta-volante';
        var pos = coperta ? Core.cardBackSpritePos() : Core.cardSpritePos(card.rank, card.suit);
        div.style.backgroundPosition = '-' + pos.x + 'px -' + pos.y + 'px';
        return div;
    }

    // Fa volare una carta da (from.cx, from.cy, fromRot, fromScale) a (to.cx, to.cy, toRot, toScale)
    function volaCarta(card, coperta, from, to, durataMs, delayMs, onDone) {
        var campo = document.getElementById('campogioco');
        if (!campo) { if (onDone) onDone(); return; }
        var myGen = animGen;

        var el = creaCartaVolante(card, coperta);
        var halfW = Core.CARD_W / 2;
        var halfH = Core.CARD_H / 2;
        var tFrom = 'translate(' + (from.cx - halfW).toFixed(1) + 'px,' + (from.cy - halfH).toFixed(1) + 'px) rotate(' + (from.rot || 0) + 'deg) scale(' + (from.scale || 1.15) + ')';
        var tTo   = 'translate(' + (to.cx - halfW).toFixed(1)   + 'px,' + (to.cy - halfH).toFixed(1)   + 'px) rotate(' + (to.rot || 0)   + 'deg) scale(' + (to.scale || 1.15)   + ')';

        el.style.transform = tFrom;
        campo.appendChild(el);

        // Forza layout prima di applicare la transizione
        void el.offsetWidth;
        el.style.transition = 'transform ' + durataMs + 'ms cubic-bezier(0.22, 0.85, 0.36, 1) ' + (delayMs || 0) + 'ms';
        el.style.transform = tTo;

        setTimeout(function () {
            if (el.parentNode) el.parentNode.removeChild(el);
            if (myGen === animGen && onDone) onDone();
        }, durataMs + (delayMs || 0) + 25);
    }

    function centroMano(player) {
        var ids = ['mano-basso', 'mano-sinistra', 'mano-alto', 'mano-destra'];
        var rots = [0, 90, 0, -90];
        var el = document.getElementById(ids[player]);
        var c = coordsInCampo(el);
        return { cx: c.cx, cy: c.cy, rot: rots[player], scale: 1.15 };
    }

    function renderMazzetti() {
        if (!stato) return;
        var bp = Core.cardBackSpritePos();
        var bgPos = '-' + bp.x + 'px -' + bp.y + 'px';

        for (var p = 0; p < 4; p++) {
            var el = document.getElementById('mazzetto-' + p);
            if (!el) continue;
            el.innerHTML = '';
            var prese = stato.tricksWon[p] || 0;
            // Mentre la presa è ancora sul tavolo o in volo verso il vincitore,
            // il mazzetto mostra il conteggio precedente e si aggiorna all'arrivo!
            if (presaInAttesa && ultimaPresaVisibile && ultimaPresaVisibile.winner === p && prese > 0) {
                prese -= 1;
            }
            el.classList.toggle('ha-carte', prese > 0);
            if (prese === 0) continue;

            // Spessore visivo (fino a 5 carte impilate sfalsate di 2px)
            var strati = Math.min(prese, 5);
            for (var s = 0; s < strati; s++) {
                var c = document.createElement('div');
                c.className = 'mazzetto-carta';
                c.style.backgroundPosition = bgPos;
                c.style.marginLeft = (s * 1.5 - (strati - 1) * 0.75) + 'px';
                c.style.marginTop  = (-s * 1.5 + (strati - 1) * 0.75) + 'px';
                c.style.zIndex = 1 + s;
                el.appendChild(c);
            }

            var badge = document.createElement('span');
            badge.className = 'mazzetto-conteggio';
            badge.textContent = prese;
            el.appendChild(badge);
        }
    }

    function renderTutto() {
        renderAvatar();
        renderPunteggi();
        renderMazzetti();
        renderManiAvversari();
        renderManoGiocatore();
        renderTavoloPresa();
        renderPannelloPassaggio();
        aggiornaBtnAnnulla();
    }

    // ─── INTERAZIONI GIOCATORE ──────────────────────────────────────────────

    function onClickCartaGiocatore(card, wrapEl) {
        if (!stato || presaInAttesa || animazioneInCorso) return;

        if (stato.phase === 'pass') {
            var idx = passSelezionate.indexOf(card.id);
            if (idx >= 0) {
                passSelezionate.splice(idx, 1);
                suona('snd-scarta', 0.35);
            } else {
                if (passSelezionate.length >= 3) {
                    mostraToast(Core.t('selezionate-n', { n: 3 }));
                    return;
                }
                passSelezionate.push(card.id);
                suona('snd-pesca', 0.45);
            }
            renderManoGiocatore();
            renderPannelloPassaggio();
            return;
        }

        if (stato.phase === 'play' && stato.currentPlayer === 0) {
            if (!Core.eMossaLegale(stato, 0, card)) {
                mostraToast(Core.motivoIllegale(stato, 0, card));
                return;
            }
            var startPos = wrapEl ? coordsInCampo(wrapEl) : null;
            undoStack.push(JSON.stringify(stato));
            eseguiGiocata(0, card, startPos);
        }
    }

    // ─── ANNULLA (come in Briscola: si torna a prima dell'ultima carta giocata da Tu) ───

    function puoAnnullare() {
        return !!stato && undoStack.length > 0 && !animazioneInCorso &&
            (presaInAttesa || (stato.phase === 'play' && stato.currentPlayer === 0));
    }

    function aggiornaBtnAnnulla() {
        var btn = document.getElementById('btn-annulla');
        if (btn) btn.disabled = !puoAnnullare();
    }

    function annullaMossa() {
        if (!puoAnnullare()) return;
        clearTimeout(timerAI);
        clearTimeout(timerRicevute);
        stato = JSON.parse(undoStack.pop());
        presaInAttesa = false;
        pendingTrickRes = null;
        ultimaPresaVisibile = null;
        ricevuteHighlight = {};
        salvaPartita();
        renderTutto();
        setMessaggio(Core.t('mossa-annullata'), 'msg-giallo');
        suona('snd-pesca', 0.5);
    }

    function confermaPassaggioGiocatore() {
        if (!stato || stato.phase !== 'pass' || passSelezionate.length !== 3 || animazioneInCorso) return;

        // Cattura posizioni di partenza delle 3 carte selezionate prima di toglierle dalla mano
        var fromPositions = [];
        var sel0 = [];
        for (var i = 0; i < stato.hands[0].length; i++) {
            var c = stato.hands[0][i];
            if (passSelezionate.indexOf(c.id) >= 0) {
                sel0.push(c);
                var w = document.querySelector('#mano-basso .carta-giocatore-wrap[data-card-id="' + c.id + '"]');
                fromPositions.push(w ? coordsInCampo(w) : centroMano(0));
            }
        }
        if (sel0.length !== 3) return;

        var selections = [
            sel0,
            AI.scegliCarteDaPassare(stato.hands[1], stato.passDir),
            AI.scegliCarteDaPassare(stato.hands[2], stato.passDir),
            AI.scegliCarteDaPassare(stato.hands[3], stato.passDir)
        ];

        var dir = stato.passDir;
        var mittente = Core.mittentePassaggio(0, dir);

        Core.applicaPassaggio(stato, selections);

        passSelezionate = [];
        ricevuteHighlight = {};
        for (var r = 0; r < stato.receivedCards[0].length; r++) {
            ricevuteHighlight[stato.receivedCards[0][r].id] = true;
        }

        animazioneInCorso = true;
        var pan = document.getElementById('pannello-passaggio');
        if (pan) pan.style.display = 'none';

        // Sequenza dei 4 passaggi: parte da Tu e segue il giro delle carte, orario verso sinistra
        // e antiorario verso destra. Di fronte non c'è un giro: Tu, i due ai lati, e per ultimo
        // chi passa a Tu (che chiude la sequenza in tutti e tre i casi)
        var ordine = { left: [0, 1, 2, 3], right: [0, 3, 2, 1], across: [0, 1, 3, 2] }[dir];

        var myGen = animGen;
        var passoIdx = 0;

        function animaProssimoPassaggio() {
            if (myGen !== animGen) return;
            if (passoIdx >= ordine.length) {
                animazioneInCorso = false;
                salvaPartita();
                renderTutto();
                setMessaggio(Core.t('ricevute-da', { nome: nomeGiocatore(mittente) }), 'msg-giallo');

                clearTimeout(timerRicevute);
                timerRicevute = setTimeout(function () {
                    ricevuteHighlight = {};
                    renderManoGiocatore();
                    avanzaTurno();
                }, 1900);
                return;
            }

            var da = ordine[passoIdx];
            var a = Core.destinatarioPassaggio(da, dir);
            var cards = selections[da];
            var fromBase = centroMano(da);
            var toBase = centroMano(a);
            var coperta = (da !== 0 && !maniScoperte);

            if (da === 0) {
                setMessaggio(Core.t('tu-passi-a', { a: nomeGiocatore(a) }), 'msg-giallo');
                // Rimuovi subito dalla mano visibile del giocatore le 3 carte che stanno partendo
                for (var rm = 0; rm < cards.length; rm++) {
                    var elRm = document.querySelector('#mano-basso .carta-giocatore-wrap[data-card-id="' + cards[rm].id + '"]');
                    if (elRm && elRm.parentNode) elRm.parentNode.removeChild(elRm);
                }
            } else if (a === 0) {
                setMessaggio(Core.t('passa-a-te', { da: nomeGiocatore(da) }));
            } else {
                setMessaggio(Core.t('passa-a', { da: nomeGiocatore(da), a: nomeGiocatore(a) }));
            }
            suona('snd-ordina', 0.45);

            var arrivate = 0;
            var onArrivata = function () {
                arrivate++;
                if (arrivate < 3) return;
                passoIdx++;
                setTimeout(animaProssimoPassaggio, 140);
            };

            for (var k = 0; k < 3; k++) {
                var fx, fy;
                if (da === 0) {
                    fx = fromPositions[k].cx;
                    fy = fromPositions[k].cy;
                } else if (da === 1 || da === 3) {
                    fx = fromBase.cx;
                    fy = fromBase.cy + (k - 1) * 24;
                } else {
                    fx = fromBase.cx + (k - 1) * 28;
                    fy = fromBase.cy;
                }

                var tx = toBase.cx + (a === 0 || a === 2 ? (k - 1) * 32 : 0);
                var ty = toBase.cy + (a === 1 || a === 3 ? (k - 1) * 22 : 0);

                volaCarta(cards[k], coperta,
                    { cx: fx, cy: fy, rot: fromBase.rot, scale: 1.15 },
                    { cx: tx, cy: ty, rot: toBase.rot, scale: 1.0 },
                    520, k * 95, onArrivata);
            }
        }

        animaProssimoPassaggio();
    }

    // ─── FLUSSO DI GIOCO & AI ───────────────────────────────────────────────

    function avanzaTurno() {
        clearTimeout(timerAI);
        if (!stato || stato.phase !== 'play' || presaInAttesa) return;

        var p = stato.currentPlayer;
        renderAvatar();
        renderPunteggi();
        renderManoGiocatore();
        aggiornaBtnAnnulla();

        if (p === 0) {
            var isFirstLead = (stato.trickNumber === 0 && stato.currentTrick.length === 0);
            setMessaggio(Core.t(isFirstLead ? 'tocca-a-te-2c' : 'tocca-a-te'), 'msg-giallo');
        } else {
            setMessaggio(Core.t('turno-di', { nome: nomeGiocatore(p) }));
            timerAI = setTimeout(function () {
                if (!stato || stato.phase !== 'play' || stato.currentPlayer !== p) return;
                var card = AI.scegliCarta(stato, p);
                if (card) eseguiGiocata(p, card);
            }, 460);
        }
    }

    function eseguiGiocata(player, card, customStart) {
        var from = customStart
            ? { cx: customStart.cx, cy: customStart.cy, rot: 0, scale: 1.15 }
            : centroMano(player);
        var slotEl = document.getElementById('slot-' + player);
        var toSlot = coordsInCampo(slotEl);

        var wasQS = Core.isQueenOfSpades(card);
        var wasHeart = (card.suit === Core.SUIT_HEARTS);
        var res = Core.giocaCarta(stato, player, card);

        // Aggiorna subito le mani (la carta è partita dalla mano!) ma tieni lo slot vuoto durante il volo
        animazioneInCorso = true;
        renderManiAvversari();
        renderManoGiocatore();
        renderAvatar();
        aggiornaBtnAnnulla();

        if (wasQS) {
            suona('snd-pesca', 0.5);
            setTimeout(function () { suona('snd-ding', 0.45); }, 180);
        } else if (wasHeart) {
            suona('snd-pesca', 0.5);
        } else {
            suona('snd-scarta', 0.45);
        }

        volaCarta(card, false, from, { cx: toSlot.cx, cy: toSlot.cy, rot: 0, scale: 1.15 }, 240, 0, function () {
            animazioneInCorso = false;

            if (!res.trickComplete) {
                salvaPartita();
                renderTutto();
                avanzaTurno();
                return;
            }

            // Presa completata: mostra le 4 carte sul tavolo (apertura rossa + vincente animata)
            // e aspetta il click del giocatore per raccoglierle nel mazzetto del vincitore!
            presaInAttesa = true;
            pendingTrickRes = res;
            ultimaPresaVisibile = stato.lastTrick;
            salvaPartita();
            renderTutto();

            var msg = (res.trickWinner === 0)
                ? Core.t('presa-vinta-tu')
                : Core.t('presa-vinta-da', { nome: nomeGiocatore(res.trickWinner) });
            if (res.trickPoints > 0) {
                msg += Core.t('presa-punti', { pts: res.trickPoints });
            }
            msg += Core.t('clicca-continua');
            setMessaggio(msg, res.trickPoints >= 13 ? 'msg-rosso' : 'msg-giallo');
        });
    }

    function raccogliPresaCorrente() {
        if (!presaInAttesa || animazioneInCorso || !pendingTrickRes) return;

        var res = pendingTrickRes;
        pendingTrickRes = null;

        var winner = res.trickWinner;
        var cards = ultimaPresaVisibile ? ultimaPresaVisibile.cards.slice() : [];
        var mazzEl = document.getElementById('mazzetto-' + winner);
        var toMazz = coordsInCampo(mazzEl);
        var targetRot = (winner === 1 || winner === 3) ? 90 : 0;

        var campo = document.getElementById('campogioco');
        if (campo) campo.classList.remove('attesa-raccolta');

        // Svuota gli slot centrali mentre le 4 carte volano verso il mazzetto
        var slotStarts = [];
        for (var i = 0; i < cards.length; i++) {
            var sEl = document.getElementById('slot-' + cards[i].player);
            slotStarts.push(coordsInCampo(sEl));
            if (sEl) {
                sEl.innerHTML = '';
                sEl.classList.remove('vincente', 'apertura');
            }
        }

        animazioneInCorso = true;
        aggiornaBtnAnnulla();
        suona('snd-ordina', 0.45);

        var arrived = 0;
        var onArrive = function () {
            arrived++;
            if (arrived < cards.length) return;
            animazioneInCorso = false;
            presaInAttesa = false;
            ultimaPresaVisibile = null;
            renderTutto();

            if (mazzEl) {
                mazzEl.classList.remove('mazzetto-pop');
                void mazzEl.offsetWidth;
                mazzEl.classList.add('mazzetto-pop');
            }

            if (res.handComplete) {
                gestisciFineMano(res);
            } else {
                avanzaTurno();
            }
        };

        if (cards.length === 0) {
            onArrive();
        } else {
            for (var j = 0; j < cards.length; j++) {
                volaCarta(cards[j].card, false,
                    { cx: slotStarts[j].cx, cy: slotStarts[j].cy, rot: 0, scale: 1.15 },
                    { cx: toMazz.cx, cy: toMazz.cy, rot: targetRot, scale: 0.78 },
                    320, j * 28, onArrive);
            }
        }
    }

    function gestisciFineMano(res) {
        // Mano chiusa e punti assegnati: da qui non si torna più indietro
        undoStack = [];
        aggiornaBtnAnnulla();

        if (res.moonShooter >= 0) {
            suona('snd-cappotto', 0.7);
        } else {
            suona('snd-ding', 0.5);
        }

        if (res.matchComplete) {
            mostraFinePartita(res);
        } else {
            mostraFineMano(res);
        }
    }

    function costruisciTabellaFine(containerId, evidenziaVincitore) {
        var cont = document.getElementById(containerId);
        if (!cont || !stato) return;

        var rows = Core.classificaPartita(stato);
        var minScore = rows[0].score;

        var html = '<table class="tabella-fine"><thead><tr>' +
            '<th>' + (window.currentLang === 'en' ? 'Player' : 'Giocatore') + '</th>' +
            '<th>' + Core.t('punti-mano') + '</th>' +
            '<th>' + Core.t('punti-tot') + '</th>' +
            '</tr></thead><tbody>';

        for (var i = 0; i < rows.length; i++) {
            var r = rows[i];
            var isWin = evidenziaVincitore && (r.score === minScore);
            html += '<tr class="' + (isWin ? 'vincitore-riga' : '') + '">' +
                '<td>' + (isWin ? '🏆 ' : '') + nomeGiocatore(r.player) + '</td>' +
                '<td>+' + r.handPts + '</td>' +
                '<td><strong>' + r.score + '</strong></td>' +
                '</tr>';
        }
        html += '</tbody></table>';
        cont.innerHTML = html;
    }

    function mostraFineMano(res) {
        var tit = document.getElementById('fine-mano-titolo');
        if (tit) tit.textContent = Core.t('fine-mano-titolo', { n: stato.handIndex + 1 });

        var ban = document.getElementById('fine-mano-cappotto');
        if (ban) {
            if (res.moonShooter >= 0) {
                ban.textContent = (res.moonShooter === 0)
                    ? Core.t('cappotto-tu')
                    : Core.t('cappotto-banner', { nome: nomeGiocatore(res.moonShooter) });
                ban.style.display = 'block';
            } else {
                ban.style.display = 'none';
            }
        }

        costruisciTabellaFine('fine-mano-tabella', false);
        mostraModale('modale-fine-mano');
        applicaFinishBanner('modale-fine-mano', 410);
    }

    function applicaFinishBanner(modalId, targetTop) {
        if (typeof window.setupAmazonFinishBanner === 'function') {
            window.setupAmazonFinishBanner(modalId, {
                modalStyle: { overflow: 'visible' },
                targetTop: targetTop,
                applyModalTop: false,
                bannerWidth: 700,
                bannerHeight: 300,
                bannerTopOffset: 325,
                leftOffset: 0
            });
        }
    }

    function mostraFinePartita(res) {
        cancellaSalvataggio();
        var classifica = Core.classificaPartita(stato);
        var minScore = classifica[0].score;
        var vincitori = classifica.filter(function (x) { return x.score === minScore; });
        var tuVinto = vincitori.some(function (x) { return x.player === 0; });
        var parita = (vincitori.length > 1);

        if (tuVinto) {
            stats.vinte++;
            suona('snd-vittoria', 0.65);
        } else {
            stats.perse++;
            suona('snd-sconfitta', 0.6);
        }
        salvaStats();

        var esitoGA = tuVinto ? (parita ? 'draw' : 'won') : 'lost';
        var varianteGA = stato.targetScore > 0 ? ('torneo/' + stato.targetScore) : 'singola';
        if (window.sitoPartita) {
            if (stato.targetScore > 0) {
                window.sitoPartita.torneo.fine(esitoGA, varianteGA);
            } else {
                window.sitoPartita.fine(esitoGA, { dettagli: 'punti=' + stato.matchScores[0] });
            }
        }

        var tit = document.getElementById('fine-partita-titolo');
        var sub = document.getElementById('fine-partita-sottotitolo');
        if (tit) {
            tit.textContent = tuVinto ? (parita ? Core.t('parita') : Core.t('hai-vinto')) : Core.t('hai-perso');
        }
        if (sub) {
            var puntiWin = minScore === 1 ? Core.t('un-punto') : Core.t('n-punti', { pts: minScore });
            if (parita) {
                // Più vincitori: verbo al plurale ed elenco "A e B", "A, B e C".
                // In classifica il giocatore umano, se c'è, viene sempre per primo.
                var nomiWin = vincitori.map(function (x) {
                    return x.player === 0 ? Core.t('vincitori-tu') : nomeGiocatore(x.player);
                });
                var ultimoWin = nomiWin.pop();
                sub.textContent = Core.t(tuVinto ? 'vincitori-tu-msg' : 'vincitori-msg', {
                    nomi: nomiWin.join(', ') + Core.t('vincitori-e') + ultimoWin,
                    punti: puntiWin
                });
            } else if (tuVinto) {
                sub.textContent = Core.t('tu-vinci-msg', { punti: puntiWin });
            } else {
                sub.textContent = Core.t('vincitore-msg', { nome: nomeGiocatore(vincitori[0].player), punti: puntiWin });
            }
        }

        var ban = document.getElementById('fine-partita-cappotto');
        if (ban) {
            if (res.moonShooter >= 0) {
                ban.textContent = (res.moonShooter === 0)
                    ? Core.t('cappotto-tu')
                    : Core.t('cappotto-banner', { nome: nomeGiocatore(res.moonShooter) });
                ban.style.display = 'block';
            } else {
                ban.style.display = 'none';
            }
        }

        costruisciTabellaFine('fine-partita-tabella', true);
        mostraModale('modale-fine-partita');
        applicaFinishBanner('modale-fine-partita', 410);
    }

    // ─── AVVIO PARTITA / MANO ───────────────────────────────────────────────

    // Animazione distribuzione delle 52 carte (durata ~3.7s, sincronizzata con distribuisci10.mp3)
    function animaDistribuzione(onDone) {
        var campo = document.getElementById('campogioco');
        if (!campo) { if (onDone) onDone(); return; }

        var myGen = animGen;
        animazioneInCorso = true;
        dealVisibleCounts = [0, 0, 0, 0];
        renderTutto();
        setMessaggio(Core.t('distribuzione'));

        // Mazzo coperto temporaneo al centro del tavolo
        var deckEl = creaCartaVolante(null, true);
        deckEl.className = 'mazzo-distribuzione carta-volante';
        var cxDeck = 512;
        var cyDeck = 340;
        var halfW = Core.CARD_W / 2;
        var halfH = Core.CARD_H / 2;
        deckEl.style.transform = 'translate(' + (cxDeck - halfW) + 'px,' + (cyDeck - halfH) + 'px) scale(1.15)';
        deckEl.style.zIndex = 1900;
        campo.appendChild(deckEl);

        suona('snd-deal', 0.55);

        // 52 carte distribuite in senso orario: 68 ms tra una carta e l'altra + 260 ms volo ≈ 3.73 s
        var INTERVAL_MS = 68;
        var FLIGHT_MS = 260;
        var targets = [centroMano(0), centroMano(1), centroMano(2), centroMano(3)];
        var landed = 0;

        for (var i = 0; i < 52; i++) {
            (function (idx) {
                var p = idx % 4;
                var cardIdx = Math.floor(idx / 4);
                var tm = setTimeout(function () {
                    if (myGen !== animGen) return;
                    // Quando parte l'ultima carta, togli il mazzo dal centro
                    if (idx === 51 && deckEl.parentNode) {
                        deckEl.parentNode.removeChild(deckEl);
                    }
                    var dest = targets[p];
                    var offX = (p === 0 || p === 2) ? ((cardIdx - 6) * 20) : 0;
                    var offY = (p === 1 || p === 3) ? ((cardIdx - 6) * 16) : 0;

                    volaCarta(null, true,
                        { cx: cxDeck, cy: cyDeck, rot: 0, scale: 1.15 },
                        { cx: dest.cx + offX, cy: dest.cy + offY, rot: dest.rot, scale: 1.15 },
                        FLIGHT_MS, 0,
                        function () {
                            if (myGen !== animGen || !dealVisibleCounts) return;
                            dealVisibleCounts[p]++;
                            if (p === 0) renderManoGiocatore();
                            else renderManiAvversari();

                            landed++;
                            if (landed >= 52) {
                                dealVisibleCounts = null;
                                animazioneInCorso = false;
                                if (onDone) onDone();
                            }
                        });
                }, idx * INTERVAL_MS);
                dealTimers.push(tm);
            })(i);
        }
    }

    function avviaManoCorrente() {
        clearTimeout(timerAI);
        clearTimeout(timerPresa);
        clearTimeout(timerRicevute);
        pulisciCarteVolanti();
        presaInAttesa = false;
        pendingTrickRes = null;
        ultimaPresaVisibile = null;
        passSelezionate = [];
        ricevuteHighlight = {};
        undoStack = [];

        Core.iniziaNuovaMano(stato);
        nascondiModali();
        salvaPartita();

        animaDistribuzione(function () {
            renderTutto();
            if (stato.phase === 'pass') {
                setMessaggio(Core.t('pass-' + stato.passDir), 'msg-giallo');
            } else {
                avanzaTurno();
            }
        });
    }

    function iniziaNuovaPartita() {
        var startFn = function () {
            sorteggiaAvversari();
            stato = Core.creaStatoPartita(targetScelto);
            var varianteGA = targetScelto > 0 ? ('torneo/' + targetScelto) : 'singola';
            if (window.sitoPartita) {
                if (targetScelto > 0) {
                    window.sitoPartita.torneo.inizio(varianteGA);
                } else {
                    window.sitoPartita.inizio(varianteGA);
                }
            }
            avviaManoCorrente();
        };

        if (typeof window.waitForInterstitial === 'function') {
            window.waitForInterstitial(startFn);
        } else {
            startFn();
        }
    }

    function riprendiPartitaSalvata() {
        var saved = caricaSalvataggio();
        if (!saved) {
            iniziaNuovaPartita();
            return;
        }
        stato = saved.stato;
        giocatori = saved.giocatori;
        pulisciCarteVolanti();
        passSelezionate = [];
        ricevuteHighlight = {};
        presaInAttesa = false;
        ultimaPresaVisibile = null;

        var varianteGA = stato.targetScore > 0 ? ('torneo/' + stato.targetScore) : 'singola';
        if (window.sitoPartita) window.sitoPartita.riprende(varianteGA);

        nascondiModali();
        renderTutto();

        if (stato.phase === 'pass') {
            setMessaggio(Core.t('pass-' + stato.passDir), 'msg-giallo');
        } else if (stato.phase === 'play') {
            avanzaTurno();
        } else if (stato.phase === 'hand_end') {
            stato.handIndex += 1;
            avviaManoCorrente();
        }
    }

    function prossimaMano() {
        if (!stato) return;
        stato.handIndex += 1;
        avviaManoCorrente();
    }

    // ─── EVENT BINDINGS & INIT ──────────────────────────────────────────────

    function aggiornaBtnScoperte() {
        var btn = document.getElementById('btn-scoperte');
        if (!btn) return;
        btn.classList.toggle('attivo', maniScoperte);
        btn.textContent = '👁 ' + Core.t(maniScoperte ? 'coperte' : 'scoperte');
    }

    function selezionaTargetUI(val) {
        targetScelto = val;
        var btns = document.querySelectorAll('[data-opt-target]');
        for (var i = 0; i < btns.length; i++) {
            var v = parseInt(btns[i].getAttribute('data-opt-target'), 10);
            btns[i].classList.toggle('attiva', v === val);
        }
    }

    function init() {
        if (typeof window.initAudioToggle === 'function') {
            window.initAudioToggle('#btn-audio');
        }
        caricaStats();
        aggiornaBtnScoperte();

        // Target buttons nella modale inizio
        var targetBtns = document.querySelectorAll('[data-opt-target]');
        for (var i = 0; i < targetBtns.length; i++) {
            (function (btn) {
                btn.addEventListener('click', function () {
                    selezionaTargetUI(parseInt(btn.getAttribute('data-opt-target'), 10));
                });
            })(targetBtns[i]);
        }

        // Pulsante Inizia
        var btnInizia = document.getElementById('btn-inizia');
        if (btnInizia) btnInizia.addEventListener('click', iniziaNuovaPartita);

        // Pulsante Riprendi (visibile solo se esiste salvataggio)
        var btnRiprendi = document.getElementById('btn-riprendi');
        if (btnRiprendi) {
            if (caricaSalvataggio()) {
                btnRiprendi.style.display = 'inline-flex';
                btnRiprendi.addEventListener('click', riprendiPartitaSalvata);
            } else {
                btnRiprendi.style.display = 'none';
            }
        }

        // Conferma passaggio 3 carte
        var btnPassa = document.getElementById('btn-conferma-passaggio');
        if (btnPassa) btnPassa.addEventListener('click', confermaPassaggioGiocatore);

        // Prossima mano
        var btnProssima = document.getElementById('btn-prossima-mano');
        if (btnProssima) btnProssima.addEventListener('click', prossimaMano);

        // Nuova partita da modale fine
        var btnNuovaFine = document.getElementById('btn-nuova-fine');
        if (btnNuovaFine) {
            btnNuovaFine.addEventListener('click', function () {
                if (typeof window.reloadWithInterstitial === 'function') {
                    window.reloadWithInterstitial();
                } else {
                    location.reload();
                }
            });
        }

        // Nuova partita in alto a sinistra
        var btnNuovaTop = document.getElementById('btn-nuova-partita');
        if (btnNuovaTop) {
            btnNuovaTop.addEventListener('click', function () {
                if (stato && (stato.phase === 'pass' || stato.phase === 'play')) {
                    mostraModale('modale-conferma-nuova');
                    applicaFinishBanner('modale-conferma-nuova', 465);
                } else {
                    location.reload();
                }
            });
        }

        // Conferma abbandono
        var btnNo = document.getElementById('btn-conferma-no');
        if (btnNo) btnNo.addEventListener('click', nascondiModali);
        var btnSi = document.getElementById('btn-conferma-si');
        if (btnSi) {
            btnSi.addEventListener('click', function () {
                cancellaSalvataggio();
                location.reload();
            });
        }

        // Annulla l'ultima carta giocata. Il blur evita che lo Spazio usato per
        // raccogliere la presa prema di nuovo il pulsante
        var btnAnnulla = document.getElementById('btn-annulla');
        if (btnAnnulla) {
            btnAnnulla.addEventListener('click', function () {
                btnAnnulla.blur();
                annullaMossa();
            });
        }

        // Scoperte toggle
        var btnScop = document.getElementById('btn-scoperte');
        if (btnScop) {
            btnScop.addEventListener('click', function () {
                maniScoperte = !maniScoperte;
                aggiornaBtnScoperte();
                renderManiAvversari();
            });
        }

        // Reset stats
        var btnResetStats = document.getElementById('btn-reset-stats');
        if (btnResetStats) {
            btnResetStats.addEventListener('click', function () {
                stats = { vinte: 0, perse: 0 };
                salvaStats();
            });
        }

        // Click sul tavolo (o Spazio/Invio) per raccogliere la presa completata nel mazzetto
        var campo = document.getElementById('campogioco');
        if (campo) {
            campo.addEventListener('click', function (e) {
                if (!presaInAttesa || animazioneInCorso) return;
                // Ignora click su pulsanti, link o modali
                if (e.target.closest('button, a, .btn-audio-game, .form-hearts')) return;
                raccogliPresaCorrente();
            });
        }
        document.addEventListener('keydown', function (e) {
            if (!presaInAttesa || animazioneInCorso) return;
            if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                raccogliPresaCorrente();
            }
        });

        // Mostra modale di inizio all'apertura
        sorteggiaAvversari();
        stato = Core.creaStatoPartita(targetScelto);
        renderAvatar();
        renderPunteggi();
        mostraModale('modale-inizio');
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
