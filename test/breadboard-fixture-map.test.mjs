// BASE-01: the published example/program/model/observation mapping for the
// three P0 breadboard fixtures stays tied to the shipped files, installed
// revisions and ROM bytes. A stale ROM or unlisted unsupported mode cannot
// quietly pass as an earlier success.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const manifest = JSON.parse(readFileSync(join(ROOT, 'docs', 'breadboard-fixtures.json'), 'utf8'));
const pins = JSON.parse(readFileSync(join(ROOT, 'vendor-pins.json'), 'utf8'));
const doc = readFileSync(join(ROOT, 'docs', 'BREADBOARD-FIXTURES.md'), 'utf8');
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

const requiredKeys = ['task', 'example', 'program', 'model', 'reset', 'measured', 'changedWire', 'unsupportedMode', 'staleRom'];
const byTask = Object.fromEntries(manifest.fixtures.map((f) => [f.task, f]));

test('BASE-01 manifest covers TTL-01, MUSIC-01 and Z80-01 with every required mapping field', () => {
  assert.deepEqual(Object.keys(byTask).sort(), ['MUSIC-01', 'TTL-01', 'Z80-01']);
  for (const [task, f] of Object.entries(byTask)) {
    for (const key of requiredKeys) assert.ok(f[key] !== undefined && f[key] !== null && f[key] !== '', `${task}: missing ${key}`);
    assert.ok(doc.includes(`\`${f.example}\``), `${task}: doc names example ${f.example}`);
    const dir = join(ROOT, 'overlay', 'scratch-gui', 'examples', f.example);
    for (const file of ['circuit.json', 'EXPECTED.md', 'intro.md', 'intro.de.md']) {
      assert.ok(existsSync(join(dir, file)), `${task}: ${f.example}/${file} exists`);
    }
  }
});

test('BASE-01 fixtures name the installed pinned revisions', () => {
  for (const repo of ['bw-board', 'bw-circuit-ui', 'sb3-creator']) {
    assert.equal(manifest.revisions[repo], pins[repo], `${repo} revision recorded matches vendor-pins.json`);
    assert.match(manifest.revisions[repo], /^[0-9a-f]{40}$/);
  }
});

test('BASE-01 ROM fixtures are fresh against their shipped images (stale ROM guard)', () => {
  for (const task of ['MUSIC-01', 'Z80-01']) {
    const f = byTask[task];
    assert.equal(f.program.kind, 'rom');
    const path = join(ROOT, f.program.path);
    assert.ok(existsSync(path), `${task}: ROM exists`);
    const bytes = readFileSync(path);
    assert.equal(bytes.length, 0x8000, `${task}: 32 KiB ROM`);
    assert.equal(sha256(bytes), f.program.romSha256, `${task}: ROM matches recorded sha256`);
    // Negative proof: a hand-edited/stale image changes the hash and fails.
    const stale = Buffer.from(bytes); stale[0] ^= 0xff;
    assert.notEqual(sha256(stale), f.program.romSha256, `${task}: a changed byte must fail the stale-ROM check`);
  }
  assert.equal(byTask['TTL-01'].program.kind, 'generated-logic-circuit');
  assert.ok(byTask['TTL-01'].program.generator);
});

test('BASE-01 changed-wire and unsupported-mode expectations are named per fixture', () => {
  assert.match(byTask['MUSIC-01'].changedWire.expectedFailure, /MODE.*A0|A0.*MODE/i);
  assert.match(byTask['Z80-01'].changedWire.expectedFailure, /csb.*undriven/i);
  assert.match(byTask['TTL-01'].changedWire.expectedFailure, /pointer|count/i);
  for (const [task, f] of Object.entries(byTask)) {
    assert.match(f.unsupportedMode.expectedFailure, /unsupported|named|approximation|limitation|refus/i,
      `${task}: unsupported mode names its refusal/limitation`);
    assert.match(f.staleRom, /ROM|generator|circuit/i, `${task}: stale guard is named`);
  }
});


test('Z80 terminal fixture wires the PS/2 DA strobe on both seated and flat circuits', () => {
  for (const file of ['circuit.json', 'circuit-flat.json']) {
    const circuit = JSON.parse(readFileSync(join(ROOT, 'overlay', 'scratch-gui', 'examples', 'z80-text-terminal', file), 'utf8'));
    const endpoints = (w) => {
      const end = (x) => typeof x === 'string' ? { part: x, terminal: w.fromTerminal ?? w.toTerminal } : x;
      if (typeof w.from === 'string') {
        return [[w.from, w.fromTerminal], [w.to, w.toTerminal]];
      }
      return [[w.from.part, w.from.terminal], [w.to.part, w.to.terminal]];
    };
    const daWires = circuit.wires.filter((w) => endpoints(w).some(([part, terminal]) =>
      part === 'kbd1' && String(terminal).toLowerCase() === 'da'));
    const partners = daWires.flatMap(endpoints).filter(([part, terminal]) =>
      !(part === 'kbd1' && String(terminal).toLowerCase() === 'da'));
    const names = partners.map(([part, terminal]) => `${part}.${terminal}`);
    assert.ok(names.includes('glue2.2a') && names.includes('glue2.2b'),
      `${file}: kbd1.da reaches both tied inputs of the inverter gate`);
    const inverted = circuit.wires.some((w) => {
      const pts = endpoints(w);
      return pts.some(([p, t]) => p === 'glue2' && t === '2y') &&
        pts.some(([p, t]) => p === 'cpu1' && t === 'intb');
    });
    assert.ok(inverted, `${file}: DA inverter drives Z80 /INT (cpu1.intb)`);
  }
});
