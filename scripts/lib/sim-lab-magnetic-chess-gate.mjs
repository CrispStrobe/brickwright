// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 CrispStrobe
import assert from 'node:assert/strict';import {resolve} from 'node:path';
import {mechanicsInteractions,manualMechanicsInteractions} from './sim-lab-mechanics-gate.mjs';
import {judgeMagneticChess} from './sim-lab-magnetic-chess-judge.mjs';
import {openSimLabExamples} from './sim-lab-open-examples.mjs';
export const magneticChessInteractions=async(page,opts)=>{
 await mechanicsInteractions(page,{...opts,models:['magnetic-chess'],simulatedMs:72000,speed:4,judge:judgeMagneticChess});
 await manualMechanicsInteractions(page,{...opts,models:['magnetic-chess']});
 await magneticChessLesson(page,opts,'en');
 await page.getByTestId('bw-sim-lab-instructions').click();const dialog=page.getByTestId('bw-sim-instructions');await page.waitForFunction(()=>window.__bwSimLabInstructions?.status==='ready',null,{timeout:120000});
 const plan=await page.evaluate(()=>window.__bwSimLabInstructions.plan);assert.equal(plan.steps.flatMap(s=>s.parts).length,1208);assert.ok(plan.steps.every(s=>s.parts.length<=6));const payloads=new Set((await page.evaluate(()=>window.__bwSimLab._pane.session.model.parts)).filter(p=>p.load).map(p=>p.id));for(const step of plan.steps)if(step.loose)assert.ok(step.parts.every(id=>payloads.has(id)));
 await page.keyboard.press('ArrowRight');await page.waitForFunction(()=>window.__bwSimLabInstructions.stats?.step===1);await page.keyboard.press('End');await page.waitForFunction(()=>window.__bwSimLabInstructions.page===window.__bwSimLabInstructions.steps);
 const bom=page.getByTestId('bw-sim-instructions-bom');assert.equal(await bom.getByTestId('bw-sim-instructions-part').evaluateAll(es=>es.reduce((n,e)=>n+Number(e.dataset.count),0)),1208);await dialog.screenshot({path:resolve(opts.shotsDir,'magnetic-chess-bom.png')});await page.keyboard.press('Escape');
 console.log(`PASS Magnetic Chess: native worker, manual controls, lesson and ${plan.steps.length}-page connected instructions/1208-piece BOM`);
};
export const magneticChessLesson=async(page,opts,language)=>{
 if(language==='de'){
  await opts.openSimLab(page,{program:null});await openSimLabExamples(page);const gallery=page.getByTestId('bw-sim-examples');await gallery.getByRole('searchbox').fill('magnetic-chess');await gallery.locator('[data-model="magnetic-chess.ldr"]').getByRole('button',{name:/Modell/}).click();await gallery.waitFor({state:'hidden'});
 }
 await page.getByTestId('bw-sim-lab-lesson').click();const lesson=page.getByTestId('bw-sim-lesson');await page.waitForFunction(()=>document.querySelector('[data-testid="bw-sim-lesson"]')?.dataset.lesson==='magnetic-chess');
 await lesson.getByRole('button',{name:language==='de'?'Erklärung zeigen':'Show explanation',exact:true}).click();assert.ok((await lesson.getByTestId('bw-sim-lesson-answer').textContent()).length>100);await lesson.screenshot({path:resolve(opts.shotsDir,'magnetic-chess-lesson-'+language+'.png')});await lesson.getByRole('button',{name:language==='de'?'Lektion schließen':'Close lesson',exact:true}).click();
};
