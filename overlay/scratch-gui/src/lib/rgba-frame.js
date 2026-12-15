// SPDX-License-Identifier: BSD-3-Clause

export function isRgbaFrame (width, height, pixels) {
    if (!Number.isSafeInteger(width) || width <= 0 || !Number.isSafeInteger(height) || height <= 0) return false;
    const required = width * height * 4;
    if (!Number.isSafeInteger(required)) return false;
    if (pixels instanceof ArrayBuffer) return pixels.byteLength === required;
    return (Array.isArray(pixels) || (ArrayBuffer.isView(pixels) && pixels.BYTES_PER_ELEMENT === 1)) &&
        pixels.length === required;
}

// Reuse the image buffer while the guest's mode stays the same. A malformed
// frame or a temporarily unavailable canvas should clear the old picture and
// leave the next complete frame free to repaint it.
export function createRgbaFramePainter (canvas) {
    let image;
    let imageWidth;
    let imageHeight;
    const getContext = () => canvas.getContext('2d');
    const clear = () => {
        image = null;
        try {
            getContext()?.clearRect(0, 0, canvas.width, canvas.height);
        } catch { /* The canvas can be unavailable during a WebView transition. */ }
    };
    return {
        clear,
        paint (width, height, pixels) {
            if (isRgbaFrame(width, height, pixels)) {
                try {
                    const drawing = getContext();
                    if (drawing && !drawing.isContextLost?.()) {
                        if (canvas.width !== width || canvas.height !== height) {
                            canvas.width = width;
                            canvas.height = height;
                        }
                        if (!image || imageWidth !== width || imageHeight !== height) {
                            image = drawing.createImageData(width, height);
                            imageWidth = width;
                            imageHeight = height;
                        }
                        image.data.set(pixels instanceof ArrayBuffer ? new Uint8Array(pixels) : pixels);
                        drawing.putImageData(image, 0, 0);
                        return true;
                    }
                } catch { /* Reject dimensions or buffers the canvas cannot paint. */ }
            }
            clear();
            return false;
        }
    };
}
