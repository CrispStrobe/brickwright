// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
//
// The Sim Lab (beta): a LEGO model built from real parts, simulated with
// physics, driven by the virtual SPIKE hub that every programming route
// already talks to (docs/SIM-LAB-PLAN.md). This pane only loads a model,
// runs the clock and shows the 3D view; everything else is in lib/bw-sim,
// reached through ONE dynamic import so the first load does not grow.
//
// One clock (docs/SPIKE-ARENA.md): while the Sim Lab runs, its session owns
// the hub's motor clock; the arena is not mounted at the same time (the
// simulator pane shows one or the other). And the program's clock is the
// world's (docs/SIM-LAB-PLAN.md §4.9, lib/bw-sim/sim-clock.js): while it runs,
// each VM step buys one step of simulated time and the VM waits for the world,
// so a slow machine runs the whole program slower (the status line shows the
// real-time factor) instead of letting the program's `wait`s outrun the world.
//
// The model is saved with the project (C8) the way every other Brickwright
// surface is (lib/bw-project-bundle.js): one localStorage key, carried as the
// bundle's `simLab` section. On `bw-project-bundle-collect` the pane writes
// the model it shows; on mount and on `bw-project-bundle-loaded` it opens the
// stored one. While the pane is not mounted the key simply keeps what the
// project load put there, so nothing is lost and nothing is pending.

import {CAMERA_PREFERENCES_EVENT, getCameraPreferences, setCameraPreference} from '../../lib/bw-camera-preferences.js';
import React from 'react';
import SimLabNotice from './sim-lab-notice.jsx';
import paneStyles from './sim-lab-pane.css';
import {connect} from 'react-redux';
import {setProjectTitle} from '../../reducers/project-title';
import {pickLocale, browserLocale} from '../../lib/bw-i18n.js';
import {activateUndoSurface, getUndoState, notifyUndoState, registerUndoSurface} from '../../lib/global-undo.js';
import {SIM_LAB_STORAGE_KEY, simLabRecordFromText, readSimLabStorage, isStorableName} from '../../lib/bw-sim/model/sim-lab-persist.js';
import SimLabPalette from './sim-lab-palette.jsx';
import SimLabReadings from './sim-lab-readings.jsx';
import {READINGS_STEP_MS, deviceReadingRows, readDistance, updateReadings} from './sim-lab-telemetry.js';
import SimLabConnections from './sim-lab-connections.jsx';
import SimLabBrickButtons from './sim-lab-brick-buttons.jsx';
import SimLabMeasurements, {measurementWords} from './sim-lab-measurements.jsx';
import {measurementDefinitions} from '../../lib/bw-sim/measurements/schema.js';
import {CONTROL_PAIR_SCHEMA, restoreControlPair} from '../../lib/bw-sim/measurements/control-pairs.js';
import {createMeasurementRecorder} from '../../lib/bw-sim/measurements/recording.js';
import {measurementModelContext} from '../../lib/bw-sim/measurements/model-context.js';
import {refuseSimLabSave, clearSimLabSaveFailure, simLabSaveFailure} from '../../lib/bw-sim/model/sim-lab-save-state.js';
import {measurementJointBound} from '../../lib/bw-sim/measurements/readings.js';
import {teachingMeasurementPreset} from '../../lib/bw-sim/measurements/teaching-presets.js';
import SimLabStats from './sim-lab-stats.jsx';
import SimLabChallenges from './sim-lab-challenges.jsx';
import SimLabInstructions from './sim-lab-instructions.jsx';
import SimLabExamples from './sim-lab-examples.jsx';
import SimLabLesson from './sim-lab-lesson.jsx';
import {INSIGHT_TEXT, issueSentence, fillText} from './sim-lab-insight-text.js';
import {firmwareRefusalSentence} from './sim-lab-firmware-text.js';
import {EDITOR_TEXT} from './sim-lab-editor-text.js';
import SimLabProperties from './sim-lab-properties.jsx';
import SimLabShortcuts from './sim-lab-shortcuts.jsx';
import SimLabCoach from './sim-lab-coach.jsx';
import SimLabMotorMixer, {MIXER_OPEN_KEY} from './sim-lab-motor-mixer.jsx';
import {setMixerMotorPower, setMixerMotorJog, manualDriveAllowed, stopMixerMotors} from './sim-lab-motor-control.js';
import {createManualPolicyResolver} from './sim-lab-manual-policy.js';
import {fetchBuildLDraw} from '../../lib/bw-sim/ldraw/build-pack.js';
import downloadBlob from '../../lib/download-blob.js';
import manualPolicyIndex from './sim-lab-manual-policy.js?reference-index';
import PaneDivider from '../gui/pane-divider.jsx';
import {Icon, Popup, Separator, ToolButton, splitToolbar, toolStyles, tooltipOf} from './sim-lab-toolbar.jsx';
import {TOOLBAR_TEXT} from './sim-lab-toolbar-text.js';
import {sharedSpikeHubState} from '../../lib/virtual-hub/shared-spike-hub.js';
import {ROBOT_LAB_EVENTS, robotExampleIsCurrent, takeRobotLabExample} from '../../lib/robot-lab-events.js';
import {notifyEditorMenuActions, registerEditorMenuActions} from '../../lib/editor-menu-actions.js';

/**
 * The LEGO extensions that program a radio hub (hub `protocol`, bw-sim/hubs/lwp3 and hubs/wedo2), in the
 * order Run looks for them: the bundled unified ones first, then scratch-vm's own.
 */
const HUB_EXTENSIONS = Object.freeze({
    lwp3: Object.freeze(['legopoweredup', 'legoboostunified', 'boost']),
    wedo2: Object.freeze(['wedo2unified', 'wedo2'])
});

/** A MODELS entry's key: its `id` when one model file is listed more than once, else its file. */
const modelKey = m => m.id || m.file;

const TEXT = {
    en: {
        model: 'Model', importHelp: 'Open a model: LDraw (.ldr, .mpd), BrickLink Studio (.io), LEGO Digital Designer (.lxf) or LeoCAD (.lcd)', loading: 'Loading the model and the physics engine…', ready: 'Ready', running: 'Running', paused: 'Paused',
        failed: 'Could not load the model: {error}', saveModelFailed: 'Could not export the model: {error}',
        physicsFailed: 'The physics stopped: {error}. Press Reset to start again.', noWebgl: 'This browser cannot show the 3D view ({error}). The simulation still runs.',
        connectFailed: 'Could not connect the program to the virtual hub: {error}',
        noProgram: 'No SPIKE program is loaded yet, so nothing tells the motors to turn. Write one in the Code tab and press ⇦ To blocks (or build it with blocks), then press Run — or drive the robot with the arrows below.',
        example: 'Load example program', exampleOffer: 'Choose an example to load its model and program, then press Run.',
        runNeedsProgram: 'No program for this robot.', runExample: 'Load example and run', runExamples: 'Choose an example',
        replaceRunProgram: 'Loading the example replaces the code in the Code tab.',
        exampleLoaded: 'The example program is in the Code tab now. Press Run.',
        exampleGoal: {
            'line-follower.bw': 'The example program is in the Code tab now. Press Run and watch the robot follow the black line.',
            'wall-stopper.bw': 'The example program is in the Code tab now. Press Run and watch the robot stop before the wall. Challenge: make it stop 20 cm away.',
            'colour-explorer.bw': 'The example program is in the Code tab now. Press Run and watch the robot find the red square. Challenge: make it find the green one.',
            'sumo.bw': 'The example program is in the Code tab now. Press Run: the robot drives around and turns back whenever it sees the black ring. Challenge: make it turn the other way, or faster.',
            'rcx-bumper-car.nqc': 'The NQC program is in the NQC tab and in the Lab\'s RCX. Press Run: the robot drives to the wall, backs off when its bumper is pressed and turns away. Challenge: make it back off further.',
            'rcx-line-follower.nqc': 'The NQC program is in the NQC tab and in the Lab\'s RCX. Press Run and watch it follow the line\'s edge with its light sensor. Challenge: change THRESHOLD and see what happens.',
            'motor-bench.bw': 'The example program is in the Code tab now, in lab words: no hub, the Robot Lab turns the motor itself. Press Run. Challenge: make it turn back the other way.',
            'ev3-wall-stopper.bw': 'The example program is in the Code tab now, in EV3 words. Press Run: the program connects to the Lab\'s EV3 over Scratch Link and drives at the wall until its ultrasonic sensor sees it closer than 15 cm.',
            'nxt-bumper-bot.bw': 'The NXT example is in the Code tab. Press Run: the program connects to the Lab\'s NXT over Scratch Link, turns both wheels once, then drives until the bumper touches the wall.',
            'technic-hub-bench.bw': 'The example program is in the Code tab now, in pup words: the LEGO Powered Up blocks. The blocks are loaded automatically. Press Run: the blocks connect to the Lab\'s Technic Hub and turn motor A one full turn. Challenge: make it turn three quarters.',
            'boost-rover.bw': 'The example program is in the Code tab now, in boost words: the LEGO BOOST blocks. The blocks are loaded automatically. Press Run: the Move Hub drives ahead with its motors A and B, then spins on the spot. Challenge: make it spin the other way.',
            'wedo-milo.bw': 'The example program is in the Code tab now, in wedo words: the LEGO WeDo 2.0 blocks. The blocks are loaded automatically. Press Run: the rover drives until its motion sensor sees the wall. Challenge: make it stop further away.',
            'crane.bw': 'The example program is in the Code tab now. Press Run: the crane lifts its boom, swings the hook a quarter turn, lets it down and swings back. Challenge: make it swing the other way.',
            'drawing-robot.bw': 'The example program is in the Code tab now. Press Run and watch a drawing robot draw a square: each corner turns fast, then slowly to 90°. Challenge: draw a triangle.'
        },
        noProgramLab: 'Nothing tells this motor to turn yet. Use the Robot Lab blocks (Add Extension) or lab words in the Code tab, press ⇦ To blocks, then press Run.',
        noProgramBt: 'No {brick} program is loaded yet, so nothing tells the motors to turn. Add the {brick} blocks (Add Extension) or load the example program, then press Run.',
        noProgramHub: 'No program for this hub is loaded yet. Add its blocks ({extensions}) or write pup, boost or wedo words in the Code tab, press ⇦ To blocks, then press Run.',
        exampleFailed: 'Could not load the example program: {error}',
        exampleFailedUnknown: 'No error details were provided.',
        exampleEmpty: 'The program file is empty.',
        exampleInvalidBlocks: 'The Blocks program file is invalid.',
        exampleSpriteChanged: 'The selected sprite changed while the example was loading.',
        mat: 'Mat', drive: 'Drive', forward: 'Forward', back: 'Back', left: 'Left', right: 'Right', stop: 'Stop', speed: 'Speed',
        driveHelp: 'Hold an arrow or use the arrow keys to drive the selected motor pair.', readout: 'Hub', air: 'Air',
        drawingPreview: 'Live drawing', issues: 'Notes about this model', time: 'Simulated time: {s} s', canvasLabel: '3D view of the simulated model',
        parts: 'Parts', saveHelp: 'Save the model as a file', port: 'Port', none: 'none',
        saveFormats: {ldr: 'LDraw (.ldr)', mpd: 'LDraw multi-part (.mpd)', io: 'BrickLink Studio (.io)'},
        fileFailed: 'Could not open {name}: {error}',
        storedModelUnavailable: 'Could not read the project’s Robot Lab model storage: {error}',
        storedMatUnavailable: 'The saved mat “{mat}” is unavailable. The plain mat was used.',
        fileErrors: {
            'io-encrypted': 'this BrickLink Studio file is password-protected (an older Studio made it). Open it in a current Studio and save it again, or export it there as LDraw (File › Export As).',
            'io-no-model': 'this BrickLink Studio file holds no LDraw model (model.ldr).',
            'ldraw-unreadable': 'the LDraw model is empty or contains binary data.',
            'not-a-zip': 'the file is damaged or not the kind its name says.',
            'model-too-big': 'the model inside the file is far too big for the Robot Lab.',
            'lxf-no-lxfml': 'this LEGO Digital Designer file holds no model (.LXFML).',
            'lxf-unreadable': 'this LEGO Digital Designer model could not be read.',
            'lxf-version': 'this LEGO Digital Designer file is from a version the Robot Lab cannot read (only LDD 4).',
            'lcd-unreadable': 'this LeoCAD project could not be read.',
            'lcd-version': 'this LeoCAD project is from a version the Robot Lab cannot read (LeoCAD 0.5 to 0.79 files only).',
            'unsupported-format': 'the Robot Lab opens .ldr, .mpd, .io, .lxf and .lcd files.'
        },
        instructionsHelp: 'Step-by-step building instructions for this robot, to build it from real LEGO® parts',
        search: 'Search parts', searchHint: 'Search: name or number', clearSearch: 'Clear the search', recent: 'Recently used',
        noMatches: 'No part matches “{q}”.', partTitle: '{name} · part {number}',
        paletteHelp: 'Click a part, then click in the view. Or drag it into the view.',
        helpBuild: 'How to build', helpParts: 'Placing parts',
        readingsTitle: 'Readings', readingsMotors: 'Motors', readingsSensors: 'Sensors', readingsEmpty: 'This model has no motors or sensors.',
        readingsMotor: 'Motor {port}', readingsSensor: '{kind} {port}', readingsClose: 'Close',
        readingsReplay: 'Select Now to see live readings.',
        challengesTitle: 'Challenges', challengeStart: 'Start', challengeRestart: 'Start again', challengeAgain: 'Try again',
        challengeOthers: 'All challenges', challengeReady: 'Press Run to begin.', challengeTime: '{s} s',
        challengeProgress: 'Challenge progress',
        challengeStars: '{n} of 3 stars', challengeBest: 'Best: {n} of 3 stars, {text}',
        challengeMeasure: {time: '{v} s', gap: '{v} cm to the wall', overshoot: '{v} cm past the edge', shape: '{v} % off a square'},
        challengeWhy: {offTrack: 'The robot left the line.', touched: 'The robot touched the wall.',
            leftRing: 'The robot left the ring.', timeUp: 'Time is up.'},
        challenges: {
            'oval-lap': {title: 'One lap', goal: 'Follow the line once around the oval.'},
            'wall-stop': {title: 'Stop at the wall', goal: 'Drive at the wall and stop close to it without touching it.'},
            'sumo-stay': {title: 'Stay in the ring', goal: 'Keep the robot inside the ring for 30 seconds.'},
            'maze-goal': {title: 'Through the maze', goal: 'Find the way to the green square.'},
            'zones-tour': {title: 'Four corners', goal: 'Drive into all four coloured corners, in any order.'},
            'draw-square': {title: 'Draw a square', goal: 'Mark a part "Draws on the floor" and drive a square: the squarer, the more stars.'}
        },
        kinds: {distance: 'Distance', color: 'Colour', force: 'Force', touch: 'Touch', light: 'Light', rotation: 'Rotation', tilt: 'Tilt', motion: 'Motion'},
        replay: 'Replay', replayHelp: 'Look back at the last seconds. Run goes on from now.', replayNow: 'now', speedValue: '{n}×',
        catalogueOpen: 'Add a part from the LDraw catalogue', catalogueTitle: 'LDraw catalogue', catalogueBack: 'Back to the parts',
        catalogueHint: 'Number or name, e.g. 3001, slope 45', catalogueLoading: 'Loading the catalogue…',
        catalogueUnavailable: 'The LDraw catalogue could not be loaded ({error}). It needs a network connection.',
        catalogueRetry: 'Retry catalogue',
        catalogueAbout: 'Search all {total} LDraw parts. Added parts stay on this device.',
        catalogueCount: '{shown} of {total} parts', catalogueAdd: 'Add', catalogueAdding: 'Adding…', catalogueHave: 'Added',
        catalogueAdded: '{name} added. Click in the view to place it.',
        catalogueDecoration: '{name} added as decoration: it does not connect ({why}).',
        catalogueFailed: '{part} could not be added: {error}',
        catalogueCredits: 'Credits for the {n} parts you added',
        myParts: 'My parts', catalogueRemove: 'Remove {name} from my parts', catalogueRemoved: '{name} removed.',
        catalogueInUse: '{name} is in this model: delete it from the model first.',
        catalogueCredit: 'Parts: LDraw.org Parts Library, CC BY.',
        selectedOne: 'Selected: {name}', selectedMany: 'Selected: {n} parts',
        timeShort: '{s} s',
        partsToggle: 'Show or hide the parts', infoToggle: 'Show or hide the whole note',
        route: 'Program', routeScratch: 'SPIKE blocks', routeFirmware: 'SPIKE firmware (desktop)',
        rcxTarget: 'RCX downloads go to', rcxTargetTower: 'IR tower (a real RCX)', rcxTargetLab: 'Robot Lab RCX',
        rcxNoProgram: 'The RCX has no program yet. Load the example, or choose "Robot Lab RCX" and send one from the NQC tab or the RCX blocks.',
        rcxExampleNeedsHub: 'The example requires a virtual RCX in the scene.',
        rcxFailed: 'The RCX program could not be loaded: {error}',
        routeUnavailable: 'Not available: this build has no managed Renode runtime with lockstep.',
        codeSceneNotReady: 'Wait for the robot model and its program to finish loading, then press Run again.',
        codeModelChanged: 'The Robots pane is showing a different model. Reload this example from Code to run it.',
        codeNeedsSimulation: 'Choose the Blocks simulation route in Robots before running this Code example.',
        realTime: '{f}× real time', firmwareFailed: 'Could not start the SPIKE firmware: {error}',
        stopping: 'Stopping the program…',
        firmwareReloading: 'The program changed: starting the emulated hub again with the new program…',
        firmwareFault: 'The program on the SPIKE firmware stopped with an error ({error}). Press Run to start it again.',
        firmwareControlFailed: 'The SPIKE firmware did not take the command: {error}',
        st: {
            idle: 'Click a part to select it. Drag it to move it; Shift+click adds parts; drag empty space to box-select, middle-drag to look around.',
            hover: '{part}: click to select, drag to move', hoverSelected: '{part}: drag to move, R turns, Delete removes',
            placing: 'Placing {part}: click to place, R turns, Alt: no magnet, Esc stops',
            idleTouch: 'Tap a part to select it and drag it to move it. A long press adds parts. Drag empty space to look around, pinch to zoom; long-press empty space, then drag, to select with a box.',
            placingTouch: 'Placing {part}: tap where it goes, Turn ↻ turns it, Cancel stops',
            boxing: 'Now drag a box around the parts to select',
            dragging: 'Drag {part} into the view and let go to place it (Esc cancels)',
            snap: 'Snaps to {target} hole {hole}', snapNoHole: 'Snaps to {target}', snapped: 'Snapped to {target} hole {hole}', snappedNoHole: 'Snapped to {target}',
            floor: 'On the floor', onTop: 'On top of {target}', moving: 'Moving x {x}, y {y}, z {z} LDU (1 hole = 20)',
            transformPreviewTitle: 'Transform preview', transformPreview: 'Δ {distance} mm · θ {deg}° · X {x} Y {y} Z {z} mm',
            turning: 'Turning {deg}° (hold Shift for 15° steps)', turned: 'Turned 90°', turnedAbout: 'Turned about its connection to {target}',
            grouped: '{n} parts grouped: clicking one selects all', ungrouped: 'Group taken apart',
            groupNeedsTwo: 'Select at least two parts to group them (Shift+click).', notGrouped: 'The selection is not in a group.',
            moved: 'Moved', placed: 'Placed {part}', selected: '{n} selected', deleted: 'Deleted {n}', pasted: 'Added {n} copies', copied: 'Copied {n}',
            undone: 'Undone', redone: 'Redone',
            gizmoArrow: 'Drag the {color} arrow to move along {axis}', gizmoPlane: 'Drag the square to move in the {axis} plane',
            gizmoRing: 'Drag the {color} ring to turn (90° steps, Shift: 15°)', red: 'red', green: 'green', blue: 'blue',
            nothingSelected: 'Select a part first (click it).', clipboardEmpty: 'Nothing copied yet: select parts and press Ctrl+C.', noRoom: 'No free spot next to it: move the parts apart first.',
            nothingToUndo: 'Nothing to undo.', nothingToRedo: 'Nothing to redo.', invalid: 'That does not work here: {detail}',
            blocked: 'Would go into {target}: let go and it stays where it was',
            overlapMove: 'Not moved: it would go into {target}.', overlapPlace: 'Not placed: it would go into {target}.',
            overlapTurn: 'Not turned: it would go into {target}.'
        }
    },
    de: {
        model: 'Modell', importHelp: 'Ein Modell öffnen: LDraw (.ldr, .mpd), BrickLink Studio (.io), LEGO Digital Designer (.lxf) oder LeoCAD (.lcd)', loading: 'Modell und Physik-Engine werden geladen…', ready: 'Bereit', running: 'Läuft', paused: 'Pausiert',
        failed: 'Das Modell konnte nicht geladen werden: {error}', saveModelFailed: 'Das Modell konnte nicht exportiert werden: {error}',
        physicsFailed: 'Die Physik ist stehen geblieben: {error}. Mit Zurücksetzen geht es neu los.', noWebgl: 'Dieser Browser kann die 3D-Ansicht nicht zeigen ({error}). Die Simulation läuft trotzdem.',
        connectFailed: 'Das Programm konnte nicht mit dem virtuellen Hub verbunden werden: {error}',
        noProgram: 'Es ist noch kein SPIKE-Programm geladen, darum dreht sich kein Motor. Schreibe eins im Code-Tab und drücke ⇦ Zu Blöcken (oder baue es aus Blöcken), dann Start — oder fahre den Roboter mit den Pfeilen unten.',
        example: 'Beispielprogramm laden', exampleOffer: 'Wähle ein Beispiel, um Modell und Programm zu laden. Drücke dann Start.',
        runNeedsProgram: 'Kein Programm für diesen Roboter.', runExample: 'Beispiel laden und starten', runExamples: 'Beispiel auswählen',
        replaceRunProgram: 'Beim Laden des Beispiels wird der Code im Code-Tab ersetzt.',
        exampleLoaded: 'Das Beispielprogramm steht jetzt im Code-Tab. Drücke Start.',
        exampleGoal: {
            'line-follower.bw': 'Das Beispielprogramm steht jetzt im Code-Tab. Drücke Start und schau zu, wie der Roboter der schwarzen Linie folgt.',
            'wall-stopper.bw': 'Das Beispielprogramm steht jetzt im Code-Tab. Drücke Start und schau zu, wie der Roboter vor der Wand anhält. Aufgabe: Lass ihn 20 cm vor der Wand anhalten.',
            'colour-explorer.bw': 'Das Beispielprogramm steht jetzt im Code-Tab. Drücke Start und schau zu, wie der Roboter das rote Feld findet. Aufgabe: Lass ihn das grüne finden.',
            'sumo.bw': 'Das Beispielprogramm steht jetzt im Code-Tab. Drücke Start: Der Roboter fährt herum und kehrt um, sobald er den schwarzen Ring sieht. Aufgabe: Lass ihn andersherum oder schneller drehen.',
            'rcx-bumper-car.nqc': 'Das NQC-Programm steht jetzt im NQC-Tab und im RCX des Labors. Drücke Start: Der Roboter fährt zur Wand, setzt zurück, sobald sein Stoßfänger gedrückt wird, und dreht ab. Aufgabe: Lass ihn weiter zurücksetzen.',
            'rcx-line-follower.nqc': 'Das NQC-Programm steht jetzt im NQC-Tab und im RCX des Labors. Drücke Start und schau zu, wie er mit dem Lichtsensor dem Rand der Linie folgt. Aufgabe: Ändere THRESHOLD und schau, was passiert.',
            'motor-bench.bw': 'Das Beispielprogramm steht jetzt im Code-Tab, in lab-Wörtern: ohne Hub dreht das Robot Lab den Motor selbst. Drücke Start. Aufgabe: Lass ihn wieder zurückdrehen.',
            'ev3-wall-stopper.bw': 'Das Beispielprogramm steht jetzt im Code-Tab, in EV3-Wörtern. Drücke Start: Das Programm verbindet sich über Scratch Link mit dem EV3 des Labors und fährt auf die Wand zu, bis sein Ultraschallsensor sie näher als 15 cm sieht.',
            'nxt-bumper-bot.bw': 'Das NXT-Beispiel steht jetzt im Code-Tab. Drücke Start: Das Programm verbindet sich über Scratch Link mit dem NXT des Labors, dreht beide Räder einmal und fährt dann, bis der Stoßfänger die Wand berührt.',
            'technic-hub-bench.bw': 'Das Beispielprogramm steht jetzt im Code-Tab, in pup-Wörtern: die Blöcke von LEGO Powered Up. Die Blöcke werden automatisch geladen. Drücke Start: Die Blöcke verbinden sich mit dem Technic-Hub des Labors und drehen Motor A einmal ganz herum. Aufgabe: Lass ihn eine Dreivierteldrehung machen.',
            'boost-rover.bw': 'Das Beispielprogramm steht jetzt im Code-Tab, in boost-Wörtern: die Blöcke von LEGO BOOST. Die Blöcke werden automatisch geladen. Drücke Start: Der Move Hub fährt mit seinen Motoren A und B geradeaus und dreht sich dann auf der Stelle. Aufgabe: Lass ihn andersherum drehen.',
            'wedo-milo.bw': 'Das Beispielprogramm steht jetzt im Code-Tab, in wedo-Wörtern: die Blöcke von LEGO WeDo 2.0. Die Blöcke werden automatisch geladen. Drücke Start: Der Rover fährt, bis sein Bewegungssensor die Wand sieht. Aufgabe: Lass ihn weiter vorher anhalten.',
            'crane.bw': 'Das Beispielprogramm steht jetzt im Code-Tab. Drücke Start: Der Kran hebt seinen Ausleger, schwenkt den Haken eine Vierteldrehung, lässt ihn ab und schwenkt zurück. Aufgabe: Lass ihn in die andere Richtung schwenken.',
            'drawing-robot.bw': 'Das Beispielprogramm steht jetzt im Code-Tab. Drücke Start und sieh zu, wie der Malroboter ein Quadrat malt: Jede Ecke dreht er erst schnell, dann langsam bis 90°. Aufgabe: Mal ein Dreieck.'
        },
        noProgramLab: 'Noch sagt dem Motor niemand, dass er sich drehen soll. Nimm die Robot-Lab-Blöcke (Erweiterung hinzufügen) oder lab-Wörter im Code-Tab, drücke ⇦ Zu Blöcken und dann Start.',
        noProgramBt: 'Es ist noch kein {brick}-Programm geladen, darum dreht sich kein Motor. Füge die {brick}-Blöcke hinzu (Erweiterung hinzufügen) oder lade das Beispielprogramm, dann drücke Start.',
        noProgramHub: 'Für diesen Hub ist noch kein Programm geladen. Füge seine Blöcke hinzu ({extensions}) oder schreibe pup-, boost- oder wedo-Wörter im Code-Tab, drücke ⇦ Zu Blöcken und dann Start.',
        exampleFailed: 'Das Beispielprogramm konnte nicht geladen werden: {error}',
        exampleFailedUnknown: 'Es wurden keine Fehlerdetails gemeldet.',
        exampleEmpty: 'Die Programmdatei ist leer.',
        exampleInvalidBlocks: 'Die Blockprogrammdatei ist ungültig.',
        exampleSpriteChanged: 'Die ausgewählte Figur wurde während des Ladens gewechselt.',
        mat: 'Matte', drive: 'Fahren', forward: 'Vorwärts', back: 'Rückwärts', left: 'Links', right: 'Rechts', stop: 'Stopp', speed: 'Tempo',
        driveHelp: 'Halte einen Pfeil gedrückt oder nutze die Pfeiltasten, um das ausgewählte Motorpaar zu steuern.', readout: 'Hub', air: 'Luft',
        drawingPreview: 'Live-Zeichnung', issues: 'Hinweise zu diesem Modell', time: 'Simulierte Zeit: {s} s', canvasLabel: '3D-Ansicht des simulierten Modells',
        parts: 'Teile', saveHelp: 'Das Modell als Datei speichern', port: 'Port', none: 'keiner',
        saveFormats: {ldr: 'LDraw (.ldr)', mpd: 'LDraw mehrteilig (.mpd)', io: 'BrickLink Studio (.io)'},
        fileFailed: '{name} konnte nicht geöffnet werden: {error}',
        storedModelUnavailable: 'Der Modellspeicher des Roboter-Labors konnte nicht gelesen werden: {error}',
        storedMatUnavailable: 'Die gespeicherte Matte „{mat}“ ist nicht verfügbar. Die leere Matte wurde verwendet.',
        fileErrors: {
            'io-encrypted': 'Diese BrickLink-Studio-Datei ist mit einem Passwort geschützt (von einer älteren Studio-Version). Öffne sie in einem aktuellen Studio und speichere sie neu, oder exportiere sie dort als LDraw (Datei › Exportieren als).',
            'io-no-model': 'Diese BrickLink-Studio-Datei enthält kein LDraw-Modell (model.ldr).',
            'ldraw-unreadable': 'Das LDraw-Modell ist leer oder enthält Binärdaten.',
            'not-a-zip': 'Die Datei ist beschädigt oder nicht das, was ihr Name sagt.',
            'model-too-big': 'Das Modell in der Datei ist viel zu groß für das Roboter-Labor.',
            'lxf-no-lxfml': 'Diese LEGO-Digital-Designer-Datei enthält kein Modell (.LXFML).',
            'lxf-unreadable': 'Dieses LEGO-Digital-Designer-Modell konnte nicht gelesen werden.',
            'lxf-version': 'Diese LEGO-Digital-Designer-Datei stammt aus einer Version, die das Roboter-Labor nicht lesen kann (nur LDD 4).',
            'lcd-unreadable': 'Dieses LeoCAD-Projekt konnte nicht gelesen werden.',
            'lcd-version': 'Dieses LeoCAD-Projekt stammt aus einer Version, die das Roboter-Labor nicht lesen kann (nur Dateien von LeoCAD 0.5 bis 0.79).',
            'unsupported-format': 'Das Roboter-Labor öffnet .ldr-, .mpd-, .io-, .lxf- und .lcd-Dateien.'
        },
        instructionsHelp: 'Bauanleitung für diesen Roboter, Schritt für Schritt, zum Nachbauen mit echten LEGO®-Teilen',
        search: 'Teile suchen', searchHint: 'Suche: Name oder Nummer', clearSearch: 'Suche löschen', recent: 'Zuletzt benutzt',
        noMatches: 'Kein Teil passt zu „{q}“.', partTitle: '{name} · Teil {number}',
        paletteHelp: 'Klicke ein Teil an, dann in die Ansicht. Oder zieh es in die Ansicht.',
        helpBuild: 'So baust du', helpParts: 'Teile platzieren',
        readingsTitle: 'Messwerte', readingsMotors: 'Motoren', readingsSensors: 'Sensoren', readingsEmpty: 'Dieses Modell hat keine Motoren oder Sensoren.',
        readingsMotor: 'Motor {port}', readingsSensor: '{kind} {port}', readingsClose: 'Schließen',
        readingsReplay: 'Wähle „jetzt“, um die aktuellen Messwerte zu sehen.',
        challengesTitle: 'Aufgaben', challengeStart: 'Starten', challengeRestart: 'Neu starten', challengeAgain: 'Nochmal',
        challengeOthers: 'Alle Aufgaben', challengeReady: 'Drücke Start, um zu beginnen.', challengeTime: '{s} s',
        challengeProgress: 'Aufgabenfortschritt',
        challengeStars: '{n} von 3 Sternen', challengeBest: 'Bestes: {n} von 3 Sternen, {text}',
        challengeMeasure: {time: '{v} s', gap: '{v} cm bis zur Wand', overshoot: '{v} cm über den Rand', shape: '{v} % neben einem Quadrat'},
        challengeWhy: {offTrack: 'Der Roboter hat die Linie verlassen.', touched: 'Der Roboter hat die Wand berührt.',
            leftRing: 'Der Roboter hat den Ring verlassen.', timeUp: 'Die Zeit ist um.'},
        challenges: {
            'oval-lap': {title: 'Eine Runde', goal: 'Folge der Linie einmal um das Oval.'},
            'wall-stop': {title: 'Halt an der Wand', goal: 'Fahre auf die Wand zu und halte dicht davor, ohne sie zu berühren.'},
            'sumo-stay': {title: 'Im Ring bleiben', goal: 'Halte den Roboter 30 Sekunden lang im Ring.'},
            'maze-goal': {title: 'Durchs Labyrinth', goal: 'Finde den Weg zum grünen Feld.'},
            'zones-tour': {title: 'Vier Ecken', goal: 'Fahre in alle vier farbigen Ecken, in beliebiger Reihenfolge.'},
            'draw-square': {title: 'Zeichne ein Quadrat', goal: 'Markiere ein Teil „Malt auf den Boden“ und fahre ein Quadrat: Je quadratischer, desto mehr Sterne.'}
        },
        kinds: {distance: 'Abstand', color: 'Farbe', force: 'Kraft', touch: 'Berührung', light: 'Licht', rotation: 'Drehung', tilt: 'Neigung', motion: 'Bewegung'},
        replay: 'Wiederholung', replayHelp: 'Auf die letzten Sekunden zurückschauen. Start geht ab jetzt weiter.', replayNow: 'jetzt', speedValue: '{n}×',
        catalogueOpen: 'Ein Teil aus dem LDraw-Katalog hinzufügen', catalogueTitle: 'LDraw-Katalog', catalogueBack: 'Zurück zu den Teilen',
        catalogueHint: 'Nummer oder Name, z. B. 3001, slope 45', catalogueLoading: 'Katalog wird geladen…',
        catalogueUnavailable: 'Der LDraw-Katalog konnte nicht geladen werden ({error}). Er braucht eine Netzwerkverbindung.',
        catalogueRetry: 'Katalog erneut laden',
        catalogueAbout: 'Durchsuche alle {total} LDraw-Teile. Hinzugefügte Teile bleiben auf diesem Gerät.',
        catalogueCount: '{shown} von {total} Teilen', catalogueAdd: 'Hinzufügen', catalogueAdding: 'Wird hinzugefügt…', catalogueHave: 'Vorhanden',
        catalogueAdded: '{name} hinzugefügt. Klicke in die Ansicht, um es zu platzieren.',
        catalogueDecoration: '{name} als Deko hinzugefügt: es verbindet sich nicht ({why}).',
        catalogueFailed: '{part} konnte nicht hinzugefügt werden: {error}',
        catalogueCredits: 'Credits für deine {n} hinzugefügten Teile',
        myParts: 'Meine Teile', catalogueRemove: '{name} aus meinen Teilen entfernen', catalogueRemoved: '{name} entfernt.',
        catalogueInUse: '{name} ist in diesem Modell: lösche es zuerst aus dem Modell.',
        catalogueCredit: 'Teile: LDraw.org Parts Library, CC BY.',
        selectedOne: 'Ausgewählt: {name}', selectedMany: 'Ausgewählt: {n} Teile',
        timeShort: '{s} s',
        partsToggle: 'Teile zeigen oder ausblenden', infoToggle: 'Den ganzen Hinweis zeigen oder einklappen',
        route: 'Programm', routeScratch: 'SPIKE-Blöcke', routeFirmware: 'SPIKE-Firmware (Desktop)',
        rcxTarget: 'RCX-Übertragung an', rcxTargetTower: 'IR-Tower (ein echter RCX)', rcxTargetLab: 'Robot-Lab-RCX',
        rcxNoProgram: 'Der RCX hat noch kein Programm. Lade das Beispiel, oder wähle „Robot-Lab-RCX“ und übertrage eines aus dem NQC-Tab oder mit den RCX-Blöcken.',
        rcxExampleNeedsHub: 'Das Beispiel benötigt einen virtuellen RCX in der Szene.',
        rcxFailed: 'Das RCX-Programm konnte nicht geladen werden: {error}',
        routeUnavailable: 'Nicht verfügbar: Dieser Build hat keine verwaltete Renode-Laufzeit mit Lockstep.',
        codeSceneNotReady: 'Warte, bis Robotermodell und Programm geladen sind, und drücke dann erneut Start.',
        codeModelChanged: 'Im Roboterbereich ist ein anderes Modell geöffnet. Lade dieses Beispiel erneut im Code-Tab.',
        codeNeedsSimulation: 'Wähle im Roboterbereich die Blocks-Simulation, bevor du dieses Code-Beispiel startest.',
        realTime: '{f}× Echtzeit', firmwareFailed: 'Die SPIKE-Firmware konnte nicht starten: {error}',
        stopping: 'Das Programm hält an…',
        firmwareReloading: 'Das Programm hat sich geändert: Der emulierte Hub startet neu mit dem neuen Programm…',
        firmwareFault: 'Das Programm auf der SPIKE-Firmware hat mit einem Fehler angehalten ({error}). Drücke Ausführen, um es neu zu starten.',
        firmwareControlFailed: 'Die SPIKE-Firmware hat den Befehl nicht angenommen: {error}',
        st: {
            idle: 'Klicke ein Teil an, um es auszuwählen. Ziehen verschiebt es; Umschalt+Klick wählt mehr Teile; Ziehen auf leerer Fläche wählt mit Rahmen, Mitte ziehen dreht die Ansicht.',
            hover: '{part}: klicken wählt aus, ziehen verschiebt', hoverSelected: '{part}: ziehen verschiebt, R dreht, Entf löscht',
            placing: '{part} platzieren: klicken setzt, R dreht, Alt: ohne Magnet, Esc beendet',
            idleTouch: 'Tippe ein Teil an, um es auszuwählen, und zieh es, um es zu verschieben. Lange drücken wählt mehr Teile. Ziehen auf leerer Fläche dreht die Ansicht, zwei Finger zoomen; lange auf leere Fläche drücken und ziehen wählt mit einem Rahmen.',
            placingTouch: '{part} platzieren: tippe, wo es hin soll, Drehen ↻ dreht es, Abbrechen beendet',
            boxing: 'Zieh jetzt einen Rahmen um die Teile, die du auswählen willst',
            dragging: 'Zieh {part} in die Ansicht und lass los, um es zu setzen (Esc bricht ab)',
            snap: 'Rastet an {target} Loch {hole} ein', snapNoHole: 'Rastet an {target} ein', snapped: 'An {target} Loch {hole} eingerastet', snappedNoHole: 'An {target} eingerastet',
            floor: 'Auf dem Boden', onTop: 'Oben auf {target}', moving: 'Verschieben x {x}, y {y}, z {z} LDU (1 Loch = 20)',
            transformPreviewTitle: 'Transformationsvorschau', transformPreview: 'Δ {distance} mm · θ {deg}° · X {x} Y {y} Z {z} mm',
            turning: 'Drehen {deg}° (Umschalt halten: 15°-Schritte)', turned: 'Um 90° gedreht', turnedAbout: 'Um die Verbindung zu {target} gedreht',
            grouped: '{n} Teile gruppiert: ein Klick wählt alle', ungrouped: 'Gruppe aufgelöst',
            groupNeedsTwo: 'Wähle mindestens zwei Teile aus, um sie zu gruppieren (Umschalt+Klick).', notGrouped: 'Die Auswahl ist in keiner Gruppe.',
            moved: 'Verschoben', placed: '{part} gesetzt', selected: '{n} ausgewählt', deleted: '{n} gelöscht', pasted: '{n} Kopien eingefügt', copied: '{n} kopiert',
            undone: 'Rückgängig gemacht', redone: 'Wiederhergestellt',
            gizmoArrow: 'Ziehe den {color} Pfeil, um entlang {axis} zu schieben', gizmoPlane: 'Ziehe das Quadrat, um in der {axis}-Ebene zu schieben',
            gizmoRing: 'Ziehe den {color} Ring zum Drehen (90°-Schritte, Umschalt: 15°)', red: 'roten', green: 'grünen', blue: 'blauen',
            nothingSelected: 'Wähle zuerst ein Teil aus (anklicken).', clipboardEmpty: 'Noch nichts kopiert: Teile auswählen und Strg+C drücken.', noRoom: 'Kein freier Platz daneben: rück die Teile erst auseinander.',
            nothingToUndo: 'Nichts rückgängig zu machen.', nothingToRedo: 'Nichts zu wiederholen.', invalid: 'Das geht hier nicht: {detail}',
            blocked: 'Würde in {target} hineinragen: loslassen lässt es, wo es war',
            overlapMove: 'Nicht verschoben: Es würde in {target} hineinragen.', overlapPlace: 'Nicht gesetzt: Es würde in {target} hineinragen.',
            overlapTurn: 'Nicht gedreht: Es würde in {target} hineinragen.'
        }
    }
};

/**
 * Longest step the pane hands the physics per frame, on the paths that tick by wall time (the
 * firmware route, or a VM whose step hook is inert): a backgrounded tab must not jump seconds ahead.
 */
const MAX_FRAME_MS = 50;
/** Replay (Simulate, paused): the last 20 s of simulated time, a pose about every 33 ms of it. */
const REPLAY_MS = 20000;
const REPLAY_STEP_MS = 33;
const REPLAY_LIMIT = Math.ceil(REPLAY_MS / REPLAY_STEP_MS) + 1;
/** A challenge is judged this often (simulated ms); its best results are kept on this device. */
const CHALLENGE_STEP_MS = 100;
const CHALLENGE_BEST_KEY = 'bw-sim-challenge-best';
const readBest = () => {
    try {
        const saved = JSON.parse(localStorage.getItem(CHALLENGE_BEST_KEY) || '{}');
        if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return {};
        return Object.fromEntries(Object.entries(saved).filter(([, result]) =>
            Number.isInteger(result?.stars) && result.stars >= 1 && result.stars <= 3 &&
            Number.isFinite(result.value) && result.value >= 0));
    } catch { return {}; }
};
const mergeChallengeBest = (betterResult, ...books) => {
    const merged = new Map();
    for (const book of books) {
        for (const [id, score] of Object.entries(book)) {
            if (betterResult(score, merged.get(id))) merged.set(id, score);
        }
    }
    return Object.fromEntries(merged);
};
/** The real-time factor is shown below this (a timer's jitter keeps a machine that keeps up near 1). */
const SHOW_RTF_BELOW = 0.95;
/** Build mode recompiles the model this long after the last edit (ms), for the issues and the motion overlay. */
const INSIGHT_DEBOUNCE_MS = 150;
/** How long "show me these parts" pulses them in Simulate (ms). */
const HIGHLIGHT_MS = 3000;
/**
 * What "Open…" accepts (lib/bw-sim/model/model-file.js OPEN_ACCEPT, kept here so the first load does not
 * pull the model readers in; test/bw-sim-model-file.test.mjs holds the two equal) and what "Save as…" offers.
 */
const OPEN_ACCEPT = '.ldr,.mpd,.io,.lxf,.lcd';
const SAVE_FORMATS = ['ldr', 'mpd', 'io'];
/** The `0 <title>` line every model the pane writes carries (it is not parsed back, so it must not vary). */
const MODEL_TITLE = 'Robot Lab model';
/**
 * Below this width of the PANE (not the window: the pane can be narrow inside a wide window)
 * the pane is compact: icon toolbars with a "More…" menu, the parts palette as a drawer over
 * the view, notes folded to one line, so the 3D view keeps most of the height.
 */
const COMPACT_BELOW_PX = 720;
/** Below this pane width the compact toolbars show glyphs only (a 1024 px tablet's side pane). */
const NARROW_BELOW_PX = 420;
/** From this pane width the properties panel stands beside the 3D view; narrower, it opens over the view's right edge. */
const DOCK_PROPERTIES_PX = 1280;
/** What is hidden in Build stays hidden for the browser session (view state, not the model). */
const HIDDEN_STORAGE_KEY = 'bw-sim-lab-hidden';
/** The legacy mouse preset remains available to existing Simulate sessions. */
const MOUSE_PRESET_KEY = 'bw-sim-lab-mouse-preset';
/** Set once the coach marks were put away on this device (sim-lab-coach.jsx). */
const COACH_KEY = 'bw-sim-lab-coach-done';

/**
 * The GUI's show/hide-stage button (gui.jsx data-right-pane-toggle) floats over the editor's top
 * right corner; when the tab strip folds away (compact chrome) it sits on the toolbar's row, so the
 * toolbar keeps that corner free.
 */
const RIGHT_PANE_TOGGLE_PX = 36;
/** From this pane width the mode switch shows its words beside the icons. */
const MODE_WORDS_PX = 1200;
/** Never wider than this share of the pane, the parts panel (dragged by its divider). */
const MAX_PANEL_SHARE = 0.45;

class SimLabPane extends React.Component {
    constructor (props) {
        super(props);
        const locale = pickLocale(props.locale || browserLocale(), TEXT);
        this.locale = locale;
        this.text = TEXT[locale];
        this.itext = INSIGHT_TEXT[locale] || INSIGHT_TEXT.en;
        this.etext = EDITOR_TEXT[locale] || EDITOR_TEXT.en;
        this.ttext = TOOLBAR_TEXT[locale] || TOOLBAR_TEXT.en;
        // The project's hub (docs/ROBOT-LAB-ARCHITECTURE.md R1: the VirtualHub boundary): the one the
        // SPIKE arena shares (lib/virtual-hub/shared-spike-hub.js), unless a host hands one in.
        this.hub = props.hubState || sharedSpikeHubState();
        this.state = {status: 'loading', message: '', info: '', driveSpeed: 50, issues: [], modelFile: null, shipped: null, simMs: 0, rtf: null, view3d: 'loading',
            mode: 'simulate', placing: null, selection: [], editorTick: 0, mat: null,
            buildStatus: {kind: 'idle'}, gizmoMode: 'move', grid: 10, recent: [], thumbTick: 0,
            showPorts: true, showMotion: false, blockers: [], portPicker: null, instructions: null, coarse: false,
            controlsOpen: false, brickControlsOpen: false, connectionControlsOpen: false, manualOverride: false, programLoading: false, modelOpening: null, runNeedsProgram: false,
            connection: {bricks: [], routes: [], hubId: null, route: 'bluetooth', status: 'idle', message: ''},
            mixerOpen: (() => { try { return localStorage.getItem(MIXER_OPEN_KEY) === '1'; } catch { return false; } })(), mixer: {session: null, power: {}},
            // Simulate: sensor rays, the Readings panel, slow motion, and the replay position (null: live)
            measurementsOpen: false, showMeasurements: false, measurementTick: 0, showSensors: false, readings: false, showStats: false, timeScale: 1, replayAt: null, replayFrames: 0, readingsTick: 0,
            examplesOpen: false, examplesLesson: false, lessonKey: null, challengesOpen: false, challenge: null, challengeResult: null, challengeBest: readBest(),
            paneWidth: 0, menu: null, drawer: false, paletteDragging: false, infoOpen: false, route: 'scratch',
            paletteOpen: true, paletteShare: null, propsShare: null, propsDocked: true,
            hidden: [], editGroup: null, pick: null, measurement: null, placeColor: null, propsOpen: false, shortcuts: false,
            hold: null, announce: '', cameraGestures: getCameraPreferences(), coach: null};
        this.root = React.createRef();
        this.viewWrap = React.createRef();
        this.box = React.createRef();
        this.file = React.createRef();
        this.lib = null;
        this.measurements = [];
        this.measurementModels = new Map();
        this.measurementRecording = createMeasurementRecorder();
        this.measurementContext = null;
        this.measurementExperiments = new Map();
        this.measurementSelection = null;
        this.measurementRevision = 0;
        this.measurementSaveError = null;
        this.measurementReader = null;
        this.measurementRows = [];
        this.measurementRowsTime = null;
        this.session = null;
        // Synchronous tokens also reject a second click before React has rendered the busy state.
        this.manualJogs = new Map();
        this.manualPolicy = null;
        this.manualPolicyResolver = null;
        this.view = null;
        this.viewRenderer = null;
        this.frame = this.frame.bind(this);
        this.onBundleCollect = this.onBundleCollect.bind(this);
        this.onBundleLoaded = this.onBundleLoaded.bind(this);
        this.requestThumb = this.requestThumb.bind(this);
        this.openCatalogue = this.openCatalogue.bind(this);
        this.addCatalogPart = this.addCatalogPart.bind(this);
        this.cataloguePreview = this.cataloguePreview.bind(this);
        this.removeCatalogPart = this.removeCatalogPart.bind(this);
        this.armPart = this.armPart.bind(this);
        this.pressPart = this.pressPart.bind(this);
        this.onPointerKind = this.onPointerKind.bind(this);
        this.onOutsidePress = this.onOutsidePress.bind(this);
        /** Palette parts waiting for their picture (drawn a few per frame in `frame`). */
        this.thumbQueue = new Set();
        this.thumbRestores = new Set();
        this.thumbs = null;
        this.last = null;
        /** The program clock (lib/bw-sim/sim-clock.js), made when the chunk is in; installed while running. */
        this.clock = null;
    }

    onPointerKind () {
        const coarse = Boolean(this.coarseQuery && this.coarseQuery.matches);
        if (coarse !== this.state.coarse) this.setState({coarse});
    }

    /** The pane's own width decides the layout (a ResizeObserver, so a dragged divider counts too). */
    measure (width) {
        const paneWidth = Math.round(width);
        if (paneWidth !== this.state.paneWidth) this.setState({paneWidth});
    }

    compact () {
        return this.state.paneWidth > 0 && this.state.paneWidth < COMPACT_BELOW_PX;
    }

    /** So narrow that even the compact toolbars drop their words. */
    narrow () {
        return this.state.paneWidth > 0 && this.state.paneWidth < NARROW_BELOW_PX;
    }

    /** A press outside the open pop-up (More, File, Help) closes it. */
    onOutsidePress (event) {
        const open = this.state.menu;
        if (!open) return;
        const inside = event.target && event.target.closest && event.target.closest(`[data-sim-lab-popup="${open}"]`);
        if (!inside) this.setState({menu: null});
    }

    toggleMenu (id) {
        this.setState(s => ({menu: s.menu === id ? null : id}));
    }

    /** A number as the learner's language writes it (German: decimal comma). */
    decimal (text) {
        return this.locale === 'de' ? String(text).replace('.', ',') : String(text);
    }

    t (key, values = {}) {
        return this.text[key].replace(/\{(\w+)\}/g, (_, k) => String(values[k] ?? ''));
    }

    onCameraPreferences = event => this.setState({cameraGestures: event.detail});

    onDriveBlur = () => this.releaseDriveInput();

    onDrivePointerEnd = event => {
        const pointer = this.driveHold?.owner;
        if (pointer && typeof pointer !== 'string' && pointer.id === event.pointerId) this.releaseDriveInput();
    };

    onDriveVisibility = () => {
        if (document.hidden) this.releaseDriveInput();
    };

    async componentDidMount () {
        this.startingExampleHost = true;
        window.addEventListener(CAMERA_PREFERENCES_EVENT, this.onCameraPreferences);
        window.addEventListener('blur', this.onDriveBlur);
        // Keep releases outside the pad observable when pointer capture is unavailable.
        window.addEventListener('pointerup', this.onDrivePointerEnd, true);
        window.addEventListener('pointercancel', this.onDrivePointerEnd, true);
        document.addEventListener('visibilitychange', this.onDriveVisibility);
        window.addEventListener(ROBOT_LAB_EVENTS.open, this.openRequestedCodeExample);
        window.addEventListener(ROBOT_LAB_EVENTS.runCode, this.runRequestedCode);
        this._menuMounted = true;
        this.unregisterMenu = registerEditorMenuActions('robots', () => this.editorMenuActions());
        try { this.bindRuntime(); }
        catch (error) { this.setState({message: error.message || String(error)}); }
        window.__bwSimLab = {
            get status () { return this._pane.state.status; },
            get issues () { return this._pane.state.issues; },
            get snapshot () { return this._pane.session ? this._pane.session.snapshot() : null; },
            /** Whether the physics runs in the Web Worker (false: on the main thread, see workerError). */
            get worker () { return this._pane.session ? this._pane.session.worker : null; },
            get workerError () { return this._pane.session ? this._pane.session.workerError : null; },
            /** The hub state a scene drives (it owns that hub's clock: spike3-python-run.js leaves it alone), or null. */
            get hubState () { return this._pane.session ? this._pane.session.hubState : null; },
            get view3d () { return this._pane.state.view3d; },
            get mode () { return this._pane.state.mode; },
            get editor () { return this._pane.editor || null; },
            get editView () { return this._pane.editView || null; },
            get projectRecord () { return this._pane.currentRecord(); },
            get blockers () { return this._pane.state.blockers; },
            /** The firmware route's program on the emulated hub: its state name ('ready', 'running', …) or null. */
            get firmwareProgram () { return this._pane.firmware?.program?.stateName ?? null; },
            /** The last Build-mode compile for the issues and the overlay: {ms, parts}. */
            get insight () { return this._pane.lastInsight || null; },
            /** Build (docs/ROBOT-LAB-UX.md §5): the lit connectors [{partId, connectorId, active}], the candidate pose, the ghost's tone. */
            highlights () { return this._pane.editView ? this._pane.editView.debug.highlights() : []; },
            candidate () { return this._pane.editView ? this._pane.editView.debug.candidate() : null; },
            ghostTone () { return this._pane.editView ? this._pane.editView.debug.ghostTone() : null; },
            /** The Robot Lab API (lib/bw-sim/api/robot-lab-api.js), the object blocks reach as runtime.robotLab; null until the chunk is in. */
            get api () { return this._pane.api || null; },
            _pane: this
        };
        // The SPIKE arena stands aside while this session drives the shared hub (lib/robot-lab-events.js).
        window.dispatchEvent(new CustomEvent(ROBOT_LAB_EVENTS.owner, {detail: {active: true}}));
        window.addEventListener('bw-project-bundle-collect', this.onBundleCollect);
        window.addEventListener('bw-project-bundle-loaded', this.onBundleLoaded);
        // A tablet (a finger is the main pointer): bigger buttons and touch wording.
        this.coarseQuery = window.matchMedia ? window.matchMedia('(pointer: coarse)') : null;
        if (this.coarseQuery && this.coarseQuery.addEventListener) this.coarseQuery.addEventListener('change', this.onPointerKind);
        this.onPointerKind();
        window.addEventListener('pointerdown', this.onOutsidePress, true);
        if (this.root.current) {
            this.measure(this.root.current.getBoundingClientRect().width);
            if (typeof ResizeObserver === 'function') {
                this.resizer = new ResizeObserver(entries => this.measure(entries[0].target.getBoundingClientRect().width));
                this.resizer.observe(this.root.current);
            }
        }
        try {
            this.lib = await import(/* webpackChunkName: "bw-sim-lab" */ '../../lib/bw-sim/sim-lab.js');
            if (!this.disposed) this.bindRuntime();
        } catch (error) {
            if (!this.disposed) {
                this.exampleHostError = error?.message || this.text.exampleFailedUnknown;
                this.startingExampleHost = false;
                this.openRequestedCodeExample();
                this.setState({status: 'failed', message: this.t('failed', {error: this.exampleHostError})});
            }
            return;
        }
        if (this.disposed) return;
        // The scene's radio hubs (LWP3: BOOST, Powered Up, Technic, SPIKE Essential; WeDo 2.0) as virtual BLE
        // peripherals, for the LEGO extensions to reach over Web Bluetooth or Scratch Link (virtual-hub/lab-ble-peripherals.js).
        this.unregisterBle = this.lib.registerRobotLabBlePeripherals(() => (this.session ? this.session.hubs.map(h => h.hub) : []));
        this.installConnections();
        this.raf = requestAnimationFrame(this.frame);
        try {
            await this.openStored();
        } finally {
            this.startingExampleHost = false;
            this.openRequestedCodeExample();
        }
    }

    openRequestedCodeExample = async event => {
        if (this.disposed || this.startingExampleHost || (!this.api && !this.exampleHostError)) return;
        const {vm} = this.props;
        const runtime = vm?.runtime;
        const queued = runtime?.bwRobotLabCodeExample?.detail;
        if (event?.defaultPrevented && queued !== event.detail) return;
        const example = event ? event.detail : queued;
        if (!example?.example) return;
        event?.preventDefault?.();
        const cancelled = {ok: false, cancelled: true};
        if (queued === example) takeRobotLabExample(runtime);
        const handled = this.handledCodeExamples ??= new WeakSet();
        if (handled.has(example)) return;
        handled.add(example);
        if (!robotExampleIsCurrent(example)) return example.onResult?.(cancelled);
        if (this.exampleHostError) return example.onResult?.({ok: false, error: this.exampleHostError});
        const waiting = queued && queued !== example ? takeRobotLabExample(runtime) : null;

        const previous = this.shippedRequest;
        const request = new AbortController();
        const ownsEditor = () => !this.disposed && !request.signal.aborted && this.props.vm === vm &&
            vm?.runtime === runtime && robotExampleIsCurrent(example);
        const ownsRequest = () => ownsEditor() && this.shippedRequest === request;
        let settled = false;
        const finish = result => {
            if (settled) return;
            settled = true;
            example.signal?.removeEventListener('abort', abort);
            request.signal.removeEventListener('abort', cancel);
            example.onResult?.(result);
        };
        const abort = () => request.abort();
        const cancel = () => finish(cancelled);
        example.signal?.addEventListener('abort', abort, {once: true});
        request.signal.addEventListener('abort', cancel, {once: true});
        try {
            const handoff = example.onResult && {isCurrent: ownsEditor, applySource: example.applySource, device: example.device};
            const opening = this.openGalleryExample(example.example, !example.source, request, {
                closeGallery: false, handoff
            });
            waiting?.onResult?.(cancelled);
            if (!await opening || !ownsRequest()) return finish(cancelled);
            if (example.source) {
                const hub = this.rcxHub();
                if (!hub) throw new Error(this.text.rcxExampleNeedsHub);
                const {session} = this;
                const current = () => ownsRequest() && this.session === session && this.rcxHub() === hub;
                let failure;
                const loaded = await this.loadRcxExample(example.source, current, undefined, message => { failure = message; });
                if (!current()) return finish(cancelled);
                if (!loaded) return finish({ok: false, error: failure || this.text.exampleFailedUnknown});
                if (hub.status === 'idle') this.runRcx();
                if (!current()) return finish(cancelled);
            }
            finish({ok: true});
        } catch (error) {
            if (ownsRequest() || (ownsEditor() && this.shippedRequest === previous)) {
                const message = error?.message || this.text.exampleFailedUnknown;
                this.setState({message});
                finish({ok: false, error: message});
            }
        } finally {
            finish(cancelled);
        }
    };

    bindRuntime () {
        const {vm} = this.props;
        const runtime = vm?.runtime;
        let binding = this.runtimeBinding;
        const rcxTarget = this.lib?.ROBOT_LAB_RCX_TARGET;
        // The target selector belongs to the runtime, including when a new VM
        // wrapper replaces another wrapper around the same runtime.
        const keepRcxTarget = rcxTarget && binding?.vm !== vm && binding?.runtime === runtime &&
            binding?.unregisterRcx && runtime?.rcxDownloadTarget === rcxTarget;
        const errors = [];
        const attempt = cleanup => {
            try { cleanup(); } catch (error) { errors.push(error); }
        };
        if (!binding || binding.vm !== vm || binding.runtime !== runtime) {
            const previous = binding;
            const next = {vm, runtime, api: null, unregisterRcx: null};
            next.current = () => !this.disposed && this.runtimeBinding === next &&
                this.props.vm === vm && this.props.vm?.runtime === runtime;
            next.onProgramStart = () => {
                if (next.current() && (this.state.manualOverride || this.driveHold)) this.setManualOverride(false);
            };
            binding = this.runtimeBinding = next;
            attempt(() => this.releaseRuntime(previous));
            if (next.current() && runtime) attempt(() => {
                runtime.on('PROJECT_RUN_START', next.onProgramStart);
                if (!next.current()) runtime.removeListener('PROJECT_RUN_START', next.onProgramStart);
            });
        }
        if (binding.current() && this.lib) {
            if (!binding.api) attempt(() => this.installApi(binding));
            if (binding.current() && !binding.unregisterRcx) attempt(() => this.registerRcxTarget(binding));
            if (binding.current() && binding.unregisterRcx && keepRcxTarget) {
                attempt(() => this.lib.selectRcxTarget(runtime, rcxTarget));
            }
        }
        if (errors.length) throw new AggregateError(errors, 'Robot Lab runtime binding failed.');
    }

    releaseRuntime (binding) {
        if (!binding) return;
        const {runtime, api, onProgramStart, unregisterRcx} = binding;
        if (this.runtimeBinding === binding) this.runtimeBinding = null;
        if (api && this.api === api) this.api = null;
        binding.api = null;
        binding.unregisterRcx = null;
        const errors = [];
        const attempt = cleanup => {
            try { cleanup(); } catch (error) { errors.push(error); }
        };
        attempt(() => runtime?.removeListener('PROJECT_RUN_START', onProgramStart));
        attempt(() => { if (api && runtime?.robotLab === api) delete runtime.robotLab; });
        attempt(() => unregisterRcx?.());
        attempt(() => api?.dispose());
        if (errors.length) throw new AggregateError(errors, 'Robot Lab runtime cleanup failed.');
    }

    changeRuntime (previousVM) {
        const {vm} = this.props;
        const runtime = vm?.runtime;
        const previousRuntime = this.runtimeBinding?.runtime ?? previousVM?.runtime;
        const {session, shippedRequest, programRequest} = this;
        const current = () => !this.disposed && this.props.vm === vm && this.props.vm?.runtime === runtime &&
            this.session === session;
        this.runConnection = null;
        this.firmwareControl = null;
        this.shippedRequest = null;
        this.programRequest = null;
        this.toolbarStarting = null;
        this.challengeStart = null;
        this.matRequest = null;
        this.resetRequest = null;
        const errors = [];
        const attempt = cleanup => {
            try { cleanup(); } catch (error) { errors.push(error); }
        };
        if (this.challengeRun || this.state.challenge) attempt(() => this.endChallenge());
        attempt(() => this.bindRuntime());
        if (current() && (this.state.manualOverride || this.driveHold)) attempt(() => this.setManualOverride(false));
        if (current()) attempt(() => this.releaseRadioConnection());
        if (current()) attempt(() => this.stopClock());
        const firmwareProgram = this.firmware?.program;
        if (current() && session?.lockstep && firmwareProgram && (firmwareProgram.running || !firmwareProgram.idle)) {
            attempt(() => this.pauseFirmware());
        }
        if (current() && this.connections) {
            const connections = this.connections;
            attempt(() => this.observeConnection(() => {
                const {hubId, bricks} = connections.snapshot();
                const selected = bricks.some(brick => brick.id === hubId) ? hubId : null;
                return connections.setScene(session, {hubId: selected});
            }, session));
        }
        attempt(() => shippedRequest?.abort());
        attempt(() => programRequest?.abort());
        if (previousRuntime !== runtime) attempt(() => {
            takeRobotLabExample(previousRuntime)?.onResult?.({ok: false, cancelled: true});
        });
        if (!current()) return;
        const pause = session && !session.lockstep && ['running', 'stopping'].includes(this.state.status);
        if (pause || this.state.programLoading || errors.length) this.setState({
            ...(pause ? {status: 'paused'} : {}),
            ...(this.state.programLoading ? {programLoading: false} : {}),
            ...(errors.length ? {message: errors.map(error => error.message || String(error)).join(' / ')} : {})
        });
        this.openRequestedCodeExample();
    }

    /**
     * The Robot Lab API (docs/SIM-LAB.md "Steering the Lab") over this pane: blocks reach it as
     * `runtime.robotLab` (looked up at each call, the runtime.nqcCompile hook pattern), the gates
     * and the JS driver as window.__bwSimLab.api. It is ours while this pane is mounted.
     */
    installApi (binding) {
        const api = this.lib.createRobotLabApi({
            getSession: () => this.session,
            getStatus: () => this.state.status,
            listModels: () => this.lib.MODELS.map(m => ({id: modelKey(m).replace(/\.ldr$/i, ''), title: m.title})),
            loadModel: spec => this.apiLoadModel(spec),
            start: () => this.apiStart(),
            stop: () => this.apiStop(),
            reset: () => this.reset(),
            ensureRunning: () => this.apiEnsureRunning(),
            setTimeScale: scale => this.setSpeed(scale),
            camera: view => this.apiCamera(view),
            drawing: () => (this.view && this.view.penStrokes ? this.view.penStrokes() : []),
            locale: () => this.locale
        });
        if (!binding.current()) { api.dispose(); return; }
        binding.api = this.api = api;
        if (binding.runtime) binding.runtime.robotLab = api;
    }

    /** The coordinator captures the old scene/VM before any asynchronous provider work. */
    installConnections () {
        this.connections = this.lib.createLabConnectionCoordinator({
            getVM: () => this.props.vm,
            stopClock: () => this.stopClock(),
            stopProgram: (vm, scene, {preserveProgram = false} = {}) => {
                if (!scene || scene.lockstep || !scene.hubs.some(record => this.lib.labConnectionRoutes(scene, record).length)) return;
                const errors = [];
                // A loadModel block replaces its world while its calling script
                // continues. Its old motors and pending toolbar Run still retire.
                try { if (!preserveProgram) vm?.stopAll(); } catch (error) { errors.push(error); }
                // Queued provider stop writes may outlive cancellation. Retire
                // the actual old model motors now, while routes are tombstones.
                for (const {hub} of scene.hubs || []) {
                    if (typeof hub.directCommand !== 'function') continue;
                    try { hub.hubState?.backend?.cancel(); } catch (error) { errors.push(error); }
                    let ports = [];
                    try { ports = hub.motorPortIds?.() || []; } catch (error) { errors.push(error); }
                    for (const port of ports) {
                        try {
                            const result = hub.directCommand(port, {stop: 'brake'});
                            if (result?.ok === false) throw new Error(result.message || 'Could not stop a Lab motor');
                        } catch (error) { errors.push(error); }
                    }
                }
                if (errors.length) throw new AggregateError(errors, 'Could not stop the old Lab program');
            },
            prepareRun: (scene, vm) => new Promise(resolve => {
                if (this.disposed || this.session !== scene || this.props.vm !== vm) { resolve(); return; }
                this.setState({status: 'running', message: '', info: ''}, resolve);
            }),
            startClock: (scene, vm) => {
                if (!this.disposed && this.session === scene && this.props.vm === vm) this.startClock();
            },
            onState: connection => {
                if (!this.disposed) this.setState({connection, ...(connection.status === 'failed' ? {
                    status: 'paused', message: this.t('connectFailed', {error: connection.message})
                } : {})});
            },
            host: window, navigatorHost: navigator
        });
    }

    observeConnection (action, scene = this.session) {
        const observation = this.connectionObservation = {};
        const failed = error => {
            const errors = [error];
            const remember = () => {
                this.lastConnectionError = errors.length === 1 ? error : new AggregateError(errors,
                    errors.map(cause => cause.message || String(cause)).join('; '));
            };
            remember();
            if (!this.disposed && this.session === scene && this.connectionObservation === observation && error.name !== 'AbortError') {
                try { this.stopClock(); } catch (cleanupError) { errors.push(cleanupError); }
                remember();
                try {
                    this.setState({status: 'paused', message: this.t('connectFailed', {error: this.lastConnectionError.message})});
                } catch (publicationError) { errors.push(publicationError); remember(); }
            }
        };
        try { return Promise.resolve(action()).catch(failed); }
        catch (error) { failed(error); return Promise.resolve(); }
    }

    releaseRadioConnection () {
        const radio = this.radioConnection;
        this.radioConnection = null;
        if (radio) this.observeConnection(() => this.lib.retireLabLegacyRadio(radio));
    }

    connectLegacy (vm, connect, isCurrent, radio) {
        return this.lib.serializeLabLegacyConnection({vm, connect, isCurrent, radio}).catch(error => {
            if (isCurrent() && this.lib.labProviderRetirementFailure(vm)) {
                // The ordinary Bluetooth connection-error fallback must not
                // start a script after provider retirement became uncertain.
                this.runConnection = null;
                this.observeConnection(() => Promise.reject(new AggregateError([error], error.message)));
            }
            throw error;
        });
    }

    connectConnection ({run = false} = {}) {
        return this.observeConnection(() => {
            const selected = this.connections.snapshot();
            const record = this.session?.hubs.find(brick => brick.id === selected.hubId);
            // Expose the native REPL while paused too: Connect never installs
            // the world clock or starts a program.
            if (record?.profile === 'spike-prime') record.hub.hubState.setSimulationEnabled(true);
            return run ? this.connections.run() : this.connections.connect();
        });
    }

    selectConnection (selection) {
        const {session} = this;
        this.runConnection = null;
        if (this.toolbarStarting) this.cancelToolbarStart();
        if (this.session !== session || this.runConnection !== null) return;
        if (this.state.manualOverride || this.driveHold) this.setManualOverride(false);
        this.releaseRadioConnection();
        this.stopClock();
        this.setState({status: 'paused'});
        this.observeConnection(() => this.connections.select(selection));
    }

    disconnectConnection ({programRequest} = {}) {
        const {session} = this;
        this.runConnection = null;
        if (this.toolbarStarting) this.cancelToolbarStart(programRequest);
        if (this.session !== session || this.runConnection !== null) return;
        if (this.state.manualOverride || this.driveHold) this.setManualOverride(false);
        this.releaseRadioConnection();
        this.stopClock();
        this.setState({status: 'paused'});
        this.observeConnection(() => this.connections.disconnect());
    }

    /** loadModel from a block, a word or a call: a shipped model by id, or LDraw text. */
    async apiLoadModel (spec) {
        if (this.disposed || !this.lib) return {ok: false, code: 'no-model'};
        const entry = this.lib.MODELS.find(m => modelKey(m).replace(/\.ldr$/i, '') === spec);
        if (entry?.blocked) return {ok: false, code: 'experimental-blocked', message: entry.intro[this.locale] || entry.intro.en};
        if (this.state.status === 'running') this.apiStop();
        const options = {preserveProgram: true};
        if (this.editor || this.state.mode === 'build') options.openInSimulate = true;
        const opening = entry ? this.openShipped(modelKey(entry), options) :
            this.openText(spec, 'my-model.ldr', null, options);
        const {shippedRequest, loadToken} = this;
        const current = () => !this.disposed && this.shippedRequest === shippedRequest &&
            (Boolean(entry) || this.loadToken === loadToken);
        let admitted;
        try {
            admitted = await opening;
        } catch (error) {
            if (current()) throw error;
        }
        if (!current()) return {ok: false, code: 'superseded'};
        if (admitted !== false && !entry) this.lastText = spec;
        return {ok: admitted !== false && Boolean(this.session), status: this.state.status, issues: this.state.issues.length};
    }

    /** start from a block: run the world (never the green flag: the program asking is already running). */
    async apiStart () {
        const {session} = this;
        if (this.disposed || !session || this.state.status === 'running' || this.state.programLoading) return;
        const {vm} = this.props;
        const runtime = vm?.runtime;
        // Resume an already connected virtual SPIKE world without admitting a
        // new provider. Reconnecting disconnects that hub and clears its holds.
        const virtual = this.hub.data;
        if (this.state.status === 'paused' && !session.lockstep && !this.state.manualOverride &&
            virtual.simulationEnabled && virtual.connected && this.spikeLoaded() &&
            !this.rcxHub() && !this.radioHub() && !this.btProfile() &&
            vm.getPeripheralIsConnected('spikeprime')) {
            if (this.disposed || this.session !== session || this.props.vm !== vm || vm?.runtime !== runtime) return;
            const request = this.runConnection = {};
            const current = () => !this.disposed && this.session === session && this.props.vm === vm &&
                vm?.runtime === runtime && this.runConnection === request;
            this.startClock();
            this.setState(state => current() && !state.programLoading && !state.manualOverride &&
                state.status === 'paused' ? {status: 'running'} : null);
            return;
        }
        await this.run({greenFlag: false});
    }

    /** stop from a block: pause the world, leave the program running (it may start it again). */
    apiStop () {
        const {session} = this;
        this.runConnection = null;
        if (this.toolbarStarting) this.cancelToolbarStart();
        if (!session || this.session !== session || this.runConnection !== null) return;
        if (this.state.manualOverride || this.driveHold) this.setManualOverride(false);
        this.connections?.pauseRun();
        if (this.session.lockstep) { this.pauseFirmware(); return; }
        this.stopClock();
        this.setState({status: 'paused'});
    }

    /** A motor was told to turn: the world runs, as when the drive pad's arrow is held. */
    apiEnsureRunning () {
        if (!this.session || this.session.lockstep || this.state.status === 'running') return;
        this.hub.setSimulationEnabled(true);
        this.startClock();
        this.setState({status: 'running'});
    }

    apiCamera (view) {
        const v = this.view;
        if (!v) return;
        if (view && typeof view === 'object') v.followPart?.(view.follow || null);
        else if (view === 'fit') v.fit();
        else v.view(view);
    }

    robotLabLoaded () {
        const vm = this.props.vm;
        return Boolean(vm && vm.extensionManager && vm.extensionManager.isExtensionLoaded('robotlab'));
    }

    /** The scene has a SPIKE hub (its drive pad and readout make sense); a hubless model runs on lab-direct. */
    spikeScene () {
        return Boolean(this.session && this.session.hubs && this.session.hubs.some(h => h.profile === 'spike-prime'));
    }

    /** The scene's radio hub (an LWP3 hub or the WeDo 2.0 hub: hubs/lwp3, hubs/wedo2), or null. */
    radioHub () {
        const h = this.session && this.session.hubs && this.session.hubs.find(x => x.hub && x.hub.protocol);
        return h ? h.hub : null;
    }

    /**
     * The LEGO extension of the Code tab's program that speaks to this hub, or null: the first of
     * HUB_EXTENSIONS whose blocks the project uses (an extension stays loaded after its blocks are
     * gone, so being loaded is not enough), else the first loaded.
     */
    hubExtension (hub = this.radioHub()) {
        const vm = this.props.vm;
        if (!hub || !vm || !vm.extensionManager) return null;
        const loaded = (HUB_EXTENSIONS[hub.protocol] || []).filter(id => vm.extensionManager.isExtensionLoaded(id));
        const used = id => (vm.runtime.targets || []).some(t => Object.values((t.blocks && t.blocks._blocks) || {})
            .some(b => typeof b.opcode === 'string' && b.opcode.startsWith(`${id}_`)));
        return loaded.find(used) || loaded[0] || null;
    }

    /**
     * Connect the program's LEGO extension to the scene's hub, exactly as a person would connect it to a
     * real one — the extension's own connect (its block's function), over whatever transport it is set to
     * (Web Bluetooth, Scratch Link) — with connectVirtualHub choosing this hub. scratch-vm's own boost and
     * wedo2 connect through the runtime's peripheral scan, as the connection dialog does.
     */
    async connectRadioHub (hub, id, isCurrent, onSelected) {
        const vm = this.props.vm;
        const prim = name => vm.runtime._primitives[`${id}_${name}`];
        const stock = id === 'boost' || id === 'wedo2';
        let connecting = false;
        let failure = null;
        const onList = list => {
            const first = Object.keys(list || {})[0];
            if (!first || connecting || !isCurrent()) return;
            connecting = true;
            try { vm.connectPeripheral(id, first); }
            catch (error) { failure = {error}; }
        };
        const connected = () => {
            if (!isCurrent()) throw new DOMException('The Lab connection was superseded.', 'AbortError');
            if (failure) throw failure.error;
            return Boolean(stock ? vm.getPeripheralIsConnected(id) : prim('isConnected')?.({}));
        };
        try {
            await this.lib.connectVirtualHub({host: window, extensionId: id, hubState: hub, timeoutMs: 15000, connected,
                disconnect: () => (stock ? vm.disconnectPeripheral(id) : prim('disconnect')?.({})),
                onSelected,
                connect: () => {
                    if (!stock) return prim('connect')({});
                    vm.runtime.on('PERIPHERAL_LIST_UPDATE', onList);
                    // Let the connection poll cover device discovery too.
                    vm.scanForPeripheral(id);
                }});
        } finally {
            if (stock) vm.runtime.removeListener('PERIPHERAL_LIST_UPDATE', onList);
        }
    }

    /** Run for a radio hub: the program's extension connects to it, then the green flag. */
    async runRadioHub (hub, {greenFlag = true} = {}) {
        const vm = this.props.vm;
        const runtime = vm?.runtime;
        const {session} = this;
        if (this.disposed || !session || this.state.programLoading) return;
        const request = this.runConnection = {};
        const ownsRun = () => !this.disposed && this.props.vm === vm && vm?.runtime === runtime &&
            this.session === session && this.runConnection === request && this.radioHub() === hub;
        const current = () => ownsRun() && this.state.status === 'running' &&
            !this.state.manualOverride && !this.state.programLoading;
        if (!ownsRun()) return;
        this.stopClock();
        if (!ownsRun()) return;
        // A fast virtual connection can resolve before React flushes setState.
        // Commit Run first; an intervening Stop or replacement still wins.
        await new Promise(resolve => this.setState(state =>
            ownsRun() && !state.manualOverride && !state.programLoading ? {status: 'running', message: ''} : null, resolve));
        if (!current()) return;
        const id = this.hubExtension(hub);
        if (!id) {
            this.startClock();
            if (!current()) return;
            const none = this.t('noProgramHub', {extensions: (HUB_EXTENSIONS[hub.protocol] || []).join(', ')});
            this.setState({info: this.shippedModel()?.example ? `${none} ${this.text.exampleOffer}` : none});
            return;
        }
        this.setState({info: ''});
        if (!current()) return;
        const peripherals = new Set();
        const radio = this.radioConnection = {vm, disconnect: () => {
            for (const peripheral of peripherals) peripheral.dispose();
            peripherals.clear();
        }};
        try {
            await this.connectLegacy(vm, () => this.connectRadioHub(hub, id, current, peripheral => peripherals.add(peripheral)), current, radio);
        } catch (error) {
            if (!current()) return;
            this.setState({status: 'paused', message: this.t('connectFailed', {error: error?.message || String(error)})});
            return;
        }
        if (current()) {
            this.startClock();
            if (greenFlag && current()) vm.greenFlag();
        }
    }

    componentDidUpdate (prevProps, prevState) {
        if (prevProps.vm !== this.props.vm || (this.runtimeBinding && this.runtimeBinding.runtime !== this.props.vm?.runtime)) {
            this.changeRuntime(prevProps.vm);
        }
        if (this.driveHold && !this.matchesDrive(this.driveHold)) this.releaseDriveInput();
        if (this.state.manualOverride && !this.manualControlsActive()) this.setManualOverride(false);
        // The main menus reflect commands, selection and UI toggles, never the
        // physics frame/readings counters. Re-read guards at each menu click.
        const fields = ['mode', 'status', 'programLoading', 'editorTick', 'selection', 'placing',
            'gizmoMode', 'hidden', 'editGroup', 'pick', 'showPorts', 'showMotion', 'showSensors',
            'readings', 'measurementsOpen', 'showStats', 'challengesOpen', 'drawer', 'paletteOpen',
            'propsDocked', 'propsOpen', 'paneWidth', 'coarse', 'modelFile', 'view3d'];
        if (prevProps.isVisible !== this.props.isVisible || prevProps.locale !== this.props.locale ||
            fields.some(field => prevState[field] !== this.state[field])) notifyEditorMenuActions();
    }

    editorMenuActions () {
        // An arena dock can mount this component too. Only the explicitly
        // visible full Robot tab with the current undo surface owns commands.
        if (!this._menuMounted || this.props.isVisible !== true || getUndoState().surface !== 'robots') return null;
        const actions = {};
        const add = (item, location, submenu = '') => {
            if (!item || typeof item.run !== 'function' || item.id === 'undo' || item.id === 'redo') return;
            actions[item.id] = {label: item.label, location, submenu, enabled: !item.disabled, run: item.run,
                ...(item.kind === 'switch' ? {checked: item.pressed === true} : {})};
        };
        for (const group of this.toolbarGroups()) {
            for (const item of group.items) add(item, 'edit', group.label);
        }
        for (const item of this.fileActions()) add(item, 'file');
        return actions;
    }

    componentWillUnmount () {
        if (this.unmounting || this.disposed) return;
        this.unmounting = true;
        const errors = [];
        const attempt = cleanup => {
            try { cleanup(); } catch (error) { errors.push(error); }
        };
        window.removeEventListener(CAMERA_PREFERENCES_EVENT, this.onCameraPreferences);
        window.removeEventListener('blur', this.onDriveBlur);
        window.removeEventListener('pointerup', this.onDrivePointerEnd, true);
        window.removeEventListener('pointercancel', this.onDrivePointerEnd, true);
        document.removeEventListener('visibilitychange', this.onDriveVisibility);
        window.removeEventListener(ROBOT_LAB_EVENTS.open, this.openRequestedCodeExample);
        window.removeEventListener(ROBOT_LAB_EVENTS.runCode, this.runRequestedCode);
        this._menuMounted = false;
        attempt(() => this.unregisterMenu?.());
        // Flush the last Build edit before handing control to another pane.
        attempt(() => this.onBundleCollect());
        if (this.session && (this.state.status === 'running' || this.state.status === 'stopping')) {
            attempt(() => this.pause());
        }
        window.removeEventListener('bw-project-bundle-collect', this.onBundleCollect);
        window.removeEventListener('bw-project-bundle-loaded', this.onBundleLoaded);
        window.removeEventListener('pointerdown', this.onOutsidePress, true);
        attempt(() => this.resizer?.disconnect());
        attempt(() => this.coarseQuery?.removeEventListener?.('change', this.onPointerKind));
        this.disposed = true;
        attempt(() => this.shippedRequest?.abort());
        attempt(() => this.programRequest?.abort());
        cancelAnimationFrame(this.raf);
        attempt(() => this.teardown());
        const connections = this.connections;
        this.connections = null;
        if (connections) attempt(() => this.observeConnection(() => connections.dispose()));
        attempt(() => this.teardownEditor());
        for (const key of ['unregisterBle', 'unregisterBt']) {
            const unregister = this[key];
            this[key] = null;
            attempt(() => unregister?.());
        }
        const {physics} = this;
        this.physics = null;
        attempt(() => physics?.terminate());
        attempt(() => this.releaseRuntime(this.runtimeBinding));
        if (window.__bwSimLab?._pane === this) {
            delete window.__bwSimLab;
            attempt(() => window.dispatchEvent(new CustomEvent(ROBOT_LAB_EVENTS.owner, {detail: {active: false}})));
        }
        if (errors.length) throw new AggregateError(errors, 'Robot Lab pane cleanup failed.');
    }

    teardownEditor () {
        const {unregisterUndo, unsubscribeInsight, editView, thumbs} = this;
        clearTimeout(this.insightTimer);
        this.unregisterUndo = null;
        this.unsubscribeInsight = null;
        this.editView = null;
        this.editor = null;
        this.editorDrawn = false;
        this.thumbs = null;
        const errors = [];
        const attempt = cleanup => {
            try { cleanup(); } catch (error) { errors.push(error); }
        };
        attempt(() => unregisterUndo?.());
        attempt(() => unsubscribeInsight?.());
        if (editView) { try { editView.dispose(); } catch { /* a lost context may already be gone */ } }
        if (!this.disposed) attempt(() => this.setState({editGroup: null, pick: null, measurement: null, shortcuts: false}));
        // The pictures stay drawn (part-thumbnails.js keeps them); only the renderer goes.
        if (thumbs) { try { thumbs.dispose(); } catch { /* a lost context may already be gone */ } }
        attempt(() => this.cancelCataloguePreviews());
        this.thumbQueue.clear();
        this.thumbRestores = new Set();
        if (errors.length) throw new AggregateError(errors, 'Robot Lab editor cleanup failed.');
    }

    /** Build mode: the current model (or an empty one) in the editor. */
    async enterBuild () {
        const {createEditor, createEditorView3D, createPartThumbnails, fetchModelDrawing, parseLDConfig, CATALOG, DEFAULT_COLOR} = this.lib;
        const model = this.session ? this.session.model : {version: 1, parts: []};
        this.shippedRequest?.abort();
        this.shippedRequest = null;
        this.programRequest?.abort();
        this.programRequest = null;
        const token = this.loadToken = {};
        const current = () => !this.disposed && this.loadToken === token &&
            this.shippedRequest === null && this.state.mode === 'build';
        this.pause();
        this.teardown();
        this.teardownEditor();
        this.setState({mode: 'build', status: 'loading', programLoading: false, message: '', placing: null, selection: [],
            buildStatus: {kind: 'idle'}, gizmoMode: 'move', portPicker: null});
        // Any palette part may be placed: the whole catalogue (its second piece is fetched the first
        // time Build opens, sim-lab.js loadFullCatalog), then its geometry, once.
        let read;
        try {
            await this.lib.loadFullCatalog();
            if (!current()) return;
            if (!this.catalogFiles) {
                const catalog = await fetchBuildLDraw([...CATALOG.keys()]);
                if (!current()) return;
                this.catalogFiles = catalog;
            }
            ({read} = this.catalogFiles);
            // Embedded parts and cable decoration take precedence over catalogue files.
            if (model.decor || model.files) {
                const drawing = await fetchModelDrawing({parts: [], decor: model.decor, files: model.files});
                if (!current()) return;
                const catalogRead = read;
                read = path => drawing.read(path) ?? catalogRead(path);
            }
        } catch (error) {
            if (current()) this.setState({status: 'failed', message: this.t('failed', {error: error.message})});
            return;
        }
        this.editor = createEditor({model, catalog: CATALOG});
        const colors = parseLDConfig(read('ldconfig.ldr'));
        try {
            this.editView = createEditorView3D({container: this.box.current, read, colors,
                catalog: CATALOG, editor: this.editor,
                // A port picker belongs to the one part it was opened for.
                onSelect: selection => this.setState(s => ({selection,
                    portPicker: s.portPicker && selection.includes(s.portPicker.id) ? s.portPicker : null})),
                onChange: (model, info) => this.setState(s => ({editorTick: s.editorTick + 1,
                    recent: info && info.placed ? this.lib.pushRecent(s.recent, info.placed) : s.recent})),
                onStatus: buildStatus => this.setState({buildStatus}),
                // A part dragged out of the palette drawer: the drawer steps aside while it is carried.
                onTool: placing => this.setState({placing, paletteDragging: Boolean(placing && this.editView?.draggingFromPalette)}),
                onMode: gizmoMode => this.setState({gizmoMode}),
                portLabel: item => this.portLabelText(item),
                onPortLabel: (id, rect) => this.openPortPicker(id, rect),
                onViewState: view => this.onEditorViewState(view),
                onColorPicked: color => this.pickColour(color),
                measureLabel: m => fillText(this.etext.measureLabel, {ldu: this.decimal(m.ldu), studs: this.decimal(m.studs), mm: this.decimal(m.mm)}),
                onShortcuts: () => this.setState({shortcuts: true}),
                onHold: hold => this.setState({hold}),
                onAnnounce: info => this.setState({announce: this.announceText(info)}),
                transformPreviewTitle: this.text.st.transformPreviewTitle,
                transformPreviewLabel: m => fillText(this.text.st.transformPreview, {x: this.decimal(m.deltaMm[0]), y: this.decimal(m.deltaMm[1]), z: this.decimal(m.deltaMm[2]), deg: this.decimal(m.angleDegrees), distance: this.decimal(m.distanceMm)}),
                viewCubeLabels: this.etext.connect.cube});
            this.editView.setGrid(this.state.grid);
            this.colors = colors;
            const palette = this.lib.colorPalette(colors);
            this.palette = {...palette, byCode: new Map([...palette.common, ...palette.more].map(c => [c.code, c]))};
            this.editView.setPlaceColor(this.state.placeColor ?? DEFAULT_COLOR);
            this.editView.setHidden(this.storedHidden());
            // Only stock parts can reuse pictures across library versions. Read the stored IDs
            // once, outside the per-tile visibility and image lookups.
            this.catalogueThumbParts = new Set((this.lib.catalogueParts?.() || []).map(entry => entry.part));
            const stockColors = read('ldconfig.ldr') === this.catalogFiles.read('ldconfig.ldr');
            this.thumbs = createPartThumbnails({
                read: this.catalogFiles.read, colors, color: DEFAULT_COLOR,
                persistent: part => stockColors && !this.catalogueThumbParts.has(part)
            });
            this.editView.setOverlay({ports: this.state.showPorts, motion: this.state.showMotion});
            this.unsubscribeInsight = this.editor.subscribe(() => {
                this.scheduleInsight();
                notifyUndoState();
            });
            // Menu-bar Undo / Redo / History (lib/global-undo.js) while this editor is built.
            if (this.unregisterUndo) this.unregisterUndo();
            this.unregisterUndo = registerUndoSurface('robots', {
                label: 'Robot Lab',
                canUndo: () => !!this.editor?.canUndo,
                canRedo: () => !!this.editor?.canRedo,
                depth: () => ({undo: this.editor?.undoDepth || 0, redo: this.editor?.redoDepth || 0}),
                steps: () => this.editor?.historyLabels || null,
                undo: () => {
                    if (!this.editor?.canUndo || !this.editView) return false;
                    this.editView.undo();
                    return true;
                },
                redo: () => {
                    if (!this.editor?.canRedo || !this.editView) return false;
                    this.editView.redo();
                    return true;
                }
            });
            if (this.props.isVisible !== false) activateUndoSurface('robots');
            this.runInsight();
        } catch (error) {
            this.setState({status: 'failed', message: this.t('noWebgl', {error: error.message})});
            return;
        }
        this.setState({status: 'ready'});
        if (this.coachDue()) this.setState({coach: 0});
    }

    /**
     * Whether the coach marks show now: the first time Build opens on this device. An automated browser
     * (navigator.webdriver: the browser gates) gets them only when its URL asks (?bwCoach=1), so the
     * card never covers what another gate clicks.
     */
    coachDue () {
        try {
            const automated = typeof navigator !== 'undefined' && navigator.webdriver;
            if (automated && !/[?&]bwCoach=1\b/.test(window.location.search)) return false;
            return localStorage.getItem(COACH_KEY) !== '1';
        } catch {
            return true; // no storage (a private window): show them, they cannot be remembered
        }
    }

    /** The coach marks are put away for good on this device. */
    coachDone () {
        this.setState({coach: null});
        try { localStorage.setItem(COACH_KEY, '1'); } catch { /* private window: this session only */ }
        this.editView?.canvas.focus();
    }

    /** Hidden parts (ids) kept for this browser session. */
    storedHidden () {
        try {
            const ids = JSON.parse(sessionStorage.getItem(HIDDEN_STORAGE_KEY) || '[]');
            return Array.isArray(ids) ? ids.filter(id => typeof id === 'string') : [];
        } catch {
            return [];
        }
    }

    /** The build view's hidden parts, edited group, picking tool or measurement changed. */
    onEditorViewState ({hidden, group, pick, measure}) {
        this.setState({hidden, editGroup: group, pick, measurement: measure});
        try {
            sessionStorage.setItem(HIDDEN_STORAGE_KEY, JSON.stringify(hidden));
        } catch { /* storage off: hidden only until the pane closes */ }
    }

    /** An LDraw colour's name: German for the common palette, else LDConfig's English name. */
    colourName (code) {
        const own = this.etext.colourNames && this.etext.colourNames[code];
        if (own) return own;
        const c = this.colors && this.colors.get(code);
        return c ? c.name.replace(/_/g, ' ') : String(code);
    }

    /** The colour picker (or the eyedropper): new parts get this colour, and a selection is painted with it. */
    pickColour (color) {
        this.setState({placeColor: color});
        if (!this.editView) return;
        this.editView.setPlaceColor(color);
        if (this.editView.selection.length) this.editView.paint(color);
        this.setState(s => ({editorTick: s.editorTick + 1}));
    }

    /** Build: recompile shortly after the last edit (a drag is many edits). */
    scheduleInsight () {
        clearTimeout(this.insightTimer);
        this.insightTimer = setTimeout(() => this.runInsight(), INSIGHT_DEBOUNCE_MS);
    }

    /** Build: compile the editor's model; list its issues and redraw the motion overlay. */
    runInsight () {
        if (!this.editor || !this.lib) return;
        const result = this.lib.modelInsight(this.editor.model, this.lib.CATALOG);
        this.lastInsight = {ms: result.ms, parts: this.editor.model.parts.length};
        this.editView?.setMotion({joints: result.joints, gears: result.gears, tints: result.tints.parts});
        this.setState({issues: result.issues, blockers: result.blockers});
    }

    /** The accessible name of a port badge. */
    portLabelText (item) {
        const part = this.partName(item.part);
        return item.port ? fillText(this.itext.portLabel, {part, port: item.port}) : fillText(this.itext.portLabelNone, {part});
    }

    /** Build: a port badge was clicked — select its part and offer the ports next to the badge. */
    openPortPicker (id, rect) {
        if (!this.editView) return;
        this.editView.select([id]);
        const wrap = this.viewWrap.current?.getBoundingClientRect();
        const left = wrap ? Math.max(0, rect.left - wrap.left) : 0;
        const top = wrap ? rect.bottom - wrap.top + 4 : 0;
        this.setState({portPicker: {id, left, top}});
    }

    pickPort (id, port) {
        if (!this.editor) return;
        const placed = this.editor.model.parts.find(part => part.id === id);
        if (!placed) return;
        const previous = placed.port;
        const address = port && previous && typeof previous === 'object' ? {...previous, port} : port || null;
        this.editor.apply({type: 'setPort', id, port: address});
        this.setState(s => ({portPicker: null, editorTick: s.editorTick + 1}));
    }

    setOverlay (change) {
        this.setState(change, () => {
            const shown = {ports: this.state.showPorts, motion: this.state.showMotion};
            this.editView?.setOverlay(shown);
            this.view?.setOverlay?.(shown);
            this.view?.setSensors?.(this.sensorRays(), this.state.showSensors);
        });
    }

    /** The parts an issue names, shown: selected and framed in Build, pulsing in Simulate. */
    focusIssue (issue) {
        const ids = issue.parts || [];
        if (!ids.length) return;
        if (this.editView) {
            this.editView.select(ids);
            this.editView.fitSelection();
        } else if (this.view?.highlight) {
            this.view.highlight(ids, HIGHLIGHT_MS);
        }
    }

    /** A placed part's name in the learner's language, from its id in the model on show. */
    partNameById (id) {
        const model = this.editor ? this.editor.model : this.session?.model;
        // The editor's model is frozen: its id map is built once (lib partsByIdOf), not a scan per issue.
        const placed = model && (Object.isFrozen(model.parts) ? this.lib.partsByIdOf(model).get(id) : model.parts.find(p => p.id === id));
        return placed ? this.partName(placed.part) : fillText(this.itext.part, {id});
    }

    /** Freeze committed samples before a synchronous save; retain at most four pane models. */
    rememberMeasurementHistory () {
        if (!this.measurementContext) return;
        if (this.measurementControlPair) {
            const packet = restoreControlPair(this.measurementControlPair, {...this.measurementContext, definitions: this.measurements}).packet;
            this.measurementExperiments.set(this.measurementContext.modelSha256, packet);
            return;
        }
        const wasActive = this.measurementRecording.snapshot().active;
        this.measurementRecording.stop('model-or-project-save');
        this.measurementRevision++;
        if (wasActive) this.setState(s => ({measurementTick: s.measurementTick + 1}));
        const packet = this.measurementRecording.exportExperiments({...this.measurementContext, selection: this.measurementSelection ||
            this.measurementRecording.selectionFor(this.opened?.text || '', this.measurementContext.modelSha256)});
        const key = this.measurementContext.modelSha256;
        if (!packet.runs.length) { this.measurementExperiments.delete(key); return; }
        if (!this.measurementExperiments.has(key) && this.measurementExperiments.size >= 4) {
            throw new Error('Four model histories are retained. Export or clear a recording before adding another.');
        }
        this.measurementExperiments.set(key, packet);
    }

    /** Current project model, or undefined while a model is not yet admitted. */
    currentRecord () {
        if (!this.lib) return undefined;
        const model = this.editor ? this.editor.model : this.session?.model;
        if (!model) return undefined;
        // The name is written into the text's `0 Name:` line; one the record could not
        // keep would make the reopened text differ, so such a name is not used at all.
        const name = isStorableName(this.state.modelFile) ? this.state.modelFile : 'my-model.ldr';
        this.rememberMeasurementHistory();
        const context = measurementModelContext(model, this.opened?.text || '', this.lib.serializeModel);
        return simLabRecordFromText(this.lib.serializeModel(model, {name, title: MODEL_TITLE, precision: 12}),
            {name, mat: this.state.mat, measurements: this.measurements, experiments: this.measurementExperiments.get(context.modelSha256)});
    }

    /** Before a save reads the bundle's keys: write the model the pane shows. */
    onBundleCollect (event) {
        try {
            const record = this.currentRecord();
            if (record === undefined) return;
            if (record) localStorage.setItem(SIM_LAB_STORAGE_KEY, JSON.stringify(record));
            else localStorage.removeItem(SIM_LAB_STORAGE_KEY);
            if (!clearSimLabSaveFailure()) throw new Error('Recording storage could not confirm the save');
            if (this.measurementSaveError && this.state.message === this.measurementSaveError) this.setState({message: ''});
            this.measurementSaveError = null;
        } catch (error) {
            const message = this.locale === 'de' ? `Robot-Lab-Modell und Messreihen konnten nicht gespeichert werden. CSV exportieren oder Messreihen löschen und erneut versuchen. ${error.message}` :
                `Robot Lab model and recordings could not be saved. Export CSV or clear recordings, then try again. ${error.message}`;
            refuseSimLabSave(message);
            this.measurementSaveError = message;
            this.setState({message});
            event?.detail?.refuseSimLabSave?.(message);
        }
    }

    /** A project was opened: its model (or none) is in storage now. */
    async onBundleLoaded (event) {
        const outcome = event && event.detail && event.detail.outcome;
        if (outcome !== 'loaded' && outcome !== 'legacy') return;
        // Mount reads storage itself once the chunk is in.
        if (!this.lib || this.disposed) return;
        this.shippedRequest?.abort();
        this.programRequest?.abort();
        this.shippedRequest = null;
        this.programRequest = null;
        this.loadToken = {};
        this.routeRequest = null;
        this.toolbarStarting = null;
        this.endChallenge();
        if (this.state.status === 'running') this.pause();
        this.firmwareControl = null;
        if (this.editor || this.state.mode === 'build') this.teardownEditor();
        // The bundle has already committed the new project's storage. Stop showing or collecting the old scene.
        this.teardown({keepRenderer: true});
        this.firmware = null;
        this.opened = null;
        this.lastText = null;
        this.clearReplay();
        this.measurementSaveError = null;
        this.setState({status: 'loading', mode: 'simulate', modelFile: null, shipped: null, mat: null, route: 'scratch',
            placing: null, selection: [], instructions: null, examplesOpen: false, examplesLesson: false,
            lessonKey: null, challengesOpen: false, message: '', info: '', issues: [], blockers: [],
            programLoading: false, runNeedsProgram: false, manualOverride: false, portPicker: null,
            simMs: 0, rtf: null, view3d: 'loading'});
        this.measurementModels.clear();
        this.measurementExperiments.clear();
        this.measurementControlPair = null;
        this.measurementRecording = createMeasurementRecorder();
        this.measurementContext = null;
        this.measurementSelection = null;
        this.measurementReader = null;
        this.measurementPreviewReader = null;
        this.measurementPreview = null;
        this.measurementRows = [];
        this.measurementRowsTime = null;
        this.measurementSampleTime = null;
        this.measurements = [];
        await this.openStored();
    }

    /** Open the project's model, or the default model when the project has none. */
    async openStored () {
        if (this.disposed || !this.lib) return;
        const restore = this.storedRestore = {};
        const vm = this.props?.vm;
        const pendingSave = simLabSaveFailure();
        let stored;
        try {
            stored = readSimLabStorage(localStorage.getItem(SIM_LAB_STORAGE_KEY));
        } catch (error) {
            stored = {record: null, refusals: [{severity: 'warning', code: 'project-model-unreadable',
                message: this.t('storedModelUnavailable', {error: error?.message || String(error)})}]};
        }
        const {record, refusals} = stored;
        let mat = record?.mat || null;
        if (mat && this.lib.MATS?.some(entry => entry.id === mat) === false) {
            refusals.push({severity: 'warning', code: 'project-mat-unavailable', message: this.t('storedMatUnavailable', {mat})});
            mat = null;
        }
        const opening = record ?
            this.openText(record.ldraw, record.name || 'my-model.ldr', null,
                {mat, route: 'scratch', measurements: record.measurements, experiments: record.experiments}) :
            this.openShipped(modelKey(this.lib.MODELS[0]), {mat, route: 'scratch'});
        // A shipped load gets its scene token later, after fetching; its request owns both stages.
        const {loadToken, shippedRequest} = this;
        const current = () => !this.disposed && this.storedRestore === restore && this.props?.vm === vm &&
            this.shippedRequest === shippedRequest && !shippedRequest?.signal?.aborted && (!record || this.loadToken === loadToken);
        let admitted;
        try {
            admitted = await opening;
        } catch (error) {
            if (!current()) return;
            admitted = false;
            this.setState({status: 'failed', message: this.t('failed', {error: error?.message || String(error)})});
        }
        if (!current()) return;
        if (record && admitted !== false) this.lastText = record.ldraw;
        if (refusals.length && (!record || admitted !== false)) {
            this.setState(s => current() ? {issues: [...refusals, ...s.issues]} : null);
        }
        if (admitted !== false && pendingSave && simLabSaveFailure() === pendingSave) {
            this.measurementSaveError = pendingSave;
            this.setState(() => current() && simLabSaveFailure() === pendingSave ? {message: pendingSave} : null);
        }
    }

    /** Back to simulation: compile what was built. */
    async exitBuild () {
        const {editor, opened} = this;
        const {shipped} = this.state;
        const options = {measurements: this.measurements, openInSimulate: true};
        if (editor) {
            const name = isStorableName(this.state.modelFile) ? this.state.modelFile : 'my-model.ldr';
            let text;
            try {
                text = this.lib.serializeModel(editor.model, {name, title: MODEL_TITLE, precision: 12});
            } catch (error) {
                this.setState({message: this.t('failed', {error: error?.message || String(error)})});
                return;
            }
            const opening = this.openText(text, name, null, options);
            const {loadToken, shippedRequest} = this;
            const admitted = await opening;
            if (admitted !== false && !this.disposed && this.loadToken === loadToken &&
                this.shippedRequest === shippedRequest) this.lastText = text;
        } else if (opened) {
            await this.openText(opened.text, opened.name, shipped, options);
        } else {
            this.setState({mode: 'simulate', placing: null, selection: []});
            await this.openStored();
        }
    }

    /** "Save as…": the model on show (built or simulated) as a .ldr, .mpd or .io file (lib/bw-sim/model/model-file.js). */
    async saveAs (format) {
        this.setState({menu: null});
        const model = this.editor ? this.editor.model : this.session?.model;
        if (!model || !this.lib || this.disposed) return;
        const request = this.modelSaveRequest = {};
        const {editor, session, loadToken} = this;
        const vm = this.props?.vm;
        const current = () => !this.disposed && this.modelSaveRequest === request && this.props?.vm === vm &&
            this.editor === editor && this.session === session && this.loadToken === loadToken;
        const name = isStorableName(this.state.modelFile) ? this.state.modelFile : 'my-model.ldr';
        // The model's own author line (an imported model's stays: Brickwright would make it one of ours).
        const author = model.attribution?.author ||
            /^[ \t]*0[ \t]+Author:[ \t]*([^\r\n]+)$/im.exec(this.opened?.text || '')?.[1]?.trim();
        try {
            const {data, filename, mime} = await this.lib.saveModelFile(model, format, {name, title: MODEL_TITLE, ...(author ? {author} : {})});
            if (current()) {
                await downloadBlob(filename, new Blob([data], {type: mime}), {allowBrowserShare: false, isCurrent: current});
            }
        } catch (error) {
            if (current()) {
                this.setState({message: this.t('saveModelFailed', {error: error?.message || String(error)})});
            }
        }
    }

    /**
     * Puts the VM on the session's clock (sim-clock.js). Not for the firmware route: its emulated
     * hub runs the program and paces the scene itself (routes/renode-lockstep).
     */
    startClock () {
        const {session, runConnection} = this;
        const vm = this.props.vm;
        const runtime = vm?.runtime;
        if (this.disposed || !session || session.lockstep || !runtime || this.clockInert) return;
        // The VM can step and pause before the pane gets an animation frame.
        this.record(true);
        if (this.disposed || this.session !== session || this.props.vm !== vm || vm.runtime !== runtime ||
            this.runConnection !== runConnection) return;
        if (!this.clock) this.clock = new this.lib.SimLabClock({paceNominal: true});
        this.clock.timeScale = this.timeScale || 1;
        this.clock.install(runtime, session);
    }

    /** Back to wall time (Pause, a new model, the pane closing). */
    stopClock () {
        if (this.clock) this.clock.uninstall();
    }

    releaseView (keepRenderer = false) {
        const {view, viewRenderer: renderer} = this;
        this.view = null;
        this.viewRenderer = null;
        if (view) { try { view.dispose(); } catch { /* a lost context may already be gone */ } }
        if (!renderer) return;
        const errors = [];
        try { renderer.domElement.remove(); } catch (error) { errors.push(error); }
        let lost = false;
        try { lost = renderer.getContext().isContextLost(); } catch (error) { errors.push(error); }
        if (keepRenderer && !lost && !errors.length && !this.viewRenderer) {
            this.viewRenderer = renderer;
            return;
        }
        try { renderer.dispose(); } catch (error) { errors.push(error); }
        if (!lost) {
            try { renderer.forceContextLoss(); } catch (error) { errors.push(error); }
        }
        if (errors.length) throw new AggregateError(errors, 'Robot Lab renderer cleanup failed.');
    }

    teardown ({preserveProgram = false, keepRenderer = false} = {}) {
        const {session, unsubscribeDrawing, unregisterBt, connections} = this;
        this.session = null;
        this.unsubscribeDrawing = null;
        this.unregisterBt = null;
        this.manualPolicy = null;
        this.runConnection = null;
        const firmware = this.firmwareOpening ?? this.firmware;
        this.firmwareOpening = null;
        this.firmware = null;
        if (firmware) {
            const retirement = this.firmwareRetirement = Promise.resolve(firmware).then(route => route?.driver.end(), () => {});
            const release = () => {
                if (this.firmwareRetirement === retirement) this.firmwareRetirement = null;
            };
            retirement.then(release, release);
        }
        const errors = [];
        const attempt = cleanup => {
            try { cleanup(); } catch (error) { errors.push(error); }
        };
        attempt(() => this.manualJogs.clear());
        attempt(() => this.stopDrive());
        attempt(() => this.releaseRadioConnection());
        if (connections) attempt(() => this.observeConnection(() => connections.setScene(null, {preserveProgram}), session));
        if (unregisterBt) attempt(() => this.observeConnection(unregisterBt, session));
        attempt(() => this.stopClock());
        attempt(() => unsubscribeDrawing?.());
        attempt(() => this.releaseView(keepRenderer));
        attempt(() => session?.dispose());
        if (!this.session) attempt(() => this.api?.sessionChanged());
        if (errors.length) throw new AggregateError(errors, 'Robot Lab model cleanup failed.');
    }

    /** Opens a MODELS entry by its key (`id`, else its file): one model file may be listed twice, with different examples. */
    async openShipped (key, {includeProgram = false, updateTitle = false, preserveProgram = false, preserveRcxProgram = false,
        mat, route, openInSimulate = false, challengeRequest, measurements,
        request = new AbortController(), handoff} = {}) {
        if (this.disposed || request.signal.aborted || handoff?.isCurrent() === false ||
            (challengeRequest && this.challengeStart !== challengeRequest)) return;
        const entry = this.lib.MODELS.find(m => modelKey(m) === key);
        if (!entry) return false;
        if (entry.blocked) {
            this.setState({message: entry.intro?.[this.locale] || entry.intro?.en || this.text.failed});
            return false;
        }
        const vm = this.props?.vm;
        const runtime = vm?.runtime;
        const previous = this.shippedRequest;
        const programToCancel = this.programRequest;
        this.shippedRequest = request;
        this.programRequest = null;
        const file = entry.file;
        const {signal} = request;
        const sameProject = () => this.props?.vm === vm && vm?.runtime === runtime;
        const ownsScene = () => !this.disposed && !signal.aborted && this.shippedRequest === request;
        const current = () => ownsScene() && sameProject() && handoff?.isCurrent() !== false &&
            (!challengeRequest || this.challengeStart === challengeRequest);
        if (previous !== request) previous?.abort();
        programToCancel?.abort();
        if (!current()) return false;
        if (!this.programRequest) this.setState({programLoading: false});
        if (!current()) return false;
        let text;
        let preparedProgram;
        const blocksExample = includeProgram && entry.example?.endsWith('.blocks.json');
        const target = blocksExample ? vm?.editingTarget : null;
        try {
            const response = await fetch(`${this.lib.MODELS_BASE}${file}`, {signal});
            if (!current()) return;
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            text = await response.text();
            if (!current()) return;
            if (includeProgram && entry.example) {
                const program = await fetch(`${this.lib.PROGRAMS_BASE}${entry.example}`, {signal});
                if (!current()) return;
                if (!program.ok) throw new Error(`${entry.example}: HTTP ${program.status}`);
                const code = await program.text();
                if (!current()) return;
                if (!code.trim()) throw new Error(this.text.exampleEmpty);
                let blocks;
                if (blocksExample) {
                    try {
                        blocks = JSON.parse(code);
                    } catch (error) {
                        throw new Error(this.text.exampleInvalidBlocks, {cause: error});
                    }
                    const entries = blocks?.blocks && typeof blocks.blocks === 'object' ? Object.values(blocks.blocks) : [];
                    if (!entries.length || entries.some(block => typeof block?.opcode !== 'string' || !block.opcode) ||
                        (blocks.extensions != null && (!Array.isArray(blocks.extensions) ||
                            blocks.extensions.some(id => typeof id !== 'string' || !id)))) {
                        throw new Error(this.text.exampleInvalidBlocks);
                    }
                    if (!target || vm.editingTarget !== target) throw new Error(this.text.exampleSpriteChanged);
                }
                preparedProgram = {code, blocks, target};
            }
        } catch (error) {
            if (!current()) return;
            const message = this.t('failed', {error: error?.message || String(error)});
            this.setState(this.editor || this.session ? {message} : {status: 'failed', message});
            return false;
        }
        if (!current()) return;
        // A dropdown selection loads its program automatically, just like the
        // gallery. Prepare its mat first, so importing Blocks cannot trigger a
        // second model build and replace the worker after it appeared ready.
        const modelMat = mat === undefined && includeProgram ? entry.mat || undefined : mat;
        const admitted = await this.openText(text, file, key,
            {programLoading: Boolean(includeProgram && entry.example), preserveProgram, shippedRequest: request,
                ...(handoff && {handoff}),
                ...(preserveRcxProgram ? {preserveRcxProgram} : {}),
                ...(challengeRequest && {challengeRequest}),
                ...(measurements === undefined ? {} : {measurements}),
                ...(route === undefined ? {} : {route}),
                ...(modelMat === undefined ? {} : {mat: modelMat}), ...(openInSimulate ? {openInSimulate} : {})});
        if (admitted === false) return false;
        if (!ownsScene()) {
            if (!this.disposed && signal.aborted && this.shippedRequest === request && sameProject() &&
                !this.programRequest && includeProgram && entry.example) this.setState({programLoading: false});
            return;
        }
        if (this.state.status === 'failed') return;
        if (!sameProject()) {
            if (includeProgram && entry.example) this.setState({programLoading: false});
            return false;
        }
        if (includeProgram && entry.example) {
            if (!current()) { this.setState({programLoading: false}); return false; }
            const program = new AbortController();
            const cancelProgram = () => {
                program.abort();
                if (!this.disposed && this.shippedRequest === request && sameProject() && this.programRequest === program) {
                    this.setState({programLoading: false});
                }
            };
            signal.addEventListener('abort', cancelProgram, {once: true});
            if (signal.aborted) cancelProgram();
            try {
                if (!await this.loadExample({handoff, preparedProgram, request: program})) return false;
            } finally {
                signal.removeEventListener('abort', cancelProgram);
            }
        }
        if (!current()) return;
        if (updateTitle) this.props.onSetProjectTitle?.(entry.title[this.locale] || entry.title.en);
        // A model that comes with an example offers it while the Code tab has no SPIKE program.
        if (current()) this.setState({...(this.state.lessonKey ? {lessonKey: key} : {}),
            ...(!includeProgram ? {info: this.shippedModel()?.example && !this.spikeLoaded() ? this.withIntro(this.text.exampleOffer) : ''} : {})});
    }

    /** The gallery uses the same model/program loaders as the dropdown and example button. */
    async openGalleryExample (key, includeProgram, request = new AbortController(), {closeGallery = true, handoff} = {}) {
        if (this.disposed || request.signal.aborted || handoff?.isCurrent() === false) return false;
        const vm = this.props?.vm;
        const entry = this.lib.MODELS.find(m => modelKey(m) === key);
        if (!entry) throw new Error(this.text.failed);
        if (entry.blocked) throw new Error(entry.intro?.[this.locale] || entry.intro?.en || this.text.failed);
        const runtime = vm?.runtime;
        const previous = this.shippedRequest;
        const programToCancel = this.programRequest;
        this.shippedRequest = request;
        const current = () => !this.disposed && !request.signal.aborted && this.shippedRequest === request &&
            this.props?.vm === vm && vm?.runtime === runtime && handoff?.isCurrent() !== false;
        try {
            if (previous !== request) previous?.abort();
            programToCancel?.abort();
            if (!current()) return false;
            await new Promise(resolve => this.setState({message: ''}, resolve));
            if (!current()) return false;
            const opened = await this.openShipped(key, {includeProgram, updateTitle: true, mat: entry.mat || null,
                openInSimulate: true, request, ...(handoff && {handoff, route: 'scratch'})});
            if (!current()) return false;
            await new Promise(resolve => this.setState({}, resolve));
            if (!current()) return false;
            if (!this.session || this.state.status === 'failed' || opened === false) {
                throw new Error(this.state.message || this.text.failed);
            }
            if (closeGallery) this.closeExamples();
            return true;
        } catch (error) {
            if (!current()) return false;
            throw error;
        }
    }

    closeExamples () {
        const {examplesOpen, examplesLesson} = this.state;
        if (!examplesOpen && !examplesLesson) return;
        this.setState({examplesOpen: false, examplesLesson: false}, () => {
            if (examplesOpen) this.root.current?.querySelector('[data-testid="bw-sim-lab-examples"]')?.focus();
        });
    }

    /**
     * The dropdown opens a model with its program. The current robot stays usable until both files are
     * here, but Run waits: it would start the robot the user has just replaced, and lose that start.
     */
    async openSelectedModel (key) {
        const request = new AbortController();
        this.setState({modelOpening: request});
        try {
            return await this.openShipped(key, {includeProgram: true, updateTitle: true, request});
        } finally {
            if (!this.disposed) {
                this.setState(state => (state.modelOpening === request ? {modelOpening: null} : null));
            }
        }
    }

    openExamples () {
        if (this.state.status === 'running') this.pause();
        this.setState(({examplesLesson}) => ({examplesOpen: true, examplesLesson: false, menu: null,
            ...(examplesLesson ? {lessonKey: null} : {})}));
    }

    closeLesson () {
        if (this.state.examplesLesson) {
            this.setState({lessonKey: null, examplesLesson: false, examplesOpen: true});
            return;
        }
        this.setState({lessonKey: null}, () => (this.root.current?.querySelector('[data-testid="bw-sim-lab-lesson"]') ||
            this.root.current?.querySelector('[data-testid="bw-sim-lab-examples"]'))?.focus());
    }

    /** The MODELS entry of the model on show, or null for a built or imported one. */
    shippedModel () {
        return this.lib?.MODELS.find(m => modelKey(m) === this.state.shipped) || null;
    }

    /** Controls follow the saved assembly, without assigning gallery identity or loading a program. */
    manualControlPolicy () {
        return this.manualPolicy?.session === this.session ? this.manualPolicy : {available: false, manualJog: null};
    }

    resolveManualControlPolicy (model, text) {
        try {
            // Do not recognize an import after the parser refused additional geometry or malformed input.
            if (this.lib.parseModel(text).refusals.length) return {available: true, manualJog: null};
            if (!this.manualPolicyResolver) this.manualPolicyResolver = createManualPolicyResolver({
                models: this.lib.MODELS, referenceDigests: manualPolicyIndex
            });
            return {available: true, manualJog: this.manualPolicyResolver(model)};
        } catch {
            // Invalid policy data keeps continuous controls unavailable.
            return {available: false, manualJog: null};
        }
    }

    /** A shipped model's own short story (MODELS `intro`, EN/DE) before `text`, when it has one. */
    withIntro (text) {
        const intro = this.shippedModel()?.intro;
        return intro ? `${intro[this.locale] || intro.en} ${text}` : text;
    }

    /**
     * The model's example program (static/sim-lab/programs/, DEVICE SPIKE text) into the
     * Code tab, built into blocks as the arena's reference solutions are; the robot goes
     * onto the mat the program is written for.
     */
    async loadExample ({onlyIfEmpty = false, onReady, handoff, preparedProgram, request = new AbortController()} = {}) {
        const entry = this.shippedModel();
        if (this.disposed || request.signal.aborted || !entry?.example || handoff?.isCurrent() === false) return false;
        const vm = this.props?.vm;
        const runtime = vm?.runtime;
        const previous = this.programRequest;
        this.programRequest = request;
        const {loadToken, shippedRequest} = this;
        const {signal} = request;
        const sameProject = () => this.props?.vm === vm && vm?.runtime === runtime;
        const matchesEntry = () => !this.disposed && !signal.aborted && this.programRequest === request &&
            sameProject() && this.shippedModel() === entry && handoff?.isCurrent() !== false;
        const current = () => matchesEntry() &&
            this.loadToken === loadToken && this.shippedRequest === shippedRequest;
        const fail = error => {
            if (current()) {
                const detail = typeof error === 'string' ? error : error?.message;
                this.setState({programLoading: false, message: this.t('exampleFailed', {error: detail || this.text.exampleFailedUnknown})});
            }
            return false;
        };
        const blocksExample = entry.example.endsWith('.blocks.json');
        const target = blocksExample ? preparedProgram?.target ?? vm?.editingTarget : null;
        signal.addEventListener('abort', () => {
            if (!this.disposed && this.programRequest === request && sameProject()) {
                this.setState({programLoading: false});
            }
        }, {once: true});
        previous?.abort();
        if (!current()) return false;
        this.setState({programLoading: true});
        if (!current()) return false;
        let code = preparedProgram?.code;
        try {
            if (code === undefined) {
                const response = await fetch(`${this.lib.PROGRAMS_BASE}${entry.example}`, {signal});
                if (!current()) return false;
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                code = await response.text();
            }
        } catch (error) {
            return fail(error);
        }
        if (!current()) return false;
        if (!code.trim()) return fail(this.text.exampleEmpty);
        if (onlyIfEmpty && !this.blankProgramWorkspace()) {
            this.setState({programLoading: false, runNeedsProgram: true});
            return false;
        }
        if (this.state.status === 'running') this.pause({programRequest: request});
        if (!current()) return false;
        const publishSource = async lang => {
            let cancel;
            try {
                return await new Promise((resolve, reject) => {
                    if (!current()) return resolve(false);
                    cancel = () => resolve(false);
                    signal.addEventListener('abort', cancel, {once: true});
                    window.dispatchEvent(new CustomEvent('bw-load-pseudocode', {
                        detail: {code, lang, device: handoff?.device, source: `sim-lab:${entry.file}`, signal, isCurrent: current,
                            applySource: handoff?.applySource, onComplete: result => {
                                if (!current() || result?.cancelled) resolve(false);
                                else if (result?.ok === true) resolve(true);
                                else reject(new Error(result?.message || this.text.exampleFailedUnknown));
                            }}
                    }));
                });
            } finally {
                if (cancel) signal.removeEventListener('abort', cancel);
            }
        };
        try {
            let loaded;
            if (blocksExample) loaded = await this.loadBlocksExample(code, current, target, preparedProgram?.blocks);
            else if (entry.example.endsWith('.nqc')) {
                loaded = await this.loadRcxExample(code, current, handoff && (() => publishSource('nqc')));
            } else loaded = await publishSource();
            if (!loaded) {
                if (current()) this.setState({programLoading: false});
                return false;
            }
        } catch (error) {
            return fail(error);
        }
        if (!current()) return false;
        if (entry.mat && this.state.mat !== entry.mat) {
            try {
                if (!await this.setMat(entry.mat, {programRequest: request})) {
                    if (matchesEntry()) this.setState({programLoading: false});
                    return false;
                }
            } catch (error) {
                if (matchesEntry()) this.setState({programLoading: false, message: this.t('failed', {
                    error: error?.message || String(error)
                })});
                return false;
            }
        }
        if (!matchesEntry()) return false;
        const {session, loadToken: readyToken, shippedRequest: readyModel} = this;
        await new Promise(resolve => this.setState({programLoading: false,
            info: this.text.exampleGoal[entry.example] || this.withIntro(this.text.exampleLoaded)}, resolve));
        if (!matchesEntry() || this.session !== session || this.loadToken !== readyToken ||
            this.shippedRequest !== readyModel) return false;
        onReady?.({session, loadToken: readyToken, shippedRequest: readyModel, programRequest: request});
        return true;
    }

    /**
     * "Open…": an LDraw, BrickLink Studio or LEGO Digital Designer file, turned into LDraw
     * text (lib/bw-sim/model/model-file.js). A file that cannot be opened at all leaves the
     * model on show as it is and says why; what the import left out joins the model's notes.
     */
    async openImported (event) {
        const f = event.target.files?.[0];
        event.target.value = '';
        if (!f || this.disposed) return;
        const vm = this.props?.vm;
        const runtime = vm?.runtime;
        const previous = this.shippedRequest;
        const programToCancel = this.programRequest;
        const request = this.shippedRequest = new AbortController();
        this.programRequest = null;
        const current = () => !this.disposed && !request.signal.aborted && this.shippedRequest === request &&
            this.props?.vm === vm && vm?.runtime === runtime;
        previous?.abort();
        programToCancel?.abort();
        if (!current()) return;
        if (programToCancel && !this.programRequest) this.setState({programLoading: false});
        if (!current()) return;
        try {
            const bytes = new Uint8Array(await f.arrayBuffer());
            if (!current()) return;
            let ldconfig = '';
            if (/\.lxf$/i.test(f.name)) {
                const closure = await this.lib.fetchLDrawClosure([], {withConfig: true});
                if (!current()) return;
                ldconfig = closure.read('ldconfig.ldr') || '';
            }
            // An LDD file names its parts by design number: those the catalogue lacks are derived first, so
            // the import can place them by their connections (lib/bw-sim/model/ldd-snap.js).
            const prepareCatalog = parts => current() ?
                this.lib.catalogFor(parts.map(p => `1 16 0 0 0 1 0 0 0 1 0 0 0 1 ${p}`).join('\n')) : undefined;
            const opened = await this.lib.openModelFile(f.name, bytes, {ldconfig, title: MODEL_TITLE, catalog: this.lib.CATALOG, prepareCatalog});
            if (!current()) return;
            const opening = this.openText(opened.text, opened.name, null, {shippedRequest: request, openInSimulate: true});
            const token = this.loadToken;
            const admitted = await opening;
            const ownsScene = () => current() && token === this.loadToken;
            if (admitted === false || !ownsScene()) return;
            this.lastText = opened.text;
            if (opened.refusals.length) {
                this.setState(state => ownsScene() ? {issues: this.lib.mergeImportIssues(opened.refusals, state.issues)} : null);
            }
        } catch (error) {
            if (!current()) return;
            const reason = this.text.fileErrors[error?.code] || error?.message || String(error);
            this.setState({message: this.t('fileFailed', {name: f.name, error: reason})});
        }
    }

    async openText (text, name, shipped = null, {programLoading = false, measurements, experiments, preserveProgram = false,
        preserveRcxProgram = false, challengeRequest,
        shippedRequest = null, mat = this.state.mat, openInSimulate = false, route = this.state.route, programRequest, handoff} = {}) {
        if (this.disposed || handoff?.isCurrent() === false || (shippedRequest !== null &&
            (this.shippedRequest !== shippedRequest || shippedRequest.signal?.aborted))) return false;
        if (challengeRequest && this.challengeStart !== challengeRequest) return false;
        const token = this.loadToken = {};
        const vm = this.props?.vm;
        const runtime = vm?.runtime;
        const prepareBeforeReplacing = route !== 'firmware' &&
            Boolean(handoff || ((shippedRequest || challengeRequest) && (this.session || this.editor)));
        let sceneCommitted = false;
        const current = () => !this.disposed && this.loadToken === token && this.shippedRequest === shippedRequest &&
            this.props?.vm === vm && vm?.runtime === runtime && (sceneCommitted ||
                (!shippedRequest?.signal.aborted && handoff?.isCurrent() !== false &&
                    (!challengeRequest || this.challengeStart === challengeRequest)));
        // Publish this inline open before notifying the outgoing requests.
        const previous = this.shippedRequest;
        this.shippedRequest = shippedRequest;
        if (shippedRequest === null) {
            const programToCancel = this.programRequest !== programRequest ? this.programRequest : null;
            if (programToCancel) this.programRequest = null;
            previous?.abort();
            programToCancel?.abort();
            if (!current()) return false;
            if (programToCancel && !this.programRequest) this.setState({programLoading: false});
        }
        if (!current()) return false;
        try { this.rememberMeasurementHistory(); } catch (error) {
            if (current()) this.setState({message: error.message});
            return false;
        }
        if (!current()) return false;
        if (this.opened && this.measurementReader) this.measurementModels.set(this.opened.text, this.measurements);
        const savedMeasurements = measurements === undefined ? this.measurementModels.get(text) : measurements;
        const reportLoadFailure = error => {
            if (current()) this.setState({...(sceneCommitted && {status: 'failed'}),
                programLoading: false, message: this.t('failed', {error: error.message})});
            return false;
        };
        const discardSession = (session, error) => {
            try { session?.dispose(); } catch (cleanupError) {
                error = error ? new AggregateError([error, cleanupError], error.message) : cleanupError;
            }
            return error ? reportLoadFailure(error) : false;
        };
        // A reset or mat change rebuilds the same brick. A new model starts without its predecessor's program.
        const rcxImage = preserveRcxProgram ? this.rcxHub()?.image : null;
        const replaceScene = () => {
            let pauseError;
            if (shippedRequest && this.session && (programLoading || this.state.status === 'running')) {
                try { this.pause(); } catch (error) { pauseError = error; }
            }
            if (!current()) return false;
            sceneCommitted = true;
            this.measurementContext = null;
            this.measurementPreview = null; this.measurementPreviewReader = null; this.measurementReader = null;
            this.measurementRows = []; this.measurementSampleTime = null; this.measurementRowsTime = null;
            this.clearReplay();
            try { this.teardown({preserveProgram, keepRenderer: true}); }
            catch (error) {
                const failure = pauseError ? new AggregateError([pauseError, error], error.message) : error;
                return reportLoadFailure(failure);
            }
            if (pauseError) return reportLoadFailure(pauseError);
            if (!current()) return false;
            this.setState({status: 'loading', instructions: null, manualOverride: false, programLoading,
                runNeedsProgram: false, message: '', issues: [], blockers: [], simMs: 0, rtf: null, view3d: 'loading'});
            return true;
        };
        if (!prepareBeforeReplacing && !replaceScene()) return false;
        const {SimSession, fetchModelDrawing, createSimRenderer, createSimView3D, CATALOG} = this.lib;
        // The SPIKE firmware route (desktop): the emulated hub starts first; the scene then runs
        // in lockstep with it (lib/bw-sim/routes/renode-lockstep).
        let firmware = null;
        let refusal = null;
        if (route === 'firmware') {
            // The program the emulated hub runs: the Code tab's blocks, compiled by the SPIKE
            // arena's firmware compiler and uploaded before lockstep. A block it cannot express
            // is named in the pane; the route still opens, with no program (the robot stands).
            // The route compiles once state.read shows the image's instruction ABI (ops 7/8 or not).
            try {
                await this.firmwareRetirement;
                if (!current()) return false;
                const opening = this.firmwareOpening = Promise.resolve().then(() => current() ?
                    this.lib.openFirmwareRoute({capabilities: this.renodeCapabilities(), hubState: this.hub,
                        compile: abi => current() ? this.compileFirmware(abi) : {program: null, error: null},
                        onProgramChange: control => this.onFirmwareProgram(control)}) : null);
                try {
                    firmware = await opening;
                } catch (error) {
                    if (this.firmwareOpening === opening) this.firmwareOpening = null;
                    throw error;
                }
                if (!firmware) return false;
                if (!current()) { firmware.driver.end().catch(() => {}); return; }
                refusal = firmware.compiled?.error ?? null;
            } catch (error) {
                if (!current()) return;
                // The packaged runtime has no lockstep/v1: not a failure, an unavailable route.
                if (error.code === 'lockstep-unsupported') {
                    this.setState({status: 'failed', programLoading: false, route: 'scratch', firmwareUnsupported: true, message: this.text.routeUnavailable});
                } else {
                    this.setState({status: 'failed', programLoading: false, message: this.t('firmwareFailed', {error: error.message})});
                }
                return false;
            }
        }
        let result, manualPolicy, insight;
        try {
            // A model naming a part beyond the catalogue's core (sim-lab.js) loads the rest first.
            await this.lib.catalogFor(text);
            if (!current()) { firmware?.driver.end().catch(() => {}); return; }
            let prepared;
            if (prepareBeforeReplacing) {
                // Both scenes would share the hub and a worker that holds one physics world.
                // Validate the new model without touching either before retiring the old scene.
                prepared = this.lib.prepareModel(text, CATALOG, {mat});
                if (!prepared.mechanism) {
                    this.setState({programLoading: false, message: this.t('failed', {
                        error: prepared.issues.at(-1)?.message || ''
                    })});
                    return false;
                }
                if (!current() || !replaceScene()) return false;
            }
            result = await SimSession.fromText(text, {hubState: this.hub, catalog: CATALOG, mat, prepared,
                worker: this.physicsClient(), isCurrent: current, ...(firmware ? {createHub: firmware.createHub} : {})});
            if (result.session && current()) {
                manualPolicy = this.resolveManualControlPolicy(result.model, text);
                if (current()) insight = this.lib.insightOf(result.runModel, result.session.mechanism, CATALOG, result.issues);
            }
        } catch (error) {
            if (result?.session) return discardSession(result.session, error);
            firmware?.driver.end().catch(() => {});
            return reportLoadFailure(error);
        }
        if (!result.session) firmware?.driver.end().catch(() => {});
        if (!current()) { discardSession(result.session); return; }
        const {session, issues, model, runModel} = result;
        if (!session) {
            this.setState({
                ...(sceneCommitted && {status: 'failed', issues, blockers: this.lib.runBlockers(issues, model, CATALOG)}),
                programLoading: false, message: this.t('failed', {error: issues.at(-1)?.message || ''})
            });
            return false;
        }
        if (this.state.challenge) {
            const changedModel = !preserveRcxProgram && this.opened && this.opened.text !== text;
            const changedMat = mat !== this.state.mat &&
                this.lib.CHALLENGES.find(c => c.id === this.state.challenge)?.mat !== (mat || 'plain');
            if (changedModel || changedMat) this.endChallenge({preserveRequest: Boolean(challengeRequest)});
        }
        if (openInSimulate && this.editor && current()) {
            try { this.teardownEditor(); } catch (error) { return discardSession(session, error); }
        }
        if (!current()) { discardSession(session); return; }
        this.opened = {text, name};
        this.session = session;
        this.setState({modelFile: name, shipped, mat, route,
            ...(openInSimulate ? {mode: 'simulate', placing: null, selection: []} : {})});
        if (firmware) {
            this.firmware = firmware;
            if (refusal) this.setState({message: firmwareRefusalSentence(this.locale, refusal)});
        }
        this.manualPolicy = {session, ...manualPolicy};
        this.registerBtBricks();
        if (this.connections) this.observeConnection(() => this.connections.setScene(session, {preserveProgram}));
        this.measurementReader = this.lib.createMeasurementReader(session);
        this.measurementPreviewReader = this.lib.createMeasurementReader(session);
        this.measurements = savedMeasurements === undefined ? this.lib.measurementPresets(session) : measurementDefinitions(savedMeasurements);
        this.measurementRows = this.measurementReader.read(this.measurements);
        this.measurementRowsTime = this.session.time;
        this.measurementContext = measurementModelContext(model, text, this.lib.serializeModel);
        const savedExperiments = experiments === undefined ? this.measurementExperiments.get(this.measurementContext.modelSha256) : experiments;
        this.measurementRecording = createMeasurementRecorder();
        this.measurementControlPair = null;
        let experimentIssue = null;
        try {
            // Historical unavailable values and their original bindings remain data.
            // Live readers still refuse targets that the current compiler cannot resolve.
            if (savedExperiments?.schema === CONTROL_PAIR_SCHEMA) {
                this.measurementControlPair = restoreControlPair(savedExperiments, {...this.measurementContext, definitions: this.measurements}).packet;
            } else this.measurementRecording.restore(savedExperiments, this.measurementContext);
        } catch (error) {
            experimentIssue = {severity: 'warning', code: 'project-experiments-unreadable', message: `Saved recordings were refused: ${error.message}`};
        }
        this.measurementPrecisionEnabled = false;
        this.measurementPrecisionOptions = {mode: 'oscillation', thresholdDegrees: 0};
        this.measurementSelection = experimentIssue ? [] : savedExperiments?.selection || this.measurementRecording.selectionFor(text, this.measurementContext.modelSha256);
        if (rcxImage) this.rcxHub()?.loadProgram(rcxImage);
        if (this.api) this.api.sessionChanged();
        // A scene-specific fallback keeps a healthy worker available for the
        // next model. A failed transport cannot accept any further requests.
        if (session.workerError && this.physics?.failed && !session.lockstep) { this.physics.terminate(); this.physics = false; }
        const viewIsCurrent = () => !this.disposed && token === this.loadToken && this.session === session;
        let view3d = 'webgl';
        try {
            // The parts, the decoration (a cable's segments) and the model's own embedded parts.
            const {read} = await fetchModelDrawing(runModel, {withConfig: true});
            if (!viewIsCurrent()) return;
            // WebKit can retain retired contexts across rapid model swaps. Reuse this pane's canvas.
            this.viewRenderer ||= createSimRenderer();
            this.view = createSimView3D({drawingLabel: this.text.drawingPreview, container: this.box.current,
                renderer: this.viewRenderer, model: runModel, mechanism: session.mechanism, read, catalog: CATALOG});
            if (runModel.drawings?.length || runModel.parts.some(part => part.pen)) {
                this.unsubscribeDrawing = session.onAdvance(() => {
                    if (this.session === session && this.view && this.state.replayAt === null) {
                        this.view.sampleDrawing(session.viewSnapshot());
                    }
                });
            }
            this.view.setMousePreset(this.storedMousePreset());
            this.view.canvas.setAttribute('aria-label', this.t('canvasLabel'));
            this.view.setPorts(insight.ports.map(item => ({...item, label: this.portLabelText(item)})));
            this.view.setMotion({joints: insight.joints, gears: insight.gears, tints: insight.tints.bodies});
            this.view.setOverlay({ports: this.state.showPorts, motion: this.state.showMotion});
            this.view.setSensors(this.sensorRays(), this.state.showSensors);
            const noMeasurements = [];
            const measurementView = this.view;
            const ownsOverlay = () => !this.disposed && this.session === session && this.view === measurementView;
            let lastMeasurements = null;
            measurementView.setMeasurements(() => {
                if (!ownsOverlay() || !this.measurementReader || (this.state.replayAt !== null &&
                    !['running', 'stopping'].includes(this.state.status))) return noMeasurements;
                const saved = this.state.showMeasurements ? this.measurementRows : noMeasurements;
                const preview = this.state.measurementsOpen ? this.measurementPreview : null;
                if (!saved.length && !preview) return noMeasurements;
                const previewTime = preview ? session.time : null;
                const reader = this.measurementPreviewReader;
                const locale = this.locale;
                if (lastMeasurements?.saved === saved && lastMeasurements.preview === preview &&
                    lastMeasurements.previewTime === previewTime && lastMeasurements.reader === reader &&
                    lastMeasurements.locale === locale) return lastMeasurements.rows;
                // The preview uses its own reader and samples at most once per accepted time and draft.
                const draft = preview && reader ? reader.read([preview]) : noMeasurements;
                if (!ownsOverlay() || this.measurementPreviewReader !== reader) return noMeasurements;
                const kinds = measurementWords(locale).kinds;
                const rows = [...saved, ...draft].map(row => row.label === row.kind ? {...row, label: kinds[row.kind]} : row);
                lastMeasurements = {saved, preview, previewTime, reader, locale, rows};
                return rows;
            });
            this.view.render(session.viewSnapshot());
        } catch (error) {
            if (!viewIsCurrent()) return;
            let message = error.message;
            try { this.releaseView(); }
            catch (cleanupError) { message = `${message} (${cleanupError.message})`; }
            if (!viewIsCurrent()) return;
            view3d = 'fallback';
            this.setState({message: this.t('noWebgl', {error: message})});
        }
        if (!viewIsCurrent()) return;
        this.configureMeasurementObservations();
        this.setState({status: 'ready', issues: experimentIssue ? [...issues, experimentIssue] : issues, blockers: insight.blockers, view3d});
    }

    /**
     * One physics worker for every model this pane opens (Jolt loads once), started on
     * first use; null where there are no workers, or once the worker has failed.
     */
    physicsClient () {
        if (this.physics === undefined) this.physics = this.lib.startPhysicsClient();
        return this.physics || null;
    }

    /** In the desktop app (or with injected capabilities): the SPIKE firmware route can be offered. */
    desktop () {
        return Boolean(this.props.renodeCapabilities || (typeof window !== 'undefined' && window.__TAURI_INTERNALS__));
    }

    /** The desktop app's native Renode capabilities (made once), or the injected ones. */
    renodeCapabilities () {
        if (this.props.renodeCapabilities) return this.props.renodeCapabilities;
        if (this._renodeCapabilities === undefined) this._renodeCapabilities = this.lib.desktopRenodeCapabilities(window);
        return this._renodeCapabilities;
    }

    /** Switches the program route and reloads the model on it (the firmware route starts the emulator). */
    setRoute (route) {
        const request = this.routeRequest = {};
        const {shipped, route: previousRoute} = this.state;
        if (route === previousRoute) return;
        const {opened, shippedRequest} = this;
        if (this.state.status === 'running') this.pause();
        if (!opened) { this.setState({route}); return; }
        this.setState({}, () => {
            if (this.disposed || this.routeRequest !== request || this.opened !== opened ||
                this.shippedRequest !== shippedRequest || this.state.route !== previousRoute) return;
            this.openText(opened.text, opened.name, shipped, {route});
        });
    }

    /**
     * The Code tab's program for the firmware route: {program} or {error} (which block, why),
     * for the instruction ABI the open route's image advertised (1 until one has).
     */
    compileFirmware (abi = this.firmware?.abi ?? 1) {
        return this.lib.compileRouteProgram(this.props.vm, {topology: 'default', abi});
    }

    /**
     * Run on the firmware route: the program as it is now (a changed one restarts the
     * emulated hub with it: program packets cannot cross during lockstep), then START.
     */
    async runFirmware () {
        const vm = this.props?.vm;
        const runtime = vm?.runtime;
        if (this.disposed || this.state.route !== 'firmware') return;
        const control = this.firmwareControl = {};
        const ownsCommand = () => !this.disposed && this.firmwareControl === control && this.state.route === 'firmware' &&
            this.props?.vm === vm && vm?.runtime === runtime;
        const {session: initialSession, loadToken: initialLoad, shippedRequest: initialModel} = this;
        const ownsInitialScene = () => ownsCommand() && this.session === initialSession &&
            this.loadToken === initialLoad && this.shippedRequest === initialModel;
        const compiled = this.compileFirmware();
        if (!ownsInitialScene()) return;
        if (compiled.error) {
            this.setState(() => ownsInitialScene() ? {message: firmwareRefusalSentence(this.locale, compiled.error)} : null);
            return;
        }
        const key = JSON.stringify(compiled.program.instructions);
        if (this.firmware?.program?.key !== key) {
            this.setState(() => ownsInitialScene() ? {info: this.text.firmwareReloading} : null);
            const opened = this.opened;
            if (!opened || !ownsInitialScene()) return;
            const opening = this.openText(opened.text, opened.name, this.state.shipped);
            const {loadToken, shippedRequest} = this;
            const admitted = await opening;
            if (admitted === false || !ownsCommand() || this.loadToken !== loadToken || this.shippedRequest !== shippedRequest ||
                this.firmware?.program?.key !== key) return;
        }
        const {session, firmware, shippedRequest, loadToken} = this;
        const program = firmware?.program;
        if (!program) return;
        const current = () => ownsCommand() && this.firmware === firmware && this.session === session &&
            this.shippedRequest === shippedRequest && this.loadToken === loadToken;
        try {
            if (session) this.record(true);
            if (!current()) return;
            this.setState(() => current() ? {status: 'running', info: '', message: ''} : null);
            if (current()) await program.start();
        } catch (error) {
            if (!current()) return;
            this.setState(() => current() ? {status: 'paused', message: this.t('firmwareControlFailed', {
                error: error?.message || String(error)
            })} : null);
        }
    }

    /** Pause on the firmware route: STOP, and the clock runs on until the hub has taken it (the robot brakes). */
    async pauseFirmware () {
        if (this.disposed) return;
        const control = this.firmwareControl = {};
        const {session, firmware, shippedRequest, loadToken} = this;
        const vm = this.props?.vm;
        const runtime = vm?.runtime;
        const current = () => !this.disposed && this.firmwareControl === control && this.firmware === firmware &&
            this.session === session && this.shippedRequest === shippedRequest && this.loadToken === loadToken &&
            this.props?.vm === vm && vm?.runtime === runtime;
        const program = firmware?.program;
        if (!program || (!program.running && program.idle)) {
            this.setState(() => current() ? {status: 'paused'} : null);
            return;
        }
        this.setState(() => current() ? {status: 'stopping'} : null);
        try {
            if (current()) await program.stop();
        } catch (error) {
            if (!current()) return;
            this.setState(() => current() ? {status: 'paused', message: this.t('firmwareControlFailed', {
                error: error?.message || String(error)
            })} : null);
        }
    }

    /** The emulated hub's program changed state (lib/bw-sim/routes/renode-lockstep/program.js onChange). */
    onFirmwareProgram (control) {
        if (this.disposed || this.firmware?.program !== control) return;
        const {session, firmware, firmwareControl} = this;
        const vm = this.props?.vm;
        const runtime = vm?.runtime;
        const {running, idle, failed, stateName, fault} = control;
        this.setState(({status}) => {
            if (this.disposed || this.firmware !== firmware || this.session !== session ||
                this.firmwareControl !== firmwareControl || this.props?.vm !== vm || vm?.runtime !== runtime) return null;
            const settled = !running && idle;
            const active = status === 'running' || status === 'stopping';
            if (failed) return {status: status === 'stopping' || (active && settled) ? 'paused' : status,
                message: this.t('firmwareControlFailed', {error: failed.message})};
            if (stateName === 'fault' && (fault !== null || settled)) return {status: active && settled ? 'paused' : status,
                message: this.t('firmwareFault', {error: fault ?? this.text.exampleFailedUnknown})};
            if (settled && active && (status === 'stopping' || stateName === 'complete' || stateName === 'stopped')) {
                return {status: 'paused'};
            }
            return null;
        });
    }

    frame (now) {
        if (this.disposed) return;
        this.raf = requestAnimationFrame(this.frame);
        const dt = this.last === null ? 0 : Math.min(MAX_FRAME_MS, now - this.last);
        this.last = now;
        const {session, clock, editView} = this;
        const vm = this.props?.vm;
        const runtime = vm?.runtime;
        const current = () => !this.disposed && this.session === session && this.editView === editView &&
            this.props?.vm === vm && vm?.runtime === runtime;
        if (clock?.installed) {
            clock.noteFrame();
            if (!current() || this.clock !== clock) return;
            // An inert VM hook must give way to the pane's wall-time clock.
            if (clock.installed && clock.inert) {
                this.stopClock();
                if (!current() || this.clock !== clock) return;
                this.clockInert = true;
            }
        }
        if (editView) {
            const drawn = editView.render();
            if (!current()) return;
            if (drawn) this.editorDrawn = true;
            else if (this.editorDrawn) this.drawThumbs();
            return;
        }
        if (!session) return;
        if (session.failed && this.state.status !== 'failed') {
            const message = this.t('physicsFailed', {error: session.failed.message});
            this.setState(() => current() ? {status: 'failed', message} : null);
        }
        if (!current()) return;
        // Firmware keeps its clock until STOP settles. The installed VM clock ticks physics itself.
        const advancing = () => !session.failed && (this.state.status === 'running' || this.state.status === 'stopping');
        if (advancing() && this.replay?.session !== session) this.record(true);
        if (!current()) return;
        if (advancing() && dt > 0 && !this.clock?.installed) session.tick(dt * (this.timeScale || 1));
        if (!current()) return;
        // In-thread physics and measurement listeners can synchronously close or replace the scene.
        const simMs = session.time;
        const validTime = Number.isFinite(simMs) && simMs >= 0;
        if (validTime && Math.floor(simMs / 100) !== Math.floor(this.state.simMs / 100)) {
            const measured = session.lockstep ? session.realTimeFactor : this.clock?.installed ? this.clock.realTimeFactor : null;
            this.setState(s => current() ? {simMs, rtf: Number.isFinite(measured) ? measured :
                s.status === 'running' ? null : s.rtf} : null);
        }
        if (!current()) return;
        const active = advancing();
        if (!session.failed) this.record(active);
        if (!current()) return;
        if (this.state.readings && this.api && (active || this.state.replayAt === null)) this.sample(now, active);
        if (!current()) return;
        const {measurementReader: reader, measurements, measurementSampleTime: sampledAt} = this;
        if (validTime && !session.failed && reader && (this.state.measurementsOpen || this.state.showMeasurements) &&
            session.time === simMs && sampledAt !== simMs &&
            (sampledAt === null || !active || Math.abs(simMs - sampledAt) >= 100)) {
            const rows = reader.read(measurements);
            if (!current()) return;
            if (reader === this.measurementReader && measurements === this.measurements && session.time === simMs &&
                this.measurementSampleTime === sampledAt) {
                this.measurementRows = rows;
                this.measurementRowsTime = this.measurementSampleTime = simMs;
                this.setState(s => current() && this.measurementReader === reader && this.measurements === measurements ?
                    {measurementTick: s.measurementTick + 1} : null);
            }
        }
        if (!current()) return;
        if (this.challengeRun && this.state.status === 'running') this.judgeChallenge();
        if (current()) this.renderScene();
    }

    renderScene ({force = false, sampleInk = true} = {}) {
        const {view, session, replay} = this;
        if (this.disposed || !view || !session) return;
        const {replayAt, status} = this.state;
        const replaying = replayAt !== null && status !== 'running' && status !== 'stopping';
        const frame = replaying && replay?.session === session ? replay.frames[replayAt] : null;
        const snapshot = frame?.snapshot ?? session.viewSnapshot();
        if (!this.disposed && this.view === view && this.session === session && this.replay === replay &&
            this.state.replayAt === replayAt && this.state.status === status) {
            view.render(snapshot, {force, replaying, sampleInk: sampleInk && !replaying});
        }
    }

    // ---- Simulate: slow motion, replay, readings, sensor rays --------------------------------

    /** Slow motion: simulated per real time, 1, 1/2 or 1/4 (also the Robot Lab API's setTimeScale). */
    setSpeed (scale) {
        const s = Math.min(4, Math.max(0.05, Number(scale) || 1));
        this.timeScale = s;
        if (this.clock) this.clock.timeScale = s;
        if (this.state.timeScale !== s) this.setState({timeScale: s});
    }

    /** Sample the recent run at simulated-time cadence, keeping the final paused pose too. */
    record (active) {
        const {session} = this;
        if (this.disposed || !session || session.failed) return;
        const t = session.time;
        if (!Number.isFinite(t) || t < 0 || (!active && !this.replay)) return;
        if (!active && this.replay.session !== session) {
            this.clearReplay();
            return;
        }
        const reset = this.replay?.session !== session || t < this.replay.t;
        if (reset) this.replay = {session, frames: [], t, revision: 0};
        const replay = this.replay;
        replay.t = t;
        const {frames} = replay;
        const last = frames.at(-1);
        let removed = 0;
        const appended = !last || (t > last.t && (!active || t - last.t >= REPLAY_STEP_MS));
        if (appended) {
            const {bodyIds, bodies} = session.viewSnapshot();
            if (this.disposed || this.session !== session || this.replay !== replay || replay.t !== t) return;
            // The session replaces the read-only pose buffers on each accepted advance.
            frames.push({t, snapshot: {bodyIds, bodies}});
            while (t - frames[removed].t > REPLAY_MS) removed++;
            removed = Math.max(removed, frames.length - REPLAY_LIMIT);
            if (removed) frames.splice(0, removed);
            replay.revision++;
        }
        const count = frames.length;
        const publishCount = !active ? appended || this.state.replayFrames !== count :
            appended && (replay.revision <= 2 || replay.revision % 15 === 0);
        if (reset || publishCount || (!active && removed) || (active && this.state.replayAt !== null)) {
            this.setState(({replayAt, replayFrames}) => {
                if (this.disposed || this.session !== session || this.replay !== replay) return null;
                // Several tail samples can be queued before React commits. Each trim
                // shifts the cursor left from the previous update's position.
                const index = replayAt === null ? null : Math.max(0, replayAt - removed);
                const selected = reset || active || index === null || index >= count - 1 ? null : index;
                const visibleCount = publishCount || reset || removed || selected !== replayAt ? count : replayFrames;
                return selected === replayAt && visibleCount === replayFrames ? null : {replayAt: selected, replayFrames: visibleCount};
            });
        }
    }

    clearReplay () {
        this.replay = null;
        this.readingsHistory = new Map();
        this.readingsSession = null;
        this.readingsApi = null;
        this.lastReadingsTime = null;
        this.lastReadingsWall = null;
        this.lastSample = null;
        if (this.state.replayAt !== null || this.state.replayFrames) this.setState({replayAt: null, replayFrames: 0});
    }

    /** Record a simulated-time trend and refresh changed paused values without duplicating points. */
    sample (now, active) {
        const {session, api, readingsHistory: previous} = this;
        if (this.disposed || !session || session.failed || !api) return;
        const t = session.time;
        if (!Number.isFinite(t) || t < 0) return;
        const reset = this.readingsSession !== session || this.readingsApi !== api || t < this.lastReadingsTime;
        const history = reset ? new Map() : previous;
        const lastSample = reset ? null : this.lastSample;
        const lastWall = reset ? null : this.lastReadingsWall;
        const append = lastSample === null || t - lastSample >= READINGS_STEP_MS;
        const refresh = !active && (lastWall === null || now < lastWall || now - lastWall >= READINGS_STEP_MS);
        if (!append && !refresh) {
            this.lastReadingsTime = t;
            return;
        }
        const readings = updateReadings(history, api, t, append);
        if (this.disposed || this.session !== session || this.api !== api || session.time !== t ||
            this.readingsHistory !== previous) return;
        this.readingsSession = session;
        this.readingsApi = api;
        this.lastReadingsTime = t;
        this.lastSample = append ? t : lastSample;
        this.lastReadingsWall = now;
        if (reset || readings !== previous) {
            this.readingsHistory = readings;
            this.setState(s => this.session === session && this.api === api && !this.disposed ?
                {readingsTick: s.readingsTick + 1} : null);
        }
    }

    applyMeasurementControlPair (packet) {
        if (this.state.replayAt !== null || this.measurementRecording.snapshot().active || !this.measurementContext) return;
        const admitted = restoreControlPair(packet, {...this.measurementContext, definitions: this.measurements}).packet;
        if (!this.measurementExperiments.has(this.measurementContext.modelSha256) && this.measurementExperiments.size >= 4) throw new Error('Four model histories are retained');
        this.measurementRecording.clear();
        this.measurementControlPair = admitted;
        this.measurementRevision++;
        this.onBundleCollect();
        this.refreshMeasurements();
    }

    clearMeasurementControlPair () {
        this.measurementControlPair = null;
        this.measurementRecording.clear();
        if (this.measurementContext) this.measurementExperiments.delete(this.measurementContext.modelSha256);
        this.measurementRevision++;
        this.onBundleCollect();
        this.refreshMeasurements();
    }

    configureMeasurementObservations () {
        if (!this.session?.setMeasurementObservation) return;
        const byId = new Map(this.measurements.map(d => [d.id, d])), mechanism = this.session.mechanism;
        const joints = this.measurementPrecisionEnabled ? [...new Set((this.measurementSelection || []).map(id => byId.get(id)).filter(d => d?.joint &&
            mechanism.joints.some(j => j.id === d.joint && ['hinge', 'slider'].includes(j.type) && measurementJointBound(mechanism, j, d.binding))).map(d => d.joint))].slice(0, 4) : [];
        this.session.setMeasurementObservation({...this.measurementPrecisionOptions, joints, contacts: this.measurements.some(d => d.kind === 'contact'),
            screws: this.measurements.some(d => d.kind === 'screwSlips' || d.kind === 'screwLoad')});
    }

    changeMeasurements (definitions) {
        this.measurements = measurementDefinitions(definitions);
        if (this.measurementSelection) {
            const ids = new Set(this.measurements.map(definition => definition.id));
            this.measurementSelection = this.measurementSelection.filter(id => ids.has(id));
        }
        this.configureMeasurementObservations();
        this.refreshMeasurements();
        this.onBundleCollect();
    }

    refreshMeasurements () {
        const {session, measurementReader: reader, measurements} = this;
        const current = () => !this.disposed && this.session === session && this.measurementReader === reader &&
            this.measurements === measurements;
        if (!session || this.disposed) return;
        if (reader && !session.failed && Number.isFinite(session.time) && session.time >= 0) {
            const time = session.time;
            const rows = reader.read(measurements);
            if (!current() || session.time !== time) return;
            this.measurementRows = rows;
            this.measurementRowsTime = time;
        }
        this.measurementSampleTime = null;
        this.setState(s => current() ? {measurementTick: s.measurementTick + 1} : null);
        if (current()) this.renderScene({force: true, sampleInk: false});
    }

    /** The Readings panel's rows. */
    readingsRows () {
        const {session, api} = this;
        const replaying = this.state.replayAt !== null && !['running', 'stopping'].includes(this.state.status);
        if (this.disposed || !api || !session || replaying) return {motors: [], sensors: []};
        const history = this.readingsSession === session && this.readingsApi === api ? this.readingsHistory : new Map();
        const T = this.text;
        const motors = api.motors();
        const sensors = api.sensors();
        if (this.disposed || this.session !== session || this.api !== api) return {motors: [], sensors: []};
        return {
            motors: deviceReadingRows(motors, 'motor', history, (_, port) => fillText(T.readingsMotor, {port})),
            sensors: deviceReadingRows(sensors, 'sensor', history,
                (sensor, port) => fillText(T.readingsSensor, {kind: T.kinds[sensor.kind] || sensor.kind, port}))
        };
    }

    /**
     * The sensor rays for the view: each sensor part's probe (PartMeta `probe`, part frame), a distance
     * sensor's as long as it measures (1 cm = 25 LDU; nothing seen: its 2 m range), the others 2 cm.
     */
    sensorRays () {
        const {session, api} = this;
        if (!session || !api || this.disposed) return [];
        const current = () => !this.disposed && this.session === session && this.api === api;
        const model = session.runModel || session.model;
        const byId = new Map(model.parts.map(p => [p.id, p]));
        const out = [];
        for (const x of api.sensors()) {
            const placed = byId.get(x.part);
            const meta = placed && this.lib.CATALOG.get(placed.part);
            const probe = meta && (meta.probe || meta.device?.probe);
            if (!probe || !probe.origin || !probe.direction) continue;
            out.push({id: x.part, origin: probe.origin, direction: probe.direction,
                lengthOf: () => !current() ? 0 : x.kind === 'distance' ? (readDistance(api, x) ?? 200) * 25 : 50});
        }
        return current() ? out : [];
    }

    /** Paused with a recorded run: a slider back through its last seconds (the run goes on from now). */
    renderReplay () {
        const n = this.state.replayFrames;
        const {replay, session} = this;
        const frames = replay?.session === session ? replay?.frames : null;
        if (this.state.mode !== 'simulate' || this.state.status === 'running' || this.state.status === 'stopping' ||
            n < 2 || !frames || frames.length < 2) return null;
        const shown = frames.slice();
        const at = shown[this.state.replayAt] ? this.state.replayAt : shown.length - 1;
        const back = frames[frames.length - 1].t - frames[at].t;
        const T = this.text;
        const timeLabel = at >= frames.length - 1 ? T.replayNow :
            back < 100 ? `−${Math.max(1, Math.round(back))} ms` : `−${(back / 1000).toFixed(1)} s`;
        return (
            <div data-testid="bw-sim-lab-replay" style={{position: 'absolute', left: 8, right: 8, bottom: 8, zIndex: 5, display: 'flex', alignItems: 'center', gap: 8,
                background: 'rgba(255, 255, 255, 0.94)', border: '1px solid #cbd5e1', borderRadius: 8, padding: '4px 10px', fontSize: 12}}>
                <span style={{fontWeight: 600}} title={T.replayHelp}>{T.replay}</span>
                <input type="range" data-testid="bw-sim-lab-replay-slider" aria-label={T.replay} title={T.replayHelp}
                    min={0} max={shown.length - 1} step={1} value={at} aria-valuetext={timeLabel} style={{flex: '1 1 auto'}}
                    onChange={e => {
                        const i = Number(e.target.value);
                        if (!Number.isInteger(i) || i < 0 || i >= shown.length) return;
                        const replayAt = i === shown.length - 1 ? null : Math.max(0, frames.indexOf(shown[i]));
                        this.setState(({status, mode}) => {
                            if (this.disposed || this.session !== session || this.replay !== replay ||
                                mode !== 'simulate' || status === 'running' || status === 'stopping') return null;
                            return {replayAt};
                        });
                    }} />
                <span data-testid="bw-sim-lab-replay-time" style={{fontVariantNumeric: 'tabular-nums', minWidth: 52, textAlign: 'right'}}>
                    {timeLabel}
                </span>
            </div>
        );
    }

    /** Slow motion: an icon and a list (1×, ½×, ¼×). */
    renderSpeed (inMenu) {
        const A = this.ttext.actions;
        const field = this.state.coarse ? {minHeight: 40} : {height: 28};
        return (
            <label title={A.speed} style={{display: 'inline-flex', alignItems: 'center', gap: 4, padding: inMenu ? '0 8px' : '0 4px', fontSize: 12, flex: '0 0 auto'}}>
                <Icon name="speed" />
                {inMenu ? <span style={{flex: '1 1 auto'}}>{A.speed}</span> : null}
                <select data-testid="bw-sim-lab-speed" aria-label={A.speed} value={this.state.timeScale} style={field}
                    onChange={e => this.setSpeed(Number(e.target.value))}>
                    {[0.25, 0.5, 1, 2, 4].map(v => <option key={v} value={v}>{fillText(this.text.speedValue, {n: v === 0.5 ? '½' : v === 0.25 ? '¼' : String(v)})}</option>)}
                </select>
            </label>
        );
    }

    /** The scene's RCX (hubs/rcx/), or null. */
    rcxHub () {
        const h = this.session && this.session.hubs.find(x => x.profile === 'rcx');
        return h ? h.hub : null;
    }

    /**
     * "Robot Lab RCX" as an `rcxDownload` target (lib/rcx/rcx-targets.js): the RCX blocks and the
     * NQC tab send to the scene's RCX once the user picks it below; the IR tower stays the default.
     */
    registerRcxTarget (binding) {
        const {runtime, current} = binding;
        if (!runtime) return;
        const hubFor = () => current() ? this.rcxHub() : null;
        const unregister = this.lib.registerRcxTarget(runtime, this.lib.robotLabRcxTarget(hubFor, {
            onLoaded: (_bytes, hub) => {
                // A download that started the program owns its captured RCX.
                if (hubFor() === hub && hub.status === 'running' && !this.session.lockstep && this.state.status !== 'running') {
                    this.startClock();
                    if (hubFor() === hub) this.setState({status: 'running', info: ''});
                }
            }
        }));
        if (current()) binding.unregisterRcx = unregister;
        else unregister();
    }

    setRcxTarget (id) {
        const runtime = this.props.vm && this.props.vm.runtime;
        if (!runtime) return;
        this.lib.selectRcxTarget(runtime, id);
        this.forceUpdate();
    }

    /** Run with an RCX: its program starts (again) on the Lab's clock. */
    runRcx () {
        const hub = this.rcxHub();
        const {session} = this;
        if (this.disposed || !session || !hub) return;
        const vm = this.props.vm;
        const runtime = vm?.runtime;
        const request = this.runConnection = {};
        const current = () => !this.disposed && this.session === session && this.props.vm === vm &&
            vm?.runtime === runtime && this.rcxHub() === hub && this.runConnection === request;
        this.stopClock();
        if (!current()) return;
        const empty = hub.status === 'empty';
        if (!empty) hub.run();
        if (!current()) return;
        this.startClock();
        this.setState(() => current() ? {status: 'running', info: empty ? this.text.rcxNoProgram : ''} : null);
    }

    /** An NQC example: into the NQC tab, compiled, and downloaded to the Lab's RCX (the target chosen for it). */
    async loadRcxExample (code, current, publishSource, onFailure) {
        if (!current()) return false;
        const runtime = this.props.vm && this.props.vm.runtime;
        const fail = error => {
            if (current()) {
                const detail = typeof error === 'string' ? error : error?.message;
                const message = this.t('rcxFailed', {error: detail || this.text.exampleFailedUnknown});
                this.setState({message});
                onFailure?.(message);
            }
            return false;
        };
        try {
            if (!publishSource) {
                window.dispatchEvent(new CustomEvent('bw-load-pseudocode', {detail: {code, lang: 'nqc', source: 'sim-lab'}}));
            }
            if (!current()) return false;
            if (!runtime || typeof runtime.nqcCompile !== 'function' || typeof runtime.rcxDownload !== 'function') return fail('no NQC compiler');
            const compiled = await runtime.nqcCompile(code, 'RCX2');
            if (!current()) return false;
            if (!compiled.ok) return fail(compiled.log);
            this.lib.selectRcxTarget(runtime, this.lib.ROBOT_LAB_RCX_TARGET);
            if (!current()) return false;
            const sent = await runtime.rcxDownload(compiled.bytes, {target: this.lib.ROBOT_LAB_RCX_TARGET, run: false});
            if (!current()) return false;
            if (!sent.ok) return fail(sent.log);
            return publishSource ? await publishSource() : true;
        } catch (error) {
            return fail(error);
        }
    }

    /** 'ev3' or 'nxt' when the scene's hub is a MINDSTORMS brick its blocks reach over Scratch Link (hubs/ev3, hubs/nxt), else null. */
    btProfile () {
        const h = this.session && this.session.hubs.find(x => x.profile === 'ev3' || x.profile === 'nxt');
        return h ? h.profile : null;
    }

    /**
     * "Virtual EV3" and "Virtual NXT" in the Scratch Link BT-classic registry (lib/virtual-hub/
     * bt-classic-registry.js): while the scene has that brick, an EV3 or NXT extension that looks for
     * a brick over Scratch Link finds the Lab's, and its direct commands drive it.
     */
    registerBtBricks () {
        if (this.unregisterBt || !this.session || this.disposed) return;
        const scene = this.session;
        let active = true;
        const peers = new Set();
        const make = (profile, factory) => {
            const record = scene.hubs.find(item => item.profile === profile);
            const hub = record?.hub;
            const currentHub = () => active && !this.disposed && this.session === scene && !scene._disposed &&
                record && scene.hubs.includes(record) && record.hub === hub && record.profile === profile ? hub : null;
            const peripheral = factory(currentHub);
            return {...peripheral, open: link => {
                if (!currentHub()) throw new DOMException('The Lab Bluetooth brick was replaced.', 'NetworkError');
                const session = factory(currentHub).open(link);
                let live = true;
                let linkClosed = false;
                const owner = {retire: closeLink => {
                    const errors = [];
                    if (live) {
                        live = false;
                        peers.delete(owner);
                        try { session.close?.(); } catch (error) { errors.push(error); }
                    }
                    if (closeLink && !linkClosed) {
                        linkClosed = true;
                        try { link.close(); } catch (error) { errors.push(error); }
                    }
                    if (errors.length) throw new AggregateError(errors, 'Lab Bluetooth peer cleanup failed');
                }};
                peers.add(owner);
                if (!currentHub()) {
                    owner.retire(true);
                    throw new DOMException('The Lab Bluetooth brick was replaced while opening.', 'NetworkError');
                }
                return {
                    receive: bytes => {
                        if (!live) throw new DOMException('The Lab Bluetooth connection is closed.', 'NetworkError');
                        if (!currentHub()) {
                            owner.retire(true);
                            throw new DOMException('The Lab Bluetooth brick was replaced.', 'NetworkError');
                        }
                        return session.receive(bytes);
                    },
                    close: () => owner.retire(false)
                };
            }};
        };
        const unregister = [];
        const release = () => {
            if (!active) return;
            active = false;
            if (this.unregisterBt === release) this.unregisterBt = null;
            const errors = [];
            // Remove discovery first: callbacks from closing a peer cannot
            // reacquire an endpoint being retired or remove a later owner.
            for (const off of unregister) { try { off(); } catch (error) { errors.push(error); } }
            for (const owner of [...peers]) { try { owner.retire(true); } catch (error) { errors.push(error); } }
            if (errors.length) throw new AggregateError(errors, 'Lab Bluetooth retirement failed');
        };
        try {
            for (const [profile, factory] of [['ev3', this.lib.ev3ClassicPeripheral], ['nxt', this.lib.nxtClassicPeripheral]]) {
                if (scene.hubs.some(record => record.profile === profile)) {
                    unregister.push(this.lib.registerVirtualClassicPeripheral(make(profile, factory)));
                }
            }
        } catch (error) {
            try { release(); }
            catch (cleanupError) { throw new AggregateError([error, cleanupError], 'Lab Bluetooth registration and rollback failed'); }
            throw error;
        }
        this.unregisterBt = release;
    }

    /**
     * Run with an EV3 or NXT: the loaded extension (ev3comprehensive or the stock `ev3`; legonxt)
     * connects to the Lab's brick over Scratch Link, then the green flag.
     */
    async runBt ({greenFlag = true} = {}) {
        const profile = this.btProfile();
        const vm = this.props.vm;
        const brick = profile === 'ev3' ? 'EV3' : 'NXT';
        const ids = profile === 'ev3' ? ['ev3comprehensive', 'ev3'] : ['legonxt'];
        const extensionId = ids.find(id => vm && vm.extensionManager && vm.extensionManager.isExtensionLoaded(id));
        const runtime = vm?.runtime;
        const {session} = this;
        if (this.disposed || !session || this.state.programLoading) return;
        const request = this.runConnection = {};
        const ownsRun = () => !this.disposed && this.props.vm === vm && vm?.runtime === runtime &&
            this.session === session && this.runConnection === request && this.btProfile() === profile;
        const current = () => ownsRun() && this.state.status === 'running' &&
            !this.state.manualOverride && !this.state.programLoading;
        if (!ownsRun()) return;
        this.stopClock();
        if (!ownsRun()) return;
        // A fast virtual connection can resolve before React flushes setState.
        // Commit Run first; an intervening Stop or replacement still wins.
        await new Promise(resolve => this.setState(state =>
            ownsRun() && !state.manualOverride && !state.programLoading ? {status: 'running', message: ''} : null, resolve));
        if (!current()) return;
        if (!extensionId) {
            this.startClock();
            if (!current()) return;
            this.setState({info: this.t('noProgramBt', {brick})});
            return;
        }
        this.setState({info: ''});
        if (!current()) return;
        try {
            await this.connectLegacy(vm, () => this.lib.connectVirtualHub({vm, extensionId,
                peripheralId: profile === 'ev3' ? this.lib.EV3_PERIPHERAL_ID : this.lib.NXT_PERIPHERAL_ID}), current);
        } catch (error) {
            // Said, and the world still runs: the program's own connect block may yet reach the brick.
            if (!current()) return;
            this.setState({message: this.t('connectFailed', {error: error.message})});
        }
        if (current()) {
            this.startClock();
            if (greenFlag && current()) vm.greenFlag();
        }
    }

    /** A blocks example (`.blocks.json`: an extension's blocks for a sprite): the extension in, the script onto the editing sprite. */
    async loadBlocksExample (code, current, target, prepared) {
        const vm = this.props.vm;
        const canImport = () => current() && vm.editingTarget === target;
        if (!vm || !target || !canImport()) return false;
        try {
            const example = prepared ?? JSON.parse(code);
            for (const id of example.extensions || []) {
                if (!vm.extensionManager.isExtensionLoaded(id)) await vm.extensionManager.loadExtensionURL(id);
                if (!canImport()) return false;
            }
            await vm.shareBlocksToTarget(this.lib.vmBlocksOf(example.blocks), target.id);
            if (!canImport()) return false;
            vm.emitWorkspaceUpdate();
            return true;
        } catch (error) {
            if (canImport()) {
                const detail = typeof error === 'string' ? error : error?.message;
                this.setState({message: this.t('exampleFailed', {error: detail || this.text.exampleFailedUnknown})});
            }
            return false;
        }
    }

    spikeLoaded () {
        const vm = this.props.vm;
        return Boolean(vm && vm.extensionManager && vm.extensionManager.isExtensionLoaded('spikeprime'));
    }

    hasRobotProgram () {
        const hub = this.rcxHub();
        if (hub) return hub.status !== 'empty';
        const radio = this.radioHub();
        const bt = this.btProfile();
        const extensions = ['robotlab'];
        if (this.spikeScene()) extensions.push('spikeprime');
        if (bt) extensions.push(...(bt === 'ev3' ? ['ev3comprehensive', 'ev3'] : ['legonxt']));
        if (radio) extensions.push(...(HUB_EXTENSIONS[radio.protocol] || []));
        return (this.props.vm?.runtime?.targets || []).some(target =>
            Object.values(target.blocks?._blocks || {}).some(block =>
                extensions.some(extension => block.opcode?.startsWith(`${extension}_`))));
    }

    blankProgramWorkspace () {
        const runtime = this.props.vm?.runtime;
        if (!runtime || runtime.bwPseudocodeSource || runtime.targets.some(target => (target.blocks?.getScripts()?.length ?? 0))) return false;
        try { return !localStorage.getItem('bw-code-autosave'); }
        catch { return false; }
    }

    cancelToolbarStart (preserveProgram) {
        const pending = this.toolbarStarting;
        if (!pending || (preserveProgram && pending.program === preserveProgram)) return;
        this.toolbarStarting = null;
        pending.program.abort();
    }

    /** Run the compiled Code draft on this scene after its hub is ready. */
    runRequestedCode = async event => {
        const detail = event.detail;
        if (event.defaultPrevented || !detail?.onResult || detail.vm !== this.props.vm) return;
        event.preventDefault();
        const {session} = this;
        const current = () => !this.disposed && this.props.vm === detail.vm && this.session === session &&
            robotExampleIsCurrent(detail);
        const entry = this.shippedModel();
        if (!current()) { detail.onResult({ok: false, cancelled: true}); return; }
        let unavailable;
        if (!session || this.state.programLoading || this.state.modelOpening) unavailable = this.text.codeSceneNotReady;
        else if (!entry || modelKey(entry) !== detail.example) unavailable = this.text.codeModelChanged;
        else if (this.state.route !== 'scratch') unavailable = this.text.codeNeedsSimulation;
        if (unavailable) {
            detail.onResult({ok: false, error: unavailable});
            return;
        }
        if (!this.hasRobotProgram()) {
            this.setState({runNeedsProgram: true});
            detail.onResult({ok: false, error: this.text.runNeedsProgram});
            return;
        }
        this.setState({runNeedsProgram: false});
        try {
            await this.run({isCurrent: current});
            if (!current()) detail.onResult({ok: false, cancelled: true});
            else if (this.state.status === 'running') detail.onResult({ok: true});
            else detail.onResult({ok: false, error: this.state.message || this.text.exampleFailedUnknown});
        } catch (error) {
            if (!current()) detail.onResult({ok: false, cancelled: true});
            else detail.onResult({ok: false, error: error?.message || this.text.exampleFailedUnknown});
        }
    };

    /** Toolbar Run can prepare the bundled example in an empty workspace. */
    async runFromToolbar ({loadExample = false} = {}) {
        const {session, shippedRequest} = this;
        if (this.disposed || !session || this.state.programLoading || this.state.modelOpening ||
            this.toolbarStarting?.session === session) return;
        const {vm} = this.props;
        const codeExample = !loadExample && this.state.route === 'scratch' && this.shippedModel();
        if (codeExample && !window.dispatchEvent(new CustomEvent(
            'bw-run-active-code', {cancelable: true, detail: {editor: 'robots', vm, example: modelKey(codeExample)}}
        ))) return;
        const previous = this.toolbarStarting;
        const runtime = vm?.runtime;
        const program = new AbortController();
        const request = this.toolbarStarting = {session, program};
        const ownsStart = () => !this.disposed && !program.signal.aborted && this.toolbarStarting === request &&
            this.props.vm === vm && vm?.runtime === runtime;
        try {
            previous?.program.abort();
            if (!ownsStart() || this.session !== session) return;
            if (!loadExample && (session.lockstep || !this.api?.motors()?.length || this.hasRobotProgram() ||
                this.connections && this.connections.snapshot().route !== 'bluetooth')) {
                this.setState({runNeedsProgram: false});
                if (ownsStart() && this.session === session) await this.run();
                return;
            }
            const entry = this.shippedModel();
            if (!entry?.example || !loadExample && !this.blankProgramWorkspace()) {
                this.setState({runNeedsProgram: true});
                return;
            }
            const current = () => ownsStart() && this.shippedModel() === entry;
            this.setState({runNeedsProgram: false, message: ''});
            if (!current() || this.session !== session) return;
            try {
                let ready;
                const loaded = await this.loadExample({onlyIfEmpty: !loadExample, request: program,
                    onReady: context => { ready = context; }});
                const readyToRun = () => ready && current() && this.session === ready.session &&
                    this.loadToken === ready.loadToken && this.shippedRequest === ready.shippedRequest &&
                    this.programRequest === ready.programRequest;
                if (loaded && readyToRun()) {
                    const hasProgram = this.hasRobotProgram();
                    if (!readyToRun()) return;
                    if (hasProgram) await this.run();
                    else this.setState({runNeedsProgram: true});
                }
            } catch (error) {
                if (current() && this.session === session && this.shippedRequest === shippedRequest)
                    this.setState({programLoading: false, message: this.t('exampleFailed', {error: error.message})});
            }
        } finally {
            if (this.toolbarStarting === request) this.toolbarStarting = null;
        }
    }

    /** As the arena's Start: connect the spikeprime blocks to the shared virtual hub, then green flag. */
    async run ({greenFlag = true, isCurrent: ownsProgram = () => true} = {}) {
        const {session, hub: hubState} = this;
        if (this.disposed || !session || this.state.programLoading) return;
        const {vm} = this.props;
        const runtime = vm?.runtime;
        const request = this.runConnection = {};
        const ownsRun = () => !this.disposed && this.props.vm === vm && vm?.runtime === runtime &&
            this.session === session && this.hub === hubState && this.runConnection === request && ownsProgram();
        if (this.state.manualOverride || this.driveHold) this.setManualOverride(false);
        if (!ownsRun()) return;
        if (session.lockstep) { await this.runFirmware(); return; }
        if (this.connections && this.connections.snapshot().route !== 'bluetooth') {
            // A Robot Lab start block is already executing: only resume its
            // world. A toolbar Run owns a fresh provider/green-flag admission.
            if (!greenFlag) { this.apiEnsureRunning(); return; }
            hubState.setSimulationEnabled(true);
            if (ownsRun()) await this.connectConnection({run: true});
            return;
        }
        if (this.rcxHub()) { this.runRcx(); return; }
        if (this.radioHub()) { await this.runRadioHub(this.radioHub(), {greenFlag}); return; }
        if (this.btProfile()) { await this.runBt({greenFlag}); return; }
        hubState.setSimulationEnabled(true);
        if (!ownsRun()) return;
        // Connecting runs on wall time (its timeouts are the browser's); the program clock goes in
        // just before the green flag, so the program's first `wait` starts on the world's clock.
        this.stopClock();
        if (!ownsRun()) return;
        const current = () => ownsRun() && this.state.status === 'running' &&
            !this.state.manualOverride && !this.state.programLoading;
        // A fast virtual connection can resolve before React flushes setState.
        // Commit Run first; an intervening Stop or replacement still wins.
        await new Promise(resolve => this.setState(state =>
            ownsRun() && !state.manualOverride && !state.programLoading ? {status: 'running', message: ''} : null, resolve));
        if (!current()) return;
        // Without a SPIKE or Robot Lab program the clock still runs (the arrows below drive the
        // motors), but say plainly why nothing moves on its own.
        const spike = this.spikeLoaded();
        if (!spike && !this.robotLabLoaded()) {
            this.startClock();
            if (!current()) return;
            const none = this.spikeScene() ? this.text.noProgram : this.text.noProgramLab;
            this.setState({info: this.shippedModel()?.example ? `${none} ${this.text.exampleOffer}` : none});
            return;
        }
        this.setState({info: ''});
        if (!current()) return;
        // A Robot Lab program alone (robotlab blocks, `lab` words): no hub to connect, the flag starts it.
        if (!spike) {
            this.startClock();
            if (greenFlag && current()) vm.greenFlag();
            return;
        }
        const peripheral = runtime?.peripheralExtensions?.spikeprime;
        try {
            const {connectVirtualSpike} = this.lib;
            await this.connectLegacy(vm, () => connectVirtualSpike({host: window, hubState,
                connected: () => vm.getPeripheralIsConnected('spikeprime'),
                disconnect: () => vm.disconnectPeripheral('spikeprime'),
                connect: async () => {
                    if (typeof peripheral.setMode === 'function') peripheral.setMode('web-ble');
                    await peripheral.scan();
                }}), current);
        } catch (error) {
            if (!current()) return;
            this.setState({status: 'paused', message: this.t('connectFailed', {error: error?.message || String(error)})});
            return;
        }
        if (current()) {
            this.startClock();
            if (greenFlag && current()) vm.greenFlag();
        }
    }
    /** Puts the current model on another mat (its start pose, if the mat has one) and reloads it. */
    async setMat (mat, {programRequest, challengeRequest} = {}) {
        const {session, loadToken, shippedRequest} = this;
        const vm = this.props?.vm;
        const runtime = vm?.runtime;
        if (!session || this.disposed || (challengeRequest && this.challengeStart !== challengeRequest)) return false;
        if (!challengeRequest) this.challengeStart = null;
        const {modelFile, shipped, mat: originalMat} = this.state;
        const request = this.matRequest = {};
        const ownsRequest = () => !this.disposed && this.matRequest === request && this.props?.vm === vm &&
            vm?.runtime === runtime && (!challengeRequest || this.challengeStart === challengeRequest) &&
            (!programRequest || (this.programRequest === programRequest && !programRequest.signal.aborted));
        const current = () => ownsRequest() && this.session === session && this.loadToken === loadToken &&
            this.shippedRequest === shippedRequest && this.state.mat === originalMat;
        const text = this.lib.serializeModel(session.model, {name: modelFile || 'model.ldr', precision: 12});
        if (!current()) return false;
        this.pause({programRequest});
        if (!current()) return false;
        const nextMat = mat || null;
        await new Promise(resolve => this.setState({}, resolve));
        if (!current()) return false;
        // A bundled example owns its mat rebuild and still has to report readiness afterward.
        const opening = this.openText(text, modelFile, shipped, {mat: nextMat, preserveRcxProgram: true,
            ...(programRequest && {programRequest, programLoading: true}), ...(challengeRequest && {challengeRequest})});
        const {loadToken: rebuildToken, shippedRequest: rebuildRequest} = this;
        const admitted = await opening;
        return admitted !== false && ownsRequest() && this.loadToken === rebuildToken && this.shippedRequest === rebuildRequest &&
            this.state.mat === nextMat && this.state.status !== 'failed';
    }

    // ---- Challenges: a goal on a mat, judged while the robot runs (lib/bw-sim/world/challenges.js) ----

    /** Starts a challenge on its mat, the robot back at the start; Run begins it. null: back to the list. */
    async startChallenge (id) {
        if (!id) { this.endChallenge(); return; }
        const challenge = this.lib.CHALLENGES.find(c => c.id === id);
        if (!challenge || !this.session || this.disposed || (this.challengeStart?.id === id && this.challengeStart.pending)) return;
        const vm = this.props?.vm;
        const runtime = vm?.runtime;
        const request = this.challengeStart = {id, pending: true};
        const options = {challengeRequest: request};
        const ownsRequest = () => !this.disposed && this.challengeStart === request &&
            this.props?.vm === vm && vm?.runtime === runtime;
        try {
            const admitted = (this.state.mat || 'plain') === challenge.mat ?
                await this.reset(options) : await this.setMat(challenge.mat, options);
            if (!admitted || !ownsRequest() || !this.session || (this.state.mat || 'plain') !== challenge.mat) return;
            const {session, shippedRequest, loadToken} = this;
            const current = () => ownsRequest() && this.session === session && this.shippedRequest === shippedRequest &&
                this.loadToken === loadToken && (this.state.mat || 'plain') === challenge.mat;
            await new Promise(resolve => this.setState(() => current() ?
                {challenge: id, challengeResult: null, challengesOpen: true} : null, resolve));
            if (current() && this.state.challenge === id) this.armChallenge();
        } catch (error) {
            if (ownsRequest()) this.setState(() => ownsRequest() ?
                {message: this.t('failed', {error: error?.message || String(error)})} : null);
        } finally {
            request.pending = false;
        }
    }

    /** Hide the panel and retire a pending setup without ending an active run. */
    closeChallenges () {
        this.challengeStart = null;
        this.setState({challengesOpen: false});
    }

    /** A fresh judge for the challenge under way (after a start or a Reset: the robot is at the start). */
    armChallenge () {
        const {challenge, mat} = this.state;
        const {session, challengeRun: previous} = this;
        const vm = this.props?.vm;
        const runtime = vm?.runtime;
        if (!challenge || !session || this.disposed) return;
        const run = this.lib.createChallengeRun(challenge);
        if (this.disposed || this.session !== session || this.state.challenge !== challenge || this.state.mat !== mat ||
            this.challengeRun !== previous || this.props?.vm !== vm || vm?.runtime !== runtime || (run.challenge.mat && run.challenge.mat !== (mat || 'plain'))) return;
        this.challengeRun = run;
        this.challengeSession = session;
        this.challengeFrom = null;
        this.challengeLast = null;
        this.setState(() => !this.disposed && this.challengeRun === run && this.session === session &&
            this.props?.vm === vm && vm?.runtime === runtime ? {challengeResult: null} : null);
    }

    endChallenge ({preserveRequest = false} = {}) {
        if (!preserveRequest) this.challengeStart = null;
        this.challengeRun = null;
        this.challengeSession = null;
        this.challengeFrom = null;
        this.challengeLast = null;
        this.setState({challenge: null, challengeResult: null});
    }

    /** What the judge sees: the robot's outline on the floor (its parts' collider corners, metres) and which of the mat's obstacles it touches. */
    challengeObservation (tS) {
        const {api, view} = this;
        if (!api) return null;
        const mat = this.state.mat || 'plain';
        const parts = api.parts();
        const points = parts.flatMap(p => api.partOutline(p.id));
        const touching = {};
        for (const o of this.lib.createMat(mat).obstacles) {
            touching[o.id] = parts.some(p => api.touching(p.id, o.id));
        }
        // What the pens have drawn (view/pen-layer.js), for "Draw a square".
        const drawing = view?.floorPenStrokes() ?? [];
        return {tS, points, touching, drawing};
    }

    judgeChallenge () {
        const {session, api, view} = this;
        const vm = this.props?.vm;
        const runtime = vm?.runtime;
        const t = session?.time;
        let run = this.challengeRun;
        const {challenge, mat, status, replayAt} = this.state || {};
        if (this.disposed || !run || session?.failed || !Number.isFinite(t) || t < 0 || replayAt != null ||
            (run.challenge?.mat && run.challenge.mat !== (mat || 'plain')) ||
            (challenge !== undefined && challenge !== run.challenge?.id)) return;
        const ownsRun = () => !this.disposed && this.session === session && this.challengeRun === run &&
            this.props?.vm === vm && vm?.runtime === runtime && this.state?.challenge === challenge && this.state?.mat === mat;
        const canObserve = () => ownsRun() && !session.failed && this.api === api && this.view === view && session.time === t &&
            this.state?.status === status && this.state?.replayAt == null;
        const sampled = Number.isFinite(this.challengeLast);
        const restarted = (this.challengeSession && this.challengeSession !== session) || (sampled && t < this.challengeLast);
        if (sampled && !restarted && t - this.challengeLast < CHALLENGE_STEP_MS) return;
        const candidate = restarted ? this.lib.createChallengeRun(run.challenge.id) : run;
        if (candidate.result.status !== 'running' || !canObserve()) return;
        const from = !Number.isFinite(this.challengeFrom) || restarted ? t : this.challengeFrom;
        const observation = this.challengeObservation((t - from) / 1000);
        if (!canObserve() || observation == null) return;
        if (restarted) run = this.challengeRun = candidate;
        this.challengeSession = session;
        this.challengeFrom = from;
        this.challengeLast = t;
        const before = run.result;
        const result = run.step(observation);
        if (!canObserve()) return;
        if (restarted || result.status !== before.status || result.progress !== before.progress ||
            Math.round(result.timeS * 10) !== Math.round(before.timeS * 10)) {
            this.setState(() => ownsRun() ? {challengeResult: result} : null);
        }
        if (result.status !== 'running' && ownsRun()) {
            if (result.status === 'done') this.keepBest(run.challenge, result);
            if (ownsRun()) this.pause();
        }
    }

    keepBest (challenge, r) {
        const {betterResult} = this.lib;
        const result = {[challenge.id]: {stars: r.stars, value: r.value}};
        this.setState(({challengeBest}) => ({challengeBest: mergeChallengeBest(betterResult, readBest(), challengeBest, result)}), () => {
            try {
                const best = mergeChallengeBest(betterResult, readBest(), this.state.challengeBest);
                localStorage.setItem(CHALLENGE_BEST_KEY, JSON.stringify(best));
            } catch { /* the current device may block local storage */ }
        });
    }

    /** How a result's measure reads: a time, a gap, an overshoot. */
    measureText (challenge, value) {
        const v = challenge.measure === 'time' ? value.toFixed(1) : String(Math.round(value * 100));
        return fillText(this.text.challengeMeasure[challenge.measure], {v: this.decimal(v)});
    }

    renderChallenges () {
        const T = this.text;
        const mats = new Map(this.lib.MATS.map(m => [m.id, m.title[this.locale] || m.title.en]));
        const list = this.lib.CHALLENGES.map(c => {
            const best = this.state.challengeBest[c.id];
            return {id: c.id, mat: mats.get(c.mat) || c.mat, ...T.challenges[c.id],
                best: best ? {stars: best.stars, text: this.measureText(c, best.value)} : null};
        });
        const challenge = this.state.challenge && this.lib.CHALLENGES.find(c => c.id === this.state.challenge);
        const r = this.state.challengeResult;
        const active = challenge ? {id: challenge.id, result: r, measureText: r && r.status === 'done' ? this.measureText(challenge, r.value) : ''} : null;
        return (
            <SimLabChallenges text={{...T, close: T.readingsClose}} challenges={list} active={active}
                onStart={id => this.startChallenge(id)} onClose={() => this.closeChallenges()} />
        );
    }

    manualControlsActive () {
        return !this.disposed && Boolean(this.session) && !this.session.lockstep &&
            this.props.isVisible !== false && this.state.mode === 'simulate' && this.state.controlsOpen &&
            !this.state.programLoading && this.state.status !== 'loading' && this.state.status !== 'failed';
    }

    drivePorts () {
        if (!this.manualControlsActive() || !this.session.bridge || !this.spikeScene()) return null;
        const {available, manualJog} = this.manualControlPolicy();
        const ports = this.hub.movementPair ?? ['A', 'B'];
        return available && manualDriveAllowed(manualJog, ports) ? ports : null;
    }

    matchesDrive (hold) {
        if (this.session !== hold.session || this.hub !== hold.hub || this.props.vm !== hold.vm) return false;
        const ports = this.drivePorts();
        return ports && hold.ports.every((port, i) => port === ports[i]);
    }

    stopDrive () {
        const hold = this.driveHold;
        this.driveHold = null;
        if (!hold || (hold.session && this.session && hold.session !== this.session && hold.hub === this.hub)) return;
        const errors = [];
        for (const port of hold.ports) {
            try { hold.hub.motors.stop(port); } catch (error) { errors.push(error); }
        }
        if (errors.length) throw new AggregateError(errors, 'Robot Lab drive cleanup failed.');
    }

    releaseDriveInput () {
        const {session} = this;
        try { this.stopDrive(); }
        catch (error) {
            if (!this.disposed && this.session === session) this.setState({message: error.message || String(error)});
        }
    }

    /** Hold-to-drive with the movement pair (left mounted mirrored). */
    drive (direction, owner, speed = this.state.driveSpeed) {
        const factors = {forward: [1, 1], back: [-1, -1], left: [-0.6, 0.6], right: [0.6, -0.6]};
        if (!Object.hasOwn(factors, direction) || !Number.isFinite(speed) || speed < 0 || speed > 100) return false;
        const ports = this.drivePorts();
        if (!ports) return false;
        const {session, hub} = this;
        const request = {session, hub, vm: this.props.vm, ports: [...ports], direction, owner};
        const enablingOverride = !this.state.manualOverride;
        let prior = this.driveHold ?? null;
        const canStart = () => this.matchesDrive(request) && (this.driveHold ?? null) === prior;
        const active = () => {
            if (this.driveHold !== request) return false;
            const matches = this.matchesDrive(request);
            if (this.driveHold !== request) return false;
            if (matches) return true;
            this.stopDrive();
            return false;
        };
        try {
            const [left, right] = request.ports;
            const [l, r] = factors[direction];
            const speeds = [-l * hub.motors.percentToDps(left, speed), r * hub.motors.percentToDps(right, speed)];
            if (!speeds.every(Number.isFinite) || !canStart()) return false;
            if (prior && (enablingOverride || !this.matchesDrive(prior))) {
                this.stopDrive();
                prior = null;
            }
            if (!canStart()) return false;
            if (enablingOverride && this.setManualOverride(true) === false) return false;
            if (!canStart()) return false;

            this.driveHold = request;
            hub.setSimulationEnabled(true);
            if (!active()) return false;
            // Entering override pauses synchronously, before React publishes the new status.
            if (enablingOverride || this.state.status !== 'running') {
                this.startClock();
                if (!active()) return false;
                this.setState({status: 'running'});
            }
            if (!active()) return false;
            hub.motors.runAtSpeed(left, speeds[0]);
            if (!active()) return false;
            hub.motors.runAtSpeed(right, speeds[1]);
            return active();
        } catch (error) {
            const errors = [error];
            if (this.driveHold === request) {
                try { this.stopDrive(); } catch (cleanupError) { errors.push(cleanupError); }
            }
            if (!this.disposed && this.session === session && this.props.vm === request.vm) {
                this.setState({message: errors.map(cause => cause.message || String(cause)).join(' / ')});
            }
            return false;
        }
    }

    onDriveKey (event, down, session) {
        if (this.session !== session) return;
        const key = event.key;
        if (!down && this.driveHold?.owner === key && this.driveHold.session === session) {
            event.preventDefault();
            this.releaseDriveInput();
            return;
        }
        if (event.target?.closest?.('input, select, textarea, [contenteditable="true"]')) return;
        const direction = {ArrowUp: 'forward', ArrowDown: 'back', ArrowLeft: 'left', ArrowRight: 'right'}[key] ||
            ((key === ' ' || key === 'Enter') && event.target?.dataset?.driveDirection);
        if (!direction) return;
        event.preventDefault();
        if (down && !event.repeat) this.drive(direction, key);
    }

    setDriveSpeed (speed) {
        if (!Number.isFinite(speed) || speed < 0 || speed > 100) return;
        const hold = this.driveHold;
        this.setState({driveSpeed: speed});
        if (!hold || this.driveHold !== hold) return;
        if (!this.matchesDrive(hold)) {
            this.releaseDriveInput();
            return;
        }
        this.drive(hold.direction, hold.owner, speed);
    }

    pause ({programRequest} = {}) {
        const {session} = this;
        this.runConnection = null;
        if (this.toolbarStarting) this.cancelToolbarStart(programRequest);
        if (!session || this.session !== session || this.runConnection !== null) return;
        if (this.session.lockstep) { this.pauseFirmware(); return; }
        const rcx = this.rcxHub();
        if (rcx?.status === 'running') rcx.stop();
        if (this.connections && this.connections.snapshot().route !== 'bluetooth') {
            this.disconnectConnection({programRequest});
            return;
        }
        if (this.state.manualOverride || this.driveHold) this.setManualOverride(false);
        // Pause stops the program too (a Robot Lab program's next motor command would run the world again).
        if (this.spikeLoaded() || this.robotLabLoaded() || this.hubExtension() || this.btProfile()) {
            try { this.props.vm.stopAll(); } catch { /* the VM may be mid-load */ }
        }
        this.hub.backend.cancel();
        this.stopClock();
        this.setState({status: 'paused'});
    }

    async reset ({challengeRequest} = {}) {
        const {session, loadToken: previousLoad, shippedRequest: previousModel} = this;
        const vm = this.props?.vm;
        const runtime = vm?.runtime;
        if (!session || this.disposed || (challengeRequest && this.challengeStart !== challengeRequest)) return false;
        if (!challengeRequest) this.challengeStart = null;
        const request = this.resetRequest = {};
        const ownsReset = () => !this.disposed && this.resetRequest === request && this.props?.vm === vm &&
            vm?.runtime === runtime && (!challengeRequest || this.challengeStart === challengeRequest);
        const current = () => ownsReset() && this.session === session &&
            this.loadToken === previousLoad && this.shippedRequest === previousModel;
        if (this.state.status === 'running') this.pause();
        if (!current()) return false;
        this.hub.stopAll?.();
        if (!current()) return false;
        const {modelFile, shipped, challenge} = this.state;
        // The same model in a fresh world keeps its measurements. They are remembered by model text, and
        // a shipped model back from Build is the editor's serialisation, not the file Reset fetches again.
        const options = {preserveRcxProgram: true, ...(challengeRequest && {challengeRequest}),
            ...(this.opened && this.measurementReader ? {measurements: this.measurements} : {})};
        const opening = shipped ? this.openShipped(shipped, options) : this.lastText && this.openText(this.lastText, modelFile, null, options);
        if (!opening) return false;
        const {loadToken, shippedRequest} = this;
        const admitted = await opening;
        if (admitted === false || !ownsReset() || !this.session || this.state.challenge !== challenge || this.state.status === 'failed' ||
            this.shippedRequest !== shippedRequest || (!shipped && this.loadToken !== loadToken)) return false;
        if (!challengeRequest) this.armChallenge();
        return true;
    }

    setManualOverride (enabled) {
        if (enabled && (!this.manualControlsActive() || !this.manualControlPolicy().available || this.state.manualOverride)) return false;
        const {session, api} = this;
        const vm = this.props.vm;
        const current = () => !this.disposed && this.session === session && this.api === api && this.props.vm === vm;
        const errors = [];
        if (enabled) {
            try { this.pause(); } catch (error) { errors.push(error); }
        }
        if (!current()) return false;
        try { this.stopDrive(); } catch (error) { errors.push(error); }
        if (!current()) return false;
        errors.push(...stopMixerMotors(api, current));
        if (!current()) return false;
        this.manualJogs.clear();
        this.setState({manualOverride: enabled && !errors.length, mixer: {session, power: {}},
            ...(errors.length ? {message: errors.map(error => error.message || String(error)).join(' / ')} : {})});
        return !errors.length;
    }

    closeManualControls () {
        const {session} = this;
        try {
            if (this.state.manualOverride) this.setManualOverride(false);
            else this.stopDrive();
        } catch (error) {
            if (this.session === session && !this.disposed) this.setState({message: error.message || String(error)});
        }
        if (this.session === session && !this.disposed) this.setState({controlsOpen: false});
    }

    /** Manual commands are explicitly enabled; their sliders never pretend to be program telemetry. */
    renderBrickButtons () {
        return <SimLabBrickButtons locale={this.locale} api={this.api} scene={this.session}
            disabled={this.state.programLoading}
            onError={error => this.setState({message: error.message})} />;
    }

    /** The program connection: a folded section of Manual controls (no room above the scene). */
    renderConnections () {
        const connection = this.state.connection;
        if (!connection?.routes?.length) return null;
        return <SimLabConnections locale={this.locale} {...connection}
            disabled={this.state.programLoading}
            onHub={hubId => this.selectConnection({hubId, route: 'bluetooth'})}
            onRoute={route => this.selectConnection({route})}
            onConnect={() => this.connectConnection()}
            onDisconnect={() => this.disconnectConnection()} />;
    }

    renderMixer (button, brick) {
        if (!this.api) return null;
        const {session: s, api} = this;
        const vm = this.props.vm;
        const power = this.state.mixer.session === s ? this.state.mixer.power : {};
        const lang = this.locale === 'de' ? 'de' : 'en';
        const {available, manualJog} = this.manualControlPolicy();
        const motors = this.api.motors().map(m => {
            const enc = this.api.encoder(m.id);
            return {id: m.id, port: m.port, hub: m.hub, direct: m.direct,
                hubName: (m.profile && m.profile.name && (m.profile.name[lang] || m.profile.name.en)) || m.hub || '',
                manualJog: manualJog?.[m.port], jogBusy: this.manualJogs.get(m.id)?.session === s,
                angleDeg: enc && enc.ok ? enc.angleDeg : null};
        });
        const current = () => this.manualControlsActive() && this.session === s && this.api === api && this.props.vm === vm;
        const setPower = (id, pct) => {
            if (!current() || !this.state.manualOverride || !Number.isFinite(pct) || Math.abs(pct) > 100) return;
            const motor = this.api.motors().find(m => m.id === id);
            if (!motor?.direct) return;
            // A stale slider event must not bypass a port's finite manual controls.
            const policy = this.manualControlPolicy();
            if (pct !== 0 && (!policy.available || policy.manualJog?.[motor.port] !== undefined)) return;
            const sharedHub = s.hubs?.find(h => h.hub.hubState === this.hub);
            let result;
            try {
                if (sharedHub && motor.hub === sharedHub.id && this.driveHold?.ports.includes(motor.port)) this.stopDrive();
                if (!current() || !this.state.manualOverride) return;
                result = setMixerMotorPower(api, id, pct);
            } catch (error) {
                if (current()) this.setState({message: error.message || String(error)});
                return;
            }
            if (!current() || !result?.ok) return;
            this.manualJogs.delete(id);
            this.setState(st => this.session === s ?
                {mixer: {session: s, power: {...(st.mixer.session === s ? st.mixer.power : {}), [id]: pct}}} : null);
        };
        const jog = (id, direction) => {
            if (!current() || !this.state.manualOverride) return;
            const busy = this.manualJogs.get(id)?.session === s;
            if (busy) return;
            const policy = this.manualControlPolicy();
            if (!policy.available) return;
            const motor = this.api.motors().find(m => m.id === id);
            const limits = policy.manualJog?.[motor?.port];
            const token = {session: s};
            this.manualJogs.set(id, token);
            const refresh = () => {
                if (!this.disposed && this.session === s) this.setState(st => ({mixer: {...st.mixer}}));
            };
            const finished = () => {
                // An interrupted command from an old scene must not unlock a newer command.
                if (this.manualJogs.get(id) !== token) return;
                this.manualJogs.delete(id);
                refresh();
            };
            try {
                const ownsJog = () => current() && this.state.manualOverride && this.manualJogs.get(id) === token;
                const result = setMixerMotorJog(api, id, limits, direction, {enabled: this.state.manualOverride, busy, isCurrent: ownsJog});
                if (!result?.ok) { finished(); return; }
                if (!result.done || typeof result.done.then !== 'function') {
                    // A finite command without completion feedback cannot safely accept another jog.
                    if (ownsJog()) setMixerMotorPower(api, id, 0);
                    finished();
                    return;
                }
                Promise.resolve(result.done).then(finished, finished);
                refresh();
            } catch (error) {
                finished();
                if (current()) this.setState({message: error.message || String(error)});
            }
        };
        return (
            <SimLabMotorMixer motors={motors} power={power} open={this.state.mixerOpen} locale={this.locale} button={button}
                available={available}
                brick={brick || null}
                brickOpen={this.state.brickControlsOpen}
                onBrickToggle={() => this.setState(st => ({brickControlsOpen: !st.brickControlsOpen}))}
                connection={this.renderConnections()}
                connectionOpen={this.state.connectionControlsOpen}
                onConnectionToggle={() => this.setState(st => ({connectionControlsOpen: !st.connectionControlsOpen}))}
                override={this.state.manualOverride} onOverride={enabled => { if (current()) this.setManualOverride(enabled); }}
                drive={available && this.session.bridge && this.spikeScene() && manualDriveAllowed(manualJog, this.hub.movementPair) ? this.renderDrive(button) : null}
                onClose={() => { if (current()) this.closeManualControls(); }}
                onToggle={() => this.setState(st => {
                    try { localStorage.setItem(MIXER_OPEN_KEY, st.mixerOpen ? '0' : '1'); } catch { /* private window: this session only */ }
                    return {mixerOpen: !st.mixerOpen};
                })}
                onPower={setPower} onJog={jog} onStop={id => setPower(id, 0)}
                onStopAll={() => {
                    if (!current()) return;
                    const errors = [];
                    try { this.stopDrive(); } catch (error) { errors.push(error); }
                    if (!current()) return;
                    try { vm.stopAll(); } catch (error) { errors.push(error); }
                    if (!current()) return;
                    errors.push(...stopMixerMotors(api, current));
                    if (!current()) return;
                    this.manualJogs.clear();
                    this.setState({mixer: {session: s, power: {}},
                        ...(errors.length ? {message: errors.map(error => error.message || String(error)).join(' / ')} : {})});
                }} />
        );
    }

    renderDrive (button) {
        const session = this.session;
        const release = event => {
            const owner = this.driveHold?.owner;
            if (this.session === session && owner?.target === event.currentTarget && owner.id === event.pointerId) this.releaseDriveInput();
        };
        const hold = direction => ({
            'data-drive-direction': direction,
            onPointerDown: event => {
                if (this.session !== session || event.button !== 0 || !this.manualControlsActive()) return;
                try { event.currentTarget.setPointerCapture?.(event.pointerId); }
                catch { return; } // The pointer has already ended.
                this.drive(direction, {target: event.currentTarget, id: event.pointerId});
            },
            onPointerUp: release,
            onPointerCancel: release,
            onLostPointerCapture: release,
            onContextMenu: event => event.preventDefault()
        });
        const compact = this.compact();
        const arrow = {...button, minWidth: this.state.coarse ? 48 : 34, fontSize: 15, lineHeight: '18px', userSelect: 'none',
            WebkitUserSelect: 'none', WebkitTouchCallout: 'none', touchAction: 'none', ...(compact ? {padding: '4px 6px', flex: '0 0 auto'} : {})};
        const hub = this.hub.data;
        const ports = [...new Set(this.session.mechanism.joints.filter(j => j.motor).map(j => j.motor.port))].sort();
        const sensorPorts = (this.session.mechanism.sensors || []).map(s => s.port).sort();
        // Each air network's pressure (physics/air.js): a tank that empties as its cylinders move.
        const air = this.session.core && this.session.core.airState ? this.session.core.airState() : [];
        const fmt = s => {
            if (!s) return '–';
            if (s.kind === 'distance') return s.distance < 0 ? '–' : `${s.distance} mm`;
            if (s.kind === 'color') return `${s.color} · ${s.reflection} %`;
            if (s.kind === 'force') return `${s.force} %${s.pressed ? ' ●' : ''}`;
            return s.kind;
        };
        return (
            <div data-testid="bw-sim-lab-drive" tabIndex={0}
                onKeyDown={e => this.onDriveKey(e, true, session)} onKeyUp={e => this.onDriveKey(e, false, session)}
                onBlur={e => {
                    if (this.session === session && typeof this.driveHold?.owner === 'string' &&
                        !e.currentTarget.contains(e.relatedTarget)) this.releaseDriveInput();
                }}
                role="group" aria-label={this.text.drive}
                style={{display: 'flex', alignItems: 'center', flexWrap: 'nowrap', flexShrink: 0, gap: 4, fontSize: 12, minWidth: 0}}>
                {!compact && <span style={{fontWeight: 600}}>{this.text.drive}</span>}
                <button type="button" style={arrow} data-testid="bw-sim-lab-drive-left" aria-label={this.text.left} {...hold('left')}>◀</button>
                <button type="button" style={arrow} data-testid="bw-sim-lab-drive-forward" aria-label={this.text.forward} {...hold('forward')}>▲</button>
                <button type="button" style={arrow} data-testid="bw-sim-lab-drive-back" aria-label={this.text.back} {...hold('back')}>▼</button>
                <button type="button" style={arrow} data-testid="bw-sim-lab-drive-right" aria-label={this.text.right} {...hold('right')}>▶</button>
                <label style={{whiteSpace: 'nowrap', flex: '0 0 auto'}}>{compact ? null : `${this.text.speed} `}
                    <input type="range" min={10} max={100} step={10} value={this.state.driveSpeed} data-testid="bw-sim-lab-drive-speed"
                        aria-label={this.text.speed}
                        onChange={e => { if (this.session === session) this.setDriveSpeed(Number(e.target.value)); }} style={{verticalAlign: 'middle', width: compact ? 64 : 90}} />
                    {' '}{this.state.driveSpeed} %
                </label>
                <span data-testid="bw-sim-lab-readout" title={this.text.driveHelp}
                    style={{color: '#475569', maxWidth: 180, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>
                    {this.text.readout}: {[...ports.map(p => {
                        const position = hub.motors['ABCDEF'.indexOf(p)]?.position;
                        return Number.isFinite(position) ? `${p} ${Math.round(position)}°` : `${p} –`;
                    }), ...sensorPorts.map(p => `${p} ${fmt(hub.sensors['ABCDEF'.indexOf(p)])}`)].join(' · ')}
                    {hub.imu ? ` · yaw ${Math.round(hub.imu.yaw)}°` : ''}
                    {air.length ? ` · ${this.text.air} ${air.map(n => `${Math.round(n.kPa)} kPa`).join(' / ')}` : ''}
                </span>
            </div>
        );
    }

    /** The whole LDraw catalogue's part list, for the palette's "+" (lib/bw-sim/ldraw/ldraw-catalog.js). */
    openCatalogue () {
        return this.lib.ldrawCatalogue().then(catalogue => catalogue.catalog());
    }

    /**
     * Adds a catalogue part: derived (lib/bw-sim/part-meta/catalog-parts.js), its LDraw files joined to
     * the editor's (the view and the palette pictures read from that one map), and armed for placing.
     */
    async addCatalogPart (part) {
        const {editor, editView, catalogFiles} = this;
        const request = this.catalogPartRequest = {};
        // The files join the editor's map before the part joins the catalogue.
        const added = await this.lib.addCatalogPart(part, {into: catalogFiles?.files || null});
        if (!this.disposed && this.catalogFiles === catalogFiles) this.catalogueThumbParts?.add(part);
        if (this.disposed || this.editor !== editor || this.editView !== editView ||
            this.state.mode !== 'build' || this.catalogPartRequest !== request) return added;
        this.requestThumb(part); // its picture, now that its files are here (a draw before them kept none)
        this.editView?.setTool(part);
        this.setState(s => ({placing: part, recent: this.lib.pushRecent(s.recent, part),
            drawer: this.compact() ? false : s.drawer}));
        return added;
    }

    /**
     * A catalogue result's picture: its LDraw files from the catalogue, kept in the editor's map (so
     * adding the part later fetches nothing new), drawn by the palette's renderer. Four at a time.
     */
    cataloguePreview (part) {
        const {thumbs, catalogFiles} = this;
        if (this.disposed || !thumbs || !catalogFiles) return Promise.resolve(null);
        const queue = this.previewQueue || (this.previewQueue = {active: 0, waiting: [], requests: new Map()});
        const key = part.toLowerCase();
        if (queue.requests.has(key)) return queue.requests.get(key);
        const current = () => !this.disposed && this.previewQueue === queue && this.thumbs === thumbs && this.catalogFiles === catalogFiles;
        const options = {transient: true};
        const run = async () => {
            if (!current()) return null;
            const cached = await thumbs.restore(part, undefined, options);
            if (!current()) return null;
            if (cached) return cached;
            await this.lib.ldrawCatalogue();
            if (!current()) return null;
            const closure = await this.lib.fetchLDrawClosure([part]);
            if (!current() || !closure.files.has(`parts/${key}`)) return null;
            for (const [path, text] of closure.files) catalogFiles.files.set(path, text);
            return thumbs.render(part, undefined, options);
        };
        const result = new Promise((resolve, reject) => {
            const job = {
                cancel: () => resolve(null),
                start: () => {
                    queue.active++;
                    run().then(resolve, reject).finally(() => {
                        queue.active--;
                        queue.waiting.shift()?.start();
                    });
                }
            };
            if (queue.active < 4) job.start();
            else queue.waiting.push(job);
        });
        queue.requests.set(key, result);
        const done = () => queue.requests.delete(key);
        result.then(done, done);
        return result;
    }

    /** Settle queued work immediately so a new Build palette has its own available slots. */
    cancelCataloguePreviews () {
        const queue = this.previewQueue;
        this.previewQueue = null;
        for (const job of queue?.waiting.splice(0) || []) job.cancel();
    }

    /** Removes a part added from the catalogue, unless the model in Build uses it. */
    removeCatalogPart (part) {
        const model = this.editor ? this.editor.model : null;
        if (model && model.parts.some(p => p.part === part)) return {ok: false, reason: 'in-use'};
        if (this.state.placing === part) this.editView?.setTool(null);
        this.lib.removeCatalogPart(part);
        this.setState(s => ({recent: s.recent.filter(p => p !== part), placing: s.placing === part ? null : s.placing}));
        return {ok: true};
    }

    /** A palette tile came into view: its picture is drawn in a coming frame. */
    requestThumb (part) {
        const thumbs = this.thumbs;
        const pending = this.thumbRestores;
        if (!thumbs || thumbs.has(part) || pending.has(part) || this.thumbQueue.has(part)) return;
        pending.add(part);
        void Promise.resolve().then(() => thumbs.restore(part)).catch(() => null).then(image => {
            if (this.disposed || this.thumbs !== thumbs) return;
            if (image) this.setState(s => ({thumbTick: s.thumbTick + 1}));
            else this.thumbQueue.add(part);
        }).finally(() => pending.delete(part));
    }

    /** Draws waiting palette pictures for at most a few milliseconds per frame, so opening Build stays smooth. */
    drawThumbs () {
        if (!this.thumbs || !this.thumbQueue.size) return;
        const start = performance.now();
        let painted = false;
        for (const part of this.thumbQueue) {
            this.thumbQueue.delete(part);
            if (this.thumbs.render(part)) painted = true;
            if (performance.now() - start > 6) break;
        }
        if (painted) this.setState(s => ({thumbTick: s.thumbTick + 1}));
    }

    /** A click on a palette tile arms (or disarms) the placing tool, unless the press was dragged out. */
    armPart (part, how = {}) {
        if (this.paletteDragged) { this.paletteDragged = false; return; }
        // Target-first: a lit connector was clicked; a part that fits goes straight into it.
        if (this.editView && this.editView.pinnedTarget && this.editView.fitsTarget(part)) {
            this.editView.placeIntoTarget(part);
            this.setState(s => ({placing: null, drawer: this.compact() ? false : s.drawer}));
            return;
        }
        const next = this.state.placing === part ? null : part;
        // Enter on a tile, or a finger's tap: the ghost starts on the target nearest the view's centre.
        this.editView?.setTool(next, {centre: Boolean(next && (how.keyboard || this.tilePointer === 'touch'))});
        // The drawer closes once a part is armed, so the whole view is free for the click that places it.
        this.setState({placing: next, drawer: next && this.compact() ? false : this.state.drawer});
    }

    /** A press on a palette tile: the editor view follows it; dragged into the view, it places the part there. */
    pressPart (part, event) {
        this.paletteDragged = false;
        this.tilePointer = event.pointerType;
        if (event.button !== 0 || !this.editView) return;
        event.preventDefault(); // no text selection or native image drag while it is dragged out
        this.editView.pressPalettePart(part, event, ({dragged}) => {
            this.paletteDragged = dragged;
            if (dragged) this.setState({paletteDragging: false, drawer: false});
        });
    }

    renderPalette () {
        return (
            <SimLabPalette key={this.thumbs ? 'pictures' : 'names'} text={this.text} lib={this.lib} locale={this.locale}
                placing={this.state.placing} recent={this.state.recent} thumbs={this.thumbs} thumbTick={this.state.thumbTick}
                requestThumb={this.requestThumb} onArm={this.armPart} onPress={this.pressPart}
                fits={this.state.hold && this.state.hold.pinned && this.editView ? part => this.editView.fitsTarget(part) : null}
                onOpenCatalogue={this.openCatalogue} onAddCatalogPart={this.addCatalogPart}
                onCataloguePreview={this.cataloguePreview} onRemoveCatalogPart={this.removeCatalogPart} />
        );
    }

    /** What the screen reader hears for a new target or a refusal (aria-live). */
    announceText (info) {
        const C = this.etext.connect;
        const fill = (template, values) => template.replace(/\{(\w+)\}/g, (_, k) => String(values[k] ?? ''));
        if (!info) return '';
        if (info.kind === 'refused') return fill(C.refusedPlace, {target: info.target ? this.partName(info.target) : ''});
        const values = {part: this.partName(info.part), target: info.target ? this.partName(info.target) : '',
            connector: C.connector[this.connectorType(info)] || C.connectorOther, n: info.index + 1, of: info.of,
            face: C.faces[info.face] || '', pairs: info.pairs === 1 ? C.pairsOne : fill(C.pairsMany, {n: info.pairs}),
            into: info.into ? this.partName(info.into) : ''};
        return fill(info.kind === 'blocked' ? C.announceBlocked : C.announce, values);
    }

    /** A connector's type, from the part's metadata. */
    connectorType ({target, connector}) {
        const m = this.lib && target && this.lib.CATALOG.get(target);
        const c = m && m.connectors.find(x => x.id === connector);
        return c ? c.type : null;
    }

    storedMousePreset () {
        try {
            return localStorage.getItem(MOUSE_PRESET_KEY) === 'studio' ? 'studio' : 'brickwright';
        } catch {
            return 'brickwright';
        }
    }

    /**
     * Build: the hint bar (what the keys do now), the target chip (Target-first) and, for a finger,
     * the ✓ / ⟳ / ✕ buttons for the part in hand; plus the screen reader's announcements.
     */
    renderHoldOverlays () {
        const C = this.etext.connect;
        const hold = this.state.hold || {holding: false};
        const view = this.editView;
        let hint;
        if (hold.holding) {
            const dragging = !hold.part;
            hint = dragging ? C.hintDragging : hold.touch ? C.hintHoldingTouch : hold.keyboard ? C.hintHoldingKeyboard : C.hintHolding;
            if (hold.round) hint = `${hint} · ${C.hintFine}`;
            if (hold.tone === 'blocked') hint = `${C.hintBlocked} · ${hint}`;
        } else if (hold.pinned) {
            hint = C.hintTarget;
        } else {
            hint = null; // idle: the build (i) holds the how-to, the view stays clear
        }
        const pin = hold.pinned;
        const pinNumber = pin && /(\d+)$/.exec(pin.connectorId);
        const chipBase = {display: 'inline-flex', alignItems: 'center', gap: 6, padding: '3px 8px', borderRadius: 999, fontSize: 12, boxShadow: '0 1px 4px rgba(15, 23, 42, 0.2)'};
        const touchButton = {minWidth: 48, minHeight: 48, borderRadius: 999, border: '1px solid #94a3b8', background: '#fff', fontSize: 20, cursor: 'pointer',
            boxShadow: '0 2px 6px rgba(15, 23, 42, 0.25)'};
        return (
            <React.Fragment>
                {hint && <div data-testid="bw-sim-lab-hint-bar" data-holding={hold.holding ? 'yes' : 'no'} data-tone={hold.tone || ''}
                    style={{position: 'absolute', left: 8, bottom: 8, right: 108, zIndex: 3, pointerEvents: 'none', display: 'flex', justifyContent: 'flex-start'}}>
                    <span style={{background: hold.tone === 'blocked' ? 'rgba(254, 226, 226, 0.95)' : 'rgba(248, 250, 252, 0.92)', color: hold.tone === 'blocked' ? '#991b1b' : '#334155',
                        borderRadius: 6, padding: '3px 8px', fontSize: 12, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                        boxShadow: '0 1px 3px rgba(15, 23, 42, 0.15)'}}>{hint}</span>
                </div>}
                {pin && (
                    <div data-testid="bw-sim-lab-target-chip" style={{position: 'absolute', left: 8, top: 8, zIndex: 4, ...chipBase, background: '#fef3c7', color: '#92400e', fontWeight: 600}}>
                        {C.targetChip.replace('{target}', this.partName(pin.part))
                            .replace('{connector}', C.connector[this.connectorType({target: pin.part, connector: pin.connectorId})] || C.connectorOther)
                            .replace('{n}', pinNumber ? Number(pinNumber[1]) + 1 : '')}
                        <button type="button" data-testid="bw-sim-lab-target-clear" title={C.clearTarget} aria-label={C.clearTarget}
                            onClick={() => view?.clearTarget()} style={{border: 'none', background: 'transparent', cursor: 'pointer', fontSize: 14, color: '#92400e', padding: 0}}>✕</button>
                    </div>
                )}
                {hold.holding && hold.part && (hold.touch || this.state.coarse) && (
                    <div role="group" aria-label={C.touchControls} data-testid="bw-sim-lab-touch-hold"
                        style={{position: 'absolute', right: 108, bottom: 44, zIndex: 5, display: 'flex', gap: 8}}>
                        <button type="button" data-testid="bw-sim-lab-touch-place" title={C.touchPlace} aria-label={C.touchPlace} style={touchButton}
                            onClick={() => view?.placeHeld()}>✓</button>
                        <button type="button" data-testid="bw-sim-lab-touch-turn" title={C.touchTurn} aria-label={C.touchTurn} style={touchButton}
                            onClick={() => view?.turn('up', 1)}>⟳</button>
                        <button type="button" data-testid="bw-sim-lab-touch-cancel" title={C.touchCancel} aria-label={C.touchCancel} style={touchButton}
                            onClick={() => { view?.setTool(null); this.setState({placing: null}); }}>✕</button>
                    </div>
                )}
                <div data-testid="bw-sim-lab-announce" aria-live="polite" role="status"
                    style={{position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap'}}>
                    {this.state.announce}
                </div>
            </React.Fragment>
        );
    }

    /** The build view's status (what is happening / what a click will do), in the learner's language. */
    buildStatusText () {
        const st = this.state.buildStatus || {kind: 'idle'};
        const T = this.text.st;
        const E = this.etext.st;
        const name = part => this.partName(part);
        const fill = (template, values) => template.replace(/\{(\w+)\}/g, (_, k) => String(values[k] ?? ''));
        const hole = st.connector && /^[a-z](\d+)$/.exec(st.connector);
        switch (st.kind) {
        case 'hover': return fill(st.selected ? T.hoverSelected : T.hover, {part: name(st.part)});
        case 'placing': return fill(this.state.coarse ? T.placingTouch : T.placing, {part: name(st.part)});
        case 'dragging': return fill(T.dragging, {part: name(st.part)});
        case 'snap': case 'snapped': case 'turnedAbout': {
            const target = st.target ? name(st.target) : '';
            if (st.kind === 'turnedAbout') return fill(T.turnedAbout, {target});
            return hole ? fill(T[st.kind], {target, hole: Number(hole[1]) + 1}) : fill(T[`${st.kind}NoHole`], {target});
        }
        case 'gizmo': {
            const color = T[{X: 'red', Y: 'green', Z: 'blue'}[st.axis]] || '';
            if (st.mode === 'rotate') return fill(T.gizmoRing, {color});
            return fill(st.axis.length === 1 ? T.gizmoArrow : T.gizmoPlane, {color, axis: st.axis.toLowerCase()});
        }
        case 'onTop': return fill(T.onTop, {target: name(st.target)});
        case 'moving': return fill(T.moving, {x: st.delta[0], y: -st.delta[1], z: -st.delta[2]});
        case 'turning': return fill(T.turning, {deg: st.degrees});
        case 'placed': return fill(T.placed, {part: name(st.part)});
        case 'blocked': return fill(T.blocked, {target: name(st.target)});
        case 'refused': return fill(T[st.reason] || E[st.reason] || this.etext.connect.st[st.reason] || T.invalid, {detail: st.detail || '', target: st.target ? name(st.target) : ''});
        case 'released': return fill(this.etext.connect.st.released, {target: name(st.target)});
        case 'targetPinned': {
            const C = this.etext.connect;
            const num = st.connector && /(\d+)$/.exec(st.connector);
            return fill(C.st.targetPinned, {target: name(st.target), connector: C.connector[this.connectorType(st)] || C.connectorOther, hole: num ? Number(num[1]) + 1 : ''});
        }
        case 'targetCleared': case 'flipped': return this.etext.connect.st[st.kind];
        case 'connectedSelected': return fill(this.etext.connect.st.connectedSelected, {n: st.count});
        case 'painted': return fill(E.painted, {n: st.count, colour: this.colourName(st.color)});
        case 'pickedColor': return fill(E.pickedColor, {colour: this.colourName(st.color), part: name(st.part)});
        case 'measured': return fill(E.measured, {ldu: this.decimal(st.ldu), studs: this.decimal(st.studs), mm: this.decimal(st.mm)});
        case 'mirrored': return fill(st.kept ? E.mirroredKept : st.swapped ? E.mirroredSwapped : E.mirrored, {n: st.count, s: st.swapped, k: st.kept});
        case 'groupEdit': case 'groupLeft': return fill(E[st.kind], {name: st.name || ''});
        case 'turnedBy': return fill(E.turnedBy, {deg: st.degrees});
        case 'hinged': case 'hingeShown': return fill(E[st.kind], {n: st.count, deg: st.degrees, i: st.index + 1, of: st.of});
        case 'chained': return fill(st.tread ? E.treaded : E.chained, {n: st.count, g: st.gears});
        case 'banded': return fill(E.banded, {mm: st.mm, stretch: this.decimal(st.stretch)});
        case 'gliding': return fill(E.gliding, {ldu: this.decimal(st.ldu)});
        case 'roped': return fill(E.roped, {cm: this.decimal(st.cm)});
        case 'hosed': return fill(E.hosed, {from: E.hosePort[st.from] || st.from, to: E.hosePort[st.to] || st.to});
        case 'idle': return ''; // Build help lives in the top Help control
        default:
            if (E[st.kind]) return fill(E[st.kind], {n: st.count});
            return T[st.kind] ? fill(T[st.kind], {n: st.count}) : '';
        }
    }

    partName (part) {
        // A palette unit (a linear actuator, a pneumatic cylinder) is named as the unit.
        const m = this.lib && ((this.lib.unitOf && this.lib.unitOf(part)) || this.lib.CATALOG.get(part));
        return m ? ((this.locale === 'de' && m.nameDe) || m.name) : part;
    }

    /** Wide enough for the properties panel to stand beside the 3D view. */
    dockProperties () {
        return this.state.paneWidth >= DOCK_PROPERTIES_PX;
    }

    /** Build: the properties panel, docked beside the view or over its right edge. */
    renderProperties (button, docked) {
        if (!this.editor || !this.palette) return null;
        const field = this.state.coarse ? {minHeight: 40} : undefined;
        return (
            <SimLabProperties T={this.etext} lib={this.lib} editor={this.editor} view={this.editView} selectionIds={this.state.selection}
                palette={this.palette} colourName={code => this.colourName(code)} placeColor={this.state.placeColor ?? this.lib.DEFAULT_COLOR}
                pick={this.state.pick} editGroup={this.state.editGroup} partName={part => this.partName(part)} tick={this.state.editorTick}
                onColour={code => this.pickColour(code)} onPort={(id, port) => this.pickPort(id, port)}
                onTick={() => this.setState(s => ({editorTick: s.editorTick + 1}))}
                onClose={docked ? null : () => this.setState({propsOpen: false})} button={button} field={field} docked={docked} />
        );
    }

    /** One issue in a child's words; one that names parts is a button that shows them. */
    renderIssue (issue, key) {
        const sentence = issueSentence(this.itext, issue, id => this.partNameById(id));
        const color = issue.severity === 'error' ? '#b91c1c' : '#334155';
        if (!(issue.parts && issue.parts.length)) {
            return <li key={key} data-testid="bw-sim-lab-issue" data-code={issue.code} title={issue.message} style={{color}}>{sentence}</li>;
        }
        return (
            <li key={key} data-testid="bw-sim-lab-issue" data-code={issue.code} style={{color}}>
                <button type="button" data-testid={`bw-sim-lab-issue-${issue.code}`} data-parts={issue.parts.join(' ')}
                    title={this.itext.issueHelp} onClick={() => this.focusIssue(issue)}
                    style={{font: 'inherit', color: 'inherit', textAlign: 'left', background: 'none', border: 'none', padding: 0,
                        cursor: 'pointer', textDecoration: 'underline dotted'}}>
                    {sentence}
                </button>
            </li>
        );
    }

    /** What stops Run from doing what a child expects, said before Run. */
    renderBlockers () {
        const blockers = this.state.blockers || [];
        if (!blockers.length || this.state.status === 'loading' || this.state.mode === 'build') return null;
        if (this.compact()) {
            // One line ("Before you press Run: (2)") that opens to the list.
            return (
                <SimLabNotice content={blockers} displayContent={{title: this.itext.blockersTitle, sentences: blockers.map(issue => issueSentence(this.itext, issue, id => this.partNameById(id)))}} testId="bw-sim-lab-blockers" closeLabel={`${this.itext.close}: ${this.itext.blockersTitle}`}>
                    <details role="alert" data-testid="bw-sim-lab-blockers"
                        style={{fontSize: 12, color: '#7c2d12', background: '#fff7ed', border: '1px solid #fdba74', borderRadius: 6, padding: '4px 32px 4px 8px', minWidth: 0}}>
                        <summary style={{cursor: 'pointer', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>
                            <strong>{this.itext.blockersTitle}</strong> ({blockers.length})
                        </summary>
                        <ul style={{margin: '2px 0 0', paddingLeft: 18}}>
                            {blockers.map(b => this.renderIssue({...b, severity: 'warning'}, b.code))}
                        </ul>
                    </details>
                </SimLabNotice>
            );
        }
        return (
            <SimLabNotice content={blockers} displayContent={{title: this.itext.blockersTitle, sentences: blockers.map(issue => issueSentence(this.itext, issue, id => this.partNameById(id)))}} testId="bw-sim-lab-blockers" closeLabel={`${this.itext.close}: ${this.itext.blockersTitle}`}>
                <div role="alert" data-testid="bw-sim-lab-blockers"
                    style={{fontSize: 12, color: '#7c2d12', background: '#fff7ed', border: '1px solid #fdba74', borderRadius: 6, padding: '6px 32px 6px 8px'}}>
                    <strong>{this.itext.blockersTitle}</strong>
                    <ul style={{margin: '2px 0 0', paddingLeft: 18}}>
                        {blockers.map(b => this.renderIssue({...b, severity: 'warning'}, b.code))}
                    </ul>
                </div>
            </SimLabNotice>
        );
    }

    renderIssues () {
        const issues = this.state.issues;
        if (!issues.length) return null;
        const compact = this.compact();
        const T = this.text;
        return (
            <SimLabNotice content={issues} displayContent={{title: T.issues, sentences: issues.map(issue => issueSentence(this.itext, issue, id => this.partNameById(id)))}} testId="bw-sim-lab-issues" closeLabel={`${this.itext.close}: ${T.issues}`}>
                <details data-testid="bw-sim-lab-issues" style={{fontSize: 12, paddingRight: 32}} open={!compact && issues.some(i => i.code !== 'locked-hinges')}>
                    <summary style={compact ? {whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', cursor: 'pointer'} : {cursor: 'pointer'}}>
                        {T.issues} ({issues.length})
                    </summary>
                    <ul style={{margin: '4px 0', paddingLeft: 18, maxHeight: 120, overflowY: 'auto'}}>{issues.map((i, n) => this.renderIssue(i, n))}</ul>
                </details>
            </SimLabNotice>
        );
    }

    /** Build: the ports offered next to a clicked port badge. */
    renderPortPicker (button) {
        const picker = this.state.portPicker;
        if (!picker || !this.editor) return null;
        const placed = this.editor.model.parts.find(p => p.id === picker.id);
        if (!placed) return null;
        const selected = placed.port?.port ?? placed.port ?? '';
        const title = fillText(this.itext.portPick, {part: this.partName(placed.part)});
        const small = {...button, padding: '2px 7px', marginRight: 0};
        return (
            <div role="dialog" aria-label={title} data-testid="bw-sim-lab-port-picker"
                onKeyDown={e => e.key === 'Escape' && this.setState({portPicker: null})}
                style={{position: 'absolute', left: picker.left, top: picker.top, zIndex: 5, display: 'flex', alignItems: 'center', flexWrap: 'wrap',
                    gap: 3, maxWidth: 320, fontSize: 12, background: '#fff', border: '1px solid #94a3b8', borderRadius: 6, padding: 5,
                    boxShadow: '0 4px 12px rgba(15, 23, 42, 0.2)'}}>
                <span style={{fontWeight: 600, marginRight: 4}}>{title}</span>
                {['', ...this.editor.portChoices(picker.id)].map(port => (
                    <button key={port || 'none'} type="button" data-testid={`bw-sim-lab-port-pick-${port || 'none'}`}
                        aria-pressed={selected === port}
                        style={{...small, fontWeight: selected === port ? 700 : 400, background: selected === port ? '#dbeafe' : '#fff'}}
                        onClick={() => this.pickPort(picker.id, port)}>
                        {port || this.itext.portNone}
                    </button>
                ))}
                <button type="button" style={small} aria-label={this.itext.close} onClick={() => this.setState({portPicker: null})}>×</button>
            </div>
        );
    }

    /** A note for the learner (the info box); compact, it is one line that opens on a click. */
    renderInfo () {
        const info = this.state.info;
        if (!info || this.state.mode !== 'simulate' || !this.state.infoOpen) return null;
        const box = {fontSize: 12, color: '#1e3a8a', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 6, padding: '6px 8px'};
        // One line at every width (owner request: no long text on screen); a click shows all of it.
        const open = this.state.infoOpen;
        return (
            <div role="status" data-testid="bw-sim-lab-info" style={{...box, padding: '4px 8px', minWidth: 0, display: 'flex', alignItems: 'flex-start', gap: 6}}>
                {/* the toggle is its own small button: the note's words are not part of any button's name */}
                <button type="button" aria-expanded={open} aria-label={this.text.infoToggle} title={this.text.infoToggle}
                    onClick={() => this.setState(s => ({infoOpen: !s.infoOpen}))}
                    style={{flex: '0 0 auto', font: 'inherit', color: 'inherit', background: 'none', border: 'none', padding: 0, cursor: 'pointer'}}>
                    {open ? '▾' : '▸'}
                </button>
                <span onClick={() => this.setState(s => ({infoOpen: !s.infoOpen}))}
                    style={{flex: '1 1 auto', minWidth: 0, cursor: 'pointer', ...(open ? {} : {whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'})}}>
                    {info}
                </span>
            </div>
        );
    }

    /** The Build view or the Simulate view, whichever is on show (both take the camera actions). */
    camera3d () {
        return this.state.mode === 'build' ? this.editView : this.view;
    }

    /**
     * Every toolbar action once: id (its test id is `bw-sim-lab-<id>`, its tooltip's shortcut is
     * TOOLBAR_TEXT.keys[id]), label, icon, what it does, and its priority on a narrow bar
     * (pri 1 stays, 2 and 3 go to the More menu first).
     */
    actions () {
        const A = this.ttext.actions;
        const T = this.text;
        const I = this.itext;
        const editor = this.editor;
        const view = this.editView;
        const parts = editor ? editor.model.parts : [];
        const selection = this.state.selection;
        const nothing = !selection.length && !this.state.placing;
        const tick = () => this.setState(s => ({editorTick: s.editorTick + 1}));
        const busy = this.state.status === 'loading' || this.state.programLoading;
        const running = this.state.status === 'running';
        const narrow = !this.modeWords();
        const cam = this.camera3d();
        const noCam = !cam || busy;
        const docked = this.dockProperties();
        const s = toolStyles(this.state.coarse);
        return {
            run: running ?
                {id: 'pause', label: A.pause, icon: 'pause', words: narrow ? null : A.pause, style: s.stop, run: () => this.pause(), pri: 1, pin: true} :
                {id: 'run', label: A.run, icon: 'run', words: narrow ? null : A.run, style: s.primary, pri: 1, pin: true,
                    disabled: !this.session || busy || Boolean(this.state.modelOpening) || this.state.status === 'stopping', run: () => this.runFromToolbar()},
            reset: {id: 'reset', label: A.reset, disabled: !this.session || busy, run: () => this.reset(), pri: 1, pin: true},
            'mode-move': {id: 'mode-move', label: A['mode-move'], pressed: this.state.gizmoMode === 'move', run: () => view?.setMode('move'), pri: 1, pin: true},
            'mode-rotate': {id: 'mode-rotate', label: A['mode-rotate'], pressed: this.state.gizmoMode === 'rotate', run: () => view?.setMode('rotate'), pri: 1, pin: true},
            turn: {id: 'turn', label: A.turn, disabled: nothing, run: () => view?.turn('up', 1), pri: 1},
            'turn-back': {id: 'turn-back', label: A['turn-back'], disabled: nothing, run: () => view?.turn('up', -1), pri: 3},
            tip: {id: 'tip', label: A.tip, disabled: !selection.length, run: () => view?.turn('facing', 1), pri: 3},
            group: {id: 'group', label: A.group, disabled: selection.length < 2, run: () => { view?.groupSelection(); tick(); }, pri: 3},
            ungroup: {id: 'ungroup', label: A.ungroup, pri: 3,
                disabled: !(editor?.model.groups || []).some(g => g.parts.some(id => selection.includes(id))),
                run: () => { view?.ungroupSelection(); tick(); }},
            duplicate: {id: 'duplicate', label: A.duplicate, disabled: !selection.length, run: () => view?.duplicate(), pri: 3},
            delete: {id: 'delete', label: A.delete, disabled: !selection.length, run: () => view?.deleteSelection(), pri: 1},
            cancel: {id: 'cancel', label: A.cancel, disabled: nothing, run: () => view?.escape(), pri: 1},
            copy: {id: 'copy', label: A.copy, disabled: !selection.length, run: () => view?.copy(), pri: 3},
            paste: {id: 'paste', label: A.paste, run: () => view?.paste(), pri: 3},
            'select-all': {id: 'select-all', label: A['select-all'], disabled: !parts.length, run: () => view?.selectAll(), pri: 3},
            undo: {id: 'undo', label: A.undo, disabled: !editor?.canUndo, run: () => { view?.undo(); tick(); }, pri: 1, pin: true},
            redo: {id: 'redo', label: A.redo, disabled: !editor?.canRedo, run: () => { view?.redo(); tick(); }, pri: 2},
            'view-home': {id: 'view-home', label: A['view-home'], disabled: noCam, run: () => cam?.view?.('home'), pri: 2},
            'view-fit': {id: 'view-fit', label: A['view-fit'], disabled: noCam,
                run: () => (this.state.mode === 'build' ? view?.fitSelection() : this.view?.fit?.()), pri: 2},
            'view-top': {id: 'view-top', label: A['view-top'], disabled: noCam, run: () => cam?.view?.('top'), pri: 3},
            'view-front': {id: 'view-front', label: A['view-front'], disabled: noCam, run: () => cam?.view?.('front'), pri: 3},
            'view-side': {id: 'view-side', label: A['view-side'], disabled: noCam, run: () => cam?.view?.('side'), pri: 3},
            'show-ports': {id: 'show-ports', label: I.showPorts, title: I.showPortsHelp, kind: 'switch', pressed: this.state.showPorts,
                run: () => this.setOverlay({showPorts: !this.state.showPorts}), pri: 3},
            'show-motion': {id: 'show-motion', label: I.showMotion, title: I.showMotionHelp, kind: 'switch', pressed: this.state.showMotion,
                run: () => this.setOverlay({showMotion: !this.state.showMotion}), pri: 3},
            'mirror-x': {id: 'mirror-x', label: A['mirror-x'], disabled: !selection.length, run: () => { view?.mirror('x'); tick(); }, pri: 3},
            'mirror-z': {id: 'mirror-z', label: A['mirror-z'], disabled: !selection.length, run: () => { view?.mirror('z'); tick(); }, pri: 3},
            hide: {id: 'hide', label: A.hide, disabled: !selection.length, run: () => view?.hideSelection(), pri: 3},
            isolate: {id: 'isolate', label: A.isolate, disabled: !selection.length, run: () => view?.isolate(), pri: 3},
            'show-all': {id: 'show-all', label: A['show-all'], disabled: !this.state.hidden.length, run: () => view?.showAll(), pri: 3},
            measure: {id: 'measure', label: A.measure, pressed: this.state.pick === 'measure', run: () => view?.setPick('measure'), pri: 3},
            eyedropper: {id: 'eyedropper', label: A.eyedropper, title: this.etext.eyedropperHelp, pressed: this.state.pick === 'color',
                run: () => view?.setPick('color'), pri: 3},
            'parts-toggle': {id: 'parts-toggle', label: A['parts-toggle'], title: T.partsToggle, pri: 1, pin: true,
                pressed: this.compact() ? this.state.drawer : this.state.paletteOpen,
                words: this.compact() && this.state.paneWidth >= 560 && !this.state.coarse ? A['parts-toggle'] : null,
                run: () => this.setState(st => (this.compact() ? {drawer: !st.drawer} : {paletteOpen: !st.paletteOpen}))},
            properties: {id: 'properties', label: A.properties, title: this.etext.propertiesHelp, pri: 2,
                pressed: docked ? this.state.propsDocked : this.state.propsOpen,
                run: () => this.setState(st => (docked ? {propsDocked: !st.propsDocked} : {propsOpen: !st.propsOpen}))},
            shortcuts: {id: 'shortcuts', label: A.shortcuts, title: this.etext.shortcutsHelp, run: () => this.setState({shortcuts: true, menu: null}), pri: 3},
            grid: {id: 'grid', label: A.grid, pri: 3, width: 96, render: inMenu => this.renderGrid(inMenu)},
            speed: {id: 'speed', label: A.speed, pri: 1, pin: true, width: 84, render: inMenu => this.renderSpeed(inMenu)},
            'show-sensors': {id: 'show-sensors', label: A['show-sensors'], kind: 'switch', pressed: this.state.showSensors,
                run: () => this.setOverlay({showSensors: !this.state.showSensors}), pri: 3},
            measurements: {id: 'measurements', label: measurementWords(this.locale).title, icon: 'measure', kind: 'switch', pressed: this.state.measurementsOpen,
                run: () => this.setState(s => ({measurementsOpen: !s.measurementsOpen})), pri: 2},
            readings: {id: 'readings', label: A.readings, kind: 'switch', pressed: this.state.readings,
                run: () => this.setState(s => ({readings: !s.readings})), pri: 2},
            'show-stats': {id: 'show-stats', label: A['show-stats'], kind: 'switch', pressed: this.state.showStats,
                run: () => this.setState(s => ({showStats: !s.showStats})), pri: 3},
            challenges: {id: 'challenges', label: A.challenges, kind: 'switch', pressed: this.state.challengesOpen,
                run: () => this.state.challengesOpen ? this.closeChallenges() : this.setState({challengesOpen: true}), pri: 2},
            file: {id: 'file-menu', label: A['file-menu'], pri: 2, width: 46, render: inMenu => this.renderFile(inMenu)}
        };
    }

    /** The toolbar's groups after the mode switch, for the mode on show. */
    toolbarGroups () {
        const a = this.actions();
        const G = this.ttext.groups;
        const pick = (id, label, ids) => ({id, label, items: ids.map(k => (typeof k === 'string' ? a[k] : k))});
        if (this.state.mode === 'build') {
            return [
                pick('edit', G.edit, ['mode-move', 'mode-rotate', 'turn', 'turn-back', 'tip']),
                // While a part is armed there is nothing to delete: Cancel takes Delete's place up front.
                pick('arrange', G.arrange, [this.state.placing ? 'cancel' : 'delete', 'duplicate', 'copy', 'paste', 'select-all', 'group', 'ungroup',
                    {...a[this.state.placing ? 'delete' : 'cancel'], pri: 3}]),
                pick('history', G.edit, ['undo', 'redo']),
                pick('view', G.view, ['view-home', 'view-fit', 'view-top', 'view-front', 'view-side', 'grid']),
                pick('show', G.show, ['show-ports', 'show-motion']),
                pick('tools', G.tools, ['mirror-x', 'mirror-z', 'hide', 'isolate', 'show-all', 'measure', 'eyedropper']),
                pick('panels', G.panels, ['parts-toggle', 'properties', 'shortcuts']),
                pick('file', G.file, ['file'])
            ];
        }
        return [
            pick('run', G.run, ['run', 'reset', 'speed', 'challenges']),
            pick('view', G.view, ['view-home', 'view-fit', 'view-top', 'view-front', 'view-side']),
            pick('show', G.show, ['show-ports', 'show-motion', 'show-sensors', 'readings', 'measurements', 'show-stats']),
            pick('file', G.file, ['file'])
        ];
    }

    /** One toolbar entry: a button, or a control of its own (the grid step, the File menu). */
    renderTool (item, inMenu) {
        if (item.render) return <React.Fragment key={item.id}>{item.render(inMenu)}</React.Fragment>;
        return <ToolButton key={item.id} item={item} T={this.ttext} coarse={this.state.coarse} inMenu={inMenu} />;
    }

    /** Build's grid step: an icon and a list. */
    renderGrid (inMenu) {
        const A = this.ttext.actions;
        const field = this.state.coarse ? {minHeight: 40} : {height: 28};
        return (
            <label title={A.grid} style={{display: 'inline-flex', alignItems: 'center', gap: 4, padding: inMenu ? '0 8px' : '0 4px', fontSize: 12, flex: '0 0 auto'}}>
                <Icon name="grid" />
                {inMenu ? <span style={{flex: '1 1 auto'}}>{A.grid}</span> : null}
                <select data-testid="bw-sim-lab-grid" aria-label={A.grid} value={this.state.grid} style={field}
                    onChange={e => { const g = Number(e.target.value); this.editView?.setGrid(g); this.setState({grid: g}); }}>
                    {[1, 5, 10, 20].map(g => <option key={g} value={g}>{this.ttext.gridValue.replace('{n}', g)}</option>)}
                </select>
            </label>
        );
    }

    /** One set of file commands for the toolbar and the shared File menu. */
    fileActions () {
        const A = this.ttext.actions;
        const T = this.text;
        const busy = this.state.status === 'loading' || this.state.programLoading;
        const model = this.editor ? this.editor.model : this.session?.model;
        return [
            {id: 'open', label: A.open, title: T.importHelp, icon: 'open', disabled: busy || !this.lib, run: () => this.file.current.click()},
            ...SAVE_FORMATS.map(format => ({id: `save-${format}`, label: `${A.save} ${T.saveFormats[format]}`, title: T.saveHelp, icon: 'save',
                disabled: busy || !model, run: () => this.saveAs(format)}))
        ];
    }

    /** "Open…" and "Save as" the three formats: a File menu on the bar, rows in the More menu. */
    renderFile (inMenu) {
        const A = this.ttext.actions;
        const items = this.fileActions().map(item => <ToolButton key={item.id} item={item} T={this.ttext} coarse={this.state.coarse} inMenu />);
        if (inMenu) return items;
        const s = toolStyles(this.state.coarse);
        return (
            <Popup id="file" open={this.state.menu === 'file'} label={A['file-menu']} width={250} testId="bw-sim-lab-file-list"
                onToggle={() => this.toggleMenu('file')} onClose={() => this.setState({menu: null})}
                button={(
                    <button type="button" data-testid="bw-sim-lab-file-menu" aria-label={A['file-menu']} title={A['file-menu']} style={s.button}>
                        <Icon name="file-menu" /><Icon name="caret" size={12} />
                    </button>
                )}>
                {items}
            </Popup>
        );
    }

    /** Help: what the Lab is (the sentence that used to sit above everything) and how the view moves. */
    renderHelp () {
        const TT = this.ttext;
        const s = toolStyles(this.state.coarse);
        const rows = list => (
            <table style={{borderCollapse: 'collapse', width: '100%', margin: '2px 0 8px'}}>
                <tbody>
                    {list.map(([keys, what]) => (
                        <tr key={keys} style={{borderTop: '1px solid #e2e8f0'}}>
                            <td style={{padding: '3px 6px 3px 0', width: '45%', verticalAlign: 'top', fontWeight: 600}}>{keys}</td>
                            <td style={{padding: '3px 0', color: '#334155'}}>{what}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        );
        return (
            <Popup id="help" open={this.state.menu === 'help'} label={TT.actions.help} width={360} align="right" closeOnPick
                onToggle={() => this.toggleMenu('help')} onClose={() => this.setState({menu: null})}
                button={(
                    <button type="button" data-testid="bw-sim-lab-help" aria-label={TT.actions.help} title={TT.actions.help} style={s.button}>
                        <Icon name="help" />
                    </button>
                )}>
                <div data-testid="bw-sim-lab-help-popover" style={{padding: 4, lineHeight: 1.4}}>
                    <strong style={{fontSize: 13}}>{TT.helpTitle}</strong>
                    <p style={{margin: '4px 0 8px', color: '#334155'}}>{TT.helpIntro}</p>
                    <strong>{TT.cameraTitle}</strong>
                    {rows(TT.camera)}
                    {this.state.mode === 'build' && <strong>{TT.buildTitle}</strong>}
                    {this.state.mode === 'build' && rows(TT.build)}
                    {this.state.mode === 'build' && <p style={{margin: '4px 0 8px', color: '#334155'}}>
                        {this.state.coarse ? this.etext.connect.hintIdleTouch : this.etext.connect.hintIdle}
                    </p>}
                    {this.state.mode === 'build' && (
                        <button type="button" data-testid="bw-sim-lab-help-shortcuts" style={{...s.button, border: '1px solid #94a3b8'}}
                            onClick={() => this.setState({shortcuts: true})}>{TT.allShortcuts}</button>
                    )}
                </div>
            </Popup>
        );
    }

    /** Simulate | Build | Instructions, as one segmented control. */
    renderModeSwitch () {
        const A = this.ttext.actions;
        const busy = this.state.status === 'loading' || this.state.programLoading;
        const words = this.modeWords();
        const model = this.editor ? this.editor.model : this.session?.model;
        const s = toolStyles(this.state.coarse);
        const seg = on => ({...s.button, borderRadius: 6, padding: words ? '0 9px' : '0 6px', fontWeight: on ? 600 : 400,
            ...(on ? {background: '#fff', borderColor: '#6366f1', color: '#312e81', boxShadow: '0 1px 2px rgba(15, 23, 42, 0.18)'} : {})});
        const items = [
            {id: 'mode-simulate', icon: 'simulate', label: A.simulate, on: this.state.mode === 'simulate', disabled: busy || !this.lib,
                run: () => this.state.mode !== 'simulate' && this.exitBuild()},
            {id: 'mode-build', icon: 'build', label: A.build, on: this.state.mode === 'build', disabled: busy || !this.lib,
                run: () => this.state.mode !== 'build' && this.enterBuild()},
            {id: 'instructions', icon: 'instructions', label: A.instructions, on: Boolean(this.state.instructions), title: this.text.instructionsHelp,
                disabled: busy || !this.lib || !model?.parts.length, run: () => this.setState({instructions: model})}
        ];
        return (
            <div role="group" aria-label={this.ttext.groups.mode} data-testid="bw-sim-lab-mode-switch"
                style={{display: 'inline-flex', gap: 2, padding: 2, borderRadius: 8, background: '#e2e8f0', flex: '0 0 auto'}}>
                {items.map(item => (
                    <button key={item.id} type="button" data-testid={`bw-sim-lab-${item.id}`} aria-pressed={item.on} disabled={item.disabled}
                        aria-label={item.label} title={tooltipOf(this.ttext, item.id, item.label, item.title)} onClick={item.run}
                        style={{...seg(item.on), opacity: item.disabled ? 0.45 : 1}}>
                        <Icon name={item.icon} />{words ? <span>{item.label}</span> : null}
                    </button>
                ))}
            </div>
        );
    }

    /** Whether the mode switch has room for its words. */
    modeWords () {
        return this.state.paneWidth >= MODE_WORDS_PX;
    }

    /** The icon toolbar: the mode switch, the groups that fit, Help, and More for the rest. */
    renderToolbar () {
        const coarse = this.state.coarse;
        const s = toolStyles(coarse);
        const groups = this.toolbarGroups();
        const wrap = false;
        const modeWidth = this.modeWords() ? 330 : 3 * (s.size + 2) + 6;
        const exampleWords = this.state.paneWidth >= 460;
        const examplesWidth = exampleWords ? 154 : s.size + 4;
        // The pane's padding, the mode switch and Help never leave the bar.
        const {bar, more} = splitToolbar(groups, {width: this.state.paneWidth - 16 - RIGHT_PANE_TOGGLE_PX, coarse,
            reserved: modeWidth + examplesWidth + s.size + (this.state.mode === 'simulate' ? 470 : 8), wrap});
        const TT = this.ttext;
        return (
            <div role="toolbar" aria-label={TT.toolbar} data-testid="bw-sim-lab-toolbar" className={paneStyles.toolbar}
                style={{display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'nowrap', minWidth: 0, flexShrink: 0,
                    overflowX: 'auto', overflowY: 'hidden',
                    paddingRight: RIGHT_PANE_TOGGLE_PX}}>
                {this.renderModeSwitch()}
                <button type="button" data-testid="bw-sim-lab-examples" aria-label={TT.actions.examples} title={TT.actions.examples}
                    disabled={!this.lib || this.state.status === 'loading' || this.state.programLoading} style={{...s.button, display: 'inline-flex', gap: 5, alignItems: 'center', flexShrink: 0}}
                    onClick={() => this.openExamples()}>
                    <Icon name="grid" />{exampleWords ? <span>{TT.actions.examples}</span> : null}
                </button>
                {bar.map(g => (
                    <React.Fragment key={g.id}>
                        <Separator coarse={coarse} />
                        <div role="group" aria-label={g.label} data-testid={`bw-sim-lab-group-${g.id}`} style={{display: 'flex', alignItems: 'center', gap: 2, flexShrink: 0}}>
                            {g.items.map(item => this.renderTool(item, false))}
                        </div>
                    </React.Fragment>
                ))}
                {this.state.mode === 'simulate' && this.renderSimulateRow()}
                {this.state.mode === 'simulate' && this.state.info && <button type="button" style={s.button}
                    data-testid="bw-sim-lab-info-toggle" aria-expanded={this.state.infoOpen} aria-label={this.text.infoToggle}
                    title={this.text.infoToggle} onClick={() => this.setState(st => ({infoOpen: !st.infoOpen}))}><Icon name="help" /></button>}
                {this.state.mode === 'simulate' && <button type="button" data-testid="bw-sim-lab-controls-toggle"
                    disabled={this.state.status === 'loading' || this.state.programLoading}
                    aria-expanded={this.state.controlsOpen} aria-label={this.locale === 'de' ? 'Manuelle Steuerung' : 'Manual controls'}
                    title={this.locale === 'de' ? 'Manuelle Steuerung: Fahren, Motoren, Hub-Tasten und Verbindung' : 'Manual controls: drive, motors, brick buttons and connection'} style={s.button}
                    onClick={() => {
                        if (this.state.controlsOpen) this.closeManualControls();
                        else this.setState({controlsOpen: true});
                    }}><Icon name="show-motion" /></button>}
                <span style={{flex: '1 1 0', minWidth: 0}} />
                {this.renderHelp()}
                {more.length > 0 && (
                    <Popup id="more" overflowMenu open={this.state.menu === 'more'} label={TT.actions.more} width={270} align="right"
                        onToggle={() => this.toggleMenu('more')} onClose={() => this.setState({menu: null})}
                        button={(
                            <button type="button" data-testid="bw-sim-lab-more" aria-label={TT.actions.more} title={TT.actions.more} style={s.button}>
                                <Icon name="more" />
                            </button>
                        )}>
                        {more.map(g => (
                            <div key={g.id} role="group" aria-label={g.label} style={{display: 'flex', flexDirection: 'column', gap: 1, paddingBottom: 3,
                                marginBottom: 3, borderBottom: '1px solid #e2e8f0'}}>
                                {g.items.map(item => this.renderTool(item, true))}
                            </div>
                        ))}
                    </Popup>
                )}
            </div>
        );
    }

    /** Below the toolbar in Simulate: the model, the mat, the program route, the example, and the status. */
    renderLessonToggle () {
        if (!this.shippedModel()) return null;
        const label = this.locale === 'de' ? 'Modell-Lektion' : 'Model lesson';
        return <button type="button" data-testid="bw-sim-lab-lesson" aria-label={label} title={label} aria-expanded={Boolean(this.state.lessonKey)}
            style={{minHeight: this.state.coarse ? 40 : 28, border: '1px solid #94a3b8', borderRadius: 6, background: '#fff', color: '#0f172a', padding: '3px 8px', flexShrink: 0}}
            onClick={() => this.state.lessonKey ? this.closeLesson() : this.setState({lessonKey: this.state.shipped})}>
            <Icon name="instructions" size={16} />
        </button>;
    }

    renderSimulateRow () {
        const {status, simMs, modelFile, shipped} = this.state;
        const busy = status === 'loading' || this.state.programLoading;
        const compact = this.compact();
        const T = this.text;
        const running = status === 'running';
        const field = {minWidth: 0, width: compact ? 120 : 170, maxWidth: 170, ...(this.state.coarse ? {minHeight: 40} : {height: 28})};
        // The firmware route's emulator pace (always shown); the program clock's only when the world holds
        // the program back (sim-clock.js): on a machine that keeps up there is nothing to say.
        const programRtf = this.state.rtf !== null && this.state.rtf !== undefined && this.state.rtf < SHOW_RTF_BELOW ? this.state.rtf : null;
        const rtf = this.session?.lockstep ? this.session.realTimeFactor : programRtf;
        const statusText = `${busy ? '…' : T[status] || ''}${this.session ? ` · ${this.t('timeShort', {s: (simMs / 1000).toFixed(1)})}` : ''}` +
            (rtf !== null && running ? ` · ${this.t('realTime', {f: this.decimal(rtf < 0.1 ? rtf.toFixed(3) : rtf.toFixed(2))})}` : '');
        // Desktop only (the web build has no managed Renode runtime): the program route.
        const firmwareReady = this.lib && this.desktop() &&
            this.lib.firmwareRouteReady(this.renodeCapabilities(), {unsupported: this.state.firmwareUnsupported});
        const icon = name => <span style={{color: '#475569'}}><Icon name={name} size={16} /></span>;
        const labelled = {display: 'inline-flex', alignItems: 'center', gap: 4, flexShrink: 0};
        const runtime = this.props.vm && this.props.vm.runtime;
        return (
            <div data-testid="bw-sim-lab-context" style={{display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'nowrap', flexShrink: 0, fontSize: 12}}>
                {this.renderLessonToggle()}
                <label style={labelled} title={T.model}>{icon('build')}
                    <select data-testid="bw-sim-lab-model" disabled={busy || !this.lib} value={shipped || ''} aria-label={T.model} style={field}
                        onChange={e => e.target.value && this.openSelectedModel(e.target.value)}>
                        {this.lib && this.lib.MODELS.map(m => <option key={modelKey(m)} value={modelKey(m)} disabled={m.blocked}>{m.title[this.locale] || m.title.en}{m.experimental ? (this.locale === 'de' ? ' (experimentell)' : ' (experimental)') : ''}</option>)}
                        {modelFile && !shipped && <option value="">{modelFile}</option>}
                    </select>
                </label>
                <label style={labelled} title={T.mat}>{icon('grid')}
                    <select data-testid="bw-sim-lab-mat" disabled={busy || !this.session} value={this.state.mat || 'plain'} aria-label={T.mat} style={{...field, width: 100}}
                        onChange={e => this.setMat(e.target.value === 'plain' ? null : e.target.value)}>
                        {this.lib && this.lib.MATS.map(m => <option key={m.id} value={m.id}>{m.title[this.locale] || m.title.en}</option>)}
                    </select>
                </label>
                {this.lib && this.desktop() && (
                    <label style={labelled} title={T.route}>{icon('run')}
                        <select data-testid="bw-sim-lab-route" disabled={busy} value={this.state.route} aria-label={T.route} style={field}
                            onChange={e => this.setRoute(e.target.value)}>
                            <option value="scratch">{T.routeScratch}</option>
                            <option value="firmware" disabled={!firmwareReady} title={firmwareReady ? undefined : T.routeUnavailable}>{T.routeFirmware}</option>
                        </select>
                    </label>
                )}
                {/* An RCX scene: where `rcxDownload` (the NQC tab, the RCX blocks) sends — the IR tower or the Lab's RCX. */}
                {this.lib && runtime && this.rcxHub() && (
                    <label style={labelled} title={T.rcxTarget}>{icon('save')}
                        <select data-testid="bw-sim-lab-rcx-target" value={this.lib.rcxTargetOf(runtime)} aria-label={T.rcxTarget} style={field}
                            onChange={e => this.setRcxTarget(e.target.value)}>
                            <option value={this.lib.TOWER_TARGET}>{T.rcxTargetTower}</option>
                            <option value={this.lib.ROBOT_LAB_RCX_TARGET}>{T.rcxTargetLab}</option>
                        </select>
                    </label>
                )}
                <span role="status" data-testid="bw-sim-lab-status"
                    title={statusText} style={{color: '#475569', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums'}}>
                    {statusText}
                </span>
            </div>
        );
    }

    /** Below the toolbar in Build: the selection as a chip, its port, what is hidden, and a one-line hint. */
    renderBuildRow () {
        const editor = this.editor;
        const view = this.editView;
        const TT = this.ttext;
        const T = this.text;
        const E = this.etext;
        const byId = editor ? this.lib.partsByIdOf(editor.model) : new Map();
        const selection = this.state.selection.map(id => byId.get(id)).filter(Boolean);
        const sel = selection.length === 1 ? selection[0] : null;
        const meta = sel ? this.lib.CATALOG.get(sel.part) : null;
        const portable = meta && this.lib.isPortPart(meta);
        const st = this.state.buildStatus || {};
        const refused = st.kind === 'refused';
        const blocked = st.kind === 'blocked';
        const field = this.state.coarse ? {minHeight: 40} : {height: 26};
        const chip = {display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap', padding: '2px 8px', borderRadius: 999, fontSize: 12};
        const hint = this.buildStatusText();
        const lesson = this.renderLessonToggle();
        // The row stays mounted (empty when idle; the idle hints live in Help since 155ef476d). Unmounting it
        // when idle made the Build view jump 32 px each time hovering a part brought its name in, so a click
        // aimed at a part landed beside it (sim-lab-editor-parity-gate: a click on a group member).
        const selectionText = sel ? TT.selectedOne.replace('{name}', this.partName(sel.part)) : TT.selectedMany.replace('{n}', selection.length);
        return (
            <div data-testid="bw-sim-lab-context" style={{display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, minHeight: 26, fontSize: 12}}>
                {lesson}
                {selection.length > 0 && (
                    <span data-testid="bw-sim-lab-selection" title={sel ? this.t('selectedOne', {name: this.partName(sel.part)}) : this.t('selectedMany', {n: selection.length})}
                        style={{...chip, background: '#dbeafe', color: '#1e3a8a', fontWeight: 600, maxWidth: '40%', overflow: 'hidden', textOverflow: 'ellipsis'}}>
                        <Icon name="select-all" size={14} />{selectionText}
                    </span>
                )}
                {portable && (
                    <label style={{...chip, padding: 0}}>{T.port}{': '}
                        <select data-testid="bw-sim-lab-port" value={sel.port?.port ?? sel.port ?? ''} style={field}
                            onChange={e => this.pickPort(sel.id, e.target.value)}>
                            <option value="">{T.none}</option>
                            {editor.portChoices(sel.id).map(p => <option key={p} value={p}>{p}</option>)}
                        </select>
                    </label>
                )}
                {this.state.hidden.length > 0 && (
                    <button type="button" data-testid="bw-sim-lab-hidden-count" title={E.showAll} onClick={() => view?.showAll()}
                        style={{...chip, border: '1px solid #cbd5e1', background: '#f1f5f9', cursor: 'pointer', font: 'inherit', fontSize: 12}}>
                        <Icon name="hide" size={14} />{E.hiddenCount.replace('{n}', this.state.hidden.length)}
                    </button>
                )}
                {this.state.editGroup && (
                    <span data-testid="bw-sim-lab-group-edit-chip" style={{...chip, background: '#ede9fe', color: '#5b21b6', fontWeight: 600}}>
                        {E.groupBanner.replace('{name}', this.state.editGroup.name)}
                    </span>
                )}
                <span role="status" data-testid="bw-sim-lab-build-status" data-kind={st.kind || 'idle'} title={hint}
                    style={{color: refused || blocked ? '#b91c1c' : '#475569', fontWeight: refused ? 600 : 400,
                        flex: '1 1 0', minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>
                    {st.kind && st.kind !== 'idle' ? hint : ''}
                </span>
            </div>
        );
    }

    /** Build: the parts panel (beside the view, resizable, closable) or, compact, the drawer over the view. */
    renderPalettePanel () {
        if (this.state.mode !== 'build') return null;
        if (this.compact()) {
            // The palette as a drawer over the view's left edge; it stays mounted (search and open
            // categories survive), and steps aside while a part is carried out of it.
            return (
                <div data-testid="bw-sim-lab-palette-drawer" style={{position: 'absolute', left: 0, top: 0, bottom: 0, zIndex: 6, width: 230,
                    display: this.state.drawer ? 'flex' : 'none', visibility: this.state.paletteDragging ? 'hidden' : 'visible',
                    maxWidth: 'calc(100% - 48px)', background: '#fff', padding: '6px 0 6px 6px', borderRadius: '0 8px 8px 0',
                    boxShadow: '4px 0 14px rgba(15, 23, 42, 0.25)', boxSizing: 'border-box'}}>
                    {this.renderPalette()}
                </div>
            );
        }
        if (!this.state.paletteOpen) return null;
        const share = this.state.paletteShare;
        return (
            <React.Fragment>
                <div data-testid="bw-sim-lab-palette-panel"
                    style={{display: 'flex', minWidth: 160, minHeight: 0, flex: share ? `0 0 ${(share * 100).toFixed(2)}%` : '0 0 224px'}}>
                    {this.renderPalette()}
                </div>
                <PaneDivider sizedSide="previous" share={share || 'm'} label={this.ttext.resizeParts} title={this.ttext.resizeTip}
                    testId="bw-sim-lab-palette-divider"
                    onResize={f => this.setState({paletteShare: Math.min(MAX_PANEL_SHARE, f)})}
                    onCollapseToggle={() => this.setState({paletteOpen: false})} />
            </React.Fragment>
        );
    }

    /** Build, wide: the properties panel docked beside the view, resizable and closable. */
    renderDockedProperties (button) {
        if (this.state.mode !== 'build' || !this.dockProperties() || !this.state.propsDocked) return null;
        const share = this.state.propsShare;
        return (
            <React.Fragment>
                <PaneDivider share={share || 'm'} label={this.ttext.resizeProperties} title={this.ttext.resizeTip}
                    testId="bw-sim-lab-properties-divider"
                    onResize={f => this.setState({propsShare: Math.min(MAX_PANEL_SHARE, f)})}
                    onCollapseToggle={() => this.setState({propsDocked: false})} />
                <div data-testid="bw-sim-lab-properties-dock"
                    style={{display: 'flex', minHeight: 0, minWidth: 180, flex: share ? `0 0 ${(share * 100).toFixed(2)}%` : '0 0 240px'}}>
                    {this.renderProperties(button, true)}
                </div>
            </React.Fragment>
        );
    }

    render () {
        const {status, message, replayAt} = this.state;
        const replaying = replayAt !== null && status !== 'running' && status !== 'stopping';
        const compact = this.compact();
        const coarse = this.state.coarse;
        const button = {padding: compact ? '4px 8px' : '4px 10px', marginRight: compact ? 0 : 6, borderRadius: 6, border: '1px solid #94a3b8', background: '#fff', cursor: 'pointer',
            // Under a finger: at least 40 px each way.
            ...(coarse ? {minHeight: 40, minWidth: 40, padding: compact ? '6px 8px' : '6px 12px'} : {})};
        const T = this.text;
        const simulate = this.state.mode === 'simulate';
        const build = this.state.mode === 'build';
        return (
            <div ref={this.root} className={paneStyles.root} data-testid="bw-sim-lab" data-status={status} data-layout={compact ? 'compact' : 'wide'} data-mode={this.state.mode}
                style={{position: 'relative', display: 'flex', flexDirection: 'column', gap: 6, padding: compact ? 6 : 8, height: '100%', width: '100%',
                    flex: '1 1 auto', boxSizing: 'border-box', minWidth: 0, minHeight: 0, background: '#f8fafc'}}>
                {this.renderToolbar()}
                {(this.state.examplesOpen || this.state.examplesLesson) && this.lib && (
                    <SimLabExamples models={this.lib.MODELS} locale={this.locale} selected={this.state.shipped} hidden={!this.state.examplesOpen}
                        onChoose={(key, program, request) => this.openGalleryExample(key, program, request, {closeGallery: false})}
                        onLesson={key => this.setState({examplesOpen: false, examplesLesson: true, lessonKey: key})}
                        onClose={() => this.closeExamples()} />
                )}
                {this.state.instructions && (
                    <SimLabInstructions lib={this.lib} model={this.state.instructions} locale={this.locale}
                        title={this.editor ? null : this.shippedModel()?.title[this.locale] || this.state.modelFile}
                        onClose={() => this.setState({instructions: null})} />
                )}
                <input ref={this.file} type="file" accept={OPEN_ACCEPT} style={{display: 'none'}} data-testid="bw-sim-lab-file"
                    onChange={e => this.openImported(e)} />
                {build && this.editor && this.renderBuildRow()}
                {message && <div role="alert" data-testid="bw-sim-lab-message" style={{fontSize: 12, color: '#b91c1c'}}>{message}</div>}
                {simulate && this.state.runNeedsProgram && (
                    <div role="status" data-testid="bw-sim-lab-run-needs-program"
                        style={{display: 'flex', alignItems: 'center', gap: 8, padding: '4px 8px', fontSize: 12}}>
                        <span>{this.text.runNeedsProgram}</span>
                        {this.shippedModel()?.example ?
                            <button type="button" style={button} title={this.text.replaceRunProgram}
                                data-testid="bw-sim-lab-load-and-run" onClick={() => this.runFromToolbar({loadExample: true})}>
                                {this.text.runExample}
                            </button> :
                            <button type="button" style={button} onClick={() => this.openExamples()}>
                                {this.text.runExamples}
                            </button>}
                    </div>
                )}
                {this.renderInfo()}
                {this.renderBlockers()}
                <div data-testid="bw-sim-lab-main" style={{display: 'flex', flex: '1 1 auto', minHeight: compact ? 220 : 240, minWidth: 0, position: 'relative'}}>
                    {this.renderPalettePanel()}
                    <div ref={this.viewWrap} style={{flex: '1 1 auto', minHeight: compact ? 220 : 240, minWidth: 0, position: 'relative', display: 'flex',
                        background: '#fff', borderRadius: 6}}>
                        <div ref={this.box} data-testid="bw-sim-lab-view" style={{flex: '1 1 auto', minHeight: compact ? 220 : 240, minWidth: 0, position: 'relative'}} />
                        {build && this.editView && this.renderHoldOverlays()}
                        {simulate && this.state.showStats && this.session && (
                            <SimLabStats locale={this.locale} measurement={{status: this.state.status, rtf: this.state.rtf,
                                simMs: this.session.time, timeScale: this.state.timeScale, worker: this.session.worker,
                                lockstep: this.session.lockstep, stats: this.session.stats}}
                                onClose={() => this.setState({showStats: false})} />
                        )}
                        {simulate && this.state.readings && (
                            <SimLabReadings text={{...this.text, close: this.text.readingsClose}} {...this.readingsRows()}
                                replaying={replaying}
                                onClose={() => this.setState({readings: false})} />
                        )}
                        {simulate && this.state.measurementsOpen && this.session && this.measurementReader && (
                            <SimLabMeasurements locale={this.locale} definitions={this.measurements} rows={this.measurementRows}
                                modelKey={this.opened?.text || ''} recorder={this.measurementRecording} modelContext={this.measurementContext} recorderRevision={this.measurementRevision}
                                recordingAllowed={!this.measurementContext || this.measurementExperiments.has(this.measurementContext.modelSha256) || this.measurementExperiments.size < 4}
                                controlPair={this.measurementControlPair}
                                histories={[...this.measurementExperiments].filter(([, packet]) => packet.schema !== CONTROL_PAIR_SCHEMA).map(([modelSha256, packet]) => ({modelSha256, packet}))}
                                onControlPair={packet => this.applyMeasurementControlPair(packet)} onClearControlPair={() => this.clearMeasurementControlPair()}
                                onHistoryChanged={() => this.onBundleCollect()}
                                initialPlots={this.measurementSelection || this.measurementRecording.selectionFor(this.opened?.text || '', this.measurementContext?.modelSha256)}
                                onPlotSelection={ids => { this.measurementSelection = ids.slice(0, 4); this.configureMeasurementObservations(); if (this.measurementRecording.snapshot().runs.length) this.onBundleCollect(); }}
                                onPickTarget={this.view?.setMeasurementPick}
                                onHighlight={ids => this.view?.highlight(ids)}
                                onPreview={definition => { this.measurementPreview = definition; }}
                                readPreview={definition => this.measurementPreviewReader?.read([definition])[0]}
                                parts={this.measurementReader.partIds.map(id => ({id, label: this.partNameById(id)}))}
                                mechanism={this.session.mechanism} shown={this.state.showMeasurements} replaying={replaying}
                                session={this.session} sampleTime={this.measurementRowsTime} paused={this.state.status !== 'running' && this.state.status !== 'stopping'}
                                precisionEnabled={Boolean(this.measurementPrecisionEnabled)}
                                precisionOptions={this.measurementPrecisionOptions}
                                onPrecisionOptions={options => { this.measurementPrecisionOptions = options; this.configureMeasurementObservations(); this.refreshMeasurements(); }}
                                onPrecisionToggle={() => { this.measurementPrecisionEnabled = !this.measurementPrecisionEnabled; this.configureMeasurementObservations(); this.refreshMeasurements(); }}
                                teachingPreset={teachingMeasurementPreset(this.session, this.shippedModel()?.file, this.locale)}
                                onSample={() => this.refreshMeasurements()}
                                onChange={definitions => this.changeMeasurements(definitions)}
                                onShown={shown => this.setState({showMeasurements: shown}, () => this.refreshMeasurements())}
                                onPresets={() => this.changeMeasurements(this.lib.measurementPresets(this.session))}
                                onClose={() => { this.measurementPrecisionEnabled = false; this.configureMeasurementObservations(); this.setState({measurementsOpen: false}); }} />
                        )}
                        {simulate && this.state.challengesOpen && this.lib && this.renderChallenges()}
                        {simulate && this.renderReplay()}
                        {this.renderPortPicker(button)}
                        {build && this.state.coach !== null && this.state.status === 'ready' && (
                            <SimLabCoach T={this.etext} step={this.state.coach} onNext={() => this.setState(s => ({coach: s.coach + 1}))}
                                onDone={() => this.coachDone()} />
                        )}
                        {build && !this.dockProperties() && this.state.propsOpen && (
                            <div data-testid="bw-sim-lab-properties-drawer" style={{position: 'absolute', right: 0, top: 0, bottom: 0, zIndex: 6, maxWidth: 'calc(100% - 48px)',
                                display: 'flex', boxShadow: '-4px 0 14px rgba(15, 23, 42, 0.25)', borderRadius: '8px 0 0 8px'}}>
                                {this.renderProperties(button, false)}
                            </div>
                        )}
                    </div>
                    {this.renderDockedProperties(button)}
                    {this.state.lessonKey && this.lib && (() => {
                        const entry = this.lib.MODELS.find(m => modelKey(m) === this.state.lessonKey);
                        return entry && <SimLabLesson key={this.state.lessonKey} entry={entry} models={this.lib.MODELS} locale={this.locale}
                            overlay={this.state.paneWidth < 900} onLoad={(key, program, request) => this.openGalleryExample(key, program, request)}
                            onRelated={key => this.setState({lessonKey: key})}
                            onClose={() => this.closeLesson()} />;
                    })()}

                </div>
                {simulate && this.state.controlsOpen && !this.state.programLoading && this.session && !this.session.lockstep && this.renderMixer(button,
                    !this.api?.brickButtons()?.length ? null : this.renderBrickButtons())}
                {build && this.state.shortcuts && (
                    <SimLabShortcuts T={this.etext} cameraGestures={this.state.cameraGestures} onCameraPreference={setCameraPreference} locale={this.locale}
                        onCoach={() => this.setState({shortcuts: false, coach: 0})} onClose={() => {
                        this.setState({shortcuts: false});
                        this.editView?.canvas.focus();
                    }} />
                )}
                {this.renderIssues()}
            </div>
        );
    }
}

export default connect(null, {onSetProjectTitle: setProjectTitle})(SimLabPane);
