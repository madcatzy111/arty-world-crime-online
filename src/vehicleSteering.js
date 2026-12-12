/**
 * Thumbstick vehicle steering response for ArtyWorld Crime.
 * Input comes from nipplejs (MIT): https://github.com/yoannmoinet/nipplejs
 * The dependency is bundled with the app; no third-party runtime CDN is requested.
 */
export function smoothVehicleSteering(value, deadzone = 0.045, exponent = 0.72) {
  const input = Number(value);
  if (!Number.isFinite(input)) return 0;
  const clamped = Math.max(-1, Math.min(1, input));
  const magnitude = Math.abs(clamped);
  if (magnitude <= deadzone) return 0;
  const normalized = Math.max(0, Math.min(1, (magnitude - deadzone) / (1 - deadzone)));
  return Math.sign(clamped) * Math.pow(normalized, exponent);
}
