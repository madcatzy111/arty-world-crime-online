const DEFAULT_DIAGONAL={x1:-980,z1:1250,x2:-820,z2:-260,offset:14.2,width:2.2,endInset:4};

export function getWalkableSurfaceHeight(x,z,options={}) {
  x=Number(x);z=Number(z);
  if(!Number.isFinite(x)||!Number.isFinite(z))return 0;
  const vertical=options.verticalSegments||[];
  const horizontal=options.horizontalSegments||[];
  const districtWidth=Number(options.districtWidth)||2.1;
  for(const segment of vertical){
    if(Math.abs(x-segment.x)<=districtWidth*.5&&Math.abs(z-segment.z)<=segment.length*.5)return .075;
  }
  for(const segment of horizontal){
    if(Math.abs(z-segment.z)<=districtWidth*.5&&Math.abs(x-segment.x)<=segment.length*.5)return .075;
  }

  // Route 1006 has two raised, continuous pedestrian pavements.
  if(Math.abs(z+97.2)<=1.2&&Math.abs(x)<=800)return .075;
  if(Math.abs(z+58.8)<=1.2&&Math.abs(x)<=800)return .075;

  // Route 3268's paths are parallel to the diagonal road, so sample in its local axes.
  const diagonal=options.diagonal||DEFAULT_DIAGONAL;
  const dx=diagonal.x2-diagonal.x1,dz=diagonal.z2-diagonal.z1;
  const length=Math.hypot(dx,dz)||1;
  const centerX=(diagonal.x1+diagonal.x2)/2,centerZ=(diagonal.z1+diagonal.z2)/2;
  const relX=x-centerX,relZ=z-centerZ;
  const along=(relX*dx+relZ*dz)/length;
  const lateral=(relX*(-dz)+relZ*dx)/length;
  const diagonalHalfLength=(length-2*(diagonal.endInset??4))/2;
  if(Math.abs(along)<=diagonalHalfLength&&Math.abs(Math.abs(lateral)-(diagonal.offset??14.2))<=(diagonal.width??2.2)*.5)return .075;

  // Southern district walkways are raised 14 cm slabs with a 9 cm top elevation.
  const southXs=options.southRoadXs||[-540,-360,-180,0,180,360,540];
  const southZs=options.southRoadZs||[850,980,1110,1240,1370];
  for(const roadX of southXs)for(const side of [-1,1]){
    if(Math.abs(x-(roadX+side*7.35))<=1.175&&z>=852&&z<=1368)return .09;
  }
  for(const roadZ of southZs)for(const side of [-1,1]){
    if(Math.abs(z-(roadZ+side*7.35))<=1.175&&x>=-538&&x<=538)return .09;
  }
  return 0;
}

export function getRapierCharacterCenterY(surfaceHeight=0,capsuleHalfHeight=.87) {
  const height=Number(surfaceHeight);
  const half=Number(capsuleHalfHeight);
  return (Number.isFinite(height)?height:0)+(Number.isFinite(half)&&half>0?half:.87);
}
