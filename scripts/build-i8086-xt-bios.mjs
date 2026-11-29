// SPDX-License-Identifier: MIT
import {readFileSync, writeFileSync} from 'node:fs';
import {assembleBios, VENDORED_SOURCE} from './sync-i8086-bios.mjs';

export const XT_ROM = new URL('../overlay/scratch-gui/static/roms/i8086-xt-bios.bin', import.meta.url);

const original = 'k9_ctrl:\n    ; Ctrl clears bits 6 and 5';
const replacement = `k9_ctrl:
    ; BIOS Alt-letter codes have a zero ASCII byte and the original
    ; scancode in the high byte. Leave nonletters on the base BIOS path.
    test byte ptr [BDA_KBFLAG], KF_ALT
    jz   k9_control_character
    mov  ah, al
    or   ah, 20h
    cmp  ah, 'a'
    jb   k9_control_character
    cmp  ah, 'z'
    ja   k9_control_character
    xor  al, al
    jmp  k9_insert
k9_control_character:
    ; Ctrl clears bits 6 and 5`;

export function buildXtBios () {
    const source = readFileSync(VENDORED_SOURCE, 'utf8');
    if (source.split(original).length !== 2) throw new Error('The XT BIOS keyboard patch needs review for this source.');
    return assembleBios(source.replace(original, replacement));
}

if (import.meta.url === new URL(process.argv[1], 'file:').href) {
    const {bytes} = await buildXtBios();
    if (process.argv.includes('--write')) writeFileSync(XT_ROM, bytes);
    else if (!bytes.equals(readFileSync(XT_ROM))) throw new Error('Rebuild the XT BIOS with --write.');
}
