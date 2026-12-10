/**
 * Lightweight oriented-box collision helpers for the open-world vehicle layer.
 * No physics engine allocation is needed in the per-frame gameplay loop.
 */

function axesFor(box) {
  const yaw = Number(box.yaw) || 0;
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return [
    { x: c, z: -s },
    { x: s, z: c }
  ];
}

function projectionRadius(box, axis) {
  const [side, forward] = axesFor(box);
  const halfWidth = Math.max(0, Number(box.halfWidth) || 0);
  const halfLength = Math.max(0, Number(box.halfLength) || 0);
  return halfWidth * Math.abs(side.x * axis.x + side.z * axis.z)
    + halfLength * Math.abs(forward.x * axis.x + forward.z * axis.z);
}

/** Separating Axis Theorem for two oriented vehicle footprints in the X/Z plane. */
export function intersectsVehicleBounds(a, b) {
  if (!a || !b) return false;
  const dx = (Number(b.x) || 0) - (Number(a.x) || 0);
  const dz = (Number(b.z) || 0) - (Number(a.z) || 0);
  const axes = [...axesFor(a), ...axesFor(b)];
  for (const axis of axes) {
    const centerDistance = Math.abs(dx * axis.x + dz * axis.z);
    if (centerDistance > projectionRadius(a, axis) + projectionRadius(b, axis)) return false;
  }
  return true;
}

/** Test an oriented vehicle footprint against a world-aligned blocker [x,z,width,depth]. */
export function intersectsVehicleAabb(vehicle, blocker, padding = 0) {
  if (!vehicle || !Array.isArray(blocker) || blocker.length < 4) return false;
  const [x, z, width, depth] = blocker.map(Number);
  if (![x, z, width, depth].every(Number.isFinite)) return false;
  const pad = Math.max(0, Number(padding) || 0);
  return intersectsVehicleBounds(vehicle, {
    x, z, yaw: 0,
    halfWidth: Math.max(0, width / 2) + pad,
    halfLength: Math.max(0, depth / 2) + pad
  });
}
