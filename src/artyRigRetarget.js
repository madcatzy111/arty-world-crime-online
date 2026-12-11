import * as THREE from 'three';

const cleanName = value => String(value || '')
  .replace(/mixamorig[:_]?/ig, '')
  .replace(/[^a-z0-9]/gi, '')
  .toLowerCase();

function sideOf(name) {
  const value = String(name || '').toLowerCase();
  if (/left|(?:^|[_:.])l(?:$|[_:.])/.test(value)) return 'left';
  if (/right|(?:^|[_:.])r(?:$|[_:.])/.test(value)) return 'right';
  return null;
}

function roleOf(name) {
  const value = cleanName(name).replace(/^(?:arty|mixamorig)/, '').replace(/^(?:left|right)/, '');
  if (/pelvis|hips?$/.test(value)) return 'hips';
  if (/upperchest|chest|spine0?2|spine2/.test(value)) return 'chest';
  if (/spine0?1|spine1|^spine$/.test(value)) return 'spine';
  if (/neck/.test(value)) return 'neck';
  if (/head/.test(value)) return 'head';
  if (/clavicle|shoulder/.test(value)) return 'shoulder';
  if (/forearm|lowerarm|fore_arm|lower_arm/.test(value)) return 'forearm';
  if (/upperarm|upper_arm|^arm$/.test(value)) return 'upperArm';
  if (/hand|wrist/.test(value)) return 'hand';
  if (/upleg|upperleg|thigh/.test(value)) return 'upperLeg';
  if (/lowerleg|calf|shin|^leg$/.test(value)) return 'lowerLeg';
  if (/foot|ankle/.test(value)) return 'foot';
  if (/toe/.test(value)) return 'toe';
  return null;
}

const TARGET_SEGMENTS = [
  ['Hips','Spine','torso'],['Spine','Chest','torso'],['Chest','Neck','torso'],['Neck','Head','torso'],
  ['LeftShoulder','LeftUpperArm','arm'],['LeftUpperArm','LeftForearm','arm'],
  ['LeftForearm','LeftHand','arm'],['RightShoulder','RightUpperArm','arm'],
  ['RightUpperArm','RightForearm','arm'],['RightForearm','RightHand','arm'],
  ['LeftUpperLeg','LeftLowerLeg','leg'],['LeftLowerLeg','LeftFoot','leg'],
  ['RightUpperLeg','RightLowerLeg','leg'],['RightLowerLeg','RightFoot','leg']
];

function findBone(root, name) {
  let result = null;
  root?.traverse?.(node => { if (!result && node.isBone && node.name === name) result = node; });
  return result;
}

/**
 * Match source animation bones to the actual Arty Bentley rig by anatomy,
 * not by assuming the two GLBs use identical bone labels or local axes.
 * The generated Arty rig uses local +Y along each limb segment; +X is its
 * flexion axis. Three.js retargetClip then converts source rest-space motion
 * into these target bind frames.
 */
export function buildArtyRetargetCalibration(THREE_NS = THREE, targetRoot, sourceRoot) {
  if (!targetRoot?.traverse || !sourceRoot?.traverse) {
    return { ok:false, reason:'source-or-target-rig-missing', names:{}, axes:[], missing:[] };
  }
  targetRoot.updateMatrixWorld(true);
  sourceRoot.updateMatrixWorld(true);
  const targetBones = [], sourceBones = [];
  targetRoot.traverse(node => { if (node.isBone) targetBones.push(node); });
  sourceRoot.traverse(node => { if (node.isBone) sourceBones.push(node); });
  const sourceByAnatomy = new Map();
  for (const source of sourceBones) {
    const role = roleOf(source.name);
    if (!role) continue;
    const side = sideOf(source.name);
    const key = role + ':' + (side || 'center');
    const existing = sourceByAnatomy.get(key) || [];
    existing.push(source);
    sourceByAnatomy.set(key, existing);
  }
  const names = {};
  const mapping = [];
  for (const target of targetBones) {
    const role = roleOf(target.name);
    if (!role) continue;
    const side = sideOf(target.name);
    const candidates = sourceByAnatomy.get(role + ':' + (side || 'center')) || [];
    if (!candidates.length) continue;
    const targetKey = cleanName(target.name);
    const source = candidates.find(item => cleanName(item.name) === targetKey) || candidates[0];
    names[target.name] = source.name;
    mapping.push({ target:target.name, source:source.name, role, side });
  }
  const required = [
    'Hips','LeftUpperArm','RightUpperArm','LeftForearm','RightForearm',
    'LeftUpperLeg','RightUpperLeg','LeftLowerLeg','RightLowerLeg'
  ];
  const missing = required.filter(name => !names[name]);
  const axes = [];
  const worldUp = new THREE_NS.Vector3(0,1,0);
  const worldRight = new THREE_NS.Vector3(1,0,0);
  const worldForward = new THREE_NS.Vector3(0,0,1);
  const inverseRootRotation = targetRoot.getWorldQuaternion(new THREE_NS.Quaternion()).invert();
  for (const [parentName, childName, group] of TARGET_SEGMENTS) {
    const bone = findBone(targetRoot, parentName);
    const child = findBone(targetRoot, childName);
    if (!bone || !child) {
      axes.push({ bone:parentName, child:childName, valid:false, reason:'target-joint-missing' });
      continue;
    }
    const start = bone.getWorldPosition(new THREE_NS.Vector3());
    const end = child.getWorldPosition(new THREE_NS.Vector3());
    const direction = end.sub(start).applyQuaternion(inverseRootRotation).normalize();
    const worldRotation = bone.getWorldQuaternion(new THREE_NS.Quaternion());
    const localY = new THREE_NS.Vector3(0,1,0).applyQuaternion(worldRotation).applyQuaternion(inverseRootRotation).normalize();
    const localX = new THREE_NS.Vector3(1,0,0).applyQuaternion(worldRotation).applyQuaternion(inverseRootRotation).normalize();
    const localZ = new THREE_NS.Vector3(0,0,1).applyQuaternion(worldRotation).applyQuaternion(inverseRootRotation).normalize();
    const localZ = new THREE_NS.Vector3(0,0,1).applyQuaternion(worldRotation).applyQuaternion(inverseRootRotation).normalize();
    const segmentAlignment = localY.dot(direction);
    const flexAlignment = Math.abs(localX.dot(group === 'arm' ? worldUp : worldRight));
    const forwardAlignment = localZ.dot(worldForward);
    axes.push({
      bone:parentName, child:childName, group,
      segmentAlignment:+segmentAlignment.toFixed(5),
      flexAxisAlignment:+flexAlignment.toFixed(5),
      forwardAlignment:+forwardAlignment.toFixed(5),
      valid:segmentAlignment >= 0.92 && flexAlignment >= 0.72 && forwardAlignment >= 0.85
    });
  }
  const invalidAxes = axes.filter(axis => !axis.valid);
  const ok = missing.length === 0 && invalidAxes.length === 0;
  return {
    ok, reason:ok?null:missing.length?'required-source-bones-unmapped':'target-bone-axis-calibration-failed',
    names, hip:names.Hips || null, mapping, axes, missing, invalidAxes,
    targetBoneCount:targetBones.length, sourceBoneCount:sourceBones.length,
    targetFrame:'local +Y follows limb; local +X is anatomical flexion axis; local +Z faces Arty forward'
  };
}
