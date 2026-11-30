#!/usr/bin/env python3
"""Verify the retained qualification archive without extracting any member."""
import hashlib
import json
from pathlib import Path, PurePosixPath
import tarfile

root = Path(__file__).resolve().parent
archive = root / "local-qualification.tar.xz"
metadata = json.loads((root / "archive.json").read_text())
expected = json.loads((root / "archive-members.json").read_text())
raw = archive.read_bytes()
assert len(raw) == metadata["bytes"], "archive byte length differs"
assert hashlib.sha256(raw).hexdigest() == metadata["sha256"], "archive SHA-256 differs"
assert hashlib.sha1(b"blob " + str(len(raw)).encode() + b"\0" + raw).hexdigest() == metadata["gitBlob"], "archive Git blob differs"
assert len(expected) == metadata["fileCount"], "member count differs"
assert len({item["path"] for item in expected}) == len(expected), "duplicate expected members"
with tarfile.open(archive, "r:xz") as bundle:
    actual = bundle.getmembers()
    assert len(actual) == len(expected), "archive member count differs"
    assert len({item.name for item in actual}) == len(actual), "duplicate archive members"
    by_name = {item.name: item for item in actual}
    assert set(by_name) == {item["path"] for item in expected}, "member names differ"
    for item in expected:
        path = PurePosixPath(item["path"])
        assert not path.is_absolute() and ".." not in path.parts, "unsafe member path"
        member = by_name[item["path"]]
        assert member.isfile(), "non-file archive member"
        assert member.mode == item["mode"] and member.size == item["bytes"], item["path"]
        content = bundle.extractfile(member).read()
        assert hashlib.sha256(content).hexdigest() == item["sha256"], item["path"]
    manifest_raw = bundle.extractfile("applications/manifest.json").read()
    manifest = json.loads(manifest_raw)
    manifest_sha = hashlib.sha256(manifest_raw).hexdigest()
    assert manifest["compilerRevision"] == metadata["implementationRevision"]
    assert len(manifest["fixtures"]) == 28
    assert len({item["id"] for item in manifest["fixtures"]}) == 28
    for fixture in manifest["fixtures"]:
        for field, sha_field in (("file", "sha256"), ("sourceFile", "sourceSha256"), ("cFile", "cSha256")):
            content = bundle.extractfile("applications/" + fixture[field]).read()
            assert hashlib.sha256(content).hexdigest() == fixture[sha_field], fixture["id"]
    for major in (22, 24):
        receipt = json.load(bundle.extractfile(f"applications/node-results-linux-x64-node{major}.json"))
        assert receipt["status"] == "passed" and receipt["programs"] == 28 and receipt["executions"] == 112
        assert receipt["manifestSha256"] == manifest_sha and receipt["logicalBoardProfiles"] == 18
    for engine, suffix in (("chromium", ""), ("firefox", "-firefox"), ("webkit", "-webkit")):
        receipt = json.load(bundle.extractfile(f"applications/browser-results{suffix}.json"))
        assert receipt["engine"] == engine and receipt["passed"] is True
        assert receipt["manifest"]["sha256"] == manifest_sha and receipt["executions"] == 112
        assert len(receipt["tests"]) == 30 and all(test["status"] == "passed" for test in receipt["tests"])
        assert receipt["sourceInputsUnchanged"] and receipt["manifestUnchanged"] and receipt["fixtureFilesUnchanged"]
print(f"Verified {len(expected)} members, {len(raw)} archive bytes, 28 applications, two Node receipts and three browser receipts.")
