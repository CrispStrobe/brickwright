// SPDX-License-Identifier: BSD-3-Clause
import {MICROBIT_BASIC_SOURCE_PROFILE} from './bw-debug/microbit-basic-firmware.js';

export default [{
    id: 'basic-microbit-v2-matrix-scan',
    title: {en: 'Scan the 5 × 5 LED matrix', de: 'Die 5 × 5 LED-Matrix ablaufen'},
    description: {en: 'Follow a dot across all 25 LEDs. Hold A to reverse or B to dim the dot.',
        de: 'Verfolge einen Punkt über alle 25 LEDs. Halte A zum Umkehren oder B zum Dimmen.'},
    language: 'basic', machine: 'microbit', profile: MICROBIT_BASIC_SOURCE_PROFILE, kind: 'simulator',
    source: `PROCpinMode(5,"input-pullup")
PROCpinMode(11,"input-pullup")
PRINT "Hold A to reverse or B to dim the dot."
Cell=0
REPEAT
  Level=15
  IF FNdigitalRead(11)=0 THEN Level=5
  PROCmatrixPlot(Cell MOD 5, Cell DIV 5, Level)
  PROCdelay(150)
  PROCmatrixClear
  Direction=1
  IF FNdigitalRead(5)=0 THEN Direction=-1
  Cell=(Cell+Direction+25) MOD 25
UNTIL FALSE
`
}, {
    id: 'basic-microbit-v2-matrix-serial',
    title: {en: 'Choose an LED from the serial console', de: 'Eine LED über die serielle Konsole wählen'},
    description: {en: 'Enter 0 to 24 in Controller to move the lit dot.',
        de: 'Gib im Controller 0 bis 24 ein, um den leuchtenden Punkt zu bewegen.'},
    language: 'basic', machine: 'microbit', profile: MICROBIT_BASIC_SOURCE_PROFILE, kind: 'simulator',
    source: `PROCmatrixPlot(4,4,15)
INPUT "Enter an LED number (0 to 24) " Cell
IF Cell<0 OR Cell>24 THEN PRINT "Choose 0 to 24.":END
PROCmatrixClear
PROCmatrixPlot(Cell MOD 5, Cell DIV 5,15)
PRINT "LED=";Cell
END
`
}];
