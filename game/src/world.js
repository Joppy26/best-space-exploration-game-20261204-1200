// Ember Reach — the sector: starfield, sun, planets, sites, station, asteroid belt.
// Every position comes from the fixed seed, so the sector is identical every run.
import { CONFIG } from './config.js';
import { mulberry32, range } from './random.js';

function makePlanet(id, name, x, y, radius, colors, resource, blurb) {
  return {
    id, name, kind: 'planet', x, y, radius, colors, resource,
    blurb, scanned: false, scanRadius: radius + CONFIG.scan.rangeBonus,
    angle: 0, spin: 0.02 + Math.random() * 0,
  };
}

export function buildWorld() {
  const rng = mulberry32(CONFIG.seed);

  const stars = [];
  for (let i = 0; i < 420; i++) {
    stars.push({
      x: range(rng, -CONFIG.worldWidth / 2, CONFIG.worldWidth / 2),
      y: range(rng, -CONFIG.worldHeight / 2, CONFIG.worldHeight / 2),
      size: range(rng, 0.6, 2.2),
      twinkle: range(rng, 0, Math.PI * 2),
      depth: range(rng, 0.25, 1),
    });
  }

  const planets = [
    makePlanet('vesta', 'Vesta Prime', 620, -540, 92, ['#c96a2e', '#8a3f16', '#e8a05c'], 'Titanium', 'Basalt plains rich in titanium veins.'),
    makePlanet('glacies', 'Glacies', -760, -820, 78, ['#bfe3f2', '#7fb8d9', '#e8f6ff'], 'Water Ice', 'A frozen ocean world. Ice cores sell well back home.'),
    makePlanet('verdant', 'Verdant', 1050, 620, 104, ['#3f9e4d', '#1f6b34', '#8fd694'], 'Biomass', 'Spore forests cover the whole surface. Handle with care.'),
    makePlanet('zephyrus', 'Zephyrus', -420, 1080, 128, ['#d9b36c', '#a67c3d', '#f2d492'], 'Helium-3', 'A banded gas giant. Skim helium-3 from its upper clouds.'),
    makePlanet('ferrum', 'Ferrum', 1560, -260, 70, ['#9aa3ad', '#5d6670', '#cfd6dd'], 'Rare Earths', 'Magnetite deserts. Rare earths hide in the dunes.'),
  ];

  const sites = [
    {
      id: 'wreck', name: 'Kestrel Wreck', kind: 'site', x: 1380, y: 1080, radius: 46,
      colors: ['#8a8f96', '#4c5158'], resource: 'Xenocrystals',
      blurb: 'A derelict surveyor. Its cargo hold still glints.', scanned: false,
      scanRadius: 46 + CONFIG.scan.rangeBonus,
    },
    {
      id: 'shimmer', name: 'The Shimmer', kind: 'site', x: -1450, y: 240, radius: 58,
      colors: ['#b388ff', '#6a3fb5'], resource: 'Xenocrystals',
      blurb: 'An anomaly that bends starlight. Something valuable inside.', scanned: false,
      scanRadius: 58 + CONFIG.scan.rangeBonus,
    },
  ];

  const station = {
    id: 'hearth', name: 'Hearth Station', kind: 'station', x: -1150, y: 760, radius: 64,
    colors: ['#e8c56a', '#8a6a2e'], scanned: true, dockRadius: 130,
  };

  const asteroids = [];
  for (let i = 0; i < 26; i++) {
    const angle = range(rng, 0, Math.PI * 2);
    const dist = range(rng, 480, 760);
    const cx = 520 + Math.cos(angle) * dist;
    const cy = 420 + Math.sin(angle) * dist;
    asteroids.push({
      id: 'rock-' + i, kind: 'asteroid',
      x: cx, y: cy, radius: range(rng, 12, 30),
      resource: rng() < 0.6 ? 'Iron' : 'Titanium',
      mined: false, spin: range(rng, -0.3, 0.3), angle: range(rng, 0, Math.PI * 2),
      vertices: buildRockShape(rng),
    });
  }

  return {
    stars,
    sun: { x: CONFIG.sun.x, y: CONFIG.sun.y, radius: CONFIG.sun.radius },
    planets,
    sites,
    station,
    asteroids,
    bounds: { halfW: CONFIG.worldWidth / 2, halfH: CONFIG.worldHeight / 2 },
  };
}

function buildRockShape(rng) {
  const points = [];
  const count = 9;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const r = range(rng, 0.72, 1.15);
    points.push({ a, r });
  }
  return points;
}

export function scannables(world) {
  return [...world.planets, ...world.sites];
}
