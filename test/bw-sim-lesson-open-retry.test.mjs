// SPDX-License-Identifier: BSD-3-Clause
import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {loadModelLesson} from '../overlay/scratch-gui/src/lib/bw-sim/model/lesson-loader.js';
const gui=createRequire(process.env.BW_INTEGRATED_ROOT?pathToFileURL(resolve(process.env.BW_INTEGRATED_ROOT,'package.json')):new URL('../packages/scratch-gui/package.json',import.meta.url));
const React=gui('react'),babel=gui('@babel/core'),jsdom=gui('jsdom');
const document=jsdom.JSDOM?new jsdom.JSDOM('<!doctype html><body></body>').window.document:jsdom.jsdom('<!doctype html><body></body>');
globalThis.window=document.defaultView;globalThis.document=document;
Object.defineProperty(globalThis,'navigator',{value:window.navigator,configurable:true});
window.requestAnimationFrame=callback=>setTimeout(callback,0);window.cancelAnimationFrame=clearTimeout;
const channel=globalThis.MessageChannel;globalThis.MessageChannel=undefined;
const ReactDOM=gui('react-dom'),{act,Simulate}=gui('react-dom/test-utils');
after(()=>{window.close();globalThis.MessageChannel=channel;});
let fetcher;
const source=readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/sim-lab-lesson.jsx',import.meta.url),'utf8');
const code=babel.transformSync(source,{filename:'sim-lab-lesson.jsx',babelrc:false,configFile:false,presets:[gui.resolve('@babel/preset-react')],plugins:[gui.resolve('@babel/plugin-transform-modules-commonjs')]}).code;
const module={exports:{}};
new Function('require','module','exports',code)(name=>name.endsWith('/lesson-loader.js')?{loadModelLesson:(entry,locale,options)=>loadModelLesson(entry,locale,{...options,fetcher})}:gui(name),module,module.exports);
const Panel=module.exports.default,entry={file:'first-model.ldr',example:'first-model.bw',title:{en:'First model',de:'Erstes Modell'}};
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return{promise,resolve,reject};};
const response=(url,overrides={})=>{const [,id,language]=/\/([^/]+)\.(en|de)\.json$/.exec(url);return{ok:true,json:async()=>({version:1,id,language,what:'Visible lesson '+id,why:'Lesson explanation',matters:'Useful context',question:'What happens?',answer:'A useful answer',try:['Try it'],further:['Explore'],related:[],...overrides})};};
const flush=fn=>act(async()=>{fn?.();await Promise.resolve();await Promise.resolve();});
async function mount(overrides={},network=async url=>response(url)) {
 const calls=[];fetcher=(url,options)=>{calls.push({url,options});return network(url,options);};
 const container=document.createElement('div');document.body.appendChild(container);
 let props={entry,models:[entry],locale:'en',onLoad:async()=>{},onRelated:()=>{},onClose:()=>{},...overrides};
 const render=async next=>{props={...props,...next};await flush(()=>{ReactDOM.render(React.createElement(Panel,props),container);});};
 await render({});return {container,calls,render,
  primary:()=>container.querySelector('[data-testid="bw-sim-lesson-open"]'),
  byId:id=>container.querySelector(`[data-testid="${id}"]`),click:button=>flush(()=>Simulate.click(button)),
  close:async()=>{await flush(()=>{ReactDOM.unmountComponentAtNode(container);});container.remove();}};
}

test('model/program errors keep lesson content and retry the opening in both languages',async()=>{
 for(const locale of ['en','de']) {
  const opens=[],v=await mount({locale,onLoad:async(...args)=>{opens.push(args);if(opens.length===1)throw Error('engine unavailable');}});
  try {
   await v.click(v.primary());const error=v.byId('bw-sim-lesson-open-error');assert.match(error.textContent,/engine unavailable/);
   assert.match(error.textContent,locale==='de'?/Beispiel konnte nicht geöffnet/:/example could not be opened/);
   assert.doesNotMatch(error.textContent,/lesson could not be loaded|Lektion konnte nicht geladen/);
   assert.match(v.container.textContent,/Visible lesson first-model/);assert.equal(v.calls.length,1);
   await v.click(v.byId('bw-sim-lesson-retry-open'));
   assert.deepEqual(opens.map(args => args.slice(0, 2)),[['first-model.ldr',true],['first-model.ldr',true]]);
   assert.notEqual(opens[0][2], opens[1][2], 'retry owns a fresh request');
   assert.equal(v.calls.length,1,'opening retry must not fetch the lesson again');
   assert.equal(v.byId('bw-sim-lesson-open-error'),null);assert.equal(v.primary().disabled,false);
  }finally{await v.close();}
 }
});
test('lesson fetch failure still retries only the lesson in both languages',async()=>{
 for(const locale of ['en','de']) {
  let requests=0,opens=0;const v=await mount({locale,onLoad:async()=>{opens++;}},async url=>++requests===1?{ok:false,status:503}:response(url));
  try {
   assert.match(v.container.textContent,locale==='de'?/Lektion konnte nicht geladen/:/lesson could not be loaded/);
   assert.equal(v.byId('bw-sim-lesson-retry-open'),null);await v.click(v.byId('bw-sim-lesson-retry'));
   assert.equal(requests,2);assert.equal(opens,0);assert.match(v.container.textContent,/Visible lesson first-model/);
  }finally{await v.close();}
 }
});
test('changing lesson entries aborts an old open and preserves its successor',async()=>{
 for(const outcome of ['resolve','reject']) {
  const old=deferred(),current=deferred(),requests=[];const v=await mount({onLoad:(_key,_program,request)=>{requests.push(request);return requests.length===1?old.promise:current.promise;}});
  try {
   await v.click(v.primary());assert.equal(v.primary().getAttribute('aria-disabled'),'true');
   await v.render({entry:{...entry,file:'second-model.ldr'}});
   assert.equal(requests[0].signal.aborted,true);
   await v.click(v.primary());assert.equal(requests.length,2);assert.equal(v.primary().getAttribute('aria-disabled'),'true');
   await flush(()=>outcome==='reject'?old.reject(Error('OLD OPEN FAILURE')):old.resolve());
   assert.equal(v.byId('bw-sim-lesson-open-error'),null);assert.equal(v.primary().getAttribute('aria-disabled'),'true','old finally cannot clear new busy state');
   await flush(()=>current.reject(Error('CURRENT OPEN FAILURE')));
   assert.match(v.byId('bw-sim-lesson-open-error').textContent,/CURRENT OPEN FAILURE/);
   assert.doesNotMatch(v.container.textContent,/OLD OPEN FAILURE/);assert.equal(v.primary().disabled,false);
  }finally{await v.close();}
 }
});
test('unmount aborts lesson fetch and ignores late fetch/open settlement',async()=>{
 const errors=[],original=console.error;console.error=(...args)=>errors.push(args);
 try {
  const pending=deferred(),v=await mount({},()=>pending.promise),signal=v.calls[0].options.signal;
  await v.close();assert.equal(signal.aborted,true);await flush(()=>pending.resolve(response(v.calls[0].url)));
  const opening=deferred();let openSignal;
  const w=await mount({onLoad:(_key,_program,request)=>{openSignal=request.signal;return opening.promise;}});await w.click(w.primary());
  await w.close();assert.equal(openSignal.aborted,true);await flush(()=>opening.reject(Error('late open')));assert.equal(w.container.textContent,'');
  assert.deepEqual(errors,[],'no unmounted state-update warning');
 }finally{console.error=original;}
});
test('non-Error opening rejection remains informative and retryable',async()=>{
 for(const reason of [null,undefined,'decoder not ready']) {
  let count=0;const v=await mount({onLoad:async()=>{if(++count===1)throw reason;}});
  try {
   await v.click(v.primary());const text=v.byId('bw-sim-lesson-open-error').textContent;
   assert.match(text,/example could not be opened/);assert.match(text,typeof reason==='string'?/decoder not ready/:/No error details were provided/);
   await v.click(v.byId('bw-sim-lesson-retry-open'));assert.equal(count,2);assert.equal(v.byId('bw-sim-lesson-open-error'),null);
  }finally{await v.close();}
 }
});
test('successful model-only opening and blocked buttons keep their existing behavior',async()=>{
 const opened=[],v=await mount({entry:{...entry,example:undefined},onLoad:async(...args)=>opened.push(args)});
 try{await v.click(v.primary());assert.deepEqual(opened.map(args => args.slice(0, 2)),[['first-model.ldr',false]]);assert.equal(v.calls.length,1);}finally{await v.close();}
 const w=await mount({entry:{...entry,blocked:true}});try{assert.equal(w.primary().disabled,true);}finally{await w.close();}
});

test('lesson fetch errors without a message offer a retry instead of leaving the lesson loading', async () => {
    for (const reason of [null, '', {name: 'AbortError'}, new Error('')]) {
        let requests = 0;
        const v = await mount({locale: 'de'}, async url => {
            if (++requests === 1) throw reason;
            return response(url);
        });
        try {
            assert.equal(v.container.querySelector('[role="status"]'), null);
            assert.match(v.container.querySelector('[role="alert"]').textContent, /Lektion konnte nicht geladen werden/);
            const retry = v.byId('bw-sim-lesson-retry');
            retry.focus();
            await v.click(retry);
            assert.equal(document.activeElement, v.container.querySelector('[role="region"]'));
            assert.equal(requests, 2);
            assert.match(v.container.textContent, /Visible lesson first-model/);
        } finally { await v.close(); }
    }
});

test('opening and retrying an example preserve keyboard focus and block related lesson changes until settled', async () => {
    const next = {...entry, file: 'second-model.ldr'};
    const pending = [deferred(), deferred()];
    const related = [];
    let opens = 0;
    const v = await mount({models: [entry, next], onLoad: () => pending[opens++].promise, onRelated: key => related.push(key)},
        async url => response(url, {related: [next.file]}));
    try {
        const primary = v.primary();
        const link = v.container.querySelector('[data-related-model]');
        primary.focus();
        await flush(() => {
            Simulate.click(primary);
            Simulate.click(primary);
            Simulate.click(link);
        });
        assert.equal(opens, 1);
        assert.deepEqual(related, []);
        assert.equal(primary.disabled, false);
        assert.equal(primary.getAttribute('aria-disabled'), 'true');
        assert.equal(primary.textContent, 'Opening…');
        assert.equal(document.activeElement, primary);
        assert.equal(link.disabled, true);
        await flush(() => pending[0].reject(new Error('Engine unavailable')));
        assert.equal(link.disabled, false);
        const retry = v.byId('bw-sim-lesson-retry-open');
        retry.focus();
        await v.click(retry);
        assert.equal(opens, 2);
        assert.equal(document.activeElement, primary);
        await flush(() => pending[1].resolve());
        assert.equal(primary.hasAttribute('aria-disabled'), false);
        await v.click(link);
        assert.deepEqual(related, [next.file]);
    } finally { await v.close(); }
});

test('changing the model or language starts the lesson at the top of a keyboard-scrollable region', async () => {
    const v = await mount();
    try {
        const body = v.container.querySelector('[role="region"]');
        assert.equal(body.tabIndex, 0);
        assert.equal(body.getAttribute('aria-label'), 'Lesson content');
        body.focus();
        assert.equal(document.activeElement, body);
        body.scrollTop = 500;
        await v.render({entry: {...entry, file: 'second-model.ldr'}});
        assert.equal(body.scrollTop, 0);
        body.scrollTop = 500;
        await v.render({locale: 'de'});
        assert.equal(body.scrollTop, 0);
        assert.equal(body.getAttribute('aria-label'), 'Lektionsinhalt');
    } finally { await v.close(); }
});

test('related lessons omit duplicates, the current model and unavailable targets', async () => {
    const next = {...entry, file: 'second-model.ldr'};
    const v = await mount({models: [entry, next]}, async url =>
        response(url, {related: ['missing.ldr', next.file, entry.file, next.file]}));
    try {
        assert.deepEqual([...v.container.querySelectorAll('[data-related-model]')].map(button => button.getAttribute('data-related-model')),
            [next.file]);
        await v.render({models: [entry]});
        assert.doesNotMatch(v.container.textContent, /Explore next/);
    } finally { await v.close(); }
});

test('the lesson loader rejects malformed formulas and related-model lists before rendering', async () => {
    for (const fields of [{formula: {math: 'unsafe for React'}}, {related: [null]}, {related: [' ']}]) {
        await assert.rejects(loadModelLesson(entry, 'en', {fetcher: async url => response(url, fields)}), /Incomplete model lesson/);
    }
    await assert.rejects(loadModelLesson(entry, 'en', {fetcher: async () => ({ok: true, json: async () => null})}), /Incomplete model lesson/);
});


test('changing locale keeps one model open and localizes its eventual error', async () => {
    const pending = deferred();
    const requests = [];
    const v = await mount({onLoad: (_key, _program, request) => {
        requests.push(request);
        return pending.promise;
    }});
    try {
        await v.click(v.primary());
        await v.render({locale: 'de'});
        await v.click(v.primary());
        assert.equal(requests.length, 1);
        assert.equal(requests[0].signal.aborted, false);
        assert.equal(v.primary().getAttribute('aria-disabled'), 'true');
        await flush(() => pending.reject(null));
        assert.match(v.byId('bw-sim-lesson-open-error').textContent, /Beispiel konnte nicht geöffnet/);
    } finally { await v.close(); }
});

for (const action of ['button', 'Escape']) {
    test(`closing a lesson with ${action} aborts the open before navigating away`, async () => {
        const pending = deferred();
        let signal;
        let closed = false;
        const v = await mount({onLoad: (_key, _program, request) => {
            signal = request.signal;
            return pending.promise;
        }, onClose: () => { closed = signal.aborted; }});
        try {
            await v.click(v.primary());
            if (action === 'button') await v.click(v.container.querySelector('aside button'));
            else await flush(() => Simulate.keyDown(v.primary(), {key: 'Escape'}));
            assert.equal(closed, true);
            await flush(() => pending.reject(Error('cancelled')));
            assert.equal(v.byId('bw-sim-lesson-open-error'), null);
        } finally { await v.close(); }
    });
}

test('an externally aborted lesson opening can be retried while the old request drains', async () => {
    const first = deferred();
    const requests = [];
    const v = await mount({onLoad: (_key, _program, request) => {
        requests.push(request);
        return requests.length === 1 ? first.promise : Promise.resolve(true);
    }});
    try {
        await v.click(v.primary());
        await flush(() => requests[0].abort());
        const readyBeforeSettling = !v.primary().hasAttribute('aria-disabled');
        await v.click(v.primary());
        await flush(() => first.reject(new Error('Obsolete open')));
        assert.equal(readyBeforeSettling, true);
        assert.equal(requests.length, 2);
        assert.equal(v.byId('bw-sim-lesson-open-error'), null);
    } finally { await v.close(); }
});

for (const [field, change] of [
    ['model file', {file: 'replacement.ldr'}],
    ['bundled program', {example: 'replacement.bw'}],
    ['availability', {blocked: true}]
]) {
    test(`replacing a stable lesson’s ${field} cancels its pending model open`, async () => {
        const pending = deferred();
        let request;
        const stable = {...entry, id: 'stable-model'};
        const v = await mount({entry: stable, onLoad: (_key, _program, controller) => {
            request = controller;
            return pending.promise;
        }});
        try {
            await v.click(v.primary());
            await v.render({entry: {...stable, ...change}});
            const aborted = request.signal.aborted;
            await flush(() => pending.reject(new Error('Obsolete open')));
            assert.equal(aborted, true);
            assert.equal(v.byId('bw-sim-lesson-open-error'), null);
            assert.equal(v.calls.length, 1, 'the lesson document is identified by its stable key');
        } finally { await v.close(); }
    });
}

test('closing a lesson aborts its lesson fetch even if the parent delays unmounting', async () => {
    const waiting = deferred();
    const closed = [];
    const v = await mount({onClose: () => closed.push('closed')}, () => waiting.promise);
    try {
        const button = v.container.querySelector('[aria-label="Close lesson"]');
        await v.click(button);
        const aborted = v.calls[0].options.signal.aborted;
        await flush(() => waiting.resolve(response(v.calls[0].url)));
        assert.equal(aborted, true);
        assert.deepEqual(closed, ['closed']);
        assert.doesNotMatch(v.container.textContent, /Visible lesson/);
    } finally { await v.close(); }
});

test('Escape during IME composition or a shortcut leaves the lesson and its request active', async () => {
    const pending = deferred();
    const closed = [];
    let request;
    const v = await mount({onClose: () => closed.push('closed'), onLoad: (_key, _program, controller) => {
        request = controller;
        return pending.promise;
    }});
    try {
        await v.click(v.primary());
        await flush(() => {
            Simulate.keyDown(v.primary(), {key: 'Escape', isComposing: true});
            Simulate.keyDown(v.primary(), {key: 'Escape', ctrlKey: true});
        });
        assert.deepEqual(closed, []);
        assert.equal(request.signal.aborted, false);
        await flush(() => pending.resolve(true));
    } finally { await v.close(); }
});

test('regional German lesson requests use German content and accept string catalogue titles', async () => {
    const next = {...entry, file: 'second-model.ldr', title: 'Next model'};
    const v = await mount({entry: {...entry, title: 'First model'}, models: [entry, next], locale: 'de-DE'},
        async url => response(url, {related: [next.file]}));
    try {
        assert.match(v.calls[0].url, /\.de\.json$/);
        assert.equal(v.container.querySelector('h2').textContent, 'First model');
        assert.equal(v.container.querySelector('[data-related-model]').textContent, 'Next model');
        assert.equal(v.container.querySelector('[role="region"]').getAttribute('aria-label'), 'Lektionsinhalt');
    } finally { await v.close(); }
});

test('descriptive catalogue updates preserve an already loaded lesson and its scrollbar', async () => {
    const v = await mount();
    try {
        const content = v.container.querySelector('[role="region"]');
        content.scrollTop = 350;
        await v.render({entry: {...entry, title: {en: 'Updated model'}}});
        assert.equal(v.calls.length, 1);
        assert.equal(v.container.querySelector('h2').textContent, 'Updated model');
        assert.equal(content.scrollTop, 350);
    } finally { await v.close(); }
});

for (const condition of ['before fetch', 'before reading JSON', 'during JSON parsing']) {
    test(`aborting a lesson ${condition} prevents it from being delivered`, async () => {
        const controller = new AbortController();
        const phases = [];
        if (condition === 'before fetch') controller.abort();
        const result = loadModelLesson(entry, 'en', {signal: controller.signal, fetcher: async url => {
            phases.push('fetch');
            if (condition === 'before reading JSON') controller.abort();
            return {ok: true, json: async () => {
                phases.push('decode');
                if (condition === 'during JSON parsing') controller.abort();
                return response(url).json();
            }};
        }});
        await assert.rejects(result, {name: 'AbortError'});
        assert.deepEqual(phases, condition === 'before fetch' ? [] :
            condition === 'before reading JSON' ? ['fetch'] : ['fetch', 'decode']);
    });
}
