Pascual generated-C application

In the extracted directory, run:
    make CC=clang
    ./app

The Makefile rebuilds program.c with the included runtime on Linux. It needs
Clang, make, libc development headers and libm. The executable has stdio and
filesystem access as the local user. Source translation used Brickwright's
Pascual export.py. The original entry and lexer-read include files are under
source/. manifest.json identifies the build, supplier revisions and file hashes.

Pascual and its runtime are by Jacobo Tarrío, licensed under Apache-2.0
(runtime/LICENSE). The optional crisplib/ directory includes the MIT-licensed
CrispLib CRC-16 provider (crisplib/LICENSE). Brickwright's build recipe and
provider adapter are covered by LICENSE.Brickwright.
