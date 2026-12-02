// SPDX-License-Identifier: BSD-3-Clause
import {directBoardCLessons} from './code-example-board-serial-c.js';

const serial = `/* Standard 8051 UART registers shared by these STC parts. */
__sfr __at (0x87) PCON;
__sfr __at (0x89) TMOD;
__sfr __at (0x8B) TL1;
__sfr __at (0x8D) TH1;
__sfr __at (0x98) SCON;
__sfr __at (0x99) SBUF;
__sbit __at (0x8E) TR1;
__sbit __at (0x90) PIN_1_0;
__sbit __at (0x99) TI;

static void serial_setup(void) {
    SCON = 0x40; /* Mode 1, transmit at the Timer 1 baud rate. */
    PCON &= 0x7f;
    TMOD = (TMOD & 0x0f) | 0x20;
    TH1 = TL1 = 0xfd; /* 9600 baud at the simulator's 11.0592 MHz, with a 12T Timer 1. */
    TR1 = 1;
}

static void put_byte(unsigned char byte) {
    TI = 0;
    SBUF = byte;
    while (!TI) {} /* Wait for the byte to finish. */
}`;

const pin = ['port-pin', 'Drive P1.0 high and low', 'P1.0 abwechselnd auf High und Low setzen', `
    /* Observe P1.0 in the debugger while the console reports each level. */
    PIN_1_0 = 1;
    put_text("P1.0 high\\r\\n");
    PIN_1_0 = 0;
    put_text("P1.0 low\\r\\n");
    PIN_1_0 = 1;
    put_text("P1.0 high\\r\\n");`];
const machines = ['stc12c5a60s2', 'stc12c5a16s2', 'stc15f2k60s2', 'stc15w408as', 'stc89c52rc', 'stc89c52'];

export default directBoardCLessons('stc', machines, serial, 'void main', pin);
