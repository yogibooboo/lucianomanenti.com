/* ============================================================================
   TRESSETTE & CIAPANÒ - Motore di Gioco (JavaScript)
   Regole ufficiali italiane per Tressette (2v2 a coppie) e
   Ciapanò / Traversone / Chi perde vince (tutti contro tutti a 4).
   Gerarchia di presa: 3 > 2 > Asso > Re > Cavallo > Fante > 7 > 6 > 5 > 4
   Rigido obbligo di risposta a seme (bussare/rispondere).
   AI avanzata a 3 livelli per entrambe le modalità.
   Supporto mazzi: Napoletane, Bresciane, Francesi.
   ============================================================================ */

// === TESTI MULTILINGUA ===
const TRESSETTE_LANG = (window.currentLang === 'en') ? {
    titoloTressette: 'Luciano\'s Tressette',
    titoloCiapano: 'Luciano\'s Traversone <span class="titolo-sottotitolo">(Ciapanò)</span>',
    traversone: 'TRAVERSONE',
    tuoTurno: 'Your turn — play a card',
    deveRispondere: function (seme) { return 'You must follow suit (' + seme + ')'; },
    inizioTu: 'You lead the first trick',
    inizioAltro: function (nome) { return nome + ' leads the trick'; },
    presaDi: function (nome, pt) { return nome + ' takes the trick' + (pt > 0 ? ' (' + pt + ' pt)' : ''); },
    presaTua: function (pt) { return 'You take the trick' + (pt > 0 ? ' (' + pt + ' pt)' : ''); },
    vittoria: 'YOU WIN!<br>Congratulations!',
    vittoriaCoppia: 'YOUR TEAM WINS!<br>Congratulations!',
    sconfitta: 'YOU LOSE!<br>Better luck next time',
    sconfittaCoppia: 'YOUR TEAM LOSES!<br>Better luck next time',
    cappottoTu: 'SLAM!<br>You took all points (0 penalty)!',
    cappottoAltro: function (nome) { return 'SLAM BY ' + nome + '!<br>All other players receive max penalty!'; },
    patta: 'DRAW!',
    riepilogoTressette: function (mie, sue, target) {
        return (window._modalita4 ? 'Us' : 'You') + ': ' + mie + ' — ' + (window._modalita4 ? 'Them' : 'PC') + ': ' + sue + ' (Target: ' + target + ')';
    },
    riepilogoCiapano: function (nomeVincitore, minPt) {
        return 'Winner: ' + nomeVincitore + ' with only ' + minPt + ' penalty points!';
    },
    resetChiedi: 'Reset statistics?',
    tu: 'You', pc: 'PC', noi: 'Us', loro: 'Them',
    diffNames: { facile: 'Beginner', medio: 'Medium', difficile: 'Expert' },
    mossaAnnullata: 'Move undone — your turn again',
    mazzo: { francesi: 'Deck: French', napoletane: 'Deck: Neapolitan', bresciane: 'Deck: Brescian' },
    semi: { F: 'Clubs/Swords', Q: 'Diamonds/Coins', C: 'Hearts/Cups', P: 'Spades/Batons' },
    semiItaliani: { F: 'Swords', Q: 'Coins', C: 'Cups', P: 'Batons' },
    semiFrancesi: { F: 'Clubs', Q: 'Diamonds', C: 'Hearts', P: 'Spades' },
    assoSpecialeNome: function (isFr) { return isFr ? 'Ace of Spades' : 'Ace of Batons'; },
    assoSpecialeNota: function (isFr) { return isFr ? '(+11 Spades)' : '(+11 Batons)'; },
    napoliNome: function (semeNome, pt) {
        return 'Napoli of ' + semeNome + (pt > 3 ? ' (' + pt + ')' : '');
    },
    cliccaPerContinuare: 'Click to continue',
    mazziere: 'Dealer',
    dettaglioPunti: 'POINTS BREAKDOWN',
    dettaglioPenalita: 'PENALTY BREAKDOWN',
    smazzata: 'Hand',
    partita: 'Match',
    smazzataInCorso: 'Current Hand',
    carte: 'Cards',
    accuse: 'Melds',
    assi: 'Aces (1 pt)',
    pezze: 'Pieces (⅓ pt)',
    parziale: 'Subtotal',
    speciali: 'Specials',
    totale: 'Total',
    totaleSmazzata: 'Hand Total',
    totalePrecedente: 'Previous Total',
    nuovaSmazzata: 'New Hand',
    totaleGenerale: 'Grand Total',
    traguardo: 'Target',
    limite: 'Limit',
    penalita: 'Penalties',
    punti: 'Points',
    fineSmazzataTitolo: function (num) { return 'END OF HAND #' + num; },
    puntiUltimaMano: 'Last Hand Points',
    totalePartita: 'Match Total',
    bilancio: 'Balance',
    bilancioCiapanoHeader: 'BALANCE (4 PLAYERS)',
    vinte: 'Won',
    perse: 'Lost',
    patte: 'Tied',
    giocatoreEst: 'East',
    giocatoreNord: 'North',
    giocatoreOvest: 'West',
    bilancioCiapanoTitolo: 'Match Balance (4 Players)',
    bilancioCiapanoStorico: function (s, nomi) {
        const n0 = (nomi && nomi[0]) ? nomi[0].nome : 'You';
        const n1 = (nomi && nomi[1]) ? nomi[1].nome : 'P1';
        const n2 = (nomi && nomi[2]) ? nomi[2].nome : 'P2';
        const n3 = (nomi && nomi[3]) ? nomi[3].nome : 'P3';
        return 'Wins balance: ' + n0 + ' ' + s[0] + ' — ' + n1 + ' ' + s[1] + ' — ' + n2 + ' ' + s[2] + ' — ' + n3 + ' ' + s[3];
    },
    ultimaPresaPt: 'Last trick (+1 pt)',
    prossimaSmazzata: 'NEXT HAND ➡️',
    nuovaPartita: 'NEW MATCH 🔄',
    vittoriaPer: function (mie, sue, diff) { return 'Victory by ' + mie + ' to ' + sue + ' (+' + diff + ' pt margin)'; },
    sconfittaPer: function (mie, sue, diff) { return 'Defeat by ' + sue + ' to ' + mie + ' (-' + diff + ' pt margin)'; },
    pattaPer: function (pt) { return 'Tie game at ' + pt + ' points'; },
    bilancioCiapano: function (nome, min, distacco) {
        return nome + ' wins with ' + min + ' penalties' + (distacco > 0 ? ' (' + distacco + ' pt ahead)' : '');
    },
    dichiaraAccusa: function (nome, accusa, pt) {
        return '<span class="showcase-giocatore">' + nome + '</span> declares ' + accusa + ' <span class="showcase-punti">(+' + pt + ' pt)</span>';
    },
    dichiariAccusa: function (accusa, pt) {
        return 'You declare ' + accusa + ' <span class="showcase-punti">(+' + pt + ' pt)</span>';
    },
    cliccaPerContinuareAccusa: 'Click anywhere to continue',
    segnali: { busso: '✊ BUSSO!', striscio: '〰️ STRISCIO', volo: '🕊️ VOLO!' }
} : {
    titoloTressette: 'Tressette Luciano',
    titoloCiapano: 'Traversone Luciano <span class="titolo-sottotitolo">(Ciapanò)</span>',
    traversone: 'TRAVERSONE',
    tuoTurno: 'Tocca a te — gioca una carta',
    deveRispondere: function (seme) { return 'Devi rispondere a ' + seme; },
    inizioTu: 'Apri tu la mano',
    inizioAltro: function (nome) { return 'Apre ' + nome + ' la mano'; },
    presaDi: function (nome, pt) { return 'Presa di ' + nome + (pt > 0 ? ' (' + pt + ' pt)' : ''); },
    presaTua: function (pt) { return 'Presa tua' + (pt > 0 ? ' (' + pt + ' pt)' : ''); },
    vittoria: 'HAI VINTO!<br>Complimenti!',
    vittoriaCoppia: 'LA TUA COPPIA VINCE!<br>Complimenti!',
    sconfitta: 'HAI PERSO!<br>Andrà meglio la prossima volta',
    sconfittaCoppia: 'LA TUA COPPIA PERDE!<br>Andrà meglio la prossima volta',
    cappottoTu: 'CAPPOTTO!<br>Hai preso tutti i punti (0 penalità)!',
    cappottoAltro: function (nome) { return 'CAPPOTTO DI ' + nome + '!<br>Tutti gli altri prendono penalità massima!'; },
    patta: 'PATTA!',
    riepilogoTressette: function (mie, sue, target) {
        return (window._modalita4 ? 'Noi' : 'Tu') + ': ' + mie + ' — ' + (window._modalita4 ? 'Loro' : 'PC') + ': ' + sue + ' (Traguardo: ' + target + ')';
    },
    riepilogoCiapano: function (nomeVincitore, minPt) {
        return 'Vince ' + nomeVincitore + ' con sole ' + minPt + ' penalità!';
    },
    resetChiedi: 'Azzera statistiche?',
    tu: 'Tu', pc: 'PC', noi: 'Noi', loro: 'Loro',
    diffNames: { facile: 'Principiante', medio: 'Medio', difficile: 'Esperto' },
    mossaAnnullata: 'Mossa annullata — di nuovo il tuo turno',
    mazzo: { francesi: 'Mazzo: Francesi', napoletane: 'Mazzo: Napoletane', bresciane: 'Mazzo: Bresciane' },
    semi: { F: 'Spade/Fiori', Q: 'Denari/Quadri', C: 'Coppe/Cuori', P: 'Bastoni/Picche' },
    semiItaliani: { F: 'Spade', Q: 'Denari', C: 'Coppe', P: 'Bastoni' },
    semiFrancesi: { F: 'Fiori', Q: 'Quadri', C: 'Cuori', P: 'Picche' },
    assoSpecialeNome: function (isFr) { return isFr ? 'Asso di Picche' : 'Asso di Bastoni'; },
    assoSpecialeNota: function (isFr) { return isFr ? '(+11 Picche)' : '(+11 Bastoni)'; },
    napoliNome: function (semeNome, pt) {
        return 'Napoli di ' + semeNome + (pt > 3 ? ' (' + pt + ')' : '');
    },
    cliccaPerContinuare: 'Clicca per continuare',
    mazziere: 'Mazziere',
    dettaglioPunti: 'DETTAGLIO PUNTI',
    dettaglioPenalita: 'DETTAGLIO PENALITÀ',
    smazzata: 'Smazzata',
    partita: 'Partita',
    smazzataInCorso: 'Smazzata',
    carte: 'Carte',
    accuse: 'Accuse',
    assi: 'Assi (1 pt)',
    pezze: 'Pezze (⅓ pt)',
    parziale: 'Parziale',
    speciali: 'Speciali',
    totale: 'Totale',
    totaleSmazzata: 'Totale smazzata',
    totalePrecedente: 'Totale precedente',
    nuovaSmazzata: 'Nuova smazzata',
    totaleGenerale: 'Totale generale',
    traguardo: 'Traguardo',
    limite: 'Limite',
    penalita: 'Penalità',
    punti: 'Punti',
    fineSmazzataTitolo: function (num) { return 'FINE SMAZZATA #' + num; },
    puntiUltimaMano: 'Punti Ultima Mano',
    totalePartita: 'Totale Partita',
    bilancio: 'Bilancio',
    bilancioCiapanoHeader: 'BILANCIO (4 GIOCATORI)',
    vinte: 'Vinte',
    perse: 'Perse',
    patte: 'Patte',
    giocatoreEst: 'Est',
    giocatoreNord: 'Nord',
    giocatoreOvest: 'Ovest',
    bilancioCiapanoTitolo: 'Bilancio Partita (4 Giocatori)',
    bilancioCiapanoStorico: function (s, nomi) {
        const n0 = (nomi && nomi[0]) ? nomi[0].nome : 'Tu';
        const n1 = (nomi && nomi[1]) ? nomi[1].nome : 'P1';
        const n2 = (nomi && nomi[2]) ? nomi[2].nome : 'P2';
        const n3 = (nomi && nomi[3]) ? nomi[3].nome : 'P3';
        return 'Bilancio vittorie: ' + n0 + ' ' + s[0] + ' — ' + n1 + ' ' + s[1] + ' — ' + n2 + ' ' + s[2] + ' — ' + n3 + ' ' + s[3];
    },
    ultimaPresaPt: 'Ultima presa (+1 pt)',
    prossimaSmazzata: 'PROSSIMA SMAZZATA ➡️',
    nuovaPartita: 'NUOVA PARTITA 🔄',
    vittoriaPer: function (mie, sue, diff) { return 'Vittoria per ' + mie + ' a ' + sue + ' (+ ' + diff + ' pt di vantaggio)'; },
    sconfittaPer: function (mie, sue, diff) { return 'Sconfitta per ' + sue + ' a ' + mie + ' (- ' + diff + ' pt di svantaggio)'; },
    pattaPer: function (pt) { return 'Pareggio a ' + pt + ' punti'; },
    bilancioCiapano: function (nome, min, distacco) {
        return nome + ' vince con sole ' + min + ' penalità' + (distacco > 0 ? ' (' + distacco + ' pt di vantaggio)' : '');
    },
    dichiaraAccusa: function (nome, accusa, pt) {
        return '<span class="showcase-giocatore">' + nome + '</span> dichiara ' + accusa + ' <span class="showcase-punti">(+' + pt + ' pt)</span>';
    },
    dichiariAccusa: function (accusa, pt) {
        return 'Dichiari ' + accusa + ' <span class="showcase-punti">(+' + pt + ' pt)</span>';
    },
    cliccaPerContinuareAccusa: 'Clicca ovunque per continuare',
    segnali: { busso: '✊ BUSSO!', striscio: '〰️ STRISCIO', volo: '🕊️ VOLO!' }
};

// === COSTANTI DI GIOCO ===
// Gerarchia di presa del Tressette: 3 > 2 > 1 > 10 > 9 > 8 > 7 > 6 > 5 > 4
const FORZA_TRESSETTE = { 3: 10, 2: 9, 1: 8, 10: 7, 9: 6, 8: 5, 7: 4, 6: 3, 5: 2, 4: 1 };
// Punti netti in terzi: Asso = 3 terzi (1 pt intero), 3/2/10/9/8 = 1 terzo ciascuno
const TERZI_CARTA = { 1: 3, 3: 1, 2: 1, 10: 1, 9: 1, 8: 1 };

const SEMI = ['F', 'Q', 'C', 'P'];
const VALORI_SEMI = { F: 0, Q: 1, C: 2, P: 3 };

function getTemaMazzoAttivo() {
    try {
        return localStorage.getItem('tressette-deck-theme') || 'napoletane';
    } catch (e) {
        return 'napoletane';
    }
}

function getNomeSeme(suit, tema) {
    const t = tema || getTemaMazzoAttivo();
    const isFr = (t === 'francesi');
    const dict = isFr ? TRESSETTE_LANG.semiFrancesi : TRESSETTE_LANG.semiItaliani;
    return (dict && dict[suit]) || suit;
}

function terziDi(c) {
    if (!c) return 0;
    return TERZI_CARTA[c.number] || 0;
}

// === CLASSE CARTA (sprite condivisi) ===
class Carta {
    constructor(suit, number) {
        this.suit = suit;     // 'F', 'Q', 'C', 'P'
        this.number = number; // 1-7, 8=Fante, 9=Cavallo, 10=Re
        this.id = number + '_' + suit;
    }

    getSpritePosition() {
        const tema = localStorage.getItem('tressette-deck-theme') || 'napoletane';
        const scala = (tema === 'bresciane') ? 1.2 : 1;
        const stepX = -88.75 * scala;
        const stepY = -120 * scala;

        let col = 0;
        if (this.number <= 7) {
            col = this.number - 1;
        } else {
            col = this.number + 2; // 8=Fante col 10, 9=Cavallo col 11, 10=Re col 12
        }

        const row = VALORI_SEMI[this.suit];
        let posX = stepX * col;
        let posY = stepY * row;
        if (tema === 'bresciane') posX -= 14.375 * scala;
        return { x: posX, y: posY };
    }
}

// === STATO GLOBALE ===
let varianteGioco = 'tressette'; // 'tressette' oppure 'ciapano'
let modalitaGiocatori = 4;       // sempre 4 giocatori (2v2 o tutti contro tutti)
let difficolta = 'difficile';    // default Esperto
let targetPunti = 21;            // 21, 31, o 11 (smazzata secca)
let assoBastoniSpeciale = false;  // nel Ciapanò: Asso di Bastoni vale 11 pt extra
let accuseAttive = false;        // nel Tressette: Bongioco e Napoli attivi
let segnaliAttivi = false;       // nel Tressette: segnali Busso / Striscio / Volo
let segnaleSelezionato = null;   // segnale armato dal giocatore umano ('busso' | 'striscio' | 'volo' | null)

let mazzo = [];
let mani = [[], [], [], []];
let cartePrese = [[], [], [], []];
let puntiTorneo = [0, 0, 0, 0];    // in 4p Tressette: [noi, loro]; in Ciapanò: per ogni giocatore [0, 1, 2, 3]
let totaleCarteTorneo = [0, 0];     // Punti totali da carte nelle smazzate concluse [noi, loro]
let totaleAccuseTorneo = [0, 0];    // Punti totali da accuse/combinazioni [noi, loro]
let accuseSmazzata = [[], []];      // Accuse dichiarate nella smazzata corrente [{ g, nome, punti }]
let penalitaCarteTorneo = [0, 0, 0, 0];    // Ciapanò: penalità accumulate da carte
let penalitaSpecialiTorneo = [0, 0, 0, 0]; // Ciapanò: penalità speciali (Asso di Bastoni o Cappotto)
let puntiSmazzata = [0, 0, 0, 0];
let pezzeSmazzata = [0, 0, 0, 0];  // terzi accumulati nella smazzata
let tavolo = [];                   // presa corrente: [{ g, carta }]
let storicoPrese = [];             // storico prese concluse nella smazzata per memoria AI
let turno = 0;
let primoDiMano = 0;
let carteGiocateIds = {};
let smazzataNumero = 1;
let partitaFinita = false;
let animando = false;
let nomiGiocatori = [];
let undoStack = [];
let maniScoperte = false;
let inAttesaClickFinePresa = false;
let callbackIncassaPresa = null;
let inAttesaClickAccuse = false;
let codaAccuseDaMostrare = [];
let timerMossaAI = null;

window._modalita4 = true;

// === AVATAR DEI GIOCATORI ===
const AVATAR_POOL = [
    { nome: 'Marco', avatar: 'images/avatar/Marco.jpg' },
    { nome: 'Anna', avatar: 'images/avatar/Anna.jpg' },
    { nome: 'Sergio', avatar: 'images/avatar/Sergio.jpg' },
    { nome: 'Lucia', avatar: 'images/avatar/Lucia.jpg' },
    { nome: 'Antonio', avatar: 'images/avatar/Antonio.jpg' },
    { nome: 'Carla', avatar: 'images/avatar/Carla.jpg' },
    { nome: 'Giuseppe', avatar: 'images/avatar/Giuseppe.jpg' },
    { nome: 'Francesca', avatar: 'images/avatar/Francesca.jpg' }
];

function scegliNomi() {
    const pool = AVATAR_POOL.slice();
    for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const tu = { nome: TRESSETTE_LANG.tu, avatar: 'favicon/apple-touch-icon.png' };
    if (modalitaGiocatori === 2) {
        nomiGiocatori = [tu, pool[0]];
    } else {
        // In 4 giocatori: 0 = Tu, 1 = Destra, 2 = Alto (Compagno in 2v2), 3 = Sinistra
        nomiGiocatori = [tu, pool[0], pool[1], pool[2]];
    }
}

// Riproduci audio rispettando la disattivazione globale del sito
function riproduciAudio(src) {
    if (window.audioMuted) return;
    try {
        const audio = new Audio(src);
        audio.play().catch(e => console.log('Blocco audio:', e));
    } catch (e) {}
}

// Creazione e mescolamento del mazzo di 40 carte
function creaMazzo() {
    const m = [];
    for (const s of SEMI) {
        for (let n = 1; n <= 10; n++) {
            m.push(new Carta(s, n));
        }
    }
    for (let i = m.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [m[i], m[j]] = [m[j], m[i]];
    }
    return m;
}

// Squadra del giocatore (per Tressette a 4: 0 e 2 = Noi/Tu, 1 e 3 = Loro)
function squadraDi(g) {
    if (varianteGioco === 'ciapano') return g; // nel Ciapanò ognuno per sé!
    return g % 2;
}

// Ordina le carte in mano per seme e forza per una visione ottimale
function ordinaMano(mano) {
    const ordineSemi = { F: 0, Q: 1, C: 2, P: 3 };
    mano.sort((a, b) => {
        if (ordineSemi[a.suit] !== ordineSemi[b.suit]) {
            return ordineSemi[a.suit] - ordineSemi[b.suit];
        }
        return FORZA_TRESSETTE[b.number] - FORZA_TRESSETTE[a.number];
    });
}

// Carte legalmente giocabili dal giocatore (rispetto rigido dell'obbligo di seme)
function carteGiocabili(g) {
    const mano = mani[g] || [];
    if (mano.length === 0) return [];
    if (tavolo.length === 0) return mano.slice();

    const leadSuit = tavolo[0].carta.suit;
    const delSeme = mano.filter(c => c.suit === leadSuit);
    if (delSeme.length > 0) {
        return delSeme;
    }
    // Sprovvisto del seme: piomba, può giocare qualsiasi carta
    return mano.slice();
}

// Indice della carta vincente nella presa corrente sul tavolo
function idxVincente() {
    if (tavolo.length === 0) return 0;
    let best = 0;
    const leadSuit = tavolo[0].carta.suit;
    for (let k = 1; k < tavolo.length; k++) {
        const c = tavolo[k].carta;
        if (c.suit === leadSuit) {
            if (FORZA_TRESSETTE[c.number] > FORZA_TRESSETTE[tavolo[best].carta.number]) {
                best = k;
            }
        }
    }
    return best;
}

// Calcola punti (in terzi) della presa corrente
function terziTavolo() {
    let t = 0;
    for (const item of tavolo) {
        t += terziDi(item.carta);
    }
    return t;
}

// === ACCUSE (BONGIOCO E NAPOLI) ===
function rilevaAccuse(g) {
    if (!accuseAttive || varianteGioco === 'ciapano') return [];
    const mano = mani[g] || [];
    const accuse = [];

    // Conteggio carte per numero (per Bongioco: 3 o 4 Assi, Due, Tre)
    const perNum = {};
    const perSeme = { F: [], Q: [], C: [], P: [] };
    mano.forEach(c => {
        perNum[c.number] = (perNum[c.number] || 0) + 1;
        perSeme[c.suit].push(c.number);
    });

    [1, 2, 3].forEach(n => {
        const cnt = perNum[n] || 0;
        const nomeCarta = (n === 1 ? (window.currentLang === 'en' ? 'Aces' : 'Assi') : (n === 2 ? (window.currentLang === 'en' ? 'Twos' : 'Due') : (window.currentLang === 'en' ? 'Threes' : 'Tre')));
        if (cnt === 3) {
            const carteCoinvolte = mano.filter(c => c.number === n);
            accuse.push({ tipo: 'bongioco', dettaglio: nomeCarta, nome: 'Bongioco (' + nomeCarta + ')', punti: 3, carte: carteCoinvolte });
        } else if (cnt === 4) {
            const carteCoinvolte = mano.filter(c => c.number === n);
            accuse.push({ tipo: 'bongioco', dettaglio: 'Super ' + nomeCarta, nome: 'Super Bongioco (' + nomeCarta + ')', punti: 4, carte: carteCoinvolte });
        }
    });

    // Napoli: Asso, Due e Tre dello stesso seme (+1 per ogni carta consecutiva, es. 4)
    for (const s of SEMI) {
        const carte = perSeme[s];
        if (carte.includes(1) && carte.includes(2) && carte.includes(3)) {
            let pt = 3;
            let nSeq = 4;
            while (carte.includes(nSeq)) { pt++; nSeq++; }
            const nomeSeme = getNomeSeme(s);
            const carteNumeri = [1, 2, 3];
            for (let num = 4; num < nSeq; num++) carteNumeri.push(num);
            const carteCoinvolte = mano.filter(c => c.suit === s && carteNumeri.includes(c.number));
            carteCoinvolte.sort((a, b) => a.number - b.number);
            accuse.push({
                tipo: 'napoli',
                seme: s,
                dettaglio: nomeSeme,
                nome: TRESSETTE_LANG.napoliNome(nomeSeme, pt),
                punti: pt,
                carte: carteCoinvolte
            });
        }
    }
    return accuse;
}

function mostraBannerAccusa(testo) {
    const banner = document.getElementById('banner-accusa');
    if (!banner) return;
    banner.innerHTML = testo;
    banner.style.display = 'block';
    setTimeout(() => { banner.style.display = 'none'; }, 3200);
}

function mostraProssimaAccusa() {
    const sc = document.getElementById('showcase-accusa');
    const campo = document.getElementById('campogioco');

    if (!codaAccuseDaMostrare || codaAccuseDaMostrare.length === 0) {
        inAttesaClickAccuse = false;
        if (sc) {
            sc.style.display = 'none';
            sc.innerHTML = '';
        }
        if (campo) {
            campo.classList.remove('in-attesa-accuse');
        }
        prossimaMossa();
        return;
    }

    inAttesaClickAccuse = true;
    if (campo) {
        campo.classList.add('in-attesa-accuse');
    }

    const item = codaAccuseDaMostrare.shift();
    if (!sc) {
        mostraProssimaAccusa();
        return;
    }

    const nomeG = (item.g === 0 ? TRESSETTE_LANG.tu : nomiGiocatori[item.g].nome);
    const testoTitolo = (item.g === 0)
        ? TRESSETTE_LANG.dichiariAccusa(item.nome, item.punti)
        : TRESSETTE_LANG.dichiaraAccusa(nomeG, item.nome, item.punti);

    let html = '<div class="showcase-accusa-box">';
    html += '  <div class="showcase-accusa-titolo">' + testoTitolo + '</div>';
    html += '  <div class="showcase-accusa-carte" id="showcase-accusa-carte-cont"></div>';
    html += '  <div class="showcase-accusa-prompt">' + TRESSETTE_LANG.cliccaPerContinuareAccusa + '</div>';
    html += '</div>';

    sc.innerHTML = html;
    sc.style.display = 'flex';
    sc.onclick = (e) => {
        e.stopPropagation();
        mostraProssimaAccusa();
    };

    const contCarte = document.getElementById('showcase-accusa-carte-cont');
    if (contCarte && Array.isArray(item.carte)) {
        item.carte.forEach(c => {
            const el = elementoCarta(c, false, false);
            contCarte.appendChild(el);
        });
    }

    riproduciAudio('sounds/scala40/cardplace1.mp3');
}

// === SEGNALI DI COPPIA (BUSSO, STRISCIO, VOLO) ===
function selezionaSegnaleUI(tipo) {
    if (!segnaliAttivi || varianteGioco !== 'tressette' || modalitaGiocatori !== 4) return;
    if (partitaFinita || animando || turno !== 0 || tavolo.length > 0 || inAttesaClickAccuse || inAttesaClickFinePresa) return;
    segnaleSelezionato = (segnaleSelezionato === tipo) ? null : tipo;
    aggiornaBarraSegnaliUI();
}

function aggiornaBarraSegnaliUI() {
    const barra = document.getElementById('barra-segnali');
    if (!barra) return;
    const visibile = (
        segnaliAttivi &&
        varianteGioco === 'tressette' &&
        modalitaGiocatori === 4 &&
        turno === 0 &&
        tavolo.length === 0 &&
        !animando &&
        !partitaFinita &&
        !inAttesaClickAccuse &&
        !inAttesaClickFinePresa
    );
    barra.style.display = visibile ? 'flex' : 'none';
    if (!visibile) {
        segnaleSelezionato = null;
    }
    barra.querySelectorAll('.btn-segnale').forEach(btn => {
        btn.classList.toggle('attivo', btn.getAttribute('data-segnale') === segnaleSelezionato);
    });
}

function mostraSegnaleBubble(g, tipo, conAudio) {
    if (!tipo || !conAudio) return;
    if (tipo === 'busso') riproduciAudio('sounds/teck.wav');
    else if (tipo === 'striscio') riproduciAudio('sounds/scala40/cardslide1.mp3');
    else if (tipo === 'volo') riproduciAudio('sounds/scala40/cardslide5.mp3');
}

function nascondiTuttiSegnaliUI() {
    // Il badge del segnale viene renderizzato direttamente sullo slot della carta in renderTutto()
}

// === INTELLIGENZA ARTIFICIALE ESPERTA (CHITARRELLA + MEMORIA + PIMC FINALE) ===
const ORDINE_FORZA_NUMERI = [3, 2, 1, 10, 9, 8, 7, 6, 5, 4];

function scegliCartaAI(g) {
    const legali = carteGiocabili(g);
    if (legali.length === 1) return legali[0];

    if (varianteGioco === 'ciapano') {
        return scegliCartaCiapano(g, legali);
    } else {
        return scegliCartaTressette(g, legali);
    }
}

// Calcola quante carte del seme di 'carta' con forza superiore non sono ancora state viste
function quanteCarteSuperioriFuori(carta, mioG) {
    if (!carta) return 99;
    const suit = carta.suit;
    const forza = FORZA_TRESSETTE[carta.number];
    let nonViste = 0;
    for (let i = 0; i < ORDINE_FORZA_NUMERI.length; i++) {
        const num = ORDINE_FORZA_NUMERI[i];
        if (FORZA_TRESSETTE[num] <= forza) break;
        const giaUscita =
            cartePrese.some(prese => (prese || []).some(c => c.suit === suit && c.number === num)) ||
            tavolo.some(t => t.carta.suit === suit && t.carta.number === num) ||
            (typeof mioG === 'number' && mani[mioG] && mani[mioG].some(c => c.suit === suit && c.number === num));
        if (!giaUscita) nonViste++;
    }
    return nonViste;
}

// Ricostruisce tutta la conoscenza legale (senza mai guardare le mani altrui)
function aiAnalizzaStato(g) {
    const nG = modalitaGiocatori;
    const mioMano = mani[g] || [];
    const viste = new Set();
    const vuoti = Array.from({ length: nG }, () => ({ F: false, Q: false, C: false, P: false }));
    const semiAperti = Array.from({ length: nG }, () => []);
    const bussati = Array.from({ length: nG }, () => new Set());
    const strisciati = Array.from({ length: nG }, () => new Set());
    const carteConosciute = Array.from({ length: nG }, () => new Set());
    const terziPresi = Array(nG).fill(0);
    const assiPresi = Array(nG).fill(0);
    const pezzePrese = Array(nG).fill(0);

    // 1. Carte nella mia mano
    for (const c of mioMano) viste.add(c.id);

    // 2. Prese storiche: vuoti, aperture di seme, carte giocate e punti presi
    for (const presa of storicoPrese) {
        const ls = presa.leadSuit;
        if (presa.giocata.length > 0) {
            const opener = presa.giocata[0];
            semiAperti[opener.g].push({ suit: ls, number: opener.number, segnale: presa.segnale || null });
            if (presa.segnale === 'volo') vuoti[opener.g][ls] = true;
            else if (presa.segnale === 'busso') bussati[opener.g].add(ls);
            else if (presa.segnale === 'striscio') strisciati[opener.g].add(ls);
        }
        for (const item of presa.giocata) {
            const id = item.number + '_' + item.suit;
            viste.add(id);
            if (item.suit !== ls) {
                vuoti[item.g][ls] = true;
            }
            const t = TERZI_CARTA[item.number] || 0;
            terziPresi[presa.vincitore] += t;
            if (item.number === 1) assiPresi[presa.vincitore]++;
            else if (t === 1) pezzePrese[presa.vincitore]++;
        }
    }

    // Fallback se cartePrese contiene carte (es. snapshot legacy)
    for (let p = 0; p < nG; p++) {
        for (const c of (cartePrese[p] || [])) viste.add(c.id);
    }

    // 3. Tavolo corrente
    let segnaleTavolo = null;
    if (tavolo.length > 0) {
        const ls = tavolo[0].carta.suit;
        segnaleTavolo = tavolo[0].segnale || null;
        semiAperti[tavolo[0].g].push({ suit: ls, number: tavolo[0].carta.number, segnale: segnaleTavolo });
        if (segnaleTavolo === 'volo') vuoti[tavolo[0].g][ls] = true;
        else if (segnaleTavolo === 'busso') bussati[tavolo[0].g].add(ls);
        else if (segnaleTavolo === 'striscio') strisciati[tavolo[0].g].add(ls);
        for (const item of tavolo) {
            viste.add(item.carta.id);
            if (item.carta.suit !== ls) {
                vuoti[item.g][ls] = true;
            }
        }
    }

    // 4. Carte note tramite Accuse pubbliche (Napoli / Bongioco)
    if (accuseAttive && varianteGioco === 'tressette') {
        for (let sq = 0; sq < 2; sq++) {
            for (const acc of (accuseSmazzata[sq] || [])) {
                if (acc.g === g) continue;
                if (Array.isArray(acc.carteIds)) {
                    for (const cid of acc.carteIds) {
                        if (!viste.has(cid)) {
                            carteConosciute[acc.g].add(cid);
                        }
                    }
                }
            }
        }
    }

    // 5. Carte non viste per seme (ordinate dalla più forte alla più debole)
    const rimasteFuori = { F: [], Q: [], C: [], P: [] };
    for (const s of SEMI) {
        for (const num of ORDINE_FORZA_NUMERI) {
            if (!viste.has(num + '_' + s)) {
                rimasteFuori[s].push(num);
            }
        }
    }

    // 6. Conteggio della mia mano per seme
    const miePerSeme = { F: [], Q: [], C: [], P: [] };
    for (const c of mioMano) miePerSeme[c.suit].push(c);
    for (const s of SEMI) {
        miePerSeme[s].sort((a, b) => FORZA_TRESSETTE[b.number] - FORZA_TRESSETTE[a.number]);
    }

    // Giocatori che devono ancora giocare nella presa corrente
    const daGiocare = [];
    if (tavolo.length > 0) {
        const ultimoG = tavolo[tavolo.length - 1].g;
        const mancanti = nG - tavolo.length;
        for (let k = 1; k <= mancanti; k++) {
            const p = (ultimoG + k) % nG;
            if (p !== g) daGiocare.push(p);
        }
    }

    const compagno = (nG === 4 && varianteGioco === 'tressette') ? (g + 2) % 4 : -1;
    const avversari = [];
    for (let p = 0; p < nG; p++) {
        if (p !== g && p !== compagno) avversari.push(p);
    }

    return {
        g,
        nG,
        compagno,
        avversari,
        viste,
        vuoti,
        semiAperti,
        bussati,
        strisciati,
        segnaleTavolo,
        carteConosciute,
        rimasteFuori,
        miePerSeme,
        daGiocare,
        terziPresi,
        assiPresi,
        pezzePrese,
        maniRimaste: mioMano.length
    };
}

function aiSuperioriFuori(suit, number, info) {
    const f = FORZA_TRESSETTE[number];
    let cnt = 0;
    const arr = info.rimasteFuori[suit];
    for (let i = 0; i < arr.length; i++) {
        if (FORZA_TRESSETTE[arr[i]] > f) cnt++;
        else break;
    }
    return cnt;
}

// Verifica se tutti gli avversari che devono ancora giocare in questa presa sono sicuramente vuoti
function aiAvversariDietroVuoti(suit, info) {
    const avvDietro = info.daGiocare.filter(p => p !== info.compagno);
    if (avvDietro.length === 0) return true;
    return avvDietro.every(p => info.vuoti[p][suit]);
}

// Verifica se un giocatore specifico ha una carta superiore nota (dalle Accuse)
function aiAvversarioDietroHaSuperioreNota(suit, number, info) {
    const f = FORZA_TRESSETTE[number];
    const avvDietro = info.daGiocare.filter(p => p !== info.compagno);
    for (const p of avvDietro) {
        for (const cid of info.carteConosciute[p]) {
            const [nStr, s] = cid.split('_');
            if (s === suit && FORZA_TRESSETTE[parseInt(nStr, 10)] > f) return true;
        }
    }
    return false;
}

// Verifica se la presa attuale del compagno è sicura al 100%
function aiPresaCompagnoSicura(cartaVincente, info) {
    if (tavolo.length === info.nG - 1) return true; // Siamo gli ultimi a giocare
    if (aiSuperioriFuori(cartaVincente.suit, cartaVincente.number, info) === 0) return true;
    if (aiAvversariDietroVuoti(cartaVincente.suit, info)) return true;
    // Se tutte le carte superiori non viste sono conosciute in mano al compagno (impossibile se già giocato)
    return false;
}

// Valuta quanto è vulnerabile un Asso nella propria mano (più alto = più urgente scaricarlo al compagno)
function aiVulnerabilitaAsso(carta, info) {
    const s = carta.suit;
    const sup = aiSuperioriFuori(s, 1, info); // quanti tra 3 e 2 sono fuori (0, 1, 2)
    if (sup === 0) return -10; // Asso franco! Vince da solo, non scaricarlo se hai altri Assi vulnerabili
    const mie = info.miePerSeme[s];
    const haTre = mie.some(c => c.number === 3);
    const haDue = mie.some(c => c.number === 2);
    if (haTre && haDue) return -8; // Napoli / 3-2-1: super protetto
    const len = mie.length;
    let score = sup * 10; // 2 superiori fuori è più pericoloso di 1
    if (len === 1) score += 25;      // Asso secco: altissimo rischio!
    else if (len === 2) score += 12; // Asso secondo
    else if (len === 3) score += 4;
    if (haTre) score -= 8;
    // Se gli avversari hanno già giocato/aperto quel seme (o bussato!), ancora più urgente salvarlo
    if (info.avversari.some(a => info.semiAperti[a].some(x => x.suit === s))) score += 6;
    if (info.avversari.some(a => info.bussati[a].has(s))) score += 10;
    return score;
}

// Sceglie se l'AI deve accompagnare la propria carta d'apertura con un segnale (Busso / Striscio / Volo)
function aiScegliSegnale(g, carta) {
    if (!segnaliAttivi || varianteGioco !== 'tressette' || modalitaGiocatori !== 4) return null;
    if (tavolo.length > 0 || !carta) return null;
    const info = aiAnalizzaStato(g);
    if (info.maniRimaste <= 1) return null; // Ultima carta: nessun segnale utile

    const s = carta.suit;
    const mie = info.miePerSeme[s];
    const len = mie.length;
    const rimasteFuoriSeme = info.rimasteFuori[s].length;
    const compagnoVuoto = (info.compagno >= 0 && info.vuoti[info.compagno][s]);

    // 1. VOLO: è l'ultima carta che ho di questo seme (e ne restano almeno 2 fuori)
    if (len === 1) {
        if (rimasteFuoriSeme >= 2) return 'volo';
        return null;
    }

    const ha3 = mie.some(x => x.number === 3);
    const ha2 = mie.some(x => x.number === 2);
    const ha1 = mie.some(x => x.number === 1);

    // 2. BUSSO: chiedo al compagno la migliore e di tornare in questo seme
    if (!compagnoVuoto && rimasteFuoriSeme >= 2) {
        const dueFranco = ha2 && aiSuperioriFuori(s, 2, info) === 0;
        // 3+Asso (cerco il 2 o forzo), 3+2 (cerco l'Asso/pulisco), 3 lungo, o 2 franco + Asso
        if ((ha3 && ha1 && !ha2) ||
            (ha3 && ha2 && rimasteFuoriSeme >= 3) ||
            (ha3 && len >= 3 && (carta.number === 3 || carta.number <= 7)) ||
            (dueFranco && ha1 && len >= 2)) {
            return 'busso';
        }
    }

    // 3. STRISCIO: ho altre carte di questo seme, ma nessun onore maggiore (né 3, né 2, né Asso)
    if (len >= 2 && !ha3 && !ha2 && !ha1 && carta.number >= 4 && carta.number <= 7 && rimasteFuoriSeme >= 2) {
        return 'striscio';
    }

    return null;
}

// === SOLVER PIMC + ALPHA-BETA PER IL FINALE DI TRESSETTE (ULTIME 4 PRESE) ===
function aiDeterminizzaMani(g, info) {
    const nG = 4;
    const altri = [0, 1, 2, 3].filter(p => p !== g);
    const targetLen = altri.map(p => (mani[p] || []).length);

    // Raccogli tutte le carte non viste
    const pool = [];
    for (const s of SEMI) {
        for (const num of info.rimasteFuori[s]) {
            pool.push({ suit: s, number: num, id: num + '_' + s });
        }
    }

    // Prova fino a 12 tentativi di campionamento coerente con vuoti e carte note
    for (let tent = 0; tent < 12; tent++) {
        const assegnate = [[], [], [], []];
        assegnate[g] = mani[g].map(c => ({ suit: c.suit, number: c.number, id: c.id }));
        const usate = new Set();

        // 1. Assegna carte conosciute (da Accuse)
        let ok = true;
        for (const p of altri) {
            for (const cid of info.carteConosciute[p]) {
                const card = pool.find(c => c.id === cid);
                if (card && !usate.has(cid)) {
                    if (assegnate[p].length >= (mani[p] || []).length) { ok = false; break; }
                    assegnate[p].push(card);
                    usate.add(cid);
                }
            }
            if (!ok) break;
        }
        if (!ok) continue;

        // 2. Carte rimanenti da distribuire, ordinando prima i semi più vincolati (più vuoti)
        const restanti = pool.filter(c => !usate.has(c.id));
        // Mescola restanti
        for (let i = restanti.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [restanti[i], restanti[j]] = [restanti[j], restanti[i]];
        }
        // Ordina per numero di giocatori che possono riceverle (most constrained first)
        restanti.sort((a, b) => {
            let ca = 0, cb = 0;
            for (let k = 0; k < 3; k++) {
                const p = altri[k];
                if (!info.vuoti[p][a.suit]) ca++;
                if (!info.vuoti[p][b.suit]) cb++;
            }
            return ca - cb;
        });

        for (const card of restanti) {
            // Trova candidati con spazio libero e non vuoti in quel seme
            const cand = [];
            for (let k = 0; k < 3; k++) {
                const p = altri[k];
                if (assegnate[p].length < targetLen[k] && !info.vuoti[p][card.suit]) {
                    cand.push(p);
                }
            }
            if (cand.length === 0) {
                ok = false;
                break;
            }
            // Scegli casualmente ponderato per slot residui
            let totSlot = 0;
            for (const p of cand) totSlot += ((mani[p] || []).length - assegnate[p].length);
            let r = Math.random() * totSlot;
            let scelto = cand[0];
            for (const p of cand) {
                r -= ((mani[p] || []).length - assegnate[p].length);
                if (r <= 0) { scelto = p; break; }
            }
            assegnate[scelto].push(card);
        }

        if (ok) return assegnate;
    }

    // Fallback rilassato (ignora vuoti se qualche vincolo estremo non è risolvibile in 12 tentativi)
    const fallback = [[], [], [], []];
    fallback[g] = mani[g].map(c => ({ suit: c.suit, number: c.number, id: c.id }));
    for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    let idx = 0;
    for (const p of altri) {
        const len = (mani[p] || []).length;
        for (let k = 0; k < len && idx < pool.length; k++) {
            fallback[p].push(pool[idx++]);
        }
    }
    return fallback;
}

function aiAlphaBetaTressette(hands, trick, turn, myTeam, assiTeam, pezzeTeam, alpha, beta) {
    // Se la presa sul tavolo è completa (4 carte), risolvila
    if (trick.length === 4) {
        const ls = trick[0].carta.suit;
        let best = 0;
        let bestF = FORZA_TRESSETTE[trick[0].carta.number];
        let aAdd = 0, pAdd = 0;
        for (let k = 0; k < 4; k++) {
            const c = trick[k].carta;
            if (c.number === 1) aAdd++;
            else if (TERZI_CARTA[c.number] === 1) pAdd++;
            if (k > 0 && c.suit === ls) {
                const f = FORZA_TRESSETTE[c.number];
                if (f > bestF) { bestF = f; best = k; }
            }
        }
        const winner = trick[best].g;
        const wTeam = winner % 2;
        const nAssi0 = assiTeam[0] + (wTeam === 0 ? aAdd : 0);
        const nAssi1 = assiTeam[1] + (wTeam === 1 ? aAdd : 0);
        const nPezze0 = pezzeTeam[0] + (wTeam === 0 ? pAdd : 0);
        const nPezze1 = pezzeTeam[1] + (wTeam === 1 ? pAdd : 0);

        // Fine smazzata! Calcola punteggio esatto inclusa l'ultima presa (+1 pt)
        if (hands[0].length === 0) {
            const pt0 = nAssi0 + Math.floor(nPezze0 / 3) + (wTeam === 0 ? 1 : 0);
            const pt1 = nAssi1 + Math.floor(nPezze1 / 3) + (wTeam === 1 ? 1 : 0);
            const t0 = nAssi0 * 3 + nPezze0 + (wTeam === 0 ? 3 : 0);
            const t1 = nAssi1 * 3 + nPezze1 + (wTeam === 1 ? 3 : 0);
            const diffPt = (myTeam === 0) ? (pt0 - pt1) : (pt1 - pt0);
            const diffTerzi = (myTeam === 0) ? (t0 - t1) : (t1 - t0);
            return diffPt * 100 + diffTerzi;
        }

        return aiAlphaBetaTressette(
            hands, [], winner, myTeam,
            [nAssi0, nAssi1], [nPezze0, nPezze1],
            alpha, beta
        );
    }

    const hand = hands[turn];
    let moves;
    if (trick.length === 0) {
        moves = hand;
    } else {
        const ls = trick[0].carta.suit;
        const follow = hand.filter(c => c.suit === ls);
        moves = follow.length > 0 ? follow : hand;
    }

    const isMax = (turn % 2) === myTeam;
    let bestVal = isMax ? -100000 : 100000;

    // Move ordering leggero: carte con punti o più forti prima per massimizzare tagli alpha-beta
    const ordered = moves.length > 1
        ? moves.slice().sort((a, b) => FORZA_TRESSETTE[b.number] - FORZA_TRESSETTE[a.number])
        : moves;

    for (let i = 0; i < ordered.length; i++) {
        const card = ordered[i];
        const origIdx = hand.indexOf(card);
        hand.splice(origIdx, 1);
        trick.push({ g: turn, carta: card });

        const nextTurn = (turn + 1) % 4;
        const val = aiAlphaBetaTressette(hands, trick, nextTurn, myTeam, assiTeam, pezzeTeam, alpha, beta);

        trick.pop();
        hand.splice(origIdx, 0, card);

        if (isMax) {
            if (val > bestVal) bestVal = val;
            if (bestVal > alpha) alpha = bestVal;
            if (beta <= alpha) break;
        } else {
            if (val < bestVal) bestVal = val;
            if (bestVal < beta) beta = bestVal;
            if (beta <= alpha) break;
        }
    }
    return bestVal;
}

function aiRisolviFinalePIMC(g, legali, info) {
    const myTeam = g % 2;
    const assiBase = [
        info.assiPresi[0] + info.assiPresi[2],
        info.assiPresi[1] + info.assiPresi[3]
    ];
    const pezzeBase = [
        info.pezzePrese[0] + info.pezzePrese[2],
        info.pezzePrese[1] + info.pezzePrese[3]
    ];

    const numCampioni = (info.maniRimaste === 4) ? 16 : 24;
    const somme = new Array(legali.length).fill(0);

    for (let s = 0; s < numCampioni; s++) {
        const simHands = aiDeterminizzaMani(g, info);
        for (let m = 0; m < legali.length; m++) {
            const card = legali[m];
            const hCopy = simHands.map(h => h.slice());
            const idx = hCopy[g].findIndex(c => c.id === card.id);
            if (idx === -1) continue;
            const played = hCopy[g].splice(idx, 1)[0];
            const simTrick = tavolo.map(t => ({ g: t.g, carta: { suit: t.carta.suit, number: t.carta.number, id: t.carta.id } }));
            simTrick.push({ g: g, carta: played });
            const nextTurn = (g + 1) % 4;
            const val = aiAlphaBetaTressette(hCopy, simTrick, nextTurn, myTeam, assiBase, pezzeBase, -100000, 100000);
            somme[m] += val;
        }
    }

    let bestIdx = 0;
    for (let m = 1; m < legali.length; m++) {
        if (somme[m] > somme[bestIdx]) bestIdx = m;
    }
    return legali[bestIdx];
}

// === MOTORE ESPERTO PER TRESSETTE CLASSICO (2v2) ===
function scegliCartaTressette(g, legali) {
    const info = aiAnalizzaStato(g);

    // Nelle ultime 4 prese (4 o meno carte in mano) in 4 giocatori: solver esatto PIMC + Alpha-Beta!
    if (modalitaGiocatori === 4 && info.maniRimaste <= 4) {
        return aiRisolviFinalePIMC(g, legali, info);
    }

    const leadSuit = tavolo.length > 0 ? tavolo[0].carta.suit : null;
    const sq = squadraDi(g);

    // =========================================================================
    // 1. APERTURA DI MANO (Primo di mano) — Principi di Chitarrella
    // =========================================================================
    if (!leadSuit) {
        let bestCard = legali[0];
        let bestScore = -1e9;

        // Individua i semi che il compagno ha aperto in precedenza (invito implicito)
        const semiCompagno = new Set();
        if (info.compagno >= 0) {
            for (const ap of info.semiAperti[info.compagno]) {
                semiCompagno.add(ap.suit);
            }
        }
        // Semi aperti dagli avversari
        const semiAvversari = new Set();
        for (const avv of info.avversari) {
            for (const ap of info.semiAperti[avv]) semiAvversari.add(ap.suit);
        }

        for (const c of legali) {
            const s = c.suit;
            const mie = info.miePerSeme[s];
            const len = mie.length;
            const sup = aiSuperioriFuori(s, c.number, info);
            const rimasteFuoriSeme = info.rimasteFuori[s].length;
            const compagnoVuoto = (info.compagno >= 0 && info.vuoti[info.compagno][s]);
            const avvVuotiCnt = info.avversari.filter(a => info.vuoti[a][s]).length;
            const ha3 = mie.some(x => x.number === 3);
            const ha2 = mie.some(x => x.number === 2);
            const ha1 = mie.some(x => x.number === 1);

            let score = 0;

            // A) Carte franche (imbattibili: 0 superiori fuori)
            if (sup === 0) {
                if (c.number === 1) {
                    // Asso franco: incassare 1 punto garantito!
                    score += 55;
                    if (compagnoVuoto) score += 10; // Il compagno può scaricare punti!
                } else if (c.number === 3) {
                    if (ha2 && ha1) {
                        // Napoli / 3-2-1: incassa il 3 per sfoltire gli avversari
                        score += 52;
                    } else if (ha2) {
                        // 3 + 2: ottimo per incassare e mantenere il controllo
                        score += 46;
                    } else if (len >= 4) {
                        // Regola del palo forte (3 quarto/quinto): sfoltisci!
                        score += 42;
                    } else if (len === 3 && !ha1) {
                        score += 24;
                    } else if (compagnoVuoto && rimasteFuoriSeme >= 2) {
                        // Compagno vuoto: incassa il 3 così il compagno scarica un Asso/figura!
                        score += 48;
                    } else {
                        // 3 corto (es. 3 secco o 3-x): meglio tenerlo per catturare Assi/2 avversari!
                        score += 8;
                    }
                } else if (c.number === 2) {
                    // 2 franco (il 3 è già uscito!)
                    score += 44;
                    if (compagnoVuoto) score += 12;
                } else {
                    // Figura o scartina franca (tutti i pezzi sopra già usciti)
                    score += 38;
                    if (compagnoVuoto) score += 10;
                }
            }

            // B) Divieto di ribussare (mai uscire di 2 col 3 ancora fuori!)
            if (c.number === 2 && sup > 0) {
                score -= 48;
                if (len === 1) score -= 25; // 2 secco ancora peggio
            }

            // C) Mai aprire di Asso non franco!
            if (c.number === 1 && sup > 0) {
                score -= 60;
                if (len === 1) score -= 20;
            }

            // D) Palo secco (Chitarrella: mai aprire di palo secco, specie se scartina/figura)
            if (len === 1 && sup > 0) {
                score -= 28;
            }

            // E) Apertura sotto i pezzi / palo lungo con cartina bassa (4, 5, 6, 7)
            if (c.number >= 4 && c.number <= 7) {
                // Uscita pulita da un palo lungo
                score += 18 + Math.min(len, 4) * 5;
                // Preferisci la scartina più bassa per non sprecare il 7
                score += (8 - c.number) * 0.8;

                // Se ho 3 + Asso + cartine (senza 2): uscire basso invita il compagno a mettere il 2 o forzare gli avversari!
                if (ha3 && ha1 && !ha2 && len >= 3) score += 14;
                // Se ho 3 + cartine (len >= 3): buona apertura d'invito
                else if (ha3 && len >= 3) score += 8;
                // Evita di aprire un seme dove ho un Asso o 2 vulnerabile (len === 2, es. Asso-4 o 2-4)
                if (len === 2 && (ha1 || ha2) && !ha3) score -= 22;
                // Se ho Asso protetto (len >= 3 senza 3), aprire il seme rischia di far cadere l'Asso
                if (ha1 && !ha3 && !ha2 && len <= 3) score -= 12;
            }

            // F) Figure (Fante, Cavallo, Re) non franche in apertura
            if ([8, 9, 10].includes(c.number) && sup > 0) {
                // Evita di regalare 1/3 di punto in apertura se hai scartine sicure
                score -= 10;
                score -= (c.number - 8) * 2; // meglio Fante che Re se costretto
                if (len >= 3 && !ha1 && !ha2) score += 6;
            }

            // G) Gioco di coppia: ritornare nel seme aperto o BUSSATO dal compagno!
            const compBussato = (info.compagno >= 0 && info.bussati[info.compagno].has(s));
            const compStrisciato = (info.compagno >= 0 && info.strisciati[info.compagno].has(s));
            const avvBussato = info.avversari.some(a => info.bussati[a].has(s));
            if (compBussato && !compagnoVuoto) {
                // Il compagno ha BUSSATO in questo seme: priorità assoluta a ritornarci!
                if (c.number >= 4 && c.number <= 7) score += 36;
                else if ([8, 9, 10].includes(c.number)) score += 26;
                else if (sup === 0) score += 22;
                else score += 14;
            } else if (semiCompagno.has(s) && !compagnoVuoto && !compStrisciato) {
                if (c.number >= 4 && c.number <= 7) score += 20;
                else if ([8, 9, 10].includes(c.number)) score += 14;
                else if (sup === 0) score += 10;
            }
            if (compStrisciato && sup > 0) score -= 12;
            if (avvBussato && sup > 0) score -= 18;

            // H) Penalità se gli avversari sono vuoti (non regalare piombi/scarti facili) o se il compagno è vuoto su carta non franca
            if (avvVuotiCnt > 0 && sup > 0) score -= avvVuotiCnt * 14;
            if (avvVuotiCnt === 2 && sup === 0 && c.number !== 1 && !compagnoVuoto) score -= 8;
            if (compagnoVuoto && sup > 0) score -= 18;
            if (semiAvversari.has(s) && sup > 0) score -= 8;

            // Se non ci sono più carte di quel seme fuori, uscire con una carta lì non prende nulla di utile (solo 0 punti)
            if (rimasteFuoriSeme === 0) {
                score -= 24;
            }

            if (score > bestScore) {
                bestScore = score;
                bestCard = c;
            }
        }
        return bestCard;
    }

    const iv = idxVincente();
    const vincitoreAttuale = tavolo[iv].g;
    const cartaVincente = tavolo[iv].carta;
    const compagnoStaVincendo = (modalitaGiocatori === 4 && squadraDi(vincitoreAttuale) === sq);
    const pos = tavolo.length; // 1 = 2° di mano, 2 = 3° di mano, 3 = 4° di mano
    const ptInGioco = terziTavolo();

    // =========================================================================
    // 2. RISPOSTA A SEME (Obbligo di palo)
    // =========================================================================
    const haSeme = (legali[0].suit === leadSuit);
    if (haSeme) {
        const migliori = legali.filter(c => FORZA_TRESSETTE[c.number] > FORZA_TRESSETTE[cartaVincente.number]);
        const scartine = legali.filter(c => c.number >= 4 && c.number <= 7);
        const figure = legali.filter(c => [8, 9, 10].includes(c.number));

        if (compagnoStaVincendo) {
            const presaSicura = aiPresaCompagnoSicura(cartaVincente, info);

            if (presaSicura) {
                // Presa sicura del compagno: carica punti senza sprecare carte vincenti (3 o 2)!
                const asso = legali.find(c => c.number === 1);
                if (asso) return asso; // 1 punto intero salvato!

                // Tra le figure (8, 9, 10), regala SEMPRE la più debole (Fante -> Cavallo -> Re)
                if (figure.length > 0) {
                    figure.sort((a, b) => FORZA_TRESSETTE[a.number] - FORZA_TRESSETTE[b.number]);
                    return figure[0];
                }

                // Se ho un 2 e NON ho figure: scarica il 2 solo se non è franco o non ci sono più carte del seme fuori
                const due = legali.find(c => c.number === 2);
                if (due && (aiSuperioriFuori(leadSuit, 2, info) > 0 || info.rimasteFuori[leadSuit].length <= 1)) {
                    return due;
                }

                // Altrimenti liscia la carta più bassa
                legali.sort((a, b) => FORZA_TRESSETTE[a.number] - FORZA_TRESSETTE[b.number]);
                return legali[0];
            }

            // Compagno sta vincendo MA siamo 3° di mano e il 4° avversario può ancora superare!
            // Regola di Chitarrella: "Al compagno che bussa dai sempre la migliore"
            const compagnoHaBussatoOra = (info.segnaleTavolo === 'busso' && tavolo[0].g === info.compagno);
            if (compagnoHaBussatoOra && migliori.length > 0) {
                // Il compagno ha bussato! Dagli la tua carta più forte (3, 2, Asso se non esposto a superiore nota)
                const ordMigl = migliori.slice().sort((a, b) => FORZA_TRESSETTE[b.number] - FORZA_TRESSETTE[a.number]);
                const top = ordMigl[0];
                if (top.number !== 1 || !aiAvversarioDietroHaSuperioreNota(leadSuit, 1, info)) {
                    return top;
                }
                if (ordMigl.length > 1) return ordMigl[1];
            }
            if (migliori.length > 0) {
                const cartaFranca = migliori.find(c => aiSuperioriFuori(leadSuit, c.number, info) === 0);
                const compGiocoBasso = FORZA_TRESSETTE[cartaVincente.number] <= FORZA_TRESSETTE[10]; // Re o inferiore

                // Se il compagno ha aperto basso (o ci sono già punti) e noi abbiamo la carta franca (3 o 2 franco): prendi e assicurati la presa!
                if (cartaFranca && (compGiocoBasso || ptInGioco >= 2)) {
                    return cartaFranca;
                }

                // Se il compagno ha giocato una scartina e noi abbiamo un 2 (con solo il 3 fuori) e c'è almeno 1 terzo in gioco
                const due = migliori.find(c => c.number === 2);
                if (due && FORZA_TRESSETTE[cartaVincente.number] <= FORZA_TRESSETTE[7] && !aiAvversarioDietroHaSuperioreNota(leadSuit, 2, info)) {
                    if (ptInGioco >= 2) return due;
                }
            }

            // Altrimenti liscia con la scartina più bassa (mai regalare Asso/2 su presa incerta)
            if (scartine.length > 0) {
                scartine.sort((a, b) => FORZA_TRESSETTE[a.number] - FORZA_TRESSETTE[b.number]);
                return scartine[0];
            }
            if (figure.length > 0) {
                figure.sort((a, b) => FORZA_TRESSETTE[a.number] - FORZA_TRESSETTE[b.number]);
                return figure[0];
            }
            legali.sort((a, b) => FORZA_TRESSETTE[a.number] - FORZA_TRESSETTE[b.number]);
            return legali[0];
        }

        // --- AVVERSARIO STA VINCENDO ---
        if (migliori.length > 0) {
            migliori.sort((a, b) => FORZA_TRESSETTE[a.number] - FORZA_TRESSETTE[b.number]);

            // 4° di mano: informazione completa!
            if (pos === modalitaGiocatori - 1) {
                if (ptInGioco >= 1) {
                    // Se possiamo prendere con l'Asso (e nessuno gioca dopo!), incassiamo l'Asso + i punti sul tavolo!
                    const asso = migliori.find(c => c.number === 1);
                    if (asso) return asso;
                    // Altrimenti prendi con la minima vincente
                    return migliori[0];
                } else {
                    // 0 terzi sul tavolo: prendi solo se costa poco (scartina/figura) o se è un Asso (incassi 1 punto gratis!)
                    const asso = migliori.find(c => c.number === 1);
                    if (asso) return asso;
                    const economica = migliori.find(c => FORZA_TRESSETTE[c.number] <= FORZA_TRESSETTE[10]);
                    if (economica) return economica;
                    // Non sprecare un 3 o un 2 per 0 punti, liscia basso
                }
            }

            // 2° di mano: "Secondo sta basso", tranne se l'avversario ha giocato un Asso/carico pesante da catturare!
            if (pos === 1) {
                const cartaFranca = migliori.find(c => aiSuperioriFuori(leadSuit, c.number, info) === 0);
                if (cartaVincente.number === 1) {
                    // L'avversario ha giocato l'Asso! Catturalo subito con il 2 o il 3!
                    if (cartaFranca) return cartaFranca;
                    return migliori[0];
                }
                if (cartaVincente.number === 2 && cartaFranca) {
                    // L'avversario ha ribussato di 2: puniscilo con il 3!
                    return cartaFranca;
                }
                if (cartaVincente.number === 10 && cartaFranca && info.maniRimaste <= 6) {
                    return cartaFranca;
                }
                // Altrimenti in 2° di mano stai basso e lascia lavorare il compagno in 3°!
            }

            // 3° di mano (avversario 2° ha superato il compagno 1°):
            if (pos === 2) {
                const cartaFranca = migliori.find(c => aiSuperioriFuori(leadSuit, c.number, info) === 0);
                const avv4Vuoto = aiAvversariDietroVuoti(leadSuit, info);
                const compagnoHaBussatoOra = (info.segnaleTavolo === 'busso' && tavolo[0].g === info.compagno);

                if (avv4Vuoto) {
                    // Il 4° è vuoto! È come essere ultimi di mano!
                    const asso = migliori.find(c => c.number === 1);
                    if (asso) return asso;
                    if (ptInGioco >= 1) return migliori[0];
                }

                // Se il compagno ha BUSSATO ora: ubbidisci giocando la migliore vincente (es. 3, 2, o Asso se non suicida)
                if (compagnoHaBussatoOra) {
                    if (cartaFranca) return cartaFranca;
                    const nonAsso = migliori.filter(c => c.number !== 1);
                    if (nonAsso.length > 0) return nonAsso[nonAsso.length - 1];
                    if (!aiAvversarioDietroHaSuperioreNota(leadSuit, 1, info)) return migliori[0];
                }

                // Se c'è un Asso o >= 2 terzi sul tavolo, o abbiamo la carta franca
                if (ptInGioco >= 3) {
                    // C'è un Asso (o 3 pezze) in palio: usa la carta franca per non farti superare, MAI rischiare l'Asso se hai 3/2!
                    if (cartaFranca) return cartaFranca;
                    const nonAsso = migliori.filter(c => c.number !== 1);
                    if (nonAsso.length > 0) return nonAsso[0];
                    // Solo Asso disponibile: giocalo solo se non sappiamo che il 4° ha 3/2
                    if (!aiAvversarioDietroHaSuperioreNota(leadSuit, 1, info) && aiSuperioriFuori(leadSuit, 1, info) <= 1) {
                        return migliori[0];
                    }
                } else if (ptInGioco >= 2) {
                    if (cartaFranca) return cartaFranca;
                    const sicura = migliori.find(c => c.number !== 1 && (c.number !== 2 || aiSuperioriFuori(leadSuit, 2, info) === 0));
                    if (sicura) return sicura;
                } else if (cartaFranca && ptInGioco >= 1 && cartaFranca.number !== 3) {
                    return cartaFranca;
                }
            }
        }

        // Liscio / difesa: scarta la carta meno preziosa possibile (4..7, poi 8, 9, 10, poi 2, 3, Asso)
        if (scartine.length > 0) {
            scartine.sort((a, b) => FORZA_TRESSETTE[a.number] - FORZA_TRESSETTE[b.number]);
            return scartine[0];
        }
        if (figure.length > 0) {
            figure.sort((a, b) => FORZA_TRESSETTE[a.number] - FORZA_TRESSETTE[b.number]);
            return figure[0];
        }
        // Solo onori alti (3, 2, Asso): proteggi l'Asso (1 pt) rispetto a 2 e 3 (1/3 pt)!
        const nonAsso = legali.filter(c => c.number !== 1);
        if (nonAsso.length > 0) {
            nonAsso.sort((a, b) => FORZA_TRESSETTE[a.number] - FORZA_TRESSETTE[b.number]);
            return nonAsso[0];
        }
        return legali[0];
    }

    // =========================================================================
    // 3. SPROVVISTO (PIOMBO / SCARTO) — Scarto strategico
    // =========================================================================
    if (compagnoStaVincendo) {
        const presaSicura = aiPresaCompagnoSicura(cartaVincente, info);
        const supFuori = aiSuperioriFuori(cartaVincente.suit, cartaVincente.number, info);

        if (presaSicura) {
            // Presa 100% sicura del compagno: scarica prima gli Assi VULNERABILI!
            const assi = legali.filter(c => c.number === 1);
            if (assi.length > 0) {
                assi.sort((a, b) => aiVulnerabilitaAsso(b, info) - aiVulnerabilitaAsso(a, info));
                // Scarica l'Asso se è vulnerabile, oppure se non è franco (se è franco ma non abbiamo figure, comunque è 1 pt subito sicuro!)
                if (aiVulnerabilitaAsso(assi[0], info) > 0) {
                    return assi[0];
                }
            }

            // Altrimenti scarica una figura debole (Fante -> Cavallo -> Re) che non lasci scoperto un Asso/2
            const figure = legali.filter(c => [8, 9, 10].includes(c.number));
            if (figure.length > 0) {
                figure.sort((a, b) => {
                    const penA = (info.miePerSeme[a.suit].length === 2 && info.miePerSeme[a.suit].some(x => x.number === 1 || x.number === 2)) ? 10 : 0;
                    const penB = (info.miePerSeme[b.suit].length === 2 && info.miePerSeme[b.suit].some(x => x.number === 1 || x.number === 2)) ? 10 : 0;
                    if (penA !== penB) return penA - penB;
                    return FORZA_TRESSETTE[a.number] - FORZA_TRESSETTE[b.number]; // Fante prima di Cavallo e Re
                });
                return figure[0];
            }

            // Se avevamo un Asso franco e nessuna figura, scaricalo se è l'unica cosa con punti? No, un Asso franco vince una presa futura + l'eventuale punto dell'ultima!
            // Controlla se abbiamo un 2 vulnerabile (secco con il 3 fuori)
            const dueVuln = legali.filter(c => c.number === 2 && aiSuperioriFuori(c.suit, 2, info) > 0 && info.miePerSeme[c.suit].length === 1);
            if (dueVuln.length > 0) return dueVuln[0];

        } else if (supFuori === 1 && !aiAvversarioDietroHaSuperioreNota(cartaVincente.suit, cartaVincente.number, info)) {
            // Presa quasi sicura (solo 1 carta superiore fuori): MAI l'Asso, valuta un Fante/Cavallo da seme morto
            const figure = legali.filter(c => [8, 9].includes(c.number));
            if (figure.length > 0 && info.maniRimaste <= 7) {
                figure.sort((a, b) => FORZA_TRESSETTE[a.number] - FORZA_TRESSETTE[b.number]);
                return figure[0];
            }
        }
    }

    // Scarto difensivo (presa avversaria o incerta): scegli la carta meno dannosa preservando la struttura della mano
    const scartine = legali.filter(c => c.number >= 4 && c.number <= 7);
    if (scartine.length > 0) {
        let bestScarto = scartine[0];
        let bestScore = -1e9;
        for (const c of scartine) {
            const s = c.suit;
            const mie = info.miePerSeme[s];
            const len = mie.length;
            const haAssoVuln = mie.some(x => x.number === 1 && aiSuperioriFuori(s, 1, info) > 0);
            const haDueVuln = mie.some(x => x.number === 2 && aiSuperioriFuori(s, 2, info) > 0);
            const haTre = mie.some(x => x.number === 3);

            let score = (8 - c.number) * 1.5; // preferisci scartare 4 rispetto a 7
            // Non scoprire mai un Asso o un 2 vulnerabile!
            if (len === 2 && (haAssoVuln || haDueVuln)) score -= 35;
            else if (len === 3 && haAssoVuln) score -= 12;
            // Creare un vuoto in un seme senza onori è ottimo (permette di piombare punti al compagno!)
            if (len === 1 && !haTre) score += 16;
            // Non accorciare inutilmente il proprio palo lungo col 3
            if (haTre && len >= 3) score -= 10;
            // Se il seme è già finito fuori, scartalo tranquillamente
            if (info.rimasteFuori[s].length === 0) score += 10;

            if (score > bestScore) {
                bestScore = score;
                bestScarto = c;
            }
        }
        return bestScarto;
    }

    // Costretto a scartare una carta con punti agli avversari: minimizza il danno!
    // Ordine di sacrificio: Fante -> Cavallo -> Re -> 2 vulnerabile -> 2 franco -> 3 -> Asso
    const ordineSacrificio = { 8: 1, 9: 2, 10: 3, 2: 4, 3: 5, 1: 6 };
    legali.sort((a, b) => {
        const pa = ordineSacrificio[a.number] || 10;
        const pb = ordineSacrificio[b.number] || 10;
        if (pa !== pb) return pa - pb;
        return aiSuperioriFuori(b.suit, b.number, info) - aiSuperioriFuori(a.suit, a.number, info);
    });
    return legali[0];
}

// === MOTORE ESPERTO PER CIAPANÒ / TRAVERSONE (OBIETTIVO: MINIMIZZARE PENALITÀ) ===
function scegliCartaCiapano(g, legali) {
    const info = aiAnalizzaStato(g);
    const leadSuit = tavolo.length > 0 ? tavolo[0].carta.suit : null;
    const pos = tavolo.length;

    // 1. Rilevamento modalità CAPPOTTO / ANTI-CAPPOTTO
    let minacciaCappotto = -1;
    let giocatoriConPunti = 0;
    let mioTerzi = info.terziPresi[g];
    for (let p = 0; p < info.nG; p++) {
        if (info.terziPresi[p] > 0) giocatoriConPunti++;
    }
    if (giocatoriConPunti === 1) {
        for (let p = 0; p < info.nG; p++) {
            if (p !== g && info.terziPresi[p] >= 10) {
                minacciaCappotto = p; // Un avversario ha preso tutto finora (>= 3+ punti): FERMALO!
            }
        }
    }
    // Se un avversario sta provando il Cappotto e ci sono punti sul tavolo, prendi almeno 1/3 di punto per romperlo!
    if (minacciaCappotto !== -1 && leadSuit) {
        const iv = idxVincente();
        const ptTavolo = terziTavolo();
        const haSeme = (legali[0].suit === leadSuit);
        if (haSeme && tavolo[iv].g === minacciaCappotto && ptTavolo >= 1) {
            const migliori = legali.filter(c => FORZA_TRESSETTE[c.number] > FORZA_TRESSETTE[tavolo[iv].carta.number] && !(assoBastoniSpeciale && c.suit === 'P' && c.number === 1));
            if (migliori.length > 0 && !(assoBastoniSpeciale && tavolo.some(t => t.carta.suit === 'P' && t.carta.number === 1))) {
                migliori.sort((a, b) => FORZA_TRESSETTE[b.number] - FORZA_TRESSETTE[a.number]);
                return migliori[0];
            }
        }
    }

    const assoBastoniFuori = assoBastoniSpeciale && !info.viste.has('1_P');
    const hoAssoBastoni = assoBastoniSpeciale && legali.some(c => c.suit === 'P' && c.number === 1);

    // =========================================================================
    // 1. APERTURA DI MANO (Primo di mano)
    // =========================================================================
    if (!leadSuit) {
        let bestCard = legali[0];
        let bestScore = -1e9;

        for (const c of legali) {
            const s = c.suit;
            const rimasteSeme = info.rimasteFuori[s].length;
            const avvVuoti = info.avversari.filter(a => info.vuoti[a][s]).length;
            const sup = aiSuperioriFuori(s, c.number, info);
            const len = info.miePerSeme[s].length;

            let score = 0;

            // Mai aprire con l'Asso di Bastoni speciale!
            if (assoBastoniSpeciale && s === 'P' && c.number === 1) {
                score -= 200;
            }
            // Se l'Asso di Bastoni è ancora fuori (non in mano nostra):
            if (assoBastoniFuori && s === 'P') {
                if (FORZA_TRESSETTE[c.number] < FORZA_TRESSETTE[1]) {
                    // Ottimo! Uscire sotto l'Asso di Bastoni lo fa uscire in sicurezza!
                    score += 30;
                } else {
                    // Mai uscire di 3 o 2 di Bastoni finché l'Asso di Bastoni è fuori!
                    score -= 90;
                }
            }

            // Preferisci carte basse (tante carte superiori ancora fuori -> qualcun altro prenderà!)
            score += sup * 6;
            score -= FORZA_TRESSETTE[c.number] * 4;
            if (c.number === 1) score -= 22; // Evita di aprire di Asso
            if (TERZI_CARTA[c.number] === 0) score += 14; // Scartine ottime per uscire

            // Evita semi dove gli avversari sono già vuoti (scaricherebbero Assi su di noi!)
            score -= avvVuoti * 18;
            if (rimasteSeme === 0) score -= 30; // Se nessuno ha quel seme, vinciamo di sicuro noi e prendiamo gli scarichi!

            // Creare un vuoto in un seme corto (con carta bassa) è utile per scaricare in futuro
            if (len === 1 && c.number >= 4 && c.number <= 7 && avvVuoti === 0) score += 8;

            // Se ho l'Asso di Bastoni, non aprire di Bastoni se posso aprire un seme corto per crearmi uno scarico
            if (hoAssoBastoni && s === 'P') score -= 25;

            if (score > bestScore) {
                bestScore = score;
                bestCard = c;
            }
        }
        return bestCard;
    }

    const iv = idxVincente();
    const leadCard = tavolo[iv].carta;
    const haSeme = (legali[0].suit === leadSuit);
    const assoBastoniSulTavolo = assoBastoniSpeciale && tavolo.some(t => t.carta.suit === 'P' && t.carta.number === 1);

    // =========================================================================
    // 2. RISPOSTA A SEME
    // =========================================================================
    if (haSeme) {
        const sotto = legali.filter(c => FORZA_TRESSETTE[c.number] < FORZA_TRESSETTE[leadCard.number]);

        if (sotto.length > 0) {
            // Possiamo stare sotto e NON prendere! Liberiamoci della carta più pericolosa che sta sotto!
            if (assoBastoniSpeciale && leadSuit === 'P') {
                const ab = sotto.find(c => c.number === 1);
                if (ab) return ab; // Scarica subito l'Asso di Bastoni sotto il 2 o il 3!
            }
            // Priorità: Asso (1 pt), poi la più alta che sta sotto (2, Re, Cavallo, Fante, 7...)
            sotto.sort((a, b) => {
                if (a.number === 1 && b.number !== 1) return -1;
                if (b.number === 1 && a.number !== 1) return 1;
                return FORZA_TRESSETTE[b.number] - FORZA_TRESSETTE[a.number];
            });
            return sotto[0];
        }

        // Costretto a superare (tutte le carte legali vincono al momento):
        if (pos === info.nG - 1) {
            // 4° di mano: PRENDIAMO COMUNQUE NOI!
            // Regola esperta: liberati della carta PIÙ ALTA/PERICOLOSA (3, 2, Re...) tranne l'Asso di Bastoni!
            const sicure = legali.filter(c => !(assoBastoniSpeciale && c.suit === 'P' && c.number === 1));
            const pool = sicure.length > 0 ? sicure : legali;
            // Se non ci sono punti sul tavolo, liberarsi del 3 o del 2 qui è un affare d'oro;
            // evita però di aggiungere il proprio Asso (1 pt pieno!) se puoi liberarti di un 3 o 2 (1/3 pt)!
            pool.sort((a, b) => {
                const aAsso = (a.number === 1) ? 1 : 0;
                const bAsso = (b.number === 1) ? 1 : 0;
                if (aAsso !== bAsso) return aAsso - bAsso; // 3 e 2 prima dell'Asso!
                return FORZA_TRESSETTE[b.number] - FORZA_TRESSETTE[a.number];
            });
            return pool[0];
        }

        // 2° o 3° di mano costretto a superare:
        // Se l'Asso di Bastoni è sul tavolo (o può arrivare dietro), gioca la minima per sperare che qualcuno dietro superi!
        // Evita comunque di giocare l'Asso di Bastoni per primo se hai alternative
        const senzaAB = legali.filter(c => !(assoBastoniSpeciale && c.suit === 'P' && c.number === 1));
        const pool = senzaAB.length > 0 ? senzaAB : legali;
        if (assoBastoniSulTavolo || (assoBastoniFuori && leadSuit === 'P')) {
            pool.sort((a, b) => FORZA_TRESSETTE[a.number] - FORZA_TRESSETTE[b.number]);
            return pool[0];
        }
        // Altrimenti gioca la minima vincente (così chi gioca dopo potrebbe doverla superare)
        pool.sort((a, b) => FORZA_TRESSETTE[a.number] - FORZA_TRESSETTE[b.number]);
        return pool[0];
    }

    // =========================================================================
    // 3. SPROVVISTO (PIOMBO IN CIAPANÒ): SCARICO MIRATO!
    // =========================================================================
    if (assoBastoniSpeciale) {
        const ab = legali.find(c => c.suit === 'P' && c.number === 1);
        if (ab) return ab; // Bomba da +11 scaricata immediatamente!
    }

    // Valuta il pericolo di ogni carta in mano: scarica la più pericolosa!
    let bestScarico = legali[0];
    let bestDanger = -1e9;
    for (const c of legali) {
        const s = c.suit;
        const len = info.miePerSeme[s].length;
        const basseSotto = info.miePerSeme[s].filter(x => FORZA_TRESSETTE[x.number] < FORZA_TRESSETTE[c.number]).length;
        let danger = 0;

        if (c.number === 1) danger += 100;           // Asso: 1 punto intero di penalità!
        else if (c.number === 3) danger += 75;       // Tre: quasi impossibile non prenderci!
        else if (c.number === 2) danger += 62;       // Due: altissimo rischio di presa
        else if (c.number === 10) danger += 42;      // Re
        else if (c.number === 9) danger += 34;       // Cavallo
        else if (c.number === 8) danger += 28;       // Fante
        else danger += FORZA_TRESSETTE[c.number] * 3; // Scartine alte (7, 6) prima delle basse (4, 5)

        // Se la carta alta NON ha carte basse di protezione nel suo seme, è molto più pericolosa!
        if (FORZA_TRESSETTE[c.number] >= FORZA_TRESSETTE[8]) {
            if (basseSotto === 0) danger += 18;
            else if (basseSotto === 1) danger += 8;
        }
        // Se l'Asso di Bastoni è ancora fuori, liberati di 3 o 2 di Bastoni con massima priorità!
        if (assoBastoniFuori && s === 'P' && (c.number === 3 || c.number === 2)) {
            danger += 45;
        }
        // Scartare l'ultima scartina di un seme crea un vuoto prezioso
        if (c.number >= 4 && c.number <= 7 && len === 1) danger += 10;

        if (danger > bestDanger) {
            bestDanger = danger;
            bestScarico = c;
        }
    }
    return bestScarico;
}

// === GESTIONE PARTITA E DISTRIBUZIONE ===
// La variante per Analytics (sitoPartita, in site.js): gioco e traguardo.
function varianteGA() { return varianteGioco + '/' + targetPunti; }

// Ogni ricarica passa da site.js, che guarda da se' se l'interstitial e'
// abilitato e armato; senza site.js si ricarica e basta.
function ricaricaPagina() {
    if (typeof window.reloadWithInterstitial === 'function') {
        window.reloadWithInterstitial();
    } else {
        location.reload();
    }
}

function avviaNuovaPartita() {
    partitaFinita = false;
    animando = false;
    try { sessionStorage.removeItem('tressette-partita-in-corso'); } catch (e) {}
    if (timerMossaAI) { clearTimeout(timerMossaAI); timerMossaAI = null; }
    undoStack = [];
    smazzataNumero = 1;
    inAttesaClickAccuse = false;
    codaAccuseDaMostrare = [];
    const sc = document.getElementById('showcase-accusa');
    if (sc) {
        sc.style.display = 'none';
        sc.innerHTML = '';
    }
    document.getElementById('campogioco')?.classList.remove('in-attesa-accuse');
    aggiornaStatoUndoUI();

    if (varianteGioco === 'ciapano') {
        puntiTorneo = [0, 0, 0, 0];
    } else {
        puntiTorneo = [0, 0]; // [Noi, Loro]
    }

    totaleCarteTorneo = [0, 0];
    totaleAccuseTorneo = [0, 0];
    accuseSmazzata = [[], []];
    penalitaCarteTorneo = [0, 0, 0, 0];
    penalitaSpecialiTorneo = [0, 0, 0, 0];

    window._modalita4 = (modalitaGiocatori === 4);
    scegliNomi();
    aggiornaTitoloGioco();
    renderStatisticheUI();
    if (window.sitoPartita) window.sitoPartita.inizio(varianteGA());
    iniziaNuovaSmazzata();
}

function aggiornaTitoloGioco() {
    const el = document.getElementById('titolo-gioco');
    if (!el) return;
    if (varianteGioco === 'ciapano') {
        el.innerHTML = TRESSETTE_LANG.titoloCiapano;
    } else {
        el.innerHTML = TRESSETTE_LANG.titoloTressette;
    }
}

function iniziaNuovaSmazzata() {
    if (timerMossaAI) { clearTimeout(timerMossaAI); timerMossaAI = null; }
    undoStack = [];
    inAttesaClickFinePresa = false;
    callbackIncassaPresa = null;
    document.getElementById('campogioco')?.classList.remove('in-attesa-fine-presa');
    inAttesaClickAccuse = false;
    codaAccuseDaMostrare = [];
    const sc = document.getElementById('showcase-accusa');
    if (sc) {
        sc.style.display = 'none';
        sc.innerHTML = '';
    }
    document.getElementById('campogioco')?.classList.remove('in-attesa-accuse');
    aggiornaStatoUndoUI();

    mazzo = creaMazzo();
    mani = [[], [], [], []];
    cartePrese = [[], [], [], []];
    puntiSmazzata = [0, 0, 0, 0];
    pezzeSmazzata = [0, 0, 0, 0];
    accuseSmazzata = [[], []];
    tavolo = [];
    storicoPrese = [];
    carteGiocateIds = {};
    segnaleSelezionato = null;
    nascondiTuttiSegnaliUI();
    aggiornaBarraSegnaliUI();

    if (modalitaGiocatori === 4) {
        // 10 carte a ciascuno dei 4 giocatori (tutte le 40 carte)
        for (let g = 0; g < 4; g++) {
            mani[g] = mazzo.splice(0, 10);
            ordinaMano(mani[g]);
        }
    } else {
        // 2 giocatori: 10 carte a testa, 20 carte nel mazzo tallone
        mani[0] = mazzo.splice(0, 10);
        mani[1] = mazzo.splice(0, 10);
        ordinaMano(mani[0]);
        ordinaMano(mani[1]);
    }

    // Chi apre la prima presa della smazzata
    turno = (smazzataNumero - 1) % modalitaGiocatori;
    primoDiMano = turno;

    impostaMessaggioStato(turno === 0 ? TRESSETTE_LANG.inizioTu : TRESSETTE_LANG.inizioAltro(nomiGiocatori[turno].nome));

    // Rileva e dichiara eventuali accuse all'inizio della smazzata
    if (accuseAttive && varianteGioco === 'tressette') {
        for (let g = 0; g < modalitaGiocatori; g++) {
            const acc = rilevaAccuse(g);
            if (acc.length > 0) {
                acc.forEach(a => {
                    const sq = squadraDi(g);
                    puntiTorneo[sq] += a.punti;
                    totaleAccuseTorneo[sq] += a.punti;
                    accuseSmazzata[sq].push({
                        g: g,
                        tipo: a.tipo,
                        seme: a.seme || null,
                        dettaglio: a.dettaglio,
                        nome: a.nome,
                        punti: a.punti,
                        carteIds: Array.isArray(a.carte) ? a.carte.map(c => c.id) : []
                    });
                    codaAccuseDaMostrare.push({ g: g, tipo: a.tipo, dettaglio: a.dettaglio, nome: a.nome, punti: a.punti, carte: a.carte });
                });
            }
        }
    }

    renderTutto();

    if (codaAccuseDaMostrare.length > 0) {
        mostraProssimaAccusa();
    } else {
        prossimaMossa();
    }
}

function impostaMessaggioStato(msg) {
    const el = document.getElementById('messaggio-stato');
    if (el) el.innerHTML = msg;
}

// Ciclo di gioco: controlla di chi è il turno
function prossimaMossa() {
    if (partitaFinita) return;

    // Se la presa corrente sul tavolo è completa (4 o 2 carte):
    if (tavolo.length === modalitaGiocatori) {
        animando = true;
        aggiornaEvidenzaTurno();
        risolviPresa();
        return;
    }

    if (turno === 0) {
        animando = false;
        impostaMessaggioStato(TRESSETTE_LANG.tuoTurno);
        aggiornaEvidenzaTurno();
        aggiornaStatoUndoUI();
        aggiornaBarraSegnaliUI();
        renderTutto();
        return;
    }

    // Turno di un bot AI
    animando = true;
    aggiornaEvidenzaTurno();
    aggiornaStatoUndoUI();
    aggiornaBarraSegnaliUI();
    const tempoAttesa = 600 + Math.random() * 400;
    if (timerMossaAI) clearTimeout(timerMossaAI);
    timerMossaAI = setTimeout(() => {
        timerMossaAI = null;
        if (partitaFinita) return;
        const carta = scegliCartaAI(turno);
        const segnaleAI = (tavolo.length === 0) ? aiScegliSegnale(turno, carta) : null;
        giocaCarta(turno, carta, segnaleAI);
    }, tempoAttesa);
}

function giocaCarta(g, carta, segnale) {
    const idx = mani[g].indexOf(carta);
    if (idx === -1) return;

    if (g === 0) creaUndoSnapshot();

    const segValido = (tavolo.length === 0 && segnaliAttivi && varianteGioco === 'tressette' && modalitaGiocatori === 4 && segnale) ? segnale : null;
    if (g === 0) segnaleSelezionato = null;

    mani[g].splice(idx, 1);
    tavolo.push({ g: g, carta: carta, segnale: segValido });
    carteGiocateIds[carta.id] = true;

    if (segValido) {
        mostraSegnaleBubble(g, segValido, true);
    } else {
        riproduciAudio('sounds/scala40/cardplace1.mp3');
    }
    aggiornaBarraSegnaliUI();

    // Se la presa non è completa, passa il turno al giocatore successivo
    if (tavolo.length < modalitaGiocatori) {
        turno = (turno + 1) % modalitaGiocatori;
    }

    renderTutto();
    prossimaMossa();
}

function clickCartaGiocatore(carta) {
    if (partitaFinita || animando || turno !== 0 || inAttesaClickFinePresa || inAttesaClickAccuse || tavolo.length >= modalitaGiocatori) return;

    const legali = carteGiocabili(0);
    if (!legali.includes(carta)) {
        // Feedback visivo obbligo di seme
        const leadSuit = tavolo[0].carta.suit;
        const nomeSeme = getNomeSeme(leadSuit);
        impostaMessaggioStato(TRESSETTE_LANG.deveRispondere(nomeSeme));
        riproduciAudio('sounds/teck.wav');
        return;
    }
    const seg = (tavolo.length === 0) ? segnaleSelezionato : null;
    giocaCarta(0, carta, seg);
}

// Risoluzione della presa a tavolo completo
function risolviPresa() {
    const iv = idxVincente();
    const vincitore = tavolo[iv].g;
    const nomeVincitore = (vincitore === 0 ? TRESSETTE_LANG.tu : nomiGiocatori[vincitore].nome);

    // Calcolo terzi della presa
    let terzi = terziTavolo();

    // Se Asso di Bastoni / Asso di Picche nel Ciapanò:
    if (varianteGioco === 'ciapano' && assoBastoniSpeciale) {
        const haBastoni = tavolo.some(t => t.carta.suit === 'P' && t.carta.number === 1);
        if (haBastoni) {
            puntiTorneo[vincitore] += 11;
            penalitaSpecialiTorneo[vincitore] += 11;
            const isFr = (getTemaMazzoAttivo() === 'francesi');
            const nomeAsso = TRESSETTE_LANG.assoSpecialeNome(isFr);
            const msg = (window.currentLang === 'en')
                ? (nomeAsso + ' to ' + nomeVincitore + '! (+11 penalty)')
                : (nomeAsso + ' a ' + nomeVincitore + '! (+11 penalità)');
            mostraBannerAccusa(msg);
        }
    }

    tavolo.forEach(t => cartePrese[vincitore].push(t.carta));
    if (tavolo.length > 0) {
        storicoPrese.push({
            leadSuit: tavolo[0].carta.suit,
            vincitore: vincitore,
            segnale: tavolo[0].segnale || null,
            giocata: tavolo.map(t => ({ g: t.g, suit: t.carta.suit, number: t.carta.number }))
        });
    }

    // Determina mazzetto di destinazione per animazione
    const destId = (modalitaGiocatori === 4 && squadraDi(vincitore) === 0) || vincitore === 0 ? 'mazzetto-tu' : 'mazzetto-loro';

    // Evidenzia carta vincente
    const slotDi = modalitaGiocatori === 2
        ? { 0: 'slot-basso', 1: 'slot-alto' }
        : { 0: 'slot-basso', 1: 'slot-destra', 2: 'slot-alto', 3: 'slot-sinistra' };
    const vincenteSlot = document.getElementById(slotDi[vincitore]);
    if (vincenteSlot && vincenteSlot.querySelector('.carta')) {
        vincenteSlot.querySelector('.carta').classList.add('cartavincente');
    }

    const msgBase = vincitore === 0 ? TRESSETTE_LANG.presaTua(Math.floor(terzi / 3)) : TRESSETTE_LANG.presaDi(nomeVincitore, Math.floor(terzi / 3));
    impostaMessaggioStato(msgBase + ' — ' + TRESSETTE_LANG.cliccaPerContinuare);

    // Attesa del click del giocatore prima di depositare le carte nei mazzetti
    inAttesaClickFinePresa = true;
    const campogiocoEl = document.getElementById('campogioco');
    if (campogiocoEl) campogiocoEl.classList.add('in-attesa-fine-presa');
    aggiornaStatoUndoUI();

    callbackIncassaPresa = () => {
        inAttesaClickFinePresa = false;
        callbackIncassaPresa = null;
        if (campogiocoEl) campogiocoEl.classList.remove('in-attesa-fine-presa');
        aggiornaStatoUndoUI();

        animaPresaVerso(destId, () => {
            tavolo = [];
            nascondiTuttiSegnaliUI();

            // In 2 giocatori: pesca dal mazzo tallone se presente
            if (modalitaGiocatori === 2 && mazzo.length > 0) {
                mani[vincitore].push(mazzo.shift());
                const perdente = 1 - vincitore;
                mani[perdente].push(mazzo.shift());
                ordinaMano(mani[0]);
                ordinaMano(mani[1]);
            }

            primoDiMano = vincitore;
            turno = vincitore;
            renderTutto();

            // Verifica fine della smazzata (tutte le 10 prese concluse)
            if (mani.every(m => m.length === 0)) {
                fineSmazzata(vincitore); // calcola punti smazzata e valuta fine partita a smazzata conclusa
                return;
            }

            animando = false;
            prossimaMossa();
        });
    };
}

let ultimoDatiSmazzata = null;

// Fine della smazzata: conteggio dei punti/penalità e valutazione fine partita
function fineSmazzata(ultimoVincitore) {
    animando = true;

    const labelNoi = modalitaGiocatori === 4 ? TRESSETTE_LANG.noi : TRESSETTE_LANG.tu;
    const labelLoro = modalitaGiocatori === 4 ? TRESSETTE_LANG.loro : TRESSETTE_LANG.pc;
    const target = parseInt(targetPunti, 10);

    if (varianteGioco === 'tressette') {
        const assi = [0, 0];
        const pezze = [0, 0];
        const ptCarte = [0, 0];
        const ptUltima = [0, 0];
        const sqUltima = squadraDi(ultimoVincitore);
        ptUltima[sqUltima] = 1;

        for (let sq = 0; sq < 2; sq++) {
            const giocatori = (modalitaGiocatori === 4) ? [sq, sq + 2] : [sq];
            giocatori.forEach(g => {
                cartePrese[g].forEach(c => {
                    if (c.number === 1) assi[sq]++;
                    else if ([3, 2, 10, 9, 8].includes(c.number)) pezze[sq]++;
                });
            });
            ptCarte[sq] = assi[sq] + Math.floor(pezze[sq] / 3);
            totaleCarteTorneo[sq] += (ptCarte[sq] + ptUltima[sq]);
            puntiTorneo[sq] += (ptCarte[sq] + ptUltima[sq]);
        }

        const accSmazz = [
            accuseSmazzata[0].reduce((s, a) => s + a.punti, 0),
            accuseSmazzata[1].reduce((s, a) => s + a.punti, 0)
        ];

        const totSmazz = [
            ptCarte[0] + ptUltima[0] + accSmazz[0],
            ptCarte[1] + ptUltima[1] + accSmazz[1]
        ];
        const totPrec = [
            puntiTorneo[0] - totSmazz[0],
            puntiTorneo[1] - totSmazz[1]
        ];

        ultimoDatiSmazzata = {
            smazzataNum: smazzataNumero,
            variante: 'tressette',
            labelNoi: labelNoi,
            labelLoro: labelLoro,
            assi: assi,
            pezze: pezze,
            ptCarte: ptCarte,
            ptUltima: ptUltima,
            sqUltima: sqUltima,
            accSmazz: accSmazz,
            totSmazzata: totSmazz,
            totPrecedente: totPrec,
            totPartita: [puntiTorneo[0], puntiTorneo[1]],
            target: target
        };

        renderTutto();

        // Controllo vittoria partita solo a fine smazzata
        const noiRaggiunto = puntiTorneo[0] >= target;
        const loroRaggiunto = puntiTorneo[1] >= target;

        if (noiRaggiunto || loroRaggiunto || target === 11) {
            concludiPartitaTressette();
            return;
        }

        // Partita non finita: mostra modale intermedia di fine smazzata
        mostraFineSmazzata();

    } else {
        // CIAPANÒ: calcolo penalità per ciascuno dei giocatori
        const ptG = [0, 0, 0, 0];
        let chiPrendeTutto = -1;

        for (let g = 0; g < modalitaGiocatori; g++) {
            let assi = 0;
            let pezze = 0;
            cartePrese[g].forEach(c => {
                if (c.number === 1) assi++;
                else if ([3, 2, 10, 9, 8].includes(c.number)) pezze++;
            });
            ptG[g] = assi + Math.floor(pezze / 3);
            if (ultimoVincitore === g) ptG[g] += 1; // Ultima presa è 1 punto di penalità!

            if (ptG[g] === 11 || (modalitaGiocatori === 4 && cartePrese[g].length === 40)) chiPrendeTutto = g;
        }

        const penalitaSmazzata = [0, 0, 0, 0];
        if (chiPrendeTutto !== -1) {
            // Regola del CAPPOTTO in Ciapanò:
            // Chi fa cappotto prende 0 penalità, tutti gli altri prendono 11 penalità!
            const nomeCap = (chiPrendeTutto === 0 ? TRESSETTE_LANG.tu : nomiGiocatori[chiPrendeTutto].nome);
            mostraBannerAccusa(TRESSETTE_LANG.cappottoAltro(nomeCap));
            riproduciAudio('sounds/scala40/tada.mp3');
            for (let g = 0; g < modalitaGiocatori; g++) {
                if (g !== chiPrendeTutto) {
                    penalitaSmazzata[g] = 11;
                    puntiTorneo[g] += 11;
                    penalitaSpecialiTorneo[g] += 11;
                } else {
                    penalitaSmazzata[g] = 0;
                }
            }
        } else {
            for (let g = 0; g < modalitaGiocatori; g++) {
                penalitaSmazzata[g] = ptG[g];
                puntiTorneo[g] += ptG[g];
                penalitaCarteTorneo[g] += ptG[g];
            }
        }

        ultimoDatiSmazzata = {
            smazzataNum: smazzataNumero,
            variante: 'ciapano',
            chiPrendeTutto: chiPrendeTutto,
            ultimoVincitore: ultimoVincitore,
            penalitaSmazzata: penalitaSmazzata,
            totPartita: puntiTorneo.slice(),
            target: target
        };

        renderTutto();

        // Controllo fine partita Ciapanò solo a fine smazzata
        const qualcunoFuori = puntiTorneo.some(p => p >= target);
        if (qualcunoFuori || target === 11) {
            concludiPartitaCiapano();
            return;
        }

        // Partita non finita: mostra modale intermedia di fine smazzata
        mostraFineSmazzata();
    }
}

// Formatta il riepilogo grafico dei punti per la modale di fine smazzata e fine partita
function formattaRiepilogoHTML(dati, isFinale) {
    if (!dati) return '';
    let html = '';

    if (dati.variante === 'tressette') {
        const noi = dati.labelNoi;
        const loro = dati.labelLoro;
        const haAccuse = (dati.accSmazz[0] > 0 || dati.accSmazz[1] > 0);
        const totPrecNoi = (dati.totPrecedente && typeof dati.totPrecedente[0] === 'number') ? dati.totPrecedente[0] : (dati.totPartita[0] - dati.totSmazzata[0]);
        const totPrecLoro = (dati.totPrecedente && typeof dati.totPrecedente[1] === 'number') ? dati.totPrecedente[1] : (dati.totPartita[1] - dati.totSmazzata[1]);

        html += '<div class="riepilogo-box-modale">';

        // Colonna 1: Punti Ultima Mano (colonne Noi e Loro con valori punti)
        html += '<div class="riepilogo-col-modale">';
        html += '<div class="riepilogo-col-titolo">' + TRESSETTE_LANG.puntiUltimaMano + ' (#' + dati.smazzataNum + ')</div>';
        html += '<div class="riepilogo-griglia-tab">';
        html += '  <div class="riepilogo-tab-head"></div>';
        html += '  <div class="riepilogo-tab-head noi">' + noi + '</div>';
        html += '  <div class="riepilogo-tab-head loro">' + loro + '</div>';

        html += '  <div class="riepilogo-tab-label">' + TRESSETTE_LANG.carte + '</div>';
        html += '  <div class="riepilogo-tab-val noi">' + dati.ptCarte[0] + ' pt</div>';
        html += '  <div class="riepilogo-tab-val loro">' + dati.ptCarte[1] + ' pt</div>';

        if (haAccuse) {
            html += '  <div class="riepilogo-tab-label">' + TRESSETTE_LANG.accuse + '</div>';
            html += '  <div class="riepilogo-tab-val noi">' + (dati.accSmazz[0] > 0 ? ('+' + dati.accSmazz[0] + ' pt') : '—') + '</div>';
            html += '  <div class="riepilogo-tab-val loro">' + (dati.accSmazz[1] > 0 ? ('+' + dati.accSmazz[1] + ' pt') : '—') + '</div>';
        }

        html += '  <div class="riepilogo-tab-label">' + TRESSETTE_LANG.ultimaPresaPt + '</div>';
        html += '  <div class="riepilogo-tab-val noi">' + (dati.sqUltima === 0 ? '+1 pt' : '—') + '</div>';
        html += '  <div class="riepilogo-tab-val loro">' + (dati.sqUltima === 1 ? '+1 pt' : '—') + '</div>';

        html += '  <div class="riepilogo-tab-label totale">' + TRESSETTE_LANG.totaleSmazzata + '</div>';
        html += '  <div class="riepilogo-tab-val noi totale">' + dati.totSmazzata[0] + ' pt</div>';
        html += '  <div class="riepilogo-tab-val loro totale">' + dati.totSmazzata[1] + ' pt</div>';
        html += '</div>';
        html += '</div>';

        // Colonna 2: Totale Partita (colonne Noi e Loro; righe: Totale precedente, Nuova smazzata, Totale generale)
        html += '<div class="riepilogo-col-modale">';
        html += '<div class="riepilogo-col-titolo">' + TRESSETTE_LANG.totalePartita + ' (' + TRESSETTE_LANG.traguardo + ' ' + dati.target + ' pt)</div>';
        html += '<div class="riepilogo-griglia-tab">';
        html += '  <div class="riepilogo-tab-head"></div>';
        html += '  <div class="riepilogo-tab-head noi">' + noi + '</div>';
        html += '  <div class="riepilogo-tab-head loro">' + loro + '</div>';

        html += '  <div class="riepilogo-tab-label">' + TRESSETTE_LANG.totalePrecedente + '</div>';
        html += '  <div class="riepilogo-tab-val noi">' + totPrecNoi + ' pt</div>';
        html += '  <div class="riepilogo-tab-val loro">' + totPrecLoro + ' pt</div>';

        html += '  <div class="riepilogo-tab-label">' + TRESSETTE_LANG.nuovaSmazzata + '</div>';
        html += '  <div class="riepilogo-tab-val noi">+' + dati.totSmazzata[0] + ' pt</div>';
        html += '  <div class="riepilogo-tab-val loro">+' + dati.totSmazzata[1] + ' pt</div>';

        const inTestaNoi = dati.totPartita[0] > dati.totPartita[1];
        const inTestaLoro = dati.totPartita[1] > dati.totPartita[0];
        html += '  <div class="riepilogo-tab-label totale">' + TRESSETTE_LANG.totaleGenerale + '</div>';
        html += '  <div class="riepilogo-tab-val noi totale ' + (inTestaNoi ? 'in-testa' : '') + '">' + dati.totPartita[0] + ' pt</div>';
        html += '  <div class="riepilogo-tab-val loro totale ' + (inTestaLoro ? 'in-testa' : '') + '">' + dati.totPartita[1] + ' pt</div>';
        html += '</div>';
        html += '</div>';

        html += '</div>';

        if (isFinale) {
            const diff = Math.abs(dati.totPartita[0] - dati.totPartita[1]);
            let badgeHtml = '';
            if (dati.totPartita[0] > dati.totPartita[1]) {
                badgeHtml = '<div class="riepilogo-bilancio-badge vittoria">' + TRESSETTE_LANG.vittoriaPer(dati.totPartita[0], dati.totPartita[1], diff) + '</div>';
            } else if (dati.totPartita[1] > dati.totPartita[0]) {
                badgeHtml = '<div class="riepilogo-bilancio-badge sconfitta">' + TRESSETTE_LANG.sconfittaPer(dati.totPartita[0], dati.totPartita[1], diff) + '</div>';
            } else {
                badgeHtml = '<div class="riepilogo-bilancio-badge patta">' + TRESSETTE_LANG.pattaPer(dati.totPartita[0]) + '</div>';
            }
            html += badgeHtml;
        }

    } else {
        // CIAPANÒ
        html += '<div class="riepilogo-box-modale">';

        // Colonna 1: Penalità Ultima Mano
        html += '<div class="riepilogo-col-modale">';
        html += '<div class="riepilogo-col-titolo">' + TRESSETTE_LANG.puntiUltimaMano + ' (#' + dati.smazzataNum + ')</div>';
        for (let g = 0; g < modalitaGiocatori; g++) {
            const nome = (g === 0 ? TRESSETTE_LANG.tu : (nomiGiocatori[g] ? nomiGiocatori[g].nome : 'P' + g));
            html += '<div class="riepilogo-riga-dettaglio"><span>' + nome + ':</span><span>+' + dati.penalitaSmazzata[g] + ' pt</span></div>';
        }
        html += '</div>';

        // Colonna 2: Totale Partita
        let minPt = Infinity;
        let vinc = 0;
        let secondMin = Infinity;
        for (let g = 0; g < modalitaGiocatori; g++) {
            if (dati.totPartita[g] < minPt) {
                secondMin = minPt;
                minPt = dati.totPartita[g];
                vinc = g;
            } else if (dati.totPartita[g] < secondMin) {
                secondMin = dati.totPartita[g];
            }
        }

        html += '<div class="riepilogo-col-modale">';
        html += '<div class="riepilogo-col-titolo">' + TRESSETTE_LANG.totalePartita + ' (' + TRESSETTE_LANG.limite + ' ' + dati.target + ' pt)</div>';
        for (let g = 0; g < modalitaGiocatori; g++) {
            const nome = (g === 0 ? TRESSETTE_LANG.tu : (nomiGiocatori[g] ? nomiGiocatori[g].nome : 'P' + g));
            const inTesta = (dati.totPartita[g] === minPt);
            html += '<div class="riepilogo-riga-dettaglio" style="' + (inTesta ? 'font-weight: bold; color: #7fff7f;' : '') + '"><span>' + nome + ':</span><span>' + dati.totPartita[g] + ' pt</span></div>';
        }
        html += '</div>';

        html += '</div>';

        if (isFinale) {
            // Ordina i 4 giocatori per punteggio di penalità crescente (chi ha meno punti è 1°)
            const classifica = [];
            for (let g = 0; g < modalitaGiocatori; g++) {
                const nomeG = (g === 0 ? TRESSETTE_LANG.tu : (nomiGiocatori[g] ? nomiGiocatori[g].nome : 'P' + g));
                classifica.push({ g: g, nome: nomeG, pt: dati.totPartita[g] });
            }
            classifica.sort((a, b) => a.pt - b.pt);

            const minP = classifica[0].pt;
            const vincG = classifica[0].g;
            const badgeCls = (vincG === 0) ? 'vittoria' : 'sconfitta';

            let bilVoci = classifica.map((c, idx) => {
                const pos = (idx + 1) + '°';
                const distacco = c.pt - minP;
                const distStr = (idx === 0) ? '🏆' : ('+' + distacco + ' pt');
                return `<div class="ciapano-bilancio-chip ${c.g === 0 ? 'tu' : ''}">` +
                    `<span class="chip-pos">${pos}</span> ` +
                    `<span class="chip-nome">${c.nome}</span>: ` +
                    `<b>${c.pt} pt</b> ` +
                    `<span class="chip-dist">${distStr}</span>` +
                    `</div>`;
            }).join('');

            const sCiap = caricaStatisticheCiapano();
            const storicoTxt = TRESSETTE_LANG.bilancioCiapanoStorico(sCiap, nomiGiocatori);

            html += `<div class="riepilogo-bilancio-ciapano-wrapper">` +
                `<div class="ciapano-bilancio-titolo-bar ${badgeCls}">` +
                `<span>${TRESSETTE_LANG.bilancioCiapanoTitolo}</span>` +
                `<span class="ciapano-storico-inline">${storicoTxt}</span>` +
                `</div>` +
                `<div class="ciapano-bilancio-griglia-chips">${bilVoci}</div>` +
                `</div>`;
        }
    }

    return html;
}

// Mostra modale intermedia di fine smazzata con banner finish
function mostraFineSmazzata() {
    partitaFinita = false;
    animando = false;

    const msg = document.getElementById('smazzata-messaggio');
    const dett = document.getElementById('smazzata-dettagli');
    const btn = document.getElementById('btn-prossima-smazzata');

    if (msg && ultimoDatiSmazzata) msg.innerHTML = TRESSETTE_LANG.fineSmazzataTitolo(ultimoDatiSmazzata.smazzataNum);
    if (dett) dett.innerHTML = formattaRiepilogoHTML(ultimoDatiSmazzata, false);
    if (btn) btn.innerHTML = TRESSETTE_LANG.prossimaSmazzata;

    setTimeout(function () {
        const sch = document.getElementById('schermo');
        if (sch) sch.style.display = 'block';
        const modal = document.getElementById('finesmazzata');
        if (modal) modal.style.display = 'flex';
        if (typeof setupAmazonFinishBanner === 'function') {
            setupAmazonFinishBanner('finesmazzata', {
                modalStyle: { overflow: 'visible' },
                targetTop: 430,
                applyModalTop: false,
                bannerHeight: 300,
                bannerTopOffset: 325,
                leftOffset: 0
            });
        }
    }, 1200);
}

// Continua alla smazzata successiva salvando lo stato in sessionStorage ed eseguendo reload per rinfrescare i banner pubblicitari
function continuaProssimaSmazzata() {
    try {
        sessionStorage.setItem('tressette-partita-in-corso', JSON.stringify({
            smazzataNumero: smazzataNumero + 1,
            puntiTorneo: puntiTorneo.slice(),
            totaleCarteTorneo: totaleCarteTorneo.slice(),
            totaleAccuseTorneo: totaleAccuseTorneo.slice(),
            penalitaCarteTorneo: penalitaCarteTorneo.slice(),
            penalitaSpecialiTorneo: penalitaSpecialiTorneo.slice(),
            targetPunti: targetPunti,
            varianteGioco: varianteGioco,
            modalitaGiocatori: modalitaGiocatori,
            difficolta: difficolta,
            nomiGiocatori: nomiGiocatori,
            assoBastoniSpeciale: assoBastoniSpeciale,
            accuseAttive: accuseAttive,
            segnaliAttivi: segnaliAttivi
        }));
    } catch (e) {
        console.warn('Errore salvataggio sessione smazzata:', e);
    }
    ricaricaPagina();
}

// Conclusione partita Tressette
function concludiPartitaTressette() {
    partitaFinita = true;
    try { sessionStorage.removeItem('tressette-partita-in-corso'); } catch (e) {}

    const vinte = puntiTorneo[0] > puntiTorneo[1];
    const patta = puntiTorneo[0] === puntiTorneo[1];

    aggiornaStatistiche(vinte ? 'vinta' : (patta ? 'patta' : 'persa'));
    if (window.sitoPartita) window.sitoPartita.fine(vinte ? 'won' : (patta ? 'draw' : 'lost'));

    const msgFine = document.getElementById('fine-messaggio');
    const dettFine = document.getElementById('fine-dettagli');

    if (vinte) {
        msgFine.innerHTML = (modalitaGiocatori === 4 ? TRESSETTE_LANG.vittoriaCoppia : TRESSETTE_LANG.vittoria);
        riproduciAudio('sounds/scala40/tada.mp3');
    } else if (patta) {
        msgFine.innerHTML = TRESSETTE_LANG.patta;
        riproduciAudio('sounds/scala40/dindon.mp3');
    } else {
        msgFine.innerHTML = (modalitaGiocatori === 4 ? TRESSETTE_LANG.sconfittaCoppia : TRESSETTE_LANG.sconfitta);
        riproduciAudio('sounds/scala40/haiperso.mp3');
    }

    if (dettFine) {
        dettFine.innerHTML = formattaRiepilogoHTML(ultimoDatiSmazzata, true) +
            '<div style="font-size: 11px; color: #aed6ae; margin-top: 3px;">' + (window.currentLang === 'en' ? 'Hands played: ' : 'Smazzate giocate: ') + smazzataNumero + '</div>';
    }

    setTimeout(function () {
        const sch = document.getElementById('schermo');
        if (sch) sch.style.display = 'block';
        const fine = document.getElementById('finepartita');
        if (fine) fine.style.display = 'flex';
        if (typeof setupAmazonFinishBanner === 'function') {
            setupAmazonFinishBanner('finepartita', {
                modalStyle: { overflow: 'visible' },
                targetTop: 430,
                applyModalTop: false,
                bannerHeight: 300,
                bannerTopOffset: 325,
                leftOffset: 0
            });
        }
    }, 1400);
}

// Conclusione partita Ciapanò
function concludiPartitaCiapano() {
    partitaFinita = true;
    try { sessionStorage.removeItem('tressette-partita-in-corso'); } catch (e) {}

    // Vince chi ha il punteggio MINIMO di penalità!
    let minPenalita = Infinity;
    let vincitore = 0;
    for (let g = 0; g < modalitaGiocatori; g++) {
        if (puntiTorneo[g] < minPenalita) {
            minPenalita = puntiTorneo[g];
            vincitore = g;
        }
    }

    const vinte = (vincitore === 0);
    aggiornaStatistiche(vinte ? 'vinta' : 'persa', vincitore);
    if (window.sitoPartita) window.sitoPartita.fine(vinte ? 'won' : 'lost');

    const msgFine = document.getElementById('fine-messaggio');
    const dettFine = document.getElementById('fine-dettagli');

    if (vinte) {
        msgFine.innerHTML = TRESSETTE_LANG.vittoria;
        riproduciAudio('sounds/scala40/tada.mp3');
    } else {
        msgFine.innerHTML = TRESSETTE_LANG.sconfitta;
        riproduciAudio('sounds/scala40/haiperso.mp3');
    }

    if (dettFine) {
        dettFine.innerHTML = formattaRiepilogoHTML(ultimoDatiSmazzata, true) +
            '<div style="font-size: 11px; color: #aed6ae; margin-top: 3px;">' + (window.currentLang === 'en' ? 'Hands played: ' : 'Smazzate giocate: ') + smazzataNumero + '</div>';
    }

    setTimeout(function () {
        const sch = document.getElementById('schermo');
        if (sch) sch.style.display = 'block';
        const fine = document.getElementById('finepartita');
        if (fine) fine.style.display = 'flex';
        if (typeof setupAmazonFinishBanner === 'function') {
            setupAmazonFinishBanner('finepartita', {
                modalStyle: { overflow: 'visible' },
                targetTop: 430,
                applyModalTop: false,
                bannerHeight: 300,
                bannerTopOffset: 325,
                leftOffset: 0
            });
        }
    }, 1400);
}

// Animazione fluida delle carte che scivolano verso il mazzetto
function animaPresaVerso(idMazzetto, callback) {
    const campo = document.getElementById('campogioco');
    const dest = document.getElementById(idMazzetto);
    if (!campo || !dest) { callback(); return; }

    const scale = window.gameScale || 1;
    const campoRect = campo.getBoundingClientRect();
    const destRect = dest.getBoundingClientRect();
    const destX = (destRect.left - campoRect.left) / scale;
    const destY = (destRect.top - campoRect.top) / scale;

    const slotDi = modalitaGiocatori === 2
        ? { 0: 'slot-basso', 1: 'slot-alto' }
        : { 0: 'slot-basso', 1: 'slot-destra', 2: 'slot-alto', 3: 'slot-sinistra' };
    const cloni = [];

    tavolo.forEach(t => {
        const slot = document.getElementById(slotDi[t.g]);
        const cartaEl = slot && slot.querySelector('.carta');
        if (!cartaEl) return;
        const r = cartaEl.getBoundingClientRect();
        const startX = (r.left - campoRect.left) / scale;
        const startY = (r.top - campoRect.top) / scale;
        const clone = cartaEl.cloneNode(true);
        clone.style.position = 'absolute';
        clone.style.left = startX + 'px';
        clone.style.top = startY + 'px';
        clone.style.margin = '0';
        clone.style.zIndex = 200;
        clone.style.transition = 'left 0.45s ease-in, top 0.45s ease-in, opacity 0.45s ease-in 0.1s';
        campo.appendChild(clone);
        cartaEl.style.visibility = 'hidden';
        cloni.push({ clone: clone, destX: destX, destY: destY });
    });

    riproduciAudio('sounds/scala40/cardslide1.mp3');

    if (cloni.length === 0) { callback(); return; }

    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            cloni.forEach(c => {
                c.clone.style.left = c.destX + 'px';
                c.clone.style.top = c.destY + 'px';
                c.clone.style.opacity = '0';
            });
        });
    });

    setTimeout(() => {
        cloni.forEach(c => c.clone.remove());
        callback();
    }, 500);
}

// === RENDERING GRAFICO ===
function elementoCarta(carta, coperta, vert) {
    const el = document.createElement('div');
    el.className = 'carta';
    if (vert) el.classList.add('orizzontale');
    if (coperta || !carta) {
        el.classList.add('coperta');
        return el;
    }
    const pos = carta.getSpritePosition();
    el.style.backgroundPosition = pos.x + 'px ' + pos.y + 'px';
    return el;
}

function renderTutto() {
    // 1. Mano del giocatore in basso
    const manoTu = document.getElementById('mano-basso');
    if (manoTu) {
        manoTu.innerHTML = '';
        const isMioTurno = (turno === 0 && !animando && !partitaFinita && !inAttesaClickFinePresa && !inAttesaClickAccuse && tavolo.length < modalitaGiocatori);
        const legali = isMioTurno ? carteGiocabili(0) : [];
        mani[0].forEach((c, idx) => {
            const el = elementoCarta(c, false, false);
            el.style.zIndex = idx + 1;
            if (isMioTurno) {
                if (legali.includes(c)) {
                    el.classList.add('giocabile');
                } else {
                    el.classList.add('non-giocabile');
                }
            }
            el.addEventListener('click', () => clickCartaGiocatore(c));
            manoTu.appendChild(el);
        });
    }

    // 2. Mani degli altri giocatori
    const posti = modalitaGiocatori === 2 ? { 1: 'mano-alto' } : { 1: 'mano-destra', 2: 'mano-alto', 3: 'mano-sinistra' };
    ['mano-alto', 'mano-sinistra', 'mano-destra'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = '';
    });
    for (const g in posti) {
        const cont = document.getElementById(posti[g]);
        if (!cont) continue;
        const vert = (posti[g] !== 'mano-alto');
        mani[g] && mani[g].forEach(c => {
            cont.appendChild(elementoCarta(maniScoperte ? c : null, !maniScoperte, vert));
        });
    }

    // 3. Carte sul tavolo
    const slotDi = modalitaGiocatori === 2
        ? { 0: 'slot-basso', 1: 'slot-alto' }
        : { 0: 'slot-basso', 1: 'slot-destra', 2: 'slot-alto', 3: 'slot-sinistra' };
    ['slot-basso', 'slot-alto', 'slot-sinistra', 'slot-destra'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = '';
    });
    tavolo.forEach((t, k) => {
        const el = elementoCarta(t.carta, false, false);
        if (k === 0) el.classList.add('carta-apertura');
        const slot = document.getElementById(slotDi[t.g]);
        if (slot) {
            slot.appendChild(el);
            if (k === 0 && t.segnale) {
                const badge = document.createElement('span');
                badge.className = 'segnale-bubble visibile tipo-' + t.segnale;
                badge.textContent = (TRESSETTE_LANG.segnali && TRESSETTE_LANG.segnali[t.segnale]) || t.segnale.toUpperCase();
                slot.appendChild(badge);
            }
        }
    });

    // 4. Mazzo e mazzetti
    const mazzoBlocco = document.getElementById('mazzo-blocco');
    if (mazzoBlocco) {
        if (modalitaGiocatori === 2 && mazzo.length > 0) {
            mazzoBlocco.style.display = 'block';
            mazzoBlocco.innerHTML = '';
            const dorso = elementoCarta(null, true, false);
            mazzoBlocco.appendChild(dorso);
            const cnt = document.createElement('div');
            cnt.className = 'mazzo-count';
            cnt.textContent = mazzo.length;
            mazzoBlocco.appendChild(cnt);
        } else {
            mazzoBlocco.style.display = 'none';
        }
    }

    // Mazzetti prese
    renderMazzetto('mazzetto-tu', (modalitaGiocatori === 4 ? cartePrese[0].length + cartePrese[2].length : cartePrese[0].length));
    renderMazzetto('mazzetto-loro', (modalitaGiocatori === 4 ? cartePrese[1].length + cartePrese[3].length : cartePrese[1].length));

    // 5. Tabellone punti
    renderPannelloPunti();
    renderAvatar();
    aggiornaEvidenzaTurno();
}

function renderMazzetto(id, n) {
    const cont = document.getElementById(id);
    if (!cont) return;
    let dorso = cont.querySelector('.carta');
    let count = cont.querySelector('.mazzetto-count');
    if (n > 0) {
        if (!dorso) {
            dorso = elementoCarta(null, true, false);
            cont.insertBefore(dorso, cont.firstChild);
        }
        if (!count) {
            count = document.createElement('div');
            count.className = 'mazzetto-count';
            cont.appendChild(count);
        }
        count.textContent = n;
    } else {
        if (dorso) dorso.remove();
        if (count) count.remove();
    }
}

function renderPannelloPunti() {
    const pnl = document.getElementById('pannello-punti');
    if (!pnl) return;

    if (varianteGioco === 'tressette') {
        const noiPt = puntiTorneo[0];
        const loroPt = puntiTorneo[1];
        const labelNoi = modalitaGiocatori === 4 ? TRESSETTE_LANG.noi : TRESSETTE_LANG.tu;
        const labelLoro = modalitaGiocatori === 4 ? TRESSETTE_LANG.loro : TRESSETTE_LANG.pc;

        // Calcolo carte prese nella smazzata in corso
        const assi = [0, 0];
        const pezze = [0, 0];
        for (let sq = 0; sq < 2; sq++) {
            const giocatori = (modalitaGiocatori === 4) ? [sq, sq + 2] : [sq];
            giocatori.forEach(g => {
                (cartePrese[g] || []).forEach(c => {
                    if (c.number === 1) assi[sq]++;
                    else if ([3, 2, 10, 9, 8].includes(c.number)) pezze[sq]++;
                });
            });
        }

        function formatVal(interi, resto) {
            const fraz = (resto === 1) ? '⅓' : (resto === 2 ? '⅔' : '');
            return (interi + fraz) + ' pt';
        }

        const carteIntNoi = assi[0] + Math.floor(pezze[0] / 3);
        const carteRestNoi = pezze[0] % 3;
        const carteStrNoi = formatVal(carteIntNoi, carteRestNoi);

        const carteIntLoro = assi[1] + Math.floor(pezze[1] / 3);
        const carteRestLoro = pezze[1] % 3;
        const carteStrLoro = formatVal(carteIntLoro, carteRestLoro);

        // Accuse nella smazzata corrente
        const accSmazz = [
            accuseSmazzata[0].reduce((s, a) => s + a.punti, 0),
            accuseSmazzata[1].reduce((s, a) => s + a.punti, 0)
        ];
        const haAccuse = (accSmazz[0] > 0 || accSmazz[1] > 0);

        // Righe per ogni accusa dettagliata
        let righeAccuse = '';
        if (haAccuse) {
            const tutteAccuse = [];
            accuseSmazzata[0].forEach(a => tutteAccuse.push({ sq: 0, ...a }));
            accuseSmazzata[1].forEach(a => tutteAccuse.push({ sq: 1, ...a }));

            tutteAccuse.forEach(a => {
                let desc;
                if (a.tipo === 'napoli') {
                    const nomeSeme = a.seme ? getNomeSeme(a.seme) : a.dettaglio;
                    desc = TRESSETTE_LANG.napoliNome(nomeSeme, a.punti);
                } else {
                    desc = a.dettaglio.startsWith('Super') ? a.dettaglio : 'Bongioco ' + a.dettaglio;
                }
                const valNoi = a.sq === 0 ? ('+' + a.punti + ' pt') : '—';
                const valLoro = a.sq === 1 ? ('+' + a.punti + ' pt') : '—';
                righeAccuse += `
                    <div class="row-label-punti" title="${desc}">${desc}</div>
                    <div class="val-punti ${a.sq === 0 ? 'accusa-val' : ''}">${valNoi}</div>
                    <div class="val-punti ${a.sq === 1 ? 'accusa-val' : ''}">${valLoro}</div>
                `;
            });
        }

        // Totale smazzata (Carte + Accuse) - sempre presente in fondo alla relativa sezione
        const totIntNoi = carteIntNoi + accSmazz[0];
        const totStrNoi = formatVal(totIntNoi, carteRestNoi);
        const totIntLoro = carteIntLoro + accSmazz[1];
        const totStrLoro = formatVal(totIntLoro, carteRestLoro);
        const rigaTotaleSmazzata = `
            <div class="row-label-punti totale-label">${TRESSETTE_LANG.totale}</div>
            <div class="val-punti totale-val">${totStrNoi}</div>
            <div class="val-punti totale-val">${totStrLoro}</div>
        `;

        pnl.innerHTML = `
            <div class="punti-main-header">
                <span>TRESSETTE</span>
                <span class="badge-smazzata">${TRESSETTE_LANG.smazzata} #${smazzataNumero}</span>
            </div>

            <!-- SEZIONE SMAZZATA -->
            <div class="sezione-titolo-bar">
                <span>${TRESSETTE_LANG.smazzata}</span>
            </div>
            <div class="griglia-punti-smazzata">
                <div class="col-head-punti"></div>
                <div class="col-head-punti noi">${labelNoi}</div>
                <div class="col-head-punti loro">${labelLoro}</div>

                <div class="row-label-punti">${TRESSETTE_LANG.carte}</div>
                <div class="val-punti noi-col">${carteStrNoi}</div>
                <div class="val-punti loro-col">${carteStrLoro}</div>

                ${righeAccuse}
                ${rigaTotaleSmazzata}
            </div>

            <!-- SEZIONE PARTITA -->
            <div class="sezione-titolo-bar partita-bar">
                <span>${TRESSETTE_LANG.partita}</span>
                <span class="target-tag">${TRESSETTE_LANG.traguardo}: ${targetPunti} pt</span>
            </div>
            <div class="griglia-punti-smazzata">
                <div class="row-label-punti">${TRESSETTE_LANG.punti}</div>
                <div class="val-punti val-partita ${noiPt > loroPt ? 'in-testa' : ''}">${noiPt} pt</div>
                <div class="val-punti val-partita ${loroPt > noiPt ? 'in-testa' : ''}">${loroPt} pt</div>
            </div>
        `;
    } else {
        // CIAPANÒ
        let rowsSmazzata = '';
        let rowsPartita = '';

        // Trova minimo punteggio partita per evidenziare chi vince (ha meno penalità)
        let minPtTorneo = Infinity;
        for (let g = 0; g < modalitaGiocatori; g++) {
            if (puntiTorneo[g] < minPtTorneo) minPtTorneo = puntiTorneo[g];
        }

        for (let g = 0; g < modalitaGiocatori; g++) {
            const nome = (g === 0 ? TRESSETTE_LANG.tu : (nomiGiocatori[g] ? nomiGiocatori[g].nome : 'P' + g));
            const totTorneo = puntiTorneo[g];
            const inTesta = (totTorneo === minPtTorneo);

            rowsPartita += `
                <div class="ciapano-punti-row ${g === 0 ? 'tu' : ''} ${inTesta ? 'in-testa' : ''}">
                    <span>${nome}</span>
                    <span class="${inTesta ? 'ciapano-val-minimo' : 'ciapano-val-penalita'}">${totTorneo} pt</span>
                </div>
            `;

            let nA = 0;
            let nP = 0;
            (cartePrese[g] || []).forEach(c => {
                if (c.number === 1) nA++;
                else if ([3, 2, 10, 9, 8].includes(c.number)) nP++;
            });
            const interi = nA + Math.floor(nP / 3);
            const resto = nP % 3;
            const parzStr = interi + (resto === 1 ? '⅓' : (resto === 2 ? '⅔' : '')) + ' pt';
            const haBastoniSmazz = (assoBastoniSpeciale && (cartePrese[g] || []).some(c => c.suit === 'P' && c.number === 1));
            const isFr = (getTemaMazzoAttivo() === 'francesi');
            const notaAsso = TRESSETTE_LANG.assoSpecialeNota(isFr);

            rowsSmazzata += `
                <div class="ciapano-punti-row ${g === 0 ? 'tu' : ''}">
                    <span>${nome}</span>
                    <span>
                        <b class="ciapano-val-penalita">${parzStr}</b>
                        ${haBastoniSmazz ? `<span class="ciapano-bastoni-note">${notaAsso}</span>` : ''}
                    </span>
                </div>
            `;
        }

        pnl.innerHTML = `
            <div class="punti-main-header">
                <span>${TRESSETTE_LANG.traversone || 'TRAVERSONE'}</span>
                <span class="badge-smazzata">${TRESSETTE_LANG.smazzata} #${smazzataNumero}</span>
            </div>

            <!-- SEZIONE SMAZZATA -->
            <div class="sezione-titolo-bar">
                <span>${TRESSETTE_LANG.smazzata}</span>
            </div>
            <div class="ciapano-punti-list">
                ${rowsSmazzata}
            </div>

            <!-- SEZIONE PARTITA -->
            <div class="sezione-titolo-bar partita-bar">
                <span>${TRESSETTE_LANG.partita}</span>
                <span class="target-tag">${TRESSETTE_LANG.limite}: ${targetPunti} pt</span>
            </div>
            <div class="ciapano-punti-list">
                ${rowsPartita}
            </div>
        `;
    }
}

function renderAvatar() {
    const mapPosti = modalitaGiocatori === 2
        ? { 0: 'avatar-basso', 1: 'avatar-alto' }
        : { 0: 'avatar-basso', 1: 'avatar-destra', 2: 'avatar-alto', 3: 'avatar-sinistra' };

    ['avatar-basso', 'avatar-alto', 'avatar-sinistra', 'avatar-destra'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
    });

    // Calcolo mazziere: precede chi apre la prima mano della smazzata in senso orario
    const mazziereG = (primoDiMano - 1 + modalitaGiocatori) % modalitaGiocatori;

    for (const g in mapPosti) {
        const id = mapPosti[g];
        const el = document.getElementById(id);
        if (!el || !nomiGiocatori[g]) continue;
        el.style.display = 'flex';
        const img = el.querySelector('img');
        const span = el.querySelector('.nome-avatar');
        const badge = el.querySelector('.dealer-badge');

        if (img) img.src = nomiGiocatori[g].avatar;
        if (span) {
            let label = nomiGiocatori[g].nome;
            if (modalitaGiocatori === 4) {
                if (id === 'avatar-sinistra') {
                    label += ' (sx)';
                } else if (id === 'avatar-destra') {
                    label += ' (dx)';
                }
            }
            span.innerHTML = label;
        }

        if (badge) {
            badge.textContent = TRESSETTE_LANG.mazziere || 'Mazziere';
            badge.style.display = (parseInt(g, 10) === mazziereG) ? 'block' : 'none';
        }
    }

    posizionaAvatarDinamici();
}

// Posizionamento dinamico degli avatar rispetto ai contenitori delle carte
function posizionaAvatarDinamici() {
    const campo = document.getElementById('campogioco');
    if (!campo) return;
    const campoRect = campo.getBoundingClientRect();
    const scale = window.gameScale || (campoRect.width / 1024) || 1;

    function getCoords(el) {
        const r = el.getBoundingClientRect();
        return {
            left: (r.left - campoRect.left) / scale,
            top: (r.top - campoRect.top) / scale,
            right: (r.right - campoRect.left) / scale,
            bottom: (r.bottom - campoRect.top) / scale,
            width: r.width / scale,
            height: r.height / scale
        };
    }

    // 1. Avatar Basso (Tu): dinamicamente di fianco a sinistra del campo giocatore, spostato più in basso
    const manoBasso = document.getElementById('mano-basso');
    const avBasso = document.getElementById('avatar-basso');
    if (manoBasso && avBasso && avBasso.style.display !== 'none') {
        const rM = getCoords(manoBasso);
        const avW = avBasso.offsetWidth || 56;
        const avH = avBasso.offsetHeight || 65;
        avBasso.style.left = Math.round(rM.left - avW) + 'px';
        avBasso.style.top = Math.round(rM.bottom - avH) + 'px';
        avBasso.style.right = 'auto';
        avBasso.style.bottom = 'auto';
    }

    // 2. Avatar Alto (Compagno in 4 o Avversario in 2): dinamicamente a destra del campo compagno, spostato in alto
    const manoAlto = document.getElementById('mano-alto');
    const avAlto = document.getElementById('avatar-alto');
    if (manoAlto && avAlto && avAlto.style.display !== 'none') {
        const rM = getCoords(manoAlto);
        const avH = avAlto.offsetHeight || 65;
        avAlto.style.left = Math.round(rM.right) + 'px';
        avAlto.style.top = Math.round(rM.top) + 'px';
        avAlto.style.right = 'auto';
        avAlto.style.bottom = 'auto';
    }

    // 3. Avatar Sinistra (Avversario Sx): dinamicamente sopra il campo di sinistra
    const manoSx = document.getElementById('mano-sinistra');
    const avSx = document.getElementById('avatar-sinistra');
    if (manoSx && avSx && avSx.style.display !== 'none') {
        const rM = getCoords(manoSx);
        const avW = avSx.offsetWidth || 70;
        const avH = avSx.offsetHeight || 65;
        avSx.style.left = Math.round(rM.right - (rM.width / 4) - (avW / 2) + 5) + 'px';
        avSx.style.top = Math.round(rM.top - avH) + 'px';
        avSx.style.right = 'auto';
        avSx.style.bottom = 'auto';
    }

    // 4. Avatar Destra (Avversario Dx): dinamicamente sotto il campo di destra
    const manoDx = document.getElementById('mano-destra');
    const avDx = document.getElementById('avatar-destra');
    if (manoDx && avDx && avDx.style.display !== 'none') {
        const rM = getCoords(manoDx);
        const avW = avDx.offsetWidth || 70;
        avDx.style.left = Math.round(rM.left + (rM.width / 4) - (avW / 2) - 5) + 'px';
        avDx.style.top = Math.round(rM.bottom) + 'px';
        avDx.style.right = 'auto';
        avDx.style.bottom = 'auto';
    }

    posizionaMazzettiDinamici();
}

// Posizionamento dinamico dei mazzetti prese ("Noi" e "Loro")
function posizionaMazzettiDinamici() {
    const campo = document.getElementById('campogioco');
    if (!campo) return;
    const campoRect = campo.getBoundingClientRect();
    const scale = window.gameScale || (campoRect.width / 1024) || 1;

    function getCoords(el) {
        const r = el.getBoundingClientRect();
        return {
            left: (r.left - campoRect.left) / scale,
            top: (r.top - campoRect.top) / scale,
            right: (r.right - campoRect.left) / scale,
            bottom: (r.bottom - campoRect.top) / scale,
            width: r.width / scale,
            height: r.height / scale
        };
    }

    // 1. Mazzetto "Noi" / "Tu": dinamicamente sopra il campo giocatore (#mano-basso)
    // Mantiene la posizione orizzontale iniziale (con 10 carte in mano),
    // senza spostarsi man mano che il campo giocatore si restringe durante la smazzata.
    const manoBasso = document.getElementById('mano-basso');
    const mazTu = document.getElementById('mazzetto-tu');
    if (manoBasso && mazTu) {
        const rM = getCoords(manoBasso);
        const mW = mazTu.offsetWidth || 89;
        const mH = mazTu.offsetHeight || 120;

        // Calcola il bordo destro iniziale corrispondente alla mano completa di 10 carte:
        const isBresciane = campo.classList.contains('bresciane');
        const fullHandWidth = isBresciane ? 704 : 856;
        const centerX = (campoRect.width / scale) / 2;
        const initialRight = centerX + (fullHandWidth / 2);

        mazTu.style.left = Math.round(initialRight - mW) + 'px';
        mazTu.style.top = Math.round(rM.top - mH - 10) + 'px';
        mazTu.style.right = 'auto';
        mazTu.style.bottom = 'auto';
    }

    // 2. Mazzetto "Loro": dinamicamente sotto il campo compagno e a sinistra del campo avversario dx (bordo dx vicino a bordo sx di manoDx)
    const manoAlto = document.getElementById('mano-alto');
    const manoDx = document.getElementById('mano-destra');
    const mazLoro = document.getElementById('mazzetto-loro');
    if (mazLoro && manoDx) {
        const rDx = getCoords(manoDx);
        const mW = mazLoro.offsetWidth || 120;
        const mH = mazLoro.offsetHeight || 89;

        // Bordo destro del mazzo vicino al bordo sinistro del campo avversario dx (10px di distanza)
        const leftX = Math.round(rDx.left - mW - 10);

        // Posizionamento verticale: dinamicamente sotto il campo compagno
        let topY = 185;
        if (manoAlto) {
            const rAlto = getCoords(manoAlto);
            topY = Math.round(rAlto.bottom + 10);
        }

        mazLoro.style.top = topY + 'px';
        mazLoro.style.left = leftX + 'px';
        mazLoro.style.right = 'auto';
        mazLoro.style.bottom = 'auto';
    }
}

function aggiornaEvidenzaTurno() {
    ['mano-basso', 'mano-alto', 'mano-sinistra', 'mano-destra'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.remove('turno-attivo');
    });

    const mapMani = modalitaGiocatori === 2
        ? { 0: 'mano-basso', 1: 'mano-alto' }
        : { 0: 'mano-basso', 1: 'mano-destra', 2: 'mano-alto', 3: 'mano-sinistra' };

    const attiva = document.getElementById(mapMani[turno]);
    if (attiva && !partitaFinita) {
        attiva.classList.add('turno-attivo');
    }
}

// === UNDO (ANNULLA MOSSA) ===
function creaUndoSnapshot() {
    const snap = {
        mani: mani.map(m => m.slice()),
        tavolo: tavolo.slice(),
        storicoPrese: storicoPrese.map(p => ({ leadSuit: p.leadSuit, vincitore: p.vincitore, segnale: p.segnale || null, giocata: p.giocata.slice() })),
        turno: turno,
        primoDiMano: primoDiMano,
        puntiTorneo: puntiTorneo.slice(),
        cartePrese: cartePrese.map(p => p.slice()),
        totaleCarteTorneo: totaleCarteTorneo.slice(),
        totaleAccuseTorneo: totaleAccuseTorneo.slice(),
        penalitaCarteTorneo: penalitaCarteTorneo.slice(),
        penalitaSpecialiTorneo: penalitaSpecialiTorneo.slice(),
        accuseSmazzata: [accuseSmazzata[0].slice(), accuseSmazzata[1].slice()],
        carteGiocateIds: Object.assign({}, carteGiocateIds),
        mazzo: mazzo ? mazzo.slice() : []
    };
    undoStack.push(snap);
    aggiornaStatoUndoUI();
}

function annullaMossa() {
    if (undoStack.length === 0 || partitaFinita || inAttesaClickAccuse) return;
    if (animando && !inAttesaClickFinePresa) return;

    if (timerMossaAI) {
        clearTimeout(timerMossaAI);
        timerMossaAI = null;
    }

    if (inAttesaClickFinePresa) {
        inAttesaClickFinePresa = false;
        callbackIncassaPresa = null;
        const campogiocoEl = document.getElementById('campogioco');
        if (campogiocoEl) campogiocoEl.classList.remove('in-attesa-fine-presa');
        const banner = document.getElementById('banner-accusa');
        if (banner) banner.style.display = 'none';
    }

    animando = false;

    const snap = undoStack.pop();
    mani = snap.mani.map(m => m.slice());
    tavolo = snap.tavolo.slice();
    storicoPrese = snap.storicoPrese ? snap.storicoPrese.map(p => ({ leadSuit: p.leadSuit, vincitore: p.vincitore, segnale: p.segnale || null, giocata: p.giocata.slice() })) : [];
    turno = snap.turno;
    segnaleSelezionato = null;
    if (tavolo.length > 0 && tavolo[0].segnale) {
        mostraSegnaleBubble(tavolo[0].g, tavolo[0].segnale, false);
    } else {
        nascondiTuttiSegnaliUI();
    }
    primoDiMano = snap.primoDiMano;
    puntiTorneo = snap.puntiTorneo.slice();
    cartePrese = snap.cartePrese.map(p => p.slice());
    totaleCarteTorneo = snap.totaleCarteTorneo ? snap.totaleCarteTorneo.slice() : [0, 0];
    totaleAccuseTorneo = snap.totaleAccuseTorneo ? snap.totaleAccuseTorneo.slice() : [0, 0];
    penalitaCarteTorneo = snap.penalitaCarteTorneo ? snap.penalitaCarteTorneo.slice() : [0, 0, 0, 0];
    penalitaSpecialiTorneo = snap.penalitaSpecialiTorneo ? snap.penalitaSpecialiTorneo.slice() : [0, 0, 0, 0];
    accuseSmazzata = snap.accuseSmazzata ? [snap.accuseSmazzata[0].slice(), snap.accuseSmazzata[1].slice()] : [[], []];
    carteGiocateIds = snap.carteGiocateIds ? Object.assign({}, snap.carteGiocateIds) : {};
    if (snap.mazzo) mazzo = snap.mazzo.slice();

    riproduciAudio('sounds/teck.wav');
    impostaMessaggioStato(TRESSETTE_LANG.mossaAnnullata);
    aggiornaEvidenzaTurno();
    renderTutto();
    aggiornaStatoUndoUI();
    aggiornaBarraSegnaliUI();
}

function aggiornaStatoUndoUI() {
    const btn = document.getElementById('btn-undo');
    if (!btn) return;
    const canUndo = (undoStack.length > 0 && !partitaFinita && !inAttesaClickAccuse && ((turno === 0 && !animando) || inAttesaClickFinePresa));
    btn.disabled = !canUndo;
}

// === STATISTICHE LOCALI ===
function caricaStatisticheTressette() {
    const k = 'tressette-stats-' + difficolta;
    try {
        let s = JSON.parse(localStorage.getItem(k));
        if (!s) s = JSON.parse(localStorage.getItem('tressette-stats-tressette'));
        if (s && typeof s.v === 'number') return s;
    } catch (e) {}
    return { v: 0, p: 0, n: 0 };
}

function salvaStatisticheTressette(s) {
    try {
        localStorage.setItem('tressette-stats-' + difficolta, JSON.stringify(s));
        localStorage.setItem('tressette-stats-tressette', JSON.stringify(s));
    } catch (e) {}
}

function caricaStatisticheCiapano() {
    const k = 'ciapano-stats-4-' + difficolta;
    try {
        let s = JSON.parse(localStorage.getItem(k));
        if (!s) s = JSON.parse(localStorage.getItem('ciapano-stats-4'));
        if (Array.isArray(s) && s.length === 4) return s;
    } catch (e) {}
    return [0, 0, 0, 0];
}

function salvaStatisticheCiapano(s) {
    try {
        localStorage.setItem('ciapano-stats-4-' + difficolta, JSON.stringify(s));
        localStorage.setItem('ciapano-stats-4', JSON.stringify(s));
    } catch (e) {}
}

function caricaStatistiche() {
    return (varianteGioco === 'ciapano') ? caricaStatisticheCiapano() : caricaStatisticheTressette();
}

function salvaStatistiche(s) {
    if (varianteGioco === 'ciapano') {
        salvaStatisticheCiapano(s);
    } else {
        salvaStatisticheTressette(s);
    }
}

function aggiornaStatistiche(esito, vincitoreG) {
    if (varianteGioco === 'ciapano') {
        const s = caricaStatisticheCiapano();
        const vincIdx = (typeof vincitoreG === 'number' && vincitoreG >= 0 && vincitoreG < 4) ? vincitoreG : 0;
        s[vincIdx] = (s[vincIdx] || 0) + 1;
        salvaStatisticheCiapano(s);
    } else {
        const s = caricaStatisticheTressette();
        if (esito === 'vinta') s.v++;
        else if (esito === 'persa') s.p++;
        else s.n++;
        salvaStatisticheTressette(s);
    }
    renderStatisticheUI();
}

function renderStatisticheUI() {
    const cont = document.getElementById('stats-righe');
    const headerTitolo = document.getElementById('stats-header-titolo');

    if (varianteGioco === 'ciapano') {
        if (headerTitolo) headerTitolo.textContent = TRESSETTE_LANG.bilancioCiapanoHeader || 'BILANCIO (4 GIOCATORI)';
        if (cont) {
            if (!nomiGiocatori || nomiGiocatori.length < 4) {
                scegliNomi();
            }
            const s = caricaStatisticheCiapano();
            let rowsHtml = '';
            for (let g = 0; g < 4; g++) {
                const nomeG = (g === 0 ? TRESSETTE_LANG.tu : (nomiGiocatori[g] ? nomiGiocatori[g].nome : 'P' + g));
                const winCount = s[g] || 0;
                const winUnit = (window.currentLang === 'en')
                    ? (winCount === 1 ? 'win' : 'wins')
                    : (winCount === 1 ? 'vinta' : 'vinte');
                rowsHtml += `
                    <div class="ciapano-stat-riga ${g === 0 ? 'tu' : ''}">
                        <span class="ciapano-stat-nome">${nomeG}</span>
                        <span class="ciapano-stat-val">${winCount} <span class="ciapano-stat-unit">${winUnit}</span></span>
                    </div>
                `;
            }
            cont.innerHTML = `<div class="ciapano-stats-lista">${rowsHtml}</div>`;
        }
    } else {
        if (headerTitolo) headerTitolo.textContent = TRESSETTE_LANG.bilancio || 'BILANCIO';
        if (cont) {
            const s = caricaStatisticheTressette();
            cont.innerHTML = `
                <div class="info-blocco">
                    <div class="info-label">${TRESSETTE_LANG.vinte}</div>
                    <div class="stat-valore" id="stat-vinte" style="color: #7fe07f;">${s.v}</div>
                </div>
                <div class="info-blocco">
                    <div class="info-label">${TRESSETTE_LANG.perse}</div>
                    <div class="stat-valore" id="stat-perse" style="color: #ff8f8f;">${s.p}</div>
                </div>
                <div class="info-blocco">
                    <div class="info-label">${TRESSETTE_LANG.patte}</div>
                    <div class="stat-valore" id="stat-patte" style="color: #ffd700;">${s.n}</div>
                </div>
            `;
        }
    }
}

function resetStatistiche() {
    if (!confirm(TRESSETTE_LANG.resetChiedi)) return;
    if (varianteGioco === 'ciapano') {
        salvaStatisticheCiapano([0, 0, 0, 0]);
    } else {
        salvaStatisticheTressette({ v: 0, p: 0, n: 0 });
    }
    renderStatisticheUI();
}

// === CAMBIO MAZZO E OPZIONI ===
function cambiaMazzo() {
    const temi = ['napoletane', 'bresciane', 'francesi'];
    const cur = localStorage.getItem('tressette-deck-theme') || 'napoletane';
    const next = temi[(temi.indexOf(cur) + 1) % temi.length];
    impostaTemaMazzo(next);
}

function impostaTemaMazzo(tema) {
    localStorage.setItem('tressette-deck-theme', tema);
    const cg = document.getElementById('campogioco');
    if (cg) {
        cg.classList.remove('napoletane', 'bresciane', 'francesi');
        cg.classList.add(tema);
    }
    const btn = document.getElementById('btn-mazzo');
    if (btn) btn.textContent = TRESSETTE_LANG.mazzo[tema];
    document.querySelectorAll('[data-opt-mazzo]').forEach(b => {
        b.classList.toggle('attiva', b.getAttribute('data-opt-mazzo') === tema);
    });

    // Aggiorna nomi delle accuse in corso se cambia mazzo
    accuseSmazzata.forEach(coppia => {
        coppia.forEach(a => {
            if (a.tipo === 'napoli' && a.seme) {
                const ns = getNomeSeme(a.seme, tema);
                a.dettaglio = ns;
                a.nome = TRESSETTE_LANG.napoliNome(ns, a.punti);
            }
        });
    });
    codaAccuseDaMostrare.forEach(a => {
        if (a.tipo === 'napoli' && a.seme) {
            const ns = getNomeSeme(a.seme, tema);
            a.dettaglio = ns;
            a.nome = TRESSETTE_LANG.napoliNome(ns, a.punti);
        }
    });

    aggiornaTestoOpzioneAssoBastoni();
    renderTutto();
}

function aggiornaTestoOpzioneAssoBastoni() {
    const lbl = document.getElementById('lbl-gruppo-bastoni') || document.querySelector('#gruppo-opz-bastoni .opzione-label');
    const txt = document.getElementById('lbl-asso-bastoni-testo');
    const isFr = (getTemaMazzoAttivo() === 'francesi');
    if (window.currentLang === 'en') {
        if (lbl) lbl.textContent = isFr ? 'Ace of Spades rule in Traversone:' : 'Ace of Batons rule in Traversone:';
        if (txt) txt.textContent = isFr ? 'Ace of Spades penalty (+11 pt)' : 'Ace of Batons penalty (+11 pt)';
    } else {
        if (lbl) lbl.textContent = isFr ? 'Regola Asso di Picche nel Traversone:' : 'Regola Asso di Bastoni nel Traversone:';
        if (txt) txt.textContent = isFr ? 'Asso di Picche penalità (+11 pt)' : 'Asso di Bastoni penalità (+11 pt)';
    }
    const btn = document.getElementById('btn-asso-bastoni');
    if (btn) btn.textContent = isFr ? (window.currentLang === 'en' ? 'ACE OF SPADES PENALTY (+11 pt)' : 'ASSO DI PICCHE PENALITÀ (+11 pt)') : (window.currentLang === 'en' ? 'ACE OF BATONS PENALTY (+11 pt)' : 'ASSO DI BASTONI PENALITÀ (+11 pt)');
}

function toggleScoperte() {
    maniScoperte = !maniScoperte;
    const btn = document.getElementById('btn-scoperte');
    if (btn) btn.textContent = maniScoperte ? '👁 COPERTE' : '👁 SCOPERTE';
    renderTutto();
}

// === GESTIONE MODALI ===
function apriModale(id) {
    const sch = document.getElementById('schermo');
    if (sch) sch.style.display = 'block';
    const m = document.getElementById(id);
    if (m) m.style.display = 'flex';
}

function chiudiModali() {
    const sch = document.getElementById('schermo');
    if (sch) sch.style.display = 'none';
    document.querySelectorAll('.form-tressette').forEach(el => el.style.display = 'none');
    document.querySelectorAll('#campogioco .finish-banner').forEach(function (b) { b.remove(); });
}

function apriModaleInizio() {
    caricaOpzioniSalvate();
    aggiornaTestoOpzioneAssoBastoni();
    apriModale('modale-inizio');
}

function richiediNuovaPartita() {
    // Partita conclusa: il reload rinnova pubblicità, interstitial e statistiche
    if (partitaFinita) {
        try { sessionStorage.removeItem('tressette-partita-in-corso'); } catch (e) {}
        ricaricaPagina();
        return;
    }
    // Se la partita non è ancora iniziata o le mani sono vuote
    if (!mani || !mani.length || mani.every(function (m) { return !m || m.length === 0; })) {
        apriModaleInizio();
        return;
    }
    const sch = document.getElementById('schermo');
    if (sch) sch.style.display = 'block';
    const conf = document.getElementById('confermatermina');
    if (conf) conf.style.display = 'flex';
    if (typeof setupAmazonFinishBanner === 'function') {
        setupAmazonFinishBanner('confermatermina', {
            modalStyle: { overflow: 'visible' },
            targetTop: 470,
            applyModalTop: false,
            bannerHeight: 300,
            bannerTopOffset: 325,
            leftOffset: 0
        });
    }
}

// Impostazioni da modale inizio partita
function selezionaVariante(v) {
    varianteGioco = v;
    try { localStorage.setItem('tressette-variante', v); } catch (e) {}
    document.querySelectorAll('[data-opt-variante]').forEach(b => {
        b.classList.toggle('attiva', b.getAttribute('data-opt-variante') === v);
    });
    // Mostra/nascondi opzioni specifiche Ciapanò o Accuse Tressette
    const grpBastoni = document.getElementById('gruppo-opz-bastoni');
    const grpAccuse = document.getElementById('gruppo-opz-accuse');
    if (grpBastoni) grpBastoni.style.display = (v === 'ciapano' ? 'block' : 'none');
    if (grpAccuse) grpAccuse.style.display = (v === 'tressette' ? 'block' : 'none');
    aggiornaTitoloGioco();
    renderStatisticheUI();
}

function selezionaModalita(n) {
    modalitaGiocatori = n;
    try { localStorage.setItem('tressette-modalita', n); } catch (e) {}
    document.querySelectorAll('[data-opt-modalita]').forEach(b => {
        b.classList.toggle('attiva', parseInt(b.getAttribute('data-opt-modalita'), 10) === n);
    });
}

function selezionaDifficolta(d) {
    difficolta = d;
    try { localStorage.setItem('tressette-difficolta', d); } catch (e) {}
    document.querySelectorAll('[data-opt-diff]').forEach(b => {
        b.classList.toggle('attiva', b.getAttribute('data-opt-diff') === d);
    });
    renderStatisticheUI();
}

function selezionaMazzoInizio(tema) {
    if (['napoletane', 'bresciane', 'francesi'].indexOf(tema) < 0) return;
    impostaTemaMazzo(tema);
}

function selezionaTarget(t) {
    targetPunti = parseInt(t, 10);
    try { localStorage.setItem('tressette-target', targetPunti); } catch (e) {}
    document.querySelectorAll('[data-opt-target]').forEach(b => {
        b.classList.toggle('attiva', parseInt(b.getAttribute('data-opt-target'), 10) === targetPunti);
    });
}

function toggleAssoBastoni(val) {
    if (typeof val === 'boolean') {
        assoBastoniSpeciale = val;
    } else {
        assoBastoniSpeciale = !assoBastoniSpeciale;
    }
    try { localStorage.setItem('tressette-asso-bastoni', assoBastoniSpeciale ? 'true' : 'false'); } catch (e) {}
    const chk = document.getElementById('chk-asso-bastoni');
    if (chk) chk.checked = assoBastoniSpeciale;
    const btn = document.getElementById('btn-asso-bastoni');
    if (btn) btn.classList.toggle('attiva', assoBastoniSpeciale);
}

function toggleAccuse(val) {
    if (typeof val === 'boolean') {
        accuseAttive = val;
    } else {
        accuseAttive = !accuseAttive;
    }
    try { localStorage.setItem('tressette-accuse', accuseAttive ? 'true' : 'false'); } catch (e) {}
    const chk = document.getElementById('chk-accuse');
    if (chk) chk.checked = accuseAttive;
    const btn = document.getElementById('btn-accuse');
    if (btn) btn.classList.toggle('attiva', accuseAttive);
}

function toggleSegnali(val) {
    if (typeof val === 'boolean') {
        segnaliAttivi = val;
    } else {
        segnaliAttivi = !segnaliAttivi;
    }
    try { localStorage.setItem('tressette-segnali', segnaliAttivi ? 'true' : 'false'); } catch (e) {}
    const chk = document.getElementById('chk-segnali');
    if (chk) chk.checked = segnaliAttivi;
}

function caricaOpzioniSalvate() {
    try {
        const vSalvata = localStorage.getItem('tressette-variante');
        if (vSalvata === 'ciapano' || vSalvata === 'tressette') {
            selezionaVariante(vSalvata);
        } else {
            selezionaVariante('tressette');
        }

        const tSalvato = localStorage.getItem('tressette-target');
        if (tSalvato) {
            const tNum = parseInt(tSalvato, 10);
            if ([21, 31, 11].includes(tNum)) {
                selezionaTarget(tNum);
            }
        } else {
            selezionaTarget(21);
        }

        const accSalvate = localStorage.getItem('tressette-accuse');
        if (accSalvate !== null) {
            accuseAttive = (accSalvate === 'true');
        } else {
            accuseAttive = false;
        }
        const chkAcc = document.getElementById('chk-accuse');
        if (chkAcc) chkAcc.checked = accuseAttive;
        const btnAcc = document.getElementById('btn-accuse');
        if (btnAcc) btnAcc.classList.toggle('attiva', accuseAttive);

        const segSalvati = localStorage.getItem('tressette-segnali');
        segnaliAttivi = (segSalvati === 'true');
        const chkSeg = document.getElementById('chk-segnali');
        if (chkSeg) chkSeg.checked = segnaliAttivi;

        const bastoniSalvati = localStorage.getItem('tressette-asso-bastoni');
        if (bastoniSalvati !== null) {
            assoBastoniSpeciale = (bastoniSalvati === 'true');
        } else {
            assoBastoniSpeciale = false;
        }
        const chkBast = document.getElementById('chk-asso-bastoni');
        if (chkBast) chkBast.checked = assoBastoniSpeciale;
        const btnBast = document.getElementById('btn-asso-bastoni');
        if (btnBast) btnBast.classList.toggle('attiva', assoBastoniSpeciale);
    } catch (e) {
        console.warn('Errore lettura opzioni salvate:', e);
    }
}

function confermaEAvviaPartita() {
    try {
        localStorage.setItem('tressette-variante', varianteGioco);
        localStorage.setItem('tressette-target', targetPunti);
        localStorage.setItem('tressette-accuse', accuseAttive ? 'true' : 'false');
        localStorage.setItem('tressette-segnali', segnaliAttivi ? 'true' : 'false');
        localStorage.setItem('tressette-asso-bastoni', assoBastoniSpeciale ? 'true' : 'false');
    } catch (e) {}
    chiudiModali();
    avviaNuovaPartita();
}

// Inizializzazione pagina al caricamento
document.addEventListener('DOMContentLoaded', function () {
    if (typeof window.waitForInterstitial === 'function') {
        window.waitForInterstitial(initTressette);
    } else {
        initTressette();
    }
});

function initTressette() {
    if (document.getElementById('interstitial-overlay')) {
        var checkOverlay = setInterval(function () {
            if (!document.getElementById('interstitial-overlay')) {
                clearInterval(checkOverlay);
                initTressette();
            }
        }, 100);
        return;
    }

    if (typeof adjustLayout === 'function') {
        adjustLayout();
    }

    // Carica preferenze salvate
    const temaSalvato = localStorage.getItem('tressette-deck-theme') || 'napoletane';
    impostaTemaMazzo(temaSalvato);

    // Inizializza pulsante mute audio
    if (window.initAudioToggle) {
        window.initAudioToggle('#btn-audio');
    }

    // Event listeners bottoni
    function addEv(id, type, fn) {
        const el = document.getElementById(id);
        if (el) el.addEventListener(type, fn);
    }

    addEv('btn-nuova-partita', 'click', function (e) { e.stopPropagation(); richiediNuovaPartita(); });
    addEv('btn-no-continua', 'click', function (e) { e.stopPropagation(); chiudiModali(); });
    addEv('btn-si-termina', 'click', function () {
        try { sessionStorage.removeItem('tressette-partita-in-corso'); } catch (e) {}
        ricaricaPagina();
    });
    addEv('btn-undo', 'click', function (e) { e.stopPropagation(); annullaMossa(); });
    addEv('btn-scoperte', 'click', toggleScoperte);
    addEv('btn-mazzo', 'click', cambiaMazzo);
    addEv('btn-reset-stats', 'click', resetStatistiche);

    // Click ovunque per avanzare la dichiarazione di accuse o per depositare le carte a fine presa
    document.addEventListener('click', (e) => {
        if (inAttesaClickAccuse) {
            if (e.target.closest('button, a, .lang-switch-header, .form-tressette')) return;
            mostraProssimaAccusa();
            return;
        }
        if (inAttesaClickFinePresa && typeof callbackIncassaPresa === 'function') {
            if (e.target.closest('button, a, .lang-switch-header, .form-tressette')) return;
            callbackIncassaPresa();
        }
    });

    if (!nomiGiocatori || nomiGiocatori.length < 4) {
        scegliNomi();
    }
    renderStatisticheUI();

    const elFil = document.getElementById('filigrana-compagno');
    if (elFil) {
        const isEn = (window.currentLang === 'en');
        const txtBase = isEn ? 'Second improved version of the game' : 'Seconda versione migliorata del gioco';
        const linkHtml = isEn
            ? '<a href="aboutme-en.html" target="_blank">write to me</a> for suggestions or to report errors'
            : '<a href="aboutme.html" target="_blank">scrivetemi</a> per suggerimenti o per segnalare errori';
        elFil.innerHTML = `${txtBase}<br>${linkHtml}`;
    }

    // Ripristino partita da sessionStorage (reload tra smazzate per refresh banner pubblicitari)
    const salvata = sessionStorage.getItem('tressette-partita-in-corso');
    if (salvata) {
        sessionStorage.removeItem('tressette-partita-in-corso');
        try {
            const s = JSON.parse(salvata);
            smazzataNumero = s.smazzataNumero || 1;
            puntiTorneo = s.puntiTorneo || [0, 0];
            totaleCarteTorneo = s.totaleCarteTorneo || [0, 0];
            totaleAccuseTorneo = s.totaleAccuseTorneo || [0, 0];
            penalitaCarteTorneo = s.penalitaCarteTorneo || [0, 0, 0, 0];
            penalitaSpecialiTorneo = s.penalitaSpecialiTorneo || [0, 0, 0, 0];
            targetPunti = s.targetPunti || 21;
            varianteGioco = s.varianteGioco || 'tressette';
            modalitaGiocatori = s.modalitaGiocatori || 4;
            difficolta = s.difficolta || 'difficile';
            if (s.nomiGiocatori && s.nomiGiocatori.length) nomiGiocatori = s.nomiGiocatori;
            assoBastoniSpeciale = !!s.assoBastoniSpeciale;
            accuseAttive = !!s.accuseAttive;
            segnaliAttivi = !!s.segnaliAttivi;
            window._modalita4 = (modalitaGiocatori === 4);

            aggiornaTitoloGioco();
            chiudiModali();
            if (window.sitoPartita) window.sitoPartita.riprende(varianteGA());
            iniziaNuovaSmazzata();

            window.addEventListener('resize', posizionaAvatarDinamici);
            if (typeof window.registerLayoutResizeListener === 'function') {
                window.registerLayoutResizeListener(() => {
                    posizionaAvatarDinamici();
                });
            }
            return;
        } catch (e) {
            console.warn('Errore ripristino partita da sessionStorage:', e);
        }
    }

    apriModaleInizio();

    window.addEventListener('resize', posizionaAvatarDinamici);
    if (typeof window.registerLayoutResizeListener === 'function') {
        window.registerLayoutResizeListener(() => {
            posizionaAvatarDinamici();
        });
    }
}
