import {downloadGuestNativeArtifact, downloadGuestWebArtifact, freedosBootRevision, guestWebMedia} from './guest-downloads.js';
import {readGuestFileBytes} from './guest-file-bytes.js';
import {createGrafx2Machine, grafx2Download, grafx2License} from './grafx2-dos.js';
import {cuteMouseDownload} from './freedos-mouse.js';
import {createSqliteMachine, readSqliteCode, sqliteDownload, sqliteLicense} from './sqlite-dos.js';
import {createDojsMachine, readDojsCode, dojsDownload, dojsLicense} from './dojs-dos.js';
import {cwsdpmiDownload, djgppDownload} from './freedos-djgpp.js';
import {createTpasmMachine, readTpasmCode, tpasmDownload, tpasmLicense} from './tpasm-dos.js';
import {createImgEditMachine, imgEditDownload, imgEditLicenseUrl} from './imgedit-dos.js';
import {createGifsicleMachine, gifsicleDownload, gifsicleLicenseUrl} from './gifsicle-dos.js';
import {createWdeMachine, wdeDownload, wdeLicenseUrl} from './wde-dos.js';
import {minixCompilerArchive} from './minix-native-cc.js';
import {createMicroWebMachine, microWebDownload, microWebSourceUrl} from './microweb-dos.js';
import {createLdebugMachine, ldebugDownload, ldebugManual} from './ldebug-dos.js';
import {createRelayRoomMachine, frotzDosZip, relayRoomProject, relayRoomRevision, relayRoomZip} from './relay-room.js';
import {gwBasicProfile} from '../bw-matrix/code-languages.js';
import {gwBasicCode} from './gwbasic-dos.js';
import {localSpectrumMedia} from './local-spectrum.js';
import {mikeosBasicCode} from './mikeos-basic.js';
import {elksBootFloppy, elksCompilerDisk, elksDesmetCode, prepareElksDesmetFloppy, verifySavedElksDesmet} from './elks-desmet-c.js';
import {createTinyasmMachine, readTinyasmCode, tinyasmDownloadUrl, tinyasmLicenseUrl} from './tinyasm-dos.js';
import {ambProjectUrl, ambReaderUrl, createAmbMachine} from './amb-dos.js';
import {createUhexMachine, uhexDownloadUrl, uhexProjectUrl} from './uhex-dos.js';
import {berkeleyLogoDosUrl, berkeleyLogoProjectUrl, createBerkeleyLogo53Machine, createBerkeleyLogoMachine, readBerkeleyLogoCode} from './berkeley-logo.js';
import {createOpenGemMachine, cuteMouseSourceUrl, openGemLicenseUrl} from './opengem.js';
import {aliceLicenseUrl, createAlicePascalMachine} from './alice-pascal.js';
import {createZmiyMachine, zmiyDownloadUrl, zmiyProjectUrl} from './zmiy.js';
import {createSopwithMachine, sopwithDosUrl, sopwithSourceUrl} from './sopwith.js';
import {createSudoku86Machine, sudoku86DownloadUrl, sudoku86ProjectUrl} from './sudoku86.js';
import {createKim1Tty} from './kim1-tty.js';
import {kim1T} from './kim1-l10n.js';
import downloadBlob from '../download-blob.js';
import {aceKimMedia} from './ace-kim-library.js';
import {makeT} from '../bw-i18n.js';
import {activateConfig, defaultImageFetcher, sha256Hex} from './activate.js';
import {fromMediaManifest} from './importers.js';
import {validateMachineConfig} from './machine-config.js';
import {readLibraryFloppy} from './local-floppy.js';
import {parseTaliRecovery} from './tali-recovery.js';
import {PICOBB_FLASH} from './pico-basic-flash.js';

const mediaInfo = makeT({
    en: {localSpectrum48: 'Local ZX Spectrum 48K', localSpectrum128: 'Local ZX Spectrum 128K',
        chip8Player: 'Open the saved HTML file in a browser. Press D or Right Arrow to move the marker.',
        cpmWorkbench: 'At A> in Controller, try DIR, TYPE GUIDE.TXT, HELLO or SIEVE. A fresh launch restores drive A.',
        edrDos: 'Try VER, DIR or TYPE in Controller. Use Save image to keep your work. To reopen it, select the saved floppy under this info button and click Run.',
        mikeosBasic: 'Edit and run BASIC in Code, then answer its prompt in Controller. Save image exports your floppy. Select it here and run to reopen its BASIC source.',
        mikeos: 'In Controller, choose Cancel for the command line and try DIR or LINES. Press Esc to leave the graphics demo. To reopen your work, select a floppy exported with Save image here and run it.',
        pdos86: 'Click the Controller screen for keyboard input. Wait for the PCOMM prompt, then try DIR or TYPE README.TXT. Boot can take about three minutes. Use the 80386 entry for file writes.',
        gwBasic: 'Edit the numbered sample in BAS and run it. The program and the interactive Ok prompt appear in Controller.',
        msdos40: 'Click the Controller screen for keyboard input. At A>, try VER or DIR.',
        freedosXt: 'Click the Controller screen and enter DIR or VER at the FreeDOS prompt.',
        svardosInstaller: 'Select the original publisher ZIP, its floppy, or a floppy exported with Save image. In Controller, press Esc at the language menu and try VER or DIR INSTALL.COM.',
        pdos86At: 'Wait for PCOMM, then click the Controller screen. The AT clock supplies timestamps. Use Save image in Controller, then select that floppy here to reopen it.',
        kim1TinyBasic: 'Enter BASIC in Controller. Try PRINT 7*6, or enter numbered lines followed by LIST and RUN.',
        floppyBird: 'Click the Controller screen for keyboard input. Press Space to start and flap. Backspace changes the palette.',
        minix: 'Click the screen and press = to boot MINIX. Log in as root and try ls.', sieve: 'CP/M Sieve',
        minixNativeCc: 'Log in as root in Controller. The hard disk includes the native cc compiler, headers and linker.',
        minixXt: 'Click the Controller screen. Press Esc at the boot monitor, enter rootdev=fd0, then enter boot. At the date prompt, enter 010196120000. Log in as root. To reopen a saved image, use Boot a local 8086 floppy.',
        animation6502: 'Watch the 6502 copy four frames to video RAM at $2000. The screen updates when the guest publishes a frame.',
        tali65c02: 'Choose ACIA in Controller. Define a word, or write grayscale pixels at $3000. Switch to Screen to see the framebuffer.', forthCpm: 'zForth on CP/M',
        taliRecoveryWorksheet: 'Recovery worksheet',
        ackPascal: 'Prints the primes first. The DOS service then reports a file-close error.',
        openseBasic: 'Uses the verified 3.2.1 ROM. You can mount a TAP or standard-speed TZX, or resume a 48K snapshot. Click the Controller screen to type. Alt is Symbol Shift. Use Alt+B for * and Alt+P for quotation marks.',
        dosForth: 'In Controller, enter : SQUARE DUP * ; and then 7 SQUARE . on separate lines.',
        elksDesmet: 'Run opens C in Code and compiles it on ELKS. Use the original ELKS release images, a prepared work floppy, or a disk exported with Save image in Controller.',
        smallC: 'Build C with the guest compiler, assembler and linker. Edit the sample in C and run it again. Output appears in Controller.',
        ubasic: 'Open the sample in BAS. Edit the program and run it again to see the new output in Controller.',
        picoLogoHello: 'Run the compiled Logo application and read its greeting in Controller.',
        picoLogoParcel: 'Type blue or gold at each prompt in the Controller terminal.'},
    de: {localSpectrum48: 'Lokaler ZX Spectrum 48K', localSpectrum128: 'Lokaler ZX Spectrum 128K',
        chip8Player: 'Öffne die gespeicherte HTML-Datei in einem Browser. Drücke D oder Pfeil rechts, um die Markierung zu bewegen.',
        cpmWorkbench: 'Gib bei A> im Controller DIR, TYPE GUIDE.TXT, HELLO oder SIEVE ein. Ein Neustart stellt Laufwerk A wieder her.',
        edrDos: 'Probiere im Controller VER, DIR oder TYPE. Speichere deine Arbeit mit „Abbild speichern“. Wähle zum Öffnen die gespeicherte Diskette hier aus und klicke auf „Starten“.',
        mikeosBasic: 'Bearbeite und starte BASIC im Code-Tab. Antworte dann im Controller. Exportiere die Diskette mit „Abbild speichern“. Wähle sie hier aus und starte sie, um den BASIC-Quelltext wieder zu öffnen.',
        mikeos: 'Wähle im Controller Cancel für die Kommandozeile und probiere DIR oder LINES. Esc beendet die Grafikdemo. Wähle hier ein mit „Abbild speichern“ exportiertes Diskettenabbild und starte es, um deine Arbeit wieder zu öffnen.',
        pdos86: 'Klicke für die Tastatureingabe auf den Controller-Bildschirm. Warte auf die PCOMM-Eingabeaufforderung und probiere DIR oder TYPE README.TXT. Der Start kann etwa drei Minuten dauern. Zum Schreiben von Dateien verwende den 80386-Eintrag.',
        gwBasic: 'Bearbeite das nummerierte Beispiel in BAS und führe es aus. Das Programm und die interaktive Ok-Eingabe erscheinen im Controller.',
        msdos40: 'Klicke für die Tastatureingabe auf den Controller-Bildschirm. Probiere VER oder DIR bei A>.',
        freedosXt: 'Klicke auf den Controller-Bildschirm und gib DIR oder VER ein.',
        svardosInstaller: 'Wähle die Original-ZIP-Datei, das darin enthaltene Diskettenabbild oder ein mit „Abbild speichern“ exportiertes Abbild. Drücke im Sprachmenü im Controller Esc und probiere VER oder DIR INSTALL.COM.',
        pdos86At: 'Warte auf PCOMM und klicke auf den Controller-Bildschirm. Die AT-Uhr liefert Zeitstempel. Speichere das Abbild im Controller und wähle es hier zum erneuten Öffnen aus.',
        kim1TinyBasic: 'Gib BASIC im Controller ein. Probiere PRINT 7*6 oder nummerierte Zeilen mit LIST und RUN.',
        floppyBird: 'Klicke für die Tastatureingabe auf den Controller-Bildschirm. Leertaste startet das Spiel und lässt den Vogel flattern. Rücktaste wechselt die Palette.',
        minix: 'Klicke auf den Bildschirm und drücke =, um MINIX zu starten. Melde dich als root an und probiere ls.', sieve: 'CP/M-Primzahlsieb',
        minixNativeCc: 'Melde dich im Controller als root an. Die Festplatte enthält den cc-Compiler, Header und Linker.',
        minixXt: 'Klicke auf den Controller-Bildschirm. Drücke im Boot-Menü Esc und gib rootdev=fd0 und danach boot ein. Gib bei der Datumsabfrage 010196120000 ein. Melde dich als root an. Gespeicherte Abbilder lassen sich über die lokale 8086-Diskette öffnen.',
        animation6502: 'Der 6502 kopiert vier Bilder in den Bildspeicher ab $2000. Die Anzeige übernimmt fertige Bilder.',
        tali65c02: 'Wähle im Controller ACIA. Definiere ein Wort oder schreibe Graustufenpixel ab $3000. Wähle Bildschirm für die Bildausgabe.', forthCpm: 'zForth unter CP/M',
        taliRecoveryWorksheet: 'Übung zur Fehlerbehebung',
        ackPascal: 'Gibt zuerst die Primzahlen aus. Danach meldet der DOS-Dienst einen Fehler beim Schließen der Datei.',
        openseBasic: 'Verwendet das geprüfte ROM 3.2.1. Du kannst eine TAP- oder Standard-TZX-Datei einlegen oder mit einem 48K-Snapshot fortfahren. Klicke zum Tippen auf den Controller-Bildschirm. Alt ist Symbol Shift. Alt+B ergibt *, Alt+P Anführungszeichen.',
        dosForth: 'Gib im Controller : SQUARE DUP * ; und danach 7 SQUARE . in zwei Zeilen ein.',
        elksDesmet: 'Starten öffnet C im Code-Tab und kompiliert es unter ELKS. Verwende die Originalabbilder von ELKS, eine vorbereitete Arbeitsdiskette oder ein im Controller gespeichertes Abbild.',
        smallC: 'Kompiliere, assembliere und linke C im DOS-Gast. Bearbeite das Beispiel im C-Tab. Die Ausgabe erscheint im Controller.',
        ubasic: 'Öffne das Beispiel in BAS. Bearbeite das Programm und starte es erneut, um die neue Ausgabe im Controller zu sehen.',
        picoLogoHello: 'Starte das kompilierte Logo-Programm und lies die Begrüßung im Controller.',
        picoLogoParcel: 'Gib bei jeder Aufforderung im Controller-Terminal blue oder gold ein.'}
});

export function localizedMedia (item, locale) {
    const {supportSource} = item;
    return {...item, title: item.titleKey ? mediaInfo(locale, item.titleKey) : item.title,
        summary: item.infoKey ? mediaInfo(locale, item.infoKey) : item.summary,
        ...(supportSource?.titleKey && {supportSource: {...supportSource, title: mediaInfo(locale, supportSource.titleKey)}})};
}

// Reviewed manifest references only. Program bytes stay in media-lab.
const floppyBirdRevision = '5c8f3d1fd6e5d8243240d49428bfad36ba95b909';
const floppyBirdImage = `https://raw.githubusercontent.com/icebreaker/floppybird/${floppyBirdRevision}/build/iso/floppybird.img`;
const taliRecoveryRevision = '8bb4288034e4ceeb0a7ace60c368d0fc5ac9170c';
const elksDesmetRevision = '590a17a09bc9f6878952d1a3f66e1494914858e7';
const kim1TinyBasicRevision = 'cceb7b34277a7d189129321f930a70baf2d9f951';
const picoLogoRevision = 'fa14267f8edbcad94b30d14cbf3aed9907ccebc4';
const picoLogoMedia = {
    project: 'pico-logo-rp2040', machine: 'rp2040js', revision: picoLogoRevision,
    license: 'MIT AND BSD-3-Clause AND LicenseRef-Arm-GNU-Runtime',
    licenseFile: `https://github.com/CrispStrobe/brickwright-media-lab/blob/${picoLogoRevision}/projects/pico-logo-rp2040/NOTICES.md`
};
const MEDIA_REVISION = '081bd4156797cf8b14b9ceef7245ff9e100577e5';
const mediaDirectory = item => new URL(`https://raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/${item.revision || MEDIA_REVISION}/projects/${item.project || item.id}/`);

const kim1SectorImage = {
    file: 'sectors.img', sha256: 'a516c3b2aa55cca2ad08e3e333712d4f9c0a2130d0f844d31542d4543cd0ad47'
};
const kim1RamMap = {
    file: 'expanded-ram.raw', sha256: 'd564fab784e543c63fd82ebf6866ef23381642b270705aa9a66bce04d99d4825'
};

const ackSamples = [
    ['pascal', 'ACK Pascal (DOS)', 'sieve.com', 'db1ce4885bc04a942ac503730168af5e639c584a81e1077e3fc7e21fb732ae5c'],
    ['c', 'ACK C (DOS)', 'fact.com', 'f53d2a613deb2b5da1b107c18570ae3e131c532ed76522279acbe85e0c916bf7'],
    ['modula2', 'ACK Modula-2 (DOS)', 'sievemod.com', 'c9be50f40ce0b8076872b861852d7c4e9f99491aabc7fdd0a04122fc6f6c66b1']
].map(([language, title, file, sha256]) => ({
    id: `ack-${language}`, project: 'ack', title, machine: 'i8086',
    license: 'BSD-3-Clause', licenseFile: 'COPYING.ACK',
    ...(language === 'pascal' ? {infoKey: 'ackPascal'} : {}),
    sample: {language, file, sha256}
}));

const pdos86 = {
    project: 'pdos86',
    revision: 'ce65b6ffc4835d0d0ae014cbd6aea6f40890485f',
    license: 'CC0-1.0',
    licenseFile: 'https://github.com/pdos-project/pdos/blob/0fe81209e78d022b40301f86f97c7f4d3e406d0a/readme.txt',
    localFloppy: {name: 'flop360.img', url: 'https://www.pdos.org/flop360.img', file: 'flop360.img', cylinders: 40,
        sha256: 'e977ac9a1c95d283777dbcb0a25e913d977770c6ebbc47ebdda10e46b7d75e0f',
        bootSectorSha256: 'b923053746c439da30c1c652e89dc97440e71f8ccc22d6923fa3338b4371d039'}
};

const msdos40 = {
    project: 'ms-dos-4.00',
    revision: 'c819ba42ecbcddf5fdd5be1f90bdd16c1439b3d4',
    license: 'MIT',
    licenseFile: 'LICENSE',
    infoKey: 'msdos40'
};
const msdos40Floppy = (file, cylinders, sectors, sha256) => ({
    name: file, file, url: new URL(file, mediaDirectory(msdos40)).href, cylinders, sectors, sha256
});

const glabiosFirmware = {project: 'glabios-xt', revision: 'cf72aabf6e174d1027df29a2af946c43886ee61f',
    file: 'glabios-xt.rom', sha256: 'c2bc9ec1893c0ea4098433c862b97e546c4877c6a21c5bc23792ea2b6639c7d4'};
const msdos40XtFloppy = msdos40Floppy('msdos40.img', 40, 9,
    '0321a6ee20cba5e9b1f590a855167c4f972d90a94ede6669c644fdd21a85572a');

const edrDos = {
    project: 'edr-dos', revision: 'ff6e96ef06db1d0f0c6283a8cf78ecbc1ac2b652',
    license: 'DRDOS redistribution grant and GPL-2.0-or-later components', licenseFile: 'README.md',
    infoKey: 'edrDos',
    localFloppy: {
        name: 'Publisher ZIP or edrdos.img', url: 'https://github.com/SvarDOS/edrdos/releases/tag/v20260309',
        file: 'edrdos_20260309_image.zip', hostedArchive: true,
        nativeArtifact: 'edrdos20260309', cylinders: 80, sectors: 18,
        sha256: '24112f637f9a588795d194e2c3b9aa66116781e6a9601d9ff2c0dc7a715631ce',
        async verifySaved (bytes) {
            const bootSectorHash = 'c6d0320adaad9dded557d9d534a4d0a4d9759bdf50f2618cacd646259b7eefa0';
            if (await sha256Hex(bytes.subarray(0, 512)) !== bootSectorHash) {
                throw new Error('Choose a saved EDR-DOS 20260309 floppy. The boot sector differs.');
            }
        },
        archive: {size: 112706, sha256: '9476b59dc44c2418257f085211eb2b714b9dd74dc100dad6473952dd69d338fd',
            member: 'edrdos.img'}
    }
};

const mikeos = {id: 'mikeos-4.7', title: 'MikeOS 4.7', machine: 'i80386', license: 'BSD-3-Clause',
        infoKey: 'mikeos', licenseFile: 'LICENSE.TXT', project: 'mikeos-at',
        revision: '5537d067efcce3f188a9b2764c4862cff7e93e66',
        localFloppy: {name: 'MikeOS ZIP or mikeos.flp', url: 'https://mikeos.sourceforge.net/mikeos-4.7.0.zip',
            file: 'mikeos-4.7-minimal.flp', hostedSha256: 'c83c27fcdcffa295454a4c2b6a07e85aabb8b6d43a940cf8a8e4f46564dc6dd5',
            cylinders: 80, sectors: 18, sha256: 'e48ff6be7482589deeb190c2fd7cc265f180cfa98595bf42980efdb0cd94a9c0',
            verifySaved: async bytes => {
                const bootSectorHash = 'bee4238b85fe3fe63efa4e9c7c1d819df366cf721bd746401d2c62e3fb829d81';
                if (await sha256Hex(bytes.subarray(0, 512)) !== bootSectorHash) {
                    throw new Error('Choose a saved MikeOS 4.7 floppy. The boot sector differs.');
                }
            },
            archive: {size: 787400, sha256: 'c7490936c527213a1413595f2b5005fc32a6af77f231aa1dcd17579f055da1f2',
                member: 'mikeos-4.7.0/disk_images/mikeos.flp'}}};

const minixXt = {id: 'minix-1.7', title: 'MINIX 1.7.5 (XT)', machine: 'i8086',
    license: 'BSD-3-Clause', licenseFile: 'LICENSE', infoKey: 'minixXt',
    revision: '56b3db06ba4a9019297268ba3863aa12d8f1fed7'};
const minixXtDisk = 'minix17.img';

const gwBasicMedia = {id: gwBasicProfile.guestLibrary, title: 'GW-BASIC (FreeDOS XT)', machine: gwBasicProfile.device,
    license: 'MIT interpreter and sample; GPL FreeDOS components', licenseFile: 'README.md', infoKey: 'gwBasic',
    revision: 'c5175dad632c609d22c03b7031f52bb5d8b41e1d'};

export const libraryMedia = [
    {id: 'chip8-octo', title: 'Pulse Panel (CHIP-8)', machine: 'chip8', infoKey: 'chip8Player',
        license: 'MIT', licenseFile: 'LICENSE', revision: '322937a64254e96117ff02f6a0fc2aabc345d30e',
        offlinePlayer: {file: 'pulse-panel.html', size: 50465,
            sha256: '0ec5e2b132a1f8e4e5c4a4d5f8c9a1abc918a5f5dc9e45ec802f809cd5afc960'}},
    {id: 'opense-basic', title: 'OpenSE BASIC 3.2.1', machine: 'zx48', infoKey: 'openseBasic',
        license: 'GPL-2.0-or-later OR CC-BY-SA-3.0',
        licenseFile: 'https://metadata.ftp-master.debian.org/changelogs/main/o/opense-basic/opense-basic_3.2.1-1_copyright',
        localRom: {
            url: 'https://raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/d748cf144b6c19a9817094d688b3c0f20e50f431/opense-basic/opense.rom',
            sha256: '7038f98c22105a03d8416f213fab0b53a248405bbb7e351366f0a7158cae4815'
        },
        guestFiles: [
            {label: 'openseRom', accept: '.rom,.bin', testId: 'bw-mm-opense-rom', required: true, optionalWithDownloads: true},
            {label: 'spectrumTape', accept: '.tap,.tzx', testId: 'bw-mm-opense-tape'},
            {label: 'spectrumSnapshot', accept: '.sna,.z80', testId: 'bw-mm-opense-snapshot'}
        ],
        supportSource: {title: 'OpenSE BASIC source', url: 'https://github.com/CrispStrobe/brickwright-media-lab/tree/d748cf144b6c19a9817094d688b3c0f20e50f431/opense-basic'}},
    {id: 'forth-cpm', title: mediaInfo('en', 'forthCpm'), titleKey: 'forthCpm', machine: 'z80',
        license: 'MIT', licenseFile: 'LICENSE.zforth', revision: 'eb67d8db6145cdbd8f25daa26f0e1bef27d37161',
        cpmForth: {comSha256: '80f30b853e2cd7c886bdf31c2ece93321884e8b5f0994fa16d49a39de897f2a0',
            sourceSha256: 'd5f950df4416fe736ec34ebfd4bd3739f69c1ea5e2416e12747c38798ed173cd'}},
    {id: 'cpm-workbench', title: 'CP/M 2.2 Workbench', project: 'cpm-software', machine: 'z80',
        manifestFile: 'workbench.brickwright-media.json', revision: 'b5c7e7be8d64493783854ba862ad3cfa97198035',
        license: 'BSD-2-Clause', licenseFile: 'LICENSE', infoKey: 'cpmWorkbench', controllerConsole: true},
    {id: 'cpm-software', title: mediaInfo('en', 'sieve'), titleKey: 'sieve', machine: 'z80', license: 'BSD-2-Clause',
        code: {language: 'c', path: 'src/sieve.c', compilerTarget: 'z80-cpm'}},
    {id: 'fe-dos', title: 'fe Lisp (DOS)', machine: 'i8086', license: 'MIT'},
    {id: 'forth-dos', title: 'zForth (DOS)', machine: 'i8086', license: 'MIT'},
    {id: 'f83', title: 'F83 Forth (DOS)', machine: 'i8086', license: 'LicenseRef-Public-Domain',
        licenseFile: 'PUBLIC-DOMAIN.txt', infoKey: 'dosForth', revision: '03f2234017ed9a59ec224da2457d732396e27aeb'},
    {id: 'volksforth', title: 'VolksForth (DOS)', machine: 'i8086', license: 'BSD-2-Clause',
        licenseFile: 'LICENSE', infoKey: 'dosForth', revision: '03f2234017ed9a59ec224da2457d732396e27aeb'},
    {id: 'tcl-dos', title: 'partcl Tcl (DOS)', machine: 'i8086', license: 'MIT'},
    {id: 'ubasic-dos', title: 'uBASIC (DOS)', machine: 'i8086', license: 'BSD-3-Clause',
        infoKey: 'ubasic',
        code: {language: 'basic', path: 'samples/demo.bas', dosSourceName: 'PROG.BAS'}},
    {id: 'elks-desmet-c', title: 'DeSmet C on ELKS', machine: 'i8086', infoKey: 'elksDesmet',
        license: 'GPL-2.0 ELKS · GPL-2.0-or-later DeSmet tools', licenseFile: 'README.md',
        revision: elksDesmetRevision, codeFromFloppy: elksDesmetCode,
        guestFiles: [
            {testId: 'bw-mm-elks-boot-image', label: elksBootFloppy.name, url: elksBootFloppy.url, accept: '.img', required: true},
            {testId: 'bw-mm-elks-compiler-image', label: elksCompilerDisk.name, url: elksCompilerDisk.url,
                accept: '.img', required: true}
        ],
        localFloppy: {
            name: 'Prepared or saved DeSmet work floppy',
            url: `https://github.com/CrispStrobe/brickwright-media-lab/blob/${elksDesmetRevision}/projects/elks-desmet-c/README.md`,
            cylinders: 80, sectors: 18,
            sha256: 'a63c4bdf81cc5d300cbf4ebb17a3a41fa4d718e013d4fcbd3977ce22555e1264',
            verifySaved: verifySavedElksDesmet,
            prepare: prepareElksDesmetFloppy
        }},
    {id: 'small-c', title: 'Small-C 2.5 (DOS)', machine: 'i8086', license: 'LicenseRef-Public-Domain',
        licenseFile: 'PUBLIC-DOMAIN.txt', infoKey: 'smallC', revision: '925c5b12902867b3cd6c87b2450a7183c9db8848',
        code: {language: 'c', path: 'samples/demo.c', compilerTarget: 'i8086-smallc'}},
    {...gwBasicMedia, codeFromFloppy: gwBasicCode,
        localFloppy: {name: 'gwbasic-720.img', file: 'gwbasic-720.img', cylinders: 80,
            url: new URL('gwbasic-720.img', mediaDirectory(gwBasicMedia)).href,
            sha256: '2812409a9422de4fa86ddfa3ab3533aac07c20fe817d59c4cb0e1b9446822eeb'}},
    {...minixXt, localFloppy: {
        name: minixXtDisk, file: minixXtDisk, url: new URL(minixXtDisk, mediaDirectory(minixXt)).href,
        cylinders: 80, sectors: 18, sha256: 'a582fdffd79045b8ff3d1be2a1b35e5f83fa69a99bac444c919097b6409bf359'
    }},
    {id: 'freedos-xt', project: 'dos-guest-media', revision: freedosBootRevision, title: 'FreeDOS 1.4 (XT)',
        machine: 'i8086', license: 'GPL-2.0-or-later', licenseFile: 'README.md', infoKey: 'freedosXt',
        localFloppy: {name: 'freedos-720.img', file: guestWebMedia.freedos720.file, url: guestWebMedia.freedos720.url,
            cylinders: 80, sha256: guestWebMedia.freedos720.sha256}},
    {...msdos40, id: 'ms-dos-4.00', title: 'MS-DOS 4.00 (PC/XT)', machine: 'i8086',
        localFloppy: msdos40XtFloppy},
    {...msdos40, id: 'glabios-dos-xt', title: 'GLaBIOS XT + MS-DOS 4.00', machine: 'i8086',
        xtFirmware: glabiosFirmware,
        supportSource: {title: 'GLaBIOS source (GPL-3.0-or-later)',
            url: new URL('glabios-xt-source.zip', mediaDirectory(glabiosFirmware)).href}},
    {...edrDos, id: 'edr-dos-xt', title: 'EDR-DOS 20260309 (XT)', machine: 'i8086'},
    {...pdos86, id: 'pdos86', title: 'PDOS/86', machine: 'i8086', infoKey: 'pdos86'},
    {id: 'berkeley-logo-dos', title: 'Berkeley Logo 3.6 (DOS)', machine: 'i8086', license: 'GPL-2.0-or-later',
        licenseFile: berkeleyLogoDosUrl, freedosGuest: createBerkeleyLogoMachine, freedosFormat: '120m', readGuestCode: files => readBerkeleyLogoCode(...files), freedosHelp: 'berkeleyLogoHelp',
        supportSource: {title: 'Berkeley Logo', url: berkeleyLogoProjectUrl}},
    {id: 'berkeley-logo53-dos', title: 'Berkeley Logo 5.3 (DOS)', machine: 'i80386',
        license: 'GPL-2.0-or-later Logo · separate DOS runtime terms',
        licenseFile: berkeleyLogoDosUrl, freedosGuest: createBerkeleyLogo53Machine, freedosHelp: 'berkeleyLogo53Help',
        guestPackage: {title: 'Berkeley Logo DOS archive (blogo.exe)', accept: '.exe', localOnly: true, url: berkeleyLogoDosUrl},
        supportSource: {title: 'Berkeley Logo', url: berkeleyLogoProjectUrl}},
    {id: 'sopwith-dos', title: 'Sopwith Author’s Edition (DOS)', machine: 'i8086', license: 'GPL-2.0-or-later',
        licenseFile: 'https://www.gnu.org/licenses/old-licenses/gpl-2.0.html',
        freedosGuest: createSopwithMachine, freedosFormat: '120m', freedosHelp: 'sopwithHelp',
        guestPackage: {url: sopwithDosUrl, title: 'Sopwith Author’s Edition ZIP', localOnly: true},
        supportSource: {title: 'Sopwith source ZIP', url: sopwithSourceUrl}},
    {id: 'relay-room-dos', project: 'punyinform-zmachine', revision: relayRoomRevision,
        title: 'Relay Room (DOS)', machine: 'i8086', license: 'MIT story · GPL-2.0-or-later Frotz',
        licenseFile: 'README.md', freedosGuest: createRelayRoomMachine, freedosHelp: 'relayRoomHelp',
        guestPackage: {url: frotzDosZip, title: 'Frotz 2.55 DOS ZIP', localOnly: true},
        guestFile: {label: 'relayRoomPackage', accept: '.zip', url: relayRoomZip,
            testId: 'bw-mm-relay-room-package', required: true, optionalWithDownloads: true},
        supportSource: {title: 'Relay Room source and notices', url: relayRoomProject}},
    {id: 'tinyasm-dos', title: 'TinyASM (DOS)', machine: 'i8086', license: 'BSD-2-Clause',
        licenseFile: tinyasmLicenseUrl, freedosGuest: createTinyasmMachine, readGuestCode: ([floppy, archive, source], signal) => readTinyasmCode(floppy, archive, source, signal), freedosHelp: 'tinyasmHelp',
        guestPackage: {url: tinyasmDownloadUrl, title: 'FreeDOS TinyASM 2020-11-27a ZIP', localOnly: true},
        guestFile: {label: 'tinyasmSource', accept: '.asm', testId: 'bw-mm-freedos-guest-source'}},
    {id: 'amb-reader', title: 'AMB Reader (DOS)', machine: 'i8086', license: 'MIT',
        licenseFile: ambProjectUrl, freedosGuest: createAmbMachine, freedosHelp: 'ambHelp',
        guestPackage: {url: ambReaderUrl, title: 'AMB Reader ZIP', localOnly: true}, guestFile: {label: 'ambBook', accept: '.amb', testId: 'bw-mm-freedos-guest-book'}},
    {id: 'microweb-dos', title: 'MicroWeb 2.1 (offline)', machine: 'i8086', license: 'GPL-3.0-or-later',
        licenseFile: microWebSourceUrl, freedosGuest: createMicroWebMachine, freedosFormat: '120m', freedosHelp: 'microwebHelp',
        guestPackage: {url: microWebDownload, title: 'Original MicroWeb 2.1 ZIP', localOnly: true},
        guestFile: {label: 'microwebPage', accept: '.html,.htm', testId: 'bw-mm-microweb-page'}},
    {id: 'sqlite-dos', title: 'SQLite 3.46 (DOS)', machine: 'i80386', license: 'Public domain core · separate DOS runtime',
        licenseFile: sqliteLicense, freedosGuest: createSqliteMachine, readGuestCode: files => readSqliteCode(...files), freedosHelp: 'sqliteHelp',
        guestPackage: {url: sqliteDownload, title: 'FreeDOS SQLite 3.46.1r1 ZIP', localOnly: true},
        guestFiles: [
            {label: 'cwsdpmiPackage', accept: '.zip', testId: 'bw-mm-sqlite-cwsdpmi', required: true, url: cwsdpmiDownload},
            {label: 'djgppRuntime', accept: '.zip', testId: 'bw-mm-sqlite-djgpp', required: true, url: djgppDownload},
            {label: 'sqliteDatabase', accept: '.db,.sqlite,.sqlite3', testId: 'bw-mm-sqlite-db'}
        ]},
    {id: 'dojs-dos', title: 'DOjS 1.14 (DOS)', machine: 'i80386', license: 'MIT core · bundled notices',
        licenseFile: dojsLicense, freedosGuest: createDojsMachine, readGuestCode: files => readDojsCode(...files), freedosHelp: 'dojsHelp',
        guestPackage: {url: dojsDownload, title: 'DOjS 1.14 DOS ZIP', localOnly: true},
        guestFile: {label: 'djgppRuntime', accept: '.zip', testId: 'bw-mm-dojs-runtime', required: true},
        supportSource: {title: 'DJGPP 2.05 ZIP', url: djgppDownload}},
    {id: 'tpasm-dos', title: 'TPASM 1.12 (DOS)', machine: 'i80386', license: 'GPL-2.0-only',
        licenseFile: tpasmLicense, freedosGuest: createTpasmMachine, readGuestCode: files => readTpasmCode(...files), freedosHelp: 'tpasmHelp',
        guestPackage: {url: tpasmDownload, title: 'TPASM 1.12 DOS ZIP', localOnly: true},
        guestFile: {label: 'djgppRuntime', accept: '.zip', testId: 'bw-mm-tpasm-runtime', required: true},
        supportSource: {title: 'DJGPP 2.05 ZIP', url: djgppDownload}},
    {id: 'grafx2-dos', title: 'GrafX2 2.2 (DOS)', machine: 'i80386', license: 'GPL-2.0-only core · separate runtime',
        licenseFile: grafx2License, freedosGuest: createGrafx2Machine, freedosHelp: 'grafx2Help',
        guestPackage: {url: grafx2Download, title: 'GrafX2 DOS ZIP', localOnly: true},
        guestFiles: [
            {label: 'cwsdpmiPackage', accept: '.zip', testId: 'bw-mm-grafx2-cwsdpmi', required: true, url: cwsdpmiDownload},
            {label: 'djgppRuntime', accept: '.zip', testId: 'bw-mm-grafx2-djgpp', required: true, url: djgppDownload},
            {label: 'cuteMousePackage', accept: '.zip', testId: 'bw-mm-grafx2-mouse', required: true, url: cuteMouseDownload},
            {label: 'grafx2Tile', accept: '.bmp', testId: 'bw-mm-grafx2-tile'}
        ]},
    {id: 'imgedit-dos', title: 'ImgEdit (DOS)', machine: 'i80386', license: 'BSD-3-Clause',
        licenseFile: imgEditLicenseUrl, freedosGuest: createImgEditMachine, freedosHelp: 'imgEditHelp',
        guestPackage: {url: imgEditDownload, title: 'FreeDOS ImgEdit ZIP', localOnly: true},
        guestFile: {label: 'cuteMousePackage', accept: '.zip', testId: 'bw-mm-cutemouse-package', required: true, optionalWithDownloads: true},
        supportSource: {title: 'CuteMouse 2.1 beta 4 ZIP', url: cuteMouseDownload}},
    {id: 'gifsicle-dos', title: 'gifsicle 1.92a (DOS)', machine: 'i80386', license: 'GPL-2.0-only',
        licenseFile: gifsicleLicenseUrl, freedosGuest: createGifsicleMachine, freedosHelp: 'gifsicleHelp',
        guestPackage: {url: gifsicleDownload, title: 'FreeDOS gifsicle ZIP', localOnly: true},
        guestFile: {label: 'cwsdpmiPackage', accept: '.zip', testId: 'bw-mm-cwsdpmi-package', required: true},
        supportSource: {title: 'FreeDOS CWSDPMI ZIP', url: cwsdpmiDownload}},
    {id: 'wde-dos', title: 'WDe 1.1 (FAT12)', machine: 'i80386', license: 'GPL-2.0-only',
        licenseFile: wdeLicenseUrl, freedosGuest: createWdeMachine, freedosHelp: 'wdeHelp',
        guestPackage: {url: wdeDownload, title: 'FreeDOS WDe 1.1 ZIP', localOnly: true},
        supportSource: {title: 'FAT12 exercise',
            url: 'https://github.com/CrispStrobe/brickwright-media-lab/blob/8905aa6/projects/wde-fat12/README.md'}},
    {id: 'ldebug-dos', title: 'lDebug r10 (DOS)', machine: 'i80386', license: 'MIT',
        licenseFile: ldebugManual, freedosGuest: createLdebugMachine, freedosHelp: 'ldebugHelp',
        guestPackage: {url: ldebugDownload, title: 'Original lDebug r10 ZIP', localOnly: true},
        supportSource: {title: 'Branch exercise',
            url: 'https://github.com/CrispStrobe/brickwright-media-lab/blob/0de786b/projects/ldebug-r10/README.md'}},
    {id: 'uhex-dos', title: 'uHex 1.0.4a (DOS)', machine: 'i80386', license: 'BSD-2-Clause',
        licenseFile: uhexProjectUrl, freedosGuest: createUhexMachine, freedosHelp: 'uhexHelp',
        guestPackage: {url: uhexDownloadUrl, title: 'FreeDOS uHex ZIP', localOnly: true}},
    {id: 'uhex-dos-xt', title: 'uHex 1.0.4a (DOS)', machine: 'i8086', license: 'BSD-2-Clause',
        licenseFile: uhexProjectUrl, freedosGuest: (floppy, signal, file) => createUhexMachine(floppy, signal, file, 'i8086'),
        freedosHelp: 'uhexXtHelp',
        guestPackage: {url: uhexDownloadUrl, title: 'FreeDOS uHex ZIP', localOnly: true}},
    {id: 'zmiy', title: 'Zmiy 0.85.2', machine: 'i8086', license: 'BSD-2-Clause',
        licenseFile: zmiyProjectUrl, freedosGuest: createZmiyMachine, freedosHelp: 'zmiyHelp',
        guestPackage: {url: zmiyDownloadUrl, title: 'Zmiy 0.85.2 ZIP', localOnly: true}},
    ...ackSamples,
    aceKimMedia,
    {id: 'kim1-tiny-basic', title: 'Tiny BASIC for KIM-1', machine: 'kim1', license: 'GPL-3.0-only',
        infoKey: 'kim1TinyBasic', licenseFile: 'COPYING', revision: kim1TinyBasicRevision,
        kim1Basic: {file: 'tinybasic.bin', size: 3002, sha256: '8e53ea85a2e5155918df2f2ed96495f36373efb5d12e8062e853c8ec534261d9'},
        kim1BasicSample: {file: 'total.bas', revision: 'd13fff8fac68085d7f313204501ba13e9928212c',
            sha256: 'd243284d5257cf136aa499dade22e2abe5e9e39d5404ca12d870a94ff7d6bb6a'},
        supportSource: {title: 'Source (ZIP)', url: new URL('tinybasic-source.zip',
            mediaDirectory({id: 'kim1-tiny-basic', revision: kim1TinyBasicRevision})).href}},
    ...[
        ['ram-check', 'KIM-4 RAM Check', '8170c7f0a8af2b7988bd4d3b176efcca2decd020ace6d900d7d961b24239dfea'],
        ['video', 'K-1008 Checkerboard', 'bd193b042c262ef7379b5a99178d8b8575808b75baa0e17f001c85d6d3b79ddf'],
        ['memory-map', 'Programmable Memory Card', 'eec8fc438012602df0f86b15cc18f4572f2aa55e058a7a9b0f84abec7c9a8410', kim1RamMap],
        ['sd-read', 'SPI SD Block Read', 'ab10c1fe35e6b2a01b88426c8612190ff44c5dacf835a9af52c3ab942a6563ca', kim1SectorImage],
        ['corsham-read', 'Corsham Disk Block Read', '3a6fe19806688acf96bf4e3d41f1c54734ef267ae34f5c73a30e936c9b13a798', kim1SectorImage]
    ].map(([preset, title, sha256, image]) => ({
        id: `kim1-expansion-demos/${preset}`, project: 'kim1-expansion-demos', title, machine: 'kim1',
        license: 'MIT', licenseFile: 'LICENSE',
        revision: image ? 'cf41bdea84b034514d9b15291877fbc47a92f8ad' : '5e54caab98d7ca6f641d7cc3e21f2ebdab937400',
        kim1Tape: {preset, file: `${preset}.ptp`, sha256, image}
    })),
    {id: '6502-animation', title: '6502 Animation Lab', machine: 'eater6502',
        license: 'MIT', licenseFile: 'LICENSE', infoKey: 'animation6502', framebufferFormat: 'gray6',
        wiredExample: 'eater6502-bench',
        revision: '5e54caab98d7ca6f641d7cc3e21f2ebdab937400',
        romHash: '45504aefefd3adc676028013b568332289876da79afc3f682045d6052e41c396'},
    ...[
        ['original', 'Steamboat Willie · Original'],
        ['extra-bw', 'Steamboat Willie · Extra BW']
    ].map(([variant, title]) => {
        const media = {
            id: `steamboat-willie-${variant}`, project: 'steamboat-willie/media', title, machine: 'eater6502',
            license: 'GPL-3.0-only', licenseFile: 'LICENSE', manifestFile: `${variant}.json`,
            revision: 'de0983ee494fc5cc70d4582fea974469e5e4ccc7'
        };
        return {...media, supportSource: {title: 'ROM source and build instructions',
            url: new URL('SOURCE.md', mediaDirectory(media)).href}};
    }),
    {id: 'tali-forth-65c02', title: 'Tali Forth 2 with framebuffer', machine: 'eater6502',
        license: 'LicenseRef-Public-Domain', licenseFile: 'LICENSE.upstream', infoKey: 'tali65c02',
        supportSource: {titleKey: 'taliRecoveryWorksheet',
            url: `https://github.com/CrispStrobe/brickwright-media-lab/blob/${taliRecoveryRevision}/projects/tali-forth-65c02/samples/recovery.fs`},
        taliRecovery: {file: 'samples/recovery.fs', sha256: '5d8b3fabd04036041166745c757c01a00223f80c204d07df5c51de8262b40c87'},
        wiredExample: 'eater6502-bench',
        revision: '5e54caab98d7ca6f641d7cc3e21f2ebdab937400',
        romHash: '81c331f6afcd7f7049dbf51e65d839d0a483ef0699697586819bbeff95e74703'},
    mikeos,
    {...mikeos, id: 'mikeos-basic', title: 'MikeOS BASIC', infoKey: 'mikeosBasic', codeFromFloppy: mikeosBasicCode},
    {...msdos40, id: 'ms-dos-4.00-at', title: 'MS-DOS 4.00 (AT)', machine: 'i80386',
        localFloppy: msdos40Floppy('msdos40-at.img', 80, 18, 'b4c31f5da532939a7a47d5f1dd4e940af780099ba121b9fe2362b912142bcf68')},
    {id: 'xv6-x86', title: 'xv6 (extended 386 AT)', machine: 'i80386', license: 'MIT',
        licenseFile: 'media/LICENSE', revision: 'fd2dc10a49d357673c615bc491a5b9ba212d9a7c', xv6: true,
        summary: 'Boots xv6 with two ATA disks and opens COM1 in Controller. Type bwlesson to run the pipe exercise.'},
    {...pdos86, id: 'pdos86-at', title: 'PDOS/86 (AT with RTC)', machine: 'i80386', infoKey: 'pdos86At'},
    {...edrDos, id: 'edr-dos-at', title: 'EDR-DOS 20260309 (AT)', machine: 'i80386'},
    {id: 'svardos-installer', project: 'svardos', title: 'SvarDOS 20250427 installer (AT)', machine: 'i80386',
        revision: '268db7ab0087479f87dfa5231d4a521305851625', infoKey: 'svardosInstaller',
        license: 'MIT and package-specific terms', licenseFile: 'README.md',
        localFloppy: {
            name: 'Publisher ZIP or SvarDOS floppy',
            url: 'http://svardos.org/download/20250427/svardos-20250427-floppy-1.44M.zip',
            cylinders: 80, sectors: 18, sha256: '4db7fcab7388909d8e1d1cd4433f30d96cf3740ae363c889243e9f39bcdccda5',
            verifySaved: async bytes => {
                const bootSectorHash = 'a4b2b5ac5d48163d11cdf0307d469b7e80d0eb087da09792e40a3188761c954b';
                if (await sha256Hex(bytes.subarray(0, 512)) !== bootSectorHash) {
                    throw new Error('Choose a saved SvarDOS 20250427 floppy. The boot sector differs.');
                }
            },
            archive: {size: 1350716, sha256: '3a648ab160167d0e5cc96db35d3bef487c5995a9da93f1262be02ec5c1aca6dd',
                member: 'svdos-1.44M-disk-1.img'}
        }},
    {id: 'minix-2.0', title: 'MINIX 2.0.4', machine: 'i80386', license: 'BSD-3-Clause',
        licenseFile: 'LICENSE', infoKey: 'minix', revision: 'b424a9a6d2826360351d1ed1fbcd7548c4edf9f8'},
    {id: 'minix-native-cc', title: 'MINIX 2.0.4 · native C', machine: 'i80386',
        license: 'BSD-3-Clause', licenseFile: 'https://github.com/davidgiven/minix2/blob/53fce25cc39d7692ed47f89a2b3a6c46f10c61a1/LICENSE',
        infoKey: 'minixNativeCc', minixNativeCc: true,
        guestPackage: {url: minixCompilerArchive.url, title: 'MINIX compiler disk (.img.gz or prepared .img)',
            accept: '.gz,.img', localOnly: true},
        supportSource: {title: 'MINIX disk preparation and C exercise',
            url: 'https://github.com/CrispStrobe/brickwright-media-lab/tree/206e77de1b29cdb0be362775e3c06dc4367b8d6b/projects/minix-2.0-native-cc'}},
    {id: 'floppybird', title: 'Floppy Bird (boot floppy)', machine: 'i80386', license: 'MIT',
        infoKey: 'floppyBird',
        licenseFile: `https://github.com/icebreaker/floppybird/blob/${floppyBirdRevision}/LICENSE`,
        supportSource: {title: 'Publisher release', url: `https://github.com/icebreaker/floppybird/tree/${floppyBirdRevision}`},
        localFloppy: {name: 'floppybird.img', file: floppyBirdImage, url: floppyBirdImage, cylinders: 80, sectors: 18,
            sha256: '5db1b469e25e9eda7b8c0f666d6b655bab083c85618a9453ee72f1201cca840f'}},
    {id: 'alice-pascal', title: 'ALICE Pascal', machine: 'i80386', license: 'Artistic-1.0',
        licenseFile: aliceLicenseUrl, freedosGuest: createAlicePascalMachine, freedosHelp: 'aliceHelp'},
    {id: 'opengem', title: 'OpenGEM 7 RC3', machine: 'i80386', license: 'GPL-2.0-or-later',
        licenseFile: openGemLicenseUrl, freedosGuest: createOpenGemMachine, freedosHelp: 'openGemHelp',
        supportSource: {title: 'CuteMouse', url: cuteMouseSourceUrl}},
    {id: 'sudoku86', title: 'Sudoku86 1.0.3', machine: 'i80386', license: 'BSD-2-Clause',
        licenseFile: sudoku86ProjectUrl, freedosGuest: createSudoku86Machine, freedosHelp: 'sudoku86Help',
        guestPackage: {url: sudoku86DownloadUrl, title: 'Sudoku86 1.0.3 ZIP', localOnly: true},
        guestFile: {label: 'cuteMousePackage', accept: '.zip', testId: 'bw-mm-cutemouse-package',
            required: true, optionalWithDownloads: true, url: cuteMouseDownload},
        supportSource: {title: 'CuteMouse', url: cuteMouseSourceUrl}},
    {id: 'x86-benchmarks/native-sieve', title: 'Native 386 Sieve', machine: 'i80386', license: 'MIT',
        licenseFile: 'LICENSE', revision: 'c8dc584d39b69b1ed9f98af69e548d9da3d5b240', benchmark: 'native-sieve'},
    {id: 'x86-benchmarks/topbench', title: 'TOPBENCH (386)', machine: 'i80386', license: 'MIT', benchmark: 'topbench'},
    {id: 'picobb-rp2040', title: 'PicoBB BBC BASIC', machine: 'rp2040js', license: 'Zlib',
        revision: 'd6f09f79a6c73a2fcdf7f53b75624aa01f096baf',
        flashHash: PICOBB_FLASH.sha256},
    {id: 'piccolobasic-rp2040', title: 'PiccoloBASIC (UART)', machine: 'rp2040js', license: 'BSD-3-Clause',
        licenseFile: 'README.md', revision: 'b1931dbdc0f17978b5db95ac7e9018b19913eaf7'},
    {id: 'stefan-basic-rp2040', title: 'Stefan’s BASIC (UART)', machine: 'rp2040js',
        license: 'BSD-3-Clause AND LGPL-2.1-or-later', licenseFile: 'README.md',
        revision: 'ac3da4ed3ba0d79168903062dbef6667c361c614'},
    {...picoLogoMedia, id: 'pico-logo-hello', title: 'Pico Logo · Hello', manifestFile: 'hello.json',
        infoKey: 'picoLogoHello'},
    {...picoLogoMedia, id: 'pico-logo-parcel', title: 'Pico Logo · Parcel', manifestFile: 'parcel.json',
        infoKey: 'picoLogoParcel'},
    ...localSpectrumMedia
];

export async function readMediaManifest (url, {signal} = {}) {
    const response = await fetch(url, {redirect: 'error', signal});
    if (!response.ok) throw new Error(`Manifest HTTP ${response.status}`);
    return response.json();
}

function verifyXv6Manifest (manifest) {
    const slots = manifest.slots;
    const validDisk = slot => typeof slot?.url === 'string' && /^[a-f0-9]{64}$/i.test(slot.sha256) &&
        Number.isSafeInteger(slot.bytes) && slot.bytes >= 512 && slot.bytes % 512 === 0;
    if (manifest.boot !== true || manifest.machineConfig !== 'xv6-4m' || manifest.bios?.kind !== 'bochs-lgpl' ||
        manifest.nativeBlocks || !slots || Object.keys(slots).length !== 2 ||
        !validDisk(slots.hdd) || !validDisk(slots.filesystem)) {
        throw new Error('The xv6 manifest needs a boot disk and a filesystem disk with checksums and sector-aligned sizes.');
    }
}

async function resolveLibraryMedia (item, {signal} = {}) {
    const baseUrl = mediaDirectory(item);
    const source = new URL(item.manifestFile || 'brickwright-media.json', baseUrl).href;
    const manifest = await readMediaManifest(source, {signal});
    signal?.throwIfAborted();
    // ACK's pinned manifest predates the license field. Its sibling COPYING.ACK
    // and the per-program hashes were reviewed when these entries were admitted.
    const reviewedLegacyLicense = item.project === 'ack' && item.licenseFile === 'COPYING.ACK' &&
        manifest.license == null;
    if (manifest.machine !== item.machine ||
        (!reviewedLegacyLicense && manifest.license !== item.license) || manifest.boot === false) {
        throw new Error('Media manifest differs from the reviewed catalog entry.');
    }
    if (item.xv6) verifyXv6Manifest(manifest);
    let launchManifest = manifest;
    if (item.xtFirmware) {
        const {file, sha256} = item.xtFirmware;
        const floppy = msdos40XtFloppy;
        if (manifest.slots?.floppy !== floppy.file || manifest.floppy?.sha256 !== floppy.sha256) {
            throw new Error('DOS floppy differs from the reviewed XT image.');
        }
        launchManifest = {...manifest, title: item.title, machineConfig: 'PCXT8086_FIRMWARE',
            slots: {
                floppy: {url: floppy.url, sha256: floppy.sha256},
                bios: {url: new URL(file, mediaDirectory(item.xtFirmware)).href, sha256}
            },
            widgets: [{name: 'PC CGA', type: 'simplevga', source: 'video', config: {width: 720, height: 400}}]};
    }
    if (item.sample) {
        const sample = manifest.programs?.find(program => program.language === item.sample.language);
        if (sample?.slots?.com !== item.sample.file || sample.program?.kind !== 'dos') {
            throw new Error('DOS sample differs from the reviewed catalog entry.');
        }
        launchManifest = {...manifest, title: item.title, license: item.license, program: sample.program,
            slots: {com: {url: item.sample.file, sha256: item.sample.sha256}}};
    }
    if (item.cpmForth) {
        const {comSha256, sourceSha256} = item.cpmForth;
        if (manifest.program?.kind !== 'cpm' || manifest.slots?.com !== 'FORTH.COM' ||
            manifest.mount?.['PROG.FTH'] !== 'samples/demo.fth') {
            throw new Error('CP/M Forth media differs from the reviewed catalog entry.');
        }
        launchManifest = {...manifest, slots: {com: {url: 'FORTH.COM', sha256: comSha256}},
            mount: {'PROG.FTH': {url: 'samples/demo.fth', sha256: sourceSha256}}};
    }
    if (item.flashHash) {
        launchManifest = {...launchManifest, slots: {...launchManifest.slots,
            flash: {url: launchManifest.slots.flash, sha256: item.flashHash}}};
    }
    if (item.romHash) {
        launchManifest = {...launchManifest, slots: {...launchManifest.slots,
            rom: {url: launchManifest.slots.rom, sha256: item.romHash}}};
    }
    if (item.framebufferFormat) {
        const {framebuffer, frameSerialAddress} = manifest.observation;
        const {address, width, height, stride} = framebuffer;
        const chip = manifest.machineConfig.chips.find(entry => entry.kind === 'framebuffer' && entry.at === address)?.name;
        launchManifest = {...launchManifest, program: {...launchManifest.program, framebuffer: {
            chip, at: address, width, height, stride, format: item.framebufferFormat, publishAt: frameSerialAddress
        }}};
    }
    const config = fromMediaManifest(launchManifest, {source, baseUrl: baseUrl.href});
    const verdict = validateMachineConfig(config);
    if (!verdict.ok) throw new Error(verdict.errors.join('; '));
    return {config, manifest};
}

export async function readTaliRecoverySource (item, signal) {
    const {file, sha256} = item.taliRecovery;
    const url = new URL(file, mediaDirectory({...item, revision: taliRecoveryRevision})).href;
    const {bytes} = await defaultImageFetcher({url, sha256}, {signal});
    signal?.throwIfAborted();
    return new TextDecoder().decode(bytes);
}

export async function readTaliRecovery (item, signal) {
    return parseTaliRecovery(await readTaliRecoverySource(item, signal));
}

export async function openLibraryMedia (item, options) {
    const {config} = await resolveLibraryMedia(item, options);
    return config;
}

export async function openLibraryXv6 (item, file, signal) {
    signal?.throwIfAborted();
    if (!item.xv6) throw new Error('Choose an xv6 machine.');
    const {config, manifest} = await resolveLibraryMedia(item, {signal});
    if (!file) return {config};
    const size = manifest.slots.filesystem.bytes;
    if (file.size !== size) throw new Error(`Choose the ${size}-byte filesystem image saved from xv6.`);
    const bytes = await readGuestFileBytes(file, size, 'xv6 filesystem image', signal);
    const url = 'local-media:xv6-filesystem';
    config.slots = {...config.slots, filesystem: {url}};
    return {config, fetcher: (ref, opts) => ref.url === url ? {bytes} : defaultImageFetcher(ref, opts)};
}

export async function saveLibraryPlayer (item, signal) {
    const {file, size, sha256} = item.offlinePlayer;
    const url = new URL(file, mediaDirectory(item)).href;
    const blob = await downloadGuestWebArtifact({url, file, size, sha256}, signal);
    signal?.throwIfAborted();
    await downloadBlob(file, blob.slice(0, blob.size, 'text/html'), {allowBrowserShare: false});
}

export function libraryLicenseUrl (item) {
    return item.licenseFile ? new URL(item.licenseFile, mediaDirectory(item)).href : null;
}

export async function loadLibraryFloppy (item, localFile, signal, nativeDownload, sourceFiles) {
    if (!localFile && item.localFloppy.prepare) return item.localFloppy.prepare(sourceFiles || [], signal);
    if (!localFile && item.localFloppy.nativeArtifact && nativeDownload) {
        const archive = await downloadGuestNativeArtifact(item.localFloppy.nativeArtifact, {...nativeDownload, signal});
        return readLibraryFloppy(archive, item, signal);
    }
    if (localFile || !item.localFloppy.file) return readLibraryFloppy(localFile, item, signal);
    const {file, sha256, hostedSha256 = sha256, hostedArchive, archive} = item.localFloppy;
    const url = new URL(file, mediaDirectory(item)).href;
    const {bytes} = await defaultImageFetcher({url, sha256: hostedArchive ? archive.sha256 : hostedSha256}, {signal});
    signal?.throwIfAborted();
    return readLibraryFloppy(new Blob([bytes]), item, signal);
}

const tinyBasicPrompt = /(?:^|\r?\n)>\s*$/;

// Use the latest echoed LIST command and the following BASIC prompt to
// delimit the guest listing even after the serial history has wrapped.
export function kim1TinyBasicListing (transcript, locale = 'en') {
    const echo = [...transcript.matchAll(/(?:^|\n)(?:> *)? *LIST\r+\n/g)].at(-1);
    const listing = echo && transcript.slice(echo.index + echo[0].length);
    const lines = listing && tinyBasicPrompt.test(listing) ?
        listing.replace(tinyBasicPrompt, '').trim().split(/\r?\n/).filter(Boolean) : null;
    if (!lines || lines.some(line => !/^ *[1-9]\d{0,4} +[\x20-\x7e]+$/.test(line))) {
        throw new Error(kim1T(locale, 'tinyBasicListingError'));
    }
    return lines.length ? lines.map(line => line.trim()).join('\n') + '\n' : '';
}

// The KIM serial receiver keeps the latest 8 KiB. Reserve room for LIST's echo and prompt.
const tinyBasicListingLimit = 8192 - 64;

export function parseKim1TinyBasicListing (text, locale = 'en') {
    const listing = new Map();
    for (const [index, raw] of text.split(/\r\n|\n|\r/).entries()) {
        const line = raw.trim();
        if (!line) continue;
        const match = /^([1-9]\d{0,4}) +([\x20-\x7e]+)$/.exec(line);
        const number = Number(match?.[1]);
        if (!match || number > 32767 || line.length > 79 || listing.has(number)) {
            throw new Error(kim1T(locale, 'tinyBasicOpenLine', {line: index + 1}));
        }
        listing.set(number, match[2]);
    }
    const lines = [...listing].sort(([a], [b]) => a - b).map(([number, statement]) => `${number} ${statement}`);
    if (lines.reduce((size, line) => size + line.length + 2, 0) > tinyBasicListingLimit) {
        throw new Error(kim1T(locale, 'tinyBasicOpenSize'));
    }
    return lines;
}

export async function readKim1TinyBasicSample (item, signal) {
    const {file, revision, sha256} = item.kim1BasicSample;
    const url = new URL(file, mediaDirectory({...item, revision})).href;
    const {bytes} = await defaultImageFetcher({url, sha256}, {signal});
    signal?.throwIfAborted();
    return new TextDecoder().decode(bytes);
}

export async function createLibraryKim1TinyBasic (item, locale = 'en', signal, {runSample = false, source} = {}) {
    signal?.throwIfAborted();
    const {file, sha256, size} = item.kim1Basic;
    const url = new URL(file, mediaDirectory(item)).href;
    const [{bytes}, listing] = await Promise.all([
        defaultImageFetcher({url, sha256}, {signal}),
        runSample ? readKim1TinyBasicSample(item, signal) : source
    ]);
    signal?.throwIfAborted();
    if (bytes.length !== size) throw new Error('Tiny BASIC image has an unexpected size.');
    const {formatKim1Program} = await import(/* webpackChunkName: "bw-kim1-tty" */ 'bw-board/kim1-machine.js');
    signal?.throwIfAborted();
    const image = Object.fromEntries(Array.from(bytes, (byte, index) => [0x0200 + index, byte]));
    const program = formatKim1Program({image, expanded: true});
    const newSession = async (startup = []) => {
        const session = await createKim1Tty({
            locale,
            setup: control => control('loadProgram', program),
            boot: '0200 G',
            bootPrompt: /Tiny BASIC[\s\S]*\r?\n>\s*$/,
            commandPrompt: /(?:\r?\n|^)(?:[>?]|KIM>)\s*$/,
            startup,
            startupPrompt: tinyBasicPrompt,
            title: item.title,
            inputLabel: 'BASIC',
            maxInputLength: 79,
            textExport: {
                label: kim1T(locale, 'tinyBasicSave'),
                notReady: kim1T(locale, 'tinyBasicSaveWait'),
                command: 'LIST',
                ready: tinyBasicPrompt,
                save: (transcript, isCurrent) => downloadBlob('PROGRAM.BAS',
                    new Blob([kim1TinyBasicListing(transcript, locale)], {type: 'text/plain'}), {isCurrent})
            },
            help: `${item.summary} ${kim1T(locale, 'tinyBasicOpenHelp')}`
        });
        session.importFileLabel = kim1T(locale, 'tinyBasicOpen');
        session.openBasic = async (input, abortSignal) => {
            abortSignal?.throwIfAborted();
            if (input.size > 2 * tinyBasicListingLimit) throw new Error(kim1T(locale, 'tinyBasicOpenSize'));
            const lines = parseKim1TinyBasicListing(await input.text(), locale);
            abortSignal?.throwIfAborted();
            return prepareListing(lines, abortSignal);
        };
        return session;
    };
    const prepareListing = async (lines, abortSignal, run = false) => {
        const check = () => kim1T(locale, 'tinyBasicOpenRejected');
        const startup = lines.map(line => ({
            line,
            check: response => /(?:^|\n) *Error \d+/i.test(response) ? check() : null
        }));
        startup.push({
            line: 'LIST',
            check: response => {
                const actual = parseKim1TinyBasicListing(kim1TinyBasicListing(response, locale), locale);
                return actual.join('\n') === lines.join('\n') ? null : check();
            }
        });
        if (run) startup.push({
            line: 'RUN',
            check: response => /(?:^|\n)TOTAL42\r?\n/.test(response) ? null : kim1T(locale, 'tinyBasicSampleFailed')
        });
        const candidate = await newSession(startup);
        try {
            await candidate.prepare(abortSignal);
            abortSignal?.throwIfAborted();
            return candidate;
        } catch (error) {
            candidate.dispose();
            throw error;
        }
    };
    if (listing === undefined) return newSession();
    return prepareListing(parseKim1TinyBasicListing(listing, locale), signal, runSample);
}

export async function readKim1LibraryTape (item, {signal} = {}) {
    const {preset, file, sha256, image} = item.kim1Tape;
    const directory = mediaDirectory(item);
    const load = asset => defaultImageFetcher({url: new URL(asset.file, directory).href, sha256: asset.sha256}, {signal});
    const [tape, mounted] = await Promise.all([load({file, sha256}), image && load(image)]);
    return {preset, title: item.title, program: new TextDecoder('utf-8', {fatal: true}).decode(tape.bytes),
        image: mounted?.bytes};
}

export async function readLibraryCode (item, {signal} = {}) {
    if (!item.code) return null;
    const url = new URL(item.code.path, mediaDirectory(item));
    const response = await fetch(url, {redirect: 'error', signal});
    if (!response.ok) throw new Error(`Source HTTP ${response.status}`);
    return {language: item.code.language, text: await response.text(), title: item.title,
        machine: item.machine, url: url.href, compilerTarget: item.code.compilerTarget, dosSourceName: item.code.dosSourceName};
}

export async function loadPicoBasicFirmware (profile, {signal} = {}) {
    const entry = libraryMedia.find(item => item.id === profile.media);
    const config = await openLibraryMedia(entry, {signal});
    if (!config.slots.flash?.sha256) throw new Error('Pico BASIC firmware has no pinned SHA-256.');
    const {bootMedia} = await activateConfig(config, {signal});
    if (bootMedia?.slot !== 'flash' || bootMedia.picoBasicConsole !== profile.dialect) {
        throw new Error('Pico BASIC firmware does not match the selected profile.');
    }
    return bootMedia.bytes;
}
