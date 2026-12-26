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
    var presaInAttesa = false;      // true durante la pausa di visualizzazione della presa completata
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
            { p: 0, id: 'avatar-basso' },
            { p: 1, id: 'avatar-sinistra' },
            { p: 2, id: 'avatar-alto' },
            { p: 3, id: 'avatar-destra' }
        ];
        for (var i = 0; i < map.length; i++) {
            var item = map[i];
            var box = document.getElementById(item.id);
            if (!box || !giocatori[item.p]) continue;
            var img = box.querySelector('img');
            var nome = box.querySelector('.nome-avatar');
            var badge = box.querySelector('.punti-badge');
            if (img) img.src = giocatori[item.p].avatar;
            if (nome) nome.textContent = nomeGiocatore(item.p);

            var isTurn = stato && stato.phase === 'play' && !presaInAttesa && stato.currentPlayer === item.p;
            box.classList.toggle('attivo', !!isTurn);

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

        // Alto (Player 2): orizzontale
        var contAlto = document.getElementById('mano-alto');
        if (contAlto) {
            contAlto.innerHTML = '';
            var hand2 = stato.hands[2];
            var stepH = maniScoperte ? 28 : 20;
            var totalW = hand2.length > 0 ? ((hand2.length - 1) * stepH + 54) : 0;
            contAlto.style.width = totalW + 'px';
            for (var i = 0; i < hand2.length; i++) {
                var c2 = creaElementoCarta(hand2[i], !maniScoperte);
                c2.classList.add('carta-avv');
                c2.style.left = (i * stepH) + 'px';
                c2.style.top = '0px';
                c2.style.zIndex = 10 + i;
                contAlto.appendChild(c2);
            }
        }

        // Sinistra (Player 1) e Destra (Player 3): verticale
        var lati = [
            { p: 1, id: 'mano-sinistra' },
            { p: 3, id: 'mano-destra' }
        ];
        for (var l = 0; l < lati.length; l++) {
            var cont = document.getElementById(lati[l].id);
            if (!cont) continue;
            cont.innerHTML = '';
            var hand = stato.hands[lati[l].p];
            var stepV = maniScoperte ? 16 : 13;
            for (var j = 0; j < hand.length; j++) {
                var c = creaElementoCarta(hand[j], !maniScoperte);
                c.classList.add('carta-avv');
                c.style.left = '6px';
                c.style.top = (j * stepV) + 'px';
                c.style.zIndex = 10 + j;
                cont.appendChild(c);
            }
        }
    }

    function renderManoGiocatore() {
        var cont = document.getElementById('mano-basso');
        if (!cont || !stato) return;
        cont.innerHTML = '';

        var hand = stato.hands[0];
        var isPass = (stato.phase === 'pass');
        var isMyTurn = (stato.phase === 'play' && !presaInAttesa && stato.currentPlayer === 0);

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

                wrap.addEventListener('click', function () {
                    onClickCartaGiocatore(card);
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
                slot.classList.remove('vincente');
            }
        }
        if (!stato) return;

        var cardsToShow = presaInAttesa && ultimaPresaVisibile
            ? ultimaPresaVisibile.cards
            : stato.currentTrick;

        for (var i = 0; i < cardsToShow.length; i++) {
            var entry = cardsToShow[i];
            var slotEl = document.getElementById('slot-' + entry.player);
            if (!slotEl) continue;
            slotEl.appendChild(creaElementoCarta(entry.card, false));
            if (presaInAttesa && ultimaPresaVisibile && entry.player === ultimaPresaVisibile.winner) {
                slotEl.classList.add('vincente');
            }
        }
    }

    function renderPannelloPassaggio() {
        var pan = document.getElementById('pannello-passaggio');
        if (!pan || !stato) return;

        if (stato.phase !== 'pass') {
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

    function renderTutto() {
        renderAvatar();
        renderPunteggi();
        renderManiAvversari();
        renderManoGiocatore();
        renderTavoloPresa();
        renderPannelloPassaggio();
    }

    // ─── INTERAZIONI GIOCATORE ──────────────────────────────────────────────

    function onClickCartaGiocatore(card) {
        if (!stato || presaInAttesa) return;

        if (stato.phase === 'pass') {
            var idx = passSelezionate.indexOf(card.id);
            if (idx >= 0) {
                passSelezionate.splice(idx, 1);
                suona('snd-scarta', 0.35);
            } else {
                if (passSelezionate.length >= 3) {
                    // Sostituisci la prima selezionata o avvisa? Meglio non aggiungere oltre 3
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
            eseguiGiocata(0, card);
        }
    }

    function confermaPassaggioGiocatore() {
        if (!stato || stato.phase !== 'pass' || passSelezionate.length !== 3) return;

        // Costruisci le 3 carte del giocatore
        var sel0 = [];
        for (var i = 0; i < stato.hands[0].length; i++) {
            if (passSelezionate.indexOf(stato.hands[0][i].id) >= 0) {
                sel0.push(stato.hands[0][i]);
            }
        }
        if (sel0.length !== 3) return;

        // I 3 bot scelgono le loro 3 carte da passare
        var selections = [
            sel0,
            AI.scegliCarteDaPassare(stato.hands[1], stato.passDir),
            AI.scegliCarteDaPassare(stato.hands[2], stato.passDir),
            AI.scegliCarteDaPassare(stato.hands[3], stato.passDir)
        ];

        var mittente = Core.mittentePassaggio(0, stato.passDir);
        Core.applicaPassaggio(stato, selections);

        passSelezionate = [];
        ricevuteHighlight = {};
        for (var r = 0; r < stato.receivedCards[0].length; r++) {
            ricevuteHighlight[stato.receivedCards[0][r].id] = true;
        }

        suona('snd-ordina', 0.55);
        salvaPartita();
        renderTutto();

        setMessaggio(Core.t('ricevute-da', { nome: nomeGiocatore(mittente) }), 'msg-giallo');

        clearTimeout(timerRicevute);
        timerRicevute = setTimeout(function () {
            ricevuteHighlight = {};
            renderManoGiocatore();
            avanzaTurno();
        }, 1800);
    }

    // ─── FLUSSO DI GIOCO & AI ───────────────────────────────────────────────

    function avanzaTurno() {
        clearTimeout(timerAI);
        if (!stato || stato.phase !== 'play' || presaInAttesa) return;

        var p = stato.currentPlayer;
        renderAvatar();
        renderPunteggi();
        renderManoGiocatore();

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

    function eseguiGiocata(player, card) {
        var wasQS = Core.isQueenOfSpades(card);
        var wasHeart = (card.suit === Core.SUIT_HEARTS);
        var res = Core.giocaCarta(stato, player, card);

        if (wasQS) {
            suona('snd-donna', 0.65);
        } else if (wasHeart) {
            suona('snd-pesca', 0.5);
        } else {
            suona('snd-scarta', 0.45);
        }

        if (!res.trickComplete) {
            salvaPartita();
            renderTutto();
            avanzaTurno();
            return;
        }

        // Presa completata: mostra le 4 carte sul tavolo ed evidenzia il vincitore
        presaInAttesa = true;
        ultimaPresaVisibile = stato.lastTrick;
        salvaPartita();
        renderTutto();

        var msg = Core.t('presa-vinta-da', { nome: nomeGiocatore(res.trickWinner) });
        if (res.trickPoints > 0) {
            msg += Core.t('presa-punti', { pts: res.trickPoints });
        }
        setMessaggio(msg, res.trickPoints >= 13 ? 'msg-rosso' : (res.trickPoints > 0 ? 'msg-giallo' : ''));

        clearTimeout(timerPresa);
        timerPresa = setTimeout(function () {
            presaInAttesa = false;
            ultimaPresaVisibile = null;
            renderTutto();

            if (res.handComplete) {
                gestisciFineMano(res);
            } else {
                avanzaTurno();
            }
        }, 1150);
    }

    function gestisciFineMano(res) {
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
                ban.textContent = Core.t('cappotto-banner', { nome: nomeGiocatore(res.moonShooter) });
                ban.style.display = 'block';
            } else {
                ban.style.display = 'none';
            }
        }

        costruisciTabellaFine('fine-mano-tabella', false);
        mostraModale('modale-fine-mano');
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
            if (tuVinto && !parita) {
                sub.textContent = Core.t('tu-vinci-msg', { pts: stato.matchScores[0] });
            } else {
                var nomiWin = vincitori.map(function (x) { return nomeGiocatore(x.player); }).join(' & ');
                sub.textContent = Core.t('vincitore-msg', { nome: nomiWin, pts: minScore });
            }
        }

        var ban = document.getElementById('fine-partita-cappotto');
        if (ban) {
            if (res.moonShooter >= 0) {
                ban.textContent = Core.t('cappotto-banner', { nome: nomeGiocatore(res.moonShooter) });
                ban.style.display = 'block';
            } else {
                ban.style.display = 'none';
            }
        }

        costruisciTabellaFine('fine-partita-tabella', true);
        mostraModale('modale-fine-partita');

        if (typeof window.setupAmazonFinishBanner === 'function') {
            window.setupAmazonFinishBanner('modale-fine-partita', {
                targetTop: 430,
                bannerHeight: 280,
                bannerTopOffset: 410
            });
        }
    }

    // ─── AVVIO PARTITA / MANO ───────────────────────────────────────────────

    function avviaManoCorrente() {
        clearTimeout(timerAI);
        clearTimeout(timerPresa);
        clearTimeout(timerRicevute);
        presaInAttesa = false;
        ultimaPresaVisibile = null;
        passSelezionate = [];
        ricevuteHighlight = {};

        Core.iniziaNuovaMano(stato);
        suona('snd-deal', 0.55);
        nascondiModali();
        salvaPartita();
        renderTutto();

        if (stato.phase === 'pass') {
            setMessaggio(Core.t('pass-' + stato.passDir), 'msg-giallo');
        } else {
            avanzaTurno();
        }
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
