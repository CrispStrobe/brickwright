# Current machine and circuit UI fixture correction

Parent source: `f02e6ba95aeef65b79863603b87386590ef919c7`, tree `f11938a196ffdb44cd97e5ae176b5aa457565c8b` (the actual e40 PR synthetic checkout).

The three changed test files retain every original UI case and all original panel/language/store checks. Application source, workflows, pins, generated assets and runtime behavior are unchanged.

## Observed boundary and correction

- After exact GUI-lock React 16.14.0 and test-renderer 16.14.0 setup, the unchanged tests reproduce 18 cases: 8 pass and 10 fail. Eight failures require the JSON import attribute; one assumes the old direct run configuration spelling; one assumes setState has no commit callback.
- The MachineManager Node fixture adds the JSON import attribute only after JSX transformation and reads the real guest manifest. The native bridge contributes only its three actual AST-selected capability bindings, preserving web/desktop/mobile/rejection/cached-result behavior without importing unrelated webpack project loaders.
- The firmware picker addresses the actual Machine type control by its accessible label, since the UI now has both machine and execution-path selectors.
- The actual bounded GUI onRun handler is executed to check initial configuration/media forwarding, rebuilt configuration/media, edited source, cancellation signal and editor selection.
- The Circuit source check requires the existing single Designer/UI/panels update and waits for its actual React commit callback.

## Qualification

Final focused command: `node --import ./scripts/lib/register-gui-scope.mjs --test test/machine-manager-native-blocks-ui.test.mjs test/machine-manager-ui.test.mjs test/circuit-panels-model.test.mjs`. Result **19/19 pass**, zero failures, skips, cancellations or TODO. Log SHA256 `701a886c53b20f84509a72f6ebc20f0f3625d9416ab33419bbcf4d1b63ca91d3`.

The archive retains the initial missing local test-renderer setup failure, the exact hosted-error reproduction, all intermediate errors (native module boundary, data-URL quoting and ambiguous selector), and final complete logs/metadata/diffs. This is local React-test-renderer and source-method evidence; the fresh hosted full Build still must pass. Independent source review accepted the unchanged application boundary and assertion preservation.

Archive: `ui-fixtures-f02-complete-evidence.tar.xz`; 18816 bytes; SHA256 `21499f6ae8bc803e179480efee4b98608a21739459392a5df56b5efc9f61cd89`. Its manifest records every member and its SHA256; all archived member bytes were re-read and checked against originals. The temporary isolated dependency closure is described by committed lock URL/SRI and archive SHA256 in `dependency-closure.json`; no repository dependency declaration or root closure was changed.
