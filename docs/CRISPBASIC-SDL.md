# CrispBASIC graphics in Controller

On Scratch Stage, select **CrispBASIC · SDL (Controller)** in Code. Use
**… → Open compiled Wasm…** to open an application built by the CrispBASIC
compiler for `wasm32-wasi` or `wasm32-brickwright`. On an isolated web build,
press **Start** in Controller to stream output into the full SDL renderer.
**Stop** cancels the Wasm worker. A finished drawing stays visible until the
display is replaced or closed.

On platforms without cross-origin isolation, compiled applications that emit
VDU bytes can use the existing Controller VDU display. Applications that
require SDL graphics queries need the isolated viewer.

```sh
node packages/crisp-basic/bin/crispbasic.mjs compile \
  packages/crisp-basic/examples/compiler/live-graphics.bas \
  --target wasm32-wasi -o live-graphics.wasm
```

In **Code**, select **Scratch Stage**, open BASIC, and choose
**CrispBASIC · SDL (Controller)**. Open **Draw a fan with SDL** for a sample
listing. **Run** opens Controller Widgets. **Stop** cancels the active run.
The display stays visible after completion and closes when the Code route
changes.

The display uses the bundled SDL interpreter on cross-origin isolated hosts.
Press **Start** inside Controller Widgets to let the browser enable keyboard
input and audio. Other hosts use the restricted CrispBASIC interpreter and
the BBC BASIC VDU canvas. This preview supports VDU drawing and text. Any
BASIC input prompt appears in Code.

To enable full SDL on a deployment, the app document needs
`Cross-Origin-Opener-Policy: same-origin` and
`Cross-Origin-Embedder-Policy: require-corp`. The SDL viewer document at
`/static/crispbasic-sdl/viewer.html` needs the matching embedder policy.
Brickwright's Vercel configuration sets the viewer header. The rest of the
app can run under its existing deployment policy.

The bundled interpreter and notices are pinned by the original supplier build
receipt at `overlay/scratch-gui/static/crispbasic-sdl/build.json`. The viewer
checks the receipt and every file digest before constructing the SDL page.
