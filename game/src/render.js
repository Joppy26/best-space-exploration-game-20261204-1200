// Ember Reach — all canvas drawing: sector, ship, HUD, log, minimap, overlays.
import { CONFIG } from './config.js';
import { cargoValue } from './ship.js';

const VIEW_W = CONFIG.viewWidth;
const VIEW_H = CONFIG.viewHeight;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8, 14, 32, 0.78)';
  ctx.strokeStyle = '#2a3a5f';
  ctx.lineWidth = 1;
  rr(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
}

function bar(ctx, labelX, x, y, w, h, frac, fill, label) {
  ctx.save();
  ctx.fillStyle = '#dfe8ff';
  ctx.font = '11px monospace';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x - 6, y + h / 2 + 0.5);
  ctx.fillStyle = '#101a30';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
  ctx.strokeStyle = '#2a3a5f';
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.restore();
}

function drawBodyLabel(ctx, sx, sy, body) {
  ctx.fillStyle = body.scanned ? '#e8c56a' : '#9fb2d8';
  ctx.font = '12px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(body.name, sx, sy + body.radius + 6);
  if (body.scanned && body.resource) {
    ctx.fillStyle = '#7fd6a4';
    ctx.fillText(body.resource, sx, sy + body.radius + 22);
  }
}

function drawPlanet(ctx, p, cam, time) {
  const sx = p.x - cam.x + VIEW_W / 2;
  const sy = p.y - cam.y + VIEW_H / 2;
  if (sx < -200 || sx > VIEW_W + 200 || sy < -200 || sy > VIEW_H + 200) return;
  const grad = ctx.createRadialGradient(sx - p.radius * 0.35, sy - p.radius * 0.35, p.radius * 0.1, sx, sy, p.radius);
  grad.addColorStop(0, p.colors[2]);
  grad.addColorStop(0.55, p.colors[0]);
  grad.addColorStop(1, p.colors[1]);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(sx, sy, p.radius, 0, Math.PI * 2);
  ctx.fill();
  // Surface shading bands.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(sx, sy, p.radius * (0.45 + i * 0.2), Math.PI * (0.15 + i * 0.28), Math.PI * (0.75 + i * 0.28));
    ctx.stroke();
  }
  if (p.id === 'zephyrus') {
    ctx.strokeStyle = 'rgba(232, 197, 106, 0.55)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(sx, sy, p.radius * 1.45, p.radius * 0.32, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Scan range ring while unscanned.
  if (!p.scanned) {
    ctx.strokeStyle = 'rgba(127, 214, 164, 0.35)';
    ctx.setLineDash([6, 8]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(sx, sy, p.scanRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  drawBodyLabel(ctx, sx, sy, p);
}

function drawSite(ctx, s, cam, time) {
  const sx = s.x - cam.x + VIEW_W / 2;
  const sy = s.y - cam.y + VIEW_H / 2;
  if (sx < -200 || sx > VIEW_W + 200 || sy < -200 || sy > VIEW_H + 200) return;
  const pulse = 0.5 + 0.5 * Math.sin(time * 2 + s.x);
  if (s.id === 'shimmer') {
    const grad = ctx.createRadialGradient(sx, sy, 4, sx, sy, s.radius);
    grad.addColorStop(0, 'rgba(179, 136, 255, 0.9)');
    grad.addColorStop(0.6, 'rgba(106, 63, 181, 0.45)');
    grad.addColorStop(1, 'rgba(106, 63, 181, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(sx, sy, s.radius * (1 + 0.25 * pulse), 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(0.5);
    ctx.fillStyle = '#8a8f96';
    ctx.fillRect(-26, -10, 52, 20);
    ctx.fillStyle = '#4c5158';
    ctx.fillRect(-14, -18, 28, 8);
    ctx.fillStyle = '#e8c56a';
    ctx.fillRect(10, -4, 8, 8);
    ctx.restore();
  }
  if (!s.scanned) {
    ctx.strokeStyle = 'rgba(127, 214, 164, 0.35)';
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.arc(sx, sy, s.scanRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  drawBodyLabel(ctx, sx, sy, s);
}

function drawStation(ctx, st, cam, time) {
  const sx = st.x - cam.x + VIEW_W / 2;
  const sy = st.y - cam.y + VIEW_H / 2;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(time * 0.15);
  ctx.strokeStyle = '#e8c56a';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, st.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#8a6a2e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, st.radius * 0.6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#e8c56a';
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * st.radius, Math.sin(a) * st.radius, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#e8c56a';
  ctx.font = '12px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('Hearth Station — dock to refuel + bank', sx, sy + st.radius + 8);
}

function drawAsteroid(ctx, rock, cam, time) {
  const sx = rock.x - cam.x + VIEW_W / 2;
  const sy = rock.y - cam.y + VIEW_H / 2;
  if (sx < -80 || sx > VIEW_W + 80 || sy < -80 || sy > VIEW_H + 80) return;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(rock.angle + time * rock.spin);
  ctx.fillStyle = rock.mined ? '#3a3f47' : '#7d838d';
  ctx.strokeStyle = '#565b64';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  rock.vertices.forEach((v, i) => {
    const px = Math.cos(v.a) * rock.radius * v.r;
    const py = Math.sin(v.a) * rock.radius * v.r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (!rock.mined) {
    ctx.fillStyle = '#e8c56a';
    ctx.beginPath();
    ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawShip(ctx, ship, cam) {
  const sx = ship.x - cam.x + VIEW_W / 2;
  const sy = ship.y - cam.y + VIEW_H / 2;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 10 + Math.random() * 8;
    const grad = ctx.createLinearGradient(-14, 0, -14 - flick, 0);
    grad.addColorStop(0, 'rgba(255, 200, 90, 0.95)');
    grad.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-13, -5);
    ctx.lineTo(-14 - flick, 0);
    ctx.lineTo(-13, 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e8eefc';
  ctx.strokeStyle = '#2a3a5f';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, -10);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-12, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e8c56a';
  ctx.beginPath();
  ctx.arc(2, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Docked ring.
  if (ship.docked) {
    ctx.strokeStyle = 'rgba(127, 214, 164, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, 30, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawScanRing(ctx, ship, scan, cam) {
  if (!scan.target || !scan.progress) return;
  const sx = ship.x - cam.x + VIEW_W / 2;
  const sy = ship.y - cam.y + VIEW_H / 2;
  ctx.strokeStyle = 'rgba(127, 214, 164, 0.25)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(sx, sy, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#7fd6a4';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(sx, sy, 34, -Math.PI / 2, -Math.PI / 2 + scan.progress * Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#7fd6a4';
  ctx.font = '12px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(scan.kind === 'mine' ? 'MINING…' : 'SCANNING…', sx, sy - 44);
}

function drawNavLine(ctx, ship, input, cam) {
  if (!input.navTarget) return;
  const x1 = ship.x - cam.x + VIEW_W / 2;
  const y1 = ship.y - cam.y + VIEW_H / 2;
  const x2 = input.navTarget.x - cam.x + VIEW_W / 2;
  const y2 = input.navTarget.y - cam.y + VIEW_H / 2;
  ctx.strokeStyle = 'rgba(232, 197, 106, 0.6)';
  ctx.setLineDash([8, 8]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#e8c56a';
  ctx.beginPath();
  ctx.arc(x2, y2, 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#e8c56a';
  ctx.font = '11px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(input.navTarget.label, x2, y2 - 16);
}

function drawOffscreenMarkers(ctx, state, cam) {
  const targets = [];
  for (const p of state.world.planets) if (!p.scanned) targets.push(p);
  for (const s of state.world.sites) if (!s.scanned) targets.push(s);
  targets.push(state.world.station);
  if (state.input.navTarget) targets.push({ x: state.input.navTarget.x, y: state.input.navTarget.y, name: state.input.navTarget.label, radius: 0 });
  ctx.font = '11px monospace';
  const placed = [];
  for (const t of targets) {
    const sx = t.x - cam.x + VIEW_W / 2;
    const sy = t.y - cam.y + VIEW_H / 2;
    if (sx > -20 && sx < VIEW_W + 20 && sy > -20 && sy < VIEW_H + 20) continue;
    const cx = Math.max(70, Math.min(VIEW_W - 70, sx));
    let cy = Math.max(44, Math.min(VIEW_H - 60, sy));
    if (cx < 500 && cy < 120) cy = 120; // keep clear of the HUD panel
    if (cx > VIEW_W - 310 && cy < 250) cy = 250; // keep clear of the log panel
    if (cx > VIEW_W - 190 && cy > VIEW_H - 170) cy = VIEW_H - 170; // keep clear of the minimap
    // Stagger markers that clamped to the same spot so labels never overlap.
    while (placed.some((p) => Math.abs(p.x - cx) < 60 && Math.abs(p.y - cy) < 30)) {
      cy += 28;
      if (cy > VIEW_H - 60) cy = 44;
    }
    placed.push({ x: cx, y: cy });
    const ang = Math.atan2(sy - VIEW_H / 2, sx - VIEW_W / 2);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.fillStyle = 'rgba(232, 197, 106, 0.85)';
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(-6, -6);
    ctx.lineTo(-6, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#9fb2d8';
    ctx.textAlign = 'center';
    ctx.fillText(t.name.slice(0, 14), cx, cy + 20);
  }
}

function drawHud(ctx, state) {
  const ship = state.ship;
  const remaining = Math.max(0, CONFIG.missionSeconds - state.time);
  const mm = Math.floor(remaining / 60);
  const ss = String(Math.floor(remaining % 60)).padStart(2, '0');
  panel(ctx, 12, 12, 480, 92);
  ctx.fillStyle = '#e8c56a';
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('EMBER REACH', 24, 22);
  ctx.fillStyle = '#dfe8ff';
  ctx.font = '12px monospace';
  ctx.fillText(`Credits banked: ${state.credits} / ${CONFIG.targetCredits}`, 24, 44);
  ctx.fillText(`Clock: ${mm}:${ss}`, 330, 44);
  bar(ctx, 24, 58, 66, 170, 14, ship.fuel / CONFIG.ship.fuelMax, '#e8a05c', 'FUEL');
  bar(ctx, 248, 282, 66, 170, 14, ship.hull / CONFIG.ship.hullMax, ship.hull < 30 ? '#e05c5c' : '#7fd6a4', 'HULL');
  ctx.fillStyle = '#dfe8ff';
  ctx.font = '12px monospace';
  ctx.fillText(`Cargo ${ship.cargoUnits}/${CONFIG.cargoCapacity}  ·  hold value ${cargoValue(ship)} cr`, 24, 86);
  // Hint line.
  ctx.fillStyle = '#9fb2d8';
  ctx.font = '11px monospace';
  ctx.fillText('WASD thrust · Space brake · E scan/mine · Click a planet to navigate', 12, VIEW_H - 22);
}

function drawLogPanel(ctx, state) {
  const entries = state.log.entries.slice(-9);
  panel(ctx, VIEW_W - 292, 12, 280, 30 + entries.length * 18 + 8);
  ctx.fillStyle = '#e8c56a';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(`DISCOVERY LOG  (${state.discoveries} found)`, VIEW_W - 280, 22);
  ctx.font = '10px monospace';
  entries.forEach((e, i) => {
    ctx.fillStyle = i === entries.length - 1 ? '#dfe8ff' : '#9fb2d8';
    const text = `${e.time}  ${e.text}`;
    ctx.fillText(text.slice(0, 42), VIEW_W - 280, 42 + i * 18);
  });
}

function drawMinimap(ctx, state) {
  const mw = 170;
  const mh = 130;
  const mx = VIEW_W - mw - 12;
  const my = VIEW_H - mh - 12;
  panel(ctx, mx, my, mw, mh);
  const sx = (x) => mx + ((x + CONFIG.worldWidth / 2) / CONFIG.worldWidth) * mw;
  const sy = (y) => my + ((y + CONFIG.worldHeight / 2) / CONFIG.worldHeight) * mh;
  ctx.fillStyle = '#e8c56a';
  ctx.beginPath();
  ctx.arc(sx(state.world.sun.x), sy(state.world.sun.y), 4, 0, Math.PI * 2);
  ctx.fill();
  for (const p of state.world.planets) {
    ctx.fillStyle = p.scanned ? '#7fd6a4' : '#9fb2d8';
    ctx.beginPath();
    ctx.arc(sx(p.x), sy(p.y), 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const s of state.world.sites) {
    ctx.fillStyle = s.scanned ? '#7fd6a4' : '#b388ff';
    ctx.fillRect(sx(s.x) - 2, sy(s.y) - 2, 4, 4);
  }
  ctx.fillStyle = '#e8c56a';
  ctx.fillRect(sx(state.world.station.x) - 3, sy(state.world.station.y) - 3, 6, 6);
  if (state.input.navTarget) {
    ctx.strokeStyle = '#e8c56a';
    ctx.beginPath();
    ctx.arc(sx(state.input.navTarget.x), sy(state.input.navTarget.y), 4, 0, Math.PI * 2);
    ctx.stroke();
  }
  const ship = state.ship;
  ctx.save();
  ctx.translate(sx(ship.x), sy(ship.y));
  ctx.rotate(ship.angle);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.lineTo(-4, -3.5);
  ctx.lineTo(-4, 3.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#9fb2d8';
  ctx.font = '10px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('SECTOR MAP', mx + 6, my + 10);
}

function drawOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(4, 8, 20, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (state.mode === 'title') {
    ctx.fillStyle = '#e8c56a';
    ctx.font = 'bold 64px monospace';
    ctx.fillText('EMBER REACH', VIEW_W / 2, 220);
    ctx.fillStyle = '#dfe8ff';
    ctx.font = '20px monospace';
    ctx.fillText('A survey skiff. A whole sector. Five minutes of fuel and nerve.', VIEW_W / 2, 285);
    ctx.font = '15px monospace';
    ctx.fillStyle = '#9fb2d8';
    ctx.fillText('Scan 5 planets and 2 sites · Mine the belt · Bank 120 credits at Hearth Station', VIEW_W / 2, 330);
    ctx.fillText('WASD / arrows — thrust    Space — brake    E (hold) — scan / mine', VIEW_W / 2, 365);
    ctx.fillText('Click a planet — set a nav target    Dock at the station to refuel and bank', VIEW_W / 2, 392);
    ctx.fillStyle = '#7fd6a4';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(state.blink ? '— Press Enter or click to launch —' : '', VIEW_W / 2, 460);
  } else if (state.mode === 'failed') {
    ctx.fillStyle = '#e05c5c';
    ctx.font = 'bold 48px monospace';
    ctx.fillText('MISSION FAILED', VIEW_W / 2, 300);
    ctx.fillStyle = '#dfe8ff';
    ctx.font = '18px monospace';
    ctx.fillText(`Hull breached with ${state.credits} credits banked and ${state.discoveries} discoveries.`, VIEW_W / 2, 355);
    ctx.fillStyle = '#7fd6a4';
    ctx.fillText('Press R to fly again', VIEW_W / 2, 400);
  } else if (state.mode === 'complete') {
    ctx.fillStyle = '#7fd6a4';
    ctx.font = 'bold 48px monospace';
    ctx.fillText('SECTOR SURVEYED', VIEW_W / 2, 300);
    ctx.fillStyle = '#dfe8ff';
    ctx.font = '18px monospace';
    ctx.fillText(`Target banked: ${state.credits} credits · ${state.discoveries} discoveries logged.`, VIEW_W / 2, 355);
    ctx.fillStyle = '#7fd6a4';
    ctx.fillText('Press Enter to keep exploring', VIEW_W / 2, 400);
  }
}

export function draw(ctx, state) {
  const cam = state.camera;
  const time = state.time;

  // Background.
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  bg.addColorStop(0, '#070d1f');
  bg.addColorStop(1, '#04060f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Starfield with parallax.
  for (const s of state.world.stars) {
    const px = ((s.x - cam.x * s.depth) % (VIEW_W + 40) + VIEW_W + 40) % (VIEW_W + 40) - 20;
    const py = ((s.y - cam.y * s.depth) % (VIEW_H + 40) + VIEW_H + 40) % (VIEW_H + 40) - 20;
    const alpha = 0.35 + 0.35 * Math.sin(time * 1.5 + s.twinkle);
    ctx.fillStyle = `rgba(223, 232, 255, ${Math.max(0.15, alpha)})`;
    ctx.fillRect(px, py, s.size, s.size);
  }

  // Sun.
  const sunX = state.world.sun.x - cam.x + VIEW_W / 2;
  const sunY = state.world.sun.y - cam.y + VIEW_H / 2;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, CONFIG.sun.radius * 1.9);
  glow.addColorStop(0, 'rgba(255, 190, 90, 0.85)');
  glow.addColorStop(0.4, 'rgba(255, 130, 50, 0.35)');
  glow.addColorStop(1, 'rgba(255, 130, 50, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, CONFIG.sun.radius * 1.9, 0, Math.PI * 2);
  ctx.fill();
  const sunGrad = ctx.createRadialGradient(sunX - 40, sunY - 40, 20, sunX, sunY, CONFIG.sun.radius);
  sunGrad.addColorStop(0, '#fff3c4');
  sunGrad.addColorStop(0.6, '#ffb84d');
  sunGrad.addColorStop(1, '#e86a1e');
  ctx.fillStyle = sunGrad;
  ctx.beginPath();
  ctx.arc(sunX, sunY, CONFIG.sun.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c56a';
  ctx.font = '12px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('Ember', sunX, sunY + CONFIG.sun.radius + 8);

  for (const p of state.world.planets) drawPlanet(ctx, p, cam, time);
  for (const s of state.world.sites) drawSite(ctx, s, cam, time);
  drawStation(ctx, state.world.station, cam, time);
  for (const rock of state.world.asteroids) drawAsteroid(ctx, rock, cam, time);

  drawNavLine(ctx, state.ship, state.input, cam);
  drawShip(ctx, state.ship, cam);
  drawScanRing(ctx, state.ship, state.scan, cam);
  drawOffscreenMarkers(ctx, state, cam);

  drawHud(ctx, state);
  drawLogPanel(ctx, state);
  drawMinimap(ctx, state);

  if (state.message && state.messageTimer > 0) {
    ctx.fillStyle = '#e8c56a';
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(state.message, VIEW_W / 2, 116);
  }

  if (state.ship.damageFlash > 0) {
    ctx.fillStyle = `rgba(224, 92, 92, ${state.ship.damageFlash * 0.16})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  if (state.mode !== 'playing') drawOverlay(ctx, state);
}
