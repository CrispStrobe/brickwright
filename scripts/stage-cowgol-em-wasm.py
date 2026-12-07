#!/usr/bin/env python3
# SPDX-License-Identifier: BSD-3-Clause
"""Add the pinned offline EM compiler stages to a bundled Cowgol payload."""

import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil
import subprocess
import tempfile


# Cowgol revision per model. EM22 needs 8879575e or later: Cowgol #75 keeps
# 16-bit MIN / 1 and MIN % 1 from the 8086 divide trap on the PC/XT and DOS.
COWGOL_REVISIONS = {
    "em22": "db9e57d7bc63f854984c665a0c4f1853e5c4b6a0",
    "em44": "db9e57d7bc63f854984c665a0c4f1853e5c4b6a0",
}
ARCHITECTURES = {"em22": "em22", "em44": "em"}
TOOLS = ("cowfe", "cowbe", "cowlink")
FLAGS = [
    "-std=gnu99", "-O2", "-fwrapv", "-fno-strict-aliasing",
    "-sMODULARIZE=1", "-sEXPORT_ES6=1", "-sENVIRONMENT=web,worker,node",
    "-sEXIT_RUNTIME=0", "-sINVOKE_RUN=0", "-sFORCE_FILESYSTEM=1",
    "-sEXPORTED_RUNTIME_METHODS=FS,callMain", "-sEXPORTED_FUNCTIONS=_main,_fflush",
    "-sALLOW_MEMORY_GROWTH=0", "-sINITIAL_MEMORY=33554432",
    "-sSTACK_SIZE=1048576", "-sDYNAMIC_EXECUTION=0",
]


def run(*command):
    return subprocess.check_output(command, text=True).strip()


def identity(path):
    data = path.read_bytes()
    return {"size": len(data), "sha256": hashlib.sha256(data).hexdigest()}


def build(args):
    model = args.model
    architecture = ARCHITECTURES[model]
    revision = COWGOL_REVISIONS[model]
    checkout = args.checkout.resolve()
    generated = (args.generated or checkout).resolve()
    if run("git", "-C", checkout, "rev-parse", "HEAD") != revision or run(
        "git", "-C", checkout, "status", "--porcelain", "--untracked-files=no"
    ):
        raise ValueError(f"expected a clean Cowgol checkout at {revision}")
    sdk = run("emcc", "--version").splitlines()[0]
    if not re.search(r"\b6\.0\.2(?:-git)?(?:\s|$)", sdk):
        raise ValueError("use Emscripten 6.0.2 for the EM stages")
    sdk_root = Path(run("em-config", "EMSCRIPTEN_ROOT"))
    args.output.mkdir()
    with tempfile.TemporaryDirectory(prefix="cowgol-em-package-") as work:
        payload = Path(work) / "dist"
        shutil.copytree(args.base, payload)
        manifest_path = payload / "manifest.json"
        manifest = json.loads(manifest_path.read_text())
        stale = set()
        if args.replace and manifest.get(f"{model}Commit"):
            # Rebuild this model's stages and runtime and keep every other
            # file. Entries are rewritten in place so the manifest order holds.
            stale = {name for name in manifest["files"] if name.startswith((f"{model}/", f"rt/{model}/"))}
            shutil.rmtree(payload / model)
            shutil.rmtree(payload / "rt" / model)
        elif manifest.get(f"{model}Commit"):
            raise ValueError(f"the base payload already has {model.upper()} stages; pass --replace to rebuild them")
        if manifest.get("stageApi") != "callMain":
            raise ValueError("expected a callMain base payload")
        (payload / model).mkdir()
        inputs = {}
        for name in TOOLS:
            tag = f"{name}-for-{architecture}-with-ncgen"
            source = generated / f".obj/src/{name}/+src/{name}/+{tag}/cowlink/{tag}.c"
            inputs[tag] = identity(source)
            tool = f"{name}-{model}"
            module = f"{model}/{tool}.mjs"
            wasm = f"{model}/{tool}.wasm"
            subprocess.run(
                ["emcc", "-w", "-I", checkout / "rt/cgen", source, *FLAGS, "-o", payload / module],
                check=True,
            )
            manifest["tools"][tool] = {"module": module, "wasm": wasm, "license": "BSD-2-Clause"}
        runtime = payload / "rt" / model
        for source, target in ((checkout / "rt", runtime / "common"), (checkout / "rt" / architecture, runtime)):
            target.mkdir(parents=True, exist_ok=True)
            for path in sorted(source.glob("*.coh")):
                shutil.copyfile(path, target / path.name)
        shutil.copyfile(payload / "rt/cpm/brickwright.coh", runtime / "brickwright.coh")
        shutil.copyfile(payload / "rt/brickwright-console.coh", runtime / "common/brickwright-console.coh")
        shutil.copyfile(args.wrapped_runtime, runtime / "cowgol.coo")
        inputs["cowgol.coo"] = identity(args.wrapped_runtime)
        licenses = payload / model / "licenses"
        licenses.mkdir()
        notices = {
            "Cowgol-BSD-2-Clause.txt": checkout / "COPYING",
            "EMSCRIPTEN-LICENSE.txt": args.sdk_license,
            "MUSL-COPYRIGHT.txt": sdk_root / "system/lib/libc/musl/COPYRIGHT",
            "COMPILER-RT-LICENSE.txt": sdk_root / "system/lib/compiler-rt/LICENSE.TXT",
        }
        for name, origin in notices.items():
            shutil.copyfile(origin, licenses / name)
        (payload / model / "build.json").write_text(json.dumps({
            "cowgolCommit": revision, "compiler": sdk, "flags": FLAGS, "inputs": inputs,
        }, indent=2) + "\n")
        manifest[f"{model}Commit"] = revision
        for path in sorted(payload.rglob("*")):
            if path.is_file() and path != manifest_path:
                name = path.relative_to(payload).as_posix()
                info = identity(path)
                entry = {"bytes": info["size"], "sha256": info["sha256"]}
                if name in manifest["files"] and name not in stale and manifest["files"][name] != entry:
                    raise ValueError(f"base payload checksum mismatch for {name}")
                manifest["files"][name] = entry
                stale.discard(name)
        for name in stale:
            del manifest["files"][name]
        manifest_path.write_text(json.dumps(manifest, indent=2) + "\n")
        shutil.copytree(payload, args.output, dirs_exist_ok=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("checkout", type=Path)
    parser.add_argument("base", type=Path)
    parser.add_argument("wrapped_runtime", type=Path)
    parser.add_argument("sdk_license", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--model", choices=ARCHITECTURES, default="em22")
    parser.add_argument("--generated", type=Path, help="directory with the pinned checkout's generated .obj tree")
    parser.add_argument("--replace", action="store_true",
                        help="rebuild the model's stages and runtime in a base payload that already has them")
    build(parser.parse_args())
