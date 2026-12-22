import * as THREE from 'three';
import { createRandom } from './random.js';

// Every texture is drawn in code on a canvas, so there are no image files to download
// or license. Each one repeats without a seam.

const SIZE = 512;

function speckle(ctx, random, count, colors, maxSize = 2) {
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = random.pick(colors);
    ctx.fillRect(random.next() * SIZE, random.next() * SIZE, random.between(1, maxSize), random.between(1, maxSize));
  }
}

/** Large soft patches, drawn on all sides so that they wrap at the edges. `rgb` is 'r,g,b'. */
function blotches(ctx, random, count, rgb, opacity, minRadius, maxRadius) {
  for (let i = 0; i < count; i++) {
    const x = random.next() * SIZE;
    const y = random.next() * SIZE;
    const radius = random.between(minRadius, maxRadius);
    for (const ox of [-SIZE, 0, SIZE]) {
      for (const oy of [-SIZE, 0, SIZE]) {
        const gradient = ctx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, radius);
        gradient.addColorStop(0, `rgba(${rgb},${opacity})`);
        gradient.addColorStop(1, `rgba(${rgb},0)`);
        ctx.fillStyle = gradient;
        ctx.fillRect(x + ox - radius, y + oy - radius, radius * 2, radius * 2);
      }
    }
  }
}

function fill(ctx, color) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, SIZE, SIZE);
}

function shade(hex, amount) {
  const color = new THREE.Color(hex);
  color.offsetHSL(0, 0, amount);
  return `#${color.getHexString()}`;
}

/** Rows of blocks with a gap between them, each row shifted by half a block. */
function courses(ctx, random, { rows, columns, gap, gapColor, colors, vary }) {
  fill(ctx, gapColor);
  const height = SIZE / rows;
  const width = SIZE / columns;
  for (let row = 0; row < rows; row++) {
    const shift = row % 2 ? width / 2 : 0;
    for (let column = 0; column < columns; column++) {
      ctx.fillStyle = shade(random.pick(colors), random.between(-vary, vary));
      const x = column * width + shift;
      for (const wrap of [0, -SIZE]) {
        ctx.fillRect(x + wrap + gap / 2, row * height + gap / 2, width - gap, height - gap);
      }
    }
  }
}

const PAINTERS = {
  asphalt(ctx, random) {
    fill(ctx, '#6a6c70');
    blotches(ctx, random, 14, '50,52,56', 0.18, 50, 140);
    speckle(ctx, random, 9000, ['#5e6064', '#74767a', '#63656a', '#7d7f82'], 2.5);
  },
  paving(ctx, random) {
    fill(ctx, '#b9b6ae');
    blotches(ctx, random, 12, '120,115,105', 0.16, 40, 120);
    speckle(ctx, random, 5000, ['#b0ada5', '#c2bfb7', '#a9a69e'], 2.5);
    ctx.strokeStyle = '#86837b';
    ctx.lineWidth = 5;
    ctx.strokeRect(0, 0, SIZE, SIZE);
    ctx.beginPath();
    ctx.moveTo(SIZE / 2, 0);
    ctx.lineTo(SIZE / 2, SIZE);
    ctx.moveTo(0, SIZE / 2);
    ctx.lineTo(SIZE, SIZE / 2);
    ctx.stroke();
  },
  concrete(ctx, random) {
    fill(ctx, '#a9aaa8');
    blotches(ctx, random, 16, '120,122,122', 0.2, 40, 130);
    blotches(ctx, random, 10, '210,210,205', 0.2, 40, 110);
    speckle(ctx, random, 3500, ['#9fa09e', '#b2b3b1'], 2.5);
    ctx.fillStyle = '#7f807e';
    ctx.fillRect(0, 0, 4, SIZE);
    for (const x of [90, 422]) {
      for (const y of [90, 422]) {
        ctx.beginPath();
        ctx.arc(x, y, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  },
  grass(ctx, random) {
    fill(ctx, '#6d8b4a');
    blotches(ctx, random, 16, '70,100,45', 0.35, 40, 120);
    speckle(ctx, random, 12000, ['#5e7d3f', '#7d9b57', '#88a35f', '#557338'], 4);
  },
  brick(ctx, random) {
    courses(ctx, random, {
      rows: 16, columns: 6, gap: 5, gapColor: '#c4b8a8',
      colors: ['#a4553f', '#97493a', '#b0614a', '#8f4a3c'], vary: 0.03,
    });
    speckle(ctx, random, 3500, ['rgba(60,25,18,0.25)', 'rgba(255,220,200,0.18)'], 3);
  },
  plaster(ctx, random) {
    fill(ctx, '#e3d3ae');
    blotches(ctx, random, 10, '205,186,142', 0.25, 60, 150);
    speckle(ctx, random, 6000, ['#dccca6', '#e9dab8', '#d8c79f'], 2.5);
  },
  siding(ctx, random) {
    const boards = 10;
    const height = SIZE / boards;
    for (let i = 0; i < boards; i++) {
      ctx.fillStyle = shade('#9fb9c4', random.between(-0.015, 0.015));
      ctx.fillRect(0, i * height, SIZE, height);
      ctx.fillStyle = 'rgba(40,60,70,0.45)';
      ctx.fillRect(0, (i + 1) * height - 5, SIZE, 5);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(0, i * height, SIZE, 3);
    }
    speckle(ctx, random, 2000, ['rgba(60,80,90,0.12)', 'rgba(255,255,255,0.12)'], 4);
  },
  shingles(ctx, random) {
    courses(ctx, random, {
      rows: 10, columns: 8, gap: 5, gapColor: '#33363c',
      colors: ['#555a63', '#4c5159', '#5f646d'], vary: 0.02,
    });
  },
  tiles(ctx, random) {
    courses(ctx, random, {
      rows: 10, columns: 10, gap: 6, gapColor: '#6d3323',
      colors: ['#b4583b', '#a94f34', '#bd6444'], vary: 0.02,
    });
  },
  bark(ctx, random) {
    fill(ctx, '#6b4f38');
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = random.pick(['#5a412d', '#7b5d44', '#4e3827']);
      ctx.fillRect(random.next() * SIZE, 0, random.between(2, 8), SIZE);
    }
  },
  leaves(ctx, random) {
    fill(ctx, '#5b8040');
    for (let i = 0; i < 1800; i++) {
      ctx.fillStyle = random.pick(['#4b6e33', '#6e9550', '#7fa45d', '#446430']);
      ctx.beginPath();
      ctx.ellipse(random.next() * SIZE, random.next() * SIZE, 12, 6, random.between(0, Math.PI), 0, Math.PI * 2);
      ctx.fill();
    }
  },
  offices(ctx, random) {
    fill(ctx, '#9aa3ad');
    const cell = SIZE / 8;
    for (let row = 0; row < 8; row++) {
      for (let column = 0; column < 8; column++) {
        ctx.fillStyle = random.pick(['#64707e', '#6f7c8b', '#5a6573', '#b8c4cf']);
        ctx.fillRect(column * cell + 12, row * cell + 14, cell - 24, cell - 28);
      }
    }
  },
};

/** Metres covered by one repeat of each texture. */
const REPEAT = {
  asphalt: 4, paving: 3, concrete: 4, grass: 4, brick: 1.6, plaster: 4, siding: 2,
  shingles: 2.4, tiles: 2.4, bark: 1, leaves: 2, offices: 16,
};

/** One material per texture. `userData.repeat` tells the world builder how to tile it. */
export function createSurfaceMaterials(anisotropy) {
  const materials = {};
  Object.entries(PAINTERS).forEach(([name, paint], index) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIZE;
    paint(canvas.getContext('2d'), createRandom(index + 1));
    const map = new THREE.CanvasTexture(canvas);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = anisotropy;
    materials[name] = new THREE.MeshLambertMaterial({ map });
    materials[name].userData.repeat = REPEAT[name];
  });
  return materials;
}
