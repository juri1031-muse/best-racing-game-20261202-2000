// Sunset Ridge GP — shared constants: canvas, race format and the circuit layout.
// The circuit is one closed loop of centreline points on the 960x600 canvas.
// Cars race 3 laps; the chequered start/finish line sits on the bottom straight.

export const VIEW_WIDTH = 960;
export const VIEW_HEIGHT = 600;

export const TOTAL_LAPS = 3;
export const RACER_COUNT = 4;
export const ROAD_HALF_WIDTH = 34;

// Centreline of the Sunset Ridge circuit, clockwise, starting on the bottom
// straight just before the finish line. The shape is deliberately memorable:
// a long bottom straight, a tight hairpin on the right, an S-bend across the
// top and a sweeping downhill left-hander back to the straight.
export const TRACK_POINTS = [
  [300, 508], [430, 508], [560, 508], [680, 500],
  [770, 470], [820, 415], [800, 350], [735, 320],
  [700, 260], [735, 205], [700, 150], [610, 128],
  [520, 148], [440, 128], [350, 105], [255, 118],
  [185, 160], [150, 235], [165, 320], [140, 400],
  [175, 465], [235, 500],
];

// Where each car lines up on the grid, as an offset behind the finish line.
export const GRID_SLOTS = [
  { back: 26, side: -16 },
  { back: 26, side: 16 },
  { back: 58, side: -16 },
  { back: 58, side: 16 },
];

// The four entrants: the player plus three rivals with distinct silhouettes,
// colours, top speeds and cornering styles, so the field stays close.
export const RACERS = [
  { name: 'YOU · Kestrel', body: '#ffcf3f', trim: '#20242c', topSpeed: 252, accel: 148, grip: 3.4, skill: 1.0 },
  { name: 'Rin · Foxfire', body: '#ef4b3a', trim: '#ffffff', topSpeed: 258, accel: 142, grip: 3.1, skill: 0.97 },
  { name: 'Bo · Badger', body: '#3f8fef', trim: '#10233c', topSpeed: 246, accel: 156, grip: 3.6, skill: 0.95 },
  { name: 'Mae · Moth', body: '#37c978', trim: '#0f3520', topSpeed: 250, accel: 138, grip: 3.2, skill: 0.93 },
];

export const COUNTDOWN_SECONDS = 3;
export const FINISH_BANNER_SECONDS = 6;
