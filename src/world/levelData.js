export const LEVEL_DATA = {
  width: 8640,
  spawn: { x: 120, y: 360 },
  goal: { x: 8420, y: 348, width: 84, height: 112 },

  platforms: [
    { x: -12000, y: 460, w: 36000, h: 4000, kind: 'ground' },
    { x: 360, y: 350, w: 160, h: 28, kind: 'wood', depthMin: 0.35, depthMax: 0.92 },
    { x: 640, y: 270, w: 170, h: 28, kind: 'wood', depthMin: 0.35, depthMax: 0.92 },
    { x: 1260, y: 345, w: 180, h: 28, kind: 'wood', depthMin: 0.35, depthMax: 0.92 },
    { x: 1580, y: 265, w: 180, h: 28, kind: 'wood', depthMin: 0.35, depthMax: 0.92 },
    { x: 2320, y: 340, w: 190, h: 28, kind: 'wood', depthMin: 0.35, depthMax: 0.92 },
    { x: 3100, y: 360, w: 190, h: 28, kind: 'wood', depthMin: 0.35, depthMax: 0.92 },
    { x: 3850, y: 285, w: 210, h: 28, kind: 'wood', depthMin: 0.35, depthMax: 0.92 },
    { x: 4650, y: 355, w: 220, h: 28, kind: 'wood', depthMin: 0.35, depthMax: 0.92 },
    { x: 5450, y: 275, w: 200, h: 28, kind: 'wood', depthMin: 0.35, depthMax: 0.92 },
    { x: 6250, y: 345, w: 230, h: 28, kind: 'wood', depthMin: 0.35, depthMax: 0.92 },
    { x: 7200, y: 285, w: 220, h: 28, kind: 'wood', depthMin: 0.35, depthMax: 0.92 },
  ],

  coins: [
    { x: 440, y: 305 }, { x: 725, y: 225 }, { x: 880, y: 415 },
    { x: 1350, y: 300 }, { x: 1670, y: 220 }, { x: 1840, y: 415 },
    { x: 2415, y: 295 }, { x: 2640, y: 415 }, { x: 2760, y: 415 },
    { x: 3200, y: 315 }, { x: 3950, y: 240 }, { x: 4750, y: 310 },
    { x: 5550, y: 230 }, { x: 6350, y: 300 }, { x: 7300, y: 240 }, { x: 8250, y: 415 },
  ],

  checkpoints: [
    { x: 1180, y: 460, activated: false },
    { x: 2190, y: 460, activated: false },
    { x: 4100, y: 460, activated: false },
    { x: 6100, y: 460, activated: false },
  ],

  enemies: [
    { type: 'mask', x: 760, y: 460, minX: 560, maxX: 920, speed: 95, hp: 2 },
    { type: 'spirit', x: 1520, y: 460, minX: 1160, maxX: 1890, speed: 125, hp: 2 },
    { type: 'mask', x: 2560, y: 460, minX: 2240, maxX: 2840, speed: 115, hp: 3 },
    { type: 'spirit', x: 3500, y: 460, minX: 3200, maxX: 3800, speed: 105, hp: 3 },
    { type: 'mask', x: 4450, y: 460, minX: 4200, maxX: 4900, speed: 120, hp: 3 },
    { type: 'spirit', x: 5350, y: 460, minX: 5100, maxX: 5800, speed: 130, hp: 3 },
    { type: 'mask', x: 6900, y: 460, minX: 6600, maxX: 7500, speed: 125, hp: 4 },
    { type: 'spirit', x: 7900, y: 460, minX: 7600, maxX: 8300, speed: 135, hp: 4 },
  ],
};
