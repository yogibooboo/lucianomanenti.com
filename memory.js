// memory.js -- Memory (solitario a coppie con 18 illustrazioni SVG).
//
// Tre livelli classici:
//   - Facile:    4x3 = 12 tessere (6 coppie)
//   - Normale:   6x4 = 24 tessere (12 coppie)
//   - Difficile: 6x6 = 36 tessere (18 coppie)

(function () {
    'use strict';

    var LIVELLI = {
        facile:    { cols: 4, rows: 3, coppie: 6,  etichetta: '4\u00d73', nome: { it: 'Facile', en: 'Easy' } },
        normale:   { cols: 6, rows: 4, coppie: 12, etichetta: '6\u00d74', nome: { it: 'Normale', en: 'Normal' } },
        difficile: { cols: 6, rows: 6, coppie: 18, etichetta: '6\u00d76', nome: { it: 'Difficile', en: 'Hard' } }
    };

    var CHIAVE_PREF = 'memory_preferenze';
    var CHIAVE_RECORD = 'memory-records';
    var CHIAVE_RIPARTENZA = 'memory_ripartenza';

    // Emblema dorato sul dorso della tessera
    var SVG_DORSO =
        '<svg class="tessera-dorso-emblema" viewBox="0 0 64 64" aria-hidden="true">' +
            '<polygon points="32,6 58,32 32,58 6,32" fill="none" stroke="#ffd700" stroke-width="3"/>' +
            '<polygon points="32,16 48,32 32,48 16,32" fill="rgba(255,215,0,0.22)" stroke="#ffd700" stroke-width="2"/>' +
            '<circle cx="32" cy="32" r="5" fill="#ffd700"/>' +
        '</svg>';

    // Catalogo categorie caricato da memory-temi.js (8 set da 18 icone SVG)
    var TEMI = window.MEMORY_TEMI || [];

    function trovaTema(id) {
        for (var i = 0; i < TEMI.length; i++) {
            if (TEMI[i].id === id) return TEMI[i];
        }
        return TEMI[0] || null;
    }

    // ── Testi IT / EN ────────────────────────────────────────────────────
    var TESTI = {
        it: {
            istruzioni: 'Scopri due tessere alla volta per trovare tutte le coppie uguali',
            coppiaTrovata: 'Coppia trovata!',
            mancaUna: 'Ultima coppia!',
            vinto: 'Completato!',
            vintoTesto: function (coppie, mosse, tempo) {
                return 'Hai trovato tutte le ' + coppie + ' coppie in ' + mosse + ' mosse (' + tempo + ').';
            },
            nuovoRecordAssoluto: 'Nuovo record assoluto!',
            nuovoRecordSettimana: 'Nuovo record della settimana!',
            nuovoRecordOggi: 'Nuovo record di oggi!',
            resetChiedi: 'OK?',
            tesseraCoperta: 'Tessera coperta'
        },
        en: {
            istruzioni: 'Flip two tiles at a time to match all pairs',
            coppiaTrovata: 'Pair matched!',
            mancaUna: 'Last pair!',
            vinto: 'Completed!',
            vintoTesto: function (coppie, mosse, tempo) {
                return 'You matched all ' + coppie + ' pairs in ' + mosse + ' moves (' + tempo + ').';
            },
            nuovoRecordAssoluto: 'New all-time record!',
            nuovoRecordSettimana: 'New weekly record!',
            nuovoRecordOggi: 'New daily record!',
            resetChiedi: 'OK?',
            tesseraCoperta: 'Hidden tile'
        }
    };

    function lingua() {
        if (window.currentLang === 'en') return 'en';
        if (window.currentLang === 'it') return 'it';
        return (document.documentElement.lang === 'en') ? 'en' : 'it';
    }

    function t() {
        return TESTI[lingua()];
    }

    // ── Stato della partita ──────────────────────────────────────────────
    var livello = 'facile';
    var temaId = 'misto';
    var temaScelto = 'misto';
    var mazzo = [];          // array di { uid, icona, trovata, el }
    var prima = null;
    var seconda = null;
    var timerChiusura = null;
    var coppieTrovate = 0;
    var mosse = 0;
    var secondi = 0;
    var timerCrono = null;
    var finita = true;
    var records = {};        // { facile: { daily:{key,mosse,sec}, weekly:{key,mosse,sec}, all:{mosse,sec,date} }, ... }
    var confermaReset = null;

    // ── Utilità ──────────────────────────────────────────────────────────
    function formatTempo(s) {
        var m = Math.floor(s / 60);
        var r = s % 60;
        return m + ':' + (r < 10 ? '0' : '') + r;
    }

    function mescola(arr) {
        var a = arr.slice();
        for (var i = a.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var tmp = a[i];
            a[i] = a[j];
            a[j] = tmp;
        }
        return a;
    }

    function suona(id) {
        var el = document.getElementById(id);
        if (!el) return;
        try {
            el.currentTime = 0;
            el.play();
        } catch (e) { }
    }

    function scriviMessaggio(testo, evidenza) {
        var el = document.getElementById('messaggio');
        if (!el) return;
        el.textContent = testo || '';
        el.classList.toggle('evidenza', !!evidenza);
    }

    // ── Persistenza preferenze e record ──────────────────────────────────
    function caricaPreferenze() {
        try {
            var raw = localStorage.getItem(CHIAVE_PREF);
            if (!raw) return;
            var obj = JSON.parse(raw);
            if (obj && obj.livello && LIVELLI[obj.livello]) {
                livello = obj.livello;
            }
            if (obj && obj.tema && trovaTema(obj.tema)) {
                temaId = obj.tema;
                temaScelto = obj.tema;
            }
        } catch (e) { }
    }

    function salvaPreferenze() {
        try {
            localStorage.setItem(CHIAVE_PREF, JSON.stringify({ livello: livello, tema: temaId }));
        } catch (e) { }
    }

    function disegnaTemi() {
        var box = document.getElementById('scelte-tema');
        if (!box) return;
        box.innerHTML = '';
        var lang = lingua();
        for (var i = 0; i < TEMI.length; i++) {
            var item = TEMI[i];
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'tema-card' + (item.id === temaScelto ? ' attivo' : '');
            btn.setAttribute('data-tema', item.id);
            btn.innerHTML =
                '<span class="tema-anteprima">' + item.anteprima + '</span>' +
                '<span class="tema-nome">' + item.nome[lang] + '</span>';
            (function (id) {
                btn.addEventListener('click', function () {
                    temaScelto = id;
                    disegnaTemi();
                });
            })(item.id);
            box.appendChild(btn);
        }
    }

    // ── Record (giornaliero / settimanale / assoluto, per livello) ───────
    function chiaveGiorno(d) {
        var m = d.getMonth() + 1;
        var g = d.getDate();
        return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (g < 10 ? '0' : '') + g;
    }

    function chiaveOggi() {
        return chiaveGiorno(new Date());
    }

    function chiaveSettimana() {
        var d = new Date();
        d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
        return chiaveGiorno(d);
    }

    function isRecordMigliore(m, s, voce) {
        if (!voce || typeof voce.mosse !== 'number' || typeof voce.sec !== 'number') return true;
        if (m < voce.mosse) return true;
        if (m === voce.mosse && s < voce.sec) return true;
        return false;
    }

    function formatRecord(voce) {
        if (!voce || typeof voce.mosse !== 'number' || typeof voce.sec !== 'number') return '--';
        return voce.mosse + ' \u00b7 ' + formatTempo(voce.sec);
    }

    function caricaRecord() {
        try {
            var raw = localStorage.getItem(CHIAVE_RECORD);
            if (raw) records = JSON.parse(raw) || {};
        } catch (e) {
            records = {};
        }
    }

    function salvaRecord() {
        try {
            localStorage.setItem(CHIAVE_RECORD, JSON.stringify(records));
        } catch (e) { }
    }

    function aggiornaRecord() {
        var r = records[livello] || (records[livello] = {});
        var oggi = chiaveOggi();
        var settimana = chiaveSettimana();
        var esito = { daily: false, weekly: false, all: false };

        if (!r.daily || r.daily.key !== oggi || isRecordMigliore(mosse, secondi, r.daily)) {
            r.daily = { key: oggi, mosse: mosse, sec: secondi };
            esito.daily = true;
        }
        if (!r.weekly || r.weekly.key !== settimana || isRecordMigliore(mosse, secondi, r.weekly)) {
            r.weekly = { key: settimana, mosse: mosse, sec: secondi };
            esito.weekly = true;
        }
        if (!r.all || isRecordMigliore(mosse, secondi, r.all)) {
            r.all = { mosse: mosse, sec: secondi, date: oggi };
            esito.all = true;
        }

        salvaRecord();
        renderRecord();
        return esito;
    }

    function renderRecord() {
        var r = records[livello] || {};
        var oggi = chiaveOggi();
        var settimana = chiaveSettimana();

        var elLiv = document.getElementById('record-livello');
        var elOggi = document.getElementById('record-oggi');
        var elSett = document.getElementById('record-settimana');
        var elAss = document.getElementById('record-assoluto');

        if (elLiv) elLiv.textContent = LIVELLI[livello].nome[lingua()];
        if (elOggi) elOggi.textContent = (r.daily && r.daily.key === oggi) ? formatRecord(r.daily) : '--';
        if (elSett) elSett.textContent = (r.weekly && r.weekly.key === settimana) ? formatRecord(r.weekly) : '--';
        if (elAss) elAss.textContent = r.all ? formatRecord(r.all) : '--';
    }

    // Azzeramento a due passi: primo clic chiede conferma ("OK?") per 3 secondi,
    // secondo clic cancella il singolo record del livello corrente.
    function ripristinaBottoniReset() {
        confermaReset = null;
        var btns = document.querySelectorAll('.btn-reset-record');
        for (var i = 0; i < btns.length; i++) {
            btns[i].innerHTML = '&#10226;';
            btns[i].classList.remove('conferma');
        }
    }

    function azzeraRecordSingolo(e) {
        var btn = e.currentTarget;
        var tipo = btn.getAttribute('data-tipo');
        if (!tipo) return;

        if (confermaReset !== tipo) {
            if (confermaReset) ripristinaBottoniReset();
            confermaReset = tipo;
            btn.textContent = t().resetChiedi;
            btn.classList.add('conferma');
            setTimeout(function () {
                if (confermaReset === tipo) ripristinaBottoniReset();
            }, 3000);
            return;
        }

        var r = records[livello];
        if (r && r[tipo]) {
            delete r[tipo];
            salvaRecord();
        }
        ripristinaBottoniReset();
        renderRecord();
    }

    function impostaRadio(nome, val) {
        var radios = document.querySelectorAll('input[name="' + nome + '"]');
        for (var i = 0; i < radios.length; i++) {
            radios[i].checked = (radios[i].value === val);
        }
    }

    function valoreScelto(nome, def) {
        var sel = document.querySelector('input[name="' + nome + '"]:checked');
        return sel ? sel.value : def;
    }

    // ── Modali ───────────────────────────────────────────────────────────
    function apri(id) {
        var s = document.getElementById('schermo');
        var m = document.getElementById(id);
        if (s) s.style.display = 'block';
        if (m) m.style.display = 'block';
    }

    function chiudi(id) {
        var s = document.getElementById('schermo');
        var m = document.getElementById(id);
        if (m) m.style.display = 'none';
        // Nasconde lo schermo solo se nessuna altra modale è aperta
        var aperte = document.querySelectorAll('.modal');
        var qualcuna = false;
        for (var i = 0; i < aperte.length; i++) {
            if (aperte[i].style.display === 'block') {
                qualcuna = true;
                break;
            }
        }
        if (s && !qualcuna) s.style.display = 'none';
    }

    // ── Cronometro ───────────────────────────────────────────────────────
    function avviaTimer() {
        if (timerCrono) return;
        timerCrono = setInterval(function () {
            secondi++;
            var el = document.getElementById('valore-tempo');
            if (el) el.textContent = formatTempo(secondi);
        }, 1000);
    }

    function fermaTimer() {
        if (timerCrono) {
            clearInterval(timerCrono);
            timerCrono = null;
        }
    }

    function annullaChiusuraPendente() {
        if (timerChiusura) {
            clearTimeout(timerChiusura);
            timerChiusura = null;
        }
        if (prima && !prima.trovata) {
            prima.el.classList.remove('scoperta', 'errore');
            prima.el.setAttribute('aria-label', t().tesseraCoperta);
        }
        if (seconda && !seconda.trovata) {
            seconda.el.classList.remove('scoperta', 'errore');
            seconda.el.setAttribute('aria-label', t().tesseraCoperta);
        }
        prima = null;
        seconda = null;
    }

    // ── Aggiornamento pannello statistiche ───────────────────────────────
    function scriviPannelli() {
        var cfg = LIVELLI[livello];
        var elLiv = document.getElementById('valore-livello');
        var elCop = document.getElementById('valore-coppie');
        var elMos = document.getElementById('valore-mosse');
        var elTem = document.getElementById('valore-tempo');

        if (elLiv) elLiv.textContent = cfg.etichetta;
        if (elCop) elCop.textContent = coppieTrovate + ' / ' + cfg.coppie;
        if (elMos) elMos.textContent = String(mosse);
        if (elTem) elTem.textContent = formatTempo(secondi);

        renderRecord();
    }

    // ── Costruzione tavola e avvio partita ───────────────────────────────
    function nuovaPartita() {
        fermaTimer();
        annullaChiusuraPendente();

        var cfg = LIVELLI[livello];
        var tema = trovaTema(temaId);
        var scelte = mescola(tema ? tema.icone : []).slice(0, cfg.coppie);
        var coppie = [];
        for (var i = 0; i < scelte.length; i++) {
            coppie.push(scelte[i], scelte[i]);
        }
        var ordinate = mescola(coppie);

        mazzo = [];
        prima = null;
        seconda = null;
        coppieTrovate = 0;
        mosse = 0;
        secondi = 0;
        finita = false;

        var griglia = document.getElementById('griglia-memory');
        if (griglia) {
            griglia.className = 'livello-' + livello;
            griglia.innerHTML = '';

            for (var k = 0; k < ordinate.length; k++) {
                var icona = ordinate[k];
                var btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'tessera';
                btn.setAttribute('aria-label', t().tesseraCoperta);
                btn.innerHTML =
                    '<div class="tessera-interno">' +
                        '<div class="tessera-faccia tessera-dorso">' + SVG_DORSO + '</div>' +
                        '<div class="tessera-faccia tessera-fronte">' + icona.svg + '</div>' +
                    '</div>';

                var carta = {
                    uid: k,
                    icona: icona,
                    trovata: false,
                    el: btn
                };
                mazzo.push(carta);

                (function (c) {
                    btn.addEventListener('click', function () {
                        clicTessera(c);
                    });
                })(carta);

                griglia.appendChild(btn);
            }
        }

        scriviPannelli();
        scriviMessaggio(t().istruzioni, false);

        if (window.sitoPartita && typeof window.sitoPartita.inizio === 'function') {
            window.sitoPartita.inizio(livello);
        }
    }

    // ── Logica di gioco ──────────────────────────────────────────────────
    function clicTessera(carta) {
        if (finita || carta.trovata) return;

        // Se ci sono due tessere diverse in attesa di richiudersi, richiudile subito
        // così il giocatore veloce non deve aspettare
        if (timerChiusura) {
            if (carta === prima || carta === seconda) return;
            annullaChiusuraPendente();
        }

        if (carta === prima) return;

        // Il cronometro parte al primo clic
        if (!timerCrono && mosse === 0 && !prima) {
            avviaTimer();
        }

        carta.el.classList.add('scoperta');
        carta.el.setAttribute('aria-label', carta.icona.nome[lingua()]);
        suona('snd-gira');

        if (!prima) {
            prima = carta;
            return;
        }

        seconda = carta;
        mosse++;
        scriviPannelli();

        if (prima.icona.id === seconda.icona.id) {
            // Coppia trovata!
            var c1 = prima;
            var c2 = seconda;
            c1.trovata = true;
            c2.trovata = true;
            c1.el.classList.add('trovata', 'appena-trovata');
            c2.el.classList.add('trovata', 'appena-trovata');
            prima = null;
            seconda = null;
            coppieTrovate++;
            scriviPannelli();

            var cfg = LIVELLI[livello];
            if (coppieTrovate >= cfg.coppie) {
                vittoria();
            } else {
                suona('snd-coppia');
                var rimanenti = cfg.coppie - coppieTrovate;
                scriviMessaggio(rimanenti === 1 ? t().mancaUna : t().coppiaTrovata, true);
            }
        } else {
            // Coppia diversa: mostra brevemente poi richiude
            var s1 = prima;
            var s2 = seconda;
            s1.el.classList.add('errore');
            s2.el.classList.add('errore');
            scriviMessaggio(t().istruzioni, false);

            timerChiusura = setTimeout(function () {
                timerChiusura = null;
                s1.el.classList.remove('scoperta', 'errore');
                s2.el.classList.remove('scoperta', 'errore');
                s1.el.setAttribute('aria-label', t().tesseraCoperta);
                s2.el.setAttribute('aria-label', t().tesseraCoperta);
                prima = null;
                seconda = null;
            }, 780);
        }
    }

    function vittoria() {
        finita = true;
        fermaTimer();
        suona('snd-vinta');

        var cfg = LIVELLI[livello];
        var rec = aggiornaRecord();
        scriviPannelli();
        scriviMessaggio(t().vinto, true);

        if (window.sitoPartita && typeof window.sitoPartita.fine === 'function') {
            window.sitoPartita.fine('won', {
                dettagli: 'livello=' + livello + ';tema=' + temaId + ';mosse=' + mosse + ';tempo=' + secondi
            });
        }

        var elTitolo = document.getElementById('fine-titolo');
        var elTesto = document.getElementById('fine-testo');
        var elRecord = document.getElementById('fine-record');

        if (elTitolo) elTitolo.textContent = t().vinto;
        if (elTesto) elTesto.textContent = t().vintoTesto(cfg.coppie, mosse, formatTempo(secondi));
        if (elRecord) {
            if (rec.all) {
                elRecord.textContent = t().nuovoRecordAssoluto;
            } else if (rec.weekly) {
                elRecord.textContent = t().nuovoRecordSettimana;
            } else if (rec.daily) {
                elRecord.textContent = t().nuovoRecordOggi;
            } else {
                elRecord.textContent = '';
            }
        }

        setTimeout(function () {
            if (typeof window.setupAmazonFinishBanner === 'function') {
                window.setupAmazonFinishBanner('modal-fine', {
                    modalStyle: { overflow: 'visible' },
                    targetTop: 390,
                    applyModalTop: false,
                    bannerWidth: 700,
                    bannerHeight: 250,
                    bannerTopOffset: 265,
                    leftOffset: -150
                });
            }
            apri('modal-fine');
        }, 420);
    }

    // ── Ripartenza con ricarica per interstitial (sezione 11.3) ──────────
    function altraPartita() {
        try {
            sessionStorage.setItem(CHIAVE_RIPARTENZA, JSON.stringify({
                livello: livello,
                tema: temaId
            }));
        } catch (e) { }
        if (typeof window.reloadWithInterstitial === 'function') {
            window.reloadWithInterstitial();
        } else {
            location.reload();
        }
    }

    function leggiRipartenza() {
        try {
            var raw = sessionStorage.getItem(CHIAVE_RIPARTENZA);
            if (!raw) return null;
            sessionStorage.removeItem(CHIAVE_RIPARTENZA);
            return JSON.parse(raw);
        } catch (e) {
            return null;
        }
    }

    // ── Collegamento controlli ───────────────────────────────────────────
    function collega() {
        function apriNuovaConInterstitial() {
            var mostra = function () {
                impostaRadio('livello', livello);
                temaScelto = temaId;
                disegnaTemi();
                apri('modal-nuova');
            };
            if (typeof window.waitForInterstitial === 'function') {
                window.waitForInterstitial(mostra);
            } else {
                mostra();
            }
        }

        var btnNuova = document.getElementById('btn-nuova');
        if (btnNuova) btnNuova.addEventListener('click', function () {
            if (!finita && (mosse > 0 || prima)) {
                if (typeof window.setupAmazonFinishBanner === 'function') {
                    window.setupAmazonFinishBanner('modal-conferma', {
                        modalStyle: { overflow: 'visible' },
                        targetTop: 390,
                        applyModalTop: false,
                        bannerWidth: 700,
                        bannerHeight: 250,
                        bannerTopOffset: 265,
                        leftOffset: -150
                    });
                }
                apri('modal-conferma');
                return;
            }
            apriNuovaConInterstitial();
        });

        var btnSi = document.getElementById('btn-conferma-si');
        if (btnSi) btnSi.addEventListener('click', function () {
            chiudi('modal-conferma');
            fermaTimer();
            annullaChiusuraPendente();
            if (!finita && window.sitoPartita && typeof window.sitoPartita.fine === 'function') {
                window.sitoPartita.fine('abandoned', {
                    dettagli: 'livello=' + livello + ';mosse=' + mosse + ';tempo=' + secondi
                });
            }
            finita = true;
            apriNuovaConInterstitial();
        });

        var btnNo = document.getElementById('btn-conferma-no');
        if (btnNo) btnNo.addEventListener('click', function () {
            chiudi('modal-conferma');
        });

        var btnInizia = document.getElementById('btn-inizia');
        if (btnInizia) btnInizia.addEventListener('click', function () {
            livello = valoreScelto('livello', 'facile');
            temaId = trovaTema(temaScelto) ? temaScelto : 'misto';
            salvaPreferenze();
            chiudi('modal-nuova');
            nuovaPartita();
        });

        var btnRigioca = document.getElementById('btn-rigioca');
        if (btnRigioca) btnRigioca.addEventListener('click', altraPartita);

        var btnCambia = document.getElementById('btn-cambia');
        if (btnCambia) btnCambia.addEventListener('click', function () {
            chiudi('modal-fine');
            apriNuovaConInterstitial();
        });

        var btnsReset = document.querySelectorAll('.btn-reset-record');
        for (var i = 0; i < btnsReset.length; i++) {
            btnsReset[i].addEventListener('click', azzeraRecordSingolo);
        }

        document.addEventListener('keydown', function (e) {
            if (e.altKey) return;
            var modConf = document.getElementById('modal-conferma');
            if (e.key === 'Escape' && modConf && modConf.style.display === 'block') {
                chiudi('modal-conferma');
            }
        });
    }

    // ── Avvio ────────────────────────────────────────────────────────────
    function init() {
        caricaPreferenze();
        caricaRecord();
        collega();

        var torna = leggiRipartenza();
        if (torna && torna.livello && LIVELLI[torna.livello]) {
            livello = torna.livello;
            if (torna.tema && trovaTema(torna.tema)) {
                temaId = torna.tema;
                temaScelto = torna.tema;
            }
            impostaRadio('livello', livello);
            nuovaPartita();
            return;
        }

        impostaRadio('livello', livello);
        temaScelto = temaId;
        disegnaTemi();
        scriviPannelli();
        scriviMessaggio('');
        apri('modal-nuova');
    }

    function avvia() {
        if (typeof window.waitForInterstitial === 'function') {
            window.waitForInterstitial(init);
        } else {
            init();
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', avvia);
    } else {
        avvia();
    }

})();
