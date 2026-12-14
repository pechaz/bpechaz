// Demo sampler matches the level team's xorshift32 / Fisher–Yates reference.
export function selectPlacement(level, seed) {
  if (!Number.isInteger(seed) || seed < 1 || seed > 0xffffffff) {
    throw new RangeError('Expected a nonzero uint32 placement seed');
  }
  let state = seed;
  const occupied = new Set();
  const layout = {};
  for (const [type, count] of [['gifts', 6], ['balloons', 6], ['hintFlags', 2]]) {
    const candidates = [...level.placementCandidates[type]];
    for (let i = candidates.length - 1; i > 0; i--) {
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      const j = (state >>> 0) % (i + 1);
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }
    layout[type] = [];
    for (const point of candidates) {
      const key = point.join(',');
      if (occupied.has(key)) continue;
      occupied.add(key);
      layout[type].push([...point]);
      if (layout[type].length === count) break;
    }
    if (layout[type].length !== count) throw new Error('Insufficient distinct ' + type);
  }
  return layout;
}
