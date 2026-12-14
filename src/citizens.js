import * as T from 'three'

// One curved subdivision per source mesh. Keep split UV seams and combine bone influences.
export function refineCitizen(g){
 const a=g.attributes, count=a.position.count, index=g.index
 if(!index||!a.skinWeight||!a.skinIndex||!a.normal||!a.uv)return g
 const edges=new Map(),out=new T.BufferGeometry(),tri=[]
 const p=[],n=[],uv=[],bones=[],weights=[]
 for(let i=0;i<count;i++){
  for(const [src,dst] of [[a.position,p],[a.normal,n],[a.uv,uv],[a.skinIndex,bones],[a.skinWeight,weights]])
   for(let k=0;k<src.itemSize;k++)dst.push(src.getComponent(i,k))
 }
 function mid(i,j){
  const key=Math.min(i,j)*count+Math.max(i,j)
  if(edges.has(key))return edges.get(key)
  const id=p.length/3
  edges.set(key,id)
  const x=new T.Vector3().fromArray(p,i*3),y=new T.Vector3().fromArray(p,j*3)
  const u=new T.Vector3().fromArray(n,i*3).normalize(),v=new T.Vector3().fromArray(n,j*3).normalize()
  const d=y.clone().sub(x)
  x.lerp(y,.5)
  if(u.dot(v)>.45)x.addScaledVector(u,-d.dot(u)/8).addScaledVector(v,d.dot(v)/8)
  p.push(x.x,x.y,x.z)
  u.add(v).normalize()
  n.push(u.x,u.y,u.z)
  for(let k=0;k<2;k++)uv.push((uv[2*i+k]+uv[2*j+k])*.5)
  const w=new Map()
  for(const vertex of [i,j])for(let k=4*vertex;k<4*vertex+4;k++)w.set(bones[k],(w.get(bones[k])||0)+weights[k])
  const best=[...w].sort((a,b)=>b[1]-a[1]).slice(0,4),total=best.reduce((s,b)=>s+b[1],0)||1
  for(let k=0;k<4;k++){bones.push(best[k]?.[0]||0);weights.push((best[k]?.[1]||0)/total)}
  return id
 }
 for(let k=0;k<index.count;k+=3){
  const i=index.getX(k),j=index.getX(k+1),l=index.getX(k+2)
  const x=mid(i,j),y=mid(j,l),z=mid(l,i)
  tri.push(i,x,z,x,j,y,z,y,l,x,y,z)
 }
 for(const [name,data,width] of [['position',p,3],['normal',n,3],['uv',uv,2],['skinWeight',weights,4]])
  out.setAttribute(name,new T.Float32BufferAttribute(data,width))
 out.setAttribute('skinIndex',new T.Uint16BufferAttribute(bones,4))
 out.setIndex(tri)
 out.computeBoundingSphere()
 return out
}
