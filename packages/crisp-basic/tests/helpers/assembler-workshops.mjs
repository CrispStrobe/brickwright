// SPDX-License-Identifier: BSD-3-Clause
// Stable expectations for both the interpreter and the offline browser.
// The menu and text on the final screen are independently observable.
export const workshopChecks = {
    patterns: [2, 'eight ways at once', 'acht Spiegelbilder'],
    sketch: [208, 'make your own picture', 'zeichne dein eigenes Bild'],
    clock: [35, 'follow the hands', 'beobachte die Zeiger'],
    turtle: [4, 'Angle 270', 'Winkel 270'],
    greeter: [97, 'Make way for Ada!', 'Platz fuer Ada!'],
    solver: [3, 'Begin 3,2', 'Start 3,2'],
    planets: [5, 'orbits and depth', 'Umlaufbahnen und Tiefe'],
    piano: [100, 'Pitch 100', 'Tonhoehe 100'],
    keyboard: [1, 'Errors: 1', 'Fehler 1'],
    biorhythms: [2, 'Days between dates: 2', 'Tage dazwischen 2'],
    island: [80, 'a quiet afternoon', 'ein ruhiger Nachmittag'],
    message: [97, 'a collection of files', 'eine Sammlung von Dateien'],
    rivergame: [7, 'All safe across!', 'Alle sicher drueben!'],
    bugzap: [156, 'Beacon guard signed off.', 'Wache beendet.'],
    dodgems: [1, 'Courier parked.', 'Geparkt.'],
    marslander: [7, 'Descent log closed.', 'Flugbuch geschlossen.'],
    gomoku: [6, 'Fivefold board closed.', 'Spielfeld geschlossen.'],
    bye: [81, 'Press any key to finish', 'Eine Taste zum Beenden'],
    intro: [3, 'new BASIC programs', 'BASIC-Programme']
};

// The order on the two pages in INTRO differs from the lesson picker.
export const menuIds = ['clock', 'sketch', 'piano', 'marslander', 'keyboard', 'dodgems', 'biorhythms', 'gomoku',
    'message', 'patterns', 'bugzap', 'island', 'planets', 'greeter', 'rivergame', 'turtle', 'solver', 'bye'];
