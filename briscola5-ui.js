/* ============================================================================
   BRISCOLA A 5 (CHIAMATA) - Interfaccia Utente & Controller
   Dipende da: briscola5-core.js (Briscola5Core), briscola5-ai.js (Briscola5AI)
   ============================================================================ */
(function () {
    'use strict';

    const Core = window.Briscola5Core;
    const AI = window.Briscola5AI;

    const AVATAR_POOL = [
        { nome: 'Anna', avatar: 'images/avatar/Anna.jpg' },
        { nome: 'Antonio', avatar: 'images/avatar/Antonio.jpg' },
        { nome: 'Carla', avatar: 'images/avatar/Carla.jpg' },
        { nome: 'Francesca', avatar: 'images/avatar/Francesca.jpg' },
        { nome: 'Giuseppe', avatar: 'images/avatar/Giuseppe.jpg' },
        { nome: 'Lucia', avatar: 'images/avatar/Lucia.jpg' },
        { nome: 'Marco', avatar: 'images/avatar/Marco.jpg' },
        { nome: 'Maria', avatar: 'images/avatar/Maria.jpg' },
        { nome: 'Paolo', avatar: 'images/avatar/Paolo.jpg' },
        { nome: 'Rocco', avatar: 'images/avatar/Rocco.jpg' },
        { nome: 'Sergio', avatar: 'images/avatar/Sergio.jpg' },
        { nome: 'Teresa', avatar: 'images/avatar/Teresa.jpg' }
    ];

    const SAVE_KEY = 'briscola5-save-v1';
    const CLASSIFICA_KEY = 'briscola5-classifica-v1';
    const DECK_KEY = 'briscola-deck-theme';

    let stato = null;
    let beliefs = null;
    let nomiGiocatori = [];
    // Profili AI per ciascun posto (v1: tutti 'equilibrato'; Fase 2: personaggi differenziati)
    let profiliGiocatori = [null, 'equilibrato', 'equilibrato', 'equilibrato', 'equilibrato'];

    let maniScoperte = false;
    let presaInAttesa = false;
    let timerAI = null;
    let timerPresa = null;
    let offertaCustom = 61;
    let semeSceltoUI = null;
    let numeroSceltoUI = null;

    // === AUDIO ===
    function riproduciAudio(src) {
        if (window.audioMuted) return;
        try {
            const a = new Audio(src);
            a.volume = 0.55;
            a.play().catch(function () {});
        } catch (e) {}
    }

    // === TEMA MAZZO ===
    function getTema() {
        return localStorage.getItem(DECK_KEY) || 'napoletane';
    }

    function applicaTema() {
        const tema = getTema();
        const campo = document.getElementById('campogioco');
        campo.classList.remove('napoletane', 'bresciane', 'francesi');
        if (tema === 'napoletane' || tema === 'bresciane') campo.classList.add(tema);

        const nomi = { napoletane: 'Napoletane', bresciane: 'Bresciane', francesi: 'Francesi' };
        const btn = document.getElementById('btn-mazzo');
        if (btn) btn.textContent = 'Mazzo: ' + (nomi[tema] || 'Napoletane');

        ['napoletane', 'bresciane', 'francesi'].forEach(function (t) {
            const el = document.getElementById('btn-deck-' + t);
            if (el) el.classList.toggle('attiva', t === tema);
        });
    }

    function cambiaMazzoCiclo() {
        const ordine = ['napoletane', 'bresciane', 'francesi'];
        const cur = getTema();
        const next = ordine[(ordine.indexOf(cur) + 1) % ordine.length];
        localStorage.setItem(DECK_KEY, next);
        applicaTema();
        if (stato) renderTutto();
    }

    // === MESSAGGIO STATO ===
    function setMessaggio(testo, classe) {
        const el = document.getElementById('messaggio-stato');
        if (!el) return;
        el.textContent = testo;
        el.classList.remove('msg-giallo', 'msg-rosso');
        if (classe) el.classList.add(classe);
    }

    // === AVVERSARI ===
    function sorteggiaAvversari() {
        const pool = AVATAR_POOL.slice();
        for (let i = pool.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = pool[i];
            pool[i] = pool[j];
            pool[j] = tmp;
        }
        nomiGiocatori = [
            { nome: 'Tu', avatar: 'favicon/apple-touch-icon.png' },
            pool[0], pool[1], pool[2], pool[3]
        ];
    }

    // === CLASSIFICA & SALVATAGGIO ===
    function caricaClassifica() {
        try {
            const raw = localStorage.getItem(CLASSIFICA_KEY);
            if (raw) {
                const arr = JSON.parse(raw);
                if (Array.isArray(arr) && arr.length === 5) return arr;
            }
        } catch (e) {}
        return [0, 0, 0, 0, 0];
    }

    function salvaClassifica() {
        if (!stato) return;
        try {
            localStorage.setItem(CLASSIFICA_KEY, JSON.stringify(stato.classifica));
        } catch (e) {}
    }

    function salvaStato() {
        if (!stato || stato.fase === 'FINE_MANO' || stato.fase === 'MONTE') {
            localStorage.removeItem(SAVE_KEY);
            return;
        }
        try {
            localStorage.setItem(SAVE_KEY, JSON.stringify({
                stato: stato,
                beliefs: beliefs,
                nomiGiocatori: nomiGiocatori
            }));
        } catch (e) {}
    }

    function caricaStatoSalvato() {
        try {
            const raw = localStorage.getItem(SAVE_KEY);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (parsed && parsed.stato && Array.isArray(parsed.nomiGiocatori) && parsed.nomiGiocatori.length === 5) {
                return parsed;
            }
        } catch (e) {}
        return null;
    }

    function cancellaTimer() {
        if (timerAI) { clearTimeout(timerAI); timerAI = null; }
        if (timerPresa) { clearTimeout(timerPresa); timerPresa = null; }
    }

    // === RENDERING CARTE ===
    function creaElCarta(carta, coperta) {
        const div = document.createElement('div');
        div.className = 'carta' + (coperta ? ' coperta' : '');
        if (!coperta && carta) {
            const pos = Core.getSpritePosition(carta, getTema());
            div.style.backgroundPosition = pos.x + 'px ' + pos.y + 'px';
            div.dataset.id = carta.id;
        }
        return div;
    }

    function renderAvversari() {
        const tema = getTema();
        for (let g = 1; g < Core.NUM_GIOCATORI; g++) {
            const posto = document.getElementById('posto-' + g);
            if (!posto) continue;

            const info = nomiGiocatori[g];
            posto.querySelector('.avatar-img').src = info.avatar;
            posto.querySelector('.nome-avatar').textContent = info.nome;

            // Ruolo
            const badge = posto.querySelector('.badge-ruolo');
            badge.className = 'badge-ruolo';
            if (stato.fase === 'GIOCO' || stato.fase === 'FINE_MANO') {
                if (g === stato.chiamante) {
                    badge.textContent = '★ Chiamante (' + stato.offerta + ')';
                } else if (stato.socioScoperto && g === stato.socio) {
                    badge.textContent = '🤝 Socio';
                    badge.classList.add('socio');
                } else if (stato.fase === 'FINE_MANO' && g === stato.socio) {
                    badge.textContent = '🤝 Socio';
                    badge.classList.add('socio');
                } else {
                    badge.textContent = '';
                }
            } else if (g === stato.mazziere) {
                badge.textContent = 'Mazziere';
            } else {
                badge.textContent = '';
            }

            // Turno attivo & stato asta
            const isTurno = (stato.fase === 'ASTA' && stato.asta.turnoAsta === g) ||
                            (stato.fase === 'CHIAMATA' && stato.chiamante === g) ||
                            (stato.fase === 'GIOCO' && !presaInAttesa && stato.turno === g);
            posto.classList.toggle('turno-attivo', isTurno);
            posto.classList.toggle('passato', stato.fase === 'ASTA' && stato.asta.passati[g]);

            // Fumetto asta
            const fum = posto.querySelector('.fumetto-asta');
            if (stato.fase === 'ASTA' && stato.asta.ultimaAzione[g]) {
                const az = stato.asta.ultimaAzione[g];
                fum.style.display = 'block';
                fum.classList.toggle('passo', az.tipo === 'PASSO');
                fum.textContent = az.tipo === 'PASSO' ? 'Passo' : String(az.valore);
            } else {
                fum.style.display = 'none';
            }

            // Carte avversario
            const manoEl = document.getElementById('mano-' + g);
            manoEl.innerHTML = '';
            const carte = stato.mani[g];
            for (let i = 0; i < carte.length; i++) {
                const wrap = document.createElement('div');
                wrap.className = 'mini-carta-wrap';
                wrap.appendChild(creaElCarta(carte[i], !maniScoperte));
                manoEl.appendChild(wrap);
            }

            // Debug sospetto (visibile solo in modalita scoperte durante GIOCO)
            const dbg = document.getElementById('sospetto-' + g);
            if (maniScoperte && stato.fase === 'GIOCO' && g !== stato.chiamante && !stato.socioScoperto) {
                let somma = 0, cnt = 0;
                for (let obs = 1; obs < 5; obs++) {
                    if (obs === g || obs === stato.socio) continue;
                    somma += beliefs[obs][g];
                    cnt++;
                }
                const media = cnt ? (somma / cnt) : 0;
                dbg.style.display = 'block';
                dbg.textContent = 'Sospetto socio: ' + (media >= 0 ? '+' : '') + media.toFixed(1) + (g === stato.socio ? ' [VERO]' : '');
            } else {
                dbg.style.display = 'none';
            }
        }

        // Header Tu (posto 0)
        const badge0 = document.getElementById('badge-ruolo-0');
        badge0.className = 'badge-ruolo';
        if (stato.fase === 'GIOCO' || stato.fase === 'FINE_MANO') {
            if (stato.chiamante === 0) {
                badge0.textContent = '★ Chiamante (' + stato.offerta + ')';
            } else if (stato.socio === 0) {
                badge0.textContent = stato.socioScoperto ? '🤝 Socio (scoperto)' : '🤝 Sei il Socio (segreto)';
                badge0.classList.add('socio');
            } else {
                badge0.textContent = 'Contro';
            }
        } else if (stato.mazziere === 0) {
            badge0.textContent = 'Mazziere';
        } else {
            badge0.textContent = '';
        }

        const fum0 = document.getElementById('fumetto-asta-0');
        if (stato.fase === 'ASTA' && stato.asta.ultimaAzione[0]) {
            const az0 = stato.asta.ultimaAzione[0];
            fum0.style.display = 'inline-block';
            fum0.classList.toggle('passo', az0.tipo === 'PASSO');
            fum0.textContent = az0.tipo === 'PASSO' ? 'Passo' : 'Offerta: ' + az0.valore;
        } else {
            fum0.style.display = 'none';
        }
        void tema;
    }

    function renderManoGiocatore() {
        const cont = document.getElementById('mano-basso');
        cont.innerHTML = '';
        const mioTurnoGioco = (stato.fase === 'GIOCO' && !presaInAttesa && stato.turno === 0);
        cont.classList.toggle('turno-attivo', mioTurnoGioco);

        const mano = stato.mani[0];
        for (let i = 0; i < mano.length; i++) {
            const c = mano[i];
            const el = creaElCarta(c, false);
            if (stato.cartaChiamata && c.id === stato.cartaChiamata.id) {
                el.classList.add('carta-chiamata-glow');
                el.title = 'Carta chiamata — sei il Socio!';
            }
            if (mioTurnoGioco) {
                el.addEventListener('click', function (e) {
                    e.stopPropagation();
                    giocaCartaUmano(c.id);
                });
            }
            cont.appendChild(el);
        }
    }

    function renderTavolo() {
        for (let g = 0; g < Core.NUM_GIOCATORI; g++) {
            const slot = document.getElementById('slot-' + g);
            if (slot) slot.innerHTML = '';
        }
        if (stato.fase !== 'GIOCO' && stato.fase !== 'FINE_MANO') return;
        if (!stato.tavolo.length) return;

        const wIdx = Core.idxVincente(stato.tavolo, stato.semeBriscola);
        for (let i = 0; i < stato.tavolo.length; i++) {
            const item = stato.tavolo[i];
            const slot = document.getElementById('slot-' + item.g);
            if (!slot) continue;
            const el = creaElCarta(item.carta, false);
            if (i === 0) el.classList.add('carta-apertura');
            if (i === wIdx) el.classList.add('cartavincente');
            slot.appendChild(el);
        }
    }

    function renderPannelliLaterali() {
        const tema = getTema();
        document.getElementById('info-mano').textContent = stato.numeroMano;
        document.getElementById('info-mazziere').textContent = nomiGiocatori[stato.mazziere].nome;
        document.getElementById('info-chiamante').textContent = stato.chiamante >= 0 ? nomiGiocatori[stato.chiamante].nome : '—';
        document.getElementById('info-offerta').textContent = stato.offerta > 0 ? stato.offerta + ' pt' : '—';
        document.getElementById('info-carta-chiamata').textContent = stato.cartaChiamata
            ? Core.nomeCarta(stato.cartaChiamata, tema)
            : '—';

        if (stato.fase === 'GIOCO' || stato.fase === 'FINE_MANO') {
            if (stato.socioScoperto || stato.fase === 'FINE_MANO') {
                document.getElementById('info-socio').textContent = nomiGiocatori[stato.socio].nome;
            } else if (stato.socio === 0) {
                document.getElementById('info-socio').textContent = 'Tu (segreto)';
            } else {
                document.getElementById('info-socio').textContent = 'Segreto';
            }
        } else {
            document.getElementById('info-socio').textContent = '—';
        }

        document.getElementById('info-presa').textContent = Math.min(8, stato.numeroPresa + (stato.fase === 'GIOCO' ? 1 : 0)) + ' / 8';

        const rigaPts = document.getElementById('riga-punti-squadra');
        if ((stato.fase === 'GIOCO' && (stato.socioScoperto || stato.socio === 0 || maniScoperte)) || stato.fase === 'FINE_MANO') {
            const pCh = stato.puntiPresi[stato.chiamante] + stato.puntiPresi[stato.socio];
            const pCo = stato.puntiPresi.reduce(function (a, b) { return a + b; }, 0) - pCh;
            rigaPts.style.display = 'flex';
            document.getElementById('info-punti-squadra').textContent = pCh + ' vs ' + pCo;
        } else {
            rigaPts.style.display = 'none';
        }

        // Classifica
        const lista = document.getElementById('lista-classifica');
        lista.innerHTML = '';
        const ordine = [0, 1, 2, 3, 4].sort(function (a, b) { return stato.classifica[b] - stato.classifica[a]; });
        for (let i = 0; i < ordine.length; i++) {
            const g = ordine[i];
            const row = document.createElement('div');
            row.className = 'classifica-riga' + (g === 0 ? ' tu' : '');
            const p = stato.classifica[g];
            const cls = p > 0 ? 'pos' : (p < 0 ? 'neg' : '');
            const tag = (g === stato.chiamante && stato.fase === 'GIOCO') ? ' ★'
                : (g === stato.socio && (stato.socioScoperto || g === 0) && stato.fase === 'GIOCO') ? ' 🤝' : '';
            row.innerHTML = '<span>' + nomiGiocatori[g].nome + tag + '</span>' +
                '<span class="classifica-punti ' + cls + '">' + (p > 0 ? '+' + p : p) + '</span>';
            lista.appendChild(row);
        }
    }

    function renderPannelloAsta() {
        const pan = document.getElementById('pannello-asta');
        if (stato.fase !== 'ASTA') {
            pan.style.display = 'none';
            return;
        }
        pan.style.display = 'block';
        const asta = stato.asta;
        const minVal = Core.offertaMinimaValida(asta);

        if (asta.migliorOfferente === -1) {
            document.getElementById('asta-stato').textContent = 'Nessuna offerta — offerta minima: 61';
        } else {
            document.getElementById('asta-stato').textContent =
                'Offerta attuale: ' + asta.offertaCorrente + ' (' + nomiGiocatori[asta.migliorOfferente].nome + ')';
        }

        const controlli = document.getElementById('asta-controlli');
        const attesa = document.getElementById('asta-attesa');

        if (asta.turnoAsta === 0) {
            controlli.style.display = 'block';
            attesa.style.display = 'none';
            if (offertaCustom < minVal) offertaCustom = minVal;
            if (offertaCustom > Core.OFFERTA_MAX) offertaCustom = Core.OFFERTA_MAX;

            document.getElementById('btn-asta-min').textContent = 'Offri ' + minVal;
            document.getElementById('btn-asta-min').disabled = minVal > Core.OFFERTA_MAX;

            const v2 = Math.min(Core.OFFERTA_MAX, minVal + 1);
            const v5 = Math.min(Core.OFFERTA_MAX, minVal + 4);
            document.getElementById('btn-asta-p2').textContent = 'Offri ' + v2;
            document.getElementById('btn-asta-p2').disabled = (minVal + 1) > Core.OFFERTA_MAX;
            document.getElementById('btn-asta-p5').textContent = 'Offri ' + v5;
            document.getElementById('btn-asta-p5').disabled = (minVal + 4) > Core.OFFERTA_MAX;
            document.getElementById('asta-valore-custom').textContent = offertaCustom;
        } else {
            controlli.style.display = 'none';
            attesa.style.display = 'block';
            attesa.textContent = 'Tocca a ' + nomiGiocatori[asta.turnoAsta].nome + '...';
        }
    }

    function renderPannelloChiamata() {
        const pan = document.getElementById('pannello-chiamata');
        if (stato.fase !== 'CHIAMATA' || stato.chiamante !== 0) {
            pan.style.display = 'none';
            return;
        }
        pan.style.display = 'block';
        document.getElementById('chiamata-offerta').textContent = stato.offerta;

        const tema = getTema();
        const semiEl = document.getElementById('chiamata-semi');
        semiEl.innerHTML = '';

        // Suggerimento di default sul seme migliore se non ancora scelto
        if (!semeSceltoUI) {
            const val = AI.valutaManoPerAsta(stato.mani[0], 'equilibrato');
            semeSceltoUI = val.seme;
            numeroSceltoUI = val.carta;
        }

        for (let i = 0; i < Core.SEMI.length; i++) {
            const s = Core.SEMI[i];
            const chiamabili = Core.carteChiamabili(stato, 0, s);
            const btn = document.createElement('button');
            btn.className = 'btn-chip' + (semeSceltoUI === s ? ' attiva' : '');
            btn.textContent = Core.simboloSeme(s, tema) + ' ' + Core.nomeSeme(s, tema);
            btn.disabled = chiamabili.length === 0;
            btn.addEventListener('click', function () {
                semeSceltoUI = s;
                const ch = Core.carteChiamabili(stato, 0, s);
                numeroSceltoUI = ch.length ? ch[0] : null;
                renderPannelloChiamata();
            });
            semiEl.appendChild(btn);
        }

        const carteEl = document.getElementById('chiamata-carte');
        carteEl.innerHTML = '';
        if (semeSceltoUI) {
            const chiamabili = Core.carteChiamabili(stato, 0, semeSceltoUI);
            if (chiamabili.indexOf(numeroSceltoUI) === -1) {
                numeroSceltoUI = chiamabili.length ? chiamabili[0] : null;
            }
            for (let k = 0; k < chiamabili.length; k++) {
                const n = chiamabili[k];
                const btn = document.createElement('button');
                btn.className = 'btn-chip' + (numeroSceltoUI === n ? ' attiva' : '');
                btn.textContent = Core.nomeNumero(n, tema);
                btn.addEventListener('click', function () {
                    numeroSceltoUI = n;
                    renderPannelloChiamata();
                });
                carteEl.appendChild(btn);
            }
        }

        document.getElementById('btn-conferma-chiamata').disabled = !(semeSceltoUI && numeroSceltoUI);
    }

    function renderTutto() {
        renderPannelliLaterali();
        renderAvversari();
        renderManoGiocatore();
        renderTavolo();
        renderPannelloAsta();
        renderPannelloChiamata();
    }

    // === FLUSSO PARTITA ===
    function avviaNuovaMano() {
        cancellaTimer();
        presaInAttesa = false;
        semeSceltoUI = null;
        numeroSceltoUI = null;
        offertaCustom = Core.OFFERTA_MIN;
        chiudiModali();

        Core.iniziaMano(stato);
        beliefs = AI.creaBeliefs();
        riproduciAudio('sounds/scala40/cardslide1.mp3');

        setMessaggio('Mano #' + stato.numeroMano + ' — Asta! Apre ' + nomiGiocatori[stato.primoDiMano].nome);
        renderTutto();
        salvaStato();
        proseguiFlusso();
    }

    function proseguiFlusso() {
        cancellaTimer();
        if (!stato) return;

        if (stato.fase === 'ASTA') {
            const g = stato.asta.turnoAsta;
            if (g === 0) {
                setMessaggio('Tocca a te in asta — offri o passa', 'msg-giallo');
                renderTutto();
            } else {
                setMessaggio('Asta: tocca a ' + nomiGiocatori[g].nome + '...');
                renderTutto();
                timerAI = setTimeout(function () {
                    const az = AI.scegliAzioneAstaAI(stato, g, profiliGiocatori[g]);
                    eseguiAzioneAsta(g, az);
                }, 550);
            }
            return;
        }

        if (stato.fase === 'CHIAMATA') {
            if (stato.chiamante === 0) {
                setMessaggio('Hai vinto l\'asta a ' + stato.offerta + '! Scegli briscola e socio.', 'msg-giallo');
                renderTutto();
            } else {
                setMessaggio(nomiGiocatori[stato.chiamante].nome + ' ha vinto a ' + stato.offerta + ' e sta scegliendo la carta...');
                renderTutto();
                timerAI = setTimeout(function () {
                    const ch = AI.scegliChiamataAI(stato, stato.chiamante, profiliGiocatori[stato.chiamante]);
                    eseguiChiamata(ch.seme, ch.number);
                }, 850);
            }
            return;
        }

        if (stato.fase === 'MONTE') {
            setMessaggio('Tutti hanno passato: mano a monte! Si ridistribuisce...', 'msg-rosso');
            renderTutto();
            timerAI = setTimeout(function () {
                avviaNuovaMano();
            }, 1700);
            return;
        }

        if (stato.fase === 'GIOCO') {
            if (presaInAttesa) return;
            const g = stato.turno;
            if (g === 0) {
                setMessaggio('Tocca a te — gioca una carta', 'msg-giallo');
                renderTutto();
            } else {
                setMessaggio('Tocca a ' + nomiGiocatori[g].nome + '...');
                renderTutto();
                timerAI = setTimeout(function () {
                    const tp = stato.tavolo.slice();
                    const carta = AI.scegliCartaAI(stato, g, beliefs, profiliGiocatori[g]);
                    eseguiGiocata(g, carta.id, tp);
                }, 520);
            }
            return;
        }

        if (stato.fase === 'FINE_MANO') {
            mostraFineMano();
        }
    }

    function eseguiAzioneAsta(g, azione) {
        Core.applicaAzioneAsta(stato, g, azione);
        riproduciAudio('sounds/scala40/cardplace1.mp3');
        salvaStato();
        proseguiFlusso();
    }

    function eseguiChiamata(seme, number) {
        Core.applicaChiamata(stato, seme, number);
        const tema = getTema();
        const msgSocio = (stato.socio === 0)
            ? ' — SEI TU IL SOCIO!'
            : '';
        setMessaggio(
            nomiGiocatori[stato.chiamante].nome + ' chiama ' +
            Core.nomeCarta(stato.cartaChiamata, tema) + ' a ' + stato.offerta + msgSocio,
            stato.socio === 0 ? 'msg-giallo' : ''
        );
        riproduciAudio('sounds/scala40/cardslide1.mp3');
        salvaStato();
        renderTutto();
        timerAI = setTimeout(proseguiFlusso, 1200);
    }

    function giocaCartaUmano(cardId) {
        if (stato.fase !== 'GIOCO' || presaInAttesa || stato.turno !== 0) return;
        const tp = stato.tavolo.slice();
        eseguiGiocata(0, cardId, tp);
    }

    function eseguiGiocata(g, cardId, tavoloPrima) {
        const res = Core.giocaCarta(stato, g, cardId);
        AI.aggiornaBeliefs(beliefs, stato, g, res.carta, tavoloPrima, profiliGiocatori);
        riproduciAudio('sounds/scala40/cardplace1.mp3');

        if (res.appenaScoperto) {
            setMessaggio('Socio scoperto: ' + nomiGiocatori[g].nome + ' ha giocato la carta chiamata!', 'msg-giallo');
        }

        if (res.tavoloCompleto) {
            presaInAttesa = true;
            const wIdx = Core.idxVincente(stato.tavolo, stato.semeBriscola);
            const vinc = stato.tavolo[wIdx].g;
            const pts = Core.puntiTavolo(stato.tavolo);
            setMessaggio('Presa di ' + nomiGiocatori[vinc].nome + (pts > 0 ? ' (' + pts + ' punti)' : '') + ' — clicca per continuare');
            renderTutto();
            timerPresa = setTimeout(concludiPresaCorrente, 1800);
        } else {
            salvaStato();
            proseguiFlusso();
        }
    }

    function concludiPresaCorrente() {
        if (!presaInAttesa) return;
        cancellaTimer();
        presaInAttesa = false;
        Core.chiudiPresa(stato);
        salvaClassifica();
        salvaStato();
        renderTutto();
        proseguiFlusso();
    }

    function mostraFineMano() {
        const e = stato.esitoMano;
        const tema = getTema();
        const tuInSquadraChiamante = (stato.chiamante === 0 || stato.socio === 0);
        const tuHaiVinto = tuInSquadraChiamante ? e.vintaChiamante : !e.vintaChiamante;

        riproduciAudio(tuHaiVinto ? 'sounds/scala40/tada.mp3' : 'sounds/scala40/haiperso.mp3');

        document.getElementById('fine-titolo').textContent = tuHaiVinto ? 'MANO VINTA!' : 'MANO PERSA';
        document.getElementById('fine-sottotitolo').textContent =
            (e.vintaChiamante ? 'Il Chiamante raggiunge l\'offerta' : 'Il Chiamante NON raggiunge l\'offerta') +
            ' (' + e.puntiSquadraChiamante + ' / ' + e.offerta + ' pt)';

        let html = '<div><strong>Chiamante:</strong> ' + nomiGiocatori[stato.chiamante].nome +
            ' &nbsp;|&nbsp; <strong>Socio:</strong> ' + nomiGiocatori[stato.socio].nome +
            ' (' + Core.nomeCarta(stato.cartaChiamata, tema) + ')</div>';
        html += '<div><strong>Punti:</strong> Chiamante + Socio <strong>' + e.puntiSquadraChiamante +
            '</strong> — Contro <strong>' + e.puntiSquadraContro + '</strong></div>';
        html += '<div style="margin-top:8px; border-top:1px solid rgba(255,255,255,0.2); padding-top:6px;"><strong>Variazione classifica:</strong><br>';
        for (let g = 0; g < Core.NUM_GIOCATORI; g++) {
            const d = e.deltaClassifica[g];
            const col = d > 0 ? '#7dff9b' : '#ff8080';
            html += '<span style="display:inline-block; margin-right:10px;">' + nomiGiocatori[g].nome +
                ': <strong style="color:' + col + ';">' + (d > 0 ? '+' + d : d) + '</strong></span>';
        }
        html += '</div>';
        document.getElementById('fine-dettaglio').innerHTML = html;

        document.getElementById('schermo').style.display = 'block';
        document.getElementById('modale-fine-mano').style.display = 'flex';
        renderPannelliLaterali();
    }

    // === MODALI ===
    function chiudiModali() {
        document.getElementById('schermo').style.display = 'none';
        document.getElementById('modale-inizio').style.display = 'none';
        document.getElementById('modale-fine-mano').style.display = 'none';
    }

    function apriModaleInizio(haSalvataggio) {
        document.getElementById('btn-riprendi').style.display = haSalvataggio ? 'block' : 'none';
        document.getElementById('schermo').style.display = 'block';
        document.getElementById('modale-inizio').style.display = 'flex';
    }

    // === INIZIALIZZAZIONE ===
    function initBriscola5() {
        if (window.initAudioToggle) window.initAudioToggle('#btn-audio');
        if (typeof window.adjustLayout === 'function') window.adjustLayout();

        applicaTema();

        // Selezione mazzo nella modale
        ['napoletane', 'bresciane', 'francesi'].forEach(function (t) {
            const el = document.getElementById('btn-deck-' + t);
            if (el) el.addEventListener('click', function () {
                localStorage.setItem(DECK_KEY, t);
                applicaTema();
            });
        });

        document.getElementById('btn-inizia').addEventListener('click', function () {
            localStorage.removeItem(SAVE_KEY);
            sorteggiaAvversari();
            stato = Core.creaStatoPartita(caricaClassifica());
            avviaNuovaMano();
        });

        document.getElementById('btn-riprendi').addEventListener('click', function () {
            const saved = caricaStatoSalvato();
            if (!saved) return;
            stato = saved.stato;
            beliefs = saved.beliefs || AI.creaBeliefs();
            nomiGiocatori = saved.nomiGiocatori;
            chiudiModali();
            renderTutto();
            proseguiFlusso();
        });

        document.getElementById('btn-prossima-mano').addEventListener('click', function () {
            avviaNuovaMano();
        });

        document.getElementById('btn-nuova-partita').addEventListener('click', function (e) {
            e.stopPropagation();
            if (!stato) return;
            avviaNuovaMano();
        });

        document.getElementById('btn-mazzo').addEventListener('click', function (e) {
            e.stopPropagation();
            cambiaMazzoCiclo();
        });

        document.getElementById('btn-scoperte').addEventListener('click', function (e) {
            e.stopPropagation();
            maniScoperte = !maniScoperte;
            e.currentTarget.classList.toggle('attivo', maniScoperte);
            if (stato) renderTutto();
        });

        document.getElementById('btn-reset-classifica').addEventListener('click', function (e) {
            e.stopPropagation();
            if (!stato) return;
            stato.classifica = [0, 0, 0, 0, 0];
            salvaClassifica();
            renderPannelliLaterali();
        });

        // Click sul campo per avanzare subito a presa conclusa
        document.getElementById('campogioco').addEventListener('click', function () {
            if (presaInAttesa) concludiPresaCorrente();
        });

        // Controlli Asta
        document.getElementById('btn-asta-passo').addEventListener('click', function (e) {
            e.stopPropagation();
            if (stato && stato.fase === 'ASTA' && stato.asta.turnoAsta === 0) {
                eseguiAzioneAsta(0, { tipo: 'PASSO' });
            }
        });
        document.getElementById('btn-asta-min').addEventListener('click', function (e) {
            e.stopPropagation();
            if (stato && stato.fase === 'ASTA' && stato.asta.turnoAsta === 0) {
                eseguiAzioneAsta(0, { tipo: 'OFFERTA', valore: Core.offertaMinimaValida(stato.asta) });
            }
        });
        document.getElementById('btn-asta-p2').addEventListener('click', function (e) {
            e.stopPropagation();
            if (stato && stato.fase === 'ASTA' && stato.asta.turnoAsta === 0) {
                eseguiAzioneAsta(0, { tipo: 'OFFERTA', valore: Math.min(Core.OFFERTA_MAX, Core.offertaMinimaValida(stato.asta) + 1) });
            }
        });
        document.getElementById('btn-asta-p5').addEventListener('click', function (e) {
            e.stopPropagation();
            if (stato && stato.fase === 'ASTA' && stato.asta.turnoAsta === 0) {
                eseguiAzioneAsta(0, { tipo: 'OFFERTA', valore: Math.min(Core.OFFERTA_MAX, Core.offertaMinimaValida(stato.asta) + 4) });
            }
        });
        document.getElementById('btn-asta-meno').addEventListener('click', function (e) {
            e.stopPropagation();
            if (!stato || stato.fase !== 'ASTA') return;
            const minV = Core.offertaMinimaValida(stato.asta);
            offertaCustom = Math.max(minV, offertaCustom - 1);
            document.getElementById('asta-valore-custom').textContent = offertaCustom;
        });
        document.getElementById('btn-asta-piu').addEventListener('click', function (e) {
            e.stopPropagation();
            if (!stato || stato.fase !== 'ASTA') return;
            offertaCustom = Math.min(Core.OFFERTA_MAX, offertaCustom + 1);
            document.getElementById('asta-valore-custom').textContent = offertaCustom;
        });
        document.getElementById('btn-asta-conferma').addEventListener('click', function (e) {
            e.stopPropagation();
            if (stato && stato.fase === 'ASTA' && stato.asta.turnoAsta === 0) {
                eseguiAzioneAsta(0, { tipo: 'OFFERTA', valore: offertaCustom });
            }
        });

        // Conferma Chiamata
        document.getElementById('btn-conferma-chiamata').addEventListener('click', function (e) {
            e.stopPropagation();
            if (stato && stato.fase === 'CHIAMATA' && stato.chiamante === 0 && semeSceltoUI && numeroSceltoUI) {
                eseguiChiamata(semeSceltoUI, numeroSceltoUI);
            }
        });

        const saved = caricaStatoSalvato();
        apriModaleInizio(Boolean(saved));
    }

    document.addEventListener('DOMContentLoaded', function () {
        if (typeof window.waitForInterstitial === 'function') {
            window.waitForInterstitial(initBriscola5);
        } else {
            initBriscola5();
        }
    });
})();
