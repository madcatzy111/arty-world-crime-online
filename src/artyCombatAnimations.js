import * as THREE from 'three';

const BONE_ALIASES = {
  Chest:['Chest','UpperChest','Spine2','mixamorigSpine2'],
  Head:['Head','mixamorigHead'], Hips:['Hips','Pelvis','mixamorigHips'],
  LeftShoulder:['LeftShoulder','LeftClavicle','mixamorigLeftShoulder'],
  RightShoulder:['RightShoulder','RightClavicle','mixamorigRightShoulder'],
  LeftUpperArm:['LeftUpperArm','LeftArm','mixamorigLeftArm'],
  RightUpperArm:['RightUpperArm','RightArm','mixamorigRightArm'],
  LeftForearm:['LeftForearm','LeftLowerArm','mixamorigLeftForeArm'],
  RightForearm:['RightForearm','RightLowerArm','mixamorigRightForeArm'],
  LeftHand:['LeftHand','mixamorigLeftHand'], RightHand:['RightHand','mixamorigRightHand'],
  LeftUpperLeg:['LeftUpperLeg','LeftThigh','mixamorigLeftUpLeg'],
  RightUpperLeg:['RightUpperLeg','RightThigh','mixamorigRightUpLeg'],
  LeftLowerLeg:['LeftLowerLeg','LeftCalf','mixamorigLeftLeg'],
  RightLowerLeg:['RightLowerLeg','RightCalf','mixamorigRightLeg'],
  LeftFoot:['LeftFoot','mixamorigLeftFoot'], RightFoot:['RightFoot','mixamorigRightFoot']
};

/** Creates full-body one-shot combat clips on the uploaded Arty rig; no substitute mesh or skeleton. */
export function createArtyCombatAnimations(THREE_NS = THREE, heroRoot) {
  if (!heroRoot?.traverse) return { clips: [], actions: {}, report: { ready:false, reason:'hero-root-missing' } };
  const bones = [];
  heroRoot.traverse(node => { if (node.isBone && node.name) bones.push(node); });
  const byName = new Map(bones.map(bone => [bone.name.toLowerCase().replace(/[^a-z0-9]/g,''), bone]));
  const findBone = key => (BONE_ALIASES[key] || [key]).map(name => byName.get(name.toLowerCase().replace(/[^a-z0-9]/g,''))).find(Boolean) || null;
  const clips = [], actions = {};
  const report = { ready:false, rigBones:bones.length, created:[], skipped:[], unresolvedTracks:[] };

  const addClip = (key, name, poses, duration = .72) => {
    const tracks = [];
    for (const [boneKey, pose] of Object.entries(poses)) {
      const bone = findBone(boneKey);
      if (!bone) { report.skipped.push({ clip:key, bone:boneKey }); continue; }
      const base = bone.quaternion.clone();
      const axis = new THREE_NS.Vector3(...(pose.axis || [1,0,0])).normalize();
      const secondaryAxis = pose.secondaryAxis ? new THREE_NS.Vector3(...pose.secondaryAxis).normalize() : null;
      const times = [0,.12,.27,.43,.58,duration];
      const angles = pose.angles;
      const values = [];
      for (let i=0;i<times.length;i++) {
        const phase = [0,angles[0],angles[1],angles[2],angles[3] ?? angles[2],0][i];
        const delta = new THREE_NS.Quaternion().setFromAxisAngle(axis,phase);
        if (secondaryAxis) delta.multiply(new THREE_NS.Quaternion().setFromAxisAngle(secondaryAxis,(pose.secondaryAngles || [0,0,0,0])[Math.min(i,3)] || 0));
        const q = base.clone().multiply(delta).normalize();
        values.push(q.x,q.y,q.z,q.w);
      }
      tracks.push(new THREE_NS.QuaternionKeyframeTrack(bone.name+'.quaternion',times,values));
    }
    if (!tracks.length) { report.skipped.push({ clip:key, reason:'no-compatible-bones' }); return null; }
    const clip = new THREE_NS.AnimationClip(name,duration,tracks);
    clips.push(clip); actions[key] = clip;
    report.created.push({ key,name,tracks:tracks.length,duration });
    return clip;
  };

  // Vega-inspired full-body locomotion fallback. Native Arty clips override these when present.
  addClip('idle','Arty_VegaStyle_Idle',{
    Chest:{axis:[1,0,0],angles:[.012,.026,.012,0]},
    Head:{axis:[0,0,1],angles:[-.012,.012,-.012,0]},
    LeftUpperArm:{axis:[0,0,1],angles:[-.025,-.035,-.025,0]},
    RightUpperArm:{axis:[0,0,1],angles:[.025,.035,.025,0]}
  },1.8);
  addClip('walk','Arty_VegaStyle_Walk',{
    LeftUpperLeg:{axis:[1,0,0],angles:[.42,-.42,-.18,.35]},
    RightUpperLeg:{axis:[1,0,0],angles:[-.42,.42,.18,-.35]},
    LeftLowerLeg:{axis:[1,0,0],angles:[.08,.56,.12,.04]},
    RightLowerLeg:{axis:[1,0,0],angles:[.56,.08,.04,.12]},
    // The Arty left/right arm bone frames have opposite local-X directions.
    // Matching local angle phases therefore produce opposite world-space arm
    // swings, keeping the arms counter-synchronized with the legs.
    LeftUpperArm:{axis:[1,0,0],angles:[-.28,.28,.12,-.24]},
    RightUpperArm:{axis:[1,0,0],angles:[-.28,.28,.12,-.24]},
    Chest:{axis:[0,1,0],angles:[-.035,.035,.025,-.025]},
    Hips:{axis:[0,1,0],angles:[.025,-.025,-.02,.02]}
  },.92);
  addClip('run','Arty_VegaStyle_Run',{
    LeftUpperLeg:{axis:[1,0,0],angles:[.72,-.72,-.28,.62]},
    RightUpperLeg:{axis:[1,0,0],angles:[-.72,.72,.28,-.62]},
    LeftLowerLeg:{axis:[1,0,0],angles:[.18,.82,.16,.08]},
    RightLowerLeg:{axis:[1,0,0],angles:[.82,.18,.08,.16]},
    LeftUpperArm:{axis:[1,0,0],angles:[-.52,.52,.22,-.42]},
    RightUpperArm:{axis:[1,0,0],angles:[-.52,.52,.22,-.42]},
    Chest:{axis:[1,0,0],angles:[-.08,-.16,-.08,0]},
    Hips:{axis:[0,1,0],angles:[.045,-.045,-.03,.03]}
  },.68);
  addClip('jump','Arty_VegaStyle_Jump',{
    LeftUpperLeg:{axis:[1,0,0],angles:[-.22,-.72,-.55,-.08]},
    RightUpperLeg:{axis:[1,0,0],angles:[-.22,-.72,-.55,-.08]},
    LeftLowerLeg:{angles:[.08,.42,.24,.04]},
    RightLowerLeg:{angles:[.08,.42,.24,.04]},
    // Lift both arms symmetrically in the character's sagittal plane.
    // Opposite local-Z rotations compensate for mirrored left/right arm frames.
    LeftUpperArm:{axis:[0,0,1],angles:[.18,.72,.52,.08]},
    RightUpperArm:{axis:[0,0,1],angles:[-.18,-.72,-.52,-.08]},
    Chest:{axis:[1,0,0],angles:[-.06,-.18,-.1,0]}
  },.82);
  addClip('land','Arty_VegaStyle_Land',{
    LeftUpperLeg:{axis:[1,0,0],angles:[-.45,-.2,-.08,0]},
    RightUpperLeg:{axis:[1,0,0],angles:[-.45,-.2,-.08,0]},
    LeftLowerLeg:{angles:[.52,.24,.08,0]},
    RightLowerLeg:{angles:[.52,.24,.08,0]},
    Chest:{axis:[1,0,0],angles:[.16,.08,.02,0]},
    Hips:{axis:[1,0,0],angles:[-.12,-.06,-.02,0]}
  },.48);

  addClip('punchLeft','Arty_Combat_Punch_Left',{
    LeftShoulder:{axis:[0,0,1],angles:[-.22,-.42,-.12,-.08]},
    LeftUpperArm:{axis:[1,0,0],secondaryAxis:[0,0,1],angles:[-.45,-1.38,-.72,-.12],secondaryAngles:[-.12,-.3,-.18,0]},
    LeftForearm:{angles:[-.22,-.88,-.38,-.08]}, LeftHand:{angles:[.08,.18,.08,0]},
    Chest:{axis:[0,1,0],angles:[-.12,.24,.12,0]}, Hips:{axis:[0,1,0],angles:[-.06,.12,.04,0]}
  });
  addClip('punchRight','Arty_Combat_Punch_Right',{
    RightShoulder:{axis:[0,0,1],angles:[.22,.42,.12,.08]},
    RightUpperArm:{axis:[1,0,0],secondaryAxis:[0,0,1],angles:[-.45,-1.38,-.72,-.12],secondaryAngles:[.12,.3,.18,0]},
    RightForearm:{angles:[-.22,-.88,-.38,-.08]}, RightHand:{angles:[.08,.18,.08,0]},
    Chest:{axis:[0,1,0],angles:[.12,-.24,-.12,0]}, Hips:{axis:[0,1,0],angles:[.06,-.12,-.04,0]}
  });
  addClip('punchHookLeft','Arty_Combat_Hook_Left',{
    LeftShoulder:{axis:[0,0,1],angles:[-.35,-.7,-.28,-.05]},
    LeftUpperArm:{axis:[0,1,0],secondaryAxis:[0,0,1],angles:[-.52,.86,.32,-.08],secondaryAngles:[-.12,-.52,-.2,0]},
    LeftForearm:{angles:[-.38,-.92,-.42,-.08]}, Chest:{axis:[0,1,0],angles:[.22,-.42,-.18,0]}, Hips:{axis:[0,1,0],angles:[.12,-.22,-.08,0]}
  });
  addClip('punchHookRight','Arty_Combat_Hook_Right',{
    RightShoulder:{axis:[0,0,1],angles:[.35,.7,.28,.05]},
    RightUpperArm:{axis:[0,1,0],secondaryAxis:[0,0,1],angles:[-.52,.86,.32,-.08],secondaryAngles:[.12,.52,.2,0]},
    RightForearm:{angles:[-.38,-.92,-.42,-.08]}, Chest:{axis:[0,1,0],angles:[-.22,.42,.18,0]}, Hips:{axis:[0,1,0],angles:[-.12,.22,.08,0]}
  });
  addClip('punchDouble','Arty_Combat_Double_Punch',{
    LeftShoulder:{axis:[0,0,1],angles:[-.18,-.34,-.1,0]},
    RightShoulder:{axis:[0,0,1],angles:[.18,.34,.1,0]},
    LeftUpperArm:{axis:[1,0,0],angles:[-.22,-1.12,-.62,-.08]},
    RightUpperArm:{axis:[1,0,0],angles:[-.22,-1.12,-.62,-.08]},
    LeftForearm:{axis:[1,0,0],angles:[-.18,-.68,-.32,-.04]},
    RightForearm:{axis:[1,0,0],angles:[-.18,-.68,-.32,-.04]},
    LeftHand:{angles:[.08,.16,.06,0]},RightHand:{angles:[.08,.16,.06,0]},
    Chest:{axis:[0,1,0],angles:[-.06,.08,.03,0]},Hips:{axis:[0,1,0],angles:[-.04,.06,.02,0]}
  },.78);
  addClip('combat','Arty_Combat_Unarmed_Guard',{
    LeftShoulder:{axis:[0,0,1],angles:[-.42,-.48,-.42,-.42]},
    RightShoulder:{axis:[0,0,1],angles:[.42,.48,.42,.42]},
    LeftUpperArm:{axis:[1,0,0],angles:[-.62,-.68,-.62,-.62]},
    RightUpperArm:{axis:[1,0,0],angles:[-.62,-.68,-.62,-.62]},
    LeftForearm:{axis:[1,0,0],angles:[-.92,-.98,-.92,-.92]},
    RightForearm:{axis:[1,0,0],angles:[-.92,-.98,-.92,-.92]},
    LeftHand:{angles:[.08,.1,.08,.08]},RightHand:{angles:[.08,.1,.08,.08]},
    Chest:{axis:[1,0,0],angles:[-.035,-.045,-.035,-.035]},
    Hips:{axis:[0,1,0],angles:[-.025,.025,-.025,-.025]}
  },1.15);
  addClip('kickLeft','Arty_Combat_Kick_Left',{
    LeftUpperLeg:{axis:[1,0,0],angles:[-.18,-1.08,-.72,-.12]}, LeftLowerLeg:{angles:[.12,-.96,-.38,-.06]},
    LeftFoot:{angles:[-.08,.18,.08,0]}, RightUpperLeg:{angles:[.12,.22,.08,0]},
    Chest:{axis:[1,0,0],angles:[.12,-.22,-.08,0]}, Hips:{axis:[0,1,0],angles:[-.08,.2,.08,0]}
  },.82);
  addClip('kickRight','Arty_Combat_Kick_Right',{
    RightUpperLeg:{axis:[1,0,0],angles:[-.18,-1.08,-.72,-.12]}, RightLowerLeg:{angles:[.12,-.96,-.38,-.06]},
    RightFoot:{angles:[-.08,.18,.08,0]}, LeftUpperLeg:{angles:[.12,.22,.08,0]},
    Chest:{axis:[1,0,0],angles:[.12,-.22,-.08,0]}, Hips:{axis:[0,1,0],angles:[.08,-.2,-.08,0]}
  },.82);
  actions.kick = actions.kickRight;
  addClip('block','Arty_Combat_Guard',{
    LeftUpperArm:{axis:[0,0,1],angles:[-.32,-.78,-.78,-.68]}, LeftForearm:{angles:[-.32,-.72,-.72,-.62]},
    RightUpperArm:{axis:[0,0,1],angles:[.32,.78,.78,.68]}, RightForearm:{angles:[-.32,-.72,-.72,-.62]},
    Chest:{angles:[-.08,-.14,-.12,-.08]}, Hips:{angles:[.04,.08,.08,.04]}
  },.56);
  addClip('hit','Arty_Combat_Hit_Reaction',{
    Chest:{axis:[1,0,0],angles:[.12,.42,-.16,-.04]}, Head:{axis:[0,0,1],angles:[.08,.28,-.08,0]},
    LeftUpperArm:{axis:[0,0,1],angles:[-.22,-.48,.12,0]}, RightUpperArm:{axis:[0,0,1],angles:[.22,.48,-.12,0]},
    Hips:{axis:[0,1,0],angles:[.08,.22,-.08,0]}
  },.62);

  for (const [key,clip] of Object.entries(actions)) {
    for (const track of clip.tracks) {
      const name = track.name.split('.')[0];
      if (!bones.some(bone=>bone.name===name)) report.unresolvedTracks.push({key,track:track.name});
    }
  }
  report.ready = report.created.length >= 7 && report.unresolvedTracks.length === 0;
  return { clips, actions, report };
}
