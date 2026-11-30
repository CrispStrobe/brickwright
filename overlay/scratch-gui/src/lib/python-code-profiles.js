// SPDX-License-Identifier: BSD-3-Clause
// The machine owns the interpreter. Pico destinations share the same saved
// MicroPython document and differ only in how that source reaches the firmware.
const skulpt = {id: 'skulpt', device: null, en: 'Skulpt (in app)', de: 'Skulpt (in der App)'};
const picoSim = {id: 'pico-simulator', device: 'pico', en: 'MicroPython (Pico simulator)', de: 'MicroPython (Pico-Simulator)'};
const picoUsb = {id: 'pico-usb', device: 'pico', en: 'MicroPython (Pico USB)', de: 'MicroPython (Pico-USB)'};
const microbitSim = {id: 'microbit-simulator', device: 'microbit',
    en: 'MicroPython (micro:bit simulator)', de: 'MicroPython (micro:bit-Simulator)'};
const calliopeSim = {id: 'calliope-simulator', device: 'calliopemini',
    en: 'MicroPython (Calliope compatible simulator)', de: 'MicroPython (Calliope-kompatibler Simulator)'};
const microbitProfiles = {microbit: microbitSim, calliopemini: calliopeSim};

export const usesMicrobitPythonSimulator = device => Object.hasOwn(microbitProfiles, device);

export const pythonCodeProfiles = (lang, device, usbAvailable) => {
    if (lang !== 'python' && lang !== 'micropython') return [];
    if (usesMicrobitPythonSimulator(device)) return [microbitProfiles[device]];
    if (device === 'pico') return usbAvailable ? [picoSim, picoUsb] : [picoSim];
    return lang === 'python' ? [skulpt] : [];
};

export const pythonCodeProfileAlternatives = (profilesForDevice, currentProfiles) => {
    const active = new Set(currentProfiles.map(profile => profile.id));
    return [null, 'pico', ...Object.keys(microbitProfiles)].flatMap(profilesForDevice)
        .filter(profile => !active.has(profile.id));
};

export const selectedPythonCodeProfile = (profiles, preferred) =>
    profiles.find(profile => profile.id === preferred) || profiles[0];
