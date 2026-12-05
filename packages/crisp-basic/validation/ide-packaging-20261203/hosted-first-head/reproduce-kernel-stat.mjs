// Read-only reproduction against the exact first candidate, not the current worktree.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
const head = '7ace358348b51e581432e0f559774b2c6d7e1ad0';
const repository = process.argv[2] || process.cwd();
const source = execFileSync('git', ['-C', repository, 'show', head + ':scripts/ide-process-lifecycle.mjs'], {encoding: 'utf8'});
assert.equal(createHash('sha256').update(source).digest('hex'), 'ae6502b30ef708d09dc7dcf6ed2055e19c9d9b9f9514a0f6f92eb40932e4c91d');
const parser = source.slice(source.indexOf('function identity('), source.indexOf('\nasync function readIdentity'));
const fields = ['S', '0', '0', '0', ...Array(15).fill('0'), '1', ...Array(30).fill('0')];
const stat = '2 (kthreadd) ' + fields.join(' ') + '\n';
assert.throws(() => runInNewContext(parser + '; identity(2, stat)', {stat}), /Invalid owned process identity/);
console.log(JSON.stringify({head, processGroup: 0, session: 0, observedError: 'Invalid owned process identity',
    scope: 'Synthetic process-stat parser reproduction only; no process signaling or table mutation.'}));
