/** Wanted-level and police response helpers. Pure functions for deterministic gameplay tests. */
export function increaseWantedLevel(current, amount = 1, maximum = 5) {
  const level = Number.isFinite(Number(current)) ? Math.trunc(Number(current)) : 0;
  const delta = Number.isFinite(Number(amount)) ? Math.max(0, Math.trunc(Number(amount))) : 0;
  const cap = Math.max(1, Math.trunc(Number(maximum) || 5));
  return Math.max(0, Math.min(cap, level + delta));
}

export function getPolicePursuitSpeed(baseSpeed, wantedLevel) {
  const base = Math.max(0, Number(baseSpeed) || 0);
  const level = increaseWantedLevel(wantedLevel, 0);
  return base * (1 + level * 0.075);
}

export function getPoliceResponseCount(wantedLevel) {
  const level = increaseWantedLevel(wantedLevel, 0);
  return level === 0 ? 0 : Math.min(5, 1 + Math.floor((level - 1) / 2));
}

export function isPoliceIntercepted(distance, radius = 2.8) {
  const gap = Number(distance);
  const limit = Math.max(0.5, Number(radius) || 2.8);
  return Number.isFinite(gap) && gap <= limit;
}
