// Metres, Y up. No Three.js dependencies so the layout can be exported for Godot.
export function cityPlan(){
  const roads=[],lots=[],stations=[],trees=[]
  const horizontal=(a,b,z)=>roads.push({x:(a+b)/2,z,w:Math.abs(b-a)+2,d:10})
  const vertical=(x,a,b)=>roads.push({x,z:(a+b)/2,w:10,d:b-a+2})
  function lot(x,z,kind,maxSpan,front){
    lots.push({x,z,kind,maxSpan,index:110000+lots.length,rotation:front===1?0:Math.PI})
  }
  const mix=['shop','house','apartment','commercial','tower','shop','house','market']
  const anchors=['busStation','hospital','mall','school','gasStation','police','department','fastFood']
  // Extend the old sois to a distributor, then match the ring's staggered junctions.
  const rows=[-910,-780,-650,-590,-490,-420,-300,-205,-78,-5,95,195,295,395,495,595,695,850]
  for(const s of [-1,1]){
    vertical(s*1080,-1000,850)
    vertical(s*750,-1000,695)
    for(const z of rows){
      if(z!==-78&&z!==850)horizontal(s*750,s*1080,z)
    }
    for(const z of [-858,-728,-598,-468,-338,-208,55,185,315,445,575,705])
      horizontal(s*1080,s*1200,z)
    for(let i=0;i<rows.length-1;i++){
      const a=rows[i],b=rows[i+1],mid=(a+b)/2
      const xs=s===1?[790,850,910,970,1030]:a< -300?[790,850,910,970,1030]:[970,1030]
      for(const u of xs){
        // Reserve the diagonal highway and the creek mouth.
        if(s<0&&a>=-300&&u<820+160*(b+260)/1510+42)continue
        if(s>0&&b===850&&u<910)continue
        const anchor=u===1030&&i%2===0
        const deep=b-a>=94
        for(const f of deep?[-1,1]:[1]){
          const z=deep?mid+f*19:mid
          const kind=anchor&&f===1?anchors[(i/2+(s<0?3:0))%8]:
            b<=-300&&u<920?((i+u/10)%2?'warehouse':'factory'):mix[(u/10+i+(f+1)*2)%8]
          lot(s*u,z,kind,deep?34:Math.min(38,b-a-30),f)
        }
      }
      if(b-a>=90){
        stations.push({x:s*1000,z:b- (b===-78?26:12),name:['ตลาดสายลม','ท่ารถบางพลี','ลานดนตรี','สวนชุมชน'][i%4]})
      }
      for(const x of [s*1069,s*1091])for(let z=a+28;z<b-23;z+=22)
        if(Math.abs(x)<1080||[-858,-728,-598,-468,-338,-208,-78,55,185,315,445,575,705].every(v=>Math.abs(v-z)>10))trees.push([x,z])
    }
    // Airport approach, with a local street through each 300 m industrial block.
    for(const x of [300,600])vertical(s*x,-1000,-910)
    for(const x of [150,450]){
      for(const z of [-715,-845])for(const dx of [-98,-48,48,98])
        for(const f of [-1,1])lot(s*(x+dx),z+f*26,f<0?'warehouse':'commercial',36,f)
    }
    for(let x=35;x<750;x+=60)if([300,600].every(v=>Math.abs(v-x)>25))
      lot(s*x,-955,mix[Math.floor(x/60)%8],38,-1)
    for(const x of [1290,1470,1650]){
      vertical(s*x,-1000,-858)
      for(const dx of [-42,42])for(const f of [-1,1])
        lot(s*(x+dx),-929+f*30,f===1?'shop':'apartment',46,f)
    }
    // The southern boundary becomes a continuous boulevard and a residential edge.
    for(const x of [540,720,1080,1200,1380,1560,1740])vertical(s*x,1370,1428)
    horizontal(0,s*1740,1428)
    for(let x=30;x<1740;x+=60)lot(s*x,1399,x%180===90?'shop':'house',29,1)
    for(let x=30;x<1740;x+=30)if(x%180)trees.push([s*x,1417])
    for(const x of [1290,1470,1650]){
      for(let j=0;j<17;j++){
        const z=-858+130*j+(j>6?3:0)+(j>12?15:0)
        for(const dx of [-13,13])trees.push([s*(x+dx),z+24])
        if(j%3===1)stations.push({x:s*x,z:z+23,name:['ศาลาริมทาง','ตลาดนัด','ร้านกาแฟ'][Math.floor(j/3)%3]})
      }
    }
  }
  vertical(0,-1000,-910)
  vertical(0,1370,1428)
  for(const x of [-700,-470,-240,-10,220,450,680])vertical(x,-650,-640)
  return {roads,lots,stations,trees}
}
