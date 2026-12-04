// Ember Reach — the survey skiff: thrust/drift physics, fuel, hull, docking, cargo.
import { CONFIG } from './config.js';
import { sfx } from './audio.js';

export function createShip() {
  return {
    x: CONFIG.ship.startX,
    y: CONFIG.ship.startY,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: CONFIG.ship.radius,
    fuel: CONFIG.ship.fuelMax,
    hull: CONFIG.ship.hullMax,
    cargo: {}, // resource name -> units
    cargoUnits: 0,
    thrusting: false,
    braking: false,
    docked: false,
    emergencyUsed: false,
    damageFlash: 0,
  };
}

export function cargoValue(ship) {
  let total = 0;
  for (const [name, units] of Object.entries(ship.cargo)) {
    total += (CONFIG.prices[name] || 0) * units;
  }
  return total;
}

function addCargo(ship, resource, units) {
  if (ship.cargoUnits + units > CONFIG.cargoCapacity) {
    units = CONFIG.cargoCapacity - ship.cargoUnits;
  }
  if (units <= 0) return 0;
  ship.cargo[resource] = (ship.cargo[resource] || 0) + units;
  ship.cargoUnits += units;
  return units;
}

export function updateShip(ship, input, world, dt, state) {
  const cfg = CONFIG.ship;
  ship.thrusting = false;
  ship.braking = false;
  ship.damageFlash = Math.max(0, ship.damageFlash - dt * 3);

  // Docked: refuel, repair, bank cargo — handled by main.js via ship.docked.
  const station = world.station;
  const distStation = Math.hypot(ship.x - station.x, ship.y - station.y);
  const speed = Math.hypot(ship.vx, ship.vy);
  ship.docked = distStation < station.dockRadius && speed < 60;

  // Manual thrust (screen-relative) or autopilot toward the nav target.
  let tx = input.thrustX;
  let ty = input.thrustY;
  if ((tx === 0 && ty === 0) && input.navTarget) {
    const dx = input.navTarget.x - ship.x;
    const dy = input.navTarget.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d < 40) {
      input.navTarget = null;
    } else {
      tx = dx / d;
      ty = dy / d;
    }
  }

  if ((tx !== 0 || ty !== 0) && ship.fuel > 0) {
    const len = Math.hypot(tx, ty) || 1;
    ship.vx += (tx / len) * cfg.thrust * dt;
    ship.vy += (ty / len) * cfg.thrust * dt;
    ship.fuel = Math.max(0, ship.fuel - cfg.fuelDrain * dt);
    ship.thrusting = true;
    ship.angle = Math.atan2(ty, tx);
  }

  if (input.brake && ship.fuel > 0) {
    const damp = Math.exp(-cfg.brake * 0.01 * dt * 10);
    ship.vx *= Math.max(0, 1 - 2.4 * dt);
    ship.vy *= Math.max(0, 1 - 2.4 * dt);
    ship.fuel = Math.max(0, ship.fuel - cfg.brakeDrain * dt);
    ship.braking = true;
  }

  // Light drag and speed cap.
  const drag = Math.exp(-cfg.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const sp = Math.hypot(ship.vx, ship.vy);
  if (sp > cfg.maxSpeed) {
    ship.vx = (ship.vx / sp) * cfg.maxSpeed;
    ship.vy = (ship.vy / sp) * cfg.maxSpeed;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // World bounds: soft bounce.
  const b = world.bounds;
  if (ship.x < -b.halfW) { ship.x = -b.halfW; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > b.halfW) { ship.x = b.halfW; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < -b.halfH) { ship.y = -b.halfH; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > b.halfH) { ship.y = b.halfH; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // Sun heat: flying too close to Ember burns the hull.
  const sunD = Math.hypot(ship.x - world.sun.x, ship.y - world.sun.y);
  if (sunD < CONFIG.sun.heatRadius) {
    ship.hull -= CONFIG.sun.heatDamage * dt;
    ship.damageFlash = 1;
    if (Math.random() < dt * 4) sfx.damage();
    state.log.add(state.time, 'WARNING: too close to Ember!');
  }

  // Collisions with planets and the station: bounce + damage scaled by speed.
  for (const body of [...world.planets, world.station]) {
    const d = Math.hypot(ship.x - body.x, ship.y - body.y);
    const minD = body.radius + ship.radius;
    if (d < minD && d > 0.01) {
      const nx = (ship.x - body.x) / d;
      const ny = (ship.y - body.y) / d;
      const into = ship.vx * nx + ship.vy * ny;
      if (into < 0) {
        const impact = -into;
        ship.vx -= 2 * into * nx;
        ship.vy -= 2 * into * ny;
        ship.vx *= 0.6;
        ship.vy *= 0.6;
        if (impact > 90) {
          const dmg = Math.min(24, Math.round((impact - 90) / 12));
          ship.hull -= dmg;
          ship.damageFlash = 1;
          sfx.damage();
          state.log.add(state.time, `Bumped ${body.name}: -${dmg} hull.`);
        }
      }
      ship.x = body.x + nx * minD;
      ship.y = body.y + ny * minD;
    }
  }

  // Asteroid bumps: smaller, cheaper, and they drift the rock a little.
  for (const rock of world.asteroids) {
    if (rock.mined) continue;
    const d = Math.hypot(ship.x - rock.x, ship.y - rock.y);
    const minD = rock.radius + ship.radius;
    if (d < minD && d > 0.01) {
      const nx = (ship.x - rock.x) / d;
      const ny = (ship.y - rock.y) / d;
      const into = ship.vx * nx + ship.vy * ny;
      if (into < 0) {
        const impact = -into;
        ship.vx -= 1.6 * into * nx;
        ship.vy -= 1.6 * into * ny;
        if (impact > 140) {
          const dmg = Math.min(14, Math.round((impact - 140) / 16));
          ship.hull -= dmg;
          ship.damageFlash = 1;
          sfx.damage();
          state.log.add(state.time, `Clipped an asteroid: -${dmg} hull.`);
        }
      }
      ship.x = rock.x + nx * minD;
      ship.y = rock.y + ny * minD;
    }
  }

  // Out of fuel: one emergency reserve, then you drift.
  if (ship.fuel <= 0 && !ship.emergencyUsed) {
    ship.emergencyUsed = true;
    ship.fuel = 20;
    sfx.alarm();
    state.log.add(state.time, 'Fuel empty! Reserve +20 fuel.');
  }

  ship.hull = Math.max(0, ship.hull);
  return { addCargo: (resource, units) => addCargo(ship, resource, units) };
}
