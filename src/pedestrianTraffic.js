/**
 * Small lane-relative pedestrian checks shared by traffic yielding and pedestrian avoidance.
 * Coordinates are read in the game's X/Z ground plane.
 */
function laneCoordinates(vehicle, pedestrian) {
  if (!vehicle?.mesh?.position || !pedestrian?.mesh?.position) return null;
  const axis = vehicle.axis === 'x' ? 'x' : 'z';
  const crossAxis = axis === 'x' ? 'z' : 'x';
  const direction = Number(vehicle.direction) < 0 ? -1 : 1;
  const ahead = (pedestrian.mesh.position[axis] - vehicle.mesh.position[axis]) * direction;
  const lateral = Math.abs(pedestrian.mesh.position[crossAxis] - vehicle.mesh.position[crossAxis]);
  return { ahead, lateral };
}

/** True when a pedestrian is close enough in front of a traffic vehicle to require yielding. */
export function isPedestrianAhead(vehicle, pedestrian, options = {}) {
  const coords = laneCoordinates(vehicle, pedestrian);
  if (!coords || vehicle.hijacked) return false;
  const lateralLimit = options.lateral ?? 2.35;
  const behindLimit = options.behind ?? 1.8;
  const aheadLimit = options.ahead ?? 8.5;
  return coords.lateral < lateralLimit && coords.ahead > -behindLimit && coords.ahead < aheadLimit;
}

/** True when a moving vehicle is approaching a pedestrian inside its lane corridor. */
export function isPedestrianInVehiclePath(vehicle, pedestrian, options = {}) {
  const coords = laneCoordinates(vehicle, pedestrian);
  if (!coords || vehicle.hijacked) return false;
  const speed = Math.abs(Number(vehicle.currentSpeed ?? vehicle.speed) || 0);
  if (speed < (options.minimumSpeed ?? 0.65)) return false;
  const lateralLimit = options.lateral ?? 2.65;
  const behindLimit = options.behind ?? 2.5;
  const aheadLimit = options.ahead ?? 7.5;
  return coords.lateral < lateralLimit && coords.ahead > -behindLimit && coords.ahead < aheadLimit;
}
