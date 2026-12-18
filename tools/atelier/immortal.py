"""Assemble the editable character in Blender using the game's actual poses.
After the offline build and performance.py, run build.py -- immortal.
The browser continues to evaluate IK, cloth constraints and wind in real time.
"""
from sculpt import *
# Conversions distinguish Y-up game joints facing -Z from the original
# Y-up surface coordinates facing +Z. This keeps mirrored sleeves, feet
# and local finger axes in exactly the same order as the runtime.
JOINT=Matrix(((-1,0,0,0),(0,0,1,0),(0,1,0,0),(0,0,0,1)))
SURFACE=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))

def load_parts(f,names):
    for source in ['robes','relics']:
        with bpy.data.libraries.load(str(OUT/(source+'.blend'))) as (src,dst):
            dst.meshes=[name for name in src.meshes if name in names]
        for mesh in dst.meshes:
            f.meshes[mesh.name]=mesh
            if mesh.shape_keys:mesh.shape_keys.animation_data_clear()
    missing=names-f.meshes.keys()
    if missing:raise ValueError(str(missing))

def lightning_wing(m):
    m=m.copy()
    p=m.color_attributes['Pigment']
    c=np.empty((len(m.vertices),4),'f')
    p.data.foreach_get('color_srgb',c.ravel())
    r,g,b=c[:,:3].T
    selection=np.clip((g-r-.012)*6.1,0,1)[:,None]
    lapis=np.stack((.26*g+.48*r,.56*g+.3*r,1.03*g+.13*b),axis=1)
    c[:,:3]+=selection*(lapis-c[:,:3])
    p.data.foreach_set('color_srgb',c.clip(0,1).ravel())
    return m

def rig(f,clip):
    nodes=clip['nodes'];frames=clip['frames'];objects=[]
    load_parts(f,{n['part'] for n in nodes if n['part']})
    for idx,n in enumerate(nodes):
        part=n['part'];up=n['up']
        obj=f.link(part,objects[up] if up>=0 else None,label=n['label'])
        if n['branch']=='Thunder' and part:obj.data=lightning_wing(obj.data)
        if not part:obj.empty_display_size=.039
        obj.rotation_mode='QUATERNION'
        objects.append(obj)
        basis=SURFACE if part else JOINT
        parent=SURFACE if up>=0 and nodes[up]['part'] else JOINT
        changes=[]
        for frame in frames:
            row=frame['local'][idx]
            scale=Vector(row[7:])
            if n['label']=='Wind':scale.x=-abs(scale.x)
            matrix=Matrix.LocRotScale(Vector(row[:3]),Quaternion([row[6],*row[3:6]]),scale)
            tr,q,s=(parent@matrix@basis.transposed()).decompose()
            if changes and changes[-1][1].dot(q)<0:q.negate()
            changes.append((tr,q,s))
        for i,prop in enumerate(('location','rotation_quaternion','scale')):
            if max((a[i]-changes[0][i]).magnitude for a in changes)<1.e-6:
                setattr(obj,prop,changes[0][i])
                continue
            for number,row in enumerate(changes,1):
                setattr(obj,prop,row[i])
                obj.keyframe_insert(data_path=prop,frame=number)
        if part=='lid':
            blink=obj.data.shape_keys.key_blocks['Blink']
            for number,frame in enumerate(frames,1):
                blink.value=frame['blink']
                blink.keyframe_insert(data_path='value',frame=number)
    return objects

def wrinkle(obj,part,frames):
    # Use independent shape keys for flutter, arm clearance and oncoming
    # wind. These remain editable even after changing the joint performance.
    mesh=obj.data
    pts=np.empty((len(mesh.vertices),3),'f')
    mesh.vertices.foreach_get('co',pts.ravel())
    x,z,y=pts.T;z=-z
    def sat(v):return np.clip(v,0,1)
    def step(a,b,v):
        t=sat((v-a)/(b-a))
        return t*t*(3.-2.*t)
    def key(label,x,y,z,weight):
        r=obj.shape_key_add(name=label,from_mix=False)
        r.slider_min=-1.5;r.slider_max=1.5
        array=pts.copy()
        array[:,0]+=x;array[:,1]-=z;array[:,2]+=y
        r.data.foreach_set('co',array.ravel())
        for number,frame in enumerate(frames,1):
            r.value=weight((number-1)/30,frame)
            r.keyframe_insert(data_path='value',frame=number)
    if not mesh.shape_keys:obj.shape_key_add(name='Rest')
    gust=lambda t,f:f['wind']
    if part in ('visage','brow','lid','eye'):
        # Match the game's shared expression displacement across the skin,
        # lid margin and groom. All keys remain independently editable.
        u=np.abs(x)*1000;v=y*1000
        mask=step(.037,.066,z)*(1-step(54,68,u))*(1-step(155,163,v))
        def pad(a,b,w,h):return mask*np.exp(-((u-a)/w)**2-((v-b)/h)**2)*.001
        mouth=pad(21,57,10,9.5);cheek=pad(36,89,17,17);arch=pad(22,138,16,9)
        if part=='visage':
            key('Soft smile',np.sign(x)*mouth*.72,mouth*1.53+cheek*.76,
                cheek*.49-mouth*.84,lambda t,f:f['expression'][0])
            key('Breathing',0,-.00047*mask*(1-step(23,63,v)),0,lambda t,f:f['expression'][2])
        key('Focus',-.81*arch*np.sign(x),-1.83*arch-.38*mouth,.36*arch,lambda t,f:f['expression'][1])
        key('Forehead',0,-arch,0,lambda t,f:f['expression'][3])
    elif part=='lengths':
        d=sat((.118-y)*1.3)
        phase=y*9+x*6
        key('Breeze',.04*d*np.cos(phase),.02*d*np.sin(phase),.058*d*d*np.cos(phase),
            lambda t,f:sin(3.18*t))
        key('Return',.043*d*np.sin(phase),-.02*d*np.cos(phase),-.058*d*d*np.sin(phase),
            lambda t,f:cos(3.18*t))
        key('Lift',0,d*d*.38,-d*d*.66,gust)
        key('Hand clearance',0,0,-step(.078,.39,-y)*np.clip(z+.337,0,1),
            lambda t,f:1.-max(f['wing'],f['action']))
    elif part=='drape':
        d=step(.066,.62,-y)
        key('Sway',.027*d,.045*d*d,-.048*d,lambda t,f:sin(4.34*t))
        key('Slipstream',.058*d,.113*d*d,-.222*d,gust)
    elif part in ('mantle','skirt','stole'):
        d=step(.05,.91,1.06-y)
        rear=1.-step(-.24,.19,z)
        phase=8*x-6*z-7*d
        key('Pleat A',.034*d*np.sin(phase),.019*d*np.cos(phase),
            .033*d*np.sin(phase-1),lambda t,f:sin(4.21*t))
        key('Pleat B',.034*d*np.cos(phase),-.019*d*np.sin(phase),
            .033*d*np.cos(phase-1),lambda t,f:cos(4.21*t))
        key('Billow',.047*x*d,.26*rear*rear*d,-.619*d*rear,gust)
    elif part=='span':
        d=step(.28,2.66,np.hypot(x,y))
        key('Feather bend',-.118*d*y,.118*d*x,.101*d,lambda t,f:sin(f['beat']-1.72))

def presentation(sc,studio):
    def lens(name,frame,eye,aim,mm=56):
        cam=bpy.data.cameras.new(name)
        obj=bpy.data.objects.new(name,cam);studio.objects.link(obj)
        cam.lens=mm;cam.clip_start=.01
        obj.location=zup(eye)
        obj.rotation_euler=(Vector(zup(aim))-obj.location).to_track_quat('-Z','Y').to_euler()
        obj.hide_set(True)
        sc.timeline_markers.new(name,frame=frame).camera=obj
        return obj
    portrait=lens('01  清砚 · 眉目',1,(.653,1.685,1.68),(0,1.578,0),62)
    lens('02  御剑 · 掐诀',45,(-1.1,1.51,2.97),(0,1.289,0))
    lens('03  巨剑 · 引势',123,(2.674,1.62,7.182),(0,.978,.38))
    lens('04  风雷 · 展翼',199,(.49,2.07,13.17),(0,1.61,0),49)
    lens('05  风雷 · 双羽',242,(-1.74,1.83,-13.078),(0,1.78,-.15),46)
    lens('06  收势 · 还剑',274,(3.42,1.86,6.54),(0,.938,.441))
    sc.camera=portrait
    sc.render.engine='CYCLES'
    sc.cycles.samples=32
    sc.cycles.use_denoising=True
    sc.render.image_settings.file_format='PNG'
    sc.frame_set(1)
def assemble(f):
    clip=json.loads((OUT/'performance.json').read_text('utf8'))
    f.scene.frame_end=len(clip['frames'])
    objects=rig(f,clip)
    for obj,n in zip(objects,clip['nodes']):
        part=n['part']
        if part in ('lengths','drape','mantle','skirt','stole','span','visage','brow','lid','eye'):
            if obj.data.users>1:obj.data=obj.data.copy()
            wrinkle(obj,part,clip['frames'])
    f.save((0,1.054,0),(.89,1.258,5.09),2.41,finish=presentation)
