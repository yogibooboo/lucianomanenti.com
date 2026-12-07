// ============================================================================
// BURRACO - Gioco di carte italiano
// FILE: burraco-ui.js
// Rendering, animazioni, eventi, modali, diagnostica
// Richiede: burraco-core.js, burraco-game.js
// ============================================================================

// ============================================================================
// coeffScoreOpz, calcolaScoreOpz, calcolaScartoPer, _calcolaVarianti*, scegliBestOpzioneAI
// → spostati in burraco-core.js (motore decisionale AI)
// ============================================================================

// ============================================================================
// I18N - Internazionalizzazione (Logica UI)
// ============================================================================

window.setLanguage = function(lang) {
    console.log('setLanguage called with:', lang);
    window.currentLang = lang;
    localStorage.setItem('userLanguage', lang);
    window.updateUILabels();
    
    // I selettori di lingua sono link alla pagina gemella: quale dei due e'
    // acceso lo dice la classe active nella pagina, lo stile sta in burraco.css.

    // Rendi nuovamente (per aggiornare scritte dinamiche come "Carte: X")
    // Solo se il gioco è già inizializzato
    if (typeof render === 'function' && game && game.fase && game.fase !== 'attesa') {
        render();
    }
}

// I titoli dei due riquadri delle combinazioni. Cambiano con la lingua (da
// updateUILabels) e con la modalita' (da iniziaPartita): in 1v1 dicono "Tu" e
// "Avversario", vedi window.tSquadra.
window.aggiornaEtichetteSquadre = function () {
    var n = document.getElementById('label-noi');
    var l = document.getElementById('label-loro');
    if (n) n.textContent = window.tSquadra(0);
    if (l) l.textContent = window.tSquadra(1);
};

window.updateUILabels = function() {
    console.log('updateUILabels called, currentLang:', window.currentLang);
    const labels = [
        'label-scarti', 'label-giocatore',
        'modal-nuova-titolo', 'label-modalita', 'label-compagno-desc',
        'label-tipo-partita', 'label-mano-singola', 'label-partita-punti',
        'label-limite-custom', 'label-limite-pers', 'btn-inizia',
        'modal-vittoria-titolo', 'label-complimenti', 'label-punteggio-finale-v',
        'label-punteggio-finale-p', 'modal-sconfitta-titolo', 'label-peccato',
        'btn-nuova-v', 'btn-nuova-s', 'label-privacy', 'label-gestisci-cookie',
        'label-1v1', 'label-2v2',
        'modal-conferma-nuova-titolo', 'label-conferma-abbandono',
        'btn-conferma-no', 'btn-conferma-si'
    ];
    
    labels.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            let key = id;
            if (id === 'label-punteggio-finale-v' || id === 'label-punteggio-finale-p') key = 'label-punteggio-finale';
            if (id === 'btn-nuova-v' || id === 'btn-nuova-s') key = 'btn-nuova-partita';
            
            // Per note con HTML (br), usa innerHTML
            if (id === 'label-scarti-nota') {
                el.innerHTML = window.t('msg-scarti-nota');
            } else {
                el.textContent = window.t(key);
            }
        }
    });

    // Aggiungi label-scarti-nota alla lista delle etichette (se non c'è già)
    const extraLabels = ['label-scarti-nota'];
    extraLabels.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = window.t('msg-scarti-nota');
    });
    
    const btnIstr = document.getElementById('btn-istruzioni');
    if (btnIstr) btnIstr.textContent = window.t('btn-istruzioni');
    
    const btnNuova = document.getElementById('btn-nuova');
    if (btnNuova) btnNuova.textContent = window.t('btn-nuova');
    
    const btnScoperte = document.getElementById('btn-scoperte');
    if (btnScoperte) btnScoperte.textContent = window.t('btn-scoperte');

    window.aggiornaEtichetteSquadre();

    const pozzettoNoi = document.getElementById('label-pozzetto-noi');
    if (pozzettoNoi) {
        const val = pozzettoNoi.textContent.split(': ')[1] || '-100';
        pozzettoNoi.textContent = window.t('label-pozzetto') + ': ' + val;
    }
    const pozzettoLoro = document.getElementById('label-pozzetto-loro');
    if (pozzettoLoro) {
        const val = pozzettoLoro.textContent.split(': ')[1] || '-100';
        pozzettoLoro.textContent = window.t('label-pozzetto') + ': ' + val;
    }
}

// Check language on load
window.addEventListener('load', () => {
    // solo layout/analytics, lingua e init già gestiti su DOMContentLoaded
});

// ============================================================================
// AUTOMA LOG
// ============================================================================

window._logFileHandle = null; // File System Access API handle, persiste nella sessione
window._logFileOffset = -1;   // byte offset corrente; -1 = non inizializzato

window._salvaRigaLog = async function (descrizione) {
    var s   = window._automaStats || {};
    var cfg = game.automaConfig   || {};
    var bn  = s.burracosNoi  || { puliti: 0, semipuliti: 0, sporchi: 0 };
    var bl  = s.burracosLoro || { puliti: 0, semipuliti: 0, sporchi: 0 };
    var now = new Date();
    var pad = function(n){ return String(n).padStart(2,'0'); };
    var ts  = now.getFullYear() + '-' + pad(now.getMonth()+1) + '-' + pad(now.getDate()) +
              ' ' + pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());
    var avgNoi  = s.partite ? Math.round((s.puntiTotNoi  || 0) / s.partite) : 0;
    var avgLoro = s.partite ? Math.round((s.puntiTotLoro || 0) / s.partite) : 0;

    var COLS = ['Timestamp','Descrizione','Partite','Engine Noi','Engine Loro',
        'V Noi','V Loro','Pareggi','Avg Noi','Avg Loro',
        'Burr.P Noi','Burr.S Noi','Burr.X Noi',
        'Burr.P Loro','Burr.S Loro','Burr.X Loro',
        'Pozz Noi','Pozz Loro','Chius Noi','Chius Loro','Mazzo Es.'];
    var vals = [ts, descrizione || '',
        s.partite || 0, cfg.engineNoi || 'A', cfg.engineLoro || 'A',
        s.vittorieNoi || 0, s.vittorieLoro || 0, s.pareggi || 0,
        avgNoi, avgLoro,
        bn.puliti, bn.semipuliti, bn.sporchi,
        bl.puliti, bl.semipuliti, bl.sporchi,
        s.pozzettiNoi || 0, s.pozzettiLoro || 0,
        s.chiusureNoi || 0, s.chiusureLoro || 0,
        s.mazzoEsaurito || 0];

    var csvQ = function(v) { var s = String(v); return (s.indexOf(',') >= 0 || s.indexOf('"') >= 0) ? '"' + s.replace(/"/g,'""') + '"' : s; };
    var toCsv = function(arr) { return arr.map(csvQ).join(','); };

    // File System Access API
    if (typeof window.showSaveFilePicker === 'function') {
        try {
            if (!window._logFileHandle) {
                window._logFileHandle = await window.showSaveFilePicker({
                    suggestedName: 'automa_log.csv',
                    types: [{ description: 'CSV', accept: { 'text/csv': ['.csv'] } }]
                });
            }
            // Leggiamo getFile() solo la prima volta per conoscere la dimensione iniziale
            if (window._logFileOffset < 0) {
                var file0 = await window._logFileHandle.getFile();
                window._logFileOffset = file0.size;
            }
            var needHeader = window._logFileOffset === 0;
            var newLine    = (needHeader ? toCsv(COLS) + '\n' : '') + toCsv(vals) + '\n';
            var encoded    = new TextEncoder().encode(newLine);
            var writable   = await window._logFileHandle.createWritable({ keepExistingData: true });
            await writable.seek(window._logFileOffset);
            await writable.write(encoded);
            await writable.close();
            window._logFileOffset += encoded.byteLength;
            return true;
        } catch(e) {
            if (e.name !== 'AbortError') console.error('[Log]', e);
            return false;
        }
    }

    // Fallback: download CSV (browser senza File System Access API)
    var lines = (window._logFallbackLines || []);
    if (lines.length === 0) lines.push(toCsv(COLS));
    lines.push(toCsv(vals));
    window._logFallbackLines = lines;
    var blob = new Blob([lines.join('\n') + '\n'], { type: 'text/csv' });
    var url  = URL.createObjectURL(blob);
    var a    = document.createElement('a');
    a.href = url;
    a.download = 'automa_log_' + now.toISOString().slice(0,10) + '.csv';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return true;
};

// ============================================================================
// AUTOMA SCAN
// ============================================================================

window._scanState = { running: false, total: 0, done: 0, currentParam: '', currentValue: 0 };

window._fermaScan = function () {
    window._scanState.running = false;
    if (game && game._scanCallback) game._scanCallback = null;
    // Ripristina i coefficienti originali
    if (window._scanState.origCoeffs && window.coeffScoreOpzB) {
        Object.assign(window.coeffScoreOpzB, window._scanState.origCoeffs);
    }
};

window._avviaScan = async function (cfg) {
    if (!window.coeffScoreOpzB) { alert('coeffScoreOpzB non disponibile.'); return; }
    if (!cfg.useSeedDb) { alert('Lo scan richiede il database mazzi deterministico attivo.'); return; }

    // Acquisisci il file handle ora (siamo nel click, quindi user gesture valido)
    if (typeof window.showSaveFilePicker === 'function' && !window._logFileHandle) {
        try {
            window._logFileHandle = await window.showSaveFilePicker({
                suggestedName: 'automa_log.csv',
                types: [{ description: 'CSV', accept: { 'text/csv': ['.csv'] } }]
            });
        } catch (e) {
            if (e.name !== 'AbortError') console.error('[Scan] File picker:', e);
            return;
        }
    }

    // Snapshot dei coefficienti originali
    var orig = JSON.parse(JSON.stringify(window.coeffScoreOpzB));

    // Costruisce la coda di test
    var queue = [];
    Object.keys(orig).forEach(function (key) {
        var val = orig[key];
        var testValues = [];
        if (key === 'valCarte') {
            for (var v = 0; v <= 1.0001; v = Math.round((v + 0.1) * 1000) / 1000)
                testValues.push(Math.round(v * 10) / 10);
        } else if (val === 0) {
            return; // skip
        } else {
            var step = val / 5;
            for (var v = 0; v <= val * 2 + step * 0.001; v = Math.round((v + step) * 10000) / 10000)
                testValues.push(Math.round(v * 10000) / 10000);
        }
        testValues.forEach(function (tv) {
            queue.push({ key: key, value: tv, origValue: val });
        });
    });

    window._scanState = {
        running: true, total: queue.length, done: 0,
        currentParam: '', currentValue: 0,
        queue: queue, cfg: cfg, origCoeffs: orig
    };

    console.log('[Scan] Avviato: ' + queue.length + ' simulazioni.');
    _runNextScan();
};

function _runNextScan() {
    var st = window._scanState;
    if (!st.running || !st.queue || st.queue.length === 0) {
        // Scan terminato
        st.running = false;
        if (st.origCoeffs && window.coeffScoreOpzB)
            Object.assign(window.coeffScoreOpzB, st.origCoeffs);
        console.log('[Scan] Completato!');
        if (typeof window._aggiornaTurnoFast === 'function') window._aggiornaTurnoFast();
        return;
    }

    var item = st.queue.shift();
    st.done++;
    st.currentParam = item.key;
    st.currentValue = item.value;

    // Ripristina tutti i coefficienti originali, poi imposta il valore di test
    Object.assign(window.coeffScoreOpzB, st.origCoeffs);
    window.coeffScoreOpzB[item.key] = item.value;

    // Callback chiamata da fermaAutoma al termine della simulazione
    game._scanCallback = function () {
        var desc = item.key + '=' + item.value + ' (base=' + item.origValue + ')';
        window._salvaRigaLog(desc).then(function () {
            _runNextScan();
        });
    };

    // Avvia la simulazione
    if (typeof avviaAutoma === 'function') avviaAutoma(Object.assign({}, st.cfg));
}

// SETUP EVENTI
// ============================================================================

function setupEventi() {
    // Pulsanti
    $('#btn-istruzioni').addEventListener('click', () => {
        const rulesUrl = window.currentLang === 'en' ? 'regole-burraco-en.html' : 'regole-burraco.html';
        window.open(rulesUrl, '_blank');
    });
    $('#btn-nuova').addEventListener('click', richiediNuovaPartita);

    // Conferma abbandono: NO torna al gioco, SÌ apre la scelta della nuova partita.
    // Il gestore generico su .btn-modal chiude tutti i modali: qui serve invece
    // passare da conferma a modal-nuova, quindi il SÌ apre in coda al ciclo di
    // eventi, dopo che quel gestore ha già chiuso.
    $('#btn-conferma-no').addEventListener('click', chiudiModals);
    $('#btn-conferma-si').addEventListener('click', () => {
        // Analytics: la mano lasciata a meta'. Se c'era un torneo parte solo
        // l'abbandono del torneo: che si lasci anche la mano e' sottinteso.
        if (window.sitoPartita && !game.autoRun) {
            if (game.torneo && !game._torneoChiusoGA) {
                game._torneoChiusoGA = true;
                window.sitoPartita.torneo.fine('abandoned', _varianteGA());
            } else {
                window.sitoPartita.fine('abandoned');
            }
        }
        setTimeout(() => mostraModal('modal-nuova'), 0);
    });
    $('#btn-undo').addEventListener('click', undo);

    // Mostra/nasconde input limite custom nel modal nuova partita
    var selLimite = document.getElementById('sel-limite-torneo');
    var divCustom = document.getElementById('div-limite-custom');
    if (selLimite && divCustom) {
        selLimite.addEventListener('change', function () {
            divCustom.style.display = this.value === 'custom' ? '' : 'none';
        });
    }
    $('#btn-scoperte').addEventListener('click', toggleScoperte);
    $('#btn-ordina-numero').addEventListener('click', ordinaPerNumero);
    $('#btn-ordina-seme').addEventListener('click', ordinaPerSeme);
    window.initAudioToggle('#btn-audio');

    // Scorciatoie di Debug per Import/Export Stato (Seed) della Partita su disco fisico
    document.addEventListener('keydown', (e) => {
        // CTRL+ALT+I: Scarica lo snapshot INIZIALE (come erano le carte a inizio partita)
        if (e.ctrlKey && e.altKey && e.key.toLowerCase() === 'i') {
            e.preventDefault();
            if (window.burraco_seed_snapshot) {
                const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(window.burraco_seed_snapshot, null, 2));
                const nomeData = new Date().toISOString().replace(/T/, '_').replace(/:/g, '-').slice(0, 19);
                const dlAnchorElem = document.createElement('a');
                dlAnchorElem.setAttribute("href", dataStr);
                dlAnchorElem.setAttribute("download", "burraco_inizio_" + nomeData + ".json");
                dlAnchorElem.click();
                console.log("Salvataggio snapshot INIZIALE avviato.");
            } else {
                console.warn("Nessun snapshot iniziale disponibile. Inizia una partita prima.");
            }
        }

        // CTRL+ALT+A: Scarica lo snapshot ATTUALE (stato corrente del gioco)
        if (e.ctrlKey && e.altKey && e.key.toLowerCase() === 'a') {
            e.preventDefault();
            if (typeof creaSnapshot === 'function' && game.fase !== 'attesa') {
                const snapAttuale = creaSnapshot();
                const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(snapAttuale, null, 2));
                const nomeData = new Date().toISOString().replace(/T/, '_').replace(/:/g, '-').slice(0, 19);
                const dlAnchorElem = document.createElement('a');
                dlAnchorElem.setAttribute("href", dataStr);
                dlAnchorElem.setAttribute("download", "burraco_attuale_" + nomeData + ".json");
                dlAnchorElem.click();
                console.log("Salvataggio snapshot ATTUALE avviato (turno " + game.turno + ", fase " + game.fase + ").");
            } else {
                console.warn("Nessuna partita in corso da salvare.");
            }
        }

        // CTRL+ALT+B: Carica (Scegli) un file .json dal computer e ripristina quel seed!
        if (e.ctrlKey && e.altKey && e.key.toLowerCase() === 'b') {
            e.preventDefault();
            const inputElement = document.createElement("input");
            inputElement.type = "file";
            inputElement.accept = ".json";
            inputElement.addEventListener("change", (event) => {
                const file = event.target.files[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = (onloadEvent) => {
                    try {
                        const parsedJson = JSON.parse(onloadEvent.target.result);
                        ripristinaSnapshot(parsedJson);
                        render();
                        if (typeof aggiornaIndicatoreTurno === 'function') aggiornaIndicatoreTurno();
                        console.log("🛠️ Partita caricata e ripristinata dal file: " + file.name);
                    } catch (err) {
                        console.error("Errore nel parser o nel ripristino di quel Log / Seed Burraco:", err);
                        alert("File non valido o corrotto!");
                    }
                };
                reader.readAsText(file);
            });
            inputElement.click(); // apre la modale di Windows per selezionare il json
        }
    });

    // Modal
    $$('.btn-modal').forEach(btn => {
        btn.addEventListener('click', function () {
            chiudiModals();
        });
    });

    $('#btn-inizia').addEventListener('click', function () {
        // Salva modalita scelta e ricarica pagina per rinfrescare AdSense
        var modalita = '2v2';
        var radio = document.querySelector('input[name="modalita"]:checked');
        if (radio) modalita = radio.value;

        // Tipo partita: singola o torneo
        var tipoPartita = 'singola';
        var radioTipo = document.querySelector('input[name="tipo-partita"]:checked');
        if (radioTipo) tipoPartita = radioTipo.value;

        var limiteTorneo = null;
        var limiteSelVal = null;
        if (tipoPartita === 'torneo') {
            var sel = document.getElementById('sel-limite-torneo');
            limiteSelVal = sel.value;
            if (limiteSelVal === 'custom') {
                limiteTorneo = parseInt(document.getElementById('inp-limite-custom').value) || 1505;
            } else {
                limiteTorneo = parseInt(limiteSelVal);
            }
        }

        // Salva preferenze per la prossima apertura del modale
        try {
            localStorage.setItem('burraco_prefs', JSON.stringify({
                modalita: modalita,
                tipoPartita: tipoPartita,
                limiteSelVal: limiteSelVal,
                limiteCustom: tipoPartita === 'torneo' && limiteSelVal === 'custom'
                    ? parseInt(document.getElementById('inp-limite-custom').value) || 1505
                    : null
            }));
        } catch (e) { }

        try {
            localStorage.setItem('burraco_nuova', modalita);
            if (tipoPartita === 'torneo') {
                // Nuova partita: sempre torneo fresco da zero
                // id: serve solo a raggruppare le mani dello stesso torneo
                // nelle statistiche. Nessun legame col dispositivo: e' nuovo
                // a ogni torneo e muore con lui.
                localStorage.setItem('burraco_torneo', JSON.stringify({
                    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
                    limite: limiteTorneo, totNoi: 0, totLoro: 0, mano: 1
                }));
            } else {
                localStorage.removeItem('burraco_torneo');
            }
        } catch (e) { }
        _riavviaPerNuovaPartita();
    });

    $$('.btn-nuova-partita').forEach(btn => {
        btn.addEventListener('click', () => {
            chiudiModals();
            mostraModal('modal-nuova');
        });
    });

    // Automa: apre il modale di configurazione.
    // Strumento di sviluppo: visibile solo in dev mode (Ctrl+Alt+Q, vedi site.js).
    var _btnAutoma = document.getElementById('btn-avvia-automa');
    if (_btnAutoma) {
        // dev_mode letto qui: lo esponeva game-layout.js, site.js no.
        var _inProva = false;
        try { _inProva = localStorage.getItem('dev_mode') === '1'; } catch (e) { }
        if (_inProva) {
            _btnAutoma.addEventListener('click', function () {
                chiudiModals();
                _buildAutomaConfigModal();
                mostraModal('modal-automa-config');
            });
        } else {
            _btnAutoma.remove();
        }
    }
    var _automaBanner = document.getElementById('automa-banner');
    if (_automaBanner) {
        _automaBanner.addEventListener('click', function () {
            if (game.autoRun) {
                if (typeof fermaAutoma === 'function') fermaAutoma();
            } else {
                this.style.display = 'none';
                var _fc = document.getElementById('fast-counter');
                if (_fc) _fc.style.display = 'none';
                window._automaStats = null;
            }
        });
    }
    // Event delegation sul fast-counter: il listener è sul div genitore e sopravvive
    // ai continui innerHTML replacement del pulsante interno
    var _fcDiv = document.getElementById('fast-counter');
    if (_fcDiv) {
        _fcDiv.addEventListener('click', function (e) {
            var id = e.target && e.target.id;
            if (id === 'fast-counter-btn') {
                if (game.fastMode) {
                    if (window._scanState && window._scanState.running) {
                        window._fermaScan();
                    }
                    if (typeof fermaAutoma === 'function') fermaAutoma();
                } else {
                    _fcDiv.style.display = 'none';
                    window._automaStats = null;
                }
            } else if (id === 'fc-salva') {
                var salvaBtn = e.target;
                salvaBtn.disabled = true;
                salvaBtn.textContent = '…';
                var desc = (_fcDiv.querySelector('#fc-desc') || {}).value || '';
                window._salvaRigaLog(desc).then(function(ok) {
                    salvaBtn.textContent = ok ? 'SALVATO ✓' : 'ERRORE';
                    salvaBtn.style.color = ok ? '#aaa' : '#f88';
                });
            }
        });
    }

    // Mazzo
    $('#mazzo').addEventListener('click', pescaDaMazzo);

    // Click su area giocatore (spazio vuoto) = pesca da mazzo
    $('#area-giocatore').addEventListener('click', (e) => {
        // Solo se click su area vuota (non su una carta)
        if (!e.target.classList.contains('carta')) {
            pescaDaMazzo();
        }
    });

    // Scarti: scarta la carta selezionata (se una sola), altrimenti pesca dagli scarti
    $('#scarti-container').addEventListener('click', function () {
        if (game.carteSelezionate.length === 1 && game.fase === 'gioco' && game.haPescato) {
            scartaCarta(game.carteSelezionate[0]);
        } else {
            pescaDaScarti();
        }
    });

    // Aree combinazioni (entrambe funzionano per depositare, in caso di overflow)
    $('#combinazioni-noi').addEventListener('click', depositaCombinazione);
    $('#combinazioni-loro').addEventListener('click', depositaCombinazione);

    // DEBUG: click su pozzetto1 aggiunge carta a ogni giocatore
    $('#pozzetto1').addEventListener('click', testAggiungiCarta);

    // Eventi globali mouse/touch per trascinamento
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
    document.addEventListener('contextmenu', onRightClick);

    // Touch
    document.addEventListener('touchstart', onTouchStart, { passive: false });
    document.addEventListener('touchmove', onTouchMove, { passive: false });
    document.addEventListener('touchend', onTouchEnd);

    // DEBUG: Ctrl+Alt+T per mettere tutte le carte del mazzo nella mano del giocatore
    document.addEventListener('keydown', (event) => {
        if (event.ctrlKey && event.altKey && event.key.toLowerCase() === 't') {
            event.preventDefault();
            if (game.mazzo && game.mazzo.length > 0) {
                console.log('DEBUG: Spostamento tutte le carte del mazzo al giocatore');
                while (game.mazzo.length > 0) {
                    const carta = game.mazzo.pop();
                    carta.faceUp = true;
                    game.giocatori[0].carte.push(carta);
                }
                ordinaCarte(game.giocatori[0].carte);
                render();
                console.log('DEBUG: Carte nella mano del giocatore:', game.giocatori[0].carte.length);
            } else {
                console.log('DEBUG: Mazzo vuoto o partita non iniziata');
            }
        }
    });
}

// ============================================================================
// RENDERING
// ============================================================================

function render() {
    if (game.fastMode) {
        if (typeof window._aggiornaTurnoFast === 'function') window._aggiornaTurnoFast();
        return;
    }
    renderMazzo();
    renderScarti();
    renderPozzetti();
    renderGiocatori();
    renderCombinazioni();
    renderPunteggi();
    renderUndoButton();
    aggiornaDealerBadge();
}

function renderMazzo() {
    const mazzoEl = $('#mazzo');

    // Aggiorna contatore mazzo
    const mazzoInfo = $('#mazzo-info');
    if (mazzoInfo) {
        const countEl = mazzoInfo.querySelector('.mazzo-count');
        if (countEl) countEl.textContent = game.mazzo.length;
    }

    if (game.mazzo.length === 0) {
        mazzoEl.style.opacity = '0.3';
        mazzoEl.style.backgroundPosition = '-1136px 0';  // Retro rosso default
    } else {
        mazzoEl.style.opacity = '1';
        const cartaCima = game.mazzo[game.mazzo.length - 1];
        // Se scoperte attivo, mostra la carta in cima
        if (game.mostraTutteCarteScoperte) {
            const pos = getCartaSpritePosition(cartaCima, true);
            mazzoEl.style.backgroundPosition = `${pos.x}px ${pos.y}px`;
        } else {
            // Mostra il dorso corretto in base al mazzo della carta in cima
            const pos = getCartaSpritePosition(cartaCima, false);
            mazzoEl.style.backgroundPosition = `${pos.x}px ${pos.y}px`;
        }
    }
}

// Helper per calcolare posizione sprite
function getCartaSpritePosition(carta, faceUp) {
    const stepX = -71;
    const stepY = -96;

    if (!faceUp) {
        return { x: stepX * 16, y: stepY * carta.mazzo };
    }

    if (carta.numero >= 50) {
        // Jolly
        const jollyRow = carta.numero - 50;
        return { x: stepX * 13, y: stepY * jollyRow };
    }

    // Carte normali
    const col = carta.numero - 1;
    const row = VALORI_SEMI[carta.seme];
    return { x: stepX * col, y: stepY * row };
}

function renderScarti() {
    const container = $('#scarti-container');
    const nota = container.querySelector('#scarti-nota');
    const scartiInfo = container.querySelector('#scarti-info');
    container.innerHTML = '';

    // Aggiorna indicatore scarti
    if (scartiInfo) {
        const numScarti = game.scarti.length;
        const puntiScarti = game.scarti.reduce((sum, c) => sum + (c.punti || 0), 0);
        const numEl = scartiInfo.querySelector('.punti-numero');
        const valEl = scartiInfo.querySelector('.punti-valore');
        if (numEl) numEl.textContent = `${t('label-carte')}: ${numScarti}`;
        if (valEl) valEl.textContent = `${t('label-totale')}: ${puntiScarti}`;
        container.appendChild(scartiInfo);
    }

    // Mostra tutte le carte scartate
    const overlap = 30;
    const cardTop = Math.round((container.offsetHeight - 96) / 2);

    for (let i = 0; i < game.scarti.length; i++) {
        const carta = game.scarti[i];
        const el = creaElementoCarta(carta);
        el.classList.add('scarto');
        el.style.position = 'absolute';
        el.style.left = (5 + i * overlap) + 'px';
        el.style.top = cardTop + 'px';
        el.style.zIndex = i;
        container.appendChild(el);
    }
    if (nota) container.appendChild(nota);
}

function renderPozzetti() {
    const poz1 = $('#pozzetto1');
    const poz2 = $('#pozzetto2');

    if (game.pozzetti[0].length === 0) {
        poz1.classList.add('nascosto');
    } else {
        poz1.classList.remove('nascosto');
        const cartaCima = game.pozzetti[0][game.pozzetti[0].length - 1];
        // Se scoperte attivo, mostra la carta in cima
        if (game.mostraTutteCarteScoperte) {
            const pos = getCartaSpritePosition(cartaCima, true);
            poz1.style.backgroundPosition = `${pos.x}px ${pos.y}px`;
        } else {
            // Mostra il dorso corretto in base al mazzo della carta in cima
            const pos = getCartaSpritePosition(cartaCima, false);
            poz1.style.backgroundPosition = `${pos.x}px ${pos.y}px`;
        }
    }

    if (game.pozzetti[1].length === 0) {
        poz2.classList.add('nascosto');
    } else {
        poz2.classList.remove('nascosto');
        const cartaCima = game.pozzetti[1][game.pozzetti[1].length - 1];
        // Se scoperte attivo, mostra la carta in cima
        if (game.mostraTutteCarteScoperte) {
            const pos = getCartaSpritePosition(cartaCima, true);
            poz2.style.backgroundPosition = `${pos.x}px ${pos.y}px`;
        } else {
            // Mostra il dorso corretto in base al mazzo della carta in cima
            const pos = getCartaSpritePosition(cartaCima, false);
            poz2.style.backgroundPosition = `${pos.x}px ${pos.y}px`;
        }
    }
}

function renderGiocatori() {
    // Giocatore principale (bottom)
    renderManoGiocatore(game.giocatori[0], '#carte-giocatore');

    if (game.modalita === '2v2') {
        // Compagno (top)
        renderManoAvversario(game.giocatori[2], '#carte-compagno', '#ncarte-compagno');
        $('#nome-compagno').textContent = game.giocatori[2].nome;
        renderAvatar('#avatar-compagno', game.giocatori[2]);

        // Avversario sinistra
        renderManoAvversario(game.giocatori[1], '#carte-avv-sx', '#ncarte-avv-sx');
        $('#nome-avv-sx').textContent = game.giocatori[1].nome;
        renderAvatar('#avatar-avv-sx', game.giocatori[1]);

        // Avversario destra
        renderManoAvversario(game.giocatori[3], '#carte-avv-dx', '#ncarte-avv-dx');
        $('#nome-avv-dx').textContent = game.giocatori[3].nome;
        renderAvatar('#avatar-avv-dx', game.giocatori[3]);
    } else {
        // 1v1 - un solo avversario, e siede in ALTO. Riusa la sedia del
        // compagno (gli id restano quelli: e' solo il posto in alto, non un
        // compagno) perche' li' la mano e' orizzontale e collaudata. Le due
        // sedie laterali le nasconde il CSS sotto `body.modalita-1v1`.
        renderManoAvversario(game.giocatori[1], '#carte-compagno', '#ncarte-compagno');
        $('#nome-compagno').textContent = game.giocatori[1].nome;
        renderAvatar('#avatar-compagno', game.giocatori[1]);
    }
}

function renderAvatar(selector, giocatore) {
    const avatarEl = $(selector);
    if (avatarEl && giocatore && giocatore.personaggio) {
        avatarEl.src = `images/avatar/${giocatore.personaggio.nome}.jpg`;
        avatarEl.alt = giocatore.personaggio.nome;
    }
}

function renderManoGiocatore(giocatore, containerSel) {
    const container = $(containerSel);
    container.innerHTML = '';

    // Aggiorna indicatore carte (stesso stile di Scarti)
    const giocatoreInfo = $('#giocatore-info');
    if (giocatoreInfo) {
        const numCarte = giocatore.carte.length;
        const puntiMano = giocatore.carte.reduce((sum, c) => sum + (c.punti || 0), 0);
        const numEl = giocatoreInfo.querySelector('.punti-numero');
        const valEl = giocatoreInfo.querySelector('.punti-valore');
        if (numEl) numEl.textContent = `${t('label-carte')}: ${numCarte}`;
        if (valEl) valEl.textContent = `${t('label-totale')}: ${puntiMano}`;
    }

    const numCarte = giocatore.carte.length;
    // Larghezza visiva con scale(1.1): 71 * 1.1 ≈ 78px
    const cartaW = 78;
    // Overlap +50% rispetto al precedente 17px
    const overlapBase = 26;
    const maxWidth = 620;

    // Calcola overlap - usa overlapBase ma riduci se troppe carte
    const spazioNecessario = (numCarte - 1) * overlapBase + cartaW;
    let overlap;
    if (spazioNecessario <= maxWidth) {
        overlap = overlapBase;
    } else {
        // Riduci overlap per far stare tutte le carte
        overlap = (maxWidth - cartaW) / Math.max(1, numCarte - 1);
    }

    giocatore.carte.forEach((carta, i) => {
        const el = creaElementoCarta(carta);
        el.style.position = 'absolute';
        el.style.left = (i * overlap) + 'px';
        el.style.bottom = '0px';
        el.style.zIndex = i;

        if (carta.selezionata) {
            el.classList.add('selezionata');
        }

        container.appendChild(el);
        carta.elemento = el;
    });
}

function renderManoAvversario(giocatore, containerSel, contatoreSel) {
    const container = $(containerSel);
    const contatore = $(contatoreSel);

    container.innerHTML = '';

    if (contatore) {
        // Non mostrare i punti degli avversari/compagno (informazione nascosta)
        contatore.textContent = giocatore.carte.length;
    }

    // Mostra carte sovrapposte
    const numCarte = giocatore.carte.length;
    const isVertical = giocatore.posizione === 'left' || giocatore.posizione === 'right';
    const isRightPlayer = giocatore.posizione === 'right';
    const isTopPlayer = giocatore.posizione === 'top';
    const overlap = isVertical ? 22 : 30;

    for (let i = 0; i < numCarte; i++) {
        const carta = giocatore.carte[i];
        let el;

        if (carta.faceUp) {
            // Carta scoperta - usa creaElementoCarta
            el = creaElementoCarta(carta);
        } else {
            // Carta coperta
            el = document.createElement('div');
            el.className = 'carta coperta mazzo-' + carta.mazzo;
        }

        if (isVertical) {
            el.classList.add('piccola');
        }
        el.style.position = 'absolute';

        if (isVertical) {
            if (isRightPlayer) {
                // Avversario destra: spostato a destra + inizia dentro il contenitore
                el.style.left = '55px';
                el.style.bottom = (-10 + i * overlap) + 'px';
                el.style.top = 'auto';
            } else {
                // Avversario sinistra: spostato a sinistra per rientrare nel bordo destro
                el.style.left = '27px';
                el.style.top = (5 + i * overlap) + 'px';
            }
        } else {
            if (isTopPlayer) {
                // Compagno: parte dall'alto-sinistra del contenitore
                el.style.left = (i * overlap) + 'px';
                el.style.right = 'auto';
                el.style.top = '5px';
            } else {
                el.style.left = (i * overlap) + 'px';
                el.style.top = '0px';
            }
        }
        el.style.zIndex = i;

        container.appendChild(el);
    }
}

function renderCombinazioni() {
    renderAreaCombinazioni(game.combinazioniNoi, '#combinazioni-noi');
    renderAreaCombinazioni(game.combinazioniLoro, '#combinazioni-loro');
}

function renderAreaCombinazioni(combinazioni, containerSel) {
    const container = $(containerSel);
    // Mantieni il titolo
    const titolo = container.querySelector('.titolo-area');
    container.innerHTML = '';
    if (titolo) container.appendChild(titolo);

    // Calcola punti
    let puntiBurraco = 0;
    let puntiCarte = 0;
    for (const comb of combinazioni) {
        puntiBurraco += comb.puntiBurraco || 0;
        puntiCarte += comb.puntiCarte || 0;
    }

    // Verifica pozzetto
    const isNoi = containerSel.includes('noi');
    const squadra = isNoi ? 0 : 1;
    const giocatoriSquadra = game.giocatori.filter(g => g.squadra === squadra);
    const haPozzetto = giocatoriSquadra.some(g => g.haPozzetto);

    // Pozzetto: -100 se non preso, 0 se preso
    const puntiPozzetto = haPozzetto ? 0 : -100;
    const totale = puntiBurraco + puntiCarte + puntiPozzetto;

    // Aggiorna display punti nel titolo
    if (titolo) {
        const puntiBurracoEl = titolo.querySelector('.punti-burraco');
        const puntiCarteEl = titolo.querySelector('.punti-carte');
        const puntiPozzettoEl = titolo.querySelector('.punti-pozzetto');
        const puntiTotaleEl = titolo.querySelector('.punti-totale');

        const haBurraco = combinazioni.some(c => c.isBurraco);
        if (puntiBurracoEl) {
            puntiBurracoEl.textContent = `${t('label-burraco')}: ${puntiBurraco}`;
            puntiBurracoEl.classList.toggle('raggiunto', haBurraco);
        }
        if (puntiCarteEl) {
            puntiCarteEl.textContent = `${t('label-carte')}: ${puntiCarte}`;
            puntiCarteEl.classList.toggle('negativo', puntiCarte < 0);
        }
        if (puntiPozzettoEl) {
            puntiPozzettoEl.textContent = `${t('label-pozzetto')}: ${puntiPozzetto}`;
            puntiPozzettoEl.classList.toggle('raggiunto', haPozzetto);
        }
        if (puntiTotaleEl) {
            puntiTotaleEl.textContent = `= ${totale}`;
            puntiTotaleEl.classList.toggle('negativo', totale < 0);
        }
    }

    for (const comb of combinazioni) {
        const combEl = document.createElement('div');
        combEl.className = 'combinazione';

        if (comb.isBurraco) {
            // Usa il nuovo sistema a 3 livelli
            let tipoClass, tipoLabel;
            if (comb.isPulito)         { tipoClass = 'burraco-pulito';     tipoLabel = t('label-burraco-pulito')     || 'PULITO'; }
            else if (comb.isSemipulito){ tipoClass = 'burraco-semipulito'; tipoLabel = t('label-burraco-semipulito') || 'S/PULITO'; }
            else                       { tipoClass = 'burraco-sporco';     tipoLabel = t('label-burraco-sporco')     || 'SPORCO'; }
            combEl.classList.add(tipoClass);

            const burracoLabel = document.createElement('div');
            burracoLabel.className = 'burraco-label ' + tipoClass;
            burracoLabel.textContent = tipoLabel;
            combEl.appendChild(burracoLabel);
        }

        // Per le scale, visualizza in ordine discendente (dal valore piu' alto al piu' basso)
        let carteOrdinare = comb.carte;
        if (comb.tipo === TIPO_SCALA) {
            // Ricava il valore di ogni carta (incluse matte con jollycomeNumero null)
            const _val = (c) => {
                let v = isCartaMatta(c) ? c.jollycomeNumero : c.numero;
                if (v === null || v === undefined) {
                    // Jolly senza jollycomeNumero: ricava il buco dalla sequenza
                    const valNormali = comb.carte
                        .filter(x => x !== c)
                        .map(x => {
                            let n = isCartaMatta(x) ? (x.jollycomeNumero ?? 0) : x.numero;
                            if (comb.assoAlto && n === 1) n = 14;
                            return n;
                        })
                        .filter(n => n > 0)
                        .sort((a, b) => a - b);
                    // Trova il primo intero mancante nella sequenza
                    for (let i = 0; i < valNormali.length - 1; i++) {
                        if (valNormali[i + 1] - valNormali[i] > 1) { v = valNormali[i] + 1; break; }
                    }
                    if (v === null || v === undefined) v = 0;
                }
                if (comb.assoAlto && v === 1) v = 14;
                return v;
            };
            carteOrdinare = [...comb.carte].sort((a, b) => _val(b) - _val(a)); // Discendente
        }

        for (const carta of carteOrdinare) {
            // Le carte in campo sono sempre scoperte
            carta.faceUp = true;
            const cartaEl = creaElementoCarta(carta);
            cartaEl.style.position = 'relative';
            // Usa sprite blu per matte (jolly e pinella usata come matta)
            if (isCartaMatta(carta)) {
                cartaEl.style.backgroundImage = 'url(images/scala40/conjollyselblu.png)';
            }
            combEl.appendChild(cartaEl);
        }
        container.appendChild(combEl);
    }

    // Comprimi combinazioni se debordano orizzontalmente
    comprimiCombinazioni(container, containerSel);
}

function comprimiCombinazioni(container, containerSel) {
    const combElements = container.querySelectorAll('.combinazione');
    if (combElements.length === 0) return;

    var isLoro = containerSel.includes('loro');
    var marginProp = isLoro ? 'marginLeft' : 'marginRight';

    // Reset margini e z-index precedenti
    for (var i = 0; i < combElements.length; i++) {
        combElements[i].style[marginProp] = '';
        combElements[i].style.zIndex = '';
    }

    // Per "loro" (row-reverse): le prime nel DOM sono a destra,
    // devono stare sopra (z-index decrescente)
    if (isLoro) {
        for (var i = 0; i < combElements.length; i++) {
            combElements[i].style.zIndex = combElements.length - i;
        }
    }

    if (combElements.length <= 1) return;

    // Larghezza disponibile (meno padding)
    var containerWidth = container.clientWidth - 10;

    // Larghezza visuale di ogni combinazione: carta scalata a 1.1
    var cartaWidth = Math.round(71 * 1.1); // 78px
    var sommaLarghezze = 0;
    for (var i = 0; i < combElements.length; i++) {
        sommaLarghezze += cartaWidth + 2; // +2 per padding combinazione
    }

    if (sommaLarghezze > containerWidth) {
        // Calcola il margine negativo necessario distribuito su n-1 gap
        var eccesso = sommaLarghezze - containerWidth;
        var margineNeg = -Math.ceil(eccesso / (combElements.length - 1));
        for (var i = 0; i < combElements.length - 1; i++) {
            combElements[i].style[marginProp] = margineNeg + 'px';
        }
    }
}

// ============================================================================
// CARTA CALATA IN PRIMO PIANO (prova del 29/11/2026)
// ============================================================================
// Nelle combinazioni calate le carte si sovrappongono e di ognuna si vede
// solo la fascia alta: sulle figure il seme puo' restare coperto. Qui la
// carta sotto il puntatore viene portata davanti alle altre (solo z-index,
// la geometria non cambia).
//
// Perche' non basta `:hover`: appena una carta sale, si prende anche l'area
// che a riposo era della carta sotto, e il cursore che scende non scopre piu'
// niente fino al bordo inferiore di quella sollevata. Qui la carta si sceglie
// con i rettangoli A RIPOSO - che lo z-index non tocca - usando la stessa
// regola del browser: sta sopra l'ultima del DOM. Per l'area "loro" l'ordine
// e' rovesciato, perche' `comprimiCombinazioni` ci scrive lo z-index inline.

var _cartaInPrimoPiano = null;

function _puntoDentro(el, x, y) {
    var r = el.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
}

function _togliPrimoPiano() {
    if (!_cartaInPrimoPiano) return;
    _cartaInPrimoPiano.classList.remove('in-primo-piano');
    if (_cartaInPrimoPiano.parentElement) {
        _cartaInPrimoPiano.parentElement.classList.remove('in-primo-piano');
    }
    _cartaInPrimoPiano = null;
}

function _aggiornaPrimoPiano(container, x, y) {
    var combs = Array.prototype.slice.call(container.querySelectorAll('.combinazione'));
    if (container.id.indexOf('loro') !== -1) combs.reverse();

    var comb = null;
    for (var i = 0; i < combs.length; i++) {
        if (_puntoDentro(combs[i], x, y)) comb = combs[i];
    }

    var carta = null;
    if (comb) {
        var carte = comb.querySelectorAll('.carta');
        for (var j = 0; j < carte.length; j++) {
            if (_puntoDentro(carte[j], x, y)) carta = carte[j];
        }
    }

    if (carta === _cartaInPrimoPiano) return;
    _togliPrimoPiano();
    if (!carta) return;
    carta.classList.add('in-primo-piano');
    if (carta.parentElement) carta.parentElement.classList.add('in-primo-piano');
    _cartaInPrimoPiano = carta;
}

function setupCarteInPrimoPiano() {
    // Sul tocco no: il sollevamento resterebbe appiccicato dopo il tap.
    if (!window.matchMedia ||
        !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    ['#combinazioni-noi', '#combinazioni-loro'].forEach(function (sel) {
        var container = $(sel);
        if (!container) return;
        // Il listener sta sul contenitore, che `renderAreaCombinazioni` non
        // ricrea (svuota solo l'innerHTML): si attacca una volta sola.
        container.addEventListener('mousemove', function (e) {
            _aggiornaPrimoPiano(container, e.clientX, e.clientY);
        });
        container.addEventListener('mouseleave', _togliPrimoPiano);
    });
}

function renderPunteggi() {
    if (game.fastMode) return;
    // Pannello torneo: visibile solo in modalita torneo
    const pannello = $('#pannello-torneo');
    if (pannello) pannello.style.display = game.torneo ? '' : 'none';

    const pNoi = game.torneo ? game.torneo.totNoi : 0;
    const pLoro = game.torneo ? game.torneo.totLoro : 0;
    const verde = 'rgb(58,255,88)', rosso = 'rgb(255,52,52)';
    $('#punti-noi').textContent = pNoi;
    $('#punti-loro').textContent = pLoro;
    $('#punti-noi').style.color = pNoi >= pLoro ? verde : rosso;
    $('#punti-loro').style.color = pLoro >= pNoi ? verde : rosso;

    // Scritta limite torneo
    const torneoInfo = $('#torneo-info');
    if (torneoInfo && game.torneo) {
        torneoInfo.textContent = t('info-torneo')
            .replace('{limite}', game.torneo.limite)
            .replace('{mano}', game.torneo.mano);
    }

    // Barra punteggi: usa il punteggio corrente della mano (come punti-totale)
    const _calcTot = (combs, squadra) => {
        let pb = 0, pc = 0;
        for (const c of combs) { pb += c.puntiBurraco || 0; pc += c.puntiCarte || 0; }
        const haPoz = game.giocatori.filter(g => g.squadra === squadra).some(g => g.haPozzetto);
        return pb + pc + (haPoz ? 0 : -100);
    };
    const scoreNoi = _calcTot(game.combinazioniNoi, 0);
    const scoreLoro = _calcTot(game.combinazioniLoro, 1);
    const diff = scoreNoi - scoreLoro;
    const pctNoi = Math.max(5, Math.min(95, 50 + diff / 500 * 50));
    const pctLoro = 100 - pctNoi;
    const bNoi = $('#barra-noi'), bLoro = $('#barra-loro');
    if (bNoi) { bNoi.style.width = pctNoi + '%'; bNoi.style.backgroundColor = diff >= 0 ? verde : rosso; }
    if (bLoro) { bLoro.style.width = pctLoro + '%'; bLoro.style.backgroundColor = diff <= 0 ? verde : rosso; }
}

function renderUndoButton() {
}

function creaElementoCarta(carta) {
    const el = document.createElement('div');
    el.className = 'carta';
    el.dataset.cartaId = carta.id;

    const pos = carta.getSpritePosition();
    el.style.backgroundPosition = `${pos.x}px ${pos.y}px`;

    return el;
}

// ============================================================================
// DEALER BADGE
// ============================================================================

function aggiornaDealerBadge() {
    ['dealer-badge-bottom', 'dealer-badge-top', 'dealer-badge-left', 'dealer-badge-right'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.style.display = 'none';
    });
    if (game.mazziere === undefined || !game.giocatori || !game.giocatori[game.mazziere]) return;

    var pos = game.giocatori[game.mazziere].posizione;
    var badgeId = { 'bottom': 'dealer-badge-bottom', 'top': 'dealer-badge-top', 'left': 'dealer-badge-left', 'right': 'dealer-badge-right' }[pos];
    if (!badgeId) return;
    var badge = document.getElementById(badgeId);
    if (!badge) return;

    badge.textContent = window.t('label-mazziere');

    // Calcola scale factor del campogioco (coordinate virtuali 1024×750)
    var campo = document.getElementById('campogioco');
    if (!campo) { badge.style.display = ''; return; }
    var campoR = campo.getBoundingClientRect();
    var scale = campoR.width / 1024;

    badge.style.left = 'auto';
    badge.style.right = 'auto';
    badge.style.top = 'auto';
    badge.style.bottom = 'auto';

    if (pos === 'bottom') {
        // Sotto il bordo sinistro di #giocatore-info
        var info = document.getElementById('giocatore-info');
        if (info) {
            var r = info.getBoundingClientRect();
            if (r.width > 0) {
                badge.style.left = ((r.left   - campoR.left) / scale) + 'px';
                badge.style.top  = ((r.bottom - campoR.top)  / scale + 3) + 'px';
            }
        }
    } else {
        // Posiziona sotto il nome del giocatore AI
        var nameMap = { 'top': 'nome-compagno', 'left': 'nome-avv-sx', 'right': 'nome-avv-dx' };
        var nameEl = document.getElementById(nameMap[pos]);
        if (nameEl) {
            var r = nameEl.getBoundingClientRect();
            if (r.width > 0) {
                var leftOffset = pos === 'right' ? -15 : pos === 'left' ? -10 : 0;
                var topOffset  = pos === 'right' ? -4  : 0;
                badge.style.left = ((r.left - campoR.left) / scale + leftOffset) + 'px';
                badge.style.top  = ((r.bottom - campoR.top) / scale + 3 + topOffset) + 'px';
            }
        }
    }

    badge.style.display = '';
}

function _mostraToastMazziere(onComplete) {
    var nomeMazziere = (game.mazziere !== undefined && game.giocatori[game.mazziere])
        ? game.giocatori[game.mazziere].nome
        : '?';

    var toast = document.createElement('div');
    toast.textContent = window.t('label-mazziere-e') + ' ' + nomeMazziere;
    toast.style.cssText = [
        'position:absolute',
        'top:50%',
        'left:50%',
        'transform:translate(-50%,-50%)',
        'background:rgba(0,0,0,0.78)',
        'color:#ffd700',
        'font-size:22px',
        'font-weight:bold',
        'padding:18px 36px',
        'border-radius:10px',
        'border:2px solid #c06020',
        'z-index:99999',
        'pointer-events:none',
        'text-align:center',
        'white-space:nowrap'
    ].join(';');

    var campo = document.getElementById('campogioco');
    if (campo) campo.appendChild(toast);

    setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
        if (onComplete) onComplete();
    }, 1200);
}

// ============================================================================
// ANIMAZIONE DISTRIBUZIONE
// ============================================================================

function _animaVoloDeal(fromR, toR, duration, callback) {
    const el = document.createElement('div');
    el.className = 'carta coperta mazzo-0';
    el.style.position = 'fixed';
    el.style.left = fromR.left + 'px';
    el.style.top = fromR.top + 'px';
    el.style.width = '71px';
    el.style.height = '96px';
    el.style.transform = 'scale(1.1)';
    el.style.transformOrigin = 'top left';
    el.style.zIndex = '10000';
    el.style.pointerEvents = 'none';
    el.style.boxShadow = '3px 3px 8px rgba(0,0,0,0.4)';
    el.style.transition = 'left ' + duration + 'ms ease-out, top ' + duration + 'ms ease-out';
    document.body.appendChild(el);
    el.getBoundingClientRect(); // force reflow
    el.style.left = toR.left + 'px';
    el.style.top = toR.top + 'px';
    var done = false;
    function finish() { if (done) return; done = true; el.remove(); if (callback) callback(); }
    el.addEventListener('transitionend', finish, { once: true });
    setTimeout(finish, duration + 200);
}

// Le mani si nascondono gia' PRIMA del toast del mazziere: `iniziaPartita`
// chiama `render()`, che dipinge subito tutte le carte, e l'animazione parte
// solo 1200 ms dopo. Senza questo, il giocatore vede la mano gia' servita,
// la vede sparire e poi la vede distribuire. Nascondere qui non sposta niente:
// `visibility` lascia il posto occupato, quindi i rettangoli di arrivo
// dell'animazione restano quelli giusti.

function _contenitoriManiDeal() {
    return [
        document.getElementById('carte-giocatore'),
        document.getElementById('carte-compagno'),
        document.getElementById('carte-avv-sx'),
        document.getElementById('carte-avv-dx')
    ];
}

function nascondiManiPerDeal() {
    _contenitoriManiDeal().forEach(function (c) {
        if (c) c.querySelectorAll('.carta').forEach(function (el) { el.style.visibility = 'hidden'; });
    });
}

function mostraManiDopoDeal() {
    _contenitoriManiDeal().forEach(function (c) {
        if (c) c.querySelectorAll('.carta').forEach(function (el) { el.style.visibility = ''; });
    });
}

function animaDealBurraco(onComplete) {
    if (game.fastMode) { mostraManiDopoDeal(); if (onComplete) onComplete(); return; }
    const mazzoEl = document.getElementById('mazzo');
    // Senza mazzo non si anima: le carte nascoste prima del toast vanno
    // rimesse, altrimenti la mano resta invisibile.
    if (!mazzoEl) { mostraManiDopoDeal(); if (onComplete) onComplete(); return; }

    const containerMap = {
        'bottom': document.getElementById('carte-giocatore'),
        'top':    document.getElementById('carte-compagno'),
        'left':   document.getElementById('carte-avv-sx'),
        'right':  document.getElementById('carte-avv-dx')
    };

    const numGiocatori = game.giocatori.length;
    const numCarte = 11;
    const cardIndices = {};
    game.giocatori.forEach(function (_g, i) { cardIndices[i] = 0; });

    // Sequenza round-robin: prima il giocatore dopo il mazziere
    const sequence = [];
    for (let round = 0; round < numCarte; round++) {
        for (let i = 0; i < numGiocatori; i++) {
            const playerIdx = (game.mazziere + 1 + i) % numGiocatori;
            const container = containerMap[game.giocatori[playerIdx].posizione];
            if (!container) { cardIndices[playerIdx]++; continue; }
            const cardEls = Array.from(container.querySelectorAll('.carta'));
            const cardIdx = cardIndices[playerIdx];
            const cardEl = cardEls[cardIdx] || null;
            cardIndices[playerIdx]++;
            sequence.push({ cardEl: cardEl });
        }
    }

    // Cattura rects PRIMA di nascondere
    const rects = sequence.map(function (item) {
        return item.cardEl ? item.cardEl.getBoundingClientRect() : null;
    });

    // Nascondi tutte le carte (di solito gia' fatto prima del toast)
    nascondiManiPerDeal();

    const total = sequence.length;
    if (total === 0) { mostraManiDopoDeal(); if (onComplete) onComplete(); return; }

    const STAGGER = 45;
    const ANIM_DURATION = 280;
    let landed = 0;
    const mazzoR = mazzoEl.getBoundingClientRect();

    playSound('deal');

    function onLanded() {
        landed++;
        if (landed >= total) {
            if (game.suoni.deal) { game.suoni.deal.pause(); game.suoni.deal.currentTime = 0; }
            if (onComplete) onComplete();
        }
    }

    sequence.forEach(function (item, idx) {
        const toR = rects[idx];
        if (!item.cardEl || !toR) { setTimeout(onLanded, idx * STAGGER); return; }
        setTimeout(function () {
            _animaVoloDeal(mazzoR, toR, ANIM_DURATION, function () {
                item.cardEl.style.visibility = '';
                onLanded();
            });
        }, idx * STAGGER);
    });
}

// ============================================================================
// ANIMAZIONE CARTE
// ============================================================================

function animaCarta(carta, daElemento, aElemento, opzioni = {}) {
    if (game.fastMode) return Promise.resolve();
    return new Promise((resolve) => {
        const durata = opzioni.durata || 300;
        const mostraFronte = opzioni.mostraFronte !== undefined ? opzioni.mostraFronte : carta.faceUp;
        const rotazioneIniziale = opzioni.rotazioneIniziale || 0;
        const rotazioneFinale = opzioni.rotazioneFinale || 0;

        // Calcola posizioni assolute nel viewport
        const daRect = daElemento.getBoundingClientRect();
        const aRect = aElemento.getBoundingClientRect();

        // Crea elemento carta volante con position fixed per evitare problemi di coordinate
        const cartaVolante = document.createElement('div');
        cartaVolante.className = 'carta';

        // Imposta l'aspetto della carta
        if (mostraFronte) {
            const pos = carta.getSpritePosition();
            cartaVolante.style.backgroundPosition = `${pos.x}px ${pos.y}px`;
        } else {
            const pos = getCartaSpritePosition(carta, false);
            cartaVolante.style.backgroundPosition = `${pos.x}px ${pos.y}px`;
        }

        // Posizione iniziale usando fixed (coordinate viewport)
        // Compensa l'offset se la carta di partenza è ruotata di 90 gradi
        let inizioLeft = daRect.left;
        let inizioTop = daRect.top;
        if (rotazioneIniziale === 90) {
            inizioLeft += 106;  // Compensa lo spostamento causato dalla rotazione (altezza carta scalata)
        }
        const cardScale = 1.1 * (window.gameScale || 1);
        cartaVolante.style.position = 'fixed';
        cartaVolante.style.left = inizioLeft + 'px';
        cartaVolante.style.top = inizioTop + 'px';
        cartaVolante.style.width = '71px';
        cartaVolante.style.height = '96px';
        cartaVolante.style.zIndex = '10000';
        cartaVolante.style.pointerEvents = 'none';
        cartaVolante.style.transform = `scale(${cardScale}) rotate(${rotazioneIniziale}deg)`;
        cartaVolante.style.transformOrigin = 'top left';
        cartaVolante.style.boxShadow = '5px 5px 15px rgba(0,0,0,0.5)';

        document.body.appendChild(cartaVolante);

        // Forza reflow
        cartaVolante.offsetHeight;

        // Applica transizione e muovi
        cartaVolante.style.transition = `left ${durata}ms ease-out, top ${durata}ms ease-out, transform ${durata}ms ease-out`;

        // Compensa l'offset dovuto alla rotazione (altezza carta scalata = 96 * 1.1 ≈ 106px)
        let finalLeft = aRect.left;
        let finalTop = aRect.top;
        if (rotazioneFinale === 90) {
            finalLeft += 106;  // Compensa lo spostamento causato dalla rotazione
        }

        cartaVolante.style.left = finalLeft + 'px';
        cartaVolante.style.top = finalTop + 'px';
        cartaVolante.style.transform = `scale(${cardScale}) rotate(${rotazioneFinale}deg)`;

        // Al termine dell'animazione
        setTimeout(() => {
            cartaVolante.remove();
            resolve();
        }, durata);
    });
}

// Versione semplificata per animare da/verso selettori o coordinate
function animaCartaDa(carta, daSelettore, aSelettore, opzioni = {}) {
    const daEl = typeof daSelettore === 'string' ? $(daSelettore) : daSelettore;
    const aEl = typeof aSelettore === 'string' ? $(aSelettore) : aSelettore;

    if (!daEl || !aEl) {
        return Promise.resolve();
    }

    return animaCarta(carta, daEl, aEl, opzioni);
}

// ============================================================================
// INTERAZIONE GIOCATORE
// ============================================================================

async function pescaDaMazzo() {
    if (game.fase !== 'pesca') return;
    if (game.haPescato) return;
    if (!game.giocatori[game.giocatoreCorrente].isUmano) return;

    salvaStato('pesca');
    game.combinazioneModificabile = null;

    const carta = game.mazzo.pop();
    if (!carta) {
        // Mazzo vuoto - rimescola scarti
        if (game.scarti.length > 1) {
            const ultima = game.scarti.pop();
            game.mazzo = game.scarti;
            game.scarti = [ultima];
            shuffle(game.mazzo);
            return pescaDaMazzo();
        }
        return;
    }

    carta.faceUp = true;

    // Registra nella storia
    registraMossa(AZIONE_PESCA_MAZZO, { carta: carta.id });

    // Aggiungi la carta alla mano e renderizza per ottenere la posizione finale
    game.giocatori[0].carte.push(carta);
    game.haPescato = true;
    game.fase = 'gioco';
    aggiornaIndicatoreTurno();
    render();

    // Trova l'elemento della carta appena aggiunta (l'ultima)
    const cartaEl = carta.elemento;
    if (cartaEl) {
        // Nascondi temporaneamente la carta renderizzata
        cartaEl.style.visibility = 'hidden';

        // Anima la carta dal mazzo alla posizione finale
        playSound('pesca');
        await animaCartaDa(carta, '#mazzo', cartaEl, { mostraFronte: true });

        // Mostra la carta renderizzata
        cartaEl.style.visibility = 'visible';
    } else {
        playSound('pesca');
    }

    // Controlla se il mazzo e' quasi esaurito
    controlloMazzoEsaurito();
}

function pescaDaScarti() {
    if (game.fase !== 'pesca') return;
    if (game.haPescato) return;
    if (!game.giocatori[game.giocatoreCorrente].isUmano) return;
    if (game.scarti.length === 0) return;

    salvaStato('pesca-scarti');
    game.combinazioneModificabile = null;

    // Se c'era una sola carta, quella non potrà essere scartata (regola burraco)
    game.cartaVietataScarto = game.scarti.length === 1 ? game.scarti[0].id : null;

    // Prendi tutte le carte dagli scarti
    const carteRaccolte = game.scarti.splice(0);
    for (const c of carteRaccolte) {
        c.faceUp = true;
        game.giocatori[0].carte.push(c);
    }

    // Aggiorna carteConosciute: tutti vedono cosa c'era negli scarti
    const giocatoreUmano = game.giocatori[0];
    if (giocatoreUmano.carteConosciute) {
        for (const c of carteRaccolte) {
            giocatoreUmano.carteConosciute.push({
                cartaId: c.id,
                turnoScoperta: game.turno
            });
        }
    }

    // Registra nella storia
    registraMossa(AZIONE_PESCA_SCARTI, { carte: carteRaccolte.map(c => c.id) });

    ordinaCarte(game.giocatori[0].carte);

    game.haPescato = true;
    game.fase = 'gioco';
    aggiornaIndicatoreTurno();

    playSound('dindon');
    render();
}

async function scartaCarta(carta, fromRect = null) {
    if (_bloccatoDaScarto('doppio-scarto')) return;
    if (game.fase !== 'gioco') {
        mostraMessaggio('Pescare prima di scartare', 'error');
        setTimeout(nascondiMessaggio, 2000);
        return;
    }
    if (!game.haPescato) {
        mostraMessaggio('Pescare prima di scartare', 'error');
        setTimeout(nascondiMessaggio, 2000);
        return;
    }

    // Rimuovi carta dalla mano
    const idx = game.giocatori[0].carte.indexOf(carta);
    if (idx === -1) return;

    // Regola: se pescato dagli scarti con una sola carta, quella non può essere scartata
    if (game.cartaVietataScarto !== null && game.cartaVietataScarto !== undefined && carta.id === game.cartaVietataScarto) {
        mostraMessaggio('Non puoi scartare la carta appena pescata dagli scarti', 'error');
        setTimeout(nascondiMessaggio, 2500);
        return;
    }

    // Se e' l'ultima carta e il pozzetto della squadra e' gia' stato preso, serve almeno un burraco per chiudere
    if (game.giocatori[0].carte.length === 1 && game.pozzetti[0].length === 0) {
        const haBurraco = game.combinazioniNoi.some(c => c.isBurraco);
        if (!haBurraco) {
            mostraMessaggio('Serve almeno un burraco per chiudere', 'error');
            setTimeout(nascondiMessaggio, 2000);
            return;
        }
    }

    salvaStato('scarta');

    // Rimuovi da carteConosciute (non e' piu' in mano)
    if (game.giocatori[0].carteConosciute) {
        game.giocatori[0].carteConosciute = game.giocatori[0].carteConosciute.filter(
            cc => cc.cartaId !== carta.id
        );
    }

    // Registra nella storia
    registraMossa(AZIONE_SCARTO, { carta: carta.id });

    // Chiude la finestra temporale per modificare la matta
    game.combinazioneModificabile = null;

    // Salva la posizione di partenza: usa fromRect (posizione rilascio drag) se disponibile
    const cartaElPartenza = carta.elemento;
    const partenzaRect = fromRect || (cartaElPartenza ? cartaElPartenza.getBoundingClientRect() : null);

    game.giocatori[0].carte.splice(idx, 1);
    carta.selezionata = false;

    // Deseleziona tutto
    game.carteSelezionate = [];
    game.giocatori[0].carte.forEach(c => c.selezionata = false);

    // Aggiungi agli scarti e renderizza per ottenere la posizione finale
    game.scarti.push(carta);
    render();

    playSound('scarta');

    // Anima la carta dalla posizione originale alla posizione finale negli scarti
    if (partenzaRect) {
        // Trova l'ultima carta negli scarti (escludendo la nota testuale)
        const scartiContainer = $('#scarti-container');
        const cards = scartiContainer.querySelectorAll('.scarto');
        const cartaElFinale = cards[cards.length - 1];

        if (cartaElFinale) {
            // Nascondi temporaneamente la carta finale
            cartaElFinale.style.visibility = 'hidden';

            // Crea un elemento fittizio per la posizione di partenza
            const fakePartenza = document.createElement('div');
            fakePartenza.style.position = 'fixed';
            fakePartenza.style.left = partenzaRect.left + 'px';
            fakePartenza.style.top = partenzaRect.top + 'px';
            fakePartenza.style.width = '1px';
            fakePartenza.style.height = '1px';
            document.body.appendChild(fakePartenza);

            // Finche' la carta vola lo scarto e' bloccato (vedi _scartoInVolo)
            const epoca = game.aiEpoch || 0;
            _scartoInVolo = epoca;
            try {
                await animaCarta(carta, fakePartenza, cartaElFinale, { mostraFronte: true });
            } finally {
                // Solo se e' ancora il proprio: dopo un undo puo' esserci in volo
                // uno scarto nuovo
                if (_scartoInVolo === epoca) _scartoInVolo = null;
                fakePartenza.remove();
            }

            // Annullato (o partita nuova) mentre volava: il turno non si passa
            if (!aiEpocaValida(epoca)) return;

            cartaElFinale.style.visibility = 'visible';
        }
    }

    // Controlla se ha finito le carte
    if (game.giocatori[0].carte.length === 0) {
        // Prende pozzetto o chiude
        if (!game.giocatori[0].haPozzetto && game.pozzetti[0].length > 0) {
            prendiPozzetto(0);
        } else {
            finePartita(true);
            return;
        }
    }

    // Se ultimo turno (mazzo esaurito), fine partita senza chiusura
    if (game.ultimoTurno) {
        finePartita(null);
        return;
    }

    // Passa al prossimo giocatore
    game.haPescato = false;
    game.cartaVietataScarto = null;
    game.fase = 'pesca';
    prossimoTurno();
}

function toggleSelezioneCarta(carta) {
    if (game.fase !== 'gioco') {
        mostraMessaggio('Pescare prima di attaccare', 'error');
        setTimeout(nascondiMessaggio, 2000);
        return;
    }
    if (!game.haPescato) {
        mostraMessaggio('Pescare prima di attaccare', 'error');
        setTimeout(nascondiMessaggio, 2000);
        return;
    }

    carta.selezionata = !carta.selezionata;

    if (carta.selezionata) {
        game.carteSelezionate.push(carta);
    } else {
        const idx = game.carteSelezionate.indexOf(carta);
        if (idx > -1) game.carteSelezionate.splice(idx, 1);
    }

    render();
}

async function depositaCombinazione(e) {
    if (game.fase !== 'gioco') return;
    if (game.carteSelezionate.length > 0 && _bloccatoDaScarto('calata-in-volo')) return;

    // Se ci sono carte selezionate e si clicca su una combinazione, prova ad attaccarle
    if (game.carteSelezionate.length > 0) {
        const combEl = e.target.closest('.combinazione');
        if (combEl) {
            const combElements = Array.from($('#combinazioni-noi').querySelectorAll('.combinazione'));
            const combIndex = combElements.indexOf(combEl);
            if (combIndex >= 0) {
                const combinazione = game.combinazioniNoi[combIndex];
                const riuscito = await attaccaCarteSelezionateACombinazione(combinazione);
                if (riuscito !== false) return;
                // Se non si attaccano, prosegui per provare a depositare come nuova combinazione
            }
        }
    }

    // Se non ci sono carte selezionate, verifica se il click e' su una combinazione modificabile
    if (game.carteSelezionate.length === 0) {
        // Verifica se il click e' su una combinazione per spostare la matta
        const combEl = e.target.closest('.combinazione');
        console.log('Click su combinazioni: combEl=' + !!combEl + ', combinazioneModificabile=' + !!game.combinazioneModificabile);
        if (combEl && game.combinazioneModificabile) {
            // Trova quale combinazione e' stata cliccata
            const combElements = Array.from($('#combinazioni-noi').querySelectorAll('.combinazione'));
            const combIndex = combElements.indexOf(combEl);
            console.log('combIndex=' + combIndex + ', match=' + (game.combinazioniNoi[combIndex] === game.combinazioneModificabile));
            if (combIndex >= 0 && game.combinazioniNoi[combIndex] === game.combinazioneModificabile) {
                console.log('Chiamando spostaMattaCombinazione...');
                spostaMattaCombinazione(game.combinazioneModificabile);
                return;
            }
        }
        return;
    }

    if (game.carteSelezionate.length < 3) return;

    // Verifica che sia una combinazione valida
    const risultato = verificaCombinazione(game.carteSelezionate);
    if (!risultato.valida) {
        console.log('Combinazione non valida:', risultato.motivo);
        return;
    }

    // Se depositare lascerebbe 0 o 1 carte (obbligato a scartare), serve un burraco
    const carteRimanenti = game.giocatori[0].carte.length - game.carteSelezionate.length;
    // Si chiude scartando l'ultima carta, non calandola: senza piu' pozzetto da
    // prendere, svuotare la mano calando non e' una chiusura, e' una mano finita
    // senza lo scarto d'obbligo. Una carta va tenuta. Col pozzetto ancora li'
    // andare a zero e' invece legittimo (si prende e si continua senza scartare).
    if (carteRimanenti === 0 && game.pozzetti[0].length === 0) {
        mostraMessaggio('Tieni una carta da scartare per chiudere', 'error');
        setTimeout(nascondiMessaggio, 2000);
        return;
    }
    if (carteRimanenti <= 1 && game.pozzetti[0].length === 0) {
        const haBurracoEsistente = game.combinazioniNoi.some(c => c.isBurraco);
        const diventeraBurraco = game.carteSelezionate.length >= 7;
        if (!haBurracoEsistente && !diventeraBurraco) {
            mostraMessaggio('Serve almeno un burraco per chiudere', 'error');
            setTimeout(nascondiMessaggio, 2000);
            return;
        }
    }

    salvaStato('combinazione');

    // Ordina le carte per la combinazione
    let carteOrdinate = [...game.carteSelezionate];

    if (risultato.tipo === TIPO_SCALA) {
        // Per le scale, ordina e posiziona il jolly nel buco
        carteOrdinate = ordinaScalaConJolly(carteOrdinate, risultato.assoAlto);
    } else if (risultato.tipo === TIPO_TRIS) {
        // Per i tris, ordina con matte alla fine (in basso visivamente)
        carteOrdinate = ordinaTrisConJolly(carteOrdinate, risultato.numero);
    }

    // Crea la combinazione
    const comb = new Combinazione(
        game.combinazioniNoi.length,
        risultato.tipo,
        carteOrdinate
    );
    comb.seme = risultato.seme;
    comb.numero = risultato.numero;
    comb.assoAlto = risultato.assoAlto || false;

    // Rimuovi carte dalla mano
    for (const carta of game.carteSelezionate) {
        const idx = game.giocatori[0].carte.indexOf(carta);
        if (idx > -1) game.giocatori[0].carte.splice(idx, 1);
        carta.selezionata = false;
        carta.inCombinazione = true;
        carta.idCombinazione = comb.id;
    }

    game.combinazioniNoi.push(comb);
    game.carteSelezionate = [];

    // Rimuovi carte depositate da carteConosciute
    if (game.giocatori[0].carteConosciute) {
        const idDepositate = new Set(comb.carte.map(c => c.id));
        game.giocatori[0].carteConosciute = game.giocatori[0].carteConosciute.filter(
            cc => !idDepositate.has(cc.cartaId)
        );
    }

    // Registra nella storia
    registraMossa(AZIONE_COMBINAZIONE, {
        carte: comb.carte.map(c => c.id),
        combinazione: comb.id,
        tipo: comb.tipo
    });

    // Se e' una scala con matta, permetti di spostarla
    // La pinella e' matta solo se jollycomeNumero != 2 (cioe' non e' nella posizione naturale)
    const haMatta = comb.carte.some(c => {
        console.log('haMatta check: numero=' + c.numero + ', isJolly=' + c.isJolly + ', isPinella=' + c.isPinella + ', jollycomeNumero=' + c.jollycomeNumero);
        if (c.isJolly) return true;
        if (c.isPinella && c.jollycomeNumero !== 2) return true;
        return false;
    });
    console.log('haMatta=' + haMatta + ', tipo=' + comb.tipo);
    if (comb.tipo === TIPO_SCALA && haMatta) {
        game.combinazioneModificabile = comb;
        console.log('Combinazione modificabile impostata');
    } else {
        game.combinazioneModificabile = null;
    }

    // Aggiorna punteggio
    calcolaPunteggi();

    // Controlla burraco
    if (comb.isBurraco) {
        playSound('tada');
    } else {
        playSound('combinazione');
    }

    // Controlla se ha finito le carte
    if (game.giocatori[0].carte.length === 0) {
        if (game.pozzetti[0].length > 0) {
            prendiPozzetto(0);
        } else {
            // Ramo che non dovrebbe piu' esistere: la guardia qui sopra impedisce
            // di calare l'ultima carta quando il pozzetto e' gia' andato. Se ci si
            // arriva lo stesso qualche strada nuova ha scavalcato il controllo, e
            // questa chiusura sarebbe senza scarto.
            console.warn('Chiusura senza scarto: una strada ha scavalcato la guardia (deposita)');
            finePartita(true);
            return;
        }
    }

    render();
}

// Sposta la matta da un'estremita' all'altra della scala
function spostaMattaCombinazione(combinazione) {
    if (combinazione.tipo !== TIPO_SCALA) return;

    // Trova la matta nella combinazione (solo se effettivamente agisce come matta)
    const matta = combinazione.carte.find(c => isCartaMatta(c));
    if (!matta) return;

    // Trova i numeri delle carte normali (incluse pinelle in posizione naturale)
    const normali = combinazione.carte.filter(c => !isCartaMatta(c));
    const numeriNormaliBase = normali.map(c => c.numero).sort((a, b) => a - b);

    const minBase = numeriNormaliBase[0];
    const maxBase = numeriNormaliBase[numeriNormaliBase.length - 1];

    // Determina dove e' attualmente la matta
    const mattaNumero = matta.jollycomeNumero;

    console.log('spostaMatta: mattaNumero=' + mattaNumero + ', min=' + minBase + ', max=' + maxBase + ', assoAlto=' + combinazione.assoAlto);

    // Determina la nuova posizione e se cambiare assoAlto
    let nuovaPosizione;
    let nuovoAssoAlto = combinazione.assoAlto;

    if (mattaNumero < minBase) {
        // Matta all'inizio -> prova a spostarla alla fine
        if (maxBase === 13) {
            // La matta puo' andare a 14 (Asso alto)
            nuovaPosizione = 14;
            nuovoAssoAlto = true;
        } else if (maxBase < 13) {
            // La matta puo' andare dopo il max
            nuovaPosizione = maxBase + 1;
        } else {
            // Non puo' muoversi
            console.log('La matta non puo essere spostata');
            return;
        }
    } else if (mattaNumero > maxBase || (combinazione.assoAlto && mattaNumero === 14)) {
        // Matta alla fine -> prova a spostarla all'inizio
        if (minBase === 1) {
            // Non puo' andare prima dell'Asso
            console.log('La matta non puo andare prima dell Asso');
            return;
        } else if (minBase > 1) {
            // La matta puo' andare prima del min
            nuovaPosizione = minBase - 1;
            // Se stavamo in assoAlto e ora andiamo all'inizio, possiamo togliere assoAlto
            if (combinazione.assoAlto && nuovaPosizione <= 13) {
                nuovoAssoAlto = false;
            }
        } else {
            console.log('La matta non puo essere spostata');
            return;
        }
    } else {
        // Matta in mezzo (buco) -> spostala alla fine
        if (maxBase === 13) {
            nuovaPosizione = 14;
            nuovoAssoAlto = true;
        } else {
            nuovaPosizione = maxBase + 1;
        }
    }

    // Verifica limiti
    if (nuovaPosizione < 1 || (nuovaPosizione > 13 && !nuovoAssoAlto)) {
        console.log('Posizione non valida: ' + nuovaPosizione);
        return;
    }

    console.log('spostaMatta: nuovaPosizione=' + nuovaPosizione + ', nuovoAssoAlto=' + nuovoAssoAlto);

    matta.jollycomeNumero = nuovaPosizione;
    combinazione.assoAlto = nuovoAssoAlto;

    // Riordina le carte della combinazione
    combinazione.carte.sort((a, b) => {
        let numA = (a.isJolly || a.isPinella) ? a.jollycomeNumero : a.numero;
        let numB = (b.isJolly || b.isPinella) ? b.jollycomeNumero : b.numero;
        if (combinazione.assoAlto) {
            if (numA === 1) numA = 14;
            if (numB === 1) numB = 14;
        }
        return numA - numB;
    });

    console.log('Ordine carte dopo sort:', combinazione.carte.map(c => c.numero + '(pos:' + (c.jollycomeNumero || c.numero) + ')').join(', '));

    playSound('combinazione');
    render();
}

// Riordina le carte nella mano: sposta cartaOrigine nella posizione di cartaDest
function riordinaCartaMano(cartaOrigine, cartaDest) {
    const mano = game.giocatori[0].carte;
    const idxOrigine = mano.indexOf(cartaOrigine);
    const idxDest = mano.indexOf(cartaDest);

    if (idxOrigine === -1 || idxDest === -1) return;
    if (idxOrigine === idxDest) return;

    // Rimuovi la carta dalla posizione originale
    mano.splice(idxOrigine, 1);

    // Inserisci nella nuova posizione
    // Se la carta era prima della destinazione, l'indice dest è già corretto
    // Se era dopo, l'indice dest è diminuito di 1 dopo la rimozione
    const nuovoIdx = idxOrigine < idxDest ? idxDest : idxDest;
    mano.splice(nuovoIdx, 0, cartaOrigine);

    render();
}

// Aggiunge una carta a una combinazione esistente
function aggiungiCartaACombinazione(carta, combinazione, skipRenderAndSound = false, skipValidazione = false) {
    if (!skipValidazione) {
        if (_bloccatoDaScarto('calata-in-volo')) return;
        if (game.fase !== 'gioco') {
            mostraMessaggio('Pescare prima di attaccare', 'error');
            setTimeout(nascondiMessaggio, 2000);
            return;
        }
        if (!game.haPescato) {
            mostraMessaggio('Pescare prima di attaccare', 'error');
            setTimeout(nascondiMessaggio, 2000);
            return;
        }

        // Verifica che la carta possa essere aggiunta (o sostituire una matta)
        const risultato = puoAggiungereACombinazione(carta, combinazione);
        if (!risultato) {
            render();
            return;
        }

        // L'ultima carta si scarta, non si attacca: vedi la nota in
        // depositaCombinazione. Qui la mano cala sempre di uno esatto (la
        // sostituzione della matta e' solo un flag nella storia, la matta non
        // torna in mano), quindi una carta sola in mano vuol dire andare a zero.
        if (game.giocatori[0].carte.length === 1 && game.pozzetti[0].length === 0) {
            mostraMessaggio('Tieni una carta da scartare per chiudere', 'error');
            setTimeout(nascondiMessaggio, 2000);
            return;
        }

        // Se resterebbe 0 o 1 carta (obbligato a scartare), serve un burraco
        if (game.giocatori[0].carte.length <= 2 && game.pozzetti[0].length === 0) {
            const haBurracoEsistente = game.combinazioniNoi.some(c => c.isBurraco);
            const diventeraBurraco = combinazione.carte.length + 1 >= 7;
            if (!haBurracoEsistente && !diventeraBurraco) {
                mostraMessaggio('Serve almeno un burraco per chiudere', 'error');
                setTimeout(nascondiMessaggio, 2000);
                return;
            }
        }
    }

    salvaStato('aggiungi-carta');

    // Rimuovi la carta dalla mano del giocatore
    const idx = game.giocatori[0].carte.indexOf(carta);
    if (idx > -1) {
        game.giocatori[0].carte.splice(idx, 1);
    }

    // Rimuovi da carteConosciute
    if (game.giocatori[0].carteConosciute) {
        game.giocatori[0].carteConosciute = game.giocatori[0].carteConosciute.filter(
            cc => cc.cartaId !== carta.id
        );
    }

    // Deseleziona la carta
    carta.selezionata = false;
    carta.inCombinazione = true;
    carta.idCombinazione = combinazione.id;

    // Rimuovi dalla lista delle selezionate se presente
    const idxSel = game.carteSelezionate.indexOf(carta);
    if (idxSel > -1) {
        game.carteSelezionate.splice(idxSel, 1);
    }

    // Aggiungi la carta alla combinazione
    combinazione.carte.push(carta);

    // Registra nella storia
    registraMossa(AZIONE_ATTACCO, {
        carta: carta.id,
        combinazione: combinazione.id,
        sostituzione: (typeof risultato !== 'undefined' && risultato.sostituzione) || false
    });

    // Riordina la combinazione
    if (combinazione.tipo === TIPO_SCALA) {
        // Riverifica la scala completa per ottenere assoAlto aggiornato
        const riVer = verificaScala(combinazione.carte);
        if (riVer.valida) combinazione.assoAlto = riVer.assoAlto || false;
        combinazione.carte = ordinaScalaConJolly(combinazione.carte, combinazione.assoAlto);
    } else if (combinazione.tipo === TIPO_TRIS) {
        // Per i tris, riordina con matta alla fine (in basso visivamente)
        combinazione.carte = ordinaTrisConJolly(combinazione.carte, combinazione.numero);
    }

    // Aggiorna punteggio
    calcolaPunteggi();

    if (!skipRenderAndSound) {
        // Controlla burraco
        if (combinazione.isBurraco && combinazione.carte.length === 7) {
            playSound('tada');
        } else {
            playSound('combinazione');
        }

        // Controlla se ha finito le carte
        if (game.giocatori[0].carte.length === 0) {
            if (game.pozzetti[0].length > 0) {
                prendiPozzetto(0);
            } else {
                // Vedi la nota in depositaCombinazione: qui non ci si dovrebbe
                // piu' arrivare, e arrivarci vuol dire chiudere senza scarto.
                console.warn('Chiusura senza scarto: una strada ha scavalcato la guardia (attacco singolo)');
                finePartita(true);
                return;
            }
        }

        render();
    }
}

// Attacca tutte le carte selezionate a una combinazione esistente
async function attaccaCarteSelezionateACombinazione(combinazione) {
    if (game.carteSelezionate.length === 0) return false;

    // Salva il numero di carte prima dell'aggiunta per il check burraco
    const cartePrima = combinazione.carte.length;

    // Test: combinazione esistente + carte selezionate formano una combinazione valida?
    const carteDaTestare = [...combinazione.carte, ...game.carteSelezionate];
    const risultatoTest = verificaCombinazione(carteDaTestare);

    if (!risultatoTest.valida) {
        return false;
    }

    // Se attaccare lascerebbe 0 o 1 carte (obbligato a scartare), serve un burraco
    const carteRimanenti = game.giocatori[0].carte.length - game.carteSelezionate.length;
    // Come sopra: senza piu' pozzetto da prendere, una carta resta in mano per
    // lo scarto di chiusura.
    if (carteRimanenti === 0 && game.pozzetti[0].length === 0) {
        mostraMessaggio('Tieni una carta da scartare per chiudere', 'error');
        setTimeout(nascondiMessaggio, 2000);
        return false;
    }
    if (carteRimanenti <= 1 && game.pozzetti[0].length === 0) {
        const haBurracoEsistente = game.combinazioniNoi.some(c => c.isBurraco);
        const diventeraBurraco = carteDaTestare.length >= 7;
        if (!haBurracoEsistente && !diventeraBurraco) {
            mostraMessaggio('Serve almeno un burraco per chiudere', 'error');
            setTimeout(nascondiMessaggio, 2000);
            return false;
        }
    }

    // Salva le posizioni di partenza di tutte le carte selezionate
    const posizioniPartenza = [];
    for (const carta of game.carteSelezionate) {
        const cartaEl = document.querySelector(`#carte-giocatore .carta[data-carta-id="${carta.id}"]`);
        if (cartaEl) {
            posizioniPartenza.push({
                carta: carta,
                rect: cartaEl.getBoundingClientRect()
            });
        }
    }

    // Ordina le carte selezionate per numero per aggiungerle in ordine logico
    const carteOrdinate = [...game.carteSelezionate].sort((a, b) => a.numero - b.numero);

    // Deseleziona tutte le carte prima di aggiungerle
    game.carteSelezionate = [];

    // Usa la funzione già esistente per ogni carta, senza render/sound
    for (const carta of carteOrdinate) {
        aggiungiCartaACombinazione(carta, combinazione, true, true);
    }

    // Render unico dopo tutte le aggiunte
    render();

    // Suono appropriato: tada se si è appena formato il burraco (da <7 a >=7)
    if (combinazione.isBurraco && cartePrima < 7) {
        playSound('tada');
    } else {
        playSound('combinazione');
    }

    // Anima tutte le carte in parallelo
    const epoca = game.aiEpoch || 0;
    console.log('Carte da animare:', posizioniPartenza.length);
    const animazioni = posizioniPartenza.map(pos => {
        const carta = pos.carta;
        const cartaElFinale = document.querySelector(`#combinazioni-noi .carta[data-carta-id="${carta.id}"]`);
        console.log('Carta', carta.id, 'trovata:', !!cartaElFinale, 'rect:', !!pos.rect);

        if (cartaElFinale && pos.rect) {
            // Nascondi temporaneamente la carta finale
            cartaElFinale.style.visibility = 'hidden';

            // Crea un elemento fittizio per la posizione di partenza
            const fakePartenza = document.createElement('div');
            fakePartenza.style.position = 'fixed';
            fakePartenza.style.left = pos.rect.left + 'px';
            fakePartenza.style.top = pos.rect.top + 'px';
            fakePartenza.style.width = '1px';
            fakePartenza.style.height = '1px';
            document.body.appendChild(fakePartenza);

            // Anima e poi pulisci
            return animaCarta(carta, fakePartenza, cartaElFinale, { mostraFronte: true, durata: 400 })
                .then(() => {
                    fakePartenza.remove();
                    cartaElFinale.style.visibility = 'visible';
                });
        }
        return Promise.resolve();
    });

    // Aspetta che tutte le animazioni finiscano
    await Promise.all(animazioni);

    // Se intanto c'e' stato un undo, o uno scarto (in volo o gia' finito), alle
    // carte finite ha pensato lui: rifarlo qui chiuderebbe la mano due volte.
    if (!aiEpocaValida(epoca) || _scartoVola() || game.fase !== 'gioco') return true;

    // Controlla se ha finito le carte
    if (game.giocatori[0].carte.length === 0) {
        if (game.pozzetti[0].length > 0) {
            prendiPozzetto(0);
        } else {
            // Vedi la nota in depositaCombinazione: ramo che la guardia qui sopra
            // dovrebbe aver reso irraggiungibile.
            console.warn('Chiusura senza scarto: una strada ha scavalcato la guardia (attacco multiplo)');
            finePartita(true);
            return true;
        }
    }
    return true;
}

function prendiPozzetto(squadra) {
    const pozzetto = squadra === 0 ? game.pozzetti[0] : game.pozzetti[1];
    if (pozzetto.length === 0) return;

    const giocatore = game.giocatori[squadra === 0 ? 0 : 1];

    for (const carta of pozzetto) {
        // Carte visibili solo per il giocatore umano
        carta.faceUp = giocatore.isUmano;
        giocatore.carte.push(carta);
    }

    if (squadra === 0) {
        game.pozzetti[0] = [];
    } else {
        game.pozzetti[1] = [];
    }

    giocatore.haPozzetto = true;
    game.giocatori.forEach(function(g) { if (g.squadra === giocatore.squadra) g.haPozzetto = true; });
    ordinaCarte(giocatore.carte);

    // Registra nella storia
    registraMossa(AZIONE_POZZETTO, { squadra: squadra });

    playSound('pozzetto');
    render();
}

function ordinaPerNumero() {
    game.giocatori[0].carte.sort((a, b) => {
        // Prima per numero
        if (a.numero !== b.numero) return a.numero - b.numero;
        // Poi per seme
        return VALORI_SEMI[a.seme] - VALORI_SEMI[b.seme];
    });
    playSound('ordina');
    render();
}

function ordinaPerSeme() {
    game.giocatori[0].carte.sort((a, b) => {
        // Prima per seme
        if (a.seme !== b.seme) return VALORI_SEMI[a.seme] - VALORI_SEMI[b.seme];
        // Poi per numero
        return a.numero - b.numero;
    });
    playSound('ordina');
    render();
}

function ordinaCarte(carte) {
    carte.sort((a, b) => {
        // Prima per numero
        if (a.numero !== b.numero) return a.numero - b.numero;
        // Poi per seme
        return VALORI_SEMI[a.seme] - VALORI_SEMI[b.seme];
    });
}

// ============================================================================
// EVENTI MOUSE/TOUCH
// ============================================================================

function onMouseDown(e) {
    if (game.fase === 'finito') return;

    const cartaEl = e.target.closest('.carta');
    if (!cartaEl) return;

    const cartaId = parseInt(cartaEl.dataset.cartaId);
    if (isNaN(cartaId)) return;

    // Trova la carta
    const carta = trovaCarta(cartaId);
    if (!carta) return;

    // Se e' nella mano del giocatore
    if (game.giocatori[0].carte.includes(carta)) {
        if (e.button === 0) {
            // Click sinistro - inizia trascinamento o seleziona
            game.trascinamento = {
                carta: carta,
                elemento: cartaEl,
                startX: e.clientX,
                startY: e.clientY,
                moved: false
            };
        }
    }
}

function onMouseMove(e) {
    if (!game.trascinamento) return;

    const dx = e.clientX - game.trascinamento.startX;
    const dy = e.clientY - game.trascinamento.startY;

    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
        game.trascinamento.moved = true;

        // Crea il fantasma se non esiste ancora
        if (!game.trascinamento.fantasma) {
            const carta = game.trascinamento.carta;
            const elemento = game.trascinamento.elemento;
            const rect = elemento.getBoundingClientRect();

            // Calcola l'offset del mouse rispetto all'angolo superiore sinistro della carta renderizzata
            game.trascinamento.offsetX = e.clientX - rect.left;
            game.trascinamento.offsetY = e.clientY - rect.top;

            // Salva dimensioni iniziali della carta renderizzata
            game.trascinamento.widthIniziale = rect.width;
            game.trascinamento.heightIniziale = rect.height;

            // Crea un elemento fantasma per il trascinamento
            const fantasma = document.createElement('div');
            fantasma.style.position = 'fixed';
            fantasma.style.zIndex = '50000';
            fantasma.style.pointerEvents = 'none';
            fantasma.style.boxShadow = '5px 5px 20px rgba(0,0,0,0.5)';
            fantasma.style.backgroundImage = 'url(images/scala40/conjollyselplus.png)';
            fantasma.style.borderRadius = '5px';

            // Dimensioni iniziali (stesse della carta renderizzata)
            fantasma.style.width = rect.width + 'px';
            fantasma.style.height = rect.height + 'px';

            // Background-size proporzionale - scala separata per larghezza e altezza
            // Sprite originale: 1233x384 (17 colonne x 4 righe, carte 71x96)
            const bgScaleX = rect.width / 71;
            const bgScaleY = rect.height / 96;
            fantasma.style.backgroundSize = (1233 * bgScaleX) + 'px ' + (384 * bgScaleY) + 'px';

            // Posizione sprite della carta usando getSpritePosition
            const pos = carta.getSpritePosition();
            fantasma.style.backgroundPosition = `${pos.x * bgScaleX}px ${pos.y * bgScaleY}px`;

            document.body.appendChild(fantasma);
            game.trascinamento.fantasma = fantasma;

            // Nascondi l'elemento originale
            elemento.style.visibility = 'hidden';
        }

        const fantasma = game.trascinamento.fantasma;
        const widthIniziale = game.trascinamento.widthIniziale;
        const heightIniziale = game.trascinamento.heightIniziale;

        // Scala: 1.0 = dimensione originale
        // Le carte nelle combinazioni sono scale 0.73, come quelle del giocatore
        let scala = 1.0;

        // Dimensioni carta
        const width = widthIniziale * scala;
        const height = heightIniziale * scala;

        // Posiziona il fantasma seguendo il mouse, mantenendo l'offset relativo
        const offsetXScaled = game.trascinamento.offsetX * scala;
        const offsetYScaled = game.trascinamento.offsetY * scala;

        fantasma.style.width = width + 'px';
        fantasma.style.height = height + 'px';
        fantasma.style.left = (e.clientX - offsetXScaled) + 'px';
        fantasma.style.top = (e.clientY - offsetYScaled) + 'px';

        // Background-size proporzionale - scala separata per larghezza e altezza
        // Sprite originale: 1233x384 (17 colonne x 4 righe, carte 71x96)
        const bgScaleX = width / 71;
        const bgScaleY = height / 96;
        fantasma.style.backgroundSize = (1233 * bgScaleX) + 'px ' + (384 * bgScaleY) + 'px';

        // Background-position per mostrare la carta corretta
        const carta = game.trascinamento.carta;
        const pos = carta.getSpritePosition();
        fantasma.style.backgroundPosition = `${pos.x * bgScaleX}px ${pos.y * bgScaleY}px`;

        // Verifica collisione angolo superiore sinistro con carte delle combinazioni
        verificaCollisioneCombinazioni(e.clientX - offsetXScaled, e.clientY - offsetYScaled, carta);
    }
}

// Verifica se il punto (angolo superiore sinistro del fantasma) tocca il campo di una combinazione
function verificaCollisioneCombinazioni(puntoX, puntoY, cartaTrascinata) {
    // Rimuovi evidenziazione precedente
    if (game.trascinamento.combinazioneTargetEl) {
        game.trascinamento.combinazioneTargetEl.classList.remove('combinazione-target');
        game.trascinamento.combinazioneTargetEl = null;
        game.trascinamento.combinazioneTarget = null;
    }

    // Cerca solo nelle combinazioni del giocatore umano (noi)
    // Un giocatore può attaccare carte solo alle proprie combinazioni
    const tutteCombi = [
        ...game.combinazioniNoi.map(c => ({ comb: c, area: 'noi' }))
    ];

    for (const { comb, area } of tutteCombi) {
        // Trova l'elemento DOM della combinazione
        const containerSel = area === 'noi' ? '#combinazioni-noi' : '#combinazioni-loro';
        const container = $(containerSel);
        const combElements = container.querySelectorAll('.combinazione');

        // Trova l'indice della combinazione
        const combIndex = area === 'noi'
            ? game.combinazioniNoi.indexOf(comb)
            : game.combinazioniLoro.indexOf(comb);

        if (combIndex < 0 || combIndex >= combElements.length) continue;

        const combEl = combElements[combIndex];
        const rect = combEl.getBoundingClientRect();

        // Verifica se il punto e' dentro il campo della combinazione
        if (puntoX >= rect.left && puntoX <= rect.right &&
            puntoY >= rect.top && puntoY <= rect.bottom) {

            // Verifica se la carta trascinata puo' essere aggiunta a questa combinazione
            if (puoAggiungereACombinazione(cartaTrascinata, comb)) {
                // Evidenzia l'intera combinazione
                combEl.classList.add('combinazione-target');
                game.trascinamento.combinazioneTargetEl = combEl;
                game.trascinamento.combinazioneTarget = comb;
                return;
            }
        }
    }
}

function onMouseUp(e) {
    if (!game.trascinamento) return;

    const { carta, elemento, moved, fantasma, combinazioneTargetEl, combinazioneTarget } = game.trascinamento;

    // Cattura posizione fantasma prima di rimuoverlo (usata come origine animazione)
    const fantasmaRect = fantasma ? fantasma.getBoundingClientRect() : null;
    if (fantasma) {
        fantasma.remove();
    }

    // Rimuovi evidenziazione combinazione target
    if (combinazioneTargetEl) {
        combinazioneTargetEl.classList.remove('combinazione-target');
    }

    // Ripristina la visibilita' dell'elemento originale
    elemento.style.visibility = '';
    elemento.classList.remove('trascinando');

    if (!moved) {
        // Click semplice - seleziona/deseleziona
        toggleSelezioneCarta(carta);
    } else {
        // Fine trascinamento - controlla dove e' stata rilasciata
        if (combinazioneTarget) {
            // Rilasciata su una combinazione valida - aggiungi la carta
            aggiungiCartaACombinazione(carta, combinazioneTarget);
        } else {
            const rect = $('#scarti-container').getBoundingClientRect();
            if (e.clientX >= rect.left && e.clientX <= rect.right &&
                e.clientY >= rect.top && e.clientY <= rect.bottom) {
                // Rilasciata sugli scarti
                scartaCarta(carta, fantasmaRect);
            } else {
                // Verifica se rilasciata su un'altra carta nella mano per riordinare
                const cartaDestEl = document.elementFromPoint(e.clientX, e.clientY)?.closest('.carta');
                if (cartaDestEl && cartaDestEl !== elemento) {
                    const cartaDestId = parseInt(cartaDestEl.dataset.cartaId);
                    const cartaDest = trovaCarta(cartaDestId);
                    if (cartaDest && game.giocatori[0].carte.includes(cartaDest)) {
                        // Riordina: sposta la carta trascinata nella posizione della carta destinazione
                        riordinaCartaMano(carta, cartaDest);
                    } else {
                        render();
                    }
                } else {
                    // Rilasciata altrove - rimetti a posto
                    render();
                }
            }
        }
    }

    game.trascinamento = null;
}

function onRightClick(e) {
    e.preventDefault();

    const cartaEl = e.target.closest('.carta');
    if (!cartaEl) return;

    const cartaId = parseInt(cartaEl.dataset.cartaId);
    const carta = trovaCarta(cartaId);

    if (carta && game.giocatori[0].carte.includes(carta)) {
        // Click destro - scarta direttamente
        if (game.haPescato) {
            scartaCarta(carta);
        }
    }
}

function onTouchStart(e) {
    if (game.fase === 'finito') return;

    const touch = e.touches[0];
    const cartaEl = document.elementFromPoint(touch.clientX, touch.clientY)?.closest('.carta');
    if (!cartaEl) return;

    const cartaId = parseInt(cartaEl.dataset.cartaId);
    const carta = trovaCarta(cartaId);

    // preventDefault solo per carte in mano: le carte nelle combinazioni
    // non devono bloccare il click sintetico che gestisce depositaCombinazione
    if (carta && game.giocatori[0].carte.includes(carta)) {
        e.preventDefault();
        game.trascinamento = {
            carta: carta,
            elemento: cartaEl,
            startX: touch.clientX,
            startY: touch.clientY,
            moved: false
        };
    }
}

function onTouchMove(e) {
    if (!game.trascinamento) return;

    const touch = e.touches[0];
    const dx = touch.clientX - game.trascinamento.startX;
    const dy = touch.clientY - game.trascinamento.startY;

    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
        game.trascinamento.moved = true;

        // Crea il fantasma se non esiste ancora
        if (!game.trascinamento.fantasma) {
            const carta = game.trascinamento.carta;
            const elemento = game.trascinamento.elemento;
            const rect = elemento.getBoundingClientRect();

            // Calcola l'offset del touch rispetto all'angolo superiore sinistro della carta renderizzata
            game.trascinamento.offsetX = touch.clientX - rect.left;
            game.trascinamento.offsetY = touch.clientY - rect.top;

            // Salva dimensioni iniziali della carta renderizzata
            game.trascinamento.widthIniziale = rect.width;
            game.trascinamento.heightIniziale = rect.height;

            // Crea un elemento fantasma per il trascinamento
            const fantasma = document.createElement('div');
            fantasma.style.position = 'fixed';
            fantasma.style.zIndex = '50000';
            fantasma.style.pointerEvents = 'none';
            fantasma.style.boxShadow = '5px 5px 20px rgba(0,0,0,0.5)';
            fantasma.style.backgroundImage = 'url(images/scala40/conjollyselplus.png)';
            fantasma.style.borderRadius = '5px';

            // Dimensioni iniziali (stesse della carta renderizzata)
            fantasma.style.width = rect.width + 'px';
            fantasma.style.height = rect.height + 'px';

            // Background-size proporzionale - scala separata per larghezza e altezza
            // Sprite originale: 1233x384 (17 colonne x 4 righe, carte 71x96)
            const bgScaleX = rect.width / 71;
            const bgScaleY = rect.height / 96;
            fantasma.style.backgroundSize = (1233 * bgScaleX) + 'px ' + (384 * bgScaleY) + 'px';

            // Posizione sprite della carta usando getSpritePosition
            const pos = carta.getSpritePosition();
            fantasma.style.backgroundPosition = `${pos.x * bgScaleX}px ${pos.y * bgScaleY}px`;

            document.body.appendChild(fantasma);
            game.trascinamento.fantasma = fantasma;

            // Nascondi l'elemento originale
            elemento.style.visibility = 'hidden';
        }

        const fantasma = game.trascinamento.fantasma;
        const widthIniziale = game.trascinamento.widthIniziale;
        const heightIniziale = game.trascinamento.heightIniziale;

        // Scala: 1.0 = dimensione originale
        // Le carte nelle combinazioni sono scale 0.73, come quelle del giocatore
        let scala = 1.0;

        // Dimensioni carta
        const width = widthIniziale * scala;
        const height = heightIniziale * scala;

        // Posiziona il fantasma seguendo il touch, mantenendo l'offset relativo
        const offsetXScaled = game.trascinamento.offsetX * scala;
        const offsetYScaled = game.trascinamento.offsetY * scala;

        fantasma.style.width = width + 'px';
        fantasma.style.height = height + 'px';
        fantasma.style.left = (touch.clientX - offsetXScaled) + 'px';
        fantasma.style.top = (touch.clientY - offsetYScaled) + 'px';

        // Background-size proporzionale - scala separata per larghezza e altezza
        // Sprite originale: 1233x384 (17 colonne x 4 righe, carte 71x96)
        const bgScaleX = width / 71;
        const bgScaleY = height / 96;
        fantasma.style.backgroundSize = (1233 * bgScaleX) + 'px ' + (384 * bgScaleY) + 'px';

        // Background-position per mostrare la carta corretta
        const carta = game.trascinamento.carta;
        const pos = carta.getSpritePosition();
        fantasma.style.backgroundPosition = `${pos.x * bgScaleX}px ${pos.y * bgScaleY}px`;

        // Verifica collisione angolo superiore sinistro con carte delle combinazioni
        verificaCollisioneCombinazioni(touch.clientX - offsetXScaled, touch.clientY - offsetYScaled, carta);
    }
}

function onTouchEnd(e) {
    if (!game.trascinamento) return;

    const { carta, elemento, moved, fantasma, combinazioneTargetEl, combinazioneTarget } = game.trascinamento;

    // Cattura posizione fantasma prima di rimuoverlo (usata come origine animazione)
    const fantasmaRect = fantasma ? fantasma.getBoundingClientRect() : null;
    if (fantasma) {
        fantasma.remove();
    }

    // Rimuovi evidenziazione combinazione target
    if (combinazioneTargetEl) {
        combinazioneTargetEl.classList.remove('combinazione-target');
    }

    // Ripristina la visibilita' dell'elemento originale
    elemento.style.visibility = '';
    elemento.classList.remove('trascinando');

    if (!moved) {
        toggleSelezioneCarta(carta);
    } else {
        // Fine trascinamento - controlla dove e' stata rilasciata
        if (combinazioneTarget) {
            // Rilasciata su una combinazione valida - aggiungi la carta
            aggiungiCartaACombinazione(carta, combinazioneTarget);
        } else {
            const touch = e.changedTouches[0];
            const rect = $('#scarti-container').getBoundingClientRect();
            if (touch.clientX >= rect.left && touch.clientX <= rect.right &&
                touch.clientY >= rect.top && touch.clientY <= rect.bottom) {
                scartaCarta(carta, fantasmaRect);
            } else {
                render();
            }
        }
    }

    game.trascinamento = null;
}

function trovaCarta(id) {
    // Cerca in tutte le posizioni
    for (const g of game.giocatori) {
        const carta = g.carte.find(c => c.id === id);
        if (carta) return carta;
    }

    let carta = game.mazzo.find(c => c.id === id);
    if (carta) return carta;

    carta = game.scarti.find(c => c.id === id);
    if (carta) return carta;

    for (const poz of game.pozzetti) {
        carta = poz.find(c => c.id === id);
        if (carta) return carta;
    }

    return null;
}

// ============================================================================
// MODALI
// ============================================================================

function mostraModal(id) {
    $('#schermo').style.display = 'block';
    $('#' + id).style.display = 'block';
    if (id === 'modal-nuova' && typeof _ripristinaPrefsModal === 'function') {
        _ripristinaPrefsModal();
    }
}

function chiudiModals() {
    $('#schermo').style.display = 'none';
    $$('.modal').forEach(m => m.classList.remove('trasparente'));
    $$('.modal').forEach(m => m.style.display = 'none');
}

// Pulsante NUOVA: chiede conferma solo se c'è davvero una partita da abbandonare.
// A partita finita il modale di fine ha già offerto "NUOVA PARTITA", e a mano
// non ancora giocata non c'è nulla da perdere: in entrambi i casi si salta oltre.
function richiediNuovaPartita() {
    // Partita conclusa: si riparte con un reload, che rinnova i banner delle
    // sidebar e fa valutare l'interstitial. Al ritorno init() riapre modal-nuova.
    if (game.fase === 'finito') {
        _riavviaPerNuovaPartita();
        return;
    }
    // Mano non ancora giocata: niente da abbandonare, si va diritti alla scelta.
    if (!game.storia || game.storia.length === 0) {
        mostraModal('modal-nuova');
        return;
    }
    mostraModal('modal-conferma-nuova');

    // Stesso schema del banner di fine mano: absolute con top negativo, quindi
    // il banner sta SOPRA il modale e l'offset è la sua altezza più il margine.
    if (typeof setupAmazonFinishBanner === 'function') {
        const modalEl = $('#modal-conferma-nuova');
        // Questo modale è basso (~200px): centrato lascerebbe sopra meno dei 300px
        // del banner, che sborderebbe dal campo. Spostato sotto il centro come il
        // modale di fine mano.
        modalEl.style.top = '64%';
        const bannerH = 300;
        const bannerW = modalEl.offsetWidth;
        setupAmazonFinishBanner('modal-conferma-nuova', {
            modalStyle: { overflow: 'visible' },
            applyModalTop: false,
            bannerHeight: bannerH,
            bannerWidth: bannerW,
            bannerTopOffset: bannerH + 15,
            leftOffset: 0
        });
    }
}

// Finestre info giocatore (popup browser separati)
// Finestra debug unica (mantiene posizione riutilizzando la stessa finestra)
let debugWindow = null;

function mostraPannelloGiocatore(indiceGiocatore, ruolo, defaultScenario) {
    const giocatore = game.giocatori[indiceGiocatore];
    if (!giocatore || !giocatore.personaggio) return;

    // Se la finestra esiste ed è aperta, RIUTILIZZALA (mantiene posizione!)
    if (debugWindow && !debugWindow.closed) {
        // Aggiorna solo il contenuto senza chiudere/riaprire
        debugWindow.document.open();
        debugWindow.document.write(getGiocatoreHTML(indiceGiocatore, ruolo, defaultScenario));
        debugWindow.document.close();
        // Sposta il focus solo se esplicitamente richiesto o se era minimizzata
        // debugWindow.focus();
        return;
    }

    // Prima apertura: crea la finestra
    const features = 'width=1100,height=700,resizable=yes,scrollbars=yes,menubar=no,toolbar=no,location=no,status=no';
    const win = window.open('', 'BurracoDebug', features);

    if (!win) {
        console.error('Impossibile aprire la finestra (popup bloccato?)');
        alert(t('msg-pop-bloccato'));
        return;
    }

    debugWindow = win;

    // Scrivi il contenuto HTML
    win.document.open();
    win.document.write(getGiocatoreHTML(indiceGiocatore, ruolo, defaultScenario));
    win.document.close();

    // Togli il focus dal popup per restituirlo al gioco
    win.blur();
}

// Aggiorna il contenuto della finestra debug già aperta

function _isAttaccabileAdAvversario(carta, combo) {
    return window.isCartaAttaccabileACombo(carta, combo);
}

// calcolaScoreOpz → spostato in burraco-core.js
// (tutto il blocco da qui fino a scegliBestOpzioneAI inclusa è nel core)
// ============================================================================
// SISTEMA MESSAGGI DEBUG
// ============================================================================

let messaggioOverlay = null;

function mostraMessaggio(testo, tipo = 'info') {
    // Prova a tradurre se è una chiave, altrimenti usa il testo così com'è
    let msg = testo;
    if (window.currentLang === 'en') {
        const lower = testo.toLowerCase().trim();
        if (lower === 'pescare prima di scartare') msg = window.t('msg-pesca-scarto');
        else if (lower === 'pescare prima di attaccare') msg = window.t('msg-pesca-attacco');
        else if (lower === 'non puoi scartare la carta appena pescata dagli scarti') msg = window.t('msg-scarto-vietato');
        else if (lower === 'serve almeno un burraco per chiudere') msg = window.t('msg-serve-burraco');
        else if (lower === 'tieni una carta da scartare per chiudere') msg = window.t('msg-tieni-scarto');
        else if (lower === 'mazzo quasi esaurito! ultimo turno!') msg = window.t('msg-mazzo-quasi-finito');
        else {
            // Se non è una delle frasi fisse, prova a vedere se è già una chiave
            msg = window.t(testo);
        }
    }

    console.log('📢 mostraMessaggio() - Lingua:', window.currentLang, '| Input:', testo, '| Output:', msg);
    // Crea l'overlay se non esiste
    if (!messaggioOverlay) {
        console.log('📢 Creando nuovo overlay...');
        messaggioOverlay = document.createElement('div');
        messaggioOverlay.id = 'debug-messaggio-overlay';
        messaggioOverlay.style.cssText = `
            position: fixed;
            bottom: 0;
            left: 0;
            right: 0;
            padding: 15px;
            text-align: center;
            font-size: 18px;
            font-weight: bold;
            z-index: 10000;
            background: ${tipo === 'info' ? '#2196F3' : '#f44336'};
            color: white;
            box-shadow: 0 2px 10px rgba(0,0,0,0.3);
        `;
        document.body.appendChild(messaggioOverlay);
        console.log('📢 Overlay creato e aggiunto al body');
    }

    messaggioOverlay.textContent = msg;
    messaggioOverlay.style.display = 'block';
    messaggioOverlay.style.background = tipo === 'info' ? '#2196F3' : '#f44336';
    console.log('📢 Overlay aggiornato. Display:', messaggioOverlay.style.display);
    console.log('📢 Overlay elemento:', messaggioOverlay);
}

function nascondiMessaggio() {
    if (messaggioOverlay) {
        messaggioOverlay.style.display = 'none';
    }
}

// Costruisce il modale di configurazione automa e lo inietta nel DOM
function _buildAutomaConfigModal() {
    var modalEl = document.getElementById('modal-automa-config');
    if (!modalEl) return;

    var modalita = document.querySelector('input[name="modalita"]:checked');
    var is2v2 = !modalita || modalita.value !== '1v1';

    var cfg = {
        modoPersonaggi: 'casuale',
        sq0Id: 'paolo', sq1Id: 'giuseppe',
        bottomId: 'paolo', topId: 'francesca', leftId: 'giuseppe', rightId: 'teresa',
        mazziere: 'casuale', mazzierePosizione: 0,
        delay: 1500, maxPartite: 0
    };
    try {
        var raw = localStorage.getItem('burraco_automa_config');
        if (raw) Object.assign(cfg, JSON.parse(raw));
    } catch (e) {}

    function persOpts(selectedId) {
        return PERSONAGGI.map(function(p) {
            return '<option value="' + p.id + '"' + (p.id === selectedId ? ' selected' : '') + '>' + p.nome + '</option>';
        }).join('');
    }

    function posOpts(selVal) {
        // In 1v1 la sedia 1 e' in alto, non a sinistra (vedi creaGiocatori).
        var defs = [
            [0, '↓ Basso (Noi)'],
            [1, is2v2 ? '← Sinistra (Loro)' : '↑ Alto (Loro)']
        ];
        if (is2v2) { defs.push([2, '↑ Alto (Noi)']); defs.push([3, '→ Destra (Loro)']); }
        return defs.map(function(d) {
            return '<option value="' + d[0] + '"' + (d[0] == selVal ? ' selected' : '') + '>' + d[1] + '</option>';
        }).join('');
    }

    var si = 'background:#1a4a2a;color:#fff;border:1px solid #6b9b7a;border-radius:4px;padding:2px 6px;font-size:12px';
    var chk = function(v, ref) { return v === ref ? ' checked' : ''; };
    var nodisp = 'display:none';

    var topRow = is2v2
        ? '<div style="display:flex;align-items:center;gap:6px;margin-bottom:4px"><span style="color:#8cf;font-size:12px;min-width:84px">↑ Alto:</span><select id="ac-top" style="' + si + '">' + persOpts(cfg.topId) + '</select></div>'
        : '';
    var rightRow = is2v2
        ? '<div style="display:flex;align-items:center;gap:6px"><span style="color:#fc8;font-size:12px;min-width:84px">→ Destra:</span><select id="ac-right" style="' + si + '">' + persOpts(cfg.rightId) + '</select></div>'
        : '';
    var squadraNoi  = is2v2 ? 'Noi (↓↑)' : 'Tu (↓)';
    var squadraLoro = is2v2 ? 'Loro (←→)' : 'Avversario (↑)';
    var engNoi      = is2v2 ? 'Squadra Noi:' : 'Tu:';
    var engLoro     = is2v2 ? 'Squadra Loro:' : 'Avversario:';

    modalEl.innerHTML =
        '<h2 style="color:#8cf;font-size:16px;margin:0 0 12px;text-align:center">Configurazione Automa</h2>' +
        '<div class="modal-content" style="max-height:calc(90vh - 130px);overflow-y:auto">' +

        '<fieldset style="border:1px solid #456;border-radius:6px;padding:8px 12px;margin-bottom:10px">' +
        '<legend style="color:#aaa;font-size:11px;padding:0 4px;text-transform:uppercase">Personaggi</legend>' +
        '<label style="display:block;color:#ccc;font-size:13px;margin-bottom:5px"><input type="radio" name="ac-pers" value="casuale"' + chk(cfg.modoPersonaggi,'casuale') + '> Casuali (variati ogni partita)</label>' +
        '<label style="display:block;color:#ccc;font-size:13px;margin-bottom:4px"><input type="radio" name="ac-pers" value="perSquadra"' + chk(cfg.modoPersonaggi,'perSquadra') + '> Per squadra:</label>' +
        '<div id="ac-div-squadra" style="padding-left:18px;margin-bottom:6px;' + (cfg.modoPersonaggi === 'perSquadra' ? '' : nodisp) + '">' +
            '<div style="display:flex;align-items:center;gap:8px;margin-bottom:4px"><span style="color:#8cf;font-size:12px;min-width:90px">' + squadraNoi + ':</span><select id="ac-sq0" style="' + si + '">' + persOpts(cfg.sq0Id) + '</select></div>' +
            '<div style="display:flex;align-items:center;gap:8px"><span style="color:#fc8;font-size:12px;min-width:90px">' + squadraLoro + ':</span><select id="ac-sq1" style="' + si + '">' + persOpts(cfg.sq1Id) + '</select></div>' +
        '</div>' +
        '<label style="display:block;color:#ccc;font-size:13px;margin-bottom:4px"><input type="radio" name="ac-pers" value="individuali"' + chk(cfg.modoPersonaggi,'individuali') + '> Individuali:</label>' +
        '<div id="ac-div-indiv" style="padding-left:18px;margin-bottom:4px;' + (cfg.modoPersonaggi === 'individuali' ? '' : nodisp) + '">' +
            '<div style="display:flex;align-items:center;gap:6px;margin-bottom:4px"><span style="color:#8cf;font-size:12px;min-width:84px">↓ Basso:</span><select id="ac-bottom" style="' + si + '">' + persOpts(cfg.bottomId) + '</select></div>' +
            topRow +
            '<div style="display:flex;align-items:center;gap:6px;margin-bottom:4px"><span style="color:#fc8;font-size:12px;min-width:84px">' + (is2v2 ? '← Sinistra' : '↑ Alto') + ':</span><select id="ac-left" style="' + si + '">' + persOpts(cfg.leftId) + '</select></div>' +
            rightRow +
        '</div>' +
        '</fieldset>' +

        (function() {
            var engines = typeof window._getAvailableEngines === 'function' ? window._getAvailableEngines() : [{ id: 'A', nome: 'Motore A' }];
            var engOpts = function(selId) { return engines.map(function(e) { return '<option value="' + e.id + '"' + (e.id === selId ? ' selected' : '') + '>' + e.nome + '</option>'; }).join(''); };
            return '<fieldset style="border:1px solid #456;border-radius:6px;padding:8px 12px;margin-bottom:10px">' +
            '<legend style="color:#aaa;font-size:11px;padding:0 4px;text-transform:uppercase">Motori AI</legend>' +
            '<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px"><span style="color:#8cf;font-size:12px;min-width:90px">' + engNoi + '</span><select id="ac-eng-noi" style="' + si + '">' + engOpts(cfg.engineNoi || 'A') + '</select></div>' +
            '<div style="display:flex;align-items:center;gap:8px"><span style="color:#fc8;font-size:12px;min-width:90px">' + engLoro + '</span><select id="ac-eng-loro" style="' + si + '">' + engOpts(cfg.engineLoro || 'A') + '</select></div>' +
            '</fieldset>';
        })() +

        '<fieldset style="border:1px solid #456;border-radius:6px;padding:8px 12px;margin-bottom:10px">' +
        '<legend style="color:#aaa;font-size:11px;padding:0 4px;text-transform:uppercase">Mazziere</legend>' +
        '<label style="display:block;color:#ccc;font-size:13px;margin-bottom:5px"><input type="radio" name="ac-maz" value="casuale"' + chk(cfg.mazziere,'casuale') + '> Casuale ogni partita</label>' +
        '<div style="display:flex;align-items:center;gap:8px;margin-bottom:5px"><label style="color:#ccc;font-size:13px;white-space:nowrap"><input type="radio" name="ac-maz" value="fisso"' + chk(cfg.mazziere,'fisso') + '> Fisso:</label><select id="ac-maz-pos" style="' + si + '">' + posOpts(cfg.mazzierePosizione) + '</select></div>' +
        '<div style="display:flex;align-items:center;gap:8px"><label style="color:#ccc;font-size:13px;white-space:nowrap"><input type="radio" name="ac-maz" value="rotazione"' + chk(cfg.mazziere,'rotazione') + '> Rotazione da:</label><select id="ac-maz-rot" style="' + si + '">' + posOpts(cfg.mazzierePosizione) + '</select></div>' +
        '</fieldset>' +

        '<div style="display:flex;gap:12px;margin-bottom:4px">' +
        '<div style="flex:1"><div style="color:#aaa;font-size:11px;text-transform:uppercase;margin-bottom:4px">Velocità</div>' +
        '<select id="ac-delay" style="' + si + ';width:100%">' +
        '<option value="500"' + (cfg.delay==500?' selected':'') + '>Veloce (0.5s)</option>' +
        '<option value="1000"' + (cfg.delay==1000?' selected':'') + '>Normale (1s)</option>' +
        '<option value="1500"' + (cfg.delay==1500?' selected':'') + '>Lenta (1.5s)</option>' +
        '<option value="3000"' + (cfg.delay==3000?' selected':'') + '>Molto lenta (3s)</option>' +
        '</select></div>' +
        '<div style="flex:1"><div style="color:#aaa;font-size:11px;text-transform:uppercase;margin-bottom:4px">Max partite</div>' +
        '<select id="ac-max" style="' + si + ';width:100%">' +
        '<option value="0"'    + (cfg.maxPartite==0?   ' selected':'') + '>Illimitate</option>' +
        '<option value="10"'   + (cfg.maxPartite==10?  ' selected':'') + '>10</option>' +
        '<option value="50"'   + (cfg.maxPartite==50?  ' selected':'') + '>50</option>' +
        '<option value="100"'  + (cfg.maxPartite==100? ' selected':'') + '>100</option>' +
        '<option value="200"'  + (cfg.maxPartite==200? ' selected':'') + '>200</option>' +
        '<option value="1000"' + (cfg.maxPartite==1000?' selected':'') + '>1000</option>' +
        '<option value="custom"' + (cfg.maxPartite>0 && [10,50,100,200,1000].indexOf(cfg.maxPartite)<0?' selected':'') + '>Personalizzato…</option>' +
        '</select>' +
        '<input id="ac-max-custom" type="number" min="1" max="9999" placeholder="N. partite"' +
        ' style="' + si + ';width:100%;margin-top:4px;display:' + (cfg.maxPartite>0 && [10,50,100,200,1000].indexOf(cfg.maxPartite)<0?'block':'none') + '"' +
        ' value="' + (cfg.maxPartite>0 && [10,50,100,200,1000].indexOf(cfg.maxPartite)<0?cfg.maxPartite:'') + '">' +
        '</div>' +
        '</div>' +
        '<label style="display:flex;align-items:center;gap:8px;color:#fc8;font-size:13px;margin-top:10px;cursor:pointer">' +
        '<input type="checkbox" id="ac-fast"' + (cfg.fastMode?' checked':'') + ' style="width:16px;height:16px;cursor:pointer"> ' +
        'Fast mode (senza UI — solo contatore)</label>' +
        '<label style="display:flex;align-items:center;gap:8px;color:#adf;font-size:13px;margin-top:8px;cursor:pointer">' +
        '<input type="checkbox" id="ac-seeddb"' + (cfg.useSeedDb?' checked':'') + ' style="width:16px;height:16px;cursor:pointer"> ' +
        'Usa database mazzi deterministico (1000 seed fissi)</label>' +
        '</div>' +  // end modal-content

        '<div style="display:flex;gap:10px;justify-content:center;margin-top:14px;flex-wrap:wrap">' +
        '<button id="ac-annulla" class="btn-modal" style="background:rgba(0,0,0,0.3);color:#aaa;border-color:#555;padding:8px 20px;font-size:14px">ANNULLA</button>' +
        '<button id="ac-avvia"   class="btn-modal" style="padding:8px 24px;font-size:14px">AVVIA</button>' +
        '<button id="ac-scan"    class="btn-modal" style="background:rgba(80,40,0,0.5);color:#fc8;border-color:#a84;padding:8px 20px;font-size:14px" title="Scan automatico di tutti i parametri del Motore B">SCAN B</button>' +
        '</div>';

    // Toggle show/hide personaggi sub-sections
    modalEl.querySelectorAll('input[name="ac-pers"]').forEach(function(r) {
        r.addEventListener('change', function() {
            var divS = modalEl.querySelector('#ac-div-squadra');
            var divI = modalEl.querySelector('#ac-div-indiv');
            if (divS) divS.style.display = this.value === 'perSquadra'  ? '' : 'none';
            if (divI) divI.style.display = this.value === 'individuali' ? '' : 'none';
        });
    });

    // Toggle input personalizzato per max partite
    var acMax = modalEl.querySelector('#ac-max');
    var acMaxCustom = modalEl.querySelector('#ac-max-custom');
    if (acMax && acMaxCustom) {
        acMax.addEventListener('change', function() {
            acMaxCustom.style.display = this.value === 'custom' ? 'block' : 'none';
            if (this.value === 'custom') acMaxCustom.focus();
        });
    }

    // Sync fisso/rotazione position selects
    var mazPos = modalEl.querySelector('#ac-maz-pos');
    var mazRot = modalEl.querySelector('#ac-maz-rot');
    if (mazPos && mazRot) {
        mazPos.addEventListener('change', function() { mazRot.value = this.value; });
        mazRot.addEventListener('change', function() { mazPos.value = this.value; });
    }

    modalEl.querySelector('#ac-annulla').addEventListener('click', function() { chiudiModals(); });
    modalEl.querySelector('#ac-avvia').addEventListener('click', function() {
        var config = _leggiConfigAutoma(modalEl);
        try { localStorage.setItem('burraco_automa_config', JSON.stringify(config)); } catch (e) {}
        chiudiModals();
        if (typeof avviaAutoma === 'function') avviaAutoma(config);
    });
    modalEl.querySelector('#ac-scan').addEventListener('click', function() {
        var config = _leggiConfigAutoma(modalEl);
        try { localStorage.setItem('burraco_automa_config', JSON.stringify(config)); } catch (e) {}
        chiudiModals();
        if (typeof window._avviaScan === 'function') window._avviaScan(config);
    });
}

function _leggiConfigAutoma(modalEl) {
    function v(id)   { var el = modalEl.querySelector('#' + id); return el ? el.value : null; }
    function rad(nm) { var el = modalEl.querySelector('input[name="' + nm + '"]:checked'); return el ? el.value : null; }
    var pos = parseInt(v('ac-maz-pos') || v('ac-maz-rot') || '0');
    return {
        modoPersonaggi:     rad('ac-pers')       || 'casuale',
        sq0Id:              v('ac-sq0')           || 'paolo',
        sq1Id:              v('ac-sq1')           || 'giuseppe',
        bottomId:           v('ac-bottom')        || 'paolo',
        topId:              v('ac-top')            || 'francesca',
        leftId:             v('ac-left')           || 'giuseppe',
        rightId:            v('ac-right')          || 'teresa',
        mazziere:           rad('ac-maz')         || 'casuale',
        mazzierePosizione:  isNaN(pos) ? 0 : pos,
        delay:              parseInt(v('ac-delay') || '1500'),
        maxPartite:         (function() {
            var sel = v('ac-max') || '0';
            if (sel === 'custom') { var n = parseInt((modalEl.querySelector('#ac-max-custom')||{}).value||'0'); return n > 0 ? n : 0; }
            return parseInt(sel);
        })(),
        fastMode:           !!(modalEl.querySelector('#ac-fast')   || {}).checked,
        useSeedDb:          !!(modalEl.querySelector('#ac-seeddb') || {}).checked,
        engineNoi:          v('ac-eng-noi')  || 'A',
        engineLoro:         v('ac-eng-loro') || 'A'
    };
}

window._chiudiFastCounter = function () {
    var el = document.getElementById('fast-counter');
    if (el) el.style.display = 'none';
};

window._aggiornaTurnoFast = function () {
    var el = document.getElementById('fast-counter');
    if (!el) return;
    var s = window._automaStats || {};
    var hasDati = (s.partite || 0) > 0;
    var running = game.fastMode;
    if (!running && !hasDati) { el.style.display = 'none'; return; }
    el.style.display = 'flex';

    var maxPart = (game.automaConfig && game.automaConfig.maxPartite) || 0;
    var bn = s.burracosNoi  || { puliti: 0, semipuliti: 0, sporchi: 0 };
    var bl = s.burracosLoro || { puliti: 0, semipuliti: 0, sporchi: 0 };
    var avgNoi  = s.partite ? Math.round((s.puntiTotNoi  || 0) / s.partite) : 0;
    var avgLoro = s.partite ? Math.round((s.puntiTotLoro || 0) / s.partite) : 0;

    var row = function(label, vNoi, vLoro, cNoi, cLoro) {
        cNoi  = cNoi  || '#fff';
        cLoro = cLoro || '#fff';
        return '<tr>' +
            '<td style="color:#aaa;padding:2px 10px 2px 0;font-size:12px;text-align:right">' + label + '</td>' +
            '<td style="color:' + cNoi  + ';padding:2px 12px 2px 0;font-size:13px;font-weight:bold">' + vNoi  + '</td>' +
            '<td style="color:' + cLoro + ';padding:2px 0;font-size:13px;font-weight:bold">' + vLoro + '</td>' +
            '</tr>';
    };

    var partitaNum, partiteStr;
    if (running) {
        partitaNum = (s.partite || 0) + 1;
        partiteStr = maxPart > 0 ? partitaNum + ' / ' + maxPart : String(partitaNum);
    } else {
        partiteStr = String(s.partite || 0) + (maxPart > 0 ? ' / ' + maxPart : '');
    }

    var sc = window._scanState || {};
    var scanBar = (running && sc.running)
        ? '<div style="font-size:11px;color:#fc8;margin-bottom:4px">SCAN ' + sc.done + ' / ' + sc.total +
          ' &nbsp;—&nbsp; <b>' + sc.currentParam + '</b> = ' + sc.currentValue + '</div>'
        : '';
    var titolo = running
        ? scanBar +
          '<div style="font-size:22px;font-weight:bold;color:#8cf;margin-bottom:4px">Partita ' + partiteStr + '</div>' +
          '<div style="font-size:13px;color:#ccc;margin-bottom:10px">Turno ' + (game.turno || 0) + ' &nbsp;|&nbsp; Mazzo: ' + (game.mazzo ? game.mazzo.length : '?') + '</div>'
        : '<div style="font-size:16px;font-weight:bold;color:#4f4;margin-bottom:8px">' +
          (sc.running === false && sc.total > 0 ? 'Scan completato &mdash; ' + sc.total + ' test' : 'Simulazione terminata &mdash; ' + (s.partite || 0) + ' partite') +
          '</div>';

    var btnLabel = running ? 'FERMA' : 'CHIUDI';
    var btnColor = running ? '#f88' : '#8cf';
    var seedDbActive = !!(game.automaConfig && game.automaConfig.useSeedDb);
    var logCount = (window._automaLog || []).length;
    var bsty = 'padding:5px 16px;border-radius:6px;cursor:pointer;font-size:12px;border:1px solid';

    var pannelloSalva = (!running && seedDbActive)
        ? '<textarea id="fc-desc" rows="2" placeholder="Nota descrittiva (es: premioScala=40)..." style="width:100%;margin-top:10px;background:rgba(0,0,0,0.5);color:#fff;border:1px solid #4a4;border-radius:4px;padding:4px 8px;font-size:12px;resize:vertical;box-sizing:border-box"></textarea>' +
          '<div style="display:flex;gap:8px;margin-top:6px;justify-content:center;flex-wrap:wrap">' +
          '<button id="fc-salva" style="' + bsty + ' #4a4;background:rgba(0,80,0,0.5);color:#4f4">SALVA</button>' +
          '<button id="fast-counter-btn" style="' + bsty + ' #4a4;background:rgba(0,0,0,0.4);color:' + btnColor + '">' + btnLabel + '</button>' +
          '</div>'
        : '<button id="fast-counter-btn" style="margin-top:8px;padding:6px 28px;background:rgba(0,0,0,0.4);color:' + btnColor + ';border:1px solid #4a4;border-radius:6px;cursor:pointer;font-size:13px">' + btnLabel + '</button>';

    el.innerHTML = titolo +
        '<table style="border-collapse:collapse;margin-bottom:8px">' +
        '<tr><th style="color:#888;font-size:11px;font-weight:normal;text-align:right;padding-right:10px"></th>' +
        '<th style="color:#8cf;font-size:11px;font-weight:normal;padding-right:12px">NOI</th>' +
        '<th style="color:#fc8;font-size:11px;font-weight:normal">LORO</th></tr>' +
        row('Vittorie',      s.vittorieNoi || 0,  s.vittorieLoro || 0,  '#4f4', '#f88') +
        row('Pareggi',       s.pareggi || 0,      s.pareggi || 0,       '#aaa', '#aaa') +
        row('Punti medi',    avgNoi,               avgLoro) +
        row('Burr. puliti',  bn.puliti,            bl.puliti,            '#8df', '#8df') +
        row('Burr. semip.',  bn.semipuliti,        bl.semipuliti) +
        row('Burr. sporchi', bn.sporchi,           bl.sporchi) +
        row('Pozzetti',      s.pozzettiNoi || 0,   s.pozzettiLoro || 0) +
        row('Chiusure',      s.chiusureNoi || 0,   s.chiusureLoro || 0) +
        '</table>' +
        '<div style="font-size:11px;color:#777;margin-bottom:4px">Mazzo esaurito: ' + (s.mazzoEsaurito || 0) + '</div>' +
        pannelloSalva;

};

window.aggiornaAutomaBanner = function () {
    var banner = document.getElementById('automa-banner');
    if (!banner) return;
    var s = window._automaStats || {};
    var hasDati = (s.partite || 0) > 0;
    if (game.fastMode || (!game.autoRun && !hasDati)) { banner.style.display = 'none'; return; }
    banner.style.display = 'block';
    var bn = s.burracosNoi  || { puliti: 0, semipuliti: 0, sporchi: 0 };
    var bl = s.burracosLoro || { puliti: 0, semipuliti: 0, sporchi: 0 };
    var avgNoi  = s.partite ? Math.round((s.puntiTotNoi  || 0) / s.partite) : 0;
    var avgLoro = s.partite ? Math.round((s.puntiTotLoro || 0) / s.partite) : 0;
    var btnLabel = game.autoRun ? '<span style="color:#f88">[FERMA]</span>' : '<span style="color:#8cf">[CHIUDI]</span>';
    banner.innerHTML =
        (game.autoRun ? 'AUTOMA' : '<b>TERMINATO</b>') +
        ': <b>' + (s.partite || 0) + '</b> part. &nbsp;|&nbsp; ' +
        'V Noi <span style="color:#4f4">' + (s.vittorieNoi  || 0) + '</span> / ' +
        'V Loro <span style="color:#f88">' + (s.vittorieLoro || 0) + '</span> / ' +
        'Pari <span style="color:#aaa">' + (s.pareggi || 0) + '</span>' +
        ' &nbsp;|&nbsp; <span style="color:#aaa">Avg: Noi ' + avgNoi + ' / Loro ' + avgLoro + '</span>' +
        '<br><span style="font-size:11px;color:#aaa">' +
        'Burr.Noi: P:' + bn.puliti + '/S:' + bn.semipuliti + '/X:' + bn.sporchi + ' &nbsp; ' +
        'Burr.Loro: P:' + bl.puliti + '/S:' + bl.semipuliti + '/X:' + bl.sporchi + ' &nbsp; ' +
        'Pozz. Noi:' + (s.pozzettiNoi || 0) + ' / Loro:' + (s.pozzettiLoro || 0) + ' &nbsp; ' +
        'Mazzo es.:' + (s.mazzoEsaurito || 0) +
        '</span>' +
        '&nbsp;&nbsp;' + btnLabel;
};

// Event listener per il debug AI
document.addEventListener('keydown', (e) => {
    // SPAZIO: continua l'AI dopo la pausa
    if (game.debugAI && e.code === 'Space' && !game.debugAIContinua) {
        e.preventDefault();
        game.debugAIContinua = true;
    }

    // CTRL+ALT+D: attiva/disattiva modalità debug AI
    if (e.ctrlKey && e.altKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        // Non attivare se stiamo scrivendo in un input
        if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') {
            return;
        }
        game.debugAI = !game.debugAI;
        mostraMessaggio(
            game.debugAI ? 'Debug AI ATTIVATO - Ctrl+Alt+D per disattivare' : 'Debug AI DISATTIVATO',
            'info'
        );
        setTimeout(nascondiMessaggio, 2000);
    }
});

// ============================================================================
// CTRL+ALT+M - MOTORI IN TAVOLA
// ============================================================================
// Pannello di sola lettura: chi e' seduto dove, con quale motore, e cosa
// finirebbe nella riga della mano se la mano finisse adesso. Non tocca niente,
// non serve al gioco: serve a rispondere a "ma il motore B lo sta usando
// qualcuno?" senza andare a caccia in console.
//
// Non ricopia nessun dato: legge game.giocatori, chiede i nomi delle sedie a
// _sedieDB() e la descrizione dei motori a _motoriPerSedia(), cioe' esattamente
// le funzioni che poi spediscono. Se un giorno una di quelle cambia, il
// pannello cambia con lei invece di raccontare la versione di ieri.
//
// Il controllo che vale la pena guardare e' la colonna "fn": engineId e'
// l'etichetta che va nel database, la funzione agganciata a g.engine e' quella
// che decide davvero. Se le due non coincidono il database sta registrando una
// bugia, e qui si vede in rosso.
(function () {
    'use strict';

    var ID_PANNELLO = 'pannello-motori';

    function esc(t) {
        return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    // Quale funzione e' agganciata davvero a questa sedia, non quale etichetta.
    function motoreReale(g) {
        if (typeof window.scegliBestOpzioneAI_B === 'function' &&
            g.engine === window.scegliBestOpzioneAI_B) return 'B';
        if (typeof window.scegliBestOpzioneAI === 'function' &&
            g.engine === window.scegliBestOpzioneAI) return 'A';
        return g.engine ? '?' : '-';
    }

    function scostamenti(p) {
        var k, out = [];
        for (k in p) if (p.hasOwnProperty(k)) out.push(esc(k) + ':' + esc(p[k]));
        return out.length ? out.join(' &middot; ')
                          : '<span style="color:#888">tutto di serie</span>';
    }

    // Un identificatore fatto per essere copiato: monospazio, e user-select:all
    // perche' basti un clic a prenderlo tutto. Sono dodici o sedici caratteri
    // base36, e chi li detta a voce confonde 0 con o e 1 con l: si andrebbe a
    // cercare in tabella una riga che non esiste.
    function campoId(nome, valore, assente) {
        var stile = 'font-family:monospace;font-size:12px;color:#fff;background:#000;' +
                    'padding:1px 5px;border-radius:3px;' +
                    '-webkit-user-select:all;user-select:all';
        return '<tr><td style="padding:2px 10px 2px 0;color:#8ad;white-space:nowrap">' + nome +
               '</td><td style="padding:2px 0">' +
               (valore ? '<span style="' + stile + '">' + esc(valore) + '</span>'
                       : '<span style="color:#888">' + assente + '</span>') +
               '</td></tr>';
    }

    function costruisci() {
        var g = (window.game && game.giocatori) || [];
        var sedie = typeof window._sedieDB === 'function' ? window._sedieDB() : [];
        var h = [];

        h.push('<div style="color:#e8d870;font-weight:bold;margin-bottom:8px">Motori in tavola' +
               ' <span style="color:#555;font-size:10px">Ctrl+Alt+M per chiudere</span></div>');

        // Riga di contesto: le stesse cose che finiscono nelle colonne della mano.
        var braccio = game.autoRun ? 'automa (nessun braccio)'
                                   : (game.braccio || '<span style="color:#f66">non estratto</span>');
        h.push('<div style="color:#aaa;margin-bottom:8px">' +
               'modalita\' <b style="color:#fff">' + esc(game.modalita || '?') + '</b>' +
               ' &middot; braccio <b style="color:#fff">' + braccio + '</b>' +
               ' &middot; mazziere <b style="color:#fff">' +
               (game.mazziere === undefined ? '?' : esc(game.mazziere)) + '</b>' +
               ' &middot; seme <b style="color:#fff">' +
               (game._semeUsato == null ? 'nessuno' : esc(game._semeUsato)) + '</b>' +
               '</div>');

        if (!g.length) {
            h.push('<div style="color:#f66">Nessuna partita in corso.</div>');
            return h.join('');
        }

        // ---- il tavolo ----
        h.push('<table style="border-collapse:collapse;width:100%;margin-bottom:10px">');
        h.push('<tr style="color:#8ad;border-bottom:1px solid #444">' +
               '<th style="text-align:left;padding:2px 8px 4px 0">posto</th>' +
               '<th style="text-align:left;padding:2px 8px 4px 0">nome</th>' +
               '<th style="text-align:left;padding:2px 8px 4px 0">sq</th>' +
               '<th style="text-align:left;padding:2px 8px 4px 0">chi</th>' +
               '<th style="text-align:left;padding:2px 8px 4px 0">id</th>' +
               '<th style="text-align:left;padding:2px 8px 4px 0">fn</th>' +
               '<th style="text-align:left;padding:2px 0 4px 0">sedia DB</th></tr>');

        for (var i = 0; i < g.length; i++) {
            var p = g[i];
            var id = p.isUmano ? '-' : (p.engineId || 'A');
            var fn = p.isUmano ? '-' : motoreReale(p);
            // Rosso quando l'etichetta che va nel database e la funzione che
            // decide dicono due cose diverse.
            var col = (id === fn) ? (id === 'B' ? '#e8d870' : '#6f6') : '#f66';
            h.push('<tr style="border-bottom:1px solid #2a2a2a">' +
                   '<td style="padding:3px 8px 3px 0;color:#888">' + i + '</td>' +
                   '<td style="padding:3px 8px 3px 0">' + esc(p.nome || '') + '</td>' +
                   '<td style="padding:3px 8px 3px 0;color:#888">' + esc(p.squadra) + '</td>' +
                   '<td style="padding:3px 8px 3px 0;color:' +
                       (p.isUmano ? '#8cf' : '#aaa') + '">' + (p.isUmano ? 'persona' : 'IA') + '</td>' +
                   '<td style="padding:3px 8px 3px 0;color:' + col + ';font-weight:bold">' + id + '</td>' +
                   '<td style="padding:3px 8px 3px 0;color:' + col + ';font-weight:bold">' + fn + '</td>' +
                   '<td style="padding:3px 0;color:#888">' + esc(sedie[i] || '-') + '</td></tr>');
        }
        h.push('</table>');

        // ---- cosa verrebbe spedito ----
        h.push('<div style="color:#e8d870;margin-bottom:4px">Cosa andrebbe nella riga della mano</div>');
        if (typeof window._motoriPerSedia !== 'function') {
            h.push('<div style="color:#f66;margin-bottom:10px">_motoriPerSedia non disponibile.</div>');
        } else {
            var m = window._motoriPerSedia(), s, vuoto = true;
            for (s in m) if (m.hasOwnProperty(s)) {
                vuoto = false;
                h.push('<div style="margin-bottom:3px"><span style="color:#8ad">' + esc(s) +
                       '</span> <span style="color:#888">' + esc(m[s].v) + '</span> ' +
                       scostamenti(m[s].p) + '</div>');
            }
            if (vuoto) h.push('<div style="color:#888">nessuna sedia di IA</div>');
            h.push('<div style="color:#666;font-size:10px;margin:4px 0 10px 0">' +
                   'Le sedie delle persone restano vuote: nel database sono NULL.</div>');
        }

        // ---- B rispetto ad A, anche quando in tavola non c'e' ----
        var a = window.coeffScoreOpz || {}, b = window.coeffScoreOpzB;
        h.push('<div style="color:#e8d870;margin-bottom:4px">Motore B rispetto ad A</div>');
        if (!b) {
            h.push('<div style="color:#888">Motore B non caricato.</div>');
        } else {
            var d = [], k;
            for (k in b) if (b.hasOwnProperty(k) && b[k] !== a[k])
                d.push(esc(k) + ' <span style="color:#888">' + esc(a[k]) + '&rarr;</span>' + esc(b[k]));
            h.push('<div style="color:#ccc">' +
                   (d.length ? d.length + ' coefficienti: ' + d.join(' &middot; ')
                             : '<span style="color:#f66">identico ad A: l\'esperimento non misura niente</span>') +
                   '</div>');
        }

        // ---- questa mano finira' in tabella? ----
        var st = window.BurracoStats && window.BurracoStats.stato ? window.BurracoStats.stato() : null;
        h.push('<div style="color:#e8d870;margin:10px 0 4px 0">Statistiche</div>');
        if (!st) {
            h.push('<div style="color:#f66">BurracoStats non caricato: questa mano non parte.</div>');
        } else {
            // Stesse condizioni di burraco-game.js e burraco-stats.js: senza
            // raccolta non parte niente; con la raccolta, l'automa si registra
            // solo col modo prova acceso e il gioco a mano sempre.
            var parte = st.raccolta && (!game.autoRun || !!window.BurracoStats.prova);
            var perche = !st.raccolta ? 'raccolta spenta su questo browser'
                                      : 'automa senza modo prova';
            h.push('<div style="color:#ccc">raccolta <b style="color:' +
                   (st.raccolta ? '#6f6' : '#f66') + '">' +
                   (st.raccolta ? 'accesa' : 'spenta') + '</b>' +
                   ' &middot; consenso <b style="color:' +
                   (st.consenso === true ? '#6f6' : st.consenso === false ? '#f66' : '#e8d870') + '">' +
                   (st.consenso === null ? 'in attesa' : st.consenso ? 'si\'' : 'no') + '</b>' +
                   ' &middot; automa <b style="color:#fff">' + (game.autoRun ? 'si\'' : 'no') + '</b>' +
                   ' &middot; modo prova <b style="color:#fff">' + (st.prova ? 'acceso' : 'spento') + '</b>' +
                   '</div>');
            h.push('<div style="margin-top:3px;color:' + (parte ? '#6f6' : '#f66') + '">' +
                   (parte ? 'Questa mano verra\' registrata.'
                          : 'Questa mano NON verra\' registrata (' + perche + ').') + '</div>');
            if (!st.raccolta) {
                h.push('<div style="color:#888;font-size:10px;margin-top:2px">' +
                       'Con la raccolta spenta i bracci non girano: tutti i motori restano su A.' +
                       '</div>');
            }

            // ---- gli identificatori, per farsi segnalare le mani ----
            // Servono a chi gioca per dire "questa riga e' mia" e farsi
            // riconoscere le partite in tabella.
            //
            // Il punto delicato e' mostrare solo quello che finisce DAVVERO in
            // tabella. Senza consenso `_spedisci` cancella giocatore_id e
            // torneo_id dalla riga: stamparli lo stesso manderebbe a cercare
            // righe che non esistono. mano_id invece resta sempre, anche nelle
            // righe nude, e infatti e' l'unico che si puo' segnalare comunque -
            // una mano per volta, senza poterle legare fra loro.
            var conId    = st.consenso === true;
            var idTorneo = (window.game && game.torneo && game.torneo.id) || null;

            h.push('<div style="color:#e8d870;margin:10px 0 4px 0">Identificatori</div>');
            h.push('<table style="border-collapse:collapse">');
            h.push(campoId('giocatore', conId ? st.id : null,
                           conId ? 'nessuno: si crea alla prima mano spedita'
                                 : 'non registrato: senza consenso non parte'));
            h.push(campoId('torneo', conId ? idTorneo : null,
                           !conId ? 'non registrato: senza consenso non parte'
                                  : 'nessuno: mano singola, non un torneo'));
            h.push(campoId('ultima mano', st.ultimaMano,
                           'nessuna mano ancora spedita da questa pagina'));
            h.push('</table>');
            h.push('<div style="color:#666;font-size:10px;margin-top:3px">' +
                   'Un clic seleziona tutto l\'id: meglio incollarlo che dettarlo.' +
                   (conId ? '' : ' Righe nude: si riconosce una mano per volta, non la partita.') +
                   '</div>');
        }

        return h.join('');
    }

    document.addEventListener('keydown', function (e) {
        if (!(e.ctrlKey && e.altKey && e.key && e.key.toLowerCase() === 'm')) return;
        if (document.activeElement && (document.activeElement.tagName === 'INPUT' ||
                                       document.activeElement.tagName === 'TEXTAREA')) return;
        e.preventDefault();

        // Stesso tasto per aprire e chiudere.
        var aperto = document.getElementById(ID_PANNELLO);
        if (aperto) { aperto.remove(); return; }

        var d = document.createElement('div');
        d.id = ID_PANNELLO;
        // Larghezza fissa: l'elenco dei coefficienti e' una riga sola lunga
        // quanto vuole, e senza un limite si porterebbe dietro tutto il
        // pannello fino a coprire il tavolo. Qui va a capo.
        d.style.cssText = 'position:fixed;top:20px;right:20px;background:rgba(0,0,0,0.92);' +
            'border:1px solid #555;border-radius:8px;padding:14px;z-index:9999999;' +
            'font-family:monospace;font-size:12px;line-height:1.5;color:#ddd;' +
            'width:540px;max-width:92vw;max-height:88vh;overflow:auto;';
        try {
            d.innerHTML = costruisci();
        } catch (err) {
            // Un pannello diagnostico che fa cadere la partita sarebbe il colmo.
            d.innerHTML = '<div style="color:#f66">Errore nel pannello: ' + esc(err.message) + '</div>';
        }
        document.body.appendChild(d);
    });
})();

function getGiocatoreHTML(indiceGiocatore, ruolo, defaultScenario) {
    // Nota: questa funzione genera solo la shell della debug window.
    // Tutto il contenuto (analisi parallela) viene renderizzato inline da mostraAnalisiParallela.

    return `<!DOCTYPE html>
<html>
<head>
    <title>${ruolo}</title>
    <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
            font-family: Arial, sans-serif;
            font-size: 13px;
            background: linear-gradient(135deg, #2a5a3a 0%, #1a4a2a 100%);
            color: #fff;
            min-height: 100vh;
            padding: 12px;
        }
        .container { max-width: 1080px; }
        .tre-colonne { display: flex; gap: 12px; }
        .colonna { flex: 1; min-width: 0; }
        .colonna-log { flex: 1.2; min-width: 0; } /* Colonna log leggermente più larga */
        .header {
            text-align: center;
            margin-bottom: 10px;
            padding-bottom: 8px;
            border-bottom: 1px solid rgba(255,255,255,0.2);
        }
        .ruolo { font-size: 16px; color: #ffd700; font-weight: bold; }

        /* Personaggio compatto */
        .personaggio {
            display: flex;
            gap: 10px;
            margin-bottom: 12px;
            padding: 8px;
            background: rgba(0,0,0,0.2);
            border-radius: 8px;
        }
        .avatar {
            width: 50px; height: 50px;
            border-radius: 50%;
            border: 2px solid #ffd700;
            object-fit: cover;
            flex-shrink: 0;
        }
        .info-base { flex: 1; min-width: 0; }
        .nome { font-size: 16px; font-weight: bold; margin-bottom: 2px; }
        .desc { font-style: italic; color: #aaa; font-size: 11px; line-height: 1.3; }

        /* Sezioni */
        .sezione {
            margin-bottom: 12px;
            padding: 8px;
            background: rgba(0,0,0,0.15);
            border-radius: 6px;
        }
        .sezione-titolo {
            font-size: 11px;
            color: #ffd700;
            font-weight: bold;
            margin-bottom: 6px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }

        /* Coefficienti griglia compatta (3 colonne per 15 coefficienti) */
        .coeff-grid {
            display: grid;
            grid-template-columns: 1fr 1fr 1fr;
            gap: 4px 10px;
        }
        .coeff-item { display: flex; align-items: center; gap: 4px; }
        .coeff-label { width: 70px; text-align: right; color: #bbb; font-size: 10px; }
        .coeff-bar { flex: 1; height: 8px; background: rgba(0,0,0,0.3); border-radius: 4px; overflow: hidden; min-width: 40px; }
        .coeff-fill { height: 100%; background: linear-gradient(90deg, #4a9 0%, #ffd700 100%); border-radius: 4px; }
        .coeff-value { width: 18px; text-align: center; color: #fff; font-size: 10px; font-weight: bold; }

        /* Osservazioni */
        .oss-empty { color: #888; font-style: italic; font-size: 11px; }
        .oss-item { display: flex; justify-content: space-between; margin: 3px 0; font-size: 11px; }
        .oss-label { color: #bbb; }
        .oss-value { color: #fff; font-weight: bold; }

        /* Combinazioni e attacchi */
        .combo-info { display: flex; justify-content: space-between; font-size: 10px; color: #aaa; margin-bottom: 6px; padding-bottom: 4px; border-bottom: 1px solid rgba(255,255,255,0.1); }
        .combo-list { display: flex; flex-direction: column; gap: 3px; max-height: 150px; overflow-y: auto; }
        .combo-item { display: flex; align-items: center; gap: 6px; padding: 3px 6px; border-radius: 3px; font-size: 10px; }
        .combo-item.tris { background: rgba(255,100,100,0.15); border-left: 2px solid #f66; }
        .combo-item.scala { background: rgba(100,150,255,0.15); border-left: 2px solid #69f; }
        .combo-item.calata { background: rgba(100,255,100,0.15); border-left: 2px solid #6f6; }
        .combo-tipo { font-weight: bold; color: #ffd700; width: 12px; }
        .combo-desc { flex: 1; color: #ddd; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .combo-punti { color: #ffd700; font-weight: bold; min-width: 30px; text-align: right; }
        .combo-legenda { font-size: 9px; color: #777; margin-top: 6px; text-align: center; }

        /* Stato */
        .strat-item { display: flex; justify-content: space-between; margin: 4px 0; font-size: 12px; }
        .strat-label { color: #bbb; }
        .strat-value { color: #fff; font-weight: bold; }

        /* Opzioni di Gioco */
        .obj-item { display: flex; align-items: center; gap: 6px; margin: 4px 0; padding: 2px 4px; border-radius: 3px; }
        .obj-item.combo { background: rgba(100,200,100,0.15); border-left: 2px solid #4a9; }
        .obj-rank { width: 20px; font-size: 10px; color: #888; flex-shrink: 0; }
        .obj-nome { flex: 1; font-size: 10px; color: #ccc; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
        .obj-bar { width: 40px; height: 6px; background: rgba(0,0,0,0.3); border-radius: 3px; overflow: hidden; flex-shrink: 0; }
        .obj-fill { height: 100%; background: linear-gradient(90deg, #f80 0%, #0f0 100%); }
        .obj-pri { width: 28px; text-align: right; font-size: 10px; color: #ffd700; font-weight: bold; flex-shrink: 0; }

        /* Log */
        .log-scroll { max-height: 450px; overflow-y: auto; }
        .log-item { margin: 4px 0; font-size: 11px; line-height: 1.4; padding: 2px 4px; border-bottom: 1px solid rgba(255,255,255,0.05); display: flex; align-items: center; }
        .log-turno { color: #888; margin-right: 6px; font-weight: bold; flex-shrink: 0; }
        .log-msg { color: #ddd; flex: 1; }
        .log-clickable { cursor: pointer; background: rgba(255,215,0,0.1); border-radius: 3px; }
        .log-clickable:hover { background: rgba(255,215,0,0.25); }
        .log-icon { margin-left: 6px; font-size: 12px; flex-shrink: 0; }

        /* Modal dettagli */
        .modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.7); display: flex; justify-content: center; align-items: center; z-index: 1000; }
        .modal-content { background: linear-gradient(135deg, #1a4a2a 0%, #0d2d1a 100%); border: 2px solid #ffd700; border-radius: 10px; padding: 16px; max-width: 600px; max-height: 80vh; overflow-y: auto; }
        .modal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; padding-bottom: 8px; border-bottom: 1px solid rgba(255,255,255,0.2); }
        .modal-title { font-size: 16px; font-weight: bold; color: #ffd700; }
        .modal-close { cursor: pointer; font-size: 20px; color: #888; }
        .modal-close:hover { color: #fff; }
        .modal-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
        .modal-col { background: rgba(0,0,0,0.2); border-radius: 6px; padding: 10px; }
        .modal-col-title { font-size: 14px; font-weight: bold; margin-bottom: 8px; padding-bottom: 4px; border-bottom: 1px solid rgba(255,255,255,0.1); }
        .modal-col-title.selected { color: #4f4; }
        .modal-row { display: flex; justify-content: space-between; margin: 4px 0; font-size: 12px; }
        .modal-label { color: #aaa; }
        .modal-value { color: #fff; font-weight: bold; }
        .modal-total { margin-top: 8px; padding-top: 8px; border-top: 1px solid rgba(255,255,255,0.2); font-size: 14px; }
        .modal-footer { margin-top: 12px; padding-top: 8px; border-top: 1px solid rgba(255,255,255,0.2); font-size: 11px; color: #888; }
    </style>
</head>
<body style="margin:0;padding:0;background:#0a1628;">
    <div id="debug-topbar" style="display:flex;justify-content:space-between;align-items:center;padding:5px 10px;background:#111;border-bottom:1px solid #333;font-size:11px;color:#888;">
        <span>${ruolo}</span>
        <button onclick="scaricaStatoJSON()" style="background:#2a5;border:none;border-radius:3px;color:#fff;padding:3px 8px;cursor:pointer;font-size:10px;">⬇️ JSON</button>
    </div>
    <div id="analisi-root"></div>
    <script>

        window.mostraAnalisiParallela = function(giocatoreIdx, scenario) {
            try {
                if (!window.opener || !window.opener.game || !window.opener.Strategia) {
                    alert('Impossibile agganciarsi al gioco base!');
                    return;
                }
                
                // Imposta scenario di default se non passato
                scenario = scenario || 'scarti';

                // Usa d pre-calcolato da _diagData (stato al momento della decisione AI)
                var _diagOpener = window.opener._diagData;
                var _diagFase = null, _diagPhaseData = null;
                if (_diagOpener) {
                    // Per scenario 'mano' preferire postPesca (mano dopo aver pescato) su prePesca,
                    // MA solo se postPesca appartiene allo stesso giocatore (stesso turno).
                    // Se postPesca è di un turno precedente (giocatore diverso), usare prePesca.
                    var _faseOrder = ['prePesca', 'postPesca', 'postPozzetto'];
                    if (scenario === 'mano') {
                        var _postP = _diagOpener['postPesca'];
                        var _preP  = _diagOpener['prePesca'];
                        var _samePlayer = _postP && _preP && _postP.giocatoreIdx === _preP.giocatoreIdx;
                        if (_samePlayer) _faseOrder = ['postPesca', 'postPozzetto', 'prePesca'];
                    }
                    _faseOrder.forEach(function(f) {
                        if (!_diagFase && _diagOpener[f] && _diagOpener[f].analisiDataPerScenario &&
                                _diagOpener[f].analisiDataPerScenario[scenario]) {
                            _diagFase = f;
                            _diagPhaseData = _diagOpener[f];
                        }
                    });
                }
                window._currentDiagPhaseData = _diagPhaseData || null;
                var d;
                if (_diagPhaseData) {
                    var _dStored = _diagPhaseData.analisiDataPerScenario[scenario];
                    // Crea copia di lavoro per non mutare il d salvato in _diagData
                    d = Object.assign({}, _dStored, {
                        classifica: _dStored.classifica.map(function(r) {
                            return Object.assign({}, r, { breakdown: (r.breakdown || []).slice() });
                        }),
                        opzioniScenario: _dStored.opzioniScenario.slice()
                    });
                } else {
                    console.warn('⚠️ [pannello debug] _diagData non disponibile per scenario=' + scenario + ' — il pannello dovrebbe aprirsi dopo scegliBestOpzioneAI. Verificare il flusso.');
                    return;
                }
                window._analisiData = d;
                window._analisiGiocatoreIdx = giocatoreIdx;
                window._analisiScenario = scenario;
                
                var bodyHTML = '';
                
                // Ordinamento GLOBALE (default = punteggio)
                if (!window.analisiSortPath) window.analisiSortPath = 'numero';

                // Menu Header con Scenari
                var btnStyle = 'padding:6px 12px; margin-right:8px; border:none; border-radius:4px; cursor:pointer; font-weight:bold; font-size:11px;';
                var btnMano = scenario === 'mano' ? 'background:#4a9; color:#fff;' : 'background:#244; color:#8aa;';
                var btnScarti = scenario === 'scarti' ? 'background:#f80; color:#fff;' : 'background:#430; color:#aa6;';
                var btnAttivo = 'border:2px solid #fff;';

                var _mostraScartBtn = !_diagFase || _diagFase === 'prePesca';
                bodyHTML += '<div style="padding:12px; border-bottom:1px solid #444; background:rgba(0,0,0,0.3); display:flex; flex-wrap:wrap; align-items:center; gap:8px;">' +
                    '<div style="font-size:12px; color:#ccc; margin-right:12px;">Sandbox: <strong style="color:#fff;">' + d.giocatore + '</strong></div>' +
                    (_mostraScartBtn ? '<button onclick="mostraAnalisiParallela(' + giocatoreIdx + ', &apos;scarti&apos;)" style="' + btnStyle + btnScarti + '">+ Predizione Scarti</button>' : '') +
                    '<button onclick="mostraAnalisiParallela(' + giocatoreIdx + ', &apos;mano&apos;)" style="' + btnStyle + btnMano + '">Solo Mano</button>' +
                    '<div style="width:1px; height:24px; background:#555; margin:0 4px;"></div>' +
                    '<button onclick="window.analisiSortPath=&apos;numero&apos;; mostraAnalisiParallela(' + giocatoreIdx + ', &apos;' + scenario + '&apos;)" style="' + btnStyle + 'background:#334;color:#aaa;' + (window.analisiSortPath==='numero'?btnAttivo:'') + '">Ord. Numero</button>' +
                    '<button onclick="window.analisiSortPath=&apos;seme&apos;; mostraAnalisiParallela(' + giocatoreIdx + ', &apos;' + scenario + '&apos;)" style="' + btnStyle + 'background:#334;color:#aaa;' + (window.analisiSortPath==='seme'?btnAttivo:'') + '">Ord. Seme</button>' +
                    '<div style="width:1px; height:24px; background:#555; margin:0 8px;"></div>' +
                    '<button onclick="mostraCoefficienti()" style="' + btnStyle + 'background:#334;color:#adf;">⚙ Coeff</button>' +
                    '<button onclick="elaboraOpz()" style="' + btnStyle + 'background:#353;color:#afa;">&#9654; Elabora</button>' +
                '</div>';
                
                if (d.classifica && d.classifica.length > 0 && d.classifica[0].breakdown) {
                    // 1. Etichette Uniche
                    var labelsMap = {};
                    for (var r = 0; r < d.classifica.length; r++) {
                        var cb = d.classifica[r].breakdown;
                        if (cb) {
                            for (var b = 0; b < cb.length; b++) {
                                labelsMap[cb[b].label] = true;
                            }
                        }
                    }
                    var uniqueLabels = [];
                    var uniqueOpzLabels = [];
                    var labelsKeys = Object.keys(labelsMap).sort();
                    for(var k=0; k<labelsKeys.length; k++) {
                        if (labelsKeys[k].startsWith('OPZ')) {
                            // Ordinamento numerico OPZ1, OPZ10...
                            if (!uniqueOpzLabels.includes(labelsKeys[k])) uniqueOpzLabels.push(labelsKeys[k]);
                        } else {
                            uniqueLabels.push(labelsKeys[k]);
                        }
                    }
                    // Assicura che tutte le opzioni in d.opzioniScenario abbiano una label
                    // (alcune opzioni con score=0 non compaiono nel breakdown e sarebbero ignorate dall'OPZnB block)
                    if (d && d.opzioniScenario) {
                        d.opzioniScenario.forEach(function(_, i) {
                            var lbl = 'OPZ' + (i + 1);
                            if (!uniqueOpzLabels.includes(lbl)) uniqueOpzLabels.push(lbl);
                        });
                    }
                    uniqueOpzLabels.sort((a,b) => parseInt(a.replace('OPZ','')) - parseInt(b.replace('OPZ','')));

                    // Nota: la deduplicazione è già applicata a monte in generaOpzioniGioco (burraco-core.js)
                    var noOpz = uniqueOpzLabels.length === 0;
                    if (noOpz) uniqueOpzLabels.push('OPZ0');

                    var alphabet = 'ABDEFGHIKLMNOPQRUVWXYZ'; 
                    var accLettera = 0;
                    var labelToLetter = {};
                    var labelUsaMatta = {}; // Traccia se la combo usa matta
                    for (var l = 0; l < uniqueLabels.length; l++) {
                        var lbl = uniqueLabels[l];
                        
                        // Cerco nei breakdown se questa etichetta ha usaMatta = true
                        var usaMatta = false;
                        for (var r1 = 0; r1 < d.classifica.length; r1++) {
                            var cb1 = d.classifica[r1].breakdown;
                            if (cb1) {
                                var found = cb1.find(b => b.label === lbl);
                                if (found && found.usaMatta) usaMatta = true;
                            }
                        }
                        labelUsaMatta[lbl] = usaMatta;

                        var charCode = '';
                        if (lbl.startsWith('T') && !isNaN(lbl.charAt(1))) {
                            charCode = lbl.split(' ')[0]; // Es: T1
                        } else if (lbl.startsWith('S') && !isNaN(lbl.charAt(1))) {
                            charCode = lbl.split(' ')[0]; // Es: S1
                        } else if (lbl.startsWith('C (Attacco')) {
                            charCode = 'C';
                        } else {
                            charCode = (accLettera < alphabet.length) ? alphabet.charAt(accLettera++) : accLettera;
                        }
                        labelToLetter[lbl] = charCode;
                    }

                    // 2. Legende in layout Flex
                    bodyHTML += '<div style="display:flex; flex-wrap:wrap; gap:20px; padding:8px 12px; border-bottom:1px solid #444">' +
                        // -- LEGENDA METRICHE PURE
                        '<div style="flex:1; min-width:300px;">' +
                        '<div style="font-size:13px;font-weight:bold;margin-bottom:8px;color:#ddd">Legenda Metriche Pure:</div>' +
                        '<table style="font-size:11px;border-collapse:collapse;width:100%">';
                    for (var l2 = 0; l2 < uniqueLabels.length; l2++) {
                        var key = uniqueLabels[l2];
                        var coeffStr = '';
                        for (var rr = 0; rr < d.classifica.length; rr++) {
                            var cbb = d.classifica[rr].breakdown;
                            if (cbb) {
                                for (var bb = 0; bb < cbb.length; bb++) {
                                    if (cbb[bb].label === key && cbb[bb].coeffStr) {
                                        coeffStr = ' <span style="color:#858; font-size:9px;">[' + cbb[bb].coeffStr + ']</span>';
                                        break;
                                    }
                                }
                            }
                            if (coeffStr !== '') break;
                        }
                        bodyHTML += '<tr style="border-bottom:1px solid #333">' +
                            '<td style="padding:2px 4px; color:#4a9; font-weight:bold; width:20px;">' + labelToLetter[key] + '</td>' +
                            '<td style="padding:2px 4px; color:#bbb">' + key + coeffStr + '</td>' +
                        '</tr>';
                    }
                    bodyHTML += '</table></div>';
                    
                    // -- LEGENDA OPZIONI DI GIOCO API
                    if (uniqueOpzLabels.length > 0) {
                        bodyHTML += '<div style="flex:1; min-width:300px; border-left:1px dashed #555; padding-left:12px;">' +
                        '<div style="font-size:13px;font-weight:bold;margin-bottom:8px;color:#ddd">Opzioni di Gioco Globali:</div>' +
                        '<table style="font-size:11px;border-collapse:collapse;width:100%">';
                        
                        var opzioniTopInfo = [];
                        if (giocatoreIdx !== undefined && window.opener && window.opener.game) {
                            var pOss = window.opener.game.giocatori[giocatoreIdx].osservazioni;
                            opzioniTopInfo = (pOss && pOss.analisiVirtuale && scenario !== 'mano') 
                                ? pOss.analisiVirtuale.opzioniGioco 
                                : (pOss ? pOss.opzioniGioco : []);
                        }

                        for (var lOpz = 0; lOpz < uniqueOpzLabels.length; lOpz++) {
                            var opzKey = uniqueOpzLabels[lOpz];
                            var idxOpz = parseInt(opzKey.replace('OPZ','')) - 1;
                            var descOpz = idxOpz === -1 ? 'Nessuna combinazione calabile' : 'Opzione Generica';
                            if (idxOpz >= 0 && d.opzioniScenario && idxOpz < d.opzioniScenario.length) {
                                descOpz = d.opzioniScenario[idxOpz].descCarte || descOpz;
                            } else if (idxOpz >= 0 && opzioniTopInfo && idxOpz < opzioniTopInfo.length) {
                                descOpz = opzioniTopInfo[idxOpz].descCarte || descOpz;
                            }
                            
                            bodyHTML += '<tr style="border-bottom:1px solid #333; cursor:pointer;" onclick="analizzaOpz(' + idxOpz + ')" title="Clicca per dettaglio scarto e score su console">' +
                                '<td style="padding:2px 4px; color:#dd6; font-weight:bold; width:30px;">' + opzKey + '</td>' +
                                '<td style="padding:2px 4px; color:#bbb">' + descOpz + '</td>' +
                                '<td style="padding:2px 4px; color:#888; font-size:10px; width:20px; text-align:center;">🎯</td>' +
                            '</tr>';
                        }
                        bodyHTML += '</table></div>';
                    }
                    // -- TERZA COLONNA: Carte utili agli avversari
                    if (d.attacchiAvversari && d.attacchiAvversari.length > 0) {
                        bodyHTML += '<div style="flex:1; min-width:220px; border-left:1px dashed #855; padding-left:12px;">' +
                            '<div style="font-size:13px;font-weight:bold;margin-bottom:8px;color:#f88">&#9888; Utili agli avversari:</div>' +
                            '<table style="font-size:11px;border-collapse:collapse;width:100%">';
                        for (var av = 0; av < d.attacchiAvversari.length; av++) {
                            var avv = d.attacchiAvversari[av];
                            var avvColore = avv.lunghezzaRaggiunta >= 7 ? '#f00' : avv.lunghezzaRaggiunta >= 5 ? '#f88' : '#f44';
                            bodyHTML += '<tr style="border-bottom:1px solid #333">' +
                                '<td style="padding:2px 4px; color:#f88; font-weight:bold; width:30px;">' + avv.carta + '</td>' +
                                '<td style="padding:2px 4px; color:#999; font-size:10px;">' + avv.comboDesc + '</td>' +
                                '<td style="padding:2px 4px; color:' + avvColore + '; font-weight:bold; width:28px; text-align:center;" title="Lunghezza combo avversaria dopo calata">' + avv.lunghezzaRaggiunta + avv.tipoCombo + '</td>' +
                            '</tr>';
                        }
                        bodyHTML += '</table></div>';
                    }

                    bodyHTML += '</div>'; // Chiude contenitore Flex Legende

                    // 3. Tabella a Matrice (Header unito)
                    var tutteLeColonneAVisualizzare = uniqueOpzLabels; // metric columns removed, replaced by combo columns below

                    // ============================================================
                    // COLONNE COMBO: estensione massima delle combo in campo
                    // ============================================================
                    var _gameC = window.opener.game;
                    var _giocC = _gameC.giocatori[giocatoreIdx];
                    var _comboSquadra = _giocC.squadra === 0 ? _gameC.combinazioniNoi : _gameC.combinazioniLoro;
                    var _origManoC = function(r) { return r.origine === 'mano' || r.origine === 'scarto' || r.origine === 'mazzo'; };
                    var _allFisicheClf = d.classifica.filter(function(r) { return _origManoC(r) && !r.isMatta && r.cartaRef; }).map(function(r) { return r.cartaRef; });
                    var _matteHandClf = d.classifica.filter(function(r) { return _origManoC(r) && r.isMatta; }).length;

                    function _calcolaEstensione(combo) {
                        var fisicheCombo = combo.carte.filter(function(c) { return !c.isPinella && !c.isJolly; });
                        var matteCombo = combo.carte.length - fisicheCombo.length;
                        if (fisicheCombo.length === 0) return null;
                        if (combo.tipo === 1) {
                            var numTris = fisicheCombo[0].numero;
                            var attachable = _allFisicheClf.filter(function(c) { return c.numero === numTris; });
                            var maxLen = combo.carte.length + attachable.length;
                            return { maxCon: maxLen, maxSenza: maxLen, usedIds: new Set(attachable.map(function(c) { return c.id; })), mattaReplacerIds: new Set() };
                        }
                        var semeSc = fisicheCombo[0].seme;
                        var physComboNums = fisicheCombo.map(function(c) { return c.numero; }).sort(function(a,b){return a-b;});
                        // Asso-alto: se la combo ha Asso(1) con carte ≥10, rimappalo a 14
                        // (es. JF QF KF AF → [11,12,13,14] invece di [1,11,12,13])
                        if (physComboNums[0] === 1 && physComboNums.some(function(n){ return n >= 10; })) {
                            physComboNums = physComboNums.slice(1).concat([14]).sort(function(a,b){return a-b;});
                        }
                        var comboMinSc = physComboNums[0], comboMaxSc = physComboNums[physComboNums.length-1];
                        var sameSemeHand = _allFisicheClf.filter(function(c) { return c.seme === semeSc; });
                        // Asso-alto in mano: se il contesto è scala alta (combo con carte ≥10),
                        // un Asso in mano può attaccarsi come 14 (es. AF su scala ...QF KF)
                        var _comboHasHighCards = physComboNums.some(function(n){ return n >= 10; });
                        var _assoManoAlto = _comboHasHighCards && sameSemeHand.some(function(c){ return c.numero === 1; });
                        var _maxHi = (_comboHasHighCards || comboMaxSc >= 10) ? 14 : 13;
                        var physAllNums = physComboNums.concat(sameSemeHand.map(function(c) { return c.numero; }));
                        if (_assoManoAlto && physAllNums.indexOf(14) === -1) physAllNums.push(14); // posizione virtuale 14 per Asso in mano
                        physAllNums = physAllNums.filter(function(n, idx, a) { return a.indexOf(n) === idx; }).sort(function(a,b){return a-b;});
                        function findMaxWin(matteAvail) {
                            var bestLen = combo.carte.length, bestLo = comboMinSc, bestHi = comboMaxSc;
                            for (var lo = comboMinSc; lo >= 1; lo--) {
                                for (var hi = comboMaxSc; hi <= _maxHi; hi++) {
                                    var physInWin = 0;
                                    for (var pk = 0; pk < physAllNums.length; pk++) { if (physAllNums[pk] >= lo && physAllNums[pk] <= hi) physInWin++; }
                                    var gaps = (hi - lo + 1) - physInWin;
                                    if (gaps <= matteAvail && (hi - lo + 1) > bestLen) { bestLen = hi - lo + 1; bestLo = lo; bestHi = hi; }
                                }
                            }
                            return { len: bestLen, lo: bestLo, hi: bestHi };
                        }
                        // Una combo può avere al massimo 1 matta (regola burraco)
                        var resCon = findMaxWin(Math.min(1, matteCombo + _matteHandClf));
                        var resSenza = findMaxWin(Math.min(1, matteCombo));
                        // usedIds solo se c'è estensione reale rispetto alla combo originale
                        // dedup per numero effettivo (Asso→14 se finestra arriva a 14)
                        var usedIdsSc;
                        if (resCon.len > combo.carte.length) {
                            var _seenNums = {};
                            usedIdsSc = new Set(sameSemeHand.filter(function(c) {
                                // Asso in mano trattato come 14 se la finestra ottimale arriva a 14
                                var nEff = (_assoManoAlto && c.numero === 1 && resCon.hi === 14) ? 14 : c.numero;
                                if (nEff < resCon.lo || nEff > resCon.hi) return false;
                                if (_seenNums[nEff]) return false;
                                _seenNums[nEff] = true;
                                return true;
                            }).map(function(c) { return c.id; }));
                            // Aggiunge anche il Jolly/Pinella in mano se serve per riempire un gap
                            if (_matteHandClf > 0) {
                                var _covNums = {}; physComboNums.forEach(function(n){_covNums[n]=true;});
                                sameSemeHand.forEach(function(c){
                                    var nEff2 = (_assoManoAlto && c.numero===1 && resCon.hi===14) ? 14 : c.numero;
                                    if(nEff2>=resCon.lo&&nEff2<=resCon.hi) _covNums[nEff2]=true;
                                });
                                var _needsMatta = false;
                                for (var _gn=resCon.lo; _gn<=resCon.hi; _gn++) { if (!_covNums[_gn]) { _needsMatta=true; break; } }
                                if (_needsMatta) {
                                    var _mattaClf = d.classifica.find(function(r){ return _origManoC(r) && r.isMatta; });
                                    if (_mattaClf) usedIdsSc.add(_mattaClf.cartaRef.id);
                                }
                            }
                        } else {
                            usedIdsSc = new Set();
                        }
                        // mattaReplacerIds: carte che liberano una matta, ma solo se effettivamente usate nell'estensione
                        var mattaRepIds = new Set();
                        if (matteCombo > 0 && usedIdsSc.size > 0) {
                            for (var mri = 0; mri < physComboNums.length - 1; mri++) {
                                var gLo = physComboNums[mri] + 1, gHi = physComboNums[mri+1] - 1;
                                if (gHi >= gLo) { sameSemeHand.forEach(function(c) { if (usedIdsSc.has(c.id) && c.numero >= gLo && c.numero <= gHi) mattaRepIds.add(c.id); }); }
                            }
                        }
                        return { maxCon: resCon.len, maxSenza: resSenza.len, usedIds: usedIdsSc, mattaReplacerIds: mattaRepIds };
                    }
                    var _comboEstensioni = _comboSquadra.map(function(combo) { return _calcolaEstensione(combo); });
                    // Mostra solo combo con almeno una carta attaccabile
                    var _comboVis = _comboSquadra.map(function(c, i) { return { combo: c, est: _comboEstensioni[i] }; })
                        .filter(function(x) { return x.est && x.est.usedIds.size > 0; });
                    function _premioBaseCombo(tipoNum, n) {
                        var cf = window.coeffScoreOpz || {};
                        if (n < 3) return 0;
                        var p = tipoNum === 1 ? (cf.premioTris || 10) : (cf.premioScala || 20);
                        if (n >= 4) p += (cf.premio4c || 10);
                        if (n >= 5) p += (cf.premio5c || 20);
                        if (n >= 6) p += (cf.premio6c || 40);
                        if (n >= 7) p += (cf.premioBurraco || 100);
                        if (n >= 8) p += (n - 7) * (cf.premioOltreBurraco || 0);
                        return p;
                    }
                    function _labelCombo(combo) {
                        var fis = combo.carte.filter(function(c) { return !c.isPinella && !c.isJolly; });
                        var n = combo.carte.length;
                        return n + (combo.tipo === 1 ? 'T' + (fis.length > 0 ? fis[0].numero : '?') : 'S' + (fis.length > 0 ? fis[0].seme : '?'));
                    }

                    var opzBPreCalc = {}; // var qui: hoistata a funzione, inizializzata prima della sezione OPZnB
                    var _bLabelMap = {};  // bLabel -> origLabel (per display header; popolato da OPZnB block)
                    var _mLabelMap = {};  // mLabel -> display M label (es. 'OPZ5' -> 'OPZ1M'; popolato da OPZnM block)

                    // Ordinamento GLOBALE (default = punteggio)
                    // Ordina dal più alto (più scartabile) al più basso. L'ui js è indipendente.
                    d.classifica.sort((a, b) => {
                        if (window.analisiSortPath === 'punteggio') {
                            return b.punteggio - a.punteggio;
                        } else if (window.analisiSortPath === 'numero') {
                            var vA = a.cartaRef ? a.cartaRef.numero : 0;
                            var vB = b.cartaRef ? b.cartaRef.numero : 0;
                            if (vA === vB) {
                                var sA = a.cartaRef ? a.cartaRef.seme : '';
                                var sB = b.cartaRef ? b.cartaRef.seme : '';
                                return sA.localeCompare(sB);
                            }
                            return vA - vB;
                        } else if (window.analisiSortPath === 'seme') {
                            var sA = a.cartaRef ? a.cartaRef.seme : '';
                            var sB = b.cartaRef ? b.cartaRef.seme : '';
                            if (sA === sB) {
                                var vA = a.cartaRef ? a.cartaRef.numero : 0;
                                var vB = b.cartaRef ? b.cartaRef.numero : 0;
                                return vA - vB;
                            }
                            return sA.localeCompare(sB);
                        }
                    });

                    // Inizializzazione Palette Colori Autogenerati per OPZ
                    var currentOpzColorIdx = 0;
                    var assignedOpzColors = {}; // Mappa comboSegreta -> bgColor
                    // Array di 9 colori vivaci ma con opacità media (0.65) per leggibilità. Azzurro escluso (riservato matte).
                    var opzPalette = [
                        'rgba(255, 0, 0, 0.65)',      // Rosso Primario
                        'rgba(218, 165, 32, 0.65)',   // Oro / Ocra (Al posto dell'azzurro)
                        'rgba(255, 230, 0, 0.65)',    // Giallo Sole
                        'rgba(0, 210, 0, 0.65)',      // Verde Brillante
                        'rgba(255, 140, 0, 0.65)',    // Arancione Forte
                        'rgba(0, 128, 128, 0.65)',    // Teal / Verdeacqua scuro (al posto del blu scuro)
                        'rgba(180, 255, 0, 0.65)',    // Verde Lime (Acido)
                        'rgba(255, 105, 180, 0.65)',  // Hot Pink
                        'rgba(180, 100, 50, 0.65)'    // Marrone Rame
                    ];
                    var opzColorCalata = 'rgba(160, 100, 240, 0.4)'; // Colore pervasivo fisso (Violetto) per Attacchi (tutti) - Rimane semi-trasparente per supportare l'alpha scalabile? Utente ha detto "Non usare il viola/fucsia già usato per i doppioni". Aspetta, l'utente ha detto: "Non metterei il viola/fucsia già usato per i doppioni".
                    // Sostituiamo il Violetto (Calate) con un grigio o un blu scuro se richiesto, oppure lasciamo l'Alpha del targetBadge.
                    // "falli totalmente opachi" -> Tolgo del tutto il violetto scalabile? O lo tengo scalabile ma con tonalità diversa? L'utente dice "Non usare viola/fucsia".
                    // Cambio base calata in opaco grigio piombo, scalando la luminosità anziché alpha.
                    // Aspetta, manteniamo opzPalette intatta per le combo, e cambiamo rendering.

                    // Pre-calcola scarto consigliato per ogni OPZ (usato per highlight celle)
                    var scartiPreCalc = {};
                    var scoreOpzPreCalc = {};
                    var statOpzPreCalc = {};

                    // Legge scores già calcolati dal core (fonte primaria), filtrati per scenario corrente
                    var _scoreFromDiag = {};
                    if (_diagPhaseData && _diagPhaseData.candidati) {
                        _diagPhaseData.candidati.forEach(function(c) {
                            if (c.label && c._scoreRes && c.scenario === window._analisiScenario) {
                                _scoreFromDiag[c.label] = c._scoreRes;
                            }
                        });
                    }

                    // Totali matte e carte per tutto il turno (base per calcoli residui)
                    var _originiMano = function(r) { return r.origine === 'mano' || r.origine === 'scarto' || r.origine === 'mazzo'; };
                    var _totalMatteDisp = d.classifica.filter(function(r) { return _originiMano(r) && r.isMatta; }).length;
                    var _totalCarteDisp = d.classifica.filter(_originiMano).length;
                    // Mappa id -> isMatta per lookup rapido
                    var _idIsMatta = {};
                    d.classifica.forEach(function(r) { if (r.cartaRef) _idIsMatta[r.cartaRef.id] = r.isMatta; });

                    // Scale in campo (usate per scalabili noi / scalabili loro)
                    var _game2 = window.opener.game;
                    var _gioc2 = _game2.giocatori[giocatoreIdx];
                    var _scalaNoi  = (_gioc2.squadra === 0 ? _game2.combinazioniNoi  : _game2.combinazioniLoro).filter(function(cb) { return cb.tipo !== 1; });
                    var _scalaLoro = (_gioc2.squadra === 0 ? _game2.combinazioniLoro : _game2.combinazioniNoi ).filter(function(cb) { return cb.tipo !== 1; });

                    // Per scenario 'mano', il premioMazzo (+5) viene aggiunto sopra il punteggio opzione
                    var _mazzoBonusDisplay = (window._analisiScenario === 'mano' && window.coeffScoreOpz && window.coeffScoreOpz.premioMazzo !== undefined)
                        ? window.coeffScoreOpz.premioMazzo : 0;
                    // Per scenario 'scarti', bonus se tra gli scarti c'è una matta
                    var _mattaBonusDisplay = 0;
                    if (window._analisiScenario === 'scarti' && window.opener.game.scarti) {
                        var _scartiHaMattaD = window.opener.game.scarti.some(function(c) { return c.isJolly || c.numero === 2; });
                        if (_scartiHaMattaD) _mattaBonusDisplay = (window.coeffScoreOpz && window.coeffScoreOpz.premioMattaPescata) || 40;
                    }

                    for (var scPre = 0; scPre < uniqueOpzLabels.length; scPre++) {
                        var opzLblPre = uniqueOpzLabels[scPre];
                        var opzIdxPre = parseInt(opzLblPre.replace('OPZ','')) - 1;
                        if (_scoreFromDiag[opzLblPre] === undefined) {
                            console.warn('⚠️ [DEBUG PANEL] Score non trovato in _diagData per ' + opzLblPre + ' — il pannello dovrebbe sempre aprirsi dopo scegliBestOpzioneAI. Verificare il flusso.');
                        }
                        var _rawScore = _scoreFromDiag[opzLblPre] || null;
                        if (_rawScore && (_mazzoBonusDisplay || _mattaBonusDisplay)) {
                            _rawScore = Object.assign({}, _rawScore, { score: _rawScore.score + _mazzoBonusDisplay + _mattaBonusDisplay });
                        }
                        scoreOpzPreCalc[opzLblPre] = _rawScore;
                        scartiPreCalc[opzLblPre] = scoreOpzPreCalc[opzLblPre] ? { carta: scoreOpzPreCalc[opzLblPre].cartaScarto, cartaRef: scoreOpzPreCalc[opzLblPre].cartaRef } : null;

                        var _opt = opzIdxPre === -1 ? { carteUsate: new Set() } : (d.opzioniScenario ? d.opzioniScenario[opzIdxPre] : null);
                        if (_opt) {
                            var _matteUs = 0;
                            if (_opt.carteUsate) { _opt.carteUsate.forEach(function(id) { if (_idIsMatta[id]) _matteUs++; }); }
                            var _nUsate = _opt.carteUsate ? _opt.carteUsate.size : 0;

                            // Carte rimanenti fisiche (non usate in OPZ, non matte, esclusa la carta da scartare)
                            // (usate solo per scalNoi/scalLoro — orfane viene da calcolaScoreOpz)
                            var _scartoId = (scartiPreCalc[opzLblPre] && scartiPreCalc[opzLblPre].cartaRef) ? scartiPreCalc[opzLblPre].cartaRef.id : null;
                            var _carteRimFis = d.classifica.filter(function(r) {
                                return _originiMano(r) && !r.isMatta &&
                                    !(_opt.carteUsate && _opt.carteUsate.has(r.cartaRef.id)) &&
                                    r.cartaRef.id !== _scartoId;
                            });

                            // Scal noi/loro: attaccabili a una scala in campo
                            var _scalNoi  = _carteRimFis.filter(function(r) { return _scalaNoi.some(function(cb)  { return _isAttaccabileAdAvversario(r.cartaRef, cb); }); }).length;
                            var _scalLoro = _carteRimFis.filter(function(r) { return _scalaLoro.some(function(cb) { return _isAttaccabileAdAvversario(r.cartaRef, cb); }); }).length;

                            // Orfane: lette direttamente da calcolaScoreOpz (fonte unica)
                            var _orfane = (scoreOpzPreCalc[opzLblPre] && scoreOpzPreCalc[opzLblPre].orfane !== undefined) ? scoreOpzPreCalc[opzLblPre].orfane : 0;

                            // premioPozzetto: stesso criterio di scegliBestOpzioneAI
                            if (!_gioc2.haPozzetto && scoreOpzPreCalc[opzLblPre]) {
                                var _remAfterBase = _totalCarteDisp - _nUsate;
                                var _isPozzBase = window._analisiScenario === 'scarti' ? _remAfterBase === 1 : _remAfterBase === 0;
                                var _isBurrBase = (_opt.mosse || []).some(function(m) { return (m.tipo==='tris'||m.tipo==='scala') && m.carte && m.carte.length >= 7; });
                                if (_isPozzBase && !_isBurrBase) {
                                    var _pbBase = window.coeffScoreOpz.premioPozzetto || 0;
                                    scoreOpzPreCalc[opzLblPre] = Object.assign({}, scoreOpzPreCalc[opzLblPre], { score: scoreOpzPreCalc[opzLblPre].score + _pbBase });
                                }
                            }

                            statOpzPreCalc[opzLblPre] = {
                                matteUsate: _matteUs,
                                matteRim:   _totalMatteDisp - _matteUs,
                                carteRim:   _totalCarteDisp - _nUsate - 1,
                                orfane:     _orfane,
                                scalNoi:    _scalNoi,
                                scalLoro:   _scalLoro
                            };
                        }
                    }

                    // ---- OPZnB: variante B per ogni opzione (via _calcolaVariantiB) ----
                    if (!noOpz && d.opzioniScenario && window.opener && window.opener._calcolaVariantiB) {
                        // Swap contesto opener come fa la delegazione di calcolaScoreOpz
                        var _bSavedD  = window.opener._analisiData;
                        var _bSavedI  = window.opener._analisiGiocatoreIdx;
                        var _bSavedCF = window.opener.coeffScoreOpz;
                        window.opener._analisiData         = d;
                        window.opener._analisiGiocatoreIdx = giocatoreIdx;
                        window.opener.coeffScoreOpz        = window.coeffScoreOpz;
                        var _bVarRes = window.opener._calcolaVariantiB(d, window.opener.game, giocatoreIdx);
                        window.opener._analisiData         = _bSavedD;
                        window.opener._analisiGiocatoreIdx = _bSavedI;
                        window.opener.coeffScoreOpz        = _bSavedCF;
                        _bLabelMap = _bVarRes.bLabelMap;
                        var _bFirstIdx = _bVarRes.bFirstIdx;

                        // Reverse map: baseLbl → [bLabel, ...] per interleaving
                        var _baseToB = {};
                        Object.keys(_bLabelMap).forEach(function(bLabel) {
                            var baseLbl = _bLabelMap[bLabel];
                            if (!_baseToB[baseLbl]) _baseToB[baseLbl] = [];
                            _baseToB[baseLbl].push(bLabel);
                        });

                        // Ricostruisce uniqueOpzLabels interleaving base e B
                        var _newOpzLabels = [];
                        uniqueOpzLabels.forEach(function(baseLbl) {
                            _newOpzLabels.push(baseLbl);
                            (_baseToB[baseLbl] || []).forEach(function(bLabel) { _newOpzLabels.push(bLabel); });
                        });
                        // Aggiunge B labels la cui base non era in uniqueOpzLabels (es. OPZ0B)
                        var _coveredLabels = new Set(_newOpzLabels);
                        Object.keys(_bLabelMap).sort(function(a,b){return parseInt(a.replace('OPZ',''))-parseInt(b.replace('OPZ',''));}).forEach(function(bLabel) {
                            if (!_coveredLabels.has(bLabel)) { _newOpzLabels.push(bLabel); _coveredLabels.add(bLabel); }
                        });
                        uniqueOpzLabels = _newOpzLabels;
                        tutteLeColonneAVisualizzare = uniqueOpzLabels;

                        // Aggiunge breakdown per ogni B variant già iniettata da _calcolaVariantiB
                        for (var _bvi = _bFirstIdx; _bvi < d.opzioniScenario.length; _bvi++) {
                            var _bvOpt = d.opzioniScenario[_bvi];
                            var _bvLabel = 'OPZ' + (_bvi + 1);
                            var _bBD = {};
                            var _bComboLen = {};
                            _comboSquadra.forEach(function(cb){ _bComboLen[cb.id] = cb.carte.length; });
                            (_bvOpt.mosse || []).forEach(function(mossa, mIdx) {
                                if (mossa.tipo === 'tris' || mossa.tipo === 'scala') {
                                    var fisiche = (mossa.carte||[]).filter(function(c){return !c.isJolly&&!c.isPinella;});
                                    var usaMatta = (mossa.carte||[]).some(function(c){return c.isJolly||c.isPinella;});
                                    var db = mossa.tipo==='tris' ? ('T'+(fisiche[0]?fisiche[0].numero:'?')) : ('S'+(fisiche[0]?fisiche[0].seme:'?'));
                                    var cs = _bvLabel+'-'+mIdx+'-'+db;
                                    (mossa.carte||[]).forEach(function(c){ _bBD[c.id]={label:_bvLabel,valore:1,comboSegreta:cs,isCalata:false,badgeTesto:null,targetLength:mossa.carte.length,mossaIdx:mIdx,mossaUsaMatta:usaMatta}; });
                                } else if (mossa.tipo === 'calata' && mossa.carta) {
                                    var cid = mossa.combo ? mossa.combo.id : null;
                                    var baseLen = (cid !== null && _bComboLen[cid] !== undefined) ? _bComboLen[cid] : (mossa.combo ? mossa.combo.carte.length : 0);
                                    var tl = baseLen + 1;
                                    if (cid !== null) _bComboLen[cid] = tl;
                                    _bBD[mossa.carta.id]={label:_bvLabel,valore:1,comboSegreta:null,isCalata:true,badgeTesto:String(tl),targetLength:tl,mossaIdx:mIdx,mossaUsaMatta:false};
                                }
                            });
                            d.classifica.forEach(function(r){ if(r.cartaRef&&r.breakdown&&_bBD[r.cartaRef.id]) r.breakdown.push(_bBD[r.cartaRef.id]); });
                        }

                        // Pre-calc (scarto, score, stat) per le B labels
                        Object.keys(_bLabelMap).forEach(function(bLabel) {
                            var idx = parseInt(bLabel.replace('OPZ','')) - 1;
                            if (_scoreFromDiag[bLabel] === undefined) {
                                console.warn('⚠️ [DEBUG PANEL] Score non trovato in _diagData per variante B: ' + bLabel);
                            }
                            scoreOpzPreCalc[bLabel] = _scoreFromDiag[bLabel] || null;
                            if (scoreOpzPreCalc[bLabel] && (_mazzoBonusDisplay || _mattaBonusDisplay)) {
                                scoreOpzPreCalc[bLabel] = Object.assign({}, scoreOpzPreCalc[bLabel], { score: scoreOpzPreCalc[bLabel].score + _mazzoBonusDisplay + _mattaBonusDisplay });
                            }
                            scartiPreCalc[bLabel] = scoreOpzPreCalc[bLabel] ? { carta: scoreOpzPreCalc[bLabel].cartaScarto, cartaRef: scoreOpzPreCalc[bLabel].cartaRef } : null;
                            var _bSid = scoreOpzPreCalc[bLabel] && scoreOpzPreCalc[bLabel].cartaRef ? scoreOpzPreCalc[bLabel].cartaRef.id : null;
                            var _bOpt2 = d.opzioniScenario[idx];
                            if (_bOpt2) {
                                var _bMu=0; if(_bOpt2.carteUsate){_bOpt2.carteUsate.forEach(function(id){if(_idIsMatta[id])_bMu++;});}
                                var _bNu=_bOpt2.carteUsate?_bOpt2.carteUsate.size:0;
                                if (!_gioc2.haPozzetto && scoreOpzPreCalc[bLabel]) {
                                    var _bRemAfter = _totalCarteDisp - _bNu;
                                    var _bIsPozz = window._analisiScenario === 'scarti' ? _bRemAfter === 1 : _bRemAfter === 0;
                                    var _bIsBurr = (_bOpt2.mosse || []).some(function(m) { return (m.tipo==='tris'||m.tipo==='scala') && m.carte && m.carte.length >= 7; });
                                    if (_bIsPozz && !_bIsBurr) {
                                        var _pbB = window.coeffScoreOpz.premioPozzetto || 0;
                                        scoreOpzPreCalc[bLabel] = Object.assign({}, scoreOpzPreCalc[bLabel], { score: scoreOpzPreCalc[bLabel].score + _pbB });
                                    }
                                }
                                var _bRim=d.classifica.filter(function(r){return _originiMano(r)&&!r.isMatta&&!(_bOpt2.carteUsate&&_bOpt2.carteUsate.has(r.cartaRef.id))&&r.cartaRef.id!==_bSid;});
                                var _bSn=_bRim.filter(function(r){return _scalaNoi.some(function(cb){return _isAttaccabileAdAvversario(r.cartaRef,cb);});}).length;
                                var _bSl=_bRim.filter(function(r){return _scalaLoro.some(function(cb){return _isAttaccabileAdAvversario(r.cartaRef,cb);});}).length;
                                var _bOrf=(scoreOpzPreCalc[bLabel]&&scoreOpzPreCalc[bLabel].orfane!==undefined)?scoreOpzPreCalc[bLabel].orfane:0;
                                statOpzPreCalc[bLabel]={matteUsate:_bMu,matteRim:_totalMatteDisp-_bMu,carteRim:_totalCarteDisp-_bNu-1,orfane:_bOrf,scalNoi:_bSn,scalLoro:_bSl};
                            }
                        });
                    }

                    // ---- OPZnC: variante sacrificio carta (fase vincolata) ----
                    var _opzCBestC = null;
                    if (!noOpz && scenario === 'scarti' && window.opener._calcolaVariantiC) {
                        var _gameOC = window.opener.game;
                        var _giocOC = _gameOC.giocatori[giocatoreIdx];
                        var _comboOC = _giocOC.squadra === 0 ? _gameOC.combinazioniNoi : _gameOC.combinazioniLoro;
                        var _faseVincOC = _giocOC.haPozzetto && !_comboOC.some(function(cb) { return cb.isBurraco; });
                        if (_faseVincOC) {
                            _opzCBestC = window.opener._calcolaVariantiC(d, _gameOC, _giocOC, giocatoreIdx);
                        }
                    }
                    if (_opzCBestC) {
                        var _opzCLabel = _opzCBestC.opzCLabel;
                        // Store for analizzaOpzC click handler
                        window._opzCData = _opzCBestC.analisiData;
                        window._opzCOpzIdx = _opzCBestC.opzIdx;
                        window._opzCGiocIdx = giocatoreIdx;
                        var _nCB = window.opener.Strategia && window.opener.Strategia.nomeCarta;
                        window._opzCSacrificataLabel = _opzCBestC.cartaSacrificata ? (_nCB ? _nCB(_opzCBestC.cartaSacrificata) : (_opzCBestC.cartaSacrificata.numero + (_opzCBestC.cartaSacrificata.seme || ''))) : '?';

                        // Build breakdown map keyed by origineRef.id (OPZnC mosse come from dC)
                        var _cBDMap = {};
                        var _cComboLenC = {};
                        _comboSquadra.forEach(function(cb) { _cComboLenC[cb.id] = cb.carte.length; });
                        (_opzCBestC.opz.mosse || []).forEach(function(mossa, mIdx) {
                            if (mossa.tipo === 'tris' || mossa.tipo === 'scala') {
                                var fisiche = (mossa.carte||[]).filter(function(c){return !c.isJolly&&!c.isPinella;});
                                var usaMatta = (mossa.carte||[]).some(function(c){return c.isJolly||c.isPinella;});
                                var db = mossa.tipo==='tris' ? ('T'+(fisiche[0]?fisiche[0].numero:'?')) : ('S'+(fisiche[0]?fisiche[0].seme:'?'));
                                var cs = _opzCLabel+'-'+mIdx+'-'+db;
                                (mossa.carte||[]).forEach(function(c) {
                                    var oid = c._origineRef ? c._origineRef.id : c.id;
                                    _cBDMap[oid] = {label:_opzCLabel,valore:1,comboSegreta:cs,isCalata:false,badgeTesto:null,targetLength:mossa.carte.length,mossaIdx:mIdx,mossaUsaMatta:usaMatta};
                                });
                            } else if (mossa.tipo === 'calata' && mossa.carta) {
                                var cid = mossa.combo ? mossa.combo.id : null;
                                var baseLen = (cid !== null && _cComboLenC[cid] !== undefined) ? _cComboLenC[cid] : (mossa.combo ? mossa.combo.carte.length : 0);
                                var tl = baseLen + 1;
                                if (cid !== null) _cComboLenC[cid] = tl;
                                var oid = mossa.carta._origineRef ? mossa.carta._origineRef.id : mossa.carta.id;
                                _cBDMap[oid] = {label:_opzCLabel,valore:1,comboSegreta:null,isCalata:true,badgeTesto:String(tl),targetLength:tl,mossaIdx:mIdx,mossaUsaMatta:false};
                            }
                        });

                        // Inject breakdown entries into d.classifica (match via origineRef.id)
                        d.classifica.forEach(function(r) {
                            if (!r.cartaRef || !r.breakdown) return;
                            var oid = r.cartaRef._origineRef ? r.cartaRef._origineRef.id : r.cartaRef.id;
                            if (_cBDMap[oid]) r.breakdown.push(_cBDMap[oid]);
                        });

                        tutteLeColonneAVisualizzare.push(_opzCLabel);

                        // Pre-calc scarto: calcolaScartoPer su d (analisi COMPLETA, non dC)
                        // La carta sacrificata rimane in mano come candidata allo scarto.
                        // Costruiamo carteUsate per d mappando le carte delle mosse dC → d via origineRef.id
                        var _cCarteUsateD = new Set();
                        d.classifica.forEach(function(r) {
                            if (!r.cartaRef) return;
                            var oid = r.cartaRef._origineRef ? r.cartaRef._origineRef.id : r.cartaRef.id;
                            if (_cBDMap[oid]) _cCarteUsateD.add(r.cartaRef.id);
                        });
                        var _cVirtualIdx = d.opzioniScenario.length;
                        d.opzioniScenario.push({ mosse: [], carteUsate: _cCarteUsateD, descCarte: _opzCLabel });
                        var _savedAC = window._analisiData, _savedSC = window._analisiScenario, _savedIC = window._analisiGiocatoreIdx;
                        window._analisiData = d; window._analisiScenario = 'scarti'; window._analisiGiocatoreIdx = giocatoreIdx;
                        var _cScartoResult = window.calcolaScartoPer(_cVirtualIdx, true);
                        window._analisiData = _savedAC; window._analisiScenario = _savedSC; window._analisiGiocatoreIdx = _savedIC;
                        d.opzioniScenario.pop(); // rimuovi opzione virtuale
                        scartiPreCalc[_opzCLabel] = _cScartoResult || null;

                        // Store per analizzaOpzC: d completo + carteUsate mappate
                        window._opzCFullData = d;
                        window._opzCCarteUsateD = _cCarteUsateD;

                        scoreOpzPreCalc[_opzCLabel] = { score: _opzCBestC.score };
                        var _cNuC = _cCarteUsateD.size; // usiamo la versione mappata su d
                        var _cMatteUsC = 0;
                        Object.keys(_cBDMap).forEach(function(oid) { if (_idIsMatta[oid]) _cMatteUsC++; });
                        statOpzPreCalc[_opzCLabel] = {
                            matteUsate: _cMatteUsC,
                            matteRim: _totalMatteDisp - _cMatteUsC,
                            carteRim: _totalCarteDisp - _cNuC - 1,
                            orfane: 0, scalNoi: 0, scalLoro: 0
                        };
                    }

                    // ---- OPZnM: variante matta solitaria (2 carte rimaste: matta + scarto) ----
                    if (!noOpz && d.opzioniScenario && window._calcolaVariantiM) {
                        var _mFirstIdx2 = d.opzioniScenario.length;
                        var _mInfo2 = window._calcolaVariantiM(d, _gameC, giocatoreIdx);
                        _mLabelMap = _mInfo2.mLabelMap || {};
                        for (var _mi = _mFirstIdx2; _mi < d.opzioniScenario.length; _mi++) {
                            var _mLblI = 'OPZ' + (_mi + 1);
                            uniqueOpzLabels.push(_mLblI);
                            var _mOptI = d.opzioniScenario[_mi];
                            if (_mOptI && _mOptI.mosse) {
                                var _mBD = {};
                                var _mComboLenI = {};
                                _comboSquadra.forEach(function(cb){ _mComboLenI[cb.id] = cb.carte.length; });
                                _mOptI.mosse.forEach(function(mossa, mIdx) {
                                    if (mossa.tipo === 'tris' || mossa.tipo === 'scala') {
                                        var fisiche = (mossa.carte||[]).filter(function(c){return !c.isJolly&&!c.isPinella;});
                                        var usaMattaM = (mossa.carte||[]).some(function(c){return c.isJolly||c.isPinella;});
                                        var dbM = mossa.tipo==='tris' ? ('T'+(fisiche[0]?fisiche[0].numero:'?')) : ('S'+(fisiche[0]?fisiche[0].seme:'?'));
                                        var csM = _mLblI+'-'+mIdx+'-'+dbM;
                                        (mossa.carte||[]).forEach(function(c){ _mBD[c.id]={label:_mLblI,valore:1,comboSegreta:csM,isCalata:false,badgeTesto:null,targetLength:mossa.carte.length,mossaIdx:mIdx,mossaUsaMatta:usaMattaM}; });
                                    } else if (mossa.tipo === 'calata' && mossa.carta) {
                                        var cidM = mossa.combo ? mossa.combo.id : null;
                                        var baseLenM = (cidM !== null && _mComboLenI[cidM] !== undefined) ? _mComboLenI[cidM] : (mossa.combo ? mossa.combo.carte.length : 0);
                                        var tlM = baseLenM + 1;
                                        if (cidM !== null) _mComboLenI[cidM] = tlM;
                                        _mBD[mossa.carta.id]={label:_mLblI,valore:1,comboSegreta:null,isCalata:true,badgeTesto:String(tlM),targetLength:tlM,mossaIdx:mIdx,mossaUsaMatta:!!mossa.isMattaSolitaria};
                                    }
                                });
                                d.classifica.forEach(function(r){ if(r.cartaRef&&r.breakdown&&_mBD[r.cartaRef.id]) r.breakdown.push(_mBD[r.cartaRef.id]); });
                            }
                        }
                        tutteLeColonneAVisualizzare = uniqueOpzLabels;
                        // Pre-calc scarto, score, stat per le M labels
                        Object.keys(_mLabelMap).forEach(function(mLblKey) {
                            var idx = parseInt(mLblKey.replace('OPZ','')) - 1;
                            if (_scoreFromDiag[mLblKey] === undefined) {
                                console.warn('⚠️ [DEBUG PANEL] Score non trovato in _diagData per variante M: ' + mLblKey);
                            }
                            scoreOpzPreCalc[mLblKey] = _scoreFromDiag[mLblKey] || null;
                            scartiPreCalc[mLblKey] = scoreOpzPreCalc[mLblKey] ? { carta: scoreOpzPreCalc[mLblKey].cartaScarto, cartaRef: scoreOpzPreCalc[mLblKey].cartaRef } : null;
                            var _mSid = scoreOpzPreCalc[mLblKey] && scoreOpzPreCalc[mLblKey].cartaRef ? scoreOpzPreCalc[mLblKey].cartaRef.id : null;
                            var _mOpt2 = d.opzioniScenario[idx];
                            if (_mOpt2) {
                                var _mMu=0; if(_mOpt2.carteUsate){_mOpt2.carteUsate.forEach(function(id){if(_idIsMatta[id])_mMu++;});}
                                var _mNu=_mOpt2.carteUsate?_mOpt2.carteUsate.size:0;
                                if (!_gioc2.haPozzetto && scoreOpzPreCalc[mLblKey]) {
                                    var _mRemAfter = _totalCarteDisp - _mNu;
                                    var _mIsPozz = window._analisiScenario === 'scarti' ? _mRemAfter === 1 : _mRemAfter === 0;
                                    var _mIsBurr = (_mOpt2.mosse || []).some(function(m) { return (m.tipo==='tris'||m.tipo==='scala') && m.carte && m.carte.length >= 7; });
                                    if (_mIsPozz && !_mIsBurr) {
                                        var _pbM = window.coeffScoreOpz.premioPozzetto || 0;
                                        scoreOpzPreCalc[mLblKey] = Object.assign({}, scoreOpzPreCalc[mLblKey], { score: scoreOpzPreCalc[mLblKey].score + _pbM });
                                    }
                                }
                                var _mRim=d.classifica.filter(function(r){return _originiMano(r)&&!r.isMatta&&!(_mOpt2.carteUsate&&_mOpt2.carteUsate.has(r.cartaRef.id))&&r.cartaRef.id!==_mSid;});
                                var _mSn=_mRim.filter(function(r){return _scalaNoi.some(function(cb){return _isAttaccabileAdAvversario(r.cartaRef,cb);});}).length;
                                var _mSl=_mRim.filter(function(r){return _scalaLoro.some(function(cb){return _isAttaccabileAdAvversario(r.cartaRef,cb);});}).length;
                                var _mOrf=(scoreOpzPreCalc[mLblKey]&&scoreOpzPreCalc[mLblKey].orfane!==undefined)?scoreOpzPreCalc[mLblKey].orfane:0;
                                statOpzPreCalc[mLblKey]={matteUsate:_mMu,matteRim:_totalMatteDisp-_mMu,carteRim:_totalCarteDisp-_mNu-1,orfane:_mOrf,scalNoi:_mSn,scalLoro:_mSl};
                            }
                        });
                    }

                    // ---- OPZnV: variante V per faseVincoloMano (pota calate violanti) ----
                    var _vLabelMap = {};
                    if (!noOpz && scenario === 'scarti' && window.opener && window.opener._calcolaVariantiV) {
                        var _gameV2 = window.opener.game;
                        var _giocV2 = _gameV2.giocatori[giocatoreIdx];
                        var _comboV2 = _giocV2.squadra === 0 ? _gameV2.combinazioniNoi : _gameV2.combinazioniLoro;
                        var _faseVincV2 = _giocV2.haPozzetto && !_comboV2.some(function(cb) { return cb.isBurraco; });
                        if (_faseVincV2) {
                            // Costruisce lista opzioni violanti (rim < 1)
                            var _violantiV2 = [];
                            uniqueOpzLabels.forEach(function(lbl) {
                                var idx = parseInt(lbl.replace('OPZ','')) - 1;
                                if (idx < 0) return;
                                var opt = d.opzioniScenario[idx];
                                if (!opt) return;
                                var _nu = opt.carteUsate ? opt.carteUsate.size : 0;
                                if (_totalCarteDisp - _nu - 1 < 1) {
                                    _violantiV2.push({ opzIdx: idx, analisiData: d, _labelMaps: { bLabelMap: _bLabelMap, mLabelMap: _mLabelMap } });
                                }
                            });
                            if (_violantiV2.length > 0) {
                                var _vSavedD2  = window.opener._analisiData;
                                var _vSavedI2  = window.opener._analisiGiocatoreIdx;
                                var _vSavedS2  = window.opener._analisiScenario;
                                window.opener._analisiData = d;
                                window.opener._analisiGiocatoreIdx = giocatoreIdx;
                                window.opener._analisiScenario = 'scarti';
                                var bestVP = window.opener._calcolaVariantiV(_violantiV2, _totalCarteDisp);
                                window.opener._analisiData = _vSavedD2;
                                window.opener._analisiGiocatoreIdx = _vSavedI2;
                                window.opener._analisiScenario = _vSavedS2;

                                if (bestVP) {
                                    var vIdxP = d.opzioniScenario.length;
                                    var vLblP = 'OPZ' + (vIdxP + 1);
                                    d.opzioniScenario.push({ mosse: bestVP.mosse, carteUsate: bestVP.carteUsate, descCarte: vLblP });
                                    // Calcola score/scarto/stat per la V variant, con combo proiettate post-calata
                                    window._analisiData = d;
                                    window._analisiGiocatoreIdx = giocatoreIdx;
                                    var _vComboSqRaw = _giocV2.squadra === 0 ? _gameV2.combinazioniNoi : _gameV2.combinazioniLoro;
                                    window.opener._comboSquadraOverride = window.opener._proiettaComboConCalate(_vComboSqRaw, bestVP.mosse);
                                    if (_scoreFromDiag[vLblP] === undefined) {
                                        console.warn('⚠️ [DEBUG PANEL] Score non trovato in _diagData per variante P/V: ' + vLblP);
                                    }
                                    scoreOpzPreCalc[vLblP] = _scoreFromDiag[vLblP] || null;
                                    window.opener._comboSquadraOverride = null;
                                    // Inietta breakdown V in d.classifica (come per B variant)
                                    var _vBD = {};
                                    var _vComboLen = {};
                                    _comboSquadra.forEach(function(cb){ _vComboLen[cb.id] = cb.carte.length; });
                                    (bestVP.mosse || []).forEach(function(mossa, mIdx) {
                                        if (mossa.tipo === 'tris' || mossa.tipo === 'scala') {
                                            var fisiche = (mossa.carte||[]).filter(function(c){return !c.isJolly&&!c.isPinella;});
                                            var usaMatta = (mossa.carte||[]).some(function(c){return c.isJolly||c.isPinella;});
                                            var db = mossa.tipo==='tris' ? ('T'+(fisiche[0]?fisiche[0].numero:'?')) : ('S'+(fisiche[0]?fisiche[0].seme:'?'));
                                            var cs = vLblP+'-'+mIdx+'-'+db;
                                            (mossa.carte||[]).forEach(function(c){ _vBD[c.id]={label:vLblP,valore:1,comboSegreta:cs,isCalata:false,badgeTesto:null,targetLength:mossa.carte.length,mossaIdx:mIdx,mossaUsaMatta:usaMatta}; });
                                        } else if (mossa.tipo === 'calata' && mossa.carta) {
                                            var cid = mossa.combo ? mossa.combo.id : null;
                                            var baseLen = (cid !== null && _vComboLen[cid] !== undefined) ? _vComboLen[cid] : (mossa.combo ? mossa.combo.carte.length : 0);
                                            var tl = baseLen + 1;
                                            if (cid !== null) _vComboLen[cid] = tl;
                                            _vBD[mossa.carta.id]={label:vLblP,valore:1,comboSegreta:null,isCalata:true,badgeTesto:String(tl),targetLength:tl,mossaIdx:mIdx,mossaUsaMatta:false};
                                        }
                                    });
                                    d.classifica.forEach(function(r){ if(r.cartaRef&&r.breakdown&&_vBD[r.cartaRef.id]) r.breakdown.push(_vBD[r.cartaRef.id]); });
                                    scartiPreCalc[vLblP] = scoreOpzPreCalc[vLblP] ? { carta: scoreOpzPreCalc[vLblP].cartaScarto, cartaRef: scoreOpzPreCalc[vLblP].cartaRef } : null;
                                    var _vSidP = scoreOpzPreCalc[vLblP] && scoreOpzPreCalc[vLblP].cartaRef ? scoreOpzPreCalc[vLblP].cartaRef.id : null;
                                    var _vOpt = d.opzioniScenario[vIdxP];
                                    if (_vOpt) {
                                        var _vMu=0; if(_vOpt.carteUsate){_vOpt.carteUsate.forEach(function(id){if(_idIsMatta[id])_vMu++;});}
                                        var _vNu=_vOpt.carteUsate?_vOpt.carteUsate.size:0;
                                        var _vRim2=d.classifica.filter(function(r){return _originiMano(r)&&!r.isMatta&&!(_vOpt.carteUsate&&_vOpt.carteUsate.has(r.cartaRef.id))&&r.cartaRef.id!==_vSidP;});
                                        var _vSn=_vRim2.filter(function(r){return _scalaNoi.some(function(cb){return _isAttaccabileAdAvversario(r.cartaRef,cb);});}).length;
                                        var _vSl=_vRim2.filter(function(r){return _scalaLoro.some(function(cb){return _isAttaccabileAdAvversario(r.cartaRef,cb);});}).length;
                                        var _vOrf=(scoreOpzPreCalc[vLblP]&&scoreOpzPreCalc[vLblP].orfane!==undefined)?scoreOpzPreCalc[vLblP].orfane:0;
                                        statOpzPreCalc[vLblP]={matteUsate:_vMu,matteRim:_totalMatteDisp-_vMu,carteRim:_totalCarteDisp-_vNu-1,orfane:_vOrf,scalNoi:_vSn,scalLoro:_vSl};
                                    }
                                    // Risolve label leggibile (es. OPZ1V)
                                    var _vSrcRaw = bestVP.srcCand.opzIdx === -1 ? 'OPZ0' : 'OPZ' + (bestVP.srcCand.opzIdx + 1);
                                    var _vSrcLbl = (_bLabelMap[_vSrcRaw] ? _bLabelMap[_vSrcRaw] + 'B' : (_mLabelMap[_vSrcRaw] ? _mLabelMap[_vSrcRaw] + 'M' : _vSrcRaw));
                                    _vLabelMap[vLblP] = _vSrcLbl + 'V';
                                    uniqueOpzLabels.push(vLblP);
                                    tutteLeColonneAVisualizzare = uniqueOpzLabels;
                                }
                            }
                        }
                    }

                    // Build tabella: header (ora dopo OPZnB injection, con B columns incluse)
                    bodyHTML += '<div style="padding:8px 12px; overflow-x:auto;">' +
                        '<table style="font-size:11px;border-collapse:collapse;width:100%">';
                    bodyHTML += '<tr style="border-bottom:1px solid #777; color:#fff;">' +
                        '<th style="text-align:left; padding:4px;">CARTA</th>';
                    for (var ci = 0; ci < _comboVis.length; ci++) {
                        var ciLabel = _labelCombo(_comboVis[ci].combo);
                        bodyHTML += '<th style="text-align:center; padding:4px; color:#9cf; border-left:2px solid #446;" title="' + ciLabel + '">' + ciLabel + '</th>';
                    }
                    var avvHeaderInserito = false;
                    for (var l3 = 0; l3 < tutteLeColonneAVisualizzare.length; l3++) {
                        var testataId = tutteLeColonneAVisualizzare[l3];
                        var labelVisuale = testataId;
                        var headerBg = '';
                        if (!avvHeaderInserito && testataId.startsWith('OPZ')) {
                            bodyHTML += '<th style="text-align:center; padding:4px; color:#f66; border-left:2px solid #844;" title="Lunghezza combo avversaria se si calasse questa carta">AVV</th>';
                            avvHeaderInserito = true;
                        }
                        if (testataId.startsWith('OPZ')) {
                            var _origBase = _bLabelMap[testataId];
                            if (_opzCBestC && testataId === _opzCBestC.opzCLabel) {
                                // OPZnC — colonna sacrificio carta (amber)
                                headerBg = 'background-color:rgba(255,160,0,0.2); border-left:2px solid #a80;';
                                bodyHTML += '<th style="cursor:pointer; text-align:center; padding:4px; color:#fb4; ' + headerBg + '" title="Sacrifica carta per rispettare vincolo mano" onclick="analizzaOpzC()">' + testataId + '</th>';
                            } else if (_origBase) {
                                labelVisuale = _origBase + 'B';
                                headerBg = 'background-color:rgba(50,150,50,0.15); border-left:1px dotted #585;';
                                var opzHIdx = parseInt(testataId.replace('OPZ','')) - 1;
                                bodyHTML += '<th style="cursor:pointer; text-align:center; padding:4px; color:#4a9; ' + headerBg + '" title="' + testataId + '" onclick="analizzaOpz(' + opzHIdx + ')">' + labelVisuale + '</th>';
                            } else if (_mLabelMap[testataId]) {
                                labelVisuale = _mLabelMap[testataId];
                                headerBg = 'background-color:rgba(200,130,0,0.15); border-left:1px dotted #885;';
                                var opzHIdx = parseInt(testataId.replace('OPZ','')) - 1;
                                bodyHTML += '<th style="cursor:pointer; text-align:center; padding:4px; color:#fc8; ' + headerBg + '" title="' + testataId + '" onclick="analizzaOpz(' + opzHIdx + ')">' + labelVisuale + '</th>';
                            } else if (_vLabelMap[testataId]) {
                                labelVisuale = _vLabelMap[testataId];
                                headerBg = 'background-color:rgba(100,180,255,0.15); border-left:1px dotted #46a;';
                                var opzHIdx = parseInt(testataId.replace('OPZ','')) - 1;
                                bodyHTML += '<th style="cursor:pointer; text-align:center; padding:4px; color:#8cf; ' + headerBg + '" title="' + testataId + '" onclick="analizzaOpz(' + opzHIdx + ')">' + labelVisuale + '</th>';
                            } else {
                                headerBg = 'background-color:rgba(100,100,100,0.2); border-left:2px solid #555;';
                                var opzHIdx = parseInt(testataId.replace('OPZ','')) - 1;
                                bodyHTML += '<th style="cursor:pointer; text-align:center; padding:4px; color:#4a9; ' + headerBg + '" title="' + testataId + '" onclick="analizzaOpz(' + opzHIdx + ')">' + labelVisuale + '</th>';
                            }
                        } else {
                            var isCST = testataId.startsWith('T') || testataId.startsWith('S') || testataId.startsWith('C');
                            labelVisuale = labelToLetter[testataId];
                            if (isCST && !testataId.startsWith('C')) {
                                headerBg = labelUsaMatta[testataId] ? 'background-color:rgba(255,165,0,0.2);' : 'background-color:rgba(255,120,0,0.5);';
                            }
                            bodyHTML += '<th style="text-align:center; padding:4px; color:#4a9; border-left:1px dotted #555; ' + headerBg + '" title="' + testataId + '">' + labelVisuale + '</th>';
                        }
                    }
                    if (!avvHeaderInserito) {
                        bodyHTML += '<th style="text-align:center; padding:4px; color:#f66; border-left:2px solid #844;" title="Lunghezza combo avversaria se si calasse questa carta">AVV</th>';
                    }
                    bodyHTML += '</tr>';

                    for (var i = 0; i < d.classifica.length; i++) {
                        var c = d.classifica[i];

                        var colorCarta = '#ddd';
                        if (c.origine === 'scarto') colorCarta = '#f80';
                        if (c.origine === 'mazzo') colorCarta = '#a49';
                        if (c.isMatta) colorCarta = '#0cf'; // Azzurro prevale sugli altri

                        bodyHTML += '<tr style="border-bottom:1px dotted #444;">' +
                            '<td style="padding:4px; color:' + colorCarta + '; font-weight:bold; white-space:nowrap;">' + c.carta + '</td>';

                        // Celle combo in campo (solo visibili)
                        for (var ci2 = 0; ci2 < _comboVis.length; ci2++) {
                            var est = _comboVis[ci2].est;
                            var ciCell = '-', ciCol = '#555';
                            if (est && c.cartaRef && est.usedIds.has(c.cartaRef.id)) {
                                var isRep = est.mattaReplacerIds.has(c.cartaRef.id);
                                ciCell = est.maxCon + '/' + est.maxSenza + (isRep ? '*' : '');
                                ciCol = '#9cf';
                            }
                            bodyHTML += '<td style="padding:4px; text-align:center; font-family:monospace; color:' + ciCol + '; border-left:2px solid #446;">' + ciCell + '</td>';
                        }

                        var valMap = {};
                        var comboMapInfo = {};
                        if (c.breakdown) {
                            for (var k = 0; k < c.breakdown.length; k++) {
                                valMap[c.breakdown[k].label] = c.breakdown[k].valore;
                                comboMapInfo[c.breakdown[k].label] = {
                                    comboSegreta: c.breakdown[k].comboSegreta,
                                    isCalata: c.breakdown[k].isCalata,
                                    badgeTesto: c.breakdown[k].badgeTesto,
                                    targetLength: c.breakdown[k].targetLength,
                                    mossaIdx: c.breakdown[k].mossaIdx,
                                    mossaUsaMatta: c.breakdown[k].mossaUsaMatta // Nuovo flag
                                };
                            }
                        }

                        var avvCellaInserita = false;
                        for (var l4 = 0; l4 < tutteLeColonneAVisualizzare.length; l4++) {
                            var colName = tutteLeColonneAVisualizzare[l4];

                            // Inserisce cella AVV prima delle OPZ
                            if (!avvCellaInserita && colName.startsWith('OPZ')) {
                                var avvLungh = c.avversaria ? c.avversaria.lunghezza : null;
                                var avvStr = avvLungh ? String(avvLungh) : '-';
                                var avvCol = avvLungh ? (avvLungh >= 7 ? '#f00' : avvLungh >= 5 ? '#f88' : '#f44') : '#555';
                                bodyHTML += '<td style="padding:4px; text-align:center; font-family:monospace; font-weight:bold; color:' + avvCol + '; border-left:2px solid #844;">' + avvStr + '</td>';
                                avvCellaInserita = true;
                            }

                            var valRow = valMap[colName];
                            var comboInfo = comboMapInfo[colName] || {};

                            var cellStr = '-';
                            var cellCol = '#555';
                            var bgCol = '';
                            var borderMod = '';

                            if (colName.startsWith('OPZ')) {
                                if (_bLabelMap[colName]) {
                                    borderMod = 'border-left:1px dotted #585;';
                                } else if (_mLabelMap[colName]) {
                                    borderMod = 'border-left:1px dotted #885;';
                                } else if (_opzCBestC && colName === _opzCBestC.opzCLabel) {
                                    borderMod = 'border-left:2px solid #a80;';
                                } else if (_vLabelMap[colName]) {
                                    borderMod = 'border-left:1px dotted #46a;';
                                } else {
                                    borderMod = 'border-left:2px solid #555;';
                                }
                            }

                            // Highlight scarto consigliato (blu) se cella non ha gia' uno sfondo
                            var isScartoPer = colName.startsWith('OPZ') && scartiPreCalc[colName] && c.cartaRef && scartiPreCalc[colName].cartaRef && scartiPreCalc[colName].cartaRef.id === c.cartaRef.id;

                            if (valRow !== undefined && valRow !== 0) {
                                var vPos = (valRow > 0);
                                cellCol = vPos ? '#4f4' : '#f44';
                                cellStr = (vPos ? '+' : '') + Number(valRow).toFixed(1);

                                // Gestione Sfondo Colori Combinazioni per OPZ e Target Badge
                                if (colName.startsWith('OPZ')) {
                                    // Per le colonne OPZ mostra la sigla della combo invece del valore numerico
                                    if (comboInfo.isCalata) {
                                        cellStr = '\u2192' + (comboInfo.badgeTesto || comboInfo.targetLength || '?');
                                    } else if (comboInfo.comboSegreta) {
                                        var _segParts = comboInfo.comboSegreta.split('-');
                                        var _descBreve = _segParts[_segParts.length - 1]; // es. 'T3' o 'SP'
                                        var _comboLen = '';
                                        if (_opzCBestC && colName === _opzCBestC.opzCLabel) {
                                            // OPZnC: mosse da bestC.opz
                                            var _mossaC = _opzCBestC.opz.mosse && comboInfo.mossaIdx !== undefined ? _opzCBestC.opz.mosse[comboInfo.mossaIdx] : null;
                                            if (_mossaC && _mossaC.carte) _comboLen = _mossaC.carte.length;
                                        } else {
                                            var _opzIdxForLen = parseInt(colName.replace('OPZ', '')) - 1;
                                            var _opzData = _opzIdxForLen === -1 ? null : (d.opzioniScenario ? d.opzioniScenario[_opzIdxForLen] : null);
                                            if (_opzData && _opzData.mosse && comboInfo.mossaIdx !== undefined && comboInfo.mossaIdx !== null) {
                                                var _mossa = _opzData.mosse[comboInfo.mossaIdx];
                                                if (_mossa && _mossa.carte) _comboLen = _mossa.carte.length;
                                            }
                                        }
                                        cellStr = _comboLen + _descBreve;
                                    }
                                    // Matta in OPZ -> testo azzurro per il punteggio
                                    if (c.isMatta) {
                                        cellCol = '#0cf'; // Azzurro
                                        // per avere contrasto, i background opachi non devono coprire l'azzurro
                                        // ma ok, ha chiesto testo punteggio azzurro
                                    }

                                    if (comboInfo.isCalata) {
                                        // Attacco in OPZ: niente viola, uso gradazione scala di grigio (scuro per combo corte, chiaro per combo lunghe).
                                        // targetLen ora include già la singola carta che si sta attaccando. Partiamo da minimo 4 carte (tris originale di 3 + 1 carta stendibile).
                                        var targetLen = comboInfo.targetLength || 4;
                                        // Gradazione di grigio da 60 (Dark, si maschera bene nei temi scuri) a salire di 25 per ogni target in più (diventa sempre più chiaro)
                                        var luminanza = Math.min(220, 60 + ((targetLen - 4) * 25));
                                        bgCol = 'background-color:rgb(' + luminanza + ', ' + luminanza + ', ' + luminanza + ');';
                                        
                                    } else if (comboInfo.comboSegreta) {
                                        // Usa l'indice mossa (0, 1, 2...) dal core, così OPZ1.mossa0 e OPZ2.mossa0 avranno = colore
                                        var idx = comboInfo.mossaIdx;
                                        if (idx === undefined || isNaN(idx)) {
                                            if (!assignedOpzColors[comboInfo.comboSegreta]) {
                                                assignedOpzColors[comboInfo.comboSegreta] = currentOpzColorIdx++;
                                            }
                                            idx = assignedOpzColors[comboInfo.comboSegreta];
                                        }
                                        var coloreCombo = opzPalette[idx % opzPalette.length];
                                        
                                        // Se la combinazione è sporca (usa matta), taglia lo sfondo a triangolo 
                                        // usando un linear gradient
                                        if (comboInfo.mossaUsaMatta) {
                                            bgCol = 'background: linear-gradient(135deg, transparent 50%, ' + coloreCombo + ' 50%);';
                                        } else {
                                            bgCol = 'background-color:' + coloreCombo + ';';
                                        }
                                        
                                        // Assicuriamo leggibilità del testo su sfondo opaco intenso (testo nero / ombra per #4f4 o azzurro)
                                        if (cellCol === '#0cf') {
                                            // Il testo è azzurro (matta testuale), lascialo cosi (#0cf).
                                        } else if (!comboInfo.mossaUsaMatta) {
                                            // Se non usa matta lo sfondo copre tutta la cella (alfa ~0.65) -> testo nero 
                                            cellCol = '#111';
                                        } else {
                                            // Se usa matta lo sfondo copre solo mezza cella. La leggibilità potrebbe essere
                                            // compromessa dal contrasto col grigio scuro globale o col colore. Lascio originale (#4f4/#f44)
                                        }
                                    }
                                } else {
                                    // Logica originale per i Conflitti sulle Metriche T/S/C
                                    var isCombinazioneMetrica = colName.startsWith('T') || colName.startsWith('S') || colName.startsWith('C');
                                    if (c.isConflitto && isCombinazioneMetrica) {
                                        bgCol = 'background-color:rgba(255, 0, 255, 0.2);'; 
                                    }
                                }
                            }

                            // Mostra "orf" se la carta rimane orfana in questa opzione
                            if (cellStr === '-' && colName.startsWith('OPZ') && c.cartaRef) {
                                var _sOPZ = scoreOpzPreCalc[colName];
                                if (_sOPZ && _sOPZ.orfaneIds && _sOPZ.orfaneIds.has(c.cartaRef.id)) {
                                    cellStr = 'orf';
                                    cellCol = '#666';
                                } else if (isScartoPer && _sOPZ && _sOPZ.scartoOrfana) {
                                    // La carta è lo scarto consigliato ed era orfana
                                    cellStr = 'orf';
                                    cellCol = '#666';
                                }
                            }

                            if (isScartoPer && bgCol === '') { bgCol = 'background-color:rgba(0,60,200,0.45);'; }
                            bodyHTML += '<td style="padding:4px; text-align:center; font-family:monospace; color:' + cellCol + '; border-left:1px dotted #555; ' + borderMod + bgCol + '">' + cellStr + '</td>';

                        }
                        if (!avvCellaInserita) {
                            var avvLungh = c.avversaria ? c.avversaria.lunghezza : null;
                            var avvStr = avvLungh ? String(avvLungh) : '-';
                            var avvCol = avvLungh ? (avvLungh >= 7 ? '#f00' : avvLungh >= 5 ? '#f88' : '#f44') : '#555';
                            bodyHTML += '<td style="padding:4px; text-align:center; font-family:monospace; font-weight:bold; color:' + avvCol + '; border-left:2px solid #844;">' + avvStr + '</td>';
                        }
                        bodyHTML += '</tr>';
                    }
                    // ---- Righe SCARTO e SCORE in fondo alla tabella ----
                    if (uniqueOpzLabels.length > 0) {
                        var colsSpan = 1 + _comboVis.length + 1; // CARTA + combo cols visibili + AVV
                        var rowBase = 'border-top:2px solid #666; background:rgba(0,0,60,0.5);';
                        bodyHTML += '<tr style="' + rowBase + '">';
                        bodyHTML += '<td colspan="' + colsSpan + '" style="padding:4px 6px; color:#8af; font-size:10px; font-weight:bold; letter-spacing:1px;">SCARTO</td>';
                        for (var scIdx = 0; scIdx < uniqueOpzLabels.length; scIdx++) {
                            var scLabel = uniqueOpzLabels[scIdx];
                            var scRes = scartiPreCalc[scLabel];
                            var scNome = scRes ? scRes.carta : '?';
                            var scBorder = _bLabelMap[scLabel] ? 'border-left:1px dotted #585;' : _mLabelMap[scLabel] ? 'border-left:1px dotted #885;' : _vLabelMap[scLabel] ? 'border-left:1px dotted #46a;' : 'border-left:2px solid #446;';
                            bodyHTML += '<td style="padding:4px; text-align:center; font-weight:bold; color:#4f4; ' + scBorder + '">' + scNome + '</td>';
                        }
                        bodyHTML += '</tr>';
                        bodyHTML += '<tr style="' + rowBase + '">';
                        bodyHTML += '<td style="padding:4px 6px; color:#8af; font-size:10px; font-weight:bold; letter-spacing:1px;">SCORE OPZ</td>';
                        // Punteggi incrementali per ogni combo in campo (solo visibili)
                        for (var ci_sc = 0; ci_sc < _comboVis.length; ci_sc++) {
                            var combo_sc = _comboVis[ci_sc].combo;
                            var est_sc = _comboVis[ci_sc].est;
                            var scComboTxt = '-';
                            if (est_sc && est_sc.maxCon > combo_sc.carte.length) {
                                var pCon = _premioBaseCombo(combo_sc.tipo, est_sc.maxCon) - _premioBaseCombo(combo_sc.tipo, combo_sc.carte.length);
                                var pSenza = _premioBaseCombo(combo_sc.tipo, est_sc.maxSenza) - _premioBaseCombo(combo_sc.tipo, combo_sc.carte.length);
                                scComboTxt = pCon + '/' + pSenza;
                            }
                            bodyHTML += '<td style="padding:4px; text-align:center; color:#ff8; border-left:2px solid #446;">' + scComboTxt + '</td>';
                        }
                        // Cella AVV
                        bodyHTML += '<td style="padding:4px; text-align:center; color:#555; border-left:2px solid #844;">-</td>';
                        for (var scIdx2 = 0; scIdx2 < uniqueOpzLabels.length; scIdx2++) {
                            var _lbl2 = uniqueOpzLabels[scIdx2];
                            var scRes2 = scoreOpzPreCalc[_lbl2];
                            var scScore2 = scRes2 ? scRes2.score.toFixed(1) : '-';
                            var scCol2 = _bLabelMap[_lbl2] ? '#af8' : _mLabelMap[_lbl2] ? '#fc8' : _vLabelMap[_lbl2] ? '#8cf' : '#ff8';
                            var scBorder2 = _bLabelMap[_lbl2] ? 'border-left:1px dotted #585;' : _mLabelMap[_lbl2] ? 'border-left:1px dotted #885;' : _vLabelMap[_lbl2] ? 'border-left:1px dotted #46a;' : 'border-left:2px solid #446;';
                            bodyHTML += '<td style="padding:4px; text-align:center; color:' + scCol2 + '; ' + scBorder2 + '">' + scScore2 + '</td>';
                        }
                        bodyHTML += '</tr>';
                        // Riga MATTE usate/rimanenti
                        bodyHTML += '<tr style="' + rowBase + '">';
                        bodyHTML += '<td colspan="' + colsSpan + '" style="padding:4px 6px; color:#8af; font-size:10px; font-weight:bold; letter-spacing:1px;">MATTE us/rim</td>';
                        for (var scIdx3 = 0; scIdx3 < uniqueOpzLabels.length; scIdx3++) {
                            var stRes3 = statOpzPreCalc[uniqueOpzLabels[scIdx3]];
                            var stTxt3 = stRes3 ? stRes3.matteUsate + '/' + stRes3.matteRim : '-';
                            var stCol3 = stRes3 && stRes3.matteUsate > 0 ? '#faa' : '#888';
                            var stBorder3 = _bLabelMap[uniqueOpzLabels[scIdx3]] ? 'border-left:1px dotted #585;' : _mLabelMap[uniqueOpzLabels[scIdx3]] ? 'border-left:1px dotted #885;' : _vLabelMap[uniqueOpzLabels[scIdx3]] ? 'border-left:1px dotted #46a;' : 'border-left:2px solid #446;';
                            bodyHTML += '<td style="padding:4px; text-align:center; color:' + stCol3 + '; ' + stBorder3 + '">' + stTxt3 + '</td>';
                        }
                        bodyHTML += '</tr>';
                        // Riga CARTE RIMANENTI / ORFANE
                        bodyHTML += '<tr style="' + rowBase + '">';
                        bodyHTML += '<td colspan="' + colsSpan + '" style="padding:4px 6px; color:#8af; font-size:10px; font-weight:bold; letter-spacing:1px;">rim/Orfane</td>';
                        for (var scIdx4 = 0; scIdx4 < uniqueOpzLabels.length; scIdx4++) {
                            var stRes4 = statOpzPreCalc[uniqueOpzLabels[scIdx4]];
                            var rim4 = stRes4 !== undefined ? stRes4.carteRim : '-';
                            var orf4 = stRes4 !== undefined ? stRes4.orfane : '-';
                            var colRim4 = stRes4 && stRes4.carteRim <= 1 ? '#f84' : '#aaa';
                            var colOrf4 = stRes4 && stRes4.orfane >= 3 ? '#f44' : stRes4 && stRes4.orfane >= 1 ? '#f84' : '#666';
                            var cell4 = '<span style="color:' + colRim4 + ';">' + rim4 + '</span>' +
                                        '<span style="color:#555;">/</span>' +
                                        '<span style="color:' + colOrf4 + ';">' + orf4 + '</span>';
                            var stBorder4 = _bLabelMap[uniqueOpzLabels[scIdx4]] ? 'border-left:1px dotted #585;' : _mLabelMap[uniqueOpzLabels[scIdx4]] ? 'border-left:1px dotted #885;' : _vLabelMap[uniqueOpzLabels[scIdx4]] ? 'border-left:1px dotted #46a;' : 'border-left:2px solid #446;';
                            bodyHTML += '<td style="padding:4px; text-align:center; font-family:monospace; ' + stBorder4 + '">' + cell4 + '</td>';
                        }
                        bodyHTML += '</tr>';
                        // Riga SCALABILI NOI / LORO
                        bodyHTML += '<tr style="' + rowBase + '">';
                        bodyHTML += '<td colspan="' + colsSpan + '" style="padding:4px 6px; color:#8af; font-size:10px; font-weight:bold; letter-spacing:1px;">Scal noi/loro</td>';
                        for (var scIdx5 = 0; scIdx5 < uniqueOpzLabels.length; scIdx5++) {
                            var stRes5 = statOpzPreCalc[uniqueOpzLabels[scIdx5]];
                            var noi5  = stRes5 !== undefined ? stRes5.scalNoi  : '-';
                            var loro5 = stRes5 !== undefined ? stRes5.scalLoro : '-';
                            var colNoi5  = stRes5 && stRes5.scalNoi  > 0 ? '#4f8' : '#666';
                            var colLoro5 = stRes5 && stRes5.scalLoro > 0 ? '#f44' : '#666';
                            var cell5 = '<span style="color:' + colNoi5 + ';">' + noi5 + '</span>' +
                                        '<span style="color:#555;">/</span>' +
                                        '<span style="color:' + colLoro5 + ';">' + loro5 + '</span>';
                            var stBorder5 = _bLabelMap[uniqueOpzLabels[scIdx5]] ? 'border-left:1px dotted #585;' : _mLabelMap[uniqueOpzLabels[scIdx5]] ? 'border-left:1px dotted #885;' : _vLabelMap[uniqueOpzLabels[scIdx5]] ? 'border-left:1px dotted #46a;' : 'border-left:2px solid #446;';
                            bodyHTML += '<td style="padding:4px; text-align:center; font-family:monospace; ' + stBorder5 + '">' + cell5 + '</td>';
                        }
                        bodyHTML += '</tr>';
                    }
                    bodyHTML += '</table></div>';
                    // d viene letto da _diagData (stato al momento della decisione AI) con copia di lavoro.
                    // Le opzioni B/M iniettate sono valide per tutta la sessione di visualizzazione.
                }

                // Renderizza inline nella debug window (no modal overlay)
                var root = document.getElementById('analisi-root');
                if (root) root.innerHTML = bodyHTML;
            } catch(e) {
                alert("Errore Analisi Parallela: " + e.message + "\\n" + e.stack);
            }
        }

        // Helper: apre un modal generico
        function apriModal(titolo, body, footer, contentStyle) {
            var cs = contentStyle || 'width:1080px; max-width:95vw; min-height:80vh; max-height:95vh; overflow-y:auto; position:absolute; right:20px; top:20px; margin:0;';
            var html = '<div class="modal-overlay" onclick="chiudiModal(event)">' +
                '<div class="modal-content" onclick="event.stopPropagation()" style="' + cs + '">' +
                    '<div class="modal-header">' +
                        '<span class="modal-title">' + titolo + '</span>' +
                        '<span class="modal-close" onclick="chiudiModal()">&times;</span>' +
                    '</div>' +
                    body +
                    (footer ? '<div class="modal-footer" style="font-size:11px;color:#999;border-top:1px solid #444;padding:6px 12px">' +
                        footer + '</div>' : '') +
                '</div></div>';
            document.body.insertAdjacentHTML('beforeend', html);
        }

        function chiudiModal(event) {
            if (event && event.target.className !== 'modal-overlay') return;
            var modal = document.querySelector('.modal-overlay');
            if (modal) modal.remove();
        }

        function scaricaStatoJSON() {
            try {
                if (!window.opener || !window.opener.game) {
                    alert('Impossibile accedere allo stato del gioco principale.');
                    return;
                }
                var g = window.opener.game;
                
                // Creiamo un clone filtrato per evitare riferimenti circolari
                var _nomeCartaDebug = function(c) {
                    if (c.numero >= 50) return 'JO';
                    if (c.isPinella) return '2' + c.seme + '(pin)';
                    return c.numero + c.seme;
                };
                var carteMap = {};
                // Ricostruisce la mappa da tutte le carte del mazzo (incluse quelle distribuite)
                var _allCards = [];
                if (window.opener.tutteLeCarte) {
                    _allCards = Object.values(window.opener.tutteLeCarte);
                } else if (g.mazzo) {
                    // Fallback: raccoglie da mazzo + mani + scarti + combinazioni
                    var _seen = {};
                    var _addCards = function(arr) { arr.forEach(function(c){ if(c && c.id !== undefined && !_seen[c.id]){ _seen[c.id]=true; _allCards.push(c); } }); };
                    _addCards(g.mazzo);
                    g.giocatori.forEach(function(p){ _addCards(p.carte || []); });
                    _addCards(g.scarti || []);
                    (g.combinazioniNoi || []).forEach(function(cb){ _addCards(cb.carte || []); });
                    (g.combinazioniLoro || []).forEach(function(cb){ _addCards(cb.carte || []); });
                    (g.pozzetti || []).forEach(function(pz){ _addCards(pz || []); });
                }
                _allCards.forEach(function(c) {
                    carteMap[c.id] = { num: c.numero, seme: c.seme, desc: _nomeCartaDebug(c) };
                });

                var cloneSafe = {
                    turno: g.turno,
                    carteMap: carteMap,
                    fase: g.fase,
                    giocatoreCorrente: g.giocatoreCorrente,
                    mazzoCopertoSize: g.mazzo.length,
                    scarti: g.scarti.map(c => ({id: c.id, num: c.numero, seme: c.seme, punti: c.punti})),
                    giocatori: g.giocatori.map(p => ({
                        nome: p.nome, squadra: p.squadra, carteSize: p.carte.length, haPozzetto: p.haPozzetto,
                        personaggio: p.personaggio ? p.personaggio.nome : 'umano',
                        coeff: p.coefficienti || {},
                        carteScoperte: p.carte.map(c => ({id: c.id, num: c.numero, seme: c.seme, punti: c.punti})), // baro un po' e salvo le carte
                        osservazioni: p.osservazioni // salva l'intero storico limitato delle analisi
                    })),
                    combinazioniNoi: g.combinazioniNoi.map(cb => ({carte: cb.carte.map(c=>c.id), isBurraco: cb.isBurraco, punti: cb.punti})),
                    combinazioniLoro: g.combinazioniLoro.map(cb => ({carte: cb.carte.map(c=>c.id), isBurraco: cb.isBurraco, punti: cb.punti})),
                    diagData: (function() {
                        var dd = window.opener._diagData;
                        if (!dd) return null;
                        var out = {};
                        ['prePesca', 'postPesca', 'postPozzetto'].forEach(function(fase) {
                            if (!dd[fase]) return;
                            var fd = dd[fase];
                            out[fase] = {
                                giocatore: fd.giocatore,
                                scenari: fd.scenari,
                                candidati: (fd.candidati || []).map(function(c) {
                                    return {
                                        scenario: c.scenario,
                                        label: c.label,
                                        score: c.score,
                                        opzScore: c.opzScore,
                                        mazzBonus: c.mazzBonus,
                                        pozzBonus: c.pozzBonus,
                                        scartoCarta: c.scartoCarta,
                                        rispettaVincolo: c.rispettaVincolo,
                                        carteRim: c.carteRim
                                    };
                                }),
                                best: fd.best ? {
                                    scenario: fd.best.scenario,
                                    label: fd.best.label,
                                    score: fd.best.score,
                                    opzScore: fd.best.opzScore,
                                    mazzBonus: fd.best.mazzBonus,
                                    pozzBonus: fd.best.pozzBonus,
                                    scartoCarta: fd.best.scartoCarta
                                } : null,
                                logLines: fd.logLines
                            };
                        });
                        return out;
                    })()
                };

                var dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(cloneSafe, null, 2));
                var dlAnchorElem = document.createElement('a');
                dlAnchorElem.setAttribute("href", dataStr);
                dlAnchorElem.setAttribute("download", "burraco_debug_turno_" + g.turno + ".json");
                document.body.appendChild(dlAnchorElem); // richiesto da firefox
                dlAnchorElem.click();
                dlAnchorElem.remove();
            } catch (err) {
                alert('Errore durante esportazione JSON: ' + err.message);
            }
        }

        // ============================================================
        // CALCOLO SCARTO per OPZ selezionata (Algoritmo B - scoring ex-novo)
        // ============================================================

        function _isAttaccabileAdAvversario(carta, combo) {
            return (window.opener || window).isCartaAttaccabileACombo(carta, combo);
        }

        window.calcolaScartoPer = function(opzIdx, silent) {
            var con = window.opener ? window.opener.console : console;
            if (silent) { con = { group: function(){}, groupEnd: function(){}, log: function(){}, warn: function(){} }; }
            var d = window._analisiData;
            if (!d || !d.opzioniScenario) { con.log('[Scarto] Nessun dato analisi disponibile'); return null; }
            var opt = d.opzioniScenario[opzIdx];
            if (!opt && opzIdx !== -1) { con.log('[Scarto] OPZ' + (opzIdx + 1) + ' non trovata'); return null; }

            var _w = window.opener || window;
            var game = _w.game;
            var Strategia = _w.Strategia;
            var giocatore = game.giocatori[window._analisiGiocatoreIdx];
            var comboAvversarie = giocatore.squadra === 0 ? game.combinazioniLoro : game.combinazioniNoi;
            var comboSquadra = giocatore.squadra === 0 ? game.combinazioniNoi : game.combinazioniLoro;

            var opzLabel = opzIdx === -1 ? 'OPZ0' : ('OPZ' + (opzIdx + 1));
            var opzDesc = opt ? (opt.descCarte || '?') : 'nessuna combinazione';
            con.group('=== CALCOLO SCARTO per ' + opzLabel + ' [' + opzDesc + '] ===');
            con.log('Scenario:', window._analisiScenario, '| Giocatore:', d.giocatore, '| Combo avversarie a terra:', comboAvversarie.length);

            var carteUsateSet = opt ? opt.carteUsate : new Set();
            var candidati = d.classifica.filter(function(r) {
                return (r.origine === 'mano' || r.origine === 'mazzo' || r.origine === 'scarto') && !carteUsateSet.has(r.cartaRef.id);
            });
            con.log('Carte residue candidabili (' + candidati.length + '): ' + candidati.map(function(r) { return r.carta; }).join(', '));
            if (candidati.length === 0) { con.log('Nessuna carta residua'); con.groupEnd(); return null; }

            // Pre-calcola pericoli avversari (tutte le combo, non solo la prima)
            var pericoliAvversari = {};
            candidati.forEach(function(r) {
                var pericoli = [];
                comboAvversarie.forEach(function(combo) {
                    if (_isAttaccabileAdAvversario(r.cartaRef, combo)) {
                        pericoli.push({ lunghezza: combo.carte.length + 1, tipo: combo.tipo === 1 ? 'T' : 'S',
                            desc: combo.carte.map(function(cc) { return Strategia.nomeCarta ? Strategia.nomeCarta(cc) : (cc.numero + (cc.seme||'')); }).join(' ') });
                    }
                });
                pericoliAvversari[r.cartaRef.id] = pericoli;
            });

            // Pre-calcola utilità propria (combo della propria squadra)
            var pericoliPropri = {};
            candidati.forEach(function(r) {
                var propri = [];
                comboSquadra.forEach(function(combo) {
                    if (_isAttaccabileAdAvversario(r.cartaRef, combo)) {
                        propri.push({ lunghezza: combo.carte.length + 1, tipo: combo.tipo === 1 ? 'T' : 'S',
                            desc: combo.carte.map(function(cc) { return Strategia.nomeCarta ? Strategia.nomeCarta(cc) : (cc.numero + (cc.seme||'')); }).join(' ') });
                    }
                });
                pericoliPropri[r.cartaRef.id] = propri;
            });

            // FASE 1: Esclusioni assolute
            con.group('FASE 1 — Esclusioni assolute');
            var fase1 = [];
            candidati.forEach(function(r) {
                if (r.isMatta) { con.log('[ESCLUSA] ' + r.carta + ' -> jolly / pinella'); return; }
                var complBurraco = (pericoliAvversari[r.cartaRef.id] || []).some(function(p) { return p.lunghezza >= 7; });
                if (complBurraco) {
                    var pb = pericoliAvversari[r.cartaRef.id].find(function(p) { return p.lunghezza >= 7; });
                    con.log('[ESCLUSA] ' + r.carta + ' -> completerebbe burraco! (' + pb.desc + ' -> ' + pb.lunghezza + pb.tipo + ')');
                    return;
                }
                fase1.push(r);
            });
            if (fase1.length === 0) { fase1 = candidati.filter(function(r) { return !r.isMatta; }); if (fase1.length === 0) fase1 = candidati; }
            con.log('Rimanenti (' + fase1.length + '): ' + fase1.map(function(r) { return r.carta; }).join(', '));
            con.groupEnd();

            // FASE 2: Connettivita residua
            con.group('FASE 2 — Connettivita residua nella mano ridotta');
            var connettivita = {};
            fase1.forEach(function(r) {
                var conn = 0; var detConn = [];
                fase1.filter(function(x) { return x.cartaRef.id !== r.cartaRef.id; }).forEach(function(x) {
                    if (x.isMatta || r.isMatta) return;
                    if (x.cartaRef.numero === r.cartaRef.numero) { conn++; detConn.push(x.carta + '(T)'); return; }
                    if (x.cartaRef.seme && x.cartaRef.seme === r.cartaRef.seme) {
                        var dist = Math.abs((x.cartaRef.numero||0) - (r.cartaRef.numero||0));
                        if (dist === 1) { conn++; detConn.push(x.carta + '(S)'); }
                        else if (dist === 2) { conn += 0.5; detConn.push(x.carta + '(S~buco)'); }
                    }
                });
                connettivita[r.cartaRef.id] = conn;
                con.log(r.carta + (conn === 0 ? ' -> ORFANA' : ' -> conn=' + conn + ' [' + detConn.join(', ') + ']'));
            });
            con.groupEnd();

            // FASE 3: Scoring ex-novo
            // Stesso conteggio del monte che fa il motore in burraco-core.js:
            // se questa spiegazione non lo rifacesse, il pannello mostrerebbe
            // una classifica diversa da quella su cui l'IA decide davvero.
            var _monte = {}, _monteSeme = {};
            (game.scarti || []).forEach(function(c) {
                if (!c || c.isJolly || c.isPinella) return;
                _monte[c.numero] = (_monte[c.numero] || 0) + 1;
                if (!c.seme) return;
                var s = _monteSeme[c.seme] || (_monteSeme[c.seme] = {});
                s[c.numero] = true;
                if (c.numero === 1) s[14] = true;
            });
            var _faScalaNelMonte = function(carta) {
                var s = carta.seme && _monteSeme[carta.seme];
                if (!s) return false;
                var valori = carta.numero === 1 ? [1, 14] : [carta.numero];
                for (var k = 0; k < valori.length; k++) {
                    var v = valori[k];
                    if (s[v - 2] && s[v - 1]) return true;   // due vicini sotto
                    if (s[v - 1] && s[v + 1]) return true;   // uno per parte
                    if (s[v + 1] && s[v + 2]) return true;   // due vicini sopra
                }
                return false;
            };

            con.group('FASE 3 — Scoring ex-novo  (A:decentralizzazione | B:connettivita | C:pericolo avv | D:utile propria | E:monte scarti)');
            var scoreFase3 = fase1.map(function(r) {
                var score = 0; var righe = [];
                var centralita = Strategia.getCentralita ? Strategia.getCentralita(r.cartaRef.numero) : 0.5;
                var cff = window.coeffScoreOpz;
                var scoreDecent = (1 - centralita) * (cff.coeffScartoDecent || 5);
                score += scoreDecent;
                righe.push('  A) Decentralizzazione: num=' + r.cartaRef.numero + ', getCentralita=' + centralita.toFixed(2) + '  =>  (1-' + centralita.toFixed(2) + ')*' + (cff.coeffScartoDecent || 5) + ' = ' + scoreDecent.toFixed(1));
                var conn = connettivita[r.cartaRef.id] || 0;
                var scoreConn = -(conn * (cff.coeffScartoConn || 8));
                if (conn > 0) { score += scoreConn; righe.push('  B) Connettivita: ' + conn + ' conn * -' + (cff.coeffScartoConn || 8) + ' = ' + scoreConn.toFixed(1)); }
                else { righe.push('  B) Connettivita: orfana, nessuna penalita'); }
                var pericoli = pericoliAvversari[r.cartaRef.id] || [];
                if (pericoli.length > 0) {
                    var peggiore = pericoli.reduce(function(w, p) { return p.lunghezza > w.lunghezza ? p : w; }, pericoli[0]);
                    var altriDesc = pericoli.length > 1 ? ' (altri ignorati: ' + pericoli.filter(function(p) { return p !== peggiore; }).map(function(p) { return p.lunghezza + p.tipo; }).join(', ') + ')' : '';
                    var cf = window.coeffScoreOpz;
                    var pen = peggiore.lunghezza >= 6 ? -(cf.penScarto6c || 25) : peggiore.lunghezza === 5 ? -(cf.penScarto5c || 15) : -(cf.penScarto4c || 5);
                    score += pen;
                    righe.push('  C) Pericolo avversario: [' + peggiore.desc + '] raggiunge ' + peggiore.lunghezza + peggiore.tipo + altriDesc + '  =>  ' + pen);
                } else { righe.push('  C) Pericolo avversario: nessuno'); }
                var propri = pericoliPropri[r.cartaRef.id] || [];
                if (propri.length > 0) {
                    var cf2 = window.coeffScoreOpz;
                    var penProp = -(propri.length * (cf2.penScartoCalabile || 7));
                    score += penProp;
                    righe.push('  D) Utile propria combo: ' + propri.map(function(p) { return '['+p.desc+'] +1→'+p.lunghezza+p.tipo; }).join(', ') + '  =>  ' + penProp.toFixed(1));
                } else { righe.push('  D) Utile propria combo: nessuna'); }
                var gem = r.isMatta ? 0 : (_monte[r.cartaRef.numero] || 0);
                var sca = r.isMatta ? false : _faScalaNelMonte(r.cartaRef);
                if (gem > 0 || sca) {
                    var cf3 = window.coeffScoreOpz;
                    // Non si sommano: se la carta fa sia coppia sia scala vale
                    // la penalita' piu' grave, che e' quella del tris.
                    var grave = (gem >= 2 || sca);
                    var penMonte = -(grave ? (cf3.penScartoTrisPozzo || 0) : (cf3.penScartoCoppiaPozzo || 0));
                    if (penMonte) { score += penMonte; }
                    var che = gem >= 2 ? 'formerebbe un TRIS o meglio (' + gem + ' uguali nel monte)'
                            : sca && gem === 1 ? 'formerebbe una COPPIA e una SCALA'
                            : sca ? 'chiuderebbe una SCALA di tre nel monte'
                            : 'formerebbe una COPPIA (1 uguale nel monte)';
                    righe.push('  E) Monte scarti: ' + che + '  =>  ' + penMonte.toFixed(1));
                } else { righe.push('  E) Monte scarti: pulito'); }
                con.log(r.carta + '  =>  SCORE = ' + score.toFixed(1));
                righe.forEach(function(riga) { con.log(riga); });
                return { r: r, score: score };
            });
            scoreFase3.sort(function(a, b) { return b.score - a.score; });
            con.log('Classifica: ' + scoreFase3.map(function(x) { return x.r.carta + '(' + x.score.toFixed(1) + ')'; }).join(' > '));
            con.groupEnd();

            // FASE 4: Override matta
            con.group('FASE 4 — Override matta');
            var candidatoFinale = scoreFase3[0];
            if (candidatoFinale && candidatoFinale.r.isMatta && scoreFase3.length > 1) { con.log('Candidato sarebbe matta — uso seconda scelta'); candidatoFinale = scoreFase3[1]; }
            else { con.log('Nessun override necessario'); }
            con.groupEnd();

            if (candidatoFinale) {
                con.log('%c✓ CARTA CONSIGLIATA: ' + candidatoFinale.r.carta + '   (score=' + candidatoFinale.score.toFixed(1) + ')', 'font-size:14px; font-weight:bold; color:#4f4; background:#030');
            } else { con.log('Nessun candidato disponibile'); }
            con.groupEnd();
            return candidatoFinale ? { carta: candidatoFinale.r.carta, cartaRef: candidatoFinale.r.cartaRef, origine: candidatoFinale.r.origine, score: candidatoFinale.score } : null;
        };

        // ============================================================
        // COEFFICIENTI SCORE OPZ (persistono tra rebuild della modale)
        // ============================================================
        // Usa sempre l'oggetto del main window (stessa referenza → modifiche nel popup propagano al gioco)
        window.coeffScoreOpz = window.opener.coeffScoreOpz;

        window.chiudiPannelloCoeff = function() {
            var el = document.getElementById('pannello-coeff');
            if (el) el.remove();
        };

        window.mostraCoefficienti = function() {
            if (document.getElementById('pannello-coeff')) { window.chiudiPannelloCoeff(); return; }
            var cf = window.coeffScoreOpz;
            var campiOpz = [
                ['valCarte',          'Coeff. valore carte',      0,   2, 0.05],
                ['premioTris',        'Premio tris (3c)',          0,  50,    1],
                ['premioScala',       'Premio scala (3c)',         0,  50,    1],
                ['premioTrisEstremo', 'Bonus tris estremo A/3/K', 0,  30,    1],
                ['premio4c',          'Premio 4a carta',           0,  50,    1],
                ['premio5c',          'Premio 5a carta',           0, 100,    1],
                ['premio6c',          'Premio 6a carta',           0, 200,    1],
                ['premioBurraco',     'Premio burraco (7a carta)', 0, 500,    5],
                ['premioOltreBurraco','Premio 8a carta e oltre',   0, 200,    5],
                ['penMattaBase',      'Pen. matta (per carta >2)', 0,  50,    1],
                ['penCartaOrfana',    'Penalità carta orfana',     0,  20,    1]
            ];
            var campiOpz2 = [
                ['premioLiberaMattaInterna', 'Libera matta interna',       0,  50,    1],
                ['premioLiberaMattaBordo',   'Libera matta bordo',         0,  50,    1],
                ['premioMattaSolitaria',     'Matta solitaria (fine part.)',0, 500,    5],
                ['penCalataMatta',           'Pen. calata matta',          0, 100,    5],
                ['penMattaSuBurracoPulito', 'Pen. matta su burr. pulito', 0, 300,    5],
                ['premioPrimoBurraco',       'Premio primo burraco',       0, 200,    5],
                ['bonusAvv4c', 'Bonus sottr. avv →4c', 0,  50,  1],
                ['bonusAvv5c', 'Bonus sottr. avv →5c', 0, 100,  1],
                ['bonusAvv6c', 'Bonus sottr. avv →6c', 0, 200,  1],
                ['bonusAvv7c', 'Bonus sottr. avv →7c', 0, 500,  5],
                ['bonusAvv8c', 'Bonus sottr. avv →8c+',0, 200,  5]
            ];
            var campiScarti = [
                ['coeffScartoDecent', 'Coeff. decentralizzazione',      0,  20, 0.5],
                ['coeffScartoConn',   'Coeff. connettività',             0,  30, 0.5],
                ['penScarto6c',       'Pen. scarto → avv 6c',           0, 100,   1],
                ['penScarto5c',       'Pen. scarto → avv 5c',           0,  50,   1],
                ['penScarto4c',       'Pen. scarto → avv ≤4c',          0,  30,   1],
                ['penScartoCalabile', 'Pen. scarto calabile su propria', 0,  30,   1],
                ['penScartoMatta',    'Pen. scarto matta',               0, 200,   5],
                ['penScartoCoppiaPozzo', 'Pen. coppia nel monte scarti', 0,  20,   1],
                ['penScartoTrisPozzo',   'Pen. tris/scala nel monte',    0,  40,   1]
            ];
            var campiVari = [
                ['premioMazzo',        'Premio mazzo (pesca dal mazzo)',       0,  50, 1],
                ['premioMattaPescata', 'Premio matta pescata dagli scarti',    0, 200, 5],
                ['premioPozzetto',     'Premio pozzetto (svuota mano pre-pozzetto)', 0, 200, 5]
            ];
            function rigaCampo(c) {
                return '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:7px;">' +
                    '<label style="flex:1;">' + c[1] + '</label>' +
                    '<input id="coeff-' + c[0] + '" type="number" value="' + cf[c[0]] + '" min="' + c[2] + '" max="' + c[3] + '" step="' + c[4] + '" ' +
                    'style="width:66px;text-align:right;background:#2a2a3e;border:1px solid #556;color:#fff;padding:3px 5px;border-radius:3px;"></div>';
            }
            var colStyle = 'flex:1;min-width:220px;';
            var titStyle = 'font-weight:bold;margin-bottom:10px;font-size:12px;padding-bottom:5px;border-bottom:1px solid #446;';
            var html = '<div id="pannello-coeff" style="position:fixed;top:60px;right:20px;z-index:9999;background:#1a1a2e;border:2px solid #668;border-radius:8px;padding:16px;font-size:12px;color:#ccc;box-shadow:0 4px 24px rgba(0,0,0,0.6);">' +
                '<div style="display:flex;gap:20px;">' +
                '<div style="' + colStyle + '">' +
                '<div style="' + titStyle + 'color:#adf;">Coefficienti Score OPZ</div>';
            campiOpz.forEach(function(c) { html += rigaCampo(c); });
            html += '</div>' +
                '<div style="width:1px;background:#446;margin:0 4px;"></div>' +
                '<div style="' + colStyle + '">' +
                '<div style="' + titStyle + 'color:#adf;">Score OPZ (bonus/avv)</div>';
            campiOpz2.forEach(function(c) { html += rigaCampo(c); });
            html += '</div>' +
                '<div style="width:1px;background:#446;margin:0 4px;"></div>' +
                '<div style="' + colStyle + '">' +
                '<div style="' + titStyle + 'color:#fda;">Coefficienti Calcolo Scarti</div>';
            campiScarti.forEach(function(c) { html += rigaCampo(c); });
            html += '</div>' +
                '<div style="width:1px;background:#446;margin:0 4px;"></div>' +
                '<div style="' + colStyle + '">' +
                '<div style="' + titStyle + 'color:#afa;">Vari</div>';
            campiVari.forEach(function(c) { html += rigaCampo(c); });
            html += '</div></div>' +
                '<div style="margin-top:14px;display:flex;gap:8px;">' +
                '<button onclick="applicaCoefficienti(window._analisiGiocatoreIdx,window._analisiScenario)" style="flex:1;padding:6px;background:#4a9;border:none;color:#fff;border-radius:4px;cursor:pointer;font-weight:bold;">Applica e Ricalcola</button>' +
                '<button onclick="chiudiPannelloCoeff()" style="padding:6px 12px;background:#633;border:none;color:#fff;border-radius:4px;cursor:pointer;">X</button>' +
                '</div></div>';
            document.body.insertAdjacentHTML('beforeend', html);
        };

        window.applicaCoefficienti = function(gIdx, scen) {
            var cf = window.coeffScoreOpz;
            ['valCarte','premioTris','premioScala','premioTrisEstremo','premio4c','premio5c','premio6c','premioBurraco','premioOltreBurraco','penMattaBase','penCartaOrfana','premioLiberaMattaInterna','premioLiberaMattaBordo','premioMattaSolitaria','penCalataMatta','penMattaSuBurracoPulito','premioPrimoBurraco','bonusAvv4c','bonusAvv5c','bonusAvv6c','bonusAvv7c','bonusAvv8c','coeffScartoDecent','coeffScartoConn','penScarto6c','penScarto5c','penScarto4c','penScartoCalabile','penScartoCoppiaPozzo','penScartoTrisPozzo','premioMazzo','premioPozzetto'].forEach(function(k) {
                var el = document.getElementById('coeff-' + k);
                if (el) cf[k] = parseFloat(el.value) || 0;
            });
            window.chiudiPannelloCoeff();
            window.opener.mostraAnalisiParallela(gIdx, scen);
        };

        // Delega calcolaScoreOpz all'opener (definizione unica) con il contesto del popup
        window.calcolaScoreOpz = function(opzIdx, silent) {
            var op = window.opener;
            var saved_d  = op._analisiData;
            var saved_i  = op._analisiGiocatoreIdx;
            var saved_cf = op.coeffScoreOpz;
            op._analisiData          = window._analisiData;
            op._analisiGiocatoreIdx  = window._analisiGiocatoreIdx;
            op.coeffScoreOpz         = window.coeffScoreOpz;
            var r = op.calcolaScoreOpz(opzIdx, silent);
            op._analisiData          = saved_d;
            op._analisiGiocatoreIdx  = saved_i;
            op.coeffScoreOpz         = saved_cf;
            return r;
        };

        // Mostra il log dettagliato pre-calcolato da scegliBestOpzioneAI al click colonna OPZ
        window.analizzaOpz = function(opzIdx) {
            var con = window.opener ? window.opener.console : console;
            var scenario = window._analisiScenario || 'scarti';
            var phaseData = window._currentDiagPhaseData;
            var logArr = phaseData && phaseData.logPerOpz && phaseData.logPerOpz[scenario + ':' + opzIdx];
            if (!logArr) {
                con.warn('[analizzaOpz] Log non disponibile per ' + scenario + ':' + opzIdx + ' — assicurarsi che debugAI sia attivo e il pannello si apra dopo scegliBestOpzioneAI.');
                return;
            }
            logArr.forEach(function(line) { con.log(line); });
        };

        // OPZnC: usa analisiData del dC (mano ridotta) per mostrare scarto+score corretto
        window.analizzaOpzC = function() {
            var con = window.opener ? window.opener.console : console;
            if (!window._opzCData || !window._opzCFullData) { con.log('[OPZnC] Nessun dato disponibile'); return; }
            var savedData = window._analisiData;
            var savedScenario = window._analisiScenario;
            var savedIdx = window._analisiGiocatoreIdx;
            con.log('--- OPZnC: carta esclusa dalle calate = ' + (window._opzCSacrificataLabel || '?') + ' ---');
            // Score OPZ (include scarto calcolato su dC):
            window._analisiData = window._opzCData;
            window._analisiScenario = 'scarti';
            window._analisiGiocatoreIdx = window._opzCGiocIdx;
            window.calcolaScoreOpz(window._opzCOpzIdx, false);
            // Ripristina
            window._analisiData = savedData;
            window._analisiScenario = savedScenario;
            window._analisiGiocatoreIdx = savedIdx;
        };

        // Delega _calcolaVariantiB all'opener (definizione unica) con il contesto del popup
        window._calcolaVariantiB = function(d, game, giocatoreIdx) {
            var op = window.opener;
            var saved_d  = op._analisiData;
            var saved_i  = op._analisiGiocatoreIdx;
            op._analisiData         = d;
            op._analisiGiocatoreIdx = giocatoreIdx;
            var r = op._calcolaVariantiB(d, game, giocatoreIdx);
            op._analisiData         = saved_d;
            op._analisiGiocatoreIdx = saved_i;
            return r;
        };

        // Delega _calcolaVariantiM all'opener (definizione unica) con il contesto del popup
        window._calcolaVariantiM = function(d, game, giocatoreIdx) {
            var op = window.opener;
            var saved_d  = op._analisiData;
            var saved_i  = op._analisiGiocatoreIdx;
            op._analisiData         = d;
            op._analisiGiocatoreIdx = giocatoreIdx;
            var r = op._calcolaVariantiM(d, game, giocatoreIdx);
            op._analisiData         = saved_d;
            op._analisiGiocatoreIdx = saved_i;
            return r;
        };

        // scegliBestOpzioneAI è definita a livello globale nella main window (burraco-ui.js)

        // ============================================================
        // ELABORA: confronta tutti gli scenari/OPZ e sceglie il meglio
        // ============================================================
        // elaboraOpz: wrapper sottile su scegliBestOpzioneAI (fonte unica di logica)
        // Usa i coefficienti del popup (potrebbero differire dal main window se modificati nel pannello)
        window.elaboraOpz = function() {
            var op = window.opener;
            // Mostra log pre-salvato da _diagData se disponibile
            var diagData = op._diagData;
            // Stessa logica di mostraAnalisiParallela: preferisci postPesca solo se stesso giocatore
            var _elaboraFaseOrder = ['prePesca', 'postPesca', 'postPozzetto'];
            if (window._analisiScenario === 'mano') {
                var _ePP  = diagData && diagData['postPesca'];
                var _ePre = diagData && diagData['prePesca'];
                if (_ePP && _ePre && _ePP.giocatoreIdx === _ePre.giocatoreIdx)
                    _elaboraFaseOrder = ['postPesca', 'postPozzetto', 'prePesca'];
            }
            var fase = null, faseData = null;
            _elaboraFaseOrder.forEach(function(f) {
                if (!fase && diagData && diagData[f] && diagData[f].analisiDataPerScenario &&
                        diagData[f].analisiDataPerScenario[window._analisiScenario]) {
                    fase = f; faseData = diagData[f];
                }
            });
            if (!faseData) { fase = 'prePesca'; faseData = diagData && diagData['prePesca']; }
            if (faseData && faseData.logLines && faseData.logLines.length > 0) {
                var con = window.opener ? window.opener.console : console;
                con.group('%c▶ Log Analisi AI — ' + fase, 'font-size:13px;font-weight:bold;color:#4af;background:#001a30');
                faseData.logLines.forEach(function(l) { con.log(l); });
                con.groupEnd();
                return;
            }
            var con = window.opener ? window.opener.console : console;
            con.warn('⚠️ [Elabora] _diagData non disponibile per fase=' + fase + ' scenario=' + window._analisiScenario + ' — il pannello dovrebbe sempre aprirsi dopo scegliBestOpzioneAI. Verificare il flusso.');
        };

        // Chiudi con ESC
        document.addEventListener('keydown', function(e) {
            if (e.key === 'Escape') chiudiModal();
        });

        // Auto-apri analisi parallela all'apertura della pagina debug
        setTimeout(function() { window.mostraAnalisiParallela(${indiceGiocatore}, '${defaultScenario || "scarti"}'); }, 200);
    </script>
</body>
</html>`;
}

// ============================================================================
// DEBUG / CHEAT
// ============================================================================

// Funzione di test: aggiunge una carta a ogni giocatore
function testAggiungiCarta() {
    const carteDiTest = [
        new Carta('C', 7, 0, 900),   // 7 di Cuori per giocatore 0
        new Carta('Q', 10, 0, 901),  // 10 di Quadri per giocatore 1
        new Carta('F', 5, 0, 902),   // 5 di Fiori per giocatore 2
        new Carta('P', 12, 0, 903)   // Regina di Picche per giocatore 3
    ];

    for (let i = 0; i < game.giocatori.length; i++) {
        const carta = carteDiTest[i];
        if (game.mostraTutteCarteScoperte || i === 0) {
            carta.faceUp = true;
        }
        game.giocatori[i].carte.push(carta);
    }

    render();
    console.log('Aggiunta una carta a ogni giocatore');
}

function toggleScoperte() {
    game.mostraTutteCarteScoperte = !game.mostraTutteCarteScoperte;

    // Aggiorna stato faceUp di tutte le carte degli avversari
    for (const giocatore of game.giocatori) {
        if (!giocatore.isUmano) {
            for (const carta of giocatore.carte) {
                carta.faceUp = game.mostraTutteCarteScoperte;
            }
        }
    }

    // Aggiorna testo pulsante
    $('#btn-scoperte').textContent = game.mostraTutteCarteScoperte ? 'COPERTE' : 'SCOPERTE';

    render();
}

// Chiudi tutte le finestre popup quando si chiude la pagina
window.addEventListener('beforeunload', () => {
    // Chiudi finestra debug AI
    if (debugWindow && !debugWindow.closed) {
        debugWindow.close();
    }
});

// ============================================================================
// MODAL TRASPARENZA
// ============================================================================

// ============================================================================
// AVVIO
// ============================================================================

function init() {
    console.log('Burraco 3.0 - Inizializzazione');

    // Carica suoni
    game.suoni = {
        deal: $('#snd-deal'),
        pesca: $('#snd-pesca'),
        scarta: $('#snd-scarta'),
        combinazione: $('#snd-combinazione'),
        ordina: $('#snd-ordina'),
        tada: $('#snd-vittoria'),
        applauso: $('#snd-burraco'),
        sconfitta: $('#snd-sconfitta'),
        pozzetto: $('#snd-pozzetto'),
        magic: $('#snd-pozzetto'),
        dindon: $('#snd-dindon')
    };

    // Setup eventi UI
    setupEventi();
    setupCarteInPrimoPiano();

    // Hook chiamato da iniziaPartita() dopo render():
    // mostra dealer badge, anima la distribuzione, avvia AI se primo giocatore non è umano
    window.burracoOnInizio = function () {
        if (game.fastMode) {
            if (typeof window._aggiornaTurnoFast === 'function') window._aggiornaTurnoFast();
            if (!game.giocatori[game.giocatoreCorrente].isUmano) programmaTurnoAI(0);
            return;
        }
        aggiornaDealerBadge();
        // Prima del toast, non dopo: altrimenti per tutta la sua durata si
        // vedono le mani gia' servite, che poi spariscono per essere
        // distribuite daccapo.
        nascondiManiPerDeal();
        const epoca = game.aiEpoch || 0;
        _mostraToastMazziere(function () {
            if (!aiEpocaValida(epoca)) return;   // partita nuova nel frattempo
            animaDealBurraco(function () {
                if (!aiEpocaValida(epoca)) return;
                if (!game.giocatori[game.giocatoreCorrente].isUmano) {
                    programmaTurnoAI(800);
                }
            });
        });
    };

    // Se c'e' un flag localStorage da reload, leggi modalita e avvia
    var autoModalita = null;
    try {
        autoModalita = localStorage.getItem('burraco_nuova');
        if (autoModalita) localStorage.removeItem('burraco_nuova');
    } catch (e) { }

    // Leggi stato torneo da localStorage (persiste tra reload)
    try {
        var torneoSalvato = JSON.parse(localStorage.getItem('burraco_torneo') || 'null');
        if (torneoSalvato) game.torneo = torneoSalvato;
    } catch (e) { }

    if (autoModalita) {
        // Imposta il radio button corrispondente
        var radio = document.querySelector('input[name="modalita"][value="' + autoModalita + '"]');
        if (radio) radio.checked = true;
        iniziaPartita();
    } else {
        // Mostra il modal di scelta partita, ripristinando le preferenze salvate
        _ripristinaPrefsModal();
        mostraModal('modal-nuova');
    }
}

function _ripristinaPrefsModal() {
    var selLimite = document.getElementById('sel-limite-torneo');
    var divCustom = document.getElementById('div-limite-custom');

    // Ripristina preferenze salvate (o imposta default: torneo 1005)
    try {
        var prefs = JSON.parse(localStorage.getItem('burraco_prefs') || 'null');
        if (prefs) {
            // Chi gioca in due non vuole riscegliere "1 vs 1" ogni volta. Le
            // preferenze vecchie non hanno il campo: li' resta il 2v2 dell'HTML.
            if (prefs.modalita) {
                var radioMod = document.querySelector('input[name="modalita"][value="' + prefs.modalita + '"]');
                if (radioMod) radioMod.checked = true;
            }
            var radioTipo = document.querySelector('input[name="tipo-partita"][value="' + prefs.tipoPartita + '"]');
            if (radioTipo) radioTipo.checked = true;
            if (prefs.tipoPartita === 'torneo' && selLimite) {
                selLimite.value = prefs.limiteSelVal || '1005';
                if (prefs.limiteSelVal === 'custom' && prefs.limiteCustom) {
                    document.getElementById('inp-limite-custom').value = prefs.limiteCustom;
                    if (divCustom) divCustom.style.display = '';
                }
            }
        }
        // Se non ci sono prefs, il default HTML (torneo + 1005) è già corretto
    } catch (e) { }
}

document.addEventListener('DOMContentLoaded', () => {
    // Priority: 1. Explicit window.currentLang (from HTML shell)
    // 2. LocalStorage 3. URL param 4. Default 'it'
    let lang = window.currentLang;
    if (!lang) {
        lang = localStorage.getItem('userLanguage');
        if (!lang) {
            const urlParams = new URLSearchParams(window.location.search);
            lang = urlParams.get('lang');
        }
    }
    if (!lang) lang = 'it';
    setLanguage(lang);
    // L'interstitial (se dovuto) precede init: game-layout.js consuma qui il flag
    // _interstitial_pending scritto dal reload della mano precedente.
    if (typeof window.waitForInterstitial === 'function') {
        window.waitForInterstitial(init);
    } else {
        init();
    }
});
