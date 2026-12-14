# -*- coding: utf-8 -*-
"""Arty • Cycles 2.79b / separate atlas per static mesh. No add-on required."""
import bpy, bmesh, math, os, struct, json, re, time
from mathutils import Vector
from math import pi, radians
D=bpy.data
BASE=os.path.dirname(bpy.path.abspath(globals().get('__file__','') or '//script.py'))
if getattr(bpy.context.space_data,'text',None) and bpy.context.space_data.text.filepath:
    BASE=os.path.dirname(bpy.path.abspath(bpy.context.space_data.text.filepath))
# Edit options here, or set BP_* in a shell. SELECTED, ALL, or HERO.
SCOPE=os.getenv('BP_SCOPE','SELECTED')
ACTION=os.getenv('BP_ACTION','BAKE') # LIGHT, UV, BAKE
NIGHT=os.getenv('BP_NIGHT','0')=='1'
SIZE=int(os.getenv('BP_SIZE','2048'))
SAMPLES=int(os.getenv('BP_SAMPLES','32'))
MODE=os.getenv('BP_MODE','COMBINED') # or DIFFUSE
OUTPUT=os.getenv('BP_OUT',os.path.join(BASE,'Baked'))
START=int(os.getenv('BP_START','0'))
LIMIT=int(os.getenv('BP_LIMIT','0')) # 0 through end
RADIUS=float(os.getenv('BP_RADIUS','65'))
MARGIN=8 if SIZE>=2048 else 2
def make_light(scene,name,kind,p,power,col):
    l=D.lamps.new(name,kind);l.use_nodes=True
    n=l.node_tree.nodes.get('Emission')
    n.inputs[0].default_value=tuple(col)+(1,)
    n.inputs[1].default_value=power
    l.shadow_soft_size=.04 if kind=='SUN' else .46
    o=D.objects.new(name,l);o.location=p;scene.objects.link(o)
    o['BP_light']=True
    return o
def light_rig(scene,night):
    scene.render.engine='CYCLES'
    for o in list(scene.objects):
        if o.get('BP_light'):scene.objects.unlink(o)
    w=D.worlds.new('Bang Phli sky');scene.world=w;w.use_nodes=True
    bg=w.node_tree.nodes.get('Background')
    sun=make_light(scene,'BP Sun','SUN',(0,0,200),.055 if night else 3.3,
                   (.32,.48,.94) if night else (1,.815,.62))
    sun.rotation_euler=(radians(48),radians(22),radians(-18))
    if night:
        bg.inputs[0].default_value=(.032,.058,.148,1);bg.inputs[1].default_value=.49
    else:
        sky=w.node_tree.nodes.new('ShaderNodeTexSky');sky.sky_type='HOSEK_WILKIE'
        sky.sun_direction=sun.rotation_euler.to_matrix()*Vector((0,0,1))
        sky.turbidity=3.1;sky.ground_albedo=.24
        w.node_tree.links.new(sky.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=.8
    for a in list(scene.objects):
        typ=a.get('BP_fixture')
        if not typ or not night:continue
        o=make_light(scene,'BP '+typ,typ,a.matrix_world.to_translation(),450 if typ=='POINT' else 650,(1,.49,.21))
        if typ=='SPOT':
            o.rotation_euler=a.rotation_euler;o.data.spot_size=radians(112);o.data.spot_blend=.68
    scene.update()
def select(scene,o):
    for other in scene.objects:
        if other.select:other.select=False
    o.hide=False;o.hide_select=False;o.select=True;scene.objects.active=o

# UV verification on actual triangulated output. SAT ignores shared edges.
def disjoint(m):
    uv=m.uv_layers.active.data
    grid={};n=max(2,int(math.sqrt(len(m.polygons))))
    def intersects(a,b):
        for t in (a,b):
            for j,(x,y) in enumerate(t):
                u,v=t[j-1];dx=y-v;dy=u-x
                pa=[dx*p+dy*q for p,q in a];pb=[dx*p+dy*q for p,q in b]
                if min(max(pa),max(pb))-max(min(pa),min(pb))<=1e-12:return False
        return True
    for face in m.polygons:
        tri=tuple(tuple(uv[j].uv) for j in face.loop_indices)
        if len(tri)!=3:return False
        (x,y),(a,b),(c,d)=tri
        if abs((a-x)*(d-y)-(b-y)*(c-x))<1e-12:return False
        X,Y=zip(*tri)
        if min(X+Y)<-1e-6 or max(X+Y)>1.000001:return False
        visited=set()
        for i in range(int(min(X)*n),int(max(X)*n)+1):
            for j in range(int(min(Y)*n),int(max(Y)*n)+1):
                cell=grid.setdefault((i,j),[])
                for prev in cell:
                    if prev not in visited and intersects(tri,prev):return False
                    visited.add(prev)
                cell.append(tri)
    return True
def unwrap(scene,o):
    select(scene,o);m=o.data
    bm=bmesh.new();bm.from_mesh(m)
    bmesh.ops.triangulate(bm,faces=list(bm.faces))
    bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.calc_area()<1e-10],context=5)
    bm.to_mesh(m);bm.free();m.update()
    if not m.polygons:raise ValueError('Empty mesh: '+o.name)
    layer=m.uv_textures.new(name='BP_Atlas')
    if not layer:raise ValueError('No free UV slot: '+o.name)
    m.uv_textures.active=layer
    bpy.ops.object.mode_set(mode='EDIT')
    try:
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=65,island_margin=0.008,use_aspect=False,stretch_to_bounds=False)
    finally:bpy.ops.object.mode_set(mode='OBJECT')
    if not disjoint(m):
        # Conservative fallback for stacked faces, mirrored parts or chart folds.
        n=int(math.ceil(math.sqrt(len(m.polygons))))
        uv=m.uv_layers.active.data
        for i,f in enumerate(m.polygons):
            for j,(u,v) in zip(f.loop_indices,((.09,.09),(.91,.09),(.09,.91))):
                uv[j].uv=((i%n+u)/n,(i//n+v)/n)
        if not disjoint(m):raise ValueError('UV overlap: '+o.name)
        print('Fallback triangle atlas:',o.name,n)
        return min(MARGIN,max(1,int(.08*SIZE/n)))
    return MARGIN
def target(m,img):
    if not m.use_nodes:m.use_nodes=True
    nodes=m.node_tree.nodes
    for t in nodes:t.select=False
    t=nodes.new('ShaderNodeTexImage');t.image=img;t.select=True;nodes.active=t
def bind(o,img):
    m=D.materials.new('Baked '+o.name);m.use_nodes=True
    n=m.node_tree.nodes;link=m.node_tree.links.new;n.clear()
    tex=n.new('ShaderNodeTexImage');tex.image=img
    uv=n.new('ShaderNodeUVMap');uv.uv_map=o.data.uv_layers.active.name
    emit=n.new('ShaderNodeEmission');out=n.new('ShaderNodeOutputMaterial')
    link(uv.outputs[0],tex.inputs[0]);link(tex.outputs[0],emit.inputs[0]);link(emit.outputs[0],out.inputs[0])
    for f in o.data.polygons:f.material_index=0
    o.data.materials.clear();o.data.materials.append(m)

# Embedded lossless PNG, flat normals, UV per loop. Blender Z-up -> glTF Y-up.
def glb(o,path,png):
    m=o.data;uv=m.uv_layers.active.data
    buf=bytearray();views=[];access=[];lo=[float('inf')]*3;hi=[-float('inf')]*3
    def write(data):
        view=len(views);views.append(dict(buffer=0,byteOffset=len(buf),byteLength=len(data)))
        buf.extend(data);buf.extend(b'\0'*(-len(buf)%4));return view
    streams=[bytearray(),bytearray(),bytearray()]
    m.calc_normals_split();uv=m.uv_layers.active.data
    for f in m.polygons:
        for i in f.loop_indices:
            loop=m.loops[i];x,y,z=m.vertices[loop.vertex_index].co
            nx,ny,nz=loop.normal;u,v=uv[i].uv
            for j,t in enumerate((x,z,-y)):lo[j]=min(lo[j],t);hi[j]=max(hi[j],t)
            for st,values in zip(streams,((x,z,-y),(nx,nz,-ny),(u,1-v))):
                st.extend(struct.pack('<%df'%len(values),*values))
    for st,t in zip(streams,['VEC3','VEC3','VEC2']):
        access.append(dict(bufferView=write(st),componentType=5126,count=len(m.loops),type=t))
    access[0].update(min=lo,max=hi)
    with open(png,'rb') as f:pic=write(f.read())
    x,y,z=o.location
    doc=dict(asset={'version':'2.0','generator':'Arty 279'},scene=0,scenes=[{'nodes':[0]}],
        nodes=[dict(name=o.name,mesh=0,translation=[x,z,-y])],
        meshes=[dict(primitives=[dict(attributes=dict(POSITION=0,NORMAL=1,TEXCOORD_0=2),material=0)])],
        materials=[dict(doubleSided=True,extensions={'KHR_materials_unlit':{}},
          pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),metallicFactor=0,roughnessFactor=1))],
        extensionsUsed=['KHR_materials_unlit'],textures=[dict(source=0)],images=[dict(bufferView=pic,mimeType='image/png')],
        accessors=access,bufferViews=views,buffers=[dict(byteLength=len(buf))])
    for view in views[:3]:view['target']=34962
    head=json.dumps(doc,separators=(',',':')).encode();head+=b' '*(-len(head)%4)
    with open(path,'wb') as out:
        out.write(struct.pack('<4sIII4s',b'glTF',2,28+len(head)+len(buf),len(head),b'JSON'))
        out.write(head);out.write(struct.pack('<I4s',len(buf),b'BIN\0'));out.write(buf)

def batch(scene):
    if ACTION=='LIGHT':light_rig(scene,NIGHT);return
    assert MODE in ('COMBINED','DIFFUSE') and SIZE in (256,512,1024,2048,4096)
    candidates=sorted([o for o in scene.objects if o.type in ('MESH','FONT') and not o.get('BP_copy') and
        ((SCOPE=='TRAIN' and o.get('BP_train')) or SCOPE=='ALL' or (SCOPE=='HERO' and o.get('BP_hero')) or (SCOPE=='SELECTED' and o.select))],key=lambda o:o.name)
    if not candidates:raise ValueError('Select a mesh or set BP_SCOPE=ALL')
    folder=os.path.join(OUTPUT,('night' if NIGHT else 'day')+'_'+MODE+'_'+str(SIZE))
    os.makedirs(folder,exist_ok=True)
    scene.update()
    bounds=[]
    for a in scene.objects:
        if a.type not in ('MESH','FONT','LAMP','EMPTY') or a.hide_render:continue
        pts=[a.matrix_world*Vector(p) for p in a.bound_box]
        bounds.append((a,min(p.x for p in pts),max(p.x for p in pts),min(p.y for p in pts),max(p.y for p in pts)))
    scene.update()
    for idx,src in enumerate(candidates[START:START+LIMIT if LIMIT else None],START):
        tag='%05d_'%idx+re.sub('[^A-Za-z0-9_-]','_',src.name)
        path=os.path.join(folder,tag)
        if os.path.isfile(path+'.glb') and ACTION=='BAKE':continue
        print('Atlas',idx,len(candidates),tag,flush=True)
        tmp=D.scenes.new('BP Bake')
        tmp.render.engine='CYCLES';tmp.cycles.samples=SAMPLES;tmp.cycles.max_bounces=3;tmp.cycles.diffuse_bounces=2
        tmp.cycles.sample_clamp_indirect=4
        tmp.render.image_settings.file_format='PNG'
        tmp.render.image_settings.color_mode='RGB'
        tmp.render.image_settings.color_depth='8'
        bpy.context.screen.scene=tmp
        try:
            mesh=src.to_mesh(scene,True,'RENDER')
            mesh.transform(src.matrix_world);mesh.update()
            center=sum((Vector(v) for v in [src.matrix_world*Vector(p) for p in src.bound_box]),Vector())/8
            if SCOPE=='TRAIN':
                mesh.transform(src.matrix_world.inverted());center=Vector()
            for v in mesh.vertices:v.co-=center
            o=D.objects.new('AtlasTarget_%05d'%idx,mesh);tmp.objects.link(o);o.location=center
            o['BP_copy']=True
            slots=list(src.material_slots)
            original_uv=next((layer.name for layer in mesh.uv_textures if layer.active_render),None)
            for i,m in enumerate(list(mesh.materials)):
                source=slots[i].material if i<len(slots) else m
                mesh.materials[i]=source.copy() if source else D.materials.new('Empty')
            # Keep source image nodes on their original UV map during the bake.
            if original_uv:
                for material in mesh.materials:
                    if not material.use_nodes:continue
                    nt=material.node_tree
                    for node in list(nt.nodes):
                        if node.type=='TEX_IMAGE' and not node.inputs[0].is_linked:
                            ref=nt.nodes.new('ShaderNodeUVMap');ref.uv_map=original_uv
                            nt.links.new(ref.outputs[0],node.inputs[0])
            if not mesh.materials:mesh.materials.append(D.materials.new('Default'))
            tmp.update()
            margin=unwrap(tmp,o)
            if ACTION=='UV':
                o.name='UV '+src.name
                scene.objects.link(o);o.hide_render=True;o.hide=True
                continue
            for a,x1,x2,y1,y2 in bounds:
                if SCOPE=='TRAIN' or a==src or a.type=='LAMP' or a.get('dynamic'):continue
                if (x1-RADIUS-o.dimensions.x*.5<=center.x<=x2+RADIUS+o.dimensions.x*.5 and
                    y1-RADIUS-o.dimensions.y*.5<=center.y<=y2+RADIUS+o.dimensions.y*.5):
                    tmp.objects.link(a)
            tmp.update();light_rig(tmp,NIGHT)
            img=D.images.new(tag,SIZE,SIZE,alpha=False,float_buffer=False)
            img.colorspace_settings.name='sRGB'
            for m in mesh.materials:target(m,img)
            select(tmp,o);tmp.update()
            opts=dict(type=MODE,margin=margin,use_clear=True,use_selected_to_active=False)
            mesh.uv_textures.active.active_render=True
            if MODE=='DIFFUSE':opts['pass_filter']={'DIRECT','INDIRECT','COLOR'}
            else:opts['pass_filter']={'DIRECT','INDIRECT','COLOR','DIFFUSE','GLOSSY','EMIT','TRANSMISSION'}
            result=bpy.ops.object.bake(**opts)
            if 'FINISHED' not in result:raise RuntimeError(str(result))
            img.filepath_raw=path+'.png';img.file_format='PNG';img.save()
            copies=list(mesh.materials);bind(o,img);tmp.update()
            glb(o,path+'.glb.tmp',path+'.png')
            os.replace(path+'.glb.tmp',path+'.glb')
            if SCOPE!='ALL':
                o.name='Baked '+src.name
                scene.objects.link(o);o.hide_render=True;o.hide=True
            else:
                D.objects.remove(o,do_unlink=True)
                baked=mesh.materials[0]
                D.meshes.remove(mesh);D.materials.remove(baked);D.images.remove(img)
            for m in copies:
                if m.users==0:D.materials.remove(m)
            print('EXPORTED',tag,len(candidates),flush=True)
        finally:
            bpy.context.screen.scene=scene
            for l in list(tmp.objects):
                if l.type=='LAMP' and l.get('BP_light'):
                    lamp=l.data;D.objects.remove(l,do_unlink=True);D.lamps.remove(lamp)
            world=tmp.world;D.scenes.remove(tmp)
            if world and not world.users:D.worlds.remove(world)
if __name__=='__main__':batch(bpy.context.scene)
