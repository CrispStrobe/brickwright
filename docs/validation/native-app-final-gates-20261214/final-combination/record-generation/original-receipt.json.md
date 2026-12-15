# Original record-generation receipt — 2026-12-14

This dated record preserves the complete original JSON payload from [application candidate d81fab79929c](https://github.com/CrispStrobe/brickwright/blob/d81fab79929ca8bd2df40a5f0adb7ee9e0cc01a4/docs/receipts/2026-12-14-native-final-record-generation.json). The fenced payload is byte-for-byte unchanged, including its trailing newline.

- Original Git blob: `a8e139878f17d61b303d19eee0dba58908526a03`.
- Original payload SHA-256: `8b0625b903d69081d869b6e5adb68b71c056354e73652c8798153a637effc5ff`.
- Original payload size: 59746 bytes.

## Historical source context

The original `ackCircuitCurrentBoardField.before` value, `86cb7bee1eca44b2f67d2e6fc57d9b48735eff75`, describes the supplier identity in the input ACK manifest before its recorded regeneration. That identity came from the incoming main-line context; it was not a previous consumer pin removed along this candidate's first-parent history. The final `after` value and the before/after manifest hashes remain the values actually observed.

The [complete hosted history run](https://github.com/CrispStrobe/brickwright/actions/runs/49271409102) verified the actual candidate and all four genuine supplier histories, then correctly refused this source citation in an active consumer-pin receipt: 137 tests, 135 passed, one failed, and the existing optional STC test skipped. The corrected [active receipt](../../../../receipts/2026-12-14-native-final-record-generation.json) refers to this historical context explicitly. No production source, supplier pin, test body, frozen admission map or measured result is changed by that correction.

## Original payload

```json
{
  "note": "Canonical derived-record generation after final Board B/ac8 installed-payload admission. Board source is a separate full physical checkout from the trusted owner Git objects; owner HEAD/worktree are unchanged. Earlier A sparse-checkout refusal remains in its original record. Local generation is not a hosted installed-verifier or final landing claim.",
  "startedAt": "2026-12-14T09:34:30.252755+00:00",
  "observedLocalHead": "8345a198ecec7fc1d8b7f71bd101107bb8779636",
  "supplierPins": {
    "bw-circuit-ui": "ac8a1d98774287d2abf284420059e7f02f4a38cf",
    "bw-board": "af38f0f266724f9b13e557e9f12afa7bafdeb387"
  },
  "boardSource": "<board-source>",
  "boardSourceHead": "af38f0f266724f9b13e557e9f12afa7bafdeb387",
  "boardSourceTree": "0d93ccac60a86d1f42d33cb7bb0d4c4faed77317",
  "ownerHead": "af38f0f266724f9b13e557e9f12afa7bafdeb387",
  "beforeSha256": {
    "docs/VENDORING-REGIME.md": "711d461fe1870756eac3f0c47193a578db1f2bfb9512aa603db8618bb81a8a21",
    "docs/generated/I8086-CAPABILITY-REPORT.md": "87405a5059776aac0690630e19c2e201f9988c5d639ed3ead89672dc0b95cf50",
    "docs/generated/bw-board-census.json": "3ee46854ac5b9059128b8be44aacf188cf65769c5084ebfbb90bc9e2fd634a35",
    "docs/generated/LANGUAGE-DEVICE-MATRIX.md": "7d49c6a24802b15709ba9a41f2a3bee0bcdabe6dda51f6a44b2c9e7cc183825b",
    "overlay/scratch-gui/src/lib/bw-matrix/census-snapshot.js": "28eee89e79c2e2113dfc2b35213d198d3497074a8a672d93527d8d1a7f159ad0",
    "packages/scratch-gui/src/lib/bw-matrix/census-snapshot.js": "28eee89e79c2e2113dfc2b35213d198d3497074a8a672d93527d8d1a7f159ad0",
    "overlay/scratch-vm/src/extension-support/bundled-upstream-pins.json": "603731cbbb662d044958f8193d9b74144c861c4c5c47188d1f9bd852b9353e5a",
    "overlay/scratch-vm/src/extensions/crispstrobe/controller/index.js": "7c29db1a08eefebc11aabe8c602d0f87fdc59521656756c5f2c1607ce7d0df68",
    "overlay/scratch-gui/static/ack-circuit/manifest.json": "467a34c6d90b98292554e2d74631b2a2819fe68cf5e8e210d92aa2c8a702849a",
    "overlay/scratch-gui/static/firmware/bw8051-1/sources.tar.gz": "7df8d5cc708c9b375f5d5a2e9bf729b884241cbf4c4f2ba0be5ff2acc69b7e22",
    "overlay/scratch-gui/static/firmware/bw8051-1/manifest.json": "d1e03fdfa06e0c000281ede977980f217c50c84ccdfae4e826179776f4040f9b",
    "overlay/scratch-gui/static/firmware/bw8051-1/stc_diyclock.LICENSE.txt": "efe24cfeb6bd94aa08ddacec960fdbacd5843eb985fe5c10405432e4b4ad6b4b",
    "overlay/scratch-gui/static/firmware/bw8051-1/sources.json": "1b8a4734e5845e690bb397a4fe97d6630047f3a49816c77f26ffd4a48f13945e",
    "overlay/scratch-gui/static/firmware/bw8051-1/hourglass-stage2.json": "a5c6361e6b4b539d66132d55bd45199e80a746624a2be3d0c4695f0ec16afed9",
    "overlay/scratch-gui/static/firmware/bw8051-1/hourglass-stage2.hex": "ca45fa98824dfe769222f6744f8ae3613e8a356ef56f5e7afb347835312a5798",
    "overlay/scratch-gui/static/firmware/bw8051-1/clock-mod4.json": "d7bc0a3d0656e8297dfc7499140ce55feefa6d5de5288f9ea025220d8b90ae9d",
    "overlay/scratch-gui/static/firmware/bw8051-1/clock-mod4.hex": "c3dcf4e426abdebe07996fcb160e38b40d04e56aed1364360b7cb2285a5240bc",
    "overlay/scratch-gui/static/firmware/bw8051-1/build-manifest.json": "05e1bed87c170c0aacba39d1e72607f362996504f2586243efc54724fda24861",
    "overlay/scratch-gui/static/firmware/bw8051-1/STC15lib.LICENSE.txt": "c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4",
    "overlay/scratch-gui/static/firmware/bw8051-1/README.md": "ca8119c6ad7e4b1ed51cbddcde6a19af2bee75ed13db5d3848e31d34d3a3ea79",
    "overlay/scratch-gui/static/firmware/bw8051-1/ElectronicHourGlassKit.LICENSE.txt": "558e4555da717b3faaece8aab5baca30aea486363f34acd3dc7c8b8df24b0445",
    "overlay/scratch-gui/static/roms/i8086-demos.provenance.json": "d0ec832b33c5cc0bb026c45e294232839aa29f2181902ff1879b27f0dbae63b2",
    "overlay/scratch-gui/static/roms/i8086-bios.provenance.json": "0c300e356d5791a6a5c321e74042ac649fdb5b8fbd7581bd9e4d062ad3385522",
    "overlay/scratch-gui/static/roms/free-386-bios.provenance.json": "012ae86a53f128c0b9c496d30aea05f63150733650f18c0754aebfe88b13d5e0",
    "overlay/scratch-gui/static/roms/cpm-roms.provenance.json": "e2f6efdd6adef8d922b2db56d9857b5f97d6cd9b3775d0f603bf3f6251edfdba",
    "overlay/scratch-gui/static/roms/ubasic.provenance.json": "80e55a6fb4d1236a3963085ebc0971227fb0f51a62223fdc78664acdf22ddf4b",
    "overlay/scratch-gui/static/roms/tcl.provenance.json": "73bbf995b0d7cbacaf1346e3bb0a7e1c3e18ce435a53872e74603b4f3a3cd364",
    "overlay/scratch-gui/static/roms/msbasic-6502.provenance.json": "877b177a377571d528c2b81a3369bf2264cdc9d2320000bf43bf27469f074b9c",
    "overlay/scratch-gui/static/roms/jim.provenance.json": "7e27623309f894f185bb107f27d9efea4d9fc1baea8c7842195cc93bc768dc2e",
    "overlay/scratch-gui/static/roms/i8086-xt-bios.bin": "996e0a1d14a9a96747b42dc0b1035544f596586a4f6e7ac77ea888a507412f4c",
    "overlay/scratch-gui/static/roms/i8086-vga-demo.bin": "803cd82a0be9e661c2ad490734ccb8bfca7056c7197f7e9915ce0530fff61f25",
    "overlay/scratch-gui/static/roms/i8086-timer-demo.bin": "12300cbe5a92295841b424c2bcb4e8e9bb2c0098adc75545ff0cc3dc926c5b69",
    "overlay/scratch-gui/static/roms/i8086-serial-monitor.bin": "6643db131e9b58787cca27f02c60bda7cb6bf0c44620f1f9de829eedd0c763d1",
    "overlay/scratch-gui/static/roms/i8086-keyboard-demo.bin": "88d66b132eff501e6401927b7d7ced16b8c2eb840d89f3f2160fa2c735bc1c2b",
    "overlay/scratch-gui/static/roms/i8086-hercules-demo.bin": "dd6399cbcce5afa35e197c1d3375da5d0ea7deaa4beeb578646d5467540b698b",
    "overlay/scratch-gui/static/roms/i8086-ega-demo.bin": "9b35f9e4a4492cbdd32573ae5f727385c25204915de4339229b617e40e21e100",
    "overlay/scratch-gui/static/roms/i8086-desk-demo.bin": "51b8940c9c5234b614f670f6899bf99ceb0a0f9b9a42c5424296c4b8bb3eacae",
    "overlay/scratch-gui/static/roms/i8086-cga-gfx-demo.bin": "39fe4f6e277180f59beac2d2613baf2f98c9cf85bdf16c0e9afcefa06ab6a7e1",
    "overlay/scratch-gui/static/roms/i8086-cga-demo.bin": "116421c44b680cca41b04d12c7bd6f0f168164bce0bc05d676019ab7adb5b37f",
    "overlay/scratch-gui/static/roms/i8086-blink-demo.bin": "4f9d09331bdf37c606df3ffaf77f6b491e2c4137e9159149bab3836781d2a413",
    "overlay/scratch-gui/static/roms/i8086-bios.bin": "996e0a1d14a9a96747b42dc0b1035544f596586a4f6e7ac77ea888a507412f4c",
    "overlay/scratch-gui/static/roms/i8086-bios.asm": "9b8af57c2f65b62f971a0f8c43d7d8e6fc5f8251d7677b00a4c6168e411cd6f8",
    "overlay/scratch-gui/static/roms/forth.provenance.json": "96993141fce137d1dd00f6f0456c103f2954e7794f858a604a62465d607715ac",
    "overlay/scratch-gui/static/roms/fe.provenance.json": "72352923da8b16328bef4d245691f46bb2ef4f1567d39d266902b693fd330349",
    "overlay/scratch-gui/static/roms/brickwright-manual.provenance.json": "53d4d3a8a7efc62c102ad98abb8f6aa53e73c920b00d683d20d46660e822685b",
    "overlay/scratch-gui/static/dos/msdos200-base.provenance.json": "9b748f7562fcf4548ff736c2b8c198b235e512ccd74d177856003d7fa9a62bf2"
  },
  "steps": [
    {
      "id": "bios-check",
      "command": "node scripts/sync-i8086-bios.mjs --dir <board-source>",
      "startedAt": "2026-12-14T09:35:35.134893+00:00",
      "completedAt": "2026-12-14T09:35:35.470200+00:00",
      "exitCode": 0,
      "log": "docs/validation/native-app-final-gates-20261214/final-combination/record-generation/bios-check.log",
      "logSha256": "0ab8caa865b088ee35360496dcb167d436d02c61daf10cc4cc79d9f54b8247d0"
    },
    {
      "id": "bios-record",
      "command": "node scripts/sync-i8086-bios.mjs --dir <board-source> --record",
      "startedAt": "2026-12-14T09:35:35.517752+00:00",
      "completedAt": "2026-12-14T09:35:35.910455+00:00",
      "exitCode": 0,
      "log": "docs/validation/native-app-final-gates-20261214/final-combination/record-generation/bios-record.log.md",
      "logSha256": "ed88b3bcea0a139c637d51934c8a42183c09591b1b404098b45bf4d8ecfdc079"
    },
    {
      "id": "static-admission",
      "command": "node scripts/admit-static-provenance.mjs --dir <board-source>",
      "startedAt": "2026-12-14T09:35:36.027232+00:00",
      "completedAt": "2026-12-14T09:35:36.250339+00:00",
      "exitCode": 0,
      "log": "docs/validation/native-app-final-gates-20261214/final-combination/record-generation/static-admission.log",
      "logSha256": "9025dd160f5ff86d47750775ebb05255162f09bcb765a199d18310398666c553"
    },
    {
      "id": "demo-check",
      "command": "node scripts/sync-i8086-demo-roms.mjs --dir <board-source>",
      "startedAt": "2026-12-14T09:35:36.295238+00:00",
      "completedAt": "2026-12-14T09:35:36.470479+00:00",
      "exitCode": 0,
      "log": "docs/validation/native-app-final-gates-20261214/final-combination/record-generation/demo-check.log",
      "logSha256": "2af4a39a1b207bd47903707329ec3c1447596136477ce9979d127beb0185d905"
    },
    {
      "id": "demo-record",
      "command": "node scripts/sync-i8086-demo-roms.mjs --dir <board-source> --write",
      "startedAt": "2026-12-14T09:35:36.511596+00:00",
      "completedAt": "2026-12-14T09:35:36.661746+00:00",
      "exitCode": 0,
      "log": "docs/validation/native-app-final-gates-20261214/final-combination/record-generation/demo-record.log",
      "logSha256": "2757e56d40ac1ceeab7c6534fe2c08533297e353420f44ec5d6f60df213de087"
    },
    {
      "id": "bw8051-sync",
      "command": "node scripts/sync-bw8051-firmware.mjs --source <board-source>",
      "startedAt": "2026-12-14T09:35:36.698467+00:00",
      "completedAt": "2026-12-14T09:35:37.019010+00:00",
      "exitCode": 0,
      "log": "docs/validation/native-app-final-gates-20261214/final-combination/record-generation/bw8051-sync.log",
      "logSha256": "3f27f2eb6053904e827636506ce4cd8b752a1111210b6473212cb1a768615f42"
    },
    {
      "id": "bw8051-check",
      "command": "node scripts/sync-bw8051-firmware.mjs --check",
      "startedAt": "2026-12-14T09:35:37.079919+00:00",
      "completedAt": "2026-12-14T09:35:37.170120+00:00",
      "exitCode": 0,
      "log": "docs/validation/native-app-final-gates-20261214/final-combination/record-generation/bw8051-check.log",
      "logSha256": "ad602526f84b4f3c75fe366946a69bea6c69a95174cfcfe55605df9fcc7e26cc"
    },
    {
      "id": "controller-record",
      "command": "node scripts/spike/vendor-bundles.mjs --only controller",
      "startedAt": "2026-12-14T09:36:20.623485+00:00",
      "completedAt": "2026-12-14T09:36:32.710148+00:00",
      "exitCode": 0,
      "log": "docs/validation/native-app-final-gates-20261214/final-combination/record-generation/controller-record.log",
      "logSha256": "34a3419adc29b541a6120817281bf76ff6d9f1213c3776cf1cf6b8ce01f4fab2"
    },
    {
      "id": "board-census",
      "command": "node scripts/gen-bw-board-census.mjs --dir <board-source>",
      "startedAt": "2026-12-14T09:37:13.492984+00:00",
      "completedAt": "2026-12-14T09:37:13.797593+00:00",
      "exitCode": 0,
      "log": "docs/validation/native-app-final-gates-20261214/final-combination/record-generation/board-census.log",
      "logSha256": "5f06ec38a239613c0b39ca11008ceb4492499dddf0beae2eccab85467f31cf2f"
    },
    {
      "id": "capability-report",
      "command": "node scripts/gen-i8086-capability-report.mjs",
      "startedAt": "2026-12-14T09:37:13.856829+00:00",
      "completedAt": "2026-12-14T09:37:13.998887+00:00",
      "exitCode": 0,
      "log": "docs/validation/native-app-final-gates-20261214/final-combination/record-generation/capability-report.log",
      "logSha256": "6f4c487b320529b3b23bb4ec60b3d32ade1c777ac2d77f75708a19a899a90961"
    },
    {
      "id": "language-device-matrix",
      "command": "node scripts/gen-language-device-matrix.mjs",
      "startedAt": "2026-12-14T09:37:14.058959+00:00",
      "completedAt": "2026-12-14T09:37:14.233399+00:00",
      "exitCode": 0,
      "log": "docs/validation/native-app-final-gates-20261214/final-combination/record-generation/language-device-matrix.log",
      "logSha256": "8b777a40d85ee0c9d9ab93ddfcc8b1805ff50883939e0c16dd59b892a1a6d070"
    },
    {
      "id": "crisplib-record",
      "command": "node scripts/package-crisplib-circuit.mjs --record",
      "startedAt": "2026-12-14T09:39:30.917995+00:00",
      "completedAt": "2026-12-14T09:39:31.065277+00:00",
      "exitCode": 0,
      "log": "docs/validation/native-app-final-gates-20261214/final-combination/record-generation/crisplib-record.log",
      "logSha256": "4b18674900c40e82297ab1edb713e37b17ca2747a121343c16251d23581dbd71"
    },
    {
      "id": "crisplib-check",
      "command": "node scripts/package-crisplib-circuit.mjs --check",
      "startedAt": "2026-12-14T09:39:31.105196+00:00",
      "completedAt": "2026-12-14T09:39:31.214362+00:00",
      "exitCode": 1,
      "log": "docs/validation/native-app-final-gates-20261214/final-combination/record-generation/crisplib-check.log.md",
      "logSha256": "6df58f1fc52d7c3bc7fdcf1656404d29b1e5ca2783981440c7bfe9a714f52f46"
    },
    {
      "id": "board-census-check",
      "command": "node scripts/gen-bw-board-census.mjs --dir <board-source> --check",
      "startedAt": "2026-12-14T09:40:07.617908+00:00",
      "completedAt": "2026-12-14T09:40:07.855816+00:00",
      "exitCode": 0,
      "log": "docs/validation/native-app-final-gates-20261214/final-combination/record-generation/board-census-check.log",
      "logSha256": "644c82fd35575e4695215eec435a3f4b7076ae8c42dc55358f2d4c9535e6f6f3"
    },
    {
      "id": "capability-report-check",
      "command": "node scripts/gen-i8086-capability-report.mjs --check",
      "startedAt": "2026-12-14T09:40:07.916154+00:00",
      "completedAt": "2026-12-14T09:40:08.033958+00:00",
      "exitCode": 0,
      "log": "docs/validation/native-app-final-gates-20261214/final-combination/record-generation/capability-report-check.log",
      "logSha256": "de991a63aa824989807d21529d3928a553529d96004cce0fbcb0bc00c2549eef"
    },
    {
      "id": "language-device-matrix-check",
      "command": "node scripts/gen-language-device-matrix.mjs --check",
      "startedAt": "2026-12-14T09:40:08.077353+00:00",
      "completedAt": "2026-12-14T09:40:08.216754+00:00",
      "exitCode": 0,
      "log": "docs/validation/native-app-final-gates-20261214/final-combination/record-generation/language-device-matrix-check.log",
      "logSha256": "ed3dd3e2e48f077df9d3fed6034682c2777840d0ea2229602b44547c7edd6e10"
    },
    {
      "id": "static-admission-check",
      "command": "node scripts/admit-static-provenance.mjs --check",
      "startedAt": "2026-12-14T09:40:08.261675+00:00",
      "completedAt": "2026-12-14T09:40:08.368275+00:00",
      "exitCode": 0,
      "log": "docs/validation/native-app-final-gates-20261214/final-combination/record-generation/static-admission-check.log",
      "logSha256": "352692fd4685626a50ad44d067766306fd34a141a443502c8b26204f4b733086"
    }
  ],
  "priorSparseCheckoutRefusalLogSha256": "2a4078553c1fb18ce05f7ac959cf0cb0af6b7614214896ddc39b5aa92e7b0c10",
  "ackCircuitCurrentBoardField": {
    "before": "86cb7bee1eca44b2f67d2e6fc57d9b48735eff75",
    "after": "af38f0f266724f9b13e557e9f12afa7bafdeb387",
    "beforeManifestSha256": "467a34c6d90b98292554e2d74631b2a2819fe68cf5e8e210d92aa2c8a702849a",
    "afterManifestSha256": "060175a1b56ccab389ac8311c4f46cdddc4cf57a282d3097641a6d964687d7c0",
    "preservedSources": {
      "crisplib": {
        "revision": "6c8db4d2e19f0821e32c99d914b7a93f3f9ef577",
        "license": "MIT"
      },
      "ackInterpreter": {
        "revision": "6d870f70eba2d9734c4cf01fda10819cfeb9d833",
        "toolchain": "Emscripten 4.0.23"
      },
      "ackCompilerPackage": {
        "revision": "23e920745b21230ddbe432dd23f657b57e748837",
        "path": "../ack-wasm-cpm/manifest.json"
      },
      "crisplogoCompiler": {
        "revision": "3ce85fae1feb00a73d9cd7b5ba60c7b4f567babd",
        "path": "logo/build.json",
        "cmakeOption": "LOGO_ENABLE_CIRCUIT=ON"
      },
      "crispbasic": {
        "revision": "f7c66b1af6bb6cb851e6130f7e7c9dddd642d5d5",
        "simulationAbi": 4,
        "toolchain": "Emscripten 3.1.64"
      }
    },
    "onlyBoardFieldUpdated": true
  },
  "afterSha256": {
    "docs/VENDORING-REGIME.md": "7f4d26e41985201325796b00d5284ddc5333ce499c91fe83525563d10d935d9c",
    "docs/generated/I8086-CAPABILITY-REPORT.md": "b8099f5e9d1cca50ea3d61e41a7120ce9ff806a3ace92550a3971d8921515e6b",
    "docs/generated/bw-board-census.json": "a8f08f758457a862b4eb2edbfda7a4109cd6a0105b5bb62f0ffde52940938fa8",
    "docs/generated/LANGUAGE-DEVICE-MATRIX.md": "817d6f1ba459d6866dd3cefce1a108b141b90ffd74477fdaca0b0f382193d605",
    "overlay/scratch-gui/src/lib/bw-matrix/census-snapshot.js": "0caf1c2312f80cf5b71348fee49a2aafdede98e6cfd2083fb4fcf4a67c52714f",
    "packages/scratch-gui/src/lib/bw-matrix/census-snapshot.js": "0caf1c2312f80cf5b71348fee49a2aafdede98e6cfd2083fb4fcf4a67c52714f",
    "overlay/scratch-vm/src/extension-support/bundled-upstream-pins.json": "cd4c6b3cfbadcba850579667d90fb48552179e0508c235ae5365d5993d881f66",
    "overlay/scratch-vm/src/extensions/crispstrobe/controller/index.js": "7c29db1a08eefebc11aabe8c602d0f87fdc59521656756c5f2c1607ce7d0df68",
    "overlay/scratch-gui/static/ack-circuit/manifest.json": "060175a1b56ccab389ac8311c4f46cdddc4cf57a282d3097641a6d964687d7c0",
    "overlay/scratch-gui/static/firmware/bw8051-1/sources.tar.gz": "b34e4b70109dadeb5086881a814c39039f072142c15dea6396aa4c9c22c3098b",
    "overlay/scratch-gui/static/firmware/bw8051-1/manifest.json": "54f99630eb49f559db962eaa57bbaf2a1b3592b32559e596fc0c5730cd92fce2",
    "overlay/scratch-gui/static/firmware/bw8051-1/stc_diyclock.LICENSE.txt": "efe24cfeb6bd94aa08ddacec960fdbacd5843eb985fe5c10405432e4b4ad6b4b",
    "overlay/scratch-gui/static/firmware/bw8051-1/sources.json": "1b8a4734e5845e690bb397a4fe97d6630047f3a49816c77f26ffd4a48f13945e",
    "overlay/scratch-gui/static/firmware/bw8051-1/hourglass-stage2.json": "a5c6361e6b4b539d66132d55bd45199e80a746624a2be3d0c4695f0ec16afed9",
    "overlay/scratch-gui/static/firmware/bw8051-1/hourglass-stage2.hex": "ca45fa98824dfe769222f6744f8ae3613e8a356ef56f5e7afb347835312a5798",
    "overlay/scratch-gui/static/firmware/bw8051-1/clock-mod4.json": "d7bc0a3d0656e8297dfc7499140ce55feefa6d5de5288f9ea025220d8b90ae9d",
    "overlay/scratch-gui/static/firmware/bw8051-1/clock-mod4.hex": "c3dcf4e426abdebe07996fcb160e38b40d04e56aed1364360b7cb2285a5240bc",
    "overlay/scratch-gui/static/firmware/bw8051-1/build-manifest.json": "05e1bed87c170c0aacba39d1e72607f362996504f2586243efc54724fda24861",
    "overlay/scratch-gui/static/firmware/bw8051-1/STC15lib.LICENSE.txt": "c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4",
    "overlay/scratch-gui/static/firmware/bw8051-1/README.md": "ca8119c6ad7e4b1ed51cbddcde6a19af2bee75ed13db5d3848e31d34d3a3ea79",
    "overlay/scratch-gui/static/firmware/bw8051-1/ElectronicHourGlassKit.LICENSE.txt": "558e4555da717b3faaece8aab5baca30aea486363f34acd3dc7c8b8df24b0445",
    "overlay/scratch-gui/static/roms/i8086-demos.provenance.json": "88747e7ebc69a7f9bf423cc8abbf4d3d35800dea5a7d2ca13374b114395b43ae",
    "overlay/scratch-gui/static/roms/i8086-bios.provenance.json": "eb2c99eccd87c5925e772462d61ea8097afddf22b57b77e788453e9e53d36dda",
    "overlay/scratch-gui/static/roms/free-386-bios.provenance.json": "25b55b24c992c5df9779b64c7b4c424e9d5cdf4a1e5aabd24ddef08401bcfd66",
    "overlay/scratch-gui/static/roms/cpm-roms.provenance.json": "c31b737800e58b0df69125dd093e3a3038f9307b9ebd49451300f38038306db0",
    "overlay/scratch-gui/static/roms/ubasic.provenance.json": "80e55a6fb4d1236a3963085ebc0971227fb0f51a62223fdc78664acdf22ddf4b",
    "overlay/scratch-gui/static/roms/tcl.provenance.json": "73bbf995b0d7cbacaf1346e3bb0a7e1c3e18ce435a53872e74603b4f3a3cd364",
    "overlay/scratch-gui/static/roms/msbasic-6502.provenance.json": "877b177a377571d528c2b81a3369bf2264cdc9d2320000bf43bf27469f074b9c",
    "overlay/scratch-gui/static/roms/jim.provenance.json": "7e27623309f894f185bb107f27d9efea4d9fc1baea8c7842195cc93bc768dc2e",
    "overlay/scratch-gui/static/roms/i8086-xt-bios.bin": "996e0a1d14a9a96747b42dc0b1035544f596586a4f6e7ac77ea888a507412f4c",
    "overlay/scratch-gui/static/roms/i8086-vga-demo.bin": "803cd82a0be9e661c2ad490734ccb8bfca7056c7197f7e9915ce0530fff61f25",
    "overlay/scratch-gui/static/roms/i8086-timer-demo.bin": "12300cbe5a92295841b424c2bcb4e8e9bb2c0098adc75545ff0cc3dc926c5b69",
    "overlay/scratch-gui/static/roms/i8086-serial-monitor.bin": "6643db131e9b58787cca27f02c60bda7cb6bf0c44620f1f9de829eedd0c763d1",
    "overlay/scratch-gui/static/roms/i8086-keyboard-demo.bin": "88d66b132eff501e6401927b7d7ced16b8c2eb840d89f3f2160fa2c735bc1c2b",
    "overlay/scratch-gui/static/roms/i8086-hercules-demo.bin": "dd6399cbcce5afa35e197c1d3375da5d0ea7deaa4beeb578646d5467540b698b",
    "overlay/scratch-gui/static/roms/i8086-ega-demo.bin": "9b35f9e4a4492cbdd32573ae5f727385c25204915de4339229b617e40e21e100",
    "overlay/scratch-gui/static/roms/i8086-desk-demo.bin": "51b8940c9c5234b614f670f6899bf99ceb0a0f9b9a42c5424296c4b8bb3eacae",
    "overlay/scratch-gui/static/roms/i8086-cga-gfx-demo.bin": "39fe4f6e277180f59beac2d2613baf2f98c9cf85bdf16c0e9afcefa06ab6a7e1",
    "overlay/scratch-gui/static/roms/i8086-cga-demo.bin": "116421c44b680cca41b04d12c7bd6f0f168164bce0bc05d676019ab7adb5b37f",
    "overlay/scratch-gui/static/roms/i8086-blink-demo.bin": "4f9d09331bdf37c606df3ffaf77f6b491e2c4137e9159149bab3836781d2a413",
    "overlay/scratch-gui/static/roms/i8086-bios.bin": "996e0a1d14a9a96747b42dc0b1035544f596586a4f6e7ac77ea888a507412f4c",
    "overlay/scratch-gui/static/roms/i8086-bios.asm": "9b8af57c2f65b62f971a0f8c43d7d8e6fc5f8251d7677b00a4c6168e411cd6f8",
    "overlay/scratch-gui/static/roms/forth.provenance.json": "96993141fce137d1dd00f6f0456c103f2954e7794f858a604a62465d607715ac",
    "overlay/scratch-gui/static/roms/fe.provenance.json": "72352923da8b16328bef4d245691f46bb2ef4f1567d39d266902b693fd330349",
    "overlay/scratch-gui/static/roms/brickwright-manual.provenance.json": "53d4d3a8a7efc62c102ad98abb8f6aa53e73c920b00d683d20d46660e822685b",
    "overlay/scratch-gui/static/dos/msdos200-base.provenance.json": "0f21493c4795c4f210d2315e3cf610c0ded27192d61373a1f3e6b174301e7d87"
  },
  "changedArtifacts": {
    "docs/VENDORING-REGIME.md": {
      "before": "711d461fe1870756eac3f0c47193a578db1f2bfb9512aa603db8618bb81a8a21",
      "after": "7f4d26e41985201325796b00d5284ddc5333ce499c91fe83525563d10d935d9c"
    },
    "docs/generated/I8086-CAPABILITY-REPORT.md": {
      "before": "87405a5059776aac0690630e19c2e201f9988c5d639ed3ead89672dc0b95cf50",
      "after": "b8099f5e9d1cca50ea3d61e41a7120ce9ff806a3ace92550a3971d8921515e6b"
    },
    "docs/generated/bw-board-census.json": {
      "before": "3ee46854ac5b9059128b8be44aacf188cf65769c5084ebfbb90bc9e2fd634a35",
      "after": "a8f08f758457a862b4eb2edbfda7a4109cd6a0105b5bb62f0ffde52940938fa8"
    },
    "docs/generated/LANGUAGE-DEVICE-MATRIX.md": {
      "before": "7d49c6a24802b15709ba9a41f2a3bee0bcdabe6dda51f6a44b2c9e7cc183825b",
      "after": "817d6f1ba459d6866dd3cefce1a108b141b90ffd74477fdaca0b0f382193d605"
    },
    "overlay/scratch-gui/src/lib/bw-matrix/census-snapshot.js": {
      "before": "28eee89e79c2e2113dfc2b35213d198d3497074a8a672d93527d8d1a7f159ad0",
      "after": "0caf1c2312f80cf5b71348fee49a2aafdede98e6cfd2083fb4fcf4a67c52714f"
    },
    "packages/scratch-gui/src/lib/bw-matrix/census-snapshot.js": {
      "before": "28eee89e79c2e2113dfc2b35213d198d3497074a8a672d93527d8d1a7f159ad0",
      "after": "0caf1c2312f80cf5b71348fee49a2aafdede98e6cfd2083fb4fcf4a67c52714f"
    },
    "overlay/scratch-vm/src/extension-support/bundled-upstream-pins.json": {
      "before": "603731cbbb662d044958f8193d9b74144c861c4c5c47188d1f9bd852b9353e5a",
      "after": "cd4c6b3cfbadcba850579667d90fb48552179e0508c235ae5365d5993d881f66"
    },
    "overlay/scratch-gui/static/ack-circuit/manifest.json": {
      "before": "467a34c6d90b98292554e2d74631b2a2819fe68cf5e8e210d92aa2c8a702849a",
      "after": "060175a1b56ccab389ac8311c4f46cdddc4cf57a282d3097641a6d964687d7c0"
    },
    "overlay/scratch-gui/static/firmware/bw8051-1/sources.tar.gz": {
      "before": "7df8d5cc708c9b375f5d5a2e9bf729b884241cbf4c4f2ba0be5ff2acc69b7e22",
      "after": "b34e4b70109dadeb5086881a814c39039f072142c15dea6396aa4c9c22c3098b"
    },
    "overlay/scratch-gui/static/firmware/bw8051-1/manifest.json": {
      "before": "d1e03fdfa06e0c000281ede977980f217c50c84ccdfae4e826179776f4040f9b",
      "after": "54f99630eb49f559db962eaa57bbaf2a1b3592b32559e596fc0c5730cd92fce2"
    },
    "overlay/scratch-gui/static/roms/i8086-demos.provenance.json": {
      "before": "d0ec832b33c5cc0bb026c45e294232839aa29f2181902ff1879b27f0dbae63b2",
      "after": "88747e7ebc69a7f9bf423cc8abbf4d3d35800dea5a7d2ca13374b114395b43ae"
    },
    "overlay/scratch-gui/static/roms/i8086-bios.provenance.json": {
      "before": "0c300e356d5791a6a5c321e74042ac649fdb5b8fbd7581bd9e4d062ad3385522",
      "after": "eb2c99eccd87c5925e772462d61ea8097afddf22b57b77e788453e9e53d36dda"
    },
    "overlay/scratch-gui/static/roms/free-386-bios.provenance.json": {
      "before": "012ae86a53f128c0b9c496d30aea05f63150733650f18c0754aebfe88b13d5e0",
      "after": "25b55b24c992c5df9779b64c7b4c424e9d5cdf4a1e5aabd24ddef08401bcfd66"
    },
    "overlay/scratch-gui/static/roms/cpm-roms.provenance.json": {
      "before": "e2f6efdd6adef8d922b2db56d9857b5f97d6cd9b3775d0f603bf3f6251edfdba",
      "after": "c31b737800e58b0df69125dd093e3a3038f9307b9ebd49451300f38038306db0"
    },
    "overlay/scratch-gui/static/dos/msdos200-base.provenance.json": {
      "before": "9b748f7562fcf4548ff736c2b8c198b235e512ccd74d177856003d7fa9a62bf2",
      "after": "0f21493c4795c4f210d2315e3cf610c0ded27192d61373a1f3e6b174301e7d87"
    }
  },
  "bw8051ArchiveMemberComparison": {
    "comparedWith": "index before final B generation",
    "beforeSha256": "7df8d5cc708c9b375f5d5a2e9bf729b884241cbf4c4f2ba0be5ff2acc69b7e22",
    "afterSha256": "b34e4b70109dadeb5086881a814c39039f072142c15dea6396aa4c9c22c3098b",
    "members": 52,
    "allMemberBytesUnchanged": true
  },
  "completedAt": "2026-12-14T09:41:31.859380+00:00",
  "originalInputRecordSha256": "47aa654c64495883c65dddd938133820ef81e1f68b7e5ca871722b8e30fe409b",
  "contractsInitial": {
    "note": "Complete canonical Board derived-record contracts on the combined working tree. BW_BOARD_DIR names a full physical checkout at final Board B, enabling the real Git history branch rather than its optional skip. The uncommitted record state and local observed HEAD are distinguished; no hosted verdict is claimed.",
    "startedAt": "2026-12-14T09:40:29.173111+00:00",
    "observedLocalHead": "8345a198ecec7fc1d8b7f71bd101107bb8779636",
    "command": "node --test --test-concurrency=1 --test-reporter=tap --test-reporter-destination=stdout --test-reporter=./scripts/lib/test-census-reporter.mjs --test-reporter-destination=docs/validation/native-app-final-gates-20261214/final-combination/record-contracts-initial.census.json test/bw-board-census.test.mjs test/bw-matrix-doc.test.mjs test/i8086-capability-report.test.mjs test/i8086-bios-provenance.test.mjs test/i8086-bios-source-provenance.test.mjs test/circuit-preset-roms-resolve.test.mjs test/static-provenance.test.mjs test/crisplib-circuit-package.test.mjs test/vendor-bundles-targeted.test.mjs test/bundled-extensions-match-upstream.test.mjs test/controller-integration.test.mjs test/overlay-packages-pairs.test.mjs",
    "environment": {
      "BW_BOARD_DIR": "<board-source>"
    },
    "supplierPins": {
      "bw-circuit-ui": "ac8a1d98774287d2abf284420059e7f02f4a38cf",
      "bw-board": "af38f0f266724f9b13e557e9f12afa7bafdeb387"
    },
    "files": [
      "test/bw-board-census.test.mjs",
      "test/bw-matrix-doc.test.mjs",
      "test/i8086-capability-report.test.mjs",
      "test/i8086-bios-provenance.test.mjs",
      "test/i8086-bios-source-provenance.test.mjs",
      "test/circuit-preset-roms-resolve.test.mjs",
      "test/static-provenance.test.mjs",
      "test/crisplib-circuit-package.test.mjs",
      "test/vendor-bundles-targeted.test.mjs",
      "test/bundled-extensions-match-upstream.test.mjs",
      "test/controller-integration.test.mjs",
      "test/overlay-packages-pairs.test.mjs"
    ],
    "sourceSha256": {
      "docs/VENDORING-REGIME.md": "7f4d26e41985201325796b00d5284ddc5333ce499c91fe83525563d10d935d9c",
      "docs/generated/I8086-CAPABILITY-REPORT.md": "b8099f5e9d1cca50ea3d61e41a7120ce9ff806a3ace92550a3971d8921515e6b",
      "docs/generated/LANGUAGE-DEVICE-MATRIX.md": "817d6f1ba459d6866dd3cefce1a108b141b90ffd74477fdaca0b0f382193d605",
      "docs/generated/bw-board-census.json": "a8f08f758457a862b4eb2edbfda7a4109cd6a0105b5bb62f0ffde52940938fa8",
      "overlay/scratch-gui/src/lib/bw-matrix/census-snapshot.js": "0caf1c2312f80cf5b71348fee49a2aafdede98e6cfd2083fb4fcf4a67c52714f",
      "overlay/scratch-gui/static/ack-circuit/manifest.json": "060175a1b56ccab389ac8311c4f46cdddc4cf57a282d3097641a6d964687d7c0",
      "overlay/scratch-gui/static/dos/msdos200-base.provenance.json": "0f21493c4795c4f210d2315e3cf610c0ded27192d61373a1f3e6b174301e7d87",
      "overlay/scratch-gui/static/firmware/bw8051-1/ElectronicHourGlassKit.LICENSE.txt": "558e4555da717b3faaece8aab5baca30aea486363f34acd3dc7c8b8df24b0445",
      "overlay/scratch-gui/static/firmware/bw8051-1/README.md": "ca8119c6ad7e4b1ed51cbddcde6a19af2bee75ed13db5d3848e31d34d3a3ea79",
      "overlay/scratch-gui/static/firmware/bw8051-1/STC15lib.LICENSE.txt": "c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4",
      "overlay/scratch-gui/static/firmware/bw8051-1/build-manifest.json": "05e1bed87c170c0aacba39d1e72607f362996504f2586243efc54724fda24861",
      "overlay/scratch-gui/static/firmware/bw8051-1/clock-mod4.hex": "c3dcf4e426abdebe07996fcb160e38b40d04e56aed1364360b7cb2285a5240bc",
      "overlay/scratch-gui/static/firmware/bw8051-1/clock-mod4.json": "d7bc0a3d0656e8297dfc7499140ce55feefa6d5de5288f9ea025220d8b90ae9d",
      "overlay/scratch-gui/static/firmware/bw8051-1/hourglass-stage2.hex": "ca45fa98824dfe769222f6744f8ae3613e8a356ef56f5e7afb347835312a5798",
      "overlay/scratch-gui/static/firmware/bw8051-1/hourglass-stage2.json": "a5c6361e6b4b539d66132d55bd45199e80a746624a2be3d0c4695f0ec16afed9",
      "overlay/scratch-gui/static/firmware/bw8051-1/manifest.json": "54f99630eb49f559db962eaa57bbaf2a1b3592b32559e596fc0c5730cd92fce2",
      "overlay/scratch-gui/static/firmware/bw8051-1/sources.json": "1b8a4734e5845e690bb397a4fe97d6630047f3a49816c77f26ffd4a48f13945e",
      "overlay/scratch-gui/static/firmware/bw8051-1/sources.tar.gz": "b34e4b70109dadeb5086881a814c39039f072142c15dea6396aa4c9c22c3098b",
      "overlay/scratch-gui/static/firmware/bw8051-1/stc_diyclock.LICENSE.txt": "efe24cfeb6bd94aa08ddacec960fdbacd5843eb985fe5c10405432e4b4ad6b4b",
      "overlay/scratch-gui/static/roms/brickwright-manual.provenance.json": "53d4d3a8a7efc62c102ad98abb8f6aa53e73c920b00d683d20d46660e822685b",
      "overlay/scratch-gui/static/roms/cpm-roms.provenance.json": "c31b737800e58b0df69125dd093e3a3038f9307b9ebd49451300f38038306db0",
      "overlay/scratch-gui/static/roms/fe.provenance.json": "72352923da8b16328bef4d245691f46bb2ef4f1567d39d266902b693fd330349",
      "overlay/scratch-gui/static/roms/forth.provenance.json": "96993141fce137d1dd00f6f0456c103f2954e7794f858a604a62465d607715ac",
      "overlay/scratch-gui/static/roms/free-386-bios.provenance.json": "25b55b24c992c5df9779b64c7b4c424e9d5cdf4a1e5aabd24ddef08401bcfd66",
      "overlay/scratch-gui/static/roms/i8086-bios.asm": "9b8af57c2f65b62f971a0f8c43d7d8e6fc5f8251d7677b00a4c6168e411cd6f8",
      "overlay/scratch-gui/static/roms/i8086-bios.bin": "996e0a1d14a9a96747b42dc0b1035544f596586a4f6e7ac77ea888a507412f4c",
      "overlay/scratch-gui/static/roms/i8086-bios.provenance.json": "eb2c99eccd87c5925e772462d61ea8097afddf22b57b77e788453e9e53d36dda",
      "overlay/scratch-gui/static/roms/i8086-blink-demo.bin": "4f9d09331bdf37c606df3ffaf77f6b491e2c4137e9159149bab3836781d2a413",
      "overlay/scratch-gui/static/roms/i8086-cga-demo.bin": "116421c44b680cca41b04d12c7bd6f0f168164bce0bc05d676019ab7adb5b37f",
      "overlay/scratch-gui/static/roms/i8086-cga-gfx-demo.bin": "39fe4f6e277180f59beac2d2613baf2f98c9cf85bdf16c0e9afcefa06ab6a7e1",
      "overlay/scratch-gui/static/roms/i8086-demos.provenance.json": "88747e7ebc69a7f9bf423cc8abbf4d3d35800dea5a7d2ca13374b114395b43ae",
      "overlay/scratch-gui/static/roms/i8086-desk-demo.bin": "51b8940c9c5234b614f670f6899bf99ceb0a0f9b9a42c5424296c4b8bb3eacae",
      "overlay/scratch-gui/static/roms/i8086-ega-demo.bin": "9b35f9e4a4492cbdd32573ae5f727385c25204915de4339229b617e40e21e100",
      "overlay/scratch-gui/static/roms/i8086-hercules-demo.bin": "dd6399cbcce5afa35e197c1d3375da5d0ea7deaa4beeb578646d5467540b698b",
      "overlay/scratch-gui/static/roms/i8086-keyboard-demo.bin": "88d66b132eff501e6401927b7d7ced16b8c2eb840d89f3f2160fa2c735bc1c2b",
      "overlay/scratch-gui/static/roms/i8086-serial-monitor.bin": "6643db131e9b58787cca27f02c60bda7cb6bf0c44620f1f9de829eedd0c763d1",
      "overlay/scratch-gui/static/roms/i8086-timer-demo.bin": "12300cbe5a92295841b424c2bcb4e8e9bb2c0098adc75545ff0cc3dc926c5b69",
      "overlay/scratch-gui/static/roms/i8086-vga-demo.bin": "803cd82a0be9e661c2ad490734ccb8bfca7056c7197f7e9915ce0530fff61f25",
      "overlay/scratch-gui/static/roms/i8086-xt-bios.bin": "996e0a1d14a9a96747b42dc0b1035544f596586a4f6e7ac77ea888a507412f4c",
      "overlay/scratch-gui/static/roms/jim.provenance.json": "7e27623309f894f185bb107f27d9efea4d9fc1baea8c7842195cc93bc768dc2e",
      "overlay/scratch-gui/static/roms/msbasic-6502.provenance.json": "877b177a377571d528c2b81a3369bf2264cdc9d2320000bf43bf27469f074b9c",
      "overlay/scratch-gui/static/roms/tcl.provenance.json": "73bbf995b0d7cbacaf1346e3bb0a7e1c3e18ce435a53872e74603b4f3a3cd364",
      "overlay/scratch-gui/static/roms/ubasic.provenance.json": "80e55a6fb4d1236a3963085ebc0971227fb0f51a62223fdc78664acdf22ddf4b",
      "overlay/scratch-vm/src/extension-support/bundled-upstream-pins.json": "cd4c6b3cfbadcba850579667d90fb48552179e0508c235ae5365d5993d881f66",
      "overlay/scratch-vm/src/extensions/crispstrobe/controller/index.js": "7c29db1a08eefebc11aabe8c602d0f87fdc59521656756c5f2c1607ce7d0df68",
      "packages/scratch-gui/src/lib/bw-matrix/census-snapshot.js": "0caf1c2312f80cf5b71348fee49a2aafdede98e6cfd2083fb4fcf4a67c52714f",
      "scripts/admit-static-provenance.mjs": "07d516dedcc306aca7cb6cd1ab1e4dbcc38b8b917215972c72fba36bdf21decd",
      "scripts/gen-bw-board-census.mjs": "4f8fe5e0e13465e4440cf2042743cb9c80e6f7a3e10e005a343069446f09156b",
      "scripts/gen-i8086-capability-report.mjs": "262b662729ceee428daa773f4b78f621a8c1f6559defe5e53378112e5b0a6260",
      "scripts/gen-language-device-matrix.mjs": "0912a8dea7c35db723bed9377c671a74c4c1c0ce57d91316132c01b6056f08d1",
      "scripts/lib/test-census-reporter.mjs": "b2a6737c63ac84d8cd74fdbe3aac3a7cd6f3708a8baacef79cf2a2982317b6ce",
      "scripts/package-crisplib-circuit.mjs": "eeda486d52ed025476b8a9f394561e21cb57d3ed3c4c73b90a861b3588bafcfd",
      "scripts/spike/vendor-bundles.mjs": "2410ba304fc35ec13f987e760ded19773d86fcc2c156b7191db15c1c850f2467",
      "scripts/sync-bw8051-firmware.mjs": "33f62d5acbd63f9cad0fd0daa8ff14f8f0879dff54725f1fcd4d6483f957278d",
      "scripts/sync-i8086-bios.mjs": "6dbaf9e8f7903956fb34585d73d4a1d3094b1d4bb425e68b0a2906f2dd7dac82",
      "scripts/sync-i8086-demo-roms.mjs": "2f782013c8d4941871326b6dc842c21429e1cda542d144f7e8c95101eccef3b3",
      "test/bundled-extensions-match-upstream.test.mjs": "c6eecc00acea4c6e4ba796c816e19c91483e1288b1fba61a89d9a7ccbce9d170",
      "test/bw-board-census.test.mjs": "79b25e1c7cfb4fbfc5a25acb053279239edb7855ffa0ca20fbe3b4885a07f5cd",
      "test/bw-matrix-doc.test.mjs": "6ddb9734ed87a8ec809d8c8767338f494a866a40566b4b942c9b909feef05e73",
      "test/circuit-preset-roms-resolve.test.mjs": "e0df2f3cc71a0f0c189d3de3452264e9c6b82ff108c571db2408ca0f5a5dfa8d",
      "test/controller-integration.test.mjs": "2f8126653036c9c3364e47096f7692a7e60ca1bf117b658adbe5af5fd9754bcc",
      "test/crisplib-circuit-package.test.mjs": "65676e2f1fd473cb227681fe15062979ab719dd0ba67241369aaae392c4277ba",
      "test/i8086-bios-provenance.test.mjs": "ea40b12c205a35c8fd0afa71ff12ac0c4fa742ac0c5f0277221dabc8a502e71a",
      "test/i8086-bios-source-provenance.test.mjs": "d5f390623e7b07fda9c3232dffc04fde22f23b184ad4fd35a672199c5f397f80",
      "test/i8086-capability-report.test.mjs": "38bab662a03dfef1bca6aeaf68b60f0052eaa8fd8a180aba4395c9cce7729d78",
      "test/overlay-packages-pairs.test.mjs": "70beda28726023a7d794b22728dea0212b49b18bc43cf543cd82ca907af98112",
      "test/static-provenance.test.mjs": "551f35570d96f3566eee33f4f86a9867c2bffa22ef0726fd03e69c694c0b91f7",
      "test/vendor-bundles-targeted.test.mjs": "81ebceeeb000ae67f444739f820d441f092bb0233fc1073edf26dd9daec49f76",
      "vendor-pins.json": "36605f1060f574eb34c1120d2c949918706f868fb08a524078da0884034ff404"
    },
    "completedAt": "2026-12-14T09:40:31.653776+00:00",
    "exitCode": 1,
    "sourceChangesDuringRun": {},
    "tapSha256": "4b9f8688ac276a9b29272268cf0859de41d4698564b71c4888172dfd36dc45a0",
    "censusSha256": "7ee1bdfb500ba4fea8afacf7465e2683d1d2d4728f69d8dc3865e5843a15d2d1",
    "originalInputRecordSha256": "69203f6d5da75299057865d8439444b5b101cf602825f90eddd210694d611102",
    "results": {
      "files": 12,
      "tests": 65,
      "passed": 63,
      "failed": 2,
      "suites": 5,
      "censusEvents": 70,
      "censusPassed": 68,
      "censusFailed": 2,
      "skipped": 0,
      "todo": 0,
      "cancelled": 0
    }
  },
  "publishedArtifacts": {
    "docs/validation/native-app-final-gates-20261214/final-combination/record-generation/bios-check.log": {
      "observedSha256": "0ab8caa865b088ee35360496dcb167d436d02c61daf10cc4cc79d9f54b8247d0",
      "publishedSha256": "fdae9a9f59cab9ac355807f023f59ddf6f60bf3cfa2e3708e07735890922cd6f"
    },
    "docs/validation/native-app-final-gates-20261214/final-combination/record-generation/static-admission.log": {
      "observedSha256": "9025dd160f5ff86d47750775ebb05255162f09bcb765a199d18310398666c553",
      "publishedSha256": "9025dd160f5ff86d47750775ebb05255162f09bcb765a199d18310398666c553"
    },
    "docs/validation/native-app-final-gates-20261214/final-combination/record-generation/demo-check.log": {
      "observedSha256": "2af4a39a1b207bd47903707329ec3c1447596136477ce9979d127beb0185d905",
      "publishedSha256": "2af4a39a1b207bd47903707329ec3c1447596136477ce9979d127beb0185d905"
    },
    "docs/validation/native-app-final-gates-20261214/final-combination/record-generation/demo-record.log": {
      "observedSha256": "2757e56d40ac1ceeab7c6534fe2c08533297e353420f44ec5d6f60df213de087",
      "publishedSha256": "2757e56d40ac1ceeab7c6534fe2c08533297e353420f44ec5d6f60df213de087"
    },
    "docs/validation/native-app-final-gates-20261214/final-combination/record-generation/bw8051-sync.log": {
      "observedSha256": "3f27f2eb6053904e827636506ce4cd8b752a1111210b6473212cb1a768615f42",
      "publishedSha256": "3f27f2eb6053904e827636506ce4cd8b752a1111210b6473212cb1a768615f42"
    },
    "docs/validation/native-app-final-gates-20261214/final-combination/record-generation/bw8051-check.log": {
      "observedSha256": "ad602526f84b4f3c75fe366946a69bea6c69a95174cfcfe55605df9fcc7e26cc",
      "publishedSha256": "ad602526f84b4f3c75fe366946a69bea6c69a95174cfcfe55605df9fcc7e26cc"
    },
    "docs/validation/native-app-final-gates-20261214/final-combination/record-generation/controller-record.log": {
      "observedSha256": "34a3419adc29b541a6120817281bf76ff6d9f1213c3776cf1cf6b8ce01f4fab2",
      "publishedSha256": "076892625bd4ea0a411f524023524f8233c6de4170872395fd6fefc54ee4bc2b"
    },
    "docs/validation/native-app-final-gates-20261214/final-combination/record-generation/board-census.log": {
      "observedSha256": "5f06ec38a239613c0b39ca11008ceb4492499dddf0beae2eccab85467f31cf2f",
      "publishedSha256": "5f06ec38a239613c0b39ca11008ceb4492499dddf0beae2eccab85467f31cf2f"
    },
    "docs/validation/native-app-final-gates-20261214/final-combination/record-generation/capability-report.log": {
      "observedSha256": "6f4c487b320529b3b23bb4ec60b3d32ade1c777ac2d77f75708a19a899a90961",
      "publishedSha256": "6f4c487b320529b3b23bb4ec60b3d32ade1c777ac2d77f75708a19a899a90961"
    },
    "docs/validation/native-app-final-gates-20261214/final-combination/record-generation/language-device-matrix.log": {
      "observedSha256": "8b777a40d85ee0c9d9ab93ddfcc8b1805ff50883939e0c16dd59b892a1a6d070",
      "publishedSha256": "f46f1422ec968da18b691090c27a14559fcfd9ae34ecd402af4405fff01eba44"
    },
    "docs/validation/native-app-final-gates-20261214/final-combination/record-generation/crisplib-record.log": {
      "observedSha256": "4b18674900c40e82297ab1edb713e37b17ca2747a121343c16251d23581dbd71",
      "publishedSha256": "4b18674900c40e82297ab1edb713e37b17ca2747a121343c16251d23581dbd71"
    },
    "docs/validation/native-app-final-gates-20261214/final-combination/record-generation/board-census-check.log": {
      "observedSha256": "644c82fd35575e4695215eec435a3f4b7076ae8c42dc55358f2d4c9535e6f6f3",
      "publishedSha256": "17c855ce36d2c193c59a6eac2ab4b5a45e0e17bb69a9ee1f9fa7bba4cb784340"
    },
    "docs/validation/native-app-final-gates-20261214/final-combination/record-generation/capability-report-check.log": {
      "observedSha256": "de991a63aa824989807d21529d3928a553529d96004cce0fbcb0bc00c2549eef",
      "publishedSha256": "de991a63aa824989807d21529d3928a553529d96004cce0fbcb0bc00c2549eef"
    },
    "docs/validation/native-app-final-gates-20261214/final-combination/record-generation/language-device-matrix-check.log": {
      "observedSha256": "ed3dd3e2e48f077df9d3fed6034682c2777840d0ea2229602b44547c7edd6e10",
      "publishedSha256": "49ce56304d5af98f48388960793ac49dd816a7a60f39ee34a9d6f8fc086a05d9"
    },
    "docs/validation/native-app-final-gates-20261214/final-combination/record-generation/static-admission-check.log": {
      "observedSha256": "352692fd4685626a50ad44d067766306fd34a141a443502c8b26204f4b733086",
      "publishedSha256": "352692fd4685626a50ad44d067766306fd34a141a443502c8b26204f4b733086"
    },
    "docs/validation/native-app-final-gates-20261214/final-combination/record-generation/prior-sparse-source-refusal.log": {
      "observedSha256": "2a4078553c1fb18ce05f7ac959cf0cb0af6b7614214896ddc39b5aa92e7b0c10",
      "publishedSha256": "774012f00bcf8b0d42bfcc5b2379b4a7f79b387653ae2cb98b04fd217aa39121"
    },
    "docs/validation/native-app-final-gates-20261214/final-combination/record-contracts-initial.census.json": {
      "observedSha256": "7ee1bdfb500ba4fea8afacf7465e2683d1d2d4728f69d8dc3865e5843a15d2d1",
      "publishedSha256": "7ba73eb2c8be64b60ee9544aaaa01830c5f77572f3dd9f8e48da38b9fd3e15ab"
    },
    "docs/validation/native-app-final-gates-20261214/final-combination/record-contracts-initial.tap.md": {
      "observedSha256": "4b9f8688ac276a9b29272268cf0859de41d4698564b71c4888172dfd36dc45a0",
      "publishedSha256": "f6edca44e99c731bc67ee8a9d103535db36433113f694a8067ae14944fda72d2",
      "embeddedPayloadSha256": "4b9f8688ac276a9b29272268cf0859de41d4698564b71c4888172dfd36dc45a0",
      "embeddedPayloadBytes": 142026,
      "embeddedPayloadByteOffset": 1715,
      "previousNormalizedPayloadSha256": "fc6944a0e1e0cc791921ed00b811b18b180a310779ea204753f1a2aef3992b25",
      "previousNormalizedPayloadBytes": 141544,
      "publishedBytes": 143746
    },
    "docs/validation/native-app-final-gates-20261214/final-combination/record-generation/crisplib-check.log.md": {
      "observedSha256": "6df58f1fc52d7c3bc7fdcf1656404d29b1e5ca2783981440c7bfe9a714f52f46",
      "publishedSha256": "9762c4a37a35c657460e9f35d7ce196accb4203ec2f9308ebb784f98ccbdfb1c",
      "embeddedPayloadSha256": "6df58f1fc52d7c3bc7fdcf1656404d29b1e5ca2783981440c7bfe9a714f52f46",
      "embeddedPayloadBytes": 568,
      "embeddedPayloadByteOffset": 2847,
      "previousNormalizedPayloadSha256": "8f91b91280f1962057a6ec18fe36bea8411121ad80305c28853fd478da9ad43e",
      "previousNormalizedPayloadBytes": 526,
      "publishedBytes": 3420
    },
    "docs/validation/native-app-final-gates-20261214/final-combination/record-generation/bios-record.log.md": {
      "observedSha256": "ed88b3bcea0a139c637d51934c8a42183c09591b1b404098b45bf4d8ecfdc079",
      "publishedSha256": "6db12242e0840c8702bee8494d5bd1ea8845d07abd1a4dc8e9f0f20db13176d0",
      "embeddedPayloadSha256": "ed88b3bcea0a139c637d51934c8a42183c09591b1b404098b45bf4d8ecfdc079",
      "embeddedPayloadBytes": 961,
      "embeddedPayloadByteOffset": 1683,
      "previousNormalizedPayloadSha256": "ccaa0839e238d0862a4e700d229b1a83c7994b4bc481ca71e42a67c19bd1d1b2",
      "previousNormalizedPayloadBytes": 760,
      "publishedBytes": 2649
    },
    "docs/validation/native-app-final-gates-20261214/final-combination/record-contracts-qualified.tap": {
      "observedSha256": "10cf4acacf6263845283a625bde1c8fe877bf2196bdfcddf60daee75a65d2963",
      "publishedSha256": "c434848b41b497fc229064cc224ab99ebb48cea6a332d9538948f351ffb2f18b"
    },
    "docs/validation/native-app-final-gates-20261214/final-combination/record-contracts-qualified.census.json": {
      "observedSha256": "aefb351ae9ad80220c590bcdb26f7983391b189ce527e49377ad200558e0abe4",
      "publishedSha256": "84b81ecace4d224c4fbe6bf69644c3f46459aff89bfac856d3e5f9e84c9062f2"
    }
  },
  "pathNormalization": "Machine-specific paths were replaced with repository-relative paths or <repo>, <board-source>, <owner-board-source>, <prior-board-source>, and <node> placeholders. Original measured hashes remain unchanged; publishedArtifacts records normalized public hashes separately. Dated Markdown wrappers identified by embeddedPayloadSha256 instead preserve the exact original capture bytes, including machine paths. Their previousNormalizedPayloadSha256 records the replaced path-normalized attachment; publishedSha256 hashes the complete wrapper.",
  "scope": "Canonical Board B-derived records and complete contract executions. The initial result was 63 passing tests, 2 failing tests, and 5 passing suites, corresponding to 68 passes and 2 failures among 70 census events. The initial captures remain unchanged. After the separately reviewed current CrispBASIC consumer-binding repair and final integration, all 65 tests and 5 suites in the same 12 files passed with BW_BOARD_DIR set to exact B and no source changes during the run. These local results do not claim full local VM preparation or hosted Build qualification. observedLocalHead identifies a local observation, not necessarily a reachable published commit.",
  "contractsQualified": {
    "note": "Complete twelve-file rerun after final integration and the separately reviewed current CrispBASIC consumer-binding repair. The initial 68-pass/2-failure run remains unchanged. BW_BOARD_DIR names a full physical checkout at final Board B, enabling the real Git history branch. This is a local record-contract result, not a hosted Build or full local VM-preparation verdict.",
    "startedAt": "2026-12-14T09:53:32.574548+00:00",
    "observedLocalHead": "8345a198ecec7fc1d8b7f71bd101107bb8779636",
    "node": "v24.24.0",
    "command": "node --test --test-concurrency=1 --test-reporter=tap --test-reporter-destination=stdout --test-reporter=./scripts/lib/test-census-reporter.mjs --test-reporter-destination=docs/validation/native-app-final-gates-20261214/final-combination/record-contracts-qualified.census.json test/bw-board-census.test.mjs test/bw-matrix-doc.test.mjs test/i8086-capability-report.test.mjs test/i8086-bios-provenance.test.mjs test/i8086-bios-source-provenance.test.mjs test/circuit-preset-roms-resolve.test.mjs test/static-provenance.test.mjs test/crisplib-circuit-package.test.mjs test/vendor-bundles-targeted.test.mjs test/bundled-extensions-match-upstream.test.mjs test/controller-integration.test.mjs test/overlay-packages-pairs.test.mjs",
    "environment": {
      "BW_BOARD_DIR": "<board-source>"
    },
    "supplierPins": {
      "bw-circuit-ui": "ac8a1d98774287d2abf284420059e7f02f4a38cf",
      "bw-board": "af38f0f266724f9b13e557e9f12afa7bafdeb387"
    },
    "files": [
      "test/bw-board-census.test.mjs",
      "test/bw-matrix-doc.test.mjs",
      "test/i8086-capability-report.test.mjs",
      "test/i8086-bios-provenance.test.mjs",
      "test/i8086-bios-source-provenance.test.mjs",
      "test/circuit-preset-roms-resolve.test.mjs",
      "test/static-provenance.test.mjs",
      "test/crisplib-circuit-package.test.mjs",
      "test/vendor-bundles-targeted.test.mjs",
      "test/bundled-extensions-match-upstream.test.mjs",
      "test/controller-integration.test.mjs",
      "test/overlay-packages-pairs.test.mjs"
    ],
    "sourceSha256": {
      "docs/VENDORING-REGIME.md": "7f4d26e41985201325796b00d5284ddc5333ce499c91fe83525563d10d935d9c",
      "docs/generated/I8086-CAPABILITY-REPORT.md": "b8099f5e9d1cca50ea3d61e41a7120ce9ff806a3ace92550a3971d8921515e6b",
      "docs/generated/LANGUAGE-DEVICE-MATRIX.md": "817d6f1ba459d6866dd3cefce1a108b141b90ffd74477fdaca0b0f382193d605",
      "docs/generated/bw-board-census.json": "a8f08f758457a862b4eb2edbfda7a4109cd6a0105b5bb62f0ffde52940938fa8",
      "overlay/scratch-gui/src/lib/bw-matrix/census-snapshot.js": "0caf1c2312f80cf5b71348fee49a2aafdede98e6cfd2083fb4fcf4a67c52714f",
      "overlay/scratch-gui/static/ack-circuit/manifest.json": "c464806ed87950d2584b0587bee18423f65487cebfa0b7c8a4963f4bc998e8b9",
      "overlay/scratch-gui/static/dos/msdos200-base.provenance.json": "0f21493c4795c4f210d2315e3cf610c0ded27192d61373a1f3e6b174301e7d87",
      "overlay/scratch-gui/static/firmware/bw8051-1/ElectronicHourGlassKit.LICENSE.txt": "558e4555da717b3faaece8aab5baca30aea486363f34acd3dc7c8b8df24b0445",
      "overlay/scratch-gui/static/firmware/bw8051-1/README.md": "ca8119c6ad7e4b1ed51cbddcde6a19af2bee75ed13db5d3848e31d34d3a3ea79",
      "overlay/scratch-gui/static/firmware/bw8051-1/STC15lib.LICENSE.txt": "c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4",
      "overlay/scratch-gui/static/firmware/bw8051-1/build-manifest.json": "05e1bed87c170c0aacba39d1e72607f362996504f2586243efc54724fda24861",
      "overlay/scratch-gui/static/firmware/bw8051-1/clock-mod4.hex": "c3dcf4e426abdebe07996fcb160e38b40d04e56aed1364360b7cb2285a5240bc",
      "overlay/scratch-gui/static/firmware/bw8051-1/clock-mod4.json": "d7bc0a3d0656e8297dfc7499140ce55feefa6d5de5288f9ea025220d8b90ae9d",
      "overlay/scratch-gui/static/firmware/bw8051-1/hourglass-stage2.hex": "ca45fa98824dfe769222f6744f8ae3613e8a356ef56f5e7afb347835312a5798",
      "overlay/scratch-gui/static/firmware/bw8051-1/hourglass-stage2.json": "a5c6361e6b4b539d66132d55bd45199e80a746624a2be3d0c4695f0ec16afed9",
      "overlay/scratch-gui/static/firmware/bw8051-1/manifest.json": "54f99630eb49f559db962eaa57bbaf2a1b3592b32559e596fc0c5730cd92fce2",
      "overlay/scratch-gui/static/firmware/bw8051-1/sources.json": "1b8a4734e5845e690bb397a4fe97d6630047f3a49816c77f26ffd4a48f13945e",
      "overlay/scratch-gui/static/firmware/bw8051-1/sources.tar.gz": "b34e4b70109dadeb5086881a814c39039f072142c15dea6396aa4c9c22c3098b",
      "overlay/scratch-gui/static/firmware/bw8051-1/stc_diyclock.LICENSE.txt": "efe24cfeb6bd94aa08ddacec960fdbacd5843eb985fe5c10405432e4b4ad6b4b",
      "overlay/scratch-gui/static/roms/brickwright-manual.provenance.json": "53d4d3a8a7efc62c102ad98abb8f6aa53e73c920b00d683d20d46660e822685b",
      "overlay/scratch-gui/static/roms/cpm-roms.provenance.json": "c31b737800e58b0df69125dd093e3a3038f9307b9ebd49451300f38038306db0",
      "overlay/scratch-gui/static/roms/fe.provenance.json": "72352923da8b16328bef4d245691f46bb2ef4f1567d39d266902b693fd330349",
      "overlay/scratch-gui/static/roms/forth.provenance.json": "96993141fce137d1dd00f6f0456c103f2954e7794f858a604a62465d607715ac",
      "overlay/scratch-gui/static/roms/free-386-bios.provenance.json": "25b55b24c992c5df9779b64c7b4c424e9d5cdf4a1e5aabd24ddef08401bcfd66",
      "overlay/scratch-gui/static/roms/i8086-bios.asm": "9b8af57c2f65b62f971a0f8c43d7d8e6fc5f8251d7677b00a4c6168e411cd6f8",
      "overlay/scratch-gui/static/roms/i8086-bios.bin": "996e0a1d14a9a96747b42dc0b1035544f596586a4f6e7ac77ea888a507412f4c",
      "overlay/scratch-gui/static/roms/i8086-bios.provenance.json": "eb2c99eccd87c5925e772462d61ea8097afddf22b57b77e788453e9e53d36dda",
      "overlay/scratch-gui/static/roms/i8086-blink-demo.bin": "4f9d09331bdf37c606df3ffaf77f6b491e2c4137e9159149bab3836781d2a413",
      "overlay/scratch-gui/static/roms/i8086-cga-demo.bin": "116421c44b680cca41b04d12c7bd6f0f168164bce0bc05d676019ab7adb5b37f",
      "overlay/scratch-gui/static/roms/i8086-cga-gfx-demo.bin": "39fe4f6e277180f59beac2d2613baf2f98c9cf85bdf16c0e9afcefa06ab6a7e1",
      "overlay/scratch-gui/static/roms/i8086-demos.provenance.json": "88747e7ebc69a7f9bf423cc8abbf4d3d35800dea5a7d2ca13374b114395b43ae",
      "overlay/scratch-gui/static/roms/i8086-desk-demo.bin": "51b8940c9c5234b614f670f6899bf99ceb0a0f9b9a42c5424296c4b8bb3eacae",
      "overlay/scratch-gui/static/roms/i8086-ega-demo.bin": "9b35f9e4a4492cbdd32573ae5f727385c25204915de4339229b617e40e21e100",
      "overlay/scratch-gui/static/roms/i8086-hercules-demo.bin": "dd6399cbcce5afa35e197c1d3375da5d0ea7deaa4beeb578646d5467540b698b",
      "overlay/scratch-gui/static/roms/i8086-keyboard-demo.bin": "88d66b132eff501e6401927b7d7ced16b8c2eb840d89f3f2160fa2c735bc1c2b",
      "overlay/scratch-gui/static/roms/i8086-serial-monitor.bin": "6643db131e9b58787cca27f02c60bda7cb6bf0c44620f1f9de829eedd0c763d1",
      "overlay/scratch-gui/static/roms/i8086-timer-demo.bin": "12300cbe5a92295841b424c2bcb4e8e9bb2c0098adc75545ff0cc3dc926c5b69",
      "overlay/scratch-gui/static/roms/i8086-vga-demo.bin": "803cd82a0be9e661c2ad490734ccb8bfca7056c7197f7e9915ce0530fff61f25",
      "overlay/scratch-gui/static/roms/i8086-xt-bios.bin": "996e0a1d14a9a96747b42dc0b1035544f596586a4f6e7ac77ea888a507412f4c",
      "overlay/scratch-gui/static/roms/jim.provenance.json": "7e27623309f894f185bb107f27d9efea4d9fc1baea8c7842195cc93bc768dc2e",
      "overlay/scratch-gui/static/roms/msbasic-6502.provenance.json": "877b177a377571d528c2b81a3369bf2264cdc9d2320000bf43bf27469f074b9c",
      "overlay/scratch-gui/static/roms/tcl.provenance.json": "73bbf995b0d7cbacaf1346e3bb0a7e1c3e18ce435a53872e74603b4f3a3cd364",
      "overlay/scratch-gui/static/roms/ubasic.provenance.json": "80e55a6fb4d1236a3963085ebc0971227fb0f51a62223fdc78664acdf22ddf4b",
      "overlay/scratch-vm/src/extension-support/bundled-upstream-pins.json": "cd4c6b3cfbadcba850579667d90fb48552179e0508c235ae5365d5993d881f66",
      "overlay/scratch-vm/src/extensions/crispstrobe/controller/index.js": "7c29db1a08eefebc11aabe8c602d0f87fdc59521656756c5f2c1607ce7d0df68",
      "packages/scratch-gui/src/lib/bw-matrix/census-snapshot.js": "0caf1c2312f80cf5b71348fee49a2aafdede98e6cfd2083fb4fcf4a67c52714f",
      "scripts/admit-static-provenance.mjs": "07d516dedcc306aca7cb6cd1ab1e4dbcc38b8b917215972c72fba36bdf21decd",
      "scripts/gen-bw-board-census.mjs": "4f8fe5e0e13465e4440cf2042743cb9c80e6f7a3e10e005a343069446f09156b",
      "scripts/gen-i8086-capability-report.mjs": "262b662729ceee428daa773f4b78f621a8c1f6559defe5e53378112e5b0a6260",
      "scripts/gen-language-device-matrix.mjs": "0912a8dea7c35db723bed9377c671a74c4c1c0ce57d91316132c01b6056f08d1",
      "scripts/lib/test-census-reporter.mjs": "b2a6737c63ac84d8cd74fdbe3aac3a7cd6f3708a8baacef79cf2a2982317b6ce",
      "scripts/package-crisplib-circuit.mjs": "eeda486d52ed025476b8a9f394561e21cb57d3ed3c4c73b90a861b3588bafcfd",
      "scripts/spike/vendor-bundles.mjs": "2410ba304fc35ec13f987e760ded19773d86fcc2c156b7191db15c1c850f2467",
      "scripts/sync-bw8051-firmware.mjs": "33f62d5acbd63f9cad0fd0daa8ff14f8f0879dff54725f1fcd4d6483f957278d",
      "scripts/sync-i8086-bios.mjs": "6dbaf9e8f7903956fb34585d73d4a1d3094b1d4bb425e68b0a2906f2dd7dac82",
      "scripts/sync-i8086-demo-roms.mjs": "2f782013c8d4941871326b6dc842c21429e1cda542d144f7e8c95101eccef3b3",
      "test/bundled-extensions-match-upstream.test.mjs": "c6eecc00acea4c6e4ba796c816e19c91483e1288b1fba61a89d9a7ccbce9d170",
      "test/bw-board-census.test.mjs": "79b25e1c7cfb4fbfc5a25acb053279239edb7855ffa0ca20fbe3b4885a07f5cd",
      "test/bw-matrix-doc.test.mjs": "6ddb9734ed87a8ec809d8c8767338f494a866a40566b4b942c9b909feef05e73",
      "test/circuit-preset-roms-resolve.test.mjs": "e0df2f3cc71a0f0c189d3de3452264e9c6b82ff108c571db2408ca0f5a5dfa8d",
      "test/controller-integration.test.mjs": "2f8126653036c9c3364e47096f7692a7e60ca1bf117b658adbe5af5fd9754bcc",
      "test/crisplib-circuit-package.test.mjs": "65676e2f1fd473cb227681fe15062979ab719dd0ba67241369aaae392c4277ba",
      "test/i8086-bios-provenance.test.mjs": "ea40b12c205a35c8fd0afa71ff12ac0c4fa742ac0c5f0277221dabc8a502e71a",
      "test/i8086-bios-source-provenance.test.mjs": "d5f390623e7b07fda9c3232dffc04fde22f23b184ad4fd35a672199c5f397f80",
      "test/i8086-capability-report.test.mjs": "38bab662a03dfef1bca6aeaf68b60f0052eaa8fd8a180aba4395c9cce7729d78",
      "test/overlay-packages-pairs.test.mjs": "70beda28726023a7d794b22728dea0212b49b18bc43cf543cd82ca907af98112",
      "test/static-provenance.test.mjs": "551f35570d96f3566eee33f4f86a9867c2bffa22ef0726fd03e69c694c0b91f7",
      "test/vendor-bundles-targeted.test.mjs": "81ebceeeb000ae67f444739f820d441f092bb0233fc1073edf26dd9daec49f76",
      "vendor-pins.json": "36605f1060f574eb34c1120d2c949918706f868fb08a524078da0884034ff404"
    },
    "completedAt": "2026-12-14T09:53:35.432988+00:00",
    "exitCode": 0,
    "sourceChangesDuringRun": {},
    "tapSha256": "10cf4acacf6263845283a625bde1c8fe877bf2196bdfcddf60daee75a65d2963",
    "censusSha256": "aefb351ae9ad80220c590bcdb26f7983391b189ce527e49377ad200558e0abe4",
    "originalInputRecordSha256": "1c1763133e6bec17f29e420e69a44d8a5081581aaa05d67f0acef309e7aed28a",
    "results": {
      "files": 12,
      "tests": 65,
      "passed": 65,
      "failed": 0,
      "suites": 5,
      "censusEvents": 70,
      "censusPassed": 70,
      "censusFailed": 0,
      "skipped": 0,
      "todo": 0,
      "cancelled": 0
    },
    "sourceChangesSinceInitial": {
      "overlay/scratch-gui/static/ack-circuit/manifest.json": {
        "initial": "060175a1b56ccab389ac8311c4f46cdddc4cf57a282d3097641a6d964687d7c0",
        "qualified": "c464806ed87950d2584b0587bee18423f65487cebfa0b7c8a4963f4bc998e8b9"
      }
    }
  },
  "afterSha256Scope": "afterSha256 and changedArtifacts describe the end of initial Board generation, before the separately owned consumer-binding repair and final integration. contractsQualified.sourceSha256 records the later executed input identities.",
  "qualificationBoundary": "The partial local GUI installation does not establish full VM preparation. Unchanged hosted Build and production preparation must perform the complete npm and VM setup before merge.",
  "countInterpretation": "TAP test/pass counts exclude the five suite events; censusEvents/censusPassed include them. Earlier explanatory metadata used census-event counts under tests/passed labels. The corrected labels do not change either original TAP or census measurement.",
  "consumerBindingResolution": {
    "evidence": "docs/validation/native-app-final-gates-20261214/final-combination/record-generation/crisplib-check.log.md",
    "publishedSha256": "9762c4a37a35c657460e9f35d7ce196accb4203ec2f9308ebb784f98ccbdfb1c",
    "scope": "The separately reviewed correction changes only the current CrispBASIC consumer revision. It preserves all 24 asset inventory entries and their hashes, every other producer field, ABI, toolchain, and the unchanged compiler/Wasm trees. The dated narrative retains the initial failure and exact consumer-source proof. The complete qualified contract run is recorded separately above."
  }
}
```
