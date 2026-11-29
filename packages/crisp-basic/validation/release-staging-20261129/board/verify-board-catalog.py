#!/usr/bin/env python3
"""Exercise CrispBASIC's actual catalog sync against its pinned supplier.

Run with repository, isolated clean bw-board checkout, and writable output dir.
The tested source is copied from the supplied git revision; product files are
never modified. The supplier checkout is restored after negative controls.
"""
import argparse
import datetime
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile

parser = argparse.ArgumentParser()
parser.add_argument("--repo", type=Path, required=True)
parser.add_argument("--supplier", type=Path, required=True)
parser.add_argument("--out", type=Path, required=True)
parser.add_argument("--revision", default="1c3598e96b8963c93bebea5ed3ab0b59ad0969e0")
args = parser.parse_args()
repo, supplier, out = args.repo.resolve(), args.supplier.resolve(), args.out.resolve()
out.mkdir(parents=True, exist_ok=True)

def git(directory, *command):
    return subprocess.check_output(["git", "-C", str(directory), *command]).strip()

def sha(data):
    return hashlib.sha256(data).hexdigest()

files = ["scripts/sync-board-targets.mjs", "src/board-target-catalog.mjs", "pins.json", "package.json"]
# git() strips for textual identities, but source bytes must remain untouched.
inputs = {name: subprocess.check_output(["git", "-C", str(repo), "show", f"{args.revision}:{name}"]) for name in files}
pin = json.loads(inputs["pins.json"])["bw-board"]
original_head = git(supplier, "rev-parse", "HEAD").decode()
assert original_head == pin
assert not git(supplier, "status", "--porcelain", "--untracked-files=no")
source_path = supplier / "src/portable-gpio.js"
source = source_path.read_bytes()
catalog_bytes = inputs["src/board-target-catalog.mjs"]
catalog = json.loads(catalog_bytes.decode().split("export default ", 1)[1].removesuffix(";\n"))
source_blob = hashlib.sha1(f"blob {len(source)}\0".encode() + source).hexdigest()
assert source_blob == catalog["provenance"]["blobSha"]
assert catalog["provenance"]["commit"] == pin
cases = []
transcript = []

with tempfile.TemporaryDirectory(prefix="catalog-control-", dir=out.parent) as scratch:
    fixture = Path(scratch)
    for name, data in inputs.items():
        path = fixture / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
    output_path = fixture / "src/board-target-catalog.mjs"
    script = fixture / "scripts/sync-board-targets.mjs"
    assert sha(script.read_bytes()) == sha(inputs["scripts/sync-board-targets.mjs"])

    def run(label, flags, expected_code, error=None):
        before = output_path.read_bytes()
        command = ["node", str(script), *flags]
        result = subprocess.run(command, cwd=fixture, capture_output=True, text=True)
        after = output_path.read_bytes()
        passed = result.returncode == expected_code and (error is None or error in result.stderr)
        if expected_code or "--check" in flags:
            passed = passed and after == before
        if expected_code == 0:
            passed = passed and after == catalog_bytes
        cases.append({"name": label, "exitCode": result.returncode, "expectedExitCode": expected_code,
                      "expectedErrorFragment": error, "catalogUnchanged": before == after,
                      "catalogSha256After": sha(after), "passed": passed})
        transcript.append(json.dumps({"name": label, "command": command,
                                     "exitCode": result.returncode, "stdout": result.stdout,
                                     "stderr": result.stderr}, ensure_ascii=False))
        assert passed, f"{label}: {result.stderr}"

    flags = ["--bw-board-dir", str(supplier)]
    run("pinned supplier check", [*flags, "--check"], 0)
    run("legacy supplier option alias", ["--board-dir", str(supplier), "--check"], 0)
    run("byte-identical regeneration", flags, 0)
    run("second byte-identical regeneration", flags, 0)
    run("supplier required for check", ["--check"], 1, "Missing --bw-board-dir")
    run("supplier required for generation", [], 1, "Missing --bw-board-dir")
    output_path.write_bytes(catalog_bytes.replace(b"Arduino Uno", b"Tampered Uno", 1))
    run("tampered catalog refused without overwrite", [*flags, "--check"], 1, "target catalog differs")
    output_path.write_bytes(catalog_bytes)
    try:
        source_path.write_bytes(source + b"\n// deliberate dirty-checkout negative control\n")
        run("dirty tracked supplier refused", [*flags, "--check"], 1, "has tracked changes")
    finally:
        source_path.write_bytes(source)
    try:
        git(supplier, "checkout", "--quiet", "--detach", "HEAD^1")
        wrong_commit = git(supplier, "rev-parse", "HEAD").decode()
        assert wrong_commit != pin
        run("wrong supplier commit refused", [*flags, "--check"], 1, "must be checked out at pins.json")
    finally:
        git(supplier, "checkout", "--quiet", "--detach", pin)
    run("restored supplier final check", [*flags, "--check"], 0)

assert git(supplier, "rev-parse", "HEAD").decode() == original_head
assert not git(supplier, "status", "--porcelain", "--untracked-files=no")
receipt = {
    "schemaVersion": 1,
    "observedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
    "revision": args.revision,
    "nodeVersion": subprocess.check_output(["node", "--version"], text=True).strip(),
    "supplier": {"repository": "CrispStrobe/bw-board", "commit": pin,
                 "source": "src/portable-gpio.js", "gitBlob": source_blob,
                 "sourceSha256": sha(source), "cleanAfterControls": True},
    "inputsSha256": {name: sha(data) for name, data in inputs.items()},
    "catalogProfileCount": len(catalog["profiles"]),
    "cases": cases,
    "passed": len(cases),
    "failed": 0,
    "scope": "Actual catalog generation/check and refusal paths against the pinned supplier; no MCU or electrical execution is claimed.",
}
(out / "board-catalog-controls.json").write_text(json.dumps(receipt, indent=2) + "\n")
(out / "board-catalog-controls.jsonl").write_text("\n".join(transcript) + "\n")
print(json.dumps({"passed": len(cases), "failed": 0, "catalogSha256": sha(catalog_bytes),
                  "profiles": len(catalog["profiles"]), "supplierRestored": True}, indent=2))
