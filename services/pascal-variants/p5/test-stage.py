#!/usr/bin/env python3
"""Exercise a local-archive install and two offline re-integrations."""

from argparse import Namespace
from pathlib import Path
import sys
import tempfile
import shutil
from unittest.mock import patch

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


if __name__ == "__main__":
    replay(*(Path(arg) for arg in sys.argv[1:]))
