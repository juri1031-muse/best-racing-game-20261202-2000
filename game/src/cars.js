// Sunset Ridge GP — car physics and rival drivers.
// Every car is an arcade racer: throttle, brake, steering with speed-sensitive
// grip, a drift state that trades grip for rotation, and grass that drags.
// Rivals steer toward a lookahead point on the racing line, brake for sharp
// corners, and rubber-band gently so the field stays close for a whole race.

import { GRID_SLOTS, RACERS, ROAD_HALF_WIDTH } from './config.js';
import { lateralOffset, lineHeading, nearestPointIndex, progressOf } from './track.js';

export function createCar(track, slotIndex) {
  const def = RACERS[slotIndex];
  const slot = GRID_SLOTS[slotIndex];
  const start = track.points[0];
  const heading = lineHeading(track, 0);
  const back = slot.back;
  const side = slot.side;
  return {
    def,
    isPlayer: slotIndex === 0,
    x: start.x - Math.cos(heading) * back - Math.sin(heading) * side,
    y: start.y - Math.sin(heading) * back + Math.cos(heading) * side,
    angle: heading,
    speed: 0,
    lap: 1,
    crossedStart: false,
    finished: false,
    finishTime: null,
    trackIndex: 0,
    progress: 0,
    totalProgress: 0,
    lastProgress: 0,
    drift: 0,
    offTrack: false,
    wobbleSeed: slotIndex * 37.7 + 11.3,
  };
}

// Shortest signed turn from one heading to another.
export function angleDelta(from, to) {
  let d = to - from;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function stepCar(car, track, dt, control, raceTime) {
  const def = car.def;
  // Where is the car on the circuit now?
  car.trackIndex = nearestPointIndex(track, car.x, car.y, car.trackIndex);
  const offset = lateralOffset(track, car.trackIndex, car.x, car.y);
  car.offTrack = Math.abs(offset) > ROAD_HALF_WIDTH - 4;

  // Lap bookkeeping: progress wraps at the finish line.
  const prog = progressOf(track, car.trackIndex);
  if (car.lastProgress > 0.8 && prog < 0.2 && car.speed > 0) {
    // The grid sits behind the line, so the first crossing starts lap 1
    // rather than completing it; only later crossings add a lap.
    if (car.crossedStart) {
      car.lap += 1;
      car.totalProgress += 1;
    } else {
      car.crossedStart = true;
    }
  } else if (car.lastProgress < 0.2 && prog > 0.8 && car.speed < 0) {
    car.lap = Math.max(1, car.lap - 1);
    car.totalProgress -= 1;
  }
  car.lastProgress = prog;
  car.progress = prog;

  // Longitudinal physics.
  const topSpeed = car.offTrack ? def.topSpeed * 0.45 : def.topSpeed;
  if (control.throttle) car.speed += def.accel * dt;
  if (control.brake) car.speed -= 210 * dt;
  car.speed -= car.speed * 0.55 * dt; // rolling drag
  if (car.offTrack) car.speed -= car.speed * 1.6 * dt; // grass drag
  if (!control.throttle && !control.brake) car.speed -= 26 * dt;
  car.speed = Math.max(-52, Math.min(topSpeed, car.speed));

  // Steering: less authority at speed, more while drifting.
  const steerAuthority = def.grip * (0.55 + 0.45 * Math.min(1, Math.abs(car.speed) / 90));
  const driftBoost = control.drift && Math.abs(car.speed) > 70 ? 0.85 : 0;
  car.drift = driftBoost > 0 ? Math.min(1, car.drift + dt * 5) : Math.max(0, car.drift - dt * 6);
  if (Math.abs(car.speed) > 2) {
    car.angle += control.steer * steerAuthority * (1 + driftBoost) * dt * Math.sign(car.speed);
    // Drifting bleeds a little speed but holds the line tighter.
    if (car.drift > 0) car.speed -= car.speed * 0.35 * dt;
  }

  car.x += Math.cos(car.angle) * car.speed * dt;
  car.y += Math.sin(car.angle) * car.speed * dt;
  car.raceTime = raceTime;
  return car;
}

export function stepPlayer(car, track, dt, keys, raceTime) {
  return stepCar(car, track, dt, {
    throttle: keys.up,
    brake: keys.down,
    steer: (keys.right ? 1 : 0) - (keys.left ? 1 : 0),
    drift: keys.drift,
  }, raceTime);
}

// A rival driver: aim at a lookahead point, brake when the line bends hard.
export function stepRival(car, track, dt, raceTime, playerProgress) {
  const pts = track.points;
  const speedRatio = Math.abs(car.speed) / car.def.topSpeed;
  const lookahead = 10 + Math.floor(speedRatio * 16);
  const targetIndex = (car.trackIndex + lookahead) % pts.length;
  const target = pts[targetIndex];
  // Each rival holds a slightly different line through the corners.
  const sway = Math.sin(raceTime * 0.35 + car.wobbleSeed) * 9;
  const heading = lineHeading(track, targetIndex);
  const tx = target.x - Math.sin(heading) * sway * 0.4;
  const ty = target.y + Math.cos(heading) * sway * 0.4;
  const desired = Math.atan2(ty - car.y, tx - car.x);
  const delta = angleDelta(car.angle, desired);
  const steer = Math.max(-1, Math.min(1, delta * 2.4));

  // Corner severity ahead: brake early when the line bends sharply.
  const farHeading = lineHeading(track, (car.trackIndex + 26) % pts.length);
  const bend = Math.abs(angleDelta(lineHeading(track, car.trackIndex), farHeading));
  const cornerSpeed = car.def.topSpeed * (bend > 0.75 ? 0.42 : bend > 0.45 ? 0.62 : bend > 0.25 ? 0.82 : 1);
  // Gentle rubber-banding keeps the pack together without looking scripted.
  const gap = (car.totalProgress + car.progress) - playerProgress;
  const band = gap > 0.06 ? 0.94 : gap < -0.06 ? 1.05 : 1;
  const goalSpeed = cornerSpeed * car.def.skill * band;

  return stepCar(car, track, dt, {
    throttle: car.speed < goalSpeed,
    brake: car.speed > goalSpeed + 26,
    steer,
    drift: bend > 0.6 && Math.abs(car.speed) > 120,
  }, raceTime);
}

// Race standing: finished first, then by total progress around the circuit.
export function standings(cars) {
  return [...cars].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return (b.totalProgress + b.progress) - (a.totalProgress + a.progress);
  });
}

export function speedKmh(car) {
  return Math.round(Math.abs(car.speed) * 0.9);
}
