/** Camera coordinates and dimensions are CSS pixels / world pixels, respectively. */
export const PROFILE_APPROACHES = Object.freeze({
  gradual: Object.freeze([2.4, 2.65, 2.9, 3.15, 3.4, 3.65].map((factor, i) => Object.freeze({ id: `gradual-day-${i + 1}`, factor }))),
  gentle: Object.freeze([2.5, 2.65, 2.8, 2.95, 3.1, 3.25].map((factor, i) => Object.freeze({ id: `gentle-day-${i + 1}`, factor })))
});
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const number = (v, name, positive = false) => {
  if (!Number.isFinite(v) || (positive && v <= 0)) throw new RangeError(`Invalid ${name}`);
  return v;
};

/** elapsedMs is a monotonic camera clock, paused with the game (not phase elapsed). */
export function createCameraController({ profiles = PROFILE_APPROACHES.gradual, worldBounds, transitionMs = 1000, followRate = 12 } = {}) {
  const b = worldBounds || {};
  const left = number(b.x ?? b.left, 'worldBounds.x');
  const top = number(b.y ?? b.top, 'worldBounds.y');
  const width = number(b.width, 'worldBounds.width', true);
  const height = number(b.height, 'worldBounds.height', true);
  number(transitionMs, 'transitionMs', true); number(followRate, 'followRate', true);
  // A profile is either relative ({factor > 1} x full-map fit) or absolute ({zoom > 0} screen px per world px).
  if (!Array.isArray(profiles) || profiles.length !== 6 || profiles.some(p => !p || typeof p.id !== 'string' || !((Number.isFinite(p.factor) && p.factor > 1) || (Number.isFinite(p.zoom) && p.zoom > 0)))) throw new RangeError('Six profiles with id and factor > 1 or zoom > 0 required');
  let last = null, phaseStart = 0, from = null, animating = false, disposed = false;
  return {
    getView({ dayId, phase, viewport, safeArea = {}, playerWorldPosition, elapsedMs, reducedMotion = false }) {
      if (disposed) throw new Error('Camera disposed');
      if (!Number.isInteger(dayId) || dayId < 1 || dayId > 6) throw new RangeError('Invalid dayId');
      if (!['overview', 'transition', 'running', 'hint', 'win', 'finish'].includes(phase)) throw new RangeError('Invalid phase');
      const vw = number(viewport?.width, 'viewport.width', true), vh = number(viewport?.height, 'viewport.height', true);
      const inset = {};
      for (const side of ['top', 'right', 'bottom', 'left']) {
        inset[side] = number(safeArea[side] ?? 0, `safeArea.${side}`);
        if (inset[side] < 0) throw new RangeError('Negative safe area');
      }
      const usableW = vw - inset.left - inset.right, usableH = vh - inset.top - inset.bottom;
      if (usableW <= 0 || usableH <= 0) throw new RangeError('Safe area consumes viewport');
      const px = number(playerWorldPosition?.x, 'player.x'), py = number(playerWorldPosition?.y, 'player.y');
      number(elapsedMs, 'elapsedMs');
      if (last && elapsedMs < last.time) throw new RangeError('elapsedMs must be monotonic');
      const fit = Math.min(usableW / width, usableH / height);
      const profile = profiles[dayId - 1];
      const full = { x: left + width / 2, y: top + height / 2, scale: fit };
      const position = (x, y, scale) => {
        const halfW = usableW / (2 * scale), halfH = usableH / (2 * scale);
        return { x: halfW * 2 >= width ? full.x : clamp(x, left + halfW, left + width - halfW),
          y: halfH * 2 >= height ? full.y : clamp(y, top + halfH, top + height - halfH), scale };
      };
      // Optional floor (portrait only): at least minWorldWidth world px must stay visible across the usable width.
      const wanted = Number.isFinite(profile.zoom) ? profile.zoom : fit * profile.factor;
      const floored = Number.isFinite(profile.minWorldWidth) && profile.minWorldWidth > 0 && usableH > usableW ? Math.min(wanted, usableW / profile.minWorldWidth) : wanted;
      const target = position(px, py, Math.max(floored, fit));
      const changed = !last || last.phase !== phase || last.dayId !== dayId;
      if (changed && !(phase === 'running' && last?.phase === 'transition') && !(phase === 'finish' && last?.phase === 'win')) {
        phaseStart = elapsedMs; from = last ? { ...last.view } : full;
        animating = phase === 'transition' || (phase === 'running' && last && ['overview', 'hint'].includes(last.phase));
      }
      let view;
      if (phase === 'overview' || phase === 'hint') view = full;
      else if (phase === 'win' || phase === 'finish') {
        // The locked celebration opens back to a near top-view; freeze on the map center.
        const t = reducedMotion ? 1 : smooth(clamp((elapsedMs - phaseStart) / transitionMs, 0, 1));
        view = { x: mix(from.x, full.x, t), y: mix(from.y, full.y, t), scale: mix(from.scale, full.scale, t) };
      } else if (phase === 'transition' || (phase === 'running' && animating)) {
        const t = reducedMotion ? 1 : smooth(clamp((elapsedMs - phaseStart) / transitionMs, 0, 1));
        view = { x: mix(from.x, target.x, t), y: mix(from.y, target.y, t), scale: mix(from.scale, target.scale, t) };
        if (t === 1) animating = false;
      } else if (phase === 'running' && last && !changed && !reducedMotion) {
        const t = 1 - Math.exp(-followRate * (elapsedMs - last.time) / 1000);
        view = { x: mix(last.view.x, target.x, t), y: mix(last.view.y, target.y, t), scale: target.scale };
      } else view = target;
      view = position(view.x, view.y, view.scale);
      const halfW = usableW / (2 * view.scale), halfH = usableH / (2 * view.scale);
      last = { phase, dayId, time: elapsedMs, view };
      return { centerX: view.x, centerY: view.y, scale: view.scale,
        visibleWorldRect: { x: view.x - halfW, y: view.y - halfH, width: halfW * 2, height: halfH * 2 },
        phase, profileId: profile.id, screenCenter: { x: inset.left + usableW / 2, y: inset.top + usableH / 2 },
        diagnostics: { fitScale: fit, usableViewport: { x: inset.left, y: inset.top, width: usableW, height: usableH }, playerScreen: { x: inset.left + usableW / 2 + (px - view.x) * view.scale, y: inset.top + usableH / 2 + (py - view.y) * view.scale } } };
    },
    dispose() { disposed = true; last = null; }
  };
}
