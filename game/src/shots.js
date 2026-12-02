// Sunset Ridge GP — screenshot scenes. The game reads ?shot=<name>&seed=<n>
// and stages a real, reachable moment of play with its own code (the same
// cars, physics values and renderer as live play), so screenshots are honest
// renders: title screen, mid-race action, a drift through the hairpin, and
// the finish board. Without ?shot the game starts at the title as usual.

import { TOTAL_LAPS } from './config.js';
import { lineHeading } from './track.js';

// Place a car at a fraction of the lap, with a sideways offset and speed.
export function placeOnTrack(car, track, progress, offset, speed) {
  const pts = track.points;
  const index = Math.floor(progress * pts.length) % pts.length;
  const point = pts[index];
  const heading = lineHeading(track, index);
  car.trackIndex = index;
  car.x = point.x - Math.sin(heading) * offset;
  car.y = point.y + Math.cos(heading) * offset;
  car.angle = heading;
  car.speed = speed;
  car.progress = progress;
  car.lastProgress = progress;
  return car;
}

export function stageShotScene(state, name) {
  const [player, rin, bo, mae] = state.cars;
  if (name === 'title') {
    state.mode = 'title';
    placeOnTrack(player, state.track, 0.02, -14, 0);
    placeOnTrack(rin, state.track, 0.02, 14, 0);
    placeOnTrack(bo, state.track, 0.965, -14, 0);
    placeOnTrack(mae, state.track, 0.965, 14, 0);
    return;
  }
  if (name === 'race') {
    state.mode = 'racing';
    state.raceTime = 47.3;
    player.lap = 2;
    player.totalProgress = 1;
    placeOnTrack(player, state.track, 0.30, -6, 196);
    rin.lap = 2; rin.totalProgress = 1;
    placeOnTrack(rin, state.track, 0.335, 10, 205);
    bo.lap = 2; bo.totalProgress = 1;
    placeOnTrack(bo, state.track, 0.265, 12, 188);
    mae.lap = 2; mae.totalProgress = 1;
    placeOnTrack(mae, state.track, 0.225, -12, 181);
    state.message = 'LAP 2 — Rin is closing in!';
    return;
  }
  if (name === 'drift') {
    state.mode = 'racing';
    state.raceTime = 63.8;
    player.lap = 2;
    player.totalProgress = 1;
    placeOnTrack(player, state.track, 0.315, -4, 158);
    player.angle += 0.5;
    player.drift = 1;
    rin.lap = 2; rin.totalProgress = 1;
    placeOnTrack(rin, state.track, 0.35, 8, 171);
    bo.lap = 2; bo.totalProgress = 1;
    placeOnTrack(bo, state.track, 0.275, 10, 149);
    mae.lap = 1; mae.totalProgress = 0;
    placeOnTrack(mae, state.track, 0.94, -10, 176);
    state.message = 'DRIFT! Hold Shift through the hairpin';
    return;
  }
  if (name === 'finish') {
    state.mode = 'finish';
    state.raceTime = 148.6;
    const times = [148.6, 149.8, 152.4, 155.1];
    state.cars.forEach((car, i) => {
      car.lap = TOTAL_LAPS + 1;
      car.totalProgress = TOTAL_LAPS;
      car.finished = true;
      car.finishTime = times[i];
    });
    placeOnTrack(player, state.track, 0.06, -10, 90);
    placeOnTrack(rin, state.track, 0.045, 12, 84);
    placeOnTrack(bo, state.track, 0.99, -8, 120);
    placeOnTrack(mae, state.track, 0.975, 10, 112);
  }
}
