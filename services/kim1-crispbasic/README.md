# Expanded KIM-1 BASIC compiler

The service compiles the vendored CrispBASIC dialect and links it with the
vendored cc65 recipe for expanded KIM-1. Install cc65 and run from a Brickwright
checkout with Node.js 22 or later.

```sh
BW_KIM1_EDITOR_ORIGINS=http://127.0.0.1:4198 node services/kim1-crispbasic/server.mjs
```

Set `BW_CRISPBASIC_KIM1_ENDPOINT` when building the editor. For a local
preview use `http://127.0.0.1:8838/compile/kim1`. The service binds to
loopback. Set `BW_KIM1_PORT` to change the port and `CL65` to choose another
cc65 executable. Allow the applicable editor origins explicitly. macOS Tauri
uses `tauri://localhost`.

The route expects a JSON POST with `contract: 1` and the BASIC `source`.
It returns `contract: 1`, `target: "kim1"` and the Intel HEX `hex`.
The shared service accepts at most one build at a time and cancels work on
disconnect or deadline. The linker and app validate the image in expanded
RAM at `$2000–$3BFF`. Brickwright launches the image through its monitor and
displays the terminal in Controller.

Run the end-to-end editor check against a configured build and a shared
Chromium installation.

```sh
node scripts/verify-code-kim1-basic.mjs http://127.0.0.1:4198/basic-kim1-run/ http://127.0.0.1:8838/compile/kim1
```

## Linux deployment

The [systemd unit](brickwright-kim1-compiler.service) runs the existing BASIC
service on loopback. Install Node.js 22 or later and the system `cc65` package.
From the exact Brickwright commit used for the editor build, stage the service
and the vendored compiler in a new, empty release directory owned by root.

```sh
set -euo pipefail
release_dir="/opt/brickwright-kim1-compiler-$(git rev-parse --short=12 HEAD)"
sudo mkdir -m 0755 "$release_dir"
git archive HEAD packages/crisp-basic services/basic-firmware-server.mjs \
  services/basic-firmware-compiler-worker.mjs services/kim1-crispbasic |
  sudo tar -xf - -C "$release_dir"
```

Create `/etc/brickwright/kim1-compiler.env` with
`BW_KIM1_EDITOR_ORIGINS` set to the comma-separated origins that serve the
editor. Include `tauri://localhost` for macOS desktop builds and add any other
WebView origins observed for the distribution. An origin contains the scheme,
host, and optional port, with no trailing slash. The default service port is
8838. Set `BW_KIM1_PORT` when sharing the host with an existing service on that
port.

```sh
sudo ln -sT "$release_dir" /opt/brickwright-kim1-compiler
sudo install -m 0644 services/kim1-crispbasic/brickwright-kim1-compiler.service \
  /etc/systemd/system/brickwright-kim1-compiler.service
sudo systemctl daemon-reload
sudo systemctl enable --now brickwright-kim1-compiler.service
```

The service account has a private temporary directory for compiler work. The
unit keeps the installed code read-only and allows network connections only on
loopback. Route the exact HTTPS path `/compile/kim1` through the existing reverse
proxy to `http://127.0.0.1:8838/compile/kim1`. On Apache, include the
[route configuration](apache-proxy.conf) inside the TLS virtual host before
any catch-all proxy route and verify with `apachectl configtest`. Use the same
backend port as `BW_KIM1_PORT` when you override the default. Forward the
browser's `Origin` header, allow OPTIONS and POST, and give requests up to 70
seconds. Set `BW_CRISPBASIC_KIM1_ENDPOINT` in the editor build to that complete
HTTPS URL.
The service's origin allowlist controls browser access. Use the existing
reverse proxy for public request rate limiting.

Run the end-to-end editor check with the deployed editor and endpoint URLs.
For an upgrade, stage the new revision in its own directory, replace the
`/opt/brickwright-kim1-compiler` symlink, and restart the unit. Keep the prior
directory until the new
revision passes the editor check so you can switch back if needed.

## Vercel staging

On Linux, use the script below to prepare a new standalone Vercel project
directory from the checked-out Brickwright commit. It verifies the Ubuntu
amd64 cc65 package by SHA-256, preserves its copyright notice, and includes
the compiler worker and the KIM-1 linker inputs. Staging uses `curl`,
`sha256sum`, and `dpkg-deb`.

```sh
services/kim1-crispbasic/stage-vercel.sh /tmp/brickwright-kim1-vercel
node scripts/verify-kim1-vercel.mjs /tmp/brickwright-kim1-vercel
```

The function exposes `/compile/kim1` with the same JSON contract as the
Linux service. Configure `BW_KIM1_EDITOR_ORIGINS` for the intended editor
and WebView origins. Set `BW_CRISPBASIC_KIM1_ENDPOINT` to the verified
deployment's HTTPS `/compile/kim1` URL when building the editor. Apply any
public request limits at the Vercel project before enabling release builds.
The function uses request cancellation to stop the compiler on disconnect.
