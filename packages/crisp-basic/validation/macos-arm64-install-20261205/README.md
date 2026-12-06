# Relocated macOS ARM64 development installation

On macOS 26.2 arm64, the private CrispBASIC development package from
[`b5aa2c7`](https://github.com/CrispStrobe/crispbasic/commit/b5aa2c704fa4ac8331d2cde2a921c9b978f3fb00)
installed offline from its npm tarball. The installation included the CLI
and an explicitly supplied static SDL runtime pack. It used Node 26.4.0,
npm 11.17.0, and Apple clang 17.0.0 (clang-1700.6.3.2). The native executable,
app launcher and SDL runtime each declared macOS 26.0 in their Mach-O
load commands. Execution was checked on macOS 26.2.

The installed CLI compiled a native BASIC program and bundled a graphics
program from a separate working directory after relocation. The extracted
app passed deep signature verification. Both outputs ran with only macOS
system directories on their executable search path. The native output was
`INSTALL_OK\r\n`. The app emitted VDU bytes
`16 08 12 00 01 19 45 64 00 64 00` in hex, followed by `PIXEL=1\r\n`.
The app was ad-hoc signed. This run used the software renderer and dummy SDL
video and audio drivers.

| Input or output | SHA-256 |
| --- | --- |
| npm tarball | `187cb79a232859211addd846ffa7ce4758f1e94f1be576798f88c735c3e2e8f7` |
| SDL runtime receipt | `3b1bce1f783ce2308218b5a722dccd9ba9490503efd184b2cd5dc89a9b4d864e` |
| Native executable | `0af0e0ba27e7113b44aa73afc55f0539d1103ddc57f475f261d0025f6642f95f` |
| SDL sample app ZIP | `02ecbea68c489dc89d3c8ffb8d4710ac7943749351bbb8829338d54b1d1c86de` |

## Reproduce

Use the tested source revision and set `RUNTIME_PACK` to an absolute path
to a verified `macos-arm64` SDL runtime pack. Set `CC` to the intended C
compiler executable or configured compiler-cache wrapper. These commands
use the host's Node installation and an empty npm installation directory.

```sh
proof=$(mktemp -d)
npm pack --offline --pack-destination "$proof"
mkdir "$proof/Initial Stage" "$proof/Offline Caller"
npm install --prefix "$proof/Initial Stage" --offline --omit=dev \
  --ignore-scripts --no-audit --no-fund --no-package-lock \
  "$proof/crispstrobe-crispbasic-0.1.0-dev.8.tgz"
/usr/bin/ditto "$RUNTIME_PACK" "$proof/Initial Stage/SDL Runtime"
mv "$proof/Initial Stage" "$proof/Relocated Install ä"
install="$proof/Relocated Install ä"
cd "$proof/Offline Caller"
printf '%s\n' 'IF 6*7<>42 THEN QUIT 13' 'PRINT "INSTALL_OK"' 'END' > 'Native Probe.bas'
"$install/node_modules/.bin/crispbasic" compile 'Native Probe.bas' \
  --cc "${CC:-/usr/bin/cc}" -o 'Native Probe'
env PATH=/usr/bin:/bin './Native Probe'
printf '%s\n' 'MODE 8' 'GCOL 0,1' 'PLOT 69,100,100' \
  'PRINT "PIXEL=";POINT(100,100)' 'END' > 'SDL Sample.bas'
"$install/node_modules/.bin/crispbasic" bundle 'SDL Sample.bas' \
  --target macos-arm64 --runtime-pack "$install/SDL Runtime" -o 'SDL Sample.app.zip'
/usr/bin/ditto -x -k 'SDL Sample.app.zip' "$proof/Installed Sample ä"
app="$proof/Installed Sample ä/CrispBASIC.app"
/usr/bin/codesign --verify --strict --deep "$app"
cd "$proof"
env PATH=/usr/bin:/bin SDL_VIDEODRIVER=dummy SDL_RENDER_DRIVER=software \
  SDL_AUDIODRIVER=dummy SDL_MAC_BACKGROUND_APP=1 CRISP_BASIC_VDU_STDOUT=1 \
  "$app/Contents/MacOS/launcher"
```
