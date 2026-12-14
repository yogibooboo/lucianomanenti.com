// puzzle.js -- Puzzle (Incastro a tessere sagomate & Scambio a tessere quadrate).
//
// Tavolo rettangolare 720x480 (formato 3:2) con 3 livelli:
//   - Facile:    6x4  = 24 pezzi (120x120)
//   - Normale:   9x6  = 54 pezzi (80x80)
//   - Difficile: 12x8 = 96 pezzi (60x60)

(function () {
    'use strict';

    var BOARD_W = 720;
    var BOARD_H = 480;

    // ── Catalogo immagini 3:2 (720x480) ──────────────────────────────────
    // Per aggiungere un nuovo quadro basta copiare un file 720x480 in
    // images/puzzle/ e aggiungere una voce a questo elenco.
    var IMMAGINI = [
        {
            id: 'notte-stellata',
            src: 'images/puzzle/vangogh-notte-stellata.jpg',
            titolo: { it: 'La notte stellata', en: 'The Starry Night' },
            autore: 'Vincent van Gogh'
        },
        {
            id: 'kandinsky',
            src: 'images/puzzle/kandinsky-composizione8.jpg',
            titolo: { it: 'Composizione VIII', en: 'Composition VIII' },
            autore: 'Wassily Kandinsky'
        },
        {
            id: 'monet-ninfee',
            src: 'images/puzzle/monet-ninfee.jpg',
            titolo: { it: 'Ninfee', en: 'Water Lilies' },
            autore: 'Claude Monet'
        },
        {
            id: 'autoritratto',
            src: 'images/puzzle/vangogh-autoritratto.jpg',
            titolo: { it: 'Autoritratto', en: 'Self-Portrait' },
            autore: 'Vincent van Gogh'
        },
        {
            id: 'portofino',
            src: 'images/puzzle/portofino.jpg',
            titolo: { it: 'Portofino', en: 'Portofino' },
            autore: { it: 'Fotografia', en: 'Photo' }
        },
        {
            id: 'palma',
            src: 'images/puzzle/palma.jpg',
            titolo: { it: 'Palma in fiore', en: 'Palm in Bloom' },
            autore: { it: 'Fotografia', en: 'Photo' }
        },
        {
            id: 'spiedini',
            src: 'images/puzzle/spiedini.jpg',
            titolo: { it: 'Spiedini', en: 'Skewers' },
            autore: { it: 'Fotografia', en: 'Photo' }
        },
        {
            id: 'new-york',
            src: 'images/puzzle/new-york.jpg',
            titolo: { it: 'New York', en: 'New York' },
            autore: 'Central Park'
        },
        {
            id: 'gatto',
            src: 'images/puzzle/gatto.jpg',
            titolo: { it: 'Gatto', en: 'Cat' },
            autore: { it: 'Fotografia', en: 'Photo' }
        }
    ];

    var LIVELLI = {
        facile:    { cols: 6,  rows: 4,  pezzi: 24 },
        normale:   { cols: 9,  rows: 6,  pezzi: 54 },
        difficile: { cols: 12, rows: 8,  pezzi: 96 }
    };

    var CHIAVE_FOTO_LISTA = 'puzzle_foto_utente_lista';
    var CHIAVE_PREF = 'puzzle_preferenze';
    var MAX_FOTO_UTENTE = 12;

    // ── Testi ────────────────────────────────────────────────────────────
    var TESTI = {
        it: {
            istruzioniIncastro: 'Trascina (o clicca) un pezzo dal vassoio sul tavolo per incastrarlo; riportalo a sinistra per toglierlo',
            istruzioniScambio: 'Clicca due tessere (o trascinane una sull\'altra) per scambiarle',
            vinto: 'Completato!',
            vintoTesto: function (pezzi, mosse, tempo) {
                return 'Hai completato il puzzle da ' + pezzi + ' pezzi in ' + mosse + ' mosse (' + tempo + ').';
            },
            aggiungiFoto: 'Aggiungi foto',
            aggiungiFotoSub: 'Dal dispositivo',
            tuaFotoSub: 'La tua foto',
            fotoPredefinita: 'Foto',
            rimuoviFoto: 'Rimuovi',
            erroreFoto: 'Impossibile leggere questa immagine. Prova con un altro file.',
            spazioEsaurito: 'Spazio locale pieno: rimuovi qualche foto salvata per aggiungerne altre.'
        },
        en: {
            istruzioniIncastro: 'Drag (or click) a piece from the tray onto the board to snap it; drag left to put it back',
            istruzioniScambio: 'Click two tiles (or drag one onto another) to swap them',
            vinto: 'Completed!',
            vintoTesto: function (pezzi, mosse, tempo) {
                return 'You completed the ' + pezzi + '-piece puzzle in ' + mosse + ' moves (' + tempo + ').';
            },
            aggiungiFoto: 'Add photo',
            aggiungiFotoSub: 'From device',
            tuaFotoSub: 'Your photo',
            fotoPredefinita: 'Photo',
            rimuoviFoto: 'Remove',
            erroreFoto: 'Could not read this image. Please try another file.',
            spazioEsaurito: 'Local storage is full: remove a saved photo to add more.'
        }
    };

    function lingua() {
        if (window.currentLang === 'en') return 'en';
        if (window.currentLang === 'it') return 'it';
        return (document.documentElement.lang === 'en') ? 'en' : 'it';
    }

    function t(chiave) {
        return TESTI[lingua()][chiave];
    }

    // ── Stato generale ───────────────────────────────────────────────────
    var tipo = 'scambio';             // 'scambio' (default) | 'incastro'
    var livello = 'facile';           // 'facile' | 'normale' | 'difficile'
    var immagineId = 'notte-stellata';
    var immagineScelta = 'notte-stellata';
    var fotoUtenti = [];
    var fotoSalvateInLS = true;

    var imgCaricata = null;           // HTMLImageElement corrente (720x480)
    var finita = true;
    var mosse = 0;
    var secondi = 0;
    var timerId = null;
    var fineTimerId = null;

    var guidaSfondo = true;
    var bloccaAPosto = true;
    var scurisciFuori = false;
    var soloBordi = false;

    var sessione = {
        risolti: 0,
        minTempo: null
    };

    // Stato Scambio
    var scambio = [];                 // scambio[slot] = idPezzo (0..N-1)
    var selezionataScambio = -1;

    // Stato Incastro (Jigsaw)
    var pezzi = [];                   // elenco pezzi con geometria, offscreen canvas, stato, x, y, gruppo
    var zCounter = 1;
    var dragGruppo = null;            // { gruppo, offsetX, offsetY, startX, startY, mosso }
    var flashPezzi = [];              // [{ id, finoA }]

    // ── Suoni ────────────────────────────────────────────────────────────
    function suona(id) {
        var a = document.getElementById(id);
        if (!a) return;
        try {
            a.currentTime = 0;
            var p = a.play();
            if (p && p.catch) p.catch(function () { });
        } catch (e) { }
    }

    // ── Catalogo immagini & foto personali (localStorage) ────────────────

    function trovaImmagine(id) {
        for (var i = 0; i < IMMAGINI.length; i++) {
            if (IMMAGINI[i].id === id) return IMMAGINI[i];
        }
        return null;
    }

    function trovaFotoUtente(id) {
        for (var i = 0; i < fotoUtenti.length; i++) {
            if (fotoUtenti[i].id === id) return fotoUtenti[i];
        }
        return null;
    }

    function srcImmagineAttiva() {
        var img = trovaImmagine(immagineId);
        if (img) return img.src;
        var fu = trovaFotoUtente(immagineId);
        return fu ? fu.dataUrl : IMMAGINI[0].src;
    }

    function titoloImmagineAttiva() {
        var img = trovaImmagine(immagineId);
        if (img) return img.titolo[lingua()] || img.titolo.it;
        var fu = trovaFotoUtente(immagineId);
        return fu ? fu.nome : '';
    }

    function salvaFotoUtenti() {
        try {
            localStorage.setItem(CHIAVE_FOTO_LISTA, JSON.stringify(fotoUtenti));
            fotoSalvateInLS = true;
            return true;
        } catch (e) {
            fotoSalvateInLS = false;
            return false;
        }
    }

    function salvaPreferenze() {
        try {
            localStorage.setItem(CHIAVE_PREF, JSON.stringify({
                tipo: tipo,
                livello: livello
            }));
        } catch (e) { }
    }

    function caricaPreferenze() {
        try {
            var grezzo = localStorage.getItem(CHIAVE_PREF);
            if (!grezzo) return;
            var pref = JSON.parse(grezzo);
            if (pref && (pref.tipo === 'scambio' || pref.tipo === 'incastro')) {
                tipo = pref.tipo;
            }
            if (pref && pref.livello && LIVELLI[pref.livello]) {
                livello = pref.livello;
            }
        } catch (e) { }
    }

    function caricaFotoLocali() {
        fotoUtenti = [];
        try {
            var grezzo = localStorage.getItem(CHIAVE_FOTO_LISTA);
            if (!grezzo) return;
            var lista = JSON.parse(grezzo);
            if (!Array.isArray(lista)) return;
            for (var i = 0; i < lista.length; i++) {
                var item = lista[i];
                if (item && item.id && item.dataUrl && item.dataUrl.indexOf('data:image/') === 0) {
                    fotoUtenti.push({
                        id: String(item.id),
                        nome: String(item.nome || t('fotoPredefinita')),
                        dataUrl: item.dataUrl
                    });
                }
            }
        } catch (e) { }
    }

    function pulisciNomeFile(nomeFile, indice) {
        if (!nomeFile) return t('fotoPredefinita') + ' ' + indice;
        var base = nomeFile.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
        if (!base) return t('fotoPredefinita') + ' ' + indice;
        if (base.length > 18) base = base.slice(0, 17) + '\u2026';
        return base;
    }

    // Ritaglia in formato 3:2 centrato (720x480 JPEG) e salva in localStorage.
    function elaboraFotoUtenti(fileList, onFatto) {
        var files = [];
        for (var i = 0; i < fileList.length; i++) {
            if (fileList[i] && fileList[i].type && fileList[i].type.indexOf('image/') === 0) {
                files.push(fileList[i]);
            }
        }
        if (files.length === 0) {
            alert(t('erroreFoto'));
            return;
        }
        var spazio = MAX_FOTO_UTENTE - fotoUtenti.length;
        if (spazio <= 0) {
            alert(t('spazioEsaurito'));
            return;
        }
        if (files.length > spazio) files = files.slice(0, spazio);

        var idx = 0;
        var ultimoId = null;

        function prossimo() {
            if (idx >= files.length) {
                if (ultimoId) immagineScelta = ultimoId;
                if (onFatto) onFatto();
                return;
            }
            var file = files[idx++];
            var reader = new FileReader();
            reader.onload = function (ev) {
                var img = new Image();
                img.onload = function () {
                    try {
                        var targetRatio = BOARD_W / BOARD_H; // 1.5
                        var srcRatio = img.width / img.height;
                        var cropW, cropH;
                        if (srcRatio > targetRatio) {
                            cropH = img.height;
                            cropW = Math.round(cropH * targetRatio);
                        } else {
                            cropW = img.width;
                            cropH = Math.round(cropW / targetRatio);
                        }
                        var sx = Math.floor((img.width - cropW) / 2);
                        var sy = Math.floor((img.height - cropH) / 2);
                        var canvas = document.createElement('canvas');
                        canvas.width = BOARD_W;
                        canvas.height = BOARD_H;
                        var ctx = canvas.getContext('2d');
                        ctx.drawImage(img, sx, sy, cropW, cropH, 0, 0, BOARD_W, BOARD_H);
                        var dataUrl = canvas.toDataURL('image/jpeg', 0.82);
                        var nuova = {
                            id: 'foto_' + Date.now() + '_' + idx,
                            nome: pulisciNomeFile(file.name, fotoUtenti.length + 1),
                            dataUrl: dataUrl
                        };
                        fotoUtenti.push(nuova);
                        if (!salvaFotoUtenti()) {
                            if (fotoUtenti.length > 1) {
                                fotoUtenti.pop();
                                salvaFotoUtenti();
                                alert(t('spazioEsaurito'));
                                if (ultimoId) immagineScelta = ultimoId;
                                if (onFatto) onFatto();
                                return;
                            }
                        }
                        ultimoId = nuova.id;
                    } catch (err) {
                        alert(t('erroreFoto'));
                    }
                    prossimo();
                };
                img.onerror = function () { alert(t('erroreFoto')); prossimo(); };
                img.src = ev.target.result;
            };
            reader.onerror = function () { alert(t('erroreFoto')); prossimo(); };
            reader.readAsDataURL(file);
        }

        prossimo();
    }

    function rimuoviFotoUtente(id) {
        var nuova = [];
        for (var i = 0; i < fotoUtenti.length; i++) {
            if (fotoUtenti[i].id !== id) nuova.push(fotoUtenti[i]);
        }
        fotoUtenti = nuova;
        salvaFotoUtenti();
        if (immagineScelta === id) immagineScelta = IMMAGINI[0].id;
        if (immagineId === id) immagineId = IMMAGINI[0].id;
    }

    function disegnaGalleria() {
        var cont = document.getElementById('galleria-immagini');
        if (!cont) return;
        cont.innerHTML = '';

        var l = lingua();
        for (var i = 0; i < IMMAGINI.length; i++) {
            (function (item) {
                var card = document.createElement('div');
                card.className = 'stile-card' + (immagineScelta === item.id ? ' selezionato' : '');
                card.setAttribute('data-img', item.id);

                var thumb = document.createElement('div');
                thumb.className = 'stile-thumb';
                var img = document.createElement('img');
                img.src = item.src;
                img.alt = item.titolo[l] || item.titolo.it;
                thumb.appendChild(img);

                var nome = document.createElement('div');
                nome.className = 'stile-nome';
                nome.textContent = item.titolo[l] || item.titolo.it;

                var autore = document.createElement('div');
                autore.className = 'stile-autore';
                autore.textContent = (item.autore && typeof item.autore === 'object')
                    ? (item.autore[l] || item.autore.it || '')
                    : (item.autore || '');

                card.appendChild(thumb);
                card.appendChild(nome);
                card.appendChild(autore);

                card.addEventListener('click', function () {
                    immagineScelta = item.id;
                    disegnaGalleria();
                });
                cont.appendChild(card);
            })(IMMAGINI[i]);
        }

        for (var j = 0; j < fotoUtenti.length; j++) {
            (function (fu) {
                var cardF = document.createElement('div');
                cardF.className = 'stile-card' + (immagineScelta === fu.id ? ' selezionato' : '');
                cardF.setAttribute('data-img', fu.id);

                var btnDel = document.createElement('button');
                btnDel.type = 'button';
                btnDel.className = 'btn-rimuovi-foto';
                btnDel.title = t('rimuoviFoto');
                btnDel.textContent = '\u00d7';
                btnDel.addEventListener('click', function (ev) {
                    ev.stopPropagation();
                    rimuoviFotoUtente(fu.id);
                    disegnaGalleria();
                });

                var thumbF = document.createElement('div');
                thumbF.className = 'stile-thumb';
                var imgF = document.createElement('img');
                imgF.src = fu.dataUrl;
                imgF.alt = fu.nome;
                thumbF.appendChild(imgF);

                var nomeF = document.createElement('div');
                nomeF.className = 'stile-nome';
                nomeF.textContent = fu.nome;

                var subF = document.createElement('div');
                subF.className = 'stile-autore';
                subF.textContent = t('tuaFotoSub');

                cardF.appendChild(btnDel);
                cardF.appendChild(thumbF);
                cardF.appendChild(nomeF);
                cardF.appendChild(subF);

                cardF.addEventListener('click', function () {
                    immagineScelta = fu.id;
                    disegnaGalleria();
                });
                cont.appendChild(cardF);
            })(fotoUtenti[j]);
        }

        if (fotoUtenti.length < MAX_FOTO_UTENTE) {
            var cardAdd = document.createElement('div');
            cardAdd.className = 'stile-card';
            cardAdd.setAttribute('data-img', 'aggiungi-foto');

            var thumbU = document.createElement('div');
            thumbU.className = 'stile-thumb upload-mini';
            thumbU.textContent = '+';

            var nomeU = document.createElement('div');
            nomeU.className = 'stile-nome';
            nomeU.textContent = t('aggiungiFoto');

            var subU = document.createElement('div');
            subU.className = 'stile-autore';
            subU.textContent = t('aggiungiFotoSub');

            cardAdd.appendChild(thumbU);
            cardAdd.appendChild(nomeU);
            cardAdd.appendChild(subU);

            cardAdd.addEventListener('click', function () {
                var inp = document.getElementById('input-foto');
                if (inp) inp.click();
            });
            cont.appendChild(cardAdd);
        }
    }

    // ── Orologio & Pannelli ──────────────────────────────────────────────

    function formattaTempo(sec) {
        var m = Math.floor(sec / 60);
        var s = sec % 60;
        return m + ':' + (s < 10 ? '0' : '') + s;
    }

    function fermaTimer() {
        if (timerId !== null) {
            clearInterval(timerId);
            timerId = null;
        }
    }

    function avviaTimer() {
        fermaTimer();
        timerId = setInterval(function () {
            if (finita || document.hidden) return;
            secondi++;
            var el = document.getElementById('valore-tempo');
            if (el) el.textContent = formattaTempo(secondi);
        }, 1000);
    }

    function contaAPosto() {
        var n = 0;
        if (tipo === 'incastro') {
            for (var i = 0; i < pezzi.length; i++) {
                if (pezzi[i].stato === 'bloccato') n++;
            }
        } else {
            for (var j = 0; j < scambio.length; j++) {
                if (scambio[j] === j) n++;
            }
        }
        return n;
    }

    function scriviMessaggio(testo) {
        var m = document.getElementById('messaggio');
        if (m) m.textContent = testo;
    }

    function scriviPannelli() {
        var cfg = LIVELLI[livello] || LIVELLI.facile;
        var vp = document.getElementById('valore-pezzi');
        var va = document.getElementById('valore-aposto');
        var vm = document.getElementById('valore-mosse');
        var vt = document.getElementById('valore-tempo');
        if (vp) vp.textContent = String(cfg.pezzi);
        if (va) va.textContent = contaAPosto() + ' / ' + cfg.pezzi;
        if (vm) vm.textContent = String(mosse);
        if (vt) vt.textContent = formattaTempo(secondi);

        var pr = document.getElementById('punti-risolti');
        var rt = document.getElementById('record-tempo');
        if (pr) pr.textContent = String(sessione.risolti);
        if (rt) rt.textContent = (sessione.minTempo !== null) ? formattaTempo(sessione.minTempo) : '\u2014';

        var tit = document.getElementById('anteprima-titolo');
        var imgEl = document.getElementById('anteprima-img');
        var src = srcImmagineAttiva();
        if (tit) tit.textContent = titoloImmagineAttiva();
        if (imgEl && imgEl.src !== src) imgEl.src = src;

        // Mostra i controlli e il layout adatti alla modalita' corrente
        var campo = document.getElementById('campogioco');
        var ws = document.getElementById('wrap-sfondo');
        var wb = document.getElementById('wrap-blocca');
        var wf = document.getElementById('wrap-fuori');
        var cv = document.getElementById('canvas-jigsaw');
        var gs = document.getElementById('griglia-scambio');

        if (campo) {
            campo.classList.toggle('modo-incastro', tipo === 'incastro');
            campo.classList.toggle('modo-scambio', tipo !== 'incastro');
        }

        if (tipo === 'incastro') {
            if (ws) ws.style.display = 'inline-flex';
            if (wb) wb.style.display = 'none';
            if (wf) wf.style.display = 'none';
            if (cv) cv.style.display = 'block';
            if (gs) gs.style.display = 'none';
        } else {
            if (ws) ws.style.display = 'none';
            if (wb) wb.style.display = 'inline-flex';
            if (wf) wf.style.display = 'inline-flex';
            if (cv) cv.style.display = 'none';
            if (gs) gs.style.display = 'grid';
        }
    }

    function registraPrimaMossa() {
        if (mosse === 0) {
            if (window.sitoPartita) window.sitoPartita.inizio(variante());
            avviaTimer();
        }
        mosse++;
    }

    // ── Modali ───────────────────────────────────────────────────────────

    function modaleAperta() {
        var s = document.getElementById('schermo');
        return !!(s && s.style.display === 'block');
    }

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
        if (s) s.style.display = 'none';
    }

    function valoreScelto(nome, perDifetto) {
        var caselle = document.querySelectorAll('input[name="' + nome + '"]');
        for (var i = 0; i < caselle.length; i++) {
            if (caselle[i].checked) return caselle[i].value;
        }
        return perDifetto;
    }

    function impostaRadio(nome, valore) {
        var caselle = document.querySelectorAll('input[name="' + nome + '"]');
        for (var i = 0; i < caselle.length; i++) {
            caselle[i].checked = (caselle[i].value === valore);
        }
    }

    // ====================================================================
    //  MOTORE 1: INCASTRO (JIGSAW SU CANVAS 720x480)
    // ====================================================================

    // Disegna un lato del pezzo da (x1,y1) a (x2,y2) in senso orario.
    // dir: 0 = dritto (bordo), +1 = linguetta esterna, -1 = incavo interno.
    // Curva simmetrica: percorsa al contrario con -dir combacia al pixel.
    function tracciaLatoJigsaw(ctx, x1, y1, x2, y2, dir) {
        if (dir === 0) {
            ctx.lineTo(x2, y2);
            return;
        }
        var dx = x2 - x1;
        var dy = y2 - y1;
        var len = Math.sqrt(dx * dx + dy * dy);
        // Vettore unitario tangente (ux, uy) e normale esterna (nx, ny)
        var ux = dx / len, uy = dy / len;
        var nx = (dy / len) * dir, ny = (-dx / len) * dir;

        function pt(tAlong, tOut) {
            return {
                x: x1 + ux * len * tAlong + nx * len * tOut,
                y: y1 + uy * len * tAlong + ny * len * tOut
            };
        }

        var p1 = pt(0.35, 0.00);
        var c1 = pt(0.38, -0.04);
        var c2 = pt(0.33, 0.16);
        var p2 = pt(0.42, 0.21);

        var c3 = pt(0.47, 0.25);
        var c4 = pt(0.53, 0.25);
        var p3 = pt(0.58, 0.21);

        var c5 = pt(0.67, 0.16);
        var c6 = pt(0.62, -0.04);
        var p4 = pt(0.65, 0.00);

        ctx.lineTo(p1.x, p1.y);
        ctx.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, p2.x, p2.y);
        ctx.bezierCurveTo(c3.x, c3.y, c4.x, c4.y, p3.x, p3.y);
        ctx.bezierCurveTo(c5.x, c5.y, c6.x, c6.y, p4.x, p4.y);
        ctx.lineTo(x2, y2);
    }

    function tracciaContornoPezzo(ctx, ox, oy, w, h, lati) {
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        tracciaLatoJigsaw(ctx, ox, oy, ox + w, oy, lati.top);
        tracciaLatoJigsaw(ctx, ox + w, oy, ox + w, oy + h, lati.right);
        tracciaLatoJigsaw(ctx, ox + w, oy + h, ox, oy + h, lati.bottom);
        tracciaLatoJigsaw(ctx, ox, oy + h, ox, oy, lati.left);
        ctx.closePath();
    }

    function preparaPezziJigsaw() {
        var cfg = LIVELLI[livello] || LIVELLI.facile;
        var cols = cfg.cols, rows = cfg.rows;
        var tileW = BOARD_W / cols;
        var tileH = BOARD_H / rows;
        var pad = Math.ceil(tileW * 0.30);

        // Genera i segni (+1 / -1) per i bordi interni
        var vEdge = []; // tra (r, c) e (r, c+1)
        var hEdge = []; // tra (r, c) e (r+1, c)
        var r, c;
        for (r = 0; r < rows; r++) {
            vEdge[r] = [];
            for (c = 0; c < cols - 1; c++) {
                vEdge[r][c] = (Math.random() < 0.5) ? 1 : -1;
            }
        }
        for (r = 0; r < rows - 1; r++) {
            hEdge[r] = [];
            for (c = 0; c < cols; c++) {
                hEdge[r][c] = (Math.random() < 0.5) ? 1 : -1;
            }
        }

        pezzi = [];
        zCounter = 1;
        dragGruppo = null;
        flashPezzi = [];

        for (r = 0; r < rows; r++) {
            for (c = 0; c < cols; c++) {
                var lati = {
                    top:    (r === 0) ? 0 : -hEdge[r - 1][c],
                    right:  (c === cols - 1) ? 0 : vEdge[r][c],
                    bottom: (r === rows - 1) ? 0 : hEdge[r][c],
                    left:   (c === 0) ? 0 : -vEdge[r][c - 1]
                };

                // Offscreen canvas del pezzo ritagliato con bordo 3D
                var off = document.createElement('canvas');
                off.width = Math.round(tileW + 2 * pad);
                off.height = Math.round(tileH + 2 * pad);
                var octx = off.getContext('2d');

                octx.save();
                tracciaContornoPezzo(octx, pad, pad, tileW, tileH, lati);
                octx.clip();
                octx.drawImage(imgCaricata, pad - c * tileW, pad - r * tileH, BOARD_W, BOARD_H);
                octx.restore();

                // Bordo sottile scuro + luce interna
                tracciaContornoPezzo(octx, pad, pad, tileW, tileH, lati);
                octx.strokeStyle = 'rgba(0, 0, 0, 0.52)';
                octx.lineWidth = 1.4;
                octx.stroke();

                var id = r * cols + c;
                pezzi.push({
                    id: id,
                    r: r,
                    c: c,
                    tileW: tileW,
                    tileH: tileH,
                    pad: pad,
                    lati: lati,
                    isBordo: (r === 0 || r === rows - 1 || c === 0 || c === cols - 1),
                    canvas: off,
                    stato: 'vassoio',
                    x: 0,
                    y: 0,
                    gruppo: id,
                    z: 0,
                    ordineVassoio: Math.random()
                });
            }
        }

        // Mescola l'ordine nel vassoio
        pezzi.sort(function (a, b) { return a.ordineVassoio - b.ordineVassoio; });
        // Rimettiamo un riferimento per id veloce
        var perId = [];
        for (var i = 0; i < pezzi.length; i++) perId[pezzi[i].id] = pezzi[i];
        pezzi.perId = perId;

        disegnaVassoio();
        disegnaCanvasJigsaw();
    }

    function disegnaVassoio() {
        var griglia = document.getElementById('vassoio-griglia');
        var contEl = document.getElementById('vassoio-conteggio');
        if (!griglia) return;
        griglia.innerHTML = '';

        var nelVassoio = 0;
        for (var i = 0; i < pezzi.length; i++) {
            var p = pezzi[i];
            if (p.stato !== 'vassoio') continue;
            nelVassoio++;
            if (soloBordi && !p.isBordo) continue;

            (function (pezzo) {
                // Ritaglio stretto 1:1 (grandezza reale identica al tavolo!)
                // eliminando lo spazio vuoto sui lati dritti o con incavo.
                var m = 2;
                var sx = (pezzo.lati.left === 1) ? 0 : (pezzo.pad - m);
                var sy = (pezzo.lati.top === 1) ? 0 : (pezzo.pad - m);
                var ex = (pezzo.lati.right === 1) ? pezzo.canvas.width : (pezzo.pad + Math.round(pezzo.tileW) + m);
                var ey = (pezzo.lati.bottom === 1) ? pezzo.canvas.height : (pezzo.pad + Math.round(pezzo.tileH) + m);
                var sw = Math.max(1, ex - sx);
                var sh = Math.max(1, ey - sy);

                var box = document.createElement('div');
                box.className = 'pezzo-vassoio';
                var mini = document.createElement('canvas');
                mini.width = sw;
                mini.height = sh;
                mini.getContext('2d').drawImage(pezzo.canvas, sx, sy, sw, sh, 0, 0, sw, sh);
                box.appendChild(mini);

                box.addEventListener('pointerdown', function (ev) {
                    if (finita || modaleAperta() || ev.button > 0) return;
                    avviaDragDaVassoio(pezzo, ev);
                });
                griglia.appendChild(box);
            })(p);
        }

        if (contEl) contEl.textContent = String(nelVassoio);
    }

    function puntoSuElemento(clientX, clientY, el) {
        if (!el) return false;
        var r = el.getBoundingClientRect();
        return clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom;
    }

    function coordinateCampo(clientX, clientY) {
        var campo = document.getElementById('campogioco');
        var r = campo.getBoundingClientRect();
        return {
            x: (clientX - r.left) * (1024 / r.width),
            y: (clientY - r.top) * (750 / r.height)
        };
    }

    function avviaDragDaVassoio(pezzo, startEv) {
        var startX = startEv.clientX;
        var startY = startEv.clientY;
        var pointerId = startEv.pointerId;
        var isMouse = (startEv.pointerType === 'mouse');
        var attivo = false;
        var fantasma = null;
        var campo = document.getElementById('campogioco');

        function posizionaFantasma(cx, cy) {
            if (!fantasma) return;
            var pt = coordinateCampo(cx, cy);
            fantasma.style.left = Math.round(pt.x - fantasma.width / 2) + 'px';
            fantasma.style.top = Math.round(pt.y - fantasma.height / 2) + 'px';
        }

        function onMove(ev) {
            if (ev.pointerId !== pointerId) return;
            var dx = ev.clientX - startX;
            var dy = ev.clientY - startY;
            if (!attivo) {
                var dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < 6) return;
                // Su touch, uno scorrimento verticale resta scroll del vassoio
                if (!isMouse && Math.abs(dy) > Math.abs(dx) * 1.1) {
                    pulisci();
                    return;
                }
                attivo = true;
                fantasma = document.createElement('canvas');
                fantasma.className = 'pezzo-fantasma';
                fantasma.width = pezzo.canvas.width;
                fantasma.height = pezzo.canvas.height;
                fantasma.getContext('2d').drawImage(pezzo.canvas, 0, 0);
                if (campo) campo.appendChild(fantasma);
            }
            ev.preventDefault();
            posizionaFantasma(ev.clientX, ev.clientY);
        }

        function pulisci() {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
            window.removeEventListener('pointercancel', onCancel);
            if (fantasma && fantasma.parentNode) fantasma.parentNode.removeChild(fantasma);
            fantasma = null;
        }

        function onCancel(ev) {
            if (ev.pointerId !== pointerId) return;
            pulisci();
        }

        function onUp(ev) {
            if (ev.pointerId !== pointerId) return;
            var eraAttivo = attivo;
            pulisci();

            if (!eraAttivo) {
                // Semplice clic: porta il pezzo sul tavolo
                portaSulTavolo(pezzo);
                return;
            }

            var canvas = document.getElementById('canvas-jigsaw');
            if (!puntoSuElemento(ev.clientX, ev.clientY, canvas)) {
                return;
            }

            var pt = coordinateCanvas(ev);
            pezzo.stato = 'tavolo';
            pezzo.gruppo = pezzo.id;
            pezzo.z = ++zCounter;
            pezzo.x = Math.max(0, Math.min(BOARD_W - pezzo.tileW, Math.round(pt.x - pezzo.tileW / 2)));
            pezzo.y = Math.max(0, Math.min(BOARD_H - pezzo.tileH, Math.round(pt.y - pezzo.tileH / 2)));

            registraPrimaMossa();
            agganciaGruppo(pezzo.gruppo);
            suona('snd-mossa');
            disegnaVassoio();
            scriviPannelli();
            if (contaAPosto() === pezzi.length && pezzi.length > 0) {
                vittoria();
            } else {
                disegnaCanvasJigsaw();
            }
        }

        window.addEventListener('pointermove', onMove, { passive: false });
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onCancel);
    }

    function rimettiNelVassoio(gid) {
        var membri = membriGruppo(gid);
        if (!membri.length) return;
        for (var i = 0; i < membri.length; i++) {
            membri[i].stato = 'vassoio';
            membri[i].gruppo = membri[i].id;
            membri[i].z = 0;
        }
        suona('snd-mossa');
        disegnaVassoio();
        scriviPannelli();
        disegnaCanvasJigsaw();
    }

    function portaSulTavolo(pezzo) {
        if (pezzo.stato !== 'vassoio') return;
        pezzo.stato = 'tavolo';
        pezzo.z = ++zCounter;
        // Posizione leggermente sfalsata nella zona centrale del tavolo
        var margineX = Math.max(20, Math.round(BOARD_W * 0.22));
        var margineY = Math.max(20, Math.round(BOARD_H * 0.20));
        var maxX = Math.max(margineX, BOARD_W - pezzo.tileW - margineX);
        var maxY = Math.max(margineY, BOARD_H - pezzo.tileH - margineY);
        pezzo.x = Math.round(margineX + Math.random() * (maxX - margineX));
        pezzo.y = Math.round(margineY + Math.random() * (maxY - margineY));

        registraPrimaMossa();
        suona('snd-mossa');
        disegnaVassoio();
        scriviPannelli();
        disegnaCanvasJigsaw();
    }

    function membriGruppo(gid) {
        var res = [];
        for (var i = 0; i < pezzi.length; i++) {
            if (pezzi[i].stato === 'tavolo' && pezzi[i].gruppo === gid) res.push(pezzi[i]);
        }
        return res;
    }

    function disegnaCanvasJigsaw() {
        var canvas = document.getElementById('canvas-jigsaw');
        if (!canvas || !imgCaricata) return;
        var ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, BOARD_W, BOARD_H);

        // Se completato, mostra il quadro intero senza cuciture
        if (finita && contaAPosto() === pezzi.length && pezzi.length > 0) {
            ctx.drawImage(imgCaricata, 0, 0, BOARD_W, BOARD_H);
            return;
        }

        // Guida trasparente opzionale sullo sfondo
        if (guidaSfondo) {
            ctx.save();
            ctx.globalAlpha = 0.22;
            ctx.drawImage(imgCaricata, 0, 0, BOARD_W, BOARD_H);
            ctx.restore();
        }

        // Cornice interna sottile
        ctx.strokeStyle = 'rgba(107, 155, 122, 0.35)';
        ctx.lineWidth = 1;
        ctx.strokeRect(0.5, 0.5, BOARD_W - 1, BOARD_H - 1);

        var i, p;
        // 1. Prima i pezzi gia' bloccati al loro posto (senza ombra)
        for (i = 0; i < pezzi.length; i++) {
            p = pezzi[i];
            if (p.stato !== 'bloccato') continue;
            ctx.drawImage(p.canvas, Math.round(p.x - p.pad), Math.round(p.y - p.pad));
        }

        // Lampo dorato breve sui pezzi appena agganciati
        var ora = Date.now();
        var ancoraAttivi = false;
        for (i = flashPezzi.length - 1; i >= 0; i--) {
            var fl = flashPezzi[i];
            if (ora >= fl.finoA) {
                flashPezzi.splice(i, 1);
            } else {
                ancoraAttivi = true;
                var pf = pezzi.perId[fl.id];
                if (pf) {
                    var alpha = (fl.finoA - ora) / 360;
                    ctx.save();
                    tracciaContornoPezzo(ctx, pf.x, pf.y, pf.tileW, pf.tileH, pf.lati);
                    ctx.strokeStyle = 'rgba(255, 215, 0, ' + alpha.toFixed(2) + ')';
                    ctx.lineWidth = 3.5;
                    ctx.stroke();
                    ctx.restore();
                }
            }
        }

        // 2. Poi i pezzi liberi sul tavolo, ordinati per z-order
        var liberi = [];
        for (i = 0; i < pezzi.length; i++) {
            if (pezzi[i].stato === 'tavolo') liberi.push(pezzi[i]);
        }
        liberi.sort(function (a, b) { return a.z - b.z; });

        for (i = 0; i < liberi.length; i++) {
            p = liberi[i];
            ctx.save();
            ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
            ctx.shadowBlur = (dragGruppo && dragGruppo.gruppo === p.gruppo) ? 14 : 6;
            ctx.shadowOffsetX = 2;
            ctx.shadowOffsetY = 3;
            ctx.drawImage(p.canvas, Math.round(p.x - p.pad), Math.round(p.y - p.pad));
            ctx.restore();
        }

        if (ancoraAttivi) {
            requestAnimationFrame(disegnaCanvasJigsaw);
        }
    }

    function coordinateCanvas(e) {
        var canvas = document.getElementById('canvas-jigsaw');
        var rect = canvas.getBoundingClientRect();
        return {
            x: (e.clientX - rect.left) * (BOARD_W / rect.width),
            y: (e.clientY - rect.top) * (BOARD_H / rect.height)
        };
    }

    function trovaPezzoSotto(cx, cy) {
        var migliore = null;
        for (var i = 0; i < pezzi.length; i++) {
            var p = pezzi[i];
            if (p.stato !== 'tavolo') continue;
            var tol = p.pad * 0.35;
            if (cx >= p.x - tol && cx <= p.x + p.tileW + tol &&
                cy >= p.y - tol && cy <= p.y + p.tileH + tol) {
                if (!migliore || p.z > migliore.z) migliore = p;
            }
        }
        return migliore;
    }

    function agganciaGruppo(gid) {
        var membri = membriGruppo(gid);
        if (!membri.length) return false;

        var cfg = LIVELLI[livello] || LIVELLI.facile;
        var tol = Math.max(16, Math.round(membri[0].tileW * 0.24));
        var ora = Date.now();
        var i, m;

        // 1. Controlla aggancio diretto alla posizione finale sul tavolo
        for (i = 0; i < membri.length; i++) {
            m = membri[i];
            var homeX = m.c * m.tileW;
            var homeY = m.r * m.tileH;
            if (Math.abs(m.x - homeX) <= tol && Math.abs(m.y - homeY) <= tol) {
                for (var k = 0; k < membri.length; k++) {
                    membri[k].x = membri[k].c * membri[k].tileW;
                    membri[k].y = membri[k].r * membri[k].tileH;
                    membri[k].stato = 'bloccato';
                    flashPezzi.push({ id: membri[k].id, finoA: ora + 360 });
                }
                return true;
            }
        }

        // 2. Controlla aggancio con un vicino ortogonale gia' sul tavolo o bloccato
        var dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
        for (i = 0; i < membri.length; i++) {
            m = membri[i];
            for (var d = 0; d < dirs.length; d++) {
                var nr = m.r + dirs[d][0];
                var nc = m.c + dirs[d][1];
                if (nr < 0 || nr >= cfg.rows || nc < 0 || nc >= cfg.cols) continue;
                var vicino = pezzi.perId[nr * cfg.cols + nc];
                if (!vicino || vicino.stato === 'vassoio') continue;
                if (vicino.stato === 'tavolo' && vicino.gruppo === gid) continue;

                var attesoX = vicino.x - dirs[d][1] * m.tileW;
                var attesoY = vicino.y - dirs[d][0] * m.tileH;
                if (Math.abs(m.x - attesoX) <= tol && Math.abs(m.y - attesoY) <= tol) {
                    var shiftX = attesoX - m.x;
                    var shiftY = attesoY - m.y;
                    if (vicino.stato === 'bloccato') {
                        for (var b = 0; b < membri.length; b++) {
                            membri[b].x = membri[b].c * membri[b].tileW;
                            membri[b].y = membri[b].r * membri[b].tileH;
                            membri[b].stato = 'bloccato';
                            flashPezzi.push({ id: membri[b].id, finoA: ora + 360 });
                        }
                    } else {
                        var nuovoGruppo = vicino.gruppo;
                        for (var u = 0; u < membri.length; u++) {
                            membri[u].x += shiftX;
                            membri[u].y += shiftY;
                            membri[u].gruppo = nuovoGruppo;
                            membri[u].z = ++zCounter;
                            flashPezzi.push({ id: membri[u].id, finoA: ora + 360 });
                        }
                    }
                    return true;
                }
            }
        }
        return false;
    }

    function collegaEventiCanvas() {
        var canvas = document.getElementById('canvas-jigsaw');
        if (!canvas) return;

        canvas.addEventListener('pointerdown', function (e) {
            if (tipo !== 'incastro' || finita || modaleAperta()) return;
            var pt = coordinateCanvas(e);
            var hit = trovaPezzoSotto(pt.x, pt.y);
            if (!hit) return;

            var membri = membriGruppo(hit.gruppo);
            for (var i = 0; i < membri.length; i++) {
                membri[i].z = ++zCounter;
            }
            dragGruppo = {
                gruppo: hit.gruppo,
                lastX: pt.x,
                lastY: pt.y,
                mosso: false
            };
            canvas.classList.add('trascinando');
            if (canvas.setPointerCapture) {
                try { canvas.setPointerCapture(e.pointerId); } catch (err) { }
            }
            disegnaCanvasJigsaw();
        });

        canvas.addEventListener('pointermove', function (e) {
            if (!dragGruppo) return;
            var pt = coordinateCanvas(e);
            var dx = pt.x - dragGruppo.lastX;
            var dy = pt.y - dragGruppo.lastY;
            if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) dragGruppo.mosso = true;
            dragGruppo.lastX = pt.x;
            dragGruppo.lastY = pt.y;

            var membri = membriGruppo(dragGruppo.gruppo);
            for (var i = 0; i < membri.length; i++) {
                membri[i].x += dx;
                membri[i].y += dy;
            }
            var pv = document.getElementById('pannello-vassoio');
            if (pv) pv.classList.toggle('drop-attivo', puntoSuElemento(e.clientX, e.clientY, pv));
            disegnaCanvasJigsaw();
        });

        function rilasciaDrag(e) {
            if (!dragGruppo) return;
            var gid = dragGruppo.gruppo;
            var mosso = dragGruppo.mosso;
            dragGruppo = null;
            canvas.classList.remove('trascinando');
            if (e && canvas.releasePointerCapture) {
                try { canvas.releasePointerCapture(e.pointerId); } catch (err) { }
            }

            var pv = document.getElementById('pannello-vassoio');
            if (pv) pv.classList.remove('drop-attivo');

            // Se rilasciato sopra il vassoio a sinistra, rimette il pezzo/gruppo nel vassoio
            if (e && pv && puntoSuElemento(e.clientX, e.clientY, pv)) {
                rimettiNelVassoio(gid);
                return;
            }

            // Mantieni il gruppo dentro i bordi raggiungibili del tavolo
            var membri = membriGruppo(gid);
            if (membri.length) {
                var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
                for (var i = 0; i < membri.length; i++) {
                    if (membri[i].x < minX) minX = membri[i].x;
                    if (membri[i].y < minY) minY = membri[i].y;
                    if (membri[i].x + membri[i].tileW > maxX) maxX = membri[i].x + membri[i].tileW;
                    if (membri[i].y + membri[i].tileH > maxY) maxY = membri[i].y + membri[i].tileH;
                }
                var corrX = 0, corrY = 0;
                if (minX < 0) corrX = -minX;
                else if (maxX > BOARD_W) corrX = BOARD_W - maxX;
                if (minY < 0) corrY = -minY;
                else if (maxY > BOARD_H) corrY = BOARD_H - maxY;
                if (corrX !== 0 || corrY !== 0) {
                    for (var j = 0; j < membri.length; j++) {
                        membri[j].x += corrX;
                        membri[j].y += corrY;
                    }
                }
            }

            if (mosso) {
                registraPrimaMossa();
                var agganciato = agganciaGruppo(gid);
                if (agganciato) suona('snd-mossa');
            }

            scriviPannelli();
            if (contaAPosto() === pezzi.length && pezzi.length > 0) {
                vittoria();
            } else {
                disegnaCanvasJigsaw();
            }
        }

        canvas.addEventListener('pointerup', rilasciaDrag);
        canvas.addEventListener('pointercancel', rilasciaDrag);
    }

    // ====================================================================
    //  MOTORE 2: SCAMBIO (GRIGLIA QUADRATA 720x480)
    // ====================================================================

    function mescolaDerangement(n) {
        var arr = [];
        for (var i = 0; i < n; i++) arr.push(i);
        for (var k = n - 1; k > 0; k--) {
            var j = Math.floor(Math.random() * (k + 1));
            var tmp = arr[k]; arr[k] = arr[j]; arr[j] = tmp;
        }
        // Evita che qualche tessera parta gia' al proprio posto
        for (var m = 0; m < n; m++) {
            if (arr[m] === m) {
                var altro = (m + 1) % n;
                var x = arr[m]; arr[m] = arr[altro]; arr[altro] = x;
            }
        }
        return arr;
    }

    function preparaScambio() {
        var cfg = LIVELLI[livello] || LIVELLI.facile;
        scambio = mescolaDerangement(cfg.pezzi);
        selezionataScambio = -1;
        disegnaScambio();
    }

    function eseguiScambio(a, b) {
        if (finita || modaleAperta() || a === b || a < 0 || b < 0) return;
        if (bloccaAPosto && (scambio[a] === a || scambio[b] === b)) return;

        registraPrimaMossa();
        var tmp = scambio[a];
        scambio[a] = scambio[b];
        scambio[b] = tmp;
        selezionataScambio = -1;
        suona('snd-mossa');

        scriviPannelli();
        if (contaAPosto() === scambio.length) {
            vittoria();
        } else {
            disegnaScambio();
        }
    }

    function avviaDragScambio(slot, elOrigine, startEv) {
        var startX = startEv.clientX;
        var startY = startEv.clientY;
        var pointerId = startEv.pointerId;
        var attivo = false;
        var fantasma = null;
        var hoverEl = null;
        var campo = document.getElementById('campogioco');
        var cfg = LIVELLI[livello] || LIVELLI.facile;
        var tileW = BOARD_W / cfg.cols;
        var tileH = BOARD_H / cfg.rows;

        function posiziona(cx, cy) {
            if (!fantasma) return;
            var pt = coordinateCampo(cx, cy);
            fantasma.style.left = Math.round(pt.x - tileW / 2) + 'px';
            fantasma.style.top = Math.round(pt.y - tileH / 2) + 'px';
        }

        function aggiornaHover(cx, cy) {
            var sotto = document.elementFromPoint(cx, cy);
            var target = (sotto && sotto.classList && sotto.classList.contains('tessera-scambio') && !sotto.classList.contains('bloccata') && sotto !== elOrigine)
                ? sotto : null;
            if (hoverEl && hoverEl !== target) hoverEl.classList.remove('drag-over');
            hoverEl = target;
            if (hoverEl) hoverEl.classList.add('drag-over');
        }

        function pulisci() {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
            window.removeEventListener('pointercancel', onCancel);
            elOrigine.classList.remove('origine-drag');
            if (hoverEl) {
                hoverEl.classList.remove('drag-over');
                hoverEl = null;
            }
            if (fantasma && fantasma.parentNode) fantasma.parentNode.removeChild(fantasma);
            fantasma = null;
        }

        function onMove(ev) {
            if (ev.pointerId !== pointerId) return;
            var dx = ev.clientX - startX;
            var dy = ev.clientY - startY;
            if (!attivo) {
                if (Math.sqrt(dx * dx + dy * dy) < 6) return;
                attivo = true;
                selezionataScambio = -1;
                elOrigine.classList.add('origine-drag');
                fantasma = document.createElement('div');
                fantasma.className = 'tessera-fantasma-scambio';
                fantasma.style.width = tileW + 'px';
                fantasma.style.height = tileH + 'px';
                fantasma.style.backgroundImage = elOrigine.style.backgroundImage;
                fantasma.style.backgroundSize = elOrigine.style.backgroundSize;
                fantasma.style.backgroundPosition = elOrigine.style.backgroundPosition;
                if (campo) campo.appendChild(fantasma);
            }
            ev.preventDefault();
            posiziona(ev.clientX, ev.clientY);
            aggiornaHover(ev.clientX, ev.clientY);
        }

        function onCancel(ev) {
            if (ev.pointerId !== pointerId) return;
            pulisci();
        }

        function onUp(ev) {
            if (ev.pointerId !== pointerId) return;
            var eraAttivo = attivo;
            var targetSlot = -1;
            if (eraAttivo) {
                var sotto = document.elementFromPoint(ev.clientX, ev.clientY);
                if (sotto && sotto.classList && sotto.classList.contains('tessera-scambio') && !sotto.classList.contains('bloccata')) {
                    targetSlot = Number(sotto.getAttribute('data-slot'));
                }
            }
            pulisci();

            if (!eraAttivo) {
                // Semplice clic: seleziona o scambia con la precedente
                if (selezionataScambio === -1) {
                    selezionataScambio = slot;
                    disegnaScambio();
                } else if (selezionataScambio === slot) {
                    selezionataScambio = -1;
                    disegnaScambio();
                } else {
                    eseguiScambio(selezionataScambio, slot);
                }
                return;
            }

            if (targetSlot >= 0 && targetSlot !== slot) {
                eseguiScambio(slot, targetSlot);
            }
        }

        window.addEventListener('pointermove', onMove, { passive: false });
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onCancel);
    }

    function disegnaScambio() {
        var griglia = document.getElementById('griglia-scambio');
        if (!griglia) return;
        var cfg = LIVELLI[livello] || LIVELLI.facile;
        var cols = cfg.cols, rows = cfg.rows;
        var src = srcImmagineAttiva();

        griglia.style.gridTemplateColumns = 'repeat(' + cols + ', 1fr)';
        griglia.style.gridTemplateRows = 'repeat(' + rows + ', 1fr)';
        var risolto = finita && contaAPosto() === scambio.length;
        griglia.classList.toggle('risolto', risolto);
        griglia.classList.toggle('scurisci-fuori', !risolto && scurisciFuori);
        griglia.innerHTML = '';

        for (var i = 0; i < scambio.length; i++) {
            (function (slot) {
                var pezzoId = scambio[slot];
                var pr = Math.floor(pezzoId / cols);
                var pc = pezzoId % cols;
                var giusta = (pezzoId === slot);
                var bloccata = finita || (bloccaAPosto && giusta);

                var el = document.createElement('div');
                el.className = 'tessera-scambio'
                    + (slot === selezionataScambio ? ' selezionata' : '')
                    + (giusta ? ' corretta' : ' fuori-posto')
                    + (bloccata ? ' bloccata' : '');
                el.setAttribute('data-slot', String(slot));
                el.style.backgroundImage = 'url("' + src + '")';
                el.style.backgroundSize = (cols * 100) + '% ' + (rows * 100) + '%';
                el.style.backgroundPosition =
                    (cols > 1 ? (pc * 100 / (cols - 1)).toFixed(4) : '0') + '% ' +
                    (rows > 1 ? (pr * 100 / (rows - 1)).toFixed(4) : '0') + '%';

                if (!bloccata) {
                    el.addEventListener('pointerdown', function (ev) {
                        if (finita || modaleAperta() || ev.button > 0) return;
                        avviaDragScambio(slot, el, ev);
                    });
                }

                griglia.appendChild(el);
            })(i);
        }
    }

    // ====================================================================
    //  CICLO PARTITA & RIPARTENZA
    // ====================================================================

    function variante() {
        var nomeImg = trovaImmagine(immagineId) ? immagineId : 'custom';
        return tipo + '_' + livello + '_' + nomeImg;
    }

    function nuovaPartita() {
        fermaTimer();
        if (fineTimerId !== null) {
            clearTimeout(fineTimerId);
            fineTimerId = null;
        }
        finita = false;
        mosse = 0;
        secondi = 0;
        soloBordi = false;
        var btnBordi = document.getElementById('btn-solo-bordi');
        if (btnBordi) btnBordi.classList.remove('attivo');

        scriviPannelli();
        scriviMessaggio(tipo === 'incastro' ? t('istruzioniIncastro') : t('istruzioniScambio'));

        var img = new Image();
        img.onload = function () {
            imgCaricata = img;
            if (tipo === 'incastro') {
                preparaPezziJigsaw();
            } else {
                preparaScambio();
            }
            scriviPannelli();
        };
        img.src = srcImmagineAttiva();
    }

    function vittoria() {
        finita = true;
        fermaTimer();
        sessione.risolti++;
        if (sessione.minTempo === null || secondi < sessione.minTempo) {
            sessione.minTempo = secondi;
        }
        scriviPannelli();
        if (tipo === 'incastro') {
            disegnaVassoio();
            disegnaCanvasJigsaw();
        } else {
            disegnaScambio();
        }

        var cfg = LIVELLI[livello] || LIVELLI.facile;
        var titolo = t('vinto');
        var testo = t('vintoTesto')(cfg.pezzi, mosse, formattaTempo(secondi));
        scriviMessaggio(titolo);

        var ti = document.getElementById('fine-titolo');
        var te = document.getElementById('fine-testo');
        if (ti) ti.textContent = titolo;
        if (te) te.textContent = testo;

        suona('snd-vinta');

        if (window.sitoPartita) {
            window.sitoPartita.fine('won', {
                dettagli: 'pezzi=' + cfg.pezzi + ';mosse=' + mosse + ';tempo=' + secondi
            });
        }

        if (fineTimerId !== null) clearTimeout(fineTimerId);
        fineTimerId = setTimeout(function () {
            fineTimerId = null;
            if (!finita || modaleAperta()) return;
            if (typeof window.setupAmazonFinishBanner === 'function') {
                window.setupAmazonFinishBanner('modal-fine', {
                    modalStyle: { overflow: 'visible' },
                    targetTop: 375,
                    applyModalTop: false,
                    bannerWidth: 700,
                    bannerHeight: 250,
                    bannerTopOffset: 265,
                    leftOffset: -150
                });
            }
            apri('modal-fine');
        }, 2500);
    }

    var SEGNO_RIPARTENZA = 'puzzle_ripartenza';

    function altraPartita() {
        if (trovaFotoUtente(immagineId) && !fotoSalvateInLS) {
            chiudi('modal-fine');
            nuovaPartita();
            return;
        }
        try {
            sessionStorage.setItem(SEGNO_RIPARTENZA, JSON.stringify({
                tipo: tipo,
                livello: livello,
                immagineId: immagineId,
                guidaSfondo: guidaSfondo,
                bloccaAPosto: bloccaAPosto,
                scurisciFuori: scurisciFuori,
                sessione: sessione
            }));
        } catch (e) { }
        if (typeof window.reloadWithInterstitial === 'function') {
            window.reloadWithInterstitial();
        } else {
            location.reload();
        }
    }

    function ripartenza() {
        var grezzo = null;
        try {
            grezzo = sessionStorage.getItem(SEGNO_RIPARTENZA);
            sessionStorage.removeItem(SEGNO_RIPARTENZA);
        } catch (e) { return null; }
        if (!grezzo) return null;
        try { return JSON.parse(grezzo); } catch (e) { return null; }
    }

    // ── Avvio & Collegamento Eventi ──────────────────────────────────────

    function collega() {
        collegaEventiCanvas();

        var inpFoto = document.getElementById('input-foto');
        if (inpFoto) inpFoto.addEventListener('change', function () {
            if (inpFoto.files && inpFoto.files.length > 0) {
                elaboraFotoUtenti(inpFoto.files, function () {
                    disegnaGalleria();
                });
            }
            inpFoto.value = '';
        });

        var chkSfondo = document.getElementById('chk-sfondo');
        if (chkSfondo) chkSfondo.addEventListener('change', function () {
            guidaSfondo = chkSfondo.checked;
            disegnaCanvasJigsaw();
        });

        var chkBlocca = document.getElementById('chk-blocca');
        if (chkBlocca) chkBlocca.addEventListener('change', function () {
            bloccaAPosto = chkBlocca.checked;
            if (tipo === 'scambio') disegnaScambio();
        });

        var chkFuori = document.getElementById('chk-fuori');
        if (chkFuori) chkFuori.addEventListener('change', function () {
            scurisciFuori = chkFuori.checked;
            var gs = document.getElementById('griglia-scambio');
            if (gs) gs.classList.toggle('scurisci-fuori', !finita && scurisciFuori);
        });

        var btnBordi = document.getElementById('btn-solo-bordi');
        if (btnBordi) btnBordi.addEventListener('click', function () {
            soloBordi = !soloBordi;
            btnBordi.classList.toggle('attivo', soloBordi);
            disegnaVassoio();
        });

        function apriNuovaConInterstitial() {
            var mostra = function () {
                impostaRadio('tipo', tipo);
                impostaRadio('livello', livello);
                immagineScelta = immagineId;
                disegnaGalleria();
                apri('modal-nuova');
            };
            if (typeof window.waitForInterstitial === 'function') {
                window.waitForInterstitial(mostra);
            } else {
                mostra();
            }
        }

        var bn = document.getElementById('btn-nuova');
        if (bn) bn.addEventListener('click', function () {
            if (!finita && mosse > 0) {
                if (typeof window.setupAmazonFinishBanner === 'function') {
                    window.setupAmazonFinishBanner('modal-conferma', {
                        modalStyle: { overflow: 'visible' },
                        targetTop: 375,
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

        var bSi = document.getElementById('btn-conferma-si');
        if (bSi) bSi.addEventListener('click', function () {
            chiudi('modal-conferma');
            fermaTimer();
            if (!finita && mosse > 0 && window.sitoPartita) {
                window.sitoPartita.fine('abandoned', {
                    dettagli: 'mosse=' + mosse + ';tempo=' + secondi
                });
            }
            finita = true;
            apriNuovaConInterstitial();
        });

        var bNo = document.getElementById('btn-conferma-no');
        if (bNo) bNo.addEventListener('click', function () {
            chiudi('modal-conferma');
        });

        var bi = document.getElementById('btn-inizia');
        if (bi) bi.addEventListener('click', function () {
            tipo = valoreScelto('tipo', 'scambio');
            livello = valoreScelto('livello', 'facile');
            salvaPreferenze();
            if (trovaImmagine(immagineScelta) || trovaFotoUtente(immagineScelta)) {
                immagineId = immagineScelta;
            } else {
                immagineId = IMMAGINI[0].id;
            }
            chiudi('modal-nuova');
            nuovaPartita();
        });

        var br = document.getElementById('btn-rigioca');
        if (br) br.addEventListener('click', altraPartita);

        var bc = document.getElementById('btn-cambia');
        if (bc) bc.addEventListener('click', function () {
            chiudi('modal-fine');
            apriNuovaConInterstitial();
        });
    }

    function init() {
        caricaFotoLocali();
        caricaPreferenze();
        collega();

        var torna = ripartenza();
        if (torna) {
            if (torna.tipo === 'incastro' || torna.tipo === 'scambio') tipo = torna.tipo;
            if (torna.livello && LIVELLI[torna.livello]) livello = torna.livello;
            if (torna.immagineId && (trovaImmagine(torna.immagineId) || trovaFotoUtente(torna.immagineId))) {
                immagineId = torna.immagineId;
                immagineScelta = torna.immagineId;
            }
            if (typeof torna.guidaSfondo === 'boolean') guidaSfondo = torna.guidaSfondo;
            if (typeof torna.bloccaAPosto === 'boolean') bloccaAPosto = torna.bloccaAPosto;
            if (typeof torna.scurisciFuori === 'boolean') scurisciFuori = torna.scurisciFuori;
            var cs = document.getElementById('chk-sfondo');
            var cb = document.getElementById('chk-blocca');
            var cf = document.getElementById('chk-fuori');
            if (cs) cs.checked = guidaSfondo;
            if (cb) cb.checked = bloccaAPosto;
            if (cf) cf.checked = scurisciFuori;
            impostaRadio('tipo', tipo);
            impostaRadio('livello', livello);
            if (torna.sessione) {
                sessione.risolti = Number(torna.sessione.risolti) || 0;
                sessione.minTempo = (torna.sessione.minTempo !== null && torna.sessione.minTempo !== undefined)
                    ? Number(torna.sessione.minTempo) : null;
            }
            nuovaPartita();
            return;
        }

        impostaRadio('tipo', tipo);
        impostaRadio('livello', livello);
        scriviPannelli();
        scriviMessaggio('');
        disegnaGalleria();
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
