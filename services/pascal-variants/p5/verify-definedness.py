#!/usr/bin/env python3
"""Compare P5 flag isolation and instruction cost on the same native ACK host."""
import argparse
import importlib.util
import os
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("p5_native", HERE / "verify-native.py")
native = importlib.util.module_from_spec(spec)
spec.loader.exec_module(native)

# Each of the three selected addresses lands in the same bit of a different
# 1 KiB flag page, independently of the guest's heap alignment.
SOURCE = b"""program pageflags(input, output);
type buffer = packed array [1..16386] of char;
var p: ^buffer; idx: integer;
begin
  new(p);
  p^[1] := 'A'; p^[8193] := 'B'; p^[16385] := 'C';
  p^[2] := 'D';
  readln(idx);
  if idx = 0 then writeln(p^[1], p^[8193], p^[16385], p^[2])
  else writeln(p^[idx]);
  dispose(p)
end.
"""



def probe_dirty_bitmap(ackdir, em, source):
    """Poison every physical byte, run the actual initializer, and inspect every logical byte."""
    from build import SOURCE_HASHES, machine_source, verify_file
    from paged_definedness import page_bitmap
    source = source.resolve() / "source"
    for name, digest in SOURCE_HASHES.items():
        verify_file(source / name, digest)
    pascal = page_bitmap(machine_source(source, "pint"))
    start = b"  for sdi := 0 to defpagesize-1 do storedef[0][sdi] := 0;"
    end = b"  { debug/check flags }"
    native.require(pascal.count(start) == pascal.count(end) == 1, "Unexpected P5 initializer boundaries")
    pascal = pascal.replace(start, b"""  for sdi := 0 to defpagesize-1 do storedef[0][sdi] := 255;
  for sdi := 1 to lastdefpage do storedef[sdi] := storedef[0];
""" + start)
    pascal = pascal.replace(end, b"""  for sdi := 0 to maxdef do
    if storedef[sdi div defpagesize][sdi mod defpagesize] <> 0 then halt(2);
  writeln('All flag bytes cleared'); halt(0);
""" + end)
    with TemporaryDirectory() as directory:
        work = Path(directory)
        (work / "probe.p").write_bytes(b"{$i255}\n" + pascal)
        subprocess.run([ackdir / "bin/ack", "-mem44", "-o", "probe.em", "probe.p"], cwd=work,
                       env={**os.environ, "ACKDIR": str(ackdir)}, check=True, timeout=60)
        (work / "empty.p5").touch()
        result = native.invoke(em, work / "probe.em", work, ["empty.p5", "aux.out"])
        native.require(result.returncode == 0 and b"All flag bytes cleared\n" in result.stdout,
                       f"Dirty bitmap probe failed: {result.stdout!r}, {result.stderr!r}")

def verify(ackdir, baseline, candidate, source):
    em = ackdir.resolve() / "lib/ack/em_int"
    baseline, candidate = baseline.resolve(), candidate.resolve()
    probe_dirty_bitmap(ackdir.resolve(), em, source)
    product = (native.FIXTURES / "product.pas").read_bytes()
    deck = native.compile_source(em, baseline, "product.pas", product)
    with TemporaryDirectory() as directory:
        work = Path(directory)
        (work / "program.p5").write_bytes(deck)
        for images in (baseline, candidate):
            result = subprocess.run([em, "-n400000", images / "pint.em", "program.p5", "aux.out"],
                                    cwd=work, capture_output=True, timeout=60)
            if images == baseline:
                native.require(result.returncode != 0 and b"instruction limit of 400000 exceeded" in result.stderr,
                               f"Missing baseline instruction limit: {result.stderr!r}")
            else:
                native.check_output(result, b"42\n")

    deck = native.compile_source(em, baseline, "pageflags.pas", SOURCE)
    native.require(native.compile_source(em, candidate, "pageflags.pas", SOURCE) == deck, "P-code differs")
    for idx in (0, 8194, 16386):
        results = [native.interpret(em, images, deck, f"{idx}\n".encode()) for images in (baseline, candidate)]
        for result in results:
            if idx == 0:
                native.check_output(result, b"ABCD\n")
            else:
                native.require(result.returncode == 1 and b"Undefined location access" in result.stdout,
                               f"Unexpected read of unassigned byte {idx}: {result.stdout!r}, {result.stderr!r}")
        native.require(results[0].stdout == results[1].stdout, f"Different transcripts for index {idx}")
    print("Product completed within 400,000 EM instructions only on the candidate; "
          "three separate flag pages retained their initialized and uninitialized bytes.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ackdir", required=True, type=Path)
    parser.add_argument("--baseline", required=True, type=Path)
    parser.add_argument("--candidate", required=True, type=Path)
    parser.add_argument("--source", required=True, type=Path)
    args = parser.parse_args()
    verify(args.ackdir, args.baseline, args.candidate, args.source)
