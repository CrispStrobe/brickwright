#!/usr/bin/env python3
"""Exercise a local-archive install and two offline re-integrations."""

from argparse import ArgumentParser, Namespace
from hashlib import sha256
import json
from pathlib import Path
import shutil
import tempfile
import shutil
from unittest.mock import patch
from zipfile import ZipFile

import stage


def replay(ack_zip, p5_zip):
    with tempfile.TemporaryDirectory() as tmp, patch.object(stage, "urlopen", side_effect=AssertionError("network")):
        work = Path(tmp)
        args = Namespace(cache=work / "cache", destination=work / "first", ack_zip=ack_zip,
                         p5_zip=p5_zip, bootstrap_zip=None, source=None, node="node")
        stage.stage(args)
        args.p5_zip = args.ack_zip = None
        # A subsequent integrate can recover the complete tree from the two cached archives.
        args.destination = work / "fresh"
        stage.stage(args)
        stage.check(args.destination)
        # Webpack must publish the exact staged bytes below their locked ID.
        emitted = work / "emitted"
        snapshot = emitted / stage.package_id()
        shutil.copytree(args.destination, snapshot)
        stage.check_emitted(emitted)
        (snapshot / "worker.mjs").write_bytes(b"old adapter")
        try:
            stage.check_emitted(emitted)
        except ValueError as error:
            assert "expected SHA-256" in str(error)
        else:
            raise AssertionError("Accepted changed bytes at the locked P5 URL")
        snapshot.rename(emitted / ("0" * 64))
        try:
            stage.check_emitted(emitted)
        except ValueError as error:
            assert "locked P5 package directory" in str(error)
        else:
            raise AssertionError("Accepted a different P5 URL in the emitted site")
        # A fully integrated tree can be rechecked with no cache at all.
        args.cache = work / "absent"
        stage.stage(args)
        assert not args.cache.exists()
        # Supplying a different archive must validate it even when the tree is good.
        wrong = work / "wrong.zip"
        wrong.write_bytes(b"incorrect")
        args.ack_zip, args.p5_zip = ack_zip, p5_zip
        for role in ("ack_zip", "bootstrap_zip", "p5_zip"):
            with patch.object(args, role, wrong):
                try:
                    stage.stage(args)
                except ValueError as error:
                    assert "expected SHA-256" in str(error)
                else:
                    raise AssertionError(f"Accepted an incorrect {role}")
            stage.check(args.destination)
        # A previously installed link is rejected before its target is read or replaced.
        image = args.destination / "pint.em"
        external = work / "external"
        image.rename(external)
        image.symlink_to(external)
        try:
            stage.check(args.destination)
        except ValueError as error:
            assert "link" in str(error)
        else:
            raise AssertionError("Accepted a symbolic link in the installed tree")
        assert external.read_bytes() == (work / "first/pint.em").read_bytes()
    print("Passed local archive import, cold offline re-integration, cached tree, bad ZIP and symlink checks.")


def replay_separate_compiler(host_zip, p5_zip, bootstrap_zip, source):
    # A runtime-only fixture cannot accidentally bootstrap the P5 tools. Keep every
    # interpreter byte and notice from the real host ZIP, and give the fixture its own lock.
    with tempfile.TemporaryDirectory() as tmp, patch.object(stage, "urlopen", side_effect=AssertionError("network")):
        work = Path(tmp)
        runtime_zip = work / "interpreter.zip"
        with ZipFile(host_zip) as release, ZipFile(runtime_zip, "w") as runtime:
            manifest = release.read("manifest.json")
            runtime.writestr("manifest.json", manifest)
            for name in stage.ack_members(manifest):
                runtime.writestr(name, release.read(name))
        fixture_lock = dict(stage.HOST_LOCK, archiveSha256=sha256(runtime_zip.read_bytes()).hexdigest())
        adapter = work / "adapter"
        adapter.mkdir()
        shutil.copyfile(stage.HERE / "worker.mjs", adapter / "worker.mjs")
        shutil.copytree(stage.HERE / "notices", adapter / "notices")
        (adapter / "ack-host.lock.json").write_text(json.dumps(fixture_lock), encoding="utf-8")
        args = Namespace(cache=work / "empty-cache", destination=work / "staged", ack_zip=runtime_zip,
                         bootstrap_zip=bootstrap_zip, source=source, p5_zip=None, node="node")
        with patch.object(stage, "HERE", adapter), patch.object(stage, "HOST_LOCK", fixture_lock):
            stage.stage(args)
            stage.check(args.destination)
        assert (args.cache / f"p5-{stage.P5_ZIP}.zip").read_bytes() == p5_zip.read_bytes()
    print("Cold offline build with a separate interpreter-only ZIP reproduced the native P5 archive.")


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("host_zip", type=Path)
    parser.add_argument("p5_zip", type=Path)
    parser.add_argument("--bootstrap-zip", type=Path)
    parser.add_argument("--source", type=Path)
    args = parser.parse_args()
    if bool(args.source) != bool(args.bootstrap_zip):
        parser.error("supply --source and --bootstrap-zip together for the cold rebuild")
    replay(args.host_zip, args.p5_zip)
    if args.source:
        replay_separate_compiler(args.host_zip, args.p5_zip, args.bootstrap_zip, args.source)
