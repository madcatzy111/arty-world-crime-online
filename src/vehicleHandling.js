/** Smooth arcade-simulation vehicle handling shared by cars and bikes. */
export function getVehicleSteeringDelta(steer, speed, dt, options = {}) {
  const input = Math.max(-1, Math.min(1, Number(steer) || 0));
  const velocity = Number(speed) || 0;
  const delta = Math.max(0, Math.min(0.05, Number(dt) || 0));
  const maxRate = Number.isFinite(options.maxRate) ? options.maxRate : 0.76;
  const lowSpeedRate = Number.isFinite(options.lowSpeedRate) ? options.lowSpeedRate : 0.18;
  const speedFactor = Math.max(0, Math.min(1, Math.abs(velocity) / (options.speedForFullSteer || 7)));
  if (Math.abs(velocity) < 0.2 || !input || !delta) return 0;
  return input * delta * (lowSpeedRate + speedFactor * (maxRate - lowSpeedRate)) * Math.sign(velocity);
}

/** Camera follows vehicle heading using shortest-angle interpolation, avoiding snap at +/-PI. */
export function getVehicleCameraYaw(currentYaw, vehicleYaw, dt, response = 4.2) {
  const current = Number(currentYaw) || 0;
  const target = Number(vehicleYaw) || 0;
  const delta = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  const alpha = 1 - Math.exp(-Math.max(0, Math.min(0.05, Number(dt) || 0)) * Math.max(0.1, response));
  return current + delta * alpha;
}

/** Steering alone must not reduce throttle/speed; braking remains an explicit input. */
export function getSteeringSpeedTarget(throttleTarget, steer) {
  return Number(throttleTarget) || 0;
}
