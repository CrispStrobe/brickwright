// SPDX-License-Identifier: BSD-3-Clause
(() => {
    if (new URLSearchParams(location.search).get('board') !== 'calliopemini') return;

    // The PCB image is shared with the Circuit face. The overlays align with
    // its switches and LED pads and follow the MicroPython simulator's DOM API.
    const columns = [210.7, 236.8, 262.7, 288.7, 314.6];
    const rows = [146.2, 171.7, 197, 222.5, 247.8];
    const leds = columns.flatMap(x => rows.map(y =>
        `<use href="#lit-led" x="${x}" y="${y}" style="display:none"/>`
    )).join('');
    const button = (name, x, y) => `<g id="Button${name}" transform="translate(${x} ${y})">
        <rect class="outline" x="-26" y="-26" width="52" height="52" rx="8" fill="transparent"/>
        <circle r="11.6" fill="#121619"/>
    </g>`;

    window.BW_SIMULATOR_BOARD_FACE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-26 9 581 511"
        data-board="calliopemini" aria-label="Calliope mini">
        <defs>
            <rect id="lit-led" width="5.1" height="12.9" rx="2" fill="#ff334f"
                style="filter:drop-shadow(0 0 5px #ff334f)"/>
        </defs>
        <image href="calliope-mini.svg" x="-26" y="9" width="581" height="511" pointer-events="none"/>
        <g id="LEDsOn">${leds}</g>
        ${button('A', 82.2, 221.6)}
        ${button('B', 447.4, 221.3)}
        <g id="Logo" display="none"></g>
        <g id="LitMicrophone" visibility="hidden"></g>
    </svg>`;
})();
