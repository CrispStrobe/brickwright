// SPDX-License-Identifier: BSD-3-Clause
// WASI stdin is a fixed byte snapshot. Route the four short text prompts
// through the live SDL keyboard, including on retries and return visits.
// Keep this adaptation in the editable listing so Run and Wasm agree.
export const lineEditor = `
DEF FNcontrollerLine$(prompt$)
LOCAL answer$,key%
PRINT prompt$;
answer$=""
REPEAT
  key%=GET
  IF key%=8 OR key%=127 THEN
    IF LEN(answer$)>0 THEN
      answer$=LEFT$(answer$,LEN(answer$)-1)
      VDU 8,32,8
    ENDIF
  ELSE
    IF key%>=32 AND key%<127 AND LEN(answer$)<20 THEN
      answer$=answer$+CHR$(key%)
      VDU key%
    ENDIF
  ENDIF
UNTIL key%=13 OR key%=10
PRINT
=answer$
`;

export function controllerSource ({id, source}) {
    if (id !== 'clock' && id !== 'biorhythms') return source;
    let count = 0;
    const edited = source.replace(/\bINPUT LINE (?:("[^"]*") )?([a-z]+\$)$/gm, (_, prompt, variable) => {
        count++;
        return variable + '=FNcontrollerLine$(' + (prompt || '""') + ')';
    });
    if (count !== (id === 'clock' ? 1 : 3) || /\bINPUT\b/.test(edited)) {
        throw new Error('Review changed input prompts in ' + id);
    }
    return edited + lineEditor;
}
