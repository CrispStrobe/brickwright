# logoc browser compiler package

This directory contains the CrispLogo compiler, logoc, built for WebAssembly
with Emscripten. Import compiler/compile-logo.mjs and call

    const source = await compileLogo(logoText, {profile: 'c89', filename: 'lesson.lgo'});

The profile is c89 (the compact console subset), c99 or js. Each call starts
a dedicated module worker, writes the Logo file into that worker's in-memory
filesystem, runs logoc with --target PROFILE and returns the generated source.
The worker is terminated after every job, on cancellation through an
AbortSignal, or at the deadline (timeoutMs, default 10 seconds). Logo outside
the selected profile is refused with logoc's own FILE:LINE:COLUMN diagnostic.
The same module runs in browsers and in Node through worker_threads.

The package compiles; it does not build or run the generated program. Compact
C89 output is intended for a C89 compiler such as the Amsterdam Compiler Kit.
See docs/COMPACT-C89.md in the source repository for the accepted subset.

compiler/build.json records the compilation source, the Emscripten version,
the link options and the output hashes. manifest.json binds those files to
this archive. Neither file is a signed attestation. Authenticate the whole
archive against the SHA-256 in a separately trusted release or qualification
record.

Notices for the Logo sources, the Emscripten runtime and the linked C library
and compiler builtins are in licenses/.

Source: https://github.com/CrispStrobe/CrispLogo
