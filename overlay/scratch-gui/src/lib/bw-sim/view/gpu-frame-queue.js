// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 CrispStrobe

const FENCE_TIMEOUT_MS = 750;
const FALLBACK_FRAME_MS = 100;
// A late fence raises the timeout to twice its latency, never past this (a stuck fence is still caught).
const MAX_FENCE_TIMEOUT_MS = 15000;
// While a late fence (the probe) is out, the next fallback frame waits twice as long as it has
// been out, never longer than this; a probe out longer than STUCK_PROBE_MS is a stuck driver.
const MAX_FALLBACK_WAIT_MS = 5000;
const STUCK_PROBE_MS = 2 * MAX_FENCE_TIMEOUT_MS;

// Keep at most one frame in flight. A driver that stops reporting fence
// progress falls back to paced drawing so a running scene never freezes.
//
// A fence that outlives the timeout is kept as a probe, not deleted: a slow
// GPU (SwiftShader on a CPU, a school laptop: 4-5 s for a 2,000-part Build
// frame) does signal it, only late. Once it does, the driver reports progress
// after all, so fence pacing comes back with a timeout that fits what it
// took. Without that, one slow frame switched the queue to 100 ms pacing for
// good and every pointer move queued another multi-second frame (CI run
// 48399075797: 7 Build frames submitted in 973 ms at 4.9 s a frame).
//
// While that probe is out, fallback frames are paced by how long it has been
// out, not every 100 ms. The probe being unsignalled says the GPU is at least
// that far behind, and each fallback frame is another whole frame of work
// queued behind it: at 100 ms pacing a 3.4 s GPU frame queued ~30 more, the
// next fence then waited behind all of them, outran even the raised timeout,
// and the queue fell back again, for good (CI run 48424758265: a gizmo drag
// drew the 2,054-part Build view 6 times in 837 ms at 3.4 s a frame). So the
// next fallback frame waits twice as long as the probe has been out (at most
// MAX_FALLBACK_WAIT_MS), which keeps a slow GPU's backlog to a frame or two;
// modelled with a FIFO GPU and a continuous drag, 3.4 s and 4.9 s frames
// settle at one frame in flight (18 and 13 draws a minute) where 100 ms
// pacing drew ~450 and queued over 25 minutes of GPU work. A probe still
// unsignalled after STUCK_PROBE_MS is a stuck driver: it is dropped and the
// queue paces every 100 ms from then on, so a running scene never freezes.
export const createGpuFrameQueue = (gl, now = () => performance.now()) => {
    const supported = typeof gl.fenceSync === 'function';
    let fence = null;
    let submittedAt = 0;
    let fallback = false;
    let nextFrame = 0;
    let probe = null;
    let probeAt = 0;
    let timeout = FENCE_TIMEOUT_MS;
    const release = () => {
        if (fence && !gl.isContextLost()) gl.deleteSync(fence);
        fence = null;
    };
    const releaseProbe = () => {
        if (probe && !gl.isContextLost()) gl.deleteSync(probe);
        probe = null;
    };
    return {
        busy () {
            if (!supported) return false;
            if (gl.isContextLost()) { fence = null; probe = null; return false; }
            if (fallback) {
                if (probe && gl.getSyncParameter(probe, gl.SYNC_STATUS) === gl.SIGNALED) {
                    // Late, not stuck: back to one frame in flight, with room for frames this slow.
                    timeout = Math.min(MAX_FENCE_TIMEOUT_MS, Math.max(timeout, 2 * (now() - probeAt)));
                    releaseProbe();
                    fallback = false;
                    return false;
                }
                // Never signalled in the longest a frame may take: a stuck driver, not a slow GPU.
                if (probe && now() - probeAt > STUCK_PROBE_MS) releaseProbe();
                return now() < nextFrame;
            }
            if (!fence) return false;
            const status = gl.getSyncParameter(fence, gl.SYNC_STATUS);
            if (status === gl.SIGNALED) {
                release();
                return false;
            }
            if (status === gl.UNSIGNALED && now() - submittedAt < timeout) return true;
            if (status === gl.UNSIGNALED) {
                releaseProbe();
                probe = fence;
                probeAt = submittedAt;
                fence = null;
            } else release();
            fallback = true;
            return false;
        },
        submitted () {
            if (!supported || gl.isContextLost()) return;
            const time = now();
            if (fallback) {
                // The GPU is at least as far behind as the probe has been out: back off.
                const wait = probe ? Math.min(MAX_FALLBACK_WAIT_MS, 2 * (time - probeAt)) : 0;
                nextFrame = time + Math.max(FALLBACK_FRAME_MS, wait);
                return;
            }
            // A forced frame's new fence covers all earlier commands too.
            release();
            fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
            submittedAt = time;
            if (fence) gl.flush();
            else {
                fallback = true;
                nextFrame = time + FALLBACK_FRAME_MS;
            }
        },
        dispose () {
            release();
            releaseProbe();
        },
        get pending () { return fence ? 1 : 0; }
    };
};
