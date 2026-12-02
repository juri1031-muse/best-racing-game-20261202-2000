// Sunset Ridge GP — keyboard input: arrows / WASD drive, Shift or Space drifts,
// Enter starts and restarts, M mutes. Keys are tracked as a held-state object.

export function createKeys() {
  const keys = { up: false, down: false, left: false, right: false, drift: false };
  const codeMap = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ShiftLeft: 'drift', ShiftRight: 'drift', Space: 'drift',
  };
  const listeners = { start: [], mute: [] };

  window.addEventListener('keydown', (event) => {
    const name = codeMap[event.code];
    if (name) {
      keys[name] = true;
      event.preventDefault();
    }
    if (event.code === 'Enter') listeners.start.forEach((fn) => fn());
    if (event.code === 'KeyM') listeners.mute.forEach((fn) => fn());
  });
  window.addEventListener('keyup', (event) => {
    const name = codeMap[event.code];
    if (name) {
      keys[name] = false;
      event.preventDefault();
    }
  });

  return {
    keys,
    onStart(fn) { listeners.start.push(fn); },
    onMute(fn) { listeners.mute.push(fn); },
  };
}
