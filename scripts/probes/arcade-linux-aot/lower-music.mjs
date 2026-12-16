// SPDX-License-Identifier: BSD-3-Clause
// Frequency table and fixed melodies from PXT's MIT-licensed mixer (Microsoft).
// The pinned Arcade distribution carries the original license.
const FREQUENCIES = Buffer.from(
    '1f00210023002500270029002c002e003100340037003a003e004100450049004e00520057005c00620068006e00' +
    '75007b0083008b0093009c00a500af00b900c400d000dc00e900f70006011501260137014a015d01720188019f01' +
    'b801d201ee010b022a024b026e029302ba02e40210033f037003a403dc03170455049704dd0427057505c8052006' +
    '7d06e0064907b8072d08a9082d09b9094d0aea0a900b400cfa0cc00d910e6f0f5a1053115b1272139a14d4152017' +
    '8018f519801b231dde1e', 'hex');
const PRESETS = new Map(Object.entries({
    baDing: 'b5:1 e6:3', wawawawaa: '~15 e3:3 r:1 d#:3 r:1 d:4 r:1 c#:8',
    jumpUp: 'c5:1 d e f g', jumpDown: 'g5:1 f e d c', powerUp: 'g4:1 c5 e g:2 e:1 g:3',
    powerDown: 'g5:1 d# c g4:2 b:1 c5:3', magicWand: 'F#6:1-300 G# A# B C7# D# F F# G# A# B:6',
    siren: 'a4 d5 a4 d5 a4 d5', pewPew: '!1200,200^50', knock: '~4 @0,0,255,150 !300,1 !211,1',
    footstep: '~4 @0,0,60,50 !200,1', thump: '~4 @0,0,255,150 !100,1',
    smallCrash: '~4 @10,490,0,1 !800,1', bigCrash: '~4 @10,990,0,1 !400,1',
    zapped: '~16 @10,490,0,0 !1600,500^1', buzzer: '~16 @10,0,255,250 !2000,300',
    sonar: '~16 @10,1500,0,0 !200,1 !200,1500^190', spooky: '~16 @700,1300,0,0 !100,1 ~18 !108,2000',
    beamUp: '~18 @10,1500,0,0 !200,1500^4000'
}));
const PITCH = {c: 1, d: 3, e: 5, f: 6, g: 8, a: 10, b: 12};
const MODES = new Map([['UntilDone', 'once'], ['InBackground', 'background'], ['LoopingInBackground', 'loop']]);
const WAVE_SHAPES = new Map([['Sine', 3], ['Sawtooth', 2], ['Triangle', 1], ['Square', 15], ['Noise', 18]]);
const MAX_DURATION = 120000;
const MAX_SPANS = 24000;

function pitch (key, reject) {
    if (!Number.isInteger(key) || key < 0 || key * 2 >= FREQUENCIES.length) reject('An Arcade note is outside the pinned frequency table.');
    return FREQUENCIES.readUInt16LE(key * 2);
}

function sampler (reject) {
    const spans = [];
    function note (start, duration, waveform, times, at) {
        if (start + duration > MAX_DURATION + 5000 || ![1, 2, 3, 4, 5, 11, 12, 13, 14, 15, 16, 17, 18].includes(waveform)) {
            reject('Use a supported Arcade waveform and a bounded note duration.');
        }
        let phase = 0;
        for (let i = 1; i < times.length; i++) {
            const from = times[i - 1], to = times[i];
            if (to <= from) continue;
            const [low, gain] = at(from);
            const [high, endGain] = at(to);
            const length = Math.round((start + to) * 48) - Math.round((start + from) * 48);
            if (length && (gain || endGain)) spans.push([
                Math.round((start + from) * 48), length, waveform, low, high, gain, endGain, phase
            ]);
            phase = (phase + (low + high) * (to - from) / 2000) % 1;
            if (spans.length > MAX_SPANS) reject('The Arcade sound exceeds the native synthesizer event limit.');
        }
    }
    function finish (duration) {
        if (!Number.isFinite(duration) || duration < 1 || duration > MAX_DURATION) reject('Use Arcade sounds lasting at most two minutes.');
        spans.sort((a, b) => a[0] - b[0]);
        const end = spans.reduce((latest, span) => Math.max(latest, span[0] + span[1]), 0);
        return {spans, duration: Math.round(duration * 48), end};
    }
    return {note, finish};
}

function clamp (n, low, high) {
    return Math.max(low, Math.min(high, n));
}

function envelopeAt ({attack, decay, sustain, release, amplitude}, time, gate) {
    if (time > gate) return release ?
        envelopeAt({attack, decay, sustain, release, amplitude}, gate, gate) * clamp(1 - (time - gate) / release, 0, 1) : 0;
    if (time < attack) return amplitude * time / attack;
    if (time < attack + decay) return amplitude * (1 - (1 - sustain) * (time - attack) / decay);
    return amplitude * sustain;
}

function envelopePoints (envelope, gate) {
    return [envelope.attack, envelope.attack + envelope.decay].filter(time => time < gate)
        .concat(gate, gate + envelope.release);
}

function uniqueTimes (values, total) {
    return [...new Set([0, ...values.filter(t => t > 0 && t < total), total])].sort((a, b) => a - b);
}

function formatEditorMelody (text, tempo, reject) {
    let highC = false;
    return text.trim().split(/\s+/).map((token, index) => {
        if (!/^(?:[A-G]|C5|-)$/.test(token)) reject('Use literal Arcade melody-editor notes C through B, C5 or a rest (-).');
        let note = token;
        if (note === '-') note = 'R';
        else if (note === 'C5') highC = true;
        else if (highC) {
            note += '4';
            highC = false;
        }
        return index === 0 ? note + '-' + tempo : note;
    }).join(' ');
}

function melodyScore (text, reject) {
    const synth = sampler(reject);
    const stopPoints = [];
    let elapsed = 0, poll = 0, octave = 4, beat = 4, tempo = 120, wave = 1;
    let env = {attack: 0, decay: 0, sustain: 1, release: 0, amplitude: 1};
    for (const word of text.trim().split(/\s+/)) {
        const shape = /^~(\d+)$/.exec(word);
        const adsr = /^@(\d+),(\d+),(\d+),(\d+)$/.exec(word);
        const explicit = /^!(\d+),(\d+)(?:\^(\d+))?$/.exec(word);
        if (shape) { wave = +shape[1]; continue; }
        if (adsr) {
            env = {attack: +adsr[1], decay: +adsr[2], sustain: +adsr[3] / 255, release: +adsr[4], amplitude: 1};
            continue;
        }
        let hz, endHz, gate;
        if (explicit) {
            hz = +explicit[1];
            endHz = explicit[3] ? +explicit[3] : hz;
            gate = +explicit[2];
        } else {
            const match = /^([a-gr])([#b]?)(\d*)([#b]?)(?::(\d+))?(?:-(\d+))?$/i.exec(word);
            if (!match || (match[2] && match[4])) reject('Unsupported Arcade melody token.');
            const [, key, early, oct, late, duration, speed] = match;
            if (oct) octave = +oct;
            if (duration) beat = clamp(+duration, 1, 16);
            if (speed) tempo = +speed;
            if (!tempo || tempo > 500) reject('Use a melody tempo from 1 through 500 BPM.');
            const accidental = early || late;
            hz = key.toLowerCase() === 'r' ? 0 :
                pitch(PITCH[key.toLowerCase()] + (accidental === '#' ? 1 : accidental ? -1 : 0) + 12 * (octave - 1), reject);
            endHz = hz;
            gate = beat * Math.floor(15000 / tempo);
        }
        if (elapsed + gate + env.release > MAX_DURATION || !gate || hz > 20000 || endHz > 20000) {
            reject('Use a bounded Arcade melody with audio-range frequencies.');
        }
        if (hz) {
            const total = gate + env.release;
            synth.note(elapsed, total, wave, uniqueTimes(envelopePoints(env, gate), total), t =>
                [hz + (endHz - hz) * t / total, envelopeAt(env, t, gate)]);
        }
        elapsed += gate;
        // The pinned MelodyPlayer queues ahead. A stop during its sleep
        // still waits for the notes it had queued before the next scan.
        if (elapsed - poll > 200) {
            poll = elapsed - 100;
            stopPoints.push([poll * 48, elapsed * 48]);
        }
    }
    stopPoints.push([elapsed * 48, elapsed * 48]);
    return {...synth.finish(elapsed), stopPoints};
}

function songScore (hex, reject) {
    if (!/^(?:[\da-f]{2}){7,65536}$/i.test(hex)) reject('Expected a bounded hexadecimal Arcade song.');
    const data = Buffer.from(hex, 'hex');
    const u16 = at => data.readUInt16LE(at);
    const tempo = u16(1), beats = data[3], ticks = data[4], measures = data[5], tracks = data[6];
    const totalTicks = beats * ticks * measures;
    const millis = tick => tick * 60000 / (tempo * ticks);
    if (data[0] !== 0 || !tempo || !totalTicks || millis(totalTicks) > MAX_DURATION || tracks > 16) {
        reject('Unsupported Arcade song version, duration or track count.');
    }
    const synth = sampler(reject);
    const readEnvelope = at => ({attack: u16(at), decay: u16(at + 2), sustain: u16(at + 4) / 1024,
        release: u16(at + 6), amplitude: u16(at + 8)});
    let cursor = 7;
    for (let track = 0; track < tracks; track++) {
        if (cursor + 6 > data.length) reject('Truncated Arcade song track.');
        const drum = data[cursor + 1] !== 0;
        const instrument = cursor + 4, instrumentEnd = instrument + u16(cursor + 2);
        if (instrumentEnd + 2 > data.length || (!drum && instrumentEnd - instrument !== 28)) {
            reject('Invalid Arcade song instrument length.');
        }
        const drums = [];
        if (drum) {
            for (let at = instrument; at < instrumentEnd;) {
                const end = at + 5 + data[at] * 7;
                if (end > instrumentEnd || !data[at]) reject('Invalid Arcade drum instrument length.');
                drums.push({at, end});
                at = end;
            }
        }
        cursor = instrumentEnd + 2;
        const end = cursor + u16(instrumentEnd);
        if (end > data.length) reject('Truncated Arcade song note data.');
        let previousTick = -1;
        while (cursor < end) {
            if (cursor + 5 > end) reject('Truncated Arcade song note event.');
            const startTick = u16(cursor), endTick = u16(cursor + 2), voices = data[cursor + 4];
            cursor += 5;
            if (!voices || voices > 16 || cursor + voices > end || startTick <= previousTick ||
                startTick >= totalTicks || endTick < startTick || endTick > totalTicks) {
                reject('Invalid timing or polyphony in an Arcade song note event.');
            }
            previousTick = startTick;
            const start = millis(startTick), gate = millis(endTick - startTick);
            for (let voice = 0; voice < voices; voice++) {
                const encoded = data[cursor++] & 63;
                if (drum) {
                    const hit = drums[encoded];
                    if (!hit) reject('An Arcade song note refers to a missing drum instrument.');
                    let frequency = u16(hit.at + 1), level = u16(hit.at + 3) / 1024, elapsed = 0;
                    for (let at = hit.at + 5; at < hit.end; at += 7) {
                        const nextFrequency = u16(at + 1), nextLevel = u16(at + 3) / 1024, span = u16(at + 5);
                        synth.note(start + elapsed, span, data[at], [0, span], t =>
                            [frequency + (nextFrequency - frequency) * t / span, level + (nextLevel - level) * t / span]);
                        frequency = nextFrequency;
                        level = nextLevel;
                        elapsed += span;
                    }
                    synth.note(start + elapsed, 10, data[hit.end - 7], [0, 10], t => [frequency, level * (1 - t / 10)]);
                } else {
                    const hz = pitch(encoded + (data[instrument + 27] - 2) * 12, reject);
                    const amp = readEnvelope(instrument + 1), freq = readEnvelope(instrument + 11);
                    const total = gate + amp.release;
                    const amplitudeLfo = u16(instrument + 22), pitchLfo = u16(instrument + 25);
                    const periods = [data[instrument + 21], data[instrument + 24]];
                    const points = [...envelopePoints(amp, gate), ...(freq.amplitude ? envelopePoints(freq, gate) : [])];
                    if (amplitudeLfo || pitchLfo) for (let t = 50; t < total; t += 50) points.push(t);
                    synth.note(start, total, data[instrument], uniqueTimes(points, total), t => [
                        clamp(hz + envelopeAt(freq, t, gate) + Math.cos(t * periods[1] * Math.PI / 500) * pitchLfo, 0, 20000),
                        clamp((envelopeAt(amp, t, gate) + Math.cos(t * periods[0] * Math.PI / 500) * amplitudeLfo) / 1024, 0, 1)
                    ]);
                }
            }
        }
    }
    if (cursor !== data.length) reject('Unexpected bytes after the declared Arcade song tracks.');
    return synth.finish(millis(totalTicks));
}

export function arcadeMusic (ts, {name, call, integer, refuse}, projectFiles) {
    const declarations = [];
    const presetSymbols = new Map();
    function preset (node, id) {
        if (!PRESETS.has(id)) refuse(node, 'Expected a pinned Arcade melody preset.');
        return {preset: id, melody: true, score: () => melodyScore(PRESETS.get(id), message => refuse(node, message))};
    }
    function score (node) {
        if (!ts.isCallExpression(node)) refuse(node, 'Use an inline Arcade sound playable.');
        const api = name(node.expression);
        const reject = message => refuse(node, message);
        if (api === 'music.melodyPlayable') return preset(node, name(call(node, 1)[0]).replace(/^music\./, ''));
        if (api === 'music.stringPlayable') {
            const [notes, speed] = call(node, 2);
            if (!ts.isStringLiteralLike(notes)) refuse(notes, 'Use literal Arcade editor melody notes.');
            return {melody: true, score: () => melodyScore(formatEditorMelody(notes.text, integer(speed, 1, 500), reject), reject)};
        }
        if (api === 'music.tonePlayable') {
            const [pitchNode, length] = call(node, 2);
            const hz = integer(pitchNode, 1, 20000), duration = integer(length, 1, 2000);
            return {volume: 255, score: () => {
                const synth = sampler(reject);
                synth.note(0, duration, 3, [0, duration], () => [hz, 1]);
                const end = duration * 48;
                return {...synth.finish(duration), stopPoints: [[end, end]]};
            }};
        }
        if (api === 'music.createSong') {
            const [data] = call(node, 1);
            if (!ts.isTaggedTemplateExpression(data) || !ts.isNoSubstitutionTemplateLiteral(data.template)) {
                refuse(data, 'Use literal hex or a declared Arcade song asset.');
            }
            if (name(data.tag) === 'hex') return {volume: 255, score: () => songScore(data.template.text.replace(/\s/g, ''), reject)};
            if (name(data.tag) !== 'assets.song') refuse(data, 'Use literal hex or a declared Arcade song asset.');
            const key = data.template.text.trim();
            const matches = [];
            for (const [filename, source] of Object.entries(projectFiles || {})) {
                if (!filename.endsWith('.g.jres')) continue;
                for (const [id, resource] of Object.entries(JSON.parse(source))) {
                    if (resource?.mimeType === 'application/mkcd-song' &&
                        [id, resource.id, resource.displayName].includes(key)) matches.push(resource.data);
                }
            }
            if (matches.length !== 1 || typeof matches[0] !== 'string') refuse(data, 'Expected a unique declared Arcade song asset.');
            return {volume: 255, score: () => songScore(matches[0], reject)};
        }
        if (api === 'music.createSoundEffect') {
            const [shape, from, to, start, end, ms, effect, curve] = call(node, 8);
            const wave = WAVE_SHAPES.get(name(shape).replace(/^WaveShape\./, ''));
            const kind = name(curve).replace(/^InterpolationCurve\./, '');
            if (!wave || !['Linear', 'Curve', 'Logarithmic'].includes(kind) || name(effect) !== 'SoundExpressionEffect.None') {
                refuse(node, 'Use a supported Arcade waveform and interpolation curve with SoundExpressionEffect.None.');
            }
            const low = integer(from, 0, 20000), high = integer(to, 0, 20000);
            const initial = integer(start, 0, 255), final = integer(end, 0, 255), duration = integer(ms, 5, 60000);
            return {volume: 255, score: () => {
                const synth = sampler(reject);
                const count = kind === 'Linear' ? 2 : Math.max(2, Math.min(20, Math.floor(duration / 5)));
                const width = Math.floor(duration / (count - 1));
                const points = Array.from({length: count}, (_, i) => i * width);
                const value = index => {
                    const p = index / (kind === 'Linear' ? 1 : count);
                    const bend = kind === 'Curve' ? Math.sin(p * Math.PI / 2) :
                        kind === 'Logarithmic' ? Math.log10(1 + 9 * p) : p;
                    return [low + (high - low) * bend, (initial + (final - initial) * p) / 255];
                };
                const at = time => value(Math.round(time / width));
                synth.note(0, width * (count - 1), wave, points, at);
                return synth.finish(duration);
            }};
        }
        refuse(node, 'Unsupported Arcade music playable.');
    }
    function playback (form, inspectMode = false) {
        const api = name(form.expression);
        if (api === 'music.play') {
            const [item, modeNode] = call(form, 2);
            const mode = MODES.get(name(modeNode).replace(/^music\.PlaybackMode\./, ''));
            if (!mode) refuse(modeNode, 'Use an Arcade PlaybackMode member.');
            return inspectMode ? mode : {...score(item), mode};
        }
        if (api === 'music.playMelody') {
            if (inspectMode) return 'once';
            const [notes, speed] = call(form, 2);
            if (!ts.isStringLiteralLike(notes)) refuse(notes, 'Use literal Arcade editor melody notes.');
            return {mode: 'once', volume: 255, melody: true, score: () => melodyScore(formatEditorMelody(notes.text, integer(speed, 1, 500),
                message => refuse(notes, message)), message => refuse(notes, message))};
        }
        const direct = /^music\.([A-Za-z]+)\.(play|loop|playUntilDone)$/.exec(api);
        if (!direct || !PRESETS.has(direct[1])) return null;
        const mode = direct[2] === 'loop' ? 'loop' : direct[2] === 'play' ? 'background' : 'once';
        if (inspectMode) return mode;
        const [volume] = call(form, form.arguments.length ? 1 : 0);
        return {...preset(form, direct[1]), mode, volume: volume ? integer(volume, 0, 255) : 255};
    }
    function declare (form, recipe, mayLoop) {
        let symbol = recipe.preset && presetSymbols.get(recipe.preset);
        if (!symbol) {
            const {spans, duration, end, stopPoints} = recipe.score();
            if (mayLoop && end > duration * 8) refuse(form, 'The Arcade loop release overlaps too many repetitions.');
            symbol = 'arcade_score_' + declarations.length;
            if (spans.length) {
                const rows = spans.map(span => '    {' + span.map(value => Number(value.toFixed(7))).join(', ') + '}');
                declarations.push(`static const struct arcade_audio_span ${symbol}_spans[] = {\n${rows.join(',\n')}\n};`);
            }
            if (stopPoints?.length) {
                const rows = stopPoints.map(([poll, queued]) => `    {${poll}, ${queued}}`).join(',\n');
                declarations.push(`static const struct arcade_music_stop_point ${symbol}_stops[] = {\n${rows}\n};`);
            }
            declarations.push(`static const struct arcade_score ${symbol} = {${duration}, ${end}, ${spans.length}, ${spans.length ? symbol + '_spans' : 'NULL'}, ${stopPoints?.length || 0}, ${stopPoints?.length ? symbol + '_stops' : 'NULL'}, ${Boolean(recipe.melody)}};`);
            if (recipe.preset) presetSymbols.set(recipe.preset, symbol);
        }
        return symbol;
    }
    function finishScore (form, item, mayLoop, legacy = false) {
        if (item.kind === ts.SyntaxKind.NullKeyword) return ['NULL', -1];
        const recipe = legacy ? preset(item, name(item).replace(/^music\./, '')) : score(item);
        return ['&' + declare(form, recipe, mayLoop), recipe.volume ?? -1];
    }
    function finishDefaults (form) {
        return ['wawawawaa', 'powerUp'].map((id, win) =>
            'game_set_finish_score(' + win + ', &' + declare(form, preset(form, id), false) + ', -1, false);');
    }
    function emit (form, resume, fiberStep, underDialog) {
        const recipe = playback(form);
        if (!recipe) return null;
        if (recipe.mode === 'once' && !resume && !fiberStep) {
            refuse(form, 'Use blocking Arcade music in startup, controller or background scripts.');
        }
        const symbol = declare(form, recipe, recipe.mode === 'loop');
        if (fiberStep) return `game_play_score_fiber(&${symbol}, ${Boolean(recipe.preset)}, ${recipe.volume ?? '-1'}, fiber, ${fiberStep}, ${underDialog});`;
        return `game_play_score(&${symbol}, ${recipe.mode === 'loop'}, ${Boolean(recipe.preset)}, ${recipe.volume ?? '-1'}, ${resume || 'NULL'});`;
    }
    function preparesBackgroundSong (form) {
        if (name(form.expression) !== 'music.play') return false;
        const [item] = call(form, 2);
        return ts.isCallExpression(item) && name(item.expression) === 'music.createSong' && playback(form, true) !== 'once';
    }

    return {declarations, emit, finishScore, finishDefaults, preparesBackgroundSong, waits: form => playback(form, true) === 'once'};
}
