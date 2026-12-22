import * as THREE from 'three';

/** Which tool each key selects, what it cleans, and how far and wide it reaches (metres). */
export const TOOLS = [
  { id: 'washer', name: 'Pressure washer', cleans: 'grime', dirt: 'Grime', reach: 9, radius: 0.36 },
  { id: 'broom', name: 'Broom', cleans: 'dust', dirt: 'Dust', reach: 3.6, radius: 0.46 },
  { id: 'mop', name: 'Mop', cleans: 'spill', dirt: 'Spill', reach: 3.6, radius: 0.42 },
];

const paint = (color) => new THREE.MeshLambertMaterial({ color });

function part(parent, geometry, material, [x, y, z], [rx = 0, ry = 0, rz = 0] = []) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  parent.add(mesh);
  return mesh;
}

const cylinder = (top, bottom, length) => new THREE.CylinderGeometry(top, bottom, length, 14);
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);

// Models point along -z, away from the player.

function washerModel() {
  const group = new THREE.Group();
  const yellow = paint('#f2b705');
  const dark = paint('#2b2f33');
  const steel = paint('#aab3ba');
  part(group, box(0.05, 0.06, 0.2), yellow, [0, 0, 0]);
  part(group, box(0.036, 0.03, 0.12), dark, [0, 0.04, 0.01]);
  part(group, box(0.038, 0.14, 0.05), dark, [0, -0.09, 0.06], [0.3]);
  part(group, box(0.014, 0.05, 0.012), steel, [0, -0.05, 0.005], [0.3]);
  part(group, cylinder(0.01, 0.01, 0.62), steel, [0, 0, -0.4], [Math.PI / 2]);
  part(group, cylinder(0.019, 0.022, 0.16), dark, [0, 0, -0.17], [-Math.PI / 2]);
  part(group, cylinder(0.02, 0.013, 0.06), yellow, [0, 0, -0.72], [-Math.PI / 2]);
  part(group, cylinder(0.013, 0.013, 0.5), dark, [0, -0.36, 0.18], [0.4]);
  const tip = new THREE.Object3D();
  tip.position.set(0, 0, -0.76);
  group.add(tip);
  return { group, tip, rest: [0.24, -0.2, -0.46], tilt: [0.08, 0.14, 0] };
}

function poleModel(poleColor, addHead) {
  const group = new THREE.Group();
  part(group, cylinder(0.018, 0.018, 1.5), paint(poleColor), [0, 0, -0.55], [Math.PI / 2]);
  const head = new THREE.Group();
  head.position.set(0, 0, -1.3);
  head.rotation.x = 0.75;
  group.add(head);
  addHead(head);
  return { group, rest: [0.42, -0.5, -0.35], tilt: [0.12, 0.26, 0] };
}

function broomModel() {
  return poleModel('#c98f4e', (head) => {
    part(head, box(0.46, 0.06, 0.09), paint('#b5342b'), [0, 0, 0]);
    const straw = [paint('#e0b860'), paint('#cda24a')];
    for (let i = 0; i < 15; i++) {
      const across = i / 14 - 0.5;
      part(head, box(0.026, 0.2, 0.06), straw[i % 2], [across * 0.46, -0.12, 0], [0, 0, across * 0.35]);
    }
  });
}

function mopModel() {
  return poleModel('#5b8fb0', (head) => {
    part(head, box(0.26, 0.05, 0.08), paint('#2f4f63'), [0, 0, 0]);
    const cotton = [paint('#f2efe6'), paint('#d9d5c8')];
    for (let i = 0; i < 26; i++) {
      const across = (i % 13) / 12 - 0.5;
      const back = i < 13 ? -0.03 : 0.03;
      part(head, cylinder(0.014, 0.019, 0.24), cotton[(i + (i < 13 ? 0 : 1)) % 2],
        [across * 0.34, -0.13, back], [back * 5, 0, across * 0.9]);
    }
  });
}

/**
 * The tool in the player's hands. It has its own scene, drawn over the street,
 * so that it never pokes through a wall.
 */
export class Hands {
  constructor() {
    this.scene = new THREE.Scene();
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#8d8674', 2.4));
    const light = new THREE.DirectionalLight('#fff1d6', 2);
    light.position.set(-1, 2, 1);
    this.scene.add(light);

    this.rig = new THREE.Group();
    this.scene.add(this.rig);
    this.models = [washerModel(), broomModel(), mopModel()];
    for (const { group } of this.models) this.rig.add(group);
    this.time = 0;
    this.select(0);
  }

  select(index) {
    this.models.forEach(({ group }, i) => { group.visible = i === index; });
    this.model = this.models[index];
    this.raise = 1; // The new tool swings up into view.
  }

  update(dt, camera, { working, walking }) {
    this.time += dt;
    this.raise = Math.max(0, this.raise - dt * 5);
    this.rig.position.copy(camera.position);
    this.rig.quaternion.copy(camera.quaternion);

    const { group, rest, tilt, tip } = this.model;
    const bob = walking ? Math.sin(this.time * 9) * 0.012 : Math.sin(this.time * 1.8) * 0.004;
    group.position.set(rest[0], rest[1] + bob - this.raise * 0.5, rest[2]);
    group.rotation.set(...tilt);
    if (!working) return;
    if (tip) {
      group.position.z += Math.sin(this.time * 70) * 0.004;
    } else {
      group.rotation.y += Math.sin(this.time * 9) * 0.22;
      group.position.z += Math.cos(this.time * 9) * 0.05;
    }
  }

  /** Where the washer's water comes out, in world space. */
  nozzlePosition(target) {
    this.rig.updateMatrixWorld(true);
    return this.models[0].tip.getWorldPosition(target);
  }
}
