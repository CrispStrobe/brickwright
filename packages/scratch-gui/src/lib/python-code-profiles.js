// SPDX-License-Identifier: BSD-3-Clause
// The machine owns the interpreter. Pico destinations share the same saved
// MicroPython document and differ only in how that source reaches the firmware.
const skulpt = {id: 'skulpt', device: null, en: 'Skulpt (browser)', de: 'Skulpt (Browser)'};
const picoSim = {id: 'pico-simulator', device: 'pico', en: 'MicroPython (Pico simulator)', de: 'MicroPython (Pico-Simulator)'};
const picoUsb = {id: 'pico-usb', device: 'pico', en: 'MicroPython (Pico USB)', de: 'MicroPython (Pico-USB)'};

export const pythonCodeProfiles = (lang, device, usbAvailable) => {
    if (lang !== 'python' && !(lang === 'micropython' && device === 'pico')) return [];
    if (device !== 'pico') return [skulpt];
    return usbAvailable ? [picoSim, picoUsb] : [picoSim];
};

export const selectedPythonCodeProfile = (profiles, preferred) =>
    profiles.find(profile => profile.id === preferred) || profiles[0];
