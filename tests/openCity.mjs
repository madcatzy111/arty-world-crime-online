import {cityData,openCapital} from '../src/openCapital.js'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
const bytes=Buffer.concat(Array.from({length:17},(_,i)=>readFileSync(new URL('../public/bpl27-'+String(i).padStart(2,'0'),import.meta.url))))
const {entries,read,index}=cityData(bytes)
const models=new Map()
let count=0,fail=0
for(const [id] of entries){
 if(!models.has(id)){
  const [v,f,k,b,rooms]=read(id)
  assert.ok(v.every(Number.isFinite))
  for(const [m,...face] of f) assert.ok(k[m]&&face.every(i=>i>=0&&i<v.length/3))
  models.set(id,rooms.map(([x,y,w,d,kind])=>b.some(([l,t,r,u])=>x>l-.58&&x<r+.58&&t<y+1&&u>y-1)))
 }
 count+=models.get(id).length
 fail+=models.get(id).filter(Boolean).length
}
console.log({count,fail})
global.document={createElement:()=>({getContext:()=>({fillText(){},fillRect(){}})})}
const s=new T.Scene(),map=openCapital(s,true,bytes)
function walk(x,z,dir,n){
 const p=new T.Vector3(x,0,z)
 for(let i=0;i<n;i++){p.z+=dir*.2;assert.equal(map.resolve(p,x,p.z-dir*.2,.58),false,JSON.stringify(p))}
 return p
}
walk(-175,6290,-1,90)
walk(-175,6272,1,90)
assert.ok(map.blocked(-172,6282,.58))
assert.ok(map.blocked(-172,6273,.58))
for(const [id,x,y] of entries){
 const home=models.get(id).length===18&&read(id)[4][0]
 if(home){walk(x+home[0],6500-y-home[1]+2,-1,32);break}
}
map.dispose()
assert.equal(fail,0)
