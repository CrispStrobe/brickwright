// SPDX-License-Identifier: BSD-3-Clause
import activities from './bw-basic/electron-gallery.js';

const labels = {
    full: ['Full resolution', 'Volle Auflösung'], wasm: ['Compact Wasm', 'Kompakt · Wasm'],
    z80: ['BBC BASIC', 'BBC BASIC'], pico: ['PicoBB', 'PicoBB'],
    standalone: ['Single program', 'Einzelprogramm'], visit: ['Visit + return', 'Besuch + Rückkehr'],
    tour: ['Guided tour', 'Geführte Tour'], project: ['Project tape', 'Projektkassette']
};

function variant ({id, summary}, language, edition, machine, profile, asset) {
    const [en, de] = labels[edition];
    const tape = profile === 'basic-ii';
    const suffix = tape ? ' · MODE ' + asset.mode + ' · UEF' : '';
    const editionLabel = {en: en + suffix, de: de + suffix};
    return {
        id: ['electron', id, profile, edition, language].join('-'),
        groupId: 'electron-' + id, title: id.toUpperCase(), collection: 'Electron Starter', summary,
        language: 'basic', machine, profile, kind: machine === 'stage' ? 'stage' : 'simulator',
        sourceLocale: language, editionLabel,
        routeLabel: {
            crispbasic: 'CrispBASIC', 'crispbasic-sdl': 'SDL', bbc: 'Z80',
            'pico-bbcbasic': 'Pico · BBC BASIC', 'pico-crispbasic': 'Pico · CrispBASIC',
            'basic-ii': 'Electron 32 KiB'
        }[profile],
        requires: edition === 'wasm' ? 'isolated-wasm' : edition === 'pico' ? 'machine-media' : null,
        keywords: [language === 'de' ? 'Deutsch German' : 'English Englisch',
            ...(tape ? ['cassette Kassette Acorn Electron 32 KiB BASIC II UEF'] : [])],
        // The shared gallery only needs identity, labels and a lazy source descriptor.
        resource: {provider: 'electron', id, edition, language, asset}
    };
}

export const modernExamples = activities.flatMap(activity => ['en', 'de'].flatMap(language => {
    const {full, z80} = activity.languages[language];
    const make = (edition, machine, profile, asset) => variant(activity, language, edition, machine, profile, asset);
    return [
        ...(full ? [make('full', 'stage', 'crispbasic', full), make('full', 'stage', 'crispbasic-sdl', full)] : []),
        make('wasm', 'stage', 'crispbasic-sdl'),
        make('z80', 'z80', 'bbc', z80),
        make('pico', 'pico', 'pico-bbcbasic'), make('pico', 'pico', 'pico-crispbasic')
    ];
}));

export const tapeExamples = editions => editions.map(asset =>
    variant(activities.find(a => a.id === asset.id), asset.language, asset.kind, 'acorn-electron', 'basic-ii', asset));
