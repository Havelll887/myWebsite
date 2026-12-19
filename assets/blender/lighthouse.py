"""Dawn Bay lighthouse. Build with Blender 4.2 in a fresh background process.
Use game coordinates in metres, +Z towards the entry, Y up. The coast
rotates the entire asset to face the existing southeast trail.
"""
import bpy
import bmesh
import json
from pathlib import Path
from math import pi, tau, sin, cos, atan2
from mathutils import Vector
from random import Random

assert bpy.app.background
root = Path(__file__).resolve().parents[2]
plan = json.loads((root/'src/experience/world/beacon.json').read_text())
steps, rise = plan['steps'], plan['rise']
turn = tau * plan['turns']
deck = steps * rise
rng = Random(216)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
groups, colors = {}, {}


def xyz(p):
    return Vector((p[0], -p[2], p[1]))


def pt(a, r, y, x=0):
    return (sin(a)*r + x*cos(a), y, cos(a)*r - x*sin(a))


def make(name, col, verts, faces, edge=0, group='Iron'):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([xyz(v) for v in verts], [], faces)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=.00001)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    if group not in groups:
        groups[group] = bpy.data.collections.new(group)
        scene.collection.children.link(groups[group])
    groups[group].objects.link(obj)
    if col not in colors:
        m = colors[col] = bpy.data.materials.new(col)
        m.diffuse_color = [pow(int(col[i:i+2],16)/255,2.2) for i in (0,2,4)] + [1]
        m.metallic = .45 if group == 'Iron' else 0
        m.roughness = .31 if group == 'Iron' else .75
    mesh.materials.append(colors[col])
    if edge:
        mod = obj.modifiers.new('Soft edge','BEVEL')
        mod.width, mod.segments, mod.harden_normals = edge, 2, True
        obj.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
    return obj


def loft(name, col, rings, edge=0, group='Iron', closed=False):
    n = len(rings[0])
    faces = []
    for i in range(len(rings) if closed else len(rings)-1):
        a,b = n*i,n*((i+1)%len(rings))
        for j in range(n):
            k = (j+1)%n
            faces.append((a+j,a+k,b+k,b+j))
    if not closed:
        end = n*(len(rings)-1)
        faces += [list(reversed(range(n))),list(range(end,end+n))]
    return make(name,col,[v for ring in rings for v in ring],faces,edge,group)


def lathe(name,col,profile,group='Iron',n=64,start=0,span=tau,edge=0):
    closed = span == tau
    return loft(name,col,[[pt(start+span*i/n,r,h) for r,h in profile]
                          for i in range(n if closed else n+1)],edge,group,closed)


def band(name,col,r1,r2,h,k,group='Iron',**kw):
    return lathe(name,col,[(r1,h),(r2,h),(r2,k),(r1,k)],group,**kw)


def box(name,col,a,r,y,x,w,h,d,edge=0,group='Iron'):
    return loft(name,col,[[pt(a,r+i*d/2,y+j*h/2,x+l*w/2) for l,j in
        [(-1,-1),(1,-1),(1,1),(-1,1)]] for i in [-1,1]],edge,group)


def rail(name,col,points,r,n=8,group='Iron'):
    rings=[]
    for i,p in enumerate(points):
        direction = (Vector(points[min(i+1,len(points)-1)])-Vector(points[max(0,i-1)])).normalized()
        u = direction.cross(Vector((0,0,1) if abs(direction.y)>.97 else (0,1,0))).normalized()
        v = direction.cross(u)
        rings.append([Vector(p)+r*(u*cos(tau*j/n)+v*sin(tau*j/n)) for j in range(n)])
    return loft(name,col,rings,0,group)


def arch(name,col,a,r,y,radius,thick,depth,group):
    return loft(name,col,[[pt(a,r+d,y+sin(pi*i/24)*s,cos(pi*i/24)*s)
        for d,s in [(-depth/2,radius),(depth/2,radius),(depth/2,radius+thick),(-depth/2,radius+thick)]]
        for i in range(25)],.006,group)


def opening(body,a,y,w,spring):
    points=[(-w,y),(w,y)]+[(cos(pi*i/24)*w,spring+sin(pi*i/24)*w) for i in range(25)]
    cutter=loft('Opening','ffffff',[[pt(a,r,h,x) for x,h in points] for r in [1.05,2.42]],group='Cutters')
    cutter.hide_render=True
    cutter.display_type='WIRE'
    cutter.hide_set(True)
    mod=body.modifiers.new('Recessed arch','BOOLEAN')
    mod.object, mod.operation = cutter, 'DIFFERENCE'


navy,steel,teal,brass,bronze = '213643','39535a','195062','dfac58','966239'
red,cream,stone,glass = 'b13724','fff1d3','d9be96','ffc55c'
# A genuine hollow, slightly battered masonry shell. The red daymark
# is integral to the plaster finish, so all the windows remain open.
body=lathe('Lime render',cream,[(1.69,-.08),(1.935,-.08),(1.53,deck-.26),(1.395,deck-.26)],'Plaster',112)
opening(body,0,-.32,.745,2.04)
band('Ground floor','776251',0,1.78,-.12,.025,'Stone')
for j in range(2):
    for i in range(23):
        a=(i+.5*(j%2))*tau/23
        if abs(atan2(sin(a),cos(a)))<.51: continue
        band('Granite plinth',rng.choice(['a5998a','90857b','b09c89','a18f83']),1.87,
             2.01+rng.random()*.025,j*.225-.045,(j+1)*.225-.049,'Stone',
             n=4,start=a-.134,span=.268,edge=.012)
band('Stone water table',stone,1.88,2.04,.405,.483,'Stone',n=90,start=.386,span=tau-.772,edge=.014)
for s in [-1,1]:
    box('Door reveal',stone,0,1.821,1.025,.818*s,.16,2.05,.47,.014,'Stone')
    box('Enamel jamb',navy,0,1.93,1.02,.705*s,.076,2.04,.14,.008)
    group='LeafL' if s<0 else 'LeafR'
    for i in range(5):
        box('Painted oak',('1e5263','20586b','1c5061')[i%3],0,1.872,1.015,s*(.068+i*.134),
            .133,2.01,.078,.004,group)
    for h in [.14,1.26,1.90]:
        box('Stile',teal,0,1.93,h,.336*s,.665,.102,.046,.006,group)
    for h in [.3,1.72]:
        box('Strap hinge',navy,0,1.935,h,.484*s,.37,.053,.036,.006,group)
        for l in [.35,.55]:
            rail('Rivet',brass,[(s*l,h,1.948),(s*l,h,1.974)],.016,8,group)
    box('Escutcheon',bronze,0,1.938,.965,.102*s,.098,.26,.052,.01,group)
    rail('Pull',brass,[(s*.1,y,z) for y,z in [(.9,1.96),(.92,2.018),(1.03,2.018),(1.05,1.96)]],.021,10,group)
box('Sill',stone,0,1.91,.017,0,1.8,.075,.51,.014,'Stone')
arch('Archivolt',stone,0,1.82,2.04,.733,.162,.45,'Stone')
arch('Fanlight',glass,0,1.899,2.04,.003,.719,.028,'Beacon')
arch('Copper rim',bronze,0,1.948,2.04,.666,.08,.086,'Iron')
arch('Half sun',brass,0,1.965,2.04,.159,.037,.057,'Iron')
for i in range(1,8):
    a=pi*i/8
    rail('Rays',navy,[(r*cos(a),2.04+r*sin(a),1.964) for r in [.17,.688]],.018)
box('Transom',navy,0,1.939,2.04,0,1.45,.085,.135,.009)

# Window heads follow the stair. Stagger the seaward openings between
# the three narrow lights that are visible from the studio.
for a,y in [(-.57,3.12),(-.57,5.49),(-.57,7.86),(1.82,1.66),(3.36,3.02),(4.56,4.96),
            (2.28,6.36),(3.64,8.22),(4.61,9.86)]:
    r=1.932-.0346*(y+.37)
    opening(body,a,y,.193,y+.63)
    for s in [-1,1]:
        box('Window jamb',stone,a,r,y+.303,s*.226,.074,.657,.14,.006,'Stone')
        box('Sash',navy,a,r-.095,y+.316,s*.161,.045,.64,.098)
    arch('Arched lintel',stone,a,r-.01,y+.63,.18,.082,.16,'Stone')
    arch('Inner arch',navy,a,r-.096,y+.63,.141,.052,.09,'Iron')
    box('Sandstone sill',stone,a,r-.05,y,0,.567,.07,.41,.01,'Stone')
    box('Glazing bar',bronze,a,r-.095,y+.5,0,.336,.035,.063)
    box('Mullion',bronze,a,r-.095,y+.4,0,.023,.8,.034)
    box('Window pane','9cc8cc',a,r-.088,y+.309,0,.308,.592,.018,group='Glass')
    wall=1.688-.0254*(y+.32)
    arch('Inner voussoir','cea87a',a,wall-.016,y+.63,.194,.087,.101,'Fittings')
    arch('Recess bead',brass,a,wall-.053,y+.63,.184,.023,.066,'Fittings')
    box('Window stool','ad7645',a,wall-.035,y-.025,0,.647,.075,.218,.012,'Fittings')
    box('Apron',teal,a,wall-.019,y-.091,0,.509,.069,.091,.006,'Fittings')
    for s in [-1,1]:
        for row in range(3):
            box('Reveal block',['d4af82','e4c69a','d6b28c'][row],a,wall-.011,y+.103+row*.21,
                s*.239,.086,.205,.106,.006,'Fittings')
        box('Bead',brass,a,wall-.051,y+.31,s*.193,.022,.631,.038,.005,'Fittings')
        for h in [.115,.507]:
            box('Latch',bronze,a,wall-.076,y+h,s*.218,.059,.077,.026,.004,'Fittings')
            rail('Screw',brass,[pt(a,t,y+h,s*.218) for t in [wall-.089,wall-.096]],.009,8,'Fittings')
    box('Keystone',stone,a,wall-.047,y+.876,0,.095,.118,.085,.007,'Fittings')
# Cantilevered gallery. The centre stays open over the last flight.
for i in range(16):
    a=tau*i/16
    rail('Cast bracket',navy,[pt(a,r,deck+h) for r,h in [(1.54,-.94),(1.62,-.59),(1.84,-.26),(2.04,-.15)]],.052)
    box('Bracket foot',steel,a,1.566,deck-.68,0,.126,.542,.085,.009)
    box('Deck rib',steel,a,1.81,deck-.185,0,.094,.105,.593,.009)
lathe('Cornice',red,[(1.395,deck-.51),(1.61,deck-.51),(1.65,deck-.4),(1.81,deck-.23),
                     (1.81,deck-.12),(1.395,deck-.12)])
band('Outer catwalk',steel,1.372,2.132,deck-.135,deck)
band('Upper landing',steel,0,1.385,deck-.134,deck,n=48,start=turn,span=tau-turn*15/steps)
band('Copper drip',bronze,2.12,2.14,deck-.096,deck-.067)
for i in range(24):
    a=i*tau/24
    rail('Baluster',navy,[pt(a,2.08,deck+h) for h in [0,.991]],.023)
    for h,r in [(.045,.063),(.921,.042)]:
        rail('Collar',brass,[pt(a,2.08,deck+j) for j in [h-.023,h+.023]],r)
for h,r,col in [(.154,.014,steel),(.5,.019,navy),(.972,.038,bronze)]:
    band('Gallery rail',col,2.08-r,2.08+r,deck+h-r,deck+h+r,n=96,edge=.007)

# Cast a slotted wedge in one piece. Opposite openings share a continuous
# radial rib at the walking line. Keep the hub and outside flange solid.
def grate(a,h):
    span=turn/steps
    vertices,faces=[],[]
    def pair(r,t):
        i=len(vertices)
        vertices.extend([pt(a+t*span,r,h),pt(a+t*span,r,h-.023)])
        return i
    def strip(indices):
        faces.append(indices)
        faces.append([n+1 for n in reversed(indices)])
    def side(i,j):
        faces.append([i,j,j+1,i+1])
    # Each rectangular cell wraps an octagonal slot. Narrower slots close
    # near the spindle, where the casting carries the cantilever load.
    radii=[.107,.38]+[.38+.085*i for i in range(1,12)]+[1.366]
    rows=[[pair(r,j/4) for j in range(5)] for r in radii]
    for i,(r,s) in enumerate(zip(radii,radii[1:])):
        for j in range(4):
            ring=[rows[i][j],rows[i+1][j],rows[i+1][j+1],rows[i][j+1]]
            if i==0 or i==len(rows)-2 or (r<.54 and j in (0,3)):
                strip(ring)
            else:
                inset=.006/(r*span)
                u=j/4+(max(.012/(r*span),inset) if j==0 else inset)
                v=(j+1)/4-(.012/(r*span) if j==3 else inset)
                bevel=min(.006/(r*span),(v-u)*.23)
                hole=[pair(x,t) for x,t in [(r+.014,u),(s-.014,u),(s-.007,u+bevel),(s-.007,v-bevel),
                                             (s-.014,v),(r+.014,v),(r+.007,v-bevel),(r+.007,u+bevel)]]
                for k in range(4):
                    strip([ring[k],ring[(k+1)%4],hole[2*k+1],hole[2*k]])
                    strip([ring[k],hole[2*k],hole[2*k-1]])
                for k in range(8): side(hole[k],hole[k-1])
            if i==0: side(ring[3],ring[0])
            if i==len(rows)-2: side(ring[1],ring[2])
        side(rows[i][0],rows[i+1][0])
        side(rows[i+1][-1],rows[i][-1])
    return make('Open cast tread','43555a',vertices,faces,group='Stair')


rail('Newel',navy,[(0,0,0),(0,deck+.2,0)],.113,28,'Stair')
for i in range(steps):
    a=i*turn/steps
    h=(i+1)*rise
    grate(a,h)
    # Narrow edge and tapered underside rib; leave the rest of the riser open.
    box('Worn leading edge','79817a',a,.75,h-.012,0,.012,.024,1.221,.002,'Stair')
    loft('Cast web',navy,[[pt(a+.014,d,h+y,l) for d,y in
          [(.122,-.021),(1.334,-.021),(1.334,-.034),(.46,-.073),(.146,-.155)]]
          for l in [-.006,.006]],0,'Stair')
    for radius in [.28,1.336]:
        rail('Tread pin',bronze,[pt(a+.08,radius,t) for t in [h-.003,h+.006]],.012,6,'Stair')
    if 3 <= i <= steps-3 and i%2==0:
        rail('Upright',steel,[pt(a,1.32,t) for t in [h-.04,h+.812]],.016,10,'Stair')
        for offset,size,length,col in [(0,.035,.045,navy),(.045,.029,.012,bronze),(.757,.024,.025,bronze)]:
            rail('Turned collar',col,[pt(a,1.32,h+offset+t) for t in [0,length]],size,12,'Stair')
    band('Cast socket',steel,.11,.128,h-.171,h-.021,'Stair',n=24)
    if i%6==0: band('Ferrule',bronze,.126,.14,h-.064,h-.046,'Stair',n=24)

def spiral(name,col,r,y,size,begin,last,n,group='Stair'):
    rail(name,col,[pt(turn*j/(4*steps),r,rise*j/4+y) for j in range(4*begin,4*last+1)],size,n,group)

spiral('Oak handrail','a36132',1.32,.995,.03,4,steps-4,16,'Oak')
spiral('Mid rail',steel,1.32,.56,.011,4,steps-4,8)
spiral('Stringer',navy,1.347,-.026,.022,0,steps,8)
spiral('Newel rail',steel,.242,.87,.021,0,steps,12)
for j in range(0,steps,4):
    rail('Newel tie',navy,[pt(turn*j/steps,.242,j*rise+h) for h in [.12,.87]],.015,8,'Stair')
    rail('Handrail socket',bronze,[pt(turn*j/steps,.242,j*rise+h) for h in [.815,.867]],.022,12,'Stair')

# Shielded opal bulkhead lamps. The same centres drive the local light pools.
for i in plan['lamps']:
    a=turn*i/steps
    y=rise*i+1.53
    r=1.688-.0254*y-.148
    box('Backplate',navy,a,r+.125,y,0,.236,.426,.066,.022,'Fittings')
    for x in [-.084,.084]:
        for t in [-.173,.173]:
            rail('Fixing',brass,[pt(a,r+d,y+t,x) for d in [.086,.106]],.012,8,'Fittings')
    for h,thick,size,col in [(-.17,.049,.102,bronze),(-.123,.24,.078,'ffe9a0'),(.117,.052,.106,bronze),
                             (.157,.021,.127,brass),(.172,.048,.084,teal),(.22,.017,.042,bronze)]:
        rail('Mariner lamp',col,[pt(a,r,y+h+t) for t in [0,thick]],size,20,
             'Beacon' if col=='ffe9a0' else 'Fittings')
    for j in range(8):
        u=tau*j/8
        rail('Protective cage',brass,[pt(a,r+.089*cos(u),y+t,.089*sin(u)) for t in [-.13,.12]],.006,6,'Fittings')
    rail('Cage ring',bronze,[pt(a,r+.09*cos(tau*j/24),y,.09*sin(tau*j/24)) for j in range(25)],.008,6,'Fittings')
    rail('Copper conduit',bronze,[pt(a,r+d,y+t) for d,t in [(.03,-.162),(.042,-.24),(.113,-.289),(.14,-.64)]],.014,8,'Fittings')
    box('Cable clamp',brass,a,r+.132,y-.53,0,.089,.038,.042,.004,'Fittings')

# Twelve-sided lantern, two bays open to the southwest landing.
for j in range(12):
    a=turn+j*tau/12
    if j!=0:
        rail('Muntin',navy,[pt(a,1.139,deck+t) for t in [0,2.03]],.033,8)
    if j in [0,11]: continue
    m=a+pi/12
    box('Lantern skirt',red,m,1.10,deck+.206,0,.59,.412,.073,.008)
    box('Storm glass','abdce2',m,1.10,deck+1.202,0,.588,1.578,.014,group='Glass')
    for h in [.418,1.96]:
        box('Glazing bead',brass,m,1.10,deck+h,0,.59,.045,.093)
band('Lantern base',navy,0,.37,deck,deck+.355,n=36)
band('Pedestal',bronze,0,.202,deck+.35,deck+.58,n=24)
for h in [.54,1.72]:
    band('Lens mounting',brass,0,.492,deck+h,deck+h+.053,n=32)
for i in range(17):
    h=deck+.602+i*.065
    r=.416-.105*((i-8)/8)**2
    lathe('Fresnel prism','ffda77' if i%2 else 'ffbc57',[(.25,h),(r,h),(r+.04,h+.021),(r,h+.061),(.25,h+.061)],'Beacon',40)
for i in range(8):
    a=tau*i/8
    rail('Lens pillar',bronze,[pt(a,.472,deck+h) for h in [.57,1.74]],.016)
band('Crown',navy,0,1.325,deck+1.974,deck+2.086)
band('Gutter',brass,1.306,1.349,deck+2.025,deck+2.067)
lathe('Vermilion canopy',red,[(0,deck+2.08),(1.34,deck+2.08),(1.29,deck+2.16),
    (.36,deck+2.82),(.165,deck+3.05),(0,deck+3.05)],n=48)
for i in range(16):
    rail('Standing seam','872d22',[pt(i*tau/16,r,deck+h) for r,h in [(1.34,2.103),(1.29,2.166),(.36,2.83),(.16,3.053)]],.016)
lathe('Finial',brass,[(r,deck+y) for r,y in [(0,3.03),(.21,3.03),(.195,3.117),(.078,3.131),
    (.16,3.226),(.136,3.333),(.044,3.40),(.012,3.78),(0,3.78)]],n=32)

# Keep separate parts and live modifiers in the source. Bake the runtime
# draw batches, with the hinge origins preserved for the two moving leaves.
bpy.ops.wm.save_as_mainfile(filepath=str(root/'assets/blender/lighthouse.blend'),compress=True)
deps=bpy.context.evaluated_depsgraph_get()
export=[]
for name,collection in groups.items():
    if name=='Cutters': continue
    verts,faces,tints=[],[],[]
    center=xyz((-.674 if name=='LeafL' else .674,0,1.887)) if name.startswith('Leaf') else Vector()
    for obj in collection.objects:
        ev=obj.evaluated_get(deps)
        mesh=ev.to_mesh()
        col=obj.data.materials[0].diffuse_color[:]
        offset=len(verts)
        verts.extend([tuple(v.co-center) for v in mesh.vertices])
        tints.extend([col]*len(mesh.vertices))
        faces.extend([tuple(offset+i for i in face.vertices) for face in mesh.polygons])
        ev.to_mesh_clear()
    data=bpy.data.meshes.new(name)
    data.from_pydata(verts,[],faces)
    paint=data.color_attributes.new('Tint','BYTE_COLOR','POINT')
    for v,c in zip(paint.data,tints): v.color=c
    # Avoid flat facets across the curved render, preserve ledges and reveals.
    if name=='Plaster':
        for f in data.polygons:
            f.use_smooth = abs(f.normal.z)<.12
        data.set_sharp_from_angle(angle=.16)
    batch=bpy.data.objects.new('Tower'+name,data)
    scene.collection.objects.link(batch)
    batch.location=center
    export.append(batch)
bpy.ops.object.select_all(action='DESELECT')
for batch in export: batch.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(root/'public/models/bay-lighthouse.glb'),use_selection=True,
    export_format='GLB',export_yup=True,export_animations=False,export_texcoords=False,
    export_materials='NONE',export_vertex_color='ACTIVE',export_all_vertex_colors=True)
