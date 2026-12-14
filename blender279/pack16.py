import numpy as np,json,gzip,ctypes as ct,os,struct,glob
d=os.environ['BP_RAW']+'/'
from collections import OrderedDict
palette,entries,sizes=json.load(open(d+'data.json'),object_pairs_hook=OrderedDict)
depth=np.zeros((16384,16384),'uint16')
draw=ct.CDLL(d+'raster.so').draw
draw.argtypes=[ct.c_void_p]*3+[ct.c_int]
draw.restype=None
cache={};chunks=[];items=[];out='public/river/'
def write(b):
 b=gzip.compress(b,5)
 if not chunks or len(chunks[-1])+len(b)>880000:chunks.append(bytearray())
 res=[len(chunks)-1,len(chunks[-1]),len(b)]
 chunks[-1].extend(b)
 return res
for i,name,m in entries:
 if i not in cache:
  with open(d+str(i),'rb') as f:
   n=struct.unpack('<I',f.read(4))[0]
   v=np.fromfile(f,'f',n*3).reshape(-1,3)
   tri=np.fromfile(f,'i').reshape(-1,4)
  groups=[]
  cells=np.floor(v[tri[:,:3],:2].mean(1)/220).astype(int)
  keys=cells[:,0]*200+cells[:,1]
  if max(np.ptp(v,axis=0)[:2])<310:keys[:]=0
  for k in np.unique(keys):
   t=tri[keys==k]
   ids,idx=np.unique(t[:,:3].ravel(),return_inverse=True)
   verts=v[ids]
   cols=np.array([list(palette).index(key) for key in sizes[i]],'B')[t[:,3]]
   data=struct.pack('<II',len(ids),len(t))+verts.T.tobytes()+idx.astype('H' if len(ids)<65536 else 'I').tobytes()+cols.tobytes()
   groups.append((write(data),verts.min(0),verts.max(0)))
  cache[i]=v,tri,groups
 v,tri,groups=cache[i]
 if name=='Cabin':m=np.eye(4).tolist()
 mat=np.array(m,dtype='f')
 world=np.ascontiguousarray(v@mat[:3,:3].T+mat[:3,3])
 if name!='Cabin':draw(depth.ctypes.data,world.ctypes.data,tri.ctypes.data,len(tri))
 for ref,mn,mx in groups:
  center=mat[:3,:3]@((mn+mx)/2)+mat[:3,3]
  items.append([*ref,*map(float,center[:2]),float(np.linalg.norm((mx-mn)[:2])/2),m,name])
shadows=[]
for j in range(16):
 for i in range(16):
  shadows.append(write(depth[j*1024:(j+1)*1024,i*1024:(i+1)*1024].tobytes()))
for i,b in enumerate(chunks):open(out+'geo'+str(i),'wb').write(b)
world=json.load(open(d+'World.json'))
open(out+'atlas.dat','wb').write(gzip.compress(json.dumps([items,palette,shadows,list(map(len,chunks)),world['keys'],world['points']],separators=(',',':')).encode()))
print(len(items),len(chunks),max(map(len,chunks)),depth.max())
