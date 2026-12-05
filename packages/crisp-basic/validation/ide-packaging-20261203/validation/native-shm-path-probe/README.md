# Bounded `/dev/shm` path probe

The full native suite failures with `No room` are retained separately. This diagnostic uses the same runtime SHA-256 `62a4aac56ea2a2d09266bb7ea25bc166d7d25885cb9226432b6e6dbd19cd342c` and three-byte ordinary files, with no product or test changes.

The `/tmp` file and a non-`/dev` symlink spelling of the `/dev/shm` file use normal file channel 5. Their three reads return `65, 66, 67`, then `EOF` is true. The literal `/dev/shm` spelling uses device channel 1: the bounded read/pointer/EOF loop repeats byte `65`, keeps pointer zero, and never reports EOF. The probe also succeeds at `HIMEM=PAGE+&1000000`, so that first SDLIDE allocation is not the observed cause.

The pinned non-Windows `osopen` code tests `memcmp(path, "/dev", 4) == 0`, which routes the whole prefix to device-channel behavior. This is a pre-existing runtime path limitation. Running the final qualification in ordinary `/tmp` storage changes the test environment; it does not fix that runtime behavior. The native fixtures canonicalize their temporary directory, so a symbolic-link-only TMPDIR alias is insufficient.

`report.json` retains exact inputs, runtime/source hashes, inode equivalence for the shared-file alias, exit status, raw output, and scope. `probe.bas.txt`, `stdout.bin`, and `stderr.bin` preserve replay inputs and streams.

The raw diagnostic is retained as `probe.bas.txt` because it exercises interpreter-only memory and device-channel behavior; it is not an application fixture for the independent compiler corpus. Copy its bytes to a temporary `.bas` file and adjust the recorded temporary file paths when reproducing.
