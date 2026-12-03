/* ============================================================================
   RIMBALZO - Motore di gioco, IA Alpha-Beta e Integrazione Canonica (site.js)
   Griglia 7x7 con numeri 1..3 disposti simmetricamente.
   Pedina condivisa: salta in linea retta di esattamente N caselle (N = valore
   della casella corrente), potendo scavalcare caselle gia' occupate.
   Chi lascia l'avversario senza uscite vince.
   ============================================================================ */

(function () {
    'use strict';

    const N = 7;
    const TOTALE_CELLE = N * N;
    const CENTRO = 24; // (3, 3)

    const OWNER_LIBERA = 0;
    const OWNER_TU = 1;
    const OWNER_PC = 2;
    const OWNER_START = 3;

    const STORAGE_STATS = 'rimbalzo_stats_v1';
    const STORAGE_PREFS = 'rimbalzo_prefs_v1';
    const SESSION_RIPARTENZA = 'rimbalzo_ripartenza';

    const isEN = (window.currentLang === 'en');

    // Testi IT / EN
    const T = isEN ? {
        diffLabel: { facile: 'EASY', medio: 'MEDIUM', difficile: 'HARD' },
        diffName: { facile: 'Easy', medio: 'Medium', difficile: 'Hard' },
        recSolTitle: 'BEST — SOLITAIRE',
        recDayTitle: (d, l) => `DAILY ${d} — ${l}`,
        recPcTitle: (l) => `SCORES — ${l}`,
        turnSol: 'Solitaire',
        turnEnd: 'End',
        turnYou: 'You',
        turnPc: 'PC...',
        legendaSol: '<b>Goal:</b> visit as many squares as you can before getting trapped.',
        legendaPc: '<b>Trap your opponent</b> with no legal moves to win.',
        notaSol: 'Visit as many squares as possible before running out of jumps (record: 49 / 49). Undo is always available in Solitaire.',
        notaDay: 'Same 7×7 board for everyone today against the Computer. Can you trap it?',
        notaPc: 'Jump in a straight line by as many squares as the number under the token. Whoever leaves the opponent with no moves wins!',
        msgSolStart: (p) => `Jump by ${p} — try to cover all 49 squares!`,
        msgDayStart: (d, p) => `Daily ${d}: your turn! Jump by ${p}.`,
        msgPcStart: (p) => `Your turn! Jump by ${p} ${p === 1 ? 'square' : 'squares'}.`,
        msgSolStep: (v, p) => `Squares: ${v}/49 — jump by ${p}.`,
        msgPcThink: (p) => `Computer is thinking (jump ${p})...`,
        msgUndo: (p) => `Move undone — jump by ${p}.`,
        msgSolWin: 'AMAZING! You covered all 49 squares!',
        titleSolWin: 'PERFECT 49 / 49!',
        subSolWin: 'You completed the entire board without getting trapped!',
        msgSolEnd: (v) => `Trapped at ${v} of 49 squares!`,
        titleSolEnd: (v) => `${v} / 49 SQUARES`,
        subSolEnd: (p) => `No legal exit at distance ${p} from here.`,
        statsSol: (m, mx) => `Moves completed: <b>${m}</b><br>Your Solitaire best: <b>${mx} / 49</b>`,
        msgWin: 'YOU WIN! The computer is trapped!',
        titleWin: 'YOU WIN!',
        subWin: (p) => `You trapped the computer on a ${p} with no exits!`,
        msgLose: 'TRAPPED! Computer wins.',
        titleLose: 'COMPUTER WINS',
        subLose: (p) => `You were trapped on a ${p} with no exits.`,
        statsPc: (m, v, dl, w, g) => `Game lasted <b>${m}</b> moves (${v} squares claimed)<br>Level <b>${dl}</b>: ${w} won out of ${g}`
    } : {
        diffLabel: { facile: 'FACILE', medio: 'MEDIO', difficile: 'DIFFICILE' },
        diffName: { facile: 'Facile', medio: 'Medio', difficile: 'Difficile' },
        recSolTitle: 'RECORD — SOLITARIO',
        recDayTitle: (d, l) => `SFIDA ${d} — ${l}`,
        recPcTitle: (l) => `BILANCIO — ${l}`,
        turnSol: 'Solitario',
        turnEnd: 'Fine',
        turnYou: 'Tu',
        turnPc: 'PC...',
        legendaSol: '<b>Scopo:</b> visita quante più caselle possibile prima di restare senza uscite.',
        legendaPc: '<b>Vince chi incastra l\'avversario</b> lasciandolo senza uscite.',
        notaSol: 'Visita quante più caselle possibile prima di incastrarti (massimo 49 / 49). In Solitario il tasto Annulla è sempre disponibile.',
        notaDay: 'Lo stesso tabellone 7×7 per tutti oggi, contro il Computer. Riesci a incastrarlo?',
        notaPc: 'Salta in linea retta di tante caselle quanto il numero sotto la pedina. Chi lascia l\'avversario senza uscite vince!',
        msgSolStart: (p) => `Salta di ${p} — prova a coprire tutte le 49 caselle!`,
        msgDayStart: (d, p) => `Sfida del ${d}: tocca a te! Salta di ${p}.`,
        msgPcStart: (p) => `Tocca a te! Salta di ${p} ${p === 1 ? 'casella' : 'caselle'}.`,
        msgSolStep: (v, p) => `Caselle: ${v}/49 — salta di ${p}.`,
        msgPcThink: (p) => `Il computer sta pensando (salto da ${p})...`,
        msgUndo: (p) => `Mossa annullata — salta di ${p}.`,
        msgSolWin: 'INCREDIBILE! Hai coperto tutte le 49 caselle!',
        titleSolWin: 'PERFETTO 49 / 49!',
        subSolWin: 'Hai completato l\'intera scacchiera senza mai incastrarti!',
        msgSolEnd: (v) => `Bloccato a ${v} su 49 caselle!`,
        titleSolEnd: (v) => `${v} / 49 CASELLE`,
        subSolEnd: (p) => `Nessuna uscita a distanza ${p} da qui.`,
        statsSol: (m, mx) => `Mosse completate: <b>${m}</b><br>Tuo record Solitario: <b>${mx} / 49</b>`,
        msgWin: 'HAI VINTO! Il computer è incastrato!',
        titleWin: 'HAI VINTO!',
        subWin: (p) => `Hai chiuso il computer su un ${p} senza uscite!`,
        msgLose: 'INCASTRATO! Vince il computer.',
        titleLose: 'VINCE IL COMPUTER',
        subLose: (p) => `Sei rimasto bloccato su un ${p} senza uscite.`,
        statsPc: (m, v, dl, w, g) => `Partita durata <b>${m}</b> mosse (${v} caselle occupate)<br>Livello <b>${dl}</b>: ${w} vinte su ${g}`
    };

    // Stato della partita
    let modalita = 'pc';          // 'pc' | 'solitario' | 'giorno'
    let difficolta = 'medio';     // 'facile' | 'medio' | 'difficile'
    let griglia = new Uint8Array(TOTALE_CELLE);
    let owner = new Uint8Array(TOTALE_CELLE);
    let ordineMossa = new Uint8Array(TOTALE_CELLE);
    let posCorrente = CENTRO;
    let turno = OWNER_TU;
    let mosseFatte = 0;
    let visitate = 1;
    let finita = false;
    let partitaAvviata = false;
    let pcStaPensando = false;
    let cronologia = [];
    let timerPc = null;
    let celleDom = [];

    let stats = caricaStats();

    // Riferimenti DOM
    const elGriglia = document.getElementById('griglia-rimbalzo');
    const elPedina = document.getElementById('pedina');
    const elPedinaPasso = document.getElementById('pedina-passo');
    const elMsg = document.getElementById('messaggio-stato');
    const elLineaUltimo = document.getElementById('linea-ultimo-salto');
    const elLineaAnteprima = document.getElementById('linea-anteprima');

    const elValPasso = document.getElementById('val-passo');
    const elValMosse = document.getElementById('val-mosse');
    const elValCaselle = document.getElementById('val-caselle');
    const elValTurno = document.getElementById('val-turno');
    const elLegendaScopo = document.getElementById('legenda-scopo');

    const elRecTitolo = document.getElementById('record-titolo');
    const elRec1v1 = document.getElementById('record-1v1');
    const elRecSol = document.getElementById('record-solitario');
    const elRecVinte = document.getElementById('rec-vinte');
    const elRecGiocate = document.getElementById('rec-giocate');
    const elRecSerie = document.getElementById('rec-serie');
    const elRecSolMax = document.getElementById('rec-sol-max');
    const elRecSolPartite = document.getElementById('rec-sol-partite');
    const elRecSolPerfette = document.getElementById('rec-sol-perfette');

    const elBoxDiff = document.getElementById('box-difficolta');
    const elModBoxDiff = document.getElementById('mod-box-diff');
    const elModNota = document.getElementById('mod-nota-descr');
    const elChkAnteprima = document.getElementById('chk-anteprima');
    const elBtnAnnulla = document.getElementById('btn-annulla');
    const elBtnNuova = document.getElementById('btn-nuova');
    const elBtnResetRec = document.getElementById('btn-reset-record');

    const elSchermo = document.getElementById('schermo');
    const elModNuova = document.getElementById('modal-nuova');
    const elModFine = document.getElementById('modal-fine');
    const elFineTitolo = document.getElementById('fine-titolo');
    const elFineSotto = document.getElementById('fine-sottotitolo');
    const elFineStats = document.getElementById('fine-stats');

    const sndTu = document.getElementById('snd-tu');
    const sndPc = document.getElementById('snd-pc');
    const sndVinto = document.getElementById('snd-vinto');
    const sndPerso = document.getElementById('snd-perso');

    // =========================================================================
    // SUONI (site.js gestisce automaticamente mute/unmute su HTMLAudioElement)
    // =========================================================================
    function suona(el) {
        if (!el) return;
        try {
            el.currentTime = 0;
            const p = el.play();
            if (p && typeof p.catch === 'function') p.catch(() => {});
        } catch (e) { /* ignora */ }
    }

    // =========================================================================
    // PRNG DETERMINISTICO (Sfida del Giorno)
    // =========================================================================
    function mulberry32(seed) {
        let a = seed >>> 0;
        return function () {
            a |= 0;
            a = (a + 0x6D2B79F5) | 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    function seedDelGiorno() {
        const d = new Date();
        return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
    }

    function dataOggiLabel() {
        const d = new Date();
        return d.toLocaleDateString(isEN ? 'en-GB' : 'it-IT', { day: '2-digit', month: '2-digit' });
    }

    // =========================================================================
    // GENERAZIONE TABELLONE 7x7 SIMMETRICO (180°)
    // =========================================================================
    function generaGriglia(rng) {
        const pool = [];
        for (let i = 0; i < 8; i++) pool.push(1, 2, 3);
        for (let i = pool.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            const tmp = pool[i];
            pool[i] = pool[j];
            pool[j] = tmp;
        }
        const g = new Uint8Array(TOTALE_CELLE);
        for (let idx = 0; idx < CENTRO; idx++) {
            const v = pool[idx];
            g[idx] = v;
            g[TOTALE_CELLE - 1 - idx] = v;
        }
        g[CENTRO] = 1 + Math.floor(rng() * 3);
        return g;
    }

    // =========================================================================
    // REGOLE DI MOVIMENTO E BITMASK PER L'IA
    // =========================================================================
    function mosseValideDa(pos, ownerArr) {
        const r = Math.floor(pos / N);
        const c = pos % N;
        const d = griglia[pos];
        const res = [];
        if (r - d >= 0) {
            const np = (r - d) * N + c;
            if (ownerArr[np] === OWNER_LIBERA) res.push(np);
        }
        if (r + d < N) {
            const np = (r + d) * N + c;
            if (ownerArr[np] === OWNER_LIBERA) res.push(np);
        }
        if (c - d >= 0) {
            const np = r * N + (c - d);
            if (ownerArr[np] === OWNER_LIBERA) res.push(np);
        }
        if (c + d < N) {
            const np = r * N + (c + d);
            if (ownerArr[np] === OWNER_LIBERA) res.push(np);
        }
        return res;
    }

    let viciniGeo = [];
    function precalcolaVicini() {
        viciniGeo = new Array(TOTALE_CELLE);
        for (let pos = 0; pos < TOTALE_CELLE; pos++) {
            const r = Math.floor(pos / N);
            const c = pos % N;
            const d = griglia[pos];
            const arr = [];
            if (r - d >= 0) arr.push((r - d) * N + c);
            if (r + d < N) arr.push((r + d) * N + c);
            if (c - d >= 0) arr.push(r * N + (c - d));
            if (c + d < N) arr.push(r * N + (c + d));
            viciniGeo[pos] = arr;
        }
    }

    // =========================================================================
    // MOTORE IA (Negamax + Alpha-Beta su bitmask 2x25 bit)
    // =========================================================================
    function isOccupataBit(lo, hi, pos) {
        if (pos < 25) return ((lo >>> pos) & 1) !== 0;
        return ((hi >>> (pos - 25)) & 1) !== 0;
    }

    function setOccupataBit(lo, hi, pos) {
        if (pos < 25) return [lo | (1 << pos), hi];
        return [lo, hi | (1 << (pos - 25))];
    }

    function contaUsciteBit(lo, hi, pos) {
        const vic = viciniGeo[pos];
        let cnt = 0;
        for (let i = 0; i < vic.length; i++) {
            if (!isOccupataBit(lo, hi, vic[i])) cnt++;
        }
        return cnt;
    }

    function valutaPosizione(lo, hi, pos) {
        const vic = viciniGeo[pos];
        let mie = 0;
        let oppSum = 0;
        let hoTrappola = false;
        for (let i = 0; i < vic.length; i++) {
            const np = vic[i];
            if (!isOccupataBit(lo, hi, np)) {
                mie++;
                const [nlo, nhi] = setOccupataBit(lo, hi, np);
                const opp = contaUsciteBit(nlo, nhi, np);
                if (opp === 0) hoTrappola = true;
                oppSum += opp;
            }
        }
        if (mie === 0) return -9000;
        if (hoTrappola) return 8500;
        return mie * 18 - oppSum * 5;
    }

    let nodiRicerca = 0;
    let tempoLimite = 0;
    let ricercaScaduta = false;

    function negamax(lo, hi, pos, depth, alpha, beta, ply) {
        nodiRicerca++;
        if ((nodiRicerca & 2047) === 0 && performance.now() > tempoLimite) {
            ricercaScaduta = true;
            return 0;
        }

        const vic = viciniGeo[pos];
        let nMosse = 0;
        const mosse = [0, 0, 0, 0];
        for (let i = 0; i < vic.length; i++) {
            const np = vic[i];
            if (!isOccupataBit(lo, hi, np)) mosse[nMosse++] = np;
        }

        if (nMosse === 0) return -10000 + ply;
        if (depth <= 0) return valutaPosizione(lo, hi, pos);

        if (nMosse > 1) {
            const scoreOrd = [0, 0, 0, 0];
            for (let i = 0; i < nMosse; i++) {
                const np = mosse[i];
                const [nlo, nhi] = setOccupataBit(lo, hi, np);
                scoreOrd[i] = contaUsciteBit(nlo, nhi, np);
            }
            for (let i = 1; i < nMosse; i++) {
                const km = mosse[i];
                const ks = scoreOrd[i];
                let j = i - 1;
                while (j >= 0 && scoreOrd[j] > ks) {
                    mosse[j + 1] = mosse[j];
                    scoreOrd[j + 1] = scoreOrd[j];
                    j--;
                }
                mosse[j + 1] = km;
                scoreOrd[j + 1] = ks;
            }
        }

        let best = -Infinity;
        for (let i = 0; i < nMosse; i++) {
            const np = mosse[i];
            const [nlo, nhi] = setOccupataBit(lo, hi, np);
            const val = -negamax(nlo, nhi, np, depth - 1, -beta, -alpha, ply + 1);
            if (ricercaScaduta) return 0;
            if (val > best) best = val;
            if (val > alpha) alpha = val;
            if (alpha >= beta) break;
        }
        return best;
    }

    function scegliMossaPC() {
        const legali = mosseValideDa(posCorrente, owner);
        if (legali.length === 0) return -1;
        if (legali.length === 1) return legali[0];

        let lo = 0, hi = 0;
        for (let i = 0; i < TOTALE_CELLE; i++) {
            if (owner[i] !== OWNER_LIBERA) [lo, hi] = setOccupataBit(lo, hi, i);
        }

        if (difficolta === 'facile') {
            const vincenti = [];
            const sicure = [];
            for (const np of legali) {
                const [nlo, nhi] = setOccupataBit(lo, hi, np);
                const risp = contaUsciteBit(nlo, nhi, np);
                if (risp === 0) {
                    vincenti.push(np);
                } else {
                    let oppVince = false;
                    for (const rnp of viciniGeo[np]) {
                        if (!isOccupataBit(nlo, nhi, rnp)) {
                            const [rlo, rhi] = setOccupataBit(nlo, nhi, rnp);
                            if (contaUsciteBit(rlo, rhi, rnp) === 0) {
                                oppVince = true;
                                break;
                            }
                        }
                    }
                    if (!oppVince) sicure.push(np);
                }
            }
            if (vincenti.length > 0 && Math.random() < 0.75) {
                return vincenti[Math.floor(Math.random() * vincenti.length)];
            }
            if (sicure.length > 0 && Math.random() < 0.65) {
                return sicure[Math.floor(Math.random() * sicure.length)];
            }
            return legali[Math.floor(Math.random() * legali.length)];
        }

        if (difficolta === 'medio') {
            nodiRicerca = 0;
            tempoLimite = performance.now() + 80;
            ricercaScaduta = false;

            let bestScore = -Infinity;
            let bestMoves = [];
            for (const np of legali) {
                const [nlo, nhi] = setOccupataBit(lo, hi, np);
                const val = -negamax(nlo, nhi, np, 3, -Infinity, Infinity, 1);
                if (val > bestScore) {
                    bestScore = val;
                    bestMoves = [np];
                } else if (val === bestScore) {
                    bestMoves.push(np);
                }
            }
            return bestMoves[Math.floor(Math.random() * bestMoves.length)];
        }

        // DIFFICILE: iterative deepening fino a profondita' 24 (max ~180ms)
        let migliorMossa = legali[0];
        const maxDepth = Math.min(24, TOTALE_CELLE - visitate);
        tempoLimite = performance.now() + 180;

        for (let depth = 2; depth <= maxDepth; depth += 2) {
            nodiRicerca = 0;
            ricercaScaduta = false;
            let bestScore = -Infinity;
            let bestMoveIter = migliorMossa;
            const ordinate = [migliorMossa, ...legali.filter(m => m !== migliorMossa)];

            for (const np of ordinate) {
                const [nlo, nhi] = setOccupataBit(lo, hi, np);
                const val = -negamax(nlo, nhi, np, depth - 1, -Infinity, Infinity, 1);
                if (ricercaScaduta) break;
                if (val > bestScore) {
                    bestScore = val;
                    bestMoveIter = np;
                }
            }

            if (!ricercaScaduta) {
                migliorMossa = bestMoveIter;
                if (bestScore > 9000) break;
            } else {
                break;
            }
        }
        return migliorMossa;
    }

    // =========================================================================
    // STATISTICHE & PREFERENZE (localStorage / sessionStorage)
    // =========================================================================
    function statsDefault() {
        return {
            facile: { vinte: 0, giocate: 0, serie: 0 },
            medio: { vinte: 0, giocate: 0, serie: 0 },
            difficile: { vinte: 0, giocate: 0, serie: 0 },
            solitario: { max: 0, partite: 0, perfette: 0 }
        };
    }

    function caricaStats() {
        try {
            const raw = localStorage.getItem(STORAGE_STATS);
            if (!raw) return statsDefault();
            return Object.assign(statsDefault(), JSON.parse(raw));
        } catch (e) {
            return statsDefault();
        }
    }

    function salvaStats() {
        try {
            localStorage.setItem(STORAGE_STATS, JSON.stringify(stats));
        } catch (e) { /* ignora */ }
    }

    function salvaPrefs() {
        try {
            localStorage.setItem(STORAGE_PREFS, JSON.stringify({
                modalita: modalita,
                difficolta: difficolta,
                anteprima: elChkAnteprima.checked
            }));
        } catch (e) { /* ignora */ }
    }

    function caricaPrefs() {
        try {
            const raw = localStorage.getItem(STORAGE_PREFS);
            if (!raw) return;
            const p = JSON.parse(raw);
            if (p.modalita === 'pc' || p.modalita === 'solitario' || p.modalita === 'giorno') {
                modalita = p.modalita;
            }
            if (p.difficolta === 'facile' || p.difficolta === 'medio' || p.difficolta === 'difficile') {
                difficolta = p.difficolta;
            }
            if (typeof p.anteprima === 'boolean') {
                elChkAnteprima.checked = p.anteprima;
            }
        } catch (e) { /* ignora */ }
    }

    function varianteCorrente() {
        return modalita === 'solitario' ? 'solitario' : `${modalita}/${difficolta}`;
    }

    function aggiornaPannelloRecord() {
        if (modalita === 'solitario') {
            elRecTitolo.textContent = T.recSolTitle;
            elRec1v1.style.display = 'none';
            elRecSol.style.display = 'grid';
            elRecSolMax.textContent = `${stats.solitario.max} / 49`;
            elRecSolPartite.textContent = stats.solitario.partite;
            elRecSolPerfette.textContent = stats.solitario.perfette;
        } else {
            const lbl = T.diffLabel[difficolta];
            elRecTitolo.textContent = modalita === 'giorno'
                ? T.recDayTitle(dataOggiLabel(), lbl)
                : T.recPcTitle(lbl);
            elRec1v1.style.display = 'grid';
            elRecSol.style.display = 'none';
            const s = stats[difficolta];
            elRecVinte.textContent = s.vinte;
            elRecGiocate.textContent = s.giocate;
            elRecSerie.textContent = s.serie;
        }
    }

    // =========================================================================
    // COORDINATE VISIVE & DISEGNO GRIGLIA (516x516, gap 6px)
    // =========================================================================
    function centroCellaPx(pos) {
        const cellaW = (516 - 6 * (N - 1)) / N;
        const r = Math.floor(pos / N);
        const c = pos % N;
        return {
            x: c * (cellaW + 6) + cellaW / 2,
            y: r * (cellaW + 6) + cellaW / 2
        };
    }

    function posizionaPedina(pos, anima) {
        const pt = centroCellaPx(pos);
        // #pedina sta dentro #cornice-griglia (padding 14px) ed e' 50x50
        elPedina.style.left = `${14 + pt.x - 25}px`;
        elPedina.style.top = `${14 + pt.y - 25}px`;
        elPedinaPasso.textContent = griglia[pos];

        if (anima) {
            elPedina.classList.add('salto');
            setTimeout(() => elPedina.classList.remove('salto'), 210);
        }
    }

    function aggiornaLineaUltimoSalto() {
        if (cronologia.length === 0) {
            elLineaUltimo.setAttribute('visibility', 'hidden');
            return;
        }
        const ultimo = cronologia[cronologia.length - 1];
        const p1 = centroCellaPx(ultimo.da);
        const p2 = centroCellaPx(ultimo.a);
        elLineaUltimo.setAttribute('x1', p1.x);
        elLineaUltimo.setAttribute('y1', p1.y);
        elLineaUltimo.setAttribute('x2', p2.x);
        elLineaUltimo.setAttribute('y2', p2.y);
        elLineaUltimo.setAttribute('visibility', 'visible');
    }

    function mostraAnteprima(targetPos) {
        pulisciAnteprima();
        if (targetPos < 0 || !elChkAnteprima.checked) return;

        const p1 = centroCellaPx(posCorrente);
        const p2 = centroCellaPx(targetPos);
        elLineaAnteprima.setAttribute('x1', p1.x);
        elLineaAnteprima.setAttribute('y1', p1.y);
        elLineaAnteprima.setAttribute('x2', p2.x);
        elLineaAnteprima.setAttribute('y2', p2.y);
        elLineaAnteprima.setAttribute('visibility', 'visible');

        const tmpOwner = new Uint8Array(owner);
        tmpOwner[targetPos] = OWNER_TU;
        const risposte = mosseValideDa(targetPos, tmpOwner);

        if (risposte.length === 0 && modalita !== 'solitario') {
            celleDom[targetPos].classList.add('mossa-vincente');
        } else {
            const cls = modalita === 'solitario' ? 'risposta-preview-sol' : '';
            for (const rp of risposte) {
                celleDom[rp].classList.add('risposta-preview');
                if (cls) celleDom[rp].classList.add(cls);
            }
        }
    }

    function pulisciAnteprima() {
        elLineaAnteprima.setAttribute('visibility', 'hidden');
        for (let i = 0; i < celleDom.length; i++) {
            celleDom[i].classList.remove('risposta-preview', 'risposta-preview-sol', 'mossa-vincente');
        }
    }

    function costruisciGrigliaDom() {
        elGriglia.innerHTML = '';
        celleDom = [];
        for (let i = 0; i < TOTALE_CELLE; i++) {
            const div = document.createElement('div');
            div.className = 'cella';
            div.dataset.pos = i;
            div.addEventListener('click', () => onClickCella(i));
            div.addEventListener('mouseenter', () => {
                if (div.classList.contains('valida')) mostraAnteprima(i);
            });
            div.addEventListener('mouseleave', pulisciAnteprima);
            elGriglia.appendChild(div);
            celleDom.push(div);
        }
    }

    function aggiornaVista() {
        const legali = (partitaAvviata && !finita && !pcStaPensando && turno === OWNER_TU)
            ? new Set(mosseValideDa(posCorrente, owner))
            : new Set();

        for (let i = 0; i < TOTALE_CELLE; i++) {
            const el = celleDom[i];
            const val = griglia[i];
            const own = owner[i];

            el.className = `cella val-${val}`;
            if (own === OWNER_START) el.classList.add('occupata-start');
            else if (own === OWNER_TU) el.classList.add('occupata-tu');
            else if (own === OWNER_PC) el.classList.add('occupata-pc');

            if (i === posCorrente) el.classList.add('corrente');
            if (legali.has(i)) el.classList.add('valida');

            if (ordineMossa[i] > 0) {
                el.innerHTML = `${val}<span class="num-mossa">${ordineMossa[i]}</span>`;
            } else {
                el.textContent = val;
            }
        }

        elPedina.classList.toggle('bloccata', finita && (modalita === 'solitario' ? visitate < TOTALE_CELLE : true));
        aggiornaLineaUltimoSalto();

        elValPasso.textContent = griglia[posCorrente];
        elValMosse.textContent = mosseFatte;
        elValCaselle.textContent = `${visitate} / ${TOTALE_CELLE}`;
        if (modalita === 'solitario') {
            elValTurno.textContent = T.turnSol;
        } else {
            elValTurno.textContent = finita ? T.turnEnd : (turno === OWNER_TU ? T.turnYou : T.turnPc);
        }

        const puoAnnullare = partitaAvviata && !pcStaPensando && cronologia.length > 0 && (
            modalita === 'solitario' || (difficolta === 'facile' && !finita)
        );
        elBtnAnnulla.disabled = !puoAnnullare;
    }

    function impostaMessaggio(testo, classeStato) {
        elMsg.textContent = testo;
        elMsg.className = classeStato || '';
    }

    function sincronizzaBottoniScelta() {
        const mods = [
            ['pc', 'btn-mod-pc', 'mod-btn-pc'],
            ['solitario', 'btn-mod-sol', 'mod-btn-sol'],
            ['giorno', 'btn-mod-giorno', 'mod-btn-giorno']
        ];
        for (const [m, id1, id2] of mods) {
            document.getElementById(id1).classList.toggle('attiva', modalita === m);
            document.getElementById(id2).classList.toggle('attiva', modalita === m);
        }

        const diffs = [
            ['facile', 'btn-diff-facile', 'mod-diff-facile'],
            ['medio', 'btn-diff-medio', 'mod-diff-medio'],
            ['difficile', 'btn-diff-difficile', 'mod-diff-difficile']
        ];
        for (const [d, id1, id2] of diffs) {
            document.getElementById(id1).classList.toggle('attiva', difficolta === d);
            document.getElementById(id2).classList.toggle('attiva', difficolta === d);
        }

        const isSol = (modalita === 'solitario');
        elBoxDiff.style.display = isSol ? 'none' : 'flex';
        elModBoxDiff.style.display = isSol ? 'none' : 'block';
        elLegendaScopo.innerHTML = isSol ? T.legendaSol : T.legendaPc;
        elModNota.textContent = isSol ? T.notaSol : (modalita === 'giorno' ? T.notaDay : T.notaPc);
    }

    // =========================================================================
    // FLUSSO DI PARTITA
    // =========================================================================
    function preparaTavolo() {
        if (timerPc) {
            clearTimeout(timerPc);
            timerPc = null;
        }
        pulisciAnteprima();

        const rng = (modalita === 'giorno') ? mulberry32(seedDelGiorno()) : Math.random;
        griglia = generaGriglia(rng);
        precalcolaVicini();

        owner = new Uint8Array(TOTALE_CELLE);
        ordineMossa = new Uint8Array(TOTALE_CELLE);
        posCorrente = CENTRO;
        owner[CENTRO] = OWNER_START;
        turno = OWNER_TU;
        mosseFatte = 0;
        visitate = 1;
        finita = false;
        pcStaPensando = false;
        cronologia = [];

        posizionaPedina(posCorrente, false);
        aggiornaPannelloRecord();
    }

    function avviaPartita() {
        chiudiModali();
        preparaTavolo();
        partitaAvviata = true;
        aggiornaVista();

        if (window.sitoPartita) {
            window.sitoPartita.inizio(varianteCorrente());
        }

        const passo = griglia[CENTRO];
        if (modalita === 'solitario') {
            impostaMessaggio(T.msgSolStart(passo), 'stato-tu');
        } else if (modalita === 'giorno') {
            impostaMessaggio(T.msgDayStart(dataOggiLabel(), passo), 'stato-tu');
        } else {
            impostaMessaggio(T.msgPcStart(passo), 'stato-tu');
        }
    }

    // Ripartenza canonica con ricarica (testa-canonica 11.3):
    // arma l'interstitial e rinnova le schede laterali, conservando le scelte.
    function altraPartita() {
        salvaPrefs();
        try {
            sessionStorage.setItem(SESSION_RIPARTENZA, JSON.stringify({
                modalita: modalita,
                difficolta: difficolta,
                anteprima: elChkAnteprima.checked,
                autoAvvio: true
            }));
        } catch (e) { /* ignora */ }

        if (typeof window.reloadWithInterstitial === 'function') {
            window.reloadWithInterstitial();
        } else {
            location.reload();
        }
    }

    function eseguiMossa(destPos, chi) {
        pulisciAnteprima();
        cronologia.push({ da: posCorrente, a: destPos, chi: chi });

        posCorrente = destPos;
        owner[destPos] = chi;
        mosseFatte++;
        visitate++;
        ordineMossa[destPos] = mosseFatte;

        suona(chi === OWNER_TU ? sndTu : sndPc);
        posizionaPedina(destPos, true);

        const prossime = mosseValideDa(posCorrente, owner);

        if (prossime.length === 0) {
            finita = true;
            pcStaPensando = false;
            aggiornaVista();
            gestisciFinePartita(chi);
            return;
        }

        if (modalita === 'solitario') {
            aggiornaVista();
            impostaMessaggio(T.msgSolStep(visitate, griglia[posCorrente]), 'stato-tu');
            return;
        }

        turno = (chi === OWNER_TU) ? OWNER_PC : OWNER_TU;
        aggiornaVista();

        if (turno === OWNER_PC) {
            pcStaPensando = true;
            aggiornaVista();
            impostaMessaggio(T.msgPcThink(griglia[posCorrente]), 'stato-pc');
            timerPc = setTimeout(() => {
                timerPc = null;
                const mossaPc = scegliMossaPC();
                pcStaPensando = false;
                if (mossaPc >= 0) eseguiMossa(mossaPc, OWNER_PC);
            }, 460);
        } else {
            impostaMessaggio(T.msgPcStart(griglia[posCorrente]), 'stato-tu');
        }
    }

    function onClickCella(pos) {
        if (!partitaAvviata || finita || pcStaPensando || turno !== OWNER_TU) return;
        const legali = mosseValideDa(posCorrente, owner);
        if (!legali.includes(pos)) return;
        eseguiMossa(pos, OWNER_TU);
    }

    function annullaMossa() {
        if (!partitaAvviata || pcStaPensando || cronologia.length === 0) return;

        if (modalita === 'solitario') {
            const ult = cronologia.pop();
            owner[ult.a] = OWNER_LIBERA;
            ordineMossa[ult.a] = 0;
            posCorrente = ult.da;
            mosseFatte--;
            visitate--;
            finita = false;
            posizionaPedina(posCorrente, true);
            aggiornaVista();
            impostaMessaggio(T.msgUndo(griglia[posCorrente]), 'stato-tu');
            return;
        }

        if (difficolta === 'facile' && !finita && cronologia.length >= 2) {
            for (let k = 0; k < 2; k++) {
                const ult = cronologia.pop();
                owner[ult.a] = OWNER_LIBERA;
                ordineMossa[ult.a] = 0;
                posCorrente = ult.da;
                mosseFatte--;
                visitate--;
            }
            turno = OWNER_TU;
            posizionaPedina(posCorrente, true);
            aggiornaVista();
            impostaMessaggio(T.msgUndo(griglia[posCorrente]), 'stato-tu');
        }
    }

    function mostraModaleFine(vittoria) {
        elModFine.classList.toggle('esito-vittoria', vittoria);
        elModFine.classList.toggle('esito-sconfitta', !vittoria);
        apriModale(elModFine);

        // Riquadro di fine partita canonico (testa-canonica 11.3):
        // #modal-fine e' larga 460px a top:410px -> leftOffset = (460 - 700)/2 = -120
        if (typeof window.setupAmazonFinishBanner === 'function') {
            window.setupAmazonFinishBanner('modal-fine', {
                modalStyle: { overflow: 'visible' },
                targetTop: 410,
                applyModalTop: false,
                bannerWidth: 700,
                bannerHeight: 250,
                bannerTopOffset: 265,
                leftOffset: -120
            });
        }
    }

    function gestisciFinePartita(ultimoGiocatore) {
        const dettagli = `mosse=${mosseFatte};caselle=${visitate}`;

        if (modalita === 'solitario') {
            stats.solitario.partite++;
            if (visitate > stats.solitario.max) stats.solitario.max = visitate;
            const perfetta = visitate === TOTALE_CELLE;
            if (perfetta) stats.solitario.perfette++;
            salvaStats();
            aggiornaPannelloRecord();

            if (window.sitoPartita) {
                window.sitoPartita.fine(perfetta ? 'won' : 'lost', { dettagli: dettagli });
            }

            if (perfetta) {
                suona(sndVinto);
                impostaMessaggio(T.msgSolWin, 'stato-vittoria');
                elFineTitolo.textContent = T.titleSolWin;
                elFineSotto.textContent = T.subSolWin;
            } else {
                suona(sndPerso);
                impostaMessaggio(T.msgSolEnd(visitate), 'stato-sconfitta');
                elFineTitolo.textContent = T.titleSolEnd(visitate);
                elFineSotto.textContent = T.subSolEnd(griglia[posCorrente]);
            }
            elFineStats.innerHTML = T.statsSol(mosseFatte, stats.solitario.max);
            setTimeout(() => mostraModaleFine(perfetta), 520);
            return;
        }

        const haiVinto = (ultimoGiocatore === OWNER_TU);
        const s = stats[difficolta];
        s.giocate++;
        if (haiVinto) {
            s.vinte++;
            s.serie++;
            suona(sndVinto);
            impostaMessaggio(T.msgWin, 'stato-vittoria');
            elFineTitolo.textContent = T.titleWin;
            elFineSotto.textContent = T.subWin(griglia[posCorrente]);
        } else {
            s.serie = 0;
            suona(sndPerso);
            impostaMessaggio(T.msgLose, 'stato-sconfitta');
            elFineTitolo.textContent = T.titleLose;
            elFineSotto.textContent = T.subLose(griglia[posCorrente]);
        }
        salvaStats();
        aggiornaPannelloRecord();

        if (window.sitoPartita) {
            window.sitoPartita.fine(haiVinto ? 'won' : 'lost', { dettagli: dettagli });
        }

        elFineStats.innerHTML = T.statsPc(mosseFatte, visitate, T.diffName[difficolta], s.vinte, s.giocate);
        setTimeout(() => mostraModaleFine(haiVinto), 520);
    }

    // =========================================================================
    // MODALI & CONTROLLI UI
    // =========================================================================
    function apriModale(mod) {
        elSchermo.style.display = 'block';
        mod.style.display = 'block';
    }

    function chiudiModali() {
        elSchermo.style.display = 'none';
        elModNuova.style.display = 'none';
        elModFine.style.display = 'none';
    }

    function segnaAbbandonoSeInCorso() {
        if (partitaAvviata && !finita && mosseFatte > 0 && window.sitoPartita) {
            window.sitoPartita.fine('abandoned', { dettagli: `mosse=${mosseFatte};caselle=${visitate}` });
        }
    }

    function cambiaModalita(nuovaMod, avviaSubito) {
        if (avviaSubito && nuovaMod !== modalita) segnaAbbandonoSeInCorso();
        modalita = nuovaMod;
        salvaPrefs();
        sincronizzaBottoniScelta();
        if (avviaSubito) avviaPartita();
    }

    function cambiaDifficolta(nuovaDiff, avviaSubito) {
        if (avviaSubito && nuovaDiff !== difficolta) segnaAbbandonoSeInCorso();
        difficolta = nuovaDiff;
        salvaPrefs();
        sincronizzaBottoniScelta();
        if (avviaSubito) avviaPartita();
    }

    // Event listeners sul pannello destro (ripartenza immediata)
    document.getElementById('btn-mod-pc').addEventListener('click', () => cambiaModalita('pc', true));
    document.getElementById('btn-mod-sol').addEventListener('click', () => cambiaModalita('solitario', true));
    document.getElementById('btn-mod-giorno').addEventListener('click', () => cambiaModalita('giorno', true));

    document.getElementById('btn-diff-facile').addEventListener('click', () => cambiaDifficolta('facile', true));
    document.getElementById('btn-diff-medio').addEventListener('click', () => cambiaDifficolta('medio', true));
    document.getElementById('btn-diff-difficile').addEventListener('click', () => cambiaDifficolta('difficile', true));

    // Event listeners dentro la finestra di inizio
    document.getElementById('mod-btn-pc').addEventListener('click', () => cambiaModalita('pc', false));
    document.getElementById('mod-btn-sol').addEventListener('click', () => cambiaModalita('solitario', false));
    document.getElementById('mod-btn-giorno').addEventListener('click', () => cambiaModalita('giorno', false));

    document.getElementById('mod-diff-facile').addEventListener('click', () => cambiaDifficolta('facile', false));
    document.getElementById('mod-diff-medio').addEventListener('click', () => cambiaDifficolta('medio', false));
    document.getElementById('mod-diff-difficile').addEventListener('click', () => cambiaDifficolta('difficile', false));

    document.getElementById('btn-inizia').addEventListener('click', avviaPartita);
    elChkAnteprima.addEventListener('change', salvaPrefs);

    elBtnAnnulla.addEventListener('click', annullaMossa);
    elBtnNuova.addEventListener('click', () => {
        segnaAbbandonoSeInCorso();
        if (finita) {
            altraPartita();
        } else {
            avviaPartita();
        }
    });

    document.getElementById('btn-fine-nuova').addEventListener('click', altraPartita);
    document.getElementById('btn-fine-rivedi').addEventListener('click', chiudiModali);

    elBtnResetRec.addEventListener('click', () => {
        if (modalita === 'solitario') {
            stats.solitario = { max: 0, partite: 0, perfette: 0 };
        } else {
            stats[difficolta] = { vinte: 0, giocate: 0, serie: 0 };
        }
        salvaStats();
        aggiornaPannelloRecord();
    });

    // =========================================================================
    // AVVIO (passa da waitForInterstitial di site.js)
    // =========================================================================
    function init() {
        costruisciGrigliaDom();
        caricaPrefs();

        let ripartenza = null;
        try {
            const raw = sessionStorage.getItem(SESSION_RIPARTENZA);
            if (raw) {
                sessionStorage.removeItem(SESSION_RIPARTENZA);
                ripartenza = JSON.parse(raw);
            }
        } catch (e) { /* ignora */ }

        if (ripartenza) {
            if (ripartenza.modalita) modalita = ripartenza.modalita;
            if (ripartenza.difficolta) difficolta = ripartenza.difficolta;
            if (typeof ripartenza.anteprima === 'boolean') elChkAnteprima.checked = ripartenza.anteprima;
        }

        sincronizzaBottoniScelta();

        if (ripartenza && ripartenza.autoAvvio) {
            avviaPartita();
        } else {
            preparaTavolo();
            aggiornaVista();
            apriModale(elModNuova);
        }
    }

    if (typeof window.waitForInterstitial === 'function') {
        window.waitForInterstitial(init);
    } else {
        init();
    }
})();
