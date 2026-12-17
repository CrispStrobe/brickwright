// SPDX-License-Identifier: BSD-3-Clause
import {normalizeDeviceId} from './example-bench.js';

const nativeId = /^crisplib-(?:avr|microbit-v2|pico2?|stc89|stm32g030|stm32|via|z80)-(.+?)-(ack-basic|ack-pascal|crispbasic|cowgol|logo|pascal)$/;
const nativeToEditable = {'l293d': 'motor', 'button-led': 'gpio', keypad: 'keypad-4x4', 'sh1106-text': 'sh1106'};
const languages = {basic: 'CrispBASIC', 'ack-basic': 'ACK EM BASIC', logo: 'CrispLogo',
    cowgol: 'Cowgol', pascal: 'ACK Pascal'};
const aliases = {crispbasic: 'basic', 'ack-pascal': 'pascal'};
const nativeTitles = {
    'gpio-peripherals': ['Shift registers, display, and analog input', 'Schieberegister, Anzeige und Analogeingang'],
    'gpio-motor': ['GPIO, motor and servo timing', 'GPIO-, Motor- und Servosteuerung'],
    'i2c-peripherals': ['I²C peripherals', 'I²C-Peripherie'],
    'sensor-snapshots': ['I²C sensor snapshots', 'I²C-Sensormessungen'],
    'spi-sensors': ['SPI and I²C peripherals', 'SPI- und I²C-Peripherie'],
    'shift-registers': ['Shift registers and seven-segment digit', 'Schieberegister und Siebensegmentziffer'],
    lcd20: ['HD44780 20×4 text', 'HD44780 20×4-Text'],
    'oled-text': ['SSD1306 OLED text', 'SSD1306 OLED-Text'],
    'sh1106-text': ['SH1106 OLED text', 'SH1106 OLED-Text']
};

const nativeDescription = {
    en: 'Choose a chip and language, then start the simulation. The circuit loads with the firmware for that chip.',
    de: 'Wähle Chip und Sprache und starte dann die Simulation. Die Schaltung lädt die passende Firmware.'
};
const combinedDescription = {
    en: 'Choose a chip and language. If the example opens in Code, choose Run in Circuit. If it loads firmware, start the simulation in Circuit.',
    de: 'Wähle Chip und Sprache. Falls sich Code öffnet, klicke auf „In der Schaltung ausführen“. Falls Firmware geladen wird, starte die Simulation in Circuit.'
};

const titleWithoutNativeTarget = title => Object.fromEntries(Object.entries(title).map(([locale, label]) => [
    locale, label.replace(/^CrispLib (?:AVR|micro:bit V2|Pico(?: 2)?|STC89|STM32G030|STM32F030|STM32|65C02|Z80)[ -]/, 'CrispLib ')
        .replace(/ · [^·]+$/, '')
]));

export function crispLibFirmwareEdition (example) {
    const match = nativeId.exec(example.id);
    if (!match || !example.files?.rom) return null;
    const [, nativeFamily, suffix] = match;
    const family = nativeToEditable[nativeFamily] || nativeFamily;
    const language = aliases[suffix] || suffix;
    const title = nativeTitles[family];
    return {family, language, label: languages[language], title: title ?
        {en: `CrispLib ${title[0]}`, de: `CrispLib ${title[1]}`} : titleWithoutNativeTarget(example.title)};
}

export function crispLibExampleGallery (examples, editable) {
    const nativeFamilies = new Map();
    for (const example of examples) {
        const edition = crispLibFirmwareEdition(example);
        if (!edition || !example.targets?.length) continue;
        const {family, language, title} = edition;
        if (!nativeFamilies.has(family)) nativeFamilies.set(family, {first: example, title, byDevice: new Map()});
        const {byDevice} = nativeFamilies.get(family);
        for (const device of example.targets) {
            if (!byDevice.has(device)) byDevice.set(device, new Map());
            byDevice.get(device).set(language, example);
        }
    }

    const codeCards = new Map(editable.map(card => [card.id, card]));
    const grouped = new Set();
    for (const [family, {first, title, byDevice}] of nativeFamilies) {
        const id = `crisplib-${family}`;
        const codeCard = codeCards.get(id);
        const nativeDevices = [...byDevice.keys()];
        if (!nativeDevices.length) continue;
        for (const device of nativeDevices) {
            for (const entry of byDevice.get(device).values()) grouped.add(entry);
        }

        const codeByLanguage = new Map(codeCard?.variants.map(variant => [variant.codeExample.language, variant]));
        const targets = [...new Set([...(codeCard?.targets || []), ...nativeDevices])];
        const devices = [...new Set([...(codeCard?.devices || []), ...targets])];
        const transformRefused = {...codeCard?.transformRefused};
        for (const device of nativeDevices) delete transformRefused[device];

        const variants = Object.entries(languages).flatMap(([language, label]) => {
            const native = nativeDevices.filter(device => byDevice.get(device).has(language));
            const code = codeByLanguage.get(language);
            const available = [...new Set([...(code ? codeCard.targets : []), ...native])];
            if (!available.length) return [];
            return [{
                ...(code || {id: language, label}),
                availableDevices: available,
                nativeByDevice: Object.fromEntries(native.map(device => [device, byDevice.get(device).get(language)]))
            }];
        });
        codeCards.set(id, {
            id, title: codeCard?.title || title,
            kind: codeCard?.kind || 'circuit', category: 'CrispLib', difficulty: first.difficulty,
            artworkUrl: codeCard?.artworkUrl || first.artworkUrl, authored: codeCard?.authored || nativeDevices[0],
            desc: codeCard ? combinedDescription : nativeDescription,
            devices, targets, transformRefused, variants
        });
    }
    const authored = examples.filter(example => !grouped.has(example)).map(example => {
        if (example.id !== 'disp-led-matrix') return example;
        const codeCard = codeCards.get('crisplib-max7219-scroll');
        if (!codeCard) return example;
        codeCards.delete(codeCard.id);
        return {
            ...example,
            devices: [...new Set([...example.devices, ...codeCard.targets])],
            targets: [...new Set([...example.targets, ...codeCard.targets])],
            variants: [
                {id: 'pseudocode', label: 'Pseudocode', circuitExample: example, availableDevices: example.targets},
                ...codeCard.variants.map(variant => ({...variant, availableDevices: codeCard.targets}))
            ]
        };
    });
    return [...authored, ...codeCards.values()];
}

export function resolveCrispLibGalleryChoice (example, options = {}) {
    if (!example.variants?.some(variant => variant.nativeByDevice || variant.circuitExample)) return {example, options};
    const device = normalizeDeviceId(options.device || example.authored);
    const variant = options.variant ? example.variants.find(item => item.id === options.variant) : example.variants[0];
    if (!variant) return {error: 'This Circuit example does not have the selected language.'};
    if (!example.targets.includes(device)) return {
        error: example.transformRefused[device] || `This Circuit example has no ${device} route.`
    };
    if (!variant.availableDevices.includes(device)) return {
        error: `This Circuit example has no ${variant.label} route for ${device}.`
    };
    const native = variant.nativeByDevice?.[device];
    if (!options.requireWired && native?.id === 'crisplib-avr-servo-crispbasic' &&
        variant.codeExample?.machines.includes(device)) {
        return {example, options: {...options, device, bench: undefined, variant: variant.id}};
    }
    const selected = native || variant.circuitExample;
    if (selected) {
        // Resolve the bench from the selected entry for either the authored
        // Pseudocode program or the selected native firmware.
        return {example: selected, options: {...options, device, bench: undefined, variant: undefined}};
    }
    return {example, options: {...options, device}};
}
