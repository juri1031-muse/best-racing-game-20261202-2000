// Sunset Ridge GP — game entry point: owns the race state machine
// (title -> countdown -> racing -> finish), the fixed-step loop, lap and
// finish detection, and the wiring between input, physics, sound and render.

import { COUNTDOWN_SECONDS, TOTAL_LAPS } from './config.js';
import { createCar, standings, stepPlayer, stepRival } from './cars.js';
import { buildCentreline } from './track.js';
import { createKeys } from './input.js';
import { createSoundKit } from './audio.js';
import { drawCountdown, drawFinish, drawRace, drawTitle } from './render.js';
import { stageShotScene } from './shots.js';

const canvas = document.getElementById('race-canvas');
const ctx = canvas.getContext('2d');
const sound = createSoundKit();
const input = createKeys();

function freshState() {
  const track = buildCentreline();
  return {
    track,
    cars: [0, 1, 2, 3].map((i) => createCar(track, i)),
    standings: [],
    mode: 'title',
    raceTime: 0,
    countdownLeft: COUNTDOWN_SECONDS,
    lastCount: COUNTDOWN_SECONDS + 1,
    message: '',
    messageLeft: 0,
    muted: false,
  };
}

let state = freshState();
state.standings = standings(state.cars);

function startRace() {
  state = freshState();
  state.mode = 'countdown';
  state.standings = standings(state.cars);
  sound.unlock();
}

input.onStart(() => {
  if (state.mode === 'title' || state.mode === 'finish') startRace();
});
input.onMute(() => { state.muted = !state.muted; });
canvas.addEventListener('pointerdown', () => {
  if (state.mode === 'title' || state.mode === 'finish') startRace();
});

function announce(text, seconds = 2.2) {
  state.message = text;
  state.messageLeft = seconds;
}

function update(dt) {
  if (state.messageLeft > 0) {
    state.messageLeft -= dt;
    if (state.messageLeft <= 0) state.message = '';
  }
  if (state.mode === 'countdown') {
    state.countdownLeft -= dt;
    const count = Math.ceil(state.countdownLeft);
    if (count !== state.lastCount && count >= 0) {
      state.lastCount = count;
      sound.countdown(count === 0);
    }
    if (state.countdownLeft <= -0.6) state.mode = 'racing';
    return;
  }
  if (state.mode !== 'racing') return;

  state.raceTime += dt;
  const player = state.cars[0];
  const playerProgress = player.totalProgress + player.progress;
  const playerLapBefore = player.lap;

  stepPlayer(player, state.track, dt, input.keys, state.raceTime);
  for (let i = 1; i < state.cars.length; i++) {
    stepRival(state.cars[i], state.track, dt, state.raceTime, playerProgress);
  }
  state.standings = standings(state.cars);

  if (player.lap !== playerLapBefore && !player.finished) {
    if (player.lap === TOTAL_LAPS) {
      announce('FINAL LAP!');
      sound.lap();
    } else if (player.lap <= TOTAL_LAPS) {
      announce(`LAP ${player.lap}`);
      sound.lap();
    }
  }

  for (const car of state.cars) {
    if (!car.finished && car.lap > TOTAL_LAPS) {
      car.finished = true;
      car.finishTime = state.raceTime;
      if (car.isPlayer) {
        const place = state.standings.indexOf(car) + 1;
        announce(`You finished ${place}${['st', 'nd', 'rd', 'th'][place - 1] || 'th'}!`);
        sound.fanfare();
        setTimeout(() => { if (state.mode === 'racing') state.mode = 'finish'; }, 1400);
      }
    }
  }
  if (!state.muted) sound.setEngine(Math.abs(player.speed) / player.def.topSpeed, player.drift > 0.3);
}

function draw() {
  if (state.mode === 'title') drawTitle(ctx, state);
  else if (state.mode === 'countdown') drawCountdown(ctx, state, Math.max(0, Math.ceil(state.countdownLeft)));
  else if (state.mode === 'finish') drawFinish(ctx, state);
  else drawRace(ctx, state);
}

// Screenshot staging: ?shot=<scene> freezes one honest moment of the game.
const shotName = new URLSearchParams(window.location.search).get('shot');
if (shotName) {
  stageShotScene(state, shotName);
  state.standings = standings(state.cars);
  draw();
} else {
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
