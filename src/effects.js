import * as THREE from 'three';

const COUNT = 260;
const LOOKS = {
  washer: { color: '#eaf6ff', speed: 1.6, rise: 0.8, life: 0.45, gravity: 6 },
  broom: { color: '#b08a57', speed: 0.9, rise: 0.7, life: 0.7, gravity: 1.2 },
  mop: { color: '#cfeaf7', speed: 0.8, rise: 0.6, life: 0.4, gravity: 5 },
};

/** The washer's jet, and the droplets and dust that fly off a surface. */
export class Effects {
  constructor(scene) {
    this.next = 0;
    this.alive = 0;
    this.positions = new Float32Array(COUNT * 3).fill(-100);
    this.colors = new Float32Array(COUNT * 3);
    this.velocities = new Float32Array(COUNT * 3);
    this.life = new Float32Array(COUNT);
    this.gravity = new Float32Array(COUNT);
    this.tints = Object.fromEntries(Object.entries(LOOKS).map(([id, look]) => [id, new THREE.Color(look.color)]));

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));
    this.points = new THREE.Points(geometry, new THREE.PointsMaterial({
      size: 0.055, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false,
    }));
    this.points.frustumCulled = false;
    this.points.visible = false;

    // One metre long along +z from the origin, so scaling z sets the length.
    const cone = new THREE.CylinderGeometry(0.16, 0.012, 1, 12, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5);
    this.jet = new THREE.Mesh(cone, new THREE.MeshBasicMaterial({
      color: '#eaf6ff', transparent: true, opacity: 0.38, depthWrite: false, side: THREE.DoubleSide,
    }));
    this.jet.visible = false;
    scene.add(this.points, this.jet);
  }

  spray(from, to) {
    this.jet.visible = true;
    this.jet.position.copy(from);
    this.jet.lookAt(to);
    this.jet.scale.set(1, 1, from.distanceTo(to));
  }

  splash(toolId, point, normal, count) {
    const look = LOOKS[toolId];
    const tint = this.tints[toolId];
    for (let n = 0; n < count; n++) {
      const i = this.next;
      this.next = (this.next + 1) % COUNT;
      const spread = () => (Math.random() - 0.5) * 2 * look.speed;
      this.positions.set([point.x, point.y, point.z], i * 3);
      this.velocities.set([
        normal.x * look.speed + spread(),
        normal.y * look.speed + spread() + look.rise,
        normal.z * look.speed + spread(),
      ], i * 3);
      this.colors.set([tint.r, tint.g, tint.b], i * 3);
      this.life[i] = look.life * (0.5 + Math.random() * 0.5);
      this.gravity[i] = look.gravity;
    }
    this.points.geometry.attributes.color.needsUpdate = true;
    this.points.visible = true;
  }

  update(dt) {
    this.jet.visible = false;
    if (!this.points.visible) return;
    let alive = 0;
    for (let i = 0; i < COUNT; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      const p = i * 3;
      if (this.life[i] <= 0) {
        this.positions[p + 1] = -100;
        continue;
      }
      alive++;
      this.velocities[p + 1] -= this.gravity[i] * dt;
      for (let axis = 0; axis < 3; axis++) this.positions[p + axis] += this.velocities[p + axis] * dt;
    }
    this.points.geometry.attributes.position.needsUpdate = true;
    this.points.visible = alive > 0;
  }
}
