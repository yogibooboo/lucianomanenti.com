// hearts-core.js
// Hearts (Cuori / Peppa) — mazzo, regole, mosse legali, punteggio, Shoot the Moon, i18n
// Funziona sia in browser (window.HeartsCore) sia in Node.js (module.exports) per i test AI.

(function (root) {
    'use strict';

    // ─── COSTANTI SEME E VALORE ─────────────────────────────────────────────
    // Numeri interni dei semi: NON sono le righe dello sprite, per quelle vedi SPRITE_ROW
    var SUIT_HEARTS   = 0;
    var SUIT_DIAMONDS = 1;
    var SUIT_CLUBS    = 2;
    var SUIT_SPADES   = 3;

    // Ordine visivo dei semi in mano (alternanza nero/rosso): Fiori, Quadri, Picche, Cuori
    var SUIT_DISPLAY_ORDER = [SUIT_CLUBS, SUIT_DIAMONDS, SUIT_SPADES, SUIT_HEARTS];

    // Valori: 2..14 (11=J, 12=Q, 13=K, 14=A). L'Asso è la carta più alta!
    var RANK_JACK  = 11;
    var RANK_QUEEN = 12;
    var RANK_KING  = 13;
    var RANK_ACE   = 14;

    var SUIT_SYMBOLS = ['♥', '♦', '♣', '♠'];
    var RANK_NAMES   = {
        2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8', 9: '9', 10: '10',
        11: 'J', 12: 'Q', 13: 'K', 14: 'A'
    };

    // Sprite conjollyplus.png: 17 colonne x 4 righe, passo 71x96 px,
    // rettangolo opaco di ciascuna carta: 69x94 px (offset +1px su X per col>=1 e +1px su Y)
    // Colonna 0 = Asso, 1 = 2, ..., 12 = K, 16 = dorso
    // Righe: 0=Fiori(♣), 1=Quadri(♦), 2=Cuori(♥), 3=Picche(♠)
    var CARD_W = 69;
    var CARD_H = 94;
    var STEP_X = 71;
    var STEP_Y = 96;
    var SPRITE_ROW = [2, 1, 0, 3]; // riga dello sprite per seme: Cuori, Quadri, Fiori, Picche

    // Direzioni passaggio 3 carte per numero mano (0-indexed mod 4)
    // 0: sinistra (+1), 1: destra (+3), 2: di fronte (+2), 3: nessun passaggio (0)
    var PASS_DIRS = ['left', 'right', 'across', 'none'];

    // ─── MAZZO E CARTE ──────────────────────────────────────────────────────

    function isQueenOfSpades(card) {
        return card.suit === SUIT_SPADES && card.rank === RANK_QUEEN;
    }

    function isTwoOfClubs(card) {
        return card.suit === SUIT_CLUBS && card.rank === 2;
    }

    function cardPenalty(card) {
        if (card.suit === SUIT_HEARTS) return 1;
        if (card.suit === SUIT_SPADES && card.rank === RANK_QUEEN) return 13;
        return 0;
    }

    function cardSpritePos(rank, suit) {
        var col = (rank === RANK_ACE) ? 0 : (rank - 1);
        var x = (col === 0) ? 0 : (col * STEP_X + 1);
        var y = SPRITE_ROW[suit] * STEP_Y + 1;
        return { x: x, y: y };
    }

    function cardBackSpritePos() {
        return { x: 16 * STEP_X + 1, y: 1 };
    }

    function cardLabel(card) {
        return RANK_NAMES[card.rank] + SUIT_SYMBOLS[card.suit];
    }

    function creaMazzo() {
        var deck = [];
        var id = 0;
        for (var s = 0; s < 4; s++) {
            for (var r = 2; r <= 14; r++) {
                deck.push({
                    id: id++,
                    suit: s,
                    rank: r,
                    pts: (s === SUIT_HEARTS) ? 1 : ((s === SUIT_SPADES && r === RANK_QUEEN) ? 13 : 0)
                });
            }
        }
        return deck;
    }

    function mescola(arr, rng) {
        var rand = rng || Math.random;
        for (var i = arr.length - 1; i > 0; i--) {
            var j = Math.floor(rand() * (i + 1));
            var tmp = arr[i];
            arr[i] = arr[j];
            arr[j] = tmp;
        }
        return arr;
    }

    function ordinaMano(mano) {
        mano.sort(function (a, b) {
            var sa = SUIT_DISPLAY_ORDER.indexOf(a.suit);
            var sb = SUIT_DISPLAY_ORDER.indexOf(b.suit);
            if (sa !== sb) return sa - sb;
            return a.rank - b.rank;
        });
        return mano;
    }

    // ─── STATO DELLA PARTITA ────────────────────────────────────────────────

    function direzionePassaggio(handIndex) {
        return PASS_DIRS[handIndex % 4];
    }

    function destinatarioPassaggio(player, dir) {
        if (dir === 'left')   return (player + 1) % 4;
        if (dir === 'right')  return (player + 3) % 4;
        if (dir === 'across') return (player + 2) % 4;
        return player;
    }

    function mittentePassaggio(player, dir) {
        if (dir === 'left')   return (player + 3) % 4;
        if (dir === 'right')  return (player + 1) % 4;
        if (dir === 'across') return (player + 2) % 4;
        return player;
    }

    function creaStatoPartita(targetScore) {
        return {
            targetScore: targetScore === 0 ? 0 : (targetScore || 100), // 0 = mano singola
            matchScores: [0, 0, 0, 0],
            handIndex: 0,
            hands: [[], [], [], []],
            phase: 'init', // 'init' | 'pass' | 'play' | 'hand_end' | 'match_end'
            passDir: 'left',
            passedCards: [[], [], [], []],   // carte che ciascun giocatore ha passato
            receivedCards: [[], [], [], []], // carte che ciascun giocatore ha ricevuto
            heartsBroken: false,
            trickNumber: 0,                  // 0..12
            trickLeader: 0,
            currentPlayer: 0,
            currentTrick: [],                // [{ player, card }]
            lastTrick: null,                 // { cards: [{player, card}], winner, points }
            handPoints: [0, 0, 0, 0],
            tricksWon: [0, 0, 0, 0],
            playedCards: [],                 // tutte le carte giocate in questa mano
            voids: [                         // voids[player][suit] = true se il giocatore ha risposto fuori seme
                [false, false, false, false],
                [false, false, false, false],
                [false, false, false, false],
                [false, false, false, false]
            ],
            moonShooter: -1                  // >= 0 se qualcuno ha fatto cappotto in questa mano
        };
    }

    function trovaDueDiFiori(hands) {
        for (var p = 0; p < 4; p++) {
            for (var i = 0; i < hands[p].length; i++) {
                if (isTwoOfClubs(hands[p][i])) return p;
            }
        }
        return 0;
    }

    function iniziaNuovaMano(stato, rng) {
        var deck = mescola(creaMazzo(), rng);
        stato.hands = [[], [], [], []];
        for (var i = 0; i < 52; i++) {
            stato.hands[i % 4].push(deck[i]);
        }
        for (var p = 0; p < 4; p++) {
            ordinaMano(stato.hands[p]);
        }

        stato.passDir = direzionePassaggio(stato.handIndex);
        stato.passedCards = [[], [], [], []];
        stato.receivedCards = [[], [], [], []];
        stato.heartsBroken = false;
        stato.trickNumber = 0;
        stato.currentTrick = [];
        stato.lastTrick = null;
        stato.handPoints = [0, 0, 0, 0];
        stato.tricksWon = [0, 0, 0, 0];
        stato.playedCards = [];
        stato.voids = [
            [false, false, false, false],
            [false, false, false, false],
            [false, false, false, false],
            [false, false, false, false]
        ];
        stato.moonShooter = -1;

        if (stato.passDir === 'none') {
            var starter = trovaDueDiFiori(stato.hands);
            stato.trickLeader = starter;
            stato.currentPlayer = starter;
            stato.phase = 'play';
        } else {
            stato.phase = 'pass';
        }
        return stato;
    }

    // Applica il passaggio simultaneo delle 3 carte di tutti i 4 giocatori
    // passSelections: array di 4 array da 3 carte ciascuno (oggetti carta presenti in stato.hands[p])
    function applicaPassaggio(stato, passSelections) {
        var dir = stato.passDir;
        if (dir === 'none') return stato;

        var toReceive = [[], [], [], []];
        for (var p = 0; p < 4; p++) {
            var sel = passSelections[p];
            if (!sel || sel.length !== 3) {
                throw new Error('Passaggio non valido per giocatore ' + p);
            }
            var dest = destinatarioPassaggio(p, dir);
            stato.passedCards[p] = sel.slice();
            var ids = {};
            for (var k = 0; k < 3; k++) ids[sel[k].id] = true;
            stato.hands[p] = stato.hands[p].filter(function (c) { return !ids[c.id]; });
            for (var j = 0; j < 3; j++) {
                toReceive[dest].push(sel[j]);
            }
        }

        for (var q = 0; q < 4; q++) {
            stato.receivedCards[q] = toReceive[q].slice();
            for (var m = 0; m < toReceive[q].length; m++) {
                stato.hands[q].push(toReceive[q][m]);
            }
            ordinaMano(stato.hands[q]);
        }

        var starter = trovaDueDiFiori(stato.hands);
        stato.trickLeader = starter;
        stato.currentPlayer = starter;
        stato.phase = 'play';
        return stato;
    }

    // ─── MOSSE LEGALI ───────────────────────────────────────────────────────

    function mosseLegali(stato, player) {
        var hand = stato.hands[player];
        if (!hand || hand.length === 0) return [];

        var isFirstTrick = (stato.trickNumber === 0);

        // 1) Primo di mano (lead)
        if (stato.currentTrick.length === 0) {
            if (isFirstTrick) {
                // Alla prima presa DEVE aprire il 2 di Fiori
                for (var i = 0; i < hand.length; i++) {
                    if (isTwoOfClubs(hand[i])) return [hand[i]];
                }
            }
            if (!stato.heartsBroken) {
                var nonHearts = [];
                for (var j = 0; j < hand.length; j++) {
                    if (hand[j].suit !== SUIT_HEARTS) nonHearts.push(hand[j]);
                }
                if (nonHearts.length > 0) return nonHearts;
            }
            return hand.slice();
        }

        // 2) Risposta al seme d'attacco
        var leadSuit = stato.currentTrick[0].card.suit;
        var sameSuit = [];
        for (var k = 0; k < hand.length; k++) {
            if (hand[k].suit === leadSuit) sameSuit.push(hand[k]);
        }
        if (sameSuit.length > 0) return sameSuit;

        // 3) Fuori seme (scarto)
        if (isFirstTrick) {
            // Alla prima presa non si possono scartare punti (Cuori o Q♠), salvo avere solo punti
            var nonPoints = [];
            for (var m = 0; m < hand.length; m++) {
                if (hand[m].pts === 0) nonPoints.push(hand[m]);
            }
            if (nonPoints.length > 0) return nonPoints;
        }
        return hand.slice();
    }

    function eMossaLegale(stato, player, card) {
        var legali = mosseLegali(stato, player);
        for (var i = 0; i < legali.length; i++) {
            if (legali[i].id === card.id) return true;
        }
        return false;
    }

    // ─── RISOLUZIONE PRESA E MANO ───────────────────────────────────────────

    function vincitorePresa(trick) {
        var leadSuit = trick[0].card.suit;
        var best = trick[0];
        for (var i = 1; i < trick.length; i++) {
            if (trick[i].card.suit === leadSuit && trick[i].card.rank > best.card.rank) {
                best = trick[i];
            }
        }
        return best.player;
    }

    function puntiPresa(trick) {
        var pts = 0;
        for (var i = 0; i < trick.length; i++) {
            pts += trick[i].card.pts;
        }
        return pts;
    }

    // Gioca una carta per il giocatore di turno.
    // Restituisce { trickComplete, trickWinner, trickPoints, handComplete, moonShooter, matchComplete }
    function giocaCarta(stato, player, card) {
        if (stato.phase !== 'play' || stato.currentPlayer !== player) {
            throw new Error('Non è il turno del giocatore ' + player);
        }
        if (!eMossaLegale(stato, player, card)) {
            throw new Error('Mossa illegale: ' + cardLabel(card) + ' per giocatore ' + player);
        }

        // Rimuovi carta dalla mano
        var hand = stato.hands[player];
        var idx = -1;
        for (var i = 0; i < hand.length; i++) {
            if (hand[i].id === card.id) { idx = i; break; }
        }
        hand.splice(idx, 1);

        // Registra eventuale vuoto nel seme di attacco
        if (stato.currentTrick.length > 0) {
            var leadSuit = stato.currentTrick[0].card.suit;
            if (card.suit !== leadSuit) {
                stato.voids[player][leadSuit] = true;
            }
        }

        // Cuori rotti?
        if (card.suit === SUIT_HEARTS && !stato.heartsBroken) {
            stato.heartsBroken = true;
        }

        stato.currentTrick.push({ player: player, card: card });
        stato.playedCards.push(card);

        if (stato.currentTrick.length < 4) {
            stato.currentPlayer = (player + 1) % 4;
            return { trickComplete: false, handComplete: false, matchComplete: false };
        }

        // Presa completata (4 carte)
        var winner = vincitorePresa(stato.currentTrick);
        var pts = puntiPresa(stato.currentTrick);

        stato.handPoints[winner] += pts;
        stato.tricksWon[winner] += 1;
        stato.lastTrick = {
            cards: stato.currentTrick.slice(),
            winner: winner,
            points: pts
        };

        stato.trickNumber += 1;
        stato.currentTrick = [];
        stato.trickLeader = winner;
        stato.currentPlayer = winner;

        var res = {
            trickComplete: true,
            trickWinner: winner,
            trickPoints: pts,
            handComplete: false,
            moonShooter: -1,
            matchComplete: false
        };

        if (stato.trickNumber >= 13) {
            // Fine mano! Controlla Shoot the Moon (Cappotto)
            var shooter = -1;
            for (var p = 0; p < 4; p++) {
                if (stato.handPoints[p] === 26) {
                    shooter = p;
                    break;
                }
            }
            stato.moonShooter = shooter;
            if (shooter >= 0) {
                for (var q = 0; q < 4; q++) {
                    stato.handPoints[q] = (q === shooter) ? 0 : 26;
                }
            }

            for (var r = 0; r < 4; r++) {
                stato.matchScores[r] += stato.handPoints[r];
            }

            res.handComplete = true;
            res.moonShooter = shooter;

            var maxScore = Math.max(
                stato.matchScores[0], stato.matchScores[1],
                stato.matchScores[2], stato.matchScores[3]
            );
            if (stato.targetScore === 0 || maxScore >= stato.targetScore) {
                stato.phase = 'match_end';
                res.matchComplete = true;
            } else {
                stato.phase = 'hand_end';
            }
        }

        return res;
    }

    // Restituisce classifica ordinata crescente (vince chi ha meno punti)
    function classificaPartita(stato) {
        var arr = [0, 1, 2, 3].map(function (p) {
            return { player: p, score: stato.matchScores[p], handPts: stato.handPoints[p] };
        });
        arr.sort(function (a, b) {
            if (a.score !== b.score) return a.score - b.score;
            return a.player - b.player;
        });
        return arr;
    }

    // ─── TRADUZIONI IT / EN ─────────────────────────────────────────────────

    var TRANSLATIONS = {
        it: {
            'titolo':               'Hearts',
            'tu':                   'Tu',
            'nuova-partita':        'NUOVA PARTITA',
            'regole':               'REGOLE',
            'scoperte':             'SCOPERTE',
            'coperte':              'COPERTE',
            'mossa-annullata':      'Mossa annullata: tocca di nuovo a te',
            'tutti-i-giochi':       'TUTTI I GIOCHI',
            'scrivetemi':           'Scrivetemi',
            'privacy':              'Privacy Policy',
            'gestisci-cookie':      'Gestisci Cookie',
            'mano':                 'Mano',
            'traguardo':            'Traguardo',
            'mano-singola':         'Mano singola',
            'punti-mano':           'Mano',
            'punti-tot':            'Tot',
            'cuori-rotti':          '♥ Cuori rotti',
            'cuori-chiusi':         '♥ Cuori chiusi',
            'pass-left':            'Passa 3 carte a sinistra ←',
            'pass-right':           'Passa 3 carte a destra →',
            'pass-across':          'Passa 3 carte di fronte ↑',
            'pass-none':            'Nessun passaggio',
            'pass-short-left':      '← Sinistra',
            'pass-short-right':     '→ Destra',
            'pass-short-across':    '↑ Di fronte',
            'pass-short-none':      '✕ Nessuno',
            'btn-passa':            'PASSA 3 CARTE',
            'seleziona-3':          'Scegli 3 carte da passare',
            'distribuzione':        'Distribuzione delle carte...',
            'selezionate-n':        'Selezionate {n}/3 carte',
            'ricevute-da':          'Hai ricevuto 3 carte da {nome}',
            'tu-passi-a':           'Passi 3 carte a {a}...',
            'passa-a':              '{da} passa 3 carte a {a}...',
            'passa-a-te':           '{da} passa 3 carte a te...',
            'tocca-a-te':           'Tocca a te! Gioca una carta',
            'tocca-a-te-2c':        'Tocca a te! Apri con il 2♣',
            'turno-di':             'Sta giocando {nome}...',
            'presa-vinta-tu':       'Prendi tu',
            'presa-vinta-da':       'Prende {nome}',
            'presa-punti':          ' (+{pts} pt)',
            'clicca-continua':      ' — clicca per raccogliere',
            'cappotto-tu':          '🌙 CAPPOTTO! Hai fatto 26 punti: 0 a te, +26 agli altri!',
            'cappotto-banner':      '🌙 CAPPOTTO! {nome} fa 26 punti: 0 a {nome}, +26 agli altri!',
            'fine-mano-titolo':     'Fine Mano #{n}',
            'prossima-mano':        'PROSSIMA MANO',
            'hai-vinto':            'HAI VINTO!',
            'hai-perso':            'PARTITA TERMINATA',
            'parita':               'PARITÀ AL 1° POSTO!',
            'vincitore-msg':        'Vince {nome} con {punti}!',
            'vincitori-msg':        'Vincono {nomi} con {punti}!',
            'vincitori-tu-msg':     'Vincete {nomi} con {punti}!',
            'vincitori-tu':         'tu',
            'vincitori-e':          ' e ',
            'un-punto':             '1 punto',
            'n-punti':              '{pts} punti',
            'tu-vinci-msg':         'Complimenti! Hai vinto con {punti}!',
            'conferma-abbandono':   'Vuoi davvero abbandonare la partita in corso?',
            'no-continua':          'NO, CONTINUA',
            'si-nuova':             'SÌ, NUOVA PARTITA',
            'riprendi':             'RIPRENDI LA PARTITA',
            'inizia':               'INIZIA A GIOCARE',
            'punteggio-partita':    'Limite partita:',
            'punti-50':             '50 PUNTI',
            'punti-100':            '100 PUNTI',
            'bilancio':             'BILANCIO',
            'vinte':                'Vinte',
            'perse':                'Perse',
            'mossa-non-valida':     'Carta non giocabile',
            'regola-2c':            'Alla prima presa devi giocare il 2♣',
            'regola-seme':          'Devi rispondere al seme giocato',
            'regola-cuori':         'Non puoi uscire a Cuori finché non sono stati rotti',
            'regola-prima-presa':   'Alla prima presa non puoi scartare punti (♥ o Q♠)'
        },
        en: {
            'titolo':               'Hearts',
            'tu':                   'You',
            'nuova-partita':        'NEW GAME',
            'regole':               'RULES',
            'scoperte':             'OPEN HANDS',
            'coperte':              'HIDE HANDS',
            'mossa-annullata':      'Move undone: your turn again',
            'tutti-i-giochi':       'ALL GAMES',
            'scrivetemi':           'Write to Me',
            'privacy':              'Privacy Policy',
            'gestisci-cookie':      'Manage Cookies',
            'mano':                 'Hand',
            'traguardo':            'Target',
            'mano-singola':         'Single hand',
            'punti-mano':           'Hand',
            'punti-tot':            'Tot',
            'cuori-rotti':          '♥ Hearts broken',
            'cuori-chiusi':         '♥ Hearts locked',
            'pass-left':            'Pass 3 cards left ←',
            'pass-right':           'Pass 3 cards right →',
            'pass-across':          'Pass 3 cards across ↑',
            'pass-none':            'No pass (Hold)',
            'pass-short-left':      '← Left',
            'pass-short-right':     '→ Right',
            'pass-short-across':    '↑ Across',
            'pass-short-none':      '✕ Hold',
            'btn-passa':            'PASS 3 CARDS',
            'seleziona-3':          'Select 3 cards to pass',
            'distribuzione':        'Dealing cards...',
            'selezionate-n':        'Selected {n}/3 cards',
            'ricevute-da':          'You received 3 cards from {nome}',
            'tu-passi-a':           'Passing 3 cards to {a}...',
            'passa-a':              '{da} passes 3 cards to {a}...',
            'passa-a-te':           '{da} passes 3 cards to you...',
            'tocca-a-te':           'Your turn! Play a card',
            'tocca-a-te-2c':        'Your turn! Lead the 2♣',
            'turno-di':             '{nome} is thinking...',
            'presa-vinta-tu':       'You take the trick',
            'presa-vinta-da':       '{nome} takes the trick',
            'presa-punti':          ' (+{pts} pts)',
            'clicca-continua':      ' — click to collect',
            'cappotto-tu':          '🌙 SHOOT THE MOON! You took all 26: 0 for you, +26 for everyone else!',
            'cappotto-banner':      '🌙 SHOOT THE MOON! {nome} took all 26: 0 for {nome}, +26 for everyone else!',
            'fine-mano-titolo':     'End of Hand #{n}',
            'prossima-mano':        'NEXT HAND',
            'hai-vinto':            'YOU WIN!',
            'hai-perso':            'GAME OVER',
            'parita':               'TIED FOR 1ST PLACE!',
            'vincitore-msg':        '{nome} wins with {punti}!',
            'vincitori-msg':        '{nomi} win with {punti}!',
            'vincitori-tu-msg':     '{nomi} win with {punti}!',
            'vincitori-tu':         'You',
            'vincitori-e':          ' and ',
            'un-punto':             '1 point',
            'n-punti':              '{pts} points',
            'tu-vinci-msg':         'Congratulations! You won with {punti}!',
            'conferma-abbandono':   'Do you really want to abandon the current game?',
            'no-continua':          'NO, CONTINUE',
            'si-nuova':             'YES, NEW GAME',
            'riprendi':             'RESUME GAME',
            'inizia':               'START GAME',
            'punteggio-partita':    'Match limit:',
            'punti-50':             '50 POINTS',
            'punti-100':            '100 POINTS',
            'bilancio':             'STATS',
            'vinte':                'Won',
            'perse':                'Lost',
            'mossa-non-valida':     'Card cannot be played',
            'regola-2c':            'You must lead the 2♣ on the first trick',
            'regola-seme':          'You must follow the led suit',
            'regola-cuori':         'You cannot lead Hearts until Hearts are broken',
            'regola-prima-presa':   'No point cards (♥ or Q♠) allowed on the first trick'
        }
    };

    function t(key, vars) {
        var lang = (typeof window !== 'undefined' && window.currentLang) ? window.currentLang : 'it';
        var dict = TRANSLATIONS[lang] || TRANSLATIONS.it;
        var str = (dict[key] !== undefined) ? dict[key] : key;
        if (vars) {
            for (var k in vars) {
                if (vars.hasOwnProperty(k)) {
                    str = str.replace(new RegExp('\\{' + k + '\\}', 'g'), String(vars[k]));
                }
            }
        }
        return str;
    }

    // Motivo leggibile per cui una carta non è giocabile (per toast educativo)
    function motivoIllegale(stato, player, card) {
        var isFirstTrick = (stato.trickNumber === 0);
        if (stato.currentTrick.length === 0) {
            if (isFirstTrick && !isTwoOfClubs(card)) return t('regola-2c');
            if (!stato.heartsBroken && card.suit === SUIT_HEARTS) return t('regola-cuori');
        } else {
            var leadSuit = stato.currentTrick[0].card.suit;
            if (card.suit !== leadSuit) {
                var hand = stato.hands[player];
                for (var i = 0; i < hand.length; i++) {
                    if (hand[i].suit === leadSuit) return t('regola-seme');
                }
                if (isFirstTrick && card.pts > 0) return t('regola-prima-presa');
            }
        }
        return t('mossa-non-valida');
    }

    var HeartsCore = {
        SUIT_HEARTS: SUIT_HEARTS,
        SUIT_DIAMONDS: SUIT_DIAMONDS,
        SUIT_CLUBS: SUIT_CLUBS,
        SUIT_SPADES: SUIT_SPADES,
        SUIT_DISPLAY_ORDER: SUIT_DISPLAY_ORDER,
        SUIT_SYMBOLS: SUIT_SYMBOLS,
        RANK_JACK: RANK_JACK,
        RANK_QUEEN: RANK_QUEEN,
        RANK_KING: RANK_KING,
        RANK_ACE: RANK_ACE,
        RANK_NAMES: RANK_NAMES,
        CARD_W: CARD_W,
        CARD_H: CARD_H,
        PASS_DIRS: PASS_DIRS,

        isQueenOfSpades: isQueenOfSpades,
        isTwoOfClubs: isTwoOfClubs,
        cardPenalty: cardPenalty,
        cardSpritePos: cardSpritePos,
        cardBackSpritePos: cardBackSpritePos,
        cardLabel: cardLabel,
        creaMazzo: creaMazzo,
        mescola: mescola,
        ordinaMano: ordinaMano,

        direzionePassaggio: direzionePassaggio,
        destinatarioPassaggio: destinatarioPassaggio,
        mittentePassaggio: mittentePassaggio,
        creaStatoPartita: creaStatoPartita,
        iniziaNuovaMano: iniziaNuovaMano,
        applicaPassaggio: applicaPassaggio,
        mosseLegali: mosseLegali,
        eMossaLegale: eMossaLegale,
        vincitorePresa: vincitorePresa,
        puntiPresa: puntiPresa,
        giocaCarta: giocaCarta,
        classificaPartita: classificaPartita,
        motivoIllegale: motivoIllegale,
        t: t,
        TRANSLATIONS: TRANSLATIONS
    };

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = HeartsCore;
    } else {
        root.HeartsCore = HeartsCore;
    }
})(typeof window !== 'undefined' ? window : global);
