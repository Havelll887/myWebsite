"""Ink and flexible leaves for the portfolio. Run by cabin_east.py after geometry batching."""
import subprocess
from tempfile import TemporaryDirectory

review.mkdir(parents=True,exist_ok=True)
with TemporaryDirectory(dir=review) as tmp:
    atlas = Path(tmp)/'EastFolio.png'
    typeset = ['python',str(source.with_name('cabin_east_print.py'))]
    subprocess.run([*typeset,str(atlas)],check=True)
    subprocess.run([*typeset,str(target.with_name('cabin-east-en.png')),'--en'],check=True)
    texture = bpy.data.images.load(str(atlas))
    texture.pack()

paper_mat = bpy.data.materials.new('EastFolio')
paper_mat.use_nodes = True
paper_mat.use_backface_culling = True
tex = paper_mat.node_tree.nodes.new('ShaderNodeTexImage')
tex.image = texture
bsdf = paper_mat.node_tree.nodes.get('Principled BSDF')
bsdf.inputs['Roughness'].default_value = .84
paper_mat.node_tree.links.new(tex.outputs[0],bsdf.inputs['Base Color'])


def leaf(name,front,back,turn=None):
    # The two faces carry different drawings, and turn as one deforming mesh.
    verts,faces,uvs,bend = [],[],[],[]
    n,m = (30,6) if turn else (16,1)
    for reverse,idx in enumerate((front,back)):
        if idx is None:
            continue
        base=len(verts)
        cover = name=='EastCoverInk'
        for j in range(m+1):
            v=j/m
            for i in range(n+1):
                u=i/n
                s=1-u if cover else u
                x=.009+.368*s
                y=(v-.5)*.492
                curve=.0039*sin(pi*s)*exp(-2*s)
                z=(.0612 if not reverse else .003)-.071 if cover else .00065*(1-2*reverse)
                if cover and reverse:
                    x,y,curve=.007+.386*s,(v-.5)*.511,0
                verts.append((-x if cover else x,y,z+curve))
                # Lift the leading corner first, then let the curl travel
                # toward the spine. The two printed faces share this bend.
                bend.append(.105*sin(pi*s)*(.63+.56*v)+.037*s*s*v*v)
                uvs.append(((idx%3+.002+.996*(1-u if reverse else u))/3,
                            1-(idx//3+.002+.996*(1-v))/3))
                if i and j:
                    k=base+j*(n+1)+i
                    face=(k-n-2,k-n-1,k,k-1)
                    faces.append(face[::-1] if reverse else face)
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    mesh.polygons.foreach_set('use_smooth',[True]*len(faces))
    uv = mesh.uv_layers.new(name='UVMap')
    for loop in mesh.loops:
        uv.data[loop.index].uv=uvs[loop.vertex_index]
    mesh.materials.append(paper_mat)
    obj=bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(obj)
    if name=='EastCoverInk':
        obj.parent=bpy.data.objects['EastLeaf']
    elif turn:
        start,from_z,to_z=turn
        obj.shape_key_add(name='Basis')
        curl=obj.shape_key_add(name='Curl')
        for i,q in enumerate(curl.data):
            q.co.z+=bend[i]
        for f in range(start,start+29):
            curl.value=sin(pi*ease(f,start,start+28))
            curl.keyframe_insert(data_path='value',frame=f)
        def pose(f):
            t=ease(f,start,start+28)
            return (0,0,from_z+(to_z-from_z)*t),(0,-pi*t,0),(1,1,1)
        animate(obj,sheets[0],pose)
    else:
        obj.matrix_world=sheets[0] @ Matrix.Translation((0,0,.0608))


leaf('EastCoverInk',1,0)
leaf('EastIntroSheet',2,3,(96,.073,.065))
leaf('EastFirstSheet',4,5,(204,.069,.069))
leaf('EastSecondSheet',6,7,(308,.065,.073))
leaf('EastLastPage',8,None)
