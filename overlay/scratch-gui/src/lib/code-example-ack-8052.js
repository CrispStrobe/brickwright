// SPDX-License-Identifier: BSD-3-Clause
import {ACK_8052_DEVICE} from './bw-lang/ack-8052.js';
import {ackRouteAvailable} from './bw-lang/ack.js';

const generic8052 = {
    id: 'check-8052-uart',
    title: {en: 'Send 42 over the 8052 UART', de: '42 über den 8052-UART senden'},
    programs: {
        c: `#include <stdio.h>
int main(void) {
    int value = 6;
    if (value * 7 == 42) puts("8052 UART 42");
    return 0;
}`,
        pascal: `program Bench(output);
var value: integer;
begin
  value := 6;
  if value * 7 = 42 then writeln('8052 UART 42')
end.`,
        modula2: `MODULE Bench;
FROM InOut IMPORT WriteString, WriteLn;
VAR value: INTEGER;
BEGIN
  value := 6;
  IF value * 7 = 42 THEN WriteString('8052 UART 42'); WriteLn END
END Bench.`,
        'ack-basic': `10 LET N%=6
20 IF N%*7=42 THEN PRINT "8052 UART 42"
30 END`
    }
};

export default Object.entries(generic8052.programs).flatMap(([language, source]) => {
    if (!ackRouteAvailable(language, ACK_8052_DEVICE, 'mcs51')) return [];
    const id = `${language}-ack-${generic8052.id}`;
    return [{id, key: `code:${id}`, title: generic8052.title, language, machine: ACK_8052_DEVICE, origin: 'code',
        kind: 'simulator', source, routes: ['ack:mcs51'], runProfile: 'bw-ack-run'}];
});
