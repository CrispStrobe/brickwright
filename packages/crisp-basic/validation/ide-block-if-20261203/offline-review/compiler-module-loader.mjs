// SPDX-License-Identifier: BSD-3-Clause
// Offline evidence loader only. Input modules contain exact GitHub-fetched UTF-8
// content and blob SHA. Only module import/export declarations are rewritten.
// This does not execute emitted C and is not part of the production compiler.
export function loadReviewModules(modules) {

const cache = new Map(), transformationLog = [];
function resolveRelative(path, relative) {
    const parts = path.split('/'); parts.pop();
    for (const part of relative.split('/')) {
        if (part === '.') continue;
        if (part === '..') parts.pop(); else parts.push(part);
    }
    return parts.join('/');
}
function loadModule(path) {
    if (cache.has(path)) return cache.get(path);
    if (!modules[path] || typeof modules[path].content !== 'string') throw new Error('Missing module: ' + path);
    if (path.endsWith('.json')) {
        const exports = {default: JSON.parse(modules[path].content)};
        cache.set(path, exports); return exports;
    }
    let source = modules[path].content;
    const dependencies = {}, exports = [];
    let importCount = 0, defaultCount = 0, namedCount = 0;
    source=source.replace(/^export \{isTokenizedBbc\} from '\.\/file-source\.mjs';$/mg,()=>{exports.push(['isTokenizedBbc','isTokenizedBbc']);return '';});
    source = source.replace(/^import (.+?) from '([^']+)'(?: with \{type: 'json'\})?;$/mg,
        (whole, binding, relative) => {
            const dep = resolveRelative(path, relative);
            dependencies[dep] = loadModule(dep); importCount++;
            let code = '';
            if (!binding.startsWith('{')) {
                const comma = binding.indexOf(',');
                const defaultName = comma < 0 ? binding : binding.slice(0, comma);
                code = 'const ' + defaultName.trim() + ' = __deps[' + JSON.stringify(dep) + '].default;';
                if (comma < 0) return code;
                binding = binding.slice(comma + 1).trim();
            }
            return code + '\nconst ' + binding.replace(/\bas\b/g, ':') + ' = __deps[' + JSON.stringify(dep) + '];';
        });
    source = source.replace(/^export default /mg, () => {
        defaultCount++; exports.push(['default','__default']); return 'const __default = ';
    });
    source = source.replace(/^export (const|let|class|function) ([A-Za-z_$][\w$]*)/mg,
        (whole, kind, name) => {namedCount++; exports.push([name,name]);return kind+' '+name;});
    if (/^(import|export)\b/m.test(source)) throw new Error('Unconverted ESM in '+path);
    const code = source + '\nreturn {' + exports.map(([key,value])=>JSON.stringify(key)+':'+value).join(',') + '};\n';
    const value = new Function('__deps', code)(dependencies);
    transformationLog.push({path,blobSha:modules[path].sha,imports:importCount,namedExports:namedCount,defaultExports:defaultCount});
    cache.set(path,value);return value;
}
const compiler = loadModule('src/compiler/index.mjs');
return {compiler,transformationLog,compact:loadModule('src/compiler/compact-platforms.mjs'),catalog:loadModule('src/compiler-target-catalog.mjs'),detokenize:loadModule('src/detokenize.mjs'),source:loadModule('src/source.mjs')};

}
