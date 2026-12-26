// hearts-ai.js
// Hearts — Intelligenza Artificiale di livello massimo
// Combina:
//  1) Ottimizzazione passaggio 3 carte su tutte le 286 combinazioni possibili (valutazione mano residua + vuoti + protezione Q♠/Cuori + Shoot the Moon)
//  2) Memoria esatta delle carte uscite, dei vuoti avversari e delle carte passate
//  3) Difesa e attacco Shoot the Moon (Cappotto)
//  4) Ricerca Monte Carlo con determinizzazione vincolata (PIMC) e rollout tattici fino a fine mano
// Funziona sia in browser (window.HeartsAI) sia in Node.js (module.exports) per i benchmark.

(function (root) {
    'use strict';

    var Core = (typeof module !== 'undefined' && module.exports)
        ? require('./hearts-core.js')
        : root.HeartsCore;

    var SUIT_HEARTS   = Core.SUIT_HEARTS;
    var SUIT_DIAMONDS = Core.SUIT_DIAMONDS;
    var SUIT_CLUBS    = Core.SUIT_CLUBS;
    var SUIT_SPADES   = Core.SUIT_SPADES;
    var RANK_QUEEN    = Core.RANK_QUEEN;
    var RANK_KING     = Core.RANK_KING;
    var RANK_ACE      = Core.RANK_ACE;

    // ─── 1. PASSAGGIO DELLE 3 CARTE ─────────────────────────────────────────

    // Valuta la "salute" di una mano residua di 10 carte (più alto = migliore per evitare punti)
    function valutaManoDifensiva(cards10, dir) {
        var bySuit = [[], [], [], []];
        for (var i = 0; i < cards10.length; i++) {
            bySuit[cards10[i].suit].push(cards10[i].rank);
        }
        for (var s = 0; s < 4; s++) {
            bySuit[s].sort(function (a, b) { return a - b; });
        }

        var score = 0;

        // --- PICCHE (Q♠, K♠, A♠ e guardie) ---
        var spades = bySuit[SUIT_SPADES];
        var lowSpades = 0;
        var hasQS = false, hasKS = false, hasAS = false;
        for (var j = 0; j < spades.length; j++) {
            var r = spades[j];
            if (r < RANK_QUEEN) lowSpades++;
            else if (r === RANK_QUEEN) hasQS = true;
            else if (r === RANK_KING)  hasKS = true;
            else if (r === RANK_ACE)   hasAS = true;
        }

        if (hasQS) {
            if (lowSpades === 0)      score -= 34;
            else if (lowSpades === 1) score -= 24;
            else if (lowSpades === 2) score -= 13;
            else if (lowSpades === 3) score -= 3;
            else                      score += 2; // 4+ guardie: Q♠ sicura e usabile
        }
        if (hasAS) {
            if (lowSpades === 0)      score -= 22;
            else if (lowSpades === 1) score -= 15;
            else if (lowSpades === 2) score -= 8;
            else if (lowSpades === 3) score -= 2;
        }
        if (hasKS) {
            if (lowSpades === 0)      score -= 19;
            else if (lowSpades === 1) score -= 13;
            else if (lowSpades === 2) score -= 6;
            else if (lowSpades === 3) score -= 1.5;
        }
        // Vuoto a Picche senza onori pericolosi: immune!
        if (spades.length === 0) {
            score += 9;
        } else if (!hasQS && !hasKS && !hasAS && lowSpades >= 2) {
            // Picche basse per stanare la Q♠
            score += Math.min(lowSpades, 4) * 1.2;
        }

        // --- CUORI ---
        var hearts = bySuit[SUIT_HEARTS];
        if (hearts.length === 0) {
            score += 7;
        } else {
            var lowHearts = 0; // <= 7
            for (var h = 0; h < hearts.length; h++) {
                var hr = hearts[h];
                if (hr <= 6) {
                    lowHearts++;
                    score += 1.5; // cuori bassi sono ottime carte di sicurezza
                } else if (hr <= 8) {
                    lowHearts += 0.5;
                } else {
                    // Cuori alti (9..A): pericolosi se non coperti da abbastanza cuori bassi
                    var danger = (hr - 8) * 2.4; // 9->2.4, 10->4.8, J->7.2, Q->9.6, K->12, A->14.4
                    var guardFactor = Math.max(0.25, 1.0 - lowHearts * 0.22);
                    score -= danger * guardFactor;
                }
            }
        }

        // --- SEMI MINORI (Fiori e Quadri): creare vuoti o singoli è fortissimo ---
        var minorSuits = [SUIT_CLUBS, SUIT_DIAMONDS];
        for (var m = 0; m < 2; m++) {
            var ms = minorSuits[m];
            var arr = bySuit[ms];
            var len = arr.length;
            var has2C = (ms === SUIT_CLUBS && len > 0 && arr[0] === 2);

            if (len === 0) {
                // Vuoto completo!
                score += (dir === 'left' ? 14.5 : 13.0);
            } else if (len === 1) {
                if (has2C) {
                    // Singolo 2♣: si gioca subito alla presa 1 -> vuoto immediato alla presa 2!
                    score += 12.0;
                } else if (arr[0] <= 7) {
                    score += 7.0;
                } else {
                    // Singolo alto: rischia di prendere alla prima uscita, ma poi sei vuoto
                    score += 3.5 - (arr[0] - 9) * 0.6;
                }
            } else if (len === 2) {
                score += 2.0;
            }

            // Penalità carte alte nei semi minori (rischiano di far prendere prese tardive con punti)
            var lowMinors = 0;
            for (var c = 0; c < len; c++) {
                var cr = arr[c];
                if (cr <= 7) {
                    lowMinors++;
                } else if (cr >= 10) {
                    var pen = (cr - 9) * 1.9; // 10->1.9, J->3.8, Q->5.7, K->7.6, A->9.5
                    // Se hai il 2♣ e poche carte, la prima presa di fiori è gratis (niente punti!)
                    if (ms === SUIT_CLUBS && len <= 2 && cr >= 12) pen *= 0.65;
                    var guard = Math.max(0.35, 1.0 - lowMinors * 0.2);
                    score -= pen * guard;
                }
            }
        }

        return score;
    }

    // Verifica se la mano è una candidata seria per tentare il Cappotto (Shoot the Moon)
    function eCandidataCappotto(hand) {
        var highCount = 0;     // Q, K, A
        var aces = 0;
        var highHearts = 0;    // 10..A di cuori
        var heartsCount = 0;
        var hasQS = false, hasKS = false, hasAS = false;

        for (var i = 0; i < hand.length; i++) {
            var c = hand[i];
            if (c.rank >= 12) highCount++;
            if (c.rank === RANK_ACE) aces++;
            if (c.suit === SUIT_HEARTS) {
                heartsCount++;
                if (c.rank >= 10) highHearts++;
            }
            if (c.suit === SUIT_SPADES) {
                if (c.rank === RANK_QUEEN) hasQS = true;
                if (c.rank === RANK_KING)  hasKS = true;
                if (c.rank === RANK_ACE)   hasAS = true;
            }
        }

        // Serve una mano davvero dominante: almeno 6 figure alte (Q/K/A), >= 3 cuori alti, e controllo a picche o 5+ cuori
        return (highCount >= 6 && aces >= 2 && highHearts >= 3 && (heartsCount >= 5 || (hasAS && hasKS) || (hasAS && hasQS)));
    }

    function scegliCarteDaPassare(hand, dir) {
        if (dir === 'none' || hand.length <= 3) return [];

        // Caso speciale: mano da Cappotto -> tieni le carte alte, passa le 3 perdenti più basse
        if (eCandidataCappotto(hand)) {
            var sorted = hand.slice().sort(function (a, b) {
                // Non passare la Q♠ né i Cuori alti; passa prima carte basse di semi corti
                var pa = (a.suit === SUIT_SPADES && a.rank === RANK_QUEEN) ? 100 : a.rank + (a.suit === SUIT_HEARTS ? 2 : 0);
                var pb = (b.suit === SUIT_SPADES && b.rank === RANK_QUEEN) ? 100 : b.rank + (b.suit === SUIT_HEARTS ? 2 : 0);
                return pa - pb;
            });
            return [sorted[0], sorted[1], sorted[2]];
        }

        // Valuta tutte le C(13, 3) = 286 combinazioni di 3 carte da passare
        var n = hand.length;
        var bestScore = -1e9;
        var bestIdx = [0, 1, 2];

        for (var i = 0; i < n - 2; i++) {
            for (var j = i + 1; j < n - 1; j++) {
                for (var k = j + 1; k < n; k++) {
                    var rem = [];
                    for (var x = 0; x < n; x++) {
                        if (x !== i && x !== j && x !== k) rem.push(hand[x]);
                    }
                    var sc = valutaManoDifensiva(rem, dir);

                    // Piccolo aggiustamento: a parità di mano residua, preferisci passare carte più alte
                    var passRankSum = hand[i].rank + hand[j].rank + hand[k].rank;
                    sc += passRankSum * 0.03;

                    // Se passi a destra, evita di regalare 3 carte basse dello stesso seme che aiutano l'avversario
                    if (dir === 'right' && hand[i].suit === hand[j].suit && hand[j].suit === hand[k].suit && passRankSum < 21) {
                        sc -= 1.5;
                    }

                    if (sc > bestScore) {
                        bestScore = sc;
                        bestIdx = [i, j, k];
                    }
                }
            }
        }

        return [hand[bestIdx[0]], hand[bestIdx[1]], hand[bestIdx[2]]];
    }

    // ─── 2. ANALISI STATO E CAPPOTTO (MOON) ─────────────────────────────────

    // Restituisce l'indice del giocatore che sta minacciando il cappotto (-1 se nessuno)
    function rilevaMinacciaCappotto(handPoints, qsPlayed) {
        var scorers = 0;
        var leader = -1;
        for (var p = 0; p < 4; p++) {
            if (handPoints[p] > 0) {
                scorers++;
                leader = p;
            }
        }
        if (scorers !== 1) return -1;
        // Se uno solo ha preso punti ed è già a >= 10 (o >= 15 se Q♠ è uscita, o >= 6 cuori)
        var pts = handPoints[leader];
        if (pts >= 14) return leader;
        if (pts >= 6 && !qsPlayed) return leader; // ha già almeno 6 cuori e Q♠ è ancora in giro
        if (pts >= 10) return leader;
        return -1;
    }

    // Verifica se `player` ha ancora senso tentare il Cappotto in corso di mano
    function staTentandoCappotto(hand, handPoints, player, trickNumber) {
        // Può fare cappotto solo se nessun altro ha ancora preso punti
        for (var p = 0; p < 4; p++) {
            if (p !== player && handPoints[p] > 0) return false;
        }
        if (handPoints[player] < 13 && trickNumber > 5) return false;
        if (handPoints[player] === 0 && trickNumber > 2) return false;

        // Conta quante carte molto alte ha ancora in mano
        var high = 0;
        for (var i = 0; i < hand.length; i++) {
            if (hand[i].rank >= 12) high++;
        }
        return (handPoints[player] >= 16 && high >= Math.ceil(hand.length * 0.45)) ||
               (handPoints[player] >= 13 && high >= Math.ceil(hand.length * 0.65));
    }

    // ─── 3. POLITICA EURISTICA VELOCE (USATA NEI ROLLOUT E COME TIE-BREAKER) ─

    function mossaEuristica(sim, player) {
        var legali = Core.mosseLegali(sim, player);
        if (legali.length === 1) return legali[0];

        var trick = sim.currentTrick;
        var isFirstTrick = (sim.trickNumber === 0);
        var qsOut = sim.qsPlayed;
        var moonThreat = rilevaMinacciaCappotto(sim.handPoints, qsOut);
        var moonDefense = (moonThreat >= 0 && moonThreat !== player);
        var tryingMoon = (!moonDefense) && staTentandoCappotto(sim.hands[player], sim.handPoints, player, sim.trickNumber);

        // --- A) PRIMO DI MANO (LEAD) ---
        if (trick.length === 0) {
            return scegliLeadEuristico(sim, player, legali, moonDefense, moonThreat, tryingMoon);
        }

        var leadSuit = trick[0].card.suit;
        var canFollow = (legali[0].suit === leadSuit);

        // Calcola chi sta vincendo la presa al momento e quanti punti ci sono sul tavolo
        var winRank = trick[0].card.rank;
        var winPlayer = trick[0].player;
        var trickPts = 0;
        var hasHighSpadeOnTable = false;
        for (var i = 0; i < trick.length; i++) {
            var tc = trick[i].card;
            trickPts += tc.pts;
            if (tc.suit === leadSuit && tc.rank > winRank) {
                winRank = tc.rank;
                winPlayer = trick[i].player;
            }
            if (leadSuit === SUIT_SPADES && tc.suit === SUIT_SPADES && tc.rank >= RANK_KING) {
                hasHighSpadeOnTable = true;
            }
        }

        var isLast = (trick.length === 3);

        // --- B) RISPOSTA AL SEME ---
        if (canFollow) {
            // Ordina le carte legali per rank crescente
            legali.sort(function (a, b) { return a.rank - b.rank; });

            // MODALITÀ CAPPOTTO (ATTACCO)
            if (tryingMoon) {
                // Cerca di vincere con la carta più alta se ci sono punti o se vuole tenere il controllo
                if (legali[legali.length - 1].rank > winRank) {
                    return legali[legali.length - 1];
                }
                return legali[0];
            }

            // MODALITÀ DIFESA DAL CAPPOTTO
            if (moonDefense) {
                // Se il minacciatore sta vincendo (o può ancora giocare) e ci sono punti (o è cuori):
                // PRENDI LA PRESA per fermargli il cappotto!
                var hasHeartInTrick = (trickPts > 0 || leadSuit === SUIT_HEARTS);
                if (hasHeartInTrick && (winPlayer === moonThreat || !isLast)) {
                    // Trova la carta più bassa che batte winRank (ma evita Q♠ se possibile)
                    for (var md = 0; md < legali.length; md++) {
                        if (legali[md].rank > winRank && !Core.isQueenOfSpades(legali[md])) {
                            return legali[md];
                        }
                    }
                }
            }

            // CASO SPECIALE PICCHE: se K♠ o A♠ è già sul tavolo e hai la Q♠, SCARICALA SUBITO!
            if (leadSuit === SUIT_SPADES && hasHighSpadeOnTable) {
                for (var sq = 0; sq < legali.length; sq++) {
                    if (Core.isQueenOfSpades(legali[sq])) return legali[sq];
                }
            }

            // Prima presa (Fiori, 0 punti garantiti): gioca la carta più alta per liberartene!
            if (isFirstTrick) {
                return legali[legali.length - 1];
            }

            // Trova la carta più alta sotto winRank (duck)
            var bestDuck = null;
            for (var d = legali.length - 1; d >= 0; d--) {
                if (legali[d].rank < winRank) {
                    bestDuck = legali[d];
                    break;
                }
            }

            // Ultimo di mano (4° posto)
            if (isLast) {
                if (trickPts === 0) {
                    // Presa pulita! Scarica la carta più alta, MA MAI la Q♠!
                    for (var l = legali.length - 1; l >= 0; l--) {
                        if (!Core.isQueenOfSpades(legali[l])) return legali[l];
                    }
                    return legali[0]; // solo Q♠
                } else {
                    // Ci sono punti! Cerca di stare sotto
                    if (bestDuck) return bestDuck;
                    // Costretto a prendere: libera la carta più alta (evitando Q♠ se hai K♠/A♠)
                    for (var l2 = legali.length - 1; l2 >= 0; l2--) {
                        if (!Core.isQueenOfSpades(legali[l2])) return legali[l2];
                    }
                    return legali[legali.length - 1];
                }
            }

            // 2° o 3° posto:
            // Se c'è rischio (punti sul tavolo, o picche con Q♠ ancora fuori, o qualcuno dietro è vuoto nel seme)
            var dangerBehind = (trickPts > 0) || (leadSuit === SUIT_HEARTS) || (leadSuit === SUIT_SPADES && !qsOut);
            if (!dangerBehind) {
                // Controlla se uno dei giocatori che devono ancora giocare è noto vuoto in questo seme
                for (var step = 1; step <= (3 - trick.length); step++) {
                    var nextP = (player + step) % 4;
                    if (sim.voids[nextP][leadSuit]) {
                        dangerBehind = true;
                        break;
                    }
                }
            }

            if (bestDuck) {
                // Stai sotto con la carta più alta sicura (a picche evita di stare sotto solo se non serve, ma ducking è quasi sempre buono)
                return bestDuck;
            }

            // Costretto a superare winRank in 2°/3° posto:
            // Gioca la carta più bassa che supera (sperando che qualcuno dietro superi), evitando Q♠ se hai alternative
            for (var ov = 0; ov < legali.length; ov++) {
                if (!Core.isQueenOfSpades(legali[ov])) return legali[ov];
            }
            return legali[0];
        }

        // --- C) FUORI SEME (SCARTO / SLOUGH) ---
        return scegliScartoEuristico(sim, player, legali, winPlayer, moonDefense, moonThreat, tryingMoon);
    }

    function scegliLeadEuristico(sim, player, legali, moonDefense, moonThreat, tryingMoon) {
        var hand = sim.hands[player];
        var suitCounts = [0, 0, 0, 0];
        var hasQS = false, hasKS = false, hasAS = false;
        for (var i = 0; i < hand.length; i++) {
            suitCounts[hand[i].suit]++;
            if (hand[i].suit === SUIT_SPADES) {
                if (hand[i].rank === RANK_QUEEN) hasQS = true;
                if (hand[i].rank === RANK_KING)  hasKS = true;
                if (hand[i].rank === RANK_ACE)   hasAS = true;
            }
        }

        if (tryingMoon) {
            // In attacco cappotto: gioca la carta più alta di un seme lungo o l'Asso
            var bestM = legali[0];
            for (var m = 1; m < legali.length; m++) {
                if (legali[m].rank > bestM.rank) bestM = legali[m];
            }
            return bestM;
        }

        var bestCard = legali[0];
        var bestScore = -1e9;

        for (var j = 0; j < legali.length; j++) {
            var c = legali[j];
            var sc = 0;

            // 1. Stanare la Q♠: se Q♠ non è ancora uscita e NON hai Q/K/A♠, uscire con picche <= J♠ è eccellente!
            if (c.suit === SUIT_SPADES && !sim.qsPlayed && !hasQS && !hasKS && !hasAS && c.rank < RANK_QUEEN) {
                sc += 18 + c.rank * 0.5; // meglio J♠ o 10♠ per forzare Q/K/A
            } else if (c.suit === SUIT_SPADES && !sim.qsPlayed && c.rank >= RANK_QUEEN) {
                sc -= 25; // mai uscire con Q/K/A♠ se Q♠ è in giro
            }

            // 2. Preferisci carte basse per non vincere la presa
            sc -= c.rank * 1.4;

            // 3. Se qualche avversario è noto vuoto in questo seme, attenzione a uscire lì se Q♠ o cuori sono in giro
            var oppVoids = 0;
            for (var p = 0; p < 4; p++) {
                if (p !== player && sim.voids[p][c.suit]) oppVoids++;
            }
            if (oppVoids > 0 && c.suit !== SUIT_HEARTS) {
                sc -= oppVoids * (sim.qsPlayed ? 2.5 : 5.0);
            }

            // 4. Uscire con cuori bassissimi (2♥..5♥) è spesso sicuro per far mangiare cuori alti agli altri
            if (c.suit === SUIT_HEARTS) {
                if (c.rank <= 5) sc += 5;
                else sc -= 4;
            }

            // 5. Difesa cappotto: se moonThreat è vuoto in un seme, NON uscire basso in quel seme se prende lo stesso;
            // meglio uscire con un cuore alto/medio o una carta che ci faccia prendere un cuore!
            if (moonDefense) {
                if (c.suit === SUIT_HEARTS && c.rank >= 9) sc += 12;
                if (sim.voids[moonThreat][c.suit]) sc -= 6;
            }

            // 6. Leggero bonus a svuotare un seme corto sicuro (es. singolo basso)
            if (suitCounts[c.suit] === 1 && c.rank <= 6 && c.suit !== SUIT_HEARTS) {
                sc += 3.0;
            }

            if (sc > bestScore) {
                bestScore = sc;
                bestCard = c;
            }
        }

        return bestCard;
    }

    function scegliScartoEuristico(sim, player, legali, winPlayer, moonDefense, moonThreat, tryingMoon) {
        if (tryingMoon) {
            // In attacco cappotto, scarta la carta più bassa non-punti
            var bestM = legali[0];
            for (var m = 1; m < legali.length; m++) {
                var a = legali[m], b = bestM;
                var sa = a.rank + (a.pts > 0 ? 50 : 0);
                var sb = b.rank + (b.pts > 0 ? 50 : 0);
                if (sa < sb) bestM = a;
            }
            return bestM;
        }

        var suitCounts = [0, 0, 0, 0];
        var hand = sim.hands[player];
        for (var i = 0; i < hand.length; i++) suitCounts[hand[i].suit]++;

        var bestCard = legali[0];
        var bestScore = -1e9;

        for (var j = 0; j < legali.length; j++) {
            var c = legali[j];
            var sc = 0;

            // Difesa dal cappotto: NON regalare punti al minacciatore!
            if (moonDefense && winPlayer === moonThreat) {
                if (Core.isQueenOfSpades(c)) sc -= 100;
                else if (c.suit === SUIT_HEARTS) sc -= 50 + c.rank;
                else sc += c.rank * 1.5; // scarta carte non-punti alte
            } else {
                // Scarto normale: libera i pericoli maggiori!
                if (Core.isQueenOfSpades(c)) {
                    sc += 200; // Priorità assoluta: scarica la Q♠!
                } else if (c.suit === SUIT_SPADES && !sim.qsPlayed && c.rank >= RANK_KING) {
                    sc += 110 + c.rank; // Scarica A♠ e K♠ se la Q♠ è ancora fuori!
                } else if (c.suit === SUIT_HEARTS) {
                    sc += 60 + c.rank * 3.0; // Scarica i cuori più alti
                } else {
                    // Semi minori: scarica carte alte, soprattutto da semi corti per creare vuoti
                    sc += c.rank * 2.0 + (suitCounts[c.suit] <= 2 ? 8 : 0);
                }
            }

            if (sc > bestScore) {
                bestScore = sc;
                bestCard = c;
            }
        }

        return bestCard;
    }

    // ─── 4. DETERMINIZZAZIONE VINCOLATA + MONTE CARLO (PIMC) ────────────────

    // Pruna le carte strategicamente equivalenti (es. 7♣ e 8♣ se nessuna carta intermedia è ancora in gioco)
    function filtraCandidatiEquivalenti(legali, playedSet) {
        if (legali.length <= 1) return legali;

        // Raggruppa per seme e ordina crescente
        var bySuit = [[], [], [], []];
        for (var i = 0; i < legali.length; i++) {
            bySuit[legali[i].suit].push(legali[i]);
        }

        var result = [];
        for (var s = 0; s < 4; s++) {
            var arr = bySuit[s];
            if (arr.length === 0) continue;
            arr.sort(function (a, b) { return a.rank - b.rank; });
            result.push(arr[0]);
            for (var k = 1; k < arr.length; k++) {
                var prev = arr[k - 1];
                var curr = arr[k];
                // Q♠ è sempre distinta (vale 13 punti!)
                if (Core.isQueenOfSpades(curr) || Core.isQueenOfSpades(prev)) {
                    result.push(curr);
                    continue;
                }
                // Verifica se esiste almeno una carta non ancora giocata (in mano ad altri) tra prev.rank e curr.rank
                var gapUnseen = false;
                for (var r = prev.rank + 1; r < curr.rank; r++) {
                    var cid = s * 13 + (r - 2);
                    if (!playedSet[cid]) {
                        gapUnseen = true;
                        break;
                    }
                }
                if (gapUnseen) result.push(curr);
            }
        }
        return result;
    }

    // Costruisce una distribuzione casuale delle carte ignote tra gli altri 3 giocatori
    // rispettando: dimensioni esatte delle mani, vuoti noti, e carte passate dal bot al destinatario.
    function generaDeterminizzazione(stato, player, unseenCards, knownForOpp) {
        var oppIds = [];
        var needed = {};
        var hands = [[], [], [], []];
        hands[player] = stato.hands[player].slice();

        // Calcola quante carte ha ogni avversario in questo momento
        for (var p = 0; p < 4; p++) {
            if (p === player) continue;
            oppIds.push(p);
            hands[p] = knownForOpp[p].slice();
            needed[p] = stato.hands[p].length - hands[p].length;
        }

        // Mescola le carte ignote rimanenti
        var pool = unseenCards.slice();
        for (var i = pool.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
        }

        // Ordina il pool mettendo prima le carte più vincolate (con più avversari vuoti in quel seme)
        pool.sort(function (a, b) {
            var va = (stato.voids[oppIds[0]][a.suit] ? 1 : 0) + (stato.voids[oppIds[1]][a.suit] ? 1 : 0) + (stato.voids[oppIds[2]][a.suit] ? 1 : 0);
            var vb = (stato.voids[oppIds[0]][b.suit] ? 1 : 0) + (stato.voids[oppIds[1]][b.suit] ? 1 : 0) + (stato.voids[oppIds[2]][b.suit] ? 1 : 0);
            return vb - va;
        });

        // Assegnazione greedy rispettando i vuoti
        var leftovers = [];
        for (var k = 0; k < pool.length; k++) {
            var card = pool[k];
            var candidates = [];
            for (var o = 0; o < 3; o++) {
                var op = oppIds[o];
                if (needed[op] > 0 && !stato.voids[op][card.suit]) {
                    candidates.push(op);
                }
            }
            if (candidates.length > 0) {
                // Scegli casualmente pesato per needed[op]
                var totalNeed = 0;
                for (var c = 0; c < candidates.length; c++) totalNeed += needed[candidates[c]];
                var rPick = Math.random() * totalNeed;
                var chosen = candidates[candidates.length - 1];
                for (var c2 = 0; c2 < candidates.length; c2++) {
                    rPick -= needed[candidates[c2]];
                    if (rPick <= 0) { chosen = candidates[c2]; break; }
                }
                hands[chosen].push(card);
                needed[chosen]--;
            } else {
                leftovers.push(card);
            }
        }

        // Ripara eventuali leftovers tramite scambio con un altro avversario
        for (var lf = 0; lf < leftovers.length; lf++) {
            var lcard = leftovers[lf];
            var target = -1;
            for (var o2 = 0; o2 < 3; o2++) {
                if (needed[oppIds[o2]] > 0) { target = oppIds[o2]; break; }
            }
            if (target < 0) break;

            var swapped = false;
            for (var o3 = 0; o3 < 3 && !swapped; o3++) {
                var donor = oppIds[o3];
                if (donor === target || stato.voids[donor][lcard.suit]) continue;
                for (var hi = knownForOpp[donor].length; hi < hands[donor].length; hi++) {
                    var dcard = hands[donor][hi];
                    if (!stato.voids[target][dcard.suit]) {
                        hands[donor][hi] = lcard;
                        hands[target].push(dcard);
                        needed[target]--;
                        swapped = true;
                        break;
                    }
                }
            }
            if (!swapped) {
                hands[target].push(lcard);
                needed[target]--;
            }
        }

        return hands;
    }

    // Simula la mano da `sim` dopo aver giocato `firstCard` per `player`, fino alla 13ª presa
    function simulaRollout(sim, player, firstCard) {
        applicaMossaSim(sim, player, firstCard);

        while (sim.trickNumber < 13) {
            var cur = sim.currentPlayer;
            var mv = mossaEuristica(sim, cur);
            applicaMossaSim(sim, cur, mv);
        }

        // Calcola punti finali con regola Shoot the Moon
        var pts = sim.handPoints;
        var shooter = -1;
        for (var p = 0; p < 4; p++) {
            if (pts[p] === 26) { shooter = p; break; }
        }
        if (shooter >= 0) {
            return [
                shooter === 0 ? 0 : 26,
                shooter === 1 ? 0 : 26,
                shooter === 2 ? 0 : 26,
                shooter === 3 ? 0 : 26
            ];
        }
        return pts;
    }

    function applicaMossaSim(sim, player, card) {
        var hand = sim.hands[player];
        for (var i = 0; i < hand.length; i++) {
            if (hand[i].id === card.id) {
                hand.splice(i, 1);
                break;
            }
        }
        if (sim.currentTrick.length > 0 && card.suit !== sim.currentTrick[0].card.suit) {
            sim.voids[player][sim.currentTrick[0].card.suit] = true;
        }
        if (card.suit === SUIT_HEARTS) sim.heartsBroken = true;
        if (Core.isQueenOfSpades(card)) sim.qsPlayed = true;

        sim.currentTrick.push({ player: player, card: card });

        if (sim.currentTrick.length < 4) {
            sim.currentPlayer = (player + 1) % 4;
            return;
        }

        var winner = Core.vincitorePresa(sim.currentTrick);
        var pts = Core.puntiPresa(sim.currentTrick);
        sim.handPoints[winner] += pts;
        sim.trickNumber += 1;
        sim.currentTrick = [];
        sim.currentPlayer = winner;
    }

    // Funzione principale di scelta mossa AI
    function scegliCarta(stato, player, opts) {
        var legali = Core.mosseLegali(stato, player);
        if (legali.length === 0) return null;
        if (legali.length === 1) return legali[0];

        // Costruisci set carte già viste (giocate + in presa corrente + in mano al bot)
        var seen = {};
        var qsPlayed = false;
        for (var i = 0; i < stato.playedCards.length; i++) {
            var pc = stato.playedCards[i];
            seen[pc.id] = true;
            if (Core.isQueenOfSpades(pc)) qsPlayed = true;
        }
        for (var j = 0; j < stato.hands[player].length; j++) {
            seen[stato.hands[player][j].id] = true;
        }

        // Filtra candidati equivalenti
        var candidates = filtraCandidatiEquivalenti(legali, seen);
        if (candidates.length === 1) return candidates[0];

        // Se richiesto modo puramente euristico (per test di confronto A/B)
        if (opts && opts.heuristicOnly) {
            var simH = {
                hands: stato.hands,
                currentTrick: stato.currentTrick,
                trickNumber: stato.trickNumber,
                heartsBroken: stato.heartsBroken,
                handPoints: stato.handPoints,
                voids: stato.voids,
                qsPlayed: qsPlayed,
                currentPlayer: player
            };
            return mossaEuristica(simH, player);
        }

        // Raccogli carte certe in mano al destinatario del passaggio di `player`
        var knownForOpp = [[], [], [], []];
        var knownIds = {};
        if (stato.passDir !== 'none' && stato.passedCards && stato.passedCards[player]) {
            var dest = Core.destinatarioPassaggio(player, stato.passDir);
            var passed = stato.passedCards[player];
            for (var k = 0; k < passed.length; k++) {
                if (!seen[passed[k].id]) {
                    knownForOpp[dest].push(passed[k]);
                    knownIds[passed[k].id] = true;
                }
            }
        }

        // Costruisci pool di carte ignote (tra le 52 carte, quelle non viste e non già assegnate in knownForOpp)
        var unseenCards = [];
        for (var s = 0; s < 4; s++) {
            for (var r = 2; r <= 14; r++) {
                var cid = s * 13 + (r - 2);
                if (!seen[cid] && !knownIds[cid]) {
                    unseenCards.push({
                        id: cid,
                        suit: s,
                        rank: r,
                        pts: (s === SUIT_HEARTS) ? 1 : ((s === SUIT_SPADES && r === RANK_QUEEN) ? 13 : 0)
                    });
                }
            }
        }

        // Numero di determinizzazioni adattivo (più alto nel finale dove è quasi esatto)
        var remCards = stato.hands[player].length;
        var numWorlds = (opts && opts.worlds) ? opts.worlds
                      : (remCards <= 4 ? 48 : (remCards <= 8 ? 36 : 28));

        // Identifica l'avversario più pericoloso in classifica (punteggio totale più basso)
        var bestOpp = -1;
        var bestOppScore = 1e9;
        for (var op = 0; op < 4; op++) {
            if (op !== player && stato.matchScores[op] < bestOppScore) {
                bestOppScore = stato.matchScores[op];
                bestOpp = op;
            }
        }

        // Genera i mondi una volta sola e valuta ogni candidato sugli STESSI mondi (riduce la varianza!)
        var worlds = [];
        for (var w = 0; w < numWorlds; w++) {
            worlds.push(generaDeterminizzazione(stato, player, unseenCards, knownForOpp));
        }

        // Calcola anche la scelta euristica come piccolo tie-breaker
        var simBase = {
            hands: stato.hands,
            currentTrick: stato.currentTrick,
            trickNumber: stato.trickNumber,
            heartsBroken: stato.heartsBroken,
            handPoints: stato.handPoints,
            voids: stato.voids,
            qsPlayed: qsPlayed,
            currentPlayer: player
        };
        var heurChoice = mossaEuristica(simBase, player);

        var bestMove = candidates[0];
        var bestAvgCost = 1e9;
        var target = stato.targetScore || 100;

        for (var c = 0; c < candidates.length; c++) {
            var cand = candidates[c];
            var totalCost = 0;

            for (var wi = 0; wi < numWorlds; wi++) {
                var wHands = worlds[wi];
                var sim = {
                    hands: [
                        wHands[0].slice(),
                        wHands[1].slice(),
                        wHands[2].slice(),
                        wHands[3].slice()
                    ],
                    currentTrick: stato.currentTrick.slice(),
                    trickNumber: stato.trickNumber,
                    heartsBroken: stato.heartsBroken,
                    handPoints: stato.handPoints.slice(),
                    voids: [
                        stato.voids[0].slice(),
                        stato.voids[1].slice(),
                        stato.voids[2].slice(),
                        stato.voids[3].slice()
                    ],
                    qsPlayed: qsPlayed,
                    currentPlayer: player
                };

                var endPts = simulaRollout(sim, player, cand);
                var cost = endPts[player];

                // Leggera consapevolezza della classifica di partita:
                // - premia un po' far prendere punti al leader avversario
                if (bestOpp >= 0) {
                    cost -= endPts[bestOpp] * 0.05;
                }
                // - se questa mano chiude la partita, premia vincere o evita di perdere
                if (target > 0) {
                    var myNew = stato.matchScores[player] + endPts[player];
                    var maxNew = Math.max(
                        stato.matchScores[0] + endPts[0],
                        stato.matchScores[1] + endPts[1],
                        stato.matchScores[2] + endPts[2],
                        stato.matchScores[3] + endPts[3]
                    );
                    if (maxNew >= target) {
                        var minNew = Math.min(
                            stato.matchScores[0] + endPts[0],
                            stato.matchScores[1] + endPts[1],
                            stato.matchScores[2] + endPts[2],
                            stato.matchScores[3] + endPts[3]
                        );
                        if (myNew === minNew) cost -= 4.0;
                        else cost += 2.0;
                    }
                }

                totalCost += cost;
            }

            var avgCost = totalCost / numWorlds;
            // Piccolo tie-breaker a favore della mossa euristica
            if (heurChoice && cand.id === heurChoice.id) {
                avgCost -= 0.04;
            }

            if (avgCost < bestAvgCost) {
                bestAvgCost = avgCost;
                bestMove = cand;
            }
        }

        return bestMove;
    }

    var HeartsAI = {
        scegliCarteDaPassare: scegliCarteDaPassare,
        scegliCarta: scegliCarta,
        valutaManoDifensiva: valutaManoDifensiva,
        rilevaMinacciaCappotto: rilevaMinacciaCappotto
    };

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = HeartsAI;
    } else {
        root.HeartsAI = HeartsAI;
    }
})(typeof window !== 'undefined' ? window : global);
