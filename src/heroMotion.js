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

/** Route gameplay requests to verified, compatible animation families. */
export function getHeroActionForInput(action, weapon = 'unarmed', driving = false) {
  const input = String(action || '').toLowerCase();
  const id = String(weapon || 'unarmed').toLowerCase();
  if (driving && (input === 'fire' || input === 'drivebyfire')) return 'drivebyFire';
  if (driving && (input === 'aim' || input === 'drivebyaim')) return 'drivebyAim';
  if (input === 'throw') return 'throw';
  if (input === 'cover') return 'cover';
  if (input === 'uncover') return 'idleRelaxed';
  if (input === 'clearjam') return 'jamClear';
  if (input === 'melee') {
    if (id === 'knife' || id === 'katana') return 'knifeSlash';
    if (id === 'bat' || id === 'plank' || id === 'folding_chair') return 'clubSwing';
    return 'punchLeft';
  }
  return input;
}

/** Short, bounded malfunction-clear gesture layered onto the authored arm rig. */
export function getWeaponJamPose(elapsed) {
  const t = Math.max(0, Number(elapsed) || 0);
  if (t >= 0.72) return { active: false, upperX: 0, upperZ: 0, foreX: 0, foreZ: 0 };
  const tap = t < 0.16 ? t / 0.16 : t < 0.34 ? 1 : t < 0.52 ? 1 - (t - 0.34) / 0.18 : Math.max(0, 1 - (t - 0.52) / 0.20);
  return { active: true, upperX: -0.16 * tap, upperZ: -0.22 * tap, foreX: 0.42 * tap, foreZ: 0.18 * tap };
}

/** Compact lower-body kick envelope, normalized over a single strike. */
export function getKickPose(elapsed, side = 'right') {
  const t = Math.max(0, Number(elapsed) || 0);
  if (t >= 0.62) return { active: false, thighX: 0, shinX: 0, side };
  const rise = t < 0.18 ? t / 0.18 : t < 0.34 ? 1 : Math.max(0, 1 - (t - 0.34) / 0.28);
  const direction = side === 'left' ? -1 : 1;
  return { active: true, thighX: -0.92 * rise * direction, shinX: 1.08 * rise * direction, side };
}

/** Release an object only after the wind-up reaches the hand-release beat. */
export function getThrowableReleaseState(elapsed, releaseAt = 0.18) {
  const time = Math.max(0, Number(elapsed) || 0);
  const release = Math.max(0, Number(releaseAt) || 0);
  return { released: time >= release, progress: release > 0 ? Math.max(0, Math.min(1, time / release)) : 1 };
}

/** Small additive shoulder/elbow offsets for a stable two-hand firearm aim. */
export function getTwoHandAimPose(aiming) {
  const weight = aiming ? 1 : 0;
  return {
    active: weight > 0,
    weight,
    rightUpper: { x: -0.10 * weight, y: 0.015 * weight, z: -0.075 * weight },
    rightFore: { x: -0.08 * weight, y: 0, z: 0.025 * weight },
    leftUpper: { x: -0.18 * weight, y: -0.025 * weight, z: 0.12 * weight },
    leftFore: { x: -0.10 * weight, y: 0, z: -0.035 * weight }
  };
}

/** Keep aiming as an upper-body layer while locomotion remains independently driven. */
export function getFirearmLocomotionAction({ driving = false, covering = false, aiming = false, moving = false, movingAction = 'walk', idleAction = 'idle', coverIdleAction = 'cover' } = {}) {
  if (driving) return 'ride';
  if (covering) return moving ? 'walkCrouched' : coverIdleAction;
  if (aiming) return moving ? movingAction : idleAction;
  return null;
}


/** Resolve the authored ArtyBentley humanoid bones plus common Mixamo-style aliases. */
/** Resolve the uploaded Arty Bentley skeleton without importing or displaying any donor mesh.
 * Supports the authored naming scheme and common Mixamo/Quaternius aliases. */
export function resolveHeroBoneBindings(bones = []) {
  const normalize = bone => String(bone?.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const entries = bones.map(bone => ({ bone, name: normalize(bone) }));
  const pick = (...aliases) => {
    for (const alias of aliases) {
      const match = entries.find(entry => entry.name === alias || entry.name.endsWith(alias));
      if (match) return match.bone;
    }
    return null;
  };
  return {
    hips: pick('hips', 'pelvis', 'mixamorighips'),
    spine: pick('spine', 'spine1', 'mixamorigspine'),
    head: pick('head', 'mixamorighead'),
    rightHand: pick('righthand', 'handright', 'handr'),
    leftHand: pick('lefthand', 'handleft', 'handl'),
    rightUpperArm: pick('rightupperarm', 'upperarmright', 'upperarmr', 'rightarm', 'armright'),
    rightForearm: pick('rightforearm', 'forearmright', 'lowerarmright', 'lowerarmr', 'rightforearm'),
    leftUpperArm: pick('leftupperarm', 'upperarmleft', 'upperarml', 'leftarm', 'armleft'),
    leftForearm: pick('leftforearm', 'forearmleft', 'lowerarmleft', 'lowerarml'),
    rightUpperLeg: pick('rightupperleg', 'upperlegright', 'upperlegr', 'rightthigh', 'rightupleg'),
    rightLowerLeg: pick('rightlowerleg', 'lowerlegright', 'lowerlegr', 'rightcalf', 'rightleg'),
    leftUpperLeg: pick('leftupperleg', 'upperlegleft', 'upperlegl', 'leftthigh', 'leftupleg'),
    leftLowerLeg: pick('leftlowerleg', 'lowerlegleft', 'lowerlegl', 'leftcalf', 'leftleg')
  };
}

/** Short upper-body strike envelope layered over the active locomotion clip. */
export function getPunchPose(elapsed, side = 'right', hook = false) {
  const t = Math.max(0, Number(elapsed) || 0);
  if (t >= 0.52) return { active:false, leftUpper:0, leftFore:0, rightUpper:0, rightFore:0 };
  const weight = t < 0.10 ? t / 0.10 : t < 0.24 ? 1 : Math.max(0, 1 - (t - 0.24) / 0.28);
  const left = side === 'left', swing = hook ? 1.18 : 1;
  return { active:true, leftUpper:left ? -0.42*weight : -0.08*weight, leftFore:left ? -0.72*weight : -0.12*weight, rightUpper:left ? -0.08*weight : -0.42*swing*weight, rightFore:left ? -0.12*weight : -0.72*swing*weight, leftShoulderZ:left ? 0.42*weight : 0.08*weight, rightShoulderZ:left ? -0.08*weight : -0.42*swing*weight };
}

/** Recoil and magazine-reach arm layers; locomotion remains independently active. */
export function getFirearmPose(kind, elapsed) {
  const t = Math.max(0, Number(elapsed) || 0);
  if (kind === 'fire') { if (t >= 0.22) return { active:false, rightUpper:0, rightFore:0, leftUpper:0, leftFore:0 }; const w=Math.sin(Math.PI*Math.min(1,t/0.22)); return { active:true,rightUpper:-0.16*w,rightFore:0.12*w,leftUpper:-0.035*w,leftFore:0.02*w }; }
  if (kind === 'reload') { if (t >= 1.05) return { active:false,rightUpper:0,rightFore:0,leftUpper:0,leftFore:0 }; const w=t<0.22?t/0.22:t<0.68?1:Math.max(0,1-(t-0.68)/0.37); return { active:true,rightUpper:-0.12*w,rightFore:0.10*w,leftUpper:-0.46*w,leftFore:-0.82*w }; }
  return { active:false,rightUpper:0,rightFore:0,leftUpper:0,leftFore:0 };
}


/** Additive lower-body crouch layer for walking while the cover stance is active. */
export function getCrouchedWalkPose(active, gait = 0) {
  if (!active) return { active:false, hips:0, leftThigh:0, rightThigh:0, leftShin:0, rightShin:0 };
  const stride = Math.max(0, Math.min(1, Number(gait) || 0));
  return { active:true, hips:0.22, leftThigh:-0.30, rightThigh:-0.30, leftShin:0.58 + stride*0.08, rightShin:0.58 + stride*0.08 };
}


/** Exact vertical correction that places the live skinned bounds on the sampled terrain height. */
export function getHeroGroundingCorrection(worldMinY, groundY = 0) {
  const minY = Number(worldMinY);
  const floorY = Number(groundY);
  if (!Number.isFinite(minY) || !Number.isFinite(floorY)) return 0;
  return floorY - minY;
}
