/**
 * Four-stage two-axis intersection cycle.
 * phase 0: north/south green; 1: north/south amber;
 * phase 2: east/west green; 3: east/west amber.
 */
export function getTrafficSignalState(axis, phase) {
  const p = ((Math.trunc(Number(phase) || 0) % 4) + 4) % 4;
  const vertical = axis !== 'x';
  if (vertical) return p === 0 ? 'green' : p === 1 ? 'amber' : 'red';
  return p === 2 ? 'green' : p === 3 ? 'amber' : 'red';
}
