import bpy,os,json,struct,numpy as np
d=os.environ['BP_RAW']+'/'
os.makedirs(d,exist_ok=True)
seen={};entries=[];palette={};sizes=[]
for o in bpy.context.scene.objects:
 if o.type not in ('MESH','FONT') or (o.get('dynamic') and not o.get('BP_train')):continue
 key=o.data.name if o.type=='MESH' and not o.modifiers else '@'+o.name
 if key not in seen:
  m=o.to_mesh(bpy.context.scene,True,'RENDER')
  m.calc_tessface()
  if not len(m.tessfaces):continue
  for mat in m.materials:palette[mat.name]=list(mat.diffuse_color)
  i=len(seen);seen[key]=i
  v=np.empty(len(m.vertices)*3,dtype='f');m.vertices.foreach_get('co',v)
  t=np.array([(f.vertices[0],f.vertices[j],f.vertices[j+1],f.material_index) for f in m.tessfaces for j in range(1,len(f.vertices)-1)],dtype='i')
  with open(d+str(i),'wb') as fp:
   fp.write(struct.pack('<I',len(m.vertices)));v.tofile(fp);t.tofile(fp)
  sizes.append([mat.name for mat in m.materials]);bpy.data.meshes.remove(m)
 entries.append([seen[key],'Cabin' if o.get('BP_train') else o.name,[list(row) for row in o.matrix_world]])
json.dump([palette,entries,sizes],open(d+'data.json','w'))
