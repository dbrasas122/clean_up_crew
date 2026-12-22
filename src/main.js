import * as THREE from 'three';
import './style.css';
import { Game } from './game.js';

const canvas = document.getElementById('game');

function start() {
  const game = new Game(canvas);
  // Handy in the browser console, and used by the scripts in scripts/.
  window.game = game;

  const resize = () => game.resize(window.innerWidth, window.innerHeight);
  window.addEventListener('resize', resize);
  resize();

  // The mouse is captured while playing. Pressing Esc releases it, which pauses the game.
  const captureMouse = async () => {
    try {
      await canvas.requestPointerLock();
    } catch {
      // Browsers refuse for about a second after Esc.
      game.hud.setNotice('The browser didn’t capture the mouse. Wait a second, then click again.');
    }
  };
  game.onWin = () => document.exitPointerLock();
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement === canvas) game.play();
    else game.pause();
  });

  document.getElementById('start-button').addEventListener('click', captureMouse);
  document.getElementById('resume-button').addEventListener('click', captureMouse);
  document.getElementById('again-button').addEventListener('click', () => {
    game.restart();
    captureMouse();
  });

  document.addEventListener('mousemove', (event) => {
    if (game.state === 'playing') game.player.look(event.movementX, event.movementY);
  });
  document.addEventListener('mousedown', (event) => {
    if (game.state === 'playing' && event.button === 0) game.working = true;
  });
  document.addEventListener('mouseup', (event) => {
    if (event.button === 0) game.working = false;
  });
  document.addEventListener('keydown', (event) => {
    if (game.state !== 'playing') return;
    const [, number] = event.code.match(/^(?:Digit|Numpad)([123])$/) ?? [];
    if (number) game.selectTool(number - 1);
    if (game.player.setKey(event.code, true)) event.preventDefault();
  });
  document.addEventListener('keyup', (event) => game.player.setKey(event.code, false));
  window.addEventListener('blur', () => game.stopInput());

  const timer = new THREE.Timer();
  timer.connect(document);
  game.renderer.setAnimationLoop((now) => {
    timer.update(now);
    game.update(timer.getDelta());
    game.render();
  });
}

try {
  start();
} catch (error) {
  console.error(error);
  document.getElementById('start-button').disabled = true;
  document.querySelector('#start .notice').textContent =
    'The game couldn’t start. It needs a browser with WebGL 2 and hardware acceleration turned on.';
}
