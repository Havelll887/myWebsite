"""Small seamless swatches for the GLB. No render-only procedural nodes."""
import bpy
import numpy as np

TAU = 2*np.pi


def surface(kind):
    """Return dye, relief and response to grazing light for a metre-scaled UV tile."""
    w,h = (512,256) if kind=='Ash' else (192,192)
    rng = np.random.default_rng(14)
    y,x = np.mgrid[:h,:w]
    x,y = x*(TAU/w),y*(TAU/h)
    fibre = rng.standard_normal((h,w))
    if kind=='Ash':
        # Latewood lines ripple around the eye of a knot. Short vessels follow
        # those lines, rather than a screen-space noise overlay.
        knot = np.exp(8*(np.cos(x-2)-1)+10*(np.cos(y-3.8)-1))
        v = y+.08*np.sin(2*x+y)+.038*np.sin(3*x-2*y)+.021*np.sin(5*x+3*y)
        v += .39*knot*np.sin(3*y-11.4)
        ring = 15*v+.69*np.sin(5*v+x)+.15*np.sin(37*v)
        ridge = (.5+.5*np.cos(ring))**8
        pore = (.5+.5*np.sin(77*v+.59*np.cos(14*x-y)))**5
        ray = .047*np.cos(5*v)+.038*np.sin(10*v+.7*np.cos(2*x))
        grain = .938+ray-.138*ridge-.063*pore-.13*knot+.013*fibre
        return grain,ray-.18*ridge-.07*pore-.08*knot+.008*fibre,.49

    # Broad slubs and the over-under weave stay distinct after mipmapping.
    u = 22*x+.26*np.sin(3*x+y)+.14*np.cos(6*y)
    v = 22*y+.21*np.cos(4*y-2*x)+.11*np.sin(5*x+y)
    cross = np.cos(.5*u)*np.cos(.5*v)
    warp = (.5+.5*np.cos(u))**.45
    weft = (.5+.5*np.cos(v))**.45
    yarn = (warp+weft)*.5+cross*(warp-weft)*.38
    slub = .033*np.sin(11*x+np.sin(4*y))+.027*np.sin(6*y+np.sin(x))
    if kind=='Twill':
        # The zig-zag courses follow the length of both folded throws.
        rib = np.cos(18*y+6*np.arccos(np.cos(3*x)))
        pile = .38*yarn+.22*rib+.085*np.cos(3*x)
        return .843+.21*pile+slub+.026*fibre,pile+.035*fibre,.35
    return .768+.24*yarn+slub+.043*cross+.035*fibre,yarn+.04*fibre,.39


def image_node(mat,name,pixels,data=False):
    h,w = pixels.shape[:2]
    image = bpy.data.images.new(name,w,h,alpha=False)
    if data:
        image.colorspace_settings.name = 'Non-Color'
    rgba = np.ones((h,w,4),dtype='f')
    rgba[:,:,:3] = pixels
    image.pixels.foreach_set(rgba.ravel())
    image.pack()
    node = mat.node_tree.nodes.new('ShaderNodeTexImage')
    node.image = image
    return node


def finish(name,rough,metal=0):
    mat = bpy.data.materials.new('East'+name)
    mat.use_nodes = True
    mat.use_backface_culling = name in ('Satin','Ash')
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (1,1,1,1)
    shader.inputs['Roughness'].default_value = rough
    shader.inputs['Metallic'].default_value = metal
    if name in ('Ash','Linen','Twill'):
        dye,h,strength = surface(name)
        tex = image_node(mat,mat.name,np.clip(dye,.51,1)[:,:,None])
        mat.node_tree.links.new(tex.outputs[0],shader.inputs['Base Color'])
        # Central differences wrap at the four edges. The normal map uses the
        # glTF +Y convention, so no renderer-specific shader patches are needed.
        slope = [(np.roll(h,1,a)-np.roll(h,-1,a))*strength for a in (1,0)]
        xyz = np.stack((*slope,np.ones_like(h)),-1)
        xyz /= np.linalg.norm(xyz,axis=-1,keepdims=True)
        normal = image_node(mat,mat.name+'Normal',.5+.5*xyz,True)
        decoder = mat.node_tree.nodes.new('ShaderNodeNormalMap')
        mat.node_tree.links.new(normal.outputs[0],decoder.inputs['Color'])
        mat.node_tree.links.new(decoder.outputs[0],shader.inputs['Normal'])
    return mat
