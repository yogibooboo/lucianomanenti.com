// scopa-cirulla.js -- Logica dedicata alla variante Cirulla Genovese (2P)
// Caricato dopo scopa.js. Mantiene isolato il regolamento ligure (somma 15,
// Asso pigliatutto con Scopa, Matta 7 di Cuori/Coppe, Buona da 3 e Decino,
// Piccola, Grande, Cappotto, IA ligure e stato per Undo) senza alterare
// Classica e Bresciana.

(function () {
    'use strict';

    var state = {
        buoneRoundTu: 0,
        buoneRoundPC: 0,
        manoTuScoperta: false,
        manoPCScoperta: false,
        buonaFattaTu: false,
        buonaFattaPC: false,
        buonaRifiutataTu: false,
        avvisoBuonaSuonato: false,
        turnoIniziatoTu: false,
        turnoIniziatoPC: false,
        cartaInAttesaBuona: null,
        callbackMatta: null,
        cappottoVincitore: null
    };

    function isEn() { return window.currentLang === 'en'; }

    function isMatta(c) {
        return !!(c && c.suit === 'C' && c.number === 7);
    }

    function valoreEffettivo(c) {
        if (!c) return 0;
        return (isMatta(c) && c.valoreDichiarato) ? c.valoreDichiarato : c.number;
    }

    function nomeValore(n) {
        var tema = localStorage.getItem('scopa-deck-theme') || 'francesi';
        if (n === 1) return isEn() ? 'Ace' : 'Asso';
        if (n === 8) return tema === 'francesi' ? 'J' : (isEn() ? 'Jack' : 'Fante');
        if (n === 9) return tema === 'francesi' ? 'Q' : (isEn() ? 'Knight' : 'Cavallo');
        if (n === 10) return tema === 'francesi' ? 'K' : (isEn() ? 'King' : 'Re');
        return String(n);
    }

    function nomeCuori() {
        var tema = localStorage.getItem('scopa-deck-theme') || 'francesi';
        if (tema === 'francesi') return isEn() ? 'Hearts' : 'Cuori';
        return isEn() ? 'Cups' : 'Coppe';
    }

    function chiaveSet(set) {
        return set.map(function (c) { return c.id; }).sort().join('|');
    }

    function trovaSomme(cards, target, start, curr, out) {
        var s = 0;
        for (var i = 0; i < curr.length; i++) s += valoreEffettivo(curr[i]);
        if (s === target) { out.push(curr.slice()); return; }
        if (s > target) return;
        for (var j = start; j < cards.length; j++) {
            curr.push(cards[j]);
            trovaSomme(cards, target, j + 1, curr, out);
            curr.pop();
        }
    }

    // Prese Cirulla:
    // - Asso: se c'e' un Asso a terra prende solo un Asso; altrimenti PIGLIATUTTO.
    // - Altre carte: carta uguale, somma uguale (senza obbligo di singola!), e somma a 15.
    function calcolaSceltePresa(carta, tav) {
        if (!tav || tav.length === 0) return [];
        var val = valoreEffettivo(carta);

        if (val === 1) {
            var assi = tav.filter(function (c) { return valoreEffettivo(c) === 1; });
            if (assi.length > 0) return assi.map(function (c) { return [c]; });
            return [tav.slice()];
        }

        var risultati = [];
        var visti = {};
        function aggiungi(set) {
            if (!set || set.length === 0) return;
            var k = chiaveSet(set);
            if (!visti[k]) { visti[k] = true; risultati.push(set); }
        }

        var sommeUguali = [];
        trovaSomme(tav, val, 0, [], sommeUguali);
        sommeUguali.forEach(aggiungi);

        var target15 = 15 - val;
        if (target15 > 0) {
            var somme15 = [];
            trovaSomme(tav, target15, 0, [], somme15);
            somme15.forEach(aggiungi);
        }
        return risultati;
    }

    // Valuta se una mano di 3 carte permette Buona da 3 (somma <= 9) o Decino (3 uguali)
    function valutaBuona(mano) {
        if (!mano || mano.length !== 3) return null;
        var idxMatta = -1;
        for (var i = 0; i < 3; i++) {
            if (isMatta(mano[i])) idxMatta = i;
        }
        if (idxMatta === -1) {
            var a = mano[0].number, b = mano[1].number, c = mano[2].number;
            if (a === b && b === c) return { tipo: 'decino', punti: 10, valoreMatta: null };
            if (a + b + c <= 9) return { tipo: 'barsega', punti: 3, valoreMatta: null };
            return null;
        }
        var altre = [];
        for (var j = 0; j < 3; j++) if (j !== idxMatta) altre.push(mano[j].number);
        if (altre[0] === altre[1]) return { tipo: 'decino', punti: 10, valoreMatta: altre[0] };
        var sommaAltre = altre[0] + altre[1];
        if (sommaAltre <= 8) {
            return { tipo: 'barsega', punti: 3, valoreMatta: 1, maxValMatta: Math.min(10, 9 - sommaAltre) };
        }
        return null;
    }

    // Controllo tavolo iniziale (4 carte): >=2 Assi -> annulla; somma 15 -> 1 scopa, somma 30 -> 2 scope al mazziere
    function verificaTavoloIniziale(carte4) {
        var nAssi = carte4.filter(function (c) { return c.number === 1; }).length;
        return nAssi < 2;
    }

    function controllaTavoloInizialeScopa(carte4) {
        var matta = null;
        var somma = 0;
        for (var i = 0; i < carte4.length; i++) {
            if (isMatta(carte4[i])) matta = carte4[i];
            else somma += carte4[i].number;
        }
        if (!matta) {
            if (somma === 15) return { scope: 1 };
            if (somma === 30) return { scope: 2 };
            return { scope: 0 };
        }
        var d30 = 30 - somma;
        if (d30 >= 1 && d30 <= 10) { matta.valoreDichiarato = d30; return { scope: 2 }; }
        var d15 = 15 - somma;
        if (d15 >= 1 && d15 <= 10) { matta.valoreDichiarato = d15; return { scope: 1 }; }
        return { scope: 0 };
    }

    function calcolaPiccola(prese) {
        var nums = {};
        for (var i = 0; i < prese.length; i++) {
            if (prese[i].suit === 'Q') nums[prese[i].number] = true;
        }
        if (!nums[1] || !nums[2] || !nums[3]) return 0;
        var pt = 3;
        for (var n = 4; n <= 6; n++) {
            if (nums[n]) pt++;
            else break;
        }
        return pt;
    }

    function calcolaGrande(prese) {
        var h8 = false, h9 = false, h10 = false;
        for (var i = 0; i < prese.length; i++) {
            if (prese[i].suit === 'Q') {
                if (prese[i].number === 8) h8 = true;
                if (prese[i].number === 9) h9 = true;
                if (prese[i].number === 10) h10 = true;
            }
        }
        return (h8 && h9 && h10) ? 5 : 0;
    }

    // ── IA Ligure ────────────────────────────────────────────────────────

    function valoreCartaCirulla(c, miePrese, oppPrese) {
        var v = 4;
        var n = c.number;
        if (c.suit === 'Q') {
            v += 20;
            if (n === 7) v += 130;
            if (n >= 1 && n <= 6) {
                var oppB = oppPrese.some(function (x) { return x.suit === 'Q' && x.number <= 3; });
                var ioB = miePrese.some(function (x) { return x.suit === 'Q' && x.number <= 3; });
                if (n <= 3) {
                    if (!oppB) v += 95;
                    else if (!ioB) v += 105;
                } else {
                    if (!oppB) v += (n === 4 ? 50 : n === 5 ? 35 : 25);
                    else if (!ioB) v += (n === 4 ? 45 : 25);
                }
            }
            if (n >= 8 && n <= 10) {
                var oppF = oppPrese.some(function (x) { return x.suit === 'Q' && x.number >= 8; });
                var ioF = miePrese.some(function (x) { return x.suit === 'Q' && x.number >= 8; });
                if (!oppF && !ioF) v += 110;
                else if (ioF && !oppF) v += 140;
                else if (oppF && !ioF) v += 150;
            }
        }
        if (n === 7) v += 24;
        else if (n === 6) v += 16;
        else if (n === 1) v += 12;
        else if (n === 5) v += 7;
        return v;
    }

    function sommaTavoloVal(cards) {
        var s = 0;
        for (var i = 0; i < cards.length; i++) s += valoreEffettivo(cards[i]);
        return s;
    }

    function calcolaPunteggioPresaIA(card, captureSet) {
        var score = 100;
        var all = [card].concat(captureSet);
        var val = valoreEffettivo(card);
        var totalCards = mani[0].length + mani[2].length;
        var ultimaMano = (mazzo.length === 0 && totalCards === 1);
        var eScopa = (captureSet.length === carteTavolo.length) && !ultimaMano;

        if (eScopa) score += 260;

        if (val === 1 && !carteTavolo.some(function (x) { return valoreEffettivo(x) === 1; })) {
            if (carteTavolo.length === 1 && carteTavolo[0].suit !== 'Q' && carteTavolo[0].number !== 7) {
                score -= 120;
            } else if (carteTavolo.length >= 3) {
                score += 60;
            }
        }

        for (var i = 0; i < all.length; i++) {
            score += valoreCartaCirulla(all[i], cartePresePC, cartePreseTu);
        }

        var residuo = carteTavolo.filter(function (c) {
            return !captureSet.some(function (p) { return p.id === c.id; });
        });
        if (residuo.length > 0 && !ultimaMano) {
            var sr = sommaTavoloVal(residuo);
            if (sr >= 15) score += 35;
            else if (sr >= 5 && sr <= 14) score -= 45;
            else score -= 30;
        }
        return score;
    }

    function calcolaPunteggioScartoIA(card) {
        var score = 0;
        var val = valoreEffettivo(card);
        var nuovaSomma = sommaTavoloVal(carteTavolo) + val;

        if (nuovaSomma >= 15) score += 75;
        else if (nuovaSomma === 14) score -= 55;
        else if (nuovaSomma >= 5 && nuovaSomma <= 13) score -= 35;
        else score -= 25;

        score -= valoreCartaCirulla(card, cartePreseTu, cartePresePC) * 0.65;
        if (val === 1) score -= 45;
        return score;
    }

    // ── Gestione UI Cirulla dentro Scopa ─────────────────────────────────

    function decoraCartaDOM(el, card) {
        if (!isMatta(card)) return;
        var badge = document.createElement('span');
        badge.className = 'badge-matta-cirulla';
        badge.textContent = card.valoreDichiarato
            ? ('MATTA = ' + nomeValore(card.valoreDichiarato))
            : 'MATTA';
        el.appendChild(badge);
    }

    function aggiornaPulsanteBuona() {
        var btn = document.getElementById('btn-buona-cirulla');
        if (!btn) return;
        if (variante !== 'cirulla' || statoGioco !== 'turno-giocatore' ||
            state.buonaFattaTu || state.turnoIniziatoTu || mani[0].length !== 3) {
            btn.style.display = 'none';
            return;
        }
        var b = valutaBuona(mani[0]);
        if (!b) {
            btn.style.display = 'none';
            return;
        }
        if (isEn()) {
            btn.textContent = b.tipo === 'decino' ? 'KNOCK! DECINO (+10)' : 'KNOCK! BUONA (+3)';
        } else {
            btn.textContent = b.tipo === 'decino' ? 'BUSSA! DECINO (+10)' : 'BUSSA! BUONA DA 3 (+3)';
        }
        btn.style.display = 'block';
        if (!state.avvisoBuonaSuonato) {
            state.avvisoBuonaSuonato = true;
            riproduciAudio('sounds/scala40/ding.mp3');
        }
    }

    function apriModaleCirulla(id) {
        document.getElementById('schermo').style.display = 'block';
        var m = document.getElementById(id);
        if (m) m.style.display = 'flex';
    }

    function chiudiModaleCirulla(id) {
        var m = document.getElementById(id);
        if (m) m.style.display = 'none';
        document.getElementById('schermo').style.display = 'none';
    }

    function chiediValoreMatta(titolo, desc, valori, onScelta) {
        document.getElementById('cirulla-matta-titolo').textContent = titolo;
        document.getElementById('cirulla-matta-desc').textContent = desc;
        var cont = document.getElementById('cirulla-matta-scelte');
        cont.innerHTML = '';
        state.callbackMatta = onScelta;
        valori.forEach(function (v) {
            var b = document.createElement('button');
            b.className = 'btn-matta-cirulla';
            b.textContent = nomeValore(v);
            b.addEventListener('click', function () {
                chiudiModaleCirulla('modale-cirulla-matta');
                var cb = state.callbackMatta;
                state.callbackMatta = null;
                if (cb) cb(v);
            });
            cont.appendChild(b);
        });
        apriModaleCirulla('modale-cirulla-matta');
    }

    function applicaBuonaTu(b) {
        salvaStatoCronologia();
        state.buonaFattaTu = true;
        state.manoTuScoperta = true;
        state.buoneRoundTu += b.punti;
        riproduciAudio('sounds/scala40/chimes.mp3');
        _creaBanner('notifica-settebello',
            b.tipo === 'decino' ? (isEn() ? 'DECINO! (+10)' : 'BUONA DA 10! (+10)') : (isEn() ? 'BUONA! (+3)' : 'BUONA DA 3! (+3)'),
            2000);
        aggiornaDettaglioProgressivo();
        renderManoGiocatore();
        aggiornaPulsanteBuona();
    }

    function dichiaraBuonaTu() {
        if (variante !== 'cirulla' || statoGioco !== 'turno-giocatore') return;
        if (state.buonaFattaTu || state.turnoIniziatoTu || mani[0].length !== 3) return;
        var b = valutaBuona(mani[0]);
        if (!b) return;

        var matta = mani[0].filter(isMatta)[0];
        if (matta && b.tipo === 'barsega' && b.maxValMatta > 1) {
            var ops = [];
            for (var v = 1; v <= b.maxValMatta; v++) ops.push(v);
            chiediValoreMatta(
                isEn() ? 'Buona (+3) with the Matta' : 'Buona da 3 con la Matta',
                isEn()
                    ? ('Choose the value of the 7 of ' + nomeCuori() + ' (1 to ' + b.maxValMatta + ' to stay at sum 9 or less):')
                    : ('Scegli il valore del 7 di ' + nomeCuori() + ' (da 1 a ' + b.maxValMatta + ' per restare entro somma 9):'),
                ops,
                function (valScelto) {
                    matta.valoreDichiarato = valScelto;
                    applicaBuonaTu(b);
                }
            );
            return;
        }
        if (matta && b.valoreMatta) matta.valoreDichiarato = b.valoreMatta;
        applicaBuonaTu(b);
    }

    // Paracadute anti-dimenticanza: intercetta il click su una carta del giocatore
    // se ha una Buona non ancora dichiarata e non rifiutata. Restituisce true se blocca il click.
    function controllaParacaduteBuona(card) {
        if (variante !== 'cirulla') return false;
        if (state.buonaFattaTu || state.buonaRifiutataTu || state.turnoIniziatoTu || mani[0].length !== 3) return false;
        var b = valutaBuona(mani[0]);
        if (!b) return false;

        state.cartaInAttesaBuona = card;
        var tit = document.getElementById('cirulla-ricordo-titolo');
        var txt = document.getElementById('cirulla-ricordo-testo');
        var btnSi = document.getElementById('btn-cirulla-ricordo-si');
        if (isEn()) {
            tit.textContent = b.tipo === 'decino' ? 'You have a Decino (+10)!' : 'You have a Buona (+3)!';
            txt.textContent = 'Do you want to knock and score the bonus before playing this card?';
            btnSi.textContent = b.tipo === 'decino' ? 'YES, KNOCK! (+10)' : 'YES, KNOCK! (+3)';
        } else {
            tit.textContent = b.tipo === 'decino' ? 'Hai un Decino (+10)!' : 'Hai una Buona da 3 (+3)!';
            txt.textContent = 'Vuoi bussare e segnare subito i punti prima di giocare questa carta?';
            btnSi.textContent = b.tipo === 'decino' ? 'S\u00cc, BUSSA! (+10)' : 'S\u00cc, BUSSA! (+3)';
        }
        apriModaleCirulla('modale-cirulla-ricordo');
        return true;
    }

    // Controllo automatico Buona per il PC prima della sua prima mossa della mano.
    // Restituisce true se il PC ha dichiarato una Buona (cosi' il chiamante attende un attimo).
    function controllaBuonaPC() {
        if (variante !== 'cirulla') return false;
        if (state.buonaFattaPC || state.turnoIniziatoPC || mani[2].length !== 3) return false;
        var b = valutaBuona(mani[2]);
        if (!b) return false;

        var matta = mani[2].filter(isMatta)[0];
        if (matta) {
            if (b.tipo === 'decino') {
                matta.valoreDichiarato = b.valoreMatta;
            } else {
                var bestVal = 1, bestScore = -9999;
                for (var v = 1; v <= (b.maxValMatta || 1); v++) {
                    matta.valoreDichiarato = v;
                    var sc = calcolaSceltePresa(matta, carteTavolo);
                    var s = (sc.length > 0) ? calcolaPunteggioPresaIA(matta, sc[0]) : calcolaPunteggioScartoIA(matta);
                    if (s > bestScore) { bestScore = s; bestVal = v; }
                }
                matta.valoreDichiarato = bestVal;
            }
        }

        state.buonaFattaPC = true;
        state.manoPCScoperta = true;
        state.buoneRoundPC += b.punti;
        riproduciAudio('sounds/scala40/chimes.mp3');
        var nomeIA = ottieniNomeGiocatore(2);
        _creaBanner('notifica-settebello',
            nomeIA + ': ' + (b.tipo === 'decino' ? 'DECINO (+10)!' : (isEn() ? 'BUONA (+3)!' : 'BUONA DA 3 (+3)!')),
            2000);
        aggiornaDettaglioProgressivo();
        renderManoAvversario(2, 'carte-computer');
        return true;
    }

    function onNuovoRound() {
        state.buoneRoundTu = 0;
        state.buoneRoundPC = 0;
        state.cappottoVincitore = null;
        onNuovaMano();
    }

    function onNuovaMano() {
        state.manoTuScoperta = false;
        state.manoPCScoperta = false;
        state.buonaFattaTu = false;
        state.buonaFattaPC = false;
        state.buonaRifiutataTu = false;
        state.avvisoBuonaSuonato = false;
        state.turnoIniziatoTu = false;
        state.turnoIniziatoPC = false;
        state.cartaInAttesaBuona = null;
        aggiornaPulsanteBuona();
    }

    function onMossaFatta(giocatoreIdx) {
        if (giocatoreIdx === 0) state.turnoIniziatoTu = true;
        else if (giocatoreIdx === 2) state.turnoIniziatoPC = true;
        aggiornaPulsanteBuona();
    }

    function onFineDistribuzioneIniziale(prosegui) {
        var check = controllaTavoloInizialeScopa(carteTavolo);
        if (check.scope > 0) {
            var mazziereTu = (mazziere === 0);
            if (mazziereTu) {
                scopeRoundTu += check.scope;
                carteTavolo.forEach(function (c) { cartePreseTu.push(c); });
                ultimoCatturato = 'giocatore';
            } else {
                scopeRoundPC += check.scope;
                carteTavolo.forEach(function (c) { cartePresePC.push(c); });
                ultimoCatturato = 'computer';
            }
            carteTavolo = [];
            renderTavolo();
            aggiornaInterfacciaPrese();
            aggiornaDettaglioProgressivo();
            riproduciAudio('sounds/scala40/ding.mp3');
            var msgBanner = (check.scope === 2)
                ? (isEn() ? 'TABLE 30! (+2)' : 'TRENTA A TERRA! (+2)')
                : (isEn() ? 'TABLE 15! (+1)' : 'QUINDICI A TERRA! (+1)');
            _creaBanner('notifica-scopa', msgBanner, 2200);
            setTimeout(prosegui, 1500);
            return;
        }
        prosegui();
    }

    function aggiornaProgressivoUI() {
        var elScopeTu = document.getElementById('prog-scope-tu');
        var elScopePC = document.getElementById('prog-scope-pc');
        if (elScopeTu) elScopeTu.textContent = scopeRoundTu + state.buoneRoundTu;
        if (elScopePC) elScopePC.textContent = scopeRoundPC + state.buoneRoundPC;

        var tema = localStorage.getItem('scopa-deck-theme') || 'francesi';
        var fig = (tema === 'francesi') ? { 8: 'J', 9: 'Q', 10: 'K' } : { 8: 'F', 9: 'C', 10: 'R' };
        var nums = [1, 2, 3, 4, 5, 6, 8, 9, 10];
        for (var i = 0; i < nums.length; i++) {
            var n = nums[i];
            var el = document.getElementById('prog-c-q-' + n);
            if (!el) continue;
            if (fig[n]) el.textContent = fig[n];
            var tu = cartePreseTu.some(function (c) { return c.suit === 'Q' && c.number === n; });
            var pc = cartePresePC.some(function (c) { return c.suit === 'Q' && c.number === n; });
            el.style.color = tu ? '#4cff4c' : (pc ? '#ff3344' : '#555');
        }
    }

    function calcolaPunteggiRound() {
        var nCarteTu = cartePreseTu.length;
        var nCartePC = cartePresePC.length;
        var ptCarteTu = nCarteTu > 20 ? 1 : 0;
        var ptCartePC = nCartePC > 20 ? 1 : 0;

        var nQuadriTu = cartePreseTu.filter(function (c) { return c.suit === 'Q'; }).length;
        var nQuadriPC = cartePresePC.filter(function (c) { return c.suit === 'Q'; }).length;
        var ptQuadriTu = nQuadriTu > 5 ? 1 : 0;
        var ptQuadriPC = nQuadriPC > 5 ? 1 : 0;

        state.cappottoVincitore = (nQuadriTu === 10) ? 'tu' : ((nQuadriPC === 10) ? 'pc' : null);

        var s7Tu = cartePreseTu.some(function (c) { return c.suit === 'Q' && c.number === 7; });
        var s7PC = cartePresePC.some(function (c) { return c.suit === 'Q' && c.number === 7; });
        var pt7Tu = s7Tu ? 1 : 0;
        var pt7PC = s7PC ? 1 : 0;

        var prTu = calcolaPrimiera(cartePreseTu);
        var prPC = calcolaPrimiera(cartePresePC);
        var ptPrimTu = prTu > prPC ? 1 : 0;
        var ptPrimPC = prPC > prTu ? 1 : 0;

        var ptPicTu = calcolaPiccola(cartePreseTu);
        var ptPicPC = calcolaPiccola(cartePresePC);
        var ptGraTu = calcolaGrande(cartePreseTu);
        var ptGraPC = calcolaGrande(cartePresePC);

        var ptRoundTu = scopeRoundTu + state.buoneRoundTu + ptCarteTu + ptQuadriTu + pt7Tu + ptPrimTu + ptPicTu + ptGraTu;
        var ptRoundPC = scopeRoundPC + state.buoneRoundPC + ptCartePC + ptQuadriPC + pt7PC + ptPrimPC + ptPicPC + ptGraPC;

        // In caso di Cappotto (tutti i 10 Quadri/Denari) porta il vincitore oltre il traguardo
        if (state.cappottoVincitore === 'tu' && puntiPartitaTu + ptRoundTu < Math.max(puntiTarget, puntiPartitaPC + ptRoundPC + 1)) {
            puntiPartitaTu = Math.max(puntiTarget, puntiPartitaPC + ptRoundPC + 1);
            puntiPartitaPC += ptRoundPC;
        } else if (state.cappottoVincitore === 'pc' && puntiPartitaPC + ptRoundPC < Math.max(puntiTarget, puntiPartitaTu + ptRoundTu + 1)) {
            puntiPartitaPC = Math.max(puntiTarget, puntiPartitaTu + ptRoundTu + 1);
            puntiPartitaTu += ptRoundTu;
        } else {
            puntiPartitaTu += ptRoundTu;
            puntiPartitaPC += ptRoundPC;
        }

        var en = isEn();
        var righe = [
            { label: en ? 'Sweeps' : 'Scope', tu: scopeRoundTu, pc: scopeRoundPC },
            { label: en ? 'Buone (Knocks)' : 'Buone (Accuse)', tu: state.buoneRoundTu, pc: state.buoneRoundPC },
            { label: en ? 'Cards (Total)' : 'Carte (Tot)', tu: nCarteTu + ' (' + ptCarteTu + ')', pc: nCartePC + ' (' + ptCartePC + ')' },
            { label: nomeQuadri() + ' (Tot)', tu: nQuadriTu + ' (' + ptQuadriTu + ')', pc: nQuadriPC + ' (' + ptQuadriPC + ')' },
            { label: 'Settebello (7\u2666)', tu: s7Tu ? (en ? 'Yes (1)' : 'S\u00ec (1)') : 'No (0)', pc: s7PC ? (en ? 'Yes (1)' : 'S\u00ec (1)') : 'No (0)' },
            { label: en ? 'Primiera (Value)' : 'Primiera (Val)', tu: prTu + ' (' + ptPrimTu + ')', pc: prPC + ' (' + ptPrimPC + ')' },
            { label: 'Piccola (A-2-3..6)', tu: ptPicTu, pc: ptPicPC },
            { label: 'Grande (J-Q-K)', tu: ptGraTu, pc: ptGraPC }
        ];
        if (state.cappottoVincitore) {
            righe.push({
                label: en ? 'Cappotto (All 10)' : 'Cappotto (tutti i 10)',
                tu: state.cappottoVincitore === 'tu' ? (en ? 'WIN!' : 'VITTORIA!') : '—',
                pc: state.cappottoVincitore === 'pc' ? (en ? 'WIN!' : 'VITTORIA!') : '—'
            });
        }

        mostraModalePunteggiGenerica({
            righe: righe,
            ptRoundTu: ptRoundTu,
            ptRoundPC: ptRoundPC,
            ptMatchTu: puntiPartitaTu,
            ptMatchPC: puntiPartitaPC
        });
    }

    // Snapshot & Restore per l'Undo di scopa.js
    function esportaSnapshot() {
        return {
            buoneRoundTu: state.buoneRoundTu,
            buoneRoundPC: state.buoneRoundPC,
            manoTuScoperta: state.manoTuScoperta,
            manoPCScoperta: state.manoPCScoperta,
            buonaFattaTu: state.buonaFattaTu,
            buonaFattaPC: state.buonaFattaPC,
            buonaRifiutataTu: state.buonaRifiutataTu,
            avvisoBuonaSuonato: state.avvisoBuonaSuonato,
            turnoIniziatoTu: state.turnoIniziatoTu,
            turnoIniziatoPC: state.turnoIniziatoPC
        };
    }

    function ripristinaSnapshot(snap) {
        if (!snap) return;
        state.buoneRoundTu = snap.buoneRoundTu || 0;
        state.buoneRoundPC = snap.buoneRoundPC || 0;
        state.manoTuScoperta = !!snap.manoTuScoperta;
        state.manoPCScoperta = !!snap.manoPCScoperta;
        state.buonaFattaTu = !!snap.buonaFattaTu;
        state.buonaFattaPC = !!snap.buonaFattaPC;
        state.buonaRifiutataTu = !!snap.buonaRifiutataTu;
        state.avvisoBuonaSuonato = !!snap.avvisoBuonaSuonato;
        state.turnoIniziatoTu = !!snap.turnoIniziatoTu;
        state.turnoIniziatoPC = !!snap.turnoIniziatoPC;
        state.cartaInAttesaBuona = null;
        aggiornaPulsanteBuona();
    }

    function collegaUI() {
        var btnB = document.getElementById('btn-buona-cirulla');
        if (btnB) btnB.addEventListener('click', dichiaraBuonaTu);

        var btnMattaAnnulla = document.getElementById('btn-cirulla-matta-annulla');
        if (btnMattaAnnulla) btnMattaAnnulla.addEventListener('click', function () {
            state.callbackMatta = null;
            chiudiModaleCirulla('modale-cirulla-matta');
        });

        var btnRicSi = document.getElementById('btn-cirulla-ricordo-si');
        if (btnRicSi) btnRicSi.addEventListener('click', function () {
            chiudiModaleCirulla('modale-cirulla-ricordo');
            state.cartaInAttesaBuona = null;
            dichiaraBuonaTu();
        });

        var btnRicNo = document.getElementById('btn-cirulla-ricordo-no');
        if (btnRicNo) btnRicNo.addEventListener('click', function () {
            chiudiModaleCirulla('modale-cirulla-ricordo');
            state.buonaRifiutataTu = true;
            var c = state.cartaInAttesaBuona;
            state.cartaInAttesaBuona = null;
            if (c) selezionaCartaGiocatore(c);
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', collegaUI);
    } else {
        collegaUI();
    }

    window.ScopaCirulla = {
        isMatta: isMatta,
        valoreEffettivo: valoreEffettivo,
        calcolaSceltePresa: calcolaSceltePresa,
        calcolaPunteggioPresaIA: calcolaPunteggioPresaIA,
        calcolaPunteggioScartoIA: calcolaPunteggioScartoIA,
        verificaTavoloIniziale: verificaTavoloIniziale,
        onFineDistribuzioneIniziale: onFineDistribuzioneIniziale,
        onNuovoRound: onNuovoRound,
        onNuovaMano: onNuovaMano,
        onMossaFatta: onMossaFatta,
        decoraCartaDOM: decoraCartaDOM,
        aggiornaPulsanteBuona: aggiornaPulsanteBuona,
        controllaParacaduteBuona: controllaParacaduteBuona,
        controllaBuonaPC: controllaBuonaPC,
        aggiornaProgressivoUI: aggiornaProgressivoUI,
        calcolaPunteggiRound: calcolaPunteggiRound,
        esportaSnapshot: esportaSnapshot,
        ripristinaSnapshot: ripristinaSnapshot,
        isManoPCScoperta: function () { return state.manoPCScoperta; }
    };
})();
