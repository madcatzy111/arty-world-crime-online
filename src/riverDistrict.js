import {ramps} from './interchange.js'
import * as T from "three";
import { makeAsset } from "./worldBuilder.js";
export const avenues = [
  -858, -728, -598, -468, -338, -208, -78, 55, 185, 315, 445, 575, 705, 850,
  980, 1110, 1240, 1370,
];
export const spines = [1200, 1380, 1560, 1740];
export const links = [-78, 850, 980, 1110, 1240, 1370];
export function parcels() {
  const lots = [];
  for (const side of [-1, 1])
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < avenues.length - 1; j++) {
        const kinds =
          j < 5
            ? ["warehouse", "factory", "warehouse", "gasStation"]
            : i === 1
              ? ["tower", "commercial", "apartment", "shop"]
              : ["house", "shop", "apartment", "market"];
        for (const ox of [45, 135])
          for (const oz of [33, 97]) {
            const index = 70000 + lots.length;
            let kind = kinds[(index + j + i) % 4];
            if (i === 0 && ox === 45 && oz === 33)
              kind =
                {
                  7: "hospital",
                  9: "school",
                  10: "police",
                  12: "busStation",
                  14: "mall",
                }[j] || kind;
            if (side === 1 && Math.hypot(spines[i] + ox - 1650, avenues[j] + oz - 760) < 35) continue;
            lots.push({
              index,
              kind,
              x: side * (spines[i] + ox),
              z: avenues[j] + oz,
              rotation: oz === 33 ? Math.PI : 0,
              maxSpan: Math.abs(avenues[j] + oz + 78) < 42 ? 28 : 49,
            });
          }
      }
  return lots;
}
export function riverDistrict({
  scene,
  addBox,
  asphalt,
  concrete,
  roadMark,
  makeEditableMapGroup,
}) {
  const glow = new T.MeshStandardMaterial({
    color: 0xffebbc,
    emissive: 0xffbc69,
  });
  const dark = new T.MeshStandardMaterial({
    color: 0x34414c,
    metalness: 0.45,
    roughness: 0.6,
  });
  const cells = [];
  const temple = makeAsset("temple");
  temple.position.set(1650, 0, 760);
  temple.name = "วัดเคหะบางพลี";
  scene.add(temple);
  for (const s of [-1, 1]) {
    for (const x of spines) {
      const g = makeEditableMapGroup(
        "ถนนวงแหวน " + s * x,
        "rim-" + s * x,
        s * x,
        256,
      );
      addBox(16, 0.2, 2244, asphalt, 0, -0.12, 0, g, false);
      for (let z = -1105; z < 1110; z += 12)
        if (avenues.every((v) => Math.abs(z + 256 - v) > 10))
          addBox(0.18, 0.03, 5, roadMark, 0, 0.006, z, g, false);
    }
    for (const [j, z] of avenues.entries()) {
      const start = z === -78 ? 910 : links.includes(z) ? 1120 : 1200;
      const end = 1748,
        w = end - start;
      const g = makeEditableMapGroup(
        "ถนนเชื่อมเขต " + s + " / " + j,
        "ring-" + s + "-" + j,
        s * (start + w / 2),
        z,
      );
      addBox(w, 0.2, z === -78 ? 34 : 14, asphalt, 0, -0.11, 0, g, false);
      for (let x = start + 6; x < end; x += 12)
        addBox(
          5,
          0.03,
          0.2,
          roadMark,
          s * (x - start - w / 2),
          0.012,
          0,
          g,
          false,
        );
      if (j === avenues.length - 1) continue;
      const cell = new T.Group();
      cell.userData.lodManaged = true;
      cell.position.set(s * 1470, 0, z);
      scene.add(cell);
      cells.push(cell);
      for (let i = -180; i <= 180; i += 180) {
        const cx = i * s;
        for (const k of [-1, 1]) {
          const edge =
            k < 0
              ? z === -78
                ? 20
                : 10
              : avenues[j + 1] - z - (avenues[j + 1] === -78 ? 20 : 10);
          addBox(160, 0.17, 3, concrete, cx, 0, edge, cell, false);
          for (const dx of [-65, 0, 65]) {
            const x = cx + dx;
            addBox(0.19, 7, 0.19, dark, x, 3.5, edge, cell, false);
            addBox(0.22, 0.19, 3, dark, x, 7, edge + k * 1.4, cell, false);
            addBox(0.52, 0.13, 1.4, glow, x, 6.9, edge + k * 2.4, cell, false);
          }
        }
      }
    }
  }
  // Continuous elevated ring above the outer avenues, with level approaches.
  const deckHeight = 11.8;
  for (const side of [-1, 1]) {
    const ringX = side * 1138;
    const ring = makeEditableMapGroup("ทางด่วนวงแหวน", "express-ring-" + side, ringX, 255);
    addBox(11, .85, 2260, concrete, 0, deckHeight - .5, 0, ring, false);
    addBox(10.5, .12, 2260, asphalt, 0, deckHeight, 0, ring, false);
    for (let z = -1100; z <= 1100; z += 70)
      addBox(2, deckHeight - 1, 2.6, concrete, 0, (deckHeight - 1) / 2, z, ring, false);
    for (let z = -1100; z <= 1100; z += 16)
      addBox(.15, .025, 6, roadMark, 0, deckHeight + .09, z, ring, false);
    ramps(side,ring,makeEditableMapGroup,addBox,asphalt,concrete,roadMark)
  }
  // Elevated bypass above the median. Local lanes remain open underneath.
  const fly = makeEditableMapGroup("ทางยกระดับ 1006", "river-express", 0, -78);
  addBox(2276, 1.1, 12, concrete, 0, 11.2, 0, fly, false);
  addBox(2276, 0.15, 11.6, asphalt, 0, 11.8, 0, fly, false);
  for (const k of [-1, 1]) {
    addBox(2264, 1, 0.38, concrete, 0, 12.3, k * 5.8, fly, false);
    addBox(2264, 0.12, 0.12, glow, 0, 12.75, k * 6.02, fly, false);
  }
  for (let x = -1090; x < 1090; x += 70) {
    addBox(2, 10.5, 1.3, concrete, x, 5.25, 0, fly, false);
    addBox(3, 1, 9, concrete, x, 10, 0, fly, false);
  }
  for (let x = -1125; x < 1130; x += 15)
    addBox(6, 0.03, 0.16, roadMark, x, 11.89, 0, fly, false);
  return (p, night) => {
    glow.emissiveIntensity = 0.08 + night * 2.1;
    for (const c of cells)
      c.visible =
        Math.abs(p.x - c.position.x) < 860 &&
        Math.abs(p.z - c.position.z) < 550;
  };
}

// A continuous shaded arcade sits between the central soi and the apartment lots.
export function marketStreet({
  scene,
  addBox,
  concrete,
  roadMark,
  makeEditableMapGroup,
}) {
  const colors = [
    "#aa4334",
    "#14645b",
    "#2d5682",
    "#a76a2b",
    "#744366",
    "#27766e",
  ];
  const names = [
    "ห้างทอง บางพลี","เคหะ โมบาย","ซ่อมมือถือด่วน","ถ่ายเอกสาร • ปริ้นงาน",
    "INTERNET CAFÉ","เสื้อผ้าแฟชั่น","ก๋วยเตี๋ยวเรือ","พี่อาร์ตี้ ลูกชิ้นทอด",
    "ข้าวแกงใต้","สะดวกซัก 24 ชม.","ร้านของชำริมคลอง","7-ELEVEN",
    "mini Big C","Lotus’s go fresh","ร้านขายยา","ตลาดผลไม้","กาแฟโบราณ","ขนมไทย",
    "ร้านตัดผม","ครัวริมคลอง","ดอกไม้สด","ช่างเอก มอเตอร์","เบเกอรี่","ร้านหนังสือ"
  ];
  const signs = document.createElement("canvas");
  signs.width = 2048;
  signs.height = 3072;
  const ctx = signs.getContext("2d");
  names.forEach((name, i) => {
    const x = (i % 2) * 1024,
      y = Math.floor(i / 2) * 256;
    ctx.fillStyle = ({0:"#8b1015",4:"#342047",11:"#007757",12:"#ad2225",13:"#009888"})[i] || colors[i % 6];
    ctx.fillRect(x, y, 1024, 256);
    ctx.strokeStyle = "#ffeac4";
    ctx.lineWidth = 6;
    ctx.strokeRect(x + 14, y + 14, 996, 228);
    ctx.fillStyle = "#fff7df";
    ctx.textAlign = "center";
    ctx.font = "bold 104px sans-serif";
    ctx.fillText(name, x + 512, y + 167, 930);
  });
  const map = new T.CanvasTexture(signs);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const fascia = new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: 0xffffff,
  });
  const paint = colors.map(
    (color) => new T.MeshStandardMaterial({ color, roughness: 0.78 }),
  );
  const walls = [0xd9c7aa, 0xe2ddcd, 0xc6d5c7, 0xcac4b9].map(
    (color) => new T.MeshStandardMaterial({ color }),
  );
  const metal = new T.MeshStandardMaterial({
    color: 0x38414a,
    metalness: 0.7,
    roughness: 0.36,
  });
  const glass = new T.MeshStandardMaterial({
    color: 0x29414b,
    metalness: 0.32,
    roughness: 0.23,
  });
  const warm = glass.clone();
  warm.emissive.setHex(0xffb16e);
  const bulb = new T.MeshStandardMaterial({
    color: 0xffefd8,
    emissive: 0xffd093,
  });

  for (const side of [-1, 1]) {
    addBox(42, 0.1, 86, concrete, side * 27.75, -0.065, 45, scene, false);
    const row = makeEditableMapGroup(
      "ตึกแถวตลาดเคหะ",
      "arcade-" + side,
      side * 12.6,
      47,
      (-side * Math.PI) / 2,
    );
    row.userData.editorKind = "shop";
    row.userData.worldSolid = true;
    window.dispatchEvent(
      new CustomEvent("game-world-collider-register", {
        detail: { object: row },
      }),
    );
    const vertices = [],
      uv = [];
    for (let n = 0; n < 12; n++) {
      const x = (n - 5.5) * 6,
        idx = n + (side > 0 ? 12 : 0);
      const tint = paint[idx % 6],
        plaster = walls[idx % 4],
        h = idx % 5 === 0 ? 12.6 : 9.6;
      const box = (w, height, d, mat, dx, y, z) =>
        addBox(w, height, d, mat, x + dx, y, z, row, false);
      box(5.97, h, 6, plaster, 0, h / 2, 0);
      box(6.05, 0.21, 6.65, concrete, 0, h, 0);
      box(5.6, 2.9, 0.1, glass, 0, 1.45, 3.06);
      for (const u of [-2.72, -1.36, 0, 1.36, 2.72])
        box(0.085, 2.95, 0.16, metal, u, 1.475, 3.15);
      // Frontage fixtures stay inside the awning line, leaving a clear pedestrian lane.
      const counter=(u,w)=>{
        box(w,.83,.65,metal,u,.42,3.68);
        box(w+.08,.08,.7,roadMark,u,.87,3.68);
      };
      if(idx===9){
        for(let i=-2;i<=2;i++)for(const y of [.56,1.62]){
          box(.97,1,.74,roadMark,i,y,3.62);
          const door=new T.Mesh(new T.CylinderGeometry(.35,.35,.09,20),glass);
          door.rotation.x=Math.PI/2;door.position.set(x+i,y,4.02);row.add(door);
        }
      }else if(idx===5){
        for(const u of [-2,2])box(.05,2,.05,metal,u,1,3.92);
        box(4,.05,.05,metal,0,2,3.92);
        for(let i=0;i<10;i++){
          box(.32,.81,.42,paint[i%6],i*.39-1.75,1.43,3.92);
          box(.05,.19,.05,metal,i*.39-1.75,1.93,3.92);
        }
      }else if([6,7,8,19].includes(idx)){
        counter(-1.46,2.22);
        for(const u of [-2.48,-.44])box(.05,.85,.05,metal,u,1.34,3.97);
        box(2.15,.07,.65,roadMark,-1.46,1.77,3.7);
        for(let j=0;j<5;j++)box(.34,.19,.37,paint[j],-2.26+j*.4,1.02,3.75);
        box(1.17,.09,.76,plaster,1.3,.78,3.98);
        box(.16,.76,.16,metal,1.3,.38,3.98);
        for(const u of [.36,2.23])box(.42,.42,.42,paint[0],u,.21,4);
      }else{
        const food=[10,11,12,13,15,17,20,22].includes(idx);
        counter(-1.38,2.38);
        for(let j=0;j<(food?4:2);j++){
          box(2.38,.055,.48,idx===0?bulb:plaster,-1.38,.94+j*.36,3.58);
          for(let k=0;k<7;k++)box(.24,.23,.22,idx===0?bulb:paint[(j+k)%6],-2.38+k*.33,1.09+j*.36,3.56);
        }
        if(idx===0)for(let k=0;k<18;k++)box(.035,2.7,.04,paint[3],-2.67+k*.31,1.36,4.12);
        if(idx===4||idx===1||idx===2)for(const u of [1,2]){
          box(.88,.55,.12,metal,u,1.35,3.55);
          box(.8,.45,.04,warm,u,1.35,3.63);
          box(.08,.47,.08,metal,u,.94,3.55);
          box(.95,.74,.52,plaster,u,.37,3.55);
        }
        if([11,12,13].includes(idx)){
          box(.96,1.95,.72,paint[2],2.14,.98,3.79);
          box(.68,.53,.07,bulb,2.14,1.37,4.18);
          box(.55,.08,.07,metal,2.14,.82,4.18);
          for(let j=0;j<3;j++)box(5.94,.12,.13,[paint[1],paint[3],paint[0]][j],0,2.78+j*.12,5.04);
        }
      }
      box(5.94, 0.1, 1.9, tint, 0, 2.92, 3.99);
      box(5.94, 0.29, 0.1, tint, 0, 2.82, 4.9);
      for (let k = -2.8; k < 2.9; k += 0.55)
        box(0.165, 0.3, 0.12, roadMark, k, 2.82, 4.91);
      box(4.4, 0.055, 0.11, bulb, 0, 2.84, 4.52);
      for (let y = 4.15; y < h - 1; y += 3) {
        box(
          4.85,
          1.96,
          0.13,
          (idx + Math.floor(y)) % 3 ? glass : warm,
          0,
          y + 0.98,
          3.09,
        );
        box(5.96, 0.16, 1.02, plaster, 0, y, 3.49);
        for (const u of [-1.23, 0, 1.23])
          box(0.09, 1.97, 0.15, plaster, u, y + 0.98, 3.17);
        for (const dy of [0.45, 0.94])
          box(5.8, 0.06, 0.065, metal, 0, y + dy, 3.98);
        for (let k = -2.8; k < 3; k += 0.7)
          box(0.045, 0.92, 0.045, metal, k, y + 0.5, 3.98);
        box(0.96, 0.59, 0.45, roadMark, 1.84, y + 0.37, 3.55);
        box(0.58, 0.46, 0.03, metal, 1.87, y + 0.37, 3.8);
      }
      const u = (idx % 2) / 2,
        v = 1 - Math.floor(idx / 2) / 12;
      for (const [a, b] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 0],
        [1, 1],
        [0, 1],
      ]) {
        vertices.push(x - 2.9 + 5.8 * a, 3.01 + 1.02 * b, 3.25);
        uv.push(u + 0.003 + a * 0.494, v - 0.082 + b * 0.081);
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geo.computeVertexNormals();
    row.add(new T.Mesh(geo, fascia));
  }
  for (let z = 6; z < 91; z += 9)
    addBox(0.13, 0.018, 3, roadMark, 0, 0.016, z, scene, false);
  return (night) => {
    bulb.emissiveIntensity = 0.25 + night * 2;
    warm.emissiveIntensity = night * 0.78;
    fascia.emissiveIntensity = 0.14 + night * 0.95;
  };
}

// The legacy Kenney GLBs refer to an external palette absent from preview-dist.
export function cityPalette() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  const shades = [
    "#394451",
    "#829caa",
    "#d7c7ab",
    "#b69a82",
    "#d6d5cd",
    "#405259",
    "#71828c",
    "#f6e1c6",
    "#bc5844",
    "#40555d",
    "#c5c2af",
    "#9aa9aa",
    "#6d7f89",
    "#46525a",
    "#c39168",
    "#9babb5",
  ];
  for (let i = 0; i < 64; i++) {
    ctx.fillStyle = shades[(i * 3 + Math.floor(i / 8)) % 16];
    ctx.fillRect((i % 8) * 32, Math.floor(i / 8) * 32, 32, 32);
  }
  return c.toDataURL();
}
