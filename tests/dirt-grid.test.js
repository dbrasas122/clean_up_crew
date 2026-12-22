import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DirtGrid } from '../src/dirt-grid.js';

const allDirty = () => true;

test('starts dirty and counts only the dirty cells', () => {
  const grid = new DirtGrid(1, 1, 0.1, (column) => column < 5);
  assert.equal(grid.total, 50);
  assert.equal(grid.progress, 0);
  assert.equal(grid.isClean, false);
});

test('cleans only what is within reach of the tool', () => {
  const grid = new DirtGrid(2, 1, 0.1, allDirty);
  assert.ok(grid.clean(0.5, 0.5, 0.2) > 0);
  assert.equal(grid.clean(0.5, 0.5, 0.2), 0, 'the same spot has nothing left to clean');
  assert.equal(grid.cells[5 * 20 + 5], 0, 'under the tool');
  assert.equal(grid.cells[5 * 20 + 15], 1, 'a metre away');
});

test('becomes clean before the very last speck is gone', () => {
  const grid = new DirtGrid(1, 1, 0.05, allDirty);
  for (let y = 0; y < 0.85; y += 0.1) {
    for (let x = 0; x <= 1; x += 0.1) grid.clean(x, y, 0.14);
  }
  assert.ok(grid.left > 0);
  assert.equal(grid.isClean, true);
  assert.equal(grid.progress, 1);
});
