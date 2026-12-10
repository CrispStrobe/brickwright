// SPDX-License-Identifier: BSD-3-Clause
// Feed the original probe line by line at the emulated BASIC prompt.
import {readFile,writeFile} from 'node:fs/promises';
const load = name=>readFile(new URL(name,import.meta.url),'utf8');
const [drill,maze]=await Promise.all(['keyboard','solver'].map(async id=>
    (await load(id+'-probe.bas')).trim().split('\n').flatMap(line=>[line+'\r',10])));
const cases=JSON.parse(await load('cases.json'));
for(const [lang,keys] of [['en','1'],['de','2']]) {
    cases.push(['drill-'+lang,'basic',...drill,'RUN\r',80,'!',keys,32,'XFJDK',90,'!']);
    cases.push(['maze-'+lang,'basic',...maze,'RUN\r',80,keys,4000,'!',' ',8000,'!']);
}
await writeFile(process.argv[2],JSON.stringify(cases));
