// SPDX-License-Identifier: BSD-3-Clause
import {decodeDisplay} from 'bw-board/display-decode.js';

// Edge-pad numbers match the BBCmicrobitV2 Arduino variant. LabWired uses
// the corresponding nRF52833 GPIO names for the display control lines.
export const MICROBIT_TFT_PINS = Object.freeze({
    selectPin: Object.freeze({edge: 12, gpio: 'P0.12'}),
    dataPin: Object.freeze({edge: 16, gpio: 'P1.02'}),
    resetPin: Object.freeze({edge: 2, gpio: 'P0.04'}),
    clockPin: Object.freeze({edge: 13, gpio: 'P0.17'}),
    mosiPin: Object.freeze({edge: 15, gpio: 'P0.13'})
});
export const MICROBIT_TFT_DISPLAY = 'microbit_external_tft';

export function microbitTftBoard (board) {
    if (board?.name !== 'microbit-v2' || board.chip !== 'nrf52833' ||
        board.systemYaml?.match(/^external_devices:$/gm)?.length !== 1) {
        throw new Error('The external TFT needs the pinned micro:bit V2 board.');
    }
    const display = `external_devices:
  - id: "${MICROBIT_TFT_DISPLAY}"
    type: "st7735r-memory-simulation"
    connection: "spi2"
    config:
      cs_pin: "${MICROBIT_TFT_PINS.selectPin.gpio}"
      dc_pin: "${MICROBIT_TFT_PINS.dataPin.gpio}"
      reset_pin: "${MICROBIT_TFT_PINS.resetPin.gpio}"
      col_offset: 0
      row_offset: 2
      cols: 128
      rows: 160`;
    return {
        ...board,
        name: 'microbit-v2-external-tft',
        systemYaml: board.systemYaml.replace(/^external_devices:$/m, display),
        displays: [{id: MICROBIT_TFT_DISPLAY, type: 'st7735r-memory-simulation'}, ...board.displays]
    };
}

export function readMicrobitV2Matrix (sim) {
    const raw = sim.get_display('led_matrix', true);
    const display = raw instanceof Map ? Object.fromEntries(raw) : raw;
    if (display?.width !== 5 || display.height !== 5) return null;
    const frame = decodeDisplay(display);
    return frame?.refused ? null : frame;
}
