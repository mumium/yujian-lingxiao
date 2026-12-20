"""Mesh tools used inside Blender. Coordinates in modelling functions are
X right, Y up, +Z towards the viewer. The Blender file is Z-up, in metres."""
import math, functools, os, sys, time, gzip, json, struct
from math import sin, cos, sqrt, pi, tau, atan2, exp
from pathlib import Path
import bpy
import numpy as np
from mathutils import Vector, Quaternion, Matrix
from mathutils.bvhtree import BVHTree

ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'models'
ASSETS=ROOT/'assets'
X=Vector((1,0,0));Y=Vector((0,1,0));Z=Vector((0,0,1))
SIDES=(-1,1)
def xyz(x=0,y=0,z=0):return Vector((x,y,z))
def zup(p):return (p[0],-p[2],p[1])
def lerp(a,b,t):return a+(b-a)*t
def clamp(t,a=0,b=1):return min(max(t,a),b)
def smooth(a,b,t):
    v=clamp((t-a)/(b-a))
    return v*v*(3-2*v)
def bell(x):return exp(-x*x)
def ease(v):return v*v*(3-2*v)
def wave(t):return max(0.,sin(pi*t))
def rnd(i):return sin(i*342.23+.431)*234.133%1
def rgb(hexcol):return tuple((hexcol>>k)&255 for k in (16,8,0))
@functools.lru_cache(None)
def color(c):
    if isinstance(c,int):return rgb(c)
    if isinstance(c,str):return rgb(int(c,16))
    return c
def dye(a,b,t):
    a,b=color(a),color(b)
    return tuple(lerp(a[i],b[i],t) for i in range(3))
def val(c,s):return tuple(n*s for n in color(c))
def bez(points,u):
    q=(len(points)-1)*u
    i=int(min(len(points)-2,q));t=q-i
    a,b,c,d=points[max(0,i-1)],points[i],points[i+1],points[min(len(points)-1,i+2)]
    return [lerp(b[k],c[k],ease(t))+.5*t*(1-t)*((1-t)*(c[k]-a[k])-t*(d[k]-b[k])) for k in range(len(b))]
def sections(profile,t):
    # Monotonic axial parameter, cubics with nonuniform knot spacing.
    i=1
    while i<len(profile)-1 and t>profile[i][0]:i+=1
    a,b,c,d=[profile[max(0,min(len(profile)-1,j))] for j in (i-2,i-1,i,i+1)]
    h=c[0]-b[0];v=clamp((t-b[0])/h)
    return [lerp(b[k],c[k],ease(v))+h*v*(1-v)*((1-v)*(c[k]-a[k])/(c[0]-a[0])-v*(d[k]-b[k])/(d[0]-b[0])) for k in range(1,len(b))]
def frame(t,guide):
    n=Vector(guide)
    n-=t*t.dot(n)
    if n.length<.00001:n=t.orthogonal()
    n.normalize()
    return n,t.cross(n).normalized()

GLAZE,SCALES,PLATE,IVORY,BRASS,JADE,GLOW,PLUME,SILK,HAIR,HIDE,MEMBRANE,ROCK,WOOD,LEAF,STAR=range(16)
# Material name, metallic, roughness, normal gain
FINISH=[
 ('Porcelain',.21,.31,.38),('Imbricate',.32,.38,.84),('Chased plate',.39,.35,.8),('Antler',.06,.45,.57),
 ('Electrum',.83,.29,.64),('Nephrite',.3,.21,.21),('Lumen',.12,.22,.12),('Vanes',.25,.4,.81),
 ('Brocade',.17,.51,.65),('Filament',.14,.44,.6),('Shagreen',.08,.57,.67),('Veil',.11,.47,.5),
 ('Shale',.06,.7,.85),('Sandalwood',.1,.52,.73),('Petal',.04,.56,.46),('Astral',.28,.32,.52)]
MATS={}
def material(k):
    if k in MATS:return MATS[k]
    label,metal,rough,gain=FINISH[k]
    m=bpy.data.materials.new(label)
    m.use_nodes=True
    nodes=m.node_tree.nodes;link=m.node_tree.links.new
    bs=next(n for n in nodes if n.type=='BSDF_PRINCIPLED')
    bs.inputs['Metallic'].default_value=metal
    bs.inputs['Roughness'].default_value=rough
    # Directional fibres and a second dielectric coat on fired enamel / gems.
    if k in (SILK,PLUME,HAIR):
        bs.inputs['Sheen Weight'].default_value=.24 if k==SILK else .16
        bs.inputs['Sheen Roughness'].default_value=.43
        bs.inputs['Anisotropic'].default_value=.48
    if k in (GLAZE,JADE,SCALES,PLATE,BRASS):
        bs.inputs['Coat Weight'].default_value=.34 if k!=BRASS else .16
        bs.inputs['Coat Roughness'].default_value=.18 if k in (JADE,GLAZE) else .26
    attr=nodes.new('ShaderNodeVertexColor');attr.layer_name='Pigment';attr.location=(-670,300)
    link(attr.outputs['Color'],bs.inputs['Base Color'])
    if k==GLOW:
        link(attr.outputs['Color'],bs.inputs['Emission Color'])
        bs.inputs['Emission Strength'].default_value=2.4
    # Identical tangent map and scale on the workstation and in the browser.
    src=nodes.new('ShaderNodeTexCoord');src.location=(-1200,-150)
    repeat=nodes.new('ShaderNodeVectorMath');repeat.operation='FRACTION';repeat.location=(-1000,-150)
    link(src.outputs['UV'],repeat.inputs[0])
    tile=nodes.new('ShaderNodeVectorMath');tile.operation='MULTIPLY_ADD';tile.location=(-780,-150)
    tile.inputs[1].default_value=(496/2048,-496/2048,1)
    tile.inputs[2].default_value=(.25*(k%4)+8/2048,.25*(4-k//4)-8/2048,0)
    link(repeat.outputs[0],tile.inputs[0])
    tex=nodes.new('ShaderNodeTexImage');tex.location=(-570,-150)
    tex.image=bpy.data.images.load(str(ASSETS/'relief.png'),check_existing=True)
    tex.image.colorspace_settings.name='Non-Color'
    tex.image.alpha_mode='CHANNEL_PACKED'
    if not tex.image.packed_file:tex.image.pack()
    link(tile.outputs[0],tex.inputs[0])
    norm=nodes.new('ShaderNodeNormalMap');norm.location=(-267,-120)
    norm.inputs['Strength'].default_value=gain*.56
    link(tex.outputs[0],norm.inputs['Color']);link(norm.outputs['Normal'],bs.inputs['Normal'])
    MATS[k]=m
    return m

class Sculpt:
    def __init__(self,lod=0):
        self.lod=lod;self.p=[];self.f=[];self.c=[];self.uv=[];self.kind=[]
    def n(self,n,base=3):
        # Resolve close silhouettes, keeping distant instances at their old budget.
        if not self.lod and 10<=n<=128:return max(base,n+2)
        return max(base,round(n*(1,.58,.31)[self.lod]))
    def patch(self,n,m,point,shade,kind,flip=False,uv=None):
        # A section may interpolate its colour independently of its shape.
        start=len(self.p)
        func=callable(shade)
        const=None if func else color(shade)
        for j in range(m+1):
            v=j/m
            for i in range(n+1):
                u=i/n
                self.p.append(tuple(point(u,v)))
                self.c.append(color(shade(u,v)) if func else const)
                self.kind.append(kind)
                self.uv.append(uv(u,v) if uv else (u,v))
                if i*j:
                    a=start+j*(n+1)+i
                    f=(a-n-2,a-n-1,a,a-1)
                    self.f.append(f[::-1] if flip else f)
    def oval(self,centre,radii,col,mat=GLAZE,n=20,m=12,axes=None):
        x,y,z=centre
        rx,ry,rz=radii
        def pt(u,v):
            phi=tau*u;zeta=pi*(v-.5)
            a,b,c=cos(phi)*cos(zeta)*rx,sin(phi)*cos(zeta)*ry,sin(zeta)*rz
            if axes:return Vector(centre)+axes[0]*a+axes[1]*b+axes[2]*c
            return x+a,y+b,z+c
        self.patch(self.n(n,6),self.n(m,4),pt,col,mat)
    def horn(self,pts,col,mat=IVORY,n=12,m=None,guide=X,flute=0,twist=0,repeat=1,loop=False):
        # A swept varying ellipse, parallel transported between sections.
        # Each knot is (x,y,z,half-width[,half-depth]).
        if m is None:m=(len(pts)-1)*6
        m=self.n(m,max(2,len(pts)-1));n=self.n(n,4)
        pts=[(*p,p[-1]) if len(p)==4 else p for p in pts]
        seq=[bez(pts,j/m) for j in range(m+1)]
        paths=[Vector(p[:3]) for p in seq];frames=[]
        for j,p in enumerate(paths):
            t=paths[min(m,j+1)]-paths[max(0,j-1)]
            if loop and j in (0,m):t=paths[1]-paths[-2]
            if t.length<1e-6:t=Z
            t=t.normalized()
            a,b=frame(t,guide);guide=a
            if twist:
                rot=Quaternion(t,twist*j/m)
                a=rot@a;b=rot@b
            w,h=max(.000002,seq[j][3]),max(.000002,seq[j][-1])
            frames.append((a*w,b*h))
        def pt(u,v):
            j=round(v*m);a,b=frames[j];k=u*tau
            return paths[j]+(a*cos(k)+b*sin(k))*(1+flute*cos(6*k+v*7))
        self.patch(n,m,pt,col,mat,uv=lambda u,v:(u,v*repeat))
    def wire(self,pts,r,col,mat=BRASS,n=7,m=None,loop=False):
        self.horn([(*p,r) for p in pts],col,mat,n,m or (len(pts)-1)*3,loop=loop)
    def loft(self,profile,col,mat=SCALES,n=64,m=48,sculpt=None,uv=None):
        # profiles give axial Z, width, centre Y and independent upper/lower rise.
        a,b=profile[0][0],profile[-1][0]
        m=self.n(m,7)
        rows=[sections(profile,lerp(a,b,j/m)) for j in range(m+1)]
        def pt(u,v):
            w,y,h,d=rows[round(v*m)]
            t=tau*u;sn,cs=sin(t),cos(t)
            p=xyz(sn*w,y+cs*(h if cs>0 else d),lerp(a,b,v))
            return sculpt(p,t,v) if sculpt else p
        self.patch(self.n(n,12),m,pt,col,mat,b>a,uv)
    def leaf(self,pts,col,mat=PLATE,guide=X,n=10,m=14,keel=.19,notch=0,split=.51):
        # Half-open, ridged plates. The guide is the width axis.
        m=self.n(m,max(3,len(pts)-1));n=self.n(n,4);n+=n%2
        rows=[bez(pts,j/m) for j in range(m+1)]
        paths=[Vector(p[:3]) for p in rows]
        frames=[]
        for i in range(m+1):
            tangent=(paths[min(m,i+1)]-paths[max(0,i-1)]).normalized()
            w,z=frame(tangent,guide)
            guide=w
            frames.append((w,-z))
        def pt(u,v):
            i=round(v*m)
            a,b=frames[i]
            r=2*u-1;w=max(0,rows[i][3])
            side=1
            if notch and abs(r)>.999 and v>.25 and ((i+(2 if r<0 else 0))%5==2):side=1-notch
            f=(1-r*r)+.48*bell(10*r)
            # Paired chased ridges at the margins, raised shaft and low barbs.
            if self.lod==0 and n>=10:
                if mat in (PLATE,BRASS,SCALES):
                    f+=wave(v)*(.29*bell((abs(r)-.79)*10)-.18*bell((abs(r)-.52)*9))
                if mat in (PLUME,LEAF):
                    f+=wave(v)*(.34*bell(7*r)+.08*sin(34*v-6*abs(r))*wave(u))
            return paths[i]+a*(w*r*side*(2*split if r>0 else 2-2*split))+b*(w*keel*f)
        self.patch(n,m,pt,col,mat)
    def reflect(self,start):
        # Reflect geometry made after bookmark, preserving UV and normals.
        va,fa=start;off=len(self.p)-va
        self.p.extend([(-x,y,z) for x,y,z in self.p[va:]])
        self.c.extend(self.c[va:]);self.kind.extend(self.kind[va:]);self.uv.extend(self.uv[va:])
        self.f.extend([tuple(i+off for i in reversed(f)) for f in self.f[fa:]])
    def bookmark(self):return len(self.p),len(self.f)
    def transform(self,start,mapper):
        for i in range(start[0],len(self.p)):self.p[i]=tuple(mapper(*self.p[i]))


def seam_normals(points,normals):
    """Average only at exact coincident poles / UV boundaries in a part."""
    keys=np.rint(points*1.e6).astype('<i4').copy(order='C').view('V12').ravel()
    _,inds,frequency=np.unique(keys,return_inverse=True,return_counts=True)
    ids=inds.ravel()
    mask=frequency[ids]>1
    avg=np.zeros((len(frequency),3),'f')
    np.add.at(avg,ids[mask],normals[mask])
    norm=np.linalg.norm(avg,axis=1)
    slots=mask&(norm[ids]>.12)
    normals[slots]=avg[ids[slots]]/norm[ids[slots],None]
    return normals

def ambient(coords,normals,faces,reach,samples):
    """Cosine-weighted short-range ambient occlusion. Bake crevices only.
    The shadow of a moving wing does not belong in the rest of the body."""
    if not reach or not samples:return 1
    tree=BVHTree.FromPolygons(coords,faces)
    factors=np.ones(len(coords),'f')
    rays=[]
    for i in range(samples):
        z=sqrt((i+.5)/samples)
        a=2.39996323*i;r=sqrt(1-z*z)
        rays.append((r*cos(a),r*sin(a),z))
    for i,(co,normal) in enumerate(zip(coords,normals)):
        p=Vector(co);up=Vector(normal)
        if up.length<.1:continue
        ax=up.orthogonal().normalized();ay=up.cross(ax)
        p+=up*(reach*.0032)
        s=0
        for x,y,z in rays:
            dist=tree.ray_cast(p,ax*x+ay*y+up*z,reach)[3]
            if dist!=None:s+=1-dist/reach
        factors[i]=s
    # Filter the estimator along edges while keeping disconnected surfaces separate.
    edges=np.array(faces,dtype=int)
    a=edges.ravel();b=np.roll(edges,1,axis=1).ravel()
    count=np.bincount(np.r_[a,b],minlength=len(coords))
    for _ in range(2):
        sums=np.bincount(np.r_[a,b],np.r_[factors[b],factors[a]],minlength=len(coords))
        factors=(factors*3+sums)/(count+3)
    return (1-.68*np.clip(factors/samples,0,1))[:,None]

def edge_tint(v,n,faces,kind):
    # Signed bend along the mesh edges. A concave groove collects patina,
    # a convex lip exposes brighter material. Keep UV boundaries continuous.
    a=faces.ravel()
    b=np.roll(faces,1,axis=1).ravel()
    d=v[b]-v[a]
    angle=np.einsum('ij,ij->i',n[b]-n[a],d)/np.maximum(np.linalg.norm(d,axis=1),1.e-8)
    idx=np.r_[a,b]
    bend=np.bincount(idx,np.tile(angle,2),minlength=len(v))/np.maximum(1,np.bincount(idx,minlength=len(v)))
    bend=np.clip(bend,-.55,.47)[:,None]
    response=np.array([.07,.23,.26,.12,.32,.13,0,.16,.136,.08,.043,.11,.16,.18,.12,.16])[kind,None]
    return 1+response*bend*np.where(bend<0,[1.19,1.,.84],[1.,.94,.82])

def bake(b,name,reach,samples):
    """Blender triangulation, normals, material slots and packed UV pigments."""
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata([zup(p) for p in b.p],[],b.f)
    mesh.update()
    total=len(b.p);loops=len(mesh.loops)
    mesh.polygons.foreach_set('use_smooth',np.ones(len(mesh.polygons),bool))
    mesh.calc_loop_triangles()
    verts=np.empty(total*3,'f');norm=np.empty_like(verts)
    mesh.vertices.foreach_get('co',verts)
    mesh.vertices.foreach_get('normal',norm)
    v=verts.reshape(-1,3)[:,(0,2,1)].copy();v[:,2]*=-1
    n=norm.reshape(-1,3)[:,(0,2,1)].copy();n[:,2]*=-1
    n=seam_normals(v,n)
    occlusion=ambient(b.p,n,b.f,reach,samples)
    tint=edge_tint(v,n,np.asarray(b.f),np.asarray(b.kind))
    c=np.clip(np.array(b.c)*occlusion*tint,0,255).round().astype('u1')
    pigment=mesh.color_attributes.new(name='Pigment',type='BYTE_COLOR',domain='POINT')
    pigment.data.foreach_set('color_srgb',np.column_stack((c/255.,np.ones(total))).astype('f').ravel())
    uv=np.array(b.uv,dtype='f')
    mapping=np.empty(loops,dtype=np.int32)
    mesh.loops.foreach_get('vertex_index',mapping)
    mesh.uv_layers.new(name='Surface').data.foreach_set('uv',uv[mapping].ravel())
    kinds=np.array(b.kind,dtype='u1')
    if b.lod==0:
        slots=np.unique(kinds).tolist()
        for k in slots:mesh.materials.append(material(k))
        mesh.polygons.foreach_set('material_index',np.searchsorted(slots,kinds[np.array(b.f)[:,0]]).astype('i'))
        mesh.normals_split_custom_set_from_vertices([zup(row) for row in n])
    tris=np.empty(len(mesh.loop_triangles)*3,np.int32)
    mesh.loop_triangles.foreach_get('vertices',tris)
    assert np.isfinite(v).all() and np.isfinite(n).all() and np.isfinite(uv).all() and len(tris)>0,name
    return mesh,(v,n,c,kinds,uv,tris)

def delta(arr):
    # Smooth runs dominate on lofts. Fold negative differences, then lay
    # out individual byte planes before DEFLATE. All resets are per part.
    a=arr.astype(np.int32)
    d=np.diff(a,axis=0,prepend=np.zeros_like(a[:1]))
    d=d.astype(arr.dtype).astype(np.int32)
    z=((d<<1)^(d>>31)).astype(arr.dtype.newbyteorder('<'))
    return z.reshape(len(a),-1).view(np.uint8).T.copy().tobytes()

def pack_geometry(data):
    v,n,col,kinds,uv,tris=data
    low=v.min(axis=0);step=np.maximum(v.max(axis=0)-low,1.e-8)/65535
    pos=np.rint((v-low)/step).astype('<u2')
    normal=np.rint(np.clip(n,-1,1)*127).astype('i1')
    assert np.abs(uv).max()<32
    coords=np.rint(uv*1024).astype('<i2')
    blob=b''.join((delta(pos.astype('<i2')),delta(normal),delta(col.view('i1')),kinds.tobytes(),delta(coords),delta(tris)))
    return [len(pos),len(tris),low.tolist(),step.tolist()],blob

class Book:
    """Linked, pivoted Blender parts and a geometry-only runtime library.
    Offline files retain materials, linked instances, pivots and animations.
    Browser poses run on game time and share pre-uploaded GPU geometry."""
    def __init__(self,name,fast=False):
        self.name=name;self.fast=fast;self.meta={};self.blobs=[];self.meshes={}
        self.counts=[0,0,0];self.objects={};self.total=0
        self.started=time.monotonic()
        bpy.ops.wm.read_factory_settings(use_empty=True)
        MATS.clear()
        self.scene=bpy.context.scene
        self.scene.unit_settings.system='METRIC'
        self.scene.render.fps=30
        self.scene.frame_end=120
        self.scene.view_settings.view_transform='AgX'
        self.collection=bpy.data.collections.new(name.title())
        self.scene.collection.children.link(self.collection)
        OUT.mkdir(parents=True,exist_ok=True)
    def part(self,name,build,ao=0,samples=12):
        assert name not in self.meshes,name
        for lod in range(3):
            b=Sculpt(lod);build(b)
            if not b.p:continue
            geometry,data=bake(b,name,ao,0 if self.fast else [samples,6,3][lod])
            self.counts[lod]+=len(data[-1])//3
            meta,blob=pack_geometry(data)
            self.meta[name+str(lod)]=[self.total,*meta];self.blobs.append(blob);self.total+=len(blob)
            if lod==0:self.meshes[name]=geometry
            else:bpy.data.meshes.remove(geometry)
        print(f'{time.monotonic()-self.started:6.1f}s',name,len(self.meshes[name].vertices),flush=True)
    def link(self,name=None,parent=None,p=(0,0,0),scale=1,rot=(0,0,0),label=None):
        obj=bpy.data.objects.new(label or name,self.meshes[name] if name else None)
        self.collection.objects.link(obj)
        if not name:
            obj.empty_display_type='PLAIN_AXES';obj.empty_display_size=.18
        obj.location=zup(p);obj.rotation_euler=zup(rot)
        sx,sy,sz=(scale,)*3 if isinstance(scale,(int,float)) else scale
        obj.scale=(sx,sz,sy)
        if parent:obj.parent=parent
        self.objects[obj.name]=obj
        return obj
    def motion(self,obj,axis,amp,phase=0,cycles=1):
        path='rotation_euler'
        idx=[0,2,1][axis];base=obj.rotation_euler[idx]
        for j in range(17):
            obj.rotation_euler[idx]=base+amp*(1 if axis!=2 else -1)*sin(phase+cycles*j*pi/8)
            obj.keyframe_insert(data_path=path,index=idx,frame=1+120*j/16)
    def save(self,look=(0,0,0),view=(10,3,15),light=10,glb=True,finish=None):
        if self.meta:
            manifest=json.dumps(self.meta,separators=(',',':')).encode('ascii')
            raw=b'YJ01'+struct.pack('<I',len(manifest))+manifest+b''.join(self.blobs)
            packed=gzip.compress(raw,compresslevel=8,mtime=0)
            (ASSETS/(self.name+'.mesh')).write_bytes(packed)
            print(self.name,self.counts,'triangles,',len(packed),'packed bytes',flush=True)
        if self.fast:return
        sc=self.scene;sc.frame_set(1)
        world=bpy.data.worlds.new('Jade evening');world.use_nodes=True
        world.node_tree.nodes['Background'].inputs['Color'].default_value=(.085,.124,.198,1)
        world.node_tree.nodes['Background'].inputs['Strength'].default_value=.52
        sc.world=world
        studio=bpy.data.collections.new('Studio')
        sc.collection.children.link(studio)
        def aim(data,location):
            obj=bpy.data.objects.new(data.name,data);studio.objects.link(obj)
            obj.location=zup(location)
            obj.rotation_euler=(Vector(zup(look))-obj.location).to_track_quat('-Z','Y').to_euler()
            obj.hide_set(True)
            return obj
        sc.camera=aim(bpy.data.cameras.new('Portrait'),view)
        sc.camera.data.lens=48
        sc.camera.data.clip_end=12000
        for pos,tint,energy,w in [((.46,.69,.68),(1,.78,.58),17,.62),((-.47,.62,-.42),(.48,.82,1),24,.47),((-.68,.1,.78),(.57,.79,1),8,.81)]:
            lamp=bpy.data.lights.new('Softbox','AREA')
            lamp.color=tint;lamp.energy=energy*light*light;lamp.size=light*w
            aim(lamp,Vector(look)+Vector(pos)*light)
        sc.render.resolution_x=1920;sc.render.resolution_y=1080
        sc.render.resolution_percentage=100
        for screen in bpy.data.screens:
            for area in screen.areas:
                if area.type!='VIEW_3D':continue
                space=area.spaces.active;space.overlay.show_overlays=False
                space.shading.color_type='VERTEX'
                if self.name in ('portrait','robes','immortal','relics'):
                    space.shading.type='MATERIAL'
                    space.shading.studio_light='studio.exr'
                    space.shading.studiolight_background_alpha=0.23
                    space.shading.studiolight_background_blur=0.85
                    space.shading.studiolight_intensity=1.4
                    space.shading.studiolight_rotate_z=-.43
                    space.shading.use_scene_world=False;space.shading.use_scene_lights=False
                space.shading.show_object_outline=False
                space.shading.cavity_valley_factor=.58;space.shading.cavity_ridge_factor=.27
                space.shading.show_cavity=True;space.shading.cavity_type='BOTH'
                space.shading.show_specular_highlight=True
                space.clip_end=18000;space.clip_start=.001*light
                sp=space.region_3d
                sp.view_rotation=sc.camera.rotation_euler.to_quaternion()
                sp.view_distance=(Vector(look)-Vector(view)).length*.76
                sp.view_location=zup(look)
        if finish:finish(sc,studio)
        bpy.context.preferences.filepaths.save_version=0
        bpy.ops.wm.save_as_mainfile(filepath=str(OUT/(self.name+'.blend')),compress=True)
        if glb:
            # glTF uses the AO-tinted vertex paint and per-material PBR
            # values. Relief is supplied separately in the game and .blend.
            for m in MATS.values():
                nodes=m.node_tree.nodes
                for node in list(nodes):
                    if node.type=='NORMAL_MAP':nodes.remove(node)
            bpy.ops.export_scene.gltf(filepath=str(OUT/(self.name+'.glb')),export_format='GLB',
               export_vertex_color='ACTIVE',export_materials='EXPORT',export_cameras=False,export_animations=True,
               export_lights=False,export_yup=True,export_copyright='Yujian Lingxiao')


def skeleton(f,name,length,count,width=.1):
    """Metre-spaced controls along a continuous spine facing local +Z."""
    bones=bpy.data.armatures.new(name)
    rig=bpy.data.objects.new(name,bones);f.collection.objects.link(rig)
    bpy.context.view_layer.objects.active=rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    last=None
    for i in range(count):
        b=bones.edit_bones.new(f'Vertebra.{i:02d}')
        b.head=(0,i*length/count,0);b.tail=(0,(i+1)*length/count,0)
        b.head_radius=b.tail_radius=width
        if last:b.parent=last;b.use_connect=True
        last=b
    bpy.ops.object.mode_set(mode='OBJECT')
    rig.select_set(False)
    return rig

def skin(obj,rig,length):
    count=len(rig.data.bones)
    groups=[obj.vertex_groups.new(name=b.name) for b in rig.data.bones]
    for v in obj.data.vertices:
        t=clamp(v.co.y/length*count-.5,0,count-1)
        i=int(t)
        groups[i].add([v.index],1-(t-i),'REPLACE')
        if t>i:groups[i+1].add([v.index],t-i,'REPLACE')
    mod=obj.modifiers.new(name='Axial wave',type='ARMATURE')
    mod.object=rig

def mount(obj,rig,i):
    bpy.context.view_layer.update()
    bind=obj.matrix_world.copy()
    obj.parent=rig;obj.parent_type='BONE'
    obj.parent_bone=rig.data.bones[i].name
    bpy.context.view_layer.update()
    obj.matrix_world=bind
