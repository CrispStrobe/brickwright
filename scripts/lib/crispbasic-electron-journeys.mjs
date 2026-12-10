// SPDX-License-Identifier: BSD-3-Clause
// One set of public key sequences for the packaged IDE and the focused React tests.
export const starterKeys = {
    keyboard: '1a', sketch: 'f→', piano: 'as', dodgems: 't4i',
    biorhythms: '1', clock: '2', gomoku: 'tvh ', message: ' ', patterns: '34p',
    marslander: 'sv', bugzap: '  ', island: 'b', planets: 'v', bye: 'n',
    greeter: 'Alex\r', rivergame: 'h', turtle: 'TO BOX REPEAT 4 [F N; R 90]\rDO BOX 120\r',
    solver: '9\rLAB\r \r'
};
export const starterLines = {clock: ['12', '34', '56'], biorhythms: ['']};

// Read text as the actual 40 × 32 canvas paints it. Graphics pixels and
// other editor canvases are independent of these short heading assertions.
export function observeStarterHeadings () {
    window.starterText = '';
    const paint = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (...args) {
        const result = Reflect.apply(paint, this, args);
        if (this.canvas.width === 640 && this.canvas.height === 512 &&
            this.canvas.closest('[data-testid="bw-vdu-terminal"]')) {
            window.starterText += args[0];
            if (window.starterText.length > 16384) window.starterText = window.starterText.slice(-8192);
        }
        return result;
    };
}

export const starterWorkshops = {
    keyboard: {keys: '9s', en: 'MY PRACTICE PLAN', de: 'MEIN ÜBUNGSPLAN'},
    dodgems: {keys: 'tjilf', en: 'TRAFFIC LAB', de: 'VERKEHRSLABOR'},
    bugzap: {keys: 'tm', en: 'Frames left to fire', de: 'Zeitfenster in Bildern'},
    marslander: {keys: 'em', en: 'LANDING LAB', de: 'LANDELABOR'}
};
