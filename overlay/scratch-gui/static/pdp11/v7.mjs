import create from './pdp11.mjs';

const RL02_BYTES = 10 * 1024 * 1024;
const BEGIN = 'BWPDP11_BEGIN';
const EXIT = /^BWPDP11_STATUS-(\d{1,3})$/;

/** Run a root-level executable in an RL02 image. Call this inside a worker
 * with a host-enforced deadline. The supplied disk is copied into MEMFS. */
export async function runV7 (disk, program) {
    if (!(disk instanceof Uint8Array) || disk.length !== RL02_BYTES) throw new Error('Expected an RL02 disk image.');
    if (typeof program !== 'string' || !/^[a-z][a-z0-9]{0,13}$/.test(program)) {
        throw new Error('Expected a root-level V7 executable name.');
    }
    let exitCode;
    let line = '', stdout = '', started = false, previousCR = false, outputSize = 0;
    const write = byte => {
        if (++outputSize > 256 * 1024 || exitCode !== undefined) return;
        if (previousCR && byte === 10) { previousCR = false; return; }
        previousCR = byte === 13;
        if (byte !== 10 && byte !== 13) {
            line += String.fromCharCode(byte);
            return;
        }
        if (started) {
            const match = EXIT.exec(line.replace(/^# /, ''));
            if (match) {
                exitCode = Number(match[1]);
            } else {
                stdout += line + '\n';
            }
        } else if (line === BEGIN || line === '# ' + BEGIN) {
            started = true;
        }
        line = '';
    };
    const vm = await create({noInitialRun: true, stdin: () => null, stdout: write, stderr: write});
    vm.FS.writeFile('/v7.dsk', disk);
    vm.FS.writeFile('/boot.ini', String.raw`set cpu 11/45
set cpu u18
set rl0 rl02
attach rl0 /v7.dsk
expect "@" send "boot\r"; go
expect ": " send "rl(0,0)rl2unix\r"; go
expect "# " do /terminal.ini
boot rl0
`);
    vm.FS.writeFile('/terminal.ini', String.raw`send "stty -echo\r"
expect "# " do /program.ini
go
`);
    vm.FS.writeFile('/program.ini', String.raw`echo ${BEGIN}
send "/${program}\r"
expect "# " do /status.ini
go
`);
    vm.FS.writeFile('/status.ini', String.raw`expect "BWPDP11_END\r" quit
send "echo BWPDP11_STATUS-$?\recho BWPDP11_END\r"
go
`);
    vm.callMain(['/boot.ini']);
    if (outputSize > 256 * 1024) throw new Error('PDP-11 console output limit reached.');
    if (exitCode === undefined) throw new Error('PDP-11 guest stopped before the program exited.');
    return {stdout, exitCode};
}
