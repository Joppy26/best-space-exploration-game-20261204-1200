// Ember Reach — game loop, state machine, docking, and screenshot staging.
import { CONFIG } from './config.js';
import { buildWorld } from './world.js';
import { Input } from './input.js';
import { createShip, updateShip, cargoValue } from './ship.js';
import { createScanState, updateScan } from './scan.js';
import { DiscoveryLog } from './log.js';
import { draw } from './render.js';
import { applyShot } from './shots.js';
import { unlockAudio, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotParam = params.get('shot');
const shotNumber = shotParam ? parseInt(shotParam, 10) : 0;

function createState() {
  const world = buildWorld();
  return {
    mode: 'title',
    time: 0,
    credits: 0,
    discoveries: 0,
    message: '',
    messageTimer: 0,
    blink: true,
    blinkTimer: 0,
    world,
    ship: createShip(),
    input: new Input(),
    scan: createScanState(),
    log: new DiscoveryLog(),
    camera: { x: CONFIG.ship.startX, y: CONFIG.ship.startY },
    shipOps: null,
  };
}

const state = createState();
state.input.attach(canvas);
state.log.add(0, 'Survey contract accepted.');

function showMessage(text, seconds) {
  state.message = text;
  state.messageTimer = seconds || 3;
}

function bankCargo() {
  const ship = state.ship;
  const value = cargoValue(ship);
  if (value > 0) {
    state.credits += value;
    state.log.add(state.time, `Docked. Banked ${value} credits.`);
    ship.cargo = {};
    ship.cargoUnits = 0;
  }
  const neededFuel = CONFIG.ship.fuelMax - ship.fuel;
  const neededHull = CONFIG.ship.hullMax - ship.hull;
  ship.fuel = CONFIG.ship.fuelMax;
  ship.hull = Math.min(CONFIG.ship.hullMax, ship.hull + 25);
  if (value > 0 || neededFuel > 1 || neededHull > 0) {
    sfx.dock();
    showMessage(
      value > 0
        ? `Docked: refueled, hull patched, ${value} credits banked.`
        : 'Docked: refueled and hull patched.',
      3,
    );
  }
  if (state.credits >= CONFIG.targetCredits && state.mode === 'playing') {
    state.mode = 'complete';
  }
}

function update(dt) {
  const ship = state.ship;
  state.blinkTimer += dt;
  if (state.blinkTimer > 0.6) {
    state.blink = !state.blink;
    state.blinkTimer = 0;
  }
  state.messageTimer = Math.max(0, state.messageTimer - dt);

  if (state.mode === 'title') {
    if (state.input.confirm || state.input.consumeClick()) {
      unlockAudio();
      state.mode = 'playing';
      state.input.clearConfirm();
      showMessage('Survey the sector. Bank 120 credits before the clock runs out.', 4);
    }
    return;
  }

  if (state.mode === 'failed') {
    if (state.input.restart) {
      location.reload();
    }
    return;
  }

  if (state.mode === 'complete') {
    if (state.input.confirm) {
      state.mode = 'playing';
      state.input.clearConfirm();
    }
    return;
  }

  // Playing.
  state.time += dt;
  if (state.time >= CONFIG.missionSeconds) {
    state.mode = state.credits >= CONFIG.targetCredits ? 'complete' : 'failed';
    if (state.mode === 'failed') {
      state.log.add(state.time, 'Mission clock expired. The survey window has closed.');
    }
    return;
  }

  // Click on the canvas: set a nav target on the nearest named body, else a point.
  if (state.input.consumeClick()) {
    const scaleX = canvas.width / canvas.getBoundingClientRect().width;
    const scaleY = canvas.height / canvas.getBoundingClientRect().height;
    const wx = state.camera.x + (state.input.mouse.clickX * scaleX - CONFIG.viewWidth / 2);
    const wy = state.camera.y + (state.input.mouse.clickY * scaleY - CONFIG.viewHeight / 2);
    let best = null;
    let bestD = 120;
    for (const body of [...state.world.planets, ...state.world.sites, state.world.station]) {
      const d = Math.hypot(wx - body.x, wy - body.y);
      if (d < body.radius + 60 && d < bestD) {
        best = body;
        bestD = d;
      }
    }
    if (best) {
      state.input.navTarget = { x: best.x, y: best.y, label: best.name };
      state.log.add(state.time, `Nav target set: ${best.name}.`);
    } else {
      state.input.navTarget = { x: wx, y: wy, label: 'Waypoint' };
    }
  }

  state.shipOps = updateShip(ship, state.input, state.world, dt, state);
  updateScan(state.scan, ship, state.world, state.input, dt, state);

  if (ship.docked) bankCargo();
  if (ship.hull <= 0) {
    state.mode = 'failed';
    state.log.add(state.time, 'Hull breached. The skiff is coming home on a tug.');
    return;
  }

  // Camera follows the ship.
  const lerp = 1 - Math.exp(-5 * dt);
  state.camera.x += (ship.x - state.camera.x) * lerp;
  state.camera.y += (ship.y - state.camera.y) * lerp;
}

function frame(now) {
  const dt = Math.min(0.033, (now - frame.last) / 1000 || 0.016);
  frame.last = now;
  update(dt);
  draw(ctx, state);
  requestAnimationFrame(frame);
}

function resize() {
  const scale = Math.min(window.innerWidth / CONFIG.viewWidth, window.innerHeight / CONFIG.viewHeight);
  canvas.style.width = Math.floor(CONFIG.viewWidth * scale) + 'px';
  canvas.style.height = Math.floor(CONFIG.viewHeight * scale) + 'px';
}

window.addEventListener('resize', resize);
resize();

if (shotNumber >= 1 && shotNumber <= 4) {
  // Staged screenshot: build the scene, render exactly one frame, stay still.
  applyShot(state, shotNumber);
  draw(ctx, state);
  document.title = 'Ember Reach — shot ' + shotNumber;
} else {
  frame.last = performance.now();
  requestAnimationFrame(frame);
}
