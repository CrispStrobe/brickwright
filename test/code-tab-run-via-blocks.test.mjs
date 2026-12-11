import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const source = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx',
    import.meta.url), 'utf8');

test('fe, Tcl and Forth offer a board run through their blocks, not only DOS', () => {
    assert.match(source, /\['fe', 'tcl', 'forth'\]\.includes\(this\.state\.lang\) && this\.currentDevice\(\)/);
    assert.match(source, /data-testid=\{menu \? "bw-run-via-blocks-menu" : "bw-run-via-blocks"\}/);
    // The run opens the debugger only after a still-current conversion that preserved the program.
    assert.match(source, /async runViaBlocksOnDevice \(\) \{\s*const result = await this\.compile\(\);\s*if \(result\?\.isCurrent\(\) && this\.state\.conversionReport\?\.preserved\) showCircuitDebugger\(\);/);
    assert.doesNotMatch(source, /'(?:Lisp \(fe|Tcl \(partcl|Forth \(zForth) on DOS\)'/);
    assert.match(source, /'Tcl \(Jim: DOS, or any board via blocks\)'/);
});

test('the fe tab runs fe\'s own interpreter on RISC-V through the hosted C route', () => {
    assert.match(source, /data-testid=\{menu \? "bw-fe-run-riscv-menu" : "bw-fe-run-riscv"\}/);
    assert.match(source, /return this\.runCOnRiscv\('server', feProgramToC\(this\.activeCode\(\)\)\);/);
    assert.match(source, /async runCOnRiscv \(forceRoute, sourceOverride, debugOrBlocks = \{\}\)/);
});

test('the Forth tab runs zForth on RISC-V through the hosted C route', () => {
    assert.match(source, /data-testid=\{menu \? "bw-forth-run-riscv-menu" : "bw-forth-run-riscv"\}/);
    assert.match(source, /return this\.runCOnRiscv\('server', forthProgramToC\(this\.activeCode\(\)\)\);/);
});

test('the Tcl tab runs Jim Tcl on RISC-V with the pinned source fetched on demand', () => {
    assert.match(source, /data-testid=\{menu \? "bw-tcl-run-riscv-menu" : "bw-tcl-run-riscv"\}/);
    // Since 2626b54d3 the fetch is handed to runCOnRiscv, which calls it with the editor's code
    // when the build starts (its function sourceOverride), so it still runs only on demand.
    assert.match(source, /return this\.runCOnRiscv\('server', fetchTclProgramC\);/);
    assert.match(source, /const readSource = readBlocks \|\| \(sourceOverride === undefined \? \(\) => this\.state\.buffers\.c \|\| '' : \(\) => this\.activeCode\(\)\);/);
    assert.match(source, /typeof sourceOverride === 'function' \? await sourceOverride\(editorSource\)/);
});
