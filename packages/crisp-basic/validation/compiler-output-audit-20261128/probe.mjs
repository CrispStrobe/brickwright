// SPDX-License-Identifier: BSD-3-Clause
import {execFileSync} from 'node:child_process';
import {mkdtemp, writeFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {compileSource} from '../../src/compiler/index.mjs';
import {createWasmSession} from '../../src/wasm-session.mjs';
import {createNativeSession} from '../../src/native-session.mjs';
import {nativeOptions} from '../../tests/native-test-target.mjs';

const cases = [
    ['WIDTH wraps printed text', 'WIDTH 5\nPRINT "12345678"\nEND\n'],
    ['raw VDU does not advance comma column', 'PRINT "A";\nVDU 66\nPRINT ,"C"\nEND\n'],
    ['raw carriage return does not reset comma column', 'PRINT "ABC";\nVDU 13\nPRINT ,"C"\nEND\n'],
    ['raw graphics parameters do not advance comma column', 'PRINT "A";\nMOVE 65,66\nPRINT ,"C"\nEND\n'],
    ['GCOL argument side effects precede command bytes', 'GCOL FNarg(1),FNarg(2)\nEND\nDEF FNarg(n%)\nPRINT ;n%;\n=n%\n'],
    ['GCOL three arguments', 'GCOL 1,2,3\nEND\n'],
    ['empty VDU', 'VDU\nPRINT "next"\nEND\n'],
    ['VDU missing separator', 'VDU 65 66\nPRINT "next"\nEND\n'],
    ['VDU trailing comma', 'VDU 65,\nPRINT "next"\nEND\n'],
    ['VDU trailing word delimiter', 'VDU 65;\nPRINT "next"\nEND\n'],
    ['VDU trailing pad delimiter', 'VDU 65|\nPRINT "next"\nEND\n'],
    ['VDU spaced word comma', 'VDU 65;,66\nPRINT "next"\nEND\n'],
    ['PRINT controls affect comma count', 'PRINT "A";CHR$(14);\nPRINT ,"C"\nEND\n'],
    ['PRINT low controls do not affect comma count', 'PRINT "A";CHR$(12);\nPRINT ,"C"\nEND\n'],
    ['COUNT and WIDTH queries', 'PRINT ;COUNT;",";WIDTH\nWIDTH 5\nPRINT "12345678";\nPRINT ;COUNT;",";WIDTH\nEND\n'],
    ['COUNT exceeds 255', 'PRINT STRING$(260,"a");\nPRINT ;COUNT\nEND\n'],
    ['WIDTH change while beyond new limit', 'PRINT "abcdef";\nWIDTH 3\nPRINT "ghi"\nEND\n'],
    ['WIDTH truncation', 'WIDTH 261.9\nPRINT "12345678"\nEND\n'],
    ['WIDTH negative', 'WIDTH -251\nPRINT "12345678"\nEND\n'],
    ['VDU argument conversion before output', 'VDU "bad"\nEND\n'],
    ['MODE argument conversion before output', 'MODE "bad"\nEND\n'],
    ['GCOL argument conversion before output', 'GCOL 1,"bad"\nEND\n'],
    ['PLOT argument conversion before output', 'PLOT 1,"bad",2\nEND\n'],
    ['WIDTH stops comma padding at a wrapped line', 'WIDTH 5\nPRINT "AB","C"\nEND\n'],
    ['PRINT trailing comma produces newline', 'PRINT "AB",\nPRINT "C"\nEND\n'],
    ['PRINT hex mode persists across adjacent values', 'PRINT ~10 11,12\nEND\n'],
    ['PRINT hex mode ignores string values', 'PRINT ~"hi" 15\nEND\n'],
    ['PRINT hex marker without value', 'PRINT ~\nEND\n'],
    ['PRINT newline keeps hex mode', "PRINT ~10'11\nEND\n"],
];
const native = process.argv.includes('--native');
const dir=await mkdtemp(join(tmpdir(),'crisp-output-audit-'));
const rows=[];
try {
    for(const [name,source] of cases) {
        const session=native?createNativeSession(nativeOptions()):createWasmSession();
        let reference;
        try { const r=await session.run(source,{filename:'output.bas'}); reference={status:r.status,output:Buffer.from(r.output).toString('hex'),text:r.text,error:r.error}; }
        finally {await session.dispose();}
        let compiled;
        try {
            const c=compileSource(source,{filename:'output.bas',numericProfile:native?'native-bbcsdl':'binary64'}).c;
            const file=join(dir,'program.c'),binary=join(dir,'program');
            await writeFile(file,c);
            execFileSync('gcc',['-std=c99','-O2',file,'-lm','-o',binary],{timeout:30000});
            try {const output=execFileSync(binary,[],{timeout:5000});compiled={status:'completed',output:output.toString('hex'),text:output.toString('latin1')};}
            catch(error){compiled={status:'error',output:error.stdout?.toString('hex'),text:error.stdout?.toString('latin1'),error:error.stderr?.toString()};}
        } catch(error) { compiled={status:'refused',message:error.message}; }
        const row={name,source,reference,compiled,matched:reference.status===compiled.status&&reference.output===compiled.output};
        rows.push(row);
        console.error(`${row.matched?'MATCH':'DIFFER'} ${name}`);
    }
    console.log(JSON.stringify({backend:native?'native':'wasm',rows},null,2));
} finally {await rm(dir,{recursive:true,force:true});}
