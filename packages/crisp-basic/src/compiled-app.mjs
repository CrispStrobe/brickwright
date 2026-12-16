// SPDX-License-Identifier: BSD-3-Clause
// Browser-safe application admission. This emits C; it does not certify a
// graphics provider, link a native application or select a compatibility host.
import {CompiledAppError, validateCompiledAppDescriptor} from './compiled-app-descriptor.mjs';
import {compileAppSource} from './compiled-app-source.mjs';

export {COMPILED_APP_HOSTS} from './compiled-app-source.mjs';
export {COMPILED_APP_HOST_HEADER} from './compiler/app-host.mjs';

export {CompiledAppError, validateCompiledAppDescriptor,
    COMPILED_APP_SCHEMA_VERSION, COMPILED_APP_PROFILES, COMPILED_APP_TARGETS,
    COMPILED_APP_CAPABILITIES, COMPILED_APP_LIMITS} from './compiled-app-descriptor.mjs';

/** Prepare a single authored BASIC module for the first application profile.
 * Resource bytes are verified separately by the Node project loader or the
 * consumer. No toolchain or renderer is invoked by this browser-safe API. */
export function prepareCompiledApp({descriptor, source, host = 'native-pipe'} = {}) {
    const app = validateCompiledAppDescriptor(descriptor);
    const compiled = compileAppSource(source, app, {host});
    return {
        schemaVersion: 1,
        kind: 'crispbasic-app-plan',
        status: 'source-admitted',
        descriptor: app,
        requirements: compiled.requirements,
        c: compiled.c,
        ...(compiled.hostHeader === undefined ? {} : {hostHeader: compiled.hostHeader}),
        sourceMap: compiled.sourceMap,
        compiler: compiled.metadata,
        diagnostics: compiled.diagnostics,
        readiness: {
            cEmission: true,
            resourcesVerified: false,
            nativePackage: false,
            blockers: [{code: 'app-host-unavailable', stage: 'host',
                message: 'The bbc-aot-v1 profile has no qualified standalone native graphics host yet. ' +
                    'CBAPP-01 through CBAPP-03 must supply host linkage, lifetime and packaging.'}]
        }
    };
}

/** Build callers must stop here until an actual app host/SDK is qualified.
 * In particular, do not substitute the native pipe runner or BBCSDL bundle. */
export function requireCompiledAppHost(plan) {
    if (plan?.kind !== 'crispbasic-app-plan' || plan.schemaVersion !== 1)
        throw new CompiledAppError('invalid-app-plan', 'Expected a compiled application plan', {stage: 'host'});
    throw new CompiledAppError('app-host-unavailable',
        'Standalone native app linking is unavailable for bbc-aot-v1; C emission does not provide an app host or SDK.',
        {stage: 'host'});
}
