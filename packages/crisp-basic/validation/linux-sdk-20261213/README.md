# Linux desktop SDK installation replay

Both developer SDKs were staged twice from CrispBASIC `98cd52d`.
Each architecture produced identical archives on both attempts. The
standalone verifier unpacked each archive into `Relocated SDK München`
and checked all 144 payload files and 12 redistribution notices.

| Target and execution | Ubuntu and libc | Compiler | Archive SHA-256 |
|---|---|---|---|
| [Native x86-64](linux-x64-gcc.json) and [Clang repeat](linux-x64-clang.json) | Ubuntu 24.04, glibc 2.39 | GCC 13.3 and Clang 18.1 | `ca2abb7c8ed49fdba17812a5826603410d3506024df7208deedbe0302d89ec17` |
| [AArch64 under QEMU user-mode](linux-arm64-qemu-gcc.json) | Ubuntu 24.04, glibc 2.39 | AArch64 GCC 13.3 | `849f5ef812cd4942826d2bb07be1ddf61359e59d53a7cab1b6b858ba01483d50` |

The verifier compiled edited BASIC with the installed CLI, ran the native
executable and then packaged and ran the same source through SDL. The
prebuilt SDL sample also ran. Both SDL runs used an empty PATH. The
relocated CLI returned the expected error for a missing C compiler and
preserved the previous executable. The highest imported glibc symbol
version in either archive was 2.38.

Bubblewrap supplied an offline filesystem with the archive, standalone
verifier, Node and the system tools and libraries. It hid the source
checkout and original runtime build directory. The x86-64 replay
masked the host SDL2 object, and the final AArch64 replay masked SDL2,
SDL2_ttf and SDL2_net. The AArch64 replay used an Ubuntu userspace with
ARM64 Node, GCC, binutils and libc. The SDL runtime was cross-built with
the same Ubuntu ARM64 packages and the pinned BBCSDL commit
`6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f`.

All eight integrity cases passed on each architecture. The controls
rejected wrong-CPU binaries with updated digests, corrupt files, an
altered embedded runtime receipt and a mismatched host selection.
Failed staging preserved the previously written archive.

Native ARM64 execution and download verification from a published SDK
release remain open. The [manual workflow](../../.github/workflows/linux-desktop-sdk.yml)
selects one native Linux runner for that check.

The shared release helper at `aaf13a2` also passed on native Ubuntu x64 with
GCC using the sealed x64 SDL runtime from this replay. It produced identical
archives, passed all eight integrity cases and verified the relocated install
offline. The install receipt recorded the helper's source commit and archive
SHA-256 `413b1a052e082bed519325a1a7f3583c669dd6f4416d96bae27093424822f315`.

A local replay of the release assembly combined the 18 published dev.11
assets with both SDKs from `98cd52d`, their two install receipts and the
shared verifier. All 23 checksum entries were unique and matched the staged
files. The original 18 assets retained their published checksums. A hosted
release dry run still needs to exercise artifact transfer between runners.
