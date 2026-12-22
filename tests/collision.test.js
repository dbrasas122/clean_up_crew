import assert from 'node:assert/strict';
import { test } from 'node:test';
import { resolveCollisions } from '../src/collision.js';

const bounds = { minX: -10, maxX: 10, minZ: -10, maxZ: 10 };
const house = { minX: 0, maxX: 4, minZ: 0, maxZ: 4 };

test('leaves the player alone in the open', () => {
  assert.deepEqual(resolveCollisions(-5, -5, 0.4, [house], bounds), { x: -5, z: -5 });
});

test('stops the player at a wall but lets them slide along it', () => {
  assert.deepEqual(resolveCollisions(-0.1, 2, 0.4, [house], bounds), { x: -0.4, z: 2 });
});

test('pushes the player out by the closest side when inside a box', () => {
  assert.deepEqual(resolveCollisions(3.8, 2, 0.4, [house], bounds), { x: 4.4, z: 2 });
});

test('keeps the player inside the level', () => {
  assert.deepEqual(resolveCollisions(50, -50, 0.4, [], bounds), { x: 9.6, z: -9.6 });
});
