// Machine Manager — the library surface (design §4.6, §8 step 3).
//
// A modal over the shared machine store: browse the saved machines, run one,
// duplicate/delete, and import/export. Opened from the code-tab device
// dropdown's "Manage machines…" entry (it dispatches `bw-open-machine-manager`;
// gui.jsx renders this). It is a picker + config surface — it adds NO pane: a
// machine's screen/keyboard are its Widgets (§4.2/§4.5), reached by Run.
//
// Defensive by construction (every store call is async and may reject; the
// browser store can be a memory fallback) so a storage hiccup never blanks the
// app. Inline styles, matching the rest of tw-pseudocode.

import React from 'react';
import {readLocalXtFloppy} from '../../lib/bw-machines/local-floppy.js';
import {readGuestFileBytes} from '../../lib/bw-machines/guest-file-bytes.js';
import {readLocalSpectrum} from '../../lib/bw-machines/local-spectrum.js';
import {PDP11_DEVICE, PDP11_LABEL, PDP11_LICENSE, downloadPdp11Disk, readPdp11Disk} from '../../lib/bw-lang/ack-pdp11.js';
import {createPdp11Terminal} from '../../lib/bw-machines/pdp11-terminal.js';
import {createM68kTerminal, M68K_ROM_MAX_BYTES, M68K_SERIAL_LABEL, M68K_SERIAL_MACHINE, m68kSerialDemo}
    from '../../lib/bw-machines/m68k-terminal.js';
import {makeT} from '../../lib/bw-i18n.js';
import {kim1T} from '../../lib/bw-machines/kim1-l10n.js';
import {currentBox, overlayStyleFor, subscribeVisualViewport} from '../../lib/visual-viewport.js';
import {
    fromMediaManifest, fromDosboxConf
} from '../../lib/bw-machines/importers.js';
import {
    newMachineConfig, usesWiredCircuit, validateMachineConfig, i8086RomPreset, virtual8086Presets, graphics8086Presets
} from '../../lib/bw-machines/machine-config.js';
import {readOpenSeMedia} from '../../lib/bw-machines/opense-basic.js';
import {openMinixCompilerDisk, openMinixSavedCompilerDisk} from '../../lib/bw-machines/minix-native-cc.js';
import {localDosboxMachine} from '../../lib/bw-machines/local-dosbox.js';
import {readDosPackageZip, DOS_PACKAGE_LIMITS} from '../../lib/bw-machines/dos-package-zip.js';
import {localDosPackage} from '../../lib/bw-machines/local-dos-package.js';
import guestArtifacts from '../../lib/bw-machines/guest-downloads.json';
import {canDownloadGuest, canDownloadGuestInput, canDownloadGuestOnWeb, dojsMediaProject, guestMediaProject,
    resolveGuestDownloads} from '../../lib/bw-machines/guest-downloads.js';
import {nativeDocumentsAvailable} from '../../lib/tauri-bridge.js';
import {downloadFreedosFloppy, freedosFloppyZipUrl, freedosGuestFormat} from '../../lib/bw-machines/freedos-guest.js';
import {localAtBiosMachine, localFreedosVgaMachine} from '../../lib/bw-machines/local-freedos-vga.js';
import {openConfiguredCircuit} from '../../lib/bw-machines/machine-launch-control.js';
import {activateConfig, defaultImageFetcher} from '../../lib/bw-machines/activate.js';
import {remoteMachineImagesAllowed} from '../../lib/distribution-policy.js';
import {CIRCUIT_LIBRARY_MACHINES, libraryCircuitPrograms} from '../../lib/bw-machines/library-circuits.js';
import {
    createLibraryKim1TinyBasic, libraryMedia, libraryLicenseUrl, loadLibraryFloppy, localizedMedia, openLibraryMedia,
    openLibraryXv6, readKim1LibraryTape, readKim1TinyBasicSample, readLibraryCode, readMediaManifest,
    readTaliRecovery, readTaliRecoverySource, saveLibraryPlayer
} from '../../lib/bw-machines/library-media.js';
import {chip8RuntimeNotices, loadChip8PulsePanel} from '../../lib/bw-machines/chip8.js';
import {createTaliWorksheetCode} from '../../lib/bw-machines/tali-recovery.js';
import {aceKimLicenses, createLibraryAceKim} from '../../lib/bw-machines/ace-kim-library.js';
import {createXkimTerminal, readXkimMedia, XKIM_SOURCE} from '../../lib/bw-machines/kim1-xkim.js';
import {
    canRunKim1PascalSample, kim1CpmProfiles, loadKim1CpmMedia, loadKim1PascalMedia, readKim1AsmWorkspace, readKim1PascalWorkspace, createKim1CpmTerminal,
    createKim1PascalTerminal, mayBeCompactKim1Pascal, kim1PascalRecipe
} from '../../lib/bw-machines/kim1-cpm65.js';
import {lessonMachines, lessonT} from '../../lib/bw-machines/lessons.js';

const standalonePlayers = [
    {id: 'pcRunner', src: './static/portable-pc/player/index.html'},
    {id: 'cpuRunner', src: './static/portable-cpu/demo/index.html'}
];

const T = {
    en: {
        wiredFirmware: 'Wired firmware',
        ambHelp: 'The built-in manual opens in Controller. Use Tab, Enter and Esc to navigate.',
        ambBook: 'AMB book (optional)',
        localXt: 'Boot a local 8086 floppy',
        localSpectrumInfo: 'Choose your ROM files and optionally a tape, a snapshot, or both. The files stay in this session.',
        localSpectrumRom: 'System ROM (16 KiB)',
        localSpectrumEditorRom: '128K editor ROM (16 KiB)',
        localSpectrumBasicRom: '48K BASIC ROM (16 KiB)',
        localXtInfo: 'Select a raw floppy image in 360 KiB, 720 KiB, 1.2 MB or 1.44 MB format.',
        tinyasmHelp: 'Edit the sample in Code and choose Assemble & Run (TinyASM). Output appears in Controller. You can also import ASCII ASM. Use Save image to keep the source, listing and COM file.',
        tinyasmSource: 'ASM source (optional)',
        uhexXtHelp: 'Edit SAMPLE.BIN, press Alt+S, then Esc. Click Save image to download the floppy.',
        microwebHelp: 'In Controller, Tab selects a link, Enter follows it and Esc returns to DOS. An optional ASCII HTML file replaces INDEX.HTM.',
        microwebPage: 'Start page (optional)',
        djgppRuntime: 'DJGPP 2.05 ZIP',
        sqliteDatabase: 'Saved LAB.DB (optional)',
        sqliteHelp: 'Edit and run SQL in Code. Results and the SQLite prompt appear in Controller. Type .quit before downloading LAB.DB.',
        dojsHelp: 'Edit the sketch in Code. Click the Controller screen and press Space to move the square and save FRAME.BMP.',
        tpasmHelp: 'Edit the 6502 source in Code and assemble it in FreeDOS. Download PROG.HEX in Controller, then open it in the KIM-1 Code tab.',
        grafx2Tile: 'Saved TILE.BMP (optional)',
        grafx2Help: 'Choose a color and paint in Controller. Right-click the disk icon and confirm to save, then download TILE.BMP. Select it here to continue editing.',
        imgEditHelp: 'Draw on DOT.BMP with the Controller mouse. Choose File → Save in ImgEdit, then Save image in Controller.',
        cuteMousePackage: 'CuteMouse ZIP',
        gifsicleHelp: 'Controller builds DEMO.GIF with two frame delays. Use Save image to keep it.',
        cwsdpmiPackage: 'CWSDPMI ZIP',
        wdeHelp: 'Inspect and edit the sample FAT12 volume in Controller. F7 saves the current sector.',
        relayRoomPackage: 'Relay Room lesson ZIP',
        relayRoomHelp: 'In Controller, type TAKE JUMPER, NORTH, then PUT JUMPER IN RELAY. SAVE creates a Quetzal file. Quit Frotz before using Save image.',
        ldebugHelp: 'In Controller, type G 103 to break at CMP, T to step, and G to finish. Q returns to DOS.',
        uhexHelp: 'In Controller, edit the bytes in SAMPLE.BIN and press Alt+S to save. Press Esc to close uHex, then click Save image.',
        path: 'Execution path', allPaths: 'All paths', functionalPath: 'Functional (fast)', circuitPath: 'Circuits',
        emptyPath: 'No matching entries for this path.',
        circuitExamples: 'Circuit examples', runOnCircuit: 'Run on circuit',
        runTaliRecovery: 'Run recovery worksheet',
        editTaliRecovery: 'Edit worksheet in Code',
        runTaliRecoveryWired: 'Run worksheet on circuit',
        wired386Title: 'Intel386 DX memory and POST',
        wired386Info: 'Open the wired SRAM and ROM lesson. Run on the Circuit bench to see the POST byte.',
        wired386Open: 'Open circuit',
        wired386COM1Title: 'Intel386 DX COM1 echo',
        wired386COM1Info: 'Run the wired circuit, then send a line in the Controller terminal.',
        local386: 'Local 386 media',
        localDos: 'Boot a local DOSBox HDD',
        invalidLocalConf: 'Expected a DOSBox configuration with a [dosbox], [cpu], or [autoexec] section.',
        readingLocalConf: 'Reading configuration…', unreadableLocalConf: 'Configuration unreadable',
        localDosInfo: 'Select a raw hard-disk image. An optional DOSBox configuration supplies the 386 CPU and disk geometry. Its imgmount filename must match the image.',
        localPackage: 'Local DOS package (STORED ZIP)',
        localPackageInfo: 'Select an uncompressed ZIP up to 16 MiB containing one DOSBox configuration and its matching raw hard-disk image.',
        localFreeDos: 'FreeDOS VGA (named 386 profile)',
        localFreeDosInfo: 'Boot from a selected floppy or type-1 HDD. Leave the ROM fields empty to use the bundled BIOS and VGA firmware.',
        localFreeDosHosted: 'Boot downloads the FreeDOS 1.4 floppy when no local disk is selected.',
        bootDisk: 'Boot disk',
        bootPackage: 'Boot package HDD',
        bootFreeDos: 'Boot FreeDOS VGA',
        freedosMedia: 'FreeDOS media',
        localFloppyOverride: 'Local image (optional)',
        xv6Restore: 'Reopen saved filesystem (optional)',
        autoGuest: 'Run downloads the verified boot disk and program files. Choose local files here to override those downloads.',
        guestDownloadFailed: 'Download failed. Open ⓘ to use local files. ',
        localMediaOverride: 'optional local override',
        minixSavedDisk: 'Open saved MINIX disk',
        autoGuestBoot: 'Run downloads the FreeDOS boot floppy if you leave its field empty.',
        nativeFloppy: 'Run downloads the verified publisher ZIP. You can also use a local copy.',
        openseRom: 'OpenSE BASIC ROM',
        spectrumTape: 'Tape (.tap or standard-speed .tzx, optional)',
        spectrumSnapshot: 'Snapshot (.sna or .z80, optional)',
        autoFloppy: 'Run downloads the verified image from Media Lab. You can also use a local copy.',
        berkeleyLogo53Help: 'Choose the publisher archive, then use the Logo prompt in Controller. Try PRINT SUM 40 2.',
        berkeleyLogoHelp: 'Edit the square in Code and choose Run Logo. The turtle draws in Controller.',
        sopwithHelp: 'Click the Controller screen. X and Z adjust throttle. Comma and slash pitch up and down. The DOS binary contains a separately licensed Microsoft runtime.',
        zmiyHelp: 'In Controller, use the arrows to steer, P to pause and Esc to quit.',
        sudoku86Help: 'In Controller, left-click to enter a digit or right-click to make a pencil mark. F5 saves the puzzle and F7 restores it.',
        openGemHelp: 'Move the pointer over the Controller screen to use the mouse.',
        aliceHelp: 'ALICE opens DEMO.AP in Controller. Press F1 to run it. Use Save image in Controller to keep guest files.',
        bootBios: 'Boot BIOS only',
        diskImage: 'Disk image',
        zipFile: 'ZIP file',
        floppy: 'Floppy',
        pcRunner: '386 PC player', cpuRunner: 'CPU ROM runner', backToMachines: 'Back to machines',
        title: 'Machines', empty: 'No machines yet — import one below.',
        runInController: 'Run in Controller', runtimeNotices: 'Runtime notices',
        downloadPlayer: 'Download offline player', downloadingPlayer: 'Downloading player…',
        run: 'Run', dup: 'Duplicate', del: 'Delete', close: 'Close',
        importL: 'Import a manifest URL, machine JSON, or DOSBox .conf',
        importB: 'Import', exportB: 'Export all',
        imported: 'Imported.', exported: 'Exported below — copy it.', removed: 'Deleted.',
        duped: 'Duplicated.', badImport: 'Could not import: ',
        nativeBlocks: 'Native blocks (experimental)', nativeSaved: 'Execution setting saved.'
    },
    de: {
        wiredFirmware: 'Firmware für die Schaltung',
        ambHelp: 'Das Handbuch öffnet sich im Controller. Navigiere mit Tab, Enter und Esc.',
        ambBook: 'AMB-Buch (optional)',
        localXt: 'Lokale 8086-Diskette starten',
        localSpectrumInfo: 'Wähle deine ROM-Dateien und bei Bedarf eine Kassette, einen Snapshot oder beides. Die Dateien bleiben in dieser Sitzung.',
        localSpectrumRom: 'System-ROM (16 KiB)',
        localSpectrumEditorRom: '128K-Editor-ROM (16 KiB)',
        localSpectrumBasicRom: '48K-BASIC-ROM (16 KiB)',
        localXtInfo: 'Wähle ein Rohabbild mit 360 KiB, 720 KiB, 1,2 MB oder 1,44 MB.',
        tinyasmHelp: 'Bearbeite das Beispiel im Code-Tab und wähle Assemblieren & starten (TinyASM). Die Ausgabe erscheint im Controller. Du kannst auch eine ASCII-ASM-Datei importieren. Mit Abbild speichern bleiben Quelltext, Listing und COM-Datei erhalten.',
        tinyasmSource: 'ASM-Quelltext (optional)',
        uhexXtHelp: 'Bearbeite SAMPLE.BIN, drücke Alt+S und dann Esc. Wähle Abbild speichern.',
        microwebHelp: 'Tab wählt im Controller einen Link, Enter öffnet ihn und Esc kehrt zu DOS zurück. Eine optionale ASCII-HTML-Datei ersetzt INDEX.HTM.',
        microwebPage: 'Startseite (optional)',
        djgppRuntime: 'DJGPP 2.05 ZIP',
        sqliteDatabase: 'Gespeicherte LAB.DB (optional)',
        sqliteHelp: 'Bearbeite und starte SQL im Code-Tab. Ergebnisse und die SQLite-Eingabe erscheinen im Controller. Beende SQLite mit .quit, bevor du LAB.DB herunterlädst.',
        dojsHelp: 'Bearbeite die Skizze im Code-Tab. Klicke auf den Controller-Bildschirm und drücke die Leertaste, um das Quadrat zu bewegen und FRAME.BMP zu speichern.',
        tpasmHelp: 'Bearbeite den 6502-Quelltext im Code-Tab und assembliere ihn in FreeDOS. Lade PROG.HEX im Controller herunter und öffne die Datei im KIM-1-Code-Tab.',
        grafx2Tile: 'Gespeicherte TILE.BMP (optional)',
        grafx2Help: 'Wähle im Controller eine Farbe und zeichne. Klicke mit der rechten Maustaste auf das Diskettensymbol und bestätige. Lade TILE.BMP herunter, um die Datei hier weiterzubearbeiten.',
        imgEditHelp: 'Zeichne mit der Controller-Maus auf DOT.BMP. Wähle in ImgEdit File → Save und dann im Controller Abbild speichern.',
        cuteMousePackage: 'CuteMouse ZIP',
        gifsicleHelp: 'Im Controller entsteht DEMO.GIF mit zwei Bildlaufzeiten. Speichere anschließend das Abbild.',
        cwsdpmiPackage: 'CWSDPMI ZIP',
        wdeHelp: 'Im Controller kannst du das FAT12-Beispielabbild untersuchen und bearbeiten. F7 speichert den aktuellen Sektor.',
        relayRoomPackage: 'Relay Room Übungs-ZIP',
        relayRoomHelp: 'Gib im Controller TAKE JUMPER, NORTH und PUT JUMPER IN RELAY ein. SAVE schreibt eine Quetzal-Datei. Beende Frotz, bevor du das Abbild speicherst.',
        ldebugHelp: 'Gib im Controller G 103 für den Haltepunkt bei CMP, T für einen Schritt und G zum Fortsetzen ein. Q kehrt zu DOS zurück.',
        uhexHelp: 'Bearbeite SAMPLE.BIN im Controller und speichere mit Alt+S. Beende uHex mit Esc und wähle Abbild speichern.',
        path: 'Ausführungspfad', allPaths: 'Alle Pfade', functionalPath: 'Funktional (schnell)', circuitPath: 'Schaltungen',
        emptyPath: 'Keine passenden Einträge für diesen Pfad.',
        circuitExamples: 'Schaltungsbeispiele', runOnCircuit: 'Auf Schaltung starten',
        runTaliRecovery: 'Übungsblatt starten',
        editTaliRecovery: 'Übungsblatt in Code bearbeiten',
        runTaliRecoveryWired: 'Übungsblatt auf Schaltung starten',
        wired386Title: 'Intel386 DX mit Speicher und POST',
        wired386Info: 'Öffne die SRAM- und ROM-Schaltung. Starte sie im Schaltungseditor, um das POST-Byte zu sehen.',
        wired386Open: 'Schaltung öffnen',
        wired386COM1Title: 'Intel386 DX COM1-Echo',
        wired386COM1Info: 'Starte die Schaltung und sende eine Zeile im Controller-Terminal.',
        local386: 'Lokale 386-Medien',
        localDos: 'Lokales DOSBox-Festplattenabbild starten',
        invalidLocalConf: 'Erwartet wird eine DOSBox-Konfiguration mit einem Abschnitt [dosbox], [cpu] oder [autoexec].',
        readingLocalConf: 'Konfiguration wird gelesen…', unreadableLocalConf: 'Konfiguration nicht lesbar',
        localDosInfo: 'Wähle ein Rohabbild der Festplatte. Eine optionale DOSBox-Konfiguration legt die 386-CPU und die Geometrie fest. Der Dateiname im imgmount-Befehl muss zum Abbild passen.',
        localPackage: 'Lokales DOS-Paket (unkomprimiertes ZIP)',
        localPackageInfo: 'Wähle ein unkomprimiertes ZIP bis 16 MiB mit einer DOSBox-Konfiguration und dem passenden Rohabbild der Festplatte.',
        localFreeDos: 'FreeDOS VGA (386-Profil)',
        localFreeDosInfo: 'Starte von einer ausgewählten Diskette oder Typ-1-Festplatte. Leere ROM-Felder verwenden das mitgelieferte BIOS und die VGA-Firmware.',
        localFreeDosHosted: 'Ohne lokales Abbild lädt Starten die FreeDOS-1.4-Diskette herunter.',
        bootDisk: 'Festplatte starten',
        bootPackage: 'Paket-Festplatte starten',
        bootFreeDos: 'FreeDOS VGA starten',
        freedosMedia: 'FreeDOS-Medium',
        localFloppyOverride: 'Lokales Abbild (optional)',
        xv6Restore: 'Gespeichertes Dateisystem öffnen (optional)',
        autoGuest: 'Starten lädt die geprüfte Startdiskette und Programmdateien. Hier kannst du stattdessen lokale Dateien wählen.',
        guestDownloadFailed: 'Download fehlgeschlagen. Öffne ⓘ, um lokale Dateien zu verwenden. ',
        localMediaOverride: 'optionale lokale Datei',
        minixSavedDisk: 'Gespeicherte MINIX-Festplatte öffnen',
        autoGuestBoot: 'Wenn das Diskettenfeld leer bleibt, lädt Starten die FreeDOS-Startdiskette herunter.',
        nativeFloppy: 'Starten lädt die geprüfte ZIP-Datei des Herausgebers. Du kannst auch eine lokale Kopie verwenden.',
        openseRom: 'OpenSE-BASIC-ROM',
        spectrumTape: 'Kassette (.tap oder .tzx mit Standardtempo, optional)',
        spectrumSnapshot: 'Snapshot (.sna oder .z80, optional)',
        autoFloppy: 'Starten lädt das geprüfte Abbild aus dem Media Lab. Du kannst auch eine lokale Kopie verwenden.',
        berkeleyLogo53Help: 'Wähle das Originalarchiv und nutze die Logo-Eingabe im Controller. Probiere PRINT SUM 40 2.',
        berkeleyLogoHelp: 'Bearbeite das Quadrat im Code-Tab und wähle Logo ausführen. Die Turtle zeichnet im Controller.',
        sopwithHelp: 'Klicke auf den Controller-Bildschirm. X und Z regeln den Schub. Komma und Schrägstrich steuern die Neigung. Die DOS-Datei enthält eine separat lizenzierte Microsoft-Laufzeitbibliothek.',
        zmiyHelp: 'Im Controller steuern die Pfeiltasten, P pausiert und Esc beendet das Spiel.',
        sudoku86Help: 'Im Controller trägt ein Linksklick eine Ziffer ein, ein Rechtsklick setzt eine Notiz. F5 speichert das Rätsel, F7 lädt es.',
        openGemHelp: 'Bewege den Zeiger über den Controller-Bildschirm, um die Maus zu verwenden.',
        aliceHelp: 'ALICE öffnet DEMO.AP im Controller. F1 startet das Programm. Abbild speichern im Controller sichert die Gastdateien.',
        bootBios: 'Nur BIOS starten',
        diskImage: 'Festplattenabbild',
        zipFile: 'ZIP-Datei',
        floppy: 'Diskette',
        pcRunner: '386-PC-Player', cpuRunner: 'CPU-ROM starten', backToMachines: 'Zurück zu Maschinen',
        title: 'Maschinen', empty: 'Noch keine Maschinen vorhanden.',
        runInController: 'Im Controller starten', runtimeNotices: 'Runtime-Lizenzen',
        downloadPlayer: 'Offline-Player herunterladen', downloadingPlayer: 'Player wird heruntergeladen…',
        run: 'Starten', dup: 'Duplizieren', del: 'Löschen', close: 'Schließen',
        importL: 'Manifest-URL, Maschinen-JSON oder DOSBox-Konfiguration importieren',
        importB: 'Importieren', exportB: 'Alle exportieren',
        imported: 'Importiert.', exported: 'Exportiert. Kopiere die Daten unten.', removed: 'Gelöscht.',
        duped: 'Dupliziert.', badImport: 'Import fehlgeschlagen: ',
        nativeBlocks: 'Native Blöcke (experimentell)', nativeSaved: 'Ausführungseinstellung gespeichert.'
    }
};
const tr = makeT(T);
const DOSBOX_PROFILE_HEADER = /^[^\S\r\n]*\[(?:dosbox|cpu|autoexec)\][^\S\r\n]*(?:[;#][^\r\n]*)?$/im;

const modeBadge = m => (m === 'wired' ? '🔌 wired' : m === 'auto' ? '◐ auto' : '⚙ functional');

const pdp11T = makeT({
    en: {
        title: 'UNIX V7 command console', local: 'Open RL02 disk…', license: 'Read the Ancient UNIX license',
        accept: 'Accept and run', credit: 'This product includes software developed or owned by Caldera International, Inc.',
        info: 'Run commands in Controller. Save image keeps files written inside UNIX V7.'
    },
    de: {
        title: 'UNIX-V7-Konsole', local: 'RL02-Abbild öffnen…', license: 'Ancient UNIX-Lizenz lesen',
        accept: 'Akzeptieren und starten', credit: 'Dieses Produkt enthält Software, die von Caldera International, Inc. entwickelt wurde oder dem Unternehmen gehört.',
        info: 'Führe Befehle im Controller aus. Mit Abbild speichern bleiben in UNIX V7 geschriebene Dateien erhalten.'
    }
});

const machineLabels = {i8086: '8086', i80286: '80286', i80386: '80386',
    eater6502: '6502', kim1: 'KIM-1 (6502)', z80: 'Z80',
    cp1: 'Kosmos CP1 (8049)', microtronic: 'Busch Microtronic (TMS1600)', cardiac: 'CARDIAC', chip8: 'CHIP-8',
    [PDP11_DEVICE]: 'PDP-11', riscv32: 'RISC-V (RV32IMA)', rp2040js: 'Raspberry Pi Pico (RP2040)', [M68K_SERIAL_MACHINE]: M68K_SERIAL_LABEL};
const machineOrder = Object.keys(machineLabels);
const machineRank = kind => {
    const rank = machineOrder.indexOf(kind);
    return rank < 0 ? machineOrder.length : rank;
};
const sortMachines = (a, b) => machineRank(a) - machineRank(b) || a.localeCompare(b);

const btn = {padding: '4px 10px', borderRadius: 6, border: '1px solid #cbd5e1',
    background: '#fff', cursor: 'pointer', fontSize: 12};
const primary = {...btn, background: 'linear-gradient(135deg,#4c97ff,#4280d7)', color: '#fff', border: 'none'};
const rowStyle = {display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', fontSize: 13};
const fieldsStyle = {...rowStyle, fontSize: 11, marginTop: 4};

function MachineEntry({title, info, infoPrefix, actions, children, rowAttributes}) {
    const [showInfo, setShowInfo] = React.useState(false);
    const infoLabel = `${infoPrefix} ${title}`;
    return (
        <div {...rowAttributes} style={{padding: '6px 0', borderBottom: '1px solid #f1f5f9'}}>
            <div style={rowStyle}>
                <strong style={{flex: '1 1 130px', minWidth: 0, overflowWrap: 'anywhere'}}>
                    <span>{title}</span>{info && <button type="button" title={infoLabel} aria-label={infoLabel}
                        aria-expanded={showInfo} data-testid="bw-mm-item-info"
                        style={{...btn, marginInlineStart: 6, padding: '1px 5px', color: '#334155'}}
                        onClick={() => setShowInfo(open => !open)}>ⓘ</button>}
                </strong>
                {actions}
            </div>
            {showInfo && info && <div data-testid="bw-mm-item-description"
                style={{fontSize: 12, color: '#334155', margin: '5px 0', lineHeight: 1.45}}>
                {info}
            </div>}
            {children}
        </div>
    );
}

export default function MachineManager({store, onRun, onClose, locale, preferredMachine, wiredPresets, onOpenExample, onOpenWired386DX, onOpenWired386DXCOM1, onRunKim1Tty, onOpenKim1Code, onOpenKim1BasicCode, onOpenKim1PascalCode, onRunAceKim, onRunChip8, onRunM68k, onRunPdp11}) {
    // WHERE THE SCREEN IS, not where the page is. `inset: 0` covers the LAYOUT
    // viewport, which this app floors at 1024px wide — so on a 430pt phone the
    // modal centred at x=512 and its buttons sat off the side of the screen.
    // Reported from iOS as "cannot import a machine"; Playwright could not
    // click them either, because a fixed element cannot be scrolled into a
    // visual viewport. On a desktop the two boxes agree and this is inert.
    const [vvBox, setVvBox] = React.useState(currentBox);
    React.useEffect(() => subscribeVisualViewport(setVvBox), []);
    const overlayBox = overlayStyleFor(vvBox,
        typeof window === 'undefined' ? 0 : window.innerWidth);
    const [machines, setMachines] = React.useState([]);
    const [standalonePlayerId, setStandalonePlayerId] = React.useState(null);
    const [machineFilter, setMachineFilter] = React.useState(preferredMachine || '');
    const [query, setQuery] = React.useState('');
    const [openGroups, setOpenGroups] = React.useState({});
    const [graphics8086, setGraphics8086] = React.useState('cga-demo');
    const [machinePaths, setMachinePaths] = React.useState(() =>
        preferredMachine && wiredPresets?.length ? {[preferredMachine]: 'circuit'} : {});
    const searchText = query.trim().toLowerCase();
    const searching = Boolean(searchText);
    const openByDefault = Boolean(machineFilter) || searching;
    const infoPrefix = /^de/i.test(locale) ? 'Informationen zu' : 'About';
    const matchesType = kind => !machineFilter || kind === machineFilter;
    const matchesTitle = (title, kind) => [title, kind, machineLabels[kind]]
        .some(value => String(value || '').toLowerCase().includes(searchText));
    const matchingMachines = machines.filter(machine => matchesType(machine.machine) && matchesTitle(machine.title, machine.machine));
    const matchingPresets = matchesType(preferredMachine)
        ? (wiredPresets || []).filter(preset => matchesTitle(preset.title, preferredMachine)) : [];
    const showLocal386 = matchesType('i80386');
    const matchesLocalMedia = key => matchesTitle(t('local386'), 'i80386') || matchesTitle(t(key));
    const mediaAllowed = remoteMachineImagesAllowed();
    const [showPdp11License, setShowPdp11License] = React.useState(false);
    const pdp11 = key => pdp11T(locale, key);
    const [nativeGuestDownloads, setNativeGuestDownloads] = React.useState(false);
    React.useEffect(() => {
        if (!mediaAllowed) return;
        let active = true;
        nativeDocumentsAvailable().then(available => {
            if (active) setNativeGuestDownloads(available);
        });
        return () => { active = false; };
    }, [mediaAllowed]);
    const availableMedia = libraryMedia.filter(item => mediaAllowed || item.localFloppy || item.localSpectrum || item.localRom || item.guestPackage?.localOnly);
    const matchingMedia = availableMedia.map(item => localizedMedia(item, locale))
        .filter(item => matchesType(item.machine) && matchesTitle(item.title, item.machine));
    const [circuits, setCircuits] = React.useState(null);
    const [cpmProfile, setCpmProfile] = React.useState(kim1CpmProfiles[0]);
    const cpmCanDownload = mediaAllowed && Boolean(cpmProfile.hosted);
    const [cpmFile, setCpmFile] = React.useState(null);
    const cpmCompactPascal = mayBeCompactKim1Pascal(cpmProfile, cpmFile);
    const canRunCpmPascal = canRunKim1PascalSample(cpmProfile, cpmFile, mediaAllowed);
    const [cpmDisk, setCpmDisk] = React.useState(null);
    const [xkimRom, setXkimRom] = React.useState(null);
    const [xkimMedia, setXkimMedia] = React.useState([]);
    const [xkimMediaKind, setXkimMediaKind] = React.useState('files');
    const [xkimTimerLine, setXkimTimerLine] = React.useState('none');
    const controllerRequest = React.useRef(null);
    React.useEffect(() => () => { controllerRequest.current = null; }, []);
    const [launching, setLaunching] = React.useState(null);
    const [lessonBusy, setLessonBusy] = React.useState(null);
    const [status, setStatus] = React.useState('');
    const [text, setText] = React.useState('');
    const textRequest = React.useRef(null);
    React.useEffect(() => () => textRequest.current?.abort(), []);
    const [localDisk, setLocalDisk] = React.useState(null);
    const [localConfStatus, setLocalConfStatus] = React.useState(null);
    const [xtFloppy, setXtFloppy] = React.useState(null);
    const [localNativeBlocks, setLocalNativeBlocks] = React.useState(false);
    const [dosPackageFile, setDosPackageFile] = React.useState(null);
    const [dosPackageBusy, setDosPackageBusy] = React.useState(false);
    const [guestMedia, setGuestMedia] = React.useState({});
    const [guestPackages, setGuestPackages] = React.useState({});
    const [guestFiles, setGuestFiles] = React.useState({});
    const mediaLaunch = React.useRef(null);
    const launchOwner = React.useRef(null);
    const localMediaLaunch = React.useRef(null);
    const cancelLaunch = React.useCallback(() => {
        launchOwner.current = null;
        const request = mediaLaunch.current;
        mediaLaunch.current = null;
        request?.abort();
    }, []);
    React.useEffect(() => cancelLaunch, [cancelLaunch]);
    const dosPackageOwner = React.useRef({mounted:true,epoch:{},file:null,busy:false,request:null});
    React.useEffect(() => {
        const owner = dosPackageOwner.current; owner.mounted = true;
        return () => {
            owner.mounted = false;
            owner.epoch = {};
            owner.request?.abort();
        };
    }, []);
    const [freeMedia, setFreeMedia] = React.useState({});
    const [freeNativeBlocks, setFreeNativeBlocks] = React.useState(false);
    const t = k => tr(locale, k);
    const kim = (key, values) => kim1T(locale, key, values);

    const listRequest = React.useRef(null);
    const refresh = React.useCallback(async () => {
        const request = {};
        listRequest.current = request;
        try {
            const updatedMachines = await store.list();
            if (listRequest.current === request) setMachines(updatedMachines);
        } catch (error) {
            if (listRequest.current === request) setStatus(error.message);
        }
    }, [store]);

    React.useEffect(() => {
        refresh();
        return () => { listRequest.current = null; };
    }, [refresh]);

    const invalidateDosPackage = () => {
        const owner = dosPackageOwner.current;
        const pending = owner.busy;
        owner.epoch = {}; owner.busy = false;
        owner.request?.abort();
        if (owner.mounted) {
            setDosPackageBusy(false);
            if (pending) setStatus('DOS package cancelled by another action');
        }
    };
    const resetLaunch = () => {
        cancelLaunch();
        controllerRequest.current = null;
        setLaunching(null);
        setLessonBusy(null);
    };
    const cancelMediaLaunch = id => {
        if (launchOwner.current?.id !== id) return;
        resetLaunch();
        setStatus('');
    };
    const closeManager = event => {
        invalidateDosPackage();
        textRequest.current?.abort();
        resetLaunch();
        if (onClose) onClose(event);
    };
    const runConfiguredMachine = async (cfg, options) => {
        const result = await onRun?.(cfg, options);
        return openConfiguredCircuit(result, onOpenExample, options.signal);
    };
    const run = async (cfg, opts, {localMediaKind = null} = {}) => {
        invalidateDosPackage();
        resetLaunch();
        const request = new AbortController();
        mediaLaunch.current = request;
        if (localMediaKind) localMediaLaunch.current = {request, kind: localMediaKind};
        const {signal} = request;
        setLaunching(cfg.id);
        try {
            const result = await runConfiguredMachine(cfg, {...opts, signal});
            if (signal.aborted || result === false) return;
        } catch (error) {
            if (!signal.aborted) setStatus(error.message);
            return;
        } finally {
            if (localMediaLaunch.current?.request === request) localMediaLaunch.current = null;
            if (mediaLaunch.current === request) {
                mediaLaunch.current = null;
                setLaunching(null);
            }
        }
        onClose?.();
    };
    const cancelLocalMediaLaunch = kind => {
        const owner = localMediaLaunch.current;
        if (owner?.kind === kind && mediaLaunch.current === owner.request) resetLaunch();
    };
    const selectLocalDisk = file => {
        cancelLocalMediaLaunch('raw-hdd');
        setLocalDisk(file);
    };
    const runLocal = async () => {
        if (localConfStatus || !localDisk || !onRun) return;
        try {
            const confText = DOSBOX_PROFILE_HEADER.test(text) ? text : '';
            const size = localDisk.size;
            const cfg = localDosboxMachine({confText,
                fileName: localDisk.name, byteLength: size,
                nativeBlocks: localNativeBlocks});
            await run(cfg, {fetcher: async (ref, options) => ref.url === 'local-media:disk'
                ? {bytes: await readGuestFileBytes(localDisk, size, 'hard disk image', options?.signal)}
                : defaultImageFetcher(ref, options)}, {localMediaKind: 'raw-hdd'});
        } catch (e) { setStatus(e.message); }
    };
    const selectDosPackage = file => {
        const owner = dosPackageOwner.current;
        if (!owner.mounted) return;
        owner.epoch = {}; owner.file = file; owner.busy = false;
        owner.request?.abort();
        setDosPackageFile(file); setDosPackageBusy(false);
        setStatus(file ? `Selected DOS package: ${file.name}` : '');
    };
    const runDosPackage = async () => {
        const owner = dosPackageOwner.current, file = owner.file, epoch = owner.epoch;
        if (!owner.mounted || owner.busy || !file) return;
        resetLaunch();
        const current = () => owner.mounted && owner.epoch === epoch && owner.file === file;
        const request = new AbortController();
        owner.request = request;
        owner.busy = true; setDosPackageBusy(true);
        setStatus('Checking bounded STORED DOS package…');
        try {
            if (!Number.isSafeInteger(file.size) || file.size < 22 || file.size > DOS_PACKAGE_LIMITS.rawBytes) {
                throw new Error('DOS package: select a non-empty STORED ZIP of at most 16 MiB');
            }
            const archive = await file.arrayBuffer(); if (!current()) return;
            const entries = await readDosPackageZip(archive); if (!current()) return;
            const selected = localDosPackage(entries);
            setStatus(`DOS package: ${selected.selectedConfig} → ${selected.selectedImage}`);
            if (typeof onRun !== 'function') throw new Error('DOS package: machine runner unavailable');
            const result = await onRun(selected.config, {signal: request.signal, fetcher: async ref => {
                if (!current()) throw new Error('DOS package selection changed');
                if (ref.url !== 'local-media:disk') throw new Error('DOS package: no unselected media or network fallback');
                return {bytes:selected.bytes};
            }});
            if (!current() || result === false || result?.mode === 'cancelled') return;
        } catch (error) {
            if (current()) setStatus(error.message || String(error));
            return;
        } finally {
            if (owner.request === request) owner.request = null;
            if (current()) {owner.busy = false; setDosPackageBusy(false);}
        }
        onClose?.();
    };
    const runBios = async () => {
        try {
            const cfg = localAtBiosMachine(freeMedia);
            const firmware = new Map([
                ['local-media:bios', {file: freeMedia.bios, size: freeMedia.bios?.size, label: 'AT BIOS ROM'}],
                ['local-media:vga-rom', {file: freeMedia.vgaRom, size: freeMedia.vgaRom?.size, label: 'VGA option ROM'}]
            ]);
            await run(cfg, {fetcher: async (ref, options) => {
                const entry = firmware.get(ref.url);
                return entry?.file
                    ? {bytes: await readGuestFileBytes(entry.file, entry.size, entry.label, options?.signal)}
                    : defaultImageFetcher(ref, options);
            }}, {localMediaKind: 'at-bios'});
        } catch (error) { setStatus(error.message); }
    };
    const runVirtual8086 = (...preset) => {
        const {config, options} = i8086RomPreset(...preset);
        return run(config, options);
    };
    const runFree386 = () => launch('freedos-vga', async () => {
        const build = new AbortController();
        mediaLaunch.current = build;
        const {signal} = build;
        try {
            const media = {...freeMedia};
            if (!media.hdd && !media.floppy && mediaAllowed) {
                media.floppy = await downloadFreedosFloppy('120m', signal);
            }
            signal.throwIfAborted();
            const cfg = localFreedosVgaMachine({...media, nativeBlocks: freeNativeBlocks});
            const files = {};
            const selected = [
                ['hdd', media.hdd, 'hard disk image'],
                ['floppy', media.floppy, 'FreeDOS floppy'],
                ['bios', media.bios, 'AT BIOS ROM'],
                ['vga-rom', media.vgaRom, 'VGA option ROM']
            ].filter(([, file]) => file).map(([slot, file, label]) => ({slot, file, label, size: file.size}));
            for (const {slot, file, label, size} of selected) {
                files[slot] = await readGuestFileBytes(file, size, label, signal);
            }
            const result = await onRun(cfg, {signal, fetcher: ref => {
                const slot = ref.url.slice('local-media:'.length);
                if (!Object.prototype.hasOwnProperty.call(files, slot)) {
                    throw new Error(`no selected ${slot} media`);
                }
                return Promise.resolve({bytes: files[slot]});
            }});
            return signal.aborted || result?.mode === 'cancelled' ? false : result;
        } catch (error) {
            if (signal.aborted) return false;
            throw error;
        } finally {
            if (mediaLaunch.current === build) mediaLaunch.current = null;
        }
    });
    // A LESSON fetches its media on Run (megabytes, SHA-256-checked), so it is
    // AWAITED: the modal stays open saying what it is fetching, and a refusal
    // (a hash mismatch names the slot) is shown here instead of vanishing into
    // an unhandled rejection behind a closed modal.
    const allLessons = React.useMemo(() => lessonMachines(locale), [locale]);
    const lessons = allLessons.filter(lesson => matchesType(lesson.config.machine) && matchesTitle(lesson.config.title, lesson.config.machine));
    const machineKinds = [...new Set([preferredMachine, 'i8086', 'i80386', ...(onRunM68k ? [M68K_SERIAL_MACHINE] : []),
        ...(onRunPdp11 ? [PDP11_DEVICE] : []), ...CIRCUIT_LIBRARY_MACHINES,
        ...allLessons.map(lesson => lesson.config.machine), ...availableMedia.map(item => item.machine),
        ...machines.map(machine => machine.machine)].filter(Boolean))].sort(sortMachines);
    const circuitTitle = example => example.title?.[/^de/i.test(locale) ? 'de' : 'en'] || example.title?.en || example.id;
    const canOpenExample = !!onOpenExample;
    const showCircuitPrograms = canOpenExample && (!machineFilter || CIRCUIT_LIBRARY_MACHINES.includes(machineFilter));
    React.useEffect(() => {
        if (!canOpenExample) return undefined;
        const controller = new AbortController();
        const {signal} = controller;
        fetch('examples/index.json', {signal}).then(response => {
            if (!response.ok) throw new Error(`Examples HTTP ${response.status}`);
            return response.json();
        }).then(index => {
            if (signal.aborted) return;
            const list = Array.isArray(index) ? index : index?.examples;
            if (!Array.isArray(list)) throw new Error('Invalid example catalog');
            setCircuits(libraryCircuitPrograms(list));
        }).catch(error => {
            if (!signal.aborted) setStatus(error.message);
        });
        return () => controller.abort();
    }, [canOpenExample]);
    const matchingCircuits = circuits?.filter(example => matchesType(example.machine) && matchesTitle(circuitTitle(example), example.machine)) || [];
    const launch = async (id, action, status = /^de/i.test(locale) ? 'Wird gestartet…' : 'Starting…') => {
        invalidateDosPackage();
        resetLaunch();
        const owner = {id};
        launchOwner.current = owner;
        setLaunching(id);
        setStatus(status);
        try {
            const result = await action();
            if (launchOwner.current !== owner || result === false || result?.mode === 'cancelled') return;
        } catch (error) {
            if (launchOwner.current === owner) setStatus(error.message);
            return;
        } finally {
            if (launchOwner.current === owner) {
                launchOwner.current = null;
                setLaunching(null);
            }
        }
        onClose?.();
    };
    const lessonFloppyInput = React.useRef(null);
    // `cold`: the lesson's "Boot from scratch" config (no snapshot slot).
    const runLesson = async (lesson, cold = false, file) => {
        invalidateDosPackage();
        resetLaunch();
        const title = lesson.config.title;
        const request = new AbortController();
        mediaLaunch.current = request;
        const {signal} = request;
        setLessonBusy(lesson.config.id);
        setStatus(file ? lesson.reopenLabel : lessonT(locale, 'lessons.fetching', {title,
            size: cold ? lesson.coldSize : lesson.size}));
        try {
            const media = await lesson.prepare?.(file, signal);
            signal.throwIfAborted();
            const started = await runConfiguredMachine(media?.config || (cold ? lesson.coldConfig : lesson.config),
                {signal, ...(media && {code: media.code, fetcher: media.fetcher})});
            if (signal.aborted || started === false || started?.mode === 'cancelled') return;
        } catch (error) {
            if (!signal.aborted) setStatus(lessonT(locale, 'lessons.failed', {title, reason: error.message || String(error)}));
            return;
        } finally {
            if (mediaLaunch.current === request) {
                mediaLaunch.current = null;
                setLessonBusy(null);
            }
        }
        onClose?.();
    };
    const launchWithMedia = (id, action, status) => launch(id, async () => {
        const request = new AbortController();
        mediaLaunch.current = request;
        const {signal} = request;
        try {
            const result = await action(signal);
            return signal.aborted ? false : result;
        } catch (error) {
            if (signal.aborted) return false;
            throw error;
        } finally {
            if (mediaLaunch.current === request) mediaLaunch.current = null;
        }
    }, status);
    const m68kDemoTitle = /^de/i.test(locale) ? 'Serielles Echo' : 'Serial echo';
    const m68kImportTitle = /^de/i.test(locale) ? '68000-ROM laden' : 'Load 68000 ROM';
    const runM68k = file => launchWithMedia(M68K_SERIAL_MACHINE, async signal => {
        const size = file?.size;
        if (file && (!Number.isSafeInteger(size) || size < 8 || size > M68K_ROM_MAX_BYTES)) {
            throw new RangeError('68000 ROM must contain reset vectors and fit in 64 KiB.');
        }
        const rom = file ? await readGuestFileBytes(file, size, '68000 ROM', signal) : m68kSerialDemo();
        signal.throwIfAborted();
        const session = await createM68kTerminal(rom, {locale, signal});
        if (signal.aborted) {
            session.dispose();
            return false;
        }
        onRunM68k(session);
        return true;
    });

    const runPdp11 = file => launchWithMedia(PDP11_DEVICE, async signal => {
        if (!file && (!mediaAllowed || !showPdp11License)) return false;
        const disk = file ? await readPdp11Disk(file, signal, {allowSaved: true}) : await downloadPdp11Disk(signal);
        signal.throwIfAborted();
        onRunPdp11(createPdp11Terminal(disk, {locale}));
        return true;
    });

    const runKim1Basic = async (item, signal, runSample = false) => {
        const session = await createLibraryKim1TinyBasic(item, locale, signal, {runSample});
        if (signal.aborted) {
            session.dispose();
            return false;
        }
        onRunKim1Tty(session);
        return true;
    };
    const launchWired = (id, example, loadFirmware) => launchWithMedia(id, async signal => {
        const circuitFirmware = await loadFirmware(signal);
        signal.throwIfAborted();
        return onOpenExample(example, false, {circuitFirmware, signal, isCurrent: () => !signal.aborted});
    });
    const runWiredLesson = lesson => launchWired(lesson.config.id, lesson.wiredExample, async signal => {
        const ref = lesson.config.slots.rom;
        const {bytes} = await defaultImageFetcher(ref, {signal});
        return {slotId: 'rom', kind: lesson.config.machine, bytes,
            name: ref.url.split('/').pop(), machineView: 'controller'};
    });
    const runWiredMedia = (item, worksheet = false) => launchWired(item.id, item.wiredExample, async signal => {
        const [config, taliRecovery] = await Promise.all([
            openLibraryMedia(item, {signal}), worksheet && readTaliRecovery(item, signal)
        ]);
        const {bootMedia, machineConfig, widgets} = await activateConfig(config, {signal});
        return {
            slotId: bootMedia.slot, kind: config.machine, bytes: bootMedia.bytes, name: bootMedia.name,
            machineView: 'controller', widgets, circuitVideo6502: machineConfig,
            ...(worksheet && {taliRecovery, taliRecoverySignal: signal})
        };
    });
    const dup = async id => { try { await store.duplicate(id); setStatus(t('duped')); await refresh(); } catch (e) { setStatus(e.message); } };
    const del = async id => { try { await store.remove(id); setStatus(t('removed')); await refresh(); } catch (e) { setStatus(e.message); } };
    const setNativeBlocks = async (cfg, enabled) => {
        try {
            await store.put({...cfg, nativeBlocks: enabled});
            setStatus(t('nativeSaved'));
            await refresh();
        } catch (e) { setStatus(e.message); }
    };

    const runTextAction = async (action, {errorPrefix = '', blocksLocalBoot = false} = {}) => {
        textRequest.current?.abort();
        const request = new AbortController();
        textRequest.current = request;
        if (blocksLocalBoot) {
            setLocalConfStatus('readingLocalConf');
            setStatus('');
        } else {
            setLocalConfStatus(current => current === 'readingLocalConf' ? null : current);
        }
        const {signal} = request;
        try {
            await action(signal);
            if (blocksLocalBoot && !signal.aborted) setLocalConfStatus(null);
        } catch (error) {
            if (!signal.aborted) {
                if (blocksLocalBoot) setLocalConfStatus('unreadableLocalConf');
                setStatus(errorPrefix + error.message);
            }
        } finally {
            if (textRequest.current === request) textRequest.current = null;
        }
    };

    const doImport = () => {
        const src = text.trim();
        if (!src) return;
        return runTextAction(async signal => {
            let cfg;
            let configurations;
            if (/^https:\/\//i.test(src)) {
                if (!remoteMachineImagesAllowed()) throw new Error('Remote machine images are disabled in this build.');
                const url = new URL(src);
                if (!url.pathname.endsWith('/brickwright-media.json') || url.username || url.password) {
                    throw new Error('Use an HTTPS URL for a brickwright-media.json manifest.');
                }
                const manifest = await readMediaManifest(url, {signal});
                signal.throwIfAborted();
                cfg = fromMediaManifest(manifest, {source: url.href, baseUrl: new URL('.', url).href});
            } else if (DOSBOX_PROFILE_HEADER.test(src)) {
                cfg = fromDosboxConf(src);
            } else {
                const obj = JSON.parse(src);
                if (Array.isArray(obj) || Array.isArray(obj?.machines)) {
                    configurations = await store.import(obj);
                } else {
                    const mediaManifest = obj?.machine && (obj.slots || obj.circuit) &&
                        (obj.executionMode === undefined || (!obj.id && !obj.provenance));
                    cfg = mediaManifest ? fromMediaManifest(obj) : newMachineConfig(obj);
                }
            }
            if (!configurations) {
                const validation = validateMachineConfig(cfg);
                if (!validation.ok) throw new Error(validation.errors.join('; '));
                await store.put(cfg);
                configurations = [cfg];
            }
            signal.throwIfAborted();
            setOpenGroups(current => ({
                ...current, ...Object.fromEntries(configurations.map(config => [config.machine, true]))
            }));
            setLocalConfStatus(null);
            setText(''); setStatus(t('imported')); await refresh();
        }, {errorPrefix: t('badImport')});
    };

    const doExport = () => runTextAction(async signal => {
        const exported = await store.export();
        signal.throwIfAborted();
        setLocalConfStatus(null);
        setText(JSON.stringify(exported, null, 2));
        setStatus(t('exported'));
    });

    const readLocalConf = input => {
        const file = input.files?.[0];
        if (!file) return;
        return runTextAction(async signal => {
            try {
                const config = await file.text();
                signal.throwIfAborted();
                if (!DOSBOX_PROFILE_HEADER.test(config)) throw new Error(t('invalidLocalConf'));
                setText(config);
            } catch (error) {
                if (!signal.aborted) input.value = '';
                throw error;
            }
        }, {blocksLocalBoot: true});
    };

    const stop = e => e.stopPropagation();
    const graphicsTitle = /^de/i.test(locale) ? 'Grafiktest' : 'Graphics test';
    const availableGraphics = graphics8086Presets.filter(([title]) =>
        matchesTitle(title, 'i8086') || matchesTitle(graphicsTitle) || matchesTitle('Graphics test'));
    const graphicsPreset = availableGraphics.find(([, name]) => name === graphics8086) || availableGraphics[0];
    const hasEntries = group => group.m68k || group.pdp11 || group.bios || group.wired386 || group.wired386COM1 || group.local || group.localXt || group.graphics ||
        group.virtual.length || group.presets.length || group.lessons.length || group.saved.length ||
        group.media.length || group.examples.length || group.cpm65 || group.xkim;
    const groups = machineKinds.filter(matchesType).map(kind => ({
        kind,
        m68k: kind === M68K_SERIAL_MACHINE && onRunM68k &&
            (matchesTitle(m68kDemoTitle, kind) || matchesTitle(m68kImportTitle)),
        pdp11: kind === PDP11_DEVICE && onRunPdp11 && (matchesTitle(pdp11('title'), kind) || matchesTitle(PDP11_LABEL, kind)),
        bios: kind === 'i80386' && matchesTitle('386 AT BIOS', kind),
        wired386: kind === 'i80386' && Boolean(onOpenWired386DX) && matchesTitle(t('wired386Title'), kind),
        wired386COM1: kind === 'i80386' && Boolean(onOpenWired386DXCOM1) && matchesTitle(t('wired386COM1Title'), kind),
        localXt: kind === 'i8086' && matchesTitle(t('localXt'), kind),
        graphics: kind === 'i8086' ? graphicsPreset : null,
        virtual: kind === 'i8086' ?
            virtual8086Presets.filter(([title]) => matchesTitle(title, kind)) : [],
        presets: kind === preferredMachine ? matchingPresets : [],
        lessons: lessons.filter(lesson => lesson.config.machine === kind),
        saved: matchingMachines.filter(machine => machine.machine === kind),
        media: matchingMedia.filter(item => item.machine === kind),
        cpm65: kind === 'kim1' && onRunKim1Tty && matchesTitle(kim('cpmTitle'), kind),
        xkim: kind === 'kim1' && onRunKim1Tty && matchesTitle(kim('xkimTitle'), kind),
        examples: showCircuitPrograms ? matchingCircuits.filter(example => example.machine === kind) : [],
        local: kind === 'i80386' && (
            !searching || ['local386', 'localDos', 'localPackage', 'localFreeDos'].some(matchesLocalMedia))
    })).filter(hasEntries)
        .map(group => {
            const isCircuitExample = example => !example.codeOnly;
            const isCircuitMedia = item => Boolean(item.kim1Tape);
            const hasCircuitPath = group.wired386 || group.wired386COM1 || group.presets.length || group.examples.some(isCircuitExample) ||
                (canOpenExample && group.lessons.some(lesson => lesson.wiredExample)) ||
                group.saved.some(usesWiredCircuit) ||
                group.media.some(item => isCircuitMedia(item) || (canOpenExample && item.wiredExample));
            const hasFunctionalPath = group.pdp11 || group.bios || group.local || group.localXt || group.graphics || group.virtual.length ||
                group.lessons.length || group.cpm65 || group.xkim || group.examples.some(example => !isCircuitExample(example)) ||
                group.saved.some(config => !usesWiredCircuit(config)) || group.media.some(item => !isCircuitMedia(item));
            const bothPaths = Boolean(hasCircuitPath && hasFunctionalPath);
            // Search narrows entries without clearing the selected execution path.
            const path = (bothPaths || searching) ? machinePaths[group.kind] || '' : '';
            if (!path) return {...group, bothPaths, path};
            const circuit = path === 'circuit';
            const matchesPath = isCircuit => item => isCircuit(item) === circuit;
            return {
                ...group, bothPaths, path,
                pdp11: !circuit && group.pdp11,
                wired386: circuit && group.wired386,
                wired386COM1: circuit && group.wired386COM1,
                bios: !circuit && group.bios, localXt: !circuit && group.localXt, graphics: !circuit && group.graphics,
                virtual: circuit ? [] : group.virtual,
                lessons: circuit ? group.lessons.filter(lesson => canOpenExample && lesson.wiredExample) : group.lessons,
                presets: circuit ? group.presets : [],
                saved: group.saved.filter(matchesPath(usesWiredCircuit)),
                media: group.media.filter(item => circuit ?
                    isCircuitMedia(item) || (canOpenExample && item.wiredExample) : !isCircuitMedia(item)),
                examples: group.examples.filter(matchesPath(isCircuitExample)),
                cpm65: !circuit && group.cpm65, xkim: !circuit && group.xkim, local: !circuit && group.local
            };
        });

    const openCpmAsmCode = () => launchWithMedia('kim1-cpm65-code', async signal => {
        const source = cpmDisk ? await readKim1AsmWorkspace(cpmProfile.id, cpmDisk, locale, signal) : undefined;
        signal.throwIfAborted();
        return onOpenKim1Code(runSignal => loadKim1CpmMedia(cpmProfile.id, cpmFile, locale, runSignal, cpmDisk), source);
    });

    const openCpmPascalCode = () => launchWithMedia('kim1-pascal-code', async signal => {
        const workspace = cpmDisk && await readKim1PascalWorkspace(cpmProfile.id, cpmDisk, locale, signal);
        signal.throwIfAborted();
        onOpenKim1PascalCode({
            source: workspace?.source,
            loadMedia: async runSignal => {
                const media = await loadKim1PascalMedia(cpmProfile.id, cpmFile, locale, runSignal);
                return workspace ? {...media, disk: workspace.disk} : media;
            }
        });
        return true;
    });

    const runCpm = pascalSample => launch('kim1-cpm65', async () => {
        const request = new AbortController();
        controllerRequest.current = request;
        mediaLaunch.current = request;
        try {
            const media = await (pascalSample ?
                loadKim1PascalMedia(cpmProfile.id, cpmFile, locale, request.signal) :
                loadKim1CpmMedia(cpmProfile.id, cpmFile, locale, request.signal, cpmDisk));
            if (controllerRequest.current !== request || request.signal.aborted) return false;
            const session = await (pascalSample ? createKim1PascalTerminal(media, locale) :
                createKim1CpmTerminal(media, locale));
            if (controllerRequest.current !== request || request.signal.aborted) {
                session.dispose();
                return false;
            }
            onRunKim1Tty(session);
            return true;
        } catch (error) {
            if (request.signal.aborted) return false;
            throw error;
        } finally {
            if (mediaLaunch.current === request) mediaLaunch.current = null;
        }
    });

    const xkimMediaDisabled = launching !== null && launching !== 'kim1-xkim';
    const standalonePlayer = preferredMachine ? null : standalonePlayers.find(player => player.id === standalonePlayerId);
    const showStandalonePlayer = Boolean(standalonePlayer);
    const libraryTitle = preferredMachine ? (/^de/i.test(locale) ? 'Firmware-Bibliothek' : 'Firmware library') : t('title');
    return (
        <div onClick={closeManager} data-testid="bw-machine-manager"
            style={{...overlayBox, background: 'rgba(0,0,0,0.4)', zIndex: 1000,
                display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            <div role="dialog" aria-modal="true" aria-labelledby="bw-mm-title" onClick={stop} onKeyDown={event => {
                if (event.key !== 'Escape') return;
                event.preventDefault();
                event.stopPropagation();
                closeManager(event);
            }} style={{background: '#fff', borderRadius: 10, width: showStandalonePlayer ? 'min(960px, 92vw)' : 'min(680px, 92vw)',
                maxHeight: '86vh', display: 'flex', flexDirection: 'column', overflow: 'hidden',
                boxShadow: '0 12px 40px rgba(0,0,0,0.3)'}}>
                <div style={{display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap',
                    padding: '12px 16px', borderBottom: '1px solid #e2e8f0'}}>
                    <strong id="bw-mm-title" style={{fontSize: 15}}>
                        {showStandalonePlayer ? t(standalonePlayer.id) : libraryTitle}
                    </strong>
                    {showStandalonePlayer ? (
                        <button autoFocus onClick={() => setStandalonePlayerId(null)} style={btn}>{t('backToMachines')}</button>
                    ) : <>
                        <select aria-label={/^de/i.test(locale) ? 'Zielsystem' : 'Machine type'} value={machineFilter}
                            onChange={event => { setMachineFilter(event.target.value); setOpenGroups({}); }}>
                            <option value="">{/^de/i.test(locale) ? 'Alle Maschinen' : 'All machines'}</option>
                            {machineKinds.map(kind => <option key={kind} value={kind}>{machineLabels[kind] || kind}</option>)}
                        </select>
                        <input autoFocus type="search" aria-label={/^de/i.test(locale) ? 'Firmware suchen' : 'Search firmware'}
                            placeholder={/^de/i.test(locale) ? 'Suchen' : 'Search'} value={query}
                            style={{flex: '1 1 100px', minWidth: 80}} onChange={event => { setQuery(event.target.value); setOpenGroups({}); }} />
                        {!preferredMachine && standalonePlayers.map(player => (
                            <button key={player.id} onClick={() => setStandalonePlayerId(player.id)}
                                disabled={launching !== null || lessonBusy !== null || dosPackageBusy}
                                style={btn}>{t(player.id)}</button>
                        ))}
                    </>}
                    <button onClick={closeManager} style={btn} data-testid="bw-mm-close">{t('close')}</button>
                </div>

                {standalonePlayer && <iframe key={standalonePlayer.id} title={t(standalonePlayer.id)} src={standalonePlayer.src}
                    style={{width: '100%', height: '72vh', border: 0}} />}

                <div hidden={showStandalonePlayer} style={{overflowY: 'auto', padding: '8px 16px', flex: 1}}>
                    {groups.length === 0 && <div style={{color: '#64748b', padding: '18px 4px'}}>
                        {searching ? (/^de/i.test(locale) ? 'Keine passenden Einträge' : 'No matching entries') : t('empty')}
                    </div>}
                    {groups.map(group => {
                        const title = machineLabels[group.kind] || group.kind;
                        const open = openGroups[group.kind] ?? openByDefault;
                        const groupId = `bw-mm-items-${group.kind}`;
                        return (
                            <section key={group.kind} data-machine-kind={group.kind} aria-label={title}
                                style={{marginBottom: 6}}>
                                <div style={{display: 'flex', alignItems: 'center', gap: 6}}>
                                    <h3 style={{margin: 0, flex: 1}}>
                                        <button type="button" aria-expanded={open} aria-controls={groupId}
                                            data-testid="bw-mm-group-toggle"
                                            style={{...btn, display: 'flex', alignItems: 'center', gap: 8, width: '100%',
                                                padding: '6px 8px', background: '#eef2f7', textAlign: 'start',
                                                fontSize: 13, fontWeight: 600, color: '#1e293b'}}
                                            onClick={() => setOpenGroups(current => ({...current, [group.kind]: !open}))}>
                                            <span aria-hidden="true" style={{display: 'inline-block',
                                                transform: open ? 'rotate(90deg)' : undefined}}>›</span>
                                            {title}
                                        </button>
                                    </h3>
                                    {(group.bothPaths || group.path) && <select aria-label={`${t('path')} · ${title}`}
                                        data-testid={`bw-mm-path-${group.kind}`} style={btn} value={group.path}
                                        onChange={event => {
                                            const path = event.target.value;
                                            setMachinePaths(current => ({...current, [group.kind]: path}));
                                            setOpenGroups(current => ({...current, [group.kind]: true}));
                                        }}>
                                        <option value="">{t('allPaths')}</option>
                                        <option value="circuit">{t('circuitPath')}</option>
                                        <option value="functional">{t('functionalPath')}</option>
                                    </select>}
                                    {group.graphics && <select aria-label={/^de/i.test(locale) ? '8086-Grafik' : '8086 graphics'}
                                        data-testid="bw-mm-8086-graphics" style={btn} value={group.graphics[1]}
                                        onChange={event => {
                                            setGraphics8086(event.target.value);
                                            setOpenGroups(current => ({...current, i8086: true}));
                                        }}>
                                        {availableGraphics.map(([label, name]) =>
                                            <option key={name} value={name}>{label}</option>)}
                                    </select>}
                                </div>
                                <div id={groupId} hidden={!open} style={{paddingInlineStart: 16}}>
                                    {!hasEntries(group) && <div style={{color: '#64748b', padding: '8px 0'}}>{t('emptyPath')}</div>}
                                    {group.m68k && <MachineEntry title={m68kDemoTitle} actions={<>
                                        <button type="button" style={primary} data-testid="bw-mm-m68k-run"
                                            disabled={launching !== null || lessonBusy !== null}
                                            onClick={() => runM68k()}>{t('run')}</button>
                                        <label style={btn}>
                                            {m68kImportTitle}
                                            <input type="file" accept=".rom,.bin,application/octet-stream"
                                                aria-label={m68kImportTitle} data-testid="bw-mm-m68k-rom"
                                                disabled={launching !== null || lessonBusy !== null}
                                                onChange={event => {
                                                    const [file] = event.target.files;
                                                    event.target.value = '';
                                                    if (file) runM68k(file);
                                                }} />
                                        </label>
                                    </>} />}
                                    {group.pdp11 && <MachineEntry title={pdp11('title')} infoPrefix={infoPrefix}
                                        info={<>{pdp11('info')} {pdp11('credit')}</>} actions={<>
                                            {mediaAllowed && <button type="button" style={primary} data-testid="bw-mm-pdp11-run"
                                                disabled={launching !== null || lessonBusy !== null}
                                                aria-expanded={showPdp11License}
                                                onClick={() => setShowPdp11License(visible => !visible)}>{t('run')}</button>}
                                            <label style={btn}>
                                                {pdp11('local')}
                                                <input type="file" accept=".dsk,.img,application/octet-stream"
                                                    data-testid="bw-mm-pdp11-disk" aria-label={pdp11('local')}
                                                    disabled={launching !== null || lessonBusy !== null}
                                                    onChange={event => {
                                                        const [file] = event.target.files;
                                                        event.target.value = '';
                                                        if (file) runPdp11(file);
                                                    }} />
                                            </label>
                                        </>}>
                                        {mediaAllowed && showPdp11License && <div style={{margin: '6px 0'}}>
                                            <details>
                                                <summary>{pdp11('license')}</summary>
                                                <pre style={{whiteSpace: 'pre-wrap', maxHeight: '30vh', overflow: 'auto'}}>
                                                    {PDP11_LICENSE}
                                                </pre>
                                            </details>
                                            <button type="button" style={primary} data-testid="bw-mm-pdp11-accept"
                                                disabled={launching !== null || lessonBusy !== null}
                                                onClick={() => runPdp11()}>{pdp11('accept')}</button>
                                        </div>}
                                    </MachineEntry>}
                                    {group.bios && <MachineEntry title="386 AT BIOS" infoPrefix={infoPrefix}
                                        info="Start the virtual 386 with the bundled BIOS and no boot disk."
                                        actions={<button type="button" style={primary} data-testid="bw-mm-at-bios-run"
                                            disabled={launching !== null || lessonBusy !== null}
                                            onClick={runBios}>Start 386</button>} />}
                                    {group.wired386 && <MachineEntry title={t('wired386Title')} infoPrefix={infoPrefix}
                                        info={t('wired386Info')}
                                        actions={<button type="button" style={primary} data-testid="bw-mm-wired-386dx-open"
                                            disabled={launching !== null || lessonBusy !== null}
                                            onClick={() => launchWithMedia('i80386dx-memory', onOpenWired386DX)}>
                                            {t('wired386Open')}
                                        </button>} />}
                                    {group.wired386COM1 && <MachineEntry title={t('wired386COM1Title')} infoPrefix={infoPrefix}
                                        info={t('wired386COM1Info')}
                                        actions={<button type="button" style={primary} data-testid="bw-mm-wired-386dx-com1-open"
                                            disabled={launching !== null || lessonBusy !== null}
                                            onClick={() => launchWithMedia('i80386dx-com1', onOpenWired386DXCOM1)}>
                                            {t('wired386Open')}
                                        </button>} />}
                                    {group.graphics && <MachineEntry
                                        title={graphicsTitle} actions={
                                            <button type="button" style={primary} data-testid={`bw-mm-8086-${group.graphics[1]}`}
                                                disabled={launching !== null || lessonBusy !== null}
                                                onClick={() => runVirtual8086(...group.graphics)}>{t('run')}</button>
                                        } />}
                                    {group.virtual.map(([label, name, profile]) =>
                                        <MachineEntry key={name} title={label} actions={
                                            <button type="button" style={primary} data-testid={`bw-mm-8086-${name}`}
                                                disabled={launching !== null || lessonBusy !== null}
                                                onClick={() => runVirtual8086(label, name, profile)}>{t('run')}</button>
                                        } />)}
                                    {group.presets.length > 0 && <section aria-label={t('wiredFirmware')} data-testid="bw-mm-wired-presets">
                                        {group.presets.map(preset => <MachineEntry key={preset.id} title={preset.title}
                                            info={preset.summary} infoPrefix={infoPrefix} actions={
                                                <button type="button" onClick={() => launch(preset.id, preset.run)}
                                                    disabled={launching !== null} data-testid={`bw-mm-wired-${preset.id}`} style={primary}>
                                                    {t('run')}
                                                </button>
                                            } />)}
                                    </section>}
                                    {group.lessons.map(lesson => (
                                        <MachineEntry key={lesson.config.id} title={lesson.config.title} infoPrefix={infoPrefix}
                                            rowAttributes={{'data-testid': 'bw-mm-lesson', 'data-lesson-id': lesson.config.id}} info={<>
                                                <div>{lesson.summary}</div>
                                                <div style={{marginTop: 4}} data-testid="bw-mm-lesson-licence">
                                                    {lesson.licence}{' '}
                                                    <a href={lesson.source} target="_blank" rel="noopener noreferrer"
                                                        data-testid="bw-mm-lesson-source">{lesson.sourceLabel}</a>
                                                </div>
                                            </>} actions={<>
                                                {group.path !== 'circuit' && <button onClick={() => runLesson(lesson)} style={primary}
                                                    disabled={lessonBusy !== null || launching !== null}
                                                    data-testid="bw-mm-lesson-run">{lessonT(locale, 'lessons.run')}</button>}
                                                {group.path !== 'functional' && canOpenExample && lesson.wiredExample &&
                                                    <button type="button" style={btn} disabled={launching !== null || lessonBusy !== null}
                                                        data-testid="bw-mm-lesson-wired"
                                                        onClick={() => runWiredLesson(lesson)}>{t('runOnCircuit')}</button>}
                                                {lesson.reopenLabel && group.path !== 'circuit' && (
                                                    <>
                                                        <button type="button" style={btn} disabled={lessonBusy !== null || launching !== null}
                                                            onClick={() => lessonFloppyInput.current?.click()}>
                                                            {lesson.reopenLabel}
                                                        </button>
                                                        <input ref={lessonFloppyInput} type="file" accept=".img,.ima,.flp"
                                                            data-testid="bw-mm-lesson-floppy" aria-label={lesson.reopenLabel} hidden
                                                            onChange={event => {
                                                                const file = event.currentTarget.files?.[0];
                                                                event.currentTarget.value = '';
                                                                if (file) runLesson(lesson, false, file);
                                                            }} />
                                                    </>
                                                )}
                                                {lesson.coldConfig && (
                                                    <button onClick={() => runLesson(lesson, true)} style={btn}
                                                        disabled={lessonBusy !== null || launching !== null}
                                                        data-testid="bw-mm-lesson-cold">{lesson.coldLabel}</button>
                                                )}
                                            </>} />
                                    ))}
                                    {group.saved.map(m => (
                                        <MachineEntry key={m.id} title={m.title || '(untitled)'} infoPrefix={infoPrefix}
                                            rowAttributes={{'data-testid': 'bw-mm-row'}} info={<>
                                                {title} · {modeBadge(m.executionMode)}
                                                {m.cpu?.variant ? ` · ${m.cpu.variant}` : ''}
                                            </>} actions={<>
                                                <button disabled={launching !== null || lessonBusy !== null}
                                                    onClick={() => run(m)} style={primary} data-testid="bw-mm-run">{t('run')}</button>
                                                <button onClick={() => dup(m.id)} style={btn}>{t('dup')}</button>
                                                <button disabled={launching === m.id} onClick={() => del(m.id)} style={{...btn, color: '#b91c1c'}}>{t('del')}</button>
                                            </>}>
                                            {m.machine === 'i80386' && <label style={{fontSize: 11, color: '#475569'}}>
                                                <input type="checkbox" data-testid="bw-mm-native-blocks"
                                                    checked={m.nativeBlocks === true}
                                                    onChange={e => setNativeBlocks(m, e.target.checked)} />
                                                {t('nativeBlocks')}
                                            </label>}
                                        </MachineEntry>
                                    ))}
                                    {group.media.length > 0 && <div data-testid="bw-mm-downloadable-media">
                                        {group.media.map(item => {
                                            if (item.id === 'chip8-octo') return <MachineEntry key={item.id} title={item.title}
                                                infoPrefix={infoPrefix} rowAttributes={{'data-machine-media': item.id}}
                                                info={<>
                                                    <div>{item.summary}</div>
                                                    <a href={libraryLicenseUrl(item)} target="_blank" rel="noopener noreferrer">
                                                        {item.license}
                                                    </a>{' · '}
                                                    <a href={chip8RuntimeNotices} target="_blank" rel="noopener noreferrer">
                                                        {t('runtimeNotices')}
                                                    </a>
                                                </>}
                                                actions={<>
                                                    {onRunChip8 && <button type="button" style={primary} disabled={launching !== null}
                                                        data-testid="bw-mm-chip8-run" onClick={() => launchWithMedia(item.id, async signal => {
                                                            const session = await loadChip8PulsePanel(signal);
                                                            signal.throwIfAborted();
                                                            onRunChip8(session);
                                                        })}>{t('runInController')}</button>}
                                                    <button type="button" style={btn} disabled={launching !== null}
                                                        onClick={() => launchWithMedia(item.id, async signal => {
                                                            await saveLibraryPlayer(item, signal);
                                                            signal.throwIfAborted();
                                                            setStatus('');
                                                            return false;
                                                        }, t('downloadingPlayer'))}>{t('downloadPlayer')}</button>
                                                </>} />;
                                            const inputs = item.guestFiles || (item.guestFile ? [item.guestFile] : []);
                                            const selectedFiles = inputs.map(input => guestFiles[`${item.id}/${input.testId}`]);
                                            const floppy = guestMedia[item.id];
                                            const guestPackage = guestPackages[item.id];
                                            const localGuestFiles = item.freedosGuest ? [floppy, guestPackage, ...selectedFiles] : selectedFiles;
                                            const nativeFloppy = mediaAllowed && nativeGuestDownloads && Boolean(item.localFloppy?.nativeArtifact);
                                            const autoFloppy = nativeFloppy || Boolean(mediaAllowed && item.localFloppy?.file);
                                            const webGuest = mediaAllowed && canDownloadGuestOnWeb(item.id);
                                            const autoGuest = webGuest || (mediaAllowed && nativeGuestDownloads && canDownloadGuest(item.id));
                                            const useWebGuest = webGuest || (!autoGuest && mediaAllowed && canDownloadGuestOnWeb(item.id, localGuestFiles));
                                            const downloadGuestFiles = autoGuest || useWebGuest;
                                            const hasGuestDownload = index => downloadGuestFiles &&
                                                canDownloadGuestInput(item.id, index, useWebGuest);
                                            const autoGuestBoot = Boolean(mediaAllowed && item.freedosGuest && !downloadGuestFiles);
                                            const preparesFloppy = Boolean(item.localFloppy?.prepare);
                                            const hasFloppy = Boolean(floppy);
                                            const optionalHostedInput = input => mediaAllowed && input.optionalWithDownloads;
                                            const missingGuestInput = (!preparesFloppy || !hasFloppy) &&
                                                inputs.some((input, index) => input.required && !optionalHostedInput(input) &&
                                                    !selectedFiles[index] && !hasGuestDownload(index + (item.freedosGuest ? 2 : 0)));
                                            const missingGuestPackage = item.guestPackage && !guestPackage &&
                                                !hasGuestDownload(item.freedosGuest ? 1 : 0);
                                            const needsFloppy = !hasFloppy && !autoGuestBoot && !hasGuestDownload(0) &&
                                                (item.freedosGuest || (item.localFloppy && !autoFloppy &&
                                                    (!preparesFloppy || missingGuestInput)));
                                            const renderInput = input => <label style={fieldsStyle} key={input.testId}>
                                                {t(input.label)}{optionalHostedInput(input) ? ` (${t('localMediaOverride')})` : ''}{' '}
                                                <input type="file" accept={input.accept} data-testid={input.testId}
                                                    disabled={launching !== null}
                                                    onChange={event => {
                                                        const file = event.target.files?.[0] || null;
                                                        setGuestFiles(current => ({...current, [`${item.id}/${input.testId}`]: file}));
                                                    }} />
                                            </label>;
                                            const fileInputs = <>
                                                {(item.freedosGuest || item.localFloppy) && <label style={fieldsStyle}>
                                                    {autoFloppy || autoGuestBoot || hasGuestDownload(0)
                                                        ? t('localFloppyOverride') : item.localFloppy?.name || t('freedosMedia')}{' '}
                                                    <input type="file" accept={item.localFloppy ? (item.localFloppy.archive ? '.zip,.flp,.img,.ima' : '.img,.ima') : '.zip,.img,.ima'}
                                                        data-testid={item.localFloppy ? 'bw-mm-local-floppy' : 'bw-mm-freedos-guest-media'}
                                                        disabled={launching !== null}
                                                        onChange={event => {
                                                            const selected = event.target.files?.[0] || null;
                                                            setGuestMedia(current => ({...current, [item.id]: selected}));
                                                        }} />
                                                </label>}
                                                {item.xv6 && <label style={fieldsStyle}>
                                                    {t('xv6Restore')}{' '}
                                                    <input type="file" accept=".img" data-testid="bw-mm-xv6-filesystem"
                                                        disabled={launching !== null}
                                                        onChange={event => {
                                                            const file = event.target.files?.[0] || null;
                                                            setGuestMedia(current => ({...current, [item.id]: file}));
                                                        }} />
                                                </label>}
                                                {item.guestPackage && <label style={fieldsStyle}>{item.guestPackage.title}{' '}
                                                    <input type="file" accept={item.guestPackage.accept || '.zip'} data-testid="bw-mm-freedos-guest-package"
                                                        disabled={launching !== null}
                                                        onChange={event => {
                                                            const selected = event.target.files?.[0] || null;
                                                            setGuestPackages(current => ({...current, [item.id]: selected}));
                                                        }} />
                                                </label>}
                                                {inputs.filter(input => autoGuest || !optionalHostedInput(input)).map(renderInput)}
                                            </>;
                                            return <MachineEntry key={item.id} title={item.title} infoPrefix={infoPrefix}
                                            rowAttributes={{'data-machine-media': item.id}}
                                            info={<>
                                                {item.summary && <div>{item.summary}</div>}
                                                {autoGuest && <div>{t('autoGuest')}{webGuest && <> <a href={item.id === 'dojs-dos' ? dojsMediaProject : guestMediaProject}
                                                    target="_blank" rel="noopener noreferrer">Media Lab</a></>}</div>}
                                                {item.freedosGuest && <div>{t(item.freedosHelp)}{' '}
                                                    <a href={freedosFloppyZipUrl} target="_blank" rel="noopener noreferrer">FreeDOS 1.4</a>
                                                </div>}
                                                {autoFloppy && <div>{t(nativeFloppy ? 'nativeFloppy' : 'autoFloppy')}</div>}
                                                {autoGuestBoot && <div>{t('autoGuestBoot')}</div>}
                                                {item.localFloppy && <div>
                                                    <a href={item.localFloppy.url} target="_blank" rel="noopener noreferrer">{item.localFloppy.name}</a>
                                                </div>}
                                                {item.guestPackage && <div>
                                                    <a href={item.guestPackage.url} target="_blank" rel="noopener noreferrer">{item.guestPackage.title}</a>
                                                </div>}
                                                {inputs.filter(input => input.url).map(input => <div key={input.testId}>
                                                    <a href={input.url} target="_blank" rel="noopener noreferrer">{t(input.label)}</a>
                                                </div>)}
                                                {item.supportSource && <div>
                                                    <a href={item.supportSource.url} target="_blank" rel="noopener noreferrer">{item.supportSource.title}</a>
                                                </div>}
                                                {item.localSpectrum ? t('localSpectrumInfo') : item.aceKim ? aceKimLicenses.map(({label, url}) => <div key={label}>
                                                    <a href={url} target="_blank" rel="noopener noreferrer">{label} · MIT</a>
                                                </div>) : item.licenseFile ? <a href={libraryLicenseUrl(item)} target="_blank" rel="noopener noreferrer">
                                                    {item.license}
                                                </a> : (/^de/i.test(locale) ? `Lizenz · ${item.license}` : `License · ${item.license}`)}
                                                {autoGuest || preparesFloppy ? fileInputs : inputs.filter(optionalHostedInput).map(renderInput)}
                                            </>}
                                            actions={<>
                                                {(group.path !== 'circuit' || !item.wiredExample) &&
                                                <button type="button" disabled={launching !== null || (item.aceKim ? !onRunAceKim :
                                                        item.kim1Tape ? !onOpenExample : item.kim1Basic ? !onRunKim1Tty : !item.benchmark && !onRun) ||
                                                        needsFloppy || missingGuestPackage || missingGuestInput} style={btn}
                                                    onClick={() => launch(item.id, async () => {
                                                        if (item.benchmark) {
                                                            window.dispatchEvent(new CustomEvent('bw-open-native-benchmarks',
                                                                {detail: {run: item.benchmark}}));
                                                            return true;
                                                        }
                                                        const build = new AbortController();
                                                        mediaLaunch.current = build;
                                                        try {
                                                            if (item.aceKim) {
                                                                const machine = await createLibraryAceKim(locale, {signal: build.signal});
                                                                build.signal.throwIfAborted();
                                                                onRunAceKim(machine);
                                                                return true;
                                                            }
                                                            if (item.kim1Tape) {
                                                                const kim1Tape = await readKim1LibraryTape(item, {signal: build.signal});
                                                                build.signal.throwIfAborted();
                                                                return await onOpenExample('kim1-wired-io', false, {
                                                                    kim1Tape, signal: build.signal, isCurrent: () => !build.signal.aborted
                                                                });
                                                            }
                                                            if (item.kim1Basic) return await runKim1Basic(item, build.signal);
                                                            if (item.localSpectrum || item.localRom) {
                                                                const read = item.localSpectrum ? readLocalSpectrum : readOpenSeMedia;
                                                                const {config, fetcher} = await read(item, selectedFiles, build.signal);
                                                                return await onRun(config, {fetcher, signal: build.signal});
                                                            }
                                                            if (item.localFloppy) {
                                                                const download = nativeFloppy ? {invoke: window.__TAURI__.core.invoke, artifacts: guestArtifacts} : undefined;
                                                                const sources = preparesFloppy && !hasFloppy && downloadGuestFiles ?
                                                                    await resolveGuestDownloads(item.id, selectedFiles, {
                                                                        invoke: window.__TAURI__?.core?.invoke, signal: build.signal,
                                                                        artifacts: guestArtifacts, web: useWebGuest
                                                                    }) : selectedFiles;
                                                                let media = await loadLibraryFloppy(item, floppy, build.signal, download, sources);
                                                                build.signal.throwIfAborted();
                                                                const code = item.codeFromFloppy?.(media);
                                                                if (code) media = await code.rebuild(code.text, build.signal);
                                                                build.signal.throwIfAborted();
                                                                return await onRun(media.config, {code, fetcher: media.fetcher, signal: build.signal});
                                                            }
                                                            if (item.freedosGuest) {
                                                                let files = localGuestFiles;
                                                                if (downloadGuestFiles) {
                                                                    try {
                                                                        files = await resolveGuestDownloads(item.id, localGuestFiles, {
                                                                            invoke: window.__TAURI__?.core?.invoke, signal: build.signal,
                                                                            artifacts: guestArtifacts, web: useWebGuest
                                                                        });
                                                                    } catch (error) {
                                                                        throw new Error(t('guestDownloadFailed') + (error?.message || error));
                                                                    }
                                                                }
                                                                if (autoGuestBoot && !files[0]) {
                                                                    const format = freedosGuestFormat(item.machine, item.freedosFormat);
                                                                    try {
                                                                        files[0] = await downloadFreedosFloppy(format, build.signal);
                                                                    } catch (error) {
                                                                        throw new Error(t('guestDownloadFailed') + (error?.message || error));
                                                                    }
                                                                }
                                                                const [floppy, archive, ...extras] = files;
                                                                const code = item.readGuestCode && await item.readGuestCode(files, build.signal);
                                                                build.signal.throwIfAborted();
                                                                const {config, fetcher} = code
                                                                    ? await code.rebuild(code.text, build.signal)
                                                                    : await item.freedosGuest(floppy, build.signal, archive, ...extras);
                                                                build.signal.throwIfAborted();
                                                                return await onRun(config, {code, fetcher, signal: build.signal});
                                                            }
                                                            const {signal} = build;
                                                            if (item.minixNativeCc) {
                                                                const [file] = await resolveGuestDownloads(item.id, [guestPackages[item.id]], {
                                                                    invoke: autoGuest ? window.__TAURI__?.core?.invoke : undefined,
                                                                    artifacts: guestArtifacts, signal
                                                                });
                                                                const {config, fetcher} = await openMinixCompilerDisk(file, signal);
                                                                return await onRun(config, {fetcher, signal, controllerConsole: true});
                                                            }
                                                            if (item.xv6) {
                                                                const {config, fetcher} = await openLibraryXv6(item, guestMedia[item.id], signal);
                                                                return await onRun(config, {fetcher, signal});
                                                            }
                                                            const config = await openLibraryMedia(item, {signal});
                                                            const code = usesWiredCircuit(config) ? null : await readLibraryCode(item, {signal});
                                                            signal.throwIfAborted();
                                                            return await runConfiguredMachine(config, {code, signal, controllerConsole: item.controllerConsole});
                                                        } catch (error) {
                                                            if (build.signal.aborted) return false;
                                                            throw error;
                                                        } finally {
                                                            if (mediaLaunch.current === build) mediaLaunch.current = null;
                                                        }
                                                    })}>
                                                    {t('run')}
                                                </button>}
                                                {group.path !== 'circuit' && item.taliRecovery && onRun &&
                                                    <button type="button" style={btn} disabled={launching !== null || lessonBusy !== null}
                                                        data-testid="bw-mm-tali-recovery"
                                                        onClick={() => launchWithMedia(item.id, async signal => {
                                                            const [config, taliRecovery] = await Promise.all([
                                                                openLibraryMedia(item, {signal}), readTaliRecovery(item, signal)
                                                            ]);
                                                            signal.throwIfAborted();
                                                            return onRun(config, {signal, taliRecovery});
                                                        })}>{t('runTaliRecovery')}</button>}
                                                {group.path !== 'circuit' && item.taliRecovery && onRun &&
                                                    <button type="button" style={btn} disabled={launching !== null || lessonBusy !== null}
                                                        data-testid="bw-mm-edit-tali-recovery"
                                                        onClick={() => launchWithMedia(item.id, async signal => {
                                                            const [config, source] = await Promise.all([
                                                                openLibraryMedia(item, {signal}), readTaliRecoverySource(item, signal)
                                                            ]);
                                                            signal.throwIfAborted();
                                                            const code = createTaliWorksheetCode(config, source, item.supportSource.title);
                                                            return onRun(config, {signal, code});
                                                        })}>{t('editTaliRecovery')}</button>}
                                                {item.kim1BasicSample && onRunKim1Tty &&
                                                    <button type="button" style={btn} disabled={launching !== null}
                                                        data-testid="bw-mm-kim1-tiny-basic-sample"
                                                        onClick={() => launchWithMedia(item.id, signal => runKim1Basic(item, signal, true))}>
                                                        {kim('tinyBasicRunSample')}
                                                    </button>}
                                                {item.kim1BasicSample && onOpenKim1BasicCode &&
                                                    <button type="button" style={btn} disabled={launching !== null}
                                                        data-testid="bw-mm-kim1-tiny-basic-edit"
                                                        onClick={() => launchWithMedia(item.id, async signal => {
                                                            const text = await readKim1TinyBasicSample(item, signal);
                                                            signal.throwIfAborted();
                                                            onOpenKim1BasicCode({
                                                                title: item.title,
                                                                text,
                                                                rebuild: (source, runSignal) =>
                                                                    createLibraryKim1TinyBasic(item, locale, runSignal, {source})
                                                            });
                                                        })}>
                                                        {kim('tinyBasicEditSample')}
                                                    </button>}
                                                {group.path !== 'functional' && canOpenExample && item.wiredExample &&
                                                    <button type="button" style={btn} disabled={launching !== null || lessonBusy !== null}
                                                        data-testid="bw-mm-media-wired"
                                                        onClick={() => runWiredMedia(item)}>{t('runOnCircuit')}</button>}
                                                {group.path !== 'functional' && canOpenExample && item.wiredExample && item.taliRecovery &&
                                                    <button type="button" style={btn} disabled={launching !== null || lessonBusy !== null}
                                                        data-testid="bw-mm-tali-recovery-wired"
                                                        onClick={() => runWiredMedia(item, true)}>{t('runTaliRecoveryWired')}</button>}
                                            </>}>
                                            {!autoGuest && fileInputs}
                                            {item.minixNativeCc && onRun && <label style={fieldsStyle}>
                                                {t('minixSavedDisk')}{' '}
                                                <input type="file" accept=".img" data-testid="bw-mm-minix-saved-disk"
                                                    disabled={launching !== null}
                                                    onChange={event => {
                                                        const file = event.target.files?.[0];
                                                        event.target.value = '';
                                                        if (!file) return;
                                                        launchWithMedia(item.id, async signal => {
                                                            const {config, fetcher} = await openMinixSavedCompilerDisk(file, signal);
                                                            return onRun(config, {fetcher, signal, controllerConsole: true});
                                                        });
                                                    }} />
                                            </label>}
                                        </MachineEntry>;
                                        })}
                                    </div>}
                                    {group.cpm65 && <MachineEntry title={kim('cpmTitle')} infoPrefix={infoPrefix}
                                        rowAttributes={{'data-testid': 'bw-mm-kim1-cpm65'}}
                                        info={<>{cpmCanDownload && <p>{kim('cpmHostedInfo')}</p>}{kim('cpmChooseArchive')} <a href={cpmProfile.url}
                                            target="_blank" rel="noreferrer">{kim('cpmArchiveLink')}</a>. {' '}{kim('cpmArchiveInfo')}
                                            {cpmProfile.pascalHosted && <p>{mediaAllowed &&
                                                <>{kim('cpmPascalHostedInfo', {kb: Math.round(cpmProfile.pascalHosted.size / 1000)})} {' '}</>}{kim('cpmPascalInfo')} {' '}
                                                <a href={kim1PascalRecipe(cpmProfile)} target="_blank" rel="noreferrer">{kim('cpmPascalRecipe')}</a></p>}
                                            <label style={fieldsStyle}>
                                                {kim('cpmSavedDisk')}
                                                <input key={cpmProfile.id} type="file" accept=".img" aria-label={kim('cpmSavedDisk')}
                                                    disabled={launching !== null}
                                                    onChange={event => setCpmDisk(event.target.files?.[0] || null)} />
                                            </label>
                                        </>}
                                        actions={<>
                                            <select aria-label={kim('cpmDrive')} value={cpmProfile.id} disabled={launching !== null}
                                                onChange={event => {
                                                    setCpmProfile(kim1CpmProfiles.find(profile => profile.id === event.target.value));
                                                    setCpmFile(null);
                                                    setCpmDisk(null);
                                                    setStatus('');
                                                }}>
                                                {kim1CpmProfiles.map(profile => <option key={profile.id} value={profile.id}>{profile.label}</option>)}
                                            </select>
                                            <label style={fieldsStyle}>
                                                {cpmCanDownload && kim('cpmLocalZip')}
                                                <input key={cpmProfile.id} type="file" accept=".zip" aria-label={kim('cpmZip')}
                                                    style={{maxWidth: 175}} disabled={launching !== null}
                                                    onChange={event => setCpmFile(event.target.files?.[0] || null)} />
                                            </label>
                                            {onOpenKim1Code && !cpmCompactPascal && (cpmFile || (cpmCanDownload &&
                                                cpmProfile.hosted.url.endsWith('-development.zip'))) &&
                                                <button type="button" style={btn} disabled={launching !== null}
                                                    data-testid="bw-cpm65-open-code" title={kim('cpmOpenCodeHint')}
                                                    onClick={openCpmAsmCode}>{kim('cpmOpenCode')}</button>}
                                            <button type="button" style={btn} disabled={launching !== null || (!cpmFile && !cpmCanDownload)}
                                                onClick={() => runCpm(false)}>{t('run')}</button>
                                            {onOpenKim1PascalCode && canRunCpmPascal &&
                                                <button type="button" style={btn} disabled={launching !== null}
                                                    data-testid="bw-cpm65-open-pascal-code"
                                                    onClick={openCpmPascalCode}>{kim(cpmDisk ? 'cpmPascalReopenCode' : 'cpmPascalOpenCode')}</button>}
                                            {canRunCpmPascal && !cpmDisk && <button type="button" style={btn}
                                                disabled={launching !== null} data-testid="bw-cpm65-run-pascal"
                                                onClick={() => runCpm(true)}>
                                                {kim(cpmFile ? 'cpmPascalSample' : 'cpmPascalDownloadRun')}
                                            </button>}
                                        </>} />}
                                    {group.xkim && <MachineEntry title={kim('xkimTitle')} infoPrefix={infoPrefix}
                                        rowAttributes={{'data-testid': 'bw-mm-xkim'}}
                                        info={<>{kim('xkimChooseRom')} <a href={XKIM_SOURCE} target="_blank" rel="noreferrer">{kim('xkimSource')}</a>.
                                            {' '}{kim('xkimMediaHelp')}
                                            {' '}{kim('xkimExportHelp')}
                                            {' '}{kim('xkimTimerHelp')}</>}
                                        actions={<>
                                            <label style={fieldsStyle}>ROM
                                                <input type="file" accept=".rom,.bin" aria-label={kim('xkimRom')} disabled={xkimMediaDisabled}
                                                    style={{maxWidth: 140}} onChange={event => {
                                                        cancelMediaLaunch('kim1-xkim');
                                                        setXkimRom(event.target.files?.[0] || null);
                                                    }} />
                                            </label>
                                            <select value={xkimMediaKind} aria-label={kim('xkimStorageType')} disabled={xkimMediaDisabled}
                                                onChange={event => {
                                                    cancelMediaLaunch('kim1-xkim');
                                                    setXkimMedia([]);
                                                    setXkimMediaKind(event.target.value);
                                                }}>
                                                <option value="files">{kim('xkimLooseFiles')}</option>
                                                <option value="fat">{kim('xkimFatImage')}</option>
                                            </select>
                                            <input key={xkimMediaKind} type="file" multiple={xkimMediaKind === 'files'}
                                                aria-label={kim(xkimMediaKind === 'files' ? 'xkimFiles' : 'xkimImage')}
                                                disabled={xkimMediaDisabled} style={{maxWidth: 140}}
                                                onChange={event => {
                                                    cancelMediaLaunch('kim1-xkim');
                                                    setXkimMedia(Array.from(event.target.files || []));
                                                }} />
                                            <select value={xkimTimerLine} aria-label={kim('xkimTimerOutput')} disabled={xkimMediaDisabled}
                                                onChange={event => {
                                                    cancelMediaLaunch('kim1-xkim');
                                                    setXkimTimerLine(event.target.value);
                                                }}>
                                                <option value="none">{kim('xkimTimerNone')}</option>
                                                <option value="irq">{kim('xkimTimerIrq')}</option>
                                                <option value="nmi">{kim('xkimTimerNmi')}</option>
                                            </select>
                                            <button type="button" style={btn} data-testid="bw-mm-xkim-run"
                                                disabled={launching !== null || !xkimRom || (xkimMediaKind === 'fat' && !xkimMedia[0])}
                                                onClick={() => launch('kim1-xkim', async () => {
                                                    if (xkimMediaKind === 'fat' && !xkimMedia[0]) throw new Error(kim('xkimChooseImage'));
                                                    const request = new AbortController();
                                                    mediaLaunch.current = request;
                                                    const {signal} = request;
                                                    try {
                                                        const files = xkimMediaKind === 'files' ? xkimMedia : [];
                                                        const image = xkimMediaKind === 'fat' ? xkimMedia[0] : null;
                                                        const media = await readXkimMedia(xkimRom, files, image, locale, {signal});
                                                        signal.throwIfAborted();
                                                        const session = await createXkimTerminal({...media, timerLine: xkimTimerLine, locale});
                                                        if (signal.aborted) {
                                                            session.dispose();
                                                            return false;
                                                        }
                                                        onRunKim1Tty(session);
                                                        return true;
                                                    } catch (error) {
                                                        if (signal.aborted) return false;
                                                        throw error;
                                                    } finally {
                                                        if (mediaLaunch.current === request) mediaLaunch.current = null;
                                                    }
                                                })}>{t('run')}</button>
                                        </>} />}
                                    {group.examples.length > 0 && <div data-testid="bw-mm-circuit-programs">
                                        {group.examples.some(example => !example.codeOnly) &&
                                            <h4 style={{margin: '8px 0 2px', fontSize: 12}}>{t('circuitExamples')}</h4>}
                                        {group.examples.map(example => <MachineEntry key={example.id} title={circuitTitle(example)} rowAttributes={{'data-machine-example': example.id}} actions={
                                            <button type="button" disabled={launching !== null} style={btn}
                                                onClick={() => launchWithMedia(example.id, signal =>
                                                    onOpenExample(example.id, example.codeOnly, {signal, isCurrent: () => !signal.aborted}))}>
                                                {/^de/i.test(locale) ? 'Öffnen' : 'Open'}
                                            </button>
                                        } />)}
                                    </div>}
                                    {group.localXt && <MachineEntry title={t('localXt')} infoPrefix={infoPrefix}
                                        info={t('localXtInfo')}
                                        actions={<button type="button" style={primary}
                                            data-testid="bw-mm-local-xt-run"
                                            disabled={!xtFloppy || launching !== null || lessonBusy !== null || !onRun}
                                            onClick={() => launchWithMedia('local-xt', async signal => {
                                                const {config, fetcher} = await readLocalXtFloppy(xtFloppy, signal);
                                                signal.throwIfAborted();
                                                const result = await onRun(config, {fetcher, signal});
                                                return result?.mode === 'cancelled' ? false : result;
                                            })}>{t('bootDisk')}</button>}>
                                        <label style={fieldsStyle}>{t('floppy')}{' '}
                                            <input type="file" accept=".img,.ima,.dsk" data-testid="bw-mm-local-xt-floppy"
                                                onChange={event => {
                                                    cancelMediaLaunch('local-xt');
                                                    setXtFloppy(event.target.files?.[0] || null);
                                                }} />
                                        </label>
                                    </MachineEntry>}
                                    {group.local && <div data-testid="bw-mm-local-386" aria-label={t('local386')}>
                                        <MachineEntry title={t('localDos')} infoPrefix={infoPrefix}
                                            rowAttributes={{hidden: !matchesLocalMedia('localDos')}}
                                            info={t('localDosInfo')}
                                            actions={<button
                                                disabled={!localDisk || !onRun || Boolean(localConfStatus) || launching !== null || lessonBusy !== null}
                                                onClick={runLocal} style={primary}
                                                data-testid="bw-mm-local-run">{t(localConfStatus || 'bootDisk')}</button>}>
                                            <div style={fieldsStyle}>
                                                <label>{t('diskImage')}{' '}
                                                    <input type="file" accept=".img,.ima,.bin" data-testid="bw-mm-local-disk"
                                                        onChange={e => selectLocalDisk(e.target.files?.[0] || null)} />
                                                </label>
                                                <label>DOSBox .conf{' '}
                                                    <input type="file" accept=".conf,.txt" data-testid="bw-mm-local-conf"
                                                        onChange={e => readLocalConf(e.target)} />
                                                </label>
                                                <label>
                                                    <input type="checkbox" data-testid="bw-mm-local-native-blocks"
                                                        checked={localNativeBlocks}
                                                        onChange={e => setLocalNativeBlocks(e.target.checked)} />
                                                    {t('nativeBlocks')}
                                                </label>
                                            </div>
                                        </MachineEntry>
                                        <MachineEntry title={t('localPackage')} infoPrefix={infoPrefix}
                                            rowAttributes={{hidden: !matchesLocalMedia('localPackage')}}
                                            info={t('localPackageInfo')}
                                            actions={<button data-testid="bw-mm-dos-package-run" style={primary}
                                                disabled={!dosPackageFile || dosPackageBusy} onClick={runDosPackage}>{t('bootPackage')}</button>}>
                                            <div style={fieldsStyle}>
                                                <label>{t('zipFile')}{' '}
                                                    <input type="file" accept=".zip" data-testid="bw-mm-dos-package"
                                                        onChange={e => selectDosPackage(e.target.files?.[0] || null)} />
                                                </label>
                                            </div>
                                        </MachineEntry>
                                        <MachineEntry title={t('localFreeDos')} infoPrefix={infoPrefix}
                                            rowAttributes={{hidden: !matchesLocalMedia('localFreeDos')}}
                                            info={<>{t('localFreeDosInfo')} {mediaAllowed && t('localFreeDosHosted')}</>}
                                            actions={<>
                                                <button onClick={runFree386} style={primary}
                                                    disabled={launching !== null || (!mediaAllowed && !freeMedia.hdd && !freeMedia.floppy)}
                                                    data-testid="bw-mm-free386-run">{t('bootFreeDos')}</button>
                                                {(freeMedia.bios || freeMedia.vgaRom) && <button type="button" style={btn}
                                                    disabled={launching !== null || lessonBusy !== null}
                                                    onClick={runBios}>{t('bootBios')}</button>}
                                            </>}>
                                            <div style={fieldsStyle}>
                                                {[
                                                    ['floppy', t('floppy'), '.img,.ima,.dsk,.flp'],
                                                    ['hdd', 'HDD', '.img,.ima'],
                                                    ['bios', 'AT BIOS', '.rom,.bin'],
                                                    ['vgaRom', 'VGA ROM', '.rom,.bin'],
                                                ].map(([slot, label, accept]) => <label key={slot}>
                                                    {label}{' '}
                                                    <input type="file" accept={accept} data-testid={`bw-mm-free386-${slot}`}
                                                        onChange={e => {
                                                            const file = e.target.files?.[0] || null;
                                                            if (launchOwner.current?.id === 'freedos-vga') {
                                                                resetLaunch();
                                                                setStatus('');
                                                            } else if (slot === 'bios' || slot === 'vgaRom') {
                                                                cancelLocalMediaLaunch('at-bios');
                                                            }
                                                            setFreeMedia(current => ({...current, [slot]: file}));
                                                        }} />
                                                </label>)}
                                                <label>
                                                    <input type="checkbox" data-testid="bw-mm-free386-native-blocks"
                                                        checked={freeNativeBlocks}
                                                        onChange={e => setFreeNativeBlocks(e.target.checked)} />
                                                    {t('nativeBlocks')}
                                                </label>
                                            </div>
                                        </MachineEntry>
                                    </div>}
                                </div>
                            </section>
                        );
                    })}
                </div>

                <div hidden={showStandalonePlayer} style={{borderTop: '1px solid #e2e8f0', padding: '8px 16px'}}>
                    <textarea aria-label={showLocal386 ? t('importL') : 'Import a manifest URL or machine JSON'}
                        rows={1} value={text} onChange={e => {
                            textRequest.current?.abort();
                            if (localConfStatus === 'unreadableLocalConf') setStatus('');
                            setLocalConfStatus(null);
                            setText(e.target.value);
                        }}
                        placeholder={showLocal386 ? t('importL') : 'Paste a manifest URL or machine JSON'} data-testid="bw-mm-import-text"
                        style={{width: '100%', minHeight: 32, maxHeight: 140, marginTop: 2, fontFamily: 'monospace',
                            fontSize: 11, borderRadius: 6, border: '1px solid #cbd5e1', padding: 6,
                            boxSizing: 'border-box', resize: 'vertical'}} />
                    <div style={{display: 'flex', gap: 8, alignItems: 'center', marginTop: 6}}>
                        <button onClick={doImport} style={primary} data-testid="bw-mm-import">{t('importB')}</button>
                        <button onClick={doExport} style={btn}>{t('exportB')}</button>
                        <span style={{fontSize: 12, color: '#64748b'}} data-testid="bw-mm-status">{status}</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
