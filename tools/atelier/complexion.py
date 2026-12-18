"""Stretch-free colour registration. The same projected landmark coordinates
are baked into each moving lid, the orbital rim, face and corneal surface."""
from sculpt import *
def uv_face(x,y):
    a=abs(x)
    # Measured on qingyan.png. Place the chin, lip seam, tip, alae, lid
    # margins and brow arch separately. Leave the profile entirely sculpted.
    h=[(3,1210),(12,1163),(27,1085),(40,1014),(51.65,939),(60,885),
       (70,802),(74.2,774),(82,724),(99,618),(118,499),(124,461),
       (127.6,439),(134.7,394),(160,226),(177,111),(193,11)]
    eyes=bell((y-123)/21)
    px=633.7-3.4*eyes+x*(6.19+.16*bell((y-77)/14)*bell(a/22)-.312*smooth(46,67,a))
    px+=eyes*(.49-.064*x)
    py=sections(h,y)[0]+.52*eyes*x/37
    return px/1254,1-py/1254
def shade_skin(f):
    if f.fast:return
    img=bpy.data.images.load(str(ASSETS/'qingyan.png'),check_existing=True)
    img.colorspace_settings.name='sRGB'
    if not img.packed_file:img.pack()
    w,h=img.size
    pixel=np.empty(w*h*4,'f')
    img.pixels.foreach_get(pixel)
    for name in ('visage','eye','lid','brow'):
        m=f.meshes[name]
        slot=m.materials[0]
        e=name=='eye'
        sk=name in ('visage','eye','lid')
        m.materials[0]=mat=slot.copy()
        graph=mat.node_tree
        n=graph.nodes.new;link=graph.links.new
        bs=next(node for node in graph.nodes if node.type=='BSDF_PRINCIPLED')
        for node in list(graph.nodes):
            if node.type not in ('BSDF_PRINCIPLED','OUTPUT_MATERIAL','VERTEX_COLOR'):graph.nodes.remove(node)
        mat.name='Pigment / '+name
        bs.inputs['Metallic'].default_value=.0
        bs.inputs['Roughness'].default_value=.329 if e else .55
        if name=='brow':continue
        bs.inputs['Subsurface Weight'].default_value=.037 if e else .105
        bs.inputs['Subsurface Scale'].default_value=.0021
        if e:
            bs.inputs['Coat Weight'].default_value=.024
            bs.inputs['Coat Roughness'].default_value=.191
            bs.inputs['Specular IOR Level'].default_value=.08
        if not sk:continue
        pos=np.empty(len(m.vertices)*3,'f');m.vertices.foreach_get('co',pos)
        x,d,y=pos.reshape(-1,3).T*1000
        z=-d;a=np.abs(x)
        def ramp(l,h,x):
            t=np.clip((x-l)/(h-l),0,1)
            return t*t*(3-2*t)
        # Propagate the registered UV to the solid-mode fallback colours.
        m.update()
        uv=np.empty((len(m.loops),2),'f')
        m.uv_layers[0].data.foreach_get('uv',uv.ravel())
        ids=np.empty(len(m.loops),'i')
        m.loops.foreach_get('vertex_index',ids)
        rows=np.zeros((len(x),2),'f');rows[ids]=uv
        u,v=rows.T
        cover=ramp(17,57,z)*(1-ramp(54,66,a))*(1-ramp(164,186,y))*ramp(4,19,y)
        cover*=.962
        base=np.empty((len(x),4),'f');m.color_attributes['Pigment'].data.foreach_get('color_srgb',base.ravel())
        if name=='lid':cover=np.where(base[:,0]<.8,0.,cover)
        m.color_attributes.new(name='Foundation',type='BYTE_COLOR',domain='POINT').data.foreach_set('color_srgb',base.ravel())
        m.color_attributes.new(name='Blend',type='BYTE_COLOR',domain='POINT').data.foreach_set('color',np.repeat(cover[:,None],4,axis=1).astype('f').ravel())
        sampled=pixel.reshape(h,w,4)[np.clip((v*h).astype(int),0,h-1),np.clip((u*w).astype(int),0,w-1)]
        base[:,:3]+=cover[:,None]*(sampled[:,:3]-base[:,:3])
        base[:,:3]*=1-.14*ramp(146,180,y[:,None])
        m.color_attributes['Pigment'].data.foreach_set('color_srgb',np.clip(base,0,1).ravel())
        m.color_attributes.active_color_index=0
        m.color_attributes.render_color_index=0
        tex=n('ShaderNodeTexImage');tex.image=img;tex.location=(-624,230)
        a=n('ShaderNodeVertexColor');a.layer_name='Foundation';a.location=(-652,476)
        k=n('ShaderNodeVertexColor');k.layer_name='Blend';k.location=(-632,626)
        mix=n('ShaderNodeMixRGB');mix.location=(-291,457)
        for src,i in [(k,0),(a,1),(tex,2)]:link(src.outputs[0],mix.inputs[i])
        link(mix.outputs[0],bs.inputs['Base Color'])
        if not e:
            bump=n('ShaderNodeBump');bump.location=(-285,-130)
            bump.inputs['Strength'].default_value=.146;bump.inputs['Distance'].default_value=.00032
            link(tex.outputs['Color'],bump.inputs['Height']);link(bump.outputs[0],bs.inputs['Normal'])
