Pascual desktop C project

On Linux with Clang, make, libc development headers and libm, extract this
entire ZIP, run make CC=clang and then ./app. The executable runs under the
current user's filesystem and standard I/O permissions.

source/main.pas holds the edited single-file program and program.c holds its
translation by the browser-hosted Pascual compiler. Edit the source in the
offline editor and export again to retranslate it. Nested procedure definitions
from this Pascal compiler require a C extension that Clang does not support.

manifest.json identifies the supplier revisions, translator module and
exported inputs. runtime/LICENSE covers Pascual, crisplib/LICENSE covers the
CrispCRC16 implementation and LICENSE.Brickwright covers the build recipe
and provider adapter.
