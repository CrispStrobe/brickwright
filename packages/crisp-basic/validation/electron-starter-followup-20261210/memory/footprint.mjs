// SPDX-License-Identifier: BSD-3-Clause
// An experiment restricted to these two listings. Do not distribute its
// output as Electron software. It still uses the modern BBCSDL dialect.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createNativeSession} from '../../../index.mjs';
import {compileSource} from '../../../src/compiler/index.mjs';
import {starterSource} from '../../../scripts/electron-starter-locale.mjs';
import {tokenizeStarterSource} from '../../../scripts/package-electron-starter.mjs';

const root = new URL('../../../examples/electron-starter/',import.meta.url);
const bytes = async source => (await tokenizeStarterSource(source)).length;
const program = id => readFile(new URL(id+'.bas',root),'utf8');
const trim = source => source.split('\n').map(s=>s.trim())
    .filter(s=>s && (!s.startsWith('REM ') || s.startsWith('REM SPDX-'))).join('\n')+'\n';
function shorten(source) {
    // Both programs use lower-initial names and capital keywords. Avoid
    // DATA, computed names, numeric line references and dynamic code.
    assert.doesNotMatch(source,/\b(?:DATA|GOTO|GOSUB|RESTORE|EVAL|ERROR|CHAIN|SYS)\b/);
    const parts=source.split(/("(?:[^"]|"")*"|^REM .*$)/gm);
    const names=new Map();
    const word=/[a-z][a-zA-Z0-9]*/g;
    for (let i=0;i<parts.length;i+=2) {
        for (const label of parts[i].match(word)||[]) names.set(label,(names.get(label)||0)+1);
    }
    const map=new Map();
    let code=0;
    for (const [name] of [...names].sort((a,b)=>b[1]-a[1])) {
        if (name.length<=2) continue;
        let next;
        do {
            next=String.fromCharCode(97+Math.floor(code/26),97+code%26);
            code++;
        } while (names.has(next));
        assert.ok(code<=676);
        map.set(name,next);
    }
    return parts.map((part,i)=>i%2 ? part : part.replace(word,w=>map.get(w)||w)).join('');
}
async function run(source,input) {
    const session=createNativeSession();
    try {
        const result=await session.run(source,{input,timeoutMs:15000});
        assert.equal(result.status,'completed',JSON.stringify(result.error));
        return Buffer.from(result.output);
    } finally { await session.dispose(); }
}
function integerBytes(source) {
    // Strip strings, then count constant inclusive integer dimensions.
    let count=0;
    for (const line of source.split('\n').filter(l=>/^\s*DIM /.test(l))) {
        const fields=line.replace(/^\s*DIM /,'').split(/(?<=\)),/);
        for (const field of fields) {
            const m=/^\s*\w+([%$])\(([0-9,]+)\)$/.exec(field);
            assert.ok(m,field);
            if (m[1]==='%') count+=m[2].split(',').reduce((n,k)=>n*(1+Number(k)),1);
        }
    }
    return 4*count;
}
for (const [id,input] of [['keyboard','LL9S\x89\rHFQ'],['solver','\rbig 1\rlab\r rule best\rstep\rq\r']]) {
    const source=await program(id);
    const clean=trim(source), small=shorten(clean);
    const [original,noRemarks,shortNames]=await Promise.all([source,clean,small].map(bytes));
    for (const language of ['en','de']) {
        const start=starterSource(source,id,language);
        const tiny=shorten(trim(start));
        compileSource(tiny,{filename:id+'.bas',target:'wasm32-brickwright'});
        const [reference,test]=await Promise.all([start,tiny].map(s=>run(s,input)));
        assert.ok(reference.length>1000);
        assert.match(reference.toString('latin1'),id==='solver' ? /24 robots|24 Roboter/ : /PRACTICE PLAN|ÜBUNGSPLAN/);
        assert.deepEqual(test,reference);
        console.log(id,language,reference.length,'identical output bytes');
    }
    console.log({id,original,noRemarks,shortNames,integerArrays:integerBytes(clean)});
}
