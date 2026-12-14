// quindici.js -- Gioco del 15 (15 puzzle).
//
// Facile e Normale nascono dalla posizione risolta applicando mosse valide a
// caso senza mai annullare la mossa appena fatta. Completo dispone le tessere
// del tutto a caso e corregge la parita' quando lo schema verrebbe
// impossibile. In tutti e due i casi ogni partita e' risolvibile.

(function () {
    'use strict';

    // ── Catalogo immagini per la modalita' puzzle ────────────────────────
    // Per aggiungere un nuovo quadro basta copiare un file quadrato (es. 600x600)
    // in images/quindici/ e aggiungere una voce a questo elenco.
    var IMMAGINI = [
        {
            id: 'gioconda',
            src: 'images/quindici/leonardo-gioconda.jpg',
            titolo: { it: 'La Gioconda', en: 'Mona Lisa' },
            autore: 'Leonardo da Vinci'
        },
        {
            id: 'vitruviano',
            src: 'images/quindici/leonardo-vitruviano.jpg',
            titolo: { it: "L'Uomo Vitruviano", en: 'Vitruvian Man' },
            autore: 'Leonardo da Vinci'
        },
        {
            id: 'notte-stellata',
            src: 'images/quindici/vangogh-notte-stellata.jpg',
            titolo: { it: 'La notte stellata', en: 'The Starry Night' },
            autore: 'Vincent van Gogh'
        },
        {
            id: 'autoritratto',
            src: 'images/quindici/vangogh-autoritratto.jpg',
            titolo: { it: 'Autoritratto', en: 'Self-Portrait' },
            autore: 'Vincent van Gogh'
        },
        {
            id: 'kandinsky',
            src: 'images/quindici/kandinsky-composizione8.jpg',
            titolo: { it: 'Composizione VIII', en: 'Composition VIII' },
            autore: 'Wassily Kandinsky'
        },
        {
            id: 'monet-ninfee',
            src: 'images/quindici/monet-ninfee.jpg',
            titolo: { it: 'Ninfee', en: 'Water Lilies' },
            autore: 'Claude Monet'
        },
        {
            id: 'klee-castello',
            src: 'images/quindici/klee-castello-sole.jpg',
            titolo: { it: 'Castello e sole', en: 'Castle and Sun' },
            autore: 'Paul Klee'
        },
        {
            id: 'new-york',
            src: 'images/quindici/new-york.jpg',
            titolo: { it: 'New York', en: 'New York' },
            autore: 'Central Park'
        },
        {
            id: 'gatto',
            src: 'images/quindici/gatto.jpg',
            titolo: { it: 'Gatto', en: 'Cat' },
            autore: { it: 'Fotografia', en: 'Photo' }
        }
    ];

    var CHIAVE_FOTO_VECCHIA = 'quindici_foto_utente';
    var CHIAVE_FOTO_LISTA = 'quindici_foto_utente_lista';
    var CHIAVE_NUMERI = 'quindici_mostra_numeri';
    var MAX_FOTO_UTENTE = 12;

    // ── Testi ────────────────────────────────────────────────────────────
    var TESTI = {
        it: {
            istruzioni: 'Clicca una tessera nella riga o colonna dello spazio vuoto (o usa le frecce)',
            vinto: 'Risolto!',
            vintoTesto: function (mosse, tempo) {
                return 'Hai rimesso in ordine tutte le tessere in ' + mosse + ' mosse (' + tempo + ').';
            },
            vintoImmagine: function (mosse, tempo) {
                return 'Hai ricomposto il quadro in ' + mosse + ' mosse (' + tempo + ').';
            },
            facile: 'Facile',
            normale: 'Normale',
            difficile: 'Completo',
            stileNumeri: 'Numeri',
            stileNumeriSub: 'Classico',
            aggiungiFoto: 'Aggiungi foto',
            aggiungiFotoSub: 'Dal dispositivo',
            tuaFotoSub: 'La tua foto',
            fotoPredefinita: 'Foto',
            rimuoviFoto: 'Rimuovi',
            erroreFoto: 'Impossibile leggere questa immagine. Prova con un altro file.',
            spazioEsaurito: 'Spazio locale pieno: rimuovi qualche foto salvata per aggiungerne altre.'
        },
        en: {
            istruzioni: 'Click a tile in the same row or column as the empty space (or use arrow keys)',
            vinto: 'Solved!',
            vintoTesto: function (mosse, tempo) {
                return 'You put all fifteen tiles back in order in ' + mosse + ' moves (' + tempo + ').';
            },
            vintoImmagine: function (mosse, tempo) {
                return 'You completed the picture in ' + mosse + ' moves (' + tempo + ').';
            },
            facile: 'Easy',
            normale: 'Normal',
            difficile: 'Full',
            stileNumeri: 'Numbers',
            stileNumeriSub: 'Classic',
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

    // ── Stato ────────────────────────────────────────────────────────────

    // Quante mosse casuali (senza inversione immediata) si fanno dallo schema
    // ordinato per ciascun livello. Completo non ha passi: e' una disposizione
    // a caso (mescolaCompleto).
    var PASSI_MESCOLA = {
        facile: 15,
        normale: 35
    };

    // tavolo[0..15]: da 1 a 15 per le tessere, 0 per la casella vuota.
    var tavolo = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 0];
    var finita = true;
    var difficolta = 'normale';
    var stile = 'numeri';        // 'numeri', id di IMMAGINI, oppure id di fotoUtenti
    var stileScelto = 'numeri';  // selezione corrente nella finestra Nuova partita
    var fotoUtenti = [];         // elenco [{ id, nome, dataUrl }] salvato in localStorage
    var fotoSalvateInLS = true;
    var mostraNumeri = false;
    var mosse = 0;
    var secondi = 0;
    var timerId = null;

    // Statistiche di sessione (conservate attraverso la ricarica di "un'altra")
    var sessione = {
        risolte: 0,
        minMosse: null,
        minTempo: null
    };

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

    // ── Logica del tabellone 4x4 ─────────────────────────────────────────

    function indiceVuoto(tav) {
        for (var i = 0; i < 16; i++) {
            if (tav[i] === 0) return i;
        }
        return 15;
    }

    function quanteAPosto(tav) {
        var n = 0;
        for (var i = 0; i < 15; i++) {
            if (tav[i] === i + 1) n++;
        }
        return n;
    }

    function eRisolto(tav) {
        return quanteAPosto(tav) === 15 && tav[15] === 0;
    }

    // Caselle adiacenti ortogonalmente all'indice dato.
    function viciniDi(idx) {
        var r = Math.floor(idx / 4);
        var c = idx % 4;
        var v = [];
        if (r > 0) v.push(idx - 4);
        if (r < 3) v.push(idx + 4);
        if (c > 0) v.push(idx - 1);
        if (c < 3) v.push(idx + 1);
        return v;
    }

    // Mescola partendo dallo schema ordinato con N scambi validi della casella
    // vuota, evitando di tornare subito sulla casella appena lasciata.
    function mescolaTavolo(passi) {
        var tav = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 0];
        var vuoto = 15;
        var precedente = -1;

        for (var p = 0; p < passi; p++) {
            var vicini = viciniDi(vuoto);
            var candidati = [];
            for (var i = 0; i < vicini.length; i++) {
                if (vicini[i] !== precedente) candidati.push(vicini[i]);
            }
            var scelto = candidati[Math.floor(Math.random() * candidati.length)];
            tav[vuoto] = tav[scelto];
            tav[scelto] = 0;
            precedente = vuoto;
            vuoto = scelto;
        }

        // Nel caso rarissimo in cui il mescolamento riporti allo schema gia'
        // risolto, fa ancora un passo.
        if (eRisolto(tav)) {
            var v0 = viciniDi(vuoto)[0];
            tav[vuoto] = tav[v0];
            tav[v0] = 0;
        }
        return tav;
    }

    // Completo: le quindici tessere in un ordine qualsiasi con il vuoto in
    // basso a destra. Con il vuoto li' lo schema e' risolvibile solo se il
    // numero di inversioni (coppie di tessere in ordine sbagliato) e' pari:
    // se e' dispari basta scambiare due tessere. Poi il vuoto fa qualche passo
    // a caso, che non cambia la risolvibilita', per non stare sempre nello
    // stesso angolo.
    function mescolaCompleto() {
        var tessere = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
        for (var i = tessere.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var x = tessere[i]; tessere[i] = tessere[j]; tessere[j] = x;
        }
        var inversioni = 0;
        for (var a = 0; a < 15; a++) {
            for (var b = a + 1; b < 15; b++) {
                if (tessere[a] > tessere[b]) inversioni++;
            }
        }
        if (inversioni % 2 === 1) {
            var y = tessere[0]; tessere[0] = tessere[1]; tessere[1] = y;
        }
        var tav = tessere.concat([0]);
        var vuoto = 15, precedente = -1;
        // 20 o 21 passi: con un numero fisso il vuoto starebbe sempre su
        // caselle dello stesso colore della scacchiera.
        var passi = 20 + Math.floor(Math.random() * 2);
        for (var p = 0; p < passi; p++) {
            var vicini = viciniDi(vuoto), candidati = [];
            for (var k = 0; k < vicini.length; k++) {
                if (vicini[k] !== precedente) candidati.push(vicini[k]);
            }
            var scelto = candidati[Math.floor(Math.random() * candidati.length)];
            tav[vuoto] = tav[scelto];
            tav[scelto] = 0;
            precedente = vuoto;
            vuoto = scelto;
        }
        // Lo schema gia' risolto per caso: si rifa'.
        if (eRisolto(tav)) return mescolaCompleto();
        return tav;
    }

    // Sposta tutte le tessere comprese fra l'indice cliccato e la casella vuota
    // (se sono sulla stessa riga o sulla stessa colonna). Restituisce true se
    // almeno una tessera si e' mossa.
    function scorriVersoVuoto(idx) {
        var vuoto = indiceVuoto(tavolo);
        if (idx === vuoto) return false;

        var rIdx = Math.floor(idx / 4), cIdx = idx % 4;
        var rVuoto = Math.floor(vuoto / 4), cVuoto = vuoto % 4;

        if (rIdx !== rVuoto && cIdx !== cVuoto) return false;

        var passo;
        if (rIdx === rVuoto) {
            passo = (idx < vuoto) ? -1 : 1;
        } else {
            passo = (idx < vuoto) ? -4 : 4;
        }

        var curr = vuoto;
        while (curr !== idx) {
            var prossimo = curr + passo;
            tavolo[curr] = tavolo[prossimo];
            curr = prossimo;
        }
        tavolo[idx] = 0;
        return true;
    }

    // ── Orologio ─────────────────────────────────────────────────────────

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

    // ── Gestione immagini e foto personali (localStorage) ────────────────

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
        if (stile === 'numeri') return null;
        var img = trovaImmagine(stile);
        if (img) return img.src;
        var fu = trovaFotoUtente(stile);
        return fu ? fu.dataUrl : null;
    }

    function titoloImmagineAttiva() {
        var img = trovaImmagine(stile);
        if (img) return img.titolo[lingua()] || img.titolo.it;
        var fu = trovaFotoUtente(stile);
        if (fu) return fu.nome || t('tuaFotoSub');
        return '';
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

    function caricaPreferenzeLocali() {
        fotoUtenti = [];
        try {
            var grezzo = localStorage.getItem(CHIAVE_FOTO_LISTA);
            if (grezzo) {
                var lista = JSON.parse(grezzo);
                if (Array.isArray(lista)) {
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
                }
            } else {
                // Migrazione eventuale della singola foto salvata nella versione precedente
                var vecchia = localStorage.getItem(CHIAVE_FOTO_VECCHIA);
                if (vecchia && vecchia.indexOf('data:image/') === 0) {
                    fotoUtenti.push({
                        id: 'foto_1',
                        nome: t('fotoPredefinita') + ' 1',
                        dataUrl: vecchia
                    });
                    salvaFotoUtenti();
                    localStorage.removeItem(CHIAVE_FOTO_VECCHIA);
                }
            }
            mostraNumeri = (localStorage.getItem(CHIAVE_NUMERI) === '1');
        } catch (e) { }
    }

    function salvaMostraNumeri(val) {
        mostraNumeri = !!val;
        try {
            localStorage.setItem(CHIAVE_NUMERI, mostraNumeri ? '1' : '0');
        } catch (e) { }
    }

    function pulisciNomeFile(nomeFile, indice) {
        if (!nomeFile) return t('fotoPredefinita') + ' ' + indice;
        var base = nomeFile.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
        if (!base) return t('fotoPredefinita') + ' ' + indice;
        if (base.length > 18) base = base.slice(0, 17) + '\u2026';
        return base;
    }

    // Ritaglia ciascuna immagine caricata in un quadrato centrato 480x480 JPEG
    // e la aggiunge alla galleria personale in localStorage (~40-65 KB ciascuna).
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

        var spazioDisponibile = MAX_FOTO_UTENTE - fotoUtenti.length;
        if (spazioDisponibile <= 0) {
            alert(t('spazioEsaurito'));
            return;
        }
        if (files.length > spazioDisponibile) {
            files = files.slice(0, spazioDisponibile);
        }

        var idx = 0;
        var ultimoId = null;

        function elaboraProssimo() {
            if (idx >= files.length) {
                if (ultimoId) stileScelto = ultimoId;
                if (onFatto) onFatto();
                return;
            }
            var file = files[idx++];
            var reader = new FileReader();
            reader.onload = function (ev) {
                var img = new Image();
                img.onload = function () {
                    try {
                        var lato = Math.min(img.width, img.height);
                        var sx = Math.floor((img.width - lato) / 2);
                        var sy = Math.floor((img.height - lato) / 2);
                        var canvas = document.createElement('canvas');
                        canvas.width = 480;
                        canvas.height = 480;
                        var ctx = canvas.getContext('2d');
                        ctx.drawImage(img, sx, sy, lato, lato, 0, 0, 480, 480);
                        var dataUrl = canvas.toDataURL('image/jpeg', 0.85);
                        var nuova = {
                            id: 'foto_' + Date.now() + '_' + idx,
                            nome: pulisciNomeFile(file.name, fotoUtenti.length + 1),
                            dataUrl: dataUrl
                        };
                        fotoUtenti.push(nuova);
                        if (!salvaFotoUtenti()) {
                            // Se localStorage e' pieno, teniamo comunque la foto se e' l'unica appena caricata,
                            // altrimenti avvisiamo l'utente.
                            if (fotoUtenti.length > 1) {
                                fotoUtenti.pop();
                                salvaFotoUtenti();
                                alert(t('spazioEsaurito'));
                                if (ultimoId) stileScelto = ultimoId;
                                if (onFatto) onFatto();
                                return;
                            }
                        }
                        ultimoId = nuova.id;
                    } catch (err) {
                        alert(t('erroreFoto'));
                    }
                    elaboraProssimo();
                };
                img.onerror = function () {
                    alert(t('erroreFoto'));
                    elaboraProssimo();
                };
                img.src = ev.target.result;
            };
            reader.onerror = function () {
                alert(t('erroreFoto'));
                elaboraProssimo();
            };
            reader.readAsDataURL(file);
        }

        elaboraProssimo();
    }

    function rimuoviFotoUtente(id) {
        var nuovaLista = [];
        for (var i = 0; i < fotoUtenti.length; i++) {
            if (fotoUtenti[i].id !== id) nuovaLista.push(fotoUtenti[i]);
        }
        fotoUtenti = nuovaLista;
        salvaFotoUtenti();
        if (stileScelto === id) stileScelto = 'numeri';
        if (stile === id) stile = 'numeri';
    }

    function disegnaGalleria() {
        var cont = document.getElementById('galleria-stili');
        if (!cont) return;
        cont.innerHTML = '';

        // 1. Opzione classica: Numeri
        var cardNum = document.createElement('div');
        cardNum.className = 'stile-card' + (stileScelto === 'numeri' ? ' selezionato' : '');
        cardNum.setAttribute('data-stile', 'numeri');
        cardNum.innerHTML =
            '<div class="stile-thumb numeri-mini">' +
                '<span class="m-pari">1</span><span class="m-dispari">2</span>' +
                '<span class="m-dispari">5</span><span class="m-pari">6</span>' +
            '</div>' +
            '<div class="stile-nome">' + t('stileNumeri') + '</div>' +
            '<div class="stile-autore">' + t('stileNumeriSub') + '</div>';
        cardNum.addEventListener('click', function () {
            stileScelto = 'numeri';
            disegnaGalleria();
        });
        cont.appendChild(cardNum);

        // 2. Quadri dal catalogo IMMAGINI
        var l = lingua();
        for (var i = 0; i < IMMAGINI.length; i++) {
            (function (item) {
                var card = document.createElement('div');
                card.className = 'stile-card' + (stileScelto === item.id ? ' selezionato' : '');
                card.setAttribute('data-stile', item.id);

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
                    stileScelto = item.id;
                    disegnaGalleria();
                });
                cont.appendChild(card);
            })(IMMAGINI[i]);
        }

        // 3. Foto personali salvate dal giocatore
        for (var j = 0; j < fotoUtenti.length; j++) {
            (function (fu) {
                var cardF = document.createElement('div');
                cardF.className = 'stile-card' + (stileScelto === fu.id ? ' selezionato' : '');
                cardF.setAttribute('data-stile', fu.id);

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
                    stileScelto = fu.id;
                    disegnaGalleria();
                });
                cont.appendChild(cardF);
            })(fotoUtenti[j]);
        }

        // 4. Pulsante per aggiungere una o piu' foto dal dispositivo
        if (fotoUtenti.length < MAX_FOTO_UTENTE) {
            var cardAdd = document.createElement('div');
            cardAdd.className = 'stile-card';
            cardAdd.setAttribute('data-stile', 'aggiungi-foto');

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

    function aggiornaAnteprima() {
        var pannello = document.getElementById('pannello-anteprima');
        if (!pannello) return;
        var imgUrl = srcImmagineAttiva();
        if (imgUrl) {
            pannello.classList.add('visibile');
            pannello.setAttribute('aria-hidden', 'false');
            var imgEl = document.getElementById('anteprima-img');
            var titEl = document.getElementById('anteprima-titolo');
            var chk = document.getElementById('chk-numeri');
            if (imgEl && imgEl.src !== imgUrl) imgEl.src = imgUrl;
            if (titEl) titEl.textContent = titoloImmagineAttiva();
            if (chk) chk.checked = mostraNumeri;
        } else {
            pannello.classList.remove('visibile');
            pannello.setAttribute('aria-hidden', 'true');
        }
    }

    // ── Il tabellone a video ─────────────────────────────────────────────

    // In una griglia 4x4 a scacchiera, la casella d'arrivo della tessera val
    // ha indice (val - 1), cioe' riga Math.floor((val - 1) / 4) e colonna
    // (val - 1) % 4. La parita' di (riga + colonna) determina il colore fisso
    // della tessera: a schema risolto (1..15) le tessere formano una scacchiera
    // perfetta (1, 3, 6, 8, 9, 11, 14 di un colore; 2, 4, 5, 7, 10, 12, 13, 15
    // dell'altro).
    function classeScacchiera(val) {
        var idxFinale = val - 1;
        var r = Math.floor(idxFinale / 4);
        var c = idxFinale % 4;
        return ((r + c) % 2 === 0) ? ' pari' : ' dispari';
    }

    function disegna(vittoria) {
        var tab = document.getElementById('tabellone');
        var imgUrl = srcImmagineAttiva();
        if (tab) {
            tab.classList.toggle('modalita-immagine', !!imgUrl);
            tab.classList.toggle('con-numeri', !!imgUrl && mostraNumeri);
            tab.classList.toggle('risolto', !!imgUrl && !!vittoria);
        }

        var vuoto = indiceVuoto(tavolo);
        var rVuoto = Math.floor(vuoto / 4);
        var cVuoto = vuoto % 4;

        for (var i = 0; i < 16; i++) {
            var cella = document.getElementById('c' + i);
            if (!cella) continue;
            var val = tavolo[i];
            if (val === 0) {
                cella.textContent = '';
                if (vittoria && imgUrl) {
                    cella.className = 'casella completata';
                    cella.style.backgroundImage = 'url("' + imgUrl + '")';
                    cella.style.backgroundPosition = '100% 100%';
                } else {
                    cella.className = 'casella vuota';
                    cella.style.backgroundImage = '';
                    cella.style.backgroundPosition = '';
                }
            } else {
                var r = Math.floor(i / 4);
                var c = i % 4;
                var allineata = !finita && (r === rVuoto || c === cVuoto);
                var giusta = (val === i + 1);

                if (imgUrl) {
                    var idxFinale = val - 1;
                    var rf = Math.floor(idxFinale / 4);
                    var cf = idxFinale % 4;
                    cella.style.backgroundImage = 'url("' + imgUrl + '")';
                    cella.style.backgroundPosition = (cf * 100 / 3).toFixed(4) + '% ' + (rf * 100 / 3).toFixed(4) + '%';
                    cella.innerHTML = '<span class="num-tessera">' + val + '</span>';
                    cella.className = 'casella tessera immagine'
                        + (allineata ? ' cliccabile' : '')
                        + (giusta ? ' corretta' : '')
                        + (vittoria ? ' vincente' : '');
                } else {
                    cella.style.backgroundImage = '';
                    cella.style.backgroundPosition = '';
                    cella.textContent = String(val);
                    cella.className = 'casella tessera'
                        + classeScacchiera(val)
                        + (allineata ? ' cliccabile' : '')
                        + (giusta ? ' corretta' : '')
                        + (vittoria ? ' vincente' : '');
                }
            }
        }
    }

    function scriviMessaggio(testo) {
        var m = document.getElementById('messaggio');
        if (m) m.textContent = testo;
    }

    function scriviPannelli() {
        var d = document.getElementById('valore-difficolta');
        var mo = document.getElementById('valore-mosse');
        var te = document.getElementById('valore-tempo');
        var ap = document.getElementById('valore-aposto');
        if (d) d.textContent = t(difficolta);
        if (mo) mo.textContent = String(mosse);
        if (te) te.textContent = formattaTempo(secondi);
        if (ap) ap.textContent = quanteAPosto(tavolo) + ' / 15';

        var ri = document.getElementById('punti-risolte');
        var rm = document.getElementById('record-mosse');
        var rt = document.getElementById('record-tempo');
        if (ri) ri.textContent = String(sessione.risolte);
        if (rm) rm.textContent = (sessione.minMosse !== null) ? String(sessione.minMosse) : '\u2014';
        if (rt) rt.textContent = (sessione.minTempo !== null) ? formattaTempo(sessione.minTempo) : '\u2014';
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

    // ── Partita ──────────────────────────────────────────────────────────

    function variante() {
        if (stile === 'numeri') return difficolta;
        var nomeStile = trovaImmagine(stile) ? stile : 'custom';
        return difficolta + '_' + nomeStile;
    }

    // La partita comincia davvero alla prima mossa: li' partono il
    // cronometro e game_start (eseguiMossa). Uno schema aperto e lasciato li'
    // senza toccarlo non conta come partita.
    function nuovaPartita() {
        fermaTimer();
        tavolo = (difficolta === 'difficile')
            ? mescolaCompleto()
            : mescolaTavolo(PASSI_MESCOLA[difficolta] || 35);
        finita = false;
        mosse = 0;
        secondi = 0;

        scriviPannelli();
        aggiornaAnteprima();
        disegna(false);
        scriviMessaggio(t('istruzioni'));
    }

    // Ripartenza dalla finestra di fine partita tramite reloadWithInterstitial
    // (11.3 del canonico). Conserva livello, stile e statistiche di sessione.
    var SEGNO_RIPARTENZA = 'quindici_ripartenza';

    function altraPartita() {
        // Se una foto personale non e' riuscita a salvarsi in localStorage,
        // ripartiamo senza ricaricare la pagina per non perderla.
        if (trovaFotoUtente(stile) && !fotoSalvateInLS) {
            chiudi('modal-fine');
            nuovaPartita();
            return;
        }
        try {
            sessionStorage.setItem(SEGNO_RIPARTENZA, JSON.stringify({
                difficolta: difficolta,
                stile: stile,
                mostraNumeri: mostraNumeri,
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

    function eseguiMossa(idx) {
        if (finita || modaleAperta()) return;
        if (!scorriVersoVuoto(idx)) return;

        if (mosse === 0) {
            if (window.sitoPartita) window.sitoPartita.inizio(variante());
            avviaTimer();
        }
        mosse++;
        suona('snd-mossa');

        if (eRisolto(tavolo)) {
            finita = true;
            fermaTimer();
            sessione.risolte++;
            if (sessione.minMosse === null || mosse < sessione.minMosse) {
                sessione.minMosse = mosse;
            }
            if (sessione.minTempo === null || secondi < sessione.minTempo) {
                sessione.minTempo = secondi;
            }
            scriviPannelli();
            disegna(true);
            finePartita();
            return;
        }

        scriviPannelli();
        disegna(false);
    }

    function finePartita() {
        var titolo = t('vinto');
        var fnTesto = srcImmagineAttiva() ? t('vintoImmagine') : t('vintoTesto');
        var testo = fnTesto(mosse, formattaTempo(secondi));
        scriviMessaggio(titolo);

        var ti = document.getElementById('fine-titolo');
        var te = document.getElementById('fine-testo');
        if (ti) ti.textContent = titolo;
        if (te) te.textContent = testo;

        suona('snd-vinta');

        if (window.sitoPartita) {
            window.sitoPartita.fine('won', {
                dettagli: 'mosse=' + mosse + ';tempo=' + secondi
            });
        }

        setTimeout(function () {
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
        }, srcImmagineAttiva() ? 2500 : 700);
    }

    // ── Tastiera ─────────────────────────────────────────────────────────
    // Le frecce fanno scorrere una tessera adiacente dentro lo spazio vuoto
    // nella direzione della freccia premuta (es. Freccia Su sposta verso l'alto
    // la tessera che sta sotto lo spazio vuoto).
    function gestisciTastiera(e) {
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        if (finita || modaleAperta()) return;

        var vuoto = indiceVuoto(tavolo);
        var r = Math.floor(vuoto / 4);
        var c = vuoto % 4;
        var bersaglio = -1;

        if (e.key === 'ArrowUp' && r < 3) bersaglio = vuoto + 4;
        else if (e.key === 'ArrowDown' && r > 0) bersaglio = vuoto - 4;
        else if (e.key === 'ArrowLeft' && c < 3) bersaglio = vuoto + 1;
        else if (e.key === 'ArrowRight' && c > 0) bersaglio = vuoto - 1;

        if (bersaglio >= 0) {
            e.preventDefault();
            eseguiMossa(bersaglio);
        }
    }

    // ── Avvio ────────────────────────────────────────────────────────────

    function collega() {
        for (var i = 0; i < 16; i++) {
            (function (n) {
                var cella = document.getElementById('c' + n);
                if (cella) cella.addEventListener('click', function () { eseguiMossa(n); });
            })(i);
        }

        document.addEventListener('keydown', gestisciTastiera);

        var inpFoto = document.getElementById('input-foto');
        if (inpFoto) inpFoto.addEventListener('change', function () {
            if (inpFoto.files && inpFoto.files.length > 0) {
                elaboraFotoUtenti(inpFoto.files, function () {
                    disegnaGalleria();
                });
            }
            inpFoto.value = '';
        });

        var chkNumeri = document.getElementById('chk-numeri');
        if (chkNumeri) chkNumeri.addEventListener('change', function () {
            salvaMostraNumeri(chkNumeri.checked);
            var tab = document.getElementById('tabellone');
            if (tab) tab.classList.toggle('con-numeri', !!srcImmagineAttiva() && mostraNumeri);
        });

        var bn = document.getElementById('btn-nuova');
        if (bn) bn.addEventListener('click', function () {
            if (!finita && mosse > 0) {
                apri('modal-conferma');
                return;
            }
            impostaRadio('difficolta', difficolta);
            stileScelto = stile;
            disegnaGalleria();
            apri('modal-nuova');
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
            impostaRadio('difficolta', difficolta);
            stileScelto = stile;
            disegnaGalleria();
            apri('modal-nuova');
        });

        var bNo = document.getElementById('btn-conferma-no');
        if (bNo) bNo.addEventListener('click', function () {
            chiudi('modal-conferma');
        });

        var bi = document.getElementById('btn-inizia');
        if (bi) bi.addEventListener('click', function () {
            difficolta = valoreScelto('difficolta', 'normale');
            if (stileScelto === 'numeri' || trovaImmagine(stileScelto) || trovaFotoUtente(stileScelto)) {
                stile = stileScelto;
            } else {
                stile = 'numeri';
            }
            chiudi('modal-nuova');
            nuovaPartita();
        });

        var br = document.getElementById('btn-rigioca');
        if (br) br.addEventListener('click', altraPartita);

        var bc = document.getElementById('btn-cambia');
        if (bc) bc.addEventListener('click', function () {
            chiudi('modal-fine');
            impostaRadio('difficolta', difficolta);
            stileScelto = stile;
            disegnaGalleria();
            apri('modal-nuova');
        });
    }

    function init() {
        caricaPreferenzeLocali();
        collega();

        var torna = ripartenza();
        if (torna) {
            difficolta = torna.difficolta || 'normale';
            if (torna.stile && (torna.stile === 'numeri' || trovaImmagine(torna.stile) || trovaFotoUtente(torna.stile))) {
                stile = torna.stile;
                stileScelto = torna.stile;
            }
            if (typeof torna.mostraNumeri === 'boolean') {
                mostraNumeri = torna.mostraNumeri;
            }
            impostaRadio('difficolta', difficolta);
            if (torna.sessione) {
                sessione.risolte = Number(torna.sessione.risolte) || 0;
                sessione.minMosse = (torna.sessione.minMosse !== null && torna.sessione.minMosse !== undefined)
                    ? Number(torna.sessione.minMosse) : null;
                sessione.minTempo = (torna.sessione.minTempo !== null && torna.sessione.minTempo !== undefined)
                    ? Number(torna.sessione.minTempo) : null;
            }
            nuovaPartita();
            return;
        }

        scriviPannelli();
        aggiornaAnteprima();
        disegna(false);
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
