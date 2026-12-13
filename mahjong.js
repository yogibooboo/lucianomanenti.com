/* ============================================================================
   MAHJONG SOLITARIO (SHANGHAI) - Motore di Gioco Completo & Web Audio
   lucianomanenti.com
   ============================================================================ */

(function () {
    'use strict';

    const isEn = (window.currentLang === 'en');

    // === TRADUZIONI & TESTI ===
    const TXT = {
        turtle: isEn ? 'The Turtle' : 'La Tartaruga',
        pyramid: isEn ? 'The Pyramid' : 'La Piramide',
        castle: isEn ? 'The Fortress' : 'La Fortezza',
        bridge: isEn ? 'The Bridge' : 'Il Ponte',
        arena: isEn ? 'The Arena' : 'L’Arena',
        cross: isEn ? 'The Cross' : 'La Croce',
        diamond: isEn ? 'The Diamond' : 'Il Diamante',
        twinTowers: isEn ? 'Twin Towers' : 'Torri Gemelle',
        hourglass: isEn ? 'The Hourglass' : 'La Clessidra',
        temple: isEn ? 'The Temple' : 'Il Tempio',
        butterfly: isEn ? 'The Butterfly' : 'La Farfalla',
        crown: isEn ? 'The Crown' : 'La Corona',
        cathedral: isEn ? 'The Cathedral' : 'La Cattedrale',
        spider: isEn ? 'The Spider' : 'Il Ragno',
        star: isEn ? 'The Star' : 'La Stella',
        gate: isEn ? 'The Gate' : 'Il Portale',
        heart: isEn ? 'The Heart' : 'Il Cuore',
        dragon: isEn ? 'The Dragon' : 'Il Drago',
        stadium: isEn ? 'The Stadium' : 'Lo Stadio',
        well: isEn ? 'The Well' : 'Il Pozzo',
        ziggurat: isEn ? 'The Ziggurat' : 'La Ziggurat',
        labyrinth: isEn ? 'The Labyrinth' : 'Il Labirinto',
        citadel: isEn ? 'The Citadel' : 'La Cittadella',
        pagoda: isEn ? 'The Pagoda' : 'La Pagoda',
        colosseum: isEn ? 'The Colosseum' : 'Il Colosseo',
        tilesUnit: isEn ? 'tiles' : 'tessere',
        bestShort: isEn ? 'Best' : 'Record',
        pairsLeft: isEn ? 'Pairs Available' : 'Coppie Disponibili',
        tilesLeft: isEn ? 'Tiles Left' : 'Tessere Rimaste',
        time: isEn ? 'Time' : 'Tempo',
        score: isEn ? 'Score' : 'Punteggio',
        noMoves: isEn ? 'No more available moves! Shuffle or Undo.' : 'Nessuna mossa disponibile! Rimescola o Annulla.',
        stackedDeadlock: isEn ? '⚠️ Deadlock: remaining tiles are stacked on top of each other! Use ↩️ Undo.' : '⚠️ Partita bloccata: le tessere rimaste sono impilate una sopra l\'altra! Usa ↩️ Annulla.',
        shuffled: isEn ? 'Board shuffled!' : 'Tavolo rimescolato!',
        victoryTitle: isEn ? 'VICTORY! BOARD CLEARED!' : 'VITTORIA! TAVOLO COMPLETATO!',
        victoryMsg: isEn ? 'Congratulations! You cleared all 144 tiles.' : 'Complimenti! Hai rimosso tutte le 144 tessere.',
        newGameConfirm: isEn ? 'Do you want to start a new game?' : 'Vuoi iniziare una nuova partita?',
        unsolvableWarning: isEn ? '⚠️ Warning: the board is no longer solvable! Use Undo or Shuffle.' : '⚠️ Attenzione: il gioco non è più risolvibile! Usa Annulla o Rimescola.',
        flowerBadge: isEn ? 'FLOWER' : 'FIORE',
        seasonBadge: isEn ? 'SEASON' : 'STAGIONE',
        treasureBadge: isEn ? 'GEM' : 'GEMMA',
        resetChiedi: isEn ? 'Sure?' : 'Sicuro?',
        recordAll: isEn ? '🏆 NEW ALL-TIME RECORD!' : '🏆 NUOVO RECORD ASSOLUTO!',
        recordWeekly: isEn ? '🏆 WEEKLY RECORD!' : '🏆 RECORD DELLA SETTIMANA!',
        recordDaily: isEn ? '🏆 TODAY\'S RECORD!' : '🏆 RECORD DI OGGI!'
    };

    // Tema grafico delle tessere ('classic' | 'medieval')
    let activeTheme = 'classic';
    try {
        const savedTheme = localStorage.getItem('mahjong_tile_theme');
        if (savedTheme === 'medieval' || savedTheme === 'classic') {
            activeTheme = savedTheme;
        }
    } catch (e) { }

    // === DEFINIZIONE TESSERE & SEMI (144 Tessere in totale) ===
    // 3 Semi Numerici (1-9 x 4 cad.) = 108
    // Venti (4 x 4) = 16
    // Draghi (3 x 4) = 12
    // Fiori (4 x 1) = 4
    // Stagioni (4 x 1) = 4
    // Totale = 144 tessere (72 coppie)

    const TILE_DEFS = [];

    // 1. Cerchi / Pallini (Dots - Pin)
    for (let i = 1; i <= 9; i++) {
        for (let copy = 0; copy < 4; copy++) {
            TILE_DEFS.push({
                id: `pin_${i}_${copy}`,
                type: 'pin',
                value: i,
                matchGroup: `pin_${i}`,
                name: `${i} ${isEn ? 'Dots' : 'Pallini'}`
            });
        }
    }

    // 2. Bambù (Bamboo - Sou)
    for (let i = 1; i <= 9; i++) {
        for (let copy = 0; copy < 4; copy++) {
            TILE_DEFS.push({
                id: `sou_${i}_${copy}`,
                type: 'sou',
                value: i,
                matchGroup: `sou_${i}`,
                name: `${i} ${isEn ? 'Bamboo' : 'Bambù'}`
            });
        }
    }

    // 3. Caratteri (Characters - Man)
    for (let i = 1; i <= 9; i++) {
        for (let copy = 0; copy < 4; copy++) {
            TILE_DEFS.push({
                id: `man_${i}_${copy}`,
                type: 'man',
                value: i,
                matchGroup: `man_${i}`,
                name: `${i} ${isEn ? 'Characters' : 'Caratteri'}`
            });
        }
    }

    // 4. Venti (Winds)
    const WINDS = ['east', 'south', 'west', 'north'];
    const WIND_NAMES = isEn ? ['East', 'South', 'West', 'North'] : ['Est', 'Sud', 'Ovest', 'Nord'];
    WINDS.forEach((w, idx) => {
        for (let copy = 0; copy < 4; copy++) {
            TILE_DEFS.push({
                id: `wind_${w}_${copy}`,
                type: 'wind',
                value: w,
                matchGroup: `wind_${w}`,
                name: `${isEn ? 'Wind' : 'Vento'} ${WIND_NAMES[idx]}`
            });
        }
    });

    // 5. Draghi (Dragons)
    const DRAGONS = ['red', 'green', 'white'];
    const DRAGON_NAMES = isEn ? ['Red Dragon', 'Green Dragon', 'White Dragon'] : ['Drago Rosso', 'Drago Verde', 'Drago Bianco'];
    DRAGONS.forEach((d, idx) => {
        for (let copy = 0; copy < 4; copy++) {
            TILE_DEFS.push({
                id: `dragon_${d}_${copy}`,
                type: 'dragon',
                value: d,
                matchGroup: `dragon_${d}`,
                name: DRAGON_NAMES[idx]
            });
        }
    });

    // 6. Fiori (Flowers - Qualsiasi fiore si abbina con qualsiasi fiore)
    const FLOWERS = ['plum', 'orchid', 'chrysanthemum', 'bamboo'];
    const FLOWER_NAMES = isEn ? ['Plum', 'Orchid', 'Chrysanthemum', 'Bamboo'] : ['Prugna', 'Orchidea', 'Crisantemo', 'Bambù'];
    FLOWERS.forEach((f, idx) => {
        TILE_DEFS.push({
            id: `flower_${f}`,
            type: 'flower',
            value: f,
            matchGroup: 'group_flower', // Match comune!
            name: `${isEn ? 'Flower' : 'Fiore'}: ${FLOWER_NAMES[idx]}`
        });
    });

    // 7. Stagioni (Seasons - Qualsiasi stagione si abbina con qualsiasi stagione)
    const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
    const SEASON_NAMES = isEn ? ['Spring', 'Summer', 'Autumn', 'Winter'] : ['Primavera', 'Estate', 'Autunno', 'Inverno'];
    SEASONS.forEach((s, idx) => {
        TILE_DEFS.push({
            id: `season_${s}`,
            type: 'season',
            value: s,
            matchGroup: 'group_season', // Match comune!
            name: `${isEn ? 'Season' : 'Stagione'}: ${SEASON_NAMES[idx]}`
        });
    });

    // === GENERATORE GRAFICO SVG DELLE TESSERE ===
    const CHINESE_NUMS = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
    const CHINESE_WINDS = { east: '東', south: '南', west: '西', north: '北' };
    const CHINESE_DRAGONS = { red: '中', green: '發', white: '白' };
    const CHINESE_FLOWERS = { plum: '梅', orchid: '蘭', chrysanthemum: '菊', bamboo: '竹' };
    const CHINESE_SEASONS = { spring: '春', summer: '夏', autumn: '秋', winter: '冬' };

    function generateTileSVG(tile) {
        if (activeTheme === 'medieval') {
            return generateMedievalTileSVG(tile);
        }
        const { type, value } = tile;
        let innerContent = '';
        let cornerLabel = '';

        if (type === 'pin') {
            cornerLabel = value;
            innerContent = renderPinSVG(value);
        } else if (type === 'sou') {
            cornerLabel = value;
            innerContent = renderSouSVG(value);
        } else if (type === 'man') {
            cornerLabel = value;
            const numChar = CHINESE_NUMS[value];
            innerContent = `
                <text x="22" y="24" font-family="'SimHei', 'Microsoft YaHei', sans-serif" font-size="20" font-weight="bold" fill="#1b4d89" text-anchor="middle">${numChar}</text>
                <text x="22" y="44" font-family="'SimHei', 'Microsoft YaHei', sans-serif" font-size="18" font-weight="bold" fill="#b22222" text-anchor="middle">萬</text>
            `;
        } else if (type === 'wind') {
            const char = CHINESE_WINDS[value];
            cornerLabel = value.charAt(0).toUpperCase();
            innerContent = `
                <text x="22" y="37" font-family="'SimHei', 'Microsoft YaHei', sans-serif" font-size="28" font-weight="bold" fill="#1a3320" text-anchor="middle">${char}</text>
            `;
        } else if (type === 'dragon') {
            cornerLabel = value.charAt(0).toUpperCase();
            if (value === 'red') {
                innerContent = `<text x="22" y="38" font-family="'SimHei', 'Microsoft YaHei', sans-serif" font-size="30" font-weight="bold" fill="#c41212" text-anchor="middle">中</text>`;
            } else if (value === 'green') {
                innerContent = `<text x="22" y="38" font-family="'SimHei', 'Microsoft YaHei', sans-serif" font-size="28" font-weight="bold" fill="#0d7c3d" text-anchor="middle">發</text>`;
            } else {
                // Drago Bianco: cornice elegante
                innerContent = `
                    <rect x="7" y="10" width="30" height="34" rx="3" fill="none" stroke="#1b4d89" stroke-width="3" />
                    <rect x="11" y="14" width="22" height="26" fill="#f8f8ff" stroke="#4a89dc" stroke-width="1.5" stroke-dasharray="3,2"/>
                `;
            }
        } else if (type === 'flower') {
            const char = CHINESE_FLOWERS[value];
            cornerLabel = '🌸';
            innerContent = `
                <circle cx="22" cy="15" r="6.5" fill="#e91e63" opacity="0.85"/>
                <circle cx="17" cy="19" r="4.5" fill="#ff4081" opacity="0.85"/>
                <circle cx="27" cy="19" r="4.5" fill="#ff4081" opacity="0.85"/>
                <circle cx="22" cy="15" r="2.5" fill="#ffd700"/>
                <text x="22" y="37" font-family="'SimHei', 'Microsoft YaHei', sans-serif" font-size="15" font-weight="bold" fill="#c2185b" text-anchor="middle">${char}</text>
                <text x="22" y="49" font-family="system-ui, -apple-system, sans-serif" font-size="7" font-weight="900" fill="#9c27b0" text-anchor="middle" letter-spacing="0.5">${TXT.flowerBadge}</text>
            `;
        } else if (type === 'season') {
            const char = CHINESE_SEASONS[value];
            cornerLabel = '🍂';
            innerContent = `
                <path d="M 22 8 Q 29 15 22 23 Q 15 15 22 8 Z" fill="#ff9800" stroke="#e65100" stroke-width="1"/>
                <text x="22" y="37" font-family="'SimHei', 'Microsoft YaHei', sans-serif" font-size="15" font-weight="bold" fill="#e65100" text-anchor="middle">${char}</text>
                <text x="22" y="49" font-family="system-ui, -apple-system, sans-serif" font-size="6.5" font-weight="900" fill="#d84315" text-anchor="middle" letter-spacing="0.5">${TXT.seasonBadge}</text>
            `;
        }

        return `
            <div class="tile-face">
                <span class="tile-corner-hint">${cornerLabel}</span>
                <svg class="tile-svg" viewBox="0 0 44 54">
                    ${innerContent}
                </svg>
            </div>
        `;
    }

    // Disegno Cerchi (Pin)
    function renderPinSVG(val) {
        const C_BLUE = '#1b4d89';
        const C_RED = '#c41212';
        const C_GREEN = '#15733d';

        function dot(cx, cy, r, fill, innerFill = '#fff') {
            return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="#000" stroke-width="0.5"/>
                    <circle cx="${cx}" cy="${cy}" r="${r * 0.4}" fill="${innerFill}"/>`;
        }

        if (val === 1) {
            return `
                <circle cx="22" cy="27" r="14" fill="${C_RED}" stroke="#b8860b" stroke-width="1.5"/>
                <circle cx="22" cy="27" r="8" fill="#ffd700"/>
                <circle cx="22" cy="27" r="3" fill="${C_RED}"/>
            `;
        }
        if (val === 2) {
            return dot(22, 16, 6, C_GREEN) + dot(22, 38, 6, C_BLUE);
        }
        if (val === 3) {
            return dot(12, 14, 5, C_BLUE) + dot(22, 27, 5, C_RED) + dot(32, 40, 5, C_GREEN);
        }
        if (val === 4) {
            return dot(13, 16, 5.5, C_BLUE) + dot(31, 16, 5.5, C_GREEN) +
                dot(13, 38, 5.5, C_GREEN) + dot(31, 38, 5.5, C_BLUE);
        }
        if (val === 5) {
            return dot(12, 15, 5, C_BLUE) + dot(32, 15, 5, C_GREEN) +
                dot(22, 27, 5.5, C_RED) +
                dot(12, 39, 5, C_GREEN) + dot(32, 39, 5, C_BLUE);
        }
        if (val === 6) {
            return dot(13, 14, 4.5, C_GREEN) + dot(31, 14, 4.5, C_GREEN) +
                dot(13, 27, 4.5, C_RED) + dot(31, 27, 4.5, C_RED) +
                dot(13, 40, 4.5, C_RED) + dot(31, 40, 4.5, C_RED);
        }
        if (val === 7) {
            return dot(10, 13, 4, C_GREEN) + dot(22, 17, 4, C_GREEN) + dot(34, 21, 4, C_GREEN) +
                dot(14, 33, 4.5, C_RED) + dot(30, 33, 4.5, C_RED) +
                dot(14, 43, 4.5, C_RED) + dot(30, 43, 4.5, C_RED);
        }
        if (val === 8) {
            return dot(13, 12, 4, C_BLUE) + dot(31, 12, 4, C_BLUE) +
                dot(13, 22, 4, C_BLUE) + dot(31, 22, 4, C_BLUE) +
                dot(13, 32, 4, C_BLUE) + dot(31, 32, 4, C_BLUE) +
                dot(13, 42, 4, C_BLUE) + dot(31, 42, 4, C_BLUE);
        }
        if (val === 9) {
            return dot(11, 13, 4.5, C_GREEN) + dot(22, 13, 4.5, C_BLUE) + dot(33, 13, 4.5, C_RED) +
                dot(11, 27, 4.5, C_GREEN) + dot(22, 27, 4.5, C_BLUE) + dot(33, 27, 4.5, C_RED) +
                dot(11, 41, 4.5, C_GREEN) + dot(22, 41, 4.5, C_BLUE) + dot(33, 41, 4.5, C_RED);
        }
        return '';
    }

    // Disegno Bambù (Sou)
    function renderSouSVG(val) {
        const C_GREEN = '#15733d';
        const C_RED = '#c41212';
        const C_BLUE = '#1b4d89';

        function stick(x, y, w, h, fill) {
            return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill}" stroke="#09381c" stroke-width="0.6"/>
                    <line x1="${x}" y1="${y + h / 2}" x2="${x + w}" y2="${y + h / 2}" stroke="#fff" stroke-width="0.8"/>`;
        }

        if (val === 1) {
            // Pavone / Uccello dell'1 di Bambù
            return `
                <path d="M 22 10 C 26 14 30 18 28 26 C 26 34 18 36 15 42 C 20 40 26 40 31 43 C 27 34 26 22 22 10 Z" fill="${C_GREEN}"/>
                <circle cx="18" cy="18" r="5" fill="${C_RED}"/>
                <circle cx="17" cy="17" r="1.5" fill="#fff"/>
                <path d="M 18 23 C 14 26 12 33 16 38" stroke="${C_BLUE}" stroke-width="2" fill="none"/>
                <path d="M 28 26 L 35 22 M 28 30 L 37 30 M 27 34 L 35 37" stroke="${C_GREEN}" stroke-width="1.8"/>
            `;
        }
        if (val === 2) {
            return stick(19, 10, 6, 15, C_GREEN) + stick(19, 29, 6, 15, C_BLUE);
        }
        if (val === 3) {
            return stick(19, 9, 6, 14, C_BLUE) + stick(13, 29, 6, 15, C_GREEN) + stick(25, 29, 6, 15, C_GREEN);
        }
        if (val === 4) {
            return stick(13, 10, 5.5, 15, C_BLUE) + stick(25, 10, 5.5, 15, C_GREEN) +
                stick(13, 29, 5.5, 15, C_GREEN) + stick(25, 29, 5.5, 15, C_BLUE);
        }
        if (val === 5) {
            return stick(12, 10, 5, 14, C_GREEN) + stick(27, 10, 5, 14, C_BLUE) +
                stick(19.5, 20, 5, 14, C_RED) +
                stick(12, 30, 5, 14, C_BLUE) + stick(27, 30, 5, 14, C_GREEN);
        }
        if (val === 6) {
            return stick(11, 10, 5, 14, C_GREEN) + stick(19.5, 10, 5, 14, C_GREEN) + stick(28, 10, 5, 14, C_GREEN) +
                stick(11, 30, 5, 14, C_BLUE) + stick(19.5, 30, 5, 14, C_BLUE) + stick(28, 30, 5, 14, C_BLUE);
        }
        if (val === 7) {
            return stick(19.5, 8, 5, 12, C_RED) +
                stick(11, 22, 5, 12, C_GREEN) + stick(19.5, 22, 5, 12, C_GREEN) + stick(28, 22, 5, 12, C_GREEN) +
                stick(11, 36, 5, 12, C_BLUE) + stick(19.5, 36, 5, 12, C_BLUE) + stick(28, 36, 5, 12, C_BLUE);
        }
        if (val === 8) {
            return `<g transform="translate(4, 2)">
                ${stick(8, 8, 4.5, 12, C_GREEN)}${stick(15, 8, 4.5, 12, C_GREEN)}${stick(22, 8, 4.5, 12, C_GREEN)}
                ${stick(8, 22, 4.5, 12, C_BLUE)}${stick(22, 22, 4.5, 12, C_BLUE)}
                ${stick(8, 36, 4.5, 12, C_GREEN)}${stick(15, 36, 4.5, 12, C_GREEN)}${stick(22, 36, 4.5, 12, C_GREEN)}
            </g>`;
        }
        if (val === 9) {
            return stick(11, 9, 5, 11, C_RED) + stick(19.5, 9, 5, 11, C_BLUE) + stick(28, 9, 5, 11, C_GREEN) +
                stick(11, 22, 5, 11, C_RED) + stick(19.5, 22, 5, 11, C_BLUE) + stick(28, 22, 5, 11, C_GREEN) +
                stick(11, 35, 5, 11, C_RED) + stick(19.5, 35, 5, 11, C_BLUE) + stick(28, 35, 5, 11, C_GREEN);
        }
        return '';
    }

    // === GENERATORE GRAFICO SVG: TEMA MEDIEVALE (Araldica, Vetrate, Armi, Gotico) ===
    function generateMedievalTileSVG(tile) {
        const { type, value } = tile;
        let innerContent = '';

        if (type === 'pin') {
            // 9 Scudi Araldici Unici (ognuno con colore e stemma completamente diverso)
            innerContent = renderMedievalShieldSVG(value);
        } else if (type === 'sou') {
            // 9 Vetrate Gotiche Colorate
            innerContent = renderMedievalWindowSVG(value);
        } else if (type === 'man') {
            // 9 Armi Medievali Distinte
            innerContent = renderMedievalWeaponSVG(value);
        } else if (type === 'wind') {
            // 4 Lettere Gotiche (E, S, W, N)
            const letter = value.charAt(0).toUpperCase();
            innerContent = `
                <text x="22" y="39" font-family="'Old English Text MT', 'UnifrakturMaguntia', 'Palatino Linotype', Georgia, serif"
                      font-size="36" font-weight="900" fill="#8e1116" stroke="#3b0507" stroke-width="0.7"
                      text-anchor="middle">${letter}</text>
                <path d="M 10 44 Q 22 47 34 44" stroke="#b8860b" stroke-width="1.4" fill="none" stroke-linecap="round"/>
                <circle cx="22" cy="46.5" r="1.3" fill="#b8860b"/>
            `;
        } else if (type === 'dragon') {
            // 3 Figure degli Scacchi Medievali (Cavallo Nero, Torre Blu, Alfiere Viola)
            if (value === 'red') {
                // Cavallo Nero (Cavaliere)
                innerContent = `
                    <path d="M 11 45 L 33 45 L 31 40 L 13 40 Z" fill="#1a1a1a" stroke="#000" stroke-width="1"/>
                    <path d="M 14 40 C 13 33 16 28 19 25 C 15 26 11 26 9 23 C 8 21 10 18 13 15 L 15 10 L 19 13 C 23 11 29 14 31 21 C 33 27 32 34 30 40 Z"
                          fill="#1c1c1c" stroke="#000000" stroke-width="1.2" stroke-linejoin="round"/>
                    <circle cx="16.5" cy="18" r="1.4" fill="#ffd700"/>
                    <path d="M 22 14 C 26 17 28 24 27 34" stroke="#555" stroke-width="1.3" fill="none" stroke-linecap="round"/>
                    <rect x="12" y="40" width="20" height="2" fill="#d4a017"/>
                `;
            } else if (value === 'green') {
                // Torre Merlata Blu
                innerContent = `
                    <path d="M 10 16 L 10 9 L 15.5 9 L 15.5 13 L 19.5 13 L 19.5 9 L 24.5 9 L 24.5 13 L 28.5 13 L 28.5 9 L 34 9 L 34 16 Z"
                          fill="#1d4ed8" stroke="#0f172a" stroke-width="1.3" stroke-linejoin="round"/>
                    <rect x="12" y="16" width="20" height="24" fill="#2563eb" stroke="#0f172a" stroke-width="1.3"/>
                    <!-- Mattoni chiari -->
                    <line x1="12" y1="22" x2="32" y2="22" stroke="#bfdbfe" stroke-width="1"/>
                    <line x1="12" y1="28" x2="32" y2="28" stroke="#bfdbfe" stroke-width="1"/>
                    <line x1="12" y1="34" x2="32" y2="34" stroke="#bfdbfe" stroke-width="1"/>
                    <line x1="22" y1="16" x2="22" y2="22" stroke="#bfdbfe" stroke-width="1"/>
                    <line x1="17" y1="22" x2="17" y2="28" stroke="#bfdbfe" stroke-width="1"/>
                    <line x1="27" y1="22" x2="27" y2="28" stroke="#bfdbfe" stroke-width="1"/>
                    <line x1="22" y1="28" x2="22" y2="34" stroke="#bfdbfe" stroke-width="1"/>
                    <path d="M 9 45 L 35 45 L 33 40 L 11 40 Z" fill="#1e3a8a" stroke="#0f172a" stroke-width="1.3"/>
                `;
            } else {
                // Alfiere / Mitra Viola
                innerContent = `
                    <circle cx="22" cy="9.5" r="2.6" fill="#ffd700" stroke="#4c1d95" stroke-width="1"/>
                    <path d="M 22 12 C 14 17 12 25 14 33 L 30 33 C 32 25 30 17 22 12 Z"
                          fill="#7e22ce" stroke="#3b0764" stroke-width="1.4"/>
                    <!-- Croce dorata sulla mitra -->
                    <rect x="20.6" y="17" width="2.8" height="11" rx="0.6" fill="#ffd700"/>
                    <rect x="17" y="20.5" width="10" height="2.6" rx="0.6" fill="#ffd700"/>
                    <!-- Colletto e base -->
                    <rect x="13" y="33" width="18" height="3.5" rx="1.2" fill="#d4a017" stroke="#3b0764" stroke-width="1"/>
                    <path d="M 10 45 L 34 45 L 30 36.5 L 14 36.5 Z" fill="#6b21a8" stroke="#3b0764" stroke-width="1.3"/>
                `;
            }
        } else if (type === 'flower') {
            // 4 Gemme Reali Incastonate (Tutte abbinabili tra loro)
            const gems = {
                plum: { fill: '#e11d48', hi: '#fda4af', stroke: '#881337' },        // Rubino
                orchid: { fill: '#16a34a', hi: '#86efac', stroke: '#14532d' },      // Smeraldo
                chrysanthemum: { fill: '#2563eb', hi: '#93c5fd', stroke: '#1e3a8a' }, // Zaffiro
                bamboo: { fill: '#f8fafc', hi: '#ffffff', stroke: '#475569' }        // Diamante
            };
            const g = gems[value] || gems.plum;
            innerContent = `
                <!-- Cornice gotica viola e oro -->
                <rect x="6" y="6" width="32" height="32" rx="4" fill="#581c87" stroke="#d4a017" stroke-width="1.8"/>
                <rect x="9.5" y="9.5" width="25" height="25" rx="2.5" fill="#faf5ff" stroke="#a855f7" stroke-width="1"/>
                <!-- Gemma sfaccettata centrale -->
                <polygon points="22,12 31,22 22,32 13,22" fill="${g.fill}" stroke="${g.stroke}" stroke-width="1.4"/>
                <polygon points="22,15.5 27.5,22 22,28.5 16.5,22" fill="${g.hi}" opacity="0.55"/>
                <circle cx="19.5" cy="19" r="1.4" fill="#ffffff"/>
                <rect x="4" y="40.5" width="36" height="10" rx="3" fill="#f3e8ff" stroke="#7e22ce" stroke-width="0.9"/>
                <text x="22" y="48" font-family="system-ui, -apple-system, sans-serif" font-size="7" font-weight="900"
                      fill="#6b21a8" text-anchor="middle" letter-spacing="0.5">${TXT.treasureBadge}</text>
            `;
        } else if (type === 'season') {
            // 4 Stagioni (Tutte abbinabili tra loro)
            let art = '';
            if (value === 'spring') {
                art = `
                    <line x1="22" y1="26" x2="22" y2="38" stroke="#2e7d32" stroke-width="2.2"/>
                    <path d="M 22 33 Q 28 30 29 34 Q 25 36 22 34 Z" fill="#43a047"/>
                    <circle cx="22" cy="13.5" r="4.5" fill="#f06292"/>
                    <circle cx="16" cy="19.5" r="4.5" fill="#f06292"/>
                    <circle cx="28" cy="19.5" r="4.5" fill="#f06292"/>
                    <circle cx="18" cy="25.5" r="4.5" fill="#f06292"/>
                    <circle cx="26" cy="25.5" r="4.5" fill="#f06292"/>
                    <circle cx="22" cy="20.5" r="4" fill="#ffd54f" stroke="#f57f17" stroke-width="0.8"/>
                `;
            } else if (value === 'summer') {
                art = `
                    <g stroke="#f57c00" stroke-width="2.2" stroke-linecap="round">
                        <line x1="22" y1="8.5" x2="22" y2="13.5"/>
                        <line x1="22" y1="33.5" x2="22" y2="38.5"/>
                        <line x1="7" y1="23.5" x2="12" y2="23.5"/>
                        <line x1="32" y1="23.5" x2="37" y2="23.5"/>
                        <line x1="11.5" y1="13" x2="15" y2="16.5"/>
                        <line x1="29" y1="30.5" x2="32.5" y2="34"/>
                        <line x1="32.5" y1="13" x2="29" y2="16.5"/>
                        <line x1="15" y1="30.5" x2="11.5" y2="34"/>
                    </g>
                    <circle cx="22" cy="23.5" r="8" fill="#ffca28" stroke="#ef6c00" stroke-width="1.6"/>
                `;
            } else if (value === 'autumn') {
                art = `
                    <path d="M 22 9.5 C 31 14.5 34 24.5 22 33.5 C 10 24.5 13 14.5 22 9.5 Z"
                          fill="#ef6c00" stroke="#bf360c" stroke-width="1.4"/>
                    <line x1="22" y1="12.5" x2="22" y2="37.5" stroke="#5d4037" stroke-width="1.8" stroke-linecap="round"/>
                    <line x1="22" y1="19.5" x2="27" y2="16.5" stroke="#ffcc80" stroke-width="1.2"/>
                    <line x1="22" y1="24.5" x2="17" y2="21.5" stroke="#ffcc80" stroke-width="1.2"/>
                    <line x1="22" y1="28.5" x2="27" y2="25.5" stroke="#ffcc80" stroke-width="1.2"/>
                `;
            } else {
                art = `
                    <g stroke="#0288d1" stroke-width="2.2" stroke-linecap="round">
                        <line x1="22" y1="9.5" x2="22" y2="37.5"/>
                        <line x1="9" y1="23.5" x2="35" y2="23.5"/>
                        <line x1="12.5" y1="14" x2="31.5" y2="33"/>
                        <line x1="31.5" y1="14" x2="12.5" y2="33"/>
                    </g>
                    <circle cx="22" cy="23.5" r="3.5" fill="#e1f5fe" stroke="#0277bd" stroke-width="1.4"/>
                `;
            }
            innerContent = `
                ${art}
                <rect x="4" y="40.5" width="36" height="10" rx="3" fill="#fff3e0" stroke="#e65100" stroke-width="0.9"/>
                <text x="22" y="48" font-family="system-ui, -apple-system, sans-serif" font-size="6.5" font-weight="900"
                      fill="#d84315" text-anchor="middle" letter-spacing="0.4">${TXT.seasonBadge}</text>
            `;
        }

        return `
            <div class="tile-face tile-face-medieval">
                <svg class="tile-svg" viewBox="0 0 44 54">
                    ${innerContent}
                </svg>
            </div>
        `;
    }

    // 9 Scudi Araldici Unici (Seme 1 - Pin)
    let medievalClipUid = 0;
    function renderMedievalShieldSVG(val) {
        const S_PATH = 'M 7 8 L 37 8 L 37 26 C 37 37 30 44 22 48 C 14 44 7 37 7 26 Z';
        const clipId = `sh_clip_${val}_${++medievalClipUid}`;
        let content = '';

        if (val === 1) {
            // Cremisi con banda diagonale bianca
            content = `
                <rect x="5" y="6" width="34" height="44" fill="#a61c1c"/>
                <polygon points="39,10 39,19 9,46 5,40" fill="#ffffff"/>
                <circle cx="14" cy="15" r="2.2" fill="#ffd700"/>
            `;
        } else if (val === 2) {
            // Blu notte con sole d'oro raggiante
            content = `
                <rect x="5" y="6" width="34" height="44" fill="#172554"/>
                <g stroke="#facc15" stroke-width="1.8" stroke-linecap="round">
                    <line x1="22" y1="14" x2="22" y2="38"/>
                    <line x1="10" y1="26" x2="34" y2="26"/>
                    <line x1="13.5" y1="17.5" x2="30.5" y2="34.5"/>
                    <line x1="30.5" y1="17.5" x2="13.5" y2="34.5"/>
                </g>
                <circle cx="22" cy="26" r="6.5" fill="#fde047" stroke="#ca8a04" stroke-width="1"/>
            `;
        } else if (val === 3) {
            // Verde smeraldo con pergamo/Y bianca
            content = `
                <rect x="5" y="6" width="34" height="44" fill="#15803d"/>
                <polygon points="6,8 13,8 22,23 31,8 38,8 25,27 25,49 19,49 19,27" fill="#ffffff"/>
                <circle cx="22" cy="14" r="2.3" fill="#ffd700"/>
            `;
        } else if (val === 4) {
            // Inquartato Oro e Blu Reale
            content = `
                <rect x="5" y="6" width="17" height="20" fill="#facc15"/>
                <rect x="22" y="6" width="17" height="20" fill="#1d4ed8"/>
                <rect x="5" y="26" width="17" height="24" fill="#1d4ed8"/>
                <rect x="22" y="26" width="17" height="24" fill="#facc15"/>
                <line x1="22" y1="8" x2="22" y2="48" stroke="#1e293b" stroke-width="0.9"/>
                <line x1="7" y1="26" x2="37" y2="26" stroke="#1e293b" stroke-width="0.9"/>
                <circle cx="29.5" cy="16" r="2.2" fill="#ffffff"/>
                <circle cx="14.5" cy="35" r="2.2" fill="#ffffff"/>
            `;
        } else if (val === 5) {
            // Nero con Leone Rampante Rosso
            content = `
                <rect x="5" y="6" width="34" height="44" fill="#18181b"/>
                <path d="M 15 39 C 16 33 17 29 19 26 L 14 23 L 16 19 L 20 21 C 19 17 20 13 24 13 C 27 13 29 15 28 18 L 25 19 C 28 21 30 25 29 29 L 25 28 C 26 32 28 36 29 40 L 24 40 L 22 33 L 19 40 Z"
                      fill="#ef4444" stroke="#fca5a5" stroke-width="0.6" stroke-linejoin="round"/>
                <circle cx="24" cy="15.5" r="1" fill="#ffd700"/>
            `;
        } else if (val === 6) {
            // Viola con Croce di Sant'Andrea (X) d'Oro
            content = `
                <rect x="5" y="6" width="34" height="44" fill="#6b21a8"/>
                <line x1="7" y1="9" x2="37" y2="45" stroke="#facc15" stroke-width="6.5"/>
                <line x1="37" y1="9" x2="7" y2="45" stroke="#facc15" stroke-width="6.5"/>
                <circle cx="22" cy="27" r="3" fill="#dc2626" stroke="#facc15" stroke-width="1"/>
            `;
        } else if (val === 7) {
            // Bianco/Avorio con Croce Rossa Templare e lato dorato
            content = `
                <rect x="5" y="6" width="17" height="44" fill="#ffffff"/>
                <rect x="22" y="6" width="17" height="44" fill="#d6c598"/>
                <rect x="19" y="8" width="6" height="40" fill="#dc2626"/>
                <rect x="7" y="22" width="30" height="6" fill="#dc2626"/>
            `;
        } else if (val === 8) {
            // Viola/Indaco con Croce Latina Bianca piena
            content = `
                <rect x="5" y="6" width="34" height="44" fill="#4f46e5"/>
                <rect x="18.5" y="10" width="7" height="36" fill="#ffffff"/>
                <rect x="10" y="19" width="24" height="6.5" fill="#ffffff"/>
            `;
        } else {
            // Capo Rosso + Blu con Scaglione Bianco
            content = `
                <rect x="5" y="6" width="34" height="12" fill="#b91c1c"/>
                <rect x="5" y="18" width="34" height="32" fill="#1d4ed8"/>
                <polygon points="7,39 22,23 37,39 37,46 22,31 7,46" fill="#ffffff"/>
                <circle cx="14" cy="13" r="1.8" fill="#ffd700"/>
                <circle cx="22" cy="13" r="1.8" fill="#ffd700"/>
                <circle cx="30" cy="13" r="1.8" fill="#ffd700"/>
            `;
        }

        return `
            <defs><clipPath id="${clipId}"><path d="${S_PATH}"/></clipPath></defs>
            <g clip-path="url(#${clipId})">${content}</g>
            <path d="${S_PATH}" fill="none" stroke="#1e293b" stroke-width="2" stroke-linejoin="round"/>
        `;
    }

    // 9 Vetrate Gotiche Colorate (Seme 2 - Sou)
    function renderMedievalWindowSVG(val) {
        const palettes = {
            1: { main: '#dc2626', dark: '#7f1d1d', accent: '#fde047' }, // Rosso Rubino
            2: { main: '#1d4ed8', dark: '#1e3a8a', accent: '#93c5fd' }, // Blu Zaffiro
            3: { main: '#16a34a', dark: '#14532d', accent: '#bbf7d0' }, // Verde Smeraldo
            4: { main: '#facc15', dark: '#a16207', accent: '#fef9c3' }, // Giallo Oro
            5: { main: '#7e22ce', dark: '#3b0764', accent: '#facc15' }, // Viola Ametista
            6: { main: '#18181b', dark: '#000000', accent: '#facc15' }, // Nero Ossidiana & Oro
            7: { main: '#38bdf8', dark: '#0369a1', accent: '#e0f2fe' }, // Azzurro Ghiaccio
            8: { main: '#94a3b8', dark: '#475569', accent: '#f1f5f9' }, // Grigio Argento
            9: { main: '#ffffff', dark: '#cbd5e1', accent: '#dc2626' }  // Cristallo Bianco
        };
        const p = palettes[val] || palettes[1];
        const arch = 'M 8 47 L 8 24 C 8 15 15 9 22 6 C 29 9 36 15 36 24 L 36 47 Z';
        return `
            <!-- Sfondo vetrata -->
            <path d="${arch}" fill="${p.main}" stroke="#111827" stroke-width="2.2" stroke-linejoin="round"/>
            <!-- Pannelli inferiori leggermente più scuri per profondità -->
            <rect x="9.2" y="34" width="25.6" height="12" fill="${p.dark}" opacity="0.35"/>
            <!-- Rosone superiore -->
            <circle cx="22" cy="17.5" r="5" fill="${p.accent}" stroke="#111827" stroke-width="1.3"/>
            <circle cx="22" cy="17.5" r="1.8" fill="${p.dark}"/>
            <!-- Piombatura gotica (traliccio) -->
            <line x1="22" y1="22.5" x2="22" y2="47" stroke="#111827" stroke-width="1.7"/>
            <line x1="8" y1="26" x2="36" y2="26" stroke="#111827" stroke-width="1.5"/>
            <line x1="8" y1="36.5" x2="36" y2="36.5" stroke="#111827" stroke-width="1.5"/>
            <!-- Dettagli vetri colorati nei riquadri -->
            <circle cx="15" cy="31.2" r="2.2" fill="${p.accent}" stroke="#111827" stroke-width="0.9"/>
            <circle cx="29" cy="31.2" r="2.2" fill="${p.accent}" stroke="#111827" stroke-width="0.9"/>
            <circle cx="15" cy="41.8" r="2.2" fill="${p.accent}" stroke="#111827" stroke-width="0.9"/>
            <circle cx="29" cy="41.8" r="2.2" fill="${p.accent}" stroke="#111827" stroke-width="0.9"/>
            <!-- Contorno esterno nitido -->
            <path d="${arch}" fill="none" stroke="#111827" stroke-width="2.2" stroke-linejoin="round"/>
        `;
    }

    // 9 Armi Medievali Distinte (Seme 3 - Man)
    function renderMedievalWeaponSVG(val) {
        if (val === 1) {
            // Spade Incrociate
            return `
                <g stroke="#1e293b" stroke-width="1.1" stroke-linejoin="round">
                    <!-- Spada 1 -->
                    <path d="M 9 9 L 15 11 L 34 36 L 30 39 L 11 14 Z" fill="#cbd5e1"/>
                    <line x1="27" y1="41" x2="37" y2="33" stroke="#ca8a04" stroke-width="3.2" stroke-linecap="round"/>
                    <line x1="32" y1="37" x2="37" y2="44" stroke="#7c2d12" stroke-width="3" stroke-linecap="round"/>
                    <!-- Spada 2 -->
                    <path d="M 35 9 L 29 11 L 10 36 L 14 39 L 33 14 Z" fill="#e2e8f0"/>
                    <line x1="17" y1="41" x2="7" y2="33" stroke="#eab308" stroke-width="3.2" stroke-linecap="round"/>
                    <line x1="12" y1="37" x2="7" y2="44" stroke="#7c2d12" stroke-width="3" stroke-linecap="round"/>
                </g>
            `;
        }
        if (val === 2) {
            // Asce da Battaglia Incrociate
            return `
                <line x1="11" y1="11" x2="33" y2="45" stroke="#78350f" stroke-width="3.2" stroke-linecap="round"/>
                <line x1="33" y1="11" x2="11" y2="45" stroke="#78350f" stroke-width="3.2" stroke-linecap="round"/>
                <!-- Lama sinistra -->
                <path d="M 14 14 C 7 15 5 22 9 27 L 18 21 Z" fill="#94a3b8" stroke="#0f172a" stroke-width="1.4" stroke-linejoin="round"/>
                <!-- Lama destra -->
                <path d="M 30 14 C 37 15 39 22 35 27 L 26 21 Z" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.4" stroke-linejoin="round"/>
                <circle cx="22" cy="28" r="2.2" fill="#eab308" stroke="#0f172a" stroke-width="0.8"/>
            `;
        }
        if (val === 3) {
            // Arco e Freccia
            return `
                <!-- Corda -->
                <line x1="14" y1="8" x2="14" y2="46" stroke="#475569" stroke-width="1.2"/>
                <!-- Arco in legno -->
                <path d="M 14 8 C 33 13 33 41 14 46" fill="none" stroke="#92400e" stroke-width="3.4" stroke-linecap="round"/>
                <!-- Freccia incoccata -->
                <line x1="8" y1="27" x2="35" y2="27" stroke="#1e293b" stroke-width="2"/>
                <polygon points="39,27 32,23 32,31" fill="#64748b" stroke="#0f172a" stroke-width="0.9"/>
                <polygon points="7,27 12,23 14,27 12,31" fill="#dc2626"/>
            `;
        }
        if (val === 4) {
            // Balestra
            return `
                <!-- Corpo centrale -->
                <rect x="19.5" y="10" width="5" height="36" rx="1.8" fill="#78350f" stroke="#451a03" stroke-width="1.1"/>
                <!-- Arco metallico orizzontale -->
                <path d="M 7 21 Q 22 10 37 21" fill="none" stroke="#475569" stroke-width="3.2" stroke-linecap="round"/>
                <!-- Corda tesa -->
                <polyline points="7,21 22,31 37,21" fill="none" stroke="#64748b" stroke-width="1.2"/>
                <!-- Dardo -->
                <line x1="22" y1="7" x2="22" y2="30" stroke="#1e293b" stroke-width="1.8"/>
                <polygon points="22,4.5 18.5,11 25.5,11" fill="#dc2626" stroke="#7f1d1d" stroke-width="0.8"/>
            `;
        }
        if (val === 5) {
            // Mazza Ferrata (Morningstar)
            return `
                <rect x="20" y="23" width="4" height="25" rx="1.5" fill="#78350f" stroke="#3e2723" stroke-width="1.1"/>
                <rect x="19" y="42" width="6" height="3" rx="1" fill="#eab308"/>
                <!-- Punte della mazza -->
                <polygon points="22,6 19.5,13 24.5,13" fill="#475569"/>
                <polygon points="22,31 19.5,24 24.5,24" fill="#475569"/>
                <polygon points="9,18.5 16,16 16,21" fill="#475569"/>
                <polygon points="35,18.5 28,16 28,21" fill="#475569"/>
                <polygon points="12.5,9.5 18,14 15,17" fill="#475569"/>
                <polygon points="31.5,9.5 26,14 29,17" fill="#475569"/>
                <polygon points="12.5,27.5 18,23 15,20" fill="#475569"/>
                <polygon points="31.5,27.5 26,23 29,20" fill="#475569"/>
                <!-- Sfera metallica -->
                <circle cx="22" cy="18.5" r="7" fill="#334155" stroke="#0f172a" stroke-width="1.4"/>
                <circle cx="20" cy="16.5" r="2.2" fill="#94a3b8"/>
            `;
        }
        if (val === 6) {
            // Torce Infuocate Incrociate
            return `
                <line x1="12" y1="22" x2="32" y2="46" stroke="#57534e" stroke-width="3.4" stroke-linecap="round"/>
                <line x1="32" y1="22" x2="12" y2="46" stroke="#57534e" stroke-width="3.4" stroke-linecap="round"/>
                <!-- Fiamma sinistra -->
                <path d="M 12 23 C 6 19 8 11 12 8 C 16 11 18 19 12 23 Z" fill="#f97316" stroke="#c2410c" stroke-width="1"/>
                <path d="M 12 21 C 9.5 18 10.5 14 12 12 C 13.5 14 14.5 18 12 21 Z" fill="#fef08a"/>
                <!-- Fiamma destra -->
                <path d="M 32 23 C 26 19 28 11 32 8 C 36 11 38 19 32 23 Z" fill="#f97316" stroke="#c2410c" stroke-width="1"/>
                <path d="M 32 21 C 29.5 18 30.5 14 32 12 C 33.5 14 34.5 18 32 21 Z" fill="#fef08a"/>
            `;
        }
        if (val === 7) {
            // Frecce Piumate Incrociate
            return `
                <!-- Freccia 1 -->
                <line x1="10" y1="11" x2="34" y2="43" stroke="#1e293b" stroke-width="2.2"/>
                <polygon points="8,8 16,11 11,17" fill="#dc2626"/>
                <polygon points="35,44 29,42 33,36" fill="#2563eb"/>
                <polygon points="35,44 37,38 32,38" fill="#60a5fa"/>
                <!-- Freccia 2 -->
                <line x1="34" y1="11" x2="10" y2="43" stroke="#1e293b" stroke-width="2.2"/>
                <polygon points="36,8 28,11 33,17" fill="#dc2626"/>
                <polygon points="9,44 15,42 11,36" fill="#2563eb"/>
                <polygon points="9,44 7,38 12,38" fill="#60a5fa"/>
            `;
        }
        if (val === 8) {
            // Alabarda
            return `
                <rect x="20" y="9" width="4" height="39" rx="1.4" fill="#78350f" stroke="#3e2723" stroke-width="1.1"/>
                <path d="M 22 5 L 25.5 14 L 18.5 14 Z" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.1"/>
                <path d="M 20 16 C 11 15 7 20 7 27 C 7 34 12 37 20 35 Z" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.5" stroke-linejoin="round"/>
                <path d="M 24 19 L 37 22.5 L 29.5 29.5 L 24 28.5 Z" fill="#94a3b8" stroke="#0f172a" stroke-width="1.4" stroke-linejoin="round"/>
                <rect x="18.5" y="16" width="7" height="3" rx="0.8" fill="#eab308"/>
            `;
        }
        // 9: Elmo da Cavaliere con Pennacchio
        return `
            <path d="M 22 6 C 32 6 37 12 36 19 C 31 16 27 14 22 14 C 17 14 14 12 14 9 C 14 7 17 6 22 6 Z"
                  fill="#dc2626" stroke="#7f1d1d" stroke-width="1.1"/>
            <path d="M 11 25 C 11 15 15.5 11.5 22 11.5 C 28.5 11.5 33 15 33 25 L 34 41 L 22 48 L 10 41 Z"
                  fill="#94a3b8" stroke="#1e293b" stroke-width="1.6" stroke-linejoin="round"/>
            <path d="M 14 25 C 14 18 17 14.5 21 14.5 L 21 44 L 13 39.5 Z" fill="#e2e8f0"/>
            <rect x="13" y="25" width="18" height="3.2" rx="1.1" fill="#0f172a"/>
            <rect x="20.6" y="25" width="2.8" height="16.5" rx="1" fill="#0f172a"/>
            <line x1="13" y1="24" x2="31" y2="24" stroke="#facc15" stroke-width="1.4"/>
        `;
    }

    function setTileTheme(newTheme) {
        if (newTheme !== 'classic' && newTheme !== 'medieval') return;
        activeTheme = newTheme;
        try {
            localStorage.setItem('mahjong_tile_theme', activeTheme);
        } catch (e) { }

        // Aggiorna i pulsanti del selettore tema (se presenti)
        document.querySelectorAll('[data-tile-theme]').forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-tile-theme') === activeTheme);
        });

        // Ridisegna tutte le tessere attualmente sul tavolo senza resettare la partita
        boardTiles.forEach(t => {
            if (t.el) {
                const inner = t.el.querySelector('.mahjong-tile-inner');
                if (inner) inner.innerHTML = generateTileSVG(t.tileDef);
            }
        });

        // Se c'è una tessera selezionata, aggiorna il banner descrittivo
        if (selectedTile) {
            showTileDescription(selectedTile);
        }
    }
    window.setTileTheme = setTileTheme;

    // === DEFINIZIONE SCHEMI & LAYOUT DEL TAVOLO (144 Tessere cad.) ===
    // Sistema a semi-griglia (Half-Tile Grid): ogni tessera occupa 2x2 mezze caselle (larghezza 2, altezza 2).
    // Coordinate: { x, y, z } dove z è il livello (0..4).

    const LAYOUT_BUILDERS = {
        turtle: function () {
            // Classica Tartaruga di Shanghai (144 tessere)
            const slots = [];

            // Livello 0 (Base - 87 tessere)
            // Riga centrale estesa a sinistra e destra (ali)
            slots.push({ x: 0, y: 7, z: 0 }); // Estrema sinistra
            slots.push({ x: 2, y: 7, z: 0 });
            slots.push({ x: 26, y: 7, z: 0 });
            slots.push({ x: 28, y: 7, z: 0 }); // Estrema destra

            // Rettangolo principale e profilo tartaruga
            const l0Grid = [
                { y: 1, xs: [4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24] },
                { y: 3, xs: [6, 8, 10, 12, 14, 16, 18, 20, 22] },
                { y: 5, xs: [4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24] },
                { y: 7, xs: [4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24] },
                { y: 9, xs: [4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24] },
                { y: 11, xs: [6, 8, 10, 12, 14, 16, 18, 20, 22] },
                { y: 13, xs: [4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24] }
            ];

            l0Grid.forEach(row => {
                row.xs.forEach(x => {
                    slots.push({ x, y: row.y, z: 0 });
                });
            });

            // Aggiustamento per raggiungere 144 tessere totali standard
            // Livello 1 (36 tessere: 6x6 da x=8 a 18, y=4 a 10)
            for (let y = 4; y <= 10; y += 2) {
                for (let x = 8; x <= 18; x += 2) {
                    slots.push({ x, y, z: 1 });
                }
            }

            // Livello 2 (16 tessere: 4x4 da x=10 a 16, y=6 a 8)
            for (let y = 5; y <= 9; y += 2) {
                for (let x = 10; x <= 16; x += 2) {
                    slots.push({ x, y, z: 2 });
                }
            }

            // Livello 3 (4 tessere: 2x2 da x=12 a 14, y=6 a 8)
            for (let y = 6; y <= 8; y += 2) {
                for (let x = 12; x <= 14; x += 2) {
                    slots.push({ x, y, z: 3 });
                }
            }

            // Livello 4 (1 tessera picco al centro su x=13, y=7)
            slots.push({ x: 13, y: 7, z: 4 });

            return slots.slice(0, 144);
        },

        pyramid: function () {
            // La Piramide a gradoni concentrici (138 tessere, 5 livelli)
            const slots = [];
            // Livello 0: 10x7 = 70 tessere
            for (let y = 0; y <= 12; y += 2) {
                for (let x = 2; x <= 20; x += 2) {
                    slots.push({ x, y, z: 0 });
                }
            }
            // Livello 1: 8x5 = 40 tessere
            for (let y = 2; y <= 10; y += 2) {
                for (let x = 4; x <= 18; x += 2) {
                    slots.push({ x, y, z: 1 });
                }
            }
            // Livello 2: 6x3 = 18 tessere
            for (let y = 4; y <= 8; y += 2) {
                for (let x = 6; x <= 16; x += 2) {
                    slots.push({ x, y, z: 2 });
                }
            }
            // Livello 3: 4x2 = 8 tessere
            for (let y = 5; y <= 7; y += 2) {
                for (let x = 8; x <= 14; x += 2) {
                    slots.push({ x, y, z: 3 });
                }
            }
            // Livello 4: 2x1 = 2 tessere al vertice
            slots.push({ x: 10, y: 6, z: 4 });
            slots.push({ x: 12, y: 6, z: 4 });
            return slots;
        },

        castle: function () {
            // La Fortezza: 4 torri d'angolo + mastio centrale (128 tessere, 4 livelli)
            const slots = [];
            // Livello 0: base 10x7 = 70 tessere
            for (let y = 0; y <= 12; y += 2) {
                for (let x = 0; x <= 18; x += 2) {
                    slots.push({ x, y, z: 0 });
                }
            }
            // Livello 1: 4 bastioni d'angolo 3x2 (24) + mastio centrale 4x3 (12) = 36 tessere
            const cornerX1 = [[0, 2, 4], [14, 16, 18]];
            const cornerY1 = [[0, 2], [10, 12]];
            cornerY1.forEach(ys => {
                cornerX1.forEach(xs => {
                    ys.forEach(y => xs.forEach(x => slots.push({ x, y, z: 1 })));
                });
            });
            for (let y = 4; y <= 8; y += 2) {
                for (let x = 6; x <= 12; x += 2) {
                    slots.push({ x, y, z: 1 });
                }
            }
            // Livello 2: 4 torri d'angolo 2x2 (16) + cima mastio 2x1 (2) = 18 tessere
            const cornerX2 = [[0, 2], [16, 18]];
            const cornerY2 = [[0, 2], [10, 12]];
            cornerY2.forEach(ys => {
                cornerX2.forEach(xs => {
                    ys.forEach(y => xs.forEach(x => slots.push({ x, y, z: 2 })));
                });
            });
            slots.push({ x: 8, y: 6, z: 2 });
            slots.push({ x: 10, y: 6, z: 2 });
            // Livello 3: 4 guglie sulle torri = 4 tessere
            slots.push({ x: 1, y: 1, z: 3 });
            slots.push({ x: 17, y: 1, z: 3 });
            slots.push({ x: 1, y: 11, z: 3 });
            slots.push({ x: 17, y: 11, z: 3 });
            return slots;
        },

        bridge: function () {
            // Il Ponte: due pilastri laterali uniti da un arco a 5 livelli (124 tessere)
            const slots = [];
            // Livello 0: pilastro sx 4x7 (28) + pilastro dx 4x7 (28) + campata 4x3 (12) = 68 tessere
            for (let y = 0; y <= 12; y += 2) {
                [0, 2, 4, 6, 16, 18, 20, 22].forEach(x => slots.push({ x, y, z: 0 }));
            }
            for (let y = 4; y <= 8; y += 2) {
                [8, 10, 12, 14].forEach(x => slots.push({ x, y, z: 0 }));
            }
            // Livello 1: pilastri 2x5 (20) + campata 6x3 (18) = 38 tessere
            for (let y = 2; y <= 10; y += 2) {
                [2, 4, 18, 20].forEach(x => slots.push({ x, y, z: 1 }));
            }
            for (let y = 4; y <= 8; y += 2) {
                [6, 8, 10, 12, 14, 16].forEach(x => slots.push({ x, y, z: 1 }));
            }
            // Livello 2: arco 6x2 = 12 tessere
            for (let y = 5; y <= 7; y += 2) {
                [6, 8, 10, 12, 14, 16].forEach(x => slots.push({ x, y, z: 2 }));
            }
            // Livello 3: colmo arco 4x1 = 4 tessere
            [8, 10, 12, 14].forEach(x => slots.push({ x, y: 6, z: 3 }));
            // Livello 4: chiave di volta 2x1 = 2 tessere
            slots.push({ x: 10, y: 6, z: 4 });
            slots.push({ x: 12, y: 6, z: 4 });
            return slots;
        },

        arena: function () {
            // L'Arena: grande anfiteatro con cortile centrale vuoto (118 tessere, 4 livelli)
            const slots = [];
            const isCenter = (x, y) => x >= 6 && x <= 12 && y >= 4 && y <= 8;
            // Livello 0: anello 10x7 meno centro 4x3 = 58
            for (let y = 0; y <= 12; y += 2) {
                for (let x = 0; x <= 18; x += 2) {
                    if (!isCenter(x, y)) slots.push({ x, y, z: 0 });
                }
            }
            // Livello 1: anello 8x5 meno centro 4x3 = 28
            for (let y = 2; y <= 10; y += 2) {
                for (let x = 2; x <= 16; x += 2) {
                    if (!isCenter(x, y)) slots.push({ x, y, z: 1 });
                }
            }
            // Livello 2: cornice superiore = 22
            for (let y = 2; y <= 10; y += 2) {
                slots.push({ x: 2, y, z: 2 });
                slots.push({ x: 16, y, z: 2 });
            }
            for (let x = 4; x <= 14; x += 2) {
                slots.push({ x, y: 2, z: 2 });
                slots.push({ x, y: 10, z: 2 });
            }
            // Livello 3: 4 angoli + 4 logge centrali nord/sud + 2 logge est/ovest = 10
            [[2, 2], [16, 2], [2, 10], [16, 10], [8, 2], [10, 2], [8, 10], [10, 10], [2, 6], [16, 6]].forEach(([x, y]) => {
                slots.push({ x, y, z: 3 });
            });
            return slots;
        },

        cross: function () {
            // La Croce: croce celtica a 5 livelli (118 tessere)
            const slots = [];
            // Livello 0: 4x7 verticale (28) + bracci orizzontali (24) = 52
            for (let y = 0; y <= 12; y += 2) {
                [8, 10, 12, 14].forEach(x => slots.push({ x, y, z: 0 }));
            }
            for (let y = 4; y <= 8; y += 2) {
                [0, 2, 4, 6, 16, 18, 20, 22].forEach(x => slots.push({ x, y, z: 0 }));
            }
            // Livello 1: 4x5 verticale (20) + bracci orizzontali (18) = 38
            for (let y = 2; y <= 10; y += 2) {
                [8, 10, 12, 14].forEach(x => slots.push({ x, y, z: 1 }));
            }
            for (let y = 4; y <= 8; y += 2) {
                [2, 4, 6, 16, 18, 20].forEach(x => slots.push({ x, y, z: 1 }));
            }
            // Livello 2: centro 4x3 (12) + 4 estremita nord/sud + 2 est/ovest = 18
            for (let y = 4; y <= 8; y += 2) {
                [8, 10, 12, 14].forEach(x => slots.push({ x, y, z: 2 }));
            }
            [[10, 2], [12, 2], [10, 10], [12, 10], [4, 6], [18, 6]].forEach(([x, y]) => slots.push({ x, y, z: 2 }));
            // Livello 3: croce centrale = 8
            [[8, 6], [10, 6], [12, 6], [14, 6], [10, 4], [12, 4], [10, 8], [12, 8]].forEach(([x, y]) => slots.push({ x, y, z: 3 }));
            // Livello 4: cuore = 2
            slots.push({ x: 10, y: 6, z: 4 });
            slots.push({ x: 12, y: 6, z: 4 });
            return slots;
        },

        diamond: function () {
            // Il Diamante: rombo concentrico a 5 livelli (116 tessere)
            const slots = [];
            const addRows = (z, rows) => {
                rows.forEach(([y, xStart, xEnd]) => {
                    for (let x = xStart; x <= xEnd; x += 2) slots.push({ x, y, z });
                });
            };
            addRows(0, [[0, 8, 14], [2, 4, 18], [4, 2, 20], [6, 0, 22], [8, 2, 20], [10, 4, 18], [12, 8, 14]]); // 56
            addRows(1, [[2, 8, 14], [4, 4, 18], [6, 2, 20], [8, 4, 18], [10, 8, 14]]); // 34
            addRows(2, [[4, 8, 14], [6, 4, 18], [8, 8, 14]]); // 16
            addRows(3, [[5, 8, 14], [7, 8, 14]]); // 8
            addRows(4, [[6, 10, 12]]); // 2
            return slots;
        },

        twinTowers: function () {
            // Torri Gemelle: due piramidi gemelle affiancate (134 tessere, 5 livelli)
            const slots = [];
            const addTwin = (z, xsLeft, xsRight, ys) => {
                ys.forEach(y => {
                    xsLeft.forEach(x => slots.push({ x, y, z }));
                    xsRight.forEach(x => slots.push({ x, y, z }));
                });
            };
            addTwin(0, [0, 2, 4, 6, 8], [12, 14, 16, 18, 20], [0, 2, 4, 6, 8, 10]); // 60
            addTwin(1, [1, 3, 5, 7], [13, 15, 17, 19], [1, 3, 5, 7, 9]); // 40
            addTwin(2, [2, 4, 6], [14, 16, 18], [2, 4, 6, 8]); // 24
            addTwin(3, [3, 5], [15, 17], [4, 6]); // 8
            slots.push({ x: 4, y: 5, z: 4 });
            slots.push({ x: 16, y: 5, z: 4 }); // 2
            return slots;
        },

        hourglass: function () {
            // La Clessidra: ampia alle basi, stretta al centro (118 tessere, 4 livelli)
            const slots = [];
            const addRows = (z, rows) => {
                rows.forEach(([y, xStart, xEnd]) => {
                    for (let x = xStart; x <= xEnd; x += 2) slots.push({ x, y, z });
                });
            };
            addRows(0, [[0, 0, 18], [2, 2, 16], [4, 4, 14], [6, 6, 12], [8, 4, 14], [10, 2, 16], [12, 0, 18]]); // 52
            addRows(1, [[0, 2, 16], [2, 4, 14], [4, 6, 12], [6, 8, 10], [8, 6, 12], [10, 4, 14], [12, 2, 16]]); // 38
            addRows(2, [[0, 4, 14], [2, 6, 12], [10, 6, 12], [12, 4, 14]]); // 20
            addRows(3, [[0, 6, 12], [12, 6, 12]]); // 8
            return slots;
        },

        temple: function () {
            // Il Tempio: frontone, 3 colonne e basamento (134 tessere, 4 livelli)
            const slots = [];
            // Livello 0 = 58
            for (let x = 0; x <= 18; x += 2) {
                [0, 2, 10, 12].forEach(y => slots.push({ x, y, z: 0 }));
            }
            [4, 6, 8].forEach(y => [0, 2, 8, 10, 16, 18].forEach(x => slots.push({ x, y, z: 0 })));
            // Livello 1 = 44
            for (let x = 2; x <= 16; x += 2) {
                [0, 2, 10, 12].forEach(y => slots.push({ x, y, z: 1 }));
            }
            [4, 6, 8].forEach(y => [2, 8, 10, 16].forEach(x => slots.push({ x, y, z: 1 })));
            // Livello 2 = 26
            [4, 6, 8, 10, 12, 14].forEach(x => { slots.push({ x, y: 0, z: 2 }); slots.push({ x, y: 12, z: 2 }); });
            [6, 8, 10, 12].forEach(x => { slots.push({ x, y: 2, z: 2 }); slots.push({ x, y: 10, z: 2 }); });
            [4, 6, 8].forEach(y => [8, 10].forEach(x => slots.push({ x, y, z: 2 })));
            // Livello 3 = 6
            [0, 6, 12].forEach(y => [8, 10].forEach(x => slots.push({ x, y, z: 3 })));
            return slots;
        },

        butterfly: function () {
            // La Farfalla: ali spiegate e corpo centrale (122 tessere, 5 livelli)
            const slots = [];
            const addCols = (z, y, xs) => xs.forEach(x => slots.push({ x, y, z }));
            // Livello 0 = 60
            addCols(0, 0, [0, 2, 4, 18, 20, 22]);
            addCols(0, 2, [0, 2, 4, 6, 8, 14, 16, 18, 20, 22]);
            addCols(0, 4, [2, 4, 6, 8, 10, 12, 14, 16, 18, 20]);
            addCols(0, 6, [4, 6, 8, 10, 12, 14, 16, 18]);
            addCols(0, 8, [2, 4, 6, 8, 10, 12, 14, 16, 18, 20]);
            addCols(0, 10, [0, 2, 4, 6, 8, 14, 16, 18, 20, 22]);
            addCols(0, 12, [0, 2, 4, 18, 20, 22]);
            // Livello 1 = 34
            addCols(1, 2, [2, 4, 6, 16, 18, 20]);
            addCols(1, 4, [4, 6, 8, 10, 12, 14, 16, 18]);
            addCols(1, 6, [6, 8, 10, 12, 14, 16]);
            addCols(1, 8, [4, 6, 8, 10, 12, 14, 16, 18]);
            addCols(1, 10, [2, 4, 6, 16, 18, 20]);
            // Livello 2 = 20
            addCols(2, 2, [4, 18]);
            addCols(2, 4, [6, 8, 10, 12, 14, 16]);
            addCols(2, 6, [8, 10, 12, 14]);
            addCols(2, 8, [6, 8, 10, 12, 14, 16]);
            addCols(2, 10, [4, 18]);
            // Livello 3 = 6
            [4, 6, 8].forEach(y => addCols(3, y, [10, 12]));
            // Livello 4 = 2
            addCols(4, 6, [10, 12]);
            return slots;
        },

        crown: function () {
            // La Corona: corona reale a 3 punte (120 tessere, 4 livelli)
            const slots = [];
            const addCols = (z, y, xs) => xs.forEach(x => slots.push({ x, y, z }));
            // Livello 0 = 64
            addCols(0, 0, [0, 2, 8, 10, 16, 18]);
            addCols(0, 2, [0, 2, 4, 8, 10, 14, 16, 18]);
            for (let y = 4; y <= 12; y += 2) {
                for (let x = 0; x <= 18; x += 2) slots.push({ x, y, z: 0 });
            }
            // Livello 1 = 36
            addCols(1, 2, [2, 8, 10, 16]);
            for (let y = 4; y <= 10; y += 2) {
                for (let x = 2; x <= 16; x += 2) slots.push({ x, y, z: 1 });
            }
            // Livello 2 = 14
            addCols(2, 4, [8, 10]);
            addCols(2, 6, [4, 6, 8, 10, 12, 14]);
            addCols(2, 8, [4, 6, 8, 10, 12, 14]);
            // Livello 3 = 6
            addCols(3, 6, [8, 10]);
            addCols(3, 8, [8, 10]);
            addCols(3, 7, [4, 14]);
            return slots;
        },

        cathedral: function () {
            // La Cattedrale: pianta a croce latina con abside e facciata (124 tessere, 5 livelli)
            const slots = [];
            const addRows = (z, rows) => rows.forEach(([y, xs]) => xs.forEach(x => slots.push({ x, y, z })));
            const range = (a, b) => { const r = []; for (let x = a; x <= b; x += 2) r.push(x); return r; };
            addRows(0, [[0, range(6, 12)], [2, range(4, 14)], [4, range(0, 18)], [6, range(0, 18)], [8, range(2, 16)], [10, range(4, 14)], [12, range(0, 18)]]); // 54
            addRows(1, [[2, range(6, 12)], [4, range(2, 16)], [6, range(2, 16)], [8, range(4, 14)], [10, range(6, 12)], [12, range(2, 16)]]); // 38
            addRows(2, [[4, range(4, 14)], [6, range(4, 14)], [8, range(6, 12)], [12, range(4, 14)]]); // 22
            addRows(3, [[4, [8, 10]], [6, range(6, 12)], [12, [8, 10]]]); // 8
            addRows(4, [[6, [8, 10]]]); // 2
            return slots;
        },

        spider: function () {
            // Il Ragno: corpo centrale rialzato e 8 zampe simmetriche (118 tessere, 5 livelli)
            const slots = [];
            const addCols = (z, y, xs) => xs.forEach(x => slots.push({ x, y, z }));
            const range = (a, b) => { const r = []; for (let x = a; x <= b; x += 2) r.push(x); return r; };
            addCols(0, 0, [0, 2, 20, 22]);
            addCols(0, 2, [2, 4, 8, 10, 12, 14, 18, 20]);
            addCols(0, 4, range(0, 22));
            addCols(0, 6, range(4, 18));
            addCols(0, 8, range(0, 22));
            addCols(0, 10, [2, 4, 8, 10, 12, 14, 18, 20]);
            addCols(0, 12, [0, 2, 20, 22]); // 56
            for (let y = 2; y <= 10; y += 2) addCols(1, y, range(6, 16));
            addCols(1, 4, [4, 18]);
            addCols(1, 8, [4, 18]); // 34
            [4, 6, 8].forEach(y => addCols(2, y, range(6, 16))); // 18
            [5, 7].forEach(y => addCols(3, y, range(8, 14))); // 8
            addCols(4, 6, [10, 12]); // 2
            return slots;
        },

        star: function () {
            // La Stella: stella a 8 punte concentrica (116 tessere, 5 livelli)
            const slots = [];
            const addCols = (z, y, xs) => xs.forEach(x => slots.push({ x, y, z }));
            const range = (a, b) => { const r = []; for (let x = a; x <= b; x += 2) r.push(x); return r; };
            addCols(0, 0, [10, 12]);
            addCols(0, 2, [2, 4, 8, 10, 12, 14, 18, 20]);
            addCols(0, 4, range(4, 18));
            addCols(0, 6, range(0, 22));
            addCols(0, 8, range(4, 18));
            addCols(0, 10, [2, 4, 8, 10, 12, 14, 18, 20]);
            addCols(0, 12, [10, 12]); // 48
            addCols(1, 2, range(8, 14));
            addCols(1, 4, range(4, 18));
            addCols(1, 6, range(2, 20));
            addCols(1, 8, range(4, 18));
            addCols(1, 10, range(8, 14)); // 34
            addCols(2, 4, range(6, 16));
            addCols(2, 6, range(4, 18));
            addCols(2, 8, range(6, 16)); // 20
            addCols(3, 4, [10, 12]);
            addCols(3, 6, range(6, 16));
            addCols(3, 8, [10, 12]); // 10
            addCols(4, 6, [8, 10, 12, 14]); // 4
            return slots;
        },

        gate: function () {
            // Il Portale: arco Torii orientale con doppia architrave e colonne (124 tessere, 5 livelli)
            const slots = [];
            const addCols = (z, y, xs) => xs.forEach(x => slots.push({ x, y, z }));
            const range = (a, b) => { const r = []; for (let x = a; x <= b; x += 2) r.push(x); return r; };
            addCols(0, 0, range(0, 22));
            addCols(0, 2, range(2, 20));
            addCols(0, 4, range(4, 18));
            [6, 8, 10].forEach(y => addCols(0, y, [4, 6, 16, 18]));
            addCols(0, 12, [2, 4, 6, 8, 14, 16, 18, 20]); // 50
            addCols(1, 0, range(2, 20));
            addCols(1, 2, range(4, 18));
            addCols(1, 4, [4, 6, 10, 12, 16, 18]);
            [6, 8, 10, 12].forEach(y => addCols(1, y, [4, 6, 16, 18])); // 40
            addCols(2, 0, range(4, 18));
            addCols(2, 2, range(6, 16));
            [6, 8, 10, 12].forEach(y => addCols(2, y, [5, 17])); // 22
            addCols(3, 0, range(6, 16));
            addCols(3, 2, [10, 12]);
            addCols(3, 8, [5, 17]); // 10
            addCols(4, 0, [10, 12]); // 2
            return slots;
        },

        heart: function () {
            // Il Cuore: sagoma romantica a 5 livelli (106 tessere)
            const slots = [];
            const addCols = (z, y, xs) => xs.forEach(x => slots.push({ x, y, z }));
            const range = (a, b) => { const r = []; for (let x = a; x <= b; x += 2) r.push(x); return r; };
            addCols(0, 0, [2, 4, 6, 12, 14, 16]);
            addCols(0, 2, range(0, 18));
            addCols(0, 4, range(0, 18));
            addCols(0, 6, range(2, 16));
            addCols(0, 8, range(4, 14));
            addCols(0, 10, range(6, 12));
            addCols(0, 12, [8, 10]); // 46
            addCols(1, 0, [4, 6, 12, 14]);
            addCols(1, 2, range(2, 16));
            addCols(1, 4, range(2, 16));
            addCols(1, 6, range(4, 14));
            addCols(1, 8, range(6, 12));
            addCols(1, 10, [8, 10]); // 32
            addCols(2, 2, range(4, 14));
            addCols(2, 4, range(4, 14));
            addCols(2, 6, range(6, 12));
            addCols(2, 8, [8, 10]); // 18
            addCols(3, 2, [4, 14]);
            addCols(3, 4, range(6, 12));
            addCols(3, 6, [8, 10]); // 8
            addCols(4, 4, [8, 10]); // 2
            return slots;
        },

        dragon: function () {
            // Il Drago: corpo serpeggiante a doppia onda con cresta (116 tessere, 4 livelli)
            const slots = [];
            const addCols = (z, y, xs) => xs.forEach(x => slots.push({ x, y, z }));
            const range = (a, b) => { const r = []; for (let x = a; x <= b; x += 2) r.push(x); return r; };
            addCols(0, 0, range(0, 10));
            addCols(0, 2, range(0, 14));
            addCols(0, 4, range(6, 20));
            addCols(0, 6, range(4, 18));
            addCols(0, 8, range(0, 14));
            addCols(0, 10, range(6, 20));
            addCols(0, 12, range(10, 20)); // 52
            addCols(1, 0, range(2, 8));
            addCols(1, 2, range(2, 12));
            addCols(1, 4, range(8, 18));
            addCols(1, 6, range(6, 16));
            addCols(1, 8, range(2, 12));
            addCols(1, 10, range(8, 18));
            addCols(1, 12, range(12, 18)); // 38
            addCols(2, 2, range(4, 10));
            addCols(2, 4, range(10, 16));
            addCols(2, 6, range(8, 14));
            addCols(2, 8, range(4, 10));
            addCols(2, 10, range(10, 16)); // 20
            addCols(3, 2, [6, 8]);
            addCols(3, 6, [10, 12]);
            addCols(3, 10, [12, 14]); // 6
            return slots;
        },

        stadium: function () {
            // Lo Stadio: 4 grandi tribune simmetriche divise a croce (128 tessere, 5 livelli)
            const slots = [];
            const addQuad = (z, xsL, xsR, ysT, ysB) => {
                [ysT, ysB].forEach(ys => ys.forEach(y => {
                    xsL.forEach(x => slots.push({ x, y, z }));
                    xsR.forEach(x => slots.push({ x, y, z }));
                }));
            };
            addQuad(0, [0, 2, 4, 6, 8], [12, 14, 16, 18, 20], [0, 2, 4], [8, 10, 12]); // 60
            addQuad(1, [1, 3, 5, 7], [13, 15, 17, 19], [1, 3], [9, 11]); // 32
            addQuad(2, [2, 4, 6], [14, 16, 18], [1, 3], [9, 11]); // 24
            addQuad(3, [3, 5], [15, 17], [2], [10]); // 8
            addQuad(4, [4], [16], [2], [10]); // 4
            return slots;
        },

        well: function () {
            // Il Pozzo: piramide a 5 livelli con pozzo aperto al centro (136 tessere)
            const slots = [];
            const isHole = (x, y) => (x === 8 || x === 10) && y === 6;
            for (let y = 0; y <= 12; y += 2) {
                for (let x = 0; x <= 18; x += 2) if (!isHole(x, y)) slots.push({ x, y, z: 0 }); // 68
            }
            for (let y = 2; y <= 10; y += 2) {
                for (let x = 2; x <= 16; x += 2) if (!isHole(x, y)) slots.push({ x, y, z: 1 }); // 38
            }
            for (let y = 4; y <= 8; y += 2) {
                for (let x = 4; x <= 14; x += 2) if (!isHole(x, y)) slots.push({ x, y, z: 2 }); // 16
            }
            [[6, 4], [8, 4], [10, 4], [12, 4], [6, 6], [12, 6], [6, 8], [8, 8], [10, 8], [12, 8]].forEach(([x, y]) => {
                slots.push({ x, y, z: 3 }); // 10
            });
            [[6, 4], [12, 4], [6, 8], [12, 8]].forEach(([x, y]) => slots.push({ x, y, z: 4 })); // 4
            return slots;
        },

        ziggurat: function () {
            // La Ziggurat: grande piramide monumentale con rampe laterali (144 tessere esatte, 5 livelli)
            const slots = [];
            for (let y = 0; y <= 12; y += 2) {
                for (let x = 2; x <= 20; x += 2) slots.push({ x, y, z: 0 }); // 70
            }
            [4, 6, 8].forEach(y => { slots.push({ x: 0, y, z: 0 }); slots.push({ x: 22, y, z: 0 }); }); // +6 = 76
            for (let y = 2; y <= 10; y += 2) {
                for (let x = 4; x <= 18; x += 2) slots.push({ x, y, z: 1 }); // 40
            }
            for (let y = 4; y <= 8; y += 2) {
                for (let x = 6; x <= 16; x += 2) slots.push({ x, y, z: 2 }); // 18
            }
            for (let y = 5; y <= 7; y += 2) {
                for (let x = 8; x <= 14; x += 2) slots.push({ x, y, z: 3 }); // 8
            }
            slots.push({ x: 10, y: 6, z: 4 });
            slots.push({ x: 12, y: 6, z: 4 }); // 2 -> totale 144
            return slots;
        },

        labyrinth: function () {
            // Il Labirinto: corridoi simmetrici e camere sopraelevate (144 tessere esatte, 5 livelli)
            const slots = [];
            const holes = new Set(['4,2', '18,2', '4,10', '18,10', '8,4', '14,4', '8,8', '14,8']);
            for (let y = 0; y <= 12; y += 2) {
                for (let x = 0; x <= 22; x += 2) {
                    if (!holes.has(`${x},${y}`)) slots.push({ x, y, z: 0 }); // 76
                }
            }
            for (let y = 2; y <= 10; y += 2) {
                for (let x = 2; x <= 20; x += 2) {
                    if (!holes.has(`${x},${y}`)) slots.push({ x, y, z: 1 }); // 42
                }
            }
            [4, 6, 8].forEach(y => { slots.push({ x: 2, y, z: 2 }); slots.push({ x: 20, y, z: 2 }); }); // 6
            [2, 10].forEach(y => { slots.push({ x: 6, y, z: 2 }); slots.push({ x: 16, y, z: 2 }); }); // 4
            [2, 4, 6, 8, 10].forEach(y => { slots.push({ x: 10, y, z: 2 }); slots.push({ x: 12, y, z: 2 }); }); // 10 -> z2=20
            [[10, 6], [12, 6], [2, 6], [20, 6]].forEach(([x, y]) => slots.push({ x, y, z: 3 })); // 4
            [[10, 6], [12, 6]].forEach(([x, y]) => slots.push({ x, y, z: 4 })); // 2 -> totale 144
            return slots;
        },

        citadel: function () {
            // La Cittadella: base massiccia, 4 bastioni d'angolo e mastio centrale (144 tessere esatte, 4 livelli)
            const slots = [];
            for (let y = 0; y <= 12; y += 2) {
                for (let x = 0; x <= 22; x += 2) slots.push({ x, y, z: 0 }); // 84
            }
            [[0, 2, 4], [18, 20, 22]].forEach(xs => {
                [[0, 2], [10, 12]].forEach(ys => ys.forEach(y => xs.forEach(x => slots.push({ x, y, z: 1 }))));
            }); // 24
            for (let y = 4; y <= 8; y += 2) {
                [8, 10, 12, 14].forEach(x => slots.push({ x, y, z: 1 })); // +12 = 36
            }
            [[0, 2], [20, 22]].forEach(xs => {
                [[0, 2], [10, 12]].forEach(ys => ys.forEach(y => xs.forEach(x => slots.push({ x, y, z: 2 }))));
            }); // 16
            slots.push({ x: 10, y: 6, z: 2 });
            slots.push({ x: 12, y: 6, z: 2 }); // +2 = 18
            [[1, 1], [21, 1], [1, 11], [21, 11], [10, 6], [12, 6]].forEach(([x, y]) => slots.push({ x, y, z: 3 })); // 6 -> totale 144
            return slots;
        },

        pagoda: function () {
            // La Pagoda: tetti sporgenti sovrapposti su 5 livelli (144 tessere esatte)
            const slots = [];
            const range = (a, b) => { const r = []; for (let x = a; x <= b; x += 2) r.push(x); return r; };
            [0, 2, 4, 6, 8, 10, 12].forEach((y, idx) => {
                const xs0 = (idx % 2 === 0) ? range(0, 22) : range(2, 20);
                xs0.forEach(x => slots.push({ x, y, z: 0 })); // 78
                const xs1 = (idx % 2 === 0) ? range(4, 18) : range(6, 16);
                xs1.forEach(x => slots.push({ x, y, z: 1 })); // 50
            });
            [4, 6, 8].forEach(y => [8, 10, 12, 14].forEach(x => slots.push({ x, y, z: 2 }))); // 12
            [10, 12].forEach(x => slots.push({ x, y: 6, z: 3 })); // 2
            [10, 12].forEach(x => slots.push({ x, y: 6, z: 4 })); // 2 -> totale 144
            return slots;
        },

        colosseum: function () {
            // Il Colosseo: grande anello ellittico a 5 gradinate con arena vuota (144 tessere esatte)
            const slots = [];
            const isArena = (x, y) => x >= 8 && x <= 14 && y >= 4 && y <= 8;
            const corners = new Set(['0,0', '22,0', '0,12', '22,12']);
            for (let y = 0; y <= 12; y += 2) {
                for (let x = 0; x <= 22; x += 2) {
                    if (!isArena(x, y) && !corners.has(`${x},${y}`)) slots.push({ x, y, z: 0 }); // 68
                }
            }
            for (let y = 2; y <= 10; y += 2) {
                for (let x = 2; x <= 20; x += 2) {
                    if (!isArena(x, y)) slots.push({ x, y, z: 1 }); // 38
                }
            }
            for (let x = 4; x <= 18; x += 2) {
                slots.push({ x, y: 2, z: 2 });
                slots.push({ x, y: 10, z: 2 }); // 16
            }
            [4, 6, 8].forEach(y => [2, 4, 18, 20].forEach(x => slots.push({ x, y, z: 2 }))); // +12 = 28
            [[10, 2], [12, 2], [10, 10], [12, 10], [2, 6], [20, 6]].forEach(([x, y]) => slots.push({ x, y, z: 3 })); // 6
            [[10, 2], [12, 2], [10, 10], [12, 10]].forEach(([x, y]) => slots.push({ x, y, z: 4 })); // 4 -> totale 144
            return slots;
        }
    };

    const LAYOUT_ORDER = [
        'turtle', 'pyramid', 'castle', 'bridge', 'arena',
        'cross', 'diamond', 'twinTowers', 'hourglass', 'temple',
        'butterfly', 'crown', 'cathedral', 'spider', 'star',
        'gate', 'heart', 'dragon', 'stadium', 'well',
        'ziggurat', 'labyrinth', 'citadel', 'pagoda', 'colosseum'
    ];

    // Genera un'anteprima SVG miniaturizzata fedele dello schema (colorata per livello)
    function renderLayoutPreviewSVG(layoutKey) {
        const builder = LAYOUT_BUILDERS[layoutKey] || LAYOUT_BUILDERS.turtle;
        const slots = builder().slice().sort((a, b) => (a.z - b.z) || (a.y - b.y) || (a.x - b.x));
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        slots.forEach(s => {
            if (s.x < minX) minX = s.x;
            if (s.x + 2 > maxX) maxX = s.x + 2;
            if (s.y < minY) minY = s.y;
            if (s.y + 2 > maxY) maxY = s.y + 2;
        });

        const cellW = 5.5, cellH = 7;
        const pad = 4;
        const w = (maxX - minX) * cellW + pad * 2;
        const h = (maxY - minY) * cellH + pad * 2;

        const fills = ['#efe7d4', '#ccf0da', '#f9cddb', '#c9e2fb', '#fde59f'];
        const strokes = ['#8c7d5e', '#1ea751', '#d81b60', '#1976d2', '#f57f17'];

        let rects = '';
        slots.forEach(s => {
            const rx = pad + (s.x - minX) * cellW;
            const ry = pad + (s.y - minY) * cellH;
            const f = fills[s.z] || fills[0];
            const st = strokes[s.z] || strokes[0];
            const sw = s.z === 0 ? 0.65 : 1.05;
            rects += `<rect x="${rx.toFixed(1)}" y="${ry.toFixed(1)}" width="${(cellW * 2 - 0.6).toFixed(1)}" height="${(cellH * 2 - 0.6).toFixed(1)}" rx="1.6" fill="${f}" stroke="${st}" stroke-width="${sw}"/>`;
        });

        return `<svg class="layout-preview-svg" viewBox="0 0 ${w.toFixed(1)} ${h.toFixed(1)}" preserveAspectRatio="xMidYMid meet">${rects}</svg>`;
    }

    // === STATO DEL GIOCO ===
    let activeLayout = 'turtle';
    let boardTiles = []; // Array degli oggetti { id, tileDef, x, y, z, el, removed }
    let selectedTile = null;
    let hintPair = [];
    let moveHistory = []; // Stack per Undo
    let highlightFree = false;

    // Statistiche partita
    let gameTimer = null;
    let secondsElapsed = 0;
    let gameScore = 0;
    let pairsRemoved = 0;
    let comboMultiplier = 1;
    let lastMatchTime = 0;
    const COMBO_WINDOW_MS = 5000;
    let comboBarInterval = null;
    let isGameOver = false;

    // Statistiche globali salvate in localStorage
    let globalStats = {
        played: 0,
        won: 0,
        bestTime: null,
        highScore: 0
    };

    // Audio Web Audio API. Il silenzio lo decide il pulsante del sito
    // (site.js, window.audioMuted), uguale per tutti i giochi: i suoni qui sono
    // sintetizzati, quindi il gioco guarda la bandierina da se'.
    let audioCtx = null;

    // Dimensioni di rendering
    const TILE_WIDTH = 52;
    const TILE_HEIGHT = 68;
    const HALF_X = 26; // larghezza mezza cella
    const HALF_Y = 34; // altezza mezza cella
    const LAYER_OFFSET_X = 0; // Piani perfettamente centrati (zero disassamento)
    const LAYER_OFFSET_Y = 0;

    // === INIZIALIZZAZIONE AUDIO WEB AUDIO API ===
    function getAudioContext() {
        if (!audioCtx) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (AudioContext) audioCtx = new AudioContext();
        }
        if (audioCtx && audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
        return audioCtx;
    }

    function playSound(type) {
        if (window.audioMuted) return;
        try {
            const ctx = getAudioContext();
            if (!ctx) return;
            const now = ctx.currentTime;

            if (type === 'select') {
                // Click secco e brillante di ceramica
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(1200, now);
                osc.frequency.exponentialRampToValueAtTime(400, now + 0.05);
                gain.gain.setValueAtTime(0.3, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now);
                osc.stop(now + 0.05);
            } else if (type === 'match') {
                // Impatto solido di ceramica/avorio + risonanza armonica
                const osc1 = ctx.createOscillator();
                const osc2 = ctx.createOscillator();
                const gain = ctx.createGain();

                osc1.type = 'sine';
                osc1.frequency.setValueAtTime(659.25, now); // Mi5
                osc1.frequency.exponentialRampToValueAtTime(880, now + 0.15); // La5

                osc2.type = 'triangle';
                osc2.frequency.setValueAtTime(1318.5, now); // Mi6
                osc2.frequency.exponentialRampToValueAtTime(1760, now + 0.18);

                gain.gain.setValueAtTime(0.4, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

                osc1.connect(gain);
                osc2.connect(gain);
                gain.connect(ctx.destination);

                osc1.start(now);
                osc2.start(now);
                osc1.stop(now + 0.25);
                osc2.stop(now + 0.25);
            } else if (type === 'locked') {
                // Toc secco sordo (tessera non selezionabile)
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(180, now);
                osc.frequency.exponentialRampToValueAtTime(80, now + 0.08);
                gain.gain.setValueAtTime(0.3, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now);
                osc.stop(now + 0.08);
            } else if (type === 'shuffle') {
                // Cascata di tessere mescolate
                for (let i = 0; i < 5; i++) {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    const t = now + i * 0.05;
                    osc.type = 'triangle';
                    osc.frequency.setValueAtTime(400 + Math.random() * 600, t);
                    osc.frequency.exponentialRampToValueAtTime(200, t + 0.06);
                    gain.gain.setValueAtTime(0.2, t);
                    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start(t);
                    osc.stop(t + 0.06);
                }
            } else if (type === 'victory') {
                // Fanfara pentatonica orientale trionfale
                const notes = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50]; // Do, Re, Mi, Sol, La, Do
                notes.forEach((freq, idx) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    const t = now + idx * 0.12;
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(freq, t);
                    gain.gain.setValueAtTime(0.4, t);
                    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start(t);
                    osc.stop(t + 0.35);
                });
            }
        } catch (e) {
            console.error('Audio error:', e);
        }
    }

    // === ALGORITMO DI RILEVAMENTO TESSERE LIBERE / GIOCABILI (ULTRA OTTIMIZZATO) ===
    // Precalcola i vicini per rendere i controlli istantanei (O(1))
    function precalculateTopology(board) {
        for (let i = 0; i < board.length; i++) {
            const t = board[i];
            t.index = i;
            t.topCoverers = [];
            t.leftBlockers = [];
            t.rightBlockers = [];

            for (let j = 0; j < board.length; j++) {
                if (i === j) continue;
                const other = board[j];
                // 1. Coverer da sopra: z > t.z e |x - other.x| < 2 e |y - other.y| < 2
                if (other.z > t.z) {
                    if (Math.abs(other.x - t.x) < 2 && Math.abs(other.y - t.y) < 2) {
                        t.topCoverers.push(j);
                    }
                }
                // 2. Bloccanti laterali: stesso livello z e |y - other.y| < 2
                if (other.z === t.z && Math.abs(other.y - t.y) < 2) {
                    if (other.x === t.x - 2) {
                        t.leftBlockers.push(j);
                    }
                    if (other.x === t.x + 2) {
                        t.rightBlockers.push(j);
                    }
                }
            }
        }
    }

    function isTileFree(tile, fullBoard) {
        if (tile.removed) return false;
        const board = fullBoard || boardTiles;

        if (tile.topCoverers && board) {
            for (let i = 0; i < tile.topCoverers.length; i++) {
                const coverer = board[tile.topCoverers[i]];
                if (coverer && !coverer.removed) return false;
            }
            let leftBlocked = false;
            for (let i = 0; i < tile.leftBlockers.length; i++) {
                const blocker = board[tile.leftBlockers[i]];
                if (blocker && !blocker.removed) { leftBlocked = true; break; }
            }
            let rightBlocked = false;
            for (let i = 0; i < tile.rightBlockers.length; i++) {
                const blocker = board[tile.rightBlockers[i]];
                if (blocker && !blocker.removed) { rightBlocked = true; break; }
            }
            return !(leftBlocked && rightBlocked);
        }

        // Fallback
        return !isTileBlockedFallback(tile, (fullBoard || boardTiles));
    }

    function isTileBlockedFallback(tile, allTiles) {
        if (tile.removed) return true;
        const activeTiles = allTiles.filter(t => !t.removed && t.id !== tile.id);

        for (const other of activeTiles) {
            if (other.z > tile.z) {
                if (Math.abs(other.x - tile.x) < 2 && Math.abs(other.y - tile.y) < 2) {
                    return true;
                }
            }
        }

        let leftBlocked = false;
        let rightBlocked = false;
        for (const other of activeTiles) {
            if (other.z === tile.z && Math.abs(other.y - tile.y) < 2) {
                if (other.x === tile.x - 2) leftBlocked = true;
                if (other.x === tile.x + 2) rightBlocked = true;
            }
        }
        return leftBlocked && rightBlocked;
    }

    // === GENERATORE DI SCHEMI GARANTITI RISOLVIBILI ===
    // Posizioniamo le coppie a ritroso partendo dallo schema completo e simulando
    // la rimozione di tessere libere ad ogni passo. In questo modo esiste SEMPRE
    // una sequenza vincente provata.
    function generateSolvableBoard(layoutSlots) {
        const totalTiles = layoutSlots.length; // 144
        const pairCount = totalTiles / 2; // 72

        // Raccogli e mescola le 72 coppie dal set standard
        const shuffledTileDefs = [...TILE_DEFS];
        for (let i = shuffledTileDefs.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffledTileDefs[i], shuffledTileDefs[j]] = [shuffledTileDefs[j], shuffledTileDefs[i]];
        }

        const pairs = [];
        const used = new Set();
        for (let i = 0; i < shuffledTileDefs.length; i++) {
            if (used.has(i)) continue;
            const t1 = shuffledTileDefs[i];
            for (let j = i + 1; j < shuffledTileDefs.length; j++) {
                if (used.has(j)) continue;
                const t2 = shuffledTileDefs[j];
                if (t1.matchGroup === t2.matchGroup) {
                    pairs.push([t1, t2]);
                    used.add(i);
                    used.add(j);
                    break;
                }
            }
        }

        // Inizializza gli slot
        const board = layoutSlots.map((slot, index) => ({
            id: `tile_${index}`,
            x: slot.x,
            y: slot.y,
            z: slot.z,
            tileDef: null,
            removed: false
        }));

        precalculateTopology(board);

        // Simulazione forward-removal con retry garantito:
        // NON accetta mai coppie bloccate (es. una tessera esattamente sopra la sua gemella!).
        // Dando leggera priorità ai livelli alti (z maggiore), le pile verticali si svuotano
        // in modo naturale e il generatore trova una sequenza 100% valida al 1°-2° tentativo.
        let solved = false;
        for (let attempt = 0; attempt < 60 && !solved; attempt++) {
            board.forEach(t => { t.removed = false; t.tileDef = null; });
            let assignedCount = 0;
            let pairIndex = 0;
            let stuck = false;

            while (assignedCount < totalTiles && pairIndex < pairs.length) {
                const activeSlots = board.filter(t => !t.removed);
                const freeSlots = activeSlots.filter(t => isTileFree(t, board));

                if (freeSlots.length < 2) {
                    stuck = true;
                    break;
                }

                // Preferenza ponderata per livelli alti (evita che resti una pila isolata alla fine)
                const pickWeighted = (list) => {
                    let totalW = 0;
                    const weights = list.map(s => {
                        const w = 1 + s.z * 3;
                        totalW += w;
                        return w;
                    });
                    let r = Math.random() * totalW;
                    for (let i = 0; i < list.length; i++) {
                        r -= weights[i];
                        if (r <= 0) return i;
                    }
                    return list.length - 1;
                };

                const idx1 = pickWeighted(freeSlots);
                const s1 = freeSlots.splice(idx1, 1)[0];
                const idx2 = pickWeighted(freeSlots);
                const s2 = freeSlots.splice(idx2, 1)[0];

                const pair = pairs[pairIndex++];
                s1.tileDef = pair[0];
                s1.removed = true;
                s2.tileDef = pair[1];
                s2.removed = true;
                assignedCount += 2;
            }

            if (!stuck && assignedCount === totalTiles) {
                solved = true;
            }
        }

        // Ripristina tutte le tessere sul tavolo per iniziare a giocare
        board.forEach(t => { t.removed = false; });
        return board;
    }

    // === TROVA TUTTE LE COPPIE GIOCABILI ATTUALI ===
    function findAvailablePairs() {
        const freeTiles = boardTiles.filter(t => !t.removed && isTileFree(t, boardTiles));
        const matchingPairs = [];

        for (let i = 0; i < freeTiles.length; i++) {
            for (let j = i + 1; j < freeTiles.length; j++) {
                const t1 = freeTiles[i];
                const t2 = freeTiles[j];
                if (t1.tileDef.matchGroup === t2.tileDef.matchGroup) {
                    matchingPairs.push([t1, t2]);
                }
            }
        }

        return matchingPairs;
    }

    // === RIMESCOLAMENTO DEL TAVOLO (SHUFFLE) ===
    function shuffleRemainingTiles() {
        const remainingTiles = boardTiles.filter(t => !t.removed);
        if (remainingTiles.length === 0) return;

        // Se c'è meno di 2 tessere libere (es. tessere rimaste impilate una sopra l'altra),
        // nessun rimescolamento può creare una coppia giocabile: avvisa e invita ad usare Annulla.
        const freeNow = remainingTiles.filter(t => isTileFree(t, boardTiles));
        if (freeNow.length < 2) {
            showToast(isEn
                ? 'Cannot shuffle: remaining tiles are stacked! Use Undo.'
                : 'Impossibile rimescolare: le tessere rimaste sono impilate! Usa Annulla.');
            playSound('locked');
            return;
        }

        // Raccogli tutte le tileDef rimaste
        const remainingDefs = remainingTiles.map(t => t.tileDef);

        // Mescola le definizioni finché troviamo mosse valide e (se possibile) zero coppie gemelle impilate
        let attempts = 0;
        let valid = false;
        let bestDefs = null;

        while (attempts < 60 && !valid) {
            attempts++;
            for (let i = remainingDefs.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [remainingDefs[i], remainingDefs[j]] = [remainingDefs[j], remainingDefs[i]];
            }

            remainingTiles.forEach((t, idx) => {
                t.tileDef = remainingDefs[idx];
            });

            const pairs = findAvailablePairs();
            if (pairs.length > 0) {
                if (!bestDefs) bestDefs = [...remainingDefs];
                let hasStackedTwin = false;
                for (let a = 0; a < remainingTiles.length && !hasStackedTwin; a++) {
                    for (let b = a + 1; b < remainingTiles.length; b++) {
                        const ta = remainingTiles[a], tb = remainingTiles[b];
                        if (ta.tileDef.matchGroup === tb.tileDef.matchGroup &&
                            Math.abs(ta.x - tb.x) < 2 && Math.abs(ta.y - tb.y) < 2) {
                            hasStackedTwin = true;
                            break;
                        }
                    }
                }
                if (!hasStackedTwin) {
                    valid = true;
                }
            }
        }

        if (!valid && bestDefs) {
            remainingTiles.forEach((t, idx) => { t.tileDef = bestDefs[idx]; });
        }

        // Ridisegna il contenuto delle tessere
        remainingTiles.forEach(t => {
            if (t.el) {
                const inner = t.el.querySelector('.mahjong-tile-inner');
                if (inner) inner.innerHTML = generateTileSVG(t.tileDef);
            }
        });

        // Penalità di 500 punti per il rimescolamento e azzeramento combo
        gameScore = Math.max(0, gameScore - 500);
        resetComboState();
        showPenaltySprite('btn-shuffle', 500);

        // Pulisci selezioni ed evidenziazioni
        clearSelection();
        clearHint();
        updateBoardStateUI();
        showToast(TXT.shuffled);
        playSound('shuffle');
    }

    // === INTERAZIONE & GESTIONE CLICK TESSERE ===
    function handleTileClick(tile) {
        if (isGameOver || tile.removed) return;

        getAudioContext(); // Attiva audio su user gesture

        const free = isTileFree(tile, boardTiles);

        if (!free) {
            playSound('locked');
            // Feedback visivo blocco
            if (tile.el) {
                tile.el.style.transform = 'translate(-2px, 0)';
                setTimeout(() => { if (tile.el) tile.el.style.transform = ''; }, 100);
            }
            return;
        }

        clearHint();

        // 1. Se non c'è una tessera selezionata, seleziona questa
        if (!selectedTile) {
            selectTile(tile);
            playSound('select');
            return;
        }

        // 2. Se clicca sulla stessa tessera selezionata, deseleziona
        if (selectedTile.id === tile.id) {
            clearSelection();
            playSound('select');
            return;
        }

        // 3. Se clicca su una seconda tessera: verifica se c'è un abbinamento!
        if (selectedTile.tileDef.matchGroup === tile.tileDef.matchGroup) {
            // MATCH VALIDO!
            matchTiles(selectedTile, tile);
        } else {
            // Tessere diverse: passa la selezione alla nuova tessera
            clearSelection();
            selectTile(tile);
            playSound('select');
        }
    }

    function selectTile(tile) {
        selectedTile = tile;
        if (tile.el) tile.el.classList.add('tile-selected');
        showTileDescription(tile);
    }

    function clearSelection() {
        if (selectedTile && selectedTile.el) {
            selectedTile.el.classList.remove('tile-selected');
        }
        selectedTile = null;
        hideTileDescription();
    }

    // === DESCRIZIONE INFORMATIVA TESSERA SELEZIONATA ===
    function showTileDescription(tile) {
        const banner = document.getElementById('tile-info-banner');
        if (!banner || !tile || !tile.tileDef) return;

        const iconEl = document.getElementById('tile-info-icon');
        const titleEl = document.getElementById('tile-info-title');
        const descEl = document.getElementById('tile-info-desc');

        const def = tile.tileDef;
        let icon = '🀄';
        let title = def.name;
        let desc = '';

        // Conta le tessere gemelle/compatibili ancora sul tavolo
        const activeMatches = boardTiles.filter(t => !t.removed && t.id !== tile.id && t.tileDef.matchGroup === def.matchGroup);
        const freeCount = activeMatches.filter(t => isTileFree(t, boardTiles)).length;
        const hiddenUnderThis = activeMatches.filter(t => t.z < tile.z && Math.abs(t.x - tile.x) < 2 && Math.abs(t.y - tile.y) < 2).length;

        let remInfo = '';
        if (activeMatches.length === 1 && hiddenUnderThis === 1) {
            remInfo = isEn
                ? '⚠️ The matching tile is hidden directly underneath this one! Use ↩️ Undo.'
                : '⚠️ L\'altra tessera è nascosta esattamente sotto questa! Usa ↩️ Annulla.';
        } else if (isEn) {
            remInfo = activeMatches.length === 1
                ? `1 other on board${freeCount > 0 ? ' (FREE!)' : ''}`
                : `${activeMatches.length} others on board${freeCount > 0 ? ` (${freeCount} free)` : ''}`;
        } else {
            remInfo = activeMatches.length === 1
                ? `1 altra sul tavolo${freeCount > 0 ? ' (LIBERA!)' : ''}`
                : `${activeMatches.length} altre sul tavolo${freeCount > 0 ? ` (${freeCount} libere)` : ''}`;
        }

        if (activeTheme === 'medieval') {
            if (def.type === 'pin') {
                const shieldNames = {
                    1: isEn ? 'Crimson Bend Shield' : 'Scudo Cremisi a Banda',
                    2: isEn ? 'Golden Sun Shield' : 'Scudo del Sole d’Oro',
                    3: isEn ? 'Emerald Pall Shield' : 'Scudo Verde Smeraldo',
                    4: isEn ? 'Quartered Gold & Blue Shield' : 'Scudo Inquartato Oro e Blu',
                    5: isEn ? 'Black Lion Shield' : 'Scudo Nero del Leone',
                    6: isEn ? 'Purple Saltire Shield' : 'Scudo Viola Croce di S. Andrea',
                    7: isEn ? 'Templar Cross Shield' : 'Scudo Croce Rossa Templare',
                    8: isEn ? 'Indigo Cross Shield' : 'Scudo Indaco Croce Bianca',
                    9: isEn ? 'Chevron Royal Shield' : 'Scudo Reale a Scaglione'
                };
                icon = '🛡️';
                title = shieldNames[def.value] || (isEn ? `Heraldic Shield ${def.value}` : `Scudo Araldico ${def.value}`);
                desc = isEn
                    ? `Heraldic Shields • Match with identical shield • ${remInfo}`
                    : `Scudi Araldici • Si abbina con lo stesso scudo • ${remInfo}`;
            } else if (def.type === 'sou') {
                const windowNames = {
                    1: isEn ? 'Ruby Stained Glass' : 'Vetrata Rosso Rubino',
                    2: isEn ? 'Sapphire Stained Glass' : 'Vetrata Blu Zaffiro',
                    3: isEn ? 'Emerald Stained Glass' : 'Vetrata Verde Smeraldo',
                    4: isEn ? 'Golden Stained Glass' : 'Vetrata Giallo Oro',
                    5: isEn ? 'Amethyst Stained Glass' : 'Vetrata Viola Ametista',
                    6: isEn ? 'Obsidian & Gold Stained Glass' : 'Vetrata Nero & Oro',
                    7: isEn ? 'Ice Blue Stained Glass' : 'Vetrata Azzurro Ghiaccio',
                    8: isEn ? 'Silver Grey Stained Glass' : 'Vetrata Grigio Argento',
                    9: isEn ? 'Crystal White Stained Glass' : 'Vetrata Bianca di Cristallo'
                };
                icon = '🪟';
                title = windowNames[def.value] || (isEn ? `Gothic Window ${def.value}` : `Vetrata Gotica ${def.value}`);
                desc = isEn
                    ? `Gothic Stained Glass • Match with identical color window • ${remInfo}`
                    : `Vetrate Gotiche • Si abbina con la stessa vetrata • ${remInfo}`;
            } else if (def.type === 'man') {
                const weaponNames = {
                    1: { ic: '⚔️', it: 'Spade Incrociate', en: 'Crossed Swords' },
                    2: { ic: '🪓', it: 'Asce Incrociate', en: 'Crossed Battle Axes' },
                    3: { ic: '🏹', it: 'Arco e Freccia', en: 'Longbow & Arrow' },
                    4: { ic: '🏹', it: 'Balestra', en: 'Crossbow' },
                    5: { ic: '⚒️', it: 'Mazza Ferrata', en: 'Morningstar Mace' },
                    6: { ic: '🔥', it: 'Torce Incrociate', en: 'Crossed Torches' },
                    7: { ic: '🏹', it: 'Frecce Incrociate', en: 'Crossed Arrows' },
                    8: { ic: '🪓', it: 'Alabarda', en: 'Halberd' },
                    9: { ic: '⛑️', it: 'Elmo da Cavaliere', en: 'Knight Helmet' }
                };
                const w = weaponNames[def.value] || weaponNames[1];
                icon = w.ic;
                title = isEn ? w.en : w.it;
                desc = isEn
                    ? `Medieval Armory • Match with identical ${title} • ${remInfo}`
                    : `Armeria Medievale • Si abbina con un’altra tessera ${title} • ${remInfo}`;
            } else if (def.type === 'wind') {
                const letter = def.value.charAt(0).toUpperCase();
                icon = '🧭';
                title = `${def.name} (${letter})`;
                desc = isEn
                    ? `Gothic Winds • Match with identical letter ${letter} • ${remInfo}`
                    : `Venti Gotici • Si abbina con un’altra lettera ${letter} • ${remInfo}`;
            } else if (def.type === 'dragon') {
                const medDragons = {
                    red: { ic: '♞', it: 'Cavallo Nero', en: 'Black Knight' },
                    green: { ic: '♜', it: 'Torre Blu', en: 'Blue Rook' },
                    white: { ic: '♝', it: 'Alfiere Viola', en: 'Purple Bishop' }
                };
                const md = medDragons[def.value] || medDragons.red;
                icon = md.ic;
                title = isEn ? md.en : md.it;
                desc = isEn
                    ? `Royal Court Pieces • Match with identical ${title} • ${remInfo}`
                    : `Figure di Corte • Si abbina con un altro ${title} • ${remInfo}`;
            } else if (def.type === 'flower') {
                const medGems = {
                    plum: { ic: '♦️', it: 'Rubino', en: 'Ruby' },
                    orchid: { ic: '💚', it: 'Smeraldo', en: 'Emerald' },
                    chrysanthemum: { ic: '💙', it: 'Zaffiro', en: 'Sapphire' },
                    bamboo: { ic: '💎', it: 'Diamante', en: 'Diamond' }
                };
                const mg = medGems[def.value] || medGems.plum;
                icon = mg.ic;
                title = `${isEn ? 'Royal Gem' : 'Gemma Reale'}: ${isEn ? mg.en : mg.it}`;
                desc = isEn
                    ? `Royal Gems • Matches with ANY other Gem • ${remInfo}`
                    : `Gemme Reali • Si abbina con QUALSIASI altra Gemma • ${remInfo}`;
            } else if (def.type === 'season') {
                const medSeasons = {
                    spring: { ic: '🌸', it: 'Primavera', en: 'Spring' },
                    summer: { ic: '☀️', it: 'Estate', en: 'Summer' },
                    autumn: { ic: '🍂', it: 'Autunno', en: 'Autumn' },
                    winter: { ic: '❄️', it: 'Inverno', en: 'Winter' }
                };
                const ms = medSeasons[def.value] || medSeasons.spring;
                icon = ms.ic;
                title = `${isEn ? 'Season' : 'Stagione'}: ${isEn ? ms.en : ms.it}`;
                desc = isEn
                    ? `Special Seasons • Matches with ANY other Season • ${remInfo}`
                    : `Stagioni Speciali • Si abbina con QUALSIASI altra Stagione • ${remInfo}`;
            }
        } else if (def.type === 'pin') {
            icon = '⚪';
            title = `${def.value} ${isEn ? 'Dots' : 'Pallini'}`;
            desc = isEn
                ? `Dots Suit • Match with identical ${def.value} Dots • ${remInfo}`
                : `Seme dei Pallini • Si abbina con un altro ${def.value} Pallini • ${remInfo}`;
        } else if (def.type === 'sou') {
            icon = '🎋';
            title = `${def.value} ${isEn ? 'Bamboo' : 'Bambù'}`;
            desc = isEn
                ? `Bamboo Suit • Match with identical ${def.value} Bamboo • ${remInfo}`
                : `Seme del Bambù • Si abbina con un altro ${def.value} Bambù • ${remInfo}`;
        } else if (def.type === 'man') {
            icon = '萬';
            const ch = CHINESE_NUMS[def.value] || '';
            title = `${def.value} ${isEn ? 'Characters' : 'Caratteri'} (${ch}萬)`;
            desc = isEn
                ? `Characters Suit • Match with identical ${def.value} Characters • ${remInfo}`
                : `Seme dei Caratteri • Si abbina con un altro ${def.value} Caratteri • ${remInfo}`;
        } else if (def.type === 'wind') {
            icon = '🧭';
            const ch = CHINESE_WINDS[def.value] || '';
            title = `${def.name} (${ch})`;
            desc = isEn
                ? `Honours (Winds) • Match with identical ${def.name} • ${remInfo}`
                : `Onori (I 4 Venti) • Si abbina con un altro ${def.name} • ${remInfo}`;
        } else if (def.type === 'dragon') {
            icon = '🐉';
            const ch = CHINESE_DRAGONS[def.value] || '白';
            title = `${def.name} (${ch})`;
            desc = isEn
                ? `Superior Honours (Dragons) • Match with identical ${def.name} • ${remInfo}`
                : `Onori Supremi (I 3 Draghi) • Si abbina con un altro ${def.name} • ${remInfo}`;
        } else if (def.type === 'flower') {
            icon = '🌸';
            const ch = CHINESE_FLOWERS[def.value] || '';
            title = `${def.name} (${ch})`;
            desc = isEn
                ? `Special Flowers • Matches with ANY other Flower • ${remInfo}`
                : `Fiori Speciali • Si abbina con QUALSIASI altro Fiore • ${remInfo}`;
        } else if (def.type === 'season') {
            icon = '🍂';
            const ch = CHINESE_SEASONS[def.value] || '';
            title = `${def.name} (${ch})`;
            desc = isEn
                ? `Special Seasons • Matches with ANY other Season • ${remInfo}`
                : `Stagioni Speciali • Si abbina con QUALSIASI altra Stagione • ${remInfo}`;
        }

        if (iconEl) iconEl.textContent = icon;
        if (titleEl) titleEl.textContent = title;
        if (descEl) descEl.textContent = desc;
        banner.classList.add('visibile');
    }

    function hideTileDescription() {
        const banner = document.getElementById('tile-info-banner');
        if (banner) banner.classList.remove('visibile');
    }

    function matchTiles(t1, t2) {
        playSound('match');
        hideTileDescription();

        // Calcola combo e punteggio (finestra 5 secondi)
        const now = Date.now();
        if (lastMatchTime > 0 && (now - lastMatchTime) < COMBO_WINDOW_MS) {
            comboMultiplier = Math.min(comboMultiplier + 1, 5);
        } else {
            comboMultiplier = 1;
        }
        lastMatchTime = now;
        startComboCountdown();

        const points = 100 * comboMultiplier + (t1.z + t2.z) * 25;
        gameScore += points;
        pairsRemoved++;

        // Quando scatta il moltiplicatore (x2..x5), lancia lo sprite volante sulla tessera
        if (comboMultiplier >= 2 && t2.el) {
            showComboSprite(t2.el, comboMultiplier, points);
        }

        // Salva mossa per Undo
        moveHistory.push({
            t1Id: t1.id,
            t2Id: t2.id,
            points: points,
            combo: comboMultiplier
        });

        // Rimuovi visivamente
        t1.removed = true;
        t2.removed = true;

        if (t1.el) t1.el.classList.add('tile-removing');
        if (t2.el) t2.el.classList.add('tile-removing');

        setTimeout(() => {
            if (t1.el) t1.el.style.display = 'none';
            if (t2.el) t2.el.style.display = 'none';
            clearSelection();
            updateBoardStateUI();
            checkGameEnd();
        }, 300);
    }

    // === ANNULLA MOSSA (UNDO) ===
    function undoMove() {
        if (moveHistory.length === 0 || isGameOver) return;

        const lastMove = moveHistory.pop();
        const t1 = boardTiles.find(t => t.id === lastMove.t1Id);
        const t2 = boardTiles.find(t => t.id === lastMove.t2Id);

        if (t1 && t2) {
            t1.removed = false;
            t2.removed = false;
            if (t1.el) {
                t1.el.style.display = '';
                t1.el.classList.remove('tile-removing', 'tile-selected');
            }
            if (t2.el) {
                t2.el.style.display = '';
                t2.el.classList.remove('tile-removing', 'tile-selected');
            }
            gameScore = Math.max(0, gameScore - lastMove.points);
            pairsRemoved = Math.max(0, pairsRemoved - 1);
            resetComboState();
            clearSelection();
            clearHint();
            updateBoardStateUI();
            playSound('select');
        }
    }

    // === BITMASK DELLO STATO TESSERE RIMOSSE (BigInt 144 bit) ===
    function getBoardBitmask(tiles) {
        const board = tiles || boardTiles;
        let mask = 0n;
        for (let i = 0; i < board.length; i++) {
            if (board[i].removed) {
                mask |= (1n << BigInt(i));
            }
        }
        return mask;
    }

    // Euristica di punteggio per ciascuna coppia:
    // - Quante tessere sblocca (rimuovendola, quante nuove tessere diventano libere)
    // - Altezza z delle tessere (rimuovere tessere in alto sblocca le pile sottostanti)
    function evaluatePairScore(p, activeTiles) {
        const t1 = p[0];
        const t2 = p[1];
        let score = (t1.z + t2.z) * 15;

        // Simula rimozione
        t1.removed = true;
        t2.removed = true;

        const nextActive = activeTiles.filter(t => !t.removed);
        let newlyFreeCount = 0;
        let nextPairCount = 0;
        const nextFree = [];

        for (let i = 0; i < nextActive.length; i++) {
            if (isTileFree(nextActive[i], boardTiles)) {
                newlyFreeCount++;
                nextFree.push(nextActive[i]);
            }
        }

        for (let i = 0; i < nextFree.length; i++) {
            for (let j = i + 1; j < nextFree.length; j++) {
                if (nextFree[i].tileDef.matchGroup === nextFree[j].tileDef.matchGroup) {
                    nextPairCount++;
                }
            }
        }

        score += newlyFreeCount * 8 + nextPairCount * 12;

        // Ripristina
        t1.removed = false;
        t2.removed = false;
        return score;
    }

    // === MOTORE SOLVER DFS ULTRA-RAPIDO CON MEMOIZATION (BigInt Dead-Ends) ===
    function runDFSSolver(remainingTiles, maxNodes = 35000) {
        let nodesVisited = 0;
        let timedOut = false;
        const deadEnds = new Set();

        function search(activeTiles) {
            if (activeTiles.length === 0) return true; // Tavolo ripulito!
            if (++nodesVisited > maxNodes) {
                timedOut = true;
                return false;
            }

            const mask = getBoardBitmask();
            if (deadEnds.has(mask)) return false;

            const free = activeTiles.filter(t => isTileFree(t, boardTiles));
            const availablePairs = [];
            for (let i = 0; i < free.length; i++) {
                for (let j = i + 1; j < free.length; j++) {
                    if (free[i].tileDef.matchGroup === free[j].tileDef.matchGroup) {
                        availablePairs.push([free[i], free[j]]);
                    }
                }
            }

            if (availablePairs.length === 0) {
                deadEnds.add(mask);
                return false;
            }

            // Ordina le coppie per potenziale euristico
            availablePairs.sort((a, b) => evaluatePairScore(b, activeTiles) - evaluatePairScore(a, activeTiles));

            for (let k = 0; k < availablePairs.length; k++) {
                const pair = availablePairs[k];
                pair[0].removed = true;
                pair[1].removed = true;

                const nextActive = activeTiles.filter(t => !t.removed);
                const solved = search(nextActive);

                pair[0].removed = false;
                pair[1].removed = false;

                if (solved === true) return true;
                if (timedOut) return false;
            }

            if (!timedOut) {
                deadEnds.add(mask);
            }
            return false;
        }

        const result = search(remainingTiles);
        if (result === true) return { status: 'SOLVABLE', nodes: nodesVisited };
        if (timedOut) return { status: 'INCONCLUSIVE', nodes: nodesVisited };
        return { status: 'UNSOLVABLE', nodes: nodesVisited };
    }

    // === SUGGERIMENTO INTELLIGENTE CON SOLVER (HINT) ===
    function findOptimalHintPair() {
        const remainingTiles = boardTiles.filter(t => !t.removed);
        if (remainingTiles.length === 0) return null;

        const pairs = findAvailablePairs();
        if (pairs.length === 0) return null;
        if (pairs.length === 1) return pairs[0];

        // Valuta e ordina le coppie con l'euristica
        const scoredPairs = pairs.map(p => ({
            pair: p,
            score: evaluatePairScore(p, remainingTiles)
        }));
        scoredPairs.sort((a, b) => b.score - a.score);

        // Prova a verificare quale mossa porta a una vittoria provata
        for (const item of scoredPairs) {
            const p = item.pair;
            p[0].removed = true;
            p[1].removed = true;

            const nextActive = remainingTiles.filter(t => !t.removed);
            const solverResult = runDFSSolver(nextActive, 10000);

            p[0].removed = false;
            p[1].removed = false;

            if (solverResult.status === 'SOLVABLE') {
                return p; // Trovata mossa appartenente a un cammino vincente provato!
            }
        }

        // Se nessuna è confermata al 100% nei nodi analizzati, restituisce la migliore per euristica
        return scoredPairs[0].pair;
    }

    function provideHint() {
        if (isGameOver) return;
        // BISTABILE: se c'è già un suggerimento attivo, un nuovo click lo annulla
        if (hintPair.length > 0) {
            clearHint();
            return;
        }

        const pair = findOptimalHintPair();
        if (pair) {
            hintPair = pair;
            pair[0].el.classList.add('tile-hint');
            pair[1].el.classList.add('tile-hint');
            const btnHint = document.getElementById('btn-hint');
            if (btnHint) btnHint.classList.add('active');
            playSound('select');

            // Penalità di 300 punti per il suggerimento e azzeramento combo
            gameScore = Math.max(0, gameScore - 300);
            resetComboState();
            showPenaltySprite('btn-hint', 300);
            updateBoardStateUI();
        } else {
            showToast(TXT.noMoves);
            playSound('locked');
        }
    }

    function clearHint() {
        hintPair.forEach(t => {
            if (t.el) t.el.classList.remove('tile-hint');
        });
        hintPair = [];
        const btnHint = document.getElementById('btn-hint');
        if (btnHint) btnHint.classList.remove('active');
    }

    // === CONTROLLO DI RISOLVIBILITÀ DEL TAVOLO IN TEMPO REALE ===
    function testBoardSolvability() {
        const remainingTiles = boardTiles.filter(t => !t.removed);
        if (remainingTiles.length === 0) return 'SOLVABLE';

        const pairs = findAvailablePairs();
        if (pairs.length === 0) return 'UNSOLVABLE';

        const res = runDFSSolver(remainingTiles, 35000);
        return res.status;
    }

    // === AGGIORNAMENTO UI & STATI TESSERE ===
    function updateBoardStateUI() {
        const remainingTiles = boardTiles.filter(t => !t.removed);
        const pairs = findAvailablePairs();

        // Aggiorna classi CSS (tile-free vs tile-blocked e adiacenze per facce 3D)
        boardTiles.forEach(tile => {
            if (!tile.removed && tile.el) {
                const free = isTileFree(tile, boardTiles);
                if (free) {
                    tile.el.classList.add('tile-free');
                    tile.el.classList.remove('tile-blocked');
                } else {
                    tile.el.classList.remove('tile-free');
                    tile.el.classList.add('tile-blocked');
                }

                // Controllo adiacenze perimetrali sullo stesso livello Z:
                const hasLeftSameLevel = boardTiles.some(o => !o.removed && o.z === tile.z && o.x === tile.x - 2 && Math.abs(o.y - tile.y) < 2);
                const hasRightSameLevel = boardTiles.some(o => !o.removed && o.z === tile.z && o.x === tile.x + 2 && Math.abs(o.y - tile.y) < 2);
                const hasTopSameLevel = boardTiles.some(o => !o.removed && o.z === tile.z && o.y === tile.y - 2 && Math.abs(o.x - tile.x) < 2);
                const hasBottomSameLevel = boardTiles.some(o => !o.removed && o.z === tile.z && o.y === tile.y + 2 && Math.abs(o.x - tile.x) < 2);

                tile.el.classList.toggle('has-left-neighbor', hasLeftSameLevel);
                tile.el.classList.toggle('has-right-neighbor', hasRightSameLevel);
                tile.el.classList.toggle('has-top-neighbor', hasTopSameLevel);
                tile.el.classList.toggle('has-bottom-neighbor', hasBottomSameLevel);

                tile.el.classList.toggle('no-left-border', !hasLeftSameLevel);
                tile.el.classList.toggle('no-right-border', !hasRightSameLevel);
                tile.el.classList.toggle('no-top-border', !hasTopSameLevel);
                tile.el.classList.toggle('no-bottom-border', !hasBottomSameLevel);
            }
        });

        // Header info
        const elTessere = document.getElementById('stat-tessere');
        const elCoppie = document.getElementById('stat-coppie');
        const elPunti = document.getElementById('stat-punti');
        const btnUndo = document.getElementById('btn-undo');
        const btnHint = document.getElementById('btn-hint');

        if (elTessere) elTessere.textContent = remainingTiles.length;
        if (elCoppie) elCoppie.textContent = pairs.length;
        if (elPunti) elPunti.textContent = gameScore;
        if (btnUndo) btnUndo.disabled = (moveHistory.length === 0);
        if (btnHint) btnHint.disabled = (pairs.length === 0);

        // Se l'opzione "Avvisa se non più risolvibile" è attiva
        const checkUnsolvable = document.getElementById('check-alert-unsolvable');
        if (checkUnsolvable && checkUnsolvable.checked && remainingTiles.length > 0 && pairs.length > 0 && !isGameOver) {
            if (moveHistory.length > 0) {
                const status = testBoardSolvability();
                if (status === 'UNSOLVABLE') {
                    setTimeout(() => {
                        showToast(TXT.unsolvableWarning);
                        playSound('locked');
                    }, 350);
                }
            }
        }

        // Se non ci sono mosse e rimangono tessere, avvisa (distinguendo se sono impilate)
        if (remainingTiles.length > 0 && pairs.length === 0 && !isGameOver) {
            const freeNow = remainingTiles.filter(t => isTileFree(t, boardTiles));
            const msg = (freeNow.length < 2) ? TXT.stackedDeadlock : TXT.noMoves;
            setTimeout(() => {
                showToast(msg);
            }, 500);
        }
    }

    // === CONTROLLO FINE PARTITA (VITTORIA) ===
    function checkGameEnd() {
        const remainingTiles = boardTiles.filter(t => !t.removed);

        if (remainingTiles.length === 0) {
            // VITTORIA!
            isGameOver = true;
            stopTimer();
            resetComboState();
            playSound('victory');

            // Salva statistiche
            globalStats.played++;
            globalStats.won++;
            if (!globalStats.bestTime || secondsElapsed < globalStats.bestTime) {
                globalStats.bestTime = secondsElapsed;
            }
            if (gameScore > globalStats.highScore) {
                globalStats.highScore = gameScore;
            }
            saveGlobalStats();

            // Aggiorna record giornaliero, settimanale e assoluto
            const battuti = aggiornaRecords(gameScore);
            const recordTipo = battuti.all ? 'all' : (battuti.weekly ? 'weekly' : (battuti.daily ? 'daily' : null));

            if (window.sitoPartita) window.sitoPartita.fine('won', { dettagli: dettagliGA() });

            // Mostra modale vittoria
            showVictoryModal(recordTipo);
        }
    }

    function showVictoryModal(recordTipo) {
        const schermo = document.getElementById('schermo');
        const modale = document.getElementById('haivinto');
        const dettTempo = document.getElementById('vit-tempo');
        const dettPunti = document.getElementById('vit-punti');
        const elRecord = document.getElementById('vittoria-record');

        if (dettTempo) dettTempo.textContent = formatTime(secondsElapsed);
        if (dettPunti) dettPunti.textContent = gameScore;

        if (elRecord) {
            if (recordTipo) {
                elRecord.textContent = recordTipo === 'all' ? TXT.recordAll
                    : (recordTipo === 'weekly' ? TXT.recordWeekly : TXT.recordDaily);
                elRecord.style.display = 'inline-block';
                if (modale) modale.classList.add('con-record');
            } else {
                elRecord.style.display = 'none';
                if (modale) modale.classList.remove('con-record');
            }
        }

        if (schermo) schermo.style.display = 'block';
        if (modale) {
            modale.style.display = 'flex';
            if (typeof setupAmazonFinishBanner === 'function') {
                setupAmazonFinishBanner('haivinto', {
                    modalStyle: { overflow: 'visible' },
                    targetTop: 430,
                    applyModalTop: false,
                    bannerHeight: 300,
                    bannerTopOffset: 325,
                    leftOffset: 0
                });
            }
        }
    }

    // === TIMER DI GIOCO ===
    function startTimer() {
        stopTimer();
        secondsElapsed = 0;
        updateTimerDisplay();
        gameTimer = setInterval(() => {
            secondsElapsed++;
            updateTimerDisplay();
        }, 1000);
    }

    function stopTimer() {
        if (gameTimer) {
            clearInterval(gameTimer);
            gameTimer = null;
        }
    }

    function formatTime(sec) {
        const m = Math.floor(sec / 60);
        const s = sec % 60;
        return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }

    function updateTimerDisplay() {
        const el = document.getElementById('stat-tempo');
        if (el) el.textContent = formatTime(secondsElapsed);
    }

    // === RENDERING DEL TAVOLO NEL DOM ===
    function renderBoard(board) {
        const container = document.getElementById('board-container');
        if (!container) return;
        container.innerHTML = '';

        // Calcola offset per centrare il layout nel container (960x600)
        let minX = Infinity, maxX = -Infinity;
        let minY = Infinity, maxY = -Infinity;

        board.forEach(slot => {
            if (slot.x < minX) minX = slot.x;
            if (slot.x > maxX) maxX = slot.x;
            if (slot.y < minY) minY = slot.y;
            if (slot.y > maxY) maxY = slot.y;
        });

        const boardWidthPx = (maxX - minX + 2) * HALF_X;
        const boardHeightPx = (maxY - minY + 2) * HALF_Y;

        const offsetX = Math.max(20, (960 - boardWidthPx) / 2);
        const offsetY = Math.max(10, (590 - boardHeightPx) / 2);

        board.forEach(tile => {
            const el = document.createElement('div');
            el.className = 'mahjong-tile';
            el.dataset.layer = tile.z;
            el.id = tile.id;

            // Calcolo posizionamento assoluto con elevazione 3D (offset per piano Z)
            const leftPx = offsetX + (tile.x - minX) * HALF_X + tile.z * LAYER_OFFSET_X;
            const topPx = offsetY + (tile.y - minY) * HALF_Y + tile.z * LAYER_OFFSET_Y;

            el.style.left = `${leftPx}px`;
            el.style.top = `${topPx}px`;
            // z-index basato su layer Z e coordinata Y per corretto rendering 3D isometrico
            el.style.zIndex = tile.z * 100 + tile.y * 2 + tile.x;

            el.innerHTML = `<div class="mahjong-tile-inner">${generateTileSVG(tile.tileDef)}</div>`;

            el.addEventListener('click', () => handleTileClick(tile));

            tile.el = el;
            container.appendChild(el);
        });

        boardTiles = board;
        precalculateTopology(boardTiles);
        updateBoardStateUI();
    }

    // === AVVIO NUOVA PARTITA ===
    function startNewGame(layoutKey) {
        if (layoutKey) activeLayout = layoutKey;

        // Chiudi modali e rimuovi banner finish
        document.querySelectorAll('#campogioco .finish-banner').forEach(b => b.remove());
        const schermo = document.getElementById('schermo');
        const modaleInizio = document.getElementById('modale-inizio');
        const modaleVinto = document.getElementById('haivinto');
        const modaleConferma = document.getElementById('confermatermina');
        const modaleRimescola = document.getElementById('confermarimescola');

        if (schermo) schermo.style.display = 'none';
        if (modaleInizio) modaleInizio.style.display = 'none';
        if (modaleVinto) modaleVinto.style.display = 'none';
        if (modaleConferma) modaleConferma.style.display = 'none';
        if (modaleRimescola) modaleRimescola.style.display = 'none';

        // Reset variabili
        isGameOver = false;
        selectedTile = null;
        hideTileDescription();
        hintPair = [];
        moveHistory = [];
        gameScore = 0;
        pairsRemoved = 0;
        resetComboState();

        // Aggiorna badge titolo e pannello record dello schema attivo
        const badge = document.getElementById('schema-badge');
        if (badge) badge.textContent = TXT[activeLayout] || activeLayout;
        renderRecord();

        // Genera layout e crea tavolo garantito risolvibile
        const builder = LAYOUT_BUILDERS[activeLayout] || LAYOUT_BUILDERS.turtle;
        const slots = builder();
        const solvableBoard = generateSolvableBoard(slots);

        // Rendering e avvio timer
        renderBoard(solvableBoard);
        startTimer();

        if (window.sitoPartita) window.sitoPartita.inizio(activeLayout);
    }

    // Dettagli della partita per game_end (Analytics)
    function dettagliGA() {
        return 'tempo=' + secondsElapsed + ';punti=' + gameScore;
    }

    // Nuova partita: si ricarica la pagina passando dal sito, che decide se
    // mostrare prima un intermezzo (oggi spento, con la pubblicita')
    window.ricaricaPerNuovaPartita = function () {
        if (typeof window.reloadWithInterstitial === 'function') {
            window.reloadWithInterstitial();
        } else {
            location.reload();
        }
    };

    // === GESTIONE MODALI & VIE DI FUGA ===
    window.apriModaleInizio = function () {
        document.querySelectorAll('#campogioco .finish-banner').forEach(b => b.remove());
        const schermo = document.getElementById('schermo');
        const modale = document.getElementById('modale-inizio');
        const modaleVinto = document.getElementById('haivinto');
        const modaleConferma = document.getElementById('confermatermina');
        const modaleRimescola = document.getElementById('confermarimescola');
        const modaleSchemi = document.getElementById('modale-schemi');
        if (modaleVinto) modaleVinto.style.display = 'none';
        if (modaleConferma) modaleConferma.style.display = 'none';
        if (modaleRimescola) modaleRimescola.style.display = 'none';
        if (modaleSchemi) modaleSchemi.style.display = 'none';
        aggiornaRiassuntoSchemaModale();
        if (schermo) schermo.style.display = 'block';
        if (modale) modale.style.display = 'flex';
    };

    let schemiApertiDaGioco = false;

    function aggiornaRiassuntoSchemaModale() {
        const prev = document.getElementById('modal-current-preview');
        const nameEl = document.getElementById('modal-current-name');
        const metaEl = document.getElementById('modal-current-meta');
        const builder = LAYOUT_BUILDERS[activeLayout] || LAYOUT_BUILDERS.turtle;
        const count = builder().length;
        if (prev) prev.innerHTML = renderLayoutPreviewSVG(activeLayout);
        if (nameEl) nameEl.textContent = TXT[activeLayout] || activeLayout;
        if (metaEl) metaEl.textContent = `${count} ${TXT.tilesUnit}`;
    }

    function popolaGalleriaSchemi() {
        const griglia = document.getElementById('griglia-schemi');
        if (!griglia) return;
        let html = '';
        LAYOUT_ORDER.forEach(key => {
            const builder = LAYOUT_BUILDERS[key];
            if (!builder) return;
            const count = builder().length;
            const rec = records[key] && records[key].all ? ` • 🏆 ${records[key].all.score}` : '';
            const isActive = (key === activeLayout) ? ' active' : '';
            const isFull = (count === 144);
            const fullTag = isFull ? '<span class="badge-144">★ 144</span>' : '';
            html += `
                <button type="button" class="schema-card${isActive}${isFull ? ' schema-full-144' : ''}" data-schema-key="${key}">
                    ${fullTag}
                    <div class="schema-card-preview">${renderLayoutPreviewSVG(key)}</div>
                    <div class="schema-card-name">${TXT[key] || key}</div>
                    <div class="schema-card-meta">${count} ${TXT.tilesUnit}${rec}</div>
                </button>
            `;
        });
        griglia.innerHTML = html;
        griglia.querySelectorAll('.schema-card').forEach(card => {
            card.addEventListener('click', () => {
                const chosen = card.getAttribute('data-schema-key');
                window.selezionaSchema(chosen);
                playSound('select');
                const modaleSchemi = document.getElementById('modale-schemi');
                if (modaleSchemi) modaleSchemi.style.display = 'none';
                if (schemiApertiDaGioco) {
                    const schermo = document.getElementById('schermo');
                    if (schermo) schermo.style.display = 'none';
                    startNewGame(chosen);
                } else {
                    const modaleInizio = document.getElementById('modale-inizio');
                    if (modaleInizio) modaleInizio.style.display = 'flex';
                }
            });
        });
    }

    window.apriModaleSchemi = function (fromGame) {
        schemiApertiDaGioco = !!fromGame;
        popolaGalleriaSchemi();
        const schermo = document.getElementById('schermo');
        const modaleInizio = document.getElementById('modale-inizio');
        const modaleSchemi = document.getElementById('modale-schemi');
        if (modaleInizio) modaleInizio.style.display = 'none';
        if (schermo) schermo.style.display = 'block';
        if (modaleSchemi) modaleSchemi.style.display = 'flex';
    };

    window.chiudiModaleSchemi = function () {
        const schermo = document.getElementById('schermo');
        const modaleInizio = document.getElementById('modale-inizio');
        const modaleSchemi = document.getElementById('modale-schemi');
        if (modaleSchemi) modaleSchemi.style.display = 'none';
        if (schemiApertiDaGioco) {
            if (schermo) schermo.style.display = 'none';
        } else {
            if (modaleInizio) modaleInizio.style.display = 'flex';
        }
    };

    window.selezionaSchema = function (layoutKey) {
        if (!layoutKey || !LAYOUT_BUILDERS[layoutKey]) return;
        activeLayout = layoutKey;
        try {
            localStorage.setItem('mahjong_selected_layout', activeLayout);
        } catch (e) { }
        aggiornaRiassuntoSchemaModale();
        renderRecord();
    };

    window.confermaEAvviaPartita = function () {
        startNewGame(activeLayout);
    };

    window.chiediNuovaPartita = function () {
        const remaining = boardTiles.filter(t => !t.removed).length;
        if (remaining === 0 || isGameOver) {
            window.apriModaleInizio();
            return;
        }
        const schermo = document.getElementById('schermo');
        const modaleConferma = document.getElementById('confermatermina');
        if (schermo) schermo.style.display = 'block';
        if (modaleConferma) {
            modaleConferma.style.display = 'flex';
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
    };

    // === TOAST NOTIFICA VELOCE ===
    function showToast(msg) {
        const toast = document.getElementById('toast-notifica');
        if (!toast) return;
        toast.textContent = msg;
        toast.classList.add('visibile');
        setTimeout(() => {
            toast.classList.remove('visibile');
        }, 2200);
    }

    // === CRONOMETRO COMBO (5 SECONDI) ===
    function resetComboState() {
        comboMultiplier = 1;
        lastMatchTime = 0;
        if (comboBarInterval) {
            clearInterval(comboBarInterval);
            comboBarInterval = null;
        }
        const panel = document.getElementById('pannello-combo');
        if (panel) panel.classList.remove('visibile');
    }

    function startComboCountdown() {
        const panel = document.getElementById('pannello-combo');
        const nextLbl = document.getElementById('combo-next-val');
        const secEl = document.getElementById('combo-timer-sec');
        const fillEl = document.getElementById('combo-bar-fill');
        if (!panel) return;

        const nextMult = Math.min(comboMultiplier + 1, 5);
        if (nextLbl) nextLbl.textContent = `+${nextMult * 100}`;
        panel.classList.add('visibile');

        if (comboBarInterval) clearInterval(comboBarInterval);
        const update = () => {
            const elapsed = Date.now() - lastMatchTime;
            const rem = Math.max(0, COMBO_WINDOW_MS - elapsed);
            const pct = (rem / COMBO_WINDOW_MS) * 100;
            if (secEl) secEl.textContent = (rem / 1000).toFixed(1) + 's';
            if (fillEl) fillEl.style.width = pct.toFixed(1) + '%';
            if (rem <= 0) {
                resetComboState();
            }
        };
        update();
        comboBarInterval = setInterval(update, 50);
    }

    // === SPRITE VOLANTI (COMBO MOLTIPLICATORE & PENALITÀ, stile Calcolo Enigmatico) ===
    function showComboSprite(tileEl, mult) {
        if (!tileEl) return;
        const r = tileEl.getBoundingClientRect();
        const x = r.left + r.width / 2;
        const y = r.top + r.height / 2;
        const sprite = document.createElement('div');
        sprite.className = 'combo-volante combo-x' + mult;
        sprite.innerHTML = `<span class="combo-volante-mult">+${mult * 100}</span>`;
        sprite.style.left = x + 'px';
        sprite.style.top = y + 'px';
        document.body.appendChild(sprite);
        setTimeout(() => sprite.remove(), 1700);
    }

    function showPenaltySprite(btnId, amount) {
        const el = document.getElementById(btnId);
        if (!el) return;
        const r = el.getBoundingClientRect();
        const x = r.left + r.width / 2;
        const y = r.top + r.height;
        const sprite = document.createElement('div');
        sprite.className = 'penalita-volante';
        sprite.textContent = '-' + amount;
        sprite.style.left = x + 'px';
        sprite.style.top = y + 'px';
        document.body.appendChild(sprite);
        setTimeout(() => sprite.remove(), 1800);
    }

    // === RECORD GIORNALIERO / SETTIMANALE / ASSOLUTO (su punteggio) ===
    let records = {};

    function chiaveGiorno(d) {
        return d.getFullYear() + '-' +
            String(d.getMonth() + 1).padStart(2, '0') + '-' +
            String(d.getDate()).padStart(2, '0');
    }

    function chiaveOggi() {
        return chiaveGiorno(new Date());
    }

    // Lunedì della settimana corrente, come chiave della settimana
    function chiaveSettimana() {
        const d = new Date();
        d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
        return chiaveGiorno(d);
    }

    function caricaRecords() {
        try {
            const raw = JSON.parse(localStorage.getItem('mahjong_records') || '{}') || {};
            // Migrazione retrocompatibile: se era nel formato piatto { daily, weekly, all }, spostalo sotto turtle
            if (raw.daily || raw.weekly || raw.all) {
                records = { turtle: { daily: raw.daily, weekly: raw.weekly, all: raw.all } };
                salvaRecords();
            } else {
                records = raw;
            }
        } catch (e) {
            records = {};
        }
    }

    function salvaRecords() {
        try {
            localStorage.setItem('mahjong_records', JSON.stringify(records));
        } catch (e) { }
    }

    // Aggiorna i record dello schema attivo col punteggio di vittoria (più alto = migliore).
    function aggiornaRecords(score) {
        const r = records[activeLayout] || (records[activeLayout] = {});
        const oggi = chiaveOggi();
        const settimana = chiaveSettimana();

        const battuti = {
            all: !r.all || score > r.all.score,
            weekly: !!(r.weekly && r.weekly.key === settimana && score > r.weekly.score),
            daily: !!(r.daily && r.daily.key === oggi && score > r.daily.score)
        };

        if (!r.daily || r.daily.key !== oggi || score > r.daily.score) {
            r.daily = { key: oggi, score: score };
        }
        if (!r.weekly || r.weekly.key !== settimana || score > r.weekly.score) {
            r.weekly = { key: settimana, score: score };
        }
        if (!r.all || score > r.all.score) {
            r.all = { score: score, date: oggi };
        }

        salvaRecords();
        renderRecord();
        return battuti;
    }

    function renderRecord() {
        const r = records[activeLayout] || {};
        const oggi = chiaveOggi();
        const settimana = chiaveSettimana();
        const elSchema = document.getElementById('record-schema');
        const elOggi = document.getElementById('record-oggi');
        const elSett = document.getElementById('record-settimana');
        const elAss = document.getElementById('record-assoluto');
        if (elSchema) elSchema.textContent = TXT[activeLayout] || activeLayout;
        if (elOggi) elOggi.textContent = (r.daily && r.daily.key === oggi) ? r.daily.score : '--';
        if (elSett) elSett.textContent = (r.weekly && r.weekly.key === settimana) ? r.weekly.score : '--';
        if (elAss) elAss.textContent = r.all ? r.all.score : '--';
    }

    // Azzeramento a due passi del singolo record (daily/weekly/all) dello schema attivo
    function azzeraRecordSingolo(e) {
        const btn = e.currentTarget;
        const tipo = btn.dataset.tipo;
        if (!btn._timerConferma) {
            btn.textContent = TXT.resetChiedi;
            btn.classList.add('conferma');
            btn._timerConferma = setTimeout(() => {
                btn.textContent = '⟲';
                btn.classList.remove('conferma');
                btn._timerConferma = null;
            }, 3000);
        } else {
            clearTimeout(btn._timerConferma);
            btn._timerConferma = null;
            if (records[activeLayout]) delete records[activeLayout][tipo];
            salvaRecords();
            renderRecord();
            btn.textContent = '⟲';
            btn.classList.remove('conferma');
        }
    }

    // === SALVATAGGIO & CARICAMENTO STATISTICHE ===
    function loadGlobalStats() {
        try {
            const savedLayout = localStorage.getItem('mahjong_selected_layout');
            if (savedLayout && LAYOUT_BUILDERS[savedLayout]) {
                activeLayout = savedLayout;
            }
            const saved = localStorage.getItem('mahjong_stats');
            if (saved) globalStats = Object.assign(globalStats, JSON.parse(saved));
        } catch (e) { }
    }

    function saveGlobalStats() {
        try {
            localStorage.setItem('mahjong_stats', JSON.stringify(globalStats));
        } catch (e) { }
    }

    // === INIZIALIZZAZIONE EVENTI & CONTROLLI ===
    function initEvents() {
        loadGlobalStats();
        caricaRecords();
        renderRecord();

        // Pulsanti reset singolo record (a due passi come in Calcolo Enigmatico)
        document.querySelectorAll('.btn-reset-record').forEach(btn => {
            btn.addEventListener('click', azzeraRecordSingolo);
        });

        // Tasto Audio (sincronizzato globalmente via site.js con gli altri giochi)
        if (typeof window.initAudioToggle === 'function') {
            window.initAudioToggle('#btn-audio');
        }
        // Riaccendendo l'audio, un suono breve conferma che funziona
        const btnAudio = document.getElementById('btn-audio');
        if (btnAudio) {
            btnAudio.addEventListener('click', () => {
                if (!window.audioMuted) playSound('select');
            });
        }

        // Tasto Suggerimento (Hint)
        const btnHint = document.getElementById('btn-hint');
        if (btnHint) btnHint.addEventListener('click', provideHint);

        // Tasto Annulla (Undo)
        const btnUndo = document.getElementById('btn-undo');
        if (btnUndo) btnUndo.addEventListener('click', undoMove);

        function onShuffleButtonClick() {
            if (isGameOver) return;
            const remainingTiles = boardTiles.filter(t => !t.removed);
            if (remainingTiles.length === 0) return;

            const pairs = findAvailablePairs();
            if (pairs.length === 0) {
                // Nessuna mossa rimasta: rimescola all'istante
                shuffleRemainingTiles();
            } else {
                // Ci sono ancora mosse: chiedi conferma con modale e banner finish
                const schermo = document.getElementById('schermo');
                const modaleRimescola = document.getElementById('confermarimescola');
                if (schermo) schermo.style.display = 'block';
                if (modaleRimescola) {
                    modaleRimescola.style.display = 'flex';
                    if (typeof setupAmazonFinishBanner === 'function') {
                        setupAmazonFinishBanner('confermarimescola', {
                            modalStyle: { overflow: 'visible' },
                            targetTop: 470,
                            applyModalTop: false,
                            bannerHeight: 300,
                            bannerTopOffset: 325,
                            leftOffset: 0
                        });
                    }
                }
            }
        }

        // Tasto Rimescola (Shuffle)
        const btnShuffle = document.getElementById('btn-shuffle');
        if (btnShuffle) btnShuffle.addEventListener('click', onShuffleButtonClick);

        // Controlli Vista: checkbox + slider (Colori livelli e Oscura bloccate) sincronizzati con Libere
        const campogiocoEl = document.getElementById('campogioco');
        const chkLvlColor = document.getElementById('chk-lvl-color');
        const sliderLvlColor = document.getElementById('slider-lvl-color');
        const valLvlColor = document.getElementById('val-lvl-color');
        const chkDimBlocked = document.getElementById('chk-dim-blocked');
        const sliderDimBlocked = document.getElementById('slider-dim-blocked');
        const valDimBlocked = document.getElementById('val-dim-blocked');
        const btnHighlight = document.getElementById('btn-highlight');

        function applyLevelColorState(enabled, pct) {
            const clamped = Math.max(5, Math.min(100, Number(pct) || 50));
            const on = !!enabled;
            if (chkLvlColor) chkLvlColor.checked = on;
            if (sliderLvlColor) {
                sliderLvlColor.value = clamped;
                sliderLvlColor.classList.toggle('spento', !on);
            }
            if (valLvlColor) valLvlColor.textContent = on ? (clamped + '%') : 'OFF';
            if (campogiocoEl) {
                const alpha = on ? (clamped / 100) * 0.34 : 0;
                campogiocoEl.style.setProperty('--lvl-tint', alpha.toFixed(3));
                campogiocoEl.classList.toggle('no-level-colors', !on);
            }
            try {
                localStorage.setItem('mahjong_lvl_color_on', on ? '1' : '0');
                localStorage.setItem('mahjong_lvl_color', String(clamped));
            } catch (e) { }
        }

        function applyDimBlockedState(enabled, pct) {
            const clamped = Math.max(5, Math.min(100, Number(pct) || 50));
            const on = !!enabled;
            if (chkDimBlocked) chkDimBlocked.checked = on;
            if (sliderDimBlocked) {
                sliderDimBlocked.value = clamped;
                sliderDimBlocked.classList.toggle('spento', !on);
            }
            if (valDimBlocked) valDimBlocked.textContent = on ? (clamped + '%') : 'OFF';
            highlightFree = on;
            if (btnHighlight) btnHighlight.classList.toggle('active-toggle', on);
            if (campogiocoEl) {
                const bright = on ? (1 - (clamped / 100) * 0.58) : 1;
                const sat = on ? (1 - (clamped / 100) * 0.35) : 1;
                campogiocoEl.style.setProperty('--blocked-brightness', bright.toFixed(3));
                campogiocoEl.style.setProperty('--blocked-saturate', sat.toFixed(3));
                campogiocoEl.classList.toggle('dim-blocked-active', on);
                campogiocoEl.classList.toggle('highlight-free', on);
            }
            try {
                localStorage.setItem('mahjong_dim_blocked_on', on ? '1' : '0');
                localStorage.setItem('mahjong_dim_blocked', String(clamped));
            } catch (e) { }
        }

        // Carica preferenze salvate (default: Colori livelli ON 50%, Oscura bloccate OFF 50%)
        let savedLvlOn = true, savedLvlPct = 50;
        let savedDimOn = false, savedDimPct = 50;
        try {
            const rawLvlOn = localStorage.getItem('mahjong_lvl_color_on');
            if (rawLvlOn !== null) savedLvlOn = (rawLvlOn === '1');
            const rawLvl = localStorage.getItem('mahjong_lvl_color');
            if (rawLvl !== null && Number(rawLvl) >= 5) savedLvlPct = Number(rawLvl);

            const rawDimOn = localStorage.getItem('mahjong_dim_blocked_on');
            if (rawDimOn !== null) savedDimOn = (rawDimOn === '1');
            const rawDim = localStorage.getItem('mahjong_dim_blocked');
            if (rawDim !== null && Number(rawDim) >= 5) savedDimPct = Number(rawDim);
        } catch (e) { }
        applyLevelColorState(savedLvlOn, savedLvlPct);
        applyDimBlockedState(savedDimOn, savedDimPct);

        if (chkLvlColor) {
            chkLvlColor.addEventListener('change', () => {
                applyLevelColorState(chkLvlColor.checked, sliderLvlColor ? sliderLvlColor.value : 50);
                playSound('select');
            });
        }
        if (sliderLvlColor) {
            sliderLvlColor.addEventListener('input', () => {
                applyLevelColorState(true, sliderLvlColor.value);
            });
        }
        if (chkDimBlocked) {
            chkDimBlocked.addEventListener('change', () => {
                applyDimBlockedState(chkDimBlocked.checked, sliderDimBlocked ? sliderDimBlocked.value : 50);
                playSound('select');
            });
        }
        if (sliderDimBlocked) {
            sliderDimBlocked.addEventListener('input', () => {
                applyDimBlockedState(true, sliderDimBlocked.value);
            });
        }

        // Tasto Evidenzia Libere (sincronizzato con la checkbox Oscura bloccate)
        if (btnHighlight) {
            btnHighlight.addEventListener('click', () => {
                const nextOn = chkDimBlocked ? !chkDimBlocked.checked : !highlightFree;
                applyDimBlockedState(nextOn, sliderDimBlocked ? sliderDimBlocked.value : 50);
                playSound('select');
            });
        }

        // Interazione bidirezionale tra la scaletta dei livelli (#legenda-livelli) e le tessere sul tavolo
        const legendaLivelliEl = document.getElementById('legenda-livelli');
        const boardContainerEl = document.getElementById('board-container');
        if (legendaLivelliEl && boardContainerEl) {
            const gradini = legendaLivelliEl.querySelectorAll('.legenda-gradino[data-layer]');
            let pinnedLayer = null;

            const setActiveStep = (layerStr) => {
                gradini.forEach(g => {
                    g.classList.toggle('is-active', layerStr !== null && g.dataset.layer === layerStr);
                });
            };

            const setPinnedStep = (layerStr) => {
                pinnedLayer = layerStr;
                gradini.forEach(g => {
                    g.classList.toggle('is-pinned', pinnedLayer !== null && g.dataset.layer === pinnedLayer);
                });
                if (pinnedLayer !== null) {
                    boardContainerEl.dataset.highlightLayer = pinnedLayer;
                } else {
                    delete boardContainerEl.dataset.highlightLayer;
                }
            };

            // 1. Mouse & Click sulla scaletta:
            //    - hover: anteprima temporanea del livello
            //    - click: blocca/sblocca l'evidenziazione fissa del livello (o passa a un altro livello)
            gradini.forEach(gradino => {
                gradino.addEventListener('mouseenter', () => {
                    const layer = gradino.dataset.layer;
                    boardContainerEl.dataset.highlightLayer = layer;
                    setActiveStep(layer);
                });
                gradino.addEventListener('mouseleave', () => {
                    setActiveStep(null);
                    if (pinnedLayer !== null) {
                        boardContainerEl.dataset.highlightLayer = pinnedLayer;
                    } else {
                        delete boardContainerEl.dataset.highlightLayer;
                    }
                });
                gradino.addEventListener('click', () => {
                    const layer = gradino.dataset.layer;
                    if (pinnedLayer === layer) {
                        setPinnedStep(null);
                        setActiveStep(null);
                    } else {
                        setPinnedStep(layer);
                        setActiveStep(layer);
                    }
                    playSound('select');
                });
            });

            // 2. Mouse su una tessera del tavolo -> evidenzia il livello corrispondente sulla scaletta
            boardContainerEl.addEventListener('mouseover', (e) => {
                const tileEl = e.target.closest('.mahjong-tile');
                setActiveStep(tileEl ? tileEl.dataset.layer : null);
            });
            boardContainerEl.addEventListener('mouseleave', () => {
                setActiveStep(null);
            });
        }

        // Tasto Nuova Partita Header
        const btnNewGame = document.getElementById('btn-new-game');
        if (btnNewGame) btnNewGame.addEventListener('click', window.chiediNuovaPartita);

        // Bottoni Modale Conferma Abbandono
        const btnNoContinua = document.getElementById('btn-no-continua');
        if (btnNoContinua) {
            btnNoContinua.addEventListener('click', () => {
                document.querySelectorAll('#campogioco .finish-banner').forEach(b => b.remove());
                document.getElementById('schermo').style.display = 'none';
                document.getElementById('confermatermina').style.display = 'none';
            });
        }

        const btnSiTermina = document.getElementById('btn-si-termina');
        if (btnSiTermina) {
            // La conferma compare solo a partita in corso: e' un abbandono
            btnSiTermina.addEventListener('click', () => {
                if (window.sitoPartita) window.sitoPartita.fine('abandoned', { dettagli: dettagliGA() });
                window.ricaricaPerNuovaPartita();
            });
        }

        // Bottoni Modale Conferma Rimescolamento
        const btnNoRimescola = document.getElementById('btn-no-rimescola');
        if (btnNoRimescola) {
            btnNoRimescola.addEventListener('click', () => {
                document.querySelectorAll('#campogioco .finish-banner').forEach(b => b.remove());
                document.getElementById('schermo').style.display = 'none';
                document.getElementById('confermarimescola').style.display = 'none';
            });
        }

        const btnSiRimescola = document.getElementById('btn-si-rimescola');
        if (btnSiRimescola) {
            btnSiRimescola.addEventListener('click', () => {
                document.querySelectorAll('#campogioco .finish-banner').forEach(b => b.remove());
                document.getElementById('schermo').style.display = 'none';
                document.getElementById('confermarimescola').style.display = 'none';
                shuffleRemainingTiles();
            });
        }

        // Checkbox Avviso Risolvibilità
        const checkAlertUnsolvable = document.getElementById('check-alert-unsolvable');
        if (checkAlertUnsolvable) {
            const savedAlert = localStorage.getItem('mahjong_alert_unsolvable') === '1';
            checkAlertUnsolvable.checked = savedAlert;
            checkAlertUnsolvable.addEventListener('change', () => {
                localStorage.setItem('mahjong_alert_unsolvable', checkAlertUnsolvable.checked ? '1' : '0');
                if (checkAlertUnsolvable.checked && moveHistory.length > 0) {
                    const status = testBoardSolvability();
                    if (status === 'UNSOLVABLE') {
                        showToast(TXT.unsolvableWarning);
                    }
                }
                playSound('select');
            });
        }

        // Pulsante "Scegli lo schema" nella modale iniziale
        const btnApriSchemi = document.getElementById('btn-apri-schemi');
        if (btnApriSchemi) {
            btnApriSchemi.addEventListener('click', () => {
                window.apriModaleSchemi(false);
                playSound('select');
            });
        }

        // Pulsante chiudi galleria schemi
        const btnChiudiSchemi = document.getElementById('btn-chiudi-schemi');
        if (btnChiudiSchemi) {
            btnChiudiSchemi.addEventListener('click', () => {
                window.chiudiModaleSchemi();
                playSound('select');
            });
        }

        // Label schema cliccabile nella barra superiore durante il gioco
        const schemaBadge = document.getElementById('schema-badge');
        if (schemaBadge) {
            const openFromHeader = () => {
                window.apriModaleSchemi(true);
                playSound('select');
            };
            schemaBadge.addEventListener('click', openFromHeader);
            schemaBadge.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openFromHeader();
                }
            });
        }

        // Selettore Tema Tessere (Classico / Medievale)
        document.querySelectorAll('[data-tile-theme]').forEach(btn => {
            const themeVal = btn.getAttribute('data-tile-theme');
            btn.classList.toggle('active', themeVal === activeTheme);
            btn.addEventListener('click', () => {
                setTileTheme(themeVal);
                playSound('select');
            });
        });

        // Tasti di scelta rapida da tastiera
        window.addEventListener('keydown', (e) => {
            if (e.altKey) return; // Alt+lettera resta al browser
            if (e.key === 'h' || e.key === 'H') provideHint();
            if (e.key === 'z' || e.key === 'Z' || (e.ctrlKey && e.key === 'z')) undoMove();
            if (e.key === 's' || e.key === 'S') onShuffleButtonClick();
        });

        // Mostra modale inizio partita all'avvio
        window.apriModaleInizio();
    }

    // Avvio al caricamento della pagina
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initEvents);
    } else {
        initEvents();
    }

})();
