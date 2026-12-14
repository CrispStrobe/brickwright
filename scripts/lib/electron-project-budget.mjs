// SPDX-License-Identifier: BSD-3-Clause

export const projectFrameBudget = (id, data) => {
    // A complete 512-mark SKETCH file has a six-byte envelope and a
    // one-byte palette plus six bytes per mark. The varied capacity fixture
    // takes 4,534 real ROM frames to redraw in either language.
    if (id === 'sketch' && data?.length === 6 + 1 + 6 * 512) return 5000;
    // TURTLE validates both endpoints of up to 512 strokes before returning.
    if (id === 'turtle' && data?.length > 1024) return 8000;
    return 2500;
};
