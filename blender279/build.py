"""Build the streamed world from the Blender 2.79b source on Linux."""
from pathlib import Path
import zipfile
import hashlib, os, subprocess, tempfile, shutil, json, gzip, sys

here = Path(__file__).resolve().parent
os.chdir(str(here.parent))
target = Path("public/river")
target.mkdir(parents=True,exist_ok=True)
def download(url, dest, digest):
    if not dest.exists():
        subprocess.check_call(["curl","--retry","4","-fsSL",url,"-o",str(dest)])
    if hashlib.sha256(dest.read_bytes()).hexdigest()!=digest:
        raise ValueError("Checksum mismatch "+str(dest))

assets = {
    "grass": ("aerial_grass_rock","1a2ddfa4652adbe00447b940c40019d46f4b88245bc1b341cdf622c2110b7bc5"),
    "cement": ("concrete_floor_02","b08a20dcb306d08ee7f4a05ec216b19b7fd37e95745998ec5f81ecedaac1f0e9"),
    "road": ("asphalt_02","28f5ba8690553f192c0e5e1a5ff40f34765b4b93f4cc7059b1a3e9c795b6c28c"),
    "wall": ("painted_plaster_wall","6fd812ed8dd5be1873c29aeef38ce9bf1fb30a22c6d4b3a12db725e98c26a1be")
}
textures=here/"BP_Textures"
textures.mkdir(exist_ok=True)
for key,(name,sha) in assets.items():
    image=textures/(key+".jpg")
    download("https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/{0}/{0}_diff_2k.jpg".format(name),image,sha)
    shutil.copyfile(str(image),str(target/image.name))
for name in ["SOURCES.txt","CDLA-Permissive-2.0.md","Noto-License.txt"]:
    shutil.copyfile(str(here/name),str(target/name))
if "--textures" in sys.argv:
    sys.exit()
with zipfile.ZipFile(str(target/"BangPhli279.zip"),"w",zipfile.ZIP_DEFLATED) as bundle:
    for pattern in ("*.py","*.cpp","*.md","*.txt","Thai.ttf","MapData/sector??","BP_Textures/*.jpg"):
        for p in sorted(here.glob(pattern)):
            bundle.write(str(p),str(p.relative_to(here.parent)))
if os.getenv("GITHUB_ACTIONS")=="true" and not os.getenv("BLENDER279"):
    subprocess.check_call(["sudo","apt-get","update","-qq"])
    subprocess.check_call(["sudo","apt-get","install","-y","--no-install-recommends",
                           "libglu1-mesa","libxi6","libxrender1","libxfixes3","libxxf86vm1","libxkbcommon0","libsm6"])
with tempfile.TemporaryDirectory() as folder:
    tmp=Path(folder)
    blender=os.environ.get("BLENDER279")
    if not blender:
        name="blender-2.79b-linux-glibc219-x86_64"
        archive=tmp/(name+".tar.bz2")
        download("https://download.blender.org/release/Blender2.79/"+archive.name,archive,
                 "43824a4e0b0c6de6fa34ff224eec44c1cc9f26a95f6f3c8c2558d1c05704183c")
        subprocess.check_call(["tar","-xjf",str(archive),"-C",folder])
        blender=str(tmp/name/"blender")
    os.environ.update(BP_RAW=folder,BP_MANIFEST=str(tmp/"World.json"),OPENBLAS_NUM_THREADS="1")
    subprocess.check_call(["g++","-std=c++11","-O3","-fPIC","-shared","blender279/raster.cpp","-o",str(tmp/"raster.so")])
    cmd=[blender,"-b","-noaudio","--factory-startup","--python-exit-code","1"]
    subprocess.check_call(cmd+["-P","blender279/BangPhli16.py","-P","blender279/extract.py"])
    subprocess.check_call(cmd[:-2]+["-P","blender279/pack16.py"])
    assert (target/"atlas.dat").stat().st_mtime >= (tmp/"World.json").stat().st_mtime
    tiles,_,shadows,sizes,keys,points=json.loads(gzip.decompress((target/"atlas.dat").read_bytes()))
    assert len(shadows)==256 and len(tiles)>1000 and any(t[7]=="Cabin" for t in tiles)
    chunks=[(target/("geo%d"%i)).read_bytes() for i in range(len(sizes))]
    assert list(map(len,chunks))==sizes
    for i,a,n in set(tuple(t[:3]) for t in tiles+shadows):
        assert len(gzip.decompress(chunks[i][a:a+n]))>0
    print("Verified",len(tiles),"instances,",len(chunks),"packs,",len(points),"markers")
