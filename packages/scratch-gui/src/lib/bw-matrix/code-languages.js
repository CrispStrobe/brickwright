import {cell, deviceById} from './capabilities.js';
import {ackRouteAvailable, ackRouteFor, isAckSourceLanguage} from '../bw-lang/ack.js';
import {cowgolCompilerAvailable, cowgolTargetForDevice} from '../bw-lang/cowgol-compile.js';

export const elksBasicProfile = {id: 'elks-basic', device: 'i8086', dialect: 'elks', standalone: true};
export const mikeosBasicProfile = {id: 'mikeos-basic', device: 'i80386', dialect: 'mikeos', standalone: true};

export const gwBasicProfile = {
    id: 'gwbasic-dos', device: 'i8086', dialect: 'ms', standalone: true,
    guestLibrary: 'gwbasic-dos'
};

const basicProfiles = [
    {id: 'bbc', device: 'z80', dialect: 'bbc'},
    {id: 'ms', device: 'eater6502', dialect: 'ms'},
    {id: 'i8086', device: 'i8086', dialect: 'ms'},
    {id: 'i8086-dos', device: 'i8086', dialect: 'ms'},
    {id: 'i8086-ubasic', device: 'i8086', dialect: 'ms'},
    gwBasicProfile,
    {id: 'pico-bbcbasic', device: 'pico', dialect: 'bbc', media: 'picobb-rp2040'},
    {id: 'pico-piccolo', device: 'pico', dialect: 'piccolo', media: 'piccolobasic-rp2040', standalone: true},
    {id: 'pico-stefan', device: 'pico', dialect: 'stefan', media: 'stefan-basic-rp2040', standalone: true},
    // PicoBB runs the portable library as BASIC source on its original firmware.
    {id: 'pico-crispbasic', device: 'pico', dialect: 'bbc', media: 'picobb-rp2040', standalone: true, library: 'crispbasic'},
    {id: 'bbc-c99', device: 'pico', dialect: 'bbc', compiled: true},
    {id: 'bbc-c99', device: 'arduino-uno', dialect: 'bbc', compiled: true},
    {id: 'bbc-c99', device: 'atmega328p', dialect: 'bbc', compiled: true}
];

// A browser interpreter executes the authored program on the host. Its
// optional Circuit connection validates the displayed board separately; this
// profile does not claim a native interpreter or a firmware toolchain.
const browserBasicProfile = Object.freeze({id: 'crispbasic', dialect: 'bbc', browser: true});

export const basicProfilesFor = device => {
    const profiles = basicProfiles.filter(profile => device ? profile.device === device :
        profile.device !== 'pico' && !profile.compiled);
    // Preserve existing machine/profile defaults. Generic BBC BASIC already
    // offers CrispBASIC; other targets need a separate public browser choice.
    return [...profiles, browserBasicProfile];
};

export const basicProfileFor = (device, preferred) => {
    const profiles = basicProfilesFor(device);
    return profiles.find(profile => profile.id === preferred) || profiles[0];
};

// Native BASIC modes are also accessible from the profile chooser. Selecting
// one of these modes picks its machine, even when the document has no target.
export const basicProfileChoices = device => {
    const candidates = [...basicProfilesFor(device), ...basicProfiles.filter(profile => !profile.compiled)];
    return [...new Map(candidates.map(profile => [profile.id, profile])).values()];
};

export const basicProfileCompatible = (profile, device) =>
    Boolean(profile && (profile.browser || profile.device === device || (!device && profile.id === 'bbc')));

export const picoBasicProfileForDialect = dialect => basicProfiles.find(profile => profile.media && profile.dialect === dialect);

export function standaloneBasicDrafts (buffers) {
    return Object.fromEntries([...basicProfiles, mikeosBasicProfile, elksBasicProfile].filter(profile => profile.standalone && buffers[profile.id] != null)
        .map(profile => [profile.id, buffers[profile.id]]));
}

// This is an editor conversion path to the existing Stage and Circuit VM.
const inAppLanguages = new Set(['pseudocode', 'python', 'javascript', 'c', 'basic', 'cowgol']);
export const codeRunsInApp = lang => inAppLanguages.has(lang) || isAckSourceLanguage(lang);

const canUseCheckedCowgol = device => device !== 'i80386' && deviceById(device)?.programmable !== false;

export function codeLanguageAvailable (lang, device, {remoteImages = true, riscvHosted = true} = {}) {
    if (isAckSourceLanguage(lang)) return !device || Boolean(ackRouteFor(lang, device));
    if (!device || lang === 'pseudocode') return true;
    if (lang === 'c' && ackRouteAvailable(lang, device)) return true;
    if (lang === 'cowgol') return cowgolCompilerAvailable(cowgolTargetForDevice(device)) || canUseCheckedCowgol(device);
    if (lang === 'basic') return basicProfilesFor(device).some(profile => !profile.media || remoteImages);
    if (['fe', 'forth', 'tcl'].includes(lang)) return device === 'i8086' || (device === 'riscv32' && riscvHosted);
    if (device === 'spike') return lang === 'python';
    // DEVICE headers shared with extensions can predate the capability matrix.
    // Leave their existing editors accessible until those targets are described.
    if (!deviceById(device) && device !== 'i80386') return true;
    const native = cell(lang, device)?.native;
    return Boolean(native?.sim || native?.silicon);
}

// Authored text can coexist with generated views of a project. Keep the
// former when a machine hides its editor or regenerates other languages.
export function hiddenCodeDrafts (authored, buffers, device, active) {
    if (!device || !authored) return {};
    return Object.fromEntries(Object.entries(authored).filter(([lang, source]) =>
        lang !== active && source === buffers[lang] && !codeLanguageAvailable(lang, device)));
}
