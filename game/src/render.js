// Sunset Ridge GP — all drawing: the sunset circuit, the cars, and the HUD.
// The whole circuit fits one screen so a single screenshot reads at a glance:
// chequered finish line on the bottom straight, grandstand, trees and lake as
// landmarks, and a top HUD bar carrying LAP, POSITION, TIME and a big SPEED
// readout that never covers the road for long.

import { RACER_COUNT, ROAD_HALF_WIDTH, TOTAL_LAPS, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { speedKmh } from './cars.js';

const GRASS_PATCHES = [];
for (let i = 0; i < 90; i++) {
  GRASS_PATCHES.push({
    x: (i * 173.3) % VIEW_WIDTH,
    y: (i * 97.7) % VIEW_HEIGHT,
    r: 12 + (i % 5) * 7,
    light: i % 2 === 0,
  });
}
const TREES = [
  [70, 80], [890, 90], [480, 300], [90, 540], [905, 545], [480, 60],
  [60, 300], [905, 300], [330, 300], [640, 330], [480, 420], [250, 300],
];

function drawScenery(ctx, track) {
  ctx.fillStyle = '#79b34a';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  for (const patch of GRASS_PATCHES) {
    ctx.fillStyle = patch.light ? 'rgba(255,255,220,0.10)' : 'rgba(20,60,20,0.10)';
    ctx.beginPath();
    ctx.arc(patch.x, patch.y, patch.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // The infield lake, a landmark you can spot in any screenshot.
  ctx.fillStyle = '#57b6d9';
  ctx.beginPath();
  ctx.ellipse(480, 235, 95, 46, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(455, 222, 42, 14, -0.15, 0, Math.PI * 2);
  ctx.fill();
  // Trees around the circuit.
  for (const [x, y] of TREES) {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath(); ctx.arc(x + 3, y + 5, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2e7d32';
    ctx.beginPath(); ctx.arc(x, y, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#43a047';
    ctx.beginPath(); ctx.arc(x - 3, y - 3, 8, 0, Math.PI * 2); ctx.fill();
  }
}

function strokeLoop(ctx, track, width, style) {
  const pts = track.points;
  ctx.strokeStyle = style;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  ctx.stroke();
}

function drawTrack(ctx, track) {
  // Shoulder, red-white edge, asphalt, dashed centreline.
  strokeLoop(ctx, track, ROAD_HALF_WIDTH * 2 + 16, '#e8e3d5');
  strokeLoop(ctx, track, ROAD_HALF_WIDTH * 2 + 8, '#c8433a');
  strokeLoop(ctx, track, ROAD_HALF_WIDTH * 2, '#3c4048');
  ctx.setLineDash([16, 22]);
  strokeLoop(ctx, track, 3, 'rgba(255,255,255,0.55)');
  ctx.setLineDash([]);

  // Chequered start/finish line across the bottom straight at index 0.
  const start = track.points[0];
  const cell = 8;
  const rows = Math.floor((ROAD_HALF_WIDTH * 2) / cell);
  ctx.save();
  ctx.translate(start.x, start.y);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < 2; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#f5f5f5' : '#16181d';
      ctx.fillRect(c * cell - cell, -ROAD_HALF_WIDTH + r * cell, cell, cell);
    }
  }
  ctx.restore();
  ctx.fillStyle = '#16181d';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('START / FINISH', start.x, start.y + ROAD_HALF_WIDTH + 22);

  // Grandstand beside the straight, clear of the START / FINISH label.
  ctx.fillStyle = '#5d4037';
  ctx.fillRect(560, 548, 210, 34);
  ctx.fillStyle = '#8d6e63';
  ctx.fillRect(560, 540, 210, 10);
  const crowd = ['#ff8a65', '#ffd54f', '#81d4fa', '#a5d6a7', '#f48fb1'];
  for (let i = 0; i < 42; i++) {
    ctx.fillStyle = crowd[i % crowd.length];
    ctx.beginPath();
    ctx.arc(572 + (i % 14) * 14, 556 + Math.floor(i / 14) * 9, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCar(ctx, car, isPlayer) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  // Shadow, then drift smoke when sliding.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(-13, -6, 30, 16);
  if (car.drift > 0.3) {
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.arc(-18, -8, 6 + car.drift * 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-20, 8, 5 + car.drift * 3, 0, Math.PI * 2); ctx.fill();
  }
  // Tyres.
  ctx.fillStyle = '#14161a';
  ctx.fillRect(-11, -11, 9, 5);
  ctx.fillRect(-11, 6, 9, 5);
  ctx.fillRect(4, -11, 9, 5);
  ctx.fillRect(4, 6, 9, 5);
  // Body with a pointed nose and a rear wing: each car reads by silhouette.
  ctx.fillStyle = car.def.body;
  ctx.beginPath();
  ctx.moveTo(17, 0);
  ctx.lineTo(8, -8);
  ctx.lineTo(-10, -9);
  ctx.lineTo(-14, -6);
  ctx.lineTo(-14, 6);
  ctx.lineTo(-10, 9);
  ctx.lineTo(8, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = car.def.trim;
  ctx.fillRect(-15, -10, 5, 20); // rear wing
  ctx.beginPath(); // cockpit
  ctx.ellipse(-1, 0, 6.5, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe082';
  ctx.fillRect(14, -6, 3, 3);
  ctx.fillRect(14, 3, 3, 3);
  ctx.restore();

  if (isPlayer) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('▼ YOU', car.x, car.y - 20);
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(14,16,24,0.82)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
}

export function drawHud(ctx, state) {
  const player = state.cars[0];
  const place = state.standings.indexOf(player) + 1;
  panel(ctx, 10, 10, 300, 46);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const lapText = player.finished ? 'FINISHED' : `LAP ${Math.min(player.lap, TOTAL_LAPS)} / ${TOTAL_LAPS}`;
  ctx.fillText(lapText, 24, 41);
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillStyle = '#ffd54f';
  ctx.fillText(`POS ${place} / ${RACER_COUNT}`, 168, 40);

  panel(ctx, 650, 10, 300, 46);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(`TIME ${state.raceTime.toFixed(1)}s`, 664, 40);
  ctx.fillStyle = '#ffd54f';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${speedKmh(player)} km/h`, 936, 42);
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('SPEED', 936, 20);

  if (state.message) {
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 5;
    ctx.strokeText(state.message, VIEW_WIDTH / 2, 96);
    ctx.fillText(state.message, VIEW_WIDTH / 2, 96);
  }
}

export function drawRace(ctx, state) {
  drawScenery(ctx, state.track);
  drawTrack(ctx, state.track);
  const ordered = [...state.cars].sort((a, b) => a.y - b.y);
  for (const car of ordered) drawCar(ctx, car, car.isPlayer);
  drawHud(ctx, state);
}

export function drawTitle(ctx, state) {
  drawScenery(ctx, state.track);
  drawTrack(ctx, state.track);
  for (const car of state.cars) drawCar(ctx, car, car.isPlayer);
  // Sunset banner across the top.
  const grad = ctx.createLinearGradient(0, 90, 0, 250);
  grad.addColorStop(0, 'rgba(38,16,54,0.92)');
  grad.addColorStop(1, 'rgba(120,40,20,0.88)');
  ctx.fillStyle = grad;
  ctx.fillRect(130, 88, 700, 196);
  ctx.strokeStyle = '#ffb74d';
  ctx.lineWidth = 3;
  ctx.strokeRect(130, 88, 700, 196);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffcc80';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('★ SUNSET RIDGE ★', VIEW_WIDTH / 2, 128);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillText('GRAND PRIX', VIEW_WIDTH / 2, 184);
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillStyle = '#ffe0b2';
  ctx.fillText(`${TOTAL_LAPS} laps · ${RACER_COUNT} racers · one chequered flag`, VIEW_WIDTH / 2, 218);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Press ENTER to race', VIEW_WIDTH / 2, 252);
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = '#cfd8dc';
  ctx.fillText('Arrows / WASD drive · Shift drifts · brake early for the hairpin', VIEW_WIDTH / 2, 272);
}

export function drawCountdown(ctx, state, count) {
  drawRace(ctx, state);
  ctx.fillStyle = 'rgba(10,8,20,0.45)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = count <= 0 ? '#7CFC00' : '#ff5252';
  ctx.font = 'bold 120px system-ui, sans-serif';
  ctx.fillText(count <= 0 ? 'GO!' : String(count), VIEW_WIDTH / 2, 330);
  // Start lights.
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = count <= 0 ? '#7CFC00' : i < count ? '#ff5252' : '#37474f';
    ctx.beginPath();
    ctx.arc(VIEW_WIDTH / 2 - 40 + i * 40, 380, 13, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawFinish(ctx, state) {
  drawRace(ctx, state);
  ctx.fillStyle = 'rgba(10,8,20,0.55)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  panel(ctx, 255, 130, 450, 330);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd54f';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText('🏁 FINISH!', VIEW_WIDTH / 2, 182);
  ctx.font = 'bold 17px system-ui, sans-serif';
  state.standings.forEach((car, i) => {
    ctx.fillStyle = car.isPlayer ? '#ffcf3f' : '#ffffff';
    const time = car.finishTime ? `${car.finishTime.toFixed(1)}s` : 'running…';
    ctx.fillText(`${i + 1}.  ${car.def.name}   —   ${time}`, VIEW_WIDTH / 2, 228 + i * 34);
  });
  ctx.fillStyle = '#cfd8dc';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(`Your time: ${state.cars[0].finishTime ? state.cars[0].finishTime.toFixed(1) + 's' : '—'}`, VIEW_WIDTH / 2, 392);
  ctx.fillText('Press ENTER to race again', VIEW_WIDTH / 2, 424);
}
