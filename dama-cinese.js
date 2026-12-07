/* ============================================================================
   DAMA CINESE - Logica di gioco
   Stella a 121 buche, da 2 a 6 giocatori (il giocatore umano e' sempre in basso),
   passi e salti a catena, avversari guidati dal computer su tre livelli.
   La prima parte (DC) non tocca la pagina: si puo' provare anche con Node.
   ============================================================================ */

const DC = (function () {
    'use strict';

    // === GEOMETRIA ===
    // Coordinate a cubo (x + y + z = 0). La stella e' l'unione di due triangoli.
    // Punte in senso orario a partire da quella in basso.
    const PUNTE = [[-4, -4, 8], [-8, 4, 4], [-4, 8, -4], [4, 4, -8], [8, -4, -4], [4, -8, 4]];
    const DIREZIONI = [[1, -1, 0], [1, 0, -1], [0, 1, -1], [-1, 1, 0], [-1, 0, 1], [0, -1, 1]];

    const celle = [];
    const indice = {};
    for (let z = -8; z <= 8; z++) {
        for (let x = -8; x <= 8; x++) {
            const y = -x - z;
            if ((x >= -4 && y >= -4 && z >= -4) || (x <= 4 && y <= 4 && z <= 4)) {
                indice[x + ',' + y] = celle.length;
                celle.push([x, y, z]);
            }
        }
    }
    const N = celle.length; // 121

    function distCubo(a, b) {
        return Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));
    }

    // Per ogni cella: i sei vicini, la punta di cui fa parte (-1 il centro)
    const VICINI = celle.map(function (c) {
        return DIREZIONI.map(function (d) {
            const k = indice[(c[0] + d[0]) + ',' + (c[1] + d[1])];
            return k === undefined ? -1 : k;
        });
    });
    const PUNTA_DI = celle.map(function (c) {
        for (let p = 0; p < 6; p++) if (distCubo(c, PUNTE[p]) <= 3) return p;
        return -1;
    });
    const CELLE_PUNTA = PUNTE.map(function (_, p) {
        const out = [];
        for (let i = 0; i < N; i++) if (PUNTA_DI[i] === p) out.push(i);
        return out;
    });
    const DIST = celle.map(function (a) {
        return Uint8Array.from(celle.map(function (b) { return distCubo(a, b); }));
    });

    // Costo di una pedina in una cella per chi va verso la punta p: conta la
    // distanza dal vertice, pesa di piu' chi e' rimasto indietro, e un poco
    // chi si allontana dalla strada fra le due punte.
    const COSTO = PUNTE.map(function (v, p) {
        const opposta = PUNTE[(p + 3) % 6];
        return celle.map(function (c) {
            const d = distCubo(c, v);
            const fuori = d + distCubo(c, opposta) - 16;
            return d * 10 + d * d * 0.25 + Math.max(0, fuori) * 1.5;
        });
    });

    const SEDIE = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 6: [0, 1, 2, 3, 4, 5] };
    const GIRO_SBLOCCO = 50;   // da qui le pedine altrui nell'arrivo contano come buche piene
    const GIRI_MASSIMI = 200;  // oltre, patta

    // === REGOLE ===
    // board: 121 celle, -1 vuota, altrimenti la punta di partenza del proprietario
    function nuovaBoard(n) {
        const b = new Array(N).fill(-1);
        SEDIE[n].forEach(function (p) { CELLE_PUNTA[p].forEach(function (i) { b[i] = p; }); });
        return b;
    }

    function puoFermarsi(sedia, da, a) {
        const meta = (sedia + 3) % 6;
        const t = PUNTA_DI[a];
        if (PUNTA_DI[da] === meta) return t === meta;   // chi e' arrivato non esce
        return t === -1 || t === sedia || t === meta;   // niente soste nelle punte altrui
    }

    // Mosse di una pedina: { da, a, via: [celle toccate, estremi compresi] }
    function mosseDa(b, da) {
        const sedia = b[da];
        const out = [];
        const passi = {};
        for (let d = 0; d < 6; d++) {
            const v = VICINI[da][d];
            if (v >= 0 && b[v] < 0 && puoFermarsi(sedia, da, v)) {
                out.push({ da: da, a: v, via: [da, v] });
                passi[v] = true;
            }
        }
        // Salti: ricerca in ampiezza, quindi per ogni arrivo il percorso e' il piu' corto
        const visto = new Uint8Array(N);
        visto[da] = 1;
        const coda = [[da]];
        for (let q = 0; q < coda.length; q++) {
            const via = coda[q];
            const qui = via[via.length - 1];
            for (let d = 0; d < 6; d++) {
                const m = VICINI[qui][d];
                // la pedina che muove non c'e' piu' nella buca di partenza
                if (m < 0 || m === da || b[m] < 0) continue;
                const a = VICINI[m][d];
                if (a < 0 || b[a] >= 0 || visto[a]) continue;
                visto[a] = 1;
                const nuova = via.concat(a);
                coda.push(nuova);
                if (!passi[a] && puoFermarsi(sedia, da, a)) out.push({ da: da, a: a, via: nuova });
            }
        }
        return out;
    }

    function mosse(b, sedia) {
        const out = [];
        for (let i = 0; i < N; i++) {
            if (b[i] !== sedia) continue;
            const mm = mosseDa(b, i);
            for (let k = 0; k < mm.length; k++) out.push(mm[k]);
        }
        return out;
    }

    function arrivate(b, sedia) {
        const meta = CELLE_PUNTA[(sedia + 3) % 6];
        let n = 0;
        for (let k = 0; k < 10; k++) if (b[meta[k]] === sedia) n++;
        return n;
    }

    function haVinto(b, sedia, giro) {
        const n = arrivate(b, sedia);
        if (n === 10) return true;
        if (n === 0 || giro < GIRO_SBLOCCO) return false;
        return CELLE_PUNTA[(sedia + 3) % 6].every(function (i) { return b[i] >= 0; });
    }

    // === VALUTAZIONE (costo: piu' basso e' meglio) ===
    function costo(b, sedia) {
        const meta = (sedia + 3) % 6;
        const tab = COSTO[meta];
        const casa = CELLE_PUNTA[meta];
        const libere = [];
        for (let k = 0; k < 10; k++) if (b[casa[k]] !== sedia) libere.push(casa[k]);
        let s = 0;
        for (let i = 0; i < N; i++) {
            if (b[i] !== sedia) continue;
            s += tab[i];
            if (PUNTA_DI[i] === meta) { s -= 12; continue; }
            // fuori dall'arrivo: quanto manca alla buca da riempire piu' vicina
            let min = 99;
            for (let k = 0; k < libere.length; k++) {
                const d = DIST[i][libere[k]];
                if (d < min) min = d;
            }
            s += min * 4;
        }
        return libere.length === 0 ? s - 10000 : s;
    }

    function applica(b, m) { b[m.a] = b[m.da]; b[m.da] = -1; }
    function ritira(b, m) { b[m.da] = b[m.a]; b[m.a] = -1; }

    // Le mosse migliori al primo sguardo, per stringere la ricerca
    function migliori(b, sedia, quante) {
        const tab = COSTO[(sedia + 3) % 6];
        const mm = mosse(b, sedia);
        mm.forEach(function (m) { m.g = tab[m.da] - tab[m.a]; });
        mm.sort(function (x, y) { return y.g - x.g; });
        return mm.length > quante ? mm.slice(0, quante) : mm;
    }

    function negamax(b, io, lui, depth, alpha, beta) {
        // se l'avversario ha appena riempito l'arrivo la partita e' finita
        if (arrivate(b, lui) === 10) return -10000 - depth * 100;
        if (depth === 0) return costo(b, lui) - costo(b, io);
        const mm = migliori(b, io, 12);
        if (mm.length === 0) return costo(b, lui) - costo(b, io);
        let best = -Infinity;
        for (let i = 0; i < mm.length; i++) {
            applica(b, mm[i]);
            const v = -negamax(b, lui, io, depth - 1, -beta, -alpha);
            ritira(b, mm[i]);
            if (v > best) best = v;
            if (best > alpha) alpha = best;
            if (alpha >= beta) break;
        }
        return best;
    }

    // Da soli: il miglior costo raggiungibile con altre n mosse proprie
    function daSolo(b, sedia, n) {
        let best = costo(b, sedia);
        if (best < -5000) return best - n * 100; // vincere prima e' meglio
        if (n === 0) return best;
        migliori(b, sedia, 10).forEach(function (m) {
            applica(b, m);
            const v = daSolo(b, sedia, n - 1);
            ritira(b, m);
            if (v < best) best = v;
        });
        return best;
    }

    function chiave(b, sedia) {
        const k = [];
        for (let i = 0; i < N; i++) if (b[i] === sedia) k.push(i);
        return k.join(',');
    }

    // visti: le ultime disposizioni di questa sedia, da non ripetere
    function scegli(b0, sedia, sedie, livello, visti) {
        const b = b0.slice();
        const mm = livello === 'difficile' ? migliori(b, sedia, 24) : mosse(b, sedia);
        let best = null, bestV = -Infinity;
        mm.forEach(function (m) {
            applica(b, m);
            let v;
            if (livello === 'difficile') {
                if (sedie.length === 2) {
                    const altro = sedie[0] === sedia ? sedie[1] : sedie[0];
                    v = -negamax(b, altro, sedia, 3, -Infinity, -(bestV - 1));
                } else v = -daSolo(b, sedia, 2);
            } else {
                v = -costo(b, sedia);
                // il livello facile non vede bene le catene lunghe
                if (livello === 'facile') v += (Math.random() - 0.5) * 50;
            }
            if (visti && visti.indexOf(chiave(b, sedia)) >= 0) v -= 150;
            ritira(b, m);
            v += Math.random() * 0.5;
            if (v > bestV) { bestV = v; best = m; }
        });
        return best;
    }

    return {
        N: N, celle: celle, SEDIE: SEDIE, PUNTA_DI: PUNTA_DI, CELLE_PUNTA: CELLE_PUNTA,
        GIRI_MASSIMI: GIRI_MASSIMI,
        nuovaBoard: nuovaBoard, mosseDa: mosseDa, mosse: mosse, arrivate: arrivate,
        haVinto: haVinto, applica: applica, scegli: scegli, chiave: chiave
    };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = DC;

// ============================================================================
// PAGINA
// ============================================================================
if (typeof document !== 'undefined') (function () {
    'use strict';

    const T = window.currentLang === 'en' ? {
        colori: ['Red', 'Yellow', 'Green', 'Blue', 'White', 'Purple'],
        tu: 'You',
        tocca: 'Your turn — choose a marble',
        scegliBuca: 'Now choose where to land',
        pensa: function (c) { return c + ' is moving...'; },
        bloccato: 'You have no legal move: you pass',
        suggerita: 'Suggested move highlighted',
        vinta: 'YOU WIN!<br>Congratulations!',
        persa: function (c) { return c.toUpperCase() + ' WINS!<br>Better luck next time'; },
        patta: 'DRAW!<br>The game went on too long',
        liv: { facile: 'Easy', medio: 'Medium', difficile: 'Hard' },
        riepilogo: function (l, n, g, s) { return l + ' — ' + n + ' players — Turns: ' + g + ' — Hints: ' + s; }
    } : {
        colori: ['Rosso', 'Giallo', 'Verde', 'Blu', 'Bianco', 'Viola'],
        tu: 'Tu',
        tocca: 'Tocca a te — scegli una pedina',
        scegliBuca: 'Ora scegli dove farla arrivare',
        pensa: function (c) { return 'Muove il ' + c + '...'; },
        bloccato: 'Non hai mosse: passi il turno',
        suggerita: 'Mossa consigliata evidenziata',
        vinta: 'HAI VINTO!<br>Complimenti!',
        persa: function (c) { return 'VINCE IL ' + c.toUpperCase() + '!<br>Andrà meglio la prossima volta'; },
        patta: 'PATTA!<br>La partita è andata troppo per le lunghe',
        liv: { facile: 'Facile', medio: 'Medio', difficile: 'Difficile' },
        riepilogo: function (l, n, g, s) { return l + ' — ' + n + ' giocatori — Turni: ' + g + ' — Suggerimenti: ' + s; }
    };

    const IO = 0;              // la punta in basso
    const PASSO = 39;          // distanza fra due buche, in pixel
    const RAGGIO = 312;        // dal centro al vertice della stella disegnata
    const CX = 280, CY = 320;  // centro del disegno
    const SVG = 'http://www.w3.org/2000/svg';
    const SALVATAGGIO = 'dama-cinese-save';

    function el(id) { return document.getElementById(id); }
    function leggi(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function scrivi(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
    function togli(k) { try { localStorage.removeItem(k); } catch (e) { } }

    // === STATO ===
    let scelte = { livello: 'facile', giocatori: 2, inizia: 'tu' };
    let st = null;             // la partita in corso
    let sel = -1;              // pedina scelta
    let mosseSel = [];         // le sue mosse
    let occupato = false;      // animazione o computer al lavoro
    let pila = [];             // per Annulla
    let gettone = 0;           // invalida i timer della partita precedente
    let ultima = null;         // ultima mossa altrui, da mostrare
    let nodi = [], pedine = {};
    let stats = {};

    function suona(id) {
        const a = el(id);
        if (!a) return;
        try { a.currentTime = 0; } catch (e) { }
        const p = a.play();
        if (p && p.catch) p.catch(function () { });
    }

    // === DISEGNO ===
    function X(i) { const c = DC.celle[i]; return CX + (c[0] - c[1]) / 2 * PASSO; }
    function Y(i) { return CY + DC.celle[i][2] * PASSO * Math.sqrt(3) / 2; }

    function crea(nome, attr, padre) {
        const e = document.createElementNS(SVG, nome);
        Object.keys(attr).forEach(function (k) { e.setAttribute(k, attr[k]); });
        padre.appendChild(e);
        return e;
    }

    function polare(r, gradi) {
        const a = gradi * Math.PI / 180;
        return (CX + r * Math.cos(a)).toFixed(1) + ',' + (CY + r * Math.sin(a)).toFixed(1);
    }

    function costruisciTavola() {
        const svg = el('tavola');
        const r = RAGGIO / Math.sqrt(3);
        const contorno = [], centro = [];
        for (let p = 0; p < 6; p++) {
            const g = 90 + 60 * p;
            contorno.push(polare(RAGGIO, g), polare(r, g + 30));
            centro.push(polare(r, g + 30));
        }
        crea('polygon', { points: centro.join(' '), 'class': 'centro' }, svg);
        for (let p = 0; p < 6; p++) {
            const g = 90 + 60 * p;
            crea('polygon', {
                points: [polare(RAGGIO, g), polare(r, g - 30), polare(r, g + 30)].join(' '),
                'class': 'punta', id: 'punta-' + p
            }, svg);
        }
        crea('polygon', { points: contorno.join(' '), 'class': 'bordo-stella' }, svg);
        for (let i = 0; i < DC.N; i++) {
            nodi[i] = crea('circle', { cx: X(i), cy: Y(i), r: 16, 'class': 'buca' }, svg);
            nodi[i].addEventListener('click', clic.bind(null, i));
        }
        crea('polyline', { id: 'traccia', 'class': 'traccia', points: '' }, svg);
        crea('g', { id: 'pedine' }, svg);
    }

    function disegna() {
        const g = el('pedine');
        g.textContent = '';
        pedine = {};
        for (let i = 0; i < DC.N; i++) {
            if (st.board[i] < 0) continue;
            pedine[i] = crea('circle', { cx: X(i), cy: Y(i), r: 14, 'class': 'pedina', fill: 'url(#g' + st.board[i] + ')' }, g);
        }
        for (let p = 0; p < 6; p++) {
            el('punta-' + p).setAttribute('class', 'punta' + (st.sedie.indexOf(p) >= 0 ? ' col-' + p : ''));
        }
        evidenzia();
        disegnaPannello();
    }

    function evidenzia(consiglio) {
        const mio = toccaAMe();
        for (let i = 0; i < DC.N; i++) {
            nodi[i].setAttribute('class', 'buca' + (mio && st.board[i] === IO ? ' cliccabile' : ''));
        }
        Object.keys(pedine).forEach(function (i) {
            pedine[i].setAttribute('class', 'pedina' + (+i === sel ? ' scelta' : ''));
        });
        if (sel >= 0) mosseSel.forEach(function (m) { nodi[m.a].classList.add('arrivo'); });
        if (consiglio) nodi[consiglio.a].classList.add('consiglio');
        const via = consiglio ? consiglio.via : (ultima && sel < 0 ? ultima : []);
        const t = el('traccia');
        t.setAttribute('points', via.map(function (i) { return X(i) + ',' + Y(i); }).join(' '));
        t.setAttribute('class', 'traccia' + (consiglio ? ' consiglio' : ''));
    }

    function nome(p) { return p === IO ? T.tu : T.colori[p]; }

    function disegnaPannello() {
        el('classifica').innerHTML = st.sedie.map(function (p) {
            const n = DC.arrivate(st.board, p);
            return '<div class="riga-giocatore' + (p === st.turno && !st.finita ? ' attivo' : '') + '">' +
                '<i class="bollo col-' + p + '"></i><span class="chi">' + nome(p) + '</span>' +
                '<span class="barra"><b class="col-' + p + '" style="width:' + (n * 10) + '%"></b></span>' +
                '<span class="conto">' + n + '/10</span></div>';
        }).join('');
        el('info-livello').textContent = T.liv[st.livello];
        el('info-turno').textContent = st.giro;
        el('stat-vinte').textContent = stats[st.livello].v;
        el('stat-perse').textContent = stats[st.livello].p;
        el('btn-annulla').disabled = !toccaAMe() || pila.length === 0;
        el('btn-hint').disabled = !toccaAMe();
    }

    function messaggio(t, stile) {
        el('messaggio-stato').textContent = t;
        el('messaggio-stato').className = stile || '';
    }

    function toccaAMe() { return !!st && !st.finita && !occupato && st.turno === IO; }

    // === MOSSE ===
    function deseleziona() {
        sel = -1;
        mosseSel = [];
        evidenzia();
        messaggio(T.tocca);
    }

    function clic(i) {
        if (!toccaAMe()) return;
        if (st.board[i] === IO) {
            if (sel === i) { deseleziona(); return; }
            sel = i;
            mosseSel = DC.mosseDa(st.board, i);
            messaggio(T.scegliBuca);
            suona('snd-tick');
            evidenzia();
            return;
        }
        if (sel < 0) return;
        const m = mosseSel.filter(function (x) { return x.a === i; })[0];
        if (!m) return;
        pila.push({ board: st.board.slice(), giro: st.giro, visti: JSON.stringify(st.visti) });
        ultima = null;
        muovi(m);
    }

    // Fa vedere la mossa buca per buca, poi la scrive
    function muovi(m) {
        const mioGettone = gettone;
        occupato = true;
        sel = -1;
        mosseSel = [];
        evidenzia();
        disegnaPannello();
        const p = pedine[m.da];
        el('pedine').appendChild(p); // sopra le altre
        const passo = Math.max(80, Math.min(170, 1100 / (m.via.length - 1)));
        p.style.transition = 'cx ' + passo + 'ms linear, cy ' + passo + 'ms linear';
        let k = 0;
        (function avanti() {
            if (mioGettone !== gettone) return;
            k++;
            if (k >= m.via.length) { conclusa(m); return; }
            // attributo per i browser che non animano cx/cy da CSS
            p.setAttribute('cx', X(m.via[k]));
            p.setAttribute('cy', Y(m.via[k]));
            suona('snd-mossa');
            setTimeout(avanti, passo + 20);
        })();
    }

    function conclusa(m) {
        DC.applica(st.board, m);
        const chi = st.turno;
        if (chi !== IO) ultima = m.via;
        st.visti[chi] = (st.visti[chi] || []).concat(DC.chiave(st.board, chi)).slice(-10);
        if (DC.haVinto(st.board, chi, st.giro)) { fine(chi === IO ? 'won' : 'lost', chi); return; }
        passaTurno();
    }

    function passaTurno() {
        const k = (st.sedie.indexOf(st.turno) + 1) % st.sedie.length;
        st.turno = st.sedie[k];
        if (st.turno === st.primo) st.giro++;
        if (st.giro > DC.GIRI_MASSIMI) { fine('draw'); return; }
        tocca();
    }

    function tocca() {
        const mioGettone = gettone;
        if (st.turno === IO) {
            occupato = false;
            salva();
            if (DC.mosse(st.board, IO).length === 0) {
                occupato = true;
                disegna();
                messaggio(T.bloccato, 'rosso');
                setTimeout(function () { if (mioGettone === gettone) passaTurno(); }, 1200);
                return;
            }
            disegna();
            messaggio(T.tocca);
            return;
        }
        occupato = true;
        disegna();
        messaggio(T.pensa(T.colori[st.turno]));
        setTimeout(function () {
            if (mioGettone !== gettone) return;
            const m = DC.scegli(st.board, st.turno, st.sedie, st.livello, st.visti[st.turno]);
            if (!m) { passaTurno(); return; }
            muovi(m);
        }, st.sedie.length > 3 ? 150 : 300);
    }

    function annulla() {
        if (!toccaAMe() || pila.length === 0) return;
        const p = pila.pop();
        st.board = p.board;
        st.giro = p.giro;
        st.visti = JSON.parse(p.visti);
        sel = -1;
        ultima = null;
        suona('snd-annulla');
        salva();
        disegna();
        messaggio(T.tocca);
    }

    function suggerimento() {
        if (!toccaAMe()) return;
        const m = DC.scegli(st.board, IO, st.sedie, 'difficile', st.visti[IO]);
        if (!m) return;
        st.aiuti++;
        suona('snd-tick');
        sel = m.da;
        mosseSel = DC.mosseDa(st.board, m.da);
        evidenzia(m);
        messaggio(T.suggerita, 'giallo');
        salva();
    }

    // === SALVATAGGIO E BILANCIO ===
    function salva() {
        if (!st.finita && st.turno === IO) scrivi(SALVATAGGIO, JSON.stringify(st));
    }

    function carica() {
        try {
            const s = JSON.parse(leggi(SALVATAGGIO));
            const ok = s && Array.isArray(s.board) && s.board.length === DC.N && Array.isArray(s.sedie) &&
                DC.SEDIE[s.sedie.length] && T.liv[s.livello] && s.turno === IO && s.visti;
            return ok ? s : null;
        } catch (e) { return null; }
    }

    function caricaStats() {
        try { stats = JSON.parse(leggi('dama-cinese-stats')) || {}; } catch (e) { stats = {}; }
        Object.keys(T.liv).forEach(function (l) { if (!stats[l]) stats[l] = { v: 0, p: 0 }; });
    }

    // === PARTITA ===
    function variante() { return st.livello + '/' + st.sedie.length; }

    function comincia(partita) {
        gettone++;
        st = partita;
        pila = [];
        sel = -1;
        ultima = null;
        chiudiFinestre();
    }

    function nuovaPartita() {
        const sedie = DC.SEDIE[scelte.giocatori].slice();
        const primo = scelte.inizia === 'tu' ? IO : sedie[Math.floor(Math.random() * sedie.length)];
        togli(SALVATAGGIO);
        comincia({
            board: DC.nuovaBoard(scelte.giocatori), sedie: sedie, primo: primo, turno: primo,
            livello: scelte.livello, giro: 1, aiuti: 0, finita: false, visti: {}
        });
        if (window.sitoPartita) window.sitoPartita.inizio(variante());
        tocca();
    }

    function riprendi() {
        const s = carica();
        if (!s) return;
        comincia(s);
        if (window.sitoPartita) window.sitoPartita.riprende(variante());
        tocca();
    }

    function fine(esito, chi) {
        const mioGettone = gettone;
        st.finita = true;
        occupato = false;
        togli(SALVATAGGIO);
        if (esito === 'won') stats[st.livello].v++;
        if (esito === 'lost') stats[st.livello].p++;
        scrivi('dama-cinese-stats', JSON.stringify(stats));
        disegna();
        const testo = esito === 'won' ? T.vinta : (esito === 'lost' ? T.persa(T.colori[chi]) : T.patta);
        messaggio(testo.replace('<br>', ' — '), esito === 'won' ? 'giallo' : 'rosso');
        el('fine-messaggio').innerHTML = testo;
        el('fine-dettagli').textContent = T.riepilogo(T.liv[st.livello], st.sedie.length,
            Math.min(st.giro, DC.GIRI_MASSIMI), st.aiuti);
        suona(esito === 'won' ? 'snd-vinta' : 'snd-persa');
        if (window.sitoPartita) window.sitoPartita.fine(esito, { dettagli: 'aiuti=' + st.aiuti });
        setTimeout(function () {
            if (mioGettone !== gettone) return;
            apri('modal-fine');
            if (typeof window.setupAmazonFinishBanner === 'function') {
                window.setupAmazonFinishBanner('modal-fine', {
                    modalStyle: { overflow: 'visible' },
                    targetTop: 430,
                    applyModalTop: false,
                    bannerWidth: 700,
                    bannerHeight: 250,
                    bannerTopOffset: 265,
                    leftOffset: -120
                });
            }
        }, 1200);
    }

    // Un'altra partita: si riparte con una ricarica, che arma l'interstitial.
    // Le scelte stanno in localStorage: la finestra di inizio le ritrova.
    function altraPartita() {
        if (typeof window.reloadWithInterstitial === 'function') window.reloadWithInterstitial();
        else location.reload();
    }

    // === FINESTRE ===
    function chiudiFinestre() {
        el('schermo').style.display = 'none';
        document.querySelectorAll('.modal').forEach(function (m) { m.style.display = 'none'; });
    }

    function apri(id) {
        chiudiFinestre();
        el('schermo').style.display = 'block';
        el(id).style.display = 'block';
    }

    function mostraScelte() {
        document.querySelectorAll('#modal-nuova [data-scelta]').forEach(function (b) {
            b.classList.toggle('attiva', String(scelte[b.dataset.scelta]) === b.dataset.valore);
        });
    }

    function chiediNuova() {
        if (st.finita) { altraPartita(); return; }
        apri('modal-conferma');
    }

    function abbandona() {
        gettone++;
        togli(SALVATAGGIO);
        // A zero mosse non e' un abbandono
        if (window.sitoPartita && st.visti[IO]) {
            window.sitoPartita.fine('abandoned', { dettagli: 'aiuti=' + st.aiuti });
        }
        altraPartita();
    }

    function init() {
        try {
            const s = JSON.parse(leggi('dama-cinese-scelte'));
            if (s && T.liv[s.livello] && DC.SEDIE[s.giocatori] && (s.inizia === 'tu' || s.inizia === 'sorte')) scelte = s;
        } catch (e) { }
        caricaStats();
        costruisciTavola();
        // Dietro la finestra di inizio si vede gia' la tavola apparecchiata
        st = {
            board: DC.nuovaBoard(scelte.giocatori), sedie: DC.SEDIE[scelte.giocatori], turno: -1, primo: 0,
            livello: scelte.livello, giro: 1, aiuti: 0, finita: true, visti: {}
        };
        disegna();

        document.querySelectorAll('#modal-nuova [data-scelta]').forEach(function (b) {
            b.addEventListener('click', function () {
                const k = b.dataset.scelta;
                scelte[k] = k === 'giocatori' ? +b.dataset.valore : b.dataset.valore;
                scrivi('dama-cinese-scelte', JSON.stringify(scelte));
                mostraScelte();
            });
        });
        mostraScelte();
        el('btn-riprendi').style.display = carica() ? 'block' : 'none';
        el('btn-riprendi').addEventListener('click', riprendi);
        el('btn-inizia').addEventListener('click', nuovaPartita);
        el('btn-annulla').addEventListener('click', annulla);
        el('btn-hint').addEventListener('click', suggerimento);
        el('btn-nuova').addEventListener('click', chiediNuova);
        el('btn-altra').addEventListener('click', altraPartita);
        el('btn-vedi').addEventListener('click', chiudiFinestre);
        el('btn-no').addEventListener('click', chiudiFinestre);
        el('btn-si').addEventListener('click', abbandona);
        document.addEventListener('keydown', function (e) {
            if (e.altKey || el('schermo').style.display === 'block') return;
            if (e.ctrlKey && e.key.toLowerCase() === 'z') { e.preventDefault(); annulla(); }
            else if (e.key === 'Escape' && sel >= 0 && toccaAMe()) deseleziona();
        });
        apri('modal-nuova');
    }

    if (typeof window.waitForInterstitial === 'function') window.waitForInterstitial(init);
    else init();
})();
