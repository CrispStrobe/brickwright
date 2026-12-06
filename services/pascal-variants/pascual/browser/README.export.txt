Pascual application for Chromium

Extract the ZIP and open app.html in Chromium. The page starts the compiled
application in a fresh worker. Run again resets its memory and files. Stop
terminates it. Output and diagnostics appear on the page. The embedded worker
and Wasm load offline, including from a file URL. Input is EOF. Files created
by the program live in the worker's in-memory filesystem.

app.wasm is the same application module embedded in app.html. Its imports use
the matching Emscripten JavaScript runtime in the page. manifest.json records
the imports, compiler versions, source revision, module hash and file inventory.

To rebuild from the generated program.c and runtime, activate Emscripten SDK
4.0.23 and run "python3 browser/build.py" with Node on PATH. The script also
accepts --emcc. Original Pascal source and includes are under source/.

Pascual and its runtime are by Jacobo Tarrío, licensed under Apache-2.0
(runtime/LICENSE). runtime/number.c uses fixed-width decimal accumulators for
wasm32. Emscripten and C runtime notices are in notices/. An optional crisplib/
directory contains the MIT-licensed checksum. Brickwright's exporter and
application host are covered by LICENSE.Brickwright.
