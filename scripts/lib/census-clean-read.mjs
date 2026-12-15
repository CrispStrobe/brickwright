/**
 * Preload for scripts/gen-bw-board-census.mjs: makes bw-board's oracle census a
 * CLEAN READ of the pinned tree instead of an inventory of the reading box.
 *
 * bw-board's `scripts/oracle-census.mjs` decides `present` with `existsSync` on
 * paths that live outside the repository: vector sets under $HOME/code, binaries
 * on $PATH or in /usr/bin, corpora under /mnt/volume1, copies under /tmp, and
 * gitignored build trees inside the checkout. Read on different boxes the same
 * pin gave 2, 5, 7 or 9 present rows (T7, 2026-12-11 handoff). Loaded with
 * `--import`, this module narrows `fs.existsSync` -- the census's only presence
 * probe -- to files and directories TRACKED in the checkout's HEAD, so every box
 * reads the same answer and the census's own `resolve()` still writes each row's
 * `via` (including its "tried ..." list).
 *
 * Inputs (environment, set by the generator):
 *   BW_CENSUS_CLEAN_TREE     the bw-board checkout (its realpath is the tree root)
 *   BW_CENSUS_CLEAN_TRACKED  a JSON file listing `git ls-tree -r --name-only HEAD`
 */
import fs from 'node:fs';
import path from 'node:path';
import {syncBuiltinESMExports} from 'node:module';

const tree = fs.realpathSync(process.env.BW_CENSUS_CLEAN_TREE || '');
const tracked = new Set(JSON.parse(fs.readFileSync(process.env.BW_CENSUS_CLEAN_TRACKED, 'utf8')));
// A tracked file's parent directories are tracked too (stc/examples, ucsim-stc/... are directory inputs).
for (const file of [...tracked]) {
    for (let d = path.posix.dirname(file); d !== '.'; d = path.posix.dirname(d)) tracked.add(d);
}

const hostExistsSync = fs.existsSync;
fs.existsSync = function cleanExistsSync (p) {
    if (typeof p !== 'string' && !(p instanceof URL)) return false;
    let abs;
    try {
        abs = fs.realpathSync(path.resolve(process.cwd(), p instanceof URL ? new URL(p).pathname : p));
    } catch {
        return false;
    }
    const rel = path.relative(tree, abs);
    if (rel === '' || rel.startsWith('..') || path.isAbsolute(rel)) return false;
    return tracked.has(rel.split(path.sep).join('/')) && hostExistsSync(abs);
};
syncBuiltinESMExports();
