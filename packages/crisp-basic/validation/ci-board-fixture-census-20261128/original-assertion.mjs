          import assert from 'node:assert/strict';
          import {readFileSync} from 'node:fs';
          const target = process.env.COMPILER_BOARD_TARGET;
          const report = JSON.parse(readFileSync(`.build/compiler-board-proof/${target}.json`, 'utf8'));
          assert.equal(report.validation.status, 'simulator-pin-trace-passed');
          assert.deepEqual(report.fixtures.map(item => item.fixture),
            ['pins', 'console', 'decimal', 'overflow'].map(name => `examples/compiler/${name}.bas`));
          for (const fixture of report.fixtures) {
            assert.equal(fixture.validation.status, 'simulator-pin-trace-passed', fixture.fixture);
            assert.equal(fixture.coldBoots.length, 2, fixture.fixture);
            assert.equal(fixture.validation.uartComparison, fixture.fixture.endsWith('/overflow.bas')
              ? 'exact-prefix-and-runtime-error' : 'exact-bytes');
          }
