# Repair Electron profile rendering during native app qualification

- Owner: Codex native application continuation, PR #2759.
- Branch: `feat/native-app-contracts`; isolated checkout.
- Base: integration `bf6d181f7f2af8e7af230a7038f8676ea2e0a24b`.
- Status: CLAIMED.
- Scope: repair the missing `crispBasicWasmBuildAvailable` import used by the Electron render path in owned `overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx` and its tracked mirror. Add a focused actual-render regression and exercise the existing compiled/offline Electron browser qualification. This is the concrete product fault identified while pursuing the merged native-app qualification repair claim; keep other importer behavior and concurrent lanes unchanged.
- Qualification: selection must render the Electron controls, retain the authored document and pass the existing runtime checks. The regression must fail when the import is removed. Do not mask the error by changing selectors or weakening the browser assertions.
