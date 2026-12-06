# Pascal-P6 native reference

Two small programs exercise the Linux x86-64 route selected for BW-ENG-02. `scoped.pas` passes a bounded array by reference to a nested procedure and reads its multiplier on standard input. `lesson.pas` imports a separately authored Pascaline module, `factors.pas`. These files are editable inputs to the actual Pascal-P6 compiler.

## Replay

On Linux x86-64 with glibc 2.29 or later, use Python 3.9+, Git and GCC. From Brickwright:

```sh
git clone --no-checkout --filter=blob:none https://github.com/samiam95124/Pascal-P6.git p6-src
git -C p6-src fetch --depth=1 origin 8dff319af35c2a4c54a7c275ba89d36985ae2c22
python3 services/pascal-variants/p6/verify-native.py --source p6-src > p6-results.json
```

The script reads the pinned Git objects into a temporary directory. It takes the compiler (`pcom`) and the intermediate interpreter/assembler (`pint`) from the upstream `hosts/linux/x86/bit64/glibc2.29` bootstrap. GCC builds the console C machine from `source/cmach/cmach.c` and `mpb64.inc` for the 64-bit little-endian model. The source declares 16,777,215 bytes of program store and 2,097,152 bytes of definedness flags. These are the two array sizes, excluding other process memory. The build corrects one C loop bound discovered by GCC in the pilot: the array has `MAXDEF` elements and indices stop at `MAXDEF - 1`.

Each source is compiled independently to a text `.p6` intermediate. Place the module's intermediate before the caller's, then use `pint` to execute that combined file or assemble a `.p6o` machine deck for `cmach`. The replay requires the expected guest output on both paths. It also checks source file and line records for each unit and records the input, intermediate and deck sizes and SHA-256 digests. The intermediate contains the absolute authored-file path. The receipt gives the raw digest and a second digest after replacing only the source-location record’s path with the authored basename. The replay compares the latter for the unchanged module when the caller moves and changes, and for the unchanged caller when the module body changes.

| Input | Result required by the replay |
| --- | --- |
| Nested procedures, array `[6, 8]`, stdin `7` | `42 56` |
| Edit the first element to `9` | `63 56` |
| Module computes `6 * 7` | `42` |
| Edit only the caller to pass `8` | `48` |
| Edit only the module to add one to the product | `43` |
| Remove the imported module source | `lesson.pas` line 2, error 264, “External file not found” |
| Use an undeclared identifier in the module body | `factors.pas` line 4, error 104, “Identifier not declared” |
| Reverse the intermediate link order | Assembler reports “Module not present”; discard any partial deck |

## Source rebuild of the Pascal tools

For a second independent run on Linux x86-64 with glibc 2.38 or later, install GCC and the development libraries for FluidSynth, GLib, ALSA and OpenSSL. Run:

```sh
python3 services/pascal-variants/p6/verify-native.py --source p6-src --rebuild-tools > p6-rebuilt.json
```

This mode restores the pinned Pascal source and native libraries to a clean temporary directory. The upstream `glibc2.38` build driver, compiler seed and AMD64 code generator build both `source/pcom.pas` and `source/pint.pas`. The newly built Pascal compiler compiles every example, and the newly built interpreter runs and assembles each intermediate. Each case must reproduce the original reference deck and normalized intermediate hashes. The C machine also executes each new deck. P6's host runtime objects and native support archives come from the pinned bootstrap checkout. Building those archives from source or redistributing them requires a separate inventory.

## Evidence and remaining work

The [local receipt](native-reference.json) records all five successful cases on both the intermediate interpreter and the rebuilt C machine. The two scoped programs produced 7,180-byte decks. The original module and caller edit each produced 5,044-byte decks with different digests, and the module-body edit produced 5,090 bytes. Both diagnostics matched the named authored file and line. Reversing the units produced a load diagnostic even though the assembler returned success. This replay includes the corrected C loop bound. CI uploads its own complete receipt as `pascal-p6-native`.

The [clean source-rebuild receipt](source-rebuilt-reference.json) records the bootstrap hashes, source and library Git objects, the 7,839,128-byte compiler and 3,696,432-byte interpreter, and the five matching application decks. Repeating the upstream-binary replay in a new temporary directory also reproduced all five decks and normalized unit digests. The local source build ran the compiler and interpreter builds sequentially. On this Debian host the runtime packages supplied versioned shared libraries; a private linker search directory supplied the conventional names for FluidSynth, GLib and ALSA. CI installs the corresponding development packages. The native executables carry build-location-dependent information. The reference comparisons cover the application decks and instructions. A browser runtime for edited P6 source, a Code-tab profile and a distributable application remain independent work.

The checkout also pins `amitk` at `afb982d7c0313faabd5123dd1f49492e755739f8` and Pascal-P5 at `f730c1c03de861dfcf1a88c7b320268c3a456bcc`. This console reference checks those gitlinks and consumes no submodule files. Upstream's compiler and interpreter source headers describe the original Pascal-P4 code as public domain and Scott A. Franco's changes as BSD-2-Clause. The C machine carries the BSD-2-Clause notice. The upstream binaries are build-host inputs to this replay. Review their linked dependencies before proposing redistribution. [Upstream source and license](https://github.com/samiam95124/Pascal-P6/tree/8dff319af35c2a4c54a7c275ba89d36985ae2c22)
