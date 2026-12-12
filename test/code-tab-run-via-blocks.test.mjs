import assert from 'node:assert/strict';
import test from 'node:test';
import {readPseudocodeImporterSource} from '../scripts/lib/pseudocode-importer-source.mjs';

const source = readPseudocodeImporterSource();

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
    // Like Tcl's, the generator is a function sourceOverride, called with the editor's code; it
    // and its fe sources load with the run, not with the Code tab.
    assert.match(source, /return this\.runCOnRiscv\('server', feProgramToC\);/);
    assert.match(source, /const feProgramToC = async source =>\s+\(await import\([^)]*'\.\.\/\.\.\/lib\/bw-lang\/fe-target-c\.js'\)\)\.feProgramToC\(source\);/);
    assert.doesNotMatch(source, /^import [^;]*fe-target-c\.js';/m);
    assert.match(source, /async runCOnRiscv \(forceRoute, sourceOverride, debugOrBlocks = \{\}\)/);
});

test('the Forth tab runs zForth on RISC-V through the hosted C route', () => {
    assert.match(source, /data-testid=\{menu \? "bw-forth-run-riscv-menu" : "bw-forth-run-riscv"\}/);
    assert.match(source, /return this\.runCOnRiscv\('server', forthProgramToC\);/);
    assert.match(source, /const forthProgramToC = async source =>\s+\(await import\([^)]*'\.\.\/\.\.\/lib\/bw-lang\/forth-target-c\.js'\)\)\.forthProgramToC\(source\);/);
    assert.doesNotMatch(source, /^import [^;]*forth-target-c\.js';/m);
});

test('the Tcl tab runs Jim Tcl on RISC-V with the pinned source fetched on demand', () => {
    assert.match(source, /data-testid=\{menu \? "bw-tcl-run-riscv-menu" : "bw-tcl-run-riscv"\}/);
    // Since 2626b54d3 the fetch is handed to runCOnRiscv, which calls it with the editor's code
    // when the build starts (its function sourceOverride), so it still runs only on demand.
    assert.match(source, /return this\.runCOnRiscv\('server', fetchTclProgramC\);/);
    assert.match(source, /const fetchTclProgramC = async source =>\s+\(await import\([^)]*'\.\.\/\.\.\/lib\/bw-lang\/tcl-target-c\.js'\)\)\.fetchTclProgramC\(source\);/);
    assert.match(source, /const readSource = readBlocks \|\| \(sourceOverride === undefined \? \(\) => this\.state\.buffers\.c \|\| '' : \(\) => this\.activeCode\(\)\);/);
    assert.match(source, /typeof sourceOverride === 'function' \? await sourceOverride\(editorSource\)/);
});
