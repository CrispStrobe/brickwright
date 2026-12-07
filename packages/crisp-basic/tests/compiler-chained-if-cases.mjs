// SPDX-License-Identifier: BSD-3-Clause
// Independent examples of the two-record chained IF / ENDPROC used in SDLIDE.
const source = (...lines) => lines.join('\n') + '\n';
const join = '\\';

export function chainedIfJump(statement) {
    return source('10 PROCcheck:PRINT "back":END', '100 DEF PROCcheck',
        '110 ' + statement, '120 PRINT "wrong"',
        '140 IF 1 ' + join, '180 ' + join + ' IF 1 ENDPROC', '200 ENDPROC');
}

export const chainedIfCases = [
    {
        id: 'chain-guard-order',
        name: 'each first-false position skips remaining guards and only the all-true chain returns early',
        source: source('FOR stop%=-1 TO 6', 'PROCcheck(stop%)', 'PRINT "back"', 'NEXT', 'END',
            'DEF PROCcheck(stop%)',
            'IF FNguard(0) IF FNguard(1) IF FNguard(2) IF FNguard(3) ' + join,
            join + ' IF FNguard(4) IF FNguard(5) IF FNguard(6) ENDPROC',
            'PRINT "body";', 'ENDPROC',
            'DEF FNguard(i%)', 'PRINT ;i%;', '=i%<>stop%'),
        output: '0123456back\r\n0bodyback\r\n01bodyback\r\n012bodyback\r\n0123bodyback\r\n' +
            '01234bodyback\r\n012345bodyback\r\n0123456bodyback\r\n',
        compiledWasmId: 'chain-guard-order'
    },
    {
        id: 'chain-return-frame',
        name: 'early and ordinary ENDPROC each restore LOCAL and copy back RETURN strings once',
        source: source('s$="a":x$="outer"', 'PROCedit(s$,0):PRINT s$;":";x$',
            'PROCedit(s$,-1):PRINT s$;":";x$', 'END',
            'DEF PROCedit(RETURN value$,force%)', 'LOCAL x$', 'x$="inner":value$+=x$',
            'IF value$<>"" IF x$="inner" ' + join, join + ' IF NOT force% ENDPROC',
            'value$+="!"', 'ENDPROC'),
        output: 'ainner:outer\r\nainnerinner!:outer\r\n',
        compiledWasmId: 'chain-return-frame'
    },
    {
        id: 'chain-outer-block',
        name: 'a skipped outer block never evaluates the continued guards and an active block returns early',
        source: source('PROCcheck(0):PROCcheck(1):END', 'DEF PROCcheck(v%)', 'IF v% THEN',
            'IF FNguard(1) ' + join, join + ' IF FNguard(2) ENDPROC', 'ELSE', 'PRINT "outer no"',
            'ENDIF', 'PRINT "body":ENDPROC', 'DEF FNguard(v%)', 'PRINT ;v%', '=1'),
        output: 'outer no\r\nbody\r\n1\r\n2\r\n'
    },
    ...[
        ['left-operation', '1 DIV 0', '1', '18:180:Division by zero:a'],
        ['left-variable', 'missing%', '1', '26:110:No such variable:a'],
        ['left-truth', '"s"', '1', '6:180:Type mismatch:a'],
        ['left-copyback', 'FNword$(s$)', '1', '6:180:Type mismatch:a!'],
        ['earlier-left', '"s" IF 1', '1', '6:110:Type mismatch:a'],
        ['right-operation', '1', '1 DIV 0', '18:180:Division by zero:a'],
        ['right-variable', '1', 'missing%', '26:180:No such variable:a'],
        ['right-truth', '1', '"s"', '6:180:Type mismatch:a'],
        ['skipped-right', '0', '1 DIV 0', 'body\r\nback'],
        ['skipped-final', '1', '0 IF missing%', 'body\r\nback']
    ].map(([id, left, right, output]) => ({
        id: 'chain-error-' + id,
        name: 'numbered guard evaluation and trapped error identity (' + id + ')',
        source: source('10 s$="a"', '20 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$;":";s$:END',
            '30 PROCcheck:PRINT "back":END', '100 DEF PROCcheck',
            '110 IF 1 IF ' + left + ' ' + join, '180 ' + join + ' IF ' + right + ' ENDPROC',
            '190 PRINT "body":ENDPROC', '200 DEF FNword$(RETURN a$)', '210 a$+="!"', '220 =a$'),
        output: output + '\r\n',
        ...(id === 'left-copyback' ? {compiledWasmId: 'chain-error-copyback'} : {})
    })),
    ...['GOTO 140', 'n%=140:GOTO n%'].map((statement, index) => ({
        id: index ? 'chain-computed-first' : 'chain-literal-first',
        name: 'procedure-local ' + statement + ' can enter the first guard',
        source: chainedIfJump(statement),
        output: 'back\r\n'
    }))
];
