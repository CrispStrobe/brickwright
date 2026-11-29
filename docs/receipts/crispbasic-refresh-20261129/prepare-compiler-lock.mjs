// Scratch helper for the reviewed CrispBASIC supplier adoption.
// Default is read-only; --write updates only the existing compiler lock.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const option = name => {
  const index = args.indexOf(name);
  if (index < 0 || !args[index + 1]) throw new Error(`Required option: ${name}`);
  return args[index + 1];
};
const supplier = path.resolve(option('--supplier'));
const consumer = path.resolve(option('--consumer'));
const sha = option('--sha');
if (!/^[0-9a-f]{40}$/.test(sha)) throw new Error('Expected full immutable SHA');
const git = (...items) => execFileSync('git', ['-C', supplier, ...items], {maxBuffer: 16 << 20});
if (git('rev-parse', `${sha}^{commit}`).toString().trim() !== sha) throw new Error('Commit identity mismatch');
git('merge-base', '--is-ancestor', sha, 'refs/remotes/origin/main');
const lockPath = path.join(consumer, 'crispbasic-compiler.lock.json');
const current = JSON.parse(readFileSync(lockPath, 'utf8'));
const files = ['src/compiler/index.mjs', 'src/compiler/runtime.mjs', 'src/compiler/platform.mjs', 'src/source.mjs', 'LICENSE'];
if (JSON.stringify(Object.keys(current.files).sort()) !== JSON.stringify([...files].sort())) {
  throw new Error('Existing compiler lock file boundary changed; review before generating');
}
const next = {...current, commit: sha, files: Object.fromEntries(files.map(name => {
  const bytes = git('show', `${sha}:${name}`);
  return [name, {bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex')}];
}))};
const text = JSON.stringify(next, null, 2) + '\n';
if (args.includes('--write')) writeFileSync(lockPath, text);
else process.stdout.write(text);
