/* Pip Maze – pure, reusable pointer-direction helpers.
 * No canvas or global game state is mutated in this module.
 * Browser: window.MazeInput. Node: require('./mobile-input.js').
 */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MazeInput = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  function directionFromDelta(dx, dy, minDistance) {
    const threshold = minDistance === undefined ? 22 : minDistance;
    if (![dx, dy, threshold].every(Number.isFinite) || threshold < 0) return null;
    if (Math.hypot(dx, dy) < threshold) return null;
    return Math.abs(dx) > Math.abs(dy)
      ? (dx > 0 ? 'right' : 'left')
      : (dy > 0 ? 'down' : 'up');
  }

  function pointInCanvas(clientX, clientY, rect, canvasW, canvasH) {
    if (!rect || !rect.width || !rect.height || canvasW <= 0 || canvasH <= 0) return null;
    return {
      x: (clientX - rect.left) * canvasW / rect.width,
      y: (clientY - rect.top) * canvasH / rect.height
    };
  }

  // Character center uses the active follow-camera's view, not the entire maze.
  function tapDirection(clientX, clientY, rect, canvasW, canvasH, playerX, playerY, minDistance) {
    const point = pointInCanvas(clientX, clientY, rect, canvasW, canvasH);
    if (!point) return null;
    return directionFromDelta(point.x - playerX, point.y - playerY,
      minDistance === undefined ? 12 : minDistance);
  }

  // A queued turn is held through forced corridors, consumed at the first
  // eligible intersection, and discarded at a meaningful incompatible choice.
  // nonReverse: directions available from the destination excluding a U-turn.
  function resolveArrival(queued, straight, nonReverse) {
    const choices = Array.isArray(nonReverse) ? nonReverse : [];
    if (queued && choices.includes(queued)) return { next: queued, queued: null, reason: 'buffered-turn' };
    if (choices.length === 0) return { next: null, queued: null, reason: 'dead-end' };
    if (choices.length === 1) {
      return { next: straight || choices[0], queued: queued || null, reason: 'forced-corridor' };
    }
    if (straight) return { next: straight, queued: null, reason: 'incompatible-at-junction' };
    return { next: null, queued: null, reason: 'await-choice' };
  }

  // Grace-period correction for a swipe arriving just after a valid junction.
  // Only a perpendicular, legal direction from the node we just left qualifies.
  // The caller is responsible for keeping movement on the actual maze graph.
  function shouldRecoverLateTurn(movingDir, requestedDir, segmentProgress, legalAtSegmentStart, graceProgress=0.33) {
    if (!['up','down','left','right'].includes(movingDir)
        || !['up','down','left','right'].includes(requestedDir)
        || !Number.isFinite(segmentProgress) || !Number.isFinite(graceProgress)
        || graceProgress <= 0 || segmentProgress < 0 || segmentProgress > graceProgress
        || !legalAtSegmentStart) return false;
    if (requestedDir===movingDir) return false;
    const opposite={up:'down',down:'up',left:'right',right:'left'};
    return requestedDir!==opposite[movingDir];
  }

  return { directionFromDelta, pointInCanvas, tapDirection, resolveArrival, shouldRecoverLateTurn };
});
