// Everything that defines the level: sizes in metres, x runs along the street,
// z runs across it, y is up. Edit this file to move houses or add stains.

export const BOUNDS = { minX: -16, maxX: 16, minZ: -14, maxZ: 14 };
export const ROAD_HALF_WIDTH = 4;
export const SIDEWALK_WIDTH = 3;
export const KERB_HEIGHT = 0.12;
export const WALL_HEIGHT = 3;

export const SPAWN = { x: -13.5, z: 1.5, yaw: -1.42 };

/** Height of the ground at a point: the road is one kerb lower than the rest. */
export function groundHeight(z) {
  return Math.abs(z) > ROAD_HALF_WIDTH ? KERB_HEIGHT : 0;
}

// `front` is the z of the front wall. Houses with a negative front face south (+z)
// and the others face north (-z). Doors and windows are placed on the front wall,
// with x measured from the middle of the house as you look at it.
export const HOUSES = [
  {
    x: -8, front: -7, width: 8, depth: 7, height: 5.6,
    wall: 'brick', roof: 'shingles', door: '#2f5d50', doorX: -2.6,
    windows: [[2.6, 1.6], [-2.6, 4.1], [2.6, 4.1]],
  },
  {
    x: 6, front: -7, width: 8, depth: 7, height: 5.6,
    wall: 'plaster', roof: 'tiles', door: '#7a3b2e', doorX: 2.6,
    windows: [[-2.6, 1.6], [0, 1.6], [-2.6, 4.1], [2.6, 4.1]],
  },
  {
    x: 1, front: 7, width: 10, depth: 7, height: 3.4,
    wall: 'siding', roof: 'shingles', door: '#b5482f', doorX: 3.2,
    windows: [[-3.3, 1.65]],
  },
];

// Each kind of stain is cleaned by one tool.
//   grime: walls, pressure washer    dust: ground, broom    spill: ground, mop
// `faces` is the direction the dirty surface points. `size` is [width, height] on a
// wall and [x length, z length] on the ground.
export const STAINS = [
  { kind: 'grime', faces: '+z', at: [-8, 1.55, -7], size: [3.2, 2.3] },
  { kind: 'grime', faces: '+z', at: [6, 4.1, -7], size: [3, 1.9] },
  { kind: 'grime', faces: '-z', at: [1, 1.6, 7], size: [3.4, 2.3] },
  { kind: 'grime', faces: '+x', at: [-4, 1.6, -10.4], size: [3, 2.3] },
  { kind: 'grime', faces: '-x', at: [16, 1.5, 0], size: [4, 2.3] },

  { kind: 'dust', faces: 'up', at: [-1, 0, -5.5], size: [3, 2.2] },
  { kind: 'dust', faces: 'up', at: [8, 0, 1.4], size: [3.2, 2.6] },
  { kind: 'dust', faces: 'up', at: [-7, 0, 5.5], size: [3.2, 2.2] },
  { kind: 'dust', faces: 'up', at: [-1, 0, -10.8], size: [3.4, 3] },

  { kind: 'spill', faces: 'up', at: [-4.5, 0, 0.6], size: [2.6, 2.2] },
  { kind: 'spill', faces: 'up', at: [8.5, 0, 5.5], size: [2.6, 2] },
  { kind: 'spill', faces: 'up', at: [8.6, 0, -5.5], size: [2.6, 2] },
];

export const LAMPS = [[-11, -4.5], [2, 4.5], [13, -4.5]];
export const TREES = [[-13, 10.5], [-8.5, 11.5], [12.8, 10.8]];
export const DUMPSTER = { x: 12.9, z: -11.6, width: 3, depth: 1.6, height: 1.4 };

const POST = 0.12;
const box = (x, z, halfX, halfZ) => ({
  minX: x - halfX, maxX: x + halfX, minZ: z - halfZ, maxZ: z + halfZ,
});

/** Solid things the player can't walk through, seen from above. */
export function levelColliders() {
  return [
    ...HOUSES.map((h) => box(h.x, h.front + (Math.sign(h.front) * h.depth) / 2, h.width / 2, h.depth / 2)),
    ...LAMPS.map(([x, z]) => box(x, z, POST, POST)),
    ...TREES.map(([x, z]) => box(x, z, 0.2, 0.2)),
    box(DUMPSTER.x, DUMPSTER.z, DUMPSTER.width / 2, DUMPSTER.depth / 2),
  ];
}
