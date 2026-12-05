#!/usr/bin/env python3
"""Build the exported application and its offline Chromium host with Emscripten."""

import argparse
import base64
import json
from pathlib import Path
import shutil
import subprocess
import tempfile


def build(root, emcc):
    compiler = shutil.which(emcc)
    if not compiler:
        raise ValueError(f"Emscripten compiler not found: {emcc}")
    version = subprocess.check_output([compiler, "--version"], text=True).splitlines()[0]
    sdk = Path(compiler).resolve().parent
    with tempfile.TemporaryDirectory(dir=root) as tmp:
        work = Path(tmp)
        sources = ["program.c", *[p.relative_to(root) for p in sorted((root / "runtime").glob("*.c"))]]
        flags = ["-O1", "-std=gnu11", "-Werror=constant-conversion", "-iquote", "runtime"]
        if (root / "crisplib").exists():
            crc = work / "crc16.o"
            subprocess.run([compiler, "-std=c89", "-pedantic-errors", "-O1", "-Icrisplib/include",
                            "-c", "crisplib/crc16.c", "-o", crc], cwd=root, check=True)
            flags.extend(["-Icrisplib/include", "-include", "crisplib/adapter.h"])
            sources.extend(["crisplib/adapter.c", crc])
        subprocess.run([compiler, *flags, *sources, "-lm", "-sMODULARIZE", "-sEXPORT_NAME=createPascual",
                        "-sENVIRONMENT=worker", "-sINVOKE_RUN=0", "-sEXPORTED_RUNTIME_METHODS=callMain",
                        "-sEXIT_RUNTIME=1", "-o", work / "app.js"], cwd=root, check=True)
        wasm = work / "app.wasm"
        inspect = "WebAssembly.Module.imports(new WebAssembly.Module(require('fs').readFileSync(process.argv[1])))"
        imports = json.loads(subprocess.check_output(["node", "-p", f"JSON.stringify({inspect})", wasm]))
        template = (root / "browser/host.html").read_text()
        for marker, file in (("EMSCRIPTEN_JAVASCRIPT", work / "app.js"), ("APPLICATION_WASM", wasm)):
            template = template.replace(marker, base64.b64encode(file.read_bytes()).decode("ascii"))
        html = work / "app.html"
        html.write_text(template)
        notices = {
            "Emscripten-LICENSE": "LICENSE", "Emscripten-AUTHORS": "AUTHORS",
            "musl-COPYRIGHT": "system/lib/libc/musl/COPYRIGHT",
            "compiler-rt-LICENSE": "system/lib/compiler-rt/LICENSE.TXT",
            "llvm-libc-LICENSE": "system/lib/llvm-libc/LICENSE.TXT",
        }
        (root / "notices").mkdir(exist_ok=True)
        for name, relative in notices.items():
            shutil.copyfile(sdk / relative, root / "notices" / name)
        wasm.replace(root / "app.wasm")
        html.replace(root / "app.html")
    return {"emcc": version, "wasmImports": imports}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--emcc", default="emcc")
    print(json.dumps(build(Path(__file__).resolve().parent.parent, parser.parse_args().emcc), indent=2))
