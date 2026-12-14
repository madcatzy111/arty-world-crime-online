# -*- coding: utf-8 -*-
# Arty / Bang Phli 2027 | Blender 2.79b, Python 3.5
# Open in Text Editor, Alt-P. New scene, no deletion. Set NIGHT before running.
NIGHT=False
SEED=2027
import bpy, random, math, os, wave, struct, tempfile
if bpy.app.version[:2] != (2,79):
 raise RuntimeError("Open in Blender 2.79b")
from math import sin,cos,pi,sqrt
from mathutils import Vector
NIGHT=os.getenv('BP_NIGHT','0')=='1'
r=random.Random(SEED)
D=bpy.data
s=D.scenes.new('BP16 | 2027')
bpy.context.screen.scene=s
s.unit_settings.system='METRIC'
s.render.engine='CYCLES'
s.cycles.samples=24
s.cycles.max_bounces=3
s.cycles.diffuse_bounces=1
s.cycles.sample_clamp_indirect=3
s.render.resolution_x=1920
s.render.resolution_y=1080
s.render.resolution_percentage=100
s.render.fps=24
s.frame_end=1440
s.world=D.worlds.new('Andaman haze')
s.world.use_nodes=True
bg=s.world.node_tree.nodes.get('Background')
bg.inputs[0].default_value=(.035,.065,.16,1) if NIGHT else (.56,.73,1,1)
bg.inputs[1].default_value=.35 if NIGHT else .74
base=os.path.dirname(bpy.path.abspath(globals().get('__file__','') or '//x'))
if getattr(bpy.context.space_data,'text',None) and bpy.context.space_data.text.filepath:
 base=os.path.dirname(bpy.path.abspath(bpy.context.space_data.text.filepath))
def obj(name,data,p=(0,0,0)):
 o=D.objects.new(name,data);s.objects.link(o);o.location=p
 return o
M={}
def mat(name,h,gloss=0,lit=0,tex=None,scale=.2):
 m=D.materials.new(name);M[name]=m
 c=tuple((int(h[i:i+2],16)/255.)**2.2 for i in (0,2,4))
 m.diffuse_color=c;m.use_nodes=True
 n=m.node_tree.nodes;link=m.node_tree.links.new
 n.clear()
 a=n.new('ShaderNodeEmission' if lit else 'ShaderNodeBsdfDiffuse')
 a.inputs[0].default_value=c+(1,)
 if lit:a.inputs[1].default_value=lit if NIGHT else lit*.24
 if tex:
  path=os.path.join(base,'BP_Textures',tex+'.jpg')
  if os.path.exists(path):
   t=n.new('ShaderNodeTexImage');t.image=D.images.load(path,check_existing=True)
   t.projection='BOX';q=n.new('ShaderNodeMapping')
   q.scale=(scale,scale,scale)
   link(n.new('ShaderNodeTexCoord').outputs['Object'],q.inputs[0]);link(q.outputs[0],t.inputs[0])
   mix=n.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=.84
   mix.inputs[1].default_value=c+(1,);link(t.outputs[0],mix.inputs[2]);link(mix.outputs[0],a.inputs[0])
   bump=n.new('ShaderNodeBump');bump.inputs['Distance'].default_value=.035
   link(t.outputs[0],bump.inputs['Height']);link(bump.outputs[0],a.inputs['Normal'])
 if gloss:
  g=n.new('ShaderNodeBsdfGlossy');g.inputs[1].default_value=.12 if gloss>.1 else .36
  b=n.new('ShaderNodeMixShader');b.inputs[0].default_value=gloss
  link(a.outputs[0],b.inputs[1]);link(g.outputs[0],b.inputs[2]);a=b
 link(a.outputs[0],n.new('ShaderNodeOutputMaterial').inputs[0])
for k,h in zip('ink iron ivory gold red mint blue pink clay leaf fern lime wood skin orange sand'.split(),
 '161b24 505762 f5eddb e5ae48 b73524 32a599 235586 ec7590 914833 25513e 51803b 91a83f 664334 bf805f f5842e e7c697'.split()):mat(k,h)
mat('road','a5a4a3',.045,0,'road',.14);mat('walk','c5bfb5',0,0,'cement')
mat('lawn','90a66d',0,0,'grass',.09);mat('wall','efe5d4',0,0,'wall')
mat('glass','183445',.28);mat('river','115b5a',.34);mat('lamp','ffd69a',0,4)
mat('neon','ff425e',0,5);mat('ice','67faff',0,3)
# Export geometry once per linked block. Ground-level walls double as game colliders.
catalog={}; solids=[]; rooms=[]
V=[];F=[];A=[]
def mesh(name):
 m=D.meshes.new(name);m.from_pydata(V,[],F)
 keys=list(dict.fromkeys(A))
 for k in keys:m.materials.append(M[k])
 mi={k:i for i,k in enumerate(keys)}
 m.polygons.foreach_set('material_index',[mi[k] for k in A]);m.update()

 solids.clear();rooms.clear()
 V.clear();F.clear();A.clear()
 return m
def poly(v,f,k):
 j=len(V);V.extend(v);F.extend([tuple(j+i for i in p) for p in f]);A.extend([k]*len(f))
Q=[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
def box(x,y,z,w,d,h,k,a=0):
 if not a and min(w,d)>.1 and max(w,d)>.87 and z-h/2<1.95 and z+h/2>.44 and k not in ('lamp','ice','neon'):
  solids.append([round(t,3) for t in (x-w/2,y-d/2,x+w/2,y+d/2)])
 c=cos(a);u=sin(a)
 poly([(x+i*w*c-j*d*u,y+i*w*u+j*d*c,z+t*h) for t in (-.5,.5) for i,j in ((-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5))],Q,k)
def cone(x,y,z,b,t,h,k,n=12):
 poly([(x+v*cos(i*2*pi/n),y+v*sin(i*2*pi/n),z+j*h) for j,v in enumerate((b,t)) for i in range(n)],
 [tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],k)
def line(a,b,w,k):
 v=Vector(b)-Vector(a);u=v.orthogonal().normalized()*w*.5;t=v.normalized().cross(u)
 poly([tuple(Vector(p)+i*u+j*t) for p in (a,b) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))],Q,k)
def palm(x,y,z=0):
 h=r.uniform(6,10);cone(x,y,z,.22,.12,h,'wood',7)
 for i in range(19):
  a=i*2.4;l=2.8+i%3*.5
  def pt(t,d):return (x+cos(a)*l*t-sin(a)*d,y+sin(a)*l*t+cos(a)*d,z+h+5*t*(1-t)-i*.21*t)
  poly([pt(0,0),pt(.47,-.49),pt(.55,0),pt(.47,.49),pt(1,0)],[(0,1,2),(2,3,0),(1,4,2),(2,4,3)],['leaf','fern','lime'][i%3])
def tree(x,y):
 cone(x,y,0,.35,.18,4,'wood',6)
 for i in range(4):
  X=x+cos(i*2)*1.6;Y=y+sin(i*2)*1.6
  for j in range(5):
   a=X+1.7*sin(j*3.8);b=Y+1.7*cos(j*3.8)
   cone(a,b,3+i*.6,1.35,.3,2.6,'leaf' if j%2 else 'fern',6)
  cone(X,Y,2+i*.6,.6,2.8,2,'leaf',7);cone(X,Y,4+i*.6,2.8,.55,2.2,'fern' if i%2 else 'lime',7)
def person(x,y,z=.16):
 k=r.choice(['red','blue','ivory','mint','pink','gold','ink'])
 for i in [-1,1]:
  line((x+i*.09,y,z+.85),(x+i*.14,y+i*.17,z+.08),.15,'ink')
  line((x+i*.22,y,z+1.37),(x+i*.25,y-i*.14,z+.84),.095,'skin')
 cone(x,y,z+.76,.18,.24,.64,k,8);cone(x,y,z+1.4,.12,.14,.26,'skin',8);cone(x,y,z+1.62,.15,.1,.09,'ink',8)
def car(x,y,k):
 box(x,y,.65,1.86,4.45,.76,k);box(x,y,1.2,1.69,2.56,.6,'glass')
 box(x,y,1.52,1.72,2.59,.09,k)
 for i in [-1,1]:
  box(x+i*.84,y,1.2,.06,.12,.65,k)
  box(x+i*.62,y-2.24,.77,.48,.04,.17,'lamp')
  box(x+i*.62,y+2.24,.77,.48,.04,.17,'neon')
  for j in [-1,1]:
   p=y+1.38*j
   line((x+.77*i,p,.32),(x+.99*i,p,.32),.49,'ink')
   line((x+.99*i,p,.32),(x+1*i,p,.32),.26,'iron')
def room(x,y,w,d,h,k,kind):
 # south entrance, 3.4 m opening
 front=y-d/2
 rooms.append([x,front,w,d,kind])
 box(x,y,.152,w,d,.045,'sand' if kind=='Home' else 'ivory')
 box(x,y,3.96,w,d,.18,'wall')
 if h>4:box(x,y,(h+4)/2,w,d,h-4,k)
 box(x,y+d/2-.12,2,w,.24,4,k)
 for side in [-1,1]:
  box(x+side*(w/2-.12),y,2,.24,d,4,k)
  box(x+side*(w+3.4)/4,front,2,(w-3.4)/2,.19,4,'glass' if kind!='Home' else k)
  box(x+side*1.74,front,1.7,.14,.32,3.4,'iron')
  box(x+side*1.8,y,3.83,.27,min(d*.75,11),.06,'lamp')
 box(x,front,3.56,3.4,.25,.89,k)
 if kind=='Home':
  for a in (-1,1):
   box(x+a*5,y+1,1.95,7,.2,3.8,'wall')
   box(x+a*5,y+4,.52,3.4,4,.7,'wood')
   box(x+a*5,y+4,.97,3.4,4,.22,'ivory')
   box(x+a*5,y+5.4,1.17,2.6,.82,.22,'sand')
  box(x-4,y-4,.52,4,1.5,.72,'mint');box(x-4,y-3.32,1.1,4,.3,1.1,'mint')
  box(x+5,y-4,.68,3,2,1,'wood')
 elif kind in ('7-ELEVEN','Shop'):
  for side in [-1,1]:
   for row in range(3):
    X=x+side*2.96;Y=front+5+4*row
    box(X,Y,1.05,2.7,.72,1.75,'iron')
    for j in range(4):
     box(X,Y, .46+.42*j,2.75,.94,.07,'ivory')
     for u in range(7):
      box(X-1.14+u*.38,Y-.36,.64+j*.42,.26,.25,.29,['gold','red','mint','blue'][(u+j+row)%4])
  box(x+3.25,front+2,.68,2.4,1.15,1.05,'mint')
  box(x+3.1,front+2,1.47,.72,.25,.56,'ink')
  for a in range(-3,4):
   box(x+a,front+d-1,1.45,.96,1,2.55,'glass')
   box(x+a+.43,front+d-1.52,1.45,.05,.05,2.4,'lamp')
 else:
  for side in [-1,1]:
   for a in range(4,int(w/2)-1,7):
    for b in range(5,int(d)-2,8):
     X=x+side*a;Y=front+b
     box(X,Y,.75,3.6,1.25,1.2,'wood')
     box(X,Y,1.4,3.8,1.35,.11,'walk')
     box(X,Y+.84,.64,1,.65,.82,'mint')
     if kind=='Depot':box(X,Y,2.25,3,1,1.6,'sand')
def tower(x,y,w,d,h,k):
 room(x,y,w,d,h,k,"Lobby")
 for j in range(2,int(h/3.6),1 if h<38 else 2):
  z=j*3.6
  box(x,y,z,w+.2,d+.2,2.1 if h<38 else 5.7,'glass')
  box(x,y,z-1.12,w+1,d+1,.22,'ivory' if k!='iron' else 'iron')
  if j%3==1:box(x+w*.18,y-d/2-.12,z,w*.23,.08,1.65,'lamp')
 for a in [-1,1]:
  for i in range(7):
   if i==3:continue
   box(x+w*(i/6-.5),y+a*d/2,h/2,.38,.6,h,k)
   box(x+a*w/2,y+d*(i/6-.5),h/2,.6,.38,h,k)
 box(x,y,h+.16,w+.6,d+.6,.35,'iron')
 box(x,y,h+1.5,w*.45,d*.42,3,'walk')
 if h>75 and int(x+y)%3:
  w2=w*.68
  for j in range(3):
   box(x,y,h+5+9*j,w2-5*j,d*.65-j*4,9,'glass')
   for l in range(3):box(x,y,h+2+9*j+3*l,w2-5*j+.5,d*.65-j*4+.5,.35,'sand')
  cone(x,y,h+27,3,.12,18,'gold',8)
 elif h>50:
  box(x,y,h+3,w*.46,d*.43,.42,'ice')
  cone(x,y,h+3,.5,.1,13,'iron');cone(x,y,h+16,.32,.32,.5,'neon')
def villa(x,y,lux):
 room(x,y,18,16,7,'wall','Home')
 for i in (-1,1):
  for j in (5,):box(x+4*i,y-8.1,j,6,.24,2.4,'glass')
 if lux:
  box(x,y,7.1,21,19,.5,'ivory');box(x,y-10,3.5,19,5,.33,'ivory')
  box(x+6,y-15,.11,10,4,.12,'river');palm(x-7,y-14)
 else:
  cone(x,y,7,14,.1,4,'clay',4)
def shop(x,y,i):
 k=['red','mint','orange','blue','pink','wood','iron','red'][i%8]
 h=10+3*(i%3)
 room(x,y+9,9.9,18,h,'wall','7-ELEVEN' if i%8==0 else 'Shop')
 for f in range(5,h,3):
  box(x,y-.05,f+1,8.6,.15,2,'glass')
  box(x,y-.6,f-.15,10,1.6,.24,'walk')
  for a in (-4.7,0,4.7):box(x+a,y-.68,f+.34,.09,1.28,1,'iron')
  for j in range(3):box(x,y-1.32,f+j*.38,10,.06,.065,'iron')
  box(x+3,y-.55,f+.48,1.17,.68,.83,'ivory');box(x+3,y-.91,f+.48,.73,.05,.64,'iron')
 box(x,y,h+.25,10,18,.5,'walk');cone(x+2,y+6,h+.5,.94,.94,2,'iron')

 for dx in (-4.8,4.8):box(x+dx,y-.32,1.85,.17,.33,3.7,'iron')
 for j in range(3):
  box(x-3,y-.3,.63+j*.73,2.7,.36,.075,'lamp')
  for u in range(6):box(x-4.1+u*.43,y-.38,.84+j*.73,.28,.18,.32,r.choice(['red','gold','mint','ivory']))
 box(x,y-.5,4.13,9.85,.36,1.27,k)
 if i%8==0:
  for j,c in enumerate(['mint','orange','red']):box(x,y-.71,3.81+j*.32,9.8,.1,.31,c)
 for j in range(20):box(x-4.75+j*.5,y-1.51,3.47,.5,2.55,.15,k if j%5 else 'ivory')
 box(x,y-2.72,3.33,10,.13,.29,k)
 box(x,y-2.8,3.25,9.85,.06,.065,'lamp')
def cart(x,y):
 box(x,y,.95,2.3,1,.85,'mint')
 for a in (-1,1):
  box(x+a,y,1.82,.05,.05,1.82,'iron')
  box(x+a*.82,y,.46,.55,1,.55,'ink')
 cone(x,y,2.63,1.83,.18,.56,r.choice(['red','gold','blue','orange']),10)
 for i in range(9):cone(x-.9+i*.23,y,1.4,.1,.1,.27,r.choice(['lime','orange','red']),6)
# Local blocks centre on 200 m cells, road centre lines on multiples of 200.
def block(kind,variant):
 box(0,0,.039,184,184,.16,'walk')
 box(0,0,.125,168,134,.02,'lawn')
 for side in [-1,1]:
  for x in range(-88,90,8):
   box(x,side*91.8,.11,4,.45,.21,'red' if variant else 'ink')
   box(x+4,side*91.8,.11,4,.45,.21,'ivory')
  for x in range(-70,90,40):
   palm(x,side*89,.12) if kind in ('coast','villa','core') else tree(x,side*89)
   cone(x+9,side*91,0,.14,.075,8,'iron',6)
   box(x+9,side*92,8,.3,2.4,.16,'iron');box(x+9,side*93,7.9,.36,.8,.13,'lamp')
 for x in [-88,88]:
  for y in range(-72,91,36):tree(x,y)
 for i in range(10):person(r.randint(-82,82),r.choice([-87,87]))
 if kind=='garden':
  for i in range(55):tree(r.randint(-80,80),r.randint(-60,60))
  box(0,0,.17,160,6,.12,'sand')
 elif kind=='works':
  for y in (-49,46):
   room(0,y,151,63,12,'walk','Depot')
   for j in range(6):
    box(j*25-62,y,12.2,24.8,65,.45,'blue' if variant else 'iron')
    box(j*25-62,y-31.6,6,14,.2,4,'iron')
   cone(74,y,0,2,1,25,'clay')
 elif kind in ('villa','home'):
  for y in (-54,-7,40):
   box(0,y-21,.15,184,7,.045,'road')
   for x in range(-70,80,28):villa(x,y,kind=='villa')
 elif kind!='special':
  for y in [-44,14,66]:
   for x in [-59,0,59]:
    h=r.randint(24,146) if kind=='core' else r.randint(13,37) if kind=='coast' else r.randint(9,21)
    tower(x,y,39,32,h,r.choice(['ivory','mint','pink','sand'] if kind=='coast' else ['wall','iron','sand','walk']))
  for i in range(16):shop(i*10-75,-82,i)
  for x in range(-70,80,20):cart(x,-86)
  for x in range(-80,81,40):
   box(x,-90,5,.35,.35,10,'walk');box(x,-90,9,2,.25,.18,'iron')
   if x<80:
    for j in range(5):
     for a in range(4):
      def wire(t):return (x+t*10,-90+j*.21,9.6-j*.36-.21*t*(4-t))
      line(wire(a),wire(a+1),.052,'ink')
  for i in range(42):person(r.uniform(-82,82),r.uniform(-89,-84))
 return mesh(kind+str(variant))
font=None
for f in [os.path.join(base,'Thai.ttf'),'/usr/share/fonts/truetype/noto/NotoSansThai-Bold.ttf','C:/Windows/Fonts/tahomabd.ttf']:
 if os.path.isfile(f):font=D.fonts.load(f);break
def sign(text,x,y,z,w,size=1):
 c=D.curves.new(text,'FONT');c.body=text;c.align_x='CENTER';c.size=size;c.extrude=.012
 if font and any(ord(ch)>127 for ch in text):c.font=font
 c.materials.append(M['lamp']);o=obj(text,c,(x,y,z));o.rotation_euler.x=pi/2;return o

import json, runpy
kit=runpy.run_path(os.path.join(base,'Bake279.py'),run_name='bpkit')
def part(name,p=(0,0,0),bevel=0):
 if not V:return None
 o=obj(name,mesh(name),p)
 if bevel:
  mod=o.modifiers.new('Rounded corners','BEVEL');mod.width=bevel;mod.segments=3;mod.limit_method='ANGLE'
  mod.use_clamp_overlap=True
 return o
def fixture(x,y,z,t='POINT',pitch=0):
 o=obj('Socket '+t,None,(x,y,z));o['BP_fixture']=t;o.empty_draw_size=.2;o.rotation_euler.x=pitch
def marker(text,x,y,z,kind):
 o=obj(text,None,(x,y,z));o['activity']=kind;o.show_name=True;o.empty_draw_size=1.6
 jobs.append(dict(name=text,blender=[x,y,z],gltf=[x,z,-y],kind=kind))
jobs=[]
def camera(name,p,q,lens=38):
 c=D.cameras.new(name);c.lens=lens;c.clip_end=35000;c.clip_start=.17
 o=obj(name,c,p);o.rotation_euler=(Vector(q)-Vector(p)).to_track_quat('-Z','Y').to_euler()
 return o
# South-facing open store in the east-side extension.
X,Y=4430,4220
def storefront():
 box(0,5.7,.09,14,13,.18,'walk')
 for side in (-1,1):
  box(6.38*side,5.8,2.52,.28,11.8,4.75,'wall')
  box(3.94*side,0,.54,4.9,.24,.82,'walk')
  box(3.94*side,0,3.44,4.9,.24,.46,'iron')
  for u in (1.55,3.95,6.28):
   box(u*side,0,2,.14,.26,3.6,'iron')
 box(0,11.5,2.48,13,.35,4.68,'wall')
 box(0,5.4,4.65,13.6,12.8,.4,'walk')
 box(0,5.4,4.97,12.7,12,.25,'iron')
 box(0,-.26,4.06,13.25,.65,1.42,'ivory')
 for i,k in enumerate(('mint','red','orange')):
  box(0,-.606,3.66+i*.39,13.15,.05,.27,k)
 box(0,-.69,4.06,4,.16,1.45,'mint')
 box(0,-.9,3.27,13.5,2.2,.15,'iron')
 for i in range(-6,7):
  box(i,-.9,3.38,.09,2.24,.09,'ivory')
 for u in (-5,-2.5,0,2.5,5):
  box(u,-1.83,3.16,1.85,.11,.09,'lamp')
  box(u,5.5,4.39,.24,9.7,.1,'lamp')
 o=part('Hero • Bang Phli 24',(X,Y,0),.028);o['BP_hero']=True
 text=sign('7-ELEVEN',X,Y-.81,3.83,4,.64);s.update()
 if text.type=='FONT':
  letters=text.to_mesh(s,True,'RENDER')
  title=obj('Shop lettering',letters,text.location);title.rotation_euler=text.rotation_euler
  title['BP_hero']=True;D.objects.remove(text,do_unlink=True)
 for x in (-4,0,4):
  fixture(X+x,Y-1.7,3.06,'SPOT',-.35)
  fixture(X+x,Y+5,4.13)
 for side in (-1,1):
  for a in (2.25,4.78):
   x=side*a
   box(x,6.5,1.12,.76,5.8,1.86,'ivory')
   for j in range(5):
    box(x,6.5,.4+j*.39,1.08,5.9,.06,'wood')
    for i in range(22):
     cone(x-side*.37,3.8+i*.25,.44+j*.39,.1,.09,.31,r.choice(['mint','pink','red','gold','blue']),16)
  for i in range(5):
   x=side*(.64+i*1.2)
   box(x,10.7,1.56,1.17,1,2.8,'glass');box(x+.52,10.16,1.56,.05,.07,2.65,'ice')
  part('Cold aisle',(X,Y,0))['BP_hero']=True
 box(3.9,1.7,.78,3.6,1.1,1.22,'mint');box(3.9,1.7,1.43,3.75,1.25,.14,'ivory')
 box(3.5,1.9,1.78,.75,.2,.55,'ink')
 for i in (-1,1):
  cone(i*5.85,-1.45,.18,.33,.31,.8,'gold',32)
  for j in range(16):
   line((i*5.85,-1.45,.95),(i*5.85+.44*cos(j),-1.45+.42*sin(j),1.36+.3*sin(j*6)),.12,'fern')
 part('Counter and planters',(X,Y,0),.025)['BP_hero']=True
 marker('7-ELEVEN',X,Y-2,.2,'groceries')
storefront()
def avenue():
 box(0,-13,-.18,116,16,.38,'road')
 box(0,-2.6,.06,116,5,.15,'walk')
 for i in range(-55,55):
  box(i,-5,.08,1,.3,.22,'red' if i%2 else 'ivory')
 for i in range(-50,55,7):box(i,-12,.034,3,.13,.015,'gold')
 for side in (-1,1):
  x=side*9
  cone(x,-4.4,0,.12,.09,6.5,'iron',32);box(x,-5,6.44,.14,1.5,.12,'iron')
  box(x,-5.6,6.34,.47,.92,.15,'lamp');fixture(X+x,Y-5.6,6.15)
  palm(x+side*2,-3)
 part('High Street',(X,Y,0))
avenue()
s.camera=camera('Night market',(X+9,Y-17,3.5),(X,Y+1,2.45),40)


# 8 km survey-derived core. Units are metres. No remote requests.
import gzip
geo=json.loads(gzip.decompress(b''.join(open(os.path.join(base,'MapData','sector%02d'%i),'rb').read() for i in range(2))).decode('utf8'))
def sheet(P,z,k):
 P=[(a,b,z) for a,b in P]
 if P[0]==P[-1]:P.pop()
 if len(P)<3:return
 if sum(a*d-b*c for (a,b,_),(c,d,_) in zip(P,P[1:]+P[:1]))<0:P.reverse()
 poly(P,[tuple(range(len(P)))],k)
def edge(a,b,z,w,h,k,extra=0):
 x,y=a;u,v=b;L=math.hypot(u-x,v-y)
 if L>.001:box((x+u)/2,(y+v)/2,z,L+extra,w,h,k,math.atan2(v-y,u-x))
def flush(name,n=11000):
 if len(V)>n:part(name)
for u in range(-8,8):
 for v in range(-8,8):box(500+u*1000,500+v*1000,-.253,1000,1000,.5,'lawn')
 part('Land '+str(u))
for typ,areas in geo['areas'].items():
 for p in areas:sheet(p,dict(water=.03,grass=.009,leaf=.01,cement=.045)[typ],dict(water='river',grass='lawn',leaf='fern',cement='walk')[typ])
 part('Site '+typ)
gates=[]
for typ,paths in geo['lines'].items():
 for p,w,z,style,bridge in paths:
  for a,b in zip(p,p[1:]):
   edge(a,b,z-.018,w,.036,dict(water='river',cement='walk',road='road')[typ],.19*w)
   if typ=='road' and w>=6:
    edge(a,b,z+.006,.103,.009,'gold' if w>7 else 'ivory')
    if bridge:
     t=math.atan2(b[1]-a[1],b[0]-a[0])
     for j in (-w/2,w/2):
      edge(*[(x-j*sin(t),y+j*cos(t)) for x,y in (a,b)],z+.55,.15,1.1,'iron')
  if typ=='road':
   for x,y in (p[0],p[-1]):
    if max(abs(x),abs(y))>=3999.999:
     dest=(math.copysign(4207,x),y) if abs(x)>abs(y) else (x,math.copysign(4207,y))
     edge((x,y),dest,.04,max(7,w),.08,'road');gates.append(dest)
  flush('Survey '+typ)
 part('Survey '+typ)
for p in geo['poles']:
 for x,y in p:
  box(x,y,4.5,.29,.29,9,'walk');box(x,y,8.6,2.2,.16,.12,'iron')
 for a,b in zip(p,p[1:]):
  for dx in (-.9,0,.9):
   x,y=a;u,v=b;m=((x+u)/2+dx,(y+v)/2,7.65)
   line((x+dx,y,8.7),m,.046,'ink');line(m,(u+dx,v,8.7),.046,'ink')
 flush('Grid')
part('Grid')
for name,x,y in geo['labels']:marker(name,x,y,.25,'reference')
for x,y in geo['trees']:
 h=r.uniform(3,7);cone(x,y,0,.18,.12,h,'wood',6)
 for j in (0,1,2):
  cone(x+cos(j*2),y+sin(j*2),h-2,1.2,1.94,1.9,'leaf',8)
  cone(x+cos(j*2),y+sin(j*2),h-.1,1.94,.34,1.9,'fern' if j else 'lime',8)
 flush('Grove')
part('Grove')
def plan(P,H,kind):
 if P[0]==P[-1]:P=P[:-1]
 if len(P)<3:return
 edges=sorted([(math.hypot(u-x,v-y),(x,y),(u,v)) for (x,y),(u,v) in zip(P,P[1:]+P[:1])],reverse=True)
 L,(x,y),(u,v)=edges[0]
 if L<.35:return
 X=sum(a for a,b in P)/len(P);Y=sum(b for a,b in P)/len(P)
 theta=math.atan2(v-y,u-x)
 dense=math.hypot(X,Y)<1020 and L>15 and kind!='warehouse'
 H=max(4.2,H)
 if dense:H=r.uniform(31,147)
 k=r.choice(['wall','walk','ivory','sand','clay'] if not dense else ['iron','wall','mint'])
 sheet(P,.155,'walk');sheet(P,3.72,'ivory');sheet(P,H,'iron' if dense else r.choice(['clay','iron','blue','walk']))
 for length,a,b in edges[1:]:edge(a,b,H/2,.18,H,k,.08)
 # Separate return walls either side of a real opening on the longest facade.
 gap=min(2.6,L*.62)
 for sgn in [-1,1]:
  t=(L+gap)/4*sgn
  box((x+u)*.5+t*cos(theta),(y+v)*.5+t*sin(theta),1.34,(L-gap)/2,.2,2.68,k,theta)
 edge((x,y),(u,v),(H+2.68)*.5,.2,H-2.68,k)
 edge((x,y),(u,v),2.94,1.1,.14,r.choice(['iron','red','mint','gold','blue']),.04)
 if L>6:
  for i in (-1,1):
   t=i*L*.35
   box((x+u)*.5+t*cos(theta),(y+v)*.5+t*sin(theta),1.65,L*.19,.23,1.38,'glass',theta)
  if len(P)==4:
   box(X,Y,.59,1.7,.8,.82,'wood',theta)
   box(X,Y,3.56,.3,1.4,.09,'lamp',theta)
 if dense or H>=9:
  for i in range(5,int(H)-1,4):
   for _,a,b in edges[:6]:edge(a,b,i+.4,.28,2.28,'lamp' if r.random()<.06 else 'glass')
   edge((x,y),(u,v),i-.95,.94,.19,'ivory')
  cone(X,Y,H,1.19,1.13,2.3,'iron',16)
for tile,buildings in sorted(geo['buildings'].items()):
 for P,H,kind in buildings:
  plan(P,H,kind);flush('Kheha '+tile)
 part('Kheha '+tile)
print('Core complete. Boundary roads',len(gates),flush=True)


# Conservative 20 m occupancy grid in the fictional CBD. Do not replace survey objects.
def infill():
 blocked=set()
 def reserve(P,gap):
  X,Y=zip(*P)
  for i in range(math.floor((min(X)-gap)/20),math.floor((max(X)+gap)/20)+1):
   for j in range(math.floor((min(Y)-gap)/20),math.floor((max(Y)+gap)/20)+1):blocked.add((i,j))
 for group in geo['areas'].values():
  for p in group:reserve(p,3)
 for group in geo['lines'].values():
  for p,w,z,style,bridge in group:
   for a,b in zip(p,p[1:]):reserve([a,b],w/2+3)
 for buildings in geo['buildings'].values():
  for p,h,k in buildings:reserve(p,2)
 for p in geo['trees']:reserve([p],2)
 choices=[];rng=random.Random(48)
 for i in range(-63,64,3):
  for j in range(-63,64,3):
   x=i*20;y=j*20
   if x*x+y*y>1280**2 or any((i+a,j+b) in blocked for a in [-1,0] for b in [-1,0]):continue
   choices.append((x,y))
 for n,(x,y) in enumerate(choices):
  box(0,0,.03,39,39,.16,'walk')
  k=rng.choice(['ivory','iron','wall','clay','sand'])
  h=rng.randrange(5,27)*3.45
  if n%4==1:
   room(0,0,22,22,4,k,'Lobby')
   cone(0,0,4,15.6,14.2,h,'glass',48)
   for i in range(int(h/3.45)):
    radius=15.6-i*4.83/h
    cone(0,0,4+i*3.45,radius+.63,radius+.6,.28,k,48)
   for i in range(20):
    u=cos(pi*i/10);v=sin(pi*i/10)
    line((15.6*u,15.6*v,4),(14.2*u,14.2*v,h+4),.24,k)
   cone(0,0,h+4,14.65,14.65,.55,'ivory',48)
   cone(0,0,h+4.6,8,8,2.5,'iron',32)
   cone(0,0,h+7.1,8,8,.14,'ice',32)
  elif n%4==2:
   for u in (-10,0,10):shop(u,-9,n+int(u/10))
  elif n%4==3:villa(0,1,True)
  else:tower(0,0,28,24,h,k)
  for a in [-16,16]:palm(a,-16)
  for j in range(4):person(rng.uniform(-13,13),-17)
  part('CBD addition '+str(n),(x,y,0),.036 if n%4==0 else 0)
 print('CBD additions',len(choices),flush=True)
if os.getenv('BP_INFILL','1')=='1':
 state=r.getstate();infill();r.setstate(state)


# Towns, jobs and mixed housing beyond the surveyed rectangle
def place(name,m,x,y):return obj(name,m,(x,y,0))
def paving(skip):
 for a in [0,pi/2]:
  for i in [-1,1]:
   if not a and i==skip:continue
   box(0,i*96,.005,200,8,.065,'road',0) if not a else box(i*96,0,.005,8,200,.065,'road')
   for j in range(-86,90,10):
    if a:box(i*96,j,.044,.12,4,.01,'ivory')
    else:box(j,i*96,.044,4,.12,.01,'ivory')
   for j in range(9):
    if a:box(i*(91+j),87,.048,.55,4,.012,'ivory')
    else:box(87,i*(91+j),.048,4,.55,.012,'ivory')
 for i in [-1,1]:
  if i==skip:continue
  box(0,i*99.8,.045,183,.12,.01,'gold');box(i*99.8,0,.045,.12,183,.01,'gold')
 
 return mesh('Thai boulevard')
road=paving(0)

centres=[(-30,30),(30,30),(30,-30),(-30,-30)]
places={(-30,30):'Siam Wheel',(-31,30):'YES Plaza',(-30,29):'Kheha Market',(-31,29):'Wat Bang Phli',
 (30,30):'City Hospital',(29,30):'City Hall Police',(30,29):'School',(-33,-33):'Prison',
 (29,-30):'Zoo',(30,-30):'Arena',(-30,-30):'Marina Club',(30,-31):'Baan Rahat Nam',(29,-31):'Sub Daeng',
 (-29,29):'Fresh Market',(29,29):'Clock Tower'}
def village(kind,i):
 if kind not in ('flats','compact'):return block(kind,i)
 box(0,0,.03,184,184,.16,'walk')
 if kind=='flats':
  for a in (-57,0,57):
   for b in (-56,0,56):
    tower(a,b,45,29,17+i*3,'sand')
    for j in (5,9,13):
     for k in range(-18,20,5):box(a+k,b-15,j,3,1,.7,'ivory')
 else:
  for y in range(-74,80,25):
   box(0,y-9,.124,184,5,.02,'road')
   for x in range(-78,80,13):
    room(x,y,10,12,4,r.choice(['wood','walk','sand']),'Hut')
    box(x,y,4.24,11,13,.23,r.choice(['iron','blue','clay']))
    box(x-3,y-6,1.9,1.65,.35,1.4,'glass')
 return mesh(kind+str(i))
templates={kind:[village(kind,i) for i in range(3)] for kind in 'core works coast home market villa garden flats compact special'.split()}
for (i,j),title in zip(centres,['เมืองนครตลาด','เมืองสวนแก้ว','เมืองริมน้ำ','เมืองโรงงาน']):
 marker(title,i*200,j*200,.2,'town')
 for u in range(-7,7):
  for v in range(-7,7):
   a,b=i+u,j+v;x,y=a*200+100,b*200+100
   place('Soi',road,x,y)
   dist=math.hypot(u+.5,v+.5)
   kind=('core' if dist<2 else 'market' if dist<3.2 else
    'works' if i<0 and j<0 and v>0 else 'coast' if i>0 and j<0 and v<0 else
    'villa' if i>0 and j>0 and v>0 else
    'compact' if u<-4 else 'flats' if v<-3 else 'garden' if (u+v)%7==1 else 'home')
   if abs(u)==4 and abs(v)==4:places[a,b]='Fuel 24'
   if (a,b) in places:kind='special'
   place(kind, r.choice(templates[kind]),x,y)
   if dist<3.3:
    fixture(x-61,y-93,7.6);fixture(x+59,y-93,7.6)
   if kind=='market':
    for k,title2 in enumerate(['7-ELEVEN','ก๋วยเตี๋ยวเรือ','เสื้อผ้า','ร้านทอง','อาหารตามสั่ง','ร้านอาวุธ','รถมือสอง','ร้านยา']):
     sign(title2,x-75+10*k,y-82.8,3.88,9,.76)
    marker('รับงานส่งอาหาร',x-65,y-86,.22,'food_delivery')
   if kind=='works':marker('คลังรับสินค้า',x,y-83,.16,'freight')
for u in (-1,1):
 for v in (-1,1):
  for i in range(7):
   x=u*(800+i*460);y=v*5210
   box(x,y,.08,410,396,.16,'lawn')
   if i%3==0:
    for j in range(-2,3):box(x+j*78,y,.18,72,349,.12,'river')
    for j in range(9):palm(x+20*j,y-180)
    job='fishing'
   elif i%3==1:
    for j in range(-18,19):box(x+j*10,y,.19,6,350,.15,'fern' if j%2 else 'lime')
    job='agriculture'
   else:
    for j in range(85):tree(x+r.randint(-164,164),y+r.randint(-142,142))
    for j in range(14):cone(x+6*j,y-156,.14,2,1.9,4,'wood')
    job='sawmill'
   room(x,y-194,29,10,6,'wall','Depot')
   part(job);marker(job,x,y-202,.15,job)
  for i in range(8):
   x=u*5300;y=v*(360+i*490)
   for j in range(6):cone(x,y,.1+2*j,170-j*17,168-j*17,2,'iron' if j%2 else 'walk',40)
   for j in range(48):cone(x+r.randint(-130,130),y+r.randint(-130,130),.1,11,4,r.randint(6,17),'clay',7)
   part('Quarry');marker('แร่',x-180,y,.2,'mining')
for (i,j),name in places.items():
 X=i*200+100;Y=j*200+100
 marker(name,X,Y-72,.18,'landmark')
 if name=='Clock Tower':
  for z,b,t,h,c in [(0,16,15,2,'walk'),(2,7,4,33,'wall'),(35,7,7,8,'blue'),(43,8,.1,14,'gold')]:
   cone(0,0,z,b,t,h,c,48)
  for j in range(12):
   a=pi*j/6;box(3*cos(a),-7.1,39+3*sin(a),.33,.37,.38,'lamp')
  line((0,-7.2,39),(2,-7.2,40),.25,'gold');line((0,-7.2,39),(0,-7.2,41.7),.24,'gold')
 elif name=='Siam Wheel':
  for n in range(32):
   def rim(t):return (37*cos(t*pi/16),0,43+37*sin(t*pi/16))
   line(rim(n),rim(n+1),.84,'neon');line((0,0,43),rim(n),.23,'ice')
   a,b,c=rim(n);box(a,b,c-1.8,3,4,3,'red' if n%2 else 'blue');box(a,b,c-1.5,3.1,4.1,1.4,'lamp')
  for a in (-1,1):
   for b in (-1,1):line((a*19,b*12,0),(0,b*3,43),1.7,'ivory')
   cone(59*a,12,0,13,13,4,'mint');cone(59*a,12,4,15,0,10,'red')
  for u in range(-64,70,12):cart(u,-50)
 elif name=='Wat Bang Phli':
  room(0,0,35,62,12,'ivory','Hall')
  for l in range(3):
   for side in [-1,1]:
    for y in range(-35+l*4,36-l*4):
     line((0,y,24+l*4),(side*(22-4*l),y,11+l*5),1.14,'gold' if abs(y)==35-l*4 else 'red')
    line((side*(22-l*4),-35+l*4,11+l*5),(side*(25-l*4),-35+l*4,17+l*5),.8,'gold')
  for x in [-50,50]:
   cone(x,0,0,13,8,12,'gold',32);cone(x,0,12,8,.1,28,'gold',32)
   for z in range(12,26,2):cone(x,0,z,9-(z-12)*.32,8-(z-12)*.32,1,'gold',32)
 elif name in ('Kheha Market','Fresh Market'):
  for row in (-60,-30,0,30,60):
   for a in range(-72,75,8):cart(a,row);person(a+1,row-2)
 elif name=='Fuel 24':
  shop(0,24,0);box(0,-24,6,48,21,.6,'blue');box(0,-24,5.7,48.2,21.2,.18,'ice')
  for x in range(-18,19,9):
   box(x,-24,3,.5,.5,6,'iron');box(x,-24,1.2,1.6,1,2.2,'red');box(x,-24,1.6,1.7,1.1,.7,'ivory')
 elif name=='Prison':
  for a in [-1,1]:
   box(a*74,0,4,1,150,8,'walk');box(-40,a*74,4,70,1,8,'walk');box(40,a*74,4,70,1,8,'walk')
   for b in [-1,1]:tower(a*72,b*72,9,9,15,'walk')
  for y in [-45,0,45]:tower(0,y,96,22,12,'iron')
 elif name=='Zoo':
  for x in [-40,40]:
   for y in [-40,40]:
    cone(x,y,.15,31,31,1,'wood',32);cone(x,y,1.15,30,30,.1,'lawn',32)
    for u in range(6):tree(x+u*6-18,y+13)
    for a in [-8,8]:
     box(x+a,y,3.5,3,1.4,1.6,'gold')
     for b in [-1,1]:
      for t in [-1,1]:box(x+a+b,y+t*.5,2,.26,.26,2,'clay')
     line((x+a+1,y,4),(x+a+2,y,6),.65,'gold');box(x+a+2.4,y,6,1.4,.68,.74,'gold')
 elif name=='Arena':
  box(0,0,.2,105,68,.13,'fern')
  for a in (-1,1):
   for t in range(12):box(0,a*(37+2*t),t*.75,125,2,.85,'blue' if t%2 else 'ivory')
  box(0,0,.31,.2,68,.03,'ivory');box(69,0,.21,20,50,.2,'river')
 else:
  tower(0,20,134,74,16 if name=='YES Plaza' else 25,'wall')
  box(0,-18,9,134,2,6,'mint' if name=='YES Plaza' else 'clay')
  box(0,-21,5,138,12,.4,'ivory')
  for x in [v for v in range(-60,65,6) if v]:car(x,-42,r.choice(['ivory','red','blue']))
 box(0,-79,5,32,.5,5,'ink')
 for x in [-13,13]:box(x,-79,2,.3,.3,4,'iron')
 sign(name,X,Y-79.3,3.3,30,2.5)
 place(name,mesh(name),X,Y)
 fixture(X,Y-81,7,'SPOT',.6)
# Airport, runway and terminal
box(0,0,.12,2398,798,.26,'lawn')
box(0,135,.28,2280,60,.14,'road');box(0,-12,.28,2300,185,.14,'walk')
for x in range(-1100,1101,30):
 box(x,135,.36,15,1,.016,'ivory')
 for t in [-1,1]:box(x,135+t*29,.41,.5,.5,.3,'ice')
tower(0,-175,620,98,24,'glass');cone(-400,-160,0,6,10,62,'walk');cone(-400,-160,62,16,19,10,'glass')
for x in range(-275,300,110):
 box(x,-41,5,5,52,6,'ivory')
 for a in [-1,1]:box(x+12*a,-43,5,27,6,1,'ivory',a*.32)
 box(x,-64,10,1,7,9,'blue')
place('BPL International',mesh('Airport'),2100,6400)
marker('สนามบิน',2100,6150,.2,'airport')


# Commercial high street, bus/taxi interchange, furniture & a covered crossing
for side in [-1,1]:
 for j in range(4):
  x=4430+side*(12+j*10);y=4220
  label=['ร้านทอง','ข้าวแกง','เสื้อผ้า','พัสดุด่วน','รถยนต์','กาแฟ','ร้านอาวุธ','คลินิก'][j+(4 if side==1 else 0)]
  shop(0,0,1+j+(4 if side==1 else 0));part('Soi '+label,(x,y,0),.018)
  sign(label,x,y-.78,3.89,8,.77)
  fixture(x,y-2,3,'SPOT',-.25)
  marker(label,x,y-3,.2,'parcel_delivery' if label=='พัสดุด่วน' else 'store')
  if j%2:cart(x,y-3)
  # Live pedestrians are placed by the game.
  part('Hawker')
for j in range(4):
 x=4390+26*j;y=4193
 for k in (-5,5):box(x+k,y,1.7,.15,.17,3.4,'iron')
 box(x,y,3.5,12,3,.28,'blue');box(x,y,.68,10,.62,.22,'wood')
 box(x,y-1.3,2,12,.13,2.9,'glass')
 label=['รถตู้','รถเมล์','สองแถว','วินมอเตอร์ไซค์'][j]
 sign(label,x,y-1.42,1.7,10,.95);marker(label,x,y+1,.2,'transit')
 for k in (-9,9):palm(x+k,y)
 box(x+7,y,1.26,1.15,1,2.52,'glass');box(x+7,y,2.55,1.35,1.29,.21,'mint')
 box(x+8,y,.82,.65,.6,1.44,'red');box(x+8,y-.32,1.25,.42,.02,.12,'ink')
 cone(x+8,y,1.54,.51,.15,.21,'red',32)
 part('Bus queue '+label,bevel=.018)
for j in range(-1,2):
 x=4430+j*21
 car(0,0,['red','blue','gold'][j]);part('Taxi',(x,4203,0),.08).rotation_euler.z=pi/2
for j in range(9):
 box(4379,4200+1.7*j,.039,4,.9,.016,'ivory')
box(4484,4207,5.9,3.2,24,.24,'walk')
for a in (-1,1):
 box(4484,4207+11.2*a,3,.8,.8,6,'walk')
 for j in range(32):box(4484+.37*j,4207+11.2*a,5.92-.18*j,.38,2,.23,'walk')
 for j in (-1,1):
  box(4484+1.55*j,4207,6.62,.09,24,1.1,'iron')
  line((4484,4207+11.2*a+j,7),(4495.7,4207+11.2*a+j,1.35),.12,'iron')
part('Footbridge')


# Road ring plus four regional corridors. Ground carriageway, elevated express,
# and higher rail have independent elevations at crossings.
def span(a,b,width):
 x,y,z=a;u,v,w=b
 L=math.hypot(u-x,v-y);t=math.atan2(v-y,u-x)
 def point(frac,d,h):
  return (x+(u-x)*frac-sin(t)*d,y+(v-y)*frac+cos(t)*d,z+(w-z)*frac+h)
 poly([point(f,d,h) for h in (-.7,0) for f,d in ((0,-width/2),(1,-width/2),(1,width/2),(0,width/2))],Q,'road')
 for side in (-1,1):
  line(point(0,side*(width/2-.35),.04),point(1,side*(width/2-.35),.04),.08,'ivory')
  if min(z,w)>1 and L<1000:
   line(point(0,side*width/2,.45),point(1,side*width/2,.45),.44,'walk')
 for j in range(0,int(L)-4,12):line(point(j/L,0,.03),point((j+4)/L,0,.03),.07,'gold')
 for j in range(20,int(L),45):
  X,Y,Z=point(j/L,0,0)
  if Z>1.2:cone(X,Y,0,.83,1.1,Z-.5,'walk',12)
def square(d,h):return [(d,d,h),(-d,d,h),(-d,-d,h),(d,-d,h),(d,d,h)]
for d,h in ((4207,.023),(4520,8.5),(6000,.024)):
 for a,b in zip(square(d,h),square(d,h)[1:]):
  if d==6000:
   for f,g in ((-.3834,.3834),):
    x,y,z=a;u,v,w=b
    span(((x+u)/2+f*(u-x),(y+v)/2+f*(v-y),z),((x+u)/2+g*(u-x),(y+v)/2+g*(v-y),w),15)
  else:span(a,b,17)
  if h>1:box(a[0],a[1],h-.37,17,17,.74,'road')
  part('Ring '+str(d))
for k in range(4):
 a=k*pi/2
 def tr(x,y,z):return (x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z)
 for side in (-1,1):
  span(tr(4207,side*2100,.05),tr(6000,side*2100,.05),15)
  span(tr(4520,side*2100,8.5),tr(5600,side*2100,8.5),15)
  span(tr(5600,side*2100,8.5),tr(5800,side*2100,.07),15)
  span(tr(4520,side*780,8.5),tr(4590,side*1040,.08),9)
  span(tr(4590,side*1040,.08),tr(4590,side*2100,.076),9)
  span(tr(4207*side,4207,.05),tr(4600*side,4600,.05),15)
  for lane in (-5,0,5):
   box(*tr(4870,side*2100+lane,10.2),3,1.42,3.4,'mint',a)
   box(*tr(4870,side*2100+lane,10.6),3.1,1.5,1.16,'glass',a)
  box(*tr(4870,side*2100,12.2),9,18,.65,'blue',a)
  marker('ด่านทางด่วน',*tr(4870,side*2102,8.6),kind='toll')
  part('Exit '+str(k))
 # Regional collector spines on both sides of the farmland
 for lane in (4970,):
  span(tr(lane,-4600,.02),tr(lane,4600,.02),12)
  for v in (-4100,-2060,0,2060,4100):span(tr(lane,v,.034),tr(6000,v,.034),12)
 part('Collectors')
# Above grade covered U-turn under the express deck, via raised embankments
turn=[(4400,-800,.09),(4520,-800,.09)]+[(4520+43*cos(j*pi/24),-757+43*sin(j*pi/24),.09) for j in range(-12,13)]+[(4400,-714,.09)]
for a,b in zip(turn,turn[1:]):
 if a==b:continue
 span(a,b,8)
 if a[0]>=4520 and b[0]>=4520:
  edge(a[:2],b[:2],5.3,11,.48,'walk',.9)
  for side in (-1,1):
   edge(*[ (4520+(x-4520)*(1+side*.11),-757+(y+757)*(1+side*.11)) for x,y,z in (a,b)],2.54,.6,5.08,'walk',1.2)
for y in (-800,-714):span((4207,y,.065),(4400,y,.065),8)
part('Covered U-turn')
span((2100,6000,.075),(2100,6170,.075),12)
part('Terminal drive')
# Canal along the southern edge and a raised bridge with ramps
box(0,-6850,.04,8960,68,.08,'river')
box(0,-6806,.043,8960,6,.08,'clay')
for x in (-3230,-1850,0,1850,3230):
 for p,q in zip([(-7550,.06),(-7000,.06),(-6890,5),(-6810,5),(-6700,.06)],[(-7000,.06),(-6890,5),(-6810,5),(-6700,.06),(-6000,.06)]):
  span((x,p[0],p[1]),(x,q[0],q[1]),15)
span((-3240,-7550,.05),(3240,-7550,.05),13)
part('Canal run and bridges')


route=[];stops=[];timetable=[]
for n in range(4):
 a=n*pi/2
 for j in range(13):
  t=a+j*pi/24
  route.append((4000*(cos(a)-sin(a))+140*cos(t),4000*(sin(a)+cos(a))+140*sin(t),11))
route.append(route[0])
for p,q in zip(route,route[1:]):
 x,y,z=p;dx=q[0]-x;dy=q[1]-y;L=math.hypot(dx,dy);a=math.atan2(dy,dx)
 def rail(t,k,z):return (x+dx*t-k*sin(a),y+dy*t+k*cos(a),z)
 timetable.append((p,a,0))
 box(*rail(.5,0,10),L+.55,5,1.6,'walk',a)
 for k in (-1,1):box(*rail(.5,k,10.9),L+.3,.12,.2,'iron',a)
 for j in range(13,round(L),40):cone(*rail(j/L,0,0),.88,1.1,10,'walk',12)
 if L>200:
  for t in (.25,.5,.75):
   timetable.append((rail(t,0,11),a,144))
   id='BP%02d'%(len(stops)+1)
   box(*rail(t,-4,10.78),74,4.4,.6,'walk',a);box(*rail(t,-4,16),74,4.4,.4,'mint',a)
   for u in range(-36,37,2):
    box(*rail(t+u/L,-2.08,11.1),1.98,.38,.042,'gold',a)
    box(*rail(t+u/L,-4,15.74),.085,4.48,.17,'ivory',a)
    box(*rail(t+u/L,-6.1,11.75),1.97,.08,1.23,'glass',a)
    box(*rail(t+u/L,-6.1,12.42),2,.12,.11,'mint',a)
   for u in range(-32,33,8):
    for side in [-1,1]:
     line(rail(t+u/L,-5.8,14.1),rail(t+(u+side*2)/L,-5.8,15.8),.13,'ivory')
    box(*rail(t+u/L,-5.8,13.45),.3,.3,5,'iron',a)
    box(*rail(t+u/L,-3.2,15.72),5,.27,.14,'lamp',a)
   for side in [-1,1]:
    for i in range(60):
     box(*rail(t+side*(37+.32*i)/L,-4,10.98-i*.183),.33,3.4,.18,'walk',a)
    for k in [-5.6,-2.4]:line(rail(t+side*37/L,k,12),rail(t+side*56.2/L,k,1.1),.1,'iron')
   marker(id,*rail(t,-3,11.1),kind='station');stops.append(rail(t,-3,11.1))
   for k in (-1,1):span(rail(t+k*56/L,-6,.059),rail(t+k*56/L,-67,.059),4)
  part('Skyloop')
part('Skyloop')
timetable.append((route[-1],timetable[0][1],0))
for x in (-16,0,16):
 for side in [-1,1]:
  box(x,side*1.76,3.14,15.87,.09,.16,'red')
  box(x,side*1.76,.29,15.87,.09,.27,'blue')
  for j in (-.52,.52):
   box(x+j,side*1.71,1.43,.99,.1,2.77,'ivory')
   box(x+j,side*1.78,1.97,.77,.06,1.26,'glass')
  for j in (-6,-3,3,6):
   line((x+j,side*1.16,.77),(x+j,side*1.16,3.13),.054,'iron')
  box(x+7.98*side,0,2, .09,3.25,1.98,'glass')
  for j in (-1,1):
   box(x+8.04*side,j*1.17,.91,.05,.6,.15,'lamp')
 box(x,0,.055,15.93,3.56,.11,'iron')
 box(x,0,3.28,15.93,3.6,.22,'ivory')
 for side in [-1,1]:
  for j in [-1,1]:
   box(x+j*4.5,side*1.68,.71,6.9,.18,1.23,'blue')
   box(x+j*4.5,side*1.68,2.04,6.9,.12,1.42,'glass')
   box(x+j*4.5,side*1.68,2.98,6.9,.22,.45,'ivory')
   box(x+j*4.5,side*1.26,.45,6.5,.64,.68,'mint')
   for u in (1,3,5,7.89):box(x+j*u,side*1.68,1.69,.1,.21,3.08,'ivory')
  box(x,side*1.68,2.99,2.1,.25,.46,'red')
  box(x+7.94*side,0,1.68,.12,3.37,3.12,'glass')
  box(x,side*.78,3.1,15,.1,.12,'lamp')
train=mesh('Passenger cabin')
keys=[];f=1;heading=timetable[0][1]
for n,(p,a,dwell) in enumerate(timetable):
 if n:f+=(Vector(p)-Vector(timetable[n-1][0])).length*24/28
 while a-heading<-pi:a+=pi*2
 heading=a;keys.append((f,p,a))
 if dwell:f+=dwell;keys.append((f,p,a))
s.frame_end=int(f)
for i in range(6):
 o=obj('Sky train '+str(i),train);o['dynamic']=True
 for frame,p,a in keys:
  o.location=p;o.rotation_euler.z=a
  for key in ['location','rotation_euler']:o.keyframe_insert(key,frame=frame-i*(f-1)/6)
 for c in o.animation_data.action.fcurves:
  for key in c.keyframe_points:key.interpolation='LINEAR'
  c.modifiers.new('CYCLES')
 if i==0:
  o['BP_train']=True
  passenger=camera('Ride | BP01',(0,-.4,1.64),(1,-5,1.3),24);passenger.parent=o
s.frame_set(int(next(t for t,p,a in keys if abs(p[0]-4140)<1 and abs(p[1]-2000)<1))+1)
camera('Central',(760,-920,535),(0,0,12),34)
camera('North West',(-6480,5390,325),(-6000,6000,4),39)
for a in bpy.context.screen.areas:
 if a.type=='VIEW_3D':
  a.spaces.active.clip_end=40000;a.spaces.active.clip_start=.25
  a.spaces.active.region_3d.view_distance=12300
if os.getenv('BP_MANIFEST'):
 with open(os.getenv('BP_MANIFEST'),'w',encoding='utf8') as ff:
  json.dump(dict(points=jobs,keys=[[t,[x,z,-y],heading] for t,(x,y,z),heading in keys],fps=24,extent=16000,realCore=8000),ff,ensure_ascii=False)
print('STATS',len(s.objects),len(jobs),sum(len(m.polygons) for m in D.meshes),flush=True)

s.update()
kit['light_rig'](s,NIGHT)
s.update()
if os.environ.get('BP_SAVE'):
 bpy.ops.file.pack_all()
 bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(os.environ['BP_SAVE']),compress=True)
if os.environ.get('BP_RUN'):
 kit['batch'](s)
