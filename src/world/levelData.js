export const LEVEL_DATA = {
  width: 3100,
  spawn: { x: 120, y: 360 },
  goal: { x: 2940, y: 348, width: 84, height: 112 },

  platforms: [
    { x: 0, y: 460, w: 960, h: 120, kind: 'ground' },
    { x: 1100, y: 460, w: 860, h: 120, kind: 'ground' },
    { x: 2100, y: 460, w: 1000, h: 120, kind: 'ground' },
    { x: 360, y: 350, w: 160, h: 28, kind: 'wood' },
    { x: 640, y: 270, w: 170, h: 28, kind: 'wood' },
    { x: 1260, y: 345, w: 180, h: 28, kind: 'wood' },
    { x: 1580, y: 265, w: 180, h: 28, kind: 'wood' },
    { x: 2320, y: 340, w: 190, h: 28, kind: 'wood' },
  ],

  coins: [
    { x: 440, y: 305 }, { x: 725, y: 225 }, { x: 880, y: 415 },
    { x: 1350, y: 300 }, { x: 1670, y: 220 }, { x: 1840, y: 415 },
    { x: 2415, y: 295 }, { x: 2640, y: 415 }, { x: 2760, y: 415 },
  ],

  checkpoints: [
    { x: 1180, y: 460, activated: false },
    { x: 2190, y: 460, activated: false },
  ],

  enemies: [
    { type: 'mask', x: 760, y: 416, minX: 560, maxX: 920, speed: 95, hp: 2 },
    { type: 'spirit', x: 1520, y: 416, minX: 1160, maxX: 1890, speed: 125, hp: 2 },
    { type: 'mask', x: 2560, y: 416, minX: 2240, maxX: 2840, speed: 115, hp: 3 },
  ],
};
