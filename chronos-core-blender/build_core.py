"""Original Chronos Core kinetic sculpture. Blender 5.2 / 4.3+.
Run blender --background --factory-startup --python build_core.py
Use -- --skip-render to generate assets without the three studio renders.
Metres; Blender Z up, front -Y. Only the named asset hierarchy is exported.
"""
import argparse
import json
import math
from pathlib import Path
import sys
import bpy
from mathutils import Vector

P = argparse.ArgumentParser()
P.add_argument('--skip-render', action='store_true')
P.add_argument('--resolution', type=int, default=1000)
OPT = P.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
OUT = Path(__file__).resolve().parent
(OUT/'previews').mkdir(parents=True, exist_ok=True)
CACHE = {}
TAU = math.tau


def material(name, color, metal, rough):
    m = bpy.data.materials.new(name)
    if not m.use_nodes: m.use_nodes = True
    def linear(v): return v/12.92 if v <= .04045 else ((v+.055)/1.055)**2.4
    rgba = tuple(linear(int(color[i:i+2], 16)/255) for i in (0,2,4))+(1,)
    m.diffuse_color = rgba
    p = m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value = rgba
    p.inputs['Metallic'].default_value = metal
    p.inputs['Roughness'].default_value = rough
    return m


def empty(name, parent, col, location=(0,0,0)):
    o = bpy.data.objects.new(name, None); col.objects.link(o)
    o.parent = parent; o.location = location; o.empty_display_size = .12
    return o


def add(name, mesh, mat, parent, col, pos=(0,0,0)):
    o = bpy.data.objects.new(name, mesh); col.objects.link(o)
    o.parent = parent; o.location = pos
    if not mesh.materials: mesh.materials.append(mat)
    return o


def bevel(o, amount=.008):
    bpy.context.view_layer.objects.active = o
    b = o.modifiers.new('Machined edge radius','BEVEL'); b.width=amount; b.segments=2
    b.limit_method='ANGLE'
    bpy.ops.object.modifier_apply(modifier=b.name)
    return o


def box(name, size, pos, mat, parent, col, edge=.008):
    key=('box',tuple(size),mat.name,edge)
    if key not in CACHE:
        bpy.ops.mesh.primitive_cube_add(size=1)
        t=bpy.context.object; t.scale=size
        bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
        bevel(t,edge); CACHE[key]=t.data; bpy.data.objects.remove(t,do_unlink=True)
    return add(name,CACHE[key],mat,parent,col,pos)


def annulus(name, ri, ro, depth, pos, mat, parent, col, axis='Y', segments=96):
    key=('annulus',ri,ro,depth,mat.name,axis,segments)
    if key not in CACHE:
        verts=[]; faces=[]
        def orient(a,b,d):
            return {'Y':(a,d,b),'X':(d,a,b),'Z':(a,b,d)}[axis]
        for d in [-depth/2,depth/2]:
            for r in [ri,ro]:
                verts.extend(orient(math.cos(i*TAU/segments)*r,math.sin(i*TAU/segments)*r,d) for i in range(segments))
        for i in range(segments):
            j=(i+1)%segments; n=segments
            faces.extend([(i,j,n+j,n+i),(2*n+i,3*n+i,3*n+j,2*n+j),
                          (n+i,n+j,3*n+j,3*n+i),(i,2*n+i,2*n+j,j)])
        data=bpy.data.meshes.new(name+'_geometry'); data.from_pydata(verts,[],faces); data.update()
        t=add('_edge_tool',data,mat,parent,col); bevel(t,min(.004,depth*.12,(ro-ri)*.12))
        # Consistent winding and normals after axis conversion.
        import bmesh
        bm=bmesh.new();bm.from_mesh(t.data);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(t.data);bm.free()
        CACHE[key]=t.data; bpy.data.objects.remove(t,do_unlink=True)
    return add(name,CACHE[key],mat,parent,col,pos)


def cylinder(name, radius, length, pos, mat, parent, col, axis='Z', sides=32):
    key=('cyl',radius,length,mat.name,axis,sides)
    if key not in CACHE:
        bpy.ops.mesh.primitive_cylinder_add(vertices=sides,radius=radius,depth=length)
        t=bpy.context.object
        if axis=='X':t.rotation_euler.y=math.pi/2
        if axis=='Y':t.rotation_euler.x=math.pi/2
        bpy.ops.object.transform_apply(location=False,rotation=True,scale=True)
        bevel(t,min(.003,length*.12));CACHE[key]=t.data;bpy.data.objects.remove(t,do_unlink=True)
    return add(name,CACHE[key],mat,parent,col,pos)


def bolt(name, pos, parent, col, axis='Y', r=.016):
    # A washer, turned socket head and dark six-sided socket surface.
    group=empty(name,parent,col,pos)
    annulus('Captive_washer',r*.52,r*1.32,.004,(0,0,0),M['alloy'],group,col,axis,32)
    axis_v={'X':(1,0,0),'Y':(0,-1,0),'Z':(0,0,1)}[axis]
    cylinder('Socket_head',r,.014,Vector(axis_v)*.008,M['dark'],group,col,axis,20)
    cylinder('Hex_socket',r*.52,.0004,Vector(axis_v)*.0153,M['black'],group,col,axis,6)
    return group


def support(name, side, parent, col):
    # Tapered, load-bearing plate rises from the foot to the X trunnion.
    profile=[(-.31,.12),(.30,.12),(.23,.26),(.12,1.43),(-.12,1.43),(-.23,.26)]
    verts=[(side*1.15+dx,y,z) for dx in [-.055,.055] for y,z in profile]
    n=len(profile);faces=[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]
    faces.extend((i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n))
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
    o=add(name,mesh,M['dark'],parent,col);bevel(o,.015)
    bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=.055,depth=.20,location=(side*1.15,0,1.40),rotation=(0,math.pi/2,0))
    cutter=bpy.context.object
    bpy.context.view_layer.objects.active=o
    cut=o.modifiers.new('Through trunnion bore','BOOLEAN');cut.operation='DIFFERENCE';cut.object=cutter
    bpy.ops.object.modifier_apply(modifier=cut.name);bpy.data.objects.remove(cutter,do_unlink=True)
    # Machined trunnion bearing with actual open bore, axle retained on its axis.
    annulus('Fixed_trunnion_housing',.054,.123,.13,(side*1.15,0,1.40),M['alloy'],parent,col,'X',64)
    annulus('Fixed_bearing_seal',.048,.090,.008,(side*1.222,0,1.40),M['black'],parent,col,'X',64)
    for y,z in [(-.086,1.40),(.086,1.40),(0,1.486),(0,1.314)]:
        bolt('Stationary_housing_fixing',(side*1.225,y,z),parent,col,'X',.010)
    box('Foot_pad',(.32,.74,.08),(side*1.11,0,.11),M['dark'],parent,col,.018)
    for y in [-.25,.25]:bolt('Cradle_foot_fixing',(side*1.11,y,.153),parent,col,'Z',.018)
    box('Red_structural_inlay',(.006,.075,.40),(side*1.209,-.015,.72),M['red'],parent,col,.002)


def build():
    global M
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene;scene.unit_settings.system='METRIC'
    cols={}
    for name in ['Fixed_Cradle','Outer_Frame','Inner_Frame','Central_Cassette','Presentation']:
        col=bpy.data.collections.new(name);scene.collection.children.link(col);cols[name]=col
    M={key:material(*args) for key,args in {
        'alloy':('Satin machined aluminum','B3BEC3',.82,.34),
        'steel':('Turned bearing steel','71787D',.88,.26),
        'dark':('Midnight anodized structure','243B49',.65,.38),
        'black':('Graphite seals and sockets','151E24',.12,.63),
        'red':('Chronos brick red anodizing','9C3231',.6,.38),
        'white':('Ceramic separators','E3ECEF',.15,.52),
        'floor':('Midnight review floor','0B1821',.05,.64)
    }.items()}
    root=empty('CHRONOS_CORE_ROOT',None,cols['Fixed_Cradle'])
    root['concept']='Original open-frame kinetic sculpture; conceptual institutional signature, not a clock or validated machine.'
    frame=empty('Stationary_Frame',root,cols['Fixed_Cradle'])
    box('Foundation', (2.83,.96,.075),(0,0,.038),M['dark'],frame,cols['Fixed_Cradle'],.025)
    box('Foundation_front_machined_edge',(2.67,.018,.025),(0,-.478,.040),M['alloy'],frame,cols['Fixed_Cradle'],.004)
    for side in [-1,1]:support('Tapered_cradle_'+str(side),side,frame,cols['Fixed_Cradle'])
    outer=empty('Outer_Gimbal_X',frame,cols['Outer_Frame'],(0,0,1.40))
    outer['rotation_axis']='Local X; captive in fixed cradle trunnions'
    c=cols['Outer_Frame']
    annulus('Outer_load_ring',.904,1.025,.09,(0,0,0),M['dark'],outer,c)
    for y in [-.052,.052]:annulus('Outer_machined_face',.922,1.012,.012,(0,y,0),M['alloy'],outer,c)
    for side in [-1,1]:
        cylinder('Outer_trunnion_shaft',.046,.31,(side*1.075,0,0),M['steel'],outer,c,'X')
        cylinder('Captive_trunnion_end_cap',.046,.012,(side*1.235,0,0),M['dark'],outer,c,'X')
        annulus('Outer_pivot_shoulder',.047,.083,.032,(side*1.025,0,0),M['red'],outer,c,'X',48)
    for i in range(12):
        a=i*TAU/12
        bolt('Outer_face_fixing',(.964*math.cos(a),-.061,.964*math.sin(a)),outer,c,r=.013)
    # The inner ring is smaller and perpendicular; its top/bottom Z pivots
    # attach to the outer ring. Nested radial envelopes never intersect.
    inner=empty('Inner_Gimbal_Z',outer,cols['Inner_Frame'])
    inner['rotation_axis']='Local Z; top and bottom bearings in outer load ring'
    c=cols['Inner_Frame']
    annulus('Inner_load_ring',.699,.799,.075,(0,0,0),M['red'],inner,c,'X')
    for x in [-.044,.044]:annulus('Inner_machined_face',.712,.785,.009,(x,0,0),M['steel'],inner,c,'X')
    for side in [-1,1]:
        cylinder('Inner_Z_trunnion',.035,.155,(0,0,side*.850),M['steel'],inner,c,'Z')
        annulus('Z_bearing_housing',.036,.067,.068,(0,0,side*.924),M['alloy'],outer,cols['Outer_Frame'],'Z',48)
        annulus('Z_pivot_shoulder',.036,.061,.018,(0,0,side*.811),M['dark'],inner,c,'Z',48)
    for i in range(8):
        a=i*TAU/8
        bolt('Inner_ring_fixing',(-.052,.750*math.cos(a),.750*math.sin(a)),inner,c,'X',.011)
    cassette=empty('Productive_Cassette_Y',inner,cols['Central_Cassette'])
    cassette['rotation_axis']='Local Y; supported at both ends by inner ring'
    c=cols['Central_Cassette']
    for side in [-1,1]:
        cylinder('Cassette_Y_axle',.035,.52,(0,side*.49,0),M['steel'],cassette,c,'Y')
        annulus('Cassette_Y_bearing',.036,.071,.075,(0,side*.723,0),M['alloy'],inner,cols['Inner_Frame'],'Y',48)
        cylinder('Cassette_end_hub',.12,.055,(0,side*.255,0),M['dark'],cassette,c,'Y')
        annulus('Cassette_end_flange',.07,.39,.040,(0,side*.214,0),M['alloy'],cassette,c,'Y',6)
    # Six connected longitudinal ribs surround a compact stack of spaced vanes.
    # No gears, dial markings, decorative orbiting objects or luminous sphere.
    for i in range(6):
        a=i*TAU/6
        rib=box('Longitudinal_rib_'+str(i),(.058,.43,.065),(.333*math.cos(a),0,.333*math.sin(a)),M['red'] if i in [1,4] else M['dark'],cassette,c,.008)
        rib.rotation_euler.y=-a
        for side in [-1,1]:bolt('Rib_end_fixing',(.333*math.cos(a),side*.238,.333*math.sin(a)),cassette,c,'Y',.012)
    cylinder('Central_spine',.09,.39,(0,0,0),M['steel'],cassette,c,'Y',48)
    for i in range(7):
        annulus('Precision_lamella_'+str(i),.095,.256,.020,(0,-.135+i*.045,0),M['alloy'] if i%3 else M['red'],cassette,c,'Y',6)
    outer.rotation_euler.x=math.radians(16)
    inner.rotation_euler.z=math.radians(-25)
    cassette.rotation_euler.y=math.radians(18)
    for o in [frame,outer,inner,cassette]:
        o['assembly_role']=o.name;o['assembled_position']=list(o.location);o['assembled_rotation_blender']=list(o.rotation_euler)
    presentation(scene,cols['Presentation'])
    bpy.context.view_layer.update()
    graph=bpy.context.evaluated_depsgraph_get();triangles=0;used_materials=set()
    for obj in root.children_recursive:
        if obj.type=='MESH':
            used_materials.update(m.name for m in obj.data.materials if m)
            mesh=obj.evaluated_get(graph).to_mesh();mesh.calc_loop_triangles();triangles+=len(mesh.loop_triangles);obj.evaluated_get(graph).to_mesh_clear()
    report={'blender_version':bpy.app.version_string,'meshes':sum(o.type=='MESH' for o in root.children_recursive),'triangles':triangles,'materials':len(used_materials),'moving_assemblies':['Outer_Gimbal_X','Inner_Gimbal_Z','Productive_Cassette_Y'],'radial_clearances_m':{'outer_to_inner':.904-.799,'inner_to_cassette':.699-math.sqrt(.39**2+.2825**2)},'external_assets':False}
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                area.spaces.active.region_3d.view_location=(0,0,1.15);area.spaces.active.region_3d.view_distance=4.8;area.spaces.active.shading.type='MATERIAL'
    t=bpy.data.texts.new('START HERE');t.write('CHRONOS CORE / Original kinetic sculpture\nNamed assemblies pivot at local origins. Outer X -> Inner Z -> Cassette Y.\nFixed cradle and bearings carry the nested gimbals. Rings have disjoint radial envelopes.\nUse the named review cameras for different angles. Presentation is excluded from GLB.\nThis is a visual concept, not manufacturing CAD. See build_core.py and README.md.\n')
    t=bpy.data.texts.new('build_core.py');t.write(Path(__file__).read_text(encoding='utf-8'))
    # A background generator has no UI screenshot. Avoid writing a thumbnail
    # into a user-profile cache outside this asset directory.
    bpy.context.preferences.filepaths.file_preview_type='NONE'
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'chronos_core.blend'))
    bpy.ops.object.select_all(action='DESELECT')
    for o in [root,*root.children_recursive]:o.select_set(True)
    bpy.context.view_layer.objects.active=root
    bpy.ops.export_scene.gltf(filepath=str(OUT/'chronos_core.glb'),export_format='GLB',use_selection=True,export_apply=True,export_yup=True,export_extras=True,export_cameras=False,export_lights=False,export_animations=False)
    report['glb_bytes']=(OUT/'chronos_core.glb').stat().st_size
    (OUT/'verification.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
    print('CORE_REPORT '+json.dumps(report))
    if not OPT.skip_render:
        for name in ['hero','three-quarter','detail']:
            scene.camera=bpy.data.objects['Review_'+name];scene.render.filepath=str(OUT/'previews'/f'{name}.png');bpy.ops.render.render(write_still=True)


def presentation(scene,col):
    floor=box('Review_ground',(200,200,.04),(0,0,-.03),M['floor'],None,col,.001)
    scene.world=bpy.data.worlds.new('Midnight studio');scene.world.use_nodes=True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.10,.15,.20,1)
    scene.world.node_tree.nodes['Background'].inputs[1].default_value=.32
    for name,loc,power,size,color in [('Key',(-3,-4,6),1800,5,(1,.94,.87)),('Fill',(4,-1,3),1000,4,(.72,.84,1)),('Rim',(1,4,4),2100,3,(.88,.94,1))]:
        data=bpy.data.lights.new(name,'AREA');data.energy=power;data.shape='DISK';data.size=size;data.color=color
        o=bpy.data.objects.new(name,data);col.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,1.3))-o.location).to_track_quat('-Z','Y').to_euler()
    for name,loc,target,lens in [('hero',(3.5,-6,3.4),(0,0,1.3),62),('three-quarter',(-4,-4.6,3.1),(0,0,1.3),58),('detail',(1.9,-3,2.4),(0,0,1.4),63)]:
        d=bpy.data.cameras.new('Review_'+name);d.lens=lens;d.clip_start=.01
        o=bpy.data.objects.new('Review_'+name,d);col.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
    scene.camera=bpy.data.objects['Review_hero'];scene.render.engine='CYCLES';scene.cycles.samples=32;scene.cycles.use_denoising=True
    scene.render.resolution_x=OPT.resolution;scene.render.resolution_y=OPT.resolution;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.view_settings.view_transform='AgX'


if __name__=='__main__': build()
