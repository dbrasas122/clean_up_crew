import * as THREE from 'three';
import { DirtGrid } from './dirt-grid.js';
import { groundHeight } from './level.js';
import { createRandom } from './random.js';

const PIXELS_PER_METRE = 96;
const CELL_SIZE = 0.12;
const FADE_SECONDS = 0.5;
const DIRTY_ALPHA = 70;

const FACING = {
  '+z': { normal: [0, 0, 1], rotation: [0, 0, 0] },
  '-z': { normal: [0, 0, -1], rotation: [0, Math.PI, 0] },
  '+x': { normal: [1, 0, 0], rotation: [0, Math.PI / 2, 0] },
  '-x': { normal: [-1, 0, 0], rotation: [0, -Math.PI / 2, 0] },
  up: { normal: [0, 1, 0], rotation: [-Math.PI / 2, 0, 0] },
};

/** Fill an uneven blob that stays inside the canvas. */
function blob(ctx, random, x, y, radiusX, radiusY, color) {
  const phase = random.between(0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i <= 48; i++) {
    const angle = (i / 48) * Math.PI * 2;
    const wobble = 0.82 + 0.1 * Math.sin(angle * 3 + phase) + 0.08 * Math.sin(angle * 7 + phase * 2);
    ctx.lineTo(x + Math.cos(angle) * radiusX * wobble, y + Math.sin(angle) * radiusY * wobble);
  }
  ctx.fill();
}

const PAINTERS = {
  grime(ctx, random, width, height) {
    // Streaks that run down from the top, then patches of mould over them.
    for (let i = 0; i < width / 9; i++) {
      const x = random.between(0.18, 0.8) * width;
      const top = random.between(0.25, 0.45) * height;
      const length = random.between(0.35, 0.52) * height;
      const streak = ctx.createLinearGradient(0, top, 0, top + length);
      streak.addColorStop(0, 'rgba(44,38,24,0)');
      streak.addColorStop(0.3, 'rgba(44,38,24,0.7)');
      streak.addColorStop(1, 'rgba(44,38,24,0)');
      ctx.fillStyle = streak;
      ctx.fillRect(x, top, random.between(3, 9), length);
    }
    blob(ctx, random, width / 2, height * 0.45, width * 0.46, height * 0.38, 'rgba(58,52,30,0.72)');
    for (let i = 0; i < 26; i++) {
      const size = random.between(0.05, 0.14) * width;
      const color = random.pick(['rgba(38,44,22,0.5)', 'rgba(30,26,16,0.5)', 'rgba(74,80,38,0.45)']);
      blob(ctx, random, random.between(0.22, 0.78) * width, random.between(0.22, 0.66) * height, size, size * 0.8, color);
    }
  },
  dust(ctx, random, width, height) {
    blob(ctx, random, width / 2, height / 2, width * 0.47, height * 0.47, 'rgba(141,106,62,0.62)');
    blob(ctx, random, width / 2, height / 2, width * 0.36, height * 0.36, 'rgba(120,86,46,0.55)');
    for (let i = 0; i < 1500; i++) {
      const angle = random.between(0, Math.PI * 2);
      const distance = Math.sqrt(random.next()) * 0.42;
      ctx.fillStyle = random.pick(['#6d4c28', '#a98350', '#c19a62', '#54391d']);
      ctx.fillRect(width * (0.5 + Math.cos(angle) * distance), height * (0.5 + Math.sin(angle) * distance), 3, 3);
    }
    for (let i = 0; i < 34; i++) {
      const angle = random.between(0, Math.PI * 2);
      const distance = Math.sqrt(random.next()) * 0.38;
      ctx.fillStyle = random.pick(['#b5651d', '#8c3f1a', '#c98a2b', '#7a5a22']);
      ctx.beginPath();
      ctx.ellipse(
        width * (0.5 + Math.cos(angle) * distance), height * (0.5 + Math.sin(angle) * distance),
        9, 4, random.between(0, Math.PI), 0, Math.PI * 2,
      );
      ctx.fill();
    }
  },
  spill(ctx, random, width, height) {
    blob(ctx, random, width / 2, height / 2, width * 0.42, height * 0.42, 'rgba(92,24,74,0.85)');
    blob(ctx, random, width * 0.47, height * 0.47, width * 0.3, height * 0.28, 'rgba(140,40,108,0.75)');
    for (let i = 0; i < 9; i++) {
      const angle = random.between(0, Math.PI * 2);
      const size = random.between(0.03, 0.07) * width;
      blob(ctx, random, width * (0.5 + Math.cos(angle) * 0.4), height * (0.5 + Math.sin(angle) * 0.4), size, size, 'rgba(92,24,74,0.85)');
    }
    ctx.strokeStyle = 'rgba(255,205,240,0.55)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(width * 0.45, height * 0.44, width * 0.2, height * 0.17, 0, Math.PI * 1.05, Math.PI * 1.6);
    ctx.stroke();
  },
};

/** One patch of dirt lying on a surface. Tools rub it out where they touch it. */
export class Stain {
  constructor(definition, seed) {
    this.kind = definition.kind;
    this.seed = seed;
    [this.width, this.height] = definition.size;

    this.canvas = document.createElement('canvas');
    this.canvas.width = Math.round(this.width * PIXELS_PER_METRE);
    this.canvas.height = Math.round(this.height * PIXELS_PER_METRE);
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 4;

    const material = new THREE.MeshLambertMaterial({ map: this.texture, transparent: true, depthWrite: false });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(this.width, this.height), material);
    this.mesh.receiveShadow = true;
    this.mesh.userData.stain = this;

    const { normal, rotation } = FACING[definition.faces];
    this.normal = new THREE.Vector3(...normal);
    this.mesh.position.set(...definition.at).addScaledVector(this.normal, 0.02);
    if (definition.faces === 'up') this.mesh.position.y += groundHeight(definition.at[2]);
    this.mesh.rotation.set(...rotation);
    this.reset();
  }

  reset() {
    const { width, height } = this.canvas;
    this.ctx.globalCompositeOperation = 'source-over';
    this.ctx.clearRect(0, 0, width, height);
    PAINTERS[this.kind](this.ctx, createRandom(this.seed), width, height);
    this.texture.needsUpdate = true;

    const pixels = this.ctx.getImageData(0, 0, width, height).data;
    const columns = Math.ceil(this.width / CELL_SIZE);
    const rows = Math.ceil(this.height / CELL_SIZE);
    this.grid = new DirtGrid(this.width, this.height, CELL_SIZE, (column, row) => {
      const x = Math.floor(((column + 0.5) / columns) * width);
      const y = Math.floor(((row + 0.5) / rows) * height);
      return pixels[(y * width + x) * 4 + 3] > DIRTY_ALPHA;
    });
    this.done = false;
    this.lastTouch = null;
    this.mesh.material.opacity = 1;
    this.mesh.visible = true;
  }

  get progress() {
    return this.done ? 1 : this.grid.progress;
  }

  /** Rub from the last touched point to this one, so a fast sweep leaves no gaps. */
  rub(uv, radius) {
    const x = uv.x * this.width;
    const y = (1 - uv.y) * this.height;
    const from = this.lastTouch ?? { x, y };
    const steps = Math.max(1, Math.ceil(Math.hypot(x - from.x, y - from.y) / (radius * 0.5)));
    for (let i = 1; i <= steps; i++) {
      this.#dab(from.x + ((x - from.x) * i) / steps, from.y + ((y - from.y) * i) / steps, radius);
    }
    this.lastTouch = { x, y };
    this.texture.needsUpdate = true;
    if (this.grid.isClean) this.done = true;
  }

  /** Call when the tool leaves the stain, so the next touch starts a new stroke. */
  release() {
    this.lastTouch = null;
  }

  #dab(x, y, radius) {
    const px = x * PIXELS_PER_METRE;
    const py = y * PIXELS_PER_METRE;
    const pr = radius * PIXELS_PER_METRE;
    const eraser = this.ctx.createRadialGradient(px, py, 0, px, py, pr);
    eraser.addColorStop(0.75, 'rgba(0,0,0,1)');
    eraser.addColorStop(1, 'rgba(0,0,0,0)');
    this.ctx.globalCompositeOperation = 'destination-out';
    this.ctx.fillStyle = eraser;
    this.ctx.fillRect(px - pr, py - pr, pr * 2, pr * 2);
    this.grid.clean(x, y, radius * 0.85);
  }

  /** Fade out the last traces once the stain counts as clean. */
  update(dt) {
    if (!this.done || !this.mesh.visible) return;
    this.mesh.material.opacity -= dt / FADE_SECONDS;
    if (this.mesh.material.opacity <= 0) this.mesh.visible = false;
  }
}
