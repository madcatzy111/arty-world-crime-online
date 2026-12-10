/** Presentation state for the existing GTA-style wanted HUD. */
export function getWantedStatus(level, intercepted = false, escaped = false) {
  const stars = Math.max(0, Math.min(6, Math.trunc(Number(level) || 0)));
  if (stars === 0) return 'CLEAR';
  if (escaped) return 'SEARCH AREA • ESCAPED';
  if (intercepted) return 'POLICE INTERCEPTING';
  return 'POLICE SEARCHING';
}
