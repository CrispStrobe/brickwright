// SPDX-License-Identifier: BSD-3-Clause
// Application projection policy; keep the vendored runtime admission rule unchanged.
import {validateCrispBasicPseudocode} from './sb3-creator-crispbasic-mode.js';

/**
 * The portable reader also marks literal-only console programs. Their print
 * operations have no host, time or hardware dependency and can be projected
 * into another console language without weakening the runtime requirement.
 */
export function portableBasicConsoleSource (source, {allowUnmarked = false} = {}) {
    if (!validateCrispBasicPseudocode(source) && !allowUnmarked) return null;
    const lines = String(source).split(/\r?\n/).filter(line => line.trim() && !/^\s*#/.test(line));
    if (!/^WHEN flag clicked:\s*$/i.test(lines[0] || '') || lines.length < 2) return null;
    const prints = lines.slice(1).map(line => /^\s+print\s+"([^"\\]*)"\s*$/i.exec(line));
    return prints.every(Boolean) ? prints.map(match => match[1]) : null;
}
