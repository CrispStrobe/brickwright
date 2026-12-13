// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
export const EXAMPLE_TOPICS = Object.freeze({
    linkages: {en: 'Linkages & motion conversion', de: 'Gestänge und Bewegungswandlung'},
    motion: {en: 'Motion & traction', de: 'Bewegung & Haftung'},
    sensing: {en: 'Sensors & feedback', de: 'Sensoren & Regelung'},
    forces: {en: 'Forces & gravity', de: 'Kräfte & Schwerkraft'},
    gears: {en: 'Gears & clutches', de: 'Zahnräder & Kupplungen'},
    chains: {en: 'Chain transmission', de: 'Kettenantrieb'},
    inertia: {en: 'Rotational inertia', de: 'Rotationsträgheit'},
    fluids: {en: 'Air pressure', de: 'Luftdruck'}
});

// Fold accents and compatibility characters for alternate spellings.
export const normalizeExampleSearch = value => String(value ?? '').normalize('NFKD')
    .replace(/\p{M}/gu, '').toLowerCase().replace(/ß/g, 'ss').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

const germanUmlauts = value => String(value ?? '').normalize('NFC').toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue');
const textValues = value => value && typeof value === 'object' ? Object.values(value) : [value];
const searchTerms = value => normalizeExampleSearch(value).split(/\s+/).filter(Boolean);

// Curated simulation checks do not change the experimental builder contract.
export const visibleExampleModels = (models, includeExperimental = false) =>
    models.filter(entry => includeExperimental || (!entry.blocked && (!entry.experimental || entry.simulationChecked === true)));

/** Pure filtering for the model gallery. Metadata stays separate from the model registry. */
export const filterModelExamples = (models, details, {query = '', topic = '', size = ''} = {}) => {
    const terms = searchTerms(query);
    const alternateTerms = searchTerms(germanUmlauts(query));
    return models.filter(entry => {
        const key = entry.id || entry.file;
        const d = Object.prototype.hasOwnProperty.call(details, key) ? details[key] : null;
        if (!d || (topic && d.topic !== topic)) return false;
        if ((size === 'large' || size === 'small') && (!Number.isInteger(d.pieces) || d.pieces < 0)) return false;
        if (size === 'large' && d.pieces <= 50) return false;
        if (size === 'small' && d.pieces > 50) return false;
        if (!terms.length) return true;
        const words = [...textValues(entry.title), ...textValues(d.description), ...textValues(EXAMPLE_TOPICS[d.topic]),
            ...textValues(d.hubs), d.author, d.license, key, entry.file, entry.example,
            ...textValues(d.mechanism), ...textValues(d.keywords)].join(' ');
        const searchable = normalizeExampleSearch(words);
        const alternate = normalizeExampleSearch(germanUmlauts(words));
        return terms.every((term, index) => searchable.includes(term) || alternate.includes(alternateTerms[index]));
    });
};
