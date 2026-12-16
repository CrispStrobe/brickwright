// SPDX-License-Identifier: BSD-3-Clause
// Keep the fullscreen container and its listener with this SDL instance.
addToLibrary({
    $crispPointerLock: null,
    $crispInstallPointerLock__deps: ['$crispPointerLock'],
    $crispInstallPointerLock: function() {
        const canvas = Module['canvas'];
        const original = canvas && (canvas.requestPointerLock || canvas.mozRequestPointerLock ||
            canvas.webkitRequestPointerLock || canvas.msRequestPointerLock);
        if (crispPointerLock || typeof original !== 'function') return;
        const descriptor = Object.getOwnPropertyDescriptor(canvas, 'requestPointerLock');
        const request = function(...args) {
            const result = original.apply(this, args);
            // Emscripten 3.1.64's reference fullscreen callback predates the
            // Promise-returning API and ignores pointer-lock rejection. A
            // browser may deny the optional lock after consuming the gesture
            // for fullscreen. Observe it without replacing the Promise, so
            // callers that await the request still receive the same result.
            if (result && typeof result.catch === 'function') result.catch(() => {});
            return result;
        };
        canvas.requestPointerLock = request;
        crispPointerLock = {canvas, request, descriptor};
    },
    $crispReleasePointerLock__deps: ['$crispPointerLock'],
    $crispReleasePointerLock: function() {
        if (!crispPointerLock) return;
        const {canvas, request, descriptor} = crispPointerLock;
        crispPointerLock = null;
        if (canvas.requestPointerLock !== request) return;
        if (descriptor) Object.defineProperty(canvas, 'requestPointerLock', descriptor);
        else delete canvas.requestPointerLock;
    },
    $crispFullscreen: null,
    $crispReleaseFullscreen__deps: ['$Browser', '$crispFullscreen'],
    $crispReleaseFullscreen: function() {
        if (!crispFullscreen) return;
        const {canvas, container, onChange} = crispFullscreen;
        crispFullscreen = null;
        container.removeEventListener('fullscreenchange', onChange);
        if (canvas.parentNode === container) container.before(canvas);
        container.remove();
        if (Browser.isFullscreen) {
            Browser.isFullscreen = false;
            Browser.updateCanvasDimensions(canvas);
            Module['onFullScreen']?.(false);
            Module['onFullscreen']?.(false);
        }
    },
    $crispSetFullscreen__deps: ['$Browser', '$crispFullscreen', '$crispReleaseFullscreen'],
    $crispSetFullscreen: function(flag) {
        if (!flag) {
            if (crispFullscreen && document.fullscreenElement === crispFullscreen.container)
                document.exitFullscreen().catch(() => {});
            else crispReleaseFullscreen();
            return;
        }
        const canvas = Module['canvas'];
        if (crispFullscreen || !canvas?.parentNode || !document.fullscreenEnabled) return;
        const container = document.createElement('div');
        const onChange = () => {
            if (document.fullscreenElement !== container) {
                crispReleaseFullscreen();
                return;
            }
            Browser.isFullscreen = true;
            Browser.updateCanvasDimensions(canvas);
            canvas.requestPointerLock?.()?.catch(() => {});
            Module['onFullScreen']?.(true);
            Module['onFullscreen']?.(true);
        };
        canvas.before(container);
        container.appendChild(canvas);
        crispFullscreen = {canvas, container, onChange};
        container.addEventListener('fullscreenchange', onChange);
        container.requestFullscreen().catch(() => {
            if (crispFullscreen?.container === container) crispReleaseFullscreen();
        });
    }
});
