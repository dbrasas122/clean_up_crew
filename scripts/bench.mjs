// Measures the running game: npm run bench
// A fixed walk down the street with the pressure washer on, repeated in fresh pages.
// Every frame is timed until the graphics card has finished it, so vsync plays no part.
import { readdir, stat } from 'node:fs/promises';
import os from 'node:os';
import { join } from 'node:path';
import { withGame } from './browser.mjs';

const RUNS = 3;
const WARM_UP = 20;
const FRAMES = 180;
const VIEWPORT = { width: 1280, height: 720 };

/** Runs inside the page. */
function measure({ warmUp, frames }) {
  const { game } = window;
  game.renderer.setAnimationLoop(null);
  game.play();
  game.working = true;
  const gl = game.renderer.getContext();
  const pixel = new Uint8Array(4);
  const times = [];
  let memory = 0;
  for (let i = -warmUp; i < frames; i++) {
    const t = Math.max(0, i) / frames;
    game.player.x = -13 + 26 * t;
    game.player.z = Math.sin(t * Math.PI * 4) * 2;
    game.player.yaw = -Math.PI / 2 + Math.sin(t * Math.PI * 6) * 1.5;
    game.player.pitch = -0.1;
    const start = performance.now();
    game.update(1 / 60);
    game.render();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    if (i >= 0) times.push(performance.now() - start);
    memory = Math.max(memory, performance.memory.usedJSHeapSize);
  }
  times.sort((a, b) => a - b);
  const { calls, triangles } = game.renderer.info.render;
  return {
    fps: 1000 / (times.reduce((sum, time) => sum + time, 0) / frames),
    median: times[Math.floor(frames / 2)],
    p99: times[Math.floor(frames * 0.99)],
    memory: memory / 1e6,
    calls,
    triangles,
  };
}

async function folderSize(folder) {
  let bytes = 0;
  for (const entry of await readdir(folder, { recursive: true, withFileTypes: true })) {
    if (entry.isFile()) bytes += (await stat(join(entry.parentPath, entry.name))).size;
  }
  return bytes;
}

const middle = (values) => values.sort((a, b) => a - b)[Math.floor(values.length / 2)];

const { runs, gpu } = await withGame(VIEWPORT, async (page, url) => {
  const results = [];
  let renderer;
  for (let run = 0; run < RUNS; run++) {
    await page.goto(url);
    const ready = await page.waitForFunction(() => window.game?.renderer.info.render.frame > 0 && performance.now());
    const load = (await ready.jsonValue()) / 1000;
    results.push({ load, ...(await page.evaluate(measure, { warmUp: WARM_UP, frames: FRAMES })) });
    renderer = await page.evaluate(() => {
      const gl = window.game.renderer.getContext();
      const info = gl.getExtension('WEBGL_debug_renderer_info');
      return gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
    });
  }
  return { runs: results, gpu: renderer };
});

const row = (name, key, digits) => {
  const values = runs.map((run) => run[key]);
  const range = `${Math.min(...values).toFixed(digits)} to ${Math.max(...values).toFixed(digits)}`;
  return `| ${name} | ${middle(values).toFixed(digits)} | ${range} |`;
};
console.log([
  '| Metric | Median | Range |',
  '| --- | --- | --- |',
  row('Average FPS', 'fps', 1),
  row('Frame time, median (ms)', 'median', 1),
  row('Frame time, 99th percentile (ms)', 'p99', 1),
  row('Peak memory, JavaScript heap (MB)', 'memory', 1),
  row('Load time to playable (s)', 'load', 2),
  `| Build size (MB) | ${((await folderSize('dist')) / 1e6).toFixed(2)} | |`,
  row('Draw calls in the last frame', 'calls', 0),
  row('Triangles in the last frame', 'triangles', 0),
  '',
  `${RUNS} runs of ${FRAMES} frames at ${VIEWPORT.width}x${VIEWPORT.height}, ${os.cpus()[0].model}, ${gpu}`,
].join('\n'));
