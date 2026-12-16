// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import {ackWorkflowBeforeServiceProfiles, hddBeforeAckServiceProfilesControl}
    from './helpers/reviewed-ack-service-workflows.mjs';
import {hddBeforeConcurrencyControl} from './helpers/reviewed-concurrency-projections.mjs';
import {draftGuard, workflowBeforeDraftGuard} from './helpers/reviewed-draft-guard.mjs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const digest = text => createHash('sha256').update(text).digest('hex');
// The reviewed draft-guard hunks (6b54697e45) are inverted at read; the last
// test below binds the current bytes to exactly that inverse.
const currentImage = read('.github/workflows/pascal-ack-image.yml');
const currentCpm = read('.github/workflows/ack-z80-cpm.yml');
const image = workflowBeforeDraftGuard('pascal-ack-image', currentImage);
const cpm = workflowBeforeDraftGuard('ack-z80-cpm', currentCpm);
const controlPath = 'test/i80386-hdd-gui-actual.test.mjs';
const control = read(controlPath);

function jobs(source) {
    const body = source.split('\njobs:\n')[1];
    assert.ok(body, 'workflow has one jobs mapping');
    const matches = [...body.matchAll(/^  ([a-z][a-z0-9-]*):\n/gm)];
    return new Map(matches.map((match, index) => [match[1], body.slice(match.index, matches[index + 1]?.index)]));
}

function assertImageBehavior(source) {
    const blocks = jobs(source);
    assert.deepEqual([...blocks.keys()], ['validate-image', 'build-and-push', 'smoke-test']);
    const validation = blocks.get('validate-image');
    const publication = blocks.get('build-and-push');
    const smoke = blocks.get('smoke-test');
    const guard = /^    if: \$\{\{ (.+) \}\}$/m.exec(publication)?.[1];
    assert.ok(guard, 'publication has an explicit event/ref/repository guard');
    for (const [event_name, ref_type, ref, repository_id, wanted] of [
        ['push', 'branch', 'refs/heads/main', '1291854269', true],
        ['workflow_dispatch', 'branch', 'refs/heads/main', '1291854269', true],
        ['push', 'branch', 'refs/heads/review', '1291854269', false],
        ['workflow_dispatch', 'branch', 'refs/heads/review', '1291854269', false],
        ['pull_request', 'branch', 'refs/pull/10/merge', '1291854269', false],
        ['pull_request_target', 'branch', 'refs/heads/main', '1291854269', false],
        ['push', 'tag', 'refs/tags/v1', '1291854269', false],
        ['push', 'tag', 'refs/tags/bw-gui-hdd-actual-v8-test', '1291854269', false],
        ['push', 'branch', 'refs/heads/main', '0000000000', false],
        ['schedule', 'branch', 'refs/heads/main', '1291854269', false],
    ]) {
        const actual = vm.runInNewContext(guard, {github: {event_name, ref_type, ref, repository_id}});
        assert.equal(actual, wanted, `publication route ${repository_id} ${event_name} ${ref}`);
    }
    assert.match(validation, /permissions:\n      contents: read\n/);
    assert.doesNotMatch(validation, /packages: write|docker\/login-action|docker push|push: true/);
    assert.match(validation, /load: true\n          push: false/);
    assert.match(validation, /docker run --rm -e ACK_REQUIRE_REAL=1/);
    assert.match(validation, /pascal-ack-compiler:validation npm test/);
    assert.ok(validation.indexOf('npm test') < validation.indexOf('id: identity'));
    assert.ok(validation.indexOf('id: identity') < validation.indexOf('docker save'));
    assert.match(validation, /if-no-files-found: error/);
    assert.match(publication, /needs: validate-image/);
    assert.match(publication, /packages: write/);
    assert.doesNotMatch(publication, /docker\/build-push-action|docker build/);
    assert.match(publication, /TESTED_IMAGE_ID: \$\{\{ needs\.validate-image\.outputs\.image_id \}\}/);
    assert.match(publication, /test "\$actual" = "\$TESTED_IMAGE_ID"/);
    assert.ok(publication.indexOf('test "$actual"') < publication.indexOf('docker/login-action'));
    assert.match(publication, /docker tag pascal-ack-compiler:validation "\$\{IMAGE\}:sha-\$\{GITHUB_SHA\}"/);
    assert.match(publication, /docker tag pascal-ack-compiler:validation "\$\{IMAGE\}:latest"/);
    assert.match(smoke, /needs: build-and-push/);
    assert.match(source, /  pull_request:\n    paths:\n      - 'services\/pascal-ack-compiler\/\*\*'/);
    assert.match(source, /tags-ignore: \['bw-gui-hdd-actual-v8-\*'\]/);
}

test('review builds require real ACK compilation and cannot publish; main publishes the same tested image', () => {
    assertImageBehavior(image);
    for (const [before, after] of [
        ["github.ref == 'refs/heads/main'", 'true'],
        ["github.repository_id == '1291854269'", 'true'],
        ["(github.event_name == 'push' || github.event_name == 'workflow_dispatch')", 'true'],
        ['    needs: validate-image', '    needs: missing-validation'],
        ['          push: false', '          push: true'],
        ['-e ACK_REQUIRE_REAL=1', '-e ACK_REQUIRE_REAL=0'],
        ['test "$actual" = "$TESTED_IMAGE_ID"', 'true'],
    ]) {
        const mutated = image.replaceAll(before, after);
        assert.notEqual(mutated, image);
        assert.throws(() => assertImageBehavior(mutated));
    }
});

test('CP/M proof uses the shared pinned build, mandatory real compiler tests and nonzero-exit refusal', () => {
    assert.match(cpm, /build-essential flex bison ninja-build lua5\.3 lua-posix/);
    assert.match(cpm, /ACK_WORK="\$RUNNER_TEMP\/ack-service" bash services\/pascal-ack-compiler\/build-ack\.sh/);
    assert.match(cpm, /ACK_REQUIRE_REAL: '1'\n        run: node --test test\/compile-real\.test\.mjs/);
    assert.match(cpm, /if \(!terminated \|\| exhausted \|\| exitCode !== 0\)/);
    assert.doesNotMatch(cpm, /sed -i|mv cpm\.com/);
});

test('ACK projection admits only the reviewed hunks and preserves unrelated workflow drift', () => {
    for (const [name, source] of [['pascal-ack-image', image], ['ack-z80-cpm', cpm]]) {
        const prior = ackWorkflowBeforeServiceProfiles(name, source);
        assert.notEqual(prior, source);
        const suffix = '# unrelated drift\n';
        assert.equal(ackWorkflowBeforeServiceProfiles(name, source + suffix), prior + suffix);
        for (const [before, after, expectedError = /exact reviewed ACK/] of name === 'pascal-ack-image' ? [
            ['          push: false', '          push: true'],
            ['    needs: validate-image', '    needs: another-job'],
            ['ACK_REQUIRE_REAL=1', 'ACK_REQUIRE_REAL=0'],
            // This guard is also a reviewed draft-guard hunk (6b54697e45), whose
            // inverse is the first projection layer and refuses it there.
            ["github.ref == 'refs/heads/main'", 'true', /reviewed draft-guard hunk/],
        ] : [
            ['  workflow_call:\n', '  workflow_call: {}\n', /exact reviewed workflow_call prefix/],
            ['ninja-build', 'missing-ninja'],
            ["ACK_REQUIRE_REAL: '1'", "ACK_REQUIRE_REAL: '0'"],
            ['exitCode !== 0', 'false'],
        ]) {
            assert.ok(source.includes(before));
            assert.throws(() => ackWorkflowBeforeServiceProfiles(name, source.replaceAll(before, after)), expectedError);
        }
    }
    assert.equal(ackWorkflowBeforeServiceProfiles('unrelated', image), image);
});

test('new ACK control projection retains the prior test bytes and every older historical seal', () => {
    const previous = hddBeforeAckServiceProfilesControl(controlPath, control);
    assert.equal(Buffer.byteLength(previous), 655820);
    assert.equal(digest(previous), 'bb945b97ed4032f3aba29873c2e5ec3fd25a6a13b5b6dd792e63c14bca9bffef');
    const historical = hddBeforeConcurrencyControl(controlPath, control);
    assert.equal(Buffer.byteLength(historical), 646674);
    assert.equal(digest(historical), '45ef06f71b0bec8064d4f2bee31e1a78dcaa50cd9e6a4fd10fa8ad39cdd857ae');
    for (const mutated of [
        control.replace('import {ackWorkflowBeforeServiceProfiles}', 'import {removedAckProjection}'),
        control.replace('ackWorkflowBeforeServiceProfiles(name, basicOracleBeforeCrispBasicNotice', 'anotherProjection(name, basicOracleBeforeCrispBasicNotice'),
    ]) assert.throws(() => hddBeforeConcurrencyControl(controlPath, mutated));
    const suffix = '// unrelated control drift\n';
    assert.equal(hddBeforeAckServiceProfilesControl(controlPath, control + suffix), previous + suffix);
    assert.notEqual(digest(hddBeforeConcurrencyControl(controlPath, control + suffix)), digest(historical));
});

test('current ACK workflows differ from the judged bytes only by the reviewed draft guard', () => {
    for (const [name, current, held] of [['pascal-ack-image', currentImage, image], ['ack-z80-cpm', currentCpm, cpm]]) {
        assert.notEqual(current, held, `${name}: draft guard present`);
        assert.equal(ackWorkflowBeforeServiceProfiles(name, current), ackWorkflowBeforeServiceProfiles(name, held));
        for (const job of jobs(current).values()) assert.ok(job.includes(draftGuard), `${name}: every job skips drafts`);
    }
    const guard = /^    if: \$\{\{ (.+) \}\}$/m.exec(jobs(image).get('build-and-push'))[1];
    assert.equal(/^    if: (.+)$/m.exec(jobs(currentImage).get('build-and-push'))[1],
        `"\${{ (${guard}) && ${draftGuard} }}"`, 'publication guard is only wrapped, never widened');
    assert.throws(() => workflowBeforeDraftGuard('pascal-ack-image',
        currentImage.replace(`(${guard}) && ${draftGuard}`, `(true) && ${draftGuard}`)), /draft-guard hunk/);
});
