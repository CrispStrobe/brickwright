import assert from 'node:assert/strict';

const fullSha = /^[0-9a-f]{40}$/;
const repository = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

export function readLabwiredBrowserEngine (engineSyncSource) {
    assert.equal(typeof engineSyncSource, 'string', 'Authoritative browser engine synchronizer is required');
    const declaration = (name, pattern) => {
        const matches = [...engineSyncSource.matchAll(new RegExp(`^const ${name} = '([^'\\r\\n]+)';$`, 'gm'))];
        assert.equal(matches.length, 1, `Browser synchronizer must declare ${name} exactly once`);
        assert.match(matches[0][1], pattern, `Browser synchronizer has an invalid ${name}`);
        return matches[0][1];
    };
    return {
        sourceCommit: declaration('PIN', fullSha),
        releaseRepository: declaration('REPO', repository),
        releaseTag: declaration('TAG', /^\S+$/)
    };
}

/** The supplier fixture retains its original engine. The browser proof
 * qualifies the retained guest on the separately pinned executing engine. */
export function admitEsp32S3FirmwareIdentity ({manifest, romSource, fixtureCatalogPin, engineSyncSource}) {
    assert.equal(manifest?.schema, 1, 'ESP32-S3 fixture manifest must have schema 1');
    assert.match(romSource?.repository || '', repository, 'ROM source must name its repository');
    assert.match(romSource?.commit || '', fullSha, 'ROM source must name a complete commit');
    assert.equal(manifest.sourceRepository, romSource.repository,
        'Retained firmware repository differs from the ROM source');
    assert.equal(manifest.sourceCommit, romSource.commit,
        'Retained firmware commit differs from the ROM source');

    assert.match(fixtureCatalogPin || '', fullSha, 'Supplier fixture catalog must name a complete commit');
    const fixtureEngine = manifest.engine;
    assert.equal(fixtureEngine?.sourceCommit, fixtureCatalogPin, 'Fixture engine differs from the supplier catalog');
    assert.match(fixtureEngine.releaseRepository || '', repository, 'Fixture engine must name its release repository');
    assert.match(fixtureEngine.releaseTag || '', /^\S+$/, 'Fixture engine must name its release tag');
    const engine = readLabwiredBrowserEngine(engineSyncSource);
    return {
        retainedSource: {repository: romSource.repository, commit: romSource.commit},
        fixtureEngine: {sourceCommit: fixtureEngine.sourceCommit, releaseRepository: fixtureEngine.releaseRepository,
            releaseTag: fixtureEngine.releaseTag},
        engine
    };
}
