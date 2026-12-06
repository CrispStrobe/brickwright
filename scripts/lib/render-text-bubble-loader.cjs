'use strict';

const patchPath = './render-text-bubble-patch.mjs';

module.exports = function loadTextBubbleSkin(source) {
    this.addDependency(require.resolve(patchPath));
    const done = this.async();
    import(patchPath)
        .then(({patchTextBubbleScale}) => patchTextBubbleScale(source))
        .then(patched => done(null, patched), done);
};
