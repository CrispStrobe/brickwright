// SPDX-License-Identifier: BSD-3-Clause
// Transcripts recorded on the native x64 and Wasm interpreters. Their whole-
// digit accumulation first exceeds the real range at different digit counts.
export function infinityConsumerFixture(binary64, nativeArchitecture) {
    const tooBig = '20:Number too big';
    const arm64 = nativeArchitecture === 'arm64', armv7 = nativeArchitecture === 'arm';
    const positiveInt = arm64 ? '9.22337204E18' : 'INF';
    const cases = [
        ['PRINT ;v;"/";STR$(v);"/";+v;"/";ABS(v);"/";INT(v)', 'INF/INF/INF/INF/' + positiveInt],
        ['PRINT ;SGN(v);"/";v>1;"/";v=v;"/";v<0', '1/-1/-1/0'],
        ['@%=&1010100:PRINT ;v;"/";STR$(v)', 'INF/INF'],
        ['@%=&20000:PRINT ;v;"/";STR$(v)', 'inf/INF'],
        ['@%=&1820908:PRINT ;v;"/";STR$(v)', 'inf/inf'],
        ['a(0)=v:PRINT ;a(0)', 'INF'],
        ['a#(0)=v', tooBig],
        ['i%(0)=v:PRINT ;i%(0)', armv7 ? '-1' : tooBig],
        ['t#=v', tooBig],
        ['t&=v:PRINT ;t&', armv7 ? '255' : tooBig],
        ['PRINT ;~v', tooBig],
        ['IF v THEN PRINT "true"', arm64 ? 'true' : tooBig],
        ['PRINT ;v OR 1', arm64 ? positiveInt : tooBig],
        ['PRINT ;v DIV 1', arm64 ? positiveInt : tooBig],
        ['PRINT ;v+0', tooBig],
        ['PRINT ;v-v', tooBig],
        ['PRINT ;v*2', tooBig],
        ['PRINT ;v^2', tooBig],
        ['PRINT ;v*0;"/";0*v;"/";1/v;"/";v^0', '0/0/0/1'],
        ['PRINT ;v/2', '18:Division by zero'],
        ['PRINT ;v/v', '18:Division by zero'],
        ['PRINT ;ATN(v)', '1.57079633'],
        ['PRINT ;SQR(v)', '21:Negative root'],
        ['PRINT ;LN(v)', '22:Logarithm range'],
        ['PRINT ;EXP(v)', '24:Exponent range'],
        ['PRINT ;SIN(v)', tooBig],
        ['PRINT ;RAD(v)', tooBig],
        ['PRINT ;2^v', '22:Logarithm range'],
        ['PRINT ;0^v', '0'],
    ];
    if (binary64) {
        cases.push(
            ['PRINT ;-v;"/";ABS(-v);"/";INT(-v);"/";SGN(-v)', '-INF/INF/-' + positiveInt + '/-1'],
            ['@%=&1020900:PRINT ;STR$(-v)', '-inf'],
            ['PRINT ;EXP(-v);"/";2^(-v)', '0/0'],
        );
    }
    if (arm64 || armv7) {
        cases.push(
            ['t%%=v:PRINT ;t%%', tooBig], ['t%%=-v:PRINT ;t%%', tooBig],
            ['i%(0)=-v:PRINT ;i%(0)', armv7 ? '1' : tooBig],
            ['t&=-v:PRINT ;t&', armv7 ? '1' : tooBig],
            ['PRINT ;INT(v) AND 1', arm64 ? '1' : tooBig],
            ['PRINT ;INT(-v) AND 1', arm64 ? '0' : tooBig],
            ['t%%=INT(v):PRINT ;t%% AND 1', arm64 ? '1' : tooBig],
            ['t%%=INT(-v):PRINT ;t%% AND 1', arm64 ? '0' : tooBig],
            ['PRINT ;INT(v)+INT(-v)', arm64 ? '-1' : tooBig],
        );
    }
    const lines = [
        'DIM a(0),a#(0),i%(0)',
        `v=VAL(STRING$(${binary64 ? 309 : 4933},"9"))`,
        `FOR j%=0 TO ${cases.length - 1}`, 'PROCattempt(j%)', 'NEXT', 'END',
        'DEF PROCattempt(k%)', '@%=&900',
        'ON ERROR LOCAL @%=&900:PRINT ;ERR;":";REPORT$:ENDPROC',
        'CASE k% OF', ...cases.map(([statement], index) => `WHEN ${index}:${statement}`),
        'ENDCASE', 'ENDPROC',
    ];
    return {name: 'infinite numeric-text consumers', source: lines.join('\n') + '\n',
        output: cases.map(([, output]) => output + '\r\n').join('')};
}
