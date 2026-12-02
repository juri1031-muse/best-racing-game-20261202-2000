// Sunset Ridge GP — circuit geometry: turns the centreline points into a
// smooth closed loop, measures distance along it, finds the nearest point on
// the racing line for any car, and decides when a car crosses the finish line.

import { TRACK_POINTS } from './config.js';

// Densify the centreline with a Catmull-Rom spline so corners flow smoothly.
export function buildCentreline() {
  const pts = TRACK_POINTS;
  const dense = [];
  const stepsPerSegment = 14;
  for (let i = 0; i < pts.length; i++) {
    const p0 = pts[(i - 1 + pts.length) % pts.length];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % pts.length];
    const p3 = pts[(i + 2) % pts.length];
    for (let s = 0; s < stepsPerSegment; s++) {
      const t = s / stepsPerSegment;
      const t2 = t * t;
      const t3 = t2 * t;
      dense.push({
        x: 0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        y: 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      });
    }
  }
  // Cumulative distance along the loop.
  let total = 0;
  for (let i = 0; i < dense.length; i++) {
    const a = dense[i];
    const b = dense[(i + 1) % dense.length];
    total += Math.hypot(b.x - a.x, b.y - a.y);
    a.dist = total;
  }
  return { points: dense, length: total };
}

// Index of the centreline point nearest to (x, y), searching near a hint.
export function nearestPointIndex(track, x, y, hint) {
  const pts = track.points;
  let best = hint;
  let bestDist = Infinity;
  for (let k = -30; k <= 60; k++) {
    const i = (hint + k + pts.length) % pts.length;
    const d = (pts[i].x - x) ** 2 + (pts[i].y - y) ** 2;
    if (d < bestDist) { bestDist = d; best = i; }
  }
  return best;
}

// Signed sideways offset from the centreline: positive means right of travel.
export function lateralOffset(track, index, x, y) {
  const pts = track.points;
  const here = pts[index];
  const next = pts[(index + 1) % pts.length];
  const dx = next.x - here.x;
  const dy = next.y - here.y;
  const len = Math.hypot(dx, dy) || 1;
  return ((x - here.x) * -dy + (y - here.y) * dx) / len;
}

// Heading of the racing line at a centreline index, in radians.
export function lineHeading(track, index) {
  const pts = track.points;
  const here = pts[index];
  const next = pts[(index + 4) % pts.length];
  return Math.atan2(next.y - here.y, next.x - here.x);
}

// The finish line is centreline index 0: progress wraps there each lap.
export function progressOf(track, index) {
  return track.points[index].dist / track.length;
}
