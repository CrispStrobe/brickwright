// SPDX-License-Identifier: BSD-3-Clause
// Resolve compiler commands without a shell. Windows Emscripten wrappers are
// Python entry points; cmd.exe must never interpret generated paths or flags.
import {accessSync, constants, statSync} from 'node:fs';
import path from 'node:path';

function valueIsPath(value) { return /[\\/]/.test(value) || /^[A-Za-z]:/.test(value); }
function checkName(value) {
    if (typeof value !== 'string' || !value || value.includes('\0'))
        throw new TypeError('Tool executable must be a nonempty name or path');
}
function regularFile(filename) {
    try { return statSync(filename).isFile(); } catch { return false; }
}
function context(options) {
    const platform = options.platform || process.platform;
    const paths = platform === 'win32' ? path.win32 : path.posix;
    const env = options.env || process.env;
    const cwd = options.cwd || process.cwd();
    const isFile = options.isFile || regularFile;
    const isExecutable = options.isExecutable || (filename => {
        if (!isFile(filename)) return false;
        try { accessSync(filename, platform === 'win32' ? constants.F_OK : constants.X_OK); return true; }
        catch { return false; }
    });
    const environment = name => {
        if (platform !== 'win32') return env[name];
        const key = Object.keys(env).find(key => key.toUpperCase() === name);
        return key === undefined ? undefined : env[key];
    };
    return {platform, paths, env, cwd, isFile, isExecutable, environment};
}
function searchPaths(value, state) {
    const {paths, cwd, environment} = state;
    if (valueIsPath(value)) return [paths.resolve(cwd, value)];
    return (environment('PATH') || '').split(paths.delimiter).map(directory => {
        // Windows PATH entries may be quoted; the quotes are not shell syntax.
        if (state.platform === 'win32' && directory.startsWith('"') && directory.endsWith('"'))
            directory = directory.slice(1, -1);
        return paths.resolve(cwd, directory || '.', value);
    });
}

export function isEmscriptenCommand(value) {
    return typeof value === 'string' && /(?:^|[\\/])emcc(?:\.(?:py|bat|cmd|exe))?$/i.test(value);
}

// Keep compiler detection above specific to emcc: callers use it to choose
// compiler flags. These additional SDK utilities share the same Python entry
// point convention, but are never C compilers.
function isEmscriptenPythonTool(value) {
    return /(?:^|[\\/])(?:emcc|embuilder|em-config)(?:\.(?:py|bat|cmd|exe))?$/i.test(value);
}

/** Return a native executable's absolute path, including .exe on Windows. */
export function resolveNativeTool(value, options = {}) {
    checkName(value);
    const state = context(options);
    if (state.platform === 'win32' && /\.(?:bat|cmd)$/i.test(value))
        throw new Error('Batch tool wrappers are not executable without a shell: ' + value);
    const extension = state.paths.extname(value);
    let suffixes = [''];
    if (state.platform === 'win32') {
        if (extension && !/^\.(?:exe|com)$/i.test(extension))
            throw new Error('A native Windows executable is required: ' + value);
        if (!extension) {
            suffixes = [...new Set((state.environment('PATHEXT') || '.EXE;.COM').split(';')
                .filter(item => /^\.(?:exe|com)$/i.test(item)).map(item => item.toLowerCase()))];
            // .exe remains available when PATHEXT contains script associations only.
            if (!suffixes.includes('.exe')) suffixes.push('.exe');
        }
    }
    for (const candidate of searchPaths(value, state)) {
        for (const suffix of suffixes) {
            const filename = candidate + suffix;
            if (state.isExecutable(filename)) return filename;
        }
    }
    throw new Error('Tool executable is not available on PATH: ' + value);
}

/**
 * Return an executable and argument array suitable for spawn/execFile.
 * No command-line string is formed and caller arguments are not interpreted.
 * Windows emcc/embuilder/em-config wrappers use their sibling .py and Python.
 */
export function resolveToolCommand(value, args = [], options = {}) {
    checkName(value);
    if (!Array.isArray(args) || args.some(item => typeof item !== 'string' || item.includes('\0')))
        throw new TypeError('Tool arguments must be an array of strings without NUL bytes');
    const state = context(options);
    if (state.platform !== 'win32') {
        return {executable: valueIsPath(value) ? state.paths.resolve(state.cwd, value) : value, args: [...args]};
    }
    if (!isEmscriptenPythonTool(value) || /\.exe$/i.test(value))
        return {executable: resolveNativeTool(value, options), args: [...args]};
    let script;
    for (const candidate of searchPaths(value, state)) {
        const name = state.paths.basename(candidate);
        const pythonScript = state.paths.join(state.paths.dirname(candidate), name.replace(/(?:\.(?:py|bat|cmd))?$/i, '') + '.py');
        if (/\.(?:bat|cmd)$/i.test(value) && !state.isFile(candidate)) continue;
        if (state.isFile(pythonScript)) { script = pythonScript; break; }
    }
    if (!script) throw new Error('Emscripten ' + state.paths.basename(value).replace(/\.(?:py|bat|cmd)$/i, '') +
        '.py is not available beside ' + value);
    const configuredPython = state.environment('EMSDK_PYTHON') || state.environment('PYTHON');
    let python;
    if (configuredPython) python = resolveNativeTool(configuredPython, options);
    else {
        for (const name of ['python3', 'python', 'py']) {
            try { python = resolveNativeTool(name, options); break; } catch { /* try next native Python */ }
        }
        if (!python) throw new Error('Emscripten requires Python 3; set EMSDK_PYTHON to its executable');
    }
    const prefix = /^py\.exe$/i.test(state.paths.basename(python)) ? ['-3', script] : [script];
    return {executable: python, args: [...prefix, ...args]};
}
