/** Small, bounded secondary-motion helpers for the authored Arty Bentley rig. */
export function getLocomotionTimeScale(action, speed, sprinting = false) {
  if (action !== 'walk' && action !== 'run') return 1;
  const velocity = Math.max(0, Math.min(1, Number(speed) || 0));
  const base = action === 'run' ? 1.08 : 0.86;
  return Math.max(0.72, Math.min(1.48, base + velocity * (sprinting ? 0.34 : 0.22)));
}

export function getHeroBodyLean(side, forward, driving = false) {
  const lateral = Math.max(-1, Math.min(1, Number(side) || 0));
  const longitudinal = Math.max(-1, Math.min(1, Number(forward) || 0));
  if (driving) return { roll: lateral * 0.035, pitch: 0 };
  return {
    roll: Math.max(-0.065, Math.min(0.065, -lateral * 0.052)),
    pitch: Math.max(-0.045, Math.min(0.045, longitudinal * 0.028))
  };
}

/** Deterministic upper-body folding-chair throw envelope, in seconds. */
export function getChairThrowPose(elapsed) {
  const t = Math.max(0, Number(elapsed) || 0);
  if (t >= 0.82) return { active: false, release: 0, upperX: 0, upperZ: 0, foreX: 0 };
  const wind = t < 0.18 ? Math.max(0, Math.min(1, t / 0.18)) : 0;
  const release = t >= 0.18 && t < 0.40 ? Math.max(0, Math.min(1, (t - 0.18) / 0.22)) : 0;
  const follow = t >= 0.40 && t < 0.62 ? Math.max(0, Math.min(1, (t - 0.40) / 0.22)) : 0;
  const recover = t >= 0.62 ? Math.max(0, Math.min(1, (t - 0.62) / 0.20)) : 0;
  return {
    active: true,
    release,
    upperX: -0.18 * wind + 0.48 * release + 0.22 * follow,
    upperZ: -0.82 * wind + 0.92 * release + 0.28 * follow - 0.28 * recover,
    foreX: 1.05 * wind - 0.62 * release - 0.25 * follow
  };
}
