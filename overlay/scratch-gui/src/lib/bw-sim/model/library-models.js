// SPDX-License-Identifier: BSD-3-Clause

/** Optional manual commands for a model's ports; these limit requested targets, never physical poses. */
const RESONANCE_MANUAL_JOG = Object.freeze({
    A: Object.freeze({minDeg: -2, maxDeg: 2, stepDeg: 0.5, speedDps: 5})
});

/**
 * Reference models shipped in static/sim-lab/models/ (file name → titles). A model
 * may name an example program in static/sim-lab/programs/ (DEVICE SPIKE text; for the
 * RCX, NQC source `.nqc`; DEVICE EV3 text; legonxt blocks `.blocks.json`) and
 * the mat it is meant for: the pane offers to load it into the Code tab.
 */
export const MODELS = Object.freeze([
    {file: 'driving-base.ldr', title: {en: 'SPIKE driving base — differential steering', de: 'SPIKE-Fahrbasis — Differenziallenkung'},
        example: 'driving-base.bw'},
    {file: 'line-follower.ldr', title: {en: 'Line follower — light-sensor feedback', de: 'Linienfolger — Regelung mit Lichtsensoren'},
        example: 'line-follower.bw', mat: 'line-oval'},
    {file: 'wall-stopper.ldr', title: {en: 'Wall stopper — distance-controlled braking', de: 'Wandstopper — Bremsen nach Abstand'},
        example: 'wall-stopper.bw', mat: 'wall'},
    {file: 'colour-explorer.ldr', title: {en: 'Colour explorer — colour and heading feedback', de: 'Farbentdecker — Rückmeldung aus Farbe und Fahrtrichtung'},
        example: 'colour-explorer.bw', mat: 'colour-zones'},
    // The same robot a second time, with its Sumo program: `id` keys the entry (the pane lists by it).
    {id: 'sumo', file: 'colour-explorer.ldr', title: {en: 'Sumo ring — colour-guided pushing', de: 'Sumo-Ring — farbgeführtes Schieben'},
        example: 'sumo.bw', mat: 'sumo'},
    {file: 'forklift.ldr', title: {en: 'Forklift — rack-and-pinion lift', de: 'Gabelstapler — Zahnstangen-Hub'},
        example: 'forklift.bw', mat: 'warehouse'},
    {file: 'maze-runner.ldr', title: {en: 'Maze runner — distance and colour navigation', de: 'Labyrinth-Läufer — Navigation mit Abstand und Farbe'},
        example: 'maze.bw', mat: 'maze'},
    // Gear mechanics (docs/ROBOT-LAB-ARCHITECTURE.md §1.2): a shifting gearbox and a differential, on a stand.
    {file: 'gearbox.ldr', title: {en: 'Two-speed gearbox — sliding-clutch shift', de: 'Zweigang-Schaltgetriebe — Schalten mit Schiebekupplung'},
        example: 'gearbox.bw'},
    {file: 'differential.ldr', title: {en: 'Differential — holding one output doubles the other', de: 'Differenzialgetriebe — ein Abtrieb fest, der andere doppelt so schnell'},
        example: 'differential.bw'},
    // The differential on wheels (docs/ROBOT-LAB-ARCHITECTURE.md T6): motor A drives the rear axle through it,
    // motor B steers the front wheels (an Ackermann tie rod). The `intro` is the pane's one-paragraph story.
    {file: 'differential-car.ldr', title: {en: 'Differential car — differential drive and rack steering', de: 'Differenzial-Auto — Differenzialantrieb und Zahnstangenlenkung'},
        example: 'differential-car.bw', mat: 'plain',
        intro: {
            en: 'A car that steers like a real one. Motor A turns the back wheels through a differential, ' +
                'so in a curve the outer wheel can roll faster than the inner one. Motor B steers with a rack and ' +
                'pinion: its gear slides a toothed bar, and rods from the bar\'s ends turn the front wheels, the ' +
                'inner one a little more. Run it: the car drives ahead, goes once round a circle and backs up to ' +
                'where it started.',
            de: 'Ein Auto, das lenkt wie ein echtes. Motor A dreht die Hinterräder über ein Differenzial, ' +
                'so kann in der Kurve das äußere Rad schneller rollen als das innere. Motor B lenkt mit einer ' +
                'Zahnstange: Sein Zahnrad schiebt die Stange, und Spurstangen an ihren Enden drehen die ' +
                'Vorderräder, das innere etwas stärker. Starte es: Das Auto fährt geradeaus, einmal im Kreis ' +
                'und rückwärts zurück zum Start.'
        }},
    // Flexible parts (docs/ROBOT-LAB-UX.md §11): a chain from the motor's 8T to a 24T.
    {file: 'chain-drive.ldr', title: {en: 'Chain drive — 8T to 24T in the same direction', de: 'Kettenantrieb — 8er auf 24er, gleiche Drehrichtung'},
        example: 'chain-drive.bw'},
    // Pneumatics v1 (docs/ROBOT-LAB-UX.md §16): motor A turns a valve's lever; hoses feed a cylinder.
    {file: 'pneumatic-press.ldr', title: {en: 'Pneumatic cylinder — valve-reversed air drive', de: 'Pneumatikzylinder — Druckluft, vom Ventil umgeschaltet'},
        example: 'pneumatic-press.bw'},
    // Pen and paper (architecture M15): the driving base, its castor ball a pen.
    {file: 'drawing-robot.ldr', title: {en: 'Drawing robot — trailing pen traces the motion', de: 'Malroboter — nachlaufender Stift zeichnet die Bewegung'},
        example: 'drawing-robot.bw', mat: 'plain'},
    {file: 'mean-machine.ldr', title: {en: 'Mean Machine — mechanical average', de: 'Mean Machine — mechanischer Mittelwert'}, example: 'mean-machine.bw', mat: 'plain'},
    {file: 'stepworks.ldr', title: {en: 'Stepworks — walking-beam conveyor', de: 'Stepworks — Hubbalkenförderer'}, example: 'stepworks.bw', mat: 'plain'},
    {file: 'stride-lab.ldr', title: {en: 'Stride Lab — nearly straight working stroke', de: 'Stride Lab — fast gerader Arbeitshub'}, example: 'stride-lab.bw', mat: 'plain'},
    {file: 'twinpoint.ldr', title: {en: 'Twinpoint — parallel five-bar positioner', de: 'Twinpoint — paralleler Fünfgelenkarm'}, example: 'twinpoint.bw', mat: 'plain'},
    {file: 'butterfly.ldr', title: {en: 'Butterfly — flapping-wing automaton', de: 'Butterfly — Flügelschlagautomat'}, example: 'butterfly.bw', mat: 'plain'},
    {file: 'tempo-loop.ldr', title: {en: 'Tempo Loop — variable-speed double crank', de: 'Tempo Loop — ungleichförmige Doppelkurbel'}, example: 'tempo-loop.bw', mat: 'plain'},
    {file: 'tilt-lab.ldr', title: {en: 'Tilt Lab — two-axis marble maze', de: 'Tilt Lab — zweiachsiges Kugellabyrinth'}, example: 'tilt-lab.bw', mat: 'plain'},
    {"file": "rod-ratio.ldr", "title": {"en": "Rod Ratio — comparing connecting rods", "de": "Rod Ratio — Pleuellängen im Vergleich"}, "example": "rod-ratio.bw", "mat": "plain", "manualJog": {"A": {"minDeg": 0, "maxDeg": 8640, "stepDeg": 180, "speedDps": 720}}},
    {"file": "vernier-drive.ldr", "title": {"en": "Vernier Drive — differential reduction", "de": "Vernier Drive — Differenzial-Untersetzung"}, "example": "vernier-drive.bw", "mat": "plain", "manualJog": {"A": {"minDeg": 0, "maxDeg": 9000, "stepDeg": 225, "speedDps": 240}}},
    {"file": "line-turner.ldr", "title": {"en": "Line Turner — Scott–Russell linkage", "de": "Line Turner — Scott-Russell-Geradführung"}, "example": "line-turner.bw", "mat": "plain", "manualJog": {"A": {"minDeg": 0, "maxDeg": 183, "stepDeg": 15, "speedDps": 60}}},
    {"file": "dune-strider.ldr", "title": {"en": "Dune Strider — paired Jansen legs", "de": "Dune Strider — gekoppelte Jansen-Beine"}, "example": "dune-strider.bw", "mat": "plain", "manualJog": {"A": {"minDeg": 0, "maxDeg": 720, "stepDeg": 30, "speedDps": 90}}},
    {"file": "atlas-six.ldr", "title": {"en": "Atlas Six — six-axis Stewart platform", "de": "Atlas Six — Stewart-Plattform mit sechs Achsen"}, "example": "atlas-six.bw", "mat": "plain", "manualJog": {"A": {"minDeg": -90, "maxDeg": 90, "stepDeg": 15, "speedDps": 30}, "B": {"minDeg": -90, "maxDeg": 90, "stepDeg": 15, "speedDps": 30}, "C": {"minDeg": -90, "maxDeg": 90, "stepDeg": 15, "speedDps": 30}, "D": {"minDeg": -90, "maxDeg": 90, "stepDeg": 15, "speedDps": 30}, "E": {"minDeg": -90, "maxDeg": 90, "stepDeg": 15, "speedDps": 30}, "F": {"minDeg": -90, "maxDeg": 90, "stepDeg": 15, "speedDps": 30}}},
    {"file": "oblique.ldr", "title": {"en": "Oblique — adjustable-angle trammel", "de": "Oblique — Ellipsenzirkel mit verstellbarem Winkel"}, "example": "oblique.bw", "mat": "plain", "manualJog": {"A": {"minDeg": 0, "maxDeg": 360, "stepDeg": 15, "speedDps": 24}, "B": {"minDeg": -90, "maxDeg": 0, "stepDeg": 9, "speedDps": 24}}},
    {"file": "cable-compass.ldr", "title": {"en": "Cable Compass — two-winch positioner", "de": "Cable Compass — Zweiwinden-Positionierer"}, "example": "cable-compass.bw", "mat": "plain", "manualJog": {"A": {"minDeg": -4600, "maxDeg": 6400, "stepDeg": 90, "speedDps": 180}, "B": {"minDeg": -4600, "maxDeg": 6400, "stepDeg": 90, "speedDps": 180}}},
    {"file": "cable-compass-control.ldr", "title": {"en": "Cable Compass Control — disconnected left winch", "de": "Cable-Compass-Kontrolle — getrennte linke Winde"}, "example": "cable-compass.bw", "mat": "plain", "manualJog": {"A": {"minDeg": -4600, "maxDeg": 6400, "stepDeg": 90, "speedDps": 180}, "B": {"minDeg": -4600, "maxDeg": 6400, "stepDeg": 90, "speedDps": 180}}},
    {file: 'rise-ratio.ldr', title: {en: 'Rise Ratio — rack-driven scissor lift', de: 'Rise Ratio — Scherenhubtisch mit Zahnstange'}, example: 'rise-ratio.bw', mat: 'plain', manualJog: {A: {minDeg: -153, maxDeg: 0, stepDeg: 15, speedDps: 40}}},
    {file: 'rise-ratio-control.ldr', title: {en: 'Rise Ratio Control — disconnected rack drive', de: 'Rise-Ratio-Kontrolle — getrennter Zahnstangenantrieb'}, example: 'rise-ratio.bw', mat: 'plain', manualJog: {A: {minDeg: -153, maxDeg: 0, stepDeg: 15, speedDps: 40}}},
    {file: 'cascade.ldr', title: {en: 'Cascade — a free double pendulum', de: 'Cascade — ein freies Doppelpendel'}, example: 'cascade.bw', mat: 'plain', manualJog: {A: {minDeg: 0, maxDeg: 90, stepDeg: 15, speedDps: 180}}},
    {file: 'cascade-control.ldr', title: {en: 'Cascade Control — a real elbow brace', de: 'Cascade-Kontrolle — ein mechanisch versteiftes Gelenk'}, example: 'cascade.bw', mat: 'plain', manualJog: {A: {minDeg: 0, maxDeg: 90, stepDeg: 15, speedDps: 180}}},
    {file: 'wavemaker.ldr', title: {en: 'WaveMaker — Cardan ripple and differential', de: 'WaveMaker — Kardanschwankung und Differenzial'}, example: 'wavemaker.bw', mat: 'plain', manualJog: {A: {minDeg: 0, maxDeg: 1440, stepDeg: 90, speedDps: 30}}},
    {file: 'wavemaker-control.ldr', title: {en: 'WaveMaker Control — correctly phased Cardan joints', de: 'WaveMaker-Kontrolle — richtig ausgerichtete Kardangelenke'}, example: 'wavemaker.bw', mat: 'plain', manualJog: {A: {minDeg: 0, maxDeg: 1440, stepDeg: 90, speedDps: 30}}},
    {file: 'sine-shuttle.ldr', title: {en: 'SineShuttle — captured-block Scotch yoke', de: 'SineShuttle — Kurbelschleife mit gefangenem Gleitstein'}, example: 'sine-shuttle.bw', mat: 'plain',
        manualJog: {A: {minDeg: 0, maxDeg: 1080, stepDeg: 15, speedDps: 30}}},
    {file: 'quartermaster.ldr', title: {en: 'Quartermaster — latched contact indexer', de: 'Quartermaster — Kontakt-Schrittgetriebe mit Sperre'}, example: 'quartermaster.bw', mat: 'plain',
        manualJog: {A: {minDeg: 0, maxDeg: 160, stepDeg: 5, speedDps: 30}, B: {minDeg: -45, maxDeg: 0, stepDeg: 5, speedDps: 30}}},
    {file: 'toggle-lever.ldr', title: {en: 'Toggle Lever — a link folding toward dead centre', de: 'Kniehebel — ein Lenker klappt zum Totpunkt'}, example: 'toggle-lever.bw', mat: 'plain',
        manualJog: {A: {minDeg: -85, maxDeg: 85, stepDeg: 5, speedDps: 30}}},
    {file: 'thirdline.ldr', title: {en: 'Thirdline — angle trisector', de: 'Thirdline — Winkeldreiteiler'}, example: 'thirdline.bw', mat: 'plain',
        manualJog: {A: {minDeg: -5, maxDeg: 40, stepDeg: 5, speedDps: 8}}},
    {
        "file": "tipline.ldr",
        "title": {
            "en": "Tipline — sliding versus tipping",
            "de": "Tipline — Rutschen oder Kippen"
        },
        "example": "tipline.bw",
        "mat": "plain",
        "intro": {
            "en": "One motor tilts two equally heavy free towers with low or high internal ballast. In the native recordings, high ballast tips near 15° and low ballast slides near 22°. Swap the ballast heights between lanes; a tall passive wall arrests the later motion.",
            "de": "Ein Motor neigt zwei gleich schwere freie Türme mit tiefem oder hohem innerem Ballast. In den nativen Aufzeichnungen kippt die hohe Anordnung bei etwa 15°; die tiefe rutscht bei etwa 22°. Vertausche die Ballasthöhen zwischen den Spuren; eine hohe passive Wand fängt die spätere Bewegung ab."
        },
        "manualJog": {
            "A": {
                "minDeg": 0,
                "maxDeg": 23.5,
                "stepDeg": 1,
                "speedDps": 1
            }
        }
    },
    {
        "file": "twistspan.ldr",
        "title": {
            "en": "TwistSpan — two-cord torsion pendulum",
            "de": "TwistSpan — Zweifaden-Torsionspendel"
        },
        "example": "twistspan.bw",
        "mat": "plain",
        "intro": {
            "en": "One motor turns an upper bar; two fixed 104 mm cords suspend a separate passive payload. Compare 64 mm and 32 mm tie spacing with the same rigid parts: the recorded period changes from about 0.77 s to 1.52 s.",
            "de": "Ein Motor dreht den oberen Balken; zwei feste 104-mm-Schnüre tragen eine eigene passive Last. Vergleiche 64 mm und 32 mm Befestigungsabstand bei denselben starren Teilen: Die aufgezeichnete Periode ändert sich von etwa 0,77 s auf 1,52 s."
        },
        "manualJog": {
            "A": {
                "minDeg": 0,
                "maxDeg": 20,
                "stepDeg": 5,
                "speedDps": 10
            }
        }
    },
    {
        "file": "swayshift.ldr",
        "title": {
            "en": "SwayShift — timing an anti-sway transfer",
            "de": "SwayShift — Nachschwingen durch gezieltes Timing mindern"
        },
        "example": "swayshift.bw",
        "mat": "plain",
        "intro": {
            "en": "One motor drives a rack trolley through a 3:1 speed increase. A freely hinged rigid pendulum has a 216 mm hole span. Compare the same nominal 22 mm + 22 mm transfer with half-period or full-period timing between move starts, then observe the passive load after arrival.",
            "de": "Ein Motor bewegt einen Zahnstangenschlitten mit dreifacher Ausgangsdrehzahl. Das frei gelagerte starre Pendel hat 216 mm Abstand zwischen den äußeren Löchern. Vergleiche dieselbe Sollfahrt von 22 mm + 22 mm mit einer halben oder einer ganzen Periode zwischen den Bewegungsstarts und beobachte das Nachschwingen."
        },
        "manualJog": {
            "A": {
                "minDeg": -70,
                "maxDeg": 0,
                "stepDeg": 5,
                "speedDps": 20
            }
        }
    },
    {file: 'samebeat.ldr', title: {en: 'Samebeat — reversible pendulum', de: 'Samebeat — Reversionspendel'}, example: 'samebeat.bw', mat: 'plain',
        manualJog: {A: {minDeg: -8, maxDeg: 8, stepDeg: 4, speedDps: 60}}},
    {file: 'carry-ratio.ldr', title: {en: 'Carry Ratio — a free ball carried by a driven tray', de: 'Carry Ratio — eine freie Kugel auf einem angetriebenen Tisch'}, example: 'carry-ratio.bw', mat: 'plain',
        manualJog: {A: {minDeg: -180, maxDeg: 2880, stepDeg: 90, speedDps: 120}}},
    {file: 'air-budget.ldr', title: {en: 'Air Budget — one pump, finite stored air', de: 'Air Budget — eine Pumpe, begrenzter Luftvorrat'}, example: 'air-budget.bw', mat: 'plain',
        manualJog: {A: {minDeg: 0, maxDeg: 3240, stepDeg: 180, speedDps: 270}}},
    {file: 'cross-ratio.ldr', title: {en: 'Cross Ratio — crossed four-bar', de: 'Cross Ratio — gekreuztes Viergelenk'}, example: 'cross-ratio.bw', mat: 'plain',
        manualJog: {A: {minDeg: -30, maxDeg: 90, stepDeg: 15, speedDps: 12}}},
    {file: 'foldback.ldr', title: {en: 'Foldback — crossed four-bar', de: 'Foldback — gekreuztes Viergelenk'}, example: 'foldback.bw', mat: 'plain',
        manualJog: {A: {minDeg: -20, maxDeg: 70, stepDeg: 5, speedDps: 15}}},
    {file: 'ghost-pivot.ldr', title: {en: 'Ghost Pivot — remote centre of motion', de: 'Ghost Pivot — fernliegender Drehpunkt'}, example: 'ghost-pivot.bw', mat: 'plain',
        manualJog: {A: {minDeg: -35, maxDeg: 35, stepDeg: 5, speedDps: 10}}},
    {file: 'travel-dial.ldr', title: {en: 'Travel Dial — passive measuring wheel', de: 'Travel Dial — passives Messrad'}, example: 'travel-dial.bw', mat: 'plain',
        manualJog: {A: {minDeg: -60, maxDeg: 60, stepDeg: 15, speedDps: 15}}},
    {file: 'pivot-exchange.ldr', title: {en: 'Pivot Exchange — nearly equal periods from different pivots', de: 'Pivot Exchange — nahezu gleiche Perioden an verschiedenen Aufhängungen'}, example: 'pivot-exchange.bw', mat: 'plain'},
    {file: 'phasor-twin.ldr', title: {en: 'Phasor Twin — the Stirling phase loop', de: 'Phasor Twin — die Stirling-Phasenschleife'}, example: 'phasor-twin.bw', mat: 'plain',
        manualJog: {A: {minDeg: 0, maxDeg: 720, stepDeg: 45, speedDps: 45}}},
    {file: 'final-squeeze.ldr', title: {en: 'Final Squeeze — a knee press', de: 'Final Squeeze — eine Kniehebelpresse'}, example: 'final-squeeze.bw', mat: 'plain',
        manualJog: {A: {minDeg: 0, maxDeg: 25, stepDeg: 5, speedDps: 8}}},
    {file: 'high-select.ldr', title: {en: 'High Select — mechanical maximum', de: 'High Select — mechanisches Maximum'}, example: 'high-select.bw', mat: 'plain',
        manualJog: {A: {minDeg: 0, maxDeg: 152, stepDeg: 19, speedDps: 38}, B: {minDeg: 0, maxDeg: 152, stepDeg: 19, speedDps: 38}}},
    {file: 'poise.ldr', title: {en: 'Poise — Roberval balance', de: 'Poise — Roberval-Waage'}, example: 'poise.bw', mat: 'plain',
        manualJog: {A: {minDeg: 0, maxDeg: 180, stepDeg: 45, speedDps: 15}, B: {minDeg: 0, maxDeg: 180, stepDeg: 45, speedDps: 15}}},
    {file: 'bend-ripple.ldr', title: {en: 'Bend Ripple — variable-bend Cardan joint', de: 'Bend Ripple — Kardangelenk mit verstellbarem Knickwinkel'}, example: 'bend-ripple.bw', mat: 'plain',
        manualJog: {A: {minDeg: 0, maxDeg: 765, stepDeg: 45, speedDps: 24}, B: {minDeg: 0, maxDeg: 20, stepDeg: 5, speedDps: 4}}},
    {file: 'offset-relay.ldr', title: {en: 'Offset Relay — variable-offset coupling', de: 'Offset Relay — Kupplung mit variablem Versatz'}, example: 'offset-relay.bw', mat: 'plain',
        manualJog: {A: {minDeg: -3, maxDeg: 2883, stepDeg: 90, speedDps: 90}, B: {minDeg: -160, maxDeg: 84, stepDeg: 19.1, speedDps: 15}}},
    {file: 'rack-decoder.ldr', title: {en: 'Rack Decoder — mechanical selection', de: 'Rack Decoder — mechanische Auswahl'}, example: 'rack-decoder.bw', mat: 'plain',
        manualJog: {A: {minDeg: -122, maxDeg: 122, stepDeg: 19.1, speedDps: 14.3}, B: {minDeg: -122, maxDeg: 122, stepDeg: 19.1, speedDps: 14.3}}},
    {file: 'remote-pivot.ldr', title: {en: 'Remote Pivot — empty-centre rotation', de: 'Remote Pivot — Drehung um ein freies Zentrum'}, example: 'remote-pivot.bw', mat: 'plain',
        manualJog: {A: {minDeg: -31, maxDeg: 31, stepDeg: 5, speedDps: 8}}},
    {file: 'schmidt-shift.ldr', title: {en: 'Schmidt Shift — offset coupling', de: 'Schmidt Shift — Kupplung für versetzte Wellen'}, example: 'schmidt-shift.bw', mat: 'plain',
        manualJog: {A: {minDeg: -360, maxDeg: 720, stepDeg: 45, speedDps: 30}}},
    {file: 'equal-share.ldr', title: {en: 'Equal Share — whippletree force equalizer', de: 'Equal Share — Kraftausgleich mit Ausgleichsbalken'}, example: 'equal-share.bw', mat: 'plain',
        manualJog: {A: {minDeg: 0, maxDeg: 35, stepDeg: 5, speedDps: 8}}},
    {file: 'stroke-shift.ldr', title: {en: 'Stroke Shift — adjustable crank throw', de: 'Stroke Shift — verstellbarer Kurbelradius'}, example: 'stroke-shift.bw', mat: 'plain',
        manualJog: {A: {minDeg: 0, maxDeg: 1080, stepDeg: 90, speedDps: 180}, B: {minDeg: 0, maxDeg: 3582.446015, stepDeg: 1791.223007, speedDps: 360}}},
    {file: 'triad-table.ldr', title: {en: 'Triad Table — three lengths, one pose', de: 'Triad Table — drei Längen, eine Pose'}, example: 'triad-table.bw', mat: 'plain',
        manualJog: {A: {minDeg: -1500, maxDeg: 1500, stepDeg: 150, speedDps: 180}, B: {minDeg: -1500, maxDeg: 1500, stepDeg: 150, speedDps: 180}, C: {minDeg: -1500, maxDeg: 1500, stepDeg: 150, speedDps: 180}}},
    {file: 'toggle-press.ldr', title: {en: 'Toggle Press — near-dead-centre ram', de: 'Kniehebelpresse — Schlitten nahe dem Totpunkt'}, example: 'toggle-press.bw', mat: 'plain',
        manualJog: {A: {minDeg: -82, maxDeg: 0, stepDeg: 2, speedDps: 8}}},
    {file: 'footfall.ldr', title: {en: 'Footfall — twelve-link leg-path tracer', de: 'Schrittspur — zwölfgliedrige Beinmechanik'}, example: 'footfall.bw', mat: 'plain',
        manualJog: {A: {minDeg: -5, maxDeg: 365, stepDeg: 5, speedDps: 12}}},
    {file: 'phasekeeper.ldr', title: {en: 'Phasekeeper — equal-angle double-Cardan transmission', de: 'Phasenhalter — gleichwinklige Doppel-Kardankupplung'}, example: 'phasekeeper.bw', mat: 'plain',
        manualJog: {A: {minDeg: -5, maxDeg: 365, stepDeg: 5, speedDps: 18}}},
    {file: 'vectorsum.ldr', title: {en: 'VectorSum — two-input differential mixer', de: 'Vektorsumme — Differentialmischer mit zwei Eingängen'}, example: 'vectorsum.bw', mat: 'plain',
        manualJog: {A: {minDeg: -190, maxDeg: 190, stepDeg: 10, speedDps: 24}, B: {minDeg: -190, maxDeg: 190, stepDeg: 10, speedDps: 24}}},
    {file: 'pointweaver.ldr', title: {en: 'PointWeaver — two-motor five-bar path tracer', de: 'Punktweber — Fünfgelenk-Bahnzeichner mit zwei Motoren'}, example: 'pointweaver.bw', mat: 'plain',
        manualJog: {A: {minDeg: -34, maxDeg: 2, stepDeg: 1, speedDps: 8}, B: {minDeg: -11, maxDeg: 26, stepDeg: 1, speedDps: 8}}},
    {file: 'kestrel-flapper.ldr', title: {en: 'Kestrel — flapping linkage', de: 'Kestrel — Schlagflügel-Gestänge'}, example: 'kestrel-flapper.bw', mat: 'plain',
        manualJog: {A: {minDeg: 0, maxDeg: 720, stepDeg: 30, speedDps: 45}}},
    {file: 'meridian-linkage.ldr', title: {en: 'Meridian — straight-line linkage', de: 'Meridian — Geradführungs-Gestänge'}, example: 'meridian-linkage.bw', mat: 'plain',
        manualJog: {A: {minDeg: -60, maxDeg: 60, stepDeg: 10, speedDps: 15}}},
    {file: 'lumen-iris.ldr', title: {en: 'Lumen — six-leaf iris', de: 'Lumen — sechsblättrige Iris'}, example: 'lumen-iris.bw', mat: 'plain',
        manualJog: {A: {minDeg: -55.2168, maxDeg: 0, stepDeg: 13.8042, speedDps: 15}}},
    {file: 'tangent-table.ldr', title: {en: 'Tangent Table — mechanical angle mapping', de: 'Tangent Table — mechanische Winkelabbildung'}, example: 'tangent-table.bw', mat: 'plain',
        manualJog: {A: {minDeg: -16, maxDeg: 16, stepDeg: 1, speedDps: 8}, B: {minDeg: -2627, maxDeg: 2627, stepDeg: 597, speedDps: 300}}},
    {file: 'paired-door-sync.ldr', title: {en: 'Paired Door Sync — one pinion, two opposed racks', de: 'Doppeltür-Synchron — ein Ritzel, zwei gegenläufige Zahnstangen'}, example: 'paired-door-sync.bw', mat: 'plain',
        manualJog: {A: {minDeg: -150, maxDeg: 150, stepDeg: 15, speedDps: 15}}},
    {file: 'rimrun.ldr', title: {en: 'RimRun — equal weight, different roll', de: 'RimRun — gleiche Masse, anderes Rollverhalten'}, example: 'rimrun.bw', mat: 'plain',
        manualJog: {A: {minDeg: 0, maxDeg: 100, stepDeg: 10, speedDps: 60}}},
    {file: 'watt-line.ldr', title: {en: "Watt’s Line — approximate straight-line linkage", de: 'Watt’s Line — angenäherte Geradführung'}, example: 'watt-line.bw', mat: 'plain',
        manualJog: {A: {minDeg: -20, maxDeg: 20, stepDeg: 2, speedDps: 6}}},
    {file: 'twin-tempo.ldr', title: {en: 'TwinTempo — three-to-one hoist', de: 'TwinTempo — Seilzüge im Verhältnis drei zu eins'}, example: 'twin-tempo.bw', mat: 'plain',
        manualJog: {A: {minDeg: 0, maxDeg: 720, stepDeg: 45, speedDps: 60}}},
    {file: 'root-bridge.ldr', title: {en: 'Root Bridge — passive geometric mean', de: 'Root Bridge — passives geometrisches Mittel'}, example: 'root-bridge.bw', mat: 'plain',
        manualJog: {A: {minDeg: -17.4, maxDeg: 22.8, stepDeg: 2, speedDps: 8}, B: {minDeg: -22.8, maxDeg: 17.4, stepDeg: 2, speedDps: 8}}},
    {file: 'balance-engine.ldr', title: {en: 'Balance Engine — reciprocating-mass balance', de: 'Balance Engine — Ausgleich hin- und hergehender Massen'}, example: 'balance-engine.bw', mat: 'plain'},
    {file: 'cusp-lab.ldr', title: {en: 'Cusp Lab — rolling-gear curve machine', de: 'Cusp Lab — Kurvenmaschine mit rollendem Zahnrad'}, example: 'cusp-lab.bw', mat: 'plain',
        manualJog: {A: {minDeg: -360, maxDeg: 0, stepDeg: 10, speedDps: 10}}},
    {file: 'gimbal-lab.ldr', title: {en: 'Gimbal Lab — three-axis gimbal lock', de: 'Gimbal Lab — dreiachsige Gimbal-Sperre'},
        example: 'gimbal-lab.bw', mat: 'plain', manualJog: {A: {minDeg: -30, maxDeg: 30, stepDeg: 5, speedDps: 10}, B: {minDeg: -5, maxDeg: 95, stepDeg: 5, speedDps: 10}, C: {minDeg: -30, maxDeg: 30, stepDeg: 5, speedDps: 10}}, intro: {
            en: 'Three nested frames put yaw, pitch and roll on separate motors. At 90° middle pitch the outer and inner axes align, so opposite A/C moves cancel at the green marker even though every bearing still turns.',
            de: 'Drei verschachtelte Rahmen verteilen Gieren, Nicken und Rollen auf getrennte Motoren. Bei 90° mittlerer Neigung liegen die äußere und innere Achse auf einer Linie; entgegengesetzte A/C-Bewegungen heben sich am grünen Marker auf, obwohl sich jedes Lager weiter dreht.'
        }},
    // Selecting any preset reloads the same saved assembly before loading its finite experiment.
    {file: 'resonance-lab.ldr', title: {en: 'Resonance Lab — near-resonant burst', de: 'Resonance Lab — resonanznahe Anregung'},
        example: 'resonance-lab.bw', mat: 'plain', manualJog: RESONANCE_MANUAL_JOG, intro: {
            en: 'One motor rocks the blue input through ±2°. Two bands excite the passive orange arm. Compare the three fresh experiments, then watch the output ring down while the input holds.',
            de: 'Ein Motor bewegt den blauen Eingang um ±2°. Zwei Bänder regen den passiven orangefarbenen Arm an. Vergleiche die drei frisch geladenen Versuche und beobachte anschließend das Ausschwingen bei gehaltenem Eingang.'
        }},
    {id: 'resonance-lab-slow', file: 'resonance-lab.ldr', title: {en: 'Resonance Lab — slow comparison', de: 'Resonance Lab — langsamer Vergleich'},
        example: 'resonance-lab-slow.bw', mat: 'plain', manualJog: RESONANCE_MANUAL_JOG},
    {id: 'resonance-lab-fast', file: 'resonance-lab.ldr', title: {en: 'Resonance Lab — fast comparison', de: 'Resonance Lab — schneller Vergleich'},
        example: 'resonance-lab-fast.bw', mat: 'plain', manualJog: RESONANCE_MANUAL_JOG},
    {file: 'echo-bridge.ldr', title: {"en": "Echo Bridge — motion passed between pendulums", "de": "Echo Bridge — Bewegung wandert zwischen Pendeln"}, example: 'echo-bridge.bw', mat: 'plain'},
    {file: 'linger.ldr', title: {"en": "Linger — six-bar dwell machine", "de": "Linger — sechsgliedriges Rastgetriebe"}, example: 'linger.bw', mat: 'plain'},
    {file: 'crossline.ldr', title: {"en": "Crossline — geared straight-line pair", "de": "Crossline — Geradführung durch Gegenrotation"}, example: 'crossline.bw', mat: 'plain'},
    {file: 'counterturn.ldr', title: {en: 'Counterturn — a free carrier and flywheel', de: 'Counterturn — freier Träger und Schwungrad'}, example: 'counterturn.bw', mat: 'plain'},
    {file: "afterturn.ldr", title: {en: "Afterturn — a closed shape cycle", de: "Afterturn — ein geschlossener Formzyklus"}, example: "afterturn.bw", mat: "plain",
        manualJog: {A: {minDeg: 0, maxDeg: 900, stepDeg: 90, speedDps: 90}, B: {minDeg: 0, maxDeg: 70, stepDeg: 10, speedDps: 10}}},
    {file: 'helixgate.ldr', title: {en: 'HelixGate — a 24:1 worm gearbox', de: 'HelixGate — ein Schneckengetriebe mit 24:1'}, example: 'helixgate.bw', mat: 'plain',
        manualJog: {A: {minDeg: 0, maxDeg: 720, stepDeg: 45, speedDps: 60}}},
    {file: 'looprelay.ldr', title: {"en": "LoopRelay — chain drive, gear reversal", "de": "LoopRelay — Kettenantrieb mit Zahnradumkehr"}, example: 'looprelay.bw', mat: 'plain',
        manualJog: {"A": {"minDeg": 0, "maxDeg": 180, "stepDeg": 5, "speedDps": 12}}},
    {file: 'paritydial.ldr', title: {"en": "ParityDial — two outputs, one idler", "de": "ParityDial — zwei Abtriebe, ein Zwischenrad"}, example: 'paritydial.bw', mat: 'plain',
        manualJog: {"A": {"minDeg": -90, "maxDeg": 90, "stepDeg": 5, "speedDps": 15}}},
    {file: 'counterslide.ldr', title: {"en": "CounterSlide — twin-rack self-centering jaws", "de": "CounterSlide — selbstzentrierende Doppelzahnstangen"}, example: 'counterslide.bw', mat: 'plain',
        manualJog: {"A": {"minDeg": -100, "maxDeg": 0, "stepDeg": 5, "speedDps": 15}}},
    {file: 'evenhand.ldr', title: {en: 'Evenhand — counterbalanced two-joint arm', de: 'Evenhand — ausgewogener Zweigelenkarm'}, example: 'evenhand.bw', mat: 'plain',
        manualJog: {A: {minDeg: -20, maxDeg: 20, stepDeg: 5, speedDps: 20}, B: {minDeg: -30, maxDeg: 30, stepDeg: 5, speedDps: 25}}},
    {file: 'obliquity-orrery.ldr', title: {en: 'Obliquity Orrery — the tilt behind the seasons', de: 'Obliquity Orrery — die Neigung hinter den Jahreszeiten'}, example: 'obliquity-orrery.bw', mat: 'plain',
        manualJog: {A: {minDeg: -90, maxDeg: 0, stepDeg: 5, speedDps: 12}}},
    {file: 'cadence-geneva.ldr', title: {en: 'Cadence — Geneva indexing', de: 'Cadence — Malteserkreuz-Schaltung'}, example: 'cadence-geneva.bw', mat: 'plain',
        manualJog: {A: {minDeg: -45, maxDeg: 4365, stepDeg: 45, speedDps: 30}}},
    {file: 'helios-transmission.ldr', title: {en: 'Helios — epicyclic transmission', de: 'Helios — Planetengetriebe'}, example: 'helios-transmission.bw', mat: 'plain',
        manualJog: {A: {minDeg: 0, maxDeg: 360, stepDeg: 30, speedDps: 30}, B: {minDeg: -360, maxDeg: 0, stepDeg: 30, speedDps: 42}}},
    {file: 'orion-cardan.ldr', title: {en: 'Orion — double Cardan drive', de: 'Orion — Doppel-Kardanantrieb'}, example: 'orion-cardan.bw', mat: 'plain',
        manualJog: {A: {minDeg: 0, maxDeg: 360, stepDeg: 15, speedDps: 60}}},
    {file: 'apex.ldr', title: {en: 'Apex — Wankel rotary geometry', de: 'Apex — Wankel-Rotorgeometrie'}, example: 'apex.bw', mat: 'plain',
        manualJog: {A: {minDeg: 0, maxDeg: 1512, stepDeg: 126, speedDps: 36}}},
    {file: 'tempest-pendulum.ldr', title: {en: 'Tempest — serial double pendulum', de: 'Tempest — serielles Doppelpendel'}, example: 'tempest-pendulum.bw', mat: 'plain',
        manualJog: {A: {minDeg: -30, maxDeg: 0, stepDeg: 5, speedDps: 30}}},
    {file: 'product-plotter.ldr', title: {en: 'Product Plotter — a mechanical multiplier', de: 'Product Plotter — ein mechanischer Multiplizierer'},
        example: 'product-plotter.bw', mat: 'plain', manualJog: {A: {minDeg: -15, maxDeg: 15, stepDeg: 2, speedDps: 10}, B: {minDeg: -75, maxDeg: 75, stepDeg: 10, speedDps: 30}}, intro: {
            en: 'Motor A tilts a straight guide; motor B slides the green rail. Their intersection moves the passive orange carriage, so similar triangles make its displacement equal the product of both inputs divided by a fixed reference length.',
            de: 'Motor A neigt eine gerade Führung; Motor B verschiebt die grüne Schiene. Ihr Schnittpunkt bewegt den passiven orangefarbenen Schlitten. Ähnliche Dreiecke machen seinen Weg zum Produkt beider Eingaben, geteilt durch eine feste Bezugslänge.'
        }},
    {file: 'snapgate.ldr', title: {en: 'Snapgate — a spring memory switch', de: 'Snapgate — ein Feder-Speicherschalter'}, example: 'snapgate.bw', mat: 'plain'},
    {file: 'bit-keeper.ldr', title: {"en": "Bit Keeper — a mechanical memory", "de": "Bit Keeper — ein mechanisches Gedächtnis"}, example: 'bit-keeper.bw', mat: 'plain'},
    {file: 'offset-orbit.ldr', title: {"en": "Offset Orbit — one turn, two orbits", "de": "Offset Orbit — eine Umdrehung, zwei Bahnen"}, example: 'offset-orbit.bw', mat: 'plain'},
    {file: 'circle-splitter.ldr', title: {"en": "Circle Splitter — circles into straight strokes", "de": "Circle Splitter — Kreise werden gerade Hübe"}, example: 'circle-splitter.bw', mat: 'plain'},
    {file: 'integral.ldr', title: {en: 'Integral — a friction wheel computer', de: 'Integral — ein Reibrad-Rechner'}, example: 'integral.bw', mat: 'plain'},
    {file: 'ellipsa.ldr', title: {"en": "Ellipsa — one-motor ellipsograph", "de": "Ellipsa — Ellipsenmechanik mit einem Motor"}, example: 'ellipsa.bw', mat: 'plain'},
    {file: 'momentum-twins.ldr', title: {"en": "Momentum Twins — reaction wheels", "de": "Momentum Twins — Reaktionsräder"}, example: 'momentum-twins.bw', mat: 'plain'},
    {file: 'bloom-gate.ldr', title: {"en": "Bloom Gate — a mechanical iris", "de": "Bloom Gate — eine mechanische Iris"}, example: 'bloom-gate.bw', mat: 'plain'},
    {file: 'amplify.ldr', title: {"en": "Amplify — a path at twice the scale", "de": "Amplify — eine Bahn im doppelten Maßstab"}, example: 'amplify.bw', mat: 'plain'},
    {file: 'pantograph-doubler.ldr', title: {en: 'Pantograph Doubler — passive 2:1 scale', de: 'Pantograf-Verdoppler — passive 2:1-Übersetzung'}, example: 'pantograph-doubler.bw', mat: 'plain'},
    {file: 'scale-studio.ldr', title: {en: 'Scale Studio — 2:1 pantograph in quarter turns', de: 'Skalenstudio — 2:1-Pantograf in Vierteldrehungen'}, example: 'scale-studio.bw', mat: 'plain'},
    {file: 'ripple-relay.ldr', title: {en: 'Ripple Relay — phased Cardan joints cancel ripple', de: 'Ripple Relay — phasenrichtige Kardangelenke heben Ungleichförmigkeit auf'}, example: 'ripple-relay.bw', mat: 'plain'},
    {file: 'crossglide.ldr', title: {en: 'Crossglide — Oldham coupling for offset shafts', de: 'Crossglide — Oldham-Kupplung für versetzte Wellen'}, example: 'crossglide.bw', mat: 'plain'},
    {file: 'scale-echo.ldr', title: {en: 'Scale Echo — two-to-one pantograph', de: 'Scale Echo — Pantograf mit Faktor zwei'}, example: 'scale-echo.bw', mat: 'plain'},
    {file: 'turnwise.ldr', title: {en: 'Turnwise — unequal steering angles', de: 'Turnwise — unterschiedliche Lenkwinkel'}, example: 'turnwise.bw', mat: 'plain'},
    {file: 'ellipse-engine.ldr', title: {en: 'Ellipse Engine — orthogonal trammel', de: 'Ellipse Engine — rechtwinkliger Ellipsenzirkel'}, example: 'ellipse-engine.bw', mat: 'plain'},
    {file: 'quickstroke.ldr', title: {en: 'Quickstroke — quick-return linkage', de: 'Quickstroke — Schnellrücklauf'}, example: 'quickstroke.bw', mat: 'plain'},
    {file: 'sarrus-lift.ldr', title: {en: 'Sarrus Lift — spatial straight-line linkage', de: 'Sarrus Lift — räumliche Geradführung'}, example: 'sarrus-lift.bw', mat: 'plain'},
    {file: 'magnetic-chess.ldr', title: {en: 'Magnetic Chess — finite-force transport', de: 'Magnetic Chess — Transport mit Magnetkraft'}, example: 'magnetic-chess.bw', mat: 'plain'},
    {file: 'orbit-mixer.ldr', title: {en: 'Orbit Mixer — planetary heading control', de: 'Orbit Mixer — Planetengetriebe und Ausrichtung'}, example: 'orbit-mixer.bw', mat: 'plain'},
    {file: 'phase-bridge.ldr', title: {en: 'Phase Bridge — double-Cardan cancellation', de: 'Phase Bridge — Doppel-Kardan-Ausgleich'}, example: 'phase-bridge.bw', mat: 'plain'},
    {file: 'phase-bridge-misphased.ldr', title: {en: 'Phase Bridge — misphased comparison', de: 'Phase Bridge — falsch ausgerichteter Vergleich'}, example: 'phase-bridge.bw', mat: 'plain'},
    {file: 'axis-plotter.ldr', title: {en: 'Axis Plotter — Cartesian drawing', de: 'Axis Plotter — kartesisches Zeichnen'}, example: 'axis-plotter.bw', mat: 'plain'},
    {file: 'atlas-arm.ldr', title: {en: 'Atlas Arm — worm drives and gripper', de: 'Atlas Arm — Schneckengetriebe und Greifer'}, example: 'atlas-arm.bw', mat: 'plain'},
    {file: 'switchback-lift.ldr', title: {en: 'Switchback Lift — ball return machine', de: 'Switchback Lift — Kugel-Rücklaufmaschine'}, example: 'switchback-lift.bw', mat: 'plain'},
    {file: 'straight-eight.ldr', title: {en: 'Straight Eight — straight-line linkage', de: 'Straight Eight — Geradführung'}, example: 'straight-eight.bw', mat: 'plain'},
    {file: 'pendulum-array.ldr', title: {en: 'Motor-excited pendulum array — length sets the period', de: 'Motorangeregte Pendelreihe — Länge bestimmt die Periode'}, example: 'pendulum-array.bw', mat: 'plain'},
    {file: 'clutch-bench.ldr', title: {en: 'Clutch load bench — slipping clutch and hold', de: 'Rutschkupplungs-Prüfstand — schleifende Kupplung und Halten'}, example: 'clutch-bench.bw', mat: 'plain'},
    {file: 'pulse-percussion.ldr', title: {en: 'Pulse Percussion — cam-lifted gravity beaters', de: 'Puls-Schlagwerk — Nockenhub für Fallgewichte'}, example: 'pulse-percussion.bw', mat: 'plain'},
    {file: 'centrifugal-governor.ldr', title: {en: 'Centrifugal governor — lift grows with speed squared', de: 'Fliehkraftregler — Hub wächst mit dem Quadrat der Drehzahl'}, example: 'centrifugal-governor.bw', mat: 'plain'},
    {file: 'tidal-trio.ldr', title: {en: 'Tidal Trio: Wave — three phased four-bars', de: 'Gezeiten-Trio: Welle — drei phasenversetzte Viergelenke'},
        example: 'tidal-trio.bw', mat: 'plain'},
    {id: 'tidal-trio-together', file: 'tidal-trio.ldr', title: {en: 'Tidal Trio: Together — synchronized four-bars', de: 'Gezeiten-Trio: Gleichlauf — gleichphasige Viergelenke'},
        example: 'tidal-trio-together.bw', mat: 'plain'},
    {id: 'tidal-trio-alternating', file: 'tidal-trio.ldr', title: {en: 'Tidal Trio: Alternating — offset crank phases', de: 'Gezeiten-Trio: Abwechselnd — versetzte Kurbelphasen'},
        example: 'tidal-trio-alternating.bw', mat: 'plain'},
    {id: 'tidal-trio-reverse', file: 'tidal-trio.ldr', title: {en: 'Tidal Trio: Reverse wave — reversed phase order', de: 'Gezeiten-Trio: Gegenwelle — umgekehrte Phasenfolge'},
        example: 'tidal-trio-reverse.bw', mat: 'plain'},
    {file: 'orbital-loom.ldr', title: {en: 'Orbital Loom: Fivefold — rotating paper and pen', de: 'Orbit-Zeichner: Fünffach — drehendes Papier und Stift'},
        example: 'orbital-loom.bw', mat: 'plain'},
    {id: 'orbital-loom-sevenfold', file: 'orbital-loom.ldr', title: {en: 'Orbital Loom: Sevenfold — 7:1 pen-to-paper turns', de: 'Orbit-Zeichner: Siebenfach — 7:1 Stift zu Papier'},
        example: 'orbital-loom-sevenfold.bw', mat: 'plain'},
    {id: 'orbital-loom-elevenfold', file: 'orbital-loom.ldr', title: {en: 'Orbital Loom: Elevenfold — 11:1 pen-to-paper turns', de: 'Orbit-Zeichner: Elffach — 11:1 Stift zu Papier'},
        example: 'orbital-loom-elevenfold.bw', mat: 'plain'},
    {id: 'orbital-loom-eightfold', file: 'orbital-loom.ldr', title: {en: 'Orbital Loom: Eightfold — 8:1 pen-to-paper turns', de: 'Orbit-Zeichner: Achtfach — 8:1 Stift zu Papier'},
        example: 'orbital-loom-eightfold.bw', mat: 'plain'},
    {file: 'positioning-arm.ldr', title: {en: 'Two-joint positioning arm — serial 80/64 mm links', de: 'Zweigelenk-Positionierarm — serielle 80/64-mm-Glieder'},
        example: 'positioning-arm.bw', mat: 'plain'},
    {file: 'ratio-workbench.ldr', title: {en: 'Three-drive ratio workbench — 1:1, 1:15, 1:243', de: 'Getriebe-Vergleich — 1:1, 1:15, 1:243'},
        example: 'ratio-workbench.bw', mat: 'plain'},
    {file: 'rack-shuttle.ldr', title: {en: 'Rack shuttle table — 8T pinion, 50.27 mm per two turns', de: 'Zahnstangen-Schiebetisch — 8er-Ritzel, 50,27 mm je zwei Umdrehungen'},
        example: 'rack-shuttle.bw', mat: 'plain'},
    {file: 'crank-rocker.ldr', title: {en: 'Motorised crank-rocker — four-bar rocker', de: 'Motorisierte Kurbelschwinge — Viergelenk'},
        example: 'crank-rocker.bw', mat: 'plain'},
    {file: 'parallel-lift.ldr', title: {en: 'Parallel-motion lift — level tray on a curved path', de: 'Parallelogramm-Hebebühne — waagerechte Plattform auf gekrümmter Bahn'},
        example: 'parallel-lift.bw', mat: 'plain'},
    {file: 'screw-crane.ldr', title: {en: 'Screw crane with powered slew — screw lift and 8:28 slew', de: 'Spindelkran mit Schwenkantrieb — Spindelhub und 8:28-Schwenkung'},
        example: 'screw-crane.bw', mat: 'plain'},
    {file: 'sky-courier.ldr', title: {en: 'Sky Courier — two-winch suspended gondola', de: 'Sky Courier — schwebende Gondel an zwei Winden'},
        example: 'sky-courier.bw', mat: 'plain', intro: {
            en: 'Two 24:1 worm winches wind separate cords onto flanged drums. Shortening both cords lifts the gondola; shortening one more than the other moves it sideways. The gondola itself has no motor and may sway.',
            de: 'Zwei 24:1-Schneckenwinden wickeln getrennte Schnüre auf Bundtrommeln. Werden beide Schnüre kürzer, hebt sich die Gondel; ist eine kürzer als die andere, wandert sie zur Seite. Die Gondel selbst hat keinen Motor und kann schwingen.'
        }},
    {file: 'pivot-rover.ldr', title: {en: 'Pivot-steered rover — bogie steering and free half-shafts', de: 'Drehschemel-Rover — Drehschemellenkung und freie Halbwellen'},
        example: 'pivot-rover.bw', mat: 'plain'},
    {file: 'chain-transmission.ldr', title: {en: 'Long chain transmission — 16T to 24T, 42 links', de: 'Langes Kettengetriebe — 16er auf 24er, 42 Glieder'},
        example: 'chain-transmission.bw', mat: 'plain'},
    {file: 'flywheel-differential.ldr', title: {en: 'Flywheel differential — inertia split across two outputs', de: 'Schwungrad-Differenzial — Trägheit auf zwei Abtriebe verteilt'},
        example: 'flywheel-differential.bw', mat: 'plain'},
    {file: 'survey-rover.ldr', title: {en: 'Survey rover — gravity back-drives the sensor head', de: 'Erkundungsrover — Schwerkraft bewegt den Sensorkopf zurück'},
        example: 'survey-rover.bw', mat: 'plain'},
    {file: 'excavator.ldr', title: {en: 'Excavator — screw actuators and slewing frame', de: 'Bagger — Spindelantriebe und Drehgestell'},
        example: 'excavator.bw', mat: 'plain'},
    // A slewing crane (docs/ROBOT-LAB-ARCHITECTURE.md T1): the turntable on A, the boom luffed by a linear actuator on B.
    {file: 'crane.ldr', title: {en: 'Crane — linear-actuator boom and geared slew', de: 'Kran — Spindelausleger und Zahnkranz-Schwenkung'},
        example: 'crane.bw', mat: 'plain'},
    // The LEGO MINDSTORMS RCX (hubs/rcx/, docs/ROBOT-LAB-RCX.md): its examples are NQC (`.nqc`), compiled
    // by nqc-wasm and downloaded to the Lab's RCX, where the clean-room bytecode VM runs them.
    {file: 'rcx-bumper-car.ldr', title: {en: 'RCX bumper car — contact feedback stops or reverses', de: 'RCX-Rempelauto — Kontaktrückmeldung stoppt oder kehrt um'},
        example: 'rcx-bumper-car.nqc', mat: 'wall'},
    {id: 'rcx-line-follower', file: 'rcx-bumper-car.ldr', title: {en: 'RCX line follower — light-sensor edge tracking', de: 'RCX-Linienfolger — Kantenfolge mit Lichtsensor'},
        example: 'rcx-line-follower.nqc', mat: 'line-oval'},
    // MINDSTORMS EV3 and NXT (hubs/ev3/, hubs/nxt/, docs/ROBOT-LAB-EV3-NXT.md): their blocks reach the
    // Lab's brick as direct commands over the Scratch Link BT-classic registry. The EV3's example is
    // DEVICE EV3 text (the ev3comprehensive blocks); the NXT's, legonxt blocks (`.blocks.json`: a
    // sprite's script, added to the editing sprite) — the NXT has no DEVICE words yet.
    {file: 'ev3-wall-stopper.ldr', title: {en: 'EV3 wall stopper — ultrasonic distance stop', de: 'EV3-Wandstopper — Stopp per Ultraschall'},
        example: 'ev3-wall-stopper.bw', mat: 'wall'},
    {file: 'nxt-bumper-bot.ldr', title: {en: 'NXT bumper bot — touch-sensor reversal', de: 'NXT-Rempelroboter — Umkehr per Tastsensor'},
        example: 'nxt-bumper-bot.blocks.json', mat: 'wall'},
    // No hub at all: the Robot Lab's own lab-direct hub owns the motor, and its example steers it
    // with `lab` words (docs/SIM-LAB.md "Steering the Lab").
    {file: 'motor-bench.ldr', title: {en: 'Motor bench (no hub) — free-running motor and gear', de: 'Motorprüfstand (ohne Hub) — Motor und Getriebe im Leerlauf'},
        example: 'motor-bench.bw'},
    // LEGO radio hubs (hubs/lwp3, hubs/wedo2; docs/LWP3-VIRTUAL-HUB-NOTES.md): their examples are written in the
    // pup / boost / wedo words (lib/legoHubsDialect.js), which ⇦ To blocks turns into the real LEGO extensions'
    // blocks; Run connects those blocks to the scene's hub over Web Bluetooth or Scratch Link.
    {file: 'technic-hub-bench.ldr', title: {en: 'Technic Hub motor bench — encoder measurement', de: 'Technic-Hub-Motorprüfstand — Messung am Drehgeber'},
        example: 'technic-hub-bench.bw'},
    {file: 'boost-rover.ldr', title: {en: 'BOOST rover — two built-in wheel motors', de: 'BOOST-Rover — zwei eingebaute Radmotoren'},
        example: 'boost-rover.bw', mat: 'plain'},
    {file: 'wedo-milo.ldr', title: {en: 'WeDo 2.0 rover — distance-sensor stop', de: 'WeDo-2.0-Rover — Stopp per Abstandssensor'},
        example: 'wedo-milo.bw', mat: 'wall'}
]);
