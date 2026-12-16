// SPDX-License-Identifier: BSD-3-Clause
import {parseArgs} from 'node:util';
import {SourceError} from './source.mjs';
import {COMPILED_APP_HOSTS, CompiledAppError, requireCompiledAppHost} from './compiled-app.mjs';
import {compiledAppReceipt, emitCompiledAppProject, prepareCompiledAppProject} from './compiled-app-project.mjs';

const HELP = `Usage: crispbasic app check descriptor.json [--host HOST] [--json]
       crispbasic app emit-c descriptor.json --output NEW_DIRECTORY [--host HOST] [--json]
       crispbasic app build descriptor.json [--json]

Check the bbc-aot-v1 application descriptor, BASIC source and resource hashes.
emit-c writes program.c and app-plan.json to a new directory. No toolchain is
required. The first source profile is Linux x64 with binary64 numbers and
Latin-1 BASIC strings stored as UTF-8 source text.

  -o, --output PATH  New output directory (emit-c only; never overwritten)
  --host HOST        native-pipe (default), or direct-c-v1 for C callbacks
  --json             Machine-readable result, including positioned diagnostics
  --help             Show this help

Native graphical packaging is pending CBAPP-01 through CBAPP-03. check and
emit-c do not produce a runnable app. build reports app-host-unavailable and
never substitutes an interpreter bundle or development graphics runner.
direct-c-v1 also emits crispbasic-app-host.h and exports crispbasic_app_run;
the caller supplies the C provider. Each compiled unit accepts one run per process.
The optional crispbasic_app_run_controlled entry adds cooperative cancellation.
`;

export async function runCompiledAppCli(args,
    {writeOut = text => process.stdout.write(text), writeError = text => process.stderr.write(text)} = {}) {
    let json = args.includes('--json');
    try {
        const {values, positionals, tokens} = parseArgs({args, allowPositionals: true, strict: true, tokens: true,
            options: {output: {type: 'string', short: 'o'}, host: {type: 'string'},
                json: {type: 'boolean'}, help: {type: 'boolean'}}});
        json = Boolean(values.json);
        if (values.help) { writeOut(HELP); return; }
        if (positionals.length !== 2 || !['check', 'emit-c', 'build'].includes(positionals[0]))
            throw new CompiledAppError('invalid-app-command', 'Expected app check, emit-c or build and one descriptor filename; use app --help', {stage: 'options'});
        if (tokens.filter(token => token.kind === 'option' && token.name === 'output').length > 1)
            throw new CompiledAppError('invalid-app-command', '--output may be specified only once', {stage: 'options'});
        if (tokens.filter(token => token.kind === 'option' && token.name === 'host').length > 1)
            throw new CompiledAppError('invalid-app-command', '--host may be specified only once', {stage: 'options'});
        if (values.host !== undefined && !COMPILED_APP_HOSTS.includes(values.host))
            throw new CompiledAppError('unsupported-app-host',
                `Expected --host ${COMPILED_APP_HOSTS.join(' or ')}`, {stage: 'options', field: 'host'});
        const [command, descriptorPath] = positionals;
        if ((command === 'emit-c') !== (values.output !== undefined))
            throw new CompiledAppError('invalid-app-command', '--output is required for emit-c and valid only with emit-c', {stage: 'options'});
        let result;
        if (command === 'emit-c') result = await emitCompiledAppProject(descriptorPath, values.output, {host: values.host});
        else {
            const plan = await prepareCompiledAppProject(descriptorPath, {host: values.host});
            if (command === 'build') requireCompiledAppHost(plan);
            result = compiledAppReceipt(plan);
        }
        if (json) writeOut(JSON.stringify(result) + '\n');
        else writeOut(`${result.descriptor.name}: ${command === 'emit-c' ? 'C emitted to ' + result.outputDirectory : 'source and resources admitted'}.\n` +
            'Native graphical app packaging awaits the standalone host, lifecycle and packaging work (CBAPP-01–03).\n');
    } catch (error) {
        if (json) writeOut(JSON.stringify({status: 'error', error: {
            code: error.code || 'invalid-app-command', stage: error.stage || (error instanceof SourceError ? 'source' : 'options'),
            message: error.message, field: error.field, filename: error.filename,
            line: error.line, column: error.column, basicLine: error.basicLine,
            diagnostics: error.diagnostics
        }}) + '\n');
        else writeError(`CrispBASIC: ${error.message}\n`);
        process.exitCode = 1;
    }
}
