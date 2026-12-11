# Offline CrispBASIC interpreter

A normal web build can stage the in-app profile without installing Emscripten.
Only the generated interpreter, its JS wrapper and build record live here.
`scripts/package-crispbasic.mjs` takes the JavaScript sessions, sound scheduler,
Web Audio player, compiler and licences directly from the supplier tree.
It verifies the source hashes, WASM imports, output hashes and licence hashes
for both build paths before replacing the staged runtime.

These are modified BBCSDL sources in the CrispBASIC host. Richard T. Russell
is the author of BBCSDL. See the [licences](../../THIRD-PARTY-NOTICES.md#crispbasic-restricted-wasm-runtime--bsd-3-clause--zlib)
and the [pinned BBCSDL source](../../packages/crisp-basic/upstream.lock.json).
The host and toolchain inputs are recorded in [build.json](build.json).
The compiler executable name is normalized to `emcc` for portability.

## Verify or refresh

From the repository root, install the version of Emscripten in
`packages/crisp-basic/wasm/toolchain.lock.json` and run the following.

```sh
npm run build:crispbasic
cmp packages/crisp-basic/.build/wasm/crispbasic.wasm services/crispbasic-browser/crispbasic.wasm
cmp packages/crisp-basic/.build/wasm/crispbasic.mjs services/crispbasic-browser/crispbasic.mjs
node --test test/crispbasic-assets.test.mjs
```

A local `.build/wasm` directory takes precedence. A partial or stale local
build fails verification. To refresh after a reviewed supplier change, rebuild
and verify the new bytes first, then run the commands below and inspect the
diff. A JavaScript-only update normally leaves all three files unchanged.

```sh
cp packages/crisp-basic/.build/wasm/crispbasic.{mjs,wasm} services/crispbasic-browser/
node -e 'const b = require("./packages/crisp-basic/.build/wasm/build.json"); b.compilerCommand.executable = "emcc"; console.log(JSON.stringify(b, null, 2))' > services/crispbasic-browser/build.json
node --test test/crispbasic-assets.test.mjs
node scripts/verify-crispbasic-browser.mjs
```
