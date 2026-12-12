// SPDX-License-Identifier: BSD-3-Clause

// Record characters painted by the real Controller canvas during a browser proof.
export const captureControllerVdu = page => page.addInitScript(() => {
    window.__bwControllerVduText = '';
    const proto = CanvasRenderingContext2D.prototype;
    const draw = proto.fillText;
    proto.fillText = function (text, ...args) {
        if (this.canvas.closest('[data-testid="bw-controller-code-display"] [data-testid="bw-vdu-terminal"]')) {
            window.__bwControllerVduText += text;
        }
        return draw.call(this, text, ...args);
    };
});

export const waitForControllerVdu = (page, text, timeout = 30000) => page.waitForFunction(
    value => window.__bwControllerVduText.includes(value), text, {timeout});
