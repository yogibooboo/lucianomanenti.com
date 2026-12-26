// memory-temi.js -- 8 categorie di tessere SVG vettoriali per il Memory (18 icone ciascuna).
// Ogni categoria e' autosufficiente per tutti i livelli (Facile 6, Normale 12, Difficile 18 coppie).

(function () {
    'use strict';

    // Helper per incorniciare le bandiere senza clipPath con id duplicabili
    function bandiera(id, contenuto) {
        return '<svg viewBox="0 0 64 64" aria-hidden="true">' +
            '<svg x="4" y="13" width="56" height="38" viewBox="4 13 56 38">' + contenuto + '</svg>' +
            '<rect x="4" y="13" width="56" height="38" rx="2" fill="none" stroke="#334155" stroke-width="2.2"/>' +
            '</svg>';
    }

    // ── 1. MISTO (le 18 illustrazioni originali) ─────────────────────────
    var MISTO = [
        {
            id: 'sole', nome: { it: 'Sole', en: 'Sun' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<g stroke="#f59e0b" stroke-width="4" stroke-linecap="round">' +
                 '<line x1="32" y1="5" x2="32" y2="13"/><line x1="32" y1="51" x2="32" y2="59"/>' +
                 '<line x1="5" y1="32" x2="13" y2="32"/><line x1="51" y1="32" x2="59" y2="32"/>' +
                 '<line x1="12.9" y1="12.9" x2="18.6" y2="18.6"/><line x1="45.4" y1="45.4" x2="51.1" y2="51.1"/>' +
                 '<line x1="51.1" y1="12.9" x2="45.4" y2="18.6"/><line x1="18.6" y1="45.4" x2="12.9" y2="51.1"/>' +
                 '</g>' +
                 '<circle cx="32" cy="32" r="14" fill="#fbbf24" stroke="#d97706" stroke-width="2.5"/>' +
                 '<circle cx="27" cy="27" r="4" fill="#fef3c7" opacity="0.7"/></svg>'
        },
        {
            id: 'luna', nome: { it: 'Luna', en: 'Moon' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<circle cx="32" cy="32" r="26" fill="#1e2959"/>' +
                 '<path d="M38 14a18 18 0 1 0 12 31 15 15 0 1 1-12-31z" fill="#fde047" stroke="#eab308" stroke-width="1.5"/>' +
                 '<polygon points="44,15 45.7,19.3 50.3,19.6 46.8,22.6 47.9,27 44,24.5 40.1,27 41.2,22.6 37.7,19.6 42.3,19.3" fill="#fef08a"/>' +
                 '<circle cx="50" cy="33" r="2.2" fill="#fef9c3"/></svg>'
        },
        {
            id: 'mela', nome: { it: 'Mela', en: 'Apple' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M32 18c-2-6 1-10 5-11" fill="none" stroke="#78350f" stroke-width="3.2" stroke-linecap="round"/>' +
                 '<path d="M34 14c6-5 13-3 13 2-5 4-10 3-13-2z" fill="#22c55e" stroke="#15803d" stroke-width="1.5"/>' +
                 '<path d="M32 20c-8-4-20 1-20 15 0 13 9 23 16 23 3 0 4-2 4-2s1 2 4 2c7 0 16-10 16-23 0-14-12-19-20-15z" fill="#ef4444" stroke="#b91c1c" stroke-width="2.2"/>' +
                 '<path d="M21 29c-2 4-2 9 0 12" fill="none" stroke="#fecaca" stroke-width="3" stroke-linecap="round" opacity="0.8"/></svg>'
        },
        {
            id: 'ciliegie', nome: { it: 'Ciliegie', en: 'Cherries' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M22 40C24 24 31 15 36 10c4 8 8 18 8 30" fill="none" stroke="#15803d" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
                 '<path d="M36 10c7-3 14 0 15 5-6 3-12 1-15-5z" fill="#4ade80" stroke="#15803d" stroke-width="1.6"/>' +
                 '<circle cx="21" cy="44" r="12" fill="#dc2626" stroke="#991b1b" stroke-width="2"/>' +
                 '<circle cx="43" cy="46" r="12" fill="#e11d48" stroke="#9f1239" stroke-width="2"/>' +
                 '<circle cx="17" cy="40" r="3" fill="#fecdd3" opacity="0.8"/><circle cx="39" cy="42" r="3" fill="#fecdd3" opacity="0.8"/></svg>'
        },
        {
            id: 'fragola', nome: { it: 'Fragola', en: 'Strawberry' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M32 58c-9 0-20-16-20-29 0-9 7-13 20-13s20 4 20 13c0 13-11 29-20 29z" fill="#f43f5e" stroke="#be123c" stroke-width="2.2"/>' +
                 '<path d="M18 19l8-6 6 5 6-5 8 6-6 3-8-2-8 2z" fill="#22c55e" stroke="#15803d" stroke-width="1.6" stroke-linejoin="round"/>' +
                 '<path d="M32 13V7" stroke="#15803d" stroke-width="3" stroke-linecap="round"/>' +
                 '<g fill="#fef08a"><circle cx="24" cy="28" r="1.8"/><circle cx="32" cy="27" r="1.8"/><circle cx="40" cy="28" r="1.8"/>' +
                 '<circle cx="22" cy="37" r="1.8"/><circle cx="32" cy="36" r="1.8"/><circle cx="42" cy="37" r="1.8"/>' +
                 '<circle cx="27" cy="46" r="1.8"/><circle cx="37" cy="46" r="1.8"/></g></svg>'
        },
        {
            id: 'fiore', nome: { it: 'Fiore', en: 'Flower' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<g fill="#ec4899" stroke="#be185d" stroke-width="2">' +
                 '<circle cx="32" cy="15" r="10"/><circle cx="48" cy="27" r="10"/><circle cx="42" cy="46" r="10"/>' +
                 '<circle cx="22" cy="46" r="10"/><circle cx="16" cy="27" r="10"/></g>' +
                 '<circle cx="32" cy="32" r="10" fill="#facc15" stroke="#ca8a04" stroke-width="2.2"/>' +
                 '<circle cx="29" cy="29" r="3" fill="#fef9c3" opacity="0.8"/></svg>'
        },
        {
            id: 'albero', nome: { it: 'Albero', en: 'Tree' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<rect x="27" y="42" width="10" height="16" rx="2" fill="#92400e" stroke="#78350f" stroke-width="2"/>' +
                 '<polygon points="32,6 14,28 22,28 11,44 53,44 42,28 50,28" fill="#16a34a" stroke="#14532d" stroke-width="2.2" stroke-linejoin="round"/>' +
                 '<polygon points="32,12 21,26 43,26" fill="#22c55e" opacity="0.65"/></svg>'
        },
        {
            id: 'fungo', nome: { it: 'Fungo', en: 'Mushroom' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M24 34h16l3 20c0 2-2 4-5 4H26c-3 0-5-2-5-4l3-20z" fill="#fef3c7" stroke="#b45309" stroke-width="2.2"/>' +
                 '<path d="M8 35C8 18 19 8 32 8s24 10 24 27c0 3-3 4-7 4H15c-4 0-7-1-7-4z" fill="#dc2626" stroke="#991b1b" stroke-width="2.2"/>' +
                 '<circle cx="22" cy="24" r="4.5" fill="#ffffff"/><circle cx="35" cy="18" r="5" fill="#ffffff"/>' +
                 '<circle cx="45" cy="28" r="4" fill="#ffffff"/><circle cx="29" cy="31" r="3" fill="#ffffff"/></svg>'
        },
        {
            id: 'farfalla', nome: { it: 'Farfalla', en: 'Butterfly' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M32 30C22 10 6 12 8 27c1 8 10 10 17 8-8 3-12 12-6 18 5 5 13-2 13-14" fill="#0ea5e9" stroke="#0369a1" stroke-width="2.2" stroke-linejoin="round"/>' +
                 '<path d="M32 30c10-20 26-18 24-3-1 8-10 10-17 8 8 3 12 12 6 18-5 5-13-2-13-14" fill="#0ea5e9" stroke="#0369a1" stroke-width="2.2" stroke-linejoin="round"/>' +
                 '<circle cx="19" cy="24" r="4.5" fill="#fbbf24"/><circle cx="45" cy="24" r="4.5" fill="#fbbf24"/>' +
                 '<circle cx="22" cy="43" r="3" fill="#7dd3fc"/><circle cx="42" cy="43" r="3" fill="#7dd3fc"/>' +
                 '<rect x="29.5" y="20" width="5" height="28" rx="2.5" fill="#1e293b"/>' +
                 '<path d="M30 21c-2-5-5-8-8-8M34 21c2-5 5-8 8-8" fill="none" stroke="#1e293b" stroke-width="2" stroke-linecap="round"/></svg>'
        },
        {
            id: 'pesce', nome: { it: 'Pesce', en: 'Fish' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<polygon points="44,32 58,19 58,45" fill="#f97316" stroke="#c2410c" stroke-width="2.2" stroke-linejoin="round"/>' +
                 '<path d="M8 32c6-13 18-17 29-14 6 2 10 8 11 14-1 6-5 12-11 14-11 3-23-1-29-14z" fill="#fb923c" stroke="#c2410c" stroke-width="2.2"/>' +
                 '<path d="M27 18c-3 8-3 20 0 28" fill="none" stroke="#fff7ed" stroke-width="5"/>' +
                 '<path d="M38 20c-2 7-2 17 0 24" fill="none" stroke="#fff7ed" stroke-width="4"/>' +
                 '<circle cx="18" cy="29" r="3.2" fill="#1e293b"/><circle cx="17" cy="28" r="1.1" fill="#ffffff"/>' +
                 '<circle cx="11" cy="18" r="2.5" fill="#38bdf8" opacity="0.8"/></svg>'
        },
        {
            id: 'gatto', nome: { it: 'Gatto', en: 'Cat' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<polygon points="14,28 16,10 29,20" fill="#f59e0b" stroke="#b45309" stroke-width="2.2" stroke-linejoin="round"/>' +
                 '<polygon points="50,28 48,10 35,20" fill="#f59e0b" stroke="#b45309" stroke-width="2.2" stroke-linejoin="round"/>' +
                 '<polygon points="17,24 18,14 25,20" fill="#fda4af"/><polygon points="47,24 46,14 39,20" fill="#fda4af"/>' +
                 '<ellipse cx="32" cy="37" rx="20" ry="17" fill="#fbbf24" stroke="#b45309" stroke-width="2.2"/>' +
                 '<circle cx="24" cy="34" r="3" fill="#1e293b"/><circle cx="40" cy="34" r="3" fill="#1e293b"/>' +
                 '<polygon points="29,40 35,40 32,44" fill="#f43f5e"/>' +
                 '<path d="M27 46c2 2 5 2 5-1 0 3 3 3 5 1" fill="none" stroke="#78350f" stroke-width="2" stroke-linecap="round"/>' +
                 '<g stroke="#78350f" stroke-width="1.8" stroke-linecap="round">' +
                 '<line x1="8" y1="36" x2="18" y2="38"/><line x1="8" y1="42" x2="18" y2="41"/>' +
                 '<line x1="56" y1="36" x2="46" y2="38"/><line x1="56" y1="42" x2="46" y2="41"/></g></svg>'
        },
        {
            id: 'coccinella', nome: { it: 'Coccinella', en: 'Ladybug' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<g stroke="#1e293b" stroke-width="2.5" stroke-linecap="round">' +
                 '<line x1="12" y1="26" x2="20" y2="30"/><line x1="10" y1="38" x2="19" y2="38"/><line x1="14" y1="49" x2="22" y2="45"/>' +
                 '<line x1="52" y1="26" x2="44" y2="30"/><line x1="54" y1="38" x2="45" y2="38"/><line x1="50" y1="49" x2="42" y2="45"/></g>' +
                 '<circle cx="32" cy="18" r="9" fill="#1e293b"/>' +
                 '<ellipse cx="32" cy="37" rx="17" ry="18" fill="#ef4444" stroke="#991b1b" stroke-width="2.2"/>' +
                 '<line x1="32" y1="19" x2="32" y2="55" stroke="#1e293b" stroke-width="2.5"/>' +
                 '<circle cx="24" cy="31" r="3.2" fill="#1e293b"/><circle cx="40" cy="31" r="3.2" fill="#1e293b"/>' +
                 '<circle cx="23" cy="43" r="3.2" fill="#1e293b"/><circle cx="41" cy="43" r="3.2" fill="#1e293b"/>' +
                 '<circle cx="29" cy="15" r="1.5" fill="#fff"/><circle cx="35" cy="15" r="1.5" fill="#fff"/></svg>'
        },
        {
            id: 'barca', nome: { it: 'Barca a vela', en: 'Sailboat' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<line x1="31" y1="10" x2="31" y2="44" stroke="#78350f" stroke-width="3" stroke-linecap="round"/>' +
                 '<polygon points="31,11 13,39 31,39" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.8" stroke-linejoin="round"/>' +
                 '<polygon points="33,15 50,39 33,39" fill="#ef4444" stroke="#b91c1c" stroke-width="1.8" stroke-linejoin="round"/>' +
                 '<path d="M10 43h44l-6 10H16z" fill="#92400e" stroke="#78350f" stroke-width="2" stroke-linejoin="round"/>' +
                 '<path d="M6 54c5-3 9-3 14 0s9 3 14 0 9-3 14 0 9 3 10 0" fill="none" stroke="#0284c7" stroke-width="3.5" stroke-linecap="round"/></svg>'
        },
        {
            id: 'razzo', nome: { it: 'Razzo', en: 'Rocket' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M26 47c0 6 6 11 6 11s6-5 6-11z" fill="#f97316"/>' +
                 '<path d="M29 47c0 4 3 7 3 7s3-3 3-7z" fill="#fde047"/>' +
                 '<polygon points="22,36 12,48 22,46" fill="#ef4444" stroke="#b91c1c" stroke-width="1.8" stroke-linejoin="round"/>' +
                 '<polygon points="42,36 52,48 42,46" fill="#ef4444" stroke="#b91c1c" stroke-width="1.8" stroke-linejoin="round"/>' +
                 '<path d="M32 7c9 8 11 20 10 39H22c-1-19 1-31 10-39z" fill="#e2e8f0" stroke="#475569" stroke-width="2.2" stroke-linejoin="round"/>' +
                 '<path d="M26 16h12C36 12 34 9 32 7c-2 2-4 5-6 9z" fill="#ef4444"/>' +
                 '<circle cx="32" cy="28" r="6" fill="#38bdf8" stroke="#0369a1" stroke-width="2"/></svg>'
        },
        {
            id: 'ombrello', nome: { it: 'Ombrello', en: 'Umbrella' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M32 9v41a6 6 0 0 1-12 0" fill="none" stroke="#78350f" stroke-width="3.4" stroke-linecap="round"/>' +
                 '<path d="M8 34C8 19 19 11 32 11s24 8 24 23c-4-3-8-3-12 0-4-3-8-3-12 0-4-3-8-3-12 0-4-3-8-3-12 0z" fill="#8b5cf6" stroke="#5b21b6" stroke-width="2.2" stroke-linejoin="round"/>' +
                 '<path d="M20 34c1-13 5-23 12-23s11 10 12 23c-4-3-8-3-12 0-4-3-8-3-12 0z" fill="#facc15" stroke="#5b21b6" stroke-width="1.8" stroke-linejoin="round"/></svg>'
        },
        {
            id: 'corona', nome: { it: 'Corona', en: 'Crown' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<polygon points="10,48 8,20 22,31 32,14 42,31 56,20 54,48" fill="#facc15" stroke="#b45309" stroke-width="2.4" stroke-linejoin="round"/>' +
                 '<rect x="10" y="46" width="44" height="7" rx="2.5" fill="#eab308" stroke="#b45309" stroke-width="2"/>' +
                 '<circle cx="8" cy="18" r="3.2" fill="#fde047" stroke="#b45309" stroke-width="1.6"/>' +
                 '<circle cx="32" cy="12" r="3.6" fill="#fde047" stroke="#b45309" stroke-width="1.6"/>' +
                 '<circle cx="56" cy="18" r="3.2" fill="#fde047" stroke="#b45309" stroke-width="1.6"/>' +
                 '<circle cx="32" cy="37" r="4" fill="#ef4444" stroke="#991b1b" stroke-width="1.4"/>' +
                 '<circle cx="20" cy="39" r="3" fill="#22c55e" stroke="#15803d" stroke-width="1.3"/>' +
                 '<circle cx="44" cy="39" r="3" fill="#3b82f6" stroke="#1d4ed8" stroke-width="1.3"/></svg>'
        },
        {
            id: 'diamante', nome: { it: 'Diamante', en: 'Diamond' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<polygon points="18,12 46,12 58,26 32,55 6,26" fill="#38bdf8" stroke="#0369a1" stroke-width="2.4" stroke-linejoin="round"/>' +
                 '<polygon points="18,12 46,12 40,26 24,26" fill="#bae6fd"/>' +
                 '<polygon points="24,26 40,26 32,55" fill="#0284c7" opacity="0.55"/>' +
                 '<line x1="6" y1="26" x2="58" y2="26" stroke="#0369a1" stroke-width="2"/>' +
                 '<line x1="18" y1="12" x2="24" y2="26" stroke="#0369a1" stroke-width="1.8"/>' +
                 '<line x1="46" y1="12" x2="40" y2="26" stroke="#0369a1" stroke-width="1.8"/>' +
                 '<line x1="24" y1="26" x2="32" y2="55" stroke="#0369a1" stroke-width="1.8"/>' +
                 '<line x1="40" y1="26" x2="32" y2="55" stroke="#0369a1" stroke-width="1.8"/></svg>'
        },
        {
            id: 'musica', nome: { it: 'Nota musicale', en: 'Music Note' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M24 44V16l26-6v28" fill="none" stroke="#7c3aed" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>' +
                 '<polygon points="24,16 50,10 50,18 24,24" fill="#8b5cf6"/>' +
                 '<ellipse cx="19" cy="46" rx="8" ry="6" transform="rotate(-18 19 46)" fill="#a855f7" stroke="#6d28d9" stroke-width="2"/>' +
                 '<ellipse cx="45" cy="40" rx="8" ry="6" transform="rotate(-18 45 40)" fill="#a855f7" stroke="#6d28d9" stroke-width="2"/></svg>'
        }
    ];

    // ── 2. ANIMALI (18 animali) ──────────────────────────────────────────
    var ANIMALI = [
        MISTO[10], // gatto
        {
            id: 'cane', nome: { it: 'Cane', en: 'Dog' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<ellipse cx="14" cy="32" rx="7" ry="15" transform="rotate(14 14 32)" fill="#92400e" stroke="#78350f" stroke-width="2"/>' +
                 '<ellipse cx="50" cy="32" rx="7" ry="15" transform="rotate(-14 50 32)" fill="#92400e" stroke="#78350f" stroke-width="2"/>' +
                 '<circle cx="32" cy="34" r="18" fill="#d97706" stroke="#78350f" stroke-width="2.2"/>' +
                 '<ellipse cx="32" cy="42" rx="10" ry="8" fill="#fef3c7"/>' +
                 '<circle cx="24" cy="30" r="3" fill="#1e293b"/><circle cx="40" cy="30" r="3" fill="#1e293b"/>' +
                 '<ellipse cx="32" cy="39" rx="4.5" ry="3" fill="#1e293b"/>' +
                 '<path d="M27 45c2 3 8 3 10 0" fill="none" stroke="#78350f" stroke-width="2" stroke-linecap="round"/></svg>'
        },
        {
            id: 'volpe', nome: { it: 'Volpe', en: 'Fox' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<polygon points="12,30 14,10 29,22" fill="#ea580c" stroke="#9a3412" stroke-width="2" stroke-linejoin="round"/>' +
                 '<polygon points="52,30 50,10 35,22" fill="#ea580c" stroke="#9a3412" stroke-width="2" stroke-linejoin="round"/>' +
                 '<polygon points="16,25 17,15 24,21" fill="#1e293b"/><polygon points="48,25 47,15 40,21" fill="#1e293b"/>' +
                 '<polygon points="10,32 32,18 54,32 32,54" fill="#f97316" stroke="#9a3412" stroke-width="2.2" stroke-linejoin="round"/>' +
                 '<polygon points="10,32 24,38 32,54" fill="#fff7ed"/><polygon points="54,32 40,38 32,54" fill="#fff7ed"/>' +
                 '<circle cx="24" cy="33" r="2.8" fill="#1e293b"/><circle cx="40" cy="33" r="2.8" fill="#1e293b"/>' +
                 '<circle cx="32" cy="51" r="3.5" fill="#1e293b"/></svg>'
        },
        {
            id: 'orso', nome: { it: 'Orso', en: 'Bear' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<circle cx="16" cy="18" r="8" fill="#92400e" stroke="#451a03" stroke-width="2"/>' +
                 '<circle cx="48" cy="18" r="8" fill="#92400e" stroke="#451a03" stroke-width="2"/>' +
                 '<circle cx="16" cy="18" r="4" fill="#d97706"/><circle cx="48" cy="18" r="4" fill="#d97706"/>' +
                 '<circle cx="32" cy="36" r="20" fill="#a16207" stroke="#451a03" stroke-width="2.2"/>' +
                 '<ellipse cx="32" cy="43" rx="9" ry="7" fill="#fde68a"/>' +
                 '<circle cx="24" cy="32" r="2.8" fill="#1e293b"/><circle cx="40" cy="32" r="2.8" fill="#1e293b"/>' +
                 '<ellipse cx="32" cy="40" rx="4" ry="2.8" fill="#1e293b"/>' +
                 '<path d="M28 45c2 2 6 2 8 0" fill="none" stroke="#451a03" stroke-width="2" stroke-linecap="round"/></svg>'
        },
        {
            id: 'panda', nome: { it: 'Panda', en: 'Panda' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<circle cx="16" cy="18" r="8" fill="#1e293b"/><circle cx="48" cy="18" r="8" fill="#1e293b"/>' +
                 '<circle cx="32" cy="36" r="20" fill="#ffffff" stroke="#1e293b" stroke-width="2.2"/>' +
                 '<ellipse cx="23" cy="34" rx="6" ry="7" transform="rotate(-18 23 34)" fill="#1e293b"/>' +
                 '<ellipse cx="41" cy="34" rx="6" ry="7" transform="rotate(18 41 34)" fill="#1e293b"/>' +
                 '<circle cx="24" cy="33" r="2" fill="#ffffff"/><circle cx="40" cy="33" r="2" fill="#ffffff"/>' +
                 '<ellipse cx="32" cy="43" rx="4" ry="2.8" fill="#1e293b"/>' +
                 '<path d="M27 48c2 2 8 2 10 0" fill="none" stroke="#1e293b" stroke-width="2" stroke-linecap="round"/></svg>'
        },
        {
            id: 'coniglio', nome: { it: 'Coniglio', en: 'Rabbit' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<ellipse cx="23" cy="18" rx="5.5" ry="13" transform="rotate(-8 23 18)" fill="#f8fafc" stroke="#94a3b8" stroke-width="2"/>' +
                 '<ellipse cx="41" cy="18" rx="5.5" ry="13" transform="rotate(8 41 18)" fill="#f8fafc" stroke="#94a3b8" stroke-width="2"/>' +
                 '<ellipse cx="23" cy="19" rx="2.5" ry="8" transform="rotate(-8 23 19)" fill="#fda4af"/>' +
                 '<ellipse cx="41" cy="19" rx="2.5" ry="8" transform="rotate(8 41 19)" fill="#fda4af"/>' +
                 '<circle cx="32" cy="40" r="17" fill="#f8fafc" stroke="#94a3b8" stroke-width="2.2"/>' +
                 '<circle cx="25" cy="37" r="2.8" fill="#1e293b"/><circle cx="39" cy="37" r="2.8" fill="#1e293b"/>' +
                 '<polygon points="29,43 35,43 32,46" fill="#f43f5e"/>' +
                 '<path d="M27 49c2 2 5 1 5-2 0 3 3 4 5 2" fill="none" stroke="#64748b" stroke-width="1.8" stroke-linecap="round"/></svg>'
        },
        {
            id: 'gufo', nome: { it: 'Gufo', en: 'Owl' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M16 14l8 6h16l8-6 2 34c0 6-8 10-18 10s-18-4-18-10z" fill="#7c2d12" stroke="#431407" stroke-width="2.2" stroke-linejoin="round"/>' +
                 '<ellipse cx="32" cy="44" rx="11" ry="10" fill="#fed7aa"/>' +
                 '<circle cx="23" cy="29" r="8" fill="#fef3c7" stroke="#431407" stroke-width="2"/>' +
                 '<circle cx="41" cy="29" r="8" fill="#fef3c7" stroke="#431407" stroke-width="2"/>' +
                 '<circle cx="23" cy="29" r="3.5" fill="#1e293b"/><circle cx="41" cy="29" r="3.5" fill="#1e293b"/>' +
                 '<polygon points="29,34 35,34 32,41" fill="#f59e0b" stroke="#b45309" stroke-width="1.5"/></svg>'
        },
        {
            id: 'rana', nome: { it: 'Rana', en: 'Frog' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<circle cx="19" cy="21" r="8.5" fill="#22c55e" stroke="#15803d" stroke-width="2"/>' +
                 '<circle cx="45" cy="21" r="8.5" fill="#22c55e" stroke="#15803d" stroke-width="2"/>' +
                 '<ellipse cx="32" cy="39" rx="22" ry="16" fill="#22c55e" stroke="#15803d" stroke-width="2.2"/>' +
                 '<circle cx="19" cy="21" r="5" fill="#ffffff"/><circle cx="45" cy="21" r="5" fill="#ffffff"/>' +
                 '<circle cx="19" cy="21" r="2.5" fill="#1e293b"/><circle cx="45" cy="21" r="2.5" fill="#1e293b"/>' +
                 '<circle cx="19" cy="39" r="3.5" fill="#fca5a5" opacity="0.7"/><circle cx="45" cy="39" r="3.5" fill="#fca5a5" opacity="0.7"/>' +
                 '<path d="M21 43c5 6 17 6 22 0" fill="none" stroke="#14532d" stroke-width="2.6" stroke-linecap="round"/></svg>'
        },
        MISTO[9], // pesce
        {
            id: 'polpo', nome: { it: 'Polpo', en: 'Octopus' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M16 40c-6 4-8 10-4 14M24 42c-2 7-1 12 3 14M40 42c2 7 1 12-3 14M48 40c6 4 8 10 4 14M32 42v15" fill="none" stroke="#a855f7" stroke-width="5" stroke-linecap="round"/>' +
                 '<circle cx="32" cy="27" r="18" fill="#c084fc" stroke="#7e22ce" stroke-width="2.2"/>' +
                 '<circle cx="25" cy="27" r="3.5" fill="#ffffff"/><circle cx="39" cy="27" r="3.5" fill="#ffffff"/>' +
                 '<circle cx="25" cy="27" r="1.8" fill="#1e293b"/><circle cx="39" cy="27" r="1.8" fill="#1e293b"/>' +
                 '<path d="M27 35c3 2.5 7 2.5 10 0" fill="none" stroke="#581c87" stroke-width="2" stroke-linecap="round"/></svg>'
        },
        {
            id: 'tartaruga', nome: { it: 'Tartaruga', en: 'Turtle' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<circle cx="51" cy="36" r="7" fill="#4ade80" stroke="#15803d" stroke-width="2"/>' +
                 '<circle cx="53" cy="34" r="1.6" fill="#1e293b"/>' +
                 '<rect x="16" y="42" width="7" height="10" rx="3" fill="#4ade80" stroke="#15803d" stroke-width="2"/>' +
                 '<rect x="36" y="42" width="7" height="10" rx="3" fill="#4ade80" stroke="#15803d" stroke-width="2"/>' +
                 '<path d="M10 43c0-15 9-24 20-24s20 9 20 24z" fill="#15803d" stroke="#14532d" stroke-width="2.2"/>' +
                 '<polygon points="30,23 21,31 24,41 36,41 39,31" fill="#22c55e" stroke="#14532d" stroke-width="1.6"/></svg>'
        },
        {
            id: 'balena', nome: { it: 'Balena', en: 'Whale' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M30 22c0-7-5-11-9-11M30 22c0-7 5-11 9-11" fill="none" stroke="#38bdf8" stroke-width="2.8" stroke-linecap="round"/>' +
                 '<path d="M8 38c0-12 10-18 24-18 11 0 18 6 20 15l8-8-2 13 4 7-12-2c-4 5-11 8-20 8-13 0-22-5-22-15z" fill="#0284c7" stroke="#075985" stroke-width="2.2" stroke-linejoin="round"/>' +
                 '<path d="M10 45c6 3 14 4 22 3" fill="none" stroke="#bae6fd" stroke-width="3" stroke-linecap="round"/>' +
                 '<circle cx="20" cy="35" r="2.6" fill="#1e293b"/><circle cx="19.3" cy="34.3" r="0.9" fill="#ffffff"/></svg>'
        },
        MISTO[8],  // farfalla
        {
            id: 'ape', nome: { it: 'Ape', en: 'Bee' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<ellipse cx="25" cy="19" rx="9" ry="12" transform="rotate(-24 25 19)" fill="#e0f2fe" stroke="#38bdf8" stroke-width="2"/>' +
                 '<ellipse cx="39" cy="19" rx="9" ry="12" transform="rotate(24 39 19)" fill="#e0f2fe" stroke="#38bdf8" stroke-width="2"/>' +
                 '<ellipse cx="32" cy="38" rx="18" ry="13" fill="#facc15" stroke="#854d0e" stroke-width="2.2"/>' +
                 '<rect x="26" y="26" width="5" height="24" fill="#1e293b"/>' +
                 '<rect x="36" y="26" width="5" height="24" fill="#1e293b"/>' +
                 '<circle cx="19" cy="36" r="2.2" fill="#1e293b"/>' +
                 '<polygon points="50,38 57,38 50,41" fill="#1e293b"/></svg>'
        },
        MISTO[11], // coccinella
        {
            id: 'pinguino', nome: { it: 'Pinguino', en: 'Penguin' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<ellipse cx="24" cy="55" rx="6" ry="3.5" fill="#f97316"/><ellipse cx="40" cy="55" rx="6" ry="3.5" fill="#f97316"/>' +
                 '<ellipse cx="32" cy="34" rx="17" ry="22" fill="#1e293b" stroke="#0f172a" stroke-width="2"/>' +
                 '<ellipse cx="32" cy="38" rx="11" ry="15" fill="#ffffff"/>' +
                 '<circle cx="26" cy="23" r="2.6" fill="#ffffff"/><circle cx="38" cy="23" r="2.6" fill="#ffffff"/>' +
                 '<circle cx="26" cy="23" r="1.3" fill="#0f172a"/><circle cx="38" cy="23" r="1.3" fill="#0f172a"/>' +
                 '<polygon points="28,28 36,28 32,34" fill="#f97316"/></svg>'
        },
        {
            id: 'leone', nome: { it: 'Leone', en: 'Lion' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<circle cx="32" cy="32" r="24" fill="#b45309" stroke="#78350f" stroke-width="2.5" stroke-dasharray="7 4"/>' +
                 '<circle cx="32" cy="32" r="21" fill="#d97706"/>' +
                 '<circle cx="32" cy="34" r="15" fill="#fcd34d" stroke="#b45309" stroke-width="2"/>' +
                 '<circle cx="26" cy="31" r="2.5" fill="#1e293b"/><circle cx="38" cy="31" r="2.5" fill="#1e293b"/>' +
                 '<polygon points="29,37 35,37 32,41" fill="#78350f"/>' +
                 '<path d="M27 43c2 2 5 1 5-2 0 3 3 4 5 2" fill="none" stroke="#78350f" stroke-width="2" stroke-linecap="round"/></svg>'
        },
        {
            id: 'pulcino', nome: { it: 'Pulcino', en: 'Chick' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M26 51v6M38 51v6" stroke="#ea580c" stroke-width="3" stroke-linecap="round"/>' +
                 '<circle cx="32" cy="35" r="18" fill="#fde047" stroke="#ca8a04" stroke-width="2.2"/>' +
                 '<path d="M30 17c-2-5 2-8 4-5 2-4 6-2 4 3" fill="none" stroke="#ca8a04" stroke-width="2.5" stroke-linecap="round"/>' +
                 '<circle cx="25" cy="32" r="2.8" fill="#1e293b"/><circle cx="39" cy="32" r="2.8" fill="#1e293b"/>' +
                 '<polygon points="28,37 36,37 32,43" fill="#f97316" stroke="#c2410c" stroke-width="1.4"/></svg>'
        }
    ];

    // ── 3. FRUTTA E NATURA (18 soggetti) ─────────────────────────────────
    var NATURA = [
        MISTO[2], // mela
        MISTO[3], // ciliegie
        MISTO[4], // fragola
        {
            id: 'limone', nome: { it: 'Limone', en: 'Lemon' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M12 38C10 26 22 14 38 14c8 0 14 4 15 11 1 13-11 25-27 25-8 0-13-4-14-12z" fill="#fde047" stroke="#ca8a04" stroke-width="2.2"/>' +
                 '<path d="M40 14c4-6 11-7 13-2-4 4-9 4-13 2z" fill="#22c55e" stroke="#15803d" stroke-width="1.5"/>' +
                 '<path d="M22 28c4-5 10-8 16-8" fill="none" stroke="#fef9c3" stroke-width="3" stroke-linecap="round"/></svg>'
        },
        {
            id: 'anguria', nome: { it: 'Anguria', en: 'Watermelon' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M7 26a25 25 0 0 0 50 0z" fill="#16a34a" stroke="#14532d" stroke-width="2.2" stroke-linejoin="round"/>' +
                 '<path d="M11 26a21 21 0 0 0 42 0z" fill="#fef3c7"/>' +
                 '<path d="M14 26a18 18 0 0 0 36 0z" fill="#ef4444"/>' +
                 '<g fill="#1e293b"><circle cx="24" cy="32" r="2"/><circle cx="32" cy="36" r="2"/><circle cx="40" cy="32" r="2"/>' +
                 '<circle cx="28" cy="40" r="1.8"/><circle cx="36" cy="40" r="1.8"/></g></svg>'
        },
        {
            id: 'uva', nome: { it: 'Uva', en: 'Grapes' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M32 16V8" stroke="#78350f" stroke-width="3" stroke-linecap="round"/>' +
                 '<path d="M33 12c6-4 12-2 13 3-5 3-10 2-13-3z" fill="#22c55e" stroke="#15803d" stroke-width="1.5"/>' +
                 '<g fill="#8b5cf6" stroke="#5b21b6" stroke-width="1.8">' +
                 '<circle cx="23" cy="24" r="7"/><circle cx="32" cy="24" r="7"/><circle cx="41" cy="24" r="7"/>' +
                 '<circle cx="27" cy="34" r="7"/><circle cx="37" cy="34" r="7"/>' +
                 '<circle cx="32" cy="44" r="7"/><circle cx="32" cy="52" r="5.5"/></g></svg>'
        },
        {
            id: 'banana', nome: { it: 'Banana', en: 'Banana' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M46 12c4 18-6 36-32 40 10 4 26 2 35-9 8-10 7-23 2-32z" fill="#facc15" stroke="#a16207" stroke-width="2.2" stroke-linejoin="round"/>' +
                 '<path d="M46 12l4-3" stroke="#78350f" stroke-width="3.5" stroke-linecap="round"/>' +
                 '<path d="M44 22c-2 11-10 20-21 24" fill="none" stroke="#fef9c3" stroke-width="2.5" stroke-linecap="round"/></svg>'
        },
        {
            id: 'pera', nome: { it: 'Pera', en: 'Pear' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M32 14V8" stroke="#78350f" stroke-width="3" stroke-linecap="round"/>' +
                 '<path d="M33 11c5-4 11-2 11 3-5 2-9 1-11-3z" fill="#22c55e" stroke="#15803d" stroke-width="1.4"/>' +
                 '<path d="M32 14c6 0 9 7 10 14 2 7 7 10 7 17 0 8-7 13-17 13s-17-5-17-13c0-7 5-10 7-17 1-7 4-14 10-14z" fill="#a3e635" stroke="#4d7c0f" stroke-width="2.2"/>' +
                 '<path d="M23 39c-1 5 1 9 4 11" fill="none" stroke="#ecfccb" stroke-width="3" stroke-linecap="round"/></svg>'
        },
        {
            id: 'arancia', nome: { it: 'Arancia', en: 'Orange' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<circle cx="32" cy="36" r="20" fill="#f97316" stroke="#c2410c" stroke-width="2.2"/>' +
                 '<path d="M32 16V10" stroke="#78350f" stroke-width="3" stroke-linecap="round"/>' +
                 '<path d="M33 13c6-5 13-3 14 2-6 4-11 3-14-2z" fill="#22c55e" stroke="#15803d" stroke-width="1.5"/>' +
                 '<circle cx="24" cy="29" r="3.5" fill="#fed7aa" opacity="0.7"/></svg>'
        },
        {
            id: 'ananas', nome: { it: 'Ananas', en: 'Pineapple' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M32 22L22 8l8 6 2-8 2 8 8-6-10 14z" fill="#16a34a" stroke="#14532d" stroke-width="1.8" stroke-linejoin="round"/>' +
                 '<ellipse cx="32" cy="40" rx="15" ry="18" fill="#f59e0b" stroke="#b45309" stroke-width="2.2"/>' +
                 '<path d="M21 30l22 20M43 30L21 50M18 40h28" stroke="#b45309" stroke-width="1.6" opacity="0.7"/></svg>'
        },
        MISTO[5], // fiore
        {
            id: 'girasole', nome: { it: 'Girasole', en: 'Sunflower' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<g fill="#facc15" stroke="#ca8a04" stroke-width="1.5">' +
                 '<ellipse cx="32" cy="11" rx="5" ry="9"/><ellipse cx="32" cy="53" rx="5" ry="9"/>' +
                 '<ellipse cx="11" cy="32" rx="9" ry="5"/><ellipse cx="53" cy="32" rx="9" ry="5"/>' +
                 '<ellipse cx="17" cy="17" rx="5" ry="9" transform="rotate(-45 17 17)"/>' +
                 '<ellipse cx="47" cy="47" rx="5" ry="9" transform="rotate(-45 47 47)"/>' +
                 '<ellipse cx="47" cy="17" rx="5" ry="9" transform="rotate(45 47 17)"/>' +
                 '<ellipse cx="17" cy="47" rx="5" ry="9" transform="rotate(45 17 47)"/></g>' +
                 '<circle cx="32" cy="32" r="13" fill="#78350f" stroke="#451a03" stroke-width="2"/>' +
                 '<circle cx="28" cy="29" r="1.5" fill="#fbbf24"/><circle cx="36" cy="29" r="1.5" fill="#fbbf24"/><circle cx="32" cy="35" r="1.5" fill="#fbbf24"/></svg>'
        },
        {
            id: 'tulipano', nome: { it: 'Tulipano', en: 'Tulip' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<line x1="32" y1="36" x2="32" y2="57" stroke="#15803d" stroke-width="3.5" stroke-linecap="round"/>' +
                 '<path d="M32 50c-9-2-14-7-15-13 7 1 12 5 15 13z" fill="#22c55e" stroke="#15803d" stroke-width="1.5"/>' +
                 '<path d="M18 14l8 7 6-11 6 11 8-7v14c0 9-6 14-14 14s-14-5-14-14z" fill="#f43f5e" stroke="#be123c" stroke-width="2.2" stroke-linejoin="round"/></svg>'
        },
        MISTO[6], // albero
        MISTO[7], // fungo
        {
            id: 'quadrifoglio', nome: { it: 'Quadrifoglio', en: 'Clover' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M32 34c0 12 4 19 10 22" fill="none" stroke="#15803d" stroke-width="3.5" stroke-linecap="round"/>' +
                 '<g fill="#22c55e" stroke="#15803d" stroke-width="2">' +
                 '<circle cx="32" cy="19" r="10"/><circle cx="32" cy="43" r="10"/>' +
                 '<circle cx="20" cy="31" r="10"/><circle cx="44" cy="31" r="10"/></g>' +
                 '<circle cx="32" cy="31" r="4" fill="#86efac"/></svg>'
        },
        {
            id: 'cactus', nome: { it: 'Cactus', en: 'Cactus' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<rect x="26" y="12" width="12" height="44" rx="6" fill="#16a34a" stroke="#14532d" stroke-width="2.2"/>' +
                 '<path d="M26 36h-8a4 4 0 0 1-4-4V22a4 4 0 0 1 8 0v8h4" fill="#16a34a" stroke="#14532d" stroke-width="2.2"/>' +
                 '<path d="M38 30h8a4 4 0 0 0 4-4v-8a4 4 0 0 0-8 0v6h-4" fill="#16a34a" stroke="#14532d" stroke-width="2.2"/>' +
                 '<circle cx="32" cy="10" r="4" fill="#f43f5e"/></svg>'
        },
        {
            id: 'foglia', nome: { it: 'Foglia d\'acero', en: 'Maple Leaf' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M32 7l5 12 11-4-4 11 12 4-10 8 4 8-14-3-4 13-4-13-14 3 4-8-10-8 12-4-4-11 11 4z" fill="#ea580c" stroke="#9a3412" stroke-width="2" stroke-linejoin="round"/>' +
                 '<line x1="32" y1="26" x2="32" y2="57" stroke="#7c2d12" stroke-width="2.6" stroke-linecap="round"/></svg>'
        }
    ];

    // ── 4. BANDIERE (18 bandiere ben distinguibili) ──────────────────────
    var BANDIERE = [
        { id: 'italia', nome: { it: 'Italia', en: 'Italy' },
          svg: bandiera('it', '<rect x="4" y="13" width="19" height="38" fill="#16a34a"/><rect x="23" y="13" width="18" height="38" fill="#ffffff"/><rect x="41" y="13" width="19" height="38" fill="#dc2626"/>') },
        { id: 'francia', nome: { it: 'Francia', en: 'France' },
          svg: bandiera('fr', '<rect x="4" y="13" width="19" height="38" fill="#1d4ed8"/><rect x="23" y="13" width="18" height="38" fill="#ffffff"/><rect x="41" y="13" width="19" height="38" fill="#dc2626"/>') },
        { id: 'germania', nome: { it: 'Germania', en: 'Germany' },
          svg: bandiera('de', '<rect x="4" y="13" width="56" height="13" fill="#111827"/><rect x="4" y="26" width="56" height="12" fill="#dc2626"/><rect x="4" y="38" width="56" height="13" fill="#facc15"/>') },
        { id: 'spagna', nome: { it: 'Spagna', en: 'Spain' },
          svg: bandiera('es', '<rect x="4" y="13" width="56" height="10" fill="#dc2626"/><rect x="4" y="23" width="56" height="18" fill="#facc15"/><rect x="4" y="41" width="56" height="10" fill="#dc2626"/><rect x="15" y="26" width="8" height="11" rx="2" fill="#b91c1c" stroke="#78350f" stroke-width="1"/>') },
        { id: 'svizzera', nome: { it: 'Svizzera', en: 'Switzerland' },
          svg: bandiera('ch', '<rect x="4" y="13" width="56" height="38" fill="#dc2626"/><rect x="28" y="20" width="8" height="24" fill="#ffffff"/><rect x="20" y="28" width="24" height="8" fill="#ffffff"/>') },
        { id: 'giappone', nome: { it: 'Giappone', en: 'Japan' },
          svg: bandiera('jp', '<rect x="4" y="13" width="56" height="38" fill="#ffffff"/><circle cx="32" cy="32" r="11" fill="#dc2626"/>') },
        { id: 'svezia', nome: { it: 'Svezia', en: 'Sweden' },
          svg: bandiera('se', '<rect x="4" y="13" width="56" height="38" fill="#0284c7"/><rect x="19" y="13" width="7" height="38" fill="#facc15"/><rect x="4" y="28.5" width="56" height="7" fill="#facc15"/>') },
        { id: 'norvegia', nome: { it: 'Norvegia', en: 'Norway' },
          svg: bandiera('no', '<rect x="4" y="13" width="56" height="38" fill="#dc2626"/><rect x="18" y="13" width="10" height="38" fill="#ffffff"/><rect x="4" y="27" width="56" height="10" fill="#ffffff"/><rect x="20" y="13" width="6" height="38" fill="#1e3a8a"/><rect x="4" y="29" width="56" height="6" fill="#1e3a8a"/>') },
        { id: 'grecia', nome: { it: 'Grecia', en: 'Greece' },
          svg: bandiera('gr', '<rect x="4" y="13" width="56" height="38" fill="#ffffff"/><g fill="#1d4ed8"><rect x="4" y="13" width="56" height="4.5"/><rect x="4" y="21.5" width="56" height="4.5"/><rect x="4" y="30" width="56" height="4.5"/><rect x="4" y="38.5" width="56" height="4.5"/><rect x="4" y="46.5" width="56" height="4.5"/></g><rect x="4" y="13" width="22" height="21" fill="#1d4ed8"/><rect x="13" y="13" width="4" height="21" fill="#ffffff"/><rect x="4" y="21.5" width="22" height="4" fill="#ffffff"/>') },
        { id: 'regnounito', nome: { it: 'Regno Unito', en: 'United Kingdom' },
          svg: bandiera('uk', '<rect x="4" y="13" width="56" height="38" fill="#1e3a8a"/><path d="M4 13l56 38M60 13L4 51" stroke="#ffffff" stroke-width="7"/><path d="M4 13l56 38M60 13L4 51" stroke="#dc2626" stroke-width="3"/><rect x="27" y="13" width="10" height="38" fill="#ffffff"/><rect x="4" y="27" width="56" height="10" fill="#ffffff"/><rect x="29" y="13" width="6" height="38" fill="#dc2626"/><rect x="4" y="29" width="56" height="6" fill="#dc2626"/>') },
        { id: 'usa', nome: { it: 'Stati Uniti', en: 'United States' },
          svg: bandiera('us', '<rect x="4" y="13" width="56" height="38" fill="#ffffff"/><g fill="#dc2626"><rect x="4" y="13" width="56" height="4"/><rect x="4" y="20" width="56" height="4"/><rect x="4" y="27" width="56" height="4"/><rect x="4" y="34" width="56" height="4"/><rect x="4" y="41" width="56" height="4"/><rect x="4" y="47" width="56" height="4"/></g><rect x="4" y="13" width="25" height="20" fill="#1e3a8a"/><g fill="#ffffff"><circle cx="10" cy="18" r="1.4"/><circle cx="16.5" cy="18" r="1.4"/><circle cx="23" cy="18" r="1.4"/><circle cx="13" cy="23" r="1.4"/><circle cx="20" cy="23" r="1.4"/><circle cx="10" cy="28" r="1.4"/><circle cx="16.5" cy="28" r="1.4"/><circle cx="23" cy="28" r="1.4"/></g>') },
        { id: 'brasile', nome: { it: 'Brasile', en: 'Brazil' },
          svg: bandiera('br', '<rect x="4" y="13" width="56" height="38" fill="#16a34a"/><polygon points="32,17 54,32 32,47 10,32" fill="#facc15"/><circle cx="32" cy="32" r="8.5" fill="#1d4ed8"/><path d="M24 31c5-2 11-1 16 3" fill="none" stroke="#ffffff" stroke-width="2"/>') },
        { id: 'canada', nome: { it: 'Canada', en: 'Canada' },
          svg: bandiera('ca', '<rect x="4" y="13" width="15" height="38" fill="#dc2626"/><rect x="19" y="13" width="26" height="38" fill="#ffffff"/><rect x="45" y="13" width="15" height="38" fill="#dc2626"/><polygon points="32,20 34,26 39,25 36,30 40,33 34,35 33,42 31,42 30,35 24,33 28,30 25,25 30,26" fill="#dc2626"/>') },
        { id: 'argentina', nome: { it: 'Argentina', en: 'Argentina' },
          svg: bandiera('ar', '<rect x="4" y="13" width="56" height="13" fill="#38bdf8"/><rect x="4" y="26" width="56" height="12" fill="#ffffff"/><rect x="4" y="38" width="56" height="13" fill="#38bdf8"/><circle cx="32" cy="32" r="4.5" fill="#f59e0b"/>') },
        { id: 'turchia', nome: { it: 'Turchia', en: 'Turkey' },
          svg: bandiera('tr', '<rect x="4" y="13" width="56" height="38" fill="#dc2626"/><circle cx="26" cy="32" r="9.5" fill="#ffffff"/><circle cx="28.8" cy="32" r="7.5" fill="#dc2626"/><polygon points="41,26 42.5,30 46.5,30 43.3,32.5 44.5,36.5 41,34 37.5,36.5 38.7,32.5 35.5,30 39.5,30" fill="#ffffff"/>') },
        { id: 'ucraina', nome: { it: 'Ucraina', en: 'Ukraine' },
          svg: bandiera('ua', '<rect x="4" y="13" width="56" height="19" fill="#0284c7"/><rect x="4" y="32" width="56" height="19" fill="#facc15"/>') },
        { id: 'giamaica', nome: { it: 'Giamaica', en: 'Jamaica' },
          svg: bandiera('jm', '<rect x="4" y="13" width="56" height="38" fill="#16a34a"/><polygon points="4,13 28,32 4,51" fill="#111827"/><polygon points="60,13 36,32 60,51" fill="#111827"/><path d="M4 13l56 38M60 13L4 51" stroke="#facc15" stroke-width="6"/>') },
        { id: 'sudafrica', nome: { it: 'Sudafrica', en: 'South Africa' },
          svg: bandiera('za', '<rect x="4" y="13" width="56" height="19" fill="#dc2626"/><rect x="4" y="32" width="56" height="19" fill="#1d4ed8"/><path d="M4 13l24 19L4 51M28 32h32" fill="none" stroke="#ffffff" stroke-width="11" stroke-linejoin="round"/><path d="M4 13l24 19L4 51M28 32h32" fill="none" stroke="#16a34a" stroke-width="7" stroke-linejoin="round"/><polygon points="4,18 21,32 4,46" fill="#111827" stroke="#facc15" stroke-width="2.5"/>') }
    ];

    // ── 5. CIBO E DOLCI (18 icone) ───────────────────────────────────────
    var CIBO = [
        {
            id: 'pizza', nome: { it: 'Pizza', en: 'Pizza' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M12 18c13-8 27-8 40 0L32 56z" fill="#facc15" stroke="#b45309" stroke-width="2.2" stroke-linejoin="round"/>' +
                 '<path d="M10 17c14-9 30-9 44 0l-3 5c-12-7-26-7-38 0z" fill="#d97706" stroke="#92400e" stroke-width="2"/>' +
                 '<circle cx="27" cy="29" r="4" fill="#dc2626"/><circle cx="38" cy="31" r="4" fill="#dc2626"/><circle cx="32" cy="43" r="3.5" fill="#dc2626"/>' +
                 '<circle cx="33" cy="25" r="2" fill="#22c55e"/></svg>'
        },
        {
            id: 'hamburger', nome: { it: 'Hamburger', en: 'Burger' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M12 28c0-10 9-16 20-16s20 6 20 16z" fill="#f59e0b" stroke="#b45309" stroke-width="2"/>' +
                 '<path d="M10 31c4 3 8-2 12 1s8-2 12 1 8-2 12 1 6-2 8-1" fill="none" stroke="#22c55e" stroke-width="4" stroke-linecap="round"/>' +
                 '<rect x="11" y="34" width="42" height="8" rx="4" fill="#78350f"/>' +
                 '<rect x="12" y="42" width="40" height="9" rx="4" fill="#f59e0b" stroke="#b45309" stroke-width="2"/>' +
                 '<circle cx="24" cy="20" r="1.4" fill="#fef3c7"/><circle cx="32" cy="18" r="1.4" fill="#fef3c7"/><circle cx="40" cy="20" r="1.4" fill="#fef3c7"/></svg>'
        },
        {
            id: 'gelato', nome: { it: 'Gelato', en: 'Ice Cream' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<polygon points="21,32 43,32 32,58" fill="#f59e0b" stroke="#b45309" stroke-width="2" stroke-linejoin="round"/>' +
                 '<circle cx="25" cy="27" r="9" fill="#f472b6" stroke="#be185d" stroke-width="1.8"/>' +
                 '<circle cx="39" cy="27" r="9" fill="#fef08a" stroke="#ca8a04" stroke-width="1.8"/>' +
                 '<circle cx="32" cy="18" r="9" fill="#38bdf8" stroke="#0369a1" stroke-width="1.8"/></svg>'
        },
        {
            id: 'torta', nome: { it: 'Torta', en: 'Cake' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<rect x="12" y="28" width="40" height="25" rx="4" fill="#fbcfe8" stroke="#be185d" stroke-width="2"/>' +
                 '<path d="M12 34c5 4 10 0 13 3s8-1 14 2 9-2 13-5v-6H12z" fill="#f43f5e"/>' +
                 '<rect x="30" y="15" width="4" height="13" fill="#38bdf8"/>' +
                 '<path d="M32 7c3 3 3 7 0 9-3-2-3-6 0-9z" fill="#facc15" stroke="#ea580c" stroke-width="1.2"/></svg>'
        },
        {
            id: 'ciambella', nome: { it: 'Ciambella', en: 'Donut' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<circle cx="32" cy="32" r="22" fill="#f59e0b" stroke="#b45309" stroke-width="2.2"/>' +
                 '<circle cx="32" cy="32" r="19" fill="#ec4899"/>' +
                 '<circle cx="32" cy="32" r="8" fill="#fffdf5" stroke="#b45309" stroke-width="2"/>' +
                 '<g stroke-width="2.6" stroke-linecap="round">' +
                 '<line x1="21" y1="22" x2="25" y2="20" stroke="#fef08a"/><line x1="39" y1="20" x2="43" y2="23" stroke="#38bdf8"/>' +
                 '<line x1="43" y1="39" x2="40" y2="43" stroke="#4ade80"/><line x1="21" y1="41" x2="25" y2="44" stroke="#ffffff"/></g></svg>'
        },
        {
            id: 'cupcake', nome: { it: 'Cupcake', en: 'Cupcake' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<polygon points="16,35 48,35 43,55 21,55" fill="#38bdf8" stroke="#0369a1" stroke-width="2" stroke-linejoin="round"/>' +
                 '<path d="M14 35c0-9 8-14 18-14s18 5 18 14z" fill="#f9a8d4" stroke="#be185d" stroke-width="2"/>' +
                 '<circle cx="32" cy="17" r="5" fill="#dc2626" stroke="#991b1b" stroke-width="1.5"/></svg>'
        },
        {
            id: 'cornetto', nome: { it: 'Cornetto', en: 'Croissant' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M10 42c2-16 14-24 22-24s20 8 22 24c-6-5-13-7-22-7s-16 2-22 7z" fill="#f59e0b" stroke="#92400e" stroke-width="2.2" stroke-linejoin="round"/>' +
                 '<path d="M23 20l-2 15M41 20l2 15" stroke="#92400e" stroke-width="2"/></svg>'
        },
        {
            id: 'biscotto', nome: { it: 'Biscotto', en: 'Cookie' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<circle cx="32" cy="32" r="22" fill="#d97706" stroke="#92400e" stroke-width="2.2"/>' +
                 '<g fill="#451a03"><circle cx="24" cy="24" r="3"/><circle cx="39" cy="22" r="2.6"/><circle cx="33" cy="33" r="3.2"/>' +
                 '<circle cx="22" cy="39" r="2.8"/><circle cx="42" cy="38" r="3"/><circle cx="32" cy="46" r="2.4"/></g></svg>'
        },
        {
            id: 'caramella', nome: { it: 'Caramella', en: 'Candy' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<polygon points="18,32 7,21 7,43" fill="#f43f5e" stroke="#9f1239" stroke-width="2" stroke-linejoin="round"/>' +
                 '<polygon points="46,32 57,21 57,43" fill="#f43f5e" stroke="#9f1239" stroke-width="2" stroke-linejoin="round"/>' +
                 '<ellipse cx="32" cy="32" rx="15" ry="12" fill="#fb7185" stroke="#9f1239" stroke-width="2.2"/>' +
                 '<path d="M24 22v20M32 20v24M40 22v20" stroke="#fef08a" stroke-width="3"/></svg>'
        },
        {
            id: 'leccalecca', nome: { it: 'Lecca-lecca', en: 'Lollipop' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<line x1="32" y1="38" x2="32" y2="58" stroke="#cbd5e1" stroke-width="4" stroke-linecap="round"/>' +
                 '<circle cx="32" cy="25" r="16" fill="#ec4899" stroke="#9d174d" stroke-width="2.2"/>' +
                 '<path d="M32 25c0-4 4-6 7-4 4 2 4 9-1 11-6 3-13-1-13-8 0-7 6-12 13-10" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round"/></svg>'
        },
        {
            id: 'formaggio', nome: { it: 'Formaggio', en: 'Cheese' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<polygon points="8,46 56,46 56,24 26,14 8,30" fill="#facc15" stroke="#b45309" stroke-width="2.2" stroke-linejoin="round"/>' +
                 '<circle cx="24" cy="37" r="4.5" fill="#d97706"/><circle cx="40" cy="35" r="5" fill="#d97706"/><circle cx="33" cy="26" r="3" fill="#d97706"/></svg>'
        },
        {
            id: 'uovo', nome: { it: 'Uovo', en: 'Fried Egg' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M32 10c14 0 24 10 22 23-2 12-9 21-22 21-15 0-22-9-22-21 0-12 9-23 22-23z" fill="#ffffff" stroke="#cbd5e1" stroke-width="2.2"/>' +
                 '<circle cx="33" cy="34" r="10.5" fill="#f59e0b" stroke="#d97706" stroke-width="2"/>' +
                 '<circle cx="30" cy="31" r="3" fill="#fef3c7" opacity="0.8"/></svg>'
        },
        {
            id: 'hotdog', nome: { it: 'Hot dog', en: 'Hot Dog' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<g transform="rotate(-30 32 32)">' +
                 '<rect x="9" y="23" width="46" height="18" rx="9" fill="#f59e0b" stroke="#b45309" stroke-width="2"/>' +
                 '<rect x="5" y="27" width="54" height="10" rx="5" fill="#dc2626" stroke="#991b1b" stroke-width="1.8"/>' +
                 '<path d="M12 32c3-3 6 3 9 0s6 3 9 0 6 3 9 0 6 3 9 0" fill="none" stroke="#fde047" stroke-width="2.5" stroke-linecap="round"/></g></svg>'
        },
        {
            id: 'patatine', nome: { it: 'Patatine', en: 'Fries' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<g fill="#facc15" stroke="#b45309" stroke-width="1.5">' +
                 '<rect x="17" y="12" width="6" height="24" rx="2"/><rect x="25" y="8" width="6" height="28" rx="2"/>' +
                 '<rect x="33" y="10" width="6" height="26" rx="2"/><rect x="41" y="14" width="6" height="22" rx="2"/></g>' +
                 '<path d="M14 28h36l-4 28H18z" fill="#dc2626" stroke="#991b1b" stroke-width="2" stroke-linejoin="round"/>' +
                 '<circle cx="32" cy="42" r="5" fill="#facc15"/></svg>'
        },
        {
            id: 'ciotola', nome: { it: 'Zuppa', en: 'Soup' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M24 14c-2 4 2 6 0 10M32 12c-2 4 2 6 0 10M40 14c-2 4 2 6 0 10" fill="none" stroke="#94a3b8" stroke-width="2.5" stroke-linecap="round"/>' +
                 '<path d="M10 30h44a22 22 0 0 1-44 0z" fill="#ef4444" stroke="#991b1b" stroke-width="2.2"/>' +
                 '<rect x="22" y="51" width="20" height="5" rx="2" fill="#991b1b"/></svg>'
        },
        {
            id: 'pretzel', nome: { it: 'Pretzel', en: 'Pretzel' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M16 48C6 34 10 14 24 14c8 0 10 8 8 14 2-6 4-14 12-14 14 0 18 20 8 34-6 6-14 2-20-6-6 8-14 12-16 6z" fill="none" stroke="#b45309" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>' +
                 '<path d="M16 48C6 34 10 14 24 14c8 0 10 8 8 14 2-6 4-14 12-14 14 0 18 20 8 34-6 6-14 2-20-6-6 8-14 12-16 6z" fill="none" stroke="#d97706" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
        },
        {
            id: 'cioccolato', nome: { it: 'Cioccolato', en: 'Chocolate' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<rect x="16" y="8" width="32" height="48" rx="4" fill="#78350f" stroke="#451a03" stroke-width="2.2"/>' +
                 '<g fill="#92400e" stroke="#451a03" stroke-width="1.4">' +
                 '<rect x="20" y="12" width="10" height="10" rx="1"/><rect x="34" y="12" width="10" height="10" rx="1"/>' +
                 '<rect x="20" y="25" width="10" height="10" rx="1"/><rect x="34" y="25" width="10" height="10" rx="1"/></g>' +
                 '<rect x="15" y="38" width="34" height="18" rx="2" fill="#ef4444" stroke="#991b1b" stroke-width="2"/></svg>'
        },
        {
            id: 'caffe', nome: { it: 'Caffè', en: 'Coffee' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M24 12c-2 4 2 6 0 9M34 10c-2 4 2 6 0 9" fill="none" stroke="#94a3b8" stroke-width="2.4" stroke-linecap="round"/>' +
                 '<path d="M14 26h30v17a11 11 0 0 1-11 11h-8a11 11 0 0 1-11-11z" fill="#ffffff" stroke="#475569" stroke-width="2.2"/>' +
                 '<path d="M44 30h5a6 6 0 0 1 0 12h-5" fill="none" stroke="#475569" stroke-width="3"/>' +
                 '<ellipse cx="29" cy="26" rx="15" ry="3.5" fill="#78350f"/></svg>'
        }
    ];

    // ── 6. TRASPORTI (18 mezzi) ──────────────────────────────────────────
    var TRASPORTI = [
        {
            id: 'auto', nome: { it: 'Auto', en: 'Car' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M12 34l6-12h28l6 12z" fill="#ef4444" stroke="#991b1b" stroke-width="2" stroke-linejoin="round"/>' +
                 '<rect x="8" y="32" width="48" height="14" rx="5" fill="#ef4444" stroke="#991b1b" stroke-width="2"/>' +
                 '<polygon points="20,25 44,25 48,32 16,32" fill="#bae6fd"/>' +
                 '<circle cx="19" cy="46" r="6" fill="#1e293b" stroke="#cbd5e1" stroke-width="2"/>' +
                 '<circle cx="45" cy="46" r="6" fill="#1e293b" stroke="#cbd5e1" stroke-width="2"/></svg>'
        },
        {
            id: 'autobus', nome: { it: 'Autobus', en: 'Bus' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<rect x="8" y="18" width="48" height="28" rx="5" fill="#facc15" stroke="#b45309" stroke-width="2.2"/>' +
                 '<rect x="13" y="23" width="11" height="10" rx="2" fill="#bae6fd"/><rect x="27" y="23" width="11" height="10" rx="2" fill="#bae6fd"/><rect x="41" y="23" width="11" height="10" rx="2" fill="#bae6fd"/>' +
                 '<circle cx="19" cy="46" r="6" fill="#1e293b" stroke="#cbd5e1" stroke-width="2"/>' +
                 '<circle cx="45" cy="46" r="6" fill="#1e293b" stroke="#cbd5e1" stroke-width="2"/></svg>'
        },
        {
            id: 'treno', nome: { it: 'Treno', en: 'Train' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<rect x="16" y="10" width="32" height="38" rx="7" fill="#2563eb" stroke="#1e3a8a" stroke-width="2.2"/>' +
                 '<rect x="21" y="16" width="22" height="14" rx="3" fill="#bae6fd"/>' +
                 '<circle cx="24" cy="39" r="3" fill="#fde047"/><circle cx="40" cy="39" r="3" fill="#fde047"/>' +
                 '<path d="M22 48l-5 8M42 48l5 8M18 54h28" stroke="#475569" stroke-width="3" stroke-linecap="round"/></svg>'
        },
        {
            id: 'aereo', nome: { it: 'Aereo', en: 'Airplane' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M32 8c3 0 5 5 5 12v8l19 10v6l-19-5v10l6 4v4l-11-3-11 3v-4l6-4V39L8 44v-6l19-10v-8c0-7 2-12 5-12z" fill="#38bdf8" stroke="#0369a1" stroke-width="2" stroke-linejoin="round"/></svg>'
        },
        {
            id: 'elicottero', nome: { it: 'Elicottero', en: 'Helicopter' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<line x1="12" y1="16" x2="52" y2="16" stroke="#1e293b" stroke-width="3.5" stroke-linecap="round"/>' +
                 '<line x1="32" y1="16" x2="32" y2="24" stroke="#1e293b" stroke-width="3"/>' +
                 '<path d="M10 34h12l4-10h16c8 0 12 6 12 12s-4 10-12 10H26l-4-6H10z" fill="#16a34a" stroke="#14532d" stroke-width="2" stroke-linejoin="round"/>' +
                 '<path d="M36 27h6c5 0 8 4 8 8H36z" fill="#bae6fd"/>' +
                 '<path d="M24 52h26M30 46v6M44 46v6" stroke="#1e293b" stroke-width="2.6" stroke-linecap="round"/></svg>'
        },
        MISTO[12], // barca a vela
        {
            id: 'nave', nome: { it: 'Nave', en: 'Ship' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<rect x="26" y="12" width="10" height="12" fill="#dc2626" stroke="#991b1b" stroke-width="1.8"/>' +
                 '<rect x="18" y="24" width="28" height="12" rx="2" fill="#ffffff" stroke="#475569" stroke-width="2"/>' +
                 '<path d="M8 36h48l-7 15H15z" fill="#1e3a8a" stroke="#0f172a" stroke-width="2" stroke-linejoin="round"/>' +
                 '<path d="M6 53c5-3 9-3 14 0s9 3 14 0 9-3 14 0 9 3 10 0" fill="none" stroke="#0284c7" stroke-width="3.2" stroke-linecap="round"/></svg>'
        },
        {
            id: 'sottomarino', nome: { it: 'Sottomarino', en: 'Submarine' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M32 24V13h7" fill="none" stroke="#475569" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
                 '<rect x="25" y="21" width="14" height="10" rx="3" fill="#facc15" stroke="#b45309" stroke-width="2"/>' +
                 '<ellipse cx="32" cy="39" rx="22" ry="11" fill="#facc15" stroke="#b45309" stroke-width="2.2"/>' +
                 '<circle cx="23" cy="39" r="4" fill="#38bdf8" stroke="#0369a1" stroke-width="1.8"/>' +
                 '<circle cx="35" cy="39" r="4" fill="#38bdf8" stroke="#0369a1" stroke-width="1.8"/>' +
                 '<rect x="52" y="34" width="5" height="10" rx="2" fill="#b45309"/></svg>'
        },
        MISTO[13], // razzo
        {
            id: 'bici', nome: { it: 'Bicicletta', en: 'Bicycle' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<circle cx="17" cy="43" r="10" fill="none" stroke="#1e293b" stroke-width="3"/>' +
                 '<circle cx="47" cy="43" r="10" fill="none" stroke="#1e293b" stroke-width="3"/>' +
                 '<path d="M17 43l12-16h13l5 16M29 27l5 16H17M24 23h8M41 21h6" fill="none" stroke="#e11d48" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>'
        },
        {
            id: 'camion', nome: { it: 'Camion', en: 'Truck' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<rect x="7" y="20" width="32" height="25" rx="3" fill="#0ea5e9" stroke="#0369a1" stroke-width="2"/>' +
                 '<path d="M39 27h12l6 8v10H39z" fill="#f97316" stroke="#c2410c" stroke-width="2" stroke-linejoin="round"/>' +
                 '<polygon points="43,30 50,30 53,35 43,35" fill="#bae6fd"/>' +
                 '<circle cx="18" cy="46" r="6" fill="#1e293b" stroke="#cbd5e1" stroke-width="2"/>' +
                 '<circle cx="48" cy="46" r="6" fill="#1e293b" stroke="#cbd5e1" stroke-width="2"/></svg>'
        },
        {
            id: 'ambulanza', nome: { it: 'Ambulanza', en: 'Ambulance' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<rect x="26" y="15" width="10" height="5" rx="2" fill="#2563eb"/>' +
                 '<path d="M8 20h34l10 10v15H8z" fill="#ffffff" stroke="#475569" stroke-width="2.2" stroke-linejoin="round"/>' +
                 '<rect x="21" y="26" width="4" height="12" fill="#dc2626"/><rect x="17" y="30" width="12" height="4" fill="#dc2626"/>' +
                 '<circle cx="19" cy="46" r="6" fill="#1e293b" stroke="#cbd5e1" stroke-width="2"/>' +
                 '<circle cx="45" cy="46" r="6" fill="#1e293b" stroke="#cbd5e1" stroke-width="2"/></svg>'
        },
        {
            id: 'trattore', nome: { it: 'Trattore', en: 'Tractor' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<rect x="16" y="16" width="18" height="16" rx="2" fill="#bae6fd" stroke="#15803d" stroke-width="2.5"/>' +
                 '<rect x="34" y="26" width="18" height="14" rx="3" fill="#16a34a" stroke="#14532d" stroke-width="2"/>' +
                 '<line x1="46" y1="15" x2="46" y2="26" stroke="#1e293b" stroke-width="3.5" stroke-linecap="round"/>' +
                 '<circle cx="22" cy="43" r="10" fill="#1e293b" stroke="#facc15" stroke-width="3"/>' +
                 '<circle cx="47" cy="46" r="6.5" fill="#1e293b" stroke="#facc15" stroke-width="2.5"/></svg>'
        },
        {
            id: 'mongolfiera', nome: { it: 'Mongolfiera', en: 'Hot Air Balloon' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M32 7c13 0 21 9 21 20 0 11-11 18-15 21H26c-4-3-15-10-15-21 0-11 8-20 21-20z" fill="#ef4444" stroke="#991b1b" stroke-width="2"/>' +
                 '<path d="M32 7c6 0 10 9 10 20 0 11-5 18-7 21h-6c-2-3-7-10-7-21 0-11 4-20 10-20z" fill="#facc15"/>' +
                 '<rect x="26" y="51" width="12" height="7" rx="2" fill="#92400e" stroke="#78350f" stroke-width="1.8"/>' +
                 '<line x1="28" y1="48" x2="28" y2="51" stroke="#78350f" stroke-width="2"/><line x1="36" y1="48" x2="36" y2="51" stroke="#78350f" stroke-width="2"/></svg>'
        },
        {
            id: 'taxi', nome: { it: 'Taxi', en: 'Taxi' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<rect x="26" y="16" width="12" height="6" rx="1.5" fill="#111827"/>' +
                 '<path d="M12 34l6-12h28l6 12z" fill="#facc15" stroke="#b45309" stroke-width="2"/>' +
                 '<rect x="8" y="32" width="48" height="14" rx="5" fill="#facc15" stroke="#b45309" stroke-width="2"/>' +
                 '<rect x="16" y="36" width="6" height="4" fill="#111827"/><rect x="28" y="36" width="6" height="4" fill="#111827"/><rect x="40" y="36" width="6" height="4" fill="#111827"/>' +
                 '<circle cx="19" cy="46" r="6" fill="#1e293b" stroke="#cbd5e1" stroke-width="2"/>' +
                 '<circle cx="45" cy="46" r="6" fill="#1e293b" stroke="#cbd5e1" stroke-width="2"/></svg>'
        },
        {
            id: 'moto', nome: { it: 'Moto', en: 'Motorcycle' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<circle cx="16" cy="44" r="9" fill="#1e293b" stroke="#cbd5e1" stroke-width="2.5"/>' +
                 '<circle cx="48" cy="44" r="9" fill="#1e293b" stroke="#cbd5e1" stroke-width="2.5"/>' +
                 '<path d="M16 44l10-14h16l6 14M28 30l4-9h8" fill="none" stroke="#8b5cf6" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>' +
                 '<ellipse cx="32" cy="31" rx="8" ry="4" fill="#a855f7"/></svg>'
        },
        {
            id: 'tram', nome: { it: 'Tram', en: 'Tram' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M24 14l8-6 8 6" fill="none" stroke="#475569" stroke-width="2.5" stroke-linejoin="round"/>' +
                 '<rect x="14" y="14" width="36" height="34" rx="5" fill="#16a34a" stroke="#14532d" stroke-width="2.2"/>' +
                 '<rect x="19" y="20" width="11" height="12" rx="2" fill="#fef08a"/><rect x="34" y="20" width="11" height="12" rx="2" fill="#fef08a"/>' +
                 '<circle cx="24" cy="41" r="2.5" fill="#ffffff"/><circle cx="40" cy="41" r="2.5" fill="#ffffff"/>' +
                 '<line x1="16" y1="53" x2="48" y2="53" stroke="#475569" stroke-width="3" stroke-linecap="round"/></svg>'
        },
        {
            id: 'ancora', nome: { it: 'Ancora', en: 'Anchor' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<circle cx="32" cy="14" r="5" fill="none" stroke="#1e3a8a" stroke-width="3.5"/>' +
                 '<line x1="32" y1="19" x2="32" y2="54" stroke="#1e3a8a" stroke-width="4" stroke-linecap="round"/>' +
                 '<line x1="21" y1="26" x2="43" y2="26" stroke="#1e3a8a" stroke-width="4" stroke-linecap="round"/>' +
                 '<path d="M13 38c0 10 9 16 19 16s19-6 19-16" fill="none" stroke="#1e3a8a" stroke-width="4" stroke-linecap="round"/>' +
                 '<polygon points="10,41 13,33 18,39" fill="#1e3a8a"/><polygon points="54,41 51,33 46,39" fill="#1e3a8a"/></svg>'
        }
    ];

    // ── 7. MUSICA (18 strumenti e simboli musicali) ──────────────────────
    var MUSICA = [
        MISTO[17], // nota musicale
        {
            id: 'chitarra', nome: { it: 'Chitarra', en: 'Guitar' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<g transform="rotate(-40 32 32)">' +
                 '<rect x="29" y="5" width="6" height="26" rx="2" fill="#78350f"/>' +
                 '<circle cx="32" cy="36" r="10" fill="#d97706" stroke="#78350f" stroke-width="2"/>' +
                 '<circle cx="32" cy="48" r="13" fill="#d97706" stroke="#78350f" stroke-width="2"/>' +
                 '<circle cx="32" cy="40" r="4.5" fill="#451a03"/></g></svg>'
        },
        {
            id: 'piano', nome: { it: 'Pianoforte', en: 'Piano' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<rect x="8" y="14" width="48" height="36" rx="4" fill="#ffffff" stroke="#1e293b" stroke-width="2.5"/>' +
                 '<line x1="20" y1="14" x2="20" y2="50" stroke="#94a3b8" stroke-width="1.5"/>' +
                 '<line x1="32" y1="14" x2="32" y2="50" stroke="#94a3b8" stroke-width="1.5"/>' +
                 '<line x1="44" y1="14" x2="44" y2="50" stroke="#94a3b8" stroke-width="1.5"/>' +
                 '<rect x="16" y="14" width="7" height="22" rx="1.5" fill="#1e293b"/>' +
                 '<rect x="28" y="14" width="7" height="22" rx="1.5" fill="#1e293b"/>' +
                 '<rect x="41" y="14" width="7" height="22" rx="1.5" fill="#1e293b"/></svg>'
        },
        {
            id: 'tromba', nome: { it: 'Tromba', en: 'Trumpet' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M10 34h30l14-12v24L40 34" fill="#facc15" stroke="#b45309" stroke-width="2.2" stroke-linejoin="round"/>' +
                 '<rect x="10" y="31" width="32" height="6" rx="2" fill="#fbbf24" stroke="#b45309" stroke-width="1.8"/>' +
                 '<path d="M21 25v6M27 25v6M33 25v6" stroke="#b45309" stroke-width="2.5" stroke-linecap="round"/></svg>'
        },
        {
            id: 'tamburo', nome: { it: 'Tamburo', en: 'Drum' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<line x1="14" y1="12" x2="34" y2="25" stroke="#78350f" stroke-width="3" stroke-linecap="round"/>' +
                 '<line x1="50" y1="12" x2="30" y2="25" stroke="#78350f" stroke-width="3" stroke-linecap="round"/>' +
                 '<rect x="12" y="25" width="40" height="24" rx="4" fill="#dc2626" stroke="#991b1b" stroke-width="2.2"/>' +
                 '<ellipse cx="32" cy="25" rx="20" ry="6" fill="#fef3c7" stroke="#991b1b" stroke-width="2"/>' +
                 '<path d="M16 30l8 18 8-18 8 18 8-18" fill="none" stroke="#facc15" stroke-width="2"/></svg>'
        },
        {
            id: 'cuffie', nome: { it: 'Cuffie', en: 'Headphones' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M14 36v-4a18 18 0 0 1 36 0v4" fill="none" stroke="#334155" stroke-width="5" stroke-linecap="round"/>' +
                 '<rect x="9" y="34" width="10" height="18" rx="5" fill="#0ea5e9" stroke="#0369a1" stroke-width="2"/>' +
                 '<rect x="45" y="34" width="10" height="18" rx="5" fill="#0ea5e9" stroke="#0369a1" stroke-width="2"/></svg>'
        },
        {
            id: 'microfono', nome: { it: 'Microfono', en: 'Microphone' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<rect x="23" y="10" width="18" height="28" rx="9" fill="#94a3b8" stroke="#334155" stroke-width="2.2"/>' +
                 '<path d="M16 30a16 16 0 0 0 32 0" fill="none" stroke="#334155" stroke-width="3.2" stroke-linecap="round"/>' +
                 '<line x1="32" y1="46" x2="32" y2="55" stroke="#334155" stroke-width="3.5"/>' +
                 '<line x1="22" y1="55" x2="42" y2="55" stroke="#334155" stroke-width="3.5" stroke-linecap="round"/></svg>'
        },
        {
            id: 'vinile', nome: { it: 'Disco in vinile', en: 'Vinyl Record' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<circle cx="32" cy="32" r="24" fill="#1e293b" stroke="#0f172a" stroke-width="2"/>' +
                 '<circle cx="32" cy="32" r="18" fill="none" stroke="#475569" stroke-width="1.2"/>' +
                 '<circle cx="32" cy="32" r="13" fill="none" stroke="#475569" stroke-width="1.2"/>' +
                 '<circle cx="32" cy="32" r="9" fill="#ef4444"/><circle cx="32" cy="32" r="2.5" fill="#ffffff"/></svg>'
        },
        {
            id: 'arpa', nome: { it: 'Arpa', en: 'Harp' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M18 54V12c10 0 14 8 24 8 6 0 8-2 8-2L34 54z" fill="none" stroke="#d97706" stroke-width="4.5" stroke-linejoin="round"/>' +
                 '<line x1="24" y1="16" x2="24" y2="52" stroke="#f59e0b" stroke-width="1.6"/>' +
                 '<line x1="30" y1="19" x2="30" y2="52" stroke="#f59e0b" stroke-width="1.6"/>' +
                 '<line x1="36" y1="21" x2="36" y2="47" stroke="#f59e0b" stroke-width="1.6"/>' +
                 '<line x1="42" y1="21" x2="42" y2="38" stroke="#f59e0b" stroke-width="1.6"/></svg>'
        },
        {
            id: 'sassofono', nome: { it: 'Sassofono', en: 'Saxophone' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M22 12h8l4 32c1 8 10 8 12 0l2-12" fill="none" stroke="#eab308" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>' +
                 '<ellipse cx="48" cy="30" rx="7" ry="4" transform="rotate(-15 48 30)" fill="#facc15" stroke="#a16207" stroke-width="2"/>' +
                 '<circle cx="31" cy="24" r="2" fill="#a16207"/><circle cx="32" cy="31" r="2" fill="#a16207"/><circle cx="33" cy="38" r="2" fill="#a16207"/></svg>'
        },
        {
            id: 'metronomo', nome: { it: 'Metronomo', en: 'Metronome' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<polygon points="24,10 40,10 50,54 14,54" fill="#92400e" stroke="#451a03" stroke-width="2.2" stroke-linejoin="round"/>' +
                 '<polygon points="27,16 37,16 42,46 22,46" fill="#fef3c7"/>' +
                 '<line x1="32" y1="45" x2="44" y2="17" stroke="#1e293b" stroke-width="3" stroke-linecap="round"/>' +
                 '<rect x="37" y="23" width="6" height="5" fill="#facc15" stroke="#b45309" stroke-width="1.2"/></svg>'
        },
        {
            id: 'violino', nome: { it: 'Violino', en: 'Violin' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<rect x="30" y="7" width="4" height="18" fill="#451a03"/>' +
                 '<path d="M32 21c8 0 11 5 9 11 5 4 7 11 3 18-3 5-8 6-12 6s-9-1-12-6c-4-7-2-14 3-18-2-6 1-11 9-11z" fill="#b45309" stroke="#78350f" stroke-width="2"/>' +
                 '<line x1="32" y1="14" x2="32" y2="50" stroke="#fef3c7" stroke-width="1.5"/>' +
                 '<rect x="28" y="42" width="8" height="3" fill="#451a03"/></svg>'
        },
        {
            id: 'flauto', nome: { it: 'Flauto', en: 'Flute' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<g transform="rotate(-40 32 32)">' +
                 '<rect x="6" y="28" width="52" height="8" rx="3" fill="#e2e8f0" stroke="#475569" stroke-width="2"/>' +
                 '<circle cx="22" cy="32" r="2.2" fill="#475569"/><circle cx="30" cy="32" r="2.2" fill="#475569"/>' +
                 '<circle cx="38" cy="32" r="2.2" fill="#475569"/><circle cx="46" cy="32" r="2.2" fill="#475569"/></g></svg>'
        },
        {
            id: 'campana', nome: { it: 'Campana', en: 'Bell' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<circle cx="32" cy="51" r="5" fill="#b45309"/>' +
                 '<path d="M32 11c-10 0-16 8-16 19v10l-5 7h42l-5-7V30c0-11-6-19-16-19z" fill="#facc15" stroke="#b45309" stroke-width="2.2" stroke-linejoin="round"/>' +
                 '<circle cx="32" cy="9" r="3" fill="#b45309"/></svg>'
        },
        {
            id: 'maracas', nome: { it: 'Maracas', en: 'Maracas' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<g transform="rotate(-25 24 32)"><rect x="21" y="34" width="6" height="22" rx="3" fill="#b45309"/><circle cx="24" cy="24" r="12" fill="#ef4444" stroke="#991b1b" stroke-width="2"/><line x1="13" y1="24" x2="35" y2="24" stroke="#facc15" stroke-width="4"/></g>' +
                 '<g transform="rotate(25 40 32)"><rect x="37" y="34" width="6" height="22" rx="3" fill="#b45309"/><circle cx="40" cy="24" r="12" fill="#22c55e" stroke="#15803d" stroke-width="2"/><line x1="29" y1="24" x2="51" y2="24" stroke="#facc15" stroke-width="4"/></g></svg>'
        },
        {
            id: 'triangolo', nome: { it: 'Triangolo', en: 'Triangle' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M32 10L10 50h44L35 15" fill="none" stroke="#64748b" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>' +
                 '<line x1="36" y1="26" x2="56" y2="44" stroke="#f59e0b" stroke-width="3.5" stroke-linecap="round"/></svg>'
        },
        {
            id: 'fisarmonica', nome: { it: 'Fisarmonica', en: 'Accordion' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<rect x="8" y="16" width="12" height="32" rx="3" fill="#dc2626" stroke="#991b1b" stroke-width="2"/>' +
                 '<rect x="44" y="16" width="12" height="32" rx="3" fill="#dc2626" stroke="#991b1b" stroke-width="2"/>' +
                 '<rect x="20" y="19" width="24" height="26" fill="#1e293b"/>' +
                 '<path d="M25 19v26M30 19v26M35 19v26M40 19v26" stroke="#e2e8f0" stroke-width="2"/></svg>'
        },
        {
            id: 'altoparlante', nome: { it: 'Altoparlante', en: 'Speaker' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<polygon points="10,25 22,25 36,13 36,51 22,39 10,39" fill="#3b82f6" stroke="#1d4ed8" stroke-width="2.2" stroke-linejoin="round"/>' +
                 '<path d="M43 24c4 4 4 12 0 16M49 18c7 7 7 21 0 28" fill="none" stroke="#0284c7" stroke-width="3.5" stroke-linecap="round"/></svg>'
        }
    ];

    // ── 8. SIMBOLI E FORME GEOMETRICHE (18 simboli) ──────────────────────
    var SIMBOLI = [
        {
            id: 'stella', nome: { it: 'Stella', en: 'Star' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<polygon points="32,6 39.5,22.5 58,24.5 44,37 47.5,55 32,46 16.5,55 20,37 6,24.5 24.5,22.5" fill="#facc15" stroke="#ca8a04" stroke-width="2.2" stroke-linejoin="round"/></svg>'
        },
        {
            id: 'cuore', nome: { it: 'Cuore', en: 'Heart' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M32 54C16 42 8 33 8 22c0-8 6-13 13-13 5 0 9 3 11 7 2-4 6-7 11-7 7 0 13 5 13 13 0 11-8 20-24 32z" fill="#ef4444" stroke="#b91c1c" stroke-width="2.2" stroke-linejoin="round"/></svg>'
        },
        MISTO[16], // diamante
        {
            id: 'picche', nome: { it: 'Picche', en: 'Spade' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M32 8C18 22 10 30 10 39c0 7 5 11 11 11 4 0 8-2 9-5-1 5-3 9-7 11h18c-4-2-6-6-7-11 1 3 5 5 9 5 6 0 11-4 11-11 0-9-8-17-22-31z" fill="#1e293b"/></svg>'
        },
        {
            id: 'fiori', nome: { it: 'Fiori', en: 'Club' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<circle cx="32" cy="19" r="11" fill="#1e293b"/><circle cx="20" cy="36" r="11" fill="#1e293b"/><circle cx="44" cy="36" r="11" fill="#1e293b"/>' +
                 '<path d="M32 34l-8 22h16z" fill="#1e293b"/></svg>'
        },
        {
            id: 'quadri', nome: { it: 'Quadri', en: 'Red Diamond' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<polygon points="32,7 54,32 32,57 10,32" fill="#dc2626" stroke="#991b1b" stroke-width="2.2" stroke-linejoin="round"/></svg>'
        },
        {
            id: 'fulmine', nome: { it: 'Fulmine', en: 'Lightning' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<polygon points="37,6 14,35 29,35 24,58 50,28 34,28" fill="#facc15" stroke="#ca8a04" stroke-width="2.2" stroke-linejoin="round"/></svg>'
        },
        {
            id: 'infinito', nome: { it: 'Infinito', en: 'Infinity' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M21 22c-7 0-12 4.5-12 10s5 10 12 10c9 0 13-20 22-20 7 0 12 4.5 12 10s-5 10-12 10c-9 0-13-20-22-20z" fill="none" stroke="#8b5cf6" stroke-width="6" stroke-linecap="round"/></svg>'
        },
        {
            id: 'bersaglio', nome: { it: 'Bersaglio', en: 'Target' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<circle cx="32" cy="32" r="24" fill="#ef4444"/><circle cx="32" cy="32" r="17" fill="#ffffff"/>' +
                 '<circle cx="32" cy="32" r="10" fill="#ef4444"/><circle cx="32" cy="32" r="4" fill="#facc15"/></svg>'
        },
        {
            id: 'scudo', nome: { it: 'Scudo', en: 'Shield' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M32 7l20 8v15c0 13-9 22-20 27C21 52 12 43 12 30V15z" fill="#2563eb" stroke="#1e3a8a" stroke-width="2.4" stroke-linejoin="round"/>' +
                 '<path d="M32 7v50c11-5 20-14 20-27V15z" fill="#1d4ed8" opacity="0.5"/>' +
                 '<polygon points="32,20 35,28 43,28 37,33 39,41 32,36 25,41 27,33 21,28 29,28" fill="#facc15"/></svg>'
        },
        {
            id: 'chiave', nome: { it: 'Chiave', en: 'Key' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<circle cx="21" cy="24" r="11" fill="none" stroke="#eab308" stroke-width="5.5"/>' +
                 '<path d="M29 32l24 24M43 46l6-6M49 52l6-6" stroke="#eab308" stroke-width="5.5" stroke-linecap="round"/></svg>'
        },
        {
            id: 'clessidra', nome: { it: 'Clessidra', en: 'Hourglass' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<rect x="14" y="8" width="36" height="5" rx="2" fill="#78350f"/><rect x="14" y="51" width="36" height="5" rx="2" fill="#78350f"/>' +
                 '<path d="M18 13h28c0 10-9 15-14 19 5 4 14 9 14 19H18c0-10 9-15 14-19-5-4-14-9-14-19z" fill="#e0f2fe" stroke="#0369a1" stroke-width="2.2"/>' +
                 '<polygon points="22,49 42,49 32,38" fill="#f59e0b"/><polygon points="24,18 40,18 32,27" fill="#f59e0b"/></svg>'
        },
        {
            id: 'bussola', nome: { it: 'Bussola', en: 'Compass' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<circle cx="32" cy="32" r="24" fill="#fef3c7" stroke="#b45309" stroke-width="3"/>' +
                 '<polygon points="32,12 38,32 26,32" fill="#dc2626"/>' +
                 '<polygon points="32,52 38,32 26,32" fill="#1e293b"/>' +
                 '<circle cx="32" cy="32" r="4" fill="#facc15" stroke="#78350f" stroke-width="1.5"/></svg>'
        },
        {
            id: 'ingranaggio', nome: { it: 'Ingranaggio', en: 'Gear' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<circle cx="32" cy="32" r="19" fill="none" stroke="#475569" stroke-width="9" stroke-dasharray="9 6.2"/>' +
                 '<circle cx="32" cy="32" r="15" fill="#64748b" stroke="#334155" stroke-width="2"/>' +
                 '<circle cx="32" cy="32" r="7" fill="#fffdf5" stroke="#334155" stroke-width="2"/></svg>'
        },
        MISTO[15], // corona
        {
            id: 'esagono', nome: { it: 'Esagono', en: 'Hexagon' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<polygon points="32,7 54,19.5 54,44.5 32,57 10,44.5 10,19.5" fill="#14b8a6" stroke="#0f766e" stroke-width="2.5" stroke-linejoin="round"/>' +
                 '<polygon points="32,18 44,25 44,39 32,46 20,39 20,25" fill="#99f6e4" opacity="0.65"/></svg>'
        },
        {
            id: 'spirale', nome: { it: 'Spirale', en: 'Spiral' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<path d="M32 32c0-4 5-6 8-3 4 4 3 11-2 14-7 4-16 1-19-6-4-9 1-20 11-23 11-4 24 3 26 15" fill="none" stroke="#ec4899" stroke-width="5" stroke-linecap="round"/></svg>'
        },
        {
            id: 'yin', nome: { it: 'Cerchio bicolore', en: 'Yin Yang' },
            svg: '<svg viewBox="0 0 64 64" aria-hidden="true">' +
                 '<circle cx="32" cy="32" r="24" fill="#ffffff" stroke="#1e293b" stroke-width="2.5"/>' +
                 '<path d="M32 8a24 24 0 0 1 0 48 12 12 0 0 1 0-24 12 12 0 0 0 0-24z" fill="#1e293b"/>' +
                 '<circle cx="32" cy="20" r="3.5" fill="#ffffff"/><circle cx="32" cy="44" r="3.5" fill="#1e293b"/></svg>'
        }
    ];

    window.MEMORY_TEMI = [
        { id: 'misto',     nome: { it: 'Misto',           en: 'Mixed' },          anteprima: MISTO[0].svg,     icone: MISTO },
        { id: 'animali',   nome: { it: 'Animali',         en: 'Animals' },        anteprima: ANIMALI[4].svg,   icone: ANIMALI },
        { id: 'natura',    nome: { it: 'Frutta e Natura', en: 'Fruit & Nature' }, anteprima: NATURA[4].svg,    icone: NATURA },
        { id: 'bandiere',  nome: { it: 'Bandiere',        en: 'Flags' },          anteprima: BANDIERE[0].svg,  icone: BANDIERE },
        { id: 'cibo',      nome: { it: 'Cibo e Dolci',    en: 'Food & Sweets' },  anteprima: CIBO[0].svg,      icone: CIBO },
        { id: 'trasporti', nome: { it: 'Trasporti',       en: 'Transport' },      anteprima: TRASPORTI[3].svg, icone: TRASPORTI },
        { id: 'musica',    nome: { it: 'Musica',          en: 'Music' },          anteprima: MUSICA[1].svg,    icone: MUSICA },
        { id: 'simboli',   nome: { it: 'Simboli',         en: 'Symbols' },        anteprima: SIMBOLI[0].svg,   icone: SIMBOLI }
    ];
})();
