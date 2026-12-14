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
# One continuous 16 km city. Street centre lines every 200 metres.
def avenue():
 box(0,0,-.17,200,200,.31,'road')
 box(0,0,.03,180,180,.18,'walk')
 for side in (-1,1):
  for j in range(-86,90,8):
   box(j,side*95,.015,4,.14,.025,'ivory')
   box(side*95,j,.015,.14,4,.025,'ivory')
  for a in (-1,1):
   box(0,side*100+a*.28,.009,180,.12,.02,'gold')
   box(side*100+a*.28,0,.009,.12,180,.02,'gold')
  for i in range(90):
   c='red' if i%2 else 'ivory'
   box(-89+i*2,side*90,.065,2,.28,.19,c)
   box(side*90,-89+i*2,.065,.28,2,.19,c)
  for j in range(-80,81,40):
   palm(j,side*88,.12)
   cone(j+4,side*88,.12,.115,.07,7,'iron')
   line((j+4,side*88,7),(j+4,side*91,7.4),.13,'iron')
   box(j+4,side*91,7.35,.5,1.4,.13,'lamp')
  for j in range(10):
   box(side*86,91+j,.024,4,.5,.03,'ivory')
   box(91+j,side*86,.024,.5,4,.03,'ivory')
 return mesh('Boulevard')
street=avenue()
def slab(which):
 # Active street frontage with open ground floors, recessed windows and brass sun screens.
 for j in range(4):
  x=10*j-15
  shop(x,0,which+j)
  for u in (-4.25,-2.1,0,2.1,4.25):
   box(x+u,-.19,8.4,.11,.23,6.7,'wood')
  for u in (-4,4):
   box(x+u,-2.62,2.84,.08,.08,.67,'iron')
   cone(x+u,-2.62,2.25,.23,.16,.38,'lamp',16)
 return mesh('Arcade '+str(which))
arcades=[slab(i) for i in range(5)]
def crown(i):
 h=45+9*i
 tower(0,0,36,32,h,['iron','ivory','clay','sand'][i%4])
 for s1 in (-1,1):
  for j in range(-16,17,2):
   box(j,16.45*s1,h/2+2,.12,.32,h-4,'iron' if i%2 else 'sand')
  for j in range(-14,15,2):
   box(18.38*s1,j,h/2+2,.3,.13,h-4,'iron')
  box(17.6*s1,-16.65,h/2+2,.24,.2,h-4,'ice' if i%2 else 'lamp')
 return mesh('Skyline '+str(i))
towers=[crown(i) for i in range(14)]
def homes(i):
 for x in (-54,0,54):
  for y in (-50,0,50):
   villa(x,y,i%2)
   palm(x+18,y-10)
   box(x,y-19,.14,11,9,.05,'walk')
 for x in (-27,27):box(x,0,.135,8,180,.03,'road')
 for y in (-74,-24,26,76):box(0,y,.14,180,7,.03,'road')
 return mesh('Garden homes '+str(i))
houses=[homes(i) for i in range(4)]
def water():
 box(0,0,-.2,200,200,.35,'road')
 box(0,0,.013,180,94,.06,'river')
 for a in (-1,1):
  box(0,a*68,.05,180,44,.17,'walk')
  box(0,a*46,.41,180,.5,.8,'iron')
  for j in range(-80,86,10):
   palm(j,a*55,.14)
   box(j,a*48,.5,4,.7,.6,'wood')
  for j in range(-80,81,40):cart(j,a*77)
  box(a*90,0,.62,.3,92,1.23,'iron')
 return mesh('Canal promenade')
canal=water()
for i in range(-40,40):
 for j in range(-40,40):
  x=200*i+100;y=200*j+100
  if j==-2:
   obj('Bang Pu',canal,(x,y,0));continue
  obj('Avenue',street,(x,y,0))
  radius=math.hypot(x,y)
  if radius>1600 and r.random()<min(.84,radius/6500):
   obj('House court',r.choice(houses),(x,y,0));continue
  for dx in (-52,0,52):
   for dy in (-45,32):
    limit=14 if radius<1150 else 7 if radius<2900 else 3
    obj('Office',towers[r.randrange(limit)],(x+dx,y+dy,0))
  if radius<740:
   for side in (-1,1):
    for dx in (-60,-20,20,60):
     o=obj('Retail',r.choice(arcades),(x+dx,y+side*81,0))
     if side==1:o.rotation_euler.z=pi
# Thai market and transit square
names=['โรงคั่วบางพลี','ครัวริมน้ำ','ห้างทองเจริญ','ร้านยา','ข้าวมันไก่','ตลาดเคหะ','ชานม','สยามแอร์','ขนมไทย','บุปผา','เสื้อผ้า','บางพลีโฟโต้','ส้มตำ','ก๋วยเตี๋ยว','ร้านหนังสือ','คลินิก']
for i in range(16):
 x=i*10+25
 sign(names[i],x,18.17,3.91,9,.78)
 if i%3==0:cart(x+3,13)
 fixture(x,16,4)
for x in range(22,182,20):
 cone(x,11,.15,.4,.31,9,'iron')
 for k in range(4):
  for m in range(5):
   def wire(u):return (x+4*u,11+.14*k,8.7-.28*k-.7*sin(pi*u/5))
   line(wire(m),wire(m+1),.042,'ink')
part('Night bazaar')
# Clock spire on the median
for z,b,t,h,c in [(0,2.7,2.5,.55,'iron'),(.55,2.1,1.3,9,'wood'),(9.55,2.4,2.4,.4,'gold'),(9.95,2,2,4,'iron'),(14,3,.35,4,'gold'),(18,.4,.04,4,'lamp')]:
 cone(100,0,z,b,t,h,c,32)
for j in range(12):
 a=j*pi/6
 box(100+1.44*sin(a),-2.04,12+1.44*cos(a),.14,.12,.18,'lamp')
line((100,-2.13,12),(101,-2.13,12.6),.13,'ivory')
line((100,-2.13,12),(99.55,-2.13,13.2),.1,'ivory')
part('Clock')
marker('ตลาดเคหะ',65,15,.15,'market')
s.camera=camera('One Bang Phli',(36,-6,2.5),(81,17,6),30)
route=[];stops=[];timetable=[]
for n in range(4):
 a=n*pi/2
 for j in range(13):
  t=a+j*pi/24
  route.append((100+800*(cos(a)-sin(a))+140*cos(t),-940+800*(sin(a)+cos(a))+140*sin(t),11))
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
s.frame_set(int(next(t for t,p,a in keys if abs(p[0]-100)<1 and abs(p[1])<1))+1)
camera('Central',(760,-920,535),(0,0,12),34)
camera('North West',(-6480,5390,325),(-6000,6000,4),39)
for a in bpy.context.screen.areas:
 if a.type=='VIEW_3D':
  a.spaces.active.clip_end=40000;a.spaces.active.clip_start=.25
  a.spaces.active.region_3d.view_distance=12300
if os.getenv('BP_MANIFEST'):
 with open(os.getenv('BP_MANIFEST'),'w',encoding='utf8') as ff:
  json.dump(dict(points=jobs,keys=[[t,[x,z,-y],heading] for t,(x,y,z),heading in keys],fps=24,extent=16000,realCore=0),ff,ensure_ascii=False)
print('STATS',len(s.objects),len(jobs),sum(len(m.polygons) for m in D.meshes),flush=True)

s.update()
kit['light_rig'](s,NIGHT)
s.update()
if os.environ.get('BP_SAVE'):
 bpy.ops.file.pack_all()
 bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(os.environ['BP_SAVE']),compress=True)
if os.environ.get('BP_RUN'):
 kit['batch'](s)
