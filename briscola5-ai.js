/* ============================================================================
   BRISCOLA A 5 (CHIAMATA) - Motore AI Parametrico (zero DOM)
   Moduli:
     1. Profili AI (predisposti per personaggi con stili diversi in Fase 2)
     2. Valutatore d'Asta e Scelta Carta Chiamata
     3. Belief Tracker (deduzione del socio dalle giocate)
     4. Motore di Gioco (simulazione su mani possibili + vincolo di collaborazione)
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
    // coperturaSocio e propensioneTaglio oggi non sono letti: li usava il motore a punteggi
    // sostituito dalla simulazione. Restano per i personaggi della Fase 2.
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
    //
    // Per ogni decisione si immaginano MONDI distribuzioni delle carte ignote, compatibili con
    // cio' che il giocatore sa; in ognuna si prova ogni carta e si gioca la mano fino in fondo
    // con una politica rapida. Vince la carta col rendimento totale piu' alto.
    // Il giocatore non sbircia: delle mani altrui si usa solo il NUMERO di carte, e di
    // stato.socio solo quando e' scoperto o quando il socio e' lui.

    const MONDI = 100;
    const PREMIO_CONTRATTO = 40;   // quanto pesa vincere la mano...
    const PESO_PUNTO = 0.5;        // ...rispetto a ogni punto raccolto
    const TAVOLO_RICCO = 10;       // sotto questi punti non si taglia la presa di un compagno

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

    function mescola(a, rng) {
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            const tmp = a[i];
            a[i] = a[j];
            a[j] = tmp;
        }
        return a;
    }

    // Il socio per quel che ne sa g: -1 se non lo conosce
    function socioNoto(stato, g) {
        if (stato.socioScoperto) return stato.socio;
        const idChiamata = stato.cartaChiamata.id;
        return stato.mani[g].some(function (c) { return c.id === idChiamata; }) ? g : -1;
    }

    // g sa per certo che h gioca con lui?
    function compagnoCerto(stato, g, h) {
        const socio = socioNoto(stato, g);
        if (socio === -1) return false;
        const inSquadra = function (x) { return x === stato.chiamante || x === socio; };
        return inSquadra(g) === inSquadra(h);
    }

    // Una distribuzione possibile delle carte ignote: { mani, socio }
    function immaginaMondo(stato, g, beliefs, fuori, rng) {
        const chiamante = stato.chiamante;
        const mani = [[], [], [], [], []];
        mani[g] = stato.mani[g].slice();
        let ignote = mescola(fuori.slice(), rng);
        let socio = socioNoto(stato, g);

        if (socio === -1) {
            // La carta chiamata va a uno dei possibili soci, pesati coi sospetti
            const candidati = [], pesi = [];
            let totale = 0;
            for (let h = 0; h < Core.NUM_GIOCATORI; h++) {
                if (h === g || h === chiamante || !stato.mani[h].length) continue;
                const sospetto = beliefs ? beliefs[g][h] : 0;
                const p = Math.exp(Math.max(-3, Math.min(3, sospetto * 0.6)));
                candidati.push(h);
                pesi.push(p);
                totale += p;
            }
            let r = rng() * totale, k = 0;
            while (k < candidati.length - 1 && (r -= pesi[k]) > 0) k++;
            socio = candidati[k];
            const idChiamata = stato.cartaChiamata.id;
            mani[socio].push(ignote.find(function (c) { return c.id === idChiamata; }));
            ignote = ignote.filter(function (c) { return c.id !== idChiamata; });
        }

        if (g !== chiamante) {
            // Chi ha chiamato quel seme ha piu' briscole della media
            const conPeso = ignote.map(function (c) {
                return { c: c, k: rng() - (c.suit === stato.semeBriscola ? 0.35 : 0) };
            }).sort(function (a, b) { return a.k - b.k; });
            const n = stato.mani[chiamante].length;
            mani[chiamante] = conPeso.slice(0, n).map(function (x) { return x.c; });
            ignote = mescola(conPeso.slice(n).map(function (x) { return x.c; }), rng);
        }

        for (let h = 0; h < Core.NUM_GIOCATORI; h++) {
            while (mani[h].length < stato.mani[h].length) mani[h].push(ignote.pop());
        }
        return { mani: mani, socio: socio };
    }

    // Politica rapida per le simulazioni, a squadre note
    function cartaRapida(mano, tavolo, g, semeBr, chiamante, socio) {
        const miaSquadra = (g === chiamante || g === socio);
        const amico = function (h) { return (h === chiamante || h === socio) === miaSquadra; };
        const pos = tavolo.length;
        let vinc = null, punti = 0, nemiciDopo = 0;
        if (pos) {
            vinc = tavolo[Core.idxVincente(tavolo, semeBr)];
            punti = Core.puntiTavolo(tavolo);
        }
        for (let k = 1; k < Core.NUM_GIOCATORI - pos; k++) {
            if (!amico((g + k) % Core.NUM_GIOCATORI)) nemiciDopo++;
        }
        const tenuta = function (c) { return 1 - nemiciDopo * (c.suit === semeBr ? 0.12 : 0.3); };

        let migliore = null, migliorScore = -Infinity;
        for (let i = 0; i < mano.length; i++) {
            const c = mano[i];
            const isBr = c.suit === semeBr;
            const pts = Core.puntiDi(c);
            const costo = pts + (isBr ? 5 + Core.FORZA[c.number] * 0.6 : Core.FORZA[c.number] * 0.05);
            let score;
            if (!pos) {
                score = -costo - (pts >= 10 && !isBr ? 4 : 0);
            } else if (Core.batte(c, vinc.carta, semeBr)) {
                if (amico(vinc.g) && !nemiciDopo) score = pts - costo;
                else score = (punti + pts) * (amico(vinc.g) ? 0.3 : 1.6) * tenuta(c) - costo;
            } else if (amico(vinc.g)) {
                score = pts * (2 * tenuta(vinc.carta) - 0.6) * (isBr ? 0.5 : 1) - (isBr ? costo * 0.8 : 0);
            } else {
                score = -costo - pts * 0.8;
            }
            if (score > migliorScore) {
                migliorScore = score;
                migliore = c;
            }
        }
        return migliore;
    }

    // Gioca `carta` nel mondo immaginato e prosegue fino in fondo: rendimento per la squadra di g
    function simulaFinoInFondo(stato, mondo, g, carta) {
        const semeBr = stato.semeBriscola, chiamante = stato.chiamante, socio = mondo.socio;
        const mani = mondo.mani.map(function (m) { return m.slice(); });
        const inSquadra = function (h) { return h === chiamante || h === socio; };
        let tavolo = stato.tavolo.slice();
        let turno = g, prossima = carta, punti = 0;
        for (let h = 0; h < Core.NUM_GIOCATORI; h++) {
            if (inSquadra(h)) punti += stato.puntiPresi[h];
        }
        for (;;) {
            const c = prossima || cartaRapida(mani[turno], tavolo, turno, semeBr, chiamante, socio);
            prossima = null;
            mani[turno].splice(mani[turno].findIndex(function (x) { return x.id === c.id; }), 1);
            tavolo.push({ g: turno, carta: c });
            turno = (turno + 1) % Core.NUM_GIOCATORI;
            if (tavolo.length === Core.NUM_GIOCATORI) {
                turno = tavolo[Core.idxVincente(tavolo, semeBr)].g;
                if (inSquadra(turno)) punti += Core.puntiTavolo(tavolo);
                tavolo = [];
                if (!mani[turno].length) break;
            }
        }
        const resa = (punti >= stato.offerta ? PREMIO_CONTRATTO : 0) + punti * PESO_PUNTO;
        return inSquadra(g) ? resa : -resa;
    }

    // Collaborazione: se la presa e' di un compagno CERTO non ci si ammazzano le briscole.
    // Restituisce le carte tra cui scegliere (mai un elenco vuoto).
    function carteCollaborative(stato, g) {
        const mano = stato.mani[g], tavolo = stato.tavolo, semeBr = stato.semeBriscola;
        if (!tavolo.length) return mano;
        const vinc = tavolo[Core.idxVincente(tavolo, semeBr)];
        if (!compagnoCerto(stato, g, vinc.g)) {
            // Un Contro che non conosce il socio: chi vince di briscola, se non e' il chiamante,
            // due volte su tre e' un compagno. Su un tavolo povero non lo si supera di briscola.
            if (socioNoto(stato, g) === -1 && g !== stato.chiamante && vinc.g !== stato.chiamante &&
                vinc.carta.suit === semeBr && Core.puntiTavolo(tavolo) < TAVOLO_RICCO) {
                const altre = mano.filter(function (c) { return c.suit !== semeBr; });
                if (altre.length) return altre;
            }
            return mano;
        }

        const nonBriscole = mano.filter(function (c) { return c.suit !== semeBr; });
        if (vinc.carta.suit === semeBr) {
            // Vince gia' di briscola: ne' superarlo ne' buttarci sotto un'altra briscola
            if (nonBriscole.length) return nonBriscole;
            const sotto = mano.filter(function (c) { return !Core.batte(c, vinc.carta, semeBr); });
            return sotto.length ? sotto : mano;
        }
        // Vince con una carta comune: lo si taglia solo per difendere un tavolo ricco
        // da avversari che devono ancora giocare
        let nemiciDopo = false;
        for (let k = 1; k < Core.NUM_GIOCATORI - tavolo.length; k++) {
            if (!compagnoCerto(stato, g, (g + k) % Core.NUM_GIOCATORI)) nemiciDopo = true;
        }
        if (nemiciDopo && Core.puntiTavolo(tavolo) >= TAVOLO_RICCO) return mano;
        return nonBriscole.length ? nonBriscole : mano;
    }

    // `rng` serve solo alle prove ripetibili al banco; nel gioco si usa Math.random
    function scegliCartaAI(stato, g, beliefs, profilo, rng) {
        const candidate = carteCollaborative(stato, g);
        if (candidate.length === 1) return candidate[0];

        const rand = rng || Math.random;
        const fuori = carteFuori(stato, g);
        const totali = candidate.map(function () { return 0; });
        for (let i = 0; i < MONDI; i++) {
            const mondo = immaginaMondo(stato, g, beliefs, fuori, rand);
            for (let k = 0; k < candidate.length; k++) {
                totali[k] += simulaFinoInFondo(stato, mondo, g, candidate[k]);
            }
        }
        let best = 0;
        for (let k = 1; k < totali.length; k++) {
            if (totali[k] > totali[best]) best = k;
        }
        return candidate[best];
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
