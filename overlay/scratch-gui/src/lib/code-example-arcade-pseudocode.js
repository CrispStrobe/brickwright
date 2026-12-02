// SPDX-License-Identifier: BSD-3-Clause
const devices = ['arcade', 'pybadge', 'pybadge-lc', 'samd51'];

const scenes = [
    ['banner', 'Draw a welcome sign', 'Ein Willkommensschild zeichnen', `arcade mutate image fill (canvas) color 9 replacement 0
arcade draw image fillRect (canvas) x 20 y 35 width 120 height 50 color 8
arcade print ("WELCOME") on image (canvas) x (54) y (56) color (1) font auto`],
    ['crosshair', 'Draw a crosshair', 'Ein Fadenkreuz zeichnen', `arcade draw image circle drawCircle (canvas) x 80 y 60 radius 35 color 2
arcade draw image drawLine (canvas) x 80 y 16 width 80 height 104 color 1
arcade draw image drawLine (canvas) x 30 y 60 width 130 height 60 color 1`],
    ['signal', 'Draw a traffic signal', 'Eine Ampel zeichnen', `arcade draw image fillRect (canvas) x 61 y 11 width 38 height 98 color 12
arcade draw image circle fillCircle (canvas) x 80 y 30 radius 9 color 2
arcade draw image circle fillCircle (canvas) x 80 y 60 radius 9 color 5
arcade draw image circle fillCircle (canvas) x 80 y 90 radius 9 color 7`],
    ['checker', 'Draw a checkerboard', 'Ein Schachbrett zeichnen', `set row to 0
REPEAT 4:
  set column to 0
  REPEAT 6:
    IF ((row + column) mod 2) = 0 THEN:
      arcade draw image fillRect (canvas) x (20 + column * 20) y (20 + row * 20) width 20 height 20 color 9
    change column by 1
  change row by 1`, ['row', 'column']],
    ['columns', 'Make a bar chart', 'Ein Säulendiagramm zeichnen', `arcade draw image drawLine (canvas) x 18 y 100 width 142 height 100 color 1
arcade draw image fillRect (canvas) x 35 y 76 width 20 height 24 color 3
arcade draw image fillRect (canvas) x 70 y 54 width 20 height 46 color 7
arcade draw image fillRect (canvas) x 105 y 32 width 20 height 68 color 9`],
    ['rings', 'Draw concentric circles', 'Konzentrische Kreise zeichnen', `set radius to 8
REPEAT 5:
  arcade draw image circle drawCircle (canvas) x 80 y 60 radius radius color (radius / 8 + 1)
  change radius by 8`, ['radius']],
    ['progress', 'Calculate a progress bar', 'Einen Fortschrittsbalken berechnen', `set progress to 65
arcade draw image fillRect (canvas) x 28 y 52 width 104 height 16 color 1
arcade draw image fillRect (canvas) x 29 y 53 width 102 height 14 color 0
arcade draw image fillRect (canvas) x 30 y 54 width progress height 12 color 7
arcade print ("65%") on image (canvas) x (70) y (76) color (1) font auto`, ['progress']],
    ['mountains', 'Draw a mountain skyline', 'Eine Bergsilhouette zeichnen', `arcade mutate image fill (canvas) color 8 replacement 0
arcade draw image circle fillCircle (canvas) x 122 y 30 radius 13 color 5
arcade draw image drawLine (canvas) x 0 y 105 width 53 height 37 color 10
arcade draw image drawLine (canvas) x 53 y 37 width 95 height 99 color 10
arcade draw image drawLine (canvas) x 72 y 105 width 111 height 61 color 10
arcade draw image drawLine (canvas) x 111 y 61 width 159 height 105 color 10`],
    ['palette', 'Compare eight palette colors', 'Acht Palettenfarben vergleichen', `set swatch to 1
REPEAT 8:
  arcade draw image fillRect (canvas) x (12 + (swatch - 1) * 17) y 36 width 14 height 48 color swatch
  change swatch by 1`, ['swatch']],
    ['tiles', 'Use a loop to draw nested frames', 'Rahmen mit einer Schleife zeichnen', `set inset to 6
REPEAT 6:
  arcade draw image fillRect (canvas) x inset y inset width (160 - 2 * inset) height (120 - 2 * inset) color (inset / 6)
  change inset by 6`, ['inset']],
    ['flag', 'Draw a three-band flag', 'Eine Flagge mit drei Streifen zeichnen', `arcade draw image fillRect (canvas) x 25 y 25 width 110 height 23 color 8
arcade draw image fillRect (canvas) x 25 y 48 width 110 height 23 color 1
arcade draw image fillRect (canvas) x 25 y 71 width 110 height 23 color 2
arcade draw image circle fillCircle (canvas) x 80 y 60 radius 9 color 5`],
    ['clock', 'Draw clock hands', 'Uhrzeiger zeichnen', `arcade draw image circle drawCircle (canvas) x 80 y 60 radius 45 color 4
arcade draw image drawLine (canvas) x 80 y 60 width 80 height 27 color 6
arcade draw image drawLine (canvas) x 80 y 60 width 106 height 76 color 9
arcade draw image circle fillCircle (canvas) x 80 y 60 radius 3 color 1`]
];

export default devices.flatMap(machine => scenes.map(([id, en, de, statements, globals = []]) => {
    const body = statements.split('\n').map(line => '  ' + line).join('\n');
    const declarations = ['canvas', ...globals].map(name => `GLOBAL ${name}`).join('\n');
    return {
        id: `${machine}-pseudocode-screen-${id}`, title: {en, de}, machine, language: 'pseudocode', kind: 'simulator',
        source: `DEVICE ${machine.toUpperCase()}

${declarations}

SPRITE Game:
WHEN arcade source starts:
  declare arcade source reference canvas as "Image"
  hide
  set canvas to (arcade new image width (160) height (120))
${body}
  arcade set background image (canvas)
`
    };
}));
