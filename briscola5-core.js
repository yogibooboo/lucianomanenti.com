/* ============================================================================
   BRISCOLA A 5 (CHIAMATA) - Core & Regole di Gioco (zero DOM)
   Compatibile sia con browser (window.Briscola5Core) sia con Node.js.
   ============================================================================ */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.Briscola5Core = factory();
    }
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    const NUM_GIOCATORI = 5;
    const CARTE_PER_MANO = 8;
    const OFFERTA_MIN = 61;
    const OFFERTA_MAX = 120;

    // Forza delle carte nella presa (Asso > 3 > Re > Cavallo > Fante > 7..2)
    const FORZA = { 1: 10, 3: 9, 10: 8, 9: 7, 8: 6, 7: 5, 6: 4, 5: 3, 4: 2, 2: 1 };
    // Punti delle carte (totale 120)
    const PUNTI_CARTA = { 1: 11, 3: 10, 10: 4, 9: 3, 8: 2 };
    // Ordine decrescente di forza per UI chiamata e ordinamento
    const ORDINE_FORZA = [1, 3, 10, 9, 8, 7, 6, 5, 4, 2];

    const SEMI = ['F', 'Q', 'C', 'P'];
    const VALORI_SEMI = { F: 0, Q: 1, C: 2, P: 3 };

    function puntiDi(carta) {
        return PUNTI_CARTA[carta.number] || 0;
    }

    function forzaDi(carta) {
        return FORZA[carta.number] || 0;
    }

    function creaCarta(suit, number) {
        return { suit: suit, number: number, id: number + '_' + suit };
    }

    function getSpritePosition(carta, tema) {
        const t = tema || 'napoletane';
        const scala = (t === 'bresciane') ? 1.2 : 1;
        const stepX = -88.75 * scala;
        const stepY = -120 * scala;
        const col = (carta.number <= 7) ? (carta.number - 1) : (carta.number + 2);
        const row = VALORI_SEMI[carta.suit];
        let posX = stepX * col;
        const posY = stepY * row;
        if (t === 'bresciane') posX -= 14.375 * scala;
        return { x: posX, y: posY };
    }

    function nomeSeme(seme, tema) {
        if (tema === 'francesi') {
            return { C: 'Cuori', Q: 'Quadri', F: 'Fiori', P: 'Picche' }[seme] || seme;
        }
        return { C: 'Coppe', Q: 'Denari', F: 'Spade', P: 'Bastoni' }[seme] || seme;
    }

    function simboloSeme(seme, tema) {
        if (tema === 'francesi') {
            return { C: '♥', Q: '♦', F: '♣', P: '♠' }[seme] || seme;
        }
        return { C: '🏆', Q: '🪙', F: '⚔️', P: '🪵' }[seme] || seme;
    }

    function nomeNumero(num, tema) {
        if (num === 1) return 'Asso';
        if (tema === 'francesi') {
            if (num === 8) return 'Fante';
            if (num === 9) return 'Donna';
            if (num === 10) return 'Re';
        } else {
            if (num === 8) return 'Fante';
            if (num === 9) return 'Cavallo';
            if (num === 10) return 'Re';
        }
        return String(num);
    }

    function nomeNumeroBreve(num, tema) {
        if (num === 1) return 'A';
        if (tema === 'francesi') {
            if (num === 8) return 'J';
            if (num === 9) return 'Q';
            if (num === 10) return 'K';
        } else {
            if (num === 8) return 'F';
            if (num === 9) return 'C';
            if (num === 10) return 'R';
        }
        return String(num);
    }

    function nomeCarta(carta, tema) {
        return nomeNumero(carta.number, tema) + ' di ' + nomeSeme(carta.suit, tema);
    }

    function creaMazzo(rng) {
        const rand = rng || Math.random;
        const m = [];
        for (let i = 0; i < SEMI.length; i++) {
            for (let n = 1; n <= 10; n++) {
                m.push(creaCarta(SEMI[i], n));
            }
        }
        for (let i = m.length - 1; i > 0; i--) {
            const j = Math.floor(rand() * (i + 1));
            const tmp = m[i];
            m[i] = m[j];
            m[j] = tmp;
        }
        return m;
    }

    // La carta a batte la carta b (b è attualmente vincente)?
    function batte(a, b, semeBriscola) {
        if (a.suit === b.suit) return FORZA[a.number] > FORZA[b.number];
        return a.suit === semeBriscola;
    }

    // Indice (nel tavolo) della carta attualmente vincente
    function idxVincente(tavolo, semeBriscola) {
        if (!tavolo.length) return -1;
        let best = 0;
        for (let k = 1; k < tavolo.length; k++) {
            if (batte(tavolo[k].carta, tavolo[best].carta, semeBriscola)) best = k;
        }
        return best;
    }

    function puntiTavolo(tavolo) {
        let s = 0;
        for (let i = 0; i < tavolo.length; i++) s += puntiDi(tavolo[i].carta);
        return s;
    }

    function ordinaMano(mano, semeBriscola) {
        const ordineSemi = {};
        SEMI.forEach(function (s, idx) { ordineSemi[s] = idx; });
        return mano.slice().sort(function (a, b) {
            if (semeBriscola) {
                const ba = a.suit === semeBriscola ? 1 : 0;
                const bb = b.suit === semeBriscola ? 1 : 0;
                if (ba !== bb) return bb - ba; // briscole prima (a sinistra)
            }
            if (a.suit !== b.suit) return ordineSemi[a.suit] - ordineSemi[b.suit];
            return FORZA[b.number] - FORZA[a.number];
        });
    }

    // === STATO PARTITA ===
    function creaStatoPartita(classificaIniziale) {
        return {
            numeroMano: 0,
            mazziere: -1, // al primo iniziaMano diventa 0 (o random passato)
            primoDiMano: 0,
            fase: 'ATTESA', // ATTESA | ASTA | CHIAMATA | GIOCO | FINE_MANO | MONTE
            mani: [[], [], [], [], []],
            asta: null,
            chiamante: -1,
            offerta: 0,
            semeBriscola: null,
            cartaChiamata: null,
            socio: -1,
            socioScoperto: false,
            tavolo: [],
            turno: 0,
            primoPresa: 0,
            numeroPresa: 0,
            puntiPresi: [0, 0, 0, 0, 0],
            preseVinte: [0, 0, 0, 0, 0],
            visteIds: {},
            storicoPrese: [],
            classifica: classificaIniziale ? classificaIniziale.slice() : [0, 0, 0, 0, 0],
            esitoMano: null
        };
    }

    function iniziaMano(stato, rng, mazziereForzato) {
        stato.numeroMano++;
        if (typeof mazziereForzato === 'number') {
            stato.mazziere = ((mazziereForzato % NUM_GIOCATORI) + NUM_GIOCATORI) % NUM_GIOCATORI;
        } else {
            stato.mazziere = (stato.mazziere + 1) % NUM_GIOCATORI;
        }
        stato.primoDiMano = (stato.mazziere + 1) % NUM_GIOCATORI;

        const mazzo = creaMazzo(rng);
        stato.mani = [[], [], [], [], []];
        for (let c = 0; c < CARTE_PER_MANO; c++) {
            for (let g = 0; g < NUM_GIOCATORI; g++) {
                stato.mani[g].push(mazzo.pop());
            }
        }
        for (let g = 0; g < NUM_GIOCATORI; g++) {
            stato.mani[g] = ordinaMano(stato.mani[g], null);
        }

        stato.fase = 'ASTA';
        stato.asta = {
            offertaCorrente: 0,
            migliorOfferente: -1,
            passati: [false, false, false, false, false],
            ultimaAzione: [null, null, null, null, null],
            turnoAsta: stato.primoDiMano,
            storico: []
        };
        stato.chiamante = -1;
        stato.offerta = 0;
        stato.semeBriscola = null;
        stato.cartaChiamata = null;
        stato.socio = -1;
        stato.socioScoperto = false;
        stato.tavolo = [];
        stato.turno = stato.primoDiMano;
        stato.primoPresa = stato.primoDiMano;
        stato.numeroPresa = 0;
        stato.puntiPresi = [0, 0, 0, 0, 0];
        stato.preseVinte = [0, 0, 0, 0, 0];
        stato.visteIds = {};
        stato.storicoPrese = [];
        stato.esitoMano = null;
        return stato;
    }

    function contaAttiviAsta(asta) {
        let n = 0;
        for (let g = 0; g < NUM_GIOCATORI; g++) {
            if (!asta.passati[g]) n++;
        }
        return n;
    }

    function prossimoAttivoAsta(asta, dopoG) {
        for (let step = 1; step <= NUM_GIOCATORI; step++) {
            const cand = (dopoG + step) % NUM_GIOCATORI;
            if (!asta.passati[cand]) return cand;
        }
        return -1;
    }

    function offertaMinimaValida(asta) {
        return asta.offertaCorrente === 0 ? OFFERTA_MIN : asta.offertaCorrente + 1;
    }

    function applicaAzioneAsta(stato, g, azione) {
        if (stato.fase !== 'ASTA') throw new Error('Azione asta fuori fase: ' + stato.fase);
        const asta = stato.asta;
        if (asta.turnoAsta !== g) throw new Error('Non e il turno asta di ' + g);
        if (asta.passati[g]) throw new Error('Giocatore gia passato: ' + g);

        if (azione.tipo === 'PASSO') {
            asta.passati[g] = true;
            asta.ultimaAzione[g] = { tipo: 'PASSO' };
            asta.storico.push({ g: g, tipo: 'PASSO' });

            const attivi = contaAttiviAsta(asta);
            if (attivi === 0) {
                stato.fase = 'MONTE';
                return { stato: stato.fase };
            }
            if (attivi === 1 && asta.migliorOfferente !== -1) {
                // Rimasto solo il miglior offerente: vince l'asta
                stato.chiamante = asta.migliorOfferente;
                stato.offerta = asta.offertaCorrente;
                stato.fase = 'CHIAMATA';
                stato.turno = stato.chiamante;
                return { stato: stato.fase, chiamante: stato.chiamante, offerta: stato.offerta };
            }
            asta.turnoAsta = prossimoAttivoAsta(asta, g);
            return { stato: 'ASTA', prossimo: asta.turnoAsta };
        }

        if (azione.tipo === 'OFFERTA') {
            const minVal = offertaMinimaValida(asta);
            const val = Math.floor(Number(azione.valore));
            if (isNaN(val) || val < minVal || val > OFFERTA_MAX) {
                throw new Error('Offerta non valida: ' + azione.valore + ' (min ' + minVal + ', max ' + OFFERTA_MAX + ')');
            }
            asta.offertaCorrente = val;
            asta.migliorOfferente = g;
            asta.ultimaAzione[g] = { tipo: 'OFFERTA', valore: val };
            asta.storico.push({ g: g, tipo: 'OFFERTA', valore: val });

            const attivi = contaAttiviAsta(asta);
            if (val === OFFERTA_MAX || attivi === 1) {
                stato.chiamante = g;
                stato.offerta = val;
                stato.fase = 'CHIAMATA';
                stato.turno = stato.chiamante;
                return { stato: stato.fase, chiamante: stato.chiamante, offerta: stato.offerta };
            }
            asta.turnoAsta = prossimoAttivoAsta(asta, g);
            return { stato: 'ASTA', prossimo: asta.turnoAsta };
        }

        throw new Error('Tipo azione asta sconosciuto: ' + azione.tipo);
    }

    // Restituisce i numeri (in ORDINE_FORZA) di quel seme NON posseduti dal giocatore g
    function carteChiamabili(stato, g, seme) {
        const possedute = {};
        const mano = stato.mani[g];
        for (let i = 0; i < mano.length; i++) {
            if (mano[i].suit === seme) possedute[mano[i].number] = true;
        }
        return ORDINE_FORZA.filter(function (n) { return !possedute[n]; });
    }

    function applicaChiamata(stato, seme, number) {
        if (stato.fase !== 'CHIAMATA') throw new Error('Chiamata fuori fase: ' + stato.fase);
        if (SEMI.indexOf(seme) === -1) throw new Error('Seme non valido: ' + seme);
        const chiamabili = carteChiamabili(stato, stato.chiamante, seme);
        if (chiamabili.indexOf(number) === -1) {
            throw new Error('Carta non chiamabile (in mano al chiamante o non valida): ' + number + '_' + seme);
        }

        const targetId = number + '_' + seme;
        let socioTrovato = -1;
        for (let g = 0; g < NUM_GIOCATORI; g++) {
            if (g === stato.chiamante) continue;
            if (stato.mani[g].some(function (c) { return c.id === targetId; })) {
                socioTrovato = g;
                break;
            }
        }
        if (socioTrovato === -1) {
            throw new Error('Socio non trovato per carta chiamata: ' + targetId);
        }

        stato.semeBriscola = seme;
        stato.cartaChiamata = creaCarta(seme, number);
        stato.socio = socioTrovato;
        stato.socioScoperto = false;

        // Riordina le mani mettendo la briscola a sinistra
        for (let g = 0; g < NUM_GIOCATORI; g++) {
            stato.mani[g] = ordinaMano(stato.mani[g], seme);
        }

        stato.fase = 'GIOCO';
        stato.primoPresa = stato.primoDiMano;
        stato.turno = stato.primoDiMano;
        stato.tavolo = [];
        stato.numeroPresa = 0;

        return {
            semeBriscola: seme,
            cartaChiamata: stato.cartaChiamata,
            socio: socioTrovato
        };
    }

    function giocaCarta(stato, g, cardId) {
        if (stato.fase !== 'GIOCO') throw new Error('Gioca carta fuori fase: ' + stato.fase);
        if (stato.turno !== g) throw new Error('Non e il turno di ' + g + ' (turno ' + stato.turno + ')');
        if (stato.tavolo.length >= NUM_GIOCATORI) throw new Error('Tavolo gia pieno');

        const mano = stato.mani[g];
        const idx = mano.findIndex(function (c) { return c.id === cardId; });
        if (idx === -1) throw new Error('Carta non in mano a ' + g + ': ' + cardId);

        const carta = mano.splice(idx, 1)[0];
        stato.tavolo.push({ g: g, carta: carta });
        stato.visteIds[carta.id] = true;

        let appenaScoperto = false;
        if (!stato.socioScoperto && stato.cartaChiamata && carta.id === stato.cartaChiamata.id) {
            stato.socioScoperto = true;
            appenaScoperto = true;
        }

        if (stato.tavolo.length < NUM_GIOCATORI) {
            stato.turno = (g + 1) % NUM_GIOCATORI;
        }

        return {
            carta: carta,
            appenaScoperto: appenaScoperto,
            tavoloCompleto: stato.tavolo.length === NUM_GIOCATORI
        };
    }

    function chiudiPresa(stato) {
        if (stato.fase !== 'GIOCO' || stato.tavolo.length !== NUM_GIOCATORI) {
            throw new Error('Impossibile chiudere presa: tavolo incompleto');
        }

        const wIdx = idxVincente(stato.tavolo, stato.semeBriscola);
        const vincitore = stato.tavolo[wIdx].g;
        const pts = puntiTavolo(stato.tavolo);

        stato.puntiPresi[vincitore] += pts;
        stato.preseVinte[vincitore] += 1;
        stato.storicoPrese.push({
            primo: stato.primoPresa,
            tavolo: stato.tavolo.slice(),
            vincitore: vincitore,
            punti: pts
        });

        stato.tavolo = [];
        stato.numeroPresa++;
        stato.primoPresa = vincitore;
        stato.turno = vincitore;

        let fineMano = false;
        if (stato.numeroPresa >= CARTE_PER_MANO) {
            fineMano = true;
            stato.esitoMano = calcolaEsitoMano(stato);
            for (let g = 0; g < NUM_GIOCATORI; g++) {
                stato.classifica[g] += stato.esitoMano.deltaClassifica[g];
            }
            stato.fase = 'FINE_MANO';
        }

        return {
            vincitore: vincitore,
            punti: pts,
            fineMano: fineMano,
            esitoMano: stato.esitoMano
        };
    }

    function calcolaEsitoMano(stato) {
        const ptsChiamante = stato.puntiPresi[stato.chiamante] + stato.puntiPresi[stato.socio];
        const ptsContro = 120 - ptsChiamante;
        const vintaChiamante = ptsChiamante >= stato.offerta;
        const delta = [0, 0, 0, 0, 0];

        for (let g = 0; g < NUM_GIOCATORI; g++) {
            if (g === stato.chiamante) {
                delta[g] = vintaChiamante ? 2 : -2;
            } else if (g === stato.socio) {
                delta[g] = vintaChiamante ? 1 : -1;
            } else {
                delta[g] = vintaChiamante ? -1 : 1;
            }
        }

        return {
            puntiSquadraChiamante: ptsChiamante,
            puntiSquadraContro: ptsContro,
            offerta: stato.offerta,
            vintaChiamante: vintaChiamante,
            deltaClassifica: delta
        };
    }

    return {
        NUM_GIOCATORI: NUM_GIOCATORI,
        CARTE_PER_MANO: CARTE_PER_MANO,
        OFFERTA_MIN: OFFERTA_MIN,
        OFFERTA_MAX: OFFERTA_MAX,
        FORZA: FORZA,
        PUNTI_CARTA: PUNTI_CARTA,
        ORDINE_FORZA: ORDINE_FORZA,
        SEMI: SEMI,
        VALORI_SEMI: VALORI_SEMI,
        puntiDi: puntiDi,
        forzaDi: forzaDi,
        creaCarta: creaCarta,
        getSpritePosition: getSpritePosition,
        nomeSeme: nomeSeme,
        simboloSeme: simboloSeme,
        nomeNumero: nomeNumero,
        nomeNumeroBreve: nomeNumeroBreve,
        nomeCarta: nomeCarta,
        creaMazzo: creaMazzo,
        batte: batte,
        idxVincente: idxVincente,
        puntiTavolo: puntiTavolo,
        ordinaMano: ordinaMano,
        creaStatoPartita: creaStatoPartita,
        iniziaMano: iniziaMano,
        offertaMinimaValida: offertaMinimaValida,
        applicaAzioneAsta: applicaAzioneAsta,
        carteChiamabili: carteChiamabili,
        applicaChiamata: applicaChiamata,
        giocaCarta: giocaCarta,
        chiudiPresa: chiudiPresa,
        calcolaEsitoMano: calcolaEsitoMano
    };
}));
