import * as T from 'three'
export const exits=[-685,-300,350,1080]
const ease=t=>t*t*(3-2*t)
const height=t=>11.86*ease(T.MathUtils.clamp((t-.18)/.61,0,1))
const axis=t=>1200-62*ease(t)
export function roadLevel(x,z,y){
  const u=Math.abs(x)
  if(y>9&&((Math.abs(z+78)<=5.7&&u<=1138)||(Math.abs(u-1138)<=5.3&&z>=-875&&z<=1385)))return 11.86
  for(const center of exits){
    const t=(z-center+112)/224
    if(t>=0&&t<=1&&Math.abs(u-axis(t))<=4.8&&Math.abs(y-height(t))<2)return height(t)
  }
  return null
}
export function ramps(side,ring,make,addBox,asphalt,concrete,mark){
  function rail(x,a,b){
    addBox(.32,.85,b-a,concrete,x,12.27,(a+b)/2-255,ring,false)
  }
  let last=-875
  for(const center of exits){
    rail(5.35*side,last,center+52)
    last=center+117
    const g=make('ทางลงถนนเคหะ '+center,'express-ramp-'+side+'-'+center,side*1138,center)
    // Consecutive cross-sections share their end vertices across the grade.
    function ribbon(left,right,low,high,material,first,end){
      const pts=[],tri=[]
      for(let i=first;i<=end;i++){
        const t=i/80,x=side*(axis(t)-1138),y=height(t),z=224*t-112
        for(const [dx,dy] of [[left,low],[left,high],[right,high],[right,low]])pts.push(x+dx,y+dy,z)
        if(i===first)continue
        const k=(i-first)*4
        for(let j=0;j<4;j++){
          const a=k+j,b=k+(j+1)%4
          tri.push(a-4,a,b,b,b-4,a-4)
        }
      }
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(pts,3))
      geo.setIndex(tri);geo.computeVertexNormals()
      g.add(new T.Mesh(geo,material))
    }
    ribbon(-5,5,-.39,.018,asphalt,0,80)
    for(const s of [-1,1]){
      ribbon(s*4.85-.14,s*4.85+.14,0,.78,concrete,18,s===side?79:60)
      ribbon(s*4.32-.07,s*4.32+.07,.02,.044,mark,12,67)
    }
    for(let i=24;i<65;i+=10){
      const t=i/80,h=height(t)-.39
      addBox(1.35,h,1.8,concrete,side*(axis(t)-1138),h/2,224*t-112,g,false)
    }
    const c=document.createElement('canvas');c.width=512;c.height=128
    const ctx=c.getContext('2d');ctx.fillStyle='#006955';ctx.fillRect(0,0,512,128)
    ctx.fillStyle='white';ctx.font='bold 53px sans-serif';ctx.textAlign='center'
    ctx.fillText((side>0?'↙ ':'')+'ทางลง เคหะ'+(side<0?' ↘':''),256,85)
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
    const sign=new T.Mesh(new T.PlaneGeometry(7,1.75),new T.MeshBasicMaterial({map}))
    sign.position.set(0,17.9,135);g.add(sign)
    for(const s of [-1,1])addBox(.17,6,.17,concrete,5*s,14.85,135,g,false)
  }
  rail(5.35*side,last,1385)
  rail(-5.35*side,-875,-85);rail(-5.35*side,-71,1385)
}
