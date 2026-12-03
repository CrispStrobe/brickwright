// SPDX-License-Identifier: BSD-3-Clause

// MicroPython source from both the direct editor and the Pseudocode generator.
// Skip comments and ordinary strings so serial output and display labels do
// not expand the controls.
export const usesMicrobitSensors = source => {
    const code = source.replace(/"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|#[^\n]*/g, ' ');
    return /\b(?:temperature|read_light_level)\s*\(|\b(?:accelerometer|compass|microphone)\s*\.|\bfrom\s+microbit\s+import\b[^\n]*\b(?:temperature|accelerometer|compass|microphone)\b/.test(code);
};
