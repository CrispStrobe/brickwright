# Linux x86-64 desktop SDK installation

The development SDK from [fc64869](https://github.com/CrispStrobe/crispbasic/commit/fc64869df80767127c2fe24840ecfe6c8f9f9efa) passed two checkout-free installations on Debian 13.7 x86-64. Two packaging runs from this source and the same runtime pack produced identical archives. The archive contained 109 checksummed payload files, plus the checksum list.

| Input | Identity |
| --- | --- |
| Source tree | `19f7be4913614334ba842b26a8bc2b9bd4275cda` |
| SDK | `0.1.0-dev.8`, 2,843,973 bytes |
| Archive SHA-256 | `fe6d2725056a6a217fae174331c2de2c1309c6af7455e029376f33f84441aba5` |
| BBCSDL | `6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f` |
| SDL runtime receipt SHA-256 | `2320a021ddb306669ee77d0cf4de3fb64c4512eed9522c3e85900f0b44bc0fd9` |
| OS and toolchain | Debian 13.7, Linux 6.18.64, glibc 2.41, Node 24.22.3. Separate runs used GCC 14.2.0 and Clang 19.1.7. |
| Packaged ELF requirement | Highest imported glibc version across the shipped ELF files was `GLIBC_2.38`. Debian 13.7 with glibc 2.41 is the tested system. Running this archive on an older distribution requires an independent replay with its complete system libraries. |

The [GCC run](gcc.json) and [Clang run](clang.json) each record the archive, compiler, verifier, source and executable hashes, required ELF sonames and glibc symbol versions. The [runtime receipt](runtime.json) records the eight local build inputs, all redistributed SDL objects, and each notice. The runtime used Debian's SDL 2.32.4+dfsg-1, SDL_ttf 2.24.0+dfsg-2 and SDL_net 2.2.0+dfsg-3.

## Execution

Bubblewrap supplied a fresh filesystem view, temporary home, empty working directory and writable temporary storage. It mounted the host system libraries and tools, OS identity, device and process filesystems, a Node executable, the archive, standalone verifier and a receipt directory. The test masked the host SDL2 library, and the host had no system SDL_ttf or SDL_net. The Clang replay also mounted its external compiler and headers. The source checkout and original runtime build directory were absent from both views.

The verifier checked the supplied archive digest, extracted it, moved the installation to `Relocated SDK München` and checked every installed payload. From a separate user project, it ran these checks with both C compilers.

| Operation | Observed result |
| --- | --- |
| Compile a fresh BASIC loop and run the native ELF | `edited=28\r\n`, empty stderr, exit 0 |
| Bundle the edited source using the CLI's installed default SDL pack and run with an empty PATH | `edited=28\r\n`, empty stderr, exit 0 |
| Run the prebuilt SDL application with an empty PATH | `Hello, CrispBASIC!\r\nThe answer is 42\r\n`, empty stderr, exit 0 |
| Recompile to the same path with a missing C compiler | `toolchain-unavailable`, exit 1, previous native executable SHA-256 preserved |
| Inspect the temporary directory after the runs | Empty |

The [integrity tests](../../tests/linux-x64-install-integrity.test.mjs) also rejected an old receipt, a modified builder digest, a damaged license notice and a runtime marked for the wrong CPU even after its payload hash was updated. Each failed restaging preserved the prior archive. The verifier rejected a wrong archive digest and an internally modified BASIC file.

Follow the [install and build instructions](../../docs/linux-x64-install.md) to produce an archive. On a second Linux host, copy the archive and the verifier from its source commit and pass the producer's digest:

```sh
node verify-linux-x64-install.mjs --archive crispbasic-linux-x64.tar.gz \
  --sha256 "$expected_digest" --output receipt.json
```

For a PR selected for compiler qualification, the SDL workflow runs the same verifier on a fresh Ubuntu 24.04 container, using the archive built for that PR's tested merge commit. GitHub Releases and the other desktop architectures have separate acceptance records.
