// SPDX-License-Identifier: BSD-3-Clause
import {CRISP_BASIC_CIRCUIT_API, CRISP_BASIC_CIRCUIT_MODULES} from './crisplib-basic-bindings.js';

const dependencies = {
    gpio: ['digital-controls'], pcf8574: ['digital-controls'], 'gpio-peripherals': ['digital-controls'],
    hd44780: ['pcf8574'], servo: ['pwm'],
    max7219: ['spi-transfer', 'digital-controls'], mcp3008: ['spi-transfer'], nrf24: ['spi-transfer', 'digital-controls'],
    ds3231: ['i2c-transfer'], mcp4725: ['i2c-transfer'], at24c02: ['i2c-transfer'],
    bh1750: ['i2c-transfer'], as5600: ['i2c-transfer'], ssd1306: ['i2c-transfer', 'oled-canvas', 'oled-data'],
    bmp280: ['i2c-transfer'], sensors: ['i2c-transfer']
};
const aliases = {sh1106: 'ssd1306',l293d: 'motor', 'led-pwm': 'pwm', tcs34725: 'sensors', ina219: 'sensors',
    mpu6050: 'sensors', veml7700: 'sensors', sgp30: 'sensors',
    '74hc595': 'gpio-peripherals', '74hc165': 'gpio-peripherals',
    'seven-segment': 'gpio-peripherals', 'keypad-4x4': 'gpio-peripherals', tmp36: 'mcp3008', nrf24l01: 'nrf24'};
const initialize = {
    ds3231: 'clRtcReady%=0:clRtcAllocated%=0:clRtcBusReady%=0',
    bmp280: 'clBmpReady%=0', sensors: 'clSensorReady%=0:clSensorAllocated%=0:clSensorKind%=0',
    hd44780: 'clLcdReady%=0', ssd1306: 'clOledReady%=0:clOledAllocated%=0', bh1750: 'clCircuitLuxReady%=0',
    max7219: 'clCircuitSpiReady%=0', mcp3008: 'clCircuitSpiReady%=0', nrf24: 'clCircuitSpiReady%=0'
};

// The directive is a legal BBC BASIC comment. The Circuit runner adds the
// requested definitions to the execution copy and leaves the editor buffer alone.
export function withCrispBasicCircuitLibraries (source) {
    if (typeof source !== 'string') return source;
    const modules = new Set();
    const wrappers = new Set();
    const directives = [...source.matchAll(/^[ \t]*REM[ \t]+USE[ \t]+CRISPLIB[ \t]+([^\r\n]+)$/gim)];
    for (const [, list] of directives) {
        for (const name of list.toLowerCase().trim().split(/[ \t,]+/)) {
            const module = aliases[name] || name;
            if (!Object.hasOwn(CRISP_BASIC_CIRCUIT_MODULES, module))
                throw new Error(`Unknown CrispLib Circuit library "${name}"`);
            for (const dependency of dependencies[module] || []) modules.add(dependency);
            modules.add(module);
            if (Object.hasOwn(CRISP_BASIC_CIRCUIT_API, module)) wrappers.add(module);
            if (Object.hasOwn(CRISP_BASIC_CIRCUIT_API, name)) wrappers.add(name);
        }
    }
    const definitions = [...modules].map(name => CRISP_BASIC_CIRCUIT_MODULES[name]);
    definitions.push(...[...wrappers].map(name => CRISP_BASIC_CIRCUIT_API[name]));
    if (!definitions.length) return source;
    const startup = [...new Set([...modules].map(name => initialize[name]).filter(Boolean))].join(':');
    const first = directives[0];
    const program = startup ? source.slice(0, first.index) + startup + source.slice(first.index + first[0].length) : source;
    return `${program.trimEnd()}\n\n${definitions.map(text => text.trim()).join('\n\n')}\n`;
}
