// The pinned Adafruit PyBadge variant maps D5 to PA16 and D13 to PA23.
const D5 = 1 << 16;
const D13 = 1 << 23;
const PORTA_DIR = 0x41008000;
const PORTA_OUT = 0x41008010;

const readWord = (sim, address) => {
    const bytes = sim.read_memory(address, 4);
    return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(0, true);
};

export function createPybadgeGpio(getSim) {
    let drivenSim = null;
    const release = () => {
        if (!drivenSim) return;
        const sim = drivenSim;
        drivenSim = null;
        sim.set_gpio_external('porta', 16, null);
    };
    return {
        release,
        snapshot(active) {
            const sim = getSim();
            const direction = readWord(sim, PORTA_DIR);
            const output = readWord(sim, PORTA_OUT);
            const canPress = active && !(direction & D5);
            if (!canPress) release();
            return {
                canPress,
                pressed: Boolean(drivenSim),
                d5: direction & D5 ? Boolean(output & D5) : null,
                d13: direction & D13 ? Boolean(output & D13) : null
            };
        },
        setPressed(pressed) {
            if (!pressed) {
                release();
                return;
            }
            const sim = getSim();
            if (drivenSim || readWord(sim, PORTA_DIR) & D5) return;
            sim.set_gpio_external('porta', 16, false);
            drivenSim = sim;
        }
    };
}
