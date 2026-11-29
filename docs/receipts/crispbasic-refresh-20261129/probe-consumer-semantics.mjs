// Scratch-only baseline/adoption preparation. No consumer files are changed.
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const argv = process.argv.slice(2);
const arg = name => {
  const index = argv.indexOf(name);
  if (index < 0 || !argv[index + 1]) throw new Error(`Missing ${name}`);
  return path.resolve(argv[index + 1]);
};
const consumer = arg('--consumer'), supplier = arg('--supplier'), output = arg('--output');
const {packageCrispBasicCompiler} = await import(pathToFileURL(path.join(consumer, 'scripts/package-crispbasic-compiler.mjs')));
const {prepareCompiledBasic} = await import(pathToFileURL(path.join(consumer, 'overlay/scratch-gui/src/lib/crispbasic-compiler.js')));
const git = (repo, ...args) => execFileSync('git', ['-C', repo, ...args], {maxBuffer: 16 << 20});
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const cases = [
  {name: 'negative-string-repeat', source: 'PRINT "[";STRING$(-1,"x");"]"\nEND\n', expected: {status: 0, stdout: '[]\r\n', stderr: ''}},
  {name: 'numeric-fn-dollar', source: 'PRINT FNvalue$-1\nEND\nDEF FNvalue$=5\nEND\n', expected: {status: 0, stdout: '         4\r\n', stderr: ''}},
  {name: 'mixed-result-boundary', source: '10 PRINT "before"\n20 PRINT FNmixed$(1)-1\n30 END\n40 DEF FNmixed$(n%)\n50 IF n% THEN ="a"\n60 =5\n', expected: {phase: 'refused', code: 'ambiguous-function-boundary', line: 2, basicLine: 20}}
];
await mkdir(output, {recursive: true});
const temporary = await mkdtemp(path.join(output, '.probe-'));
const report = {
  schemaVersion: 1,
  consumerHead: git(consumer, 'rev-parse', 'HEAD').toString().trim(),
  supplierCandidate: git(supplier, 'rev-parse', 'HEAD').toString().trim(),
  node: process.version,
  gcc: execFileSync('gcc', ['--version'], {encoding: 'utf8'}).split('\n')[0],
  scope: 'Scratch-only old consumer baseline compared with a candidate staged using a temporary lock; no consumer adoption or browser execution claimed.',
  cases,
  observations: []
};
try {
  const baselineLock = JSON.parse(await readFile(path.join(consumer, 'crispbasic-compiler.lock.json'), 'utf8'));
  const candidateLock = {...baselineLock, commit: report.supplierCandidate,
    files: Object.fromEntries(Object.keys(baselineLock.files).map(name => {
      const bytes = git(supplier, 'show', `${report.supplierCandidate}:${name}`);
      return [name, {bytes: bytes.length, sha256: digest(bytes)}];
    }))};
  const candidateLockPath = path.join(temporary, 'candidate.lock.json');
  await writeFile(candidateLockPath, JSON.stringify(candidateLock, null, 2) + '\n');
  for (const item of cases) await writeFile(path.join(output, `${item.name}.bas`), item.source);
  for (const [name, packageRoot, lockPath] of [
    ['old-consumer', path.join(consumer, 'packages/crisp-basic'), path.join(consumer, 'crispbasic-compiler.lock.json')],
    ['candidate-staging', supplier, candidateLockPath]
  ]) {
    const staged = path.join(temporary, name);
    const manifest = await packageCrispBasicCompiler({packageRoot, destination: staged, lockPath});
    const observation = {name, manifest, results: []};
    for (const item of cases) {
      const result = {name: item.name, sourceSha256: digest(item.source)};
      try {
        const compiled = await prepareCompiledBasic({source: item.source, device: 'native', filename: `${item.name}.bas`,
          baseURL: pathToFileURL(staged + path.sep).href});
        result.target = compiled.target;
        result.cBytes = Buffer.byteLength(compiled.c);
        result.cSha256 = digest(compiled.c);
        const cPath = path.join(temporary, `${name}-${item.name}.c`);
        const binaryPath = cPath + '.out';
        await writeFile(cPath, compiled.c);
        const build = spawnSync('gcc', ['-std=c99', '-O0', cPath, '-lm', '-o', binaryPath], {encoding: 'utf8', timeout: 30_000});
        result.build = {status: build.status, signal: build.signal, stdout: build.stdout, stderr: build.stderr};
        if (build.error) result.build.error = build.error.message;
        if (build.status === 0) {
          const run = spawnSync(binaryPath, [], {encoding: 'utf8', timeout: 3000});
          Object.assign(result, {phase: 'executed', status: run.status, signal: run.signal, stdout: run.stdout, stderr: run.stderr});
          if (run.error) result.error = run.error.message;
        } else result.phase = 'build-failed';
      } catch (error) {
        Object.assign(result, {phase: 'refused', code: error.code, line: error.line, basicLine: error.basicLine, message: error.message});
      }
      observation.results.push(result);
    }
    report.observations.push(observation);
  }
  await writeFile(path.join(output, 'semantic-probe.json'), JSON.stringify(report, null, 2) + '\n');
  const current = report.observations.find(x => x.name === 'candidate-staging');
  for (const item of cases) {
    const result = current.results.find(x => x.name === item.name);
    for (const [key, expected] of Object.entries(item.expected)) assert.equal(result[key], expected, `${item.name}.${key}`);
  }
  console.log(JSON.stringify(report.observations.map(o => ({name: o.name, commit: o.manifest.source.commit,
    results: o.results.map(({name, phase, status, stdout, stderr, code, line, basicLine}) => ({name, phase, status, stdout, stderr, code, line, basicLine}))})), null, 2));
} finally {
  await rm(temporary, {recursive: true, force: true});
}
