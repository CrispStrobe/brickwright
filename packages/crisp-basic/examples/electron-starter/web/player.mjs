// SPDX-License-Identifier: BSD-3-Clause
import {createWasmSession, createWebAudioSoundPlayer} from '../../../browser.mjs';
import {starterSource} from '../../../scripts/electron-starter-locale.mjs';
import {openTour, prepareTour, nextStop, tourSource} from './tour.mjs';
import {supportsWork, saveKey, workshopSource, validateWork, captureWork, sketchPoint} from './projects.mjs';
import {learningSource, progressBook, receiveProgress, teaches} from './learning.mjs';
import {showReport} from './report.mjs';
import {createScreen} from './screen.mjs';

const $ = selector => document.querySelector(selector);
const canvas = $('canvas'), activity = $('#activity'), start = $('#start'), stop = $('#stop');
const language = $('#language'), status = $('#status'), entry = $('#entry'), form = $('#send');
const offline = $('#offline') ? JSON.parse($('#offline').textContent) : null;
const url = new URL(location.href);
let de = url.searchParams.get('lang') === 'de';
let wide = false, guide = false;
let listing, current, cards, programs, all, slots, audio, running, tour, clock;
const routes = document.querySelectorAll('nav button');
const file = $('#projectFile'), saveWork = $('#saveWork'), openWork = $('#openWork');
let receiveWork;
const book = progressBook(() => localStorage);
const slot = $('#slot');
let shift = false, caps = false, layout = 0;
for (let i = 1; i <= 3; i++) slot.add(new Option(String(i), String(i)));
const report = $('#openReport');
report.onclick = () => showReport(slot.value, book, tr, () => report.focus());
slot.onchange = () => recordPanel();
$('#erase').onclick = () => {
    if (running || tour || !confirm(tr('Clear this activity for this learner?', 'Dieses Programm für diese Person zurücksetzen?'))) return;
    book.write(current.id, slot.value, null);
    recordPanel();
};
function recordPanel() {
    const {id} = current;
    slot.disabled = !!(running || tour);
    for (const option of slot.options) option.text = tr('Learner ', 'Person ') + option.value;
    slot.setAttribute('aria-label', tr('Learner', 'Person'));
    $('#record').hidden = !teaches(id);
    if (!teaches(id)) return;
    const v = book.read(id, slot.value);
    const lesson = id === 'keyboard';
    report.hidden = !lesson || slot.disabled;
    report.textContent = tr('Compare & print progress','Fortschritt vergleichen und drucken');
    // Edited programs have no progress hooks. Their touch layout is local
    // to the run and can be changed independently of the saved course.
    if (lesson && (tour || !drafts.has(edition()))) layout = v?.[7] || 0;
    const stats = !v ? tr('Ready for your first try', 'Bereit für den ersten Versuch') :
        lesson ? [tr('Lessons ', 'Übungen ') + v[0], tr('Hits ', 'Treffer ') + v[1], tr('Misses ', 'Fehler ') + v[2]].join(' · ') :
        (id === 'rivergame' ? v[0] + tr(' solved',' gelöst') : tr('Visits ', 'Besuche ') + v[0]) +
            ' · ' + v[4] + '/' + v[5] + tr(' predictions correct',' richtig vorhergesagt');
    $('#numbers').textContent = stats;
    $('#bookTitle').textContent = tr('My progress','Mein Fortschritt');
    $('#privacy').textContent = !tour && drafts.has(edition()) ?
        tr('Edits run separately. Progress is paused.', 'Eigener Code läuft ohne Speicherung.') :
        book.persistent && lesson ? tr('Scores, practice days and settings stay in this browser.',
            'Ergebnisse, Übungstage und Einstellungen bleiben in diesem Browser.') :
        book.persistent ? tr('Only scores and settings are kept in this browser.', 'Nur Zahlen und Einstellungen bleiben in diesem Browser.') :
        tr('Storage unavailable. Progress lasts until reload.', 'Speichern gesperrt. Fortschritt gilt bis zum Neuladen.');
    $('#erase').textContent = tr('Clear these results', 'Ergebnisse löschen');
    $('#erase').hidden = !v || slot.disabled;
}
const editions = new Map();
const tr = (english, german) => de ? german : english;
async function load(path) {
    if (offline) return offline.files[path];
    const response = await fetch('../' + path);
    if (!response.ok) throw Error(path + ' (' + response.status + ')');
    return path.endsWith('.json') ? response.json() : response.text();
}
function failure(error) {
    status.textContent = error.message || String(error);
}
const codes = {ArrowLeft: 136, ArrowRight: 137, ArrowDown: 138, ArrowUp: 139, Enter: 13, Tab: 9, Backspace: 8, Delete: 127};
function key(value) {
    if (!running || !form.hidden) return;
    const c = codes[value] ?? (value.length === 1 ? value.charCodeAt(0) : 0);
    if (!c || c > 255) return;
    try { running.writeInput(String.fromCharCode(c)); }
    catch (error) { failure(error); return false; }
    if (current.id === 'piano') {
        if (guide) guide = false;
        else if (value === '?') guide = true;
        else if (value === 'Tab') { wide = !wide; keypad('piano'); }
    }
    return true;
}
canvas.addEventListener('keydown', event => {
    if (event.shiftKey && event.key === 'Tab') return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
    if (event.key === 'Escape') { stop.click(); return; }
    if (key(event.key)) event.preventDefault();
});
// Send one short packet per sample. A shape receives only one final Enter,
// even when it crosses the canvas edge or is reflected in both axes.
let drag;
function position(event) {
    const box = canvas.getBoundingClientRect();
    return [Math.round((event.clientX - box.left) * 1280 / box.width),
        1024 - Math.round((event.clientY - box.top) * 1024 / box.height)];
}
canvas.addEventListener('pointerdown', event => {
    if (!canvas.classList.contains('drawing') || !running || !event.isPrimary || event.button !== 0) return;
    canvas.focus();
    const [x,y] = position(event);
    if (y >= 96 && y < 128) {
        key(String(x >= 1056 ? 8 : Math.min(7, Math.max(0, 1 + Math.floor((x - 192) / 128)))));
    } else if (x >= 64 && x <= 1216 && y >= 160 && y <= 800) {
        canvas.setPointerCapture(event.pointerId);
        drag = {id:event.pointerId, x, y, moved:false, time:0};
    }
});
function sample(event) {
    if (!drag || event.pointerId !== drag.id || !running) return;
    const move = event.type === 'pointermove', cancel = !move && event.type !== 'pointerup';
    const [px,py] = position(event);
    const x = Math.max(64, Math.min(1216, px)), y = Math.max(160, Math.min(800, py));
    const begin = !drag.moved && !cancel && Math.hypot(x-drag.x,y-drag.y) >= 6;
    if (move && !begin && (!drag.moved || event.timeStamp - drag.time < 40)) return;
    const prefix = begin ? sketchPoint('S',drag.x,drag.y) : '';
    drag.moved ||= begin;
    drag.time = event.timeStamp;
    const phase = cancel ? 'X' : move ? 'M' : drag.moved ? 'E' : 'T';
    if (!move) drag = null;
    try { running.writeInput(prefix + sketchPoint(phase,x,y)); }
    catch (error) { drag = null; failure(error); }
}
for (const name of ['pointermove','pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(name,sample);
// The board uses 19 cells between 20 lines. Tapping only moves the cursor.
// Both the setup and board loops consume the entire three-byte packet.
canvas.addEventListener('pointerdown', event => {
    if (!running || !canvas.classList.contains('board') || !event.isPrimary || event.button !== 0) return;
    const [x,y] = position(event);
    const col = Math.floor((x-298)/36), row = Math.floor((848-y)/36);
    if (col < 0 || col >= 19 || row < 0 || row >= 19) return;
    canvas.focus({preventScroll:true});
    try { running.writeInput(String.fromCharCode(30,48+col,48+row)); }
    catch (error) { failure(error); }
});
// The on-screen instrument uses the same key identifiers as the BASIC
// keyboard drawing. Black keys take precedence over the underlying whites.
canvas.addEventListener('pointerdown', event => {
    if (!running || current.id !== 'piano' || guide) return;
    const box = canvas.getBoundingClientRect();
    const x = (event.clientX - box.left) * 1280 / box.width - (wide ? 80 : 128);
    const y = 1024 - (event.clientY - box.top) * 1024 / box.height;
    if (y < 100 || y > 364) return;
    const width = wide ? 112 : 128;
    const white = wide ? 'ZXCVBNM,./' : 'ASDFGHJK';
    const black = wide ? 'S FG JKL :' : 'WE TYU  ';
    const edge = Math.round(x / width);
    const sharp = black[edge - 1];
    if (sharp && sharp !== ' ' && y >= 228 && Math.abs(edge * width - x) <= 36) key(sharp);
    else if (x >= 0 && x < white.length * width) key(white[Math.floor(x / width)]);
});
function showLine(optional) {
    form.hidden = false;
    $('#pad').hidden = true;
    $('#dismiss').hidden = !optional;
    entry.focus();
}
function closeLine() {
    form.hidden = true;
    $('#pad').hidden = false;
    entry.value = '';
    canvas.focus();
}
$('#dismiss').onclick = closeLine;
entry.onkeydown = e => {
    if (e.key !== 'Escape') return;
    if ($('#dismiss').hidden) stop.click();
    else closeLine();
};
form.onsubmit = event => {
    event.preventDefault();
    if (!running) return;
    try {
        running.writeInput(entry.value + '\r');
        closeLine();
    } catch (error) { failure(error); }
};
// Repeat movement on a held touch just like the hardware keyboard.
function holdButton(button, value) {
    let timer;
    const release = () => { clearTimeout(timer); window.removeEventListener('blur', release); };
    button.onpointerdown = event => {
        if (event.button !== 0 || !event.isPrimary) return;
        const session = running;
        button.setPointerCapture(event.pointerId);
        function send(delay) {
            if (session === running && button.isConnected && key(value)) {
                timer = setTimeout(() => send(90), delay);
            } else release();
        }
        window.addEventListener('blur', release);
        send(360);
    };
    button.onpointerup = button.onpointercancel = button.onlostpointercapture = release;
    button.onclick = event => {
        if (event.detail === 0) key(value); // keyboard or assistive click
        canvas.focus();
    };
}
// A real key per tap, including one-shot Shift and latched capitals.
// Unlike line input this never adds an extra Return to a typing exercise.
function typePad() {
    const panel = document.createElement('div');
    panel.id = 'keyboardPad';
    const upper = shift !== caps;
    const letters = layout === 2 ? ['qwertzuiop','asdfghjkl','yxcvbnm'] : ['qwertyuiop','asdfghjkl','zxcvbnm'];
    const digits = shift ? ['!"3$%^&*()', '!@#$%^&*()', '!"3$%&/()='][layout] : '1234567890';
    function row() {
        const el = document.createElement('div');
        panel.append(el);
        return el;
    }
    function add(line, text, send, pressed) {
        const button = document.createElement('button');
        button.textContent = text;
        if (text.length > 1) button.className = 'wide';
        if (pressed !== undefined) button.setAttribute('aria-pressed', String(pressed));
        button.onclick = () => {
            if (send) { key(send); shift = false; }
            else if (text === 'Shift') shift = !shift;
            else caps = !caps;
            panel.replaceWith(typePad());
            canvas.focus({preventScroll:true});
        };
        line.append(button);
    }
    for (const keys of [digits, ...letters, ';,.-/?!:']) {
        const line = row();
        for (const code of keys) {
            const value = upper ? code.toUpperCase() : code;
            add(line, value, value);
        }
    }
    const line = row();
    add(line, 'Shift', null, shift);
    add(line, 'Caps', null, caps);
    add(line, tr('Space','Leer'), ' ');
    add(line, '⌫', 'Backspace');
    add(line, 'Enter', 'Enter');
    add(line, 'Tab', 'Tab');
    if (!tour && drafts.has(edition())) {
        const choose = document.createElement('button');
        choose.className = 'wide';
        choose.textContent = tr('Touch layout', 'Tasten') + ' · ' + ['UK','US','DE'][layout];
        choose.onclick = () => {
            layout = (layout + 1) % 3;
            panel.replaceWith(typePad());
            canvas.focus({preventScroll:true});
        };
        row().append(choose);
    }
    return panel;
}
function keypad(id) {
    if (!running) { $('#pad').replaceChildren(); return; }
    const sets = {
        intro: 'GBT2LNRPHSM0123456789?', piano: (wide ? 'ZSXCFVGBNJMK,L./:OP' : 'AWSEDFTGYHUJKNP') + '1234567890R+-?', gomoku: '12TLEHVURFCDO', bugzap: 'BZXCH123PRLTNJM',
        marslander: 'TESVZX0BNHPRLMFG1234', dodgems: 'TIOK0123456789PHRNJUVBLFE+-', solver: '1234567890TBECPGNHXRU',
        sketch: 'LBOTGREUYH123456780DFPJKNMXC+-', rivergame: '0123456789MFCGBHTUXRLDK', clock: 'L0123456789HANR', biorhythms: '1230ZJHR',
        patterns: '0123456789VMCPNRXFDHSBUJG', island: '123ATBPWSHNGCRU+-', planets: '1234VGPHEAFJ+-R', message: 'BLPNSRF', bye: 'NLESRUD123',
        greeter: 'GNSTMFAYLP01234DUV', keyboard: ''
    };
    const keys = [...new Set(sets[id] || ''), ...Object.keys(codes).slice(0,4), ' ', 'Enter', 'Tab', 'Backspace', 'Q'];
    const labels = {ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→',
        ' ': tr('Space','Leer'), Backspace: '⌫'};
    const actions = {
        sketch: {L: tr('Line','Linie'), B: tr('Box','Rechteck'), O: tr('Oval','Oval'),
            G: tr('Bucket','Eimer'), T: tr('Triangle','Dreieck'), R: tr('Mirror','Spiegel'),
            E: tr('Brush','Pinsel'), U: tr('Undo','Zurück'), Y: tr('Redo','Wiederholen'), H: tr('Help','Hilfe')},
        piano: {1: tr('First','Anfang'), 3: tr('Ear test','Hörtest'), 5: tr('Undo','Zurück'),
            6: tr('Mark','Marke'), 7: tr('Loop','Schleife'), 9: tr('End','Ende'), R: tr('Insert','Einfügen')},
        clock: {L: tr('Lesson / Live','Übung / Uhr'), H: tr('Hint','Tipp'), A: tr('Answer','Lösung')},
        patterns: {F: tr('Family','Form'), S: tr('Bookmark','Merken'), B: tr('Compare','Vergleich'),
            G: tr('Guides','Linien'), J: tr('Vary','Variante'), U: tr('Back','Zurück')},
        planets: {J: tr('Contact','Kontakt'), V: tr('View','Ansicht'), E: tr('Ellipse','Ellipse'),
            A: tr('Nearest','Nah'), F: tr('Farthest','Fern')},
        message: {L: tr('Deck','Rekorder'), S: tr('Stop','Stopp'), P: tr('Play','Start'), R: tr('Rewind','Zurück')},
        bye: {L: tr('Lab','Labor'), E: tr('Edit','Ändern'), S: tr('Step','Schritt'), R: tr('Run','Start'), U: tr('Undo','Zurück')},
        island: {G: tr('Hint','Tipp'), W: tr('Waves','Wellen'), S: tr('Sail','Segeln'), H: tr('Help','Hilfe'), T: tr('Wind','Wind'), B: tr('Boat','Boot')},
        rivergame: {D: tr('Design','Entwurf'), K: tr('Code','Code'), L: tr('Lab','Labor'), H: tr('Hint','Tipp'), T: tr('Trace','Protokoll'), U: tr('Undo','Zurück')},
        bugzap: {M: tr('Relay','Staffel'), T: tr('Practice','Training'), N: tr('Step','Schritt'), J: tr('+10 frames','+10 Schritte'), L: tr('Log','Protokoll'), B: tr('Storm','Sturm'), H: tr('Help','Hilfe'), P: tr('Pause','Pause')},
        greeter: {D: tr('Design','Entwurf'), L: tr('Rules','Regeln'), P: tr('Predict','Vorhersage')},
        dodgems: {F: tr('Split','Abzweig'), L: tr('Compare','Vergleich'), N: tr('Step','Schritt'), J: tr('Junction','Kreuzung'), U: tr('Rewind','Zurück'), V: tr('Rival','Gegner'), B: tr('Brake','Bremse'), I: tr('In','Innen'), O: tr('Out','Außen'), K: tr('Cancel','Abbruch'), T: tr('Track','Strecke')},
        gomoku: {L: tr('Opponent','Gegner'), E: tr('Test move','Zug prüfen'), T: tr('Tactics','Taktik'), H: tr('Hint','Tipp'), V: tr('Wins','Siege'), U: tr('Undo','Zurück')},
        marslander: {M: tr('Landing lab','Landelabor'), E: tr('Trek','Tour'), L: tr('Log','Logbuch'), T: tr('Coach','Training'), S: tr('Survey','Karte'), V: tr('Brake','Bremsen'), H: tr('Help','Hilfe')},
        biorhythms: {Z: tr('Zoom','Zoom'), J: tr('Jump','Datum'), H: tr('Help','Hilfe')}
    };
    $('#pad').replaceChildren(...keys.map(value => {
        const button = document.createElement('button');
        button.textContent = labels[value] || value;
        if (id === 'sketch' && /^[0-7]$/.test(value)) {
            const inks = ['#000','#ff6064','#7ede86','#ffcd4b','#5b9cff','#ee64e5','#4ededa','#fff'];
            button.className = 'swatch';
            button.style.setProperty('--ink',inks[value]);
        }
        const label = actions[id]?.[value];
        if (label) {
            const name = document.createElement('small');
            name.textContent = label;
            button.append(name);
        }
        if (value.startsWith('Arrow') || (id === 'bugzap' && 'ZX '.includes(value))) {
            holdButton(button, value);
        } else button.onclick = () => { if (key(value)) canvas.focus(); };
        return button;
    }));
    if (id === 'keyboard') {
        const pad = $('#pad');
        pad.replaceChildren(typePad(), ...[...pad.children].filter(b => ['↑','↓','←','→'].includes(b.textContent)));
    }
    if (['intro', 'solver', 'turtle', 'greeter', 'keyboard', 'bye'].includes(id)) {
        const type = document.createElement('button');
        type.textContent = tr('Type…', 'Tippen…');
        type.id = 'type';
        type.onclick = () => showLine(true);
        $('#pad').append(type);
    }
}
function controls() {
    const busy = !!running || !!tour;
    document.body.classList.toggle('playing', busy);
    stop.disabled = !busy;
    for (const button of routes) button.disabled = busy || !slots;
    $('#trip').hidden = !tour;
    $('#picker').hidden = $('#steps').hidden = $('#editor').hidden = start.hidden = !!tour;
    $('#stop').textContent = tour ? tr('Exit tour', 'Tour beenden') : tr('Stop', 'Stopp');
    $('#photo').textContent = tr('Save picture · PNG', 'Bild speichern · PNG');
    $('#photo').hidden = !$('#cover').hidden;
    const actions = {
        piano:[tr('Save tune','Melodie speichern'),tr('Open tune…','Melodie öffnen…')],
        sketch:[tr('Save drawing','Zeichnung speichern'),tr('Open drawing…','Zeichnung öffnen…')],
        greeter:[tr('Save rules','Regeln speichern'),tr('Open rules…','Regeln öffnen…')],
        rivergame:[tr('Save puzzle','Rätsel speichern'),tr('Open puzzle…','Rätsel öffnen…')]
    };
    if (supportsWork(current.id)) [saveWork.textContent,openWork.textContent] = actions[current.id];
    $('#play').textContent = tr('▶︎ Play', '▶︎ Spielen');
    $('#tape').textContent = tr('Cassette', 'Kassette');
    $('#book').textContent = tr('Book', 'Buch');
    $('#sideB').textContent = tr('Side B', 'Seite B');
    $('#route').textContent = tour ? tr('Q returns · Esc leaves the tour', 'Q zurück · Esc beendet die Tour') :
        tr('Take a tour or choose a program below', 'Tour starten oder unten ein Programm wählen');
    document.documentElement.lang = de ? 'de' : 'en';
    language.textContent = de ? 'English' : 'Deutsch';
    entry.setAttribute('aria-label', tr('Enter a line', 'Zeile eingeben'));
    editorState();
    activity.disabled = language.disabled = $('#prev').disabled = $('#next').disabled = busy;
    $('#prev').setAttribute('aria-label', tr('Previous activity','Vorheriges Programm'));
    $('#next').setAttribute('aria-label', tr('Next activity','Nächstes Programm'));
    $('#dismiss').setAttribute('aria-label', tr('Cancel','Abbrechen'));
    progress();
    examples(current.id);
    keypad(current.id);
}
const editor = $('#listing'), drafts = new Map();
let original = '';
function edition() { return (de ? 'de-' : 'en-') + current.id; }
// Shortcuts enqueue normal keystrokes in a fresh stock listing. This
// preserves the same setup, editor isolation and lesson checkpoints as Start.
function labButton() {
    const labs = {
        dodgems:['TJIL',tr('Compare rival paths','Gegner vergleichen'),
            tr('F finds the first split. B and N step through it. V changes the rival at the same moment.',
               'F findet den ersten Unterschied. Gehe mit B und N schrittweise weiter. V wechselt den Gegner.')],
        bugzap:['TM',tr('Six-stage relay','Staffel mit sechs Etappen'),
            tr('Aim with Z and X. Space launches. Tap J to advance ten frames. Enter starts the next stage.',
               'Z und X zum Zielen. Leer startet. J geht zehn Bilder weiter. Enter startet die nächste Runde.')],
        marslander:['EM',tr('Compare landings','Landungen vergleichen'),
            tr('F lowers the fuel reserve. Compare 20 and 25 down with the arrows. How much of the bonus fits in the tank?',
               'F senkt die Tankfüllung. Vergleiche mit den Pfeilen Sinktempo 20 und 25. Wie viel Bonus passt in den Tank?')],
        keyboard:['9S',tr('Adjust my schedule','Übungsplan ändern'),
            tr('Select a review or your daily goal with ↑ ↓. Change it with ← → and press Enter to save.',
               'Mit ↑ ↓ Termin oder Tagesziel wählen. Mit ← → ändern und mit Enter speichern.')],
        rivergame:['DK00157\r',tr('Repair a puzzle','Rätsel reparieren'),
            tr('Start and goal are safe. Why is every first move dangerous? Try removing a single rule.',
               'Start und Ziel sind sicher. Warum ist jeder erste Zug gefährlich? Entferne eine Regel.')]
    };
    const lab = labs[current.id];
    $('#workshop').hidden = !lab || !!running || !!tour || !original || listing!==original;
    if ($('#workshop').hidden) return;
    const [keys,title,tip] = lab;
    $('#task').textContent = tip;
    $('#launchLab').textContent = '▶ '+title;
    $('#launchLab').onclick = () => {
        if (running || tour || listing!==original) return;
        play(listing);
        if (running) {
            running.writeInput(keys);
            status.textContent = tip;
        }
    };
}
function editorState() {
    labButton();
    recordPanel();
    const changed = drafts.has(edition());
    const studio = supportsWork(current.id) && (tour || (!changed && original));
    openWork.hidden = !studio || !!tour || !!running;
    saveWork.hidden = !studio || !running;
    saveWork.disabled = !!receiveWork;
    const hint = $('#workHint');
    hint.hidden = !studio || !['greeter','rivergame'].includes(current.id);
    if (!hint.hidden) hint.textContent = current.id === 'greeter' ?
        tr('The file includes the current visitor’s voice and all saved rule replies. Check your text before sharing. Open a file and choose a new name to apply its rules.',
           'Die Datei enthält Tonfall und alle bestätigten Regeltexte dieses Gasts. Prüfe den Text vor der Weitergabe. Datei öffnen und einen neuen Namen für die Regeln eingeben.') :
        tr('Save a draft in D or the starting puzzle on the river. Open it in the maker, change the rules or press Enter to play.',
           'Speichere in D den Entwurf oder am Fluss die Startaufgabe. Öffne das Rätsel in der Werkstatt. Ändere die Regeln oder starte mit Enter.');
    const drawing = !!studio && !!running && current.id === 'sketch';
    canvas.classList.toggle('drawing', drawing);
    const board = !!running && current.id === 'gomoku' && (!!tour || !changed);
    canvas.classList.toggle('board', board);
    $('#drawHint').hidden = !(drawing || board);
    if (board) $('#drawHint').textContent = tr('Choose 1, 2 or T. Tap a cell, then E to test or Space to place.',
        'Wähle 1, 2 oder T. Tippe auf ein Feld. E prüft, Leer setzt den Stein.');
    if (drawing) $('#drawHint').textContent = tr(
        'Pick ink on the screen. Drag to draw or choose a shape and drag. For a fill, choose G and tap inside.',
        'Tippe im Bild auf eine Farbe. Zeichne durch Ziehen, auch mit einer Form. Zum Füllen wähle G und tippe in die Fläche.');
    editor.readOnly = !!running || !original;
    $('#edits').textContent = changed ? tr('· edited', '· geändert') : '';
    $('#play').disabled = $('#test').disabled = start.disabled = !!tour || !!running || !listing.trim();
    $('#download').disabled = !listing;
    $('#restore').disabled = !!running || !changed || !original;
    $('#position').textContent = tr('Line ', 'Zeile ') + editor.value.slice(0, editor.selectionStart).split('\n').length;
}
editor.oninput = () => {
    listing = editor.value;
    if (listing === original) drafts.delete(edition());
    else drafts.set(edition(), listing);
    editorState();
};
editor.onkeyup = editor.onclick = editorState;
$('#test').onclick = () => start.click();
$('#restore').onclick = () => {
    if (!confirm(tr('Discard the edits for this edition?', 'Änderungen dieser Fassung verwerfen?'))) return;
    editor.value = original;
    editor.oninput();
};
function download(blob, filename) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
$('#download').onclick = () => download(new Blob([listing], {type:'text/plain;charset=utf-8'}), edition() + '.bas');
function receiveByte(byte) {
    if (!receiveWork) return;
    try {
        const data = receiveWork(byte);
        if (!data) return;
        if (data.unavailable) {
            status.textContent = current.id === 'greeter' ? tr('Choose a visitor first.','Wähle zuerst einen Gast.') :
                tr('Confirm the code or cancel with X first.','Bestätige zuerst den Code oder drücke X.');
        } else {
            download(new Blob([JSON.stringify(data) + '\n'], {type:'application/json'}), data.activity + '.json');
            status.textContent = data.activity==='greeter' ? tr('Rules exported','Regeln exportiert') :
                data.activity==='rivergame' ? tr('Puzzle exported','Rätsel exportiert') :
                data.items.length + (data.activity === 'piano' ?
                tr(' score entries exported', ' Noteneinträge exportiert') : tr(' marks exported', ' Zeichenaktionen exportiert'));
        }
    } catch (error) { failure(error); }
    receiveWork = null;
    saveWork.disabled = false;
}
saveWork.onclick = () => {
    if (!running || receiveWork) return;
    if (!form.hidden) {
        status.textContent=tr('Finish typing or close the text field first.','Beende zuerst die Eingabe oder schließe das Textfeld.');
        entry.focus();
        return;
    }
    receiveWork = captureWork(current.id);
    saveWork.disabled = true;
    if (!key(saveKey)) { receiveWork = null; saveWork.disabled = false; }
    canvas.focus();
};
openWork.onclick = () => file.click();
file.onchange = async () => {
    const selected = file.files[0];
    if (!selected) return;
    file.value = '';
    const version = request;
    try {
        if (selected.size > 65536) throw Error('size');
        const data = JSON.parse(await selected.text());
        if (request !== version || running || tour || listing !== original) return;
        validateWork(current.id, data);
        await play(original, data);
    } catch {
        status.textContent = tr('Choose a saved ' + current.id.toUpperCase() + ' project (.json).',
            'Wähle eine gespeicherte ' + current.id.toUpperCase() + '-Datei (.json).');
    }
};
function locate(error) {
    const line = error?.line;
    if (!Number.isInteger(line) || line < 1) return;
    $('#editor').open = true;
    const lines = listing.split('\n');
    const offset = lines.slice(0, line - 1).reduce((sum, text) => sum + text.length + 1, 0);
    editor.focus();
    editor.setSelectionRange(offset, offset + (lines[line - 1]?.length || 0));
    editor.scrollTop = Math.max(line - 4, 0) * parseFloat(getComputedStyle(editor).lineHeight);
}
const visits = new Set();
function progress() {
    $('#progress').textContent = (activity.selectedIndex + 1) + ' / ' + programs.length + ' · ' +
        visits.size + tr(' visited', ' besucht');
}
function turn(delta) {
    activity.selectedIndex = (activity.selectedIndex + delta + programs.length) % programs.length;
    select();
}
$('#prev').onclick = () => turn(-1);
$('#next').onclick = () => turn(1);
function examples(id) {
    const panel = $('#prompts');
    panel.hidden = !['solver', 'turtle'].includes(id);
    if (panel.hidden) return;
    const maze = id === 'solver';
    panel.querySelector('summary').textContent = maze ? tr('Try the robot', 'Roboter testen') : tr('Create a shape', 'Figur gestalten');
    panel.querySelector('p').textContent = maze ?
        tr('Press Enter in the editor. Send one line at a time. Space closes LAB.',
           'Im Editor Enter drücken. Zeilen einzeln senden. Leer schließt LAB.') :
        tr('Send these lines in order. Edit a command before sending to change the picture.',
           'Sende diese Zeilen nacheinander. Ändere vor dem Senden einen Wert und beobachte das Bild.');
    const commands = maze ? ['BIG 2', 'LAB', 'RULE BEST', 'STEP', 'GO'] : tour?.stop === 17 ?
        ['F 3; R 90; F 5', 'TO BOX REPEAT 4 [F N; R 90]', 'DO BOX 3', 'FREE'] :
        ['TO BOX REPEAT 4 [F N; R 90]', 'DO BOX 120', 'R 45; INK 3; DO BOX 85', 'EDIT BOX'];
    panel.querySelector('div').replaceChildren(...commands.map(command => {
        const button = document.createElement('button');
        button.textContent = command;
        button.disabled = !running;
        button.onclick = () => { showLine(true); entry.value = command; entry.select(); };
        return button;
    }));
}
// Tour handoffs can only launch the original, packaged entries. Cache both
// languages separately. Draft code never takes part in the launcher protocol.
async function stock(id, german) {
    const name = (german ? 'de-' : 'en-') + id;
    if (!editions.has(name)) {
        editions.set(name, starterSource(await load(id + '.bas'), id, german ? 'de' : 'en'));
    }
    return editions.get(name);
}
function showCard() {
    const {id} = current;
    const card = de ? cards[id] : current;
    $('#title').textContent = card.summary;
    $('#keys').textContent = card.controls;
    $('#tip').textContent = card.try;
    if (tour) {
        if (id === 'intro') {
            $('#keys').textContent = tr('Follow the screen. Use Enter after a menu name or number.',
                'Folge den Hinweisen. Bestätige Namen oder Nummern mit Enter.');
            $('#tip').textContent = tr('H at the cassette index teaches loading and time entry. L switches languages on a card.',
                'H im Kassettenverzeichnis erklärt Laden und Uhrzeit. L wechselt die Sprache auf einer Karte.');
        }
        if (tour.stop === 3 && id === 'piano') $('#tip').textContent =
            tr('Play C V B N M, then Enter. Try 1, 6, Right, Right, 7 to loop the first three.',
                'Spiele C V B N M, dann Enter. Mit 1, 6, rechts, rechts, 7 wiederholst du die ersten drei.');
        if (tour.stop === 17 && id === 'turtle') $('#tip').textContent =
            tr('Enter F 3; R 90; F 5. Did you reach (6,4)?', 'Gib F 3; R 90; F 5 ein. Bist du bei (6,4)?');
        $('#trip').textContent = id.toUpperCase() + tr(' · Learner ', ' · Person ') + slot.value + ' · ' + visits.size + tr(' visited', ' besucht');
    }
    canvas.setAttribute('aria-label', id.toUpperCase() + ' · ' + $('#keys').textContent);
}
let request = 0;
async function select() {
    const version = ++request;
    const id = activity.value;
    current = programs.find(program => program.id === id);
    original = listing = editor.value = '';
    $('#cover').hidden = false;
    $('#cover strong').textContent = id.toUpperCase();
    $('#choose').textContent = tr('Activity', 'Programm');
    showCard();
    controls();
    $('#sourceLabel').textContent = tr('Edit BASIC', 'BASIC bearbeiten');
    $('#draftNote').textContent = tr('Each .bas includes both languages. Try lang%=0 for English or lang%=1 for German. Save edits before reloading. Drafts are separate for each program and language.',
        'Jede .bas enthält beide Sprachen. Probiere lang%=0 für Englisch oder lang%=1 für Deutsch. Entwürfe bleiben je Programm und Sprache getrennt. Speichere sie vor dem Neuladen.');
    $('#test').textContent = tr('Run', 'Ausführen');
    $('#download').textContent = tr('Save .bas', '.bas speichern');
    $('#restore').textContent = tr('Restore', 'Zurücksetzen');
    $('#warning').textContent = '';
    status.textContent = tr('Loading…','Lädt…');
    try {
        const source = await stock(id, de);
        if (version !== request) return;
        original = source;
        listing = editor.value = drafts.get(edition()) ?? original;
        url.searchParams.set('lang', de ? 'de' : 'en');
        url.searchParams.set('activity', id);
        if (location.protocol === 'http:' || location.protocol === 'https:') history.replaceState(null, '', url);
        status.textContent = tr('Ready. Esc stops a running program.', 'Bereit. Esc beendet das Programm.');
        controls();
    } catch (error) { if (version === request) failure(error); }
}
async function play(source, project) {
    guide = false;
    receiveWork = null;
    const bundled = !!tour || source === original;
    if (supportsWork(current.id) && bundled) {
        source = workshopSource(source, current.id, project);
    }
    wide = !!project?.wide || (tour?.stop === 3 && current.id === 'piano');
    if (current.id === 'gomoku' && (tour || source === original)) {
        source = source.replace('REM WEB BOARD MENU', 'IF key$=CHR$(30) THEN PROCwebCell(FALSE):key$=""')
            .replace('REM WEB BOARD POINT', 'IF code%=30 PROCwebCell(TRUE)') + `
DEF PROCwebCell(active%)
LOCAL col%,row%
col%=GET-48:row%=GET-48
IF NOT active% ENDPROC
IF state%=0 AND turn%=1 AND FNinside(col%,row%) THEN
  cursorx%=col%:cursory%=row%
ENDIF
ENDPROC
`;
    }
    let printer = receiveByte;
    shift = caps = false;
    layout = 0;
    const {id} = current;
    if (teaches(id) && bundled) {
        const learner = slot.value;
        source = learningSource(source, id, book.read(id, learner));
        printer = receiveProgress(id, values => {
            const previous = layout;
            book.write(id, learner, values);
            recordPanel();
            if (layout !== previous) $('#keyboardPad')?.replaceWith(typePad());
        }, receiveByte);
    }
    const screen = createScreen(canvas, printer);
    $('#cover').hidden = true;
    $('#warning').textContent = '';
    status.textContent = tour ? tr('Playing the bundled edition', 'Programm der Sammlung aktiv') :
        tr('Playing · click the screen to type', 'Aktiv · zum Tippen ins Bild klicken');
    if (project?.activity==='greeter') status.textContent = tr('Rules ready. Type a visitor name and press Enter.','Regeln bereit. Gib einen Namen ein und drücke Enter.');
    let sound = false;
    try {
        audio ??= new AudioContext();
        audio.resume().catch(failure);
        sound = createWebAudioSoundPlayer({audioContext: audio});
    } catch { $('#warning').textContent = tr('Sound unavailable','Kein Ton verfügbar'); }
    const session = createWasmSession({...offline?.runtime, sound, timeoutMs: 600000, maxOutputBytes: 32 << 20, onEvent(event) {
        if (running !== session) return;
        if (event.type === 'output') {
            screen.write(event.bytes);
            if (screen.unsupported.size) $('#warning').textContent = tr('Unsupported graphics · ', 'Grafik fehlt · ') +
                [...screen.unsupported].join(', ');
        } else if (event.type === 'input' && event.method === 'line') {
            showLine(false);
        }
    }});
    running = session;
    controls();
    canvas.focus();
    try {
        const result = await session.run(source, {filename: current.file, interactive: true});
        if (result.status === 'completed' && current.id !== 'intro') visits.add(current.id);
        if (!tour) locate(result.error);
        status.textContent = result.error?.message || ({
            completed: tr('Finished', 'Fertig'), cancelled: tr('Stopped','Gestoppt'),
            timeout: tr('10 minute limit reached','10 Minuten erreicht'),
            'output-limit': tr('Display limit reached', 'Ausgabelimit erreicht')
        })[result.status] || result.status;
        return result;
    } catch (error) { failure(error); if (!tour) locate(error); }
    finally {
        running = null;
        drag = null;
        receiveWork = null;
        $('#pad').hidden = false;
        form.hidden = true;
        entry.value = '';
        if (sound) sound.stop();
        await session.dispose();
        controls();
    }
}
start.onclick = () => { if (!running && !tour && listing) play(listing); };
$('#play').onclick = () => start.click();
$('#photo').onclick = () => {
    const name = edition() + '.png';
    canvas.toBlob(blob => { if (blob) download(blob, name); });
    if (running) canvas.focus();
};

let leaving = false;
async function journey(page) {
    if (tour || running) return;
    request++;
    leaving = false;
    tour = openTour(page, visits, slots, clock);
    controls();
    try {
        while (tour && !leaving) {
            const source = await stock(tour.id, de);
            if (leaving) break;
            current = all.find(p => p.id === tour.id);
            if (current.id !== 'intro') activity.value = current.id;
            showCard();
            const result = await play(tourSource(source, tour));
            if (leaving || result?.status !== 'completed') break;
            tour = nextStop(tour, slots, result.output);
            if (tour?.resume) de = !de;
            if (tour) clock = tour.clock;
        }
    } catch (error) { failure(error); }
    finally {
        tour = null;
        const message = leaving ? tr('Tour stopped', 'Tour beendet') : status.textContent;
        await select();
        if (original) status.textContent = message;
    }
}
for (const button of routes) button.onclick = () => journey(button.id);
stop.onclick = () => { leaving = true; running?.cancel(); };
activity.onchange = select;
language.disabled = true;
language.onclick = () => { de = !de; select(); };
try {
    if (offline) {
        $('#credits').hidden = false;
        $('#credits pre').textContent = offline.notices;
    }
    const [manifest, german] = await Promise.all([load('manifest.json'), load('de/activities.json')]);
    cards = german;
    all = manifest.programs;
    slots = prepareTour(await stock('intro', false), all);
    programs = all.filter(program => program.id !== 'intro');
    for (const {id} of programs) activity.add(new Option(id.toUpperCase(), id));
    activity.value = url.searchParams.get('activity') || 'piano';
    if (!activity.value) activity.value = 'piano';
    await select();
} catch (error) { failure(error); }
