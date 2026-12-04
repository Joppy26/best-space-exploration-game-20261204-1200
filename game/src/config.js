// Ember Reach — game tuning and content constants.
// All values are plain data; nothing here reads the network or the environment.
export const CONFIG = {
  seed: 20261204,
  worldWidth: 4200,
  worldHeight: 3200,
  viewWidth: 1280,
  viewHeight: 800,
  missionSeconds: 300,
  targetCredits: 120,
  cargoCapacity: 12,
  ship: {
    radius: 14,
    thrust: 260,
    brake: 320,
    drag: 0.12,
    maxSpeed: 540,
    fuelMax: 100,
    fuelDrain: 2.2,
    brakeDrain: 0.6,
    hullMax: 100,
    startX: -1150,
    startY: 760,
  },
  scan: {
    holdSeconds: 1.2,
    rangeBonus: 150,
  },
  prices: {
    Titanium: 4,
    'Water Ice': 3,
    Biomass: 6,
    'Helium-3': 8,
    'Rare Earths': 7,
    Iron: 3,
    Xenocrystals: 15,
  },
  sun: { x: 0, y: 0, radius: 230, heatRadius: 420, heatDamage: 14 },
};

export const RESOURCE_NAMES = Object.keys(CONFIG.prices);
