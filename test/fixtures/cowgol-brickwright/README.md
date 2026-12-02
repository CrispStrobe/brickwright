# Cowgol canvas qualification fixtures

`canvas-turtle.wasm` was built from the accompanying original Cowgol listing
with the Cowgol fork at `f1baa2c68d310497e5bc3eb4c25d6cc82f22a84a`.

```sh
python3 scripts/compile-wasm.py canvas-turtle.cow --profile brickwright -o canvas-turtle.wasm
```

The positive fixture paints a red rectangle, a blue pixel and a green turtle
stroke and reports the turtle’s X position. `canvas-circuit.wasm` is the
supplier’s combined canvas, turtle and GPIO sample. It exercises the app’s
explicit unsupported-pin response and verifies that the preceding canvas is
cleared. The accompanying source and licence come from the same commit.

| Fixture | SHA-256 |
| --- | --- |
| `canvas-turtle.wasm` | `53ee9b29b697db77c01e2162db74286f8f9f793e76866a3e2a761fab71c156a7` |
| `canvas-circuit.wasm` | `995c56e3c1d17e3e540f2ee0fcbd6e2723e20a972c2e7d61a2f55e77d332a894` |

[Upstream build](https://github.com/CrispStrobe/cowgol/actions/runs/46758007460)
