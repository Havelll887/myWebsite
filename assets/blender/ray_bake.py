"""UV layout, relief transfer, ambient bake and armature for ray.py."""
import bpy
import numpy as np
import os, struct, zlib
from math import pi, sin, cos, atan2, hypot
from pathlib import Path
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from types import SimpleNamespace

folder=Path(__file__).resolve().parent
web=folder.parent.parent/'public/models'
size=1536
pad=4

def xyz(v):
    return v[0],-v[2],v[1]

def png(path,pixels):
    def chunk(name,data):
        return struct.pack('>I',len(data))+name+data+struct.pack('>I',zlib.crc32(name+data))
    raw=b''.join(b'\x00'+row.tobytes() for row in pixels[::-1])
    path.write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>2I5B',size,size,8,2,0,0,0))
                     +chunk(b'IDAT',zlib.compress(raw,8))+chunk(b'IEND',b''))

def quads(h,w,loop,close):
    for i in range(h-1+close):
        for j in range(w-1+loop):
            a=i*w; b=((i+1)%h)*w; k=(j+1)%w
            yield a+j,a+k,b+k,b+j

def sample(grid,uv,loop,close,cubic=False):
    # Tensor product Catmull-Rom patches. Wrap the circular seams.
    h,w=grid.shape[:2]
    def weights(f,n,wrap):
        x=f*(n-1+wrap)
        base=np.floor(x).astype(int)
        t=x-base
        if grid.ndim>2:t=t[...,None]
        if cubic:
            coeff=[-.5*t*(1-t)**2,1-2.5*t*t+1.5*t**3,.5*t+2*t*t-1.5*t**3,.5*t*t*(t-1)]
        else:coeff=[1-t,t]
        for i,v in enumerate(coeff):
            k=base+i-int(cubic)
            yield (k%n if wrap else np.clip(k,0,n-1)),v
    u,v=uv
    return sum(k*l*grid[i,j] for i,k in weights(v,h,close) for j,l in weights(u,w,loop))

def unit(a):
    return a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-8)

def relief(p,high):
    # Project the denser surface displacement onto the game cage normals
    # before resolving fine creases in tangent space on the shared UV chart.
    h,w=p.grid.shape[:2]
    H,W=(h-1)*4+1,w*4 if p.loop else (w-1)*4+1
    v,u=np.mgrid[0:H,0:W]/np.array([H-1,W-1+p.loop])[:,None,None]
    low=sample(p.grid,(u,v),p.loop,False)
    fine=sample(p.grid,(u,v),p.loop,False,True)
    dv,du=np.gradient(low,axis=(0,1))
    normal=unit(np.cross(du,dv))
    crease=0
    if p.kind=='fabric':
        crease=.00065*np.sin(22*u+7*v)*np.sin(54*u-2*v)*np.sin(v*pi)
        if p.label=='Bell sleeve':
            crease+=.0013*np.exp(-((v-.39-.038*np.sin(14*u))/.04)**2)*np.sin(18*u)
    if p.label=='Storm brim':
        for x,y,r in [(.17,.77,.019),(.803,.56,.016),(.53,.37,.01),(.234,.31,.007)]:
            crease-=.0034*np.exp(-(((u-x)*5)**2+(v-y)**2)/r**2)
    fine+=normal*np.asarray(crease)[...,None]
    mesh=bpy.data.meshes.new(p.label+' master')
    mesh.from_pydata(fine.reshape(-1,3),[],list(quads(H,W,p.loop,False)))
    obj=bpy.data.objects.new(mesh.name,mesh)
    high.objects.link(obj)
    return np.sum((fine-low)*normal,axis=2)

class Workshop:
    def __init__(self):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.context.preferences.filepaths.save_version=0
        self.scene=bpy.context.scene
        self.charts=[]
        self.high=bpy.data.collections.new('01 | Relief masters • 4x')
        self.scene.collection.children.link(self.high)
        self.high.hide_render=self.high.hide_viewport=True
        self.rng=np.random.default_rng(7025)
        self.atlas={name:np.zeros((size,size,3),np.uint8) for name in ['paint','normal','light']}

    @staticmethod
    def finish_id(label,bone,col,kind):
        # Exact surface classes stay on the vertices so hardware smaller
        # than one atlas texel retains its material even at distant mips.
        if kind=='eye':return 1
        if kind=='lamp':return 2
        if kind=='face':return 3
        if kind=='fabric':return 4
        if label in ('Sabatons','Gaiter'):return 5
        if kind=='enamel':return 6
        if label in ('Tread','Lug','Visor seal'):return 7
        if kind=='lining' or col in ('693f32','51433a','774534','b99060'):return 8
        if col in ('dd9956','ffce82','bf7e43','ffd275') or kind=='bronze':return 9
        if col in ('a86938','99572e','77452c','876340','b36425'):return 10
        if col=='797480':return 11
        return 12

    def add(self,label,bone,col,kind,rows,loop,close,detail):
        grid=np.array([[xyz(p) for p in row] for row in rows])
        h,w=grid.shape[:2]
        def extent(axis,wrap):
            values=np.linalg.norm((np.roll(grid,-1,axis)-grid if wrap else np.diff(grid,axis=axis)),axis=2)
            return np.mean(values.sum(axis=axis))
        self.charts.append(SimpleNamespace(label=label,bone=bone,finish=self.finish_id(label,bone,col,kind),grid=grid,loop=loop,close=close,
            faces=list(quads(h,w,loop,close)),rgb=np.array(list(bytes.fromhex(col))),kind=kind,
            detail=detail,width=extent(1,loop),height=extent(0,close)))

    def layout(self):
        for density in range(460,60,-5):
            x=y=height=0
            for p in self.charts:
                scale=density*(1.14 if p.detail>1 or p.kind in ('face','eye') else .73)
                p.w=max(6,int(scale*p.width))
                p.h=max(6,int(scale*p.height))
            for p in sorted(self.charts,key=lambda c:-c.h):
                if x+p.w+2*pad>size:
                    y+=height; height=x=0
                p.x=x+pad; p.y=y+pad
                x+=p.w+2*pad; height=max(height,p.h+2*pad)
                if x>size:break
            if y+height<=size and x<=size:
                print('Atlas',density,'texels/m',len(self.charts),'charts')
                return
        raise ValueError('UV atlas overflow')

    def paint(self,p,ao):
        w,h=p.w,p.h
        v,u=np.mgrid[0:h,0:w]/np.array([h-1,w-1])[:,None,None]
        def field(n):
            a=self.rng.standard_normal((max(2,h//n),max(2,w//n)))
            return sample(a,(u,v),p.loop,p.close)
        large=field(16); grain=field(2)
        wash=field(5)*.036+large*.049+grain*.017
        rgb=p.rgb*(1+wash[...,None])
        # Pigment is lighter over ridges. Worn enamel reveals a dark primer
        # and a narrower copper edge. Preserve a calm centre on small parts.
        edge=np.minimum(v,1-v)
        if not p.loop:edge=np.minimum(edge,np.minimum(u,1-u))
        depth=grain*.000075
        rough={'enamel':.31,'metal':.43,'bronze':.36,'fabric':.81,'lining':.91,
               'eye':.018,'lamp':.035,'face':.18,'inside':.59,'glass':.1}[p.kind]
        gloss={5:.64,6:.39,7:.94,8:.77,9:.24,10:.34,11:.20,12:.36}.get(p.finish,rough)+wash*.32
        shade=sample(ao,(u,v),p.loop,p.close)
        mask=.72+.09*large+.03*grain
        if p.finish==5:
            rgb=p.rgb*(1+.046*field(5)+.028*grain)[...,None]
            depth+=grain*.00018
        if p.kind in ('eye','lamp'):
            rgb=p.rgb+(np.array([255,247,162])-p.rgb)*np.exp(-((v-.49)/.34)**2)[...,None]
            shade[:]=1; gloss[:]=rough
        if p.kind=='face':
            rgb=p.rgb*(1+.36*v[...,None])
            gloss[:]=rough
        if p.finish in (6,9):
            patina=field(4)+.35*large+.31*grain+1.65*np.exp(-edge*22)
            worn=patina>1.99
            rgb=np.where(worn[...,None],np.where((patina>2.31)[...,None],[222,152,78],[108,67,46]),rgb)
            depth-=worn*.00062
            gloss+=.13*worn
        if p.kind=='fabric':
            rgb=(.69*p.rgb+.31*rgb)
            rgb*=1+.05*np.sin(8*u+v*1.2)[...,None]+.08*(v[...,None]-.48)
            if p.label=='Oilskin':
                stitch=((u<.022)|(u>.978))&(np.mod(v*48,1)<.44)
                rgb[stitch]*=.72
        if p.detail>1:
            depth+=sample(relief(p,self.high),(u,v),p.loop,False)
        dy,dx=np.gradient(depth)
        tangent=unit(np.stack([-dx*w/p.width,-dy*h/p.height,np.ones_like(dx)],axis=-1))
        maps={'paint':rgb,'light':np.stack([shade,gloss,mask],axis=-1)*255,'normal':(tangent+1)*127.5}
        for key,value in maps.items():
            if key=='light':value=np.rint(value/8)*8
            if key=='normal':value=np.rint(value/3)*3
            # Edge bleed for mipmaps and bilinear filtering.
            self.atlas[key][p.y-pad:p.y+h+pad,p.x-pad:p.x+w+pad]=np.pad(
                np.clip(value+.5,0,255).astype(np.uint8),((pad,pad),(pad,pad),(0,0)),mode='edge')

    def build(self,glass):
        parts=[p for p in self.charts if (p.kind=='glass')==glass]
        verts=[]; faces=[]; uv=[]
        mesh=bpy.data.meshes.new('Bell' if glass else 'Ray')
        obj=bpy.data.objects.new(mesh.name,mesh)
        self.scene.collection.objects.link(obj)
        for p in parts:
            p.start=len(verts)
            h,w=p.grid.shape[:2]
            verts.extend(p.grid.reshape(-1,3))
            faces.extend([tuple(p.start+i for i in face) for face in p.faces])
            for i in range(h-1+p.close):
                for j in range(w-1+p.loop):
                    for du,dv in [(0,0),(1,0),(1,1),(0,1)]:
                        uv.extend([(p.x+.5+(p.w-1)*(j+du)/(w-1+p.loop))/size,
                                   (p.y+.5+(p.h-1)*(i+dv)/(h-1+p.close))/size])
        mesh.from_pydata(verts,[],faces)
        mesh.update()
        finish=mesh.attributes.new('_finish','FLOAT','POINT')
        finish.data.foreach_set('value',[p.finish for p in parts for _ in range(p.grid.shape[0]*p.grid.shape[1])])
        mesh.shade_smooth()
        layer=mesh.uv_layers.new(name='Pigment')
        layer.data.foreach_set('uv',uv)
        print(mesh.name,len(verts),'vertices')
        tree=BVHTree.FromPolygons(verts,faces)
        rays=[]
        for i in range(12):
            z=(i+.5)/12; r=(1-z*z)**.5
            rays.append(Vector((r*cos(i*2.4),r*sin(i*2.4),z)))
        for p in parts:
            group=obj.vertex_groups.get(p.bone) or obj.vertex_groups.new(name=p.bone)
            h,w=p.grid.shape[:2]
            ids=range(p.start,p.start+h*w)
            if p.bone=='Cape':
                spine=obj.vertex_groups.get('Spine') or obj.vertex_groups.new(name='Spine')
                for i in ids:
                    amount=max(0,min(1,(.785-verts[i][2])/.32))
                    group.add([i],amount,'REPLACE')
                    spine.add([i],1-amount,'REPLACE')
            else:group.add(list(ids),1,'REPLACE')
            amb=[]
            for i in ids:
                vert=mesh.vertices[i]
                point=vert.co+.002*vert.normal
                q=vert.normal.to_track_quat('Z','Y')
                shade=0
                for ray in rays:
                    d=tree.ray_cast(point,q@ray,.132)[3]
                    if d is not None:shade+=1-d/.132
                amb.append(1-.74*shade/len(rays))
            self.paint(p,np.array(amb).reshape(h,w))
        return obj

    def check(self):
        def tree(patches,pivot=(0,0,0),angle=0):
            verts=[];faces=[]
            base=Vector(xyz(pivot)); rot=Matrix.Rotation(angle,3,'X')
            for p in patches:
                offset=len(verts)
                faces.extend([tuple(offset+i for i in face) for face in p.faces])
                for v in p.grid.reshape(-1,3):
                    point=Vector(v)
                    if p.bone=='Cape':
                        weight=max(0,min(1,(.785-point.z)/.32))
                        verts.append(point.lerp(base+rot@(point-base),weight))
                    else:verts.append(base+rot@(point-base))
            return BVHTree.FromPolygons(verts,faces)
        for swing in (0,.085,-.04):
            coat=tree([p for p in self.charts if p.bone=='Cape'],(0,.8,0),swing)
            for s,suffix in [(-1,'R'),(1,'L')]:
                parts=[p for p in self.charts if p.bone=='Arm'+suffix and p.label in {
                    'Forearm','Cuff piston','Palm','Thumb','Knuckle','Phalanx'}]
                for angle in np.linspace(-.79,.79,27):
                    arm=tree(parts,(s*.211,.799,.009),angle)
                    if coat.overlap(arm):raise ValueError(f'hand through cape: {s} {angle} {swing}')
        print('162 poses clear: forearms, wrists and fingers vs outer and lined cape')

    def rig(self,objects):
        arm=bpy.data.armatures.new('Surveyor')
        rig=bpy.data.objects.new('Armature',arm)
        self.scene.collection.objects.link(rig)
        bpy.context.view_layer.objects.active=rig
        bpy.ops.object.mode_set(mode='EDIT')
        def joint(name,p,parent='Spine'):
            b=arm.edit_bones.new(name)
            b.head=xyz(p);b.tail=b.head+Vector((0,.087,0))
            if parent:b.parent=arm.edit_bones[parent]
        joint('Spine',(0,0,0),None)
        joint('Head',(0,1.128,0))
        joint('Cape',(0,.8,0))
        for s,suffix in [(-1,'R'),(1,'L')]:
            joint('Eye'+suffix,(s*.094,1.155,.255),'Head')
            joint('Arm'+suffix,(s*.211,.799,.009))
            joint('Hip'+suffix,(s*.163,.478,0))
            joint('Boot'+suffix,(s*.163,.16,0),'Hip'+suffix)
        bpy.ops.object.mode_set(mode='OBJECT')
        for obj in objects:
            obj.parent=rig
            obj.modifiers.new('Skin','ARMATURE').object=rig
        rig.animation_data_create()
        for name,pace,frames in [('Walk',.56,32),('Run',1,20),('Turn',.15,26),('Idle',0,80)]:
            action=bpy.data.actions.new(name)
            action.use_fake_user=True
            rig.animation_data.action=action
            for f in range(0,frames+1,2):
                a=2*pi*f/frames; stride=sin(a)*pace
                breath=sin(a)*(1-pace); bounce=.006*(1+breath)+.029*pace*cos(a)**2
                turn=.37*sin(a) if name=='Turn' else 0
                def pose(name,x=0,y=0,z=0,dz=0):
                    b=rig.pose.bones[name]; b.rotation_mode='XYZ'
                    b.rotation_euler=(x,-z,y); b.location.z=dz
                    for key in ['rotation_euler','location']:b.keyframe_insert(key,frame=f+1,group=name)
                pose('Spine',y=.081*stride+turn,dz=bounce)
                pose('Head',.018*breath+.079*pace,.085*breath+turn*.43,-.051*stride)
                pose('Cape',.078*pace)
                for s,suffix in [(-1,'R'),(1,'L')]:
                    lift=pace*max(0,s*cos(a))
                    reach=.213*s*stride; drop=.318+bounce-.105*lift
                    pose('Arm'+suffix,.767*s*stride)
                    pose('Hip'+suffix,-atan2(reach,drop))
                    pose('Boot'+suffix,atan2(reach,drop)+.34*lift,dz=.318-hypot(reach,drop))
        self.scene.frame_start=1;self.scene.frame_end=81
        self.scene.frame_set(1)
        return rig

    def materials(self,body,glass):
        mat=bpy.data.materials.new('Ray • aged enamel and oilcloth')
        mat.use_nodes=True
        nodes=mat.node_tree.nodes;connect=mat.node_tree.links.new
        bsdf=nodes.get('Principled BSDF')
        for i,(name,pixels) in enumerate(self.atlas.items()):
            path=web/('ray-'+name+'.png')
            png(path,pixels)
            tex=nodes.new('ShaderNodeTexImage')
            tex.location=(-1000,400-i*400)
            tex.image=bpy.data.images.load(str(path))
            if name!='paint':tex.image.colorspace_settings.name='Non-Color'
            tex.image.pack()
            if name=='paint':color=tex
            if name=='normal':
                norm=nodes.new('ShaderNodeNormalMap')
                norm.location=(-520,0)
                connect(tex.outputs[0],norm.inputs['Color']);connect(norm.outputs[0],bsdf.inputs['Normal'])
            if name=='light':
                split=nodes.new('ShaderNodeSeparateColor');split.location=(-650,-350)
                connect(tex.outputs[0],split.inputs[0]);connect(split.outputs[1],bsdf.inputs['Roughness'])
                mix=nodes.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=.83
                mix.location=(-480,320)
                connect(color.outputs[0],mix.inputs[1]);connect(split.outputs[0],mix.inputs[2])
                connect(mix.outputs[0],bsdf.inputs['Base Color'])
                emit=nodes.new('ShaderNodeMath');emit.operation='LESS_THAN';emit.inputs[1].default_value=.08
                emit.location=(-430,-460)
                connect(split.outputs[1],emit.inputs[0])
                connect(emit.outputs[0],bsdf.inputs['Emission Strength'])
                connect(color.outputs[0],bsdf.inputs['Emission Color'])
        body.data.materials.append(mat)
        bell=bpy.data.materials.new('Blown glass')
        bell.use_nodes=True
        g=bell.node_tree.nodes.get('Principled BSDF')
        g.inputs['Alpha'].default_value=.21;g.inputs['Roughness'].default_value=.13
        glass.data.materials.append(bell)

    def separate_finishes(self,body):
        # Split the Blender authoring slots *after* the compact single-draw
        # game export. All share the same packed images and UV coordinates.
        base=body.data.materials[0]
        materials=[('Optic',0),('Beacon',0),('Obsidian visor',.22),('Waxed canvas',0),
            ('Boot leather',0),('Verdigris enamel',.32),('Rubber',0),('Hide and lining',0),
            ('Brass',.74),('Copper',.68),('Steel',.82),('Blackened steel',.55)]
        for idx,(label,metallic) in enumerate(materials):
            m=base.copy() if idx else base
            m.name='Ray • '+label
            m.node_tree.nodes.get('Principled BSDF').inputs['Metallic'].default_value=metallic
            if idx:body.data.materials.append(m)
        finish=body.data.attributes['_finish'].data
        for poly in body.data.polygons:
            poly.material_index=int(finish[poly.vertices[0]].value)-1

    def finish(self):
        self.check()
        self.layout()
        body=self.build(False);glass=self.build(True)
        self.materials(body,glass)
        rig=self.rig([body,glass])
        for obj in [body,glass,rig]:obj.select_set(True)
        bpy.ops.export_scene.gltf(filepath=str(web/'ray.glb'),export_format='GLB',use_selection=True,
            export_attributes=True,export_texcoords=True,export_materials='NONE',export_animations=False,export_rest_position_armature=True)
        bpy.ops.object.select_all(action='DESELECT')
        self.separate_finishes(body)
        bpy.context.view_layer.objects.active=body
        sc=self.scene
        sc.world=bpy.data.worlds.new('Dawn')
        sc.world.color=(.46,.33,.24)
        for pos,power,color in [((-3,-4,4),420,(1,.78,.5)),((2,-2,2),125,(.63,.78,1)),((1,2,3),490,(1,.72,.37))]:
            bpy.ops.object.light_add(type='AREA',location=pos)
            light=bpy.context.object
            light.data.energy=power;light.data.size=2.7;light.data.color=color
            light.rotation_euler=(Vector((0,0,.82))-light.location).to_track_quat('-Z','Y').to_euler()
        bpy.ops.object.camera_add(location=(1.47,-3.88,1.44))
        sc.camera=bpy.context.object
        sc.camera.rotation_euler=(Vector((0,0,.845))-sc.camera.location).to_track_quat('-Z','Y').to_euler()
        sc.camera.data.lens=76
        sc.render.engine='CYCLES';sc.cycles.samples=8
        sc.render.resolution_percentage=100;sc.render.resolution_x=sc.render.resolution_y=720
        bpy.ops.object.select_all(action='DESELECT')
        for area in bpy.context.screen.areas:
            if area.type=='VIEW_3D':
                view=area.spaces.active
                view.overlay.show_overlays=False
                view.region_3d.view_perspective='CAMERA'
                view.shading.color_type='TEXTURE'
        bpy.ops.wm.save_as_mainfile(filepath=str(folder/'ray.blend'),compress=True)
        if os.getenv('RAY_PREVIEW'):
            sc.render.filepath=os.environ['RAY_PREVIEW']
            bpy.ops.render.render(write_still=True)
