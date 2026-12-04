// Ember Reach — staged scenes for screenshots (?shot=1..4). Each scene sets a
// deterministic mid-game state so the screenshots show the game at its best.
// Shot mode renders exactly one frame and never starts the live loop.
export function applyShot(state, n) {
  const ship = state.ship;
  const world = state.world;
  const byId = (id) => [...world.planets, ...world.sites].find((b) => b.id === id);

  if (n === 1) {
    // Title screen: skiff parked beside Hearth Station, sector in view.
    state.mode = 'title';
    ship.x = -1150;
    ship.y = 760;
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = -Math.PI / 4;
    state.camera = { x: ship.x, y: ship.y };
    // (The startup log line is already in the log; do not add it again.)
  } else if (n === 2) {
    // Mid-flight: scanning Vesta Prime, log already has finds.
    state.mode = 'playing';
    const vesta = byId('vesta');
    ship.x = vesta.x - vesta.radius - 60;
    ship.y = vesta.y + 30;
    ship.vx = 40;
    ship.vy = -12;
    ship.angle = 0.15;
    ship.fuel = 71;
    ship.thrusting = true;
    state.camera = { x: ship.x, y: ship.y };
    state.scan.target = vesta;
    state.scan.kind = 'scan';
    state.scan.progress = 0.62;
    byId('glacies').scanned = true;
    state.discoveries = 1;
    state.log.add(41, 'Glacies scanned: Water Ice found.');
    state.log.add(58, 'Nav target set: Vesta Prime.');
    state.time = 74;
  } else if (n === 3) {
    // Mining in the asteroid belt, cargo half full.
    state.mode = 'playing';
    const rock = world.asteroids[4];
    ship.x = rock.x + 40;
    ship.y = rock.y - 20;
    ship.vx = 12;
    ship.vy = 8;
    ship.angle = -0.4;
    ship.fuel = 54;
    ship.cargo = { Titanium: 3, Iron: 2 };
    ship.cargoUnits = 5;
    state.camera = { x: ship.x, y: ship.y };
    state.scan.target = rock;
    state.scan.kind = 'mine';
    state.scan.progress = 0.45;
    byId('vesta').scanned = true;
    byId('glacies').scanned = true;
    byId('verdant').scanned = true;
    state.discoveries = 3;
    state.log.add(41, 'Glacies scanned: Water Ice found.');
    state.log.add(96, 'Vesta Prime scanned: Titanium found.');
    state.log.add(133, 'Verdant scanned: Biomass found.');
    state.log.add(158, 'Mined 2 Iron from a rock.');
    state.time = 172;
  } else {
    // Docked at Hearth Station with a full hold banked.
    state.mode = 'playing';
    const st = world.station;
    ship.x = st.x + 10;
    ship.y = st.y + 40;
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = Math.PI / 2;
    ship.fuel = 100;
    ship.hull = 100;
    ship.docked = true;
    state.camera = { x: ship.x, y: ship.y };
    state.credits = 96;
    state.discoveries = 5;
    state.message = 'Docked: refueled, hull patched, 96 credits banked.';
    state.messageTimer = 999;
    byId('vesta').scanned = true;
    byId('glacies').scanned = true;
    byId('verdant').scanned = true;
    byId('zephyrus').scanned = true;
    byId('ferrum').scanned = true;
    state.log.add(41, 'Glacies scanned: Water Ice found.');
    state.log.add(96, 'Vesta Prime scanned: Titanium found.');
    state.log.add(133, 'Verdant scanned: Biomass found.');
    state.log.add(201, 'Zephyrus scanned: Helium-3 found.');
    state.log.add(244, 'Ferrum scanned: Rare Earths found.');
    state.log.add(262, 'Docked. Banked 96 credits.');
    state.time = 268;
  }
}
