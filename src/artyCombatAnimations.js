import * as THREE from 'three';

/**
 * Generates compact combat clips bound to the named bones of the actual Arty Bentley rig.
 * All quaternion tracks are built from the imported rest pose and return to it at clip end.
 */
export function createArtyCombatAnimations(THREE_NS = THREE, heroRoot) {
  if (!heroRoot?.traverse) return { clips: [], actions: {}, report: { ready: false, reason: 'hero-root-missing' } };
  const bones = new Map();
  heroRoot.traverse(node => { if (node.isBone && node.name) bones.set(node.name.toLowerCase(), node); });
  const find = name => bones.get(String(name).toLowerCase()) || null;
  const clips = [], actions = {};
  const report = { ready: true, rigBones: bones.size, created: [], skipped: [] };

  const addClip = (key, name, poseMap, duration = 0.62) => {
    const times = [0, 0.16, 0.34, duration], tracks = [];
    for (const [boneName, pose] of Object.entries(poseMap)) {
      const bone = find(boneName);
      if (!bone) { report.skipped.push({ clip: key, bone: boneName }); continue; }
      const base = bone.quaternion.clone();
      const axis = new THREE_NS.Vector3(...(pose.axis || [1, 0, 0])).normalize();
      const values = [];
      for (const angle of [0, pose.angles[0], pose.angles[1], 0]) {
        const q = base.clone().multiply(new THREE_NS.Quaternion().setFromAxisAngle(axis, angle)).normalize();
        values.push(q.x, q.y, q.z, q.w);
      }
      tracks.push(new THREE_NS.QuaternionKeyframeTrack(bone.name + '.quaternion', times, values));
    }
    if (!tracks.length) { report.skipped.push({ clip: key, reason: 'no-compatible-bones' }); return null; }
    const clip = new THREE_NS.AnimationClip(name, duration, tracks);
    clips.push(clip); actions[key] = clip;
    report.created.push({ key, name, tracks: tracks.length, duration });
    return clip;
  };

  addClip('punchLeft', 'Arty_Combat_Punch_Left', {
    LeftUpperArm: { angles: [-0.28, -1.12] }, LeftForearm: { angles: [-0.18, -0.48] },
    Chest: { axis: [0, 1, 0], angles: [-0.08, 0.16] }
  });
  addClip('punchRight', 'Arty_Combat_Punch_Right', {
    RightUpperArm: { angles: [-0.28, -1.12] }, RightForearm: { angles: [-0.18, -0.48] },
    Chest: { axis: [0, 1, 0], angles: [0.08, -0.16] }
  });
  addClip('punchHookRight', 'Arty_Combat_Hook_Right', {
    RightUpperArm: { axis: [0, 0, 1], angles: [-0.58, 0.82] },
    RightForearm: { angles: [-0.22, -0.72] }, Chest: { axis: [0, 1, 0], angles: [-0.2, 0.28] }
  });
  addClip('kickLeft', 'Arty_Combat_Kick_Left', {
    LeftUpperLeg: { angles: [-0.22, -0.95] }, LeftLowerLeg: { angles: [0.18, -0.72] },
    Chest: { angles: [-0.06, 0.12] }
  }, 0.72);
  addClip('kickRight', 'Arty_Combat_Kick_Right', {
    RightUpperLeg: { angles: [-0.22, -0.95] }, RightLowerLeg: { angles: [0.18, -0.72] },
    Chest: { angles: [-0.06, 0.12] }
  }, 0.72);
  actions.kick = actions.kickRight;
  addClip('block', 'Arty_Combat_Guard', {
    LeftUpperArm: { angles: [-0.68, -0.72] }, LeftForearm: { angles: [-0.52, -0.58] },
    RightUpperArm: { angles: [-0.68, -0.72] }, RightForearm: { angles: [-0.52, -0.58] },
    Chest: { angles: [-0.08, -0.04] }
  }, 0.5);
  addClip('hit', 'Arty_Combat_Hit_Reaction', {
    Chest: { angles: [0.22, -0.12] }, Head: { angles: [0.12, -0.06] },
    LeftUpperArm: { axis: [0, 0, 1], angles: [-0.38, 0.2] },
    RightUpperArm: { axis: [0, 0, 1], angles: [0.38, -0.2] }
  }, 0.58);
  return { clips, actions, report };
}
