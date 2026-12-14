// promozioni.js - I messaggi del sito negli spazi che erano della pubblicita'
//
// Lo carica site.js, sulle pagine di gioco convertite, quando l'interruttore
// PUBBLICITA e' spento: e' l'alternativa a pubblicita.js e si registra come
// fornitore allo stesso modo, con sitoSpazi.registra().
//
// Riempie due posti:
//   - le due colonne ai lati del gioco, con una scheda verticale;
//   - il riquadro di fine partita, con una scheda orizzontale.
// L'interstitial NON e' affare suo: resta in site.js. I riquadri interni ai
// giochi (quello a rotazione del calcolo enigmatico) per ora restano vuoti.
//
// Non ha ?v= nelle pagine: come site.js e' servito senza cache (.htaccess).
// Le immagini invece stanno in cache un anno: per cambiarne una conviene
// darle un nome nuovo (rummy2.jpg) invece di riscrivere quella vecchia.

(function () {
    'use strict';

    if (!window.sitoSpazi || typeof window.sitoSpazi.registra !== 'function') return;

    // I dati qui sotto (interruttori, catalogo, messaggi, etichette) si possono
    // cambiare a mano oppure con dev/promozioni-editor.html, che li riscrive
    // tali e quali: per questo le righe "var GIOCHI = {", "var MESSAGGI = [",
    // "var ETICHETTE = {" e le loro chiusure vanno lasciate come sono.

    // ══ GLI INTERRUTTORI ═════════════════════════════════════════════════

    // Acceso: lo stesso messaggio a sinistra e a destra. Spento: due diversi.
    var COLONNE_UGUALI = true;

    // Acceso: il riquadro di fine partita ripete il messaggio delle colonne.
    // Spento: ne pesca un altro. Conta solo se COLONNE_UGUALI e' acceso (con
    // due messaggi diversi ai lati, a fine partita se ne pesca comunque uno
    // per conto suo).
    var FINE_UGUALE = true;

    // Ogni quanti secondi cambia l'immagine, quando un messaggio ne ha piu'
    // di una.
    var SECONDI_IMMAGINE = 8;

    var CARTELLA = '/promozioni/';

    // La scheda nella colonna e' larga quanto la colonna, margini a parte.
    // Sotto il minimo non si mette niente; il tetto serve solo a non avere
    // una scheda smisurata sugli schermi larghissimi.
    var COLONNA_MINIMA = 160;
    var SCHEDA_MASSIMA = 600;

    // La finestra dell'immagine ha le proporzioni del campo di gioco.
    var PROPORZIONE = 1024 / 750;

    // ══ IL CATALOGO DEI GIOCHI ═══════════════════════════════════════════
    //
    // La chiave e' il nome della pagina: "burraco" vuol dire burraco.html e
    // burraco-en.html, e le immagini burraco1.jpg, burraco2.jpg...
    //   immagini   quante ce ne sono nella cartella, numerate da 1. Vanno
    //              DICHIARATE: il file non le va a cercare. Se la numerazione
    //              ha dei buchi (un'immagine tolta o spenta) al posto del
    //              numero c'e' l'elenco di quelle da mostrare: [1, 3].
    //   immaginiSpente  i numeri delle immagini che ci sono ma non si
    //              mostrano. Qui non serve a niente: e' il promemoria
    //              dell'editor, per poterle riaccendere.
    //   inLingua   quali numeri hanno anche la versione in lingua, per
    //              esempio { en: [1] } se esiste burraco1-en.jpg. Dove c'e'
    //              si usa quella, altrimenti quella senza suffisso.
    //   regole     il nome della pagina di regole, se c'e' (senza .html): il
    //              pulsante REGOLE compare solo allora.
    //   it, en     nome e riga di descrizione.
    //   pagina     solo se la pagina non sta nella radice col nome della
    //              chiave: il percorso dalla radice, senza lingua e senza
    //              .html ('musica/accordi/index'). Allora anche "regole" e'
    //              un percorso dalla radice.
    //   strumento  true per le pagine che non sono un gioco: i pulsanti
    //              dicono APRI e GUIDA invece di GIOCA e REGOLE.
    var GIOCHI = {
        scala40: {
            immagini: 1, inLingua: { en: [1] }, regole: 'regole-scala40',
            it: { nome: 'Scala 40', testo: 'Si apre con quaranta punti, poi scale, tris e jolly: vince chi resta per primo senza carte. E\' il gioco classico di questo sito che ha tanti affezionati giocatori da più di 15 anni.' },
            en: { nome: 'Scala 40', testo: 'Open with forty points, then runs, sets and jokers: the first to get rid of every card wins. It is the classic game of this site, with many loyal players for more than 15 years.' }
        },
        burraco: {
            immagini: 1, inLingua: { en: [1] }, regole: 'regole-burraco',
            it: { nome: 'Burraco', testo: 'Un grande classico introdotto di recente nel sito ma che ha già conquistato molti giocatori.' },
            en: { nome: 'Burraco', testo: 'A great classic, added to the site only recently but already loved by many players.' }
        },
        scopa: {
            immagini: 3, inLingua: { en: [1, 2, 3] }, regole: 'regole-scopa',
            it: { nome: 'Scopa', testo: 'Il classico delle carte italiane: prese, scope, settebello e primiera contro il computer. Si gioca con carte francesi, napoletane o bresciane.' },
            en: { nome: 'Scopa', testo: 'The Italian card classic: captures, sweeps, the seven of coins and primiera against the computer. Play with French, Neapolitan or Brescian cards.' }
        },
        'scopa-bresciana': {
            immagini: [3], inLingua: { en: [3] }, pagina: 'scopa', regole: 'regole-scopa',
            it: { nome: 'Scopa Bresciana', testo: 'La scopa bresciana è molto più ricca della scopa normale... Ci sono piccate, simili, quadriglie, napola... Provatela. Dalle mie parti si chiama "QUATTRO IN TAVOLA".' },
            en: { nome: 'Brescian Scopa', testo: 'Brescian Scopa is much richer than ordinary Scopa... There are Piccate, Simili, Quadriglie, Napola... Give it a try.' }
        },
        'scopa-cirulla': {
            immagini: 1, inLingua: { en: [1] }, pagina: 'scopa', regole: 'regole-scopa',
            it: { nome: 'Cirulla', testo: 'NUOVA! Gentilmente richiesta dalla giocatrice Maria. La celebre variante ligure della Scopa: somma a 15, Asso pigliatutto, Buone da 3 e Decino, la Matta (7 di Cuori), Piccola e Grande. Provatela!' },
            en: { nome: 'Cirulla', testo: 'NEW! Kindly requested by player Maria. The famous Ligurian variant of Scopa: sum to 15, Ace sweeps all, Buone (+3) and Decino (+10), the Matta (7 of Hearts), Piccola and Grande. Give it a try!' }
        },
        machiavelli: {
            immagini: 1, inLingua: { en: [1] }, regole: 'regole-machiavelli',
            it: { nome: 'Machiavelli', testo: 'Il grande classico di questo sito, da 15 anni insieme con scala40. Ne vado particolarmente orgoglioso. La sua abilità stupisce anche me che l\'ho creato...' },
            en: { nome: 'Machiavelli', testo: 'The great classic of this site, here for 15 years together with Scala 40. I am especially proud of it. How well it plays surprises even me, and I made it...' }
        },
        rummy: {
            immagini: 1, inLingua: { en: [1] }, regole: 'regole-rummy',
            it: { nome: 'Gin Rummy', testo: 'Dieci carte, un avversario: combina tris e scale e bussa quando ti resta poco in mano. E\' un classico americano che non conosco molto. Spero che giochi in modo decente.' },
            en: { nome: 'Gin Rummy', testo: 'Ten cards, one opponent: build sets and runs and knock when there is little left in your hand. It is an American classic I do not know very well. I hope it plays decently.' }
        },
        spider: {
            immagini: 1, inLingua: { en: [1] }, regole: 'regole-spider',
            it: { nome: 'Solitario Spider', testo: 'Dieci colonne e due mazzi: componi le scale dal re all\'asso, a uno, due o quattro semi. Un grande classico.' },
            en: { nome: 'Spider Solitaire', testo: 'Ten columns and two decks: build the runs from king down to ace, with one, two or four suits. A great classic.' }
        },
        klondike: {
            immagini: 1, inLingua: { en: [1] }, regole: 'regole-klondike',
            it: { nome: 'Solitario Klondike', testo: 'Il solitario per eccellenza: sette colonne, quattro semi da ricomporre dall\'asso al re.' },
            en: { nome: 'Klondike Solitaire', testo: 'The classic patience: seven columns, four suits to build from ace to king.' }
        },
        freecell: {
            immagini: 1, inLingua: { en: [1] }, regole: 'regole-freecell',
            it: { nome: 'Solitario FreeCell', testo: 'NUOVO! Gentilmente richiesto da Lisa. Tutte le 52 carte scoperte fin dalla prima mossa: quattro celle libere, strategia pura e 32.000 partite numerate.' },
            en: { nome: 'FreeCell Solitaire', testo: 'NEW! Kindly requested by Lisa. All 52 cards face-up from the very first move: four free cells, pure strategy and 32,000 classic numbered deals.' }
        },
        eightoff: {
            immagini: 1, inLingua: { en: [1] }, regole: 'regole-eightoff',
            it: { nome: 'Solitario Eight Off', testo: 'NUOVO! Gentilmente richiesto da Lisa. Il celebre cugino del FreeCell: 8 celle di riserva, scale dello stesso seme e solo Re nelle colonne vuote.' },
            en: { nome: 'Eight Off Solitaire', testo: 'NEW! Kindly requested by Lisa. The classic cousin of FreeCell: 8 reserve cells, build down by suit and Kings only in empty columns.' }
        },
        briscola: {
            immagini: 3, inLingua: { en: [1, 2, 3] }, regole: 'regole-briscola',
            it: { nome: 'Briscola', testo: 'Chi non ha mai giocato a briscola (in Italia) alzi la mano. Uno contro uno o in coppia, con le carte napoletane, bresciane o francesi: 120 punti in palio.' },
            en: { nome: 'Briscola', testo: 'Raise your hand if you have never played Briscola (in Italy, that is). One against one or in pairs, with Neapolitan, Brescian or French cards: 120 points to play for.' }
        },
        tressette: {
            immagini: 3, inLingua: { en: [1, 2, 3] }, regole: 'regole-tressette',
            it: { nome: 'Tressette', testo: 'In quattro, a coppie: si risponde al seme e si contano i punti. C\'è anche il Traversone (ciapanò), dove vince chi ne fa meno.' },
            en: { nome: 'Tressette', testo: 'Four players in pairs: follow suit and count the points. There is also Traversone, where the fewest points win.' }
        },
        woowoo: {
            immagini: 1, inLingua: { en: [1] }, regole: 'regole-woowoo',
            it: { nome: 'WooWoo', testo: 'Gira gli scambi e porta ogni treno alla sua stazione prima che scada il tempo, senza farli scontrare. Mi piace molto e ne vado molto orgoglioso, ma sembra che ai miei giocatori non interessi molto. Forse perché non lo conoscete...' },
            en: { nome: 'WooWoo', testo: 'Turn the switches and bring every train to its station before time runs out, without letting them crash. I like it a lot and I am very proud of it, but my players do not seem very interested. Maybe because you do not know it yet...' }
        },
        quindici: {
            immagini: 1, inLingua: { en: [1] }, regole: 'regole-quindici',
            it: { nome: 'Gioco del 15', testo: 'Un semplice classico passatempo. Fai scorrere le tessere nel vuoto e rimettile in ordine da 1 a 15, con meno mosse che puoi. Ora si può giocare anche con le immagini!' },
            en: { nome: '15 Puzzle', testo: 'A simple classic pastime. Slide the tiles into the gap and put them back in order from 1 to 15, in as few moves as you can. Now you can also play with pictures!' }
        },
        puzzle: {
            immagini: 1, regole: 'regole-puzzle',
            it: { nome: 'Puzzle', testo: 'NUOVO! Ricomponi quadri famosi, fotografie o le tue foto personali su un grande tavolo 3:2. Scegli tra tessere quadrate a scambio o tessere sagomate ad incastro, da 24, 54 o 96 pezzi.' },
            en: { nome: 'Puzzle', testo: 'NEW! Assemble famous paintings, photographs or your own pictures on a wide 3:2 board. Choose between square swap tiles or interlocking jigsaw pieces, with 24, 54 or 96 pieces.' }
        },
        backgammon: {
            immagini: 1, inLingua: { en: [1] }, regole: 'regole-backgammon',
            it: { nome: 'Backgammon', testo: 'NUOVO! Gentilmente richiesto dal giocatore Antonio. Uno dei giochi da tavolo più antichi al mondo: dadi, strategia, barra e catture contro il computer su tre livelli.' },
            en: { nome: 'Backgammon', testo: 'NEW! Kindly requested by player Antonio. One of the oldest board games in the world: dice, strategy, the bar and hits against the computer on three levels.' }
        },
        sudoku: {
            immagini: 1, inLingua: { en: [1] }, regole: 'regole-sudoku',
            it: { nome: 'Sudoku', testo: 'Tre livelli, la matita per gli appunti e i suggerimenti quando servono. Il passatempo degli anni 2000.' },
            en: { nome: 'Sudoku', testo: 'Three levels, a pencil for your notes and hints when you need them. The pastime of the 2000s.' }
        },
        calcolo: {
            immagini: 1, inLingua: { en: [1] }, regole: 'regole-calcolo',
            it: { nome: 'Calcolo Enigmatico', testo: 'A ogni lettera una cifra: ricostruisci le sei operazioni a forza di logica. Un classico dei settimanali di enigmistica.' },
            en: { nome: 'Cross Figure', testo: 'One digit for each letter: work out the six sums by logic alone. A classic of Italian puzzle magazines.' }
        },
        quadrati: {
            immagini: 1, inLingua: { en: [1] }, regole: 'regole-quadrati',
            it: { nome: 'Quadrati', testo: 'Un lato a testa fra i puntini: chi chiude un quadretto se lo prende e gioca ancora. Si giocava a scuola sui fogli a quadretti.' },
            en: { nome: 'Dots and Boxes', testo: 'One side each between the dots: close a box and it is yours, and you move again. We used to play it at school on squared paper.' }
        },
        dama: {
            immagini: 1, inLingua: { en: [1] }, regole: 'regole-dama',
            it: { nome: 'Dama', testo: 'La dama italiana contro il computer, su tre livelli: la presa è obbligatoria.' },
            en: { nome: 'Checkers', testo: 'Italian checkers against the computer, on three levels: capturing is compulsory.' }
        },
        'dama-cinese': {
            immagini: 1, inLingua: { en: [1] }, regole: 'regole-dama-cinese',
            it: { nome: 'Dama cinese', testo: 'Dieci pedine da portare dall\'altra parte della stella, saltando sopra quelle di tutti. In due, tre, quattro o sei giocatori.' },
            en: { nome: 'Chinese Checkers', testo: 'Ten pieces to bring to the far side of the star, jumping over everyone else\'s. For two, three, four or six players.' }
        },
        scacchi: {
            immagini: 1, inLingua: { en: [1] }, regole: 'regole-scacchi',
            it: { nome: 'Scacchi', testo: 'Una partita a scacchi contro il computer, su tre livelli, con i suggerimenti se li vuoi.' },
            en: { nome: 'Chess', testo: 'A game of chess against the computer, on three levels, with hints if you want them.' }
        },
        mulino: {
            immagini: 1, inLingua: { en: [1] }, regole: 'regole-mulino',
            it: { nome: 'Mulino (Filetto)', testo: 'Nove pedine a testa: metti in fila tre delle tue e togline una all\'avversario. Famoso perché si trova sul retro delle scacchiere.' },
            en: { nome: 'Nine Men\'s Morris', testo: 'Nine pieces each: line up three of yours and take one from your opponent. Famous for being printed on the back of chessboards.' }
        },
        'battaglia-navale': {
            immagini: 1, inLingua: { en: [1] }, regole: 'regole-battaglia-navale',
            it: { nome: 'Battaglia Navale', testo: 'Schiera la flotta e affonda quella del computer, un colpo alla volta. Classica distrazione dei tempi della scuola.' },
            en: { nome: 'Battleship', testo: 'Deploy your fleet and sink the computer\'s, one shot at a time. The classic distraction of school days.' }
        },
        navale: {
            immagini: 1, inLingua: { en: [1] }, regole: 'regole-navale',
            it: { nome: 'Solitario Navale', testo: 'La battaglia navale da risolvere con la logica: i numeri sul bordo dicono dove sono le navi.' },
            en: { nome: 'Battleship Solitaire', testo: 'Battleship as a logic puzzle: the numbers on the edge tell you where the ships are.' }
        },
        mahjong: {
            immagini: 2, inLingua: { en: [1, 2] }, regole: 'regole-mahjong',
            it: { nome: 'Mahjong', testo: 'Il solitario cinese delle tessere: 25 schemi di gioco (compresi 5 completi da 144 tessere, richiesti da Manuela), tessere Classiche o Medievali (richieste da Antonio) e record giornaliero, settimanale e assoluto.' },
            en: { nome: 'Mahjong', testo: 'The Chinese tile solitaire: 25 board layouts (including 5 full 144-tile challenges, requested by Manuela), Classic or Medieval tiles (requested by Antonio), plus daily, weekly and all-time records.' }
        },
        domino: {
            immagini: 1, inLingua: { en: [1] }, regole: 'regole-domino',
            it: { nome: 'Domino', testo: 'Attacca le tessere per numero e resta senza prima del computer, a pesca o a chiusura.' },
            en: { nome: 'Domino', testo: 'Match the tiles by number and run out before the computer, in the draw or the block game.' }
        },
        minato: {
            immagini: 1, inLingua: { en: [1] }, regole: 'regole-minato',
            it: { nome: 'Campo Minato', testo: 'Scopri le caselle senza toccare le mine: i numeri dicono quante ce ne sono intorno. Nostalgia di windows 95?' },
            en: { nome: 'Minesweeper', testo: 'Uncover the squares without hitting a mine: the numbers tell you how many are around. Missing Windows 95?' }
        },
        'codice-segreto': {
            immagini: 1, inLingua: { en: [1] }, regole: 'regole-codice-segreto',
            it: { nome: 'Codice Segreto', testo: 'Indovina la combinazione di colori in dieci tentativi, leggendo gli indizi a ogni prova. Era famoso con un altro nome, ma non ve lo posso dire... Se ve lo ricordate scrivetemelo 😉' },
            en: { nome: 'Secret Code', testo: 'Guess the colour combination in ten tries, reading the clues after each attempt. It was famous under another name, but I cannot tell you... If you remember it, write to me 😉' }
        },
        mattoncini: {
            immagini: 1, inLingua: { en: [1] }, regole: 'regole-mattoncini',
            it: { nome: 'Mattoncini', testo: 'I pezzi cadono, tu li giri e li incastri: una riga piena sparisce, e si va sempre più veloci.' },
            en: { nome: 'Bricks', testo: 'The pieces fall, you turn them and fit them in: a full row disappears, and it keeps getting faster.' }
        },
        rimbalzo: {
            immagini: 1, inLingua: { en: [1] }, regole: 'regole-rimbalzo',
            it: { nome: 'Rimbalzo', testo: 'Ho voluto sfidare l\'intelligenza artificiale a inventare un gioco nuovo ispirandosi agli altri giochi del sito. Ha creato Rimbalzo, un gioco di strategia su griglia 7×7, inventato e sviluppato da Gemini. Sono curioso di sapere se vi piace.' },
            en: { nome: 'Rebound', testo: 'I wanted to challenge artificial intelligence to invent a new game, taking inspiration from the other games on this site. It created Rebound, a strategy game on a 7×7 grid, invented and developed by Gemini. I am curious to know if you like it.' }
        },
        intervalli: {
            immagini: 1, inLingua: { en: [1] }, strumento: true, pagina: 'musica/intervalli/index', regole: 'musica/intervalli/guida-intervalli',
            it: { nome: 'Intervalli', testo: 'Allena l\'orecchio: ascolta due note e riconosci l\'intervallo, su cinque livelli.' },
            en: { nome: 'Intervals', testo: 'Train your ear: listen to two notes and name the interval, on five levels.' }
        },
        accordi: {
            immagini: 1, inLingua: { en: [1] }, strumento: true, pagina: 'musica/accordi/index', regole: 'musica/accordi/guida-accordi',
            it: { nome: 'Accordi', testo: 'Ascolta l\'accordo e riconoscilo: maggiore, minore, settime e via via fino al jazz.' },
            en: { nome: 'Chords', testo: 'Listen to the chord and name it: major, minor, sevenths and all the way to jazz.' }
        },
        scale: {
            immagini: 1, inLingua: { en: [1] }, strumento: true, pagina: 'musica/scale/index', regole: 'musica/scale/guida-scale',
            it: { nome: 'Scale', testo: 'Ascolta la scala e riconoscila: maggiore, minori, modi, pentatonica e blues.' },
            en: { nome: 'Scales', testo: 'Listen to the scale and name it: major, minors, modes, pentatonic and blues.' }
        },
        metronome: {
            immagini: 1, inLingua: { en: [1] }, strumento: true, regole: 'guida-metronomo',
            it: { nome: 'Metronomo', testo: 'Un metronomo vero nel browser: tempo, suddivisioni e accenti a scelta.' },
            en: { nome: 'Metronome', testo: 'A real metronome in your browser: tempo, subdivisions and accents of your choice.' }
        }
    };

    // ══ I MESSAGGI ═══════════════════════════════════════════════════════
    //
    // Due tipi:
    //   tipo 'gioco'   presenta un gioco del catalogo (campo "gioco"), con i
    //                  pulsanti GIOCA e REGOLE. Non esce mai sulla pagina di
    //                  quel gioco.
    //   tipo 'testo'   un messaggio libero: titolo e testo per lingua, e
    //                  facoltativi "immagine" (un file della cartella, o un
    //                  elenco di file che ruotano; dentro it/en se l'immagine
    //                  ha una scritta e serve una per lingua), "pulsante" (l'etichetta,
    //                  dentro it/en) e "link" (dove porta). Un link a una
    //                  pagina del sito ('/aboutme.html') va scritto in
    //                  italiano: in inglese diventa da solo '/aboutme-en.html',
    //                  e si apre in una scheda nuova come gli altri link a
    //                  aboutme del sito (il suo CHIUDI la richiude). Anche qui
    //                  "immaginiSpente" e' il promemoria dell'editor.
    //                  "regole" (facoltativo, scritto come "link") aggiunge
    //                  il secondo pulsante, REGOLE, come nei messaggi gioco.    // Per tutti:
    //   id       il nome con cui il messaggio finisce in Analytics
    //   peso     quante probabilita' ha di uscire rispetto agli altri
    //   dove     ['colonne', 'fine']: in quali posti puo' uscire
    //   spento   facoltativo, true: resta qui ma non esce mai
    //   dal, al  facoltativi, 'AAAA-MM-GG' compresi: fuori da li' non esce
    //   soloSu   facoltativo, elenco di giochi: esce solo su quelle pagine
    //   nonSu    facoltativo, elenco di giochi: su quelle pagine non esce
    var MESSAGGI = [
        { id: 'scala40',          tipo: 'gioco', gioco: 'scala40',          peso: 2, dove: ['colonne', 'fine'] },
        { id: 'burraco',          tipo: 'gioco', gioco: 'burraco',          peso: 4, dove: ['colonne', 'fine'] },
        { id: 'scopa',            tipo: 'gioco', gioco: 'scopa',            peso: 2, dove: ['colonne', 'fine'] },
        { id: 'scopa-bresciana',  tipo: 'gioco', gioco: 'scopa-bresciana',  peso: 3, dove: ['colonne', 'fine'], nonSu: ['scopa'] },
        { id: 'scopa-cirulla',    tipo: 'gioco', gioco: 'scopa-cirulla',    peso: 4, dove: ['colonne', 'fine'], nonSu: ['scopa'] },
        { id: 'machiavelli',      tipo: 'gioco', gioco: 'machiavelli',      peso: 4, dove: ['colonne', 'fine'] },
        { id: 'rummy',            tipo: 'gioco', gioco: 'rummy',            peso: 1, dove: ['colonne', 'fine'] },
        { id: 'spider',           tipo: 'gioco', gioco: 'spider',           peso: 3, dove: ['colonne', 'fine'] },
        { id: 'klondike',         tipo: 'gioco', gioco: 'klondike',         peso: 3, dove: ['colonne', 'fine'] },
        { id: 'freecell',         tipo: 'gioco', gioco: 'freecell',         peso: 5, dove: ['colonne', 'fine'] },
        { id: 'eightoff',         tipo: 'gioco', gioco: 'eightoff',         peso: 5, dove: ['colonne', 'fine'] },
        { id: 'briscola',         tipo: 'gioco', gioco: 'briscola',         peso: 3, dove: ['colonne', 'fine'] },
        { id: 'tressette',        tipo: 'gioco', gioco: 'tressette',        peso: 2, dove: ['colonne', 'fine'] },
        { id: 'woowoo',           tipo: 'gioco', gioco: 'woowoo',           peso: 6, dove: ['colonne', 'fine'] },
        { id: 'quindici',         tipo: 'gioco', gioco: 'quindici',         peso: 4, dove: ['colonne', 'fine'] },
        { id: 'puzzle',           tipo: 'gioco', gioco: 'puzzle',           peso: 8, dove: ['colonne', 'fine'] },
        { id: 'backgammon',       tipo: 'gioco', gioco: 'backgammon',       peso: 5, dove: ['colonne', 'fine'] },
        { id: 'sudoku',           tipo: 'gioco', gioco: 'sudoku',           peso: 5, dove: ['colonne', 'fine'] },
        { id: 'calcolo',          tipo: 'gioco', gioco: 'calcolo',          peso: 4, dove: ['colonne', 'fine'] },
        { id: 'quadrati',         tipo: 'gioco', gioco: 'quadrati',         peso: 2, dove: ['colonne', 'fine'] },
        { id: 'dama',             tipo: 'gioco', gioco: 'dama',             peso: 2, dove: ['colonne', 'fine'] },
        { id: 'dama-cinese',      tipo: 'gioco', gioco: 'dama-cinese',      peso: 8, dove: ['colonne', 'fine'] },
        { id: 'scacchi',          tipo: 'gioco', gioco: 'scacchi',          peso: 2, dove: ['colonne', 'fine'] },
        { id: 'mulino',           tipo: 'gioco', gioco: 'mulino',           peso: 3, dove: ['colonne', 'fine'] },
        { id: 'battaglia-navale', tipo: 'gioco', gioco: 'battaglia-navale', peso: 4, dove: ['colonne', 'fine'] },
        { id: 'navale',           tipo: 'gioco', gioco: 'navale',           peso: 1, dove: ['colonne', 'fine'] },
        { id: 'mahjong',          tipo: 'gioco', gioco: 'mahjong',          peso: 4, dove: ['colonne', 'fine'] },
        { id: 'domino',           tipo: 'gioco', gioco: 'domino',           peso: 4, dove: ['colonne', 'fine'] },
        { id: 'minato',           tipo: 'gioco', gioco: 'minato',           peso: 2, dove: ['colonne', 'fine'] },
        { id: 'codice-segreto',   tipo: 'gioco', gioco: 'codice-segreto',   peso: 1, dove: ['colonne', 'fine'] },
        { id: 'mattoncini',       tipo: 'gioco', gioco: 'mattoncini',       peso: 4, dove: ['colonne', 'fine'] },
        { id: 'rimbalzo',         tipo: 'gioco', gioco: 'rimbalzo',         peso: 4, dove: ['colonne', 'fine'] },
        { id: 'intervalli',       tipo: 'gioco', gioco: 'intervalli',       peso: 3, dove: ['colonne', 'fine'] },
        { id: 'accordi',          tipo: 'gioco', gioco: 'accordi',          peso: 3, dove: ['colonne', 'fine'] },
        { id: 'scale',            tipo: 'gioco', gioco: 'scale',            peso: 3, dove: ['colonne', 'fine'] },
        { id: 'metronome',        tipo: 'gioco', gioco: 'metronome',        peso: 3, dove: ['colonne', 'fine'] },
        {
            id: 'mahjong-schemi', tipo: 'testo', peso: 6, dove: ['colonne', 'fine'], nonSu: ['mahjong'],
            immagine: 'mahjong-schemi2.svg',
            link: '/mahjong.html',
            regole: '/regole-mahjong.html',
            it: {
                titolo: 'Mahjong: 25 Schemi!',
                testo: 'NOVITÀ! Gentilmente richiesti da Manuela: ora Mahjong offre 25 schemi di gioco (inclusi 5 complessi da 144 tessere complete!) con galleria visiva, record separati per schema, livelli colorati regolabili e tessere Classiche o Medievali. Provali!',
                pulsante: 'GIOCA'
            },
            en: {
                titolo: 'Mahjong: 25 Layouts!',
                testo: 'NEW! Kindly requested by Manuela: Mahjong now offers 25 board layouts (including 5 complex 144-tile challenges!) with a visual gallery, per-layout records, adjustable layer colors and Classic or Medieval tiles. Try them!',
                pulsante: 'PLAY'
            }
        },
        {
            id: 'scopa-quindici', tipo: 'testo', peso: 5, dove: ['colonne', 'fine'], nonSu: ['scopa'],
            immagine: 'scopa-quindici.svg',
            link: '/scopa.html',
            regole: '/regole-scopa.html',
            it: {
                titolo: 'Scopa a 15',
                testo: 'NUOVA! Gentilmente richiesta dal giocatore Valerio. La variante della Scopa in cui si prende solo formando somma 15, con Primiera classica, in 2 o 4 giocatori. Provatela!',
                pulsante: 'PROVA'
            },
            en: {
                titolo: 'Scopa a 15',
                testo: 'NEW! Kindly requested by player Valerio. The Scopa variant where you capture only by summing to 15, with classic Primiera, for 2 or 4 players. Give it a try!',
                pulsante: 'TRY IT'
            }
        },
        {
            id: 'burraco-1vs1', tipo: 'testo', peso: 4, dove: ['colonne', 'fine'], nonSu: ['burraco'],
            immagine: 'burraco-1vs1.svg',
            link: '/burraco.html',
            regole: '/regole-burraco.html',
            it: {
                titolo: 'Burraco a due giocatori',
                testo: 'NOVITÀ — Ora Burraco è disponibile anche a due giocatori. Gentilmente richiesto da Arianna.',
                pulsante: 'PROVA'
            },
            en: {
                titolo: 'Burraco for two players',
                testo: 'NEW — Burraco can now be played by two players as well. Kindly requested by Arianna.',
                pulsante: 'TRY IT'
            }
        },
        {
            id: 'scrivetemi', tipo: 'testo', peso: 8, dove: ['colonne', 'fine'],
            immagine: 'busta.svg',
            link: '/aboutme.html',
            it: {
                titolo: 'Scrivetemi',
                testo: 'Questo sito è stato creato solo per il mio e il vostro divertimento. Mi fa piacere ricevere i vostri suggerimenti e le vostre opinioni. O anche un saluto.\npostmaster@lucianomanenti.com',
                pulsante: 'SCRIVIMI'
            },
            en: {
                titolo: 'Write to me',
                testo: 'This site was made only for my enjoyment and yours. I am always glad to receive your suggestions and opinions. Or just a hello.\npostmaster@lucianomanenti.com',
                pulsante: 'WRITE TO ME'
            }
        },
        {
            id: 'lavori', tipo: 'testo', peso: 4, dove: ['colonne', 'fine'],
            immagine: 'niente-pubblicita2.svg',
            link: '/aboutme.html',
            it: {
                titolo: 'Niente più pubblicità',
                testo: 'Ho deciso di togliere la pubblicità, ma il sito continua. Ho colto l\'occasione per ripulire il codice. Se qualcosa non funziona, fatemelo sapere. postmaster@lucianomanenti.com',
                pulsante: 'SCRIVIMI'
            },
            en: {
                titolo: 'No more advertising',
                testo: 'I have decided to remove the advertising, but the site goes on. I took the chance to clean up the code. If something does not work, please let me know. postmaster@lucianomanenti.com',
                pulsante: 'WRITE TO ME'
            }
        },
        {
            id: 'woowoo-piange', tipo: 'testo', peso: 4, dove: ['colonne', 'fine', 'interstitial'], nonSu: ['woowoo'],
            immagine: 'woowoo-piange.svg',
            link: '/woowoo.html',
            regole: '/regole-woowoo.html',
            it: {
                titolo: 'Ma perché così pochi giocano a WooWoo?',
                pulsante: 'PROVA'
            },
            en: {
                titolo: 'But why do so few people play WooWoo?',
                pulsante: 'TRY IT'
            }
        },
        {
            id: 'passaparola', tipo: 'testo', peso: 4, dove: ['colonne', 'fine'],
            immagine: ['passaparola.svg', 'passaparola2.svg'],
            it: {
                titolo: 'Passaparola',
                testo: 'Dopo avere tolto la pubblicità, la mia più grande soddisfazione è vedere che giocate in tanti. Fatemi voi pubblicità con gli amici e sui vostri social!'
            },
            en: {
                titolo: 'Spread the word',
                testo: 'Since I removed the advertising, my greatest satisfaction is seeing so many of you play. Be my advertising with your friends and on your social media!'
            }
        },
        {
            id: 'clicca-e-gioca', tipo: 'testo', peso: 6, dove: ['colonne', 'fine', 'interstitial'],
            it: {
                immagine: 'clicca-e-gioca.svg',
                titolo: 'Clicca e gioca',
                testo: 'Niente registrazioni, niente pubblicità, niente popup. Ma dove lo trovate un sito così? Ditelo ai vostri amici!'
            },
            en: {
                immagine: 'clicca-e-gioca-en.svg',
                titolo: 'Click and play',
                testo: 'No sign-up, no advertising, no pop-ups. Where else will you find a site like this? Tell your friends!'
            }
        },
        {
            id: 'natale-canada', tipo: 'testo', peso: 8, dove: ['colonne', 'fine'],
            immagine: 'natale-canada.svg',
            it: {
                titolo: 'Buon Natale dal Canada',
                testo: 'Arnalda mi scrive dalla British Columbia: «Per darmi la gioia di giocare queste partite che ricordo da giovane in Italia. Buon Natale dal Canada B.C.». Grazie Arnalda, buon Natale a te e a tutti quelli che giocano qui.'
            },
            en: {
                titolo: 'Merry Christmas from Canada',
                testo: 'Arnalda writes to me from British Columbia: “For giving me the joy of playing these games I remember from when I was young in Italy. Merry Christmas from Canada B.C.”. Thank you Arnalda, and a merry Christmas to you and to everyone who plays here.'
            }
        },
        {
            id: 'diamoci-del-tu', tipo: 'testo', peso: 4, dove: ['colonne', 'fine', 'interstitial'],
            immagine: 'diamoci-del-tu-2.jpg',
            link: '/aboutme.html',
            it: {
                titolo: 'Diamoci del tu',
                testo: 'Per favore, se mi scrivete, diamoci del tu...',
                pulsante: 'SCRIVIMI'
            },
            en: {
                titolo: 'Call me Luciano',
                testo: 'Please, if you write to me, no need to be formal: just call me Luciano...',
                pulsante: 'WRITE TO ME'
            }
        },
        {
            id: 'black-friday', tipo: 'testo', peso: 12, dove: ['colonne', 'fine'], dal: '2026-11-27', al: '2026-12-13',
            it: {
                immagine: 'black-friday.svg',
                titolo: 'Black Friday Luciano',
                testo: 'Approfittane, lo sconto termina domani!'
            },
            en: {
                immagine: 'black-friday-en.svg',
                titolo: 'Luciano\'s Black Friday',
                testo: 'Hurry up, the discount ends tomorrow!'
            }
        },
        {
            id: 'auguri', tipo: 'testo', peso: 10, dove: ['colonne', 'fine', 'interstitial'], dal: '2026-11-27', al: '2027-01-06',
            link: '/auguri.html',
            it: {
                immagine: 'auguri1.jpg',
                titolo: 'Fai gli auguri ai tuoi amici',
                testo: 'Prepara un biglietto di Natale col tuo nome e il tuo messaggio, e mandalo a chi vuoi: gli farai conoscere il mio sito con tanti giochi che forse non conosceva. Mi pare un bel regalo! E più siamo a giocare, più sono motivato a curare i giochi e a farne di nuovi.',
                pulsante: 'PREPARALO'
            },
            en: {
                immagine: 'auguri1-en.jpg',
                titolo: 'Send your friends a Christmas card',
                testo: 'Make a Christmas card with your name and your own message, and send it to anyone you like: you will introduce them to my site, with lots of games they may not have known about. I think that makes a nice gift! And the more of us play here, the more motivated I am to look after the games and make new ones.',
                pulsante: 'MAKE IT'
            }
        },
        {
            id: 'ritrovarmi', tipo: 'testo', peso: 6, dove: ['colonne', 'fine'],
            immagine: 'ritrovarmi.svg',
            it: {
                titolo: 'Per ritrovarmi',
                testo: 'Per tornare a giocare cerca su Google il nome del gioco seguito da Luciano, per esempio «Briscola Luciano».'
            },
            en: {
                titolo: 'To find me again',
                testo: 'To come back and play, search Google for the name of the game followed by Luciano, for example "Briscola Luciano".'
            }
        },
        {
            id: 'interstitial-puzzle', tipo: 'testo', peso: 6, dove: ['colonne', 'fine'], nonSu: ['puzzle'],
            immagine: 'puzzle1.jpg',
            link: '/puzzle.html',
            regole: '/regole-puzzle.html',
            it: {
                titolo: 'Nuovo gioco: Puzzle!',
                testo: 'È arrivato il nuovo Puzzle su grande tavolo rettangolare: puoi scegliere tra tessere quadrate a scambio oppure un vero puzzle ad incastro con tessere sagomate da 24, 54 o 96 pezzi.\nGioca con quadri famosi, fotografie oppure carica direttamente le tue foto dal dispositivo (restano salvate solo nel tuo browser).',
                pulsante: 'PROVA IL PUZZLE'
            },
            en: {
                titolo: 'New game: Puzzle!',
                testo: 'A brand new Puzzle game on a wide rectangular board is here: choose between square swap tiles or a classic interlocking jigsaw puzzle with 24, 54 or 96 pieces.\nPlay with famous paintings, photographs, or upload your own photos from your device (stored only in your browser).',
                pulsante: 'TRY PUZZLE'
            }
        },
        {
            id: 'interstitial-puzzle-foto', tipo: 'testo', peso: 10, dove: ['interstitial'], nonSu: ['puzzle'],
            immagine: 'puzzle-foto.jpg',
            link: '/puzzle.html',
            regole: '/regole-puzzle.html',
            it: {
                titolo: 'Un puzzle con le tue foto più care',
                testo: 'Gioca a comporre un puzzle con le immagini che ti sono più care.\nLe immagini che carichi dal tuo computer restano nel tuo computer: non vengono mai inviate in rete.',
                pulsante: 'PROVA CON LE TUE FOTO'
            },
            en: {
                titolo: 'A puzzle with your favorite photos',
                testo: 'Play and assemble a puzzle made from the pictures you love most.\nThe photos you load from your computer stay on your computer: they are never uploaded online.',
                pulsante: 'TRY WITH YOUR PHOTOS'
            }
        },
        {
            id: 'interstitial-passaparola', tipo: 'testo', peso: 4, dove: ['colonne', 'fine', 'interstitial'],
            immagine: ['passaparola.svg', 'passaparola2.svg'],
            link: '/aboutme.html',
            it: {
                titolo: 'Un sito gratuito, senza pubblicità',
                testo: 'Ho tolto tutta la pubblicità da questo sito per lasciarvi giocare in pace, senza distrazioni e senza registrazioni.\nLa mia più grande soddisfazione è vedere che giocate in tanti: se vi divertite qui, fatelo conoscere ai vostri amici o scrivetemi un saluto!',
                pulsante: 'SCRIVIMI'
            },
            en: {
                titolo: 'A free site, with no advertising',
                testo: 'I removed all advertising from this site so you can play in peace, with no distractions and no sign-ups.\nMy greatest satisfaction is seeing so many of you play: if you enjoy being here, tell your friends or drop me a hello!',
                pulsante: 'WRITE TO ME'
            }
        }
    ];

    // Le etichette dei pulsanti, uguali per tutti i giochi.
    var ETICHETTE = {
        it: { gioca: 'PROVA', regole: 'REGOLE', apri: 'PROVA', guida: 'GUIDA' },
        en: { gioca: 'TRY IT', regole: 'RULES', apri: 'TRY IT', guida: 'GUIDE' }
    };

    // ══ DA QUI IN GIU' IL MECCANISMO ═════════════════════════════════════

    function lingua() { return window.currentLang || 'it'; }
    function perLingua(blocco) { return blocco[lingua()] || blocco.it; }
    // Le pagine e le immagini in lingua hanno il suffisso della lingua,
    // l'italiano non ne ha: rummy.html, rummy-en.html.
    function suffisso() { return lingua() === 'it' ? '' : '-' + lingua(); }

    // Il link di un messaggio di testo: una pagina del sito scritta in
    // italiano ('/aboutme.html') prende la lingua di chi legge; gli altri
    // (mailto:, indirizzi esterni) restano come sono.
    function linkTesto(link) {
        var m = /^(\/[\w\/-]+)\.html$/.exec(link);
        return m ? m[1] + suffisso() + '.html' : link;
    }

    // Il gioco in cui siamo: il percorso della pagina, senza lingua e senza
    // .html, cercato nel catalogo. Se non c'e' resta il nome della pagina.
    var QUI = (function () {
        var percorso = location.pathname.replace(/^\/+/, '');
        if (!percorso || /\/$/.test(percorso)) percorso += 'index';
        percorso = percorso.replace(/\.html?$/, '').replace(/-[a-z]{2}$/, '');
        for (var k in GIOCHI) {
            if ((GIOCHI[k].pagina || k) === percorso) return k;
        }
        return percorso.split('/').pop();
    })();

    function oggi() {
        var d = new Date();
        function due(n) { return (n < 10 ? '0' : '') + n; }
        return d.getFullYear() + '-' + due(d.getMonth() + 1) + '-' + due(d.getDate());
    }

    function puoUscire(m, dove) {
        if (m.spento) return false;
        if (m.dove && m.dove.indexOf(dove) < 0) return false;
        if (m.tipo === 'gioco' && (m.gioco === QUI || !GIOCHI[m.gioco])) return false;
        if (m.soloSu && m.soloSu.indexOf(QUI) < 0) return false;
        if (m.nonSu && m.nonSu.indexOf(QUI) >= 0) return false;
        var g = oggi();
        if (m.dal && g < m.dal) return false;
        if (m.al && g > m.al) return false;
        return true;
    }

    // Pesca a sorte secondo i pesi, lasciando fuori gli id in "esclusi". Se
    // escludendo non resta niente, pesca fra tutti.
    function pesca(dove, esclusi) {
        var buoni = [], i;
        for (i = 0; i < MESSAGGI.length; i++) {
            if (puoUscire(MESSAGGI[i], dove)) buoni.push(MESSAGGI[i]);
        }
        if (!buoni.length) return null;
        var scelti = [];
        for (i = 0; i < buoni.length; i++) {
            if (!esclusi || esclusi.indexOf(buoni[i].id) < 0) scelti.push(buoni[i]);
        }
        if (!scelti.length) scelti = buoni;
        var totale = 0;
        for (i = 0; i < scelti.length; i++) totale += (scelti[i].peso || 1);
        var r = Math.random() * totale;
        for (i = 0; i < scelti.length; i++) {
            r -= (scelti[i].peso || 1);
            if (r < 0) return scelti[i];
        }
        return scelti[scelti.length - 1];
    }

    // L'ultimo messaggio visto si ricorda per la durata della scheda del
    // browser: i giochi ricominciano ricaricando la pagina, e cosi' a ogni
    // partita nuova il messaggio cambia.
    function ultimoVisto() {
        try { return sessionStorage.getItem('sito_promo_ultimo') || ''; } catch (e) { return ''; }
    }
    function ricordaVisto(id) {
        try { sessionStorage.setItem('sito_promo_ultimo', id); } catch (e) { }
    }

    // I messaggi della pagina: si pescano una volta e restano quelli finche'
    // la pagina non si ricarica.
    var scelta = null;
    function messaggiDellaPagina() {
        if (scelta) return scelta;
        var sx = pesca('colonne', [ultimoVisto()]);
        var dx = sx;
        if (!COLONNE_UGUALI && sx) dx = pesca('colonne', [ultimoVisto(), sx.id]);
        var fine;
        if (COLONNE_UGUALI && FINE_UGUALE && sx && puoUscire(sx, 'fine')) fine = sx;
        else fine = pesca('fine', [sx ? sx.id : '', dx ? dx.id : '']);
        if (sx) ricordaVisto(sx.id);
        scelta = { sinistra: sx, destra: dx, fine: fine };
        return scelta;
    }

    // ── Le immagini ──────────────────────────────────────────────────────

    function immaginiDi(m) {
        var lista = [], i;
        if (m.tipo === 'gioco') {
            var g = GIOCHI[m.gioco];
            var inLingua = (g.inLingua && g.inLingua[lingua()]) || [];
            // Un numero vuol dire "da 1 a quel numero", un elenco e' gia'
            // l'elenco dei numeri.
            var numeri = g.immagini || 0;
            if (typeof numeri === 'number') {
                var quante = numeri;
                numeri = [];
                for (i = 1; i <= quante; i++) numeri.push(i);
            }
            for (i = 0; i < numeri.length; i++) {
                lista.push(CARTELLA + m.gioco + numeri[i] + (inLingua.indexOf(numeri[i]) >= 0 ? suffisso() : '') + '.jpg');
            }
        } else if (m.immagine || perLingua(m).immagine) {
            // L'immagine puo' stare anche dentro it/en, quando ha una scritta.
            var im = perLingua(m).immagine || m.immagine;
            var nomi = (typeof im === 'string') ? [im] : im;
            for (i = 0; i < nomi.length; i++) lista.push(CARTELLA + nomi[i]);
        }
        return lista;
    }

    // La rotazione e' una sola per tutta la pagina: un contatore che avanza
    // a tempo, e ogni finestra mostra l'immagine che gli tocca. Cosi' le due
    // colonne cambiano insieme.
    var giro = 0;
    var orologio = null;
    function mostraGiro() {
        var finestre = document.querySelectorAll('.promo-finestra');
        for (var i = 0; i < finestre.length; i++) {
            var img = finestre[i].querySelectorAll('img');
            for (var j = 0; j < img.length; j++) {
                img[j].className = (j === giro % img.length) ? 'promo-accesa' : '';
            }
        }
    }
    function avviaOrologio() {
        if (orologio) return;
        orologio = setInterval(function () {
            // A scheda nascosta non si gira: nessuno guarda.
            if (document.hidden) return;
            giro++;
            mostraGiro();
        }, SECONDI_IMMAGINE * 1000);
    }

    // ── Analytics ────────────────────────────────────────────────────────

    function conta(evento, m, dove, azione) {
        if (typeof window.gtag !== 'function') return;
        var dati = { promo: m.id, dove: dove, pagina: QUI };
        if (azione) dati.azione = azione;
        else dati.non_interaction = true;
        window.gtag('event', evento, dati);
    }
    // Si contano solo i clic (promo_clic). Le comparse (promo_vista) non si
    // mandano piu' dal 16 novembre 2026: erano un evento a ogni pagina e a ogni
    // fine partita, e non servivano.

    // ── La scheda ────────────────────────────────────────────────────────

    function crea(tag, classe, testo) {
        var el = document.createElement(tag);
        if (classe) el.className = classe;
        if (testo) el.textContent = testo;
        return el;
    }

    function collegamento(classe, href, m, dove, azione) {
        var a = crea('a', classe);
        a.href = href;
        // aboutme e il biglietto di auguri si aprono in una scheda nuova: la
        // partita in corso resta dov'e'.
        if (/^\/(aboutme|auguri)(-[a-z]+)?\.html$/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; }
        a.addEventListener('click', function () { conta('promo_clic', m, dove, azione); });
        return a;
    }

    // Costruisce la scheda di un messaggio. "dove" e' 'colonne' o 'fine': la
    // forma (verticale o orizzontale) la da' la classe, il contenuto e' lo
    // stesso.
    function scheda(m, dove) {
        var s = crea('div', 'spazio-sito promo promo-' + dove);
        var titolo, testo, principale = null, pulsanti = [];
        var et = perLingua(ETICHETTE);

        if (m.tipo === 'gioco') {
            var g = GIOCHI[m.gioco];
            var tx = perLingua(g);
            titolo = tx.nome;
            testo = tx.testo;
            // Dalla radice, cosi' il collegamento vale anche da una
            // pagina che sta in una sottocartella.
            principale = '/' + (g.pagina || m.gioco) + suffisso() + '.html';
            pulsanti.push({ etichetta: g.strumento ? et.apri : et.gioca, href: principale, azione: 'gioca', classe: 'promo-pulsante promo-primo' });
            if (g.regole) {
                pulsanti.push({ etichetta: g.strumento ? et.guida : et.regole, href: '/' + g.regole + suffisso() + '.html', azione: 'regole', classe: 'promo-pulsante' });
            }
        } else {
            var t = perLingua(m);
            titolo = t.titolo;
            testo = t.testo;
            if (m.link) {
                principale = linkTesto(m.link);
                if (t.pulsante) pulsanti.push({ etichetta: t.pulsante, href: principale, azione: 'pulsante', classe: 'promo-pulsante promo-primo' });
            }
            if (m.regole) pulsanti.push({ etichetta: et.regole, href: linkTesto(m.regole), azione: 'regole', classe: 'promo-pulsante' });        }

        var immagini = immaginiDi(m);
        if (immagini.length) {
            var finestra = principale ? collegamento('promo-finestra', principale, m, dove, 'immagine') : crea('div', 'promo-finestra');
            for (var i = 0; i < immagini.length; i++) {
                var img = crea('img', i === giro % immagini.length ? 'promo-accesa' : '');
                img.src = immagini[i];
                img.alt = titolo;
                img.draggable = false;
                finestra.appendChild(img);
            }
            s.appendChild(finestra);
            if (immagini.length > 1) avviaOrologio();
        } else {
            s.className += ' promo-senza-immagine';
        }

        var corpo = crea('div', 'promo-corpo');
        if (titolo) corpo.appendChild(crea('div', 'promo-titolo', titolo));
        if (testo) corpo.appendChild(crea('div', 'promo-testo', testo));
        if (pulsanti.length) {
            var riga = crea('div', 'promo-pulsanti');
            for (var p = 0; p < pulsanti.length; p++) {
                var a = collegamento(pulsanti[p].classe, pulsanti[p].href, m, dove, pulsanti[p].azione);
                a.textContent = pulsanti[p].etichetta;
                riga.appendChild(a);
            }
            corpo.appendChild(riga);
        }
        s.appendChild(corpo);
        return s;
    }

    // ── Lo stile ─────────────────────────────────────────────────────────
    // Tutte le misure della scheda sono in em: basta cambiare il corpo del
    // carattere sulla scheda perche' cresca o cali tutta insieme.
    function mettiStile() {
        if (document.getElementById('promo-stile')) return;
        var st = document.createElement('style');
        st.id = 'promo-stile';
        st.textContent =
            '.promo{box-sizing:border-box;font-family:Arial,Helvetica,sans-serif;color:#e6e7e9;' +
                'background:#4b4e53;border:1px solid #6a6e74;border-radius:.7em;' +
                'padding:.7em;line-height:1.35;text-align:center;}' +
            '.promo *{box-sizing:border-box;}' +
            '.promo-finestra{display:block;position:relative;width:100%;aspect-ratio:1024/750;' +
                'border-radius:.4em;overflow:hidden;flex-shrink:0;}' +
            '.promo-finestra img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:contain;' +
                'opacity:0;transition:opacity 1s;}' +
            '.promo-finestra img.promo-accesa{opacity:1;}' +
            'a.promo-finestra{cursor:pointer;}' +
            '.promo-titolo{font-size:1.3em;font-weight:bold;color:#fff;margin:.1em 0 .25em;}' +
            '.promo-testo{font-size:1em;color:#d9dadd;}' +
            '.promo-pulsanti{display:flex;flex-wrap:wrap;justify-content:center;gap:.5em;margin-top:.7em;}' +
            'a.promo-pulsante{display:inline-block;padding:.45em 1em;border-radius:.4em;font-size:.95em;' +
                'font-weight:bold;letter-spacing:.04em;text-decoration:none;color:#e6e7e9;' +
                'background:transparent;border:1px solid #8a8e94;cursor:pointer;}' +
            'a.promo-pulsante:hover{background:#5c6066;}' +
            'a.promo-pulsante.promo-primo{background:#2c2e32;border-color:#2c2e32;color:#fff;}' +
            'a.promo-pulsante.promo-primo:hover{background:#1d1f22;}' +
            // nella colonna: in piedi, in alto
            '.promo-colonne{display:flex;flex-direction:column;align-items:center;margin:12px 0 auto;flex-shrink:0;}' +
            '.promo-colonne .promo-corpo{width:100%;margin-top:.6em;}' +
            // a fine partita: sdraiata, immagine a sinistra
            '.promo-fine{position:absolute;z-index:50000;display:flex;align-items:center;gap:16px;' +
                'font-size:15px;padding:12px;background:#4b4e53;box-shadow:0 4px 15px rgba(0,0,0,.3);}' +
            '.promo-fine .promo-finestra{width:auto;height:100%;}' +
            '.promo-fine .promo-corpo{flex:1;min-width:0;}' +
            '.promo-fine.promo-senza-immagine .promo-corpo{padding:0 30px;}' +
            // interstitial che copre tutto #campogioco (1024x750)
            '.promo-interstitial-velo{position:absolute;inset:0;width:1024px;height:750px;z-index:100000;' +
                'background:linear-gradient(135deg,#1a3a2a 0%,#0f2a1c 60%,#0a1f14 100%);' +
                'display:flex;align-items:center;justify-content:center;padding:24px;box-sizing:border-box;}' +
            '.promo-interstitial-velo.promo-fisso{position:fixed;width:100%;height:100%;}' +
            '.promo-interstitial{display:flex;flex-direction:column;align-items:center;justify-content:center;' +
                'width:100%;height:100%;padding:22px 44px 20px;box-sizing:border-box;' +
                'background:rgba(0,0,0,.22);border:2px solid #6b9b7a;border-radius:12px;' +
                'box-shadow:inset 0 0 60px rgba(0,0,0,.35);font-size:18px;}' +
            '.promo-interstitial .promo-finestra{width:546px;height:400px;margin-bottom:16px;' +
                'border-radius:10px;box-shadow:0 6px 22px rgba(0,0,0,.55);border:2px solid rgba(255,215,0,.45);}' +
            '.promo-interstitial .promo-corpo{width:100%;max-width:820px;}' +
            '.promo-interstitial .promo-titolo{font-size:1.75em;color:#ffd700;margin:0 0 10px;' +
                'text-shadow:1px 2px 4px rgba(0,0,0,.6);}' +
            '.promo-interstitial .promo-testo{font-size:1em;line-height:1.48;color:#e6f2e6;' +
                'white-space:pre-line;max-width:780px;margin:0 auto;}' +
            '.promo-interstitial .promo-pulsanti{margin-top:16px;gap:12px;}' +
            '.promo-interstitial a.promo-pulsante{padding:10px 26px;font-size:.95em;border-radius:8px;' +
                'border-color:#6b9b7a;color:#fff;background:rgba(0,0,0,.35);}' +
            '.promo-interstitial a.promo-pulsante:hover{background:rgba(255,255,255,.12);border-color:#ffd700;}' +
            '.promo-interstitial a.promo-pulsante.promo-primo{background:#ffd700;border-color:#ffd700;color:#1a2a1e;}' +
            '.promo-interstitial a.promo-pulsante.promo-primo:hover{background:#ffe44d;border-color:#ffe44d;}' +
            '.promo-interstitial-chiudi{margin-top:14px;padding:11px 42px;border:1px solid #6b9b7a;' +
                'border-radius:8px;background:linear-gradient(180deg,#3a7a4a,#2a5a3a);color:#fff;' +
                'font:bold 16px Arial,Helvetica,sans-serif;letter-spacing:.04em;cursor:pointer;transition:background .15s;}' +
            '.promo-interstitial-chiudi:hover{background:linear-gradient(180deg,#4a8a5a,#3a6a4a);border-color:#ffd700;}';
        document.head.appendChild(st);
    }

    // ── Le colonne ───────────────────────────────────────────────────────

    var inColonna = { sinistra: null, destra: null };

    function sistemaColonna(lato, colonna, larghezza, altezza) {
        var m = messaggiDellaPagina()[lato];
        var s = inColonna[lato];
        if (!m || larghezza < COLONNA_MINIMA) {
            if (s && s.parentNode) s.parentNode.removeChild(s);
            return;
        }
        if (!s) s = inColonna[lato] = scheda(m, 'colonne');
        if (s.parentNode !== colonna) colonna.appendChild(s);

        var margine = Math.max(6, Math.round(larghezza * 0.05));
        var largh = Math.min(larghezza - 2 * margine, SCHEDA_MASSIMA);
        var disponibile = altezza - 2 * margine;
        var finestra = s.querySelector('.promo-finestra');
        var testo = s.querySelector('.promo-testo');

        s.style.display = 'flex';
        s.style.width = largh + 'px';
        // Il carattere cresce con la scheda: 12 px a 150 di larghezza, 20 a 400.
        s.style.fontSize = Math.max(12, Math.min(20, 12 + (largh - 150) * 0.032)) + 'px';
        if (testo) testo.style.display = '';
        if (finestra) { finestra.style.width = '100%'; finestra.style.display = ''; }

        // Se in altezza non ci sta: prima si stringe l'immagine (fino a
        // meta'), poi si toglie il testo, e solo alla fine l'immagine.
        if (s.offsetHeight > disponibile && finestra) {
            var altFinestra = finestra.offsetHeight;
            var serve = altFinestra - (s.offsetHeight - disponibile);
            var minima = altFinestra * 0.5;
            finestra.style.width = Math.round(Math.max(serve, minima) * PROPORZIONE) + 'px';
        }
        if (s.offsetHeight > disponibile && testo) {
            testo.style.display = 'none';
            // Tolto il testo l'immagine puo' riallargarsi.
            if (finestra) {
                finestra.style.width = '100%';
                if (s.offsetHeight > disponibile) {
                    var alt2 = finestra.offsetHeight;
                    var serve2 = alt2 - (s.offsetHeight - disponibile);
                    if (serve2 >= alt2 * 0.4) finestra.style.width = Math.round(serve2 * PROPORZIONE) + 'px';
                    else finestra.style.display = 'none';
                }
            }
        }
        if (s.offsetHeight > disponibile) { s.style.display = 'none'; }
    }

    function colonne(info) {
        mettiStile();
        sistemaColonna('sinistra', info.sinistra, info.larghezzaSinistra, info.altezza);
        sistemaColonna('destra', info.destra, info.larghezzaDestra, info.altezza);
    }

    // ── Il fine partita ──────────────────────────────────────────────────

    function finePartita(formId, opzioni) {
        // Il posto lo calcola site.js, con le misure che il gioco passa.
        var posto = window.sitoSpazi.postoFinePartita(formId, opzioni);
        if (!posto) return;
        var m = messaggiDellaPagina().fine;
        if (!m) return;
        mettiStile();
        var s = scheda(m, 'fine');
        s.style.top = (-posto.su) + 'px';
        s.style.left = posto.sinistra + 'px';
        s.style.width = posto.larghezza + 'px';
        s.style.height = posto.altezza + 'px';
        // Nel riquadro il testo ha le sue righe da rispettare: se l'altezza e'
        // poca, il carattere cala con lei.
        s.style.fontSize = Math.max(11, Math.min(16, posto.altezza / 15)) + 'px';
        posto.modale.appendChild(s);
        mostraGiro();
    }

    // ── L'interstitial (messaggi dedicati con dove: ['interstitial']) ────

    function ultimoInterstitial() {
        try { return sessionStorage.getItem('sito_promo_interstitial_ultimo') || ''; } catch (e) { return ''; }
    }
    function ricordaInterstitial(id) {
        try { sessionStorage.setItem('sito_promo_interstitial_ultimo', id); } catch (e) { }
    }

    function interstitial(callback, contenitore) {
        var via = function () { if (typeof callback === 'function') callback(); };
        var eAnteprima = !!contenitore;
        if (!eAnteprima && (!window.sitoSpazi || typeof window.sitoSpazi.interstitialPronto !== 'function' ||
            !window.sitoSpazi.interstitialPronto())) {
            via();
            return;
        }
        var m = pesca('interstitial', eAnteprima ? [] : [ultimoInterstitial()]);
        if (!m) { via(); return; }

        if (!eAnteprima) {
            if (typeof window.sitoSpazi.interstitialSegnaVista === 'function') {
                window.sitoSpazi.interstitialSegnaVista();
            }
            ricordaInterstitial(m.id);
            conta('promo_vista', m, 'interstitial');
        }
        mettiStile();

        var ospite = contenitore || document.getElementById('campogioco') || document.body;
        var suCampo = (ospite !== document.body);
        var velo = crea('div', 'spazio-sito-interstitial promo-interstitial-velo' + (suCampo ? '' : ' promo-fisso'));
        var s = scheda(m, 'interstitial');
        var btnChiudi = crea('button', 'promo-interstitial-chiudi', lingua() === 'en' ? 'Continue to game' : 'Continua a giocare');
        btnChiudi.type = 'button';

        function chiudi() {
            document.removeEventListener('keydown', onEsc);
            if (velo.parentNode) velo.parentNode.removeChild(velo);
            via();
        }
        function onEsc(ev) {
            if (ev.key === 'Escape') chiudi();
        }
        if (!eAnteprima) {
            btnChiudi.addEventListener('click', chiudi);
            document.addEventListener('keydown', onEsc);
        }

        s.appendChild(btnChiudi);
        velo.appendChild(s);
        ospite.appendChild(velo);
        mostraGiro();
    }

    // geometria resta quella di site.js; colonne, finePartita e interstitial sono qui.
    window.sitoSpazi.registra({
        colonne: colonne,
        finePartita: finePartita,
        interstitial: interstitial
    });
})();
