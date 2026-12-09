// SPDX-License-Identifier: BSD-3-Clause
import {buildGameModel} from './sb3-creator-game-model.js';

export function emitSdlPenDrawing (project, files = {}) {
    const {manifest, code} = buildGameModel(project, files);
    const scripts = code.flatMap(target => target.scripts.map(script => ({target, script})));
    if (scripts.length !== 1 || scripts[0].target.isStage || scripts[0].script.hat.kind !== 'flag' ||
        code.some(target => target.procs.length)) {
        throw new Error('SDL pen export needs one sprite script started by the green flag.');
    }
    const {target, script} = scripts[0];
    const sprite = manifest.sprites.find(item => item.name === target.name);
    const lines = ['MODE 8', 'OFF', 'ORIGIN 640,512', 'COLOUR 1,0,96,255', 'GCOL 0,1',
        `sx=${sprite.x}:sy=${sprite.y}:hd=${sprite.direction}:ink%=0`];
    const number = (node, id) => {
        const value = node.args[id];
        if (value?.k !== 'lit' || typeof value.v !== 'number' || !Number.isFinite(value.v) ||
            Math.abs(value.v) > 10000) {
            throw new Error(`${node.op} (${node.id}) needs a constant numeric argument.`);
        }
        // BBC BASIC handles exponent notation and signed decimal values.
        return value.v;
    };
    const position = (x, y) => lines.push(`nx=${x}:ny=${y}:MOVE sx*2,sy*2:IF ink% THEN DRAW nx*2,ny*2`, 'sx=nx:sy=ny');
    let loops = 0;
    function emit (node) {
        switch (node.op) {
        case 'pen_penDown': lines.push('ink%=1'); break;
        case 'pen_penUp': lines.push('ink%=0'); break;
        case 'pen_clear': lines.push('CLG'); break;
        case 'motion_movesteps': {
            const steps = number(node, 'STEPS');
            position(`sx+SIN(RAD(hd))*(${steps})`, `sy+COS(RAD(hd))*(${steps})`);
            break;
        }
        case 'motion_gotoxy': position(number(node, 'X'), number(node, 'Y')); break;
        case 'motion_turnright': lines.push(`hd=hd+(${number(node, 'DEGREES')})`); break;
        case 'motion_turnleft': lines.push(`hd=hd-(${number(node, 'DEGREES')})`); break;
        case 'motion_pointindirection': lines.push(`hd=${number(node, 'DIRECTION')}`); break;
        case 'control_wait': {
            const ticks = Math.round(number(node, 'DURATION') * 100);
            if (ticks > 0) lines.push(`WAIT ${ticks}`);
            break;
        }
        case 'control_repeat': {
            const count = Math.round(number(node, 'TIMES'));
            const index = `bwloop${++loops}%`;
            if (count > 0) lines.push(`FOR ${index}=1 TO ${count}`);
            const first = lines.length;
            node.sub?.forEach(emit);
            if (count > 0) lines.push(`NEXT ${index}`);
            else lines.length = first;
            break;
        }
        default: throw new Error(`SDL pen export cannot reproduce ${node.op} (${node.id}).`);
        }
    }
    script.body.forEach(emit);
    lines.push('END');
    return lines.join('\n') + '\n';
}
