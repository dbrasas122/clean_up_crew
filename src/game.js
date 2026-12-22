import * as THREE from 'three';
import { Effects } from './effects.js';
import { Hud } from './hud.js';
import { STAINS } from './level.js';
import { Player } from './player.js';
import { Stain } from './stain.js';
import { Hands, TOOLS } from './tools.js';
import { createWorld } from './world.js';

const MAX_STEP = 0.05;
const SCREEN_CENTRE = new THREE.Vector2(0, 0);

/** The rules of the game: what is on screen, what a tool is aimed at, and when you win. */
export class Game {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.autoClear = false;
    this.renderer.info.autoReset = false;
    this.renderer.shadowMap.enabled = true;
    // Nothing that casts a shadow moves, so draw the shadows once.
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;

    this.camera = new THREE.PerspectiveCamera(72, 1, 0.05, 150);
    this.world = createWorld(this.renderer);
    this.stains = STAINS.map((definition, index) => new Stain(definition, 100 + index));
    this.world.scene.add(...this.stains.map((stain) => stain.mesh));

    this.player = new Player(this.camera);
    this.hands = new Hands();
    this.effects = new Effects(this.world.scene);
    this.hud = new Hud();
    this.raycaster = new THREE.Raycaster();
    this.nozzle = new THREE.Vector3();
    this.normal = new THREE.Vector3();

    this.state = 'start';
    this.#beginLevel();
    this.hud.showScreen('start');
  }

  restart() {
    for (const stain of this.stains) stain.reset();
    this.player.reset();
    this.#beginLevel();
  }

  #beginLevel() {
    this.selectTool(0);
    this.working = false;
    this.touching = null;
    this.time = 0;
    this.hud.setStains(this.stains);
    this.hud.setAim('', null);
  }

  play() {
    this.state = 'playing';
    this.hud.showScreen(null);
  }

  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.stopInput();
    this.hud.showScreen('paused');
  }

  #win() {
    this.state = 'won';
    this.stopInput();
    this.hud.setAim('', null);
    this.hud.setFinishTime(this.time);
    this.hud.showScreen('won');
    this.onWin?.();
  }

  stopInput() {
    this.working = false;
    this.player.releaseKeys();
  }

  selectTool(index) {
    if (this.toolIndex === index) return;
    this.toolIndex = index;
    this.hands.select(index);
    this.hud.setTool(index);
  }

  resize(width, height) {
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  update(seconds) {
    const dt = Math.min(seconds, MAX_STEP);
    this.effects.update(dt);
    for (const stain of this.stains) stain.update(dt);
    if (this.state === 'playing') {
      this.time += dt;
      this.player.update(dt);
      this.#useTool();
    }
    this.hands.update(dt, this.camera, { working: this.working, walking: this.player.walking });
    if (this.state === 'playing' && this.stains.every((stain) => stain.done)) this.#win();
  }

  #useTool() {
    const tool = TOOLS[this.toolIndex];
    this.raycaster.setFromCamera(SCREEN_CENTRE, this.camera);
    const targets = this.stains.filter((stain) => !stain.done).map((stain) => stain.mesh);
    const [hit] = this.raycaster.intersectObjects([this.world.solids, ...targets]);
    const stain = hit?.object.userData.stain ?? null;
    const inReach = hit !== undefined && hit.distance <= tool.reach;
    const canClean = stain !== null && inReach && stain.kind === tool.cleans;

    const rubbing = this.working && canClean ? stain : null;
    if (this.touching && this.touching !== rubbing) this.touching.release();
    this.touching = rubbing;
    if (rubbing) {
      rubbing.rub(hit.uv, tool.radius);
      if (rubbing.done) this.hud.setStains(this.stains);
    }

    if (this.working) {
      if (tool.id === 'washer') {
        const end = inReach ? hit.point : this.raycaster.ray.at(tool.reach, new THREE.Vector3());
        this.effects.spray(this.hands.nozzlePosition(this.nozzle), end);
      }
      if (inReach) {
        this.normal.copy(hit.face.normal).transformDirection(hit.object.matrixWorld);
        this.effects.splash(tool.id, hit.point, this.normal, tool.id === 'washer' ? 5 : 2);
      }
    }

    this.hud.setAim(this.#hint(tool, stain, inReach), canClean ? stain.progress : null);
  }

  #hint(tool, stain, inReach) {
    if (!stain || stain.done) return '';
    if (stain.kind !== tool.cleans) {
      const index = TOOLS.findIndex((other) => other.cleans === stain.kind);
      return `${TOOLS[index].dirt}: press ${index + 1} for the ${TOOLS[index].name.toLowerCase()}`;
    }
    if (!inReach) return 'Move closer';
    const learned = this.working || this.stains.some((other) => other.progress > 0);
    return learned ? '' : 'Hold the left mouse button to clean';
  }

  render() {
    this.renderer.info.reset();
    this.renderer.clear();
    this.renderer.render(this.world.scene, this.camera);
    this.renderer.clearDepth();
    this.renderer.render(this.hands.scene, this.camera);
  }
}
