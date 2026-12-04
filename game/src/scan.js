// Ember Reach — scanning planets/sites and mining asteroids (hold E in range).
import { CONFIG } from './config.js';
import { scannables } from './world.js';
import { sfx } from './audio.js';

export function createScanState() {
  return { target: null, kind: null, progress: 0 };
}

export function updateScan(scan, ship, world, input, dt, state) {
  const inRange = [];
  for (const body of scannables(world)) {
    if (body.scanned) continue;
    const d = Math.hypot(ship.x - body.x, ship.y - body.y);
    if (d < body.scanRadius) inRange.push({ body, kind: 'scan', d });
  }
  for (const rock of world.asteroids) {
    if (rock.mined) continue;
    const d = Math.hypot(ship.x - rock.x, ship.y - rock.y);
    if (d < rock.radius + 90) inRange.push({ body: rock, kind: 'mine', d });
  }
  inRange.sort((a, b) => a.d - b.d);
  const nearest = inRange[0] || null;

  if (!input.scanHeld || !nearest || state.mode !== 'playing') {
    scan.target = nearest ? nearest.body : null;
    scan.kind = nearest ? nearest.kind : null;
    scan.progress = 0;
    return;
  }

  scan.target = nearest.body;
  scan.kind = nearest.kind;
  scan.progress += dt / CONFIG.scan.holdSeconds;
  if (Math.random() < dt * 6) sfx.scanTick();

  if (scan.progress >= 1) {
    scan.progress = 0;
    if (nearest.kind === 'scan') {
      const body = nearest.body;
      body.scanned = true;
      sfx.scanDone();
      state.log.add(state.time, `${body.name} scanned: ${body.resource} found.`);
      state.discoveries += 1;
    } else {
      const rock = nearest.body;
      rock.mined = true;
      const units = 1 + Math.floor(Math.random() * 2);
      const got = state.shipOps.addCargo(rock.resource, units);
      sfx.mine();
      if (got > 0) {
        state.log.add(state.time, `Mined ${got} ${rock.resource} from a rock.`);
      } else {
        state.log.add(state.time, 'Cargo hold full. Dock to bank.');
      }
    }
    scan.target = null;
    scan.kind = null;
  }
}
