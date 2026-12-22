/* ============================================================================
   BRISCOLA A 5 (CHIAMATA) - Motore AI Parametrico (zero DOM)
   Moduli:
     1. Profili AI (predisposti per personaggi con stili diversi in Fase 2)
     2. Valutatore d'Asta e Scelta Carta Chiamata
     3. Belief Tracker (deduzione del socio dalle giocate)
     4. Motore di Gioco per ruolo (Chiamante / Socio / Contro)
   Compatibile sia con browser (window.Briscola5AI) sia con Node.js.
   ============================================================================ */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory(require('./briscola5-core.js'));
    } else {
        root.Briscola5AI = factory(root.Briscola5Core);
    }
}(typeof self !== 'undefined' ? self : this, function (Core) {
    'use strict';

    // === 1. PROFILI AI (Fase 1: equilibrato; Fase 2: personaggi differenziati) ===
    const PROFILO_EQUILIBRATO = {
        id: 'equilibrato',
        nome: 'Equilibrato',
        aggressivitaAsta: 0,        // -8 .. +8 punti sul tetto stimato
        passoRilancio: 1,           // 1 .. 5 incremento massimo di rilancio
        preferenzaCartaChiamata: 0.25, // 0 = preferisce briscola alta mancante, 1 = preferisce bassa
        coperturaSocio: 0.45,       // 0 = carica subito il chiamante, 1 = resta coperto piu a lungo
        sospettosita: 1.0,          // 0.5 .. 2.0 velocita aggiornamento belief tracker
        propensioneTaglio: 0.55     // 0 .. 1 facilita con cui i Contro tagliano di briscola
    };

    // Preset pronti per la Fase 2 (personaggi AI)
    const PROFILI_AI = {
        equilibrato: PROFILO_EQUILIBRATO,
        aggressivo: {
            id: 'aggressivo',
            nome: 'Il Leone',
            aggressivitaAsta: 5,
            passoRilancio: 3,
            preferenzaCartaChiamata: 0.15,
            coperturaSocio: 0.25,
            sospettosita: 0.9,
            propensioneTaglio: 0.78
        },
        prudente: {
            id: 'prudente',
            nome: 'Il Prudente',
            aggressivitaAsta: -4,
            passoRilancio: 1,
            preferenzaCartaChiamata: 0.10,
            coperturaSocio: 0.35,
            sospettosita: 1.0,
            propensioneTaglio: 0.35
        },
        volpe: {
            id: 'volpe',
            nome: 'La Volpe',
            aggressivitaAsta: -1,
            passoRilancio: 1,
            preferenzaCartaChiamata: 0.65,
            coperturaSocio: 0.85,
            sospettosita: 1.45,
            propensioneTaglio: 0.55
        },
        cecchino: {
            id: 'cecchino',
            nome: 'Il Cecchino',
            aggressivitaAsta: 1,
            passoRilancio: 2,
            preferenzaCartaChiamata: 0.20,
            coperturaSocio: 0.50,
            sospettosita: 1.80,
            propensioneTaglio: 0.72
        }
    };

    function getProfilo(profilo) {
        if (!profilo) return PROFILO_EQUILIBRATO;
        if (typeof profilo === 'string') return PROFILI_AI[profilo] || PROFILO_EQUILIBRATO;
        return Object.assign({}, PROFILO_EQUILIBRATO, profilo);
    }

    // === 2. VALUTATORE D'ASTA E CHIAMATA ===

    function scegliMiglioreCartaChiamabile(mano, seme, prof) {
        const possedute = {};
        let haAsso = false, haTre = false, nBriscole = 0;
        for (let i = 0; i < mano.length; i++) {
            if (mano[i].suit === seme) {
                possedute[mano[i].number] = true;
                nBriscole++;
                if (mano[i].number === 1) haAsso = true;
                if (mano[i].number === 3) haTre = true;
            }
        }
        const mancanti = Core.ORDINE_FORZA.filter(function (n) { return !possedute[n]; });
        if (!mancanti.length) return null;

        // Se mancano Asso o 3, quasi sempre conviene chiamare la piu alta mancante
        if (!haAsso) return 1;
        if (!haTre) return 3;

        // Se abbiamo sia Asso che 3: con alta preferenzaCartaChiamata e molte briscole
        // si puo chiamare una carta bassa o figura per dare punti al socio o tenere controllo
        if (prof.preferenzaCartaChiamata >= 0.6 && nBriscole >= 4) {
            return mancanti[mancanti.length - 1]; // es. il 2 o la piu bassa mancante
        }
        return mancanti[0]; // la figura piu alta mancante (Re, Cavallo, Fante...)
    }

    // Valuta una mano per un singolo seme candidato a briscola
    function valutaSeme(mano, seme, prof) {
        const cartaChiamata = scegliMiglioreCartaChiamabile(mano, seme, prof);
        if (cartaChiamata === null) {
            return { seme: seme, carta: null, punteggioAtteso: 0 };
        }

        const briscole = [];
        const perSeme = { F: [], Q: [], C: [], P: [] };
        for (let i = 0; i < mano.length; i++) {
            const c = mano[i];
            perSeme[c.suit].push(c);
            if (c.suit === seme) briscole.push(c);
        }

        const nBr = briscole.length;
        // Se ho meno di 2 briscole in questo seme, e troppo rischioso chiamarlo
        if (nBr < 2) {
            return { seme: seme, carta: cartaChiamata, punteggioAtteso: 45 };
        }

        // Base: contributo medio del socio (che ha almeno la carta chiamata + 7 altre carte)
        let stima = 24;

        // Valore della carta chiamata (porta controllo e/o punti garantiti in squadra)
        const bonusChiamata = { 1: 16, 3: 13.5, 10: 8, 9: 6.5, 8: 5, 7: 3, 6: 3, 5: 3, 4: 3, 2: 3 };
        stima += bonusChiamata[cartaChiamata] || 3;

        // Valore delle proprie briscole
        const pesoBriscola = { 1: 15, 3: 12.5, 10: 7, 9: 5.5, 8: 4, 7: 3, 6: 2.7, 5: 2.4, 4: 2.1, 2: 1.8 };
        for (let i = 0; i < briscole.length; i++) {
            stima += pesoBriscola[briscole[i].number] || 1.8;
        }

        // Bonus lunghezza in briscola: 4+ briscole danno controllo dominante delle prese
        if (nBr === 2) stima -= 6;
        else if (nBr === 3) stima += 4;
        else if (nBr === 4) stima += 12;
        else if (nBr === 5) stima += 21;
        else if (nBr >= 6) stima += 30;

        // Valore carte fuori seme (carichi e tagli/vuoti)
        for (let sIdx = 0; sIdx < Core.SEMI.length; sIdx++) {
            const s = Core.SEMI[sIdx];
            if (s === seme) continue;
            const list = perSeme[s];
            if (list.length === 0) {
                // Vuoto: molto utile per tagliare se ho almeno 3 briscole
                if (nBr >= 3) stima += 3.5;
                continue;
            }
            if (list.length === 1 && nBr >= 3 && Core.puntiDi(list[0]) === 0) {
                stima += 1.5; // singolo liscio -> taglio rapido
            }
            const haAssoSeme = list.some(function (c) { return c.number === 1; });
            for (let k = 0; k < list.length; k++) {
                const n = list[k].number;
                if (n === 1) stima += (list.length <= 2 ? 7.5 : 6.0);
                else if (n === 3) stima += (haAssoSeme ? 6.5 : 4.0);
                else if (n === 10) stima += 1.5;
                else if (n === 9) stima += 0.8;
            }
        }

        // Applica aggressivita del profilo
        stima += prof.aggressivitaAsta;

        const tetto = Math.max(40, Math.min(108, Math.round(stima)));
        return {
            seme: seme,
            carta: cartaChiamata,
            punteggioAtteso: tetto,
            nBriscole: nBr
        };
    }

    function valutaManoPerAsta(mano, profilo) {
        const prof = getProfilo(profilo);
        let migliore = { seme: Core.SEMI[0], carta: null, punteggioAtteso: 0, nBriscole: 0 };
        for (let i = 0; i < Core.SEMI.length; i++) {
            const v = valutaSeme(mano, Core.SEMI[i], prof);
            if (v.punteggioAtteso > migliore.punteggioAtteso) {
                migliore = v;
            }
        }
        return migliore;
    }

    function scegliAzioneAstaAI(stato, g, profilo) {
        const prof = getProfilo(profilo);
        const val = valutaManoPerAsta(stato.mani[g], prof);
        const minVal = Core.offertaMinimaValida(stato.asta);

        if (val.punteggioAtteso < minVal) {
            return { tipo: 'PASSO' };
        }

        // Calcola rilancio: se siamo molto sotto al tetto e il profilo ha passoRilancio > 1, puo saltare
        const margine = val.punteggioAtteso - minVal;
        let incremento = 0;
        if (prof.passoRilancio > 1 && margine >= 4) {
            incremento = Math.min(prof.passoRilancio - 1, Math.floor(margine / 3));
        }
        const offerta = Math.min(Core.OFFERTA_MAX, minVal + incremento);
        return { tipo: 'OFFERTA', valore: offerta };
    }

    function scegliChiamataAI(stato, g, profilo) {
        const prof = getProfilo(profilo);
        const val = valutaManoPerAsta(stato.mani[g], prof);
        if (val.carta !== null) {
            return { seme: val.seme, number: val.carta };
        }
        // Fallback di sicurezza: cerca qualsiasi seme con almeno una carta chiamabile
        for (let i = 0; i < Core.SEMI.length; i++) {
            const s = Core.SEMI[i];
            const ch = Core.carteChiamabili(stato, g, s);
            if (ch.length) return { seme: s, number: ch[0] };
        }
        throw new Error('Nessuna carta chiamabile trovata');
    }

    // === 3. BELIEF TRACKER (DEDUZIONE DEL SOCIO) ===

    function creaBeliefs() {
        // beliefs[osservatore][candidato] = punteggio di sospetto (0 = neutro, >0 = sospetto socio, <0 = probabile contro)
        const b = [];
        for (let i = 0; i < Core.NUM_GIOCATORI; i++) {
            b.push([0, 0, 0, 0, 0]);
        }
        return b;
    }

    // Aggiorna i belief di tutti gli osservatori dopo che g ha giocato `carta` sul `tavoloPrima`
    function aggiornaBeliefs(beliefs, stato, g, carta, tavoloPrima, profili) {
        if (!beliefs || stato.socioScoperto) return;
        if (g === stato.chiamante) return;

        const semeBr = stato.semeBriscola;
        const pos = tavoloPrima.length;
        const ptsCarta = Core.puntiDi(carta);
        const isBriscola = carta.suit === semeBr;

        let deltaBase = 0;
        if (pos > 0) {
            const idxV = Core.idxVincente(tavoloPrima, semeBr);
            const vincPrima = tavoloPrima[idxV].g;
            const cartaVincPrima = tavoloPrima[idxV].carta;
            const ptsPrima = Core.puntiTavolo(tavoloPrima);
            const batteVinc = Core.batte(carta, cartaVincPrima, semeBr);

            if (vincPrima === stato.chiamante) {
                if (!batteVinc) {
                    // Non batte il chiamante: sta caricando?
                    if (ptsCarta >= 10) {
                        // Carico pesante sul chiamante: segnale fortissimo che sia socio!
                        deltaBase = (pos >= 3) ? 4.2 : 3.2;
                    } else if (ptsCarta >= 2) {
                        deltaBase = (pos >= 3) ? 1.5 : 1.0;
                    }
                } else {
                    // Batte il chiamante!
                    if (isBriscola && cartaVincPrima.suit !== semeBr) {
                        deltaBase = (ptsPrima >= 10) ? -3.8 : -2.6;
                    } else if (ptsPrima >= 10 || ptsCarta >= 10) {
                        deltaBase = -3.4;
                    } else {
                        deltaBase = -1.8;
                    }
                }
            } else {
                // La presa era in mano a un non-chiamante
                const chiamanteGiaGiocato = tavoloPrima.some(function (t) { return t.g === stato.chiamante; });
                if (batteVinc && ptsPrima >= 10) {
                    if (chiamanteGiaGiocato) {
                        // Chiamante ha gia perso la presa; chi la prende su un altro non-chiamante
                        // potrebbe essere il socio che recupera punti (leggero sospetto se usa briscola alta)
                        deltaBase = isBriscola ? 0.6 : 0.2;
                    } else {
                        // Chiamante deve ancora giocare
                        deltaBase = -0.3;
                    }
                }
            }
        }

        if (deltaBase === 0) return;

        for (let obs = 0; obs < Core.NUM_GIOCATORI; obs++) {
            if (obs === g || obs === stato.socio) continue;
            const prof = getProfilo(profili ? profili[obs] : null);
            beliefs[obs][g] += deltaBase * prof.sospettosita;
        }
    }

    // Restituisce la stima del socio dal punto di vista di `obs`: { socio, confidenza (0..1) }
    function stimaSocio(stato, beliefs, obs) {
        if (stato.socioScoperto) {
            return { socio: stato.socio, confidenza: 1.0 };
        }
        if (obs === stato.socio) {
            return { socio: obs, confidenza: 1.0 };
        }

        const scores = [];
        for (let g = 0; g < Core.NUM_GIOCATORI; g++) {
            if (g === stato.chiamante || g === obs) continue;
            scores.push({ g: g, s: beliefs ? beliefs[obs][g] : 0 });
        }
        scores.sort(function (a, b) { return b.s - a.s; });

        if (!scores.length || scores[0].s <= 0.3) {
            return { socio: -1, confidenza: 0 };
        }
        const margine = scores[0].s - (scores.length > 1 ? scores[1].s : 0);
        const conf = Math.max(0, Math.min(0.95, margine / 4.5));
        return { socio: scores[0].g, confidenza: conf };
    }

    // === 4. MOTORE DI GIOCO ===

    // Carte non ancora viste e non in mano a g
    function carteFuori(stato, g) {
        const fuori = [];
        const manoIds = {};
        for (let i = 0; i < stato.mani[g].length; i++) manoIds[stato.mani[g][i].id] = true;
        for (let s = 0; s < Core.SEMI.length; s++) {
            for (let n = 1; n <= 10; n++) {
                const id = n + '_' + Core.SEMI[s];
                if (stato.visteIds[id] || manoIds[id]) continue;
                fuori.push({ suit: Core.SEMI[s], number: n, id: id });
            }
        }
        return fuori;
    }

    // La carta e la piu forte rimasta (nessuna carta fuori puo batterla)?
    function isVincenteSicura(stato, g, carta, fuori) {
        const semeBr = stato.semeBriscola;
        const briscoleFuori = fuori.some(function (f) { return f.suit === semeBr; });
        if (carta.suit !== semeBr) {
            if (briscoleFuori) return false;
            return !fuori.some(function (f) { return f.suit === carta.suit && Core.FORZA[f.number] > Core.FORZA[carta.number]; });
        }
        return !fuori.some(function (f) { return f.suit === semeBr && Core.FORZA[f.number] > Core.FORZA[carta.number]; });
    }

    // Costo intrinseco di cedere una carta (basso = facile da buttare, alto = preziosa)
    function valoreCarta(carta, semeBr, nBriscoleInMano) {
        const pts = Core.puntiDi(carta);
        if (carta.suit !== semeBr) {
            return pts + Core.FORZA[carta.number] * 0.05;
        }
        // Briscola: vale i suoi punti + valore di controllo
        const bonusBr = (nBriscoleInMano <= 1) ? 7.5 : 5.5;
        return pts + bonusBr + Core.FORZA[carta.number] * 0.65;
    }

    // Probabilita [0..1] che `target` sia alleato di `g`
    function probAlleato(stato, beliefs, g, target) {
        if (target === g) return 1.0;
        const ioChiam = (g === stato.chiamante);
        const ioSocio = (g === stato.socio);

        if (ioSocio) {
            return (target === stato.chiamante) ? 1.0 : 0.0;
        }
        if (stato.socioScoperto) {
            if (ioChiam) return (target === stato.socio) ? 1.0 : 0.0;
            return (target !== stato.chiamante && target !== stato.socio) ? 1.0 : 0.0;
        }

        const stima = stimaSocio(stato, beliefs, g);
        if (ioChiam) {
            // Chiamante: cerca il socio
            if (stima.socio === target) return 0.25 + 0.75 * stima.confidenza;
            if (stima.socio !== -1) return Math.max(0.05, (1 - (0.25 + 0.75 * stima.confidenza)) / 3);
            return 0.25;
        } else {
            // Contro: chiamante e certamente nemico; gli altri 3 sono 2 alleati e 1 socio
            if (target === stato.chiamante) return 0.0;
            if (stima.socio === target) return Math.max(0.05, 0.66 * (1 - stima.confidenza));
            if (stima.socio !== -1) return Math.min(0.95, 0.66 + 0.30 * stima.confidenza);
            return 0.66;
        }
    }

    function scegliCartaAI(stato, g, beliefs, profilo) {
        const prof = getProfilo(profilo);
        const mano = stato.mani[g];
        if (mano.length === 1) return mano[0];

        const semeBr = stato.semeBriscola;
        const tavolo = stato.tavolo;
        const pos = tavolo.length; // 0..4
        const fuori = carteFuori(stato, g);
        const nBr = mano.filter(function (c) { return c.suit === semeBr; }).length;
        const isChiamante = (g === stato.chiamante);
        const isSocio = (g === stato.socio);
        const isSocioCoperto = isSocio && !stato.socioScoperto;
        const cartaChiamataId = stato.cartaChiamata ? stato.cartaChiamata.id : null;

        // Valuta ogni carta giocabile assegnando uno score (piu alto = migliore)
        let bestCard = mano[0];
        let bestScore = -1e9;

        for (let i = 0; i < mano.length; i++) {
            const c = mano[i];
            const valC = valoreCarta(c, semeBr, nBr);
            const ptsC = Core.puntiDi(c);
            const isBr = c.suit === semeBr;
            const isChiamata = (c.id === cartaChiamataId);
            let score = 0;

            if (pos === 0) {
                // === APERTURA PRESA ===
                if (isChiamante) {
                    // Chiamante: con molte briscole conviene battere briscola per drenare i Contro,
                    // oppure aprire di liscio/basso per far muovere il socio.
                    if (isBr) {
                        if (nBr >= 4 && Core.FORZA[c.number] >= 7) {
                            score = 8 - ptsC * 0.2; // Re/Asso/3 per pulire briscole
                        } else if (nBr >= 3 && ptsC === 0) {
                            score = 6; // briscolina di sondaggio
                        } else {
                            score = -valC * 0.6;
                        }
                    } else {
                        if (ptsC === 0) {
                            score = 5 - Core.FORZA[c.number] * 0.2; // liscio sicuro
                        } else if (isVincenteSicura(stato, g, c, fuori)) {
                            score = 12 + ptsC * 0.4; // carico vincente sicuro!
                        } else {
                            score = -ptsC * 1.1; // non regalare carichi aprendo
                        }
                    }
                } else if (isSocio) {
                    // Socio: apri di liscio per non sprecare briscole e lasciare spazio al chiamante,
                    // oppure se hai la carta chiamata ed e alta/sicura verso meta-fine mano puoi giocarla
                    if (isChiamata && isSocioCoperto) {
                        score = (stato.numeroPresa >= 3 && prof.coperturaSocio < 0.6) ? 3 : -8;
                    } else if (!isBr && ptsC === 0) {
                        score = 6 - Core.FORZA[c.number] * 0.15;
                    } else if (isVincenteSicura(stato, g, c, fuori)) {
                        score = 10 + ptsC * 0.3;
                    } else if (isBr && ptsC === 0) {
                        score = 1;
                    } else {
                        score = -valC * 0.9;
                    }
                } else {
                    // Contro: apri di liscio (preferibilmente seme dove non hai carichi) per costringere
                    // il chiamante a scoprirsi, oppure carica se vincente sicura
                    if (!isBr && ptsC === 0) {
                        score = 6 - Core.FORZA[c.number] * 0.15;
                    } else if (isVincenteSicura(stato, g, c, fuori)) {
                        score = 10 + ptsC * 0.3;
                    } else if (isBr) {
                        score = -valC * 1.0 - 2; // i Contro raramente aprono di briscola
                    } else {
                        score = -ptsC * 1.2;
                    }
                }
            } else {
                // === RISPOSTA (pos 1..4) ===
                const idxV = Core.idxVincente(tavolo, semeBr);
                const vincCorrente = tavolo[idxV].g;
                const cartaVinc = tavolo[idxV].carta;
                const ptsSulTavolo = Core.puntiTavolo(tavolo);
                const pAll = probAlleato(stato, beliefs, g, vincCorrente);
                const ioVince = Core.batte(c, cartaVinc, semeBr);
                const isUltimo = (pos === Core.NUM_GIOCATORI - 1);
                const restanteDopo = Core.NUM_GIOCATORI - 1 - pos;

                // Probabilita che la presa resti a chi la sta vincendo (se non la batto io)
                const vincSicura = isUltimo || isVincenteSicura(stato, g, cartaVinc, fuori);
                const pTieneVinc = vincSicura ? 1.0 : (cartaVinc.suit === semeBr ? Math.max(0.45, 1 - restanteDopo * 0.16) : Math.max(0.2, 0.7 - restanteDopo * 0.2));

                if (ioVince) {
                    const totPresa = ptsSulTavolo + ptsC;
                    const miaSicura = isUltimo || isVincenteSicura(stato, g, c, fuori);
                    const pTengoIo = miaSicura ? 1.0 : (isBr ? Math.max(0.45, 1 - restanteDopo * 0.15) : Math.max(0.25, 0.75 - restanteDopo * 0.2));

                    // Non battere inutilmente un alleato sicuro!
                    if (pAll >= 0.75 && pTieneVinc >= 0.75) {
                        score = -15 - valC;
                    } else {
                        // Guadagno atteso nel prendere questa presa invece di lasciarla a vincCorrente
                        const valorePresa = totPresa * (1 - pAll * 0.85);
                        const bonusTaglio = (!isChiamante && !isSocio && isBr) ? (prof.propensioneTaglio - 0.5) * 6 : 0;

                        if (isUltimo) {
                            // Ultimo di mano: calcolo pulito!
                            if (totPresa === 0 && pAll < 0.5) {
                                // Presa da 0 punti: non sprecare briscole
                                score = isBr ? (-valC - 4) : (2 - valC * 0.5);
                            } else {
                                score = valorePresa * 1.45 - valC * 0.85 + bonusTaglio;
                            }
                        } else {
                            score = valorePresa * pTengoIo * 1.25 - valC * 0.95 + bonusTaglio;
                        }

                        // Il socio coperto evita di usare la carta chiamata per prese piccole se coperturaSocio e alta
                        if (isChiamata && isSocioCoperto && totPresa < 8 + prof.coperturaSocio * 10) {
                            score -= 6;
                        }
                    }
                } else {
                    // Non batto la carta vincente: o carico un alleato, o scarto un liscio
                    const pAlleatoPrende = pAll * pTieneVinc;

                    if (pAlleatoPrende >= 0.68) {
                        // Alleato probabile/sicuro: CARICA!
                        if (isSocioCoperto && vincCorrente === stato.chiamante) {
                            // Il socio coperto decide se scoprirsi caricando in base a coperturaSocio e ai punti
                            const sogliaCarico = 2 + prof.coperturaSocio * 8;
                            if (ptsC >= 10 && (isUltimo || cartaVinc.suit === semeBr || ptsSulTavolo >= sogliaCarico)) {
                                score = ptsC * 1.55 - (isBr ? 6 : 0);
                            } else if (ptsC >= 2 && ptsSulTavolo + ptsC >= sogliaCarico) {
                                score = ptsC * 1.15 - (isBr ? 5 : 0);
                            } else {
                                score = 4 - valC; // resta coperto con un liscio
                            }
                        } else {
                            // Carico normale su alleato (non buttare briscole alte inutilmente!)
                            if (!isBr) {
                                score = ptsC * (1.2 + 0.4 * pAlleatoPrende) - Core.FORZA[c.number] * 0.05;
                            } else {
                                score = ptsC * 0.7 - valC * 0.8;
                            }
                        }
                    } else {
                        // Nemico o incerto: SCARTA il meno prezioso possibile
                        const penalitaRegalo = (1 - pAlleatoPrende) * ptsC * 1.6;
                        score = -valC * 1.0 - penalitaRegalo;
                    }
                }
            }

            // Piccola preferenza per conservare la carta chiamata finche non serve davvero (evita scarti a vuoto)
            if (isChiamata && !Core.batte(c, tavolo.length ? tavolo[Core.idxVincente(tavolo, semeBr)].carta : c, semeBr)) {
                if (pos > 0 && ptsC === 0) score -= 2.5;
            }

            if (score > bestScore) {
                bestScore = score;
                bestCard = c;
            }
        }

        return bestCard;
    }

    return {
        PROFILO_EQUILIBRATO: PROFILO_EQUILIBRATO,
        PROFILI_AI: PROFILI_AI,
        getProfilo: getProfilo,
        valutaManoPerAsta: valutaManoPerAsta,
        scegliAzioneAstaAI: scegliAzioneAstaAI,
        scegliChiamataAI: scegliChiamataAI,
        creaBeliefs: creaBeliefs,
        aggiornaBeliefs: aggiornaBeliefs,
        stimaSocio: stimaSocio,
        scegliCartaAI: scegliCartaAI
    };
}));
