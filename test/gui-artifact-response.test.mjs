import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {EventEmitter} from 'node:events';
import {guiArtifactName, inspectGuiArtifactResponse, trackGuiArtifactResponses} from '../scripts/lib/gui-artifact-response.mjs';
const body=Buffer.from('owned immutable script bytes');
const expected={name:'owned.js',sha256:createHash('sha256').update(body).digest('hex'),bytes:body.length};
const response=({method='GET',status=200,bytes=body,headers={'content-length':String(body.length)}}={})=>({request:()=>({method:()=>method}),status:()=>status,allHeaders:async()=>headers,body:async()=>{assert.notEqual(method,'HEAD','HEAD must never read or hash a body');return bytes;}});
test('GET attests admitted bytes and HEAD records only status/resource length',async()=>{
    assert.deepEqual(await inspectGuiArtifactResponse(response(),expected),{name:'owned.js',method:'GET',status:200,sha256:expected.sha256,bytes:body.length});
    const head=await inspectGuiArtifactResponse(response({method:'HEAD'}),expected);assert.equal(head.method,'HEAD');assert.equal(head.contentLength,body.length);assert.equal(head.sha256,undefined);assert.equal(head.bytes,undefined);
});
test('wrong, missing, failed and unlisted artifacts cannot count as body evidence',async()=>{
    for(const fixture of [response({bytes:Buffer.alloc(body.length)}),response({bytes:Buffer.alloc(1)}),response({status:404}),response({method:'HEAD',headers:{}}),response({method:'HEAD',headers:{'content-length':'1'}}),response({method:'HEAD',headers:{'content-length':'999999999999999999999','content-encoding':'gzip'}}),response({method:'POST'})])await assert.rejects(inspectGuiArtifactResponse(fixture,expected));
    await assert.rejects(inspectGuiArtifactResponse(response(),{...expected,sha256:undefined}),/Unlisted/);
    await assert.rejects(inspectGuiArtifactResponse(response(),{...expected,bytes:undefined}),/Missing admitted/);
});
test('compressed HEAD metadata is not an uncompressed body length or identity proof',async()=>{
    const observed=await inspectGuiArtifactResponse(response({method:'HEAD',headers:{'content-length':'7','content-encoding':'gzip'}}),expected);assert.equal(observed.contentLength,7);assert.equal(observed.contentEncoding,'gzip');assert.equal(observed.sha256,undefined);
    await assert.rejects(inspectGuiArtifactResponse(response({bytes:Buffer.alloc(body.length)}),expected),/artifact bytes/);
});
test('only same-origin production scripts and the Arcade target bundle are named, relative to the build root',()=>{
    assert.equal(guiArtifactName('http://localhost:8617/chunks/a.js','http://localhost:8617/'),'chunks/a.js');
    assert.equal(guiArtifactName('http://localhost:8617/static/makecode/arcade/target.json','http://localhost:8617/'),'static/makecode/arcade/target.json');
    assert.equal(guiArtifactName('http://localhost:8617/app/gui.js','http://localhost:8617/app/index.html'),'gui.js');
    for(const url of ['http://localhost:9999/a.js','http://localhost:8617/a.css','http://localhost:8617/static/makecode/microbit/target.json'])assert.equal(guiArtifactName(url,'http://localhost:8617/'),null);
});
test('bodies are attested only for finished loads; an unfinished load never blocks the drain',async()=>{
    const page=new EventEmitter(),report={bundleObservations:[]};
    const receipt={assets:{'owned.js':expected.sha256,'killed.js':expected.sha256},assetBytes:{'owned.js':body.length,'killed.js':body.length}};
    const tracker=trackGuiArtifactResponses({base:'http://localhost:8617/',receipt,report});tracker.attach(page);
    const request=(url,{method='GET',failure=null,result=response()}={})=>({url:()=>url,method:()=>method,response:async()=>result,failure:()=>failure});
    // A worker terminated mid-download emits neither event; a cancelled page load emits requestfailed.
    page.emit('requestfailed',request('http://localhost:8617/killed.js',{failure:{errorText:'net::ERR_ABORTED'}}));
    page.emit('requestfinished',request('http://localhost:8617/owned.js'));
    // HEAD is metadata read at its response; the app may abandon it after the headers.
    page.emit('response',{...response({method:'HEAD'}),url:()=>'http://localhost:8617/owned.js'});
    page.emit('requestfinished',request('http://localhost:8617/owned.js',{method:'HEAD',result:response({method:'HEAD'})}));
    page.emit('requestfailed',request('http://localhost:8617/owned.js',{method:'HEAD',failure:{errorText:'net::ERR_ABORTED'}}));
    page.emit('response',{...response(),url:()=>'http://localhost:8617/owned.js'});
    page.emit('requestfinished',request('http://localhost:8617/page.html'));
    await tracker.drain({timeout:1000});
    assert.deepEqual(report.bundleObservations,[{name:'owned.js',method:'GET',status:200,sha256:expected.sha256,bytes:body.length}]);
    assert.equal(report.bundleHeaders.length,1);assert.equal(report.bundleFailures,undefined);
    assert.deepEqual(report.bundleUnfinished,[{name:'killed.js',method:'GET',failure:'net::ERR_ABORTED'}]);
});
test('a mismatching finished body fails, and a stalled read fails by name instead of hanging',async()=>{
    const page=new EventEmitter(),report={bundleObservations:[]};
    const receipt={assets:{'owned.js':expected.sha256,'stalled.js':expected.sha256},assetBytes:{'owned.js':body.length,'stalled.js':body.length}};
    const tracker=trackGuiArtifactResponses({base:'http://localhost:8617/',receipt,report,
        inspect:(result,expectation)=>expectation.name==='stalled.js'?new Promise(()=>{}):inspectGuiArtifactResponse(result,expectation)});
    tracker.attach(page);
    const request=(url,result)=>({url:()=>url,method:()=>'GET',response:async()=>result,failure:()=>null});
    page.emit('requestfinished',request('http://localhost:8617/owned.js',response({bytes:Buffer.alloc(body.length)})));
    page.emit('requestfinished',request('http://localhost:8617/stalled.js',response()));
    await assert.rejects(tracker.drain({timeout:200}),/did not settle within 200 ms: stalled\.js/);
    assert.equal(report.bundleFailures.length,1);assert.match(report.bundleFailures[0],/^owned\.js: .*artifact bytes/);
    assert.deepEqual(tracker.pendingNames(),['stalled.js']);
});
