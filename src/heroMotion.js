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
