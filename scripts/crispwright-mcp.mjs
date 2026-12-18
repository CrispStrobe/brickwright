#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
/**
 * Read-only local stdio MCP server (`MCP-READONLY`) for CrispWright.
 *
 * Exposes zero-key, offline, read-only tools for external coding assistants to
 * query pinned runtime packages, part profiles, language/device capability
 * matrices, and distribution-channel policies without touching the network.
 */
import {readFileSync, existsSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import readline from 'node:readline';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));

const TOOLS = Object.freeze([
    {
        name: 'list_runtime_packages',
        description: 'List pinned CrispWright runtime/compiler packages (targets, versions, delivery policy, SHA-256 pins).',
        inputSchema: {type: 'object', properties: {}, additionalProperties: false}
    },
    {
        name: 'list_vendor_pins',
        description: 'Return pinned upstream commits from vendor-pins.json.',
        inputSchema: {type: 'object', properties: {}, additionalProperties: false}
    },
    {
        name: 'query_language_device_matrix',
        description: 'Search docs/generated/LANGUAGE-DEVICE-MATRIX.md for a target MCU, board, or language.',
        inputSchema: {
            type: 'object',
            properties: {
                filter: {type: 'string', description: 'Optional case-insensitive substring filter'}
            },
            additionalProperties: false
        }
    },
    {
        name: 'check_distribution_policy',
        description: 'Return effective capabilities for a CrispWright distribution channel (direct, apple-app-store, microsoft-store, google-play).',
        inputSchema: {
            type: 'object',
            properties: {
                channel: {type: 'string', enum: ['direct', 'apple-app-store', 'microsoft-store', 'google-play']}
            },
            required: ['channel'],
            additionalProperties: false
        }
    }
]);

function readJson (relPath) {
    return JSON.parse(readFileSync(join(ROOT, relPath), 'utf8'));
}

function callTool (name, args = {}) {
    if (name === 'list_runtime_packages') {
        const inv = readJson('overlay/scratch-gui/src/lib/runtime-package-inventory.json');
        return inv.packages.map(pkg => ({
            id: pkg.id,
            name: pkg.name,
            version: pkg.version,
            kind: pkg.kind,
            targets: pkg.targets,
            delivery: pkg.delivery,
            bundled: pkg.bundled,
            origin: pkg.origin,
            manifestSha256: pkg.integrity?.manifest?.sha256 || null
        }));
    }
    if (name === 'list_vendor_pins') {
        return readJson('vendor-pins.json');
    }
    if (name === 'query_language_device_matrix') {
        const p = join(ROOT, 'docs/generated/LANGUAGE-DEVICE-MATRIX.md');
        if (!existsSync(p)) return {lines: [], note: 'LANGUAGE-DEVICE-MATRIX.md not generated'};
        const lines = readFileSync(p, 'utf8').split(/\r?\n/);
        const needle = String(args.filter || '').trim().toLowerCase();
        const matched = needle ? lines.filter(l => l.toLowerCase().includes(needle)) : lines.slice(0, 80);
        return {totalLines: lines.length, matchedCount: matched.length, lines: matched.slice(0, 80)};
    }
    if (name === 'check_distribution_policy') {
        const channel = String(args.channel || 'direct');
        const deny = channel === 'apple-app-store' || channel === 'google-play';
        return {
            channel,
            remoteExtensions: deny ? 'deny' : 'allow',
            executableToolchains: deny ? 'deny' : 'allow',
            machineImages: deny ? 'deny' : 'allow',
            classicBtRfcomm: channel === 'apple-app-store' ? 'deny' : 'allow',
            iosMfiExternalAccessory: channel === 'apple-app-store' ? 'deny' : 'opt-in'
        };
    }
    const err = new Error(`Unknown MCP tool: ${name}`);
    err.code = -32602;
    throw err;
}

/** Pure JSON-RPC 2.0 MCP request handler for both stdio serving and unit tests. */
export function handleMcpRequest (req) {
    if (!req || typeof req !== 'object' || req.jsonrpc !== '2.0') {
        return {jsonrpc: '2.0', id: req?.id ?? null, error: {code: -32600, message: 'Invalid JSON-RPC 2.0 request'}};
    }
    const {id, method, params} = req;
    try {
        if (method === 'initialize') {
            return {
                jsonrpc: '2.0',
                id,
                result: {
                    protocolVersion: '2024-11-05',
                    capabilities: {tools: {}},
                    serverInfo: {name: 'crispwright-mcp', version: '0.1.0'}
                }
            };
        }
        if (method === 'notifications/initialized') {
            return null;
        }
        if (method === 'tools/list') {
            return {jsonrpc: '2.0', id, result: {tools: TOOLS}};
        }
        if (method === 'tools/call') {
            const payload = callTool(params?.name, params?.arguments || {});
            return {
                jsonrpc: '2.0',
                id,
                result: {
                    content: [{type: 'text', text: JSON.stringify(payload, null, 2)}]
                }
            };
        }
        return {jsonrpc: '2.0', id, error: {code: -32601, message: `Method not found: ${method}`}};
    } catch (error) {
        return {
            jsonrpc: '2.0',
            id,
            error: {code: error.code || -32000, message: error.message || String(error)}
        };
    }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const rl = readline.createInterface({input: process.stdin, terminal: false});
    rl.on('line', line => {
        const trimmed = line.trim();
        if (!trimmed) return;
        let parsed;
        try {
            parsed = JSON.parse(trimmed);
        } catch {
            process.stdout.write(JSON.stringify({jsonrpc: '2.0', id: null, error: {code: -32700, message: 'Parse error'}}) + '\n');
            return;
        }
        const reply = handleMcpRequest(parsed);
        if (reply) process.stdout.write(JSON.stringify(reply) + '\n');
    });
}
