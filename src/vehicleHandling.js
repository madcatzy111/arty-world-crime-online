/** GTA-inspired arcade/simulation steering: speed-sensitive steering lock and wheelbase yaw. */
export function getVehicleSteeringDelta(steer, speed, dt, options = {}) {
  const input = Math.max(-1, Math.min(1, Number(steer) || 0));
  const velocity = Number(speed) || 0;
  const delta = Math.max(0, Math.min(0.05, Number(dt) || 0));
  const speedAbs = Math.abs(velocity);
  if (speedAbs < 0.15 || Math.abs(input) < 0.001 || delta === 0) return 0;
  const wheelbase = Math.max(1.8, Number(options.wheelbase) || 2.65);
  const fullSteerSpeed = Math.max(8, Number(options.speedForFullSteer) || 24);
  const speedFactor = Math.max(0, Math.min(1, speedAbs / fullSteerSpeed));
  const smooth = speedFactor * speedFactor * (3 - 2 * speedFactor);
  const lowSpeedAngle = Number(options.lowSpeedAngle) || 0.58;
  const highSpeedAngle = Number(options.highSpeedAngle) || 0.16;
  const steerAngle = lowSpeedAngle + (highSpeedAngle - lowSpeedAngle) * smooth;
  const yawRate = (speedAbs / wheelbase) * Math.tan(steerAngle) * input * Math.sign(velocity);
  const maxYawRate = Number(options.maxYawRate) || 1.35;
  return Math.max(-maxYawRate * delta, Math.min(maxYawRate * delta, yawRate * delta));
}

/** Smooth camera follow with shortest-angle interpolation, preventing heading snaps. */
export function getVehicleCameraYaw(currentYaw, vehicleYaw, dt, response = 4.2) {
  const current = Number(currentYaw) || 0;
  const target = Number(vehicleYaw) || 0;
  const delta = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  const alpha = 1 - Math.exp(-Math.max(0, Math.min(0.05, Number(dt) || 0)) * Math.max(0.1, response));
  return current + delta * alpha;
}

/** Steering never steals throttle; speed changes only through explicit throttle/brake physics. */
export function getSteeringSpeedTarget(throttleTarget, steer) {
  return Number(throttleTarget) || 0;
}
