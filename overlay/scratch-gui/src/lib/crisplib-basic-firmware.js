// SPDX-License-Identifier: BSD-3-Clause
import {normalizeDeviceId} from './example-bench.js';

const maxResultBytes = 8 * 1024 * 1024;

const deviceFor = profile => ({
    stm32f030: profile.args[2],
    rp2040: profile.args[2] === 'pico2' ? 'pico2' : 'pi_pico',
    'microbit-v2': 'microbit',
    atmega328p: profile.id.startsWith('avr-nano-') ? 'arduino-nano' : 'arduino-uno',
    w65c22: 'w65c02',
    stc89: 'stc89c52rc',
    'z80-latch': 'z80'
})[profile.group];

function matchesBoard(profile, circuit) {
    const device = normalizeDeviceId(deviceFor(profile));
    if (!Array.isArray(circuit?.parts)) return false;
    if (profile.group === 'rp2040') {
        const boards = circuit.parts.filter(part => normalizeDeviceId(
            part?.kind === 'mcu' ? part.params?.device : part?.kind) === 'pi-pico');
        return boards.length === 1 && (boards[0].params?.variant === 'pico2') === (device === 'pico2');
    }
    if (profile.group === 'microbit-v2')
        return circuit.parts.filter(part => normalizeDeviceId(part?.kind) === 'microbit-breakout').length === 1;
    return circuit.parts.filter(part => normalizeDeviceId(
        part?.kind === 'mcu' ? part.params?.device : part?.kind) === device).length === 1;
}

function checkBoard(profile, circuit) {
    if (!matchesBoard(profile, circuit))
        throw new Error(`The authored circuit must contain exactly one ${deviceFor(profile)} for this profile.`);
}

function stableJson(value) {
    return JSON.stringify(value, (key, entry) => entry && typeof entry === 'object' && !Array.isArray(entry) ?
        Object.fromEntries(Object.keys(entry).sort().map(name => [name, entry[name]])) : entry);
}

async function digest(value) {
    const data = typeof value === 'string' ? new TextEncoder().encode(value) : value;
    return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', data)),
        byte => byte.toString(16).padStart(2, '0')).join('');
}

function packScript(image) {
    return `import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';
const digest = value => createHash('sha256').update(value).digest('hex');
const build = JSON.parse(readFileSync('build-profile.json', 'utf8'));
const image = readFileSync(${JSON.stringify(image)});
const result = {...build, sourceHash: digest(readFileSync('program.bas')),
    imageHash: digest(image), image: image.toString('base64')};
writeFileSync('build/crispbasic-result.json', JSON.stringify(result) + '\\n');
`;
}
const scenarioNames = {
    en: {
        'gpio-motor': 'GPIO, button, LED PWM and motor',
        'i2c-peripherals': '5 V I²C peripherals',
        'spi-sensors': 'SPI and I²C peripherals',
        'sensor-snapshots': 'I²C sensor snapshots',
        l293d: 'L293D motor',
        'gpio-peripherals': 'Shift registers, keypad and TMP36',
        'keypad': '4×4 keypad',
        lcd20: 'HD44780 20×4 LCD',
        bmp280: 'BMP280 temperature and pressure',
        servo: 'RC servo',
        'oled-text': 'SSD1306 OLED',
        'sh1106-text': 'SH1106 OLED',
        tcs34725: 'TCS34725 color sensor'
    },
    de: {
        'gpio-motor': 'GPIO, Taster, LED-PWM und Motor',
        'i2c-peripherals': '5-V-I²C-Peripherie',
        'spi-sensors': 'SPI- und I²C-Peripherie',
        'sensor-snapshots': 'I²C-Sensormessungen',
        l293d: 'L293D-Motor',
        'gpio-peripherals': 'Schieberegister, Tastenfeld und TMP36',
        'keypad': '4×4-Tastenfeld',
        lcd20: 'HD44780 20×4 LCD',
        bmp280: 'BMP280 Temperatur und Druck',
        servo: 'RC-Servo',
        'oled-text': 'SSD1306 OLED',
        'sh1106-text': 'SH1106 OLED',
        tcs34725: 'TCS34725-Farbsensor'
    }
};
const profileLabels = (board, scenario, boardDe = board) => ({
    label: `${board} · ${scenarioNames.en[scenario]}`,
    labelDe: `${boardDe} · ${scenarioNames.de[scenario]}`
});

const shiftAdcLabels = board => ({
    label: `${board} · Shift registers, seven-segment digit and TMP36`,
    labelDe: `${board} · Schieberegister, Siebensegmentanzeige und TMP36`
});

const displaySensorServo = ['lcd20', 'oled-text', 'sh1106-text', 'bmp280', 'servo'];

const picoProfiles = ['l293d', 'gpio-motor', 'lcd20', 'gpio-peripherals', 'oled-text', 'sh1106-text', 'bmp280', 'servo',
    'i2c-peripherals', 'spi-sensors', 'sensor-snapshots'].map(scenario => ({
    id: `pico-${scenario}`, ...profileLabels('Pico RP2040', scenario), group: 'rp2040',
    fixture: `crisplib-pico-${scenario}/circuit.json`, args: [scenario === 'i2c-peripherals' ? 'peripherals' : scenario, 'build'], extension: 'uf2'
}));

const standaloneI2cDevices = [
    ['pcf8574', 'PCF8574 expander', 'PCF8574-Portexpander'],
    ['mcp4725', 'MCP4725 DAC', 'MCP4725-DAC'],
    ['at24c02', 'AT24C02 EEPROM', 'AT24C02-EEPROM'],
    ['ds3231', 'DS3231 clock', 'DS3231-Uhr'],
    ['hd44780', 'HD44780 16×2 display', 'HD44780-16×2-Anzeige']
];

const standaloneI2cSensors = [
    ['tcs34725', 'TCS34725 color sensor', 'TCS34725-Farbsensor'],
    ['ina219', 'INA219 current and bus voltage', 'INA219 Strom und Busspannung'],
    ['mpu6050', 'MPU6050 motion sensor', 'MPU6050-Bewegungssensor'],
    ['veml7700', 'VEML7700 ambient light sensor', 'VEML7700-Umgebungslichtsensor'],
    ['sgp30', 'SGP30 raw gas readings', 'SGP30-Gasrohwerte']
];

const standaloneSpiAndI2cDevices = [
    ['max7219', 'MAX7219 LED matrix', 'MAX7219 LED-Matrix'],
    ['mcp3008', 'MCP3008 ADC', 'MCP3008 ADC'],
    ['bh1750', 'BH1750 light sensor', 'BH1750 Lichtsensor'],
    ['as5600', 'AS5600 angle sensor', 'AS5600 Winkelsensor'],
    ['ssd1306', 'SSD1306 OLED display', 'SSD1306 OLED-Anzeige']
];

const standaloneShiftAdcDevices = [
    ['74hc595', '74HC595 output shift register', '74HC595-Ausgabeschieberegister'],
    ['74hc165', '74HC165 input shift register', '74HC165-Eingabeschieberegister'],
    ['seven-segment', 'Seven-segment digit', 'Siebensegmentanzeige'],
    ['tmp36', 'TMP36 temperature sensor', 'TMP36-Temperatursensor']
];

const standaloneGpioDevices = [
    ...standaloneShiftAdcDevices,
    ['keypad', '4×4 keypad', '4×4-Tastenfeld']
];

const standaloneBasicGpioLessons = [
    ['gpio-input', 'Raw button input', 'Tastereingang'],
    ['gpio-output', 'Digital LED output', 'Digitaler LED-Ausgang'],
    ['gpio', 'Debounced button and LED', 'Entprellter Taster und LED'],
    ['pwm', 'LED PWM', 'LED-PWM'],
    ['pwm-stop', 'LED PWM stop', 'LED-PWM-Stopp']
];

const shiftRegisterLesson = ['shift-registers', 'Shift registers and seven-segment digit',
    'Schieberegister und Siebensegmentanzeige'];

const extendedBasicGpioLessons = [
    ...standaloneBasicGpioLessons, ['button-led', 'Continuous button and LED', 'Taster und LED im Dauerbetrieb']
];
const basicGpioBench = lesson => lesson === 'button-led' ? 'gpio' : lesson;

const microbitProfiles = [
    {scenario: 'gpio-motor', ...profileLabels('micro:bit V2', 'gpio-motor')},
    ...['gpio-peripherals', 'keypad', ...displaySensorServo].map(scenario => ({
        scenario,
        ...(scenario === 'gpio-peripherals' ? shiftAdcLabels('micro:bit V2') : profileLabels('micro:bit V2', scenario))
    })),
    ...[...standaloneI2cDevices, ...standaloneI2cSensors, ...standaloneSpiAndI2cDevices, ...standaloneShiftAdcDevices, shiftRegisterLesson, ...standaloneBasicGpioLessons].map(([scenario, label, labelDe]) => ({
        scenario, label: `micro:bit V2 · ${label}`, labelDe: `micro:bit V2 · ${labelDe}`
    }))
].map(({scenario, ...labels}) => ({
    id: `microbit-v2-${scenario}`, group: 'microbit-v2', ...labels,
    fixture: `crisplib-microbit-v2-${scenario}/circuit.json`,
    args: ['build', scenario === 'gpio-motor' ? 'gpio-motor-workbench' : scenario], extension: 'hex'
}));

const stm32Profiles = [
    ['stm32f030', 'STM32F030', 'stm32'],
    ['stm32g030', 'STM32G030', 'stm32g030']
].flatMap(([board, name, fixture]) => [
    ...['l293d', 'lcd20', 'oled-text', 'sh1106-text', 'tcs34725', 'gpio-peripherals', 'keypad', 'bmp280', 'servo'].map(scenario => ({
        scenario,
        ...(scenario === 'gpio-peripherals' ? shiftAdcLabels(name) : profileLabels(name, scenario))
    })),
    ...[...standaloneI2cDevices, ...standaloneI2cSensors.filter(([scenario]) => scenario !== 'tcs34725'), ...standaloneSpiAndI2cDevices, ...standaloneShiftAdcDevices, shiftRegisterLesson, ...extendedBasicGpioLessons].map(([scenario, label, labelDe]) => ({
        scenario, label: `${name} · ${label}`, labelDe: `${name} · ${labelDe}`
    }))
].map(({scenario, ...labels}) => ({
    id: `${board}-${scenario}`, ...labels, group: 'stm32f030',
    fixture: `crisplib-${fixture}-${basicGpioBench(scenario)}/circuit.json`,
    args: [scenario, 'build', board], extension: 'bin'
})));

const picoDeviceProfiles = [
    ['pico', 'Pico RP2040', 'uf2'],
    ['pico2', 'Pico 2 (RP2350)', 'elf']
].flatMap(([board, name, extension]) => [
    ...standaloneI2cDevices, ...standaloneI2cSensors, ...standaloneSpiAndI2cDevices,
    ...standaloneGpioDevices, shiftRegisterLesson,
    ...extendedBasicGpioLessons
].map(([scenario, label, labelDe]) => ({
    id: `${board}-${scenario}`, group: 'rp2040',
    label: `${name} · ${label}`, labelDe: `${name} · ${labelDe}`,
    fixture: `crisplib-${board}-${basicGpioBench(scenario)}/circuit.json`, args: [scenario, 'build', board], extension
})));


const pico2Profiles = [...displaySensorServo, 'gpio-motor', 'gpio-peripherals', 'l293d',
    'i2c-peripherals', 'spi-sensors', 'sensor-snapshots'].map(scenario => ({
    id: 'pico2-' + scenario, group: 'rp2040',
    ...(scenario === 'gpio-peripherals' ? shiftAdcLabels('Pico 2 (RP2350)') : profileLabels('Pico 2 (RP2350)', scenario)),
    fixture: 'crisplib-pico2-' + scenario + '/circuit.json', args: [scenario === 'i2c-peripherals' ? 'peripherals' : scenario, 'build', 'pico2'], extension: 'elf'
}));

const avrProfiles = [['uno', 'Uno R3'], ['nano', 'Classic Nano', 'Klassischer Nano']]
    .flatMap(([board, name, nameDe]) => [
        ...['l293d', 'gpio-motor', 'gpio-peripherals', ...displaySensorServo].map(scenario => ({
            scenario,
            ...profileLabels(name, scenario, nameDe)
        })),
        ...[...standaloneI2cDevices, ...standaloneI2cSensors, ...standaloneSpiAndI2cDevices,
            ['max7219-chain', 'Two MAX7219 matrices', 'Zwei MAX7219-Matrizen'], ...standaloneGpioDevices, shiftRegisterLesson, ...extendedBasicGpioLessons].map(([scenario, label, labelDe]) => ({
            scenario,
            label: `${name} · ${label}`, labelDe: `${nameDe ?? name} · ${labelDe}`
        }))
    ].map(({scenario, ...labels}) => ({
        id: `avr-${board}-${scenario}`, group: 'atmega328p', ...labels,
        fixture: `crisplib-avr-${basicGpioBench(scenario)}/${board}.json`, args: ['build', scenario], extension: 'hex'
    })));

const stc89Profiles = [
    ['button-led', 'Button and LED', 'Taster und LED', 'gpio-motor'],
    ['l293d', 'L293D motor', 'L293D-Motor', 'gpio-motor'],
    ['gpio-motor', 'GPIO, button, LED PWM and motor', 'GPIO, Taster, LED-PWM und Motor', 'gpio-motor-workbench'],
    ['shift-registers', 'Shift registers and seven-segment digit', 'Schieberegister und Siebensegmentanzeige'],
    ['gpio-peripherals', 'Shift registers, seven-segment digit and TMP36', 'Schieberegister, Siebensegmentanzeige und TMP36'],
    ['i2c-peripherals', scenarioNames.en['i2c-peripherals'], scenarioNames.de['i2c-peripherals']],
    ['spi-sensors', scenarioNames.en['spi-sensors'], scenarioNames.de['spi-sensors']],
    ['sensor-snapshots', scenarioNames.en['sensor-snapshots'], scenarioNames.de['sensor-snapshots']],
    ...standaloneBasicGpioLessons,
    ...standaloneShiftAdcDevices.filter(([scenario]) => scenario !== 'tmp36'),
    ['tmp36', 'TMP36 temperature', 'TMP36-Temperatur'],
    ['keypad', '4×4 keypad', '4×4-Tastenfeld'],
    ...standaloneI2cDevices,
    ...standaloneI2cSensors,
    ...standaloneSpiAndI2cDevices,
    ['bmp280', scenarioNames.en.bmp280, scenarioNames.de.bmp280],
    ['servo', scenarioNames.en.servo, scenarioNames.de.servo],
    ['lcd20', scenarioNames.en.lcd20, scenarioNames.de.lcd20],
    ['oled-text', scenarioNames.en['oled-text'], scenarioNames.de['oled-text']],
    ['sh1106-text', scenarioNames.en['sh1106-text'], scenarioNames.de['sh1106-text']]
].map(([scenario, label, labelDe, provider = scenario]) => ({
    id: `stc89-${scenario}`, group: 'stc89', label: `STC89 · ${label}`, labelDe: `STC89 · ${labelDe}`,
    fixture: `crisplib-stc89-${scenario}/circuit.json`, args: ['build', provider], extension: 'ihx'
}));

const retroDisplays = ['lcd20', 'oled-text', 'sh1106-text'];

const z80Profiles = [
    ...['gpio-motor', 'gpio-peripherals', 'keypad', 'servo', 'bmp280', ...retroDisplays].map(scenario => ({
        scenario,
        ...(scenario === 'gpio-peripherals' ? shiftAdcLabels('Z80/CP/M') : profileLabels('Z80/CP/M', scenario))
    })),
    ...[...standaloneI2cDevices, ...standaloneI2cSensors, ...standaloneSpiAndI2cDevices, ...standaloneShiftAdcDevices, shiftRegisterLesson, ...extendedBasicGpioLessons].map(([scenario, label, labelDe]) => ({
        scenario, label: `Z80/CP/M · ${label}`, labelDe: `Z80/CP/M · ${labelDe}`
    }))
].map(({scenario, ...labels}) => ({
    id: `z80-${scenario}`, group: 'z80-latch', builder: 'z80-circuit', ...labels,
    fixture: `crisplib-z80-${basicGpioBench(scenario)}/circuit.json`, args: [scenario, 'build'], extension: 'com'
}));

const viaProfiles = [
    ['gpio-motor', profileLabels('65C02 with W65C22', 'gpio-motor', '65C02 mit W65C22')],
    ['servo', profileLabels('65C02 with W65C22', 'servo', '65C02 mit W65C22')],
    ['gpio-peripherals', shiftAdcLabels('65C02 with W65C22')],
    ['keypad', profileLabels('65C02 with W65C22', 'keypad', '65C02 mit W65C22')],
    ...[...standaloneShiftAdcDevices, shiftRegisterLesson, ...extendedBasicGpioLessons].map(([scenario, label, labelDe]) => [
        scenario, {label: `65C02 with W65C22 · ${label}`, labelDe: `65C02 mit W65C22 · ${labelDe}`}
    ])
].map(([scenario, labels]) => ({
    id: `via-${scenario}`, group: 'w65c22', builder: 'w65c22-gpio-peripherals', ...labels,
    fixture: `crisplib-via-${basicGpioBench(scenario)}/circuit.json`, args: ['build', scenario], extension: 'rom'
}));

export const crispBasicFirmwareProfiles = Object.freeze([
    ...stm32Profiles, ...picoProfiles, ...pico2Profiles, ...picoDeviceProfiles, ...avrProfiles, ...microbitProfiles, ...stc89Profiles, ...z80Profiles, ...viaProfiles,
    ...[
        {scenario: 'i2c-peripherals', provider: 'peripherals', label: '65C02 with W65C22 · I²C peripherals',
            labelDe: '65C02 mit W65C22 · I²C-Peripherie'},
        {scenario: 'sensor-snapshots', label: '65C02 with W65C22 · I²C sensor snapshots',
            labelDe: '65C02 mit W65C22 · I²C-Sensormessungen'},
        {scenario: 'spi-sensors', label: '65C02 with W65C22 · SPI and I²C peripherals',
            labelDe: '65C02 mit W65C22 · SPI- und I²C-Peripherie'},
        ...['bmp280', ...retroDisplays].map(scenario => ({
            scenario, ...profileLabels('65C02 with W65C22', scenario, '65C02 mit W65C22')
        })),
        ...[...standaloneI2cDevices, ...standaloneI2cSensors, ...standaloneSpiAndI2cDevices].map(([scenario, label, labelDe]) => ({
            scenario, label: `65C02 with W65C22 · ${label}`, labelDe: `65C02 mit W65C22 · ${labelDe}`
        }))
    ].map(({scenario, provider = scenario, ...labels}) => ({
        id: `via-${scenario}`, ...labels,
        group: 'w65c22', builder: 'w65c22-i2c', fixture: `crisplib-via-${scenario}/circuit.json`,
        args: ['build', provider], extension: 'rom'
    })),
    {id: 'via-l293d', ...profileLabels('Eater 6502 with W65C22', 'l293d', 'Eater 6502 mit W65C22'), group: 'w65c22',
        fixture: 'crisplib-via-l293d/circuit.json', args: ['build'], extension: 'rom'},
    {id: 'z80-l293d', ...profileLabels('Z80/CP/M', 'l293d'), group: 'z80-latch',
        fixture: 'crisplib-z80-l293d/circuit.json', args: ['build'], extension: 'com'}
]);

export function crispBasicFirmwareProfilesForCircuit(circuit) {
    if (!circuit?.parts?.length) return crispBasicFirmwareProfiles;
    return crispBasicFirmwareProfiles.filter(profile => matchesBoard(profile, circuit));
}

export async function crispBasicZ80MachineConfig(profile, circuit) {
    const [{extractMachine}, {extractZ80Machine}, {CPM64K}] = await Promise.all([
        import('bw-circuit-ui/model/machine-extract.js'), import('bw-board/z80-extract.js'),
        import('bw-board/z80-machine.js')
    ]);
    const result = extractMachine(circuit, {extractZ80Machine});
    if (!result.ok || !result.ports.some(port => port.kind === 'latch' && port.at === 0x40) ||
        (profile.id !== 'z80-l293d' && !result.ports.some(port => port.kind === 'buffer' && port.at === 0x41)))
        return null;
    let end = 0;
    for (const region of [...result.regions].sort((a, b) => a.start - b.start)) {
        if (region.kind !== 'ram' || region.start !== end) return null;
        end = region.end + 1;
    }
    return end === 0x10000 ? {...CPM64K, regions: result.regions, ports: result.ports} : null;
}

const builders = {
    stm32f030: ['build-stm32f030-circuit.sh', 'Arm GNU Toolchain with newlib-nano on PATH.'],
    rp2040: ['build-pico-circuit.sh', 'Arm GNU Toolchain, CMake, Ninja, and picotool on PATH. Set PICO_SDK_PATH to your Pico SDK.'],
    'microbit-v2': ['build-microbit-v2-circuit.sh', 'Arm GNU Toolchain with newlib-nano on PATH.'],
    atmega328p: ['build-atmega328p-circuit.sh', 'avr-gcc and avr-objcopy on PATH.'],
    w65c22: ['build-w65c22-l293d.sh', 'Set MOS_EATER_CLANG to your LLVM-MOS mos-eater-clang executable.'],
    'w65c22-i2c': ['build-w65c22-i2c-examples.sh',
        'Set MOS_EATER_CLANG to your LLVM-MOS mos-eater-clang executable. Use the Eater W65C22 map.'],
    'w65c22-gpio-peripherals': ['build-w65c22-gpio-peripherals.sh',
        'Set MOS_EATER_CLANG to your LLVM-MOS mos-eater-clang executable. Use the reference W65C22 and ROM map.'],
    stc89: ['build-stc89-circuit.sh', 'SDCC and Python 3 on PATH. Fast I²C recipes also require sdas8051 and a C preprocessor. The firmware uses a 22.1184 MHz oscillator.'],
    'z80-latch': ['build-z80-l293d.sh', 'Set ACK to your CP/M-capable ACK executable and ACKDIR to its installation if needed.'],
    'z80-circuit': ['build-z80-circuit.sh', 'Set ACK to your CP/M-capable ACK executable and ACKDIR to its staged installation. Use the reference port map with the latch at 0x40 and the input buffer at 0x41.']
};

function sdkFiles(sdk, group, builder) {
    const incomplete = 'The installed CrispLib firmware package is incomplete. Rebuild Brickwright with the matching Circuit assets.';
    const platform = sdk?.platforms?.[group];
    const maps = [sdk?.common, platform];
    if (sdk?.schemaVersion !== 1 || maps.some(map => !map || typeof map !== 'object' || Array.isArray(map))) {
        throw new Error(incomplete);
    }
    const files = {...sdk.common, ...platform};
    const required = ['LICENSE', 'bindings/circuit/basic-native.json', 'c/core/circuit_api.c',
        'include/crisp/circuit_api.h', `tools/${builder}`];
    if (required.some(name => typeof files[name] !== 'string' || !files[name].trim())) throw new Error(incomplete);
    const names = new Set(['program.bas', 'reference-circuit.json', 'circuit.json', 'build-profile.json',
        'pack-result.mjs', 'build.sh', 'readme.md']);
    const directories = new Set(['build']);
    for (const [name, content] of maps.flatMap(Object.entries)) {
        const folded = name.toLowerCase();
        const components = folded.split('/');
        if (typeof content !== 'string' || names.has(folded) || /[\\:\x00-\x1f]/.test(name) ||
            components.some(part => !part || part.endsWith('.') || part.endsWith(' '))) {
            throw new Error('The installed CrispLib firmware package contains invalid or conflicting files.');
        }
        names.add(folded);
        for (let count = 1; count < components.length; count++) directories.add(components.slice(0, count).join('/'));
    }
    if ([...directories].some(name => names.has(name))) {
        throw new Error('The installed CrispLib firmware package contains invalid or conflicting files.');
    }
    return Object.fromEntries(Object.entries(files).filter(([name]) =>
        !name.startsWith('tools/build-') || name === `tools/${builder}`));
}

export async function exportCrispBasicCircuit ({source, profileId, fetchAsset = globalThis.fetch, baseURL, signal, authoredCircuit}) {
    const profile = crispBasicFirmwareProfiles.find(item => item.id === profileId);
    if (!profile || typeof source !== 'string' || !source.trim()) throw new Error('Choose a firmware profile and enter a CrispBASIC program.');
    signal?.throwIfAborted();
    const snapshot = authoredCircuit ? JSON.stringify(authoredCircuit, null, 2) : null;
    const capturedCircuit = snapshot && JSON.parse(snapshot);
    if (snapshot) checkBoard(profile, capturedCircuit);
    const base = baseURL || globalThis.document.baseURI;
    const load = async path => {
        const response = await fetchAsset(new URL(path, base), {signal});
        if (!response.ok) throw new Error(`The app could not load ${path} (${response.status}).`);
        return response.json();
    };
    const [sdk, circuit, {default: JSZip}] = await Promise.all([
        load('static/ack-circuit/basic-firmware.json'), load(`examples/${profile.fixture}`), import('jszip')
    ]);
    signal?.throwIfAborted();
    const [builder, tools] = builders[profile.builder || profile.group];
    const files = sdkFiles(sdk, profile.group, builder);
    const zip = new JSZip();
    const date = new Date('2000-01-01T00:00:00Z');
    const add = (name, value) => zip.file(name, value, {date, createFolders: false});
    for (const [name, content] of Object.entries(files)) add(name, content);
    add('program.bas', source);
    add('reference-circuit.json', JSON.stringify(circuit, null, 2) + '\n');
    const imagePath = `build/crispbasic.${profile.extension}`;
    if (snapshot) {
        add('circuit.json', snapshot + '\n');
        add('build-profile.json', JSON.stringify({schemaVersion: 1, profileId, format: profile.extension,
            board: deviceFor(profile), circuitHash: await digest(stableJson(capturedCircuit)),
            sdkHash: await digest(stableJson(sdk))}, null, 2) + '\n');
        add('pack-result.mjs', packScript(imagePath));
    }
    add('build.sh', `#!/bin/sh
set -eu
cd -- "$(dirname -- "$0")"
CRISPBASIC_PROGRAM=program.bas sh tools/${builder} ${profile.args.join(' ')}
${snapshot ? 'node pack-result.mjs\n' : ''}`);
    add('README.md', `# ${profile.label}

This archive contains the CrispBASIC source exported by Brickwright. To change it, edit the Code Editor draft and export it again.

You need CrispBASIC with the --crisplib-circuit-api option${snapshot ? ' and Node.js' : ''}. Set CRISPBASIC to an absolute path to the executable if it is outside PATH.

${tools}

Run this command from the extracted folder.

    CRISPBASIC=crispbasic sh build.sh

The native image is ${imagePath}.${profile.extension === 'elf' ?
        ' The build also writes build/crispbasic.uf2 for the physical Pico 2.' : ''} Keep the wiring and named function pin arguments in sync.
${snapshot ? 'Open the original Code Editor project and choose Load rebuilt CrispLib firmware… to load build/crispbasic-result.json. The file carries the board, source and circuit identity. The circuit.json file records the authored wiring.' :
        'Load the image on the corresponding board using Brickwright’s firmware controls.'}
The reference-circuit.json file is the tested schematic for this recipe.

The Code Editor's Run in Circuit action uses the hosted interpreter. This project builds a CPU firmware image with your local toolchain.
`);
    signal?.throwIfAborted();
    const bytes = await zip.generateAsync({type: 'uint8array', compression: 'DEFLATE'});
    signal?.throwIfAborted();
    return {name: `crispbasic-${profile.id}.zip`, bytes};
}


export async function readCrispBasicFirmwareResult(file, {source, circuit, loadSdk}) {
    if (!file?.size) throw new Error('Choose a nonempty CrispLib firmware result file.');
    if (file.size > maxResultBytes) throw new Error('The CrispLib firmware result exceeds 8 MiB.');
    const circuitJson = stableJson(circuit);
    const snapshot = circuitJson && JSON.parse(circuitJson);
    const contents = await file.text();
    let result;
    try {
        result = JSON.parse(contents);
    } catch (error) {
        throw new Error('The CrispLib firmware result is not valid JSON.', {cause: error});
    }
    const profile = crispBasicFirmwareProfiles.find(item => item.id === result?.profileId);
    if (result?.schemaVersion !== 1 || !profile || result.format !== profile.extension ||
        result.board !== deviceFor(profile) || typeof result.image !== 'string')
        throw new Error('Choose a build/crispbasic-result.json file from a matching CrispLib firmware project.');
    checkBoard(profile, snapshot);
    if (result.sourceHash !== await digest(source))
        throw new Error('The BASIC source changed since this firmware was built. Build the current source again.');
    if (result.circuitHash !== await digest(circuitJson))
        throw new Error('The circuit changed since export. Export and build this circuit again.');
    if (result.sdkHash !== await digest(stableJson(await loadSdk())))
        throw new Error('This firmware project uses a different installed CrispLib provider. Export it again.');
    let bytes;
    try {
        bytes = Uint8Array.from(atob(result.image), char => char.charCodeAt(0));
    } catch (error) {
        throw new Error('The firmware result contains invalid image encoding.', {cause: error});
    }
    if (!bytes.length || result.imageHash !== await digest(bytes))
        throw new Error('The firmware image is empty or its checksum does not match.');
    if (profile.extension === 'ihx') {
        const {validate8051Hex} = await import('./bw-asm/stc-image.js');
        const text = new TextDecoder().decode(bytes);
        validate8051Hex(text, 8192);
        return {profile, device: result.board, text};
    }
    if (profile.extension === 'hex') {
        const text = new TextDecoder().decode(bytes);
        const records = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
        const eof = /^:00000001FF$/i;
        if (!eof.test(records.at(-1)) || records.slice(0, -1).some(line => eof.test(line)) ||
            !records.some(line => /^:(?!00)[0-9a-f]{6}00/i.test(line)))
            throw new Error('Expected complete Intel HEX firmware with flash data.');
        if (profile.group === 'microbit-v2') {
            const {labwiredFirmwareImage} = await import('./bw-debug/labwired-firmware.js');
            const {address, image} = labwiredFirmwareImage({text}, 'microbit_v2');
            const view = new DataView(image.buffer, image.byteOffset, image.byteLength);
            const reset = image.length >= 8 ? view.getUint32(4, true) : 0;
            if (address !== 0 || !(reset & 1) || reset >= image.length || view.getUint32(0, true) !== 0x20020000)
                throw new Error('The micro:bit V2 vector table or flash range does not match this board.');
        } else {
            const {parseIntelHex} = await import('bw-board/intel-hex.js');
            parseIntelHex(text, 32256);
        }
        return {profile, device: result.board, text};
    }
    const view = new DataView(bytes.buffer);
    if (profile.extension === 'bin') {
        const g030 = profile.args[2] === 'stm32g030';
        const start = 0x08000000;
        const stack = g030 ? 0x20002000 : 0x20001000;
        const reset = bytes.length >= 8 ? view.getUint32(4, true) : 0;
        if (bytes.length < 16 || bytes.length > (g030 ? 32768 : 16384) ||
            view.getUint32(0, true) !== stack || !(reset & 1) || reset < start || reset >= start + bytes.length)
            throw new Error('The STM32 vector table or flash range does not match this board.');
    } else if (profile.extension === 'elf') {
        const {validatePico2Elf} = await import('./bw-debug/labwired-firmware.js');
        validatePico2Elf(bytes);
    } else if (profile.extension === 'uf2') {
        const {FLASH_BASE} = await import('bw-board/uf2.js');
        if (bytes.length % 512 !== 0 || bytes.length > 4 * 1024 * 1024)
            throw new Error('Invalid Pico UF2 size.');
        const blockCount = bytes.length / 512;
        const seen = new Set();
        const ranges = [];
        for (let offset = 0; offset < bytes.length; offset += 512) {
            const flags = view.getUint32(offset + 8, true);
            const address = view.getUint32(offset + 12, true);
            const size = view.getUint32(offset + 16, true);
            const index = view.getUint32(offset + 20, true);
            if (view.getUint32(offset, true) !== 0x0a324655 || view.getUint32(offset + 4, true) !== 0x9e5d5157)
                throw new Error('The Pico UF2 has invalid block magic.');
            if (view.getUint32(offset + 508, true) !== 0x0ab16f30 ||
                view.getUint32(offset + 24, true) !== blockCount || index >= blockCount || seen.has(index))
                throw new Error('The Pico UF2 has missing, duplicated, or incomplete blocks.');
            if ((flags & 0x1001) || ((flags & 0x2000) && view.getUint32(offset + 28, true) !== 0xe48bff56))
                throw new Error('Expected a Pico RP2040 flash image.');
            if (address < FLASH_BASE || !size || size > 476 || address + size > FLASH_BASE + 2 * 1024 * 1024)
                throw new Error('Pico UF2 block is outside flash.');
            seen.add(index);
            ranges.push([address, address + size]);
        }
        if (ranges[0][0] !== FLASH_BASE) throw new Error('The Pico UF2 omits the flash boot block.');
        ranges.sort((left, right) => left[0] - right[0]);
        let previousEnd = FLASH_BASE;
        let bootEnd = FLASH_BASE;
        for (const [start, end] of ranges) {
            if (start < previousEnd) throw new Error('The Pico UF2 has overlapping flash blocks.');
            if (start === bootEnd) bootEnd = end;
            previousEnd = end;
        }
        if (bootEnd < FLASH_BASE + 256 + 8)
            throw new Error('The Pico UF2 omits the full flash boot block or reset vector.');
    } else if (profile.extension === 'rom') {
        const reset = bytes.length === 32768 ? view.getUint16(0x7ffc, true) : 0;
        if (reset < 0x8000 || reset === 0xffff) throw new Error('Expected a 32 KiB Eater ROM with a reset vector.');
    } else if (bytes.length > 0x10000 - 0x100) {
        throw new Error('The COM image exceeds the CP/M memory range.');
    }
    return {profile, device: result.board, bytes};
}
