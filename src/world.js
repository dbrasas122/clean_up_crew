import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  BOUNDS, DUMPSTER, HOUSES, KERB_HEIGHT, LAMPS, ROAD_HALF_WIDTH, SIDEWALK_WIDTH, TREES, WALL_HEIGHT,
} from './level.js';
import { createRandom } from './random.js';
import { createSurfaceMaterials } from './textures.js';

const SKY = '#bcd6e6';

/** Collects shapes and joins everything that shares a material into one mesh. */
class Builder {
  constructor() {
    this.parts = new Map();
    this.plain = new Map();
  }

  /** An untextured material, shared by everything of that colour. */
  color(hex) {
    if (!this.plain.has(hex)) this.plain.set(hex, new THREE.MeshLambertMaterial({ color: hex }));
    return this.plain.get(hex);
  }

  add(material, geometry, transform) {
    if (transform) geometry.applyMatrix4(transform);
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    if (!this.parts.has(material)) this.parts.set(material, []);
    this.parts.get(material).push(flat);
  }

  /** A box centred on x and z that stands on `y`. Textures keep their real size. */
  box(material, [width, height, depth], [x, y, z], parent) {
    const geometry = new THREE.BoxGeometry(width, height, depth);
    const repeat = material.userData.repeat;
    if (repeat) {
      const uv = geometry.attributes.uv;
      const faces = [[depth, height], [depth, height], [width, depth], [width, depth], [width, height], [width, height]];
      for (let i = 0; i < uv.count; i++) {
        const [u, v] = faces[Math.floor(i / 4)];
        uv.setXY(i, (uv.getX(i) * u) / repeat, (uv.getY(i) * v) / repeat);
      }
    }
    const transform = new THREE.Matrix4().makeTranslation(x, y + height / 2, z);
    this.add(material, geometry, parent ? transform.premultiply(parent) : transform);
  }

  build({ shadows }) {
    const group = new THREE.Group();
    for (const [material, geometries] of this.parts) {
      const mesh = new THREE.Mesh(mergeGeometries(geometries), material);
      mesh.castShadow = mesh.receiveShadow = shadows;
      mesh.matrixAutoUpdate = false;
      group.add(mesh);
    }
    return group;
  }
}

function addGround(builder, materials) {
  const width = BOUNDS.maxX - BOUNDS.minX;
  const yardDepth = BOUNDS.maxZ - ROAD_HALF_WIDTH - SIDEWALK_WIDTH;
  const strip = (material, depth, z, top) => builder.box(material, [width, 0.4, depth], [0, top - 0.4, z]);

  strip(materials.asphalt, ROAD_HALF_WIDTH * 2, 0, 0);
  for (const side of [-1, 1]) {
    strip(materials.paving, SIDEWALK_WIDTH, side * (ROAD_HALF_WIDTH + SIDEWALK_WIDTH / 2), KERB_HEIGHT);
    const yard = side < 0 ? materials.concrete : materials.grass;
    strip(yard, yardDepth, side * (BOUNDS.maxZ - yardDepth / 2), KERB_HEIGHT);
  }
  for (let x = BOUNDS.minX + 1.5; x < BOUNDS.maxX; x += 3.6) {
    builder.box(builder.color('#e8e4d4'), [1.8, 0.01, 0.16], [x, 0, 0]);
  }
}

function addPerimeter(builder, materials) {
  const width = BOUNDS.maxX - BOUNDS.minX;
  const depth = BOUNDS.maxZ - BOUNDS.minZ;
  const thickness = 0.4;
  const cap = builder.color('#8b8c8a');
  for (const side of [-1, 1]) {
    const z = side * (BOUNDS.maxZ + thickness / 2);
    const x = side * (BOUNDS.maxX + thickness / 2);
    builder.box(materials.concrete, [width + thickness * 2, WALL_HEIGHT, thickness], [0, 0, z]);
    builder.box(cap, [width + 1, 0.15, thickness + 0.2], [0, WALL_HEIGHT, z]);
    builder.box(materials.concrete, [thickness, WALL_HEIGHT, depth], [x, 0, 0]);
    builder.box(cap, [thickness + 0.2, 0.15, depth], [x, WALL_HEIGHT, 0]);
  }
}

/** The triangle of wall under a sloped roof, at one end of the house. */
function gable(halfDepth, rise, x, base, repeat, flip) {
  const points = [[-halfDepth, 0], [halfDepth, 0], [0, rise]];
  if (flip) points.reverse();
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points.flatMap(([z, y]) => [x, base + y, z]), 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(points.flatMap(() => [flip ? 1 : -1, 0, 0]), 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(points.flatMap(([z, y]) => [z / repeat, y / repeat]), 2));
  return geometry;
}

function addHouse(builder, materials, house) {
  const { width, depth, height } = house;
  const wall = materials[house.wall];
  const trim = builder.color('#eee9dd');
  const glass = builder.color('#4c6478');
  const shine = builder.color('#7f9bb0');

  // Local space: the middle of the house is the origin and the front faces +z.
  const side = Math.sign(house.front);
  const place = new THREE.Matrix4()
    .makeRotationY(side > 0 ? Math.PI : 0)
    .setPosition(house.x, KERB_HEIGHT, house.front + (side * depth) / 2);
  const front = depth / 2;
  const box = (material, size, position) => builder.box(material, size, position, place);

  box(wall, [width, height, depth], [0, 0, 0]);

  const rise = depth * 0.28;
  const slope = Math.hypot(front, rise);
  const overhang = 0.45;
  for (const direction of [-1, 1]) {
    const roof = new THREE.BoxGeometry(width + overhang * 2, 0.16, slope + overhang);
    const uv = roof.attributes.uv;
    const repeat = materials[house.roof].userData.repeat;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (uv.getX(i) * width) / repeat, (uv.getY(i) * slope) / repeat);
    }
    const transform = new THREE.Matrix4()
      .makeRotationX(direction * Math.atan2(rise, front))
      .multiply(new THREE.Matrix4().makeTranslation(0, 0.08, (direction * (slope + overhang)) / 2));
    const lift = new THREE.Matrix4().makeTranslation(0, height + rise, 0);
    builder.add(materials[house.roof], roof, transform.premultiply(lift).premultiply(place));
    builder.add(wall, gable(front, rise, (direction * width) / 2, height, wall.userData.repeat, direction > 0), place);
  }

  const doorX = house.doorX;
  box(trim, [1.35, 2.35, 0.08], [doorX, 0, front + 0.03]);
  box(builder.color(house.door), [1.1, 2.2, 0.12], [doorX, 0, front + 0.05]);
  box(builder.color('#d9b44a'), [0.08, 0.08, 0.1], [doorX + 0.4, 1.05, front + 0.14]);
  box(materials.concrete, [1.7, 0.08, 0.6], [doorX, 0, front + 0.3]);

  for (const [x, y] of house.windows) {
    box(trim, [1.35, 1.45, 0.08], [x, y - 0.725, front + 0.03]);
    box(glass, [1.11, 1.21, 0.1], [x, y - 0.605, front + 0.04]);
    box(shine, [1.11, 0.4, 0.1], [x, y + 0.205, front + 0.042]);
    box(trim, [0.06, 1.21, 0.12], [x, y - 0.605, front + 0.045]);
    box(trim, [1.11, 0.06, 0.12], [x, y - 0.03, front + 0.045]);
    box(trim, [1.55, 0.08, 0.22], [x, y - 0.8, front + 0.1]);
  }
}

function addProps(builder, materials) {
  const metal = builder.color('#3b4248');
  for (const [x, z] of LAMPS) {
    const towardsRoad = -Math.sign(z);
    builder.box(metal, [0.28, 0.3, 0.28], [x, KERB_HEIGHT, z]);
    builder.box(metal, [0.12, 4.6, 0.12], [x, KERB_HEIGHT, z]);
    builder.box(metal, [0.1, 0.1, 1.3], [x, 4.65, z + towardsRoad * 0.6]);
    builder.box(builder.color('#fff3cf'), [0.26, 0.1, 0.5], [x, 4.56, z + towardsRoad * 1.05]);
  }

  TREES.forEach(([x, z], index) => {
    builder.box(materials.bark, [0.34, 2.4, 0.34], [x, KERB_HEIGHT, z]);
    for (const [dx, y, dz, radius] of [[0, 3.3, 0, 1.3], [0.7, 2.8, 0.4, 0.85], [-0.6, 2.9, -0.5, 0.9]]) {
      const crown = new THREE.IcosahedronGeometry(radius, 1);
      builder.add(materials.leaves, crown, new THREE.Matrix4().makeRotationY(index).setPosition(x + dx, y, z + dz));
    }
  });

  const { x, z, width, depth, height } = DUMPSTER;
  const green = builder.color('#3f6b52');
  builder.box(green, [width, height, depth], [x, KERB_HEIGHT, z]);
  builder.box(builder.color('#2c3a34'), [width + 0.1, 0.1, depth + 0.1], [x, KERB_HEIGHT + height, z]);
  for (const dx of [-1, 0, 1]) {
    builder.box(builder.color('#35594a'), [0.1, height - 0.1, 0.08], [x + dx, KERB_HEIGHT, z + depth / 2]);
  }
}

/** Plain towers outside the walls, so the street feels like part of a city. */
function createSkyline(materials) {
  const builder = new Builder();
  const random = createRandom(77);
  const count = 26;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const distance = random.between(36, 58);
    const height = random.between(9, 27);
    const position = [Math.cos(angle) * distance * 1.15, -1, Math.sin(angle) * distance];
    builder.box(materials.offices, [random.between(7, 13), height, random.between(7, 13)], position);
  }
  return builder.build({ shadows: false });
}

function addLight(scene) {
  scene.add(new THREE.HemisphereLight('#dcecf7', '#8d8674', 2.1));
  const sun = new THREE.DirectionalLight('#fff1d6', 2.6);
  sun.position.set(-14, 22, 13);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = sun.shadow.camera.bottom = -23;
  sun.shadow.camera.right = sun.shadow.camera.top = 23;
  sun.shadow.camera.far = 60;
  sun.shadow.normalBias = 0.04;
  scene.add(sun);
}

/** Builds the street. `solids` is what a tool's aim can hit. */
export function createWorld(renderer) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(SKY);
  scene.fog = new THREE.Fog(SKY, 30, 95);

  const materials = createSurfaceMaterials(Math.min(8, renderer.capabilities.getMaxAnisotropy()));
  const builder = new Builder();
  addGround(builder, materials);
  addPerimeter(builder, materials);
  for (const house of HOUSES) addHouse(builder, materials, house);
  addProps(builder, materials);

  const solids = builder.build({ shadows: true });
  scene.add(solids, createSkyline(materials));
  addLight(scene);
  return { scene, solids };
}
