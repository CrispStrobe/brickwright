# Pascal-P5 reference compiler and interpreter

This is the BW-ENG-01 handoff for a classical Pascal Stage profile. The adapter compiles editor text using Pascal-P5 1.4 and runs the resulting P-code on its matching P-machine. Both tools rebuild as EM44 executables. A native ACK interpreter and the full interpreter from the ACK Wasm release run the same images. The Stage package and shared Code session are described below.

## Run P5 from the editor

1. Open **Code**, select **Pascal**, leave the machine on **None / In-app**, and choose **Pascal-P5 1.4** as the dialect.
2. Run the starter program. Change `6 * 7` to `6 * 8` and press the green flag. The two expected Controller results are `42` and `48`.
3. Under **Examples**, choose **CRC-16 checksum (CrispLib · P5)**. Run it, change `'123456789'` to `'123456788'`, and run again. The expected results are `10673` and `14736`.
4. Use **File → Save to your computer**. In another editor, **File → Load from your computer** restores the edited source, P5 Stage profile, standalone provider and the other Pascal drafts. Each installation needs the P5 toolchain available locally. An online run can warm the web app's service-worker cache before disconnecting.

The editor accepts ASCII program text for compilation and retains the original text in the project. The Stage profile passes EOF on standard input. Controller displays a completed program's output or the diagnostic for `main.pas`. **Stop** and switching away from P5 cancel the active run.

The [assembled Chromium test](../../../scripts/verify-code-pascal-p5.mjs) uses the File menu and separate browser storage contexts. It also checks source diagnostics, the 65,536-character output limit, termination of the interpreter worker on Stop and dialect change, and recovery. For a locally served production build run the following from the repository root.

```sh
node --import ./scripts/lib/register-gui-scope.mjs scripts/verify-code-pascal-p5.mjs http://127.0.0.1:8617/
```

### Assembled editor results, 5 December 2026

The production webpack build of [`6891ea35`](https://github.com/CrispStrobe/brickwright/commit/6891ea3593e6c949bc9233bfa4b12c38d7130508) passed the emitted-package byte check and the full editor test above on Linux x86-64 with Node 24.22.3, Playwright 1.62.1 and Chromium 158.0.8127.0.

| Action in the rendered editor | Observed Controller or browser result |
| --- | --- |
| Warm P5, disconnect Chromium, run the starter and edit it | Run printed `42`. The green flag printed `48` after the edit. |
| Compile an undeclared identifier and then an excessive writer | Controller reported `main.pas:3: 104  Identifier not declared` and the 65,536-character output limit. Corrected source printed `48` after each failure. |
| Stop an infinite loop, then switch dialect during a second loop | Chromium observed the interpreter worker close in both cases. The original ACK draft and the independent P5 loop draft survived the switch. |
| Run and edit the CrispLib CRC-16 example offline | The original input printed `10673`. Changing its last digit to `8` printed `14736`. |
| Save through File and reopen in a fresh browser context | The archived and reopened source, P5 Stage profile and standalone provider matched. The reopened program printed `14736`. After disconnecting that context, both inputs again printed `10673` and `14736`. |

The test observed zero compiler-service POSTs. The P5 Code, session, source-document and project-bundle tests also passed all 42 checks. The [toolchain replay](https://github.com/CrispStrobe/brickwright/blob/1bebfd37f5642aab47276eaf3c634b9ad7c17b5a/services/pascal-variants/p5/README.md#local-replay-of-the-staged-package-5-december-2026) records the separate native and Wasm archive comparison.

## Rebuild on Linux x86-64

Start in the Brickwright checkout with Git, GitHub CLI and Python 3. The native SDK is available in the [ACK supplier run](https://github.com/CrispStrobe/ack/actions/runs/47364995067/artifacts/15860094022). Its Actions artifact has finite retention. The [Pascal-P5 replay workflow](../../../.github/workflows/pascal-p5.yml) also rebuilds the needed EM44 tools from the exact ACK commit and runs the supplier's packaging script.

```sh
p5="$PWD/services/pascal-variants/p5"
work="$(mktemp -d)"
ackrev=734ac2999c30323dda7d699130ee4fa4abbd3ff5
git clone https://github.com/samiam95124/Pascal-P5.git "$work/source"
git -C "$work/source" checkout --detach f730c1c03de861dfcf1a88c7b320268c3a456bcc
gh run download 47364995067 -R CrispStrobe/ack --name "ack-linux-$ackrev" --dir "$work/sdk"
(cd "$work/sdk" && echo "1f3e0901753d0369ea7d49a612a2481bbcf364022eb8ea7c944433eebb9cac1a  ack-$ackrev-linux-x86_64.tar.gz" | sha256sum --check)
tar xzf "$work/sdk/ack-$ackrev-linux-x86_64.tar.gz" -C "$work"
python3 "$p5/build.py" --source "$work/source" --ackdir "$work/ack" --out "$work/images"
python3 "$p5/verify-native.py" --ackdir "$work/ack" --images "$work/images" > "$work/native.json"
cmp "$work/native.json" "$p5/native-reference.json"
```

The build verifies all three upstream sources and selects their 32-bit configuration in Python. ACK's Pascal frontend needs `{$i255}` to represent P5's 256-element sets. The host adaptation changes the three interpreter abort paths to `halt(1)`. Upstream jumps to its ordinary termination message and returns zero after these errors. Checking the actual exit status preserves legitimate guest output that looks like a diagnostic. Python and the pinned native ACK SDK suffice for the complete build.

| Product | Bytes | SHA-256 |
| --- | ---: | --- |
| P5 compiler, `pcom.em` | 76,209 | `c3f25d4de80cfcc0f5b0923ca8ef0d2c5ce3dd7ff1b36b23e82a495bd12a2d46` |
| P5 assembler/interpreter, `pint.em` | 99,724 | `986e238924f27beb525e139e55c51f565a1262b9a7cf8f82b501d942b4c78370` |
| Build receipt | 877 | `c7ec4a84778720fa2ce0b60d6a3ca2be39d3fabb578b0db9dfb301d9a203c910` |
| `pascal-p5-em44.zip` with images, receipt and both notices | 57,693 | `ae1ace5b6e7244d1be4661a0f503f0d721bf2fc4337e870bc52abc63e45654d9` |

Independent checkouts and freshly extracted SDKs reproduced the ZIP and the [native execution record](native-reference.json) byte-for-byte. The P-machine has a 16,777,216-byte program and data store and a 2,097,153-byte definedness array. Its guest integers and pointers are 32 bits. On Linux x86-64 the native `em_int` executable was 566,112 bytes. On the product fixture the host reported process peak resident sets of 9,216 KiB for compilation and 38,308 KiB for execution. These measurements include host overhead. The browser fixture caches eight ACK files totalling 533,075 bytes including its manifest, support modules and 179,107-byte full-interpreter Wasm module, plus the P5 images, their receipt and the adapter.

The archive locks the native ACK invocation without an optimization switch. An additional Linux/Node build experiment fed the configured Pascal files to the published ACK compiler with `optimize: 0`. It emitted 69,813- and 98,408-byte EM images. Explicit native `-O0` reproduced both images, and the pair reproduced the complete native fixture record. A future portable bootstrap can use that pairing with its own package identity.

### Firefox startup experiment, 5 December 2026

[Brickwright #2363](https://github.com/CrispStrobe/brickwright/pull/2363) adds an optional `--paged-definedness` build of P5 1.4. The interpreter first zeroes 1,024 bytes and then copies that packed Pascal array into the remaining 2,048 pages. Each page tracks 8,192 successive P-machine byte addresses. The final page includes the original inclusive bitmap limit and 1,023 bytes of padding. The P-machine still exposes 16,777,216 program and data bytes. The compiler image, ACK release and normal 30-second phase limit retain their existing identities.

| Check | Observed on Linux x86-64 |
| --- | --- |
| Candidate interpreter | `pint.em` is 99,850 bytes, SHA-256 `319a2c0e0517f937f6457f1d853cecc5c4ee4d559717685c1ae1a59050944fc9`. |
| Independent bootstrap | The native and published Wasm ACK compilers reproduced the entire 57,765-byte candidate ZIP, SHA-256 `8f74ed65f6b478a2aa606b304a961ecf1d0b895ec45be65ddcef4a74370fec42`. The compiler image retained its shipping hash. |
| Current-source Firefox smoke | Headless Firefox 153 compiled `6 * 7` followed by the `6 * 8` edit against the published `734ac299` ACK host on a live loopback origin. It printed `42` and `48`. The respective execute-start to execute-end intervals were 1.518 and 1.883 seconds. Each invocation used a fresh EM worker and a 30-second phase limit. |
| Native instruction control | The candidate executed the arithmetic deck and printed `42` with `em_int -n400000`. The flat initializer was still running after 25,000,000 instructions in the [previous measurement](#independent-ack-host-qualification-5-december-2026). |

The smoke used the candidate interpreter and a local worker receipt for those image bytes. The repeatable qualification profile marks its receipt with `pintInitialization: paged-definedness-v1`. The replay harness pins that receipt independently; its SHA-256 is `318c16dae34194688fb49d61f8dbe5bbf20f3b5168657bb7cff955caa5e46654`. Production staging continues to require the original package.

To repeat with the inputs from **Rebuild on Linux x86-64**, run:

```sh
python3 "$p5/build.py" --source "$work/source" --ackdir "$work/ack" --paged-definedness --out "$work/paged"
python3 "$p5/verify-definedness.py" --source "$work/source" --ackdir "$work/ack" --baseline "$work/images" --candidate "$work/paged"
python3 "$p5/verify-native.py" --ackdir "$work/ack" --images "$work/paged" > "$work/paged-native.json"
cmp "$work/paged-native.json" "$p5/native-reference.json"
P5_BROWSER=firefox P5_PAGED_DEFINEDNESS=1 node "$p5/verify-browser.mjs" "$work/paged" "$work/ack-wasm" "$work/paged-native.json" "$work/crc-cases.json"
P5_BROWSER=chromium P5_PAGED_DEFINEDNESS=1 node "$p5/verify-browser.mjs" "$work/paged" "$work/ack-wasm" "$work/paged-native.json" "$work/crc-cases.json"
```

The native regression poisons the complete bitmap and checks all 2,097,153 logical bytes after the actual startup loop. A separate authored Pascal program writes four heap characters and reads initialized and untouched bytes across three flag pages. The browser harness closes its asset server before running the fixtures and the supplied CRC cases. The exhaustive poisoned-bitmap and cross-page tests passed on native EM44. The candidate matched the standard native transcript, both checksum edits, all seven CRC vectors and the three corresponding P-code identities. In Firefox 153 with the HTTP asset origin closed, 23 fresh workers passed the core checks, including source diagnostics, range errors, Stop and edited-source recovery. The CRC edits then produced `10673` and `14736`, with both 5,290-byte P-code images matching native. The combined seven-vector program reached the interpreter and exceeded its existing 180-second corpus deadline on this host. The released ACK buffers stdout until exit, so the failed run supplies no partial vector rows. Native EM44 and disconnected Chromium 151.0.7922.34 both completed the combined seven-vector program. Chromium used 29 fresh ACK workers across its complete replay, with `context.setOffline(true)` and the HTTP asset server closed. Its 28,392-byte P-code matched native, SHA-256 `b3e6bf1686c8676849febc5f887bdc27d34e9b0b9cddd598e0fa454a28e628a1`. The all-byte input returned 16,317 through both Pascal routines. Keep the strict Firefox corpus replay as an open qualification.

#### Rendered Firefox Code tab with the candidate ACK host

Firefox 153.0 passed the full Code-tab and File-menu replay on Linux x86-64 with Playwright 1.62.1. The verifier closed the HTTP listener and checked that the origin refused a new connection before the disconnected runs. It opened a second clean storage context for the project reload. Across both contexts it observed zero compiler-service POSTs.

| Action | Observed result |
| --- | --- |
| Run arithmetic, edit, and start via green flag | `42`, then `48` from the new text |
| Compile an undeclared name, then exhaust the output limit | `main.pas:3: 104  Identifier not declared` and the 65,536-character limit. Corrected programs printed `48` after both errors. |
| Write 30 numbered lines followed by `ready`, then loop | Controller showed all 30 lines and `ready` before Stop. The worker closed and edited arithmetic ran again. A second worker also closed on dialect switch. |
| Run and edit the gallery's CRC, save and reopen its SB3 | `10673` became `14736`. The independent ACK draft, authored P5 source, Stage profile and standalone provider survived. The fresh context printed `14736` and reproduced both checksums after disconnection. |

The qualification checkout paired the 57,765-byte candidate P5 archive with the **complete local [ACK #177 SDK](https://github.com/CrispStrobe/ack/pull/177)** at `eda50e2a5193153ba7ba59f1ef3ab9798e5ee55c`. Its 13,658,428-byte ZIP had SHA-256 `eeefcf0bd60bedbff2bd66fe860c6aafd55c24c59dd2d0e8f405686580b29e3b`; its clean manifest digest was `02e670679daed770a9eff40efb1547c49a9c5332a311413a128e7d3ea3133500`. The worker used the candidate receipt above and this SDK's independent live-stdout lock.

A fresh build used [the versioned P5 webpack configuration](https://github.com/CrispStrobe/brickwright/blob/53b0016245d29b9363f793df187dbb6961888eb3/overlay/scratch-gui/webpack.config.js) with its production `./src/playground/index.jsx` entry and minification disabled. Webpack compiled the package ID `2c75933ebb9bbb6f6ff0d96c2559c94645f4a45107ef0d6411fc6d6da2c430e3` into `chunks/pseudocode-importer.js`. The emitted directory passed the full inventory and hash check. For replay in a qualification checkout, use the candidate image, receipt, ZIP and ACK hashes above as the staging pins, run `stage.py --p5-zip … --ack-zip …` before webpack, and verify the emitted `build/static/pascal-p5` with `stage.py --check --emitted`.

On this Linux runner, plain headless Firefox displayed Scratch's WebGL support screen with both the shipping and candidate builds. A headed Firefox process on Xvfb with Mesa llvmpipe created a WebGL 1.0 context. The test used the `--build` rendered verifier with `BW_BROWSER_ENGINE=firefox` and `P5_EXPECT_LIVE_STDOUT=burst`. All program execution deadlines and assertions were the same as the existing Code-tab test.

## Run in disconnected Chromium

Use Node and the checkout's Playwright dependency, or the small standalone Playwright install in the workflow. Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to use an installed Chromium. Obtain the [matching ACK browser release](https://github.com/CrispStrobe/ack/releases/tag/brickwright-wasm-734ac2999c30323dda7d699130ee4fa4abbd3ff5).

```sh
gh release download "brickwright-wasm-$ackrev" -R CrispStrobe/ack --pattern ack-wasm.zip --dir "$work"
(cd "$work" && echo 'b51baf6255c9ad109d5eb6b17d78609347e2296557c4e1c127880a7b95794ca8  ack-wasm.zip' | sha256sum --check)
unzip -q "$work/ack-wasm.zip" -d "$work/ack-wasm"
node "$p5/verify-browser.mjs" "$work/images" "$work/ack-wasm" "$work/native.json"
```

The [recorded Chromium 151.0.7922.34 run](chromium-reference.txt) used Playwright 1.62.1. Its 19 core workers and six CRC workers passed in a single run. The verifier caches its listed local assets, takes Chromium offline and closes the HTTP server before compilation. The adapter verifies the pinned P5 receipt, the two images and the ACK manifest. Each compile and execution uses a new worker and filesystem. Pass an `AbortSignal` to interrupt either phase. The default deadline is 30 seconds per phase. The qualification harness supplies a 180-second deadline per phase for the longer supplier corpus, including the generated all-byte program. ACK validates the requested budget and still accepts cancellation throughout. Success returns P-code and the guest output as bytes and as a one-byte-per-character string. Failures carry the compiler listing or runtime diagnostic, logical filename `main.pas` and the line when supplied. This version accepts ASCII text source and stdin and reports the first unsupported character and line. Its private compilation copy normalizes CR and CRLF and supplies a missing final newline to the P5 scanner. Byte output preserves all values through 255.

| Program or control | Observed result |
| --- | --- |
| Change `6 * 7` to `6 * 8` | `42`, then `48`. Each P-code file is 377 bytes. Their SHA-256 digests begin `abe231b26411` and `7bdcbd7e2e1f`. |
| Nested scope, array and `var` parameter | A nested procedure captures its enclosing factor. Native stdin `7` gives `42 56`. Browser stdin `3` gives `18 24`. |
| Undeclared identifier | Line 3, code 104, `Identifier not declared`. The adapter discards the compiler's partial instruction file. |
| Array bounds | Index 3 exits with status 1 at line 6. A fresh run with index 2 prints `8`. |
| Stop and rerun | Cancelling an infinite loop aborts its worker. A fresh run of the edited program prints `48`. |

## Standalone CrispLib CRC-16

The supplier composes the unchanged Pascal type and routines with a fixed-bound caller. P5 rejects the existing ACK example's conformant-array parameter at composed line 50. The P5 example prints `10673` for `123456789` and `14736` after its last digit changes to `8`. Both compiled P-code files are 5,290 bytes. Disconnected Chromium reproduced both native outputs and P-code hashes. Native and disconnected Chromium also checked all seven canonical vectors through the byte and bounded-block routines. The vector program produced the same 28,392-byte P-code on both hosts (SHA-256 `b3e6bf1686c8676849febc5f887bdc27d34e9b0b9cddd598e0fa454a28e628a1`). Its all-byte case feeds 0 through 255 and returned 16,317 (0x3FBD) on both paths, with zero errors. [CrispLib implementation, measurements and full hashes](https://github.com/CrispStrobe/CrispLib/blob/f30fe40cd8fca6df50cfcb9686a9cd73defdafab/reports/2026-12-05/pascal-p5-crc.md)

```sh
git clone https://github.com/CrispStrobe/CrispLib.git "$work/crisplib"
git -C "$work/crisplib" checkout --detach f30fe40cd8fca6df50cfcb9686a9cd73defdafab
python3 "$work/crisplib/tests/pascal/test-p5-crc.py" --p5-tools "$p5" --ackdir "$work/ack" --images "$work/images" --browser-cases "$work/crc-cases.json" > "$work/crc-native.json"
cmp "$work/crc-native.json" "$work/crisplib/reports/2026-12-05/pascal-p5-crc.json"
node "$p5/verify-browser.mjs" "$work/images" "$work/ack-wasm" "$work/native.json" "$work/crc-cases.json"
```

## Inputs and distribution

| Input | Role and notices |
| --- | --- |
| P5 `source/pcom.pas`, `source/pint.pas`, `source/mpb32.inc` | These are the compiler, interpreter and machine parameters built into the EM images. Upstream describes the original ETH Pascal-P code as public domain and applies Scott A. Franco's BSD terms to P5 additions. The ZIP includes the [upstream licensing section](notices/Pascal-P5.txt) referenced by the [upstream LICENSE](https://github.com/samiam95124/Pascal-P5/blob/f730c1c03de861dfcf1a88c7b320268c3a456bcc/LICENSE). |
| ACK native SDK | Its compiler links Pascal startup and required EM44 library members into the two tools. The ZIP includes [ACK's redistribution notice](notices/ACK-Copyright.txt). The [EM44 descriptor](https://github.com/CrispStrobe/ack/blob/734ac2999c30323dda7d699130ee4fa4abbd3ff5/plat/em44/descr) defines the link. |
| ACK browser host | The pinned ACK Wasm release separately supplies the full EM interpreter and its notices. Preserve those when staging the host. P5 compiles Pascal programs to P-code. |
| Fixtures, validation suites and supplier sources | The local fixtures were written for this replay. P5's manual describes separate rights for historical validation suites. The ZIP includes only the two tools, receipt and notices. The separately composed CRC caller and routines carry CrispLib's MIT notice. |

## Stage package and Code session

`npm run integrate` stages the classically compiled P5 tools in `packages/scratch-gui/static/pascal-p5/`.
On a cold cache it obtains three hash-checked Pascal-P5 sources and the ACK archives required by two pins.
The compiler at `734ac299` reproduces the original P5 images and build receipt. The browser interpreter has
its own [host lock](ack-host.lock.json) containing the ACK source revision, ZIP and manifest SHA-256 digests,
and whether the released host must deliver guest output during execution. The packager downloads a shared
archive once when both roles use the same bytes.
Python 3 and the running Node executable build the two EM images for any host supported by the released Wasm compiler.
The build uses the published ACK compiler stages with the same default optimizer selection as the native command.
A private build-only copy of the Wasm driver adapter omits its explicit `-O0` switch.
Both tool images, the receipt and the 57,693-byte archive must match the native reference digests before staging.
The Wasm compiler stays in the build cache. The emitted application ships the two P5 tools, receipt, browser adapter,
seven ACK runtime files, the exact ACK manifest and the notices from both archives.

Integration first verifies any complete staged tree. Supplying both local archives seeds `.build/pascal-p5/` with verified copies, so the next `npm run integrate` also works offline after a fresh vendor checkout.
The check compares every staged image, module, host lock, notice and manifest with the locked inputs.
The staged `package-id.txt` identifies the whole browser payload. The ID is SHA-256
over the 32-byte digest of the P5 ZIP and the 32-byte digests of `worker.mjs`
and `ack-host.lock.json`, in that order. The lock covers the complete ACK archive.
Webpack puts the package under `static/pascal-p5/<package-id>/` and embeds that
directory in the Code tab. The emitted-directory check validates the name,
complete inventory and file hashes. Workers, modules and Wasm use their normal
relative paths within the same directory.

A fresh source rebuild can use `--bootstrap-zip` for an offline copy of the original compiler and
`--ack-zip` for the separately pinned interpreter. A prebuilt P5 ZIP needs only the interpreter archive.
To qualify a new release, update the host lock in a review branch using the downloaded release asset and its
manifest. Set `liveStdout` to `true` for a host expected to deliver pending lines before Stop. The reference
workflow then tests the complete package directly in disconnected Chromium. The assembled Code-tab job
requires the 30 numbered lines and final `ready` from the running program before Stop. Run both checks on
the release ZIP. The bootstrap revision and P5 image digests stay associated with the compiler that built them.

```sh
python3 services/pascal-variants/p5/stage.py --ack-zip "$work/ack-wasm.zip" --p5-zip "$work/images/pascal-p5-em44.zip"
python3 services/pascal-variants/p5/stage.py --check
python3 services/pascal-variants/p5/stage.py --check --emitted --destination packages/scratch-gui/build/static/pascal-p5
```

`createP5CodeSession({code, onOutput})` returns the shared Code session immediately.
One owned session spans asset loading, compilation and execution. Stop, replacement and timeout abort the current operation.
Each successful program uses two disposable ACK workers. Code provides EOF on stdin. The packaged ACK host determines whether Controller receives output during execution or at program exit.
The host qualification below records the behavior of each tested package. Code caps guest output at 65,536 one-byte characters,
and the interpreter terminates an excessive writer inside its worker. The Stage session has a 60-second overall budget,
with the supplier's 30-second limit per compiler or interpreter phase. Compilation errors and runtime faults report
the logical `main.pas` line when P5 supplies it. The browser replay checks the staged assets, including checksum edits.
The editor integration adds separate checks for the toolbar, green flag, Stop and saved projects.

### Local replay of the staged package, 5 December 2026

On Linux x86-64 at Brickwright `c5ab3e276673a3dd2cf96f874de5ff9983777778`, Python 3.12.16 built the P5 tools twice from the pinned sources, once with the native ACK SDK and once with the released ACK Wasm compiler under Node 24.22.3. Both builds reproduced the image and receipt hashes above. `cmp` found the two 57,693-byte archives identical (SHA-256 `ae1ace5b6e7244d1be4661a0f503f0d721bf2fc4337e870bc52abc63e45654d9`). The staging test restored a fresh destination from the cached archives with network calls disabled and verified an intact destination with the cache removed.

The native fixture and CrispLib reports matched their checked-in references byte for byte. After the fixture server closed, Chromium 158.0.8127.0 used the staged package in 25 fresh ACK workers. The arithmetic edit produced `42` then `48`. The checksum edit produced `10673` then `14736`, and all seven CRC vectors matched the native output and P-code hash. The same run covered compile and runtime diagnostics, Stop and a fresh run after cancellation. [Native fixture report](native-reference.json) · [CrispLib vector report](https://github.com/CrispStrobe/CrispLib/blob/f30fe40cd8fca6df50cfcb9686a9cd73defdafab/reports/2026-12-05/pascal-p5-crc.json)

### Independent ACK host qualification, 5 December 2026

The cold Wasm bootstrap used ACK `734ac299` and matched the native P5 ZIP
(57,693 bytes, SHA-256 `ae1ace5b6e7244d1be4661a0f503f0d721bf2fc4337e870bc52abc63e45654d9`).
Three different host locks were exercised in isolated staging directories.

| Browser host | Archive identity | Observed behavior |
| --- | --- | --- |
| Published `734ac299` | `b51baf6255c9ad109d5eb6b17d78609347e2296557c4e1c127880a7b95794ca8` | Edited Pascal and all seven CRC vectors passed in disconnected Chromium. The assembled editor completed the fresh project reopen. The supplier's live-output probe timed out. |
| Published `d4a11b48` | `9276d9c70e0ec2837c4643e7d5b1e49d8f42886afd7e7a85069e186a0d1531fe` | Rebuilding with the original compiler reproduced the same P5 ZIP. The current-source arithmetic and CRC paths, native P-code comparisons, full vector suite and assembled offline reopen passed. The supplier's live-output probe timed out. |
| Local build of [ACK #177](https://github.com/CrispStrobe/ack/pull/177) at `eda50e2a5193153ba7ba59f1ef3ab9798e5ee55c` | `eeefcf0bd60bedbff2bd66fe860c6aafd55c24c59dd2d0e8f405686580b29e3b` | The complete 13,658,428-byte ZIP staged with its own clean source manifest (`02e670679daed770a9eff40efb1547c49a9c5332a311413a128e7d3ea3133500`). In the disconnected assembled editor, Controller displayed all 30 numbered lines followed by `ready` before Stop. Stop and the dialect switch each ended their worker. |

For the local ACK build the assembled test used the compiled #2342 editor bundle and the complete verified
P5 static directory from the independent-lock build. Chromium 158 read the expected lock bytes online
and offline. Edited arithmetic returned 42 and 48, an undeclared name identified line 3, an excessive writer
reached the output limit, and a fresh File-menu reopen retained the separate ACK draft and returned 14736.
The matched original CRC was 10673. The test observed zero compiler-service POSTs. Repeat the same journey
with `P5_EXPECT_LIVE_STDOUT=burst` against the archive obtained from the eventual GitHub release.
#2349's checked-in runtime lock still selects the published `734ac299` package.

P5 initializes a 2,097,153-byte definedness array inside the EM interpreter before it starts the guest.
In one Chromium probe with the local ACK build, `ready` arrived 17.18 seconds after starting compilation and
16.30 seconds after the execution phase started. The reference Stop-on-output test uses the normal Stage
execution deadline of 30 seconds. Its previous 10-second cutoff could expire during initialization.

On Linux Firefox 153, one run of the published package took 26.24 seconds from the interpreter banner
to the first assembler banner and printed 42 at 27.43 seconds. Another headless run reached 42 after
about 51 seconds with a diagnostic deadline. The normal 30-second deadline expired in a separate
stock-budget run. Native instruction-budget probes with the same guest deck stopped at EM PC 29476
after both 100,000 and 25,000,000 instructions, before assembly began. A 35,000,000-instruction budget
was sufficient to finish. Recheck 42 and its edit to 48 on a stock desktop Firefox with the normal
budget before advertising this route there. [P5 initialization loop](https://github.com/samiam95124/Pascal-P5/blob/f730c1c03de861dfcf1a88c7b320268c3a456bcc/source/pint.pas#L2583)

### Controller output during execution

With the shipping ACK release at `734ac299`, Controller gets program output as execution finishes. The P5
adapter also accepts a synchronous `onStdout(text)` callback. An ACK host with the byte observer from
[ACK #175](https://github.com/CrispStrobe/ack/pull/175) can invoke it while the program is running.
Results on successful completion still include the complete `stdout` and `stdoutBytes`.

The compiler listing stays in the compile result. The adapter removes the interpreter's startup banner
and final footer, honors its exit status, and forwards one character per guest byte to the active session.
A trailing newline can be the first byte of the footer. It is held until a subsequent byte or the
interpreter result settles its meaning. A guest that prints `ready` with `writeln` then spins therefore
displays `ready` before Stop. ACK sends up to the first 16 short newline-terminated lines promptly and
then batches bursts. It checks elapsed time on a later write. If a guest stops writing and spins,
a short pending line can remain buffered, even if it ends with a newline.
Pint's optional postmortem dump begins with a fixed-width register row after its diagnostic. A guest
that exactly reproduces both records may defer further live output until its exit status is known.
A normally completed program preserves its last newline, program-written footer or diagnostic text, NUL,
and bytes above 127. The same Code session API handles older, buffered runners.

The qualification workflow first runs the pinned shipping package. Its second Chromium replay serves the
three JS files from ACK commit `8bcb959ec9fdc35f6a7abfcab84c24d046d6f667` from a temporary test origin.
The verifier checks all three SHA-256 hashes. Both compositions use the same published interpreter and P5
images. In disconnected Chromium 151, each replay passed its 23 core workers, including the byte-output
and runtime-error controls. In the candidate replay the real Code session received `ready`, stopped the
live interpreter and ran an edited program to `48` in four additional workers. The related ACK EM44
observer suite passed with the same candidate composition in Node 24.22.3, Chromium 151.0.7922.34,
Firefox 153.0 and WebKit 26.5, including its 9,009-byte flood and five-byte output limit.

To replay the candidate from this checkout, point `P5_STDOUT_CANDIDATE` at that revision's `wasm/`
directory and run the same `verify-browser.mjs` command above. The assembled editor test accepts
`P5_EXPECT_LIVE_STDOUT=1` to require visible Controller output while both Stop and dialect switching
are still available. Use that assertion with an independently staged candidate build. The production
pin advances when an ACK release containing the observer has qualified archive, manifest and runtime
hashes. Recheck both the P5 bootstrap and the staged Code journey on the proposed pin.

The [consumer implementation](https://github.com/CrispStrobe/brickwright/commit/82208ca42c9864f9a8c5ae78334f8c407258c624) passed all 47 focused Code, session, framing, source-document and project-bundle tests. On Linux x86-64, its assembled editor replay used the normal webpack entry point in production mode
with minification disabled, Chromium 151.0.7922.34, the candidate JS modules listed above, and the
same published interpreter and P5 images. With the warmed editor disconnected, Controller displayed
`ready` while Stop was visible. Button Stop and a dialect switch both closed the active worker.
Subsequent edited runs printed `42` and `48`. The checksum produced `10673`, then `14736`,
then `14736` again after a fresh File-menu reopen. The browser observed zero compiler-service POSTs.

The [historical qualification instructions](https://github.com/CrispStrobe/brickwright/blob/92ba47af09758426f6f06e9fe35f7e4c6a552dcc/services/pascal-variants/p5/README.md#controller-output-during-execution)
reproduce that three-module experiment on its original checkout. For a newly
staged complete package, serve the emitted application and use the assembled
verifier with the expected stdout capability.

### Pending output after a burst

The [assembled editor verifier](../../../scripts/verify-code-pascal-p5.mjs)
also exercises the case where a guest fills the host's short-line allowance
and then keeps the CPU busy. Its Pascal program writes 30 numbered lines,
writes `ready`, and loops without another write. Run the verifier against a
site staged with an interpreter that polls for pending output.

```sh
P5_EXPECT_LIVE_STDOUT=burst node --import ./scripts/lib/register-gui-scope.mjs \
    scripts/verify-code-pascal-p5.mjs http://127.0.0.1:8617/
```

The test requires the exact 326-character Controller transcript, from
`prelude 1` through `prelude 30` and `ready`, while the Stop button is
still visible. It waits for the interpreter worker to close on Stop and
starts a fresh edited program. A second interpreter prints a single
`ready` before a dialect switch. The verifier also exercises authored-line
diagnostics, output-limit recovery, both checksum inputs and File-menu
reopen in a fresh browser context. Use `P5_EXPECT_LIVE_STDOUT=1` for the
earlier single-line observer and `0` for a completion-only host.

On 5 December 2026, the [tracked verifier](https://github.com/CrispStrobe/brickwright/commit/16a7e5475ee48a17216ad10676478ea919e6a048)
passed the complete offline journey with Playwright 1.62.1 and
Chromium 158.0.8127.0 using the locally built ACK `0b0cedb2` polling
interpreter. The seven staged ACK files matched the candidate manifest
(SHA-256 `bb6eb6219e46f754aa9be5f9151c93bc4d025cd4e4a01bae56924844e330f99b`).
The two interpreter files and three EM JavaScript modules also matched the
[supplier's qualification record](https://github.com/CrispStrobe/ack/blob/1e0e794a5689a8fc840695461f9e1703f8a1c8bd/doc/audit/2026-12-05/em-stdout-poll.json).
The same test timed out waiting for `ready` on the earlier `8bcb959e`
JavaScript observer over the `734ac299` release interpreter. The production
P5 package uses the release identities in the Stage package section.


### Replay a deployment with a warmed Code tab

Prepare two production Brickwright builds with different P5 packages. The
older build may also use the original flat asset paths. Keep both directories. The [deployment verifier](../../../scripts/verify-code-pascal-p5-upgrade.mjs)
serves them successively at the same local origin. It checks that an already
open editor can run its original package offline and online after the new
deployment removes the old files. The test navigates that browser to the updated
editor and opens a fresh browser context. Both use the new checksum-addressed
workers. The fresh editor also reruns the program offline.

```sh
node --import ./scripts/lib/register-gui-scope.mjs \
    scripts/verify-code-pascal-p5-upgrade.mjs /path/to/previous/build /path/to/next/build
```

On 5 December 2026 the two production webpack builds used public ACK releases
[`734ac299`](https://github.com/CrispStrobe/ack/releases/tag/brickwright-wasm-734ac2999c30323dda7d699130ee4fa4abbd3ff5)
and [`d4a11b48`](https://github.com/CrispStrobe/ack/releases/tag/brickwright-wasm-d4a11b4828d5b6a0f500d9d63bfef38641b0eb4f).
The builds used the normal editor entry point with minification disabled. Both
passed the emitted-directory check. Their package IDs were
`f4fbcc78e6ced718c724039a7cb79fe632a88419c8670493785d8d22daacb0b2` and
`ed78bb8a19704ee7d4fc85f22ba421d371fe9c783fca8b8a4ac3b257e45d2a27`.
The first build also passed the full disconnected Code, CRC and File-menu gate
above, including fresh-storage reopen. Both public hosts delivered completed
output. The pending-output qualification uses the separate polling host.

| Chromium 158.0.8127.0, Playwright 1.62.1 | Versioned `734ac299` → versioned `d4a11b48` | Original flat `734ac299` → versioned `d4a11b48` |
| --- | --- | --- |
| Warm the first editor | `42` | `42` |
| New origin returns HTTP 404 for the previous adapter, old editor runs offline | `48`, previous workers | `48`, original flat workers |
| Old editor runs again online | `49`, previous workers | `49`, original flat workers |
| Navigate the same browser storage to the new editor | `50`, new workers | `50`, new workers |
| Open fresh storage, then disconnect it | `51` online, `52` offline | `51` online, `52` offline |

Each run checked the compiler and interpreter worker URLs and observed zero
compiler-service POSTs. In the earlier flat-to-flat deployment experiment, the
first edit after the switch failed the interpreter module's digest check, and
the second edit failed the manifest check. The first reload still saw the
manifest error. The second reload recovered.

### Rendered WebKit replay

To exercise the assembled editor in a fresh WebKit context, pass its build directory. The verifier serves the emitted files on a loopback port with HTTP caching disabled. After the warm-up it closes the server and checks that the port refuses new connections. It reopens the same port for a second fresh browser context to import the saved project, then closes it again for the final checksum edits. The browser's network setting stays online throughout this mode, so the production service worker can handle requests while its origin is unreachable.

```sh
BW_BROWSER_ENGINE=webkit node --import ./scripts/lib/register-gui-scope.mjs \\
    scripts/verify-code-pascal-p5.mjs --build packages/scratch-gui/build
```

For Firefox on Linux, the assembled Scratch editor needs a working WebGL context. On the Debian runner, Firefox 153.0 supplied it in a headed X11 session using software OpenGL. Use a logged-in X11 display or start an authenticated virtual display with `xvfb-run`:

```sh
GDK_BACKEND=x11 LIBGL_ALWAYS_SOFTWARE=1 BW_BROWSER_ENGINE=firefox BW_BROWSER_HEADED=1 \\
    xvfb-run -a -s '-screen 0 1720x1120x24 +extension GLX' \\
    node --import ./scripts/lib/register-gui-scope.mjs \\
    scripts/verify-code-pascal-p5.mjs --build packages/scratch-gui/build
```

For a separately staged live-output candidate, set `P5_EXPECT_LIVE_STDOUT=burst` to require all 30 lines while Stop is visible. `PLAYWRIGHT_FIREFOX_EXECUTABLE_PATH` may select an existing matching Playwright Firefox build. The reference API and the rendered editor are separate replays: only the latter requires Scratch's WebGL surface.

On 5 December 2026 the committed headed option passed the full rendered replay in Firefox 153.0 against [the startup-optimized P5 candidate and complete ACK #177 SDK](https://github.com/CrispStrobe/brickwright/blob/5b53262479b82a57e29b73f09d58f3e5059a3f6b/services/pascal-variants/p5/README.md#rendered-firefox-code-tab-with-the-candidate-ack-host). This run used an authenticated loopback X11 display with GLX and confirmed WebGL 1.0 on Mesa llvmpipe. The origin refused new connections during each disconnected phase. Controller showed all 30 numbered lines and `ready` before Stop; the fresh `.sb3` import restored `14736`, and the verifier observed zero compiler-service POSTs.

On 5 December 2026 the full rendered test passed in Linux WebKit 26.5 (Playwright 1.62.1, headless WPE, browser build 2336) with the published `734ac299` ACK host. The assembled editor used the versioned P5 package `f4fbcc78e6ced718c724039a7cb79fe632a88419c8670493785d8d22daacb0b2`. The warm-up printed `36`. With the origin closed, Controller printed `42`, then `48` after a source edit. An undeclared identifier pointed to `main.pas:3`, an excessive writer reached the 65,536-character output limit, and a new program ran successfully after each error. Both Stop and switching to ACK closed the active interpreter worker. The original and edited CRC examples printed `10673` and `14736`.

File → Save to your computer produced the edited `.sb3`. A fresh browser context reopened its exact source, Stage profile, standalone Pascal provider and separate ACK draft. Controller printed `14736` after reopening, then `10673` and `14736` with the origin closed again. The verifier observed zero compiler-service POSTs across both contexts. This published host delivers completed output. The test used the same 30-second phase deadline as the production adapter.

WebKit then passed the same complete rendered test with the clean SDK built from [ACK #177](https://github.com/CrispStrobe/ack/pull/177). This run used the earlier flat-path editor assembly with its P5 directory staged from the complete candidate. With `P5_EXPECT_LIVE_STDOUT=burst`, Controller showed the exact 326-character string from `prelude 1` through `prelude 30` and the final `ready`, in order, while Stop was still visible. Clicking Stop closed the worker. A second spinning program displayed `ready` before switching dialects closed its worker. Both fresh-storage and disconnected checksum reruns passed with zero compiler-service POSTs. Each replay used the original `pcom.em` and `pint.em` images and the production service worker (SHA-256 `14bbd3294622a014ec78df479205392f2d559509e7cba4e27beab7c70e58e22e`).

| WebKit rendered replay | Published host | Local clean SDK with live stdout |
| --- | --- | --- |
| ACK revision | `734ac2999c30323dda7d699130ee4fa4abbd3ff5` | `eda50e2a5193153ba7ba59f1ef3ab9798e5ee55c` |
| Complete SDK SHA-256 | `b51baf6255c9ad109d5eb6b17d78609347e2296557c4e1c127880a7b95794ca8` | `eeefcf0bd60bedbff2bd66fe860c6aafd55c24c59dd2d0e8f405686580b29e3b` |
| SDK manifest SHA-256 | `8d7d6d85248aabce3f09459a83b9760f589b1c51122d2d69ffe512b111026ee4` | `02e670679daed770a9eff40efb1547c49a9c5332a311413a128e7d3ea3133500` |
| Emitted editor entry SHA-256 | `dedbbf60b81bbf0c1091375a7ee41e079332e4fc1122cdfa0a88dcfa97d0e170` | `4c26fe51f525c48f8b1934eba7978b80e9d988b9e1283759d0370e8888acfce7` |

The earlier URL-based WebKit replay (using Playwright's offline switch) crashed on the first disconnected arithmetic run during local resource pressure. The build-directory replay above verifies a closed origin independently of browser network emulation. A separate fixture calling the adapter directly had also produced the 377-byte P-code decks for `42` and `48`; the rendered results above were obtained from the actual editor.
