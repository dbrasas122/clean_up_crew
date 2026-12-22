import assert from 'node:assert/strict';
import { test } from 'node:test';
import { resolveCollisions } from '../src/collision.js';
import { BOUNDS, SPAWN, STAINS, levelColliders } from '../src/level.js';

const colliders = levelColliders();

test('the player starts in the open', () => {
  const spot = resolveCollisions(SPAWN.x, SPAWN.z, 0.4, colliders, BOUNDS);
  assert.deepEqual(spot, { x: SPAWN.x, z: SPAWN.z });
});

test('every stain is inside the level and no solid object covers it', () => {
  for (const stain of STAINS) {
    const [x, , z] = stain.at;
    assert.ok(x >= BOUNDS.minX && x <= BOUNDS.maxX && z >= BOUNDS.minZ && z <= BOUNDS.maxZ);
    if (stain.faces !== 'up') continue;
    const [halfX, halfZ] = stain.size.map((side) => side / 2);
    for (const box of colliders) {
      const overlaps = x + halfX > box.minX && x - halfX < box.maxX && z + halfZ > box.minZ && z - halfZ < box.maxZ;
      assert.equal(overlaps, false, `${stain.kind} at ${stain.at} is under something`);
    }
  }
});
