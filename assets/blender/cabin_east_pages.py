"""Ink and flexible leaves for the portfolio. Run by cabin_east.py after geometry batching."""
import subprocess
from tempfile import TemporaryDirectory

with TemporaryDirectory(prefix='east-typeset-') as tmp:
    atlas = Path(tmp)/'EastFolio.png'
    typeset = ['python',str(source.with_name('cabin_east_print.py'))]
    # Blender ID properties do not support lists of strings. Store a JSON
    # string per language on the same anchor the reader already looks up.
    for key,dst,flags in (('notesZh',atlas,[]),('notesEn',target.with_name('cabin-east-en.png'),['--en'])):
        notes=subprocess.check_output([*typeset,str(dst),'--notes',*flags])
        bpy.data.objects['EastBook'][key]=notes.decode('ascii').strip()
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
    n=32 if turn else 22
    rows=(0,.005,.015,.03,.265,.5,.735,.97,.985,.995,1)
    m=len(rows)-1
    for reverse,idx in enumerate((front,back)):
        if idx is None:
            continue
        base=len(verts)
        cover = name=='EastCoverInk'
        for j,v in enumerate(rows):
            # Concentrate rows at the ends, where a sheet is trimmed and rounded.
            for i in range(n+1):
                u=i/n
                s=1-u if cover else u
                x=.009+.368*s
                y=(v-.5)*.492
                curve=.0053*sin(pi*s)*exp(-2.7*s)-.00046*exp(-31*s)
                z=(.0612 if not reverse else .003)-.071 if cover else .00065*(1-2*reverse)
                if cover and reverse:
                    x,y,curve=.007+.386*s,(v-.5)*.511,0
                radius=.009 if not (cover and reverse) else .013
                end=max(0,radius-min(v,1-v)*.492)
                x-=s**36*(radius-sqrt(max(0,radius**2-end**2)))
                if not (cover and reverse):
                    curve+=.00036*s*s*sin(v*13+idx)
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
        if reverse and turn:
            # Close the fore edge, head and tail with actual card stock.
            # Duplicate the rim only so the artwork cannot smear over the cut.
            path=list(range(n+1))+[j*(n+1)+n for j in range(1,m+1)]
            path += [m*(n+1)+i for i in reversed(range(n))]
            start=len(verts)
            for i in path:
                for d in (base,0):
                    verts.append(verts[d+i])
                    bend.append(bend[d+i])
                    uvs.append(((front%3+.011)/3,1-(front//3+.47)/3))
            for k in range(start,len(verts)-2,2):
                faces.append((k,k+2,k+3,k+1))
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
