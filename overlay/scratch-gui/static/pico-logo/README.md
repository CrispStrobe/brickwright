# Pico Logo standalone browser package

Serve this directory through a local HTTP server and open index.html:

    python3 -m http.server 8000 --bind 127.0.0.1

The complete runtime is local. No CDN, remote package download, external
fonts, artwork, inherited games or firmware filesystem image is required.
Keep the directory intact; loading via file:// is not supported. Offline
means a locally served complete package without access to the Internet;
this package does not install a service worker or promise browser caching.

This is the CL03 standalone interpreter harness. Logo runs in an owned Web
Worker. Stop terminates and retires that worker. Disposal retires the owner.
Source/input, console bytes, turtle events and worker messages have separate
limits. The interface displays source errors and draws the initial
single-turtle graphics subset.

It is not a Logo compiler or the Brickwright integration. Unsupported
graphics, asynchronous interactive input, sound, filesystem access and
firmware/device operation retain their separate roadmap milestones.

The runtime is built with pinned Emscripten 4.0.23. runtime/build.json
records compiler/source inputs, build flags and generated output hashes.
manifest.json binds those files to the exact browser files in this archive.
Its source identity describes the packaging checkout; runtime/build.json
describes the compilation checkout. Different revisions are legitimate only
when the recorded compilation input bytes still match. Neither JSON file is
a signed attestation. Authenticate the whole archive against the SHA-256 in
a separately trusted release or qualification record. Self-consistency alone
does not establish who built or reviewed a package.

Runtime notices are in licenses/. Emscripten's compiler, LLVM toolchain,
Python, Node and the test browser are build/test tools; their executables
are not distributed in this archive. Generated Emscripten loader/runtime
code and linked C library/compiler builtins are redistributed and have their
own preserved notices. The application and original example use MIT.
The portable math notice collection includes optional functions the linker
may remove; complete notice inclusion is not a claim that they all execute.

Portable additions: Copyright 2026 CrispStrobe contributors, under MIT.
Source: https://github.com/CrispStrobe/pico-logo
Upstream: https://github.com/BlairLeduc/pico-logo
