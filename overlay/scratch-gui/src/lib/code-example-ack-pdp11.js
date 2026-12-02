// SPDX-License-Identifier: BSD-3-Clause
import {PDP11_DEVICE} from './bw-lang/ack-pdp11.js';
import {ackRouteAvailable} from './bw-lang/ack.js';

const pdp11 = {
    id: 'check-v7-console',
    title: {en: 'Print 42 on UNIX V7', de: '42 unter UNIX V7 ausgeben'},
    programs: {
        c: `#include <stdio.h>
int main(void) {
    unsigned value = 6;
    printf("UNIX V7 %u\\n", value * 7);
    return 0;
}`,
        pascal: `program Bench(output);
var value: integer;
begin
  value := 6;
  writeln('UNIX V7 ', value * 7:2)
end.`,
        modula2: `MODULE Bench;
FROM InOut IMPORT WriteString, WriteInt, WriteLn;
VAR value: INTEGER;
BEGIN
  value := 6;
  WriteString("UNIX V7 "); WriteInt(value * 7, 2); WriteLn
END Bench.`,
        'ack-basic': `10 LET N%=6
20 IF N%*7=42 THEN PRINT "UNIX V7 42"
30 END`
    }
};

export default Object.entries(pdp11.programs).flatMap(([language, source]) => {
    if (!ackRouteAvailable(language, PDP11_DEVICE, 'pdpv7')) return [];
    const id = `${language}-ack-${pdp11.id}`;
    return [{id, key: `code:${id}`, title: pdp11.title, language, machine: PDP11_DEVICE, origin: 'code',
        kind: 'simulator', source, routes: ['ack:pdpv7'], runProfile: 'bw-ack-run'}];
});
