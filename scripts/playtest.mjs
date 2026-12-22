// Plays the whole level in a real browser: npm run playtest
// Fails if the page logs an error, a control doesn't work, or the level can't be won.
import assert from 'node:assert/strict';
import { withGame } from './browser.mjs';

/** Stand in front of a stain and sweep the aim over it. Runs inside the page. */
function cleanStain(index) {
  const { game } = window;
  const stain = game.stains[index];
  const centre = stain.mesh.position;
  const onWall = stain.normal.y === 0;
  const away = onWall ? 3.5 : 1.2;
  const towardsRoad = centre.z > 0 ? -1 : 1;
  game.player.x = centre.x + stain.normal.x * away;
  game.player.z = centre.z + (onWall ? stain.normal.z * away : towardsRoad * away);
  for (let i = 0; i < 30; i++) game.update(1 / 60);

  let frames = 0;
  const rows = Math.ceil(stain.height / 0.35);
  const columns = Math.ceil(stain.width / 0.2);
  for (let row = 0; row <= rows; row++) {
    for (let column = 0; column <= columns && !stain.done; column++) {
      const across = (row % 2 ? 1 - column / columns : column / columns) - 0.5;
      const target = centre.clone().set(across * stain.width, (0.5 - row / rows) * stain.height, 0);
      stain.mesh.localToWorld(target).sub(game.camera.position);
      game.player.yaw = Math.atan2(-target.x, -target.z);
      game.player.pitch = Math.atan2(target.y, Math.hypot(target.x, target.z));
      game.update(1 / 60);
      frames++;
    }
  }
  return { done: stain.done, progress: stain.progress, frames };
}

await withGame({ width: 960, height: 540 }, async (page, url) => {
  const problems = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') problems.push(message.text()); });

  await page.goto(url);
  await page.getByRole('button', { name: 'Start cleaning' }).click();
  await page.waitForFunction(() => window.game.state === 'playing');
  const left = () => page.locator('#stains-left').textContent().then(Number);
  const stains = await page.evaluate(() => window.game.stains.map((stain) => stain.kind));
  assert.equal(await left(), stains.length);

  // Walk and look around with real input.
  const before = await page.evaluate(() => ({ x: window.game.player.x, yaw: window.game.player.yaw }));
  await page.keyboard.down('w');
  await page.waitForFunction((x) => window.game.player.x > x + 1, before.x);
  await page.keyboard.up('w');
  await page.mouse.move(480, 270);
  await page.mouse.move(600, 270, { steps: 4 });
  await page.waitForFunction((yaw) => window.game.player.yaw !== yaw, before.yaw);

  // From here the script advances the game itself, so slow machines get the same result.
  await page.evaluate(() => window.game.renderer.setAnimationLoop(null));
  await page.mouse.down();

  await page.keyboard.press('2');
  const wrongTool = await page.evaluate(cleanStain, stains.indexOf('grime'));
  assert.equal(wrongTool.progress, 0, 'the broom must not clean grime');

  const keys = { grime: '1', dust: '2', spill: '3' };
  for (const [index, kind] of stains.entries()) {
    await page.keyboard.press(keys[kind]);
    const result = await page.evaluate(cleanStain, index);
    assert.ok(result.done, `stain ${index} (${kind}) only got to ${Math.round(result.progress * 100)}%`);
    assert.equal(await left(), stains.length - index - 1);
    console.log(`Cleaned ${kind} in ${(result.frames / 60).toFixed(1)}s, ${await left()} left`);
  }

  assert.equal(await page.evaluate(() => window.game.state), 'won');
  await page.getByRole('heading', { name: 'Level complete' }).waitFor();
  await page.mouse.up();
  await page.waitForFunction(() => document.pointerLockElement === null);

  await page.getByRole('button', { name: 'Play again' }).click();
  await page.waitForFunction(() => window.game.state === 'playing');
  assert.equal(await left(), stains.length);

  await page.evaluate(() => document.exitPointerLock());
  await page.getByRole('heading', { name: 'Paused' }).waitFor();

  assert.deepEqual(problems, []);
  console.log('Level can be won, replayed and paused.');
});
