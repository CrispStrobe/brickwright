# Cowgol WASI console qualification fixture

`program.wasm` is the WASI console sample from the upstream `cowgol-wasm32-targets`
artifact at source commit `f1baa2c68d310497e5bc3eb4c25d6cc82f22a84a`.
The accompanying `embedded-console.cow` and `COPYING` preserve the source
and BSD-2-Clause license. The program SHA-256 is
`ed68613602eae554cf6ab15aa77402a04683e23c60e1c181ccdeae11180f46cb`.

The production test opens the fixture through Code and reads its greeting and
both signed 32-bit limits from Controller. This fixture lives under `test/`
so the production asset pipeline does not ship it.

[Upstream build](https://github.com/CrispStrobe/cowgol/actions/runs/46758007460)
