import * as THREE from 'three';
import { resolveCollisions } from './collision.js';
import { BOUNDS, SPAWN, groundHeight, levelColliders } from './level.js';

const EYE_HEIGHT = 1.65;
const RADIUS = 0.4;
const WALK_SPEED = 4.2;
const RUN_SPEED = 7;
const LOOK_SPEED = 0.0022;
const MAX_PITCH = Math.PI / 2 - 0.05;

const KEYS = {
  KeyW: 'forward', ArrowUp: 'forward',
  KeyS: 'back', ArrowDown: 'back',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'run', ShiftRight: 'run',
};

/** First-person movement: where the player stands and looks. */
export class Player {
  constructor(camera) {
    this.camera = camera;
    this.camera.rotation.order = 'YXZ';
    this.colliders = levelColliders();
    this.velocity = new THREE.Vector2();
    this.held = new Set();
    this.reset();
  }

  reset() {
    this.x = SPAWN.x;
    this.z = SPAWN.z;
    this.yaw = SPAWN.yaw;
    this.pitch = 0;
    this.eye = groundHeight(this.z) + EYE_HEIGHT;
    this.velocity.set(0, 0);
    this.releaseKeys();
    this.#moveCamera();
  }

  /** Returns true if the key is one that moves the player. */
  setKey(code, down) {
    const action = KEYS[code];
    if (!action) return false;
    if (down) this.held.add(action);
    else this.held.delete(action);
    return true;
  }

  releaseKeys() {
    this.held.clear();
  }

  look(movementX, movementY) {
    this.yaw -= movementX * LOOK_SPEED;
    this.pitch = THREE.MathUtils.clamp(this.pitch - movementY * LOOK_SPEED, -MAX_PITCH, MAX_PITCH);
  }

  get walking() {
    return this.velocity.length() > 0.5;
  }

  update(dt) {
    const is = (action) => (this.held.has(action) ? 1 : 0);
    const forward = is('forward') - is('back');
    const right = is('right') - is('left');
    const speed = is('run') ? RUN_SPEED : WALK_SPEED;
    const length = Math.hypot(forward, right) || 1;
    const sin = Math.sin(this.yaw);
    const cos = Math.cos(this.yaw);
    const targetX = ((-sin * forward + cos * right) / length) * speed;
    const targetZ = ((-cos * forward - sin * right) / length) * speed;

    // Ease towards the wanted speed, so that starting and stopping feel smooth.
    const ease = 1 - Math.exp(-14 * dt);
    this.velocity.x += (targetX - this.velocity.x) * ease;
    this.velocity.y += (targetZ - this.velocity.y) * ease;

    const position = resolveCollisions(
      this.x + this.velocity.x * dt, this.z + this.velocity.y * dt, RADIUS, this.colliders, BOUNDS,
    );
    this.x = position.x;
    this.z = position.z;
    this.eye += (groundHeight(this.z) + EYE_HEIGHT - this.eye) * ease;
    this.#moveCamera();
  }

  #moveCamera() {
    this.camera.position.set(this.x, this.eye, this.z);
    this.camera.rotation.set(this.pitch, this.yaw, 0);
    this.camera.updateMatrixWorld();
  }
}
