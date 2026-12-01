#!/usr/bin/env python3
"""Build the Brickwright EM22 console from ACK's pinned interpreter recipes."""
import argparse
import hashlib
import json
from pathlib import Path
import runpy
import shutil
import subprocess
import sys
import tempfile

REVISION = "919090f403c49f2df89ef40c3eafe16fbccf7ced"
REPOSITORY = "https://github.com/CrispStrobe/ack"
ROOT = Path(__file__).resolve().parent
PATCH = ROOT / "patches/ack-em22-console.patch"
OUTPUT = ROOT.parent / "overlay/scratch-gui/static/ack-em22"
ASSETS = ("stage-em-int.mjs", "stage-em-int.wasm", "ACK-Copyright.txt")


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def build(checkout, output):
    emcc = shutil.which("emcc")
    if not emcc:
        raise ValueError("Install Emscripten 6.0.2.")
    toolchain = subprocess.check_output([emcc, "--version"], text=True).splitlines()[0]
    if "6.0.2" not in toolchain:
        raise ValueError("Use the qualified Emscripten 6.0.2 toolchain.")
    with tempfile.TemporaryDirectory(prefix="bw-ack-em22-") as directory:
        work = Path(directory)
        with subprocess.Popen(["git", "-C", str(checkout), "archive", REVISION],
                              stdout=subprocess.PIPE) as archive:
            subprocess.run(["tar", "-xf", "-"], stdin=archive.stdout, cwd=work, check=True)
            if archive.wait():
                raise RuntimeError("Could not extract the pinned ACK source.")
        subprocess.run(["git", "apply", "--unidiff-zero", str(PATCH)], cwd=work, check=True)
        makefile = work / "Makefile"
        makefile.write_text(makefile.read_text().replace("PLATS = all\n", "PLATS = em22\n", 1))
        subprocess.run(["gmake", "OBJ=.obj", "NINJA=ninja -j3", "+em-interpreter"], cwd=work, check=True)
        subprocess.run([sys.executable, "-c", STAGE_BUILD, emcc, str(output)], cwd=work, check=True)
        shutil.copyfile(work / "Copyright", output / "ACK-Copyright.txt")
    return toolchain


# ACK's build graph supplies all generated includes and link inputs.
STAGE_BUILD = """
from pathlib import Path
import runpy, sys
sys.path.insert(0, str(Path('scripts').resolve()))
code = runpy.run_path('scripts/build-wasm.py')
config = code['read_recipes'].__globals__
config['NATIVE'] = Path('.obj')
config['LINK_FLAGS'] = config['RUNNER_LINK_FLAGS'][:-2] + [
    '-sEXPORTED_FUNCTIONS=_main', '-sEXPORTED_RUNTIME_METHODS=FS,callMain,ENV'
]
stage = {'stage-em-int': ('/ack/lib/ack/em_int', 'util/int/+int/int')}
recipes = code['dependency_closure'](code['read_recipes'](), stage)
code['rebuild_stages'](recipes, stage, sys.argv[1], Path(sys.argv[2]), 3)
"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ack", type=Path, help="Local ACK checkout containing the pinned revision.")
    parser.add_argument("--output", type=Path, default=OUTPUT)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    output = args.output.resolve()
    manifest = output / "manifest.json"
    expected = {"repository": REPOSITORY, "revision": REVISION, "patchSha256": digest(PATCH)}
    if args.check:
        installed = json.loads(manifest.read_text())
        if installed != {**expected, "toolchain": installed["toolchain"],
                         "assets": {name: digest(output / name) for name in ASSETS}}:
            raise ValueError("EM22 console assets or source pin do not match the manifest.")
        return
    if not args.ack:
        parser.error("Pass --ack with the pinned ACK source checkout.")
    output.mkdir(parents=True, exist_ok=True)
    toolchain = build(args.ack.resolve(), output)
    data = {**expected, "toolchain": toolchain, "assets": {name: digest(output / name) for name in ASSETS}}
    manifest.write_text(json.dumps(data, indent=2) + "\n")


if __name__ == "__main__":
    main()
