"""Build the original Chronos productive-system hero in Blender 5.2 / 4.3+.
X follows material flow, Y goes toward rear workshop, Z is up; metres.
Only the asset hierarchy is exported. Static geometry is batched after saving
an independently editable Blender project. No external assets or textures.
"""
import argparse,json,math,sys
from pathlib import Path
import bpy
from mathutils import Vector
P=argparse.ArgumentParser()
P.add_argument('--skip-render',action='store_true')
P.add_argument('--resolution',type=int,default=1000)
OPT=P.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
OUT=Path(__file__).resolve().parent
(OUT/'previews').mkdir(parents=True,exist_ok=True)
CACHE={}
TAU=math.tau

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


def group(name,parent,col,pos=(0,0,0),stage=None):
    o=empty(name,parent,col,pos);o['moving_assembly']=True
    if stage:
        o['build_start']=stage[0];o['build_end']=stage[1];o['build_offset_m']=list(stage[2])
    return o


def plate(name,size,pos,mat,parent,col,holes=(),opening=None):
    o=box(name,size,(0,0,0),mat,None,col,.004);o.data=o.data.copy()
    for x,y,r in holes:
        bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=r,depth=size[2]+.1,location=(x,y,0));cut=bpy.context.object
        bpy.context.view_layer.objects.active=o;m=o.modifiers.new('Guide through bore','BOOLEAN');m.operation='DIFFERENCE';m.object=cut
        bpy.ops.object.modifier_apply(modifier=m.name);bpy.data.objects.remove(cut,do_unlink=True)
    if opening:
        bpy.ops.mesh.primitive_cube_add(size=1);cut=bpy.context.object;cut.scale=(opening[0],opening[1],size[2]+.1)
        bpy.context.view_layer.objects.active=o;m=o.modifiers.new('Open tooling pocket','BOOLEAN');m.operation='DIFFERENCE';m.object=cut
        bpy.ops.object.modifier_apply(modifier=m.name);bpy.data.objects.remove(cut,do_unlink=True)
    o.parent=parent;o.location=pos
    return o


def beam(name,a,b,width,mat,parent,col):
    v=Vector(b)-Vector(a);o=box(name,(width,width,v.length),(Vector(a)+Vector(b))/2,mat,parent,col,.003)
    o.rotation_euler=v.to_track_quat('Z','Y').to_euler();return o


def module(name,pos,parent,col):
    o=group(name,parent,col,pos)
    box('Finished_module_body',(.306,.226,.055),(0,0,.0275),M['alloy'],o,col,.007)
    box('Finished_red_service_cover',(.312,.232,.006),(0,0,.059),M['red'],o,col,.002)
    for x in [-.12,.12]:
        for y in [-.08,.08]:bolt('Cover_socket_fixing',(x,y,.064),o,col,'Z',.007)
    for x in [-.153,.153]:box('Module_seam',(.001,.17,.001),(x,0,.052),M['black'],o,col,.0003)
    return o


def machine(name,x,parent,col,forming=True,stage=None):
    o=group(name,parent,col,(x,0,0),stage)
    box('Machine_footprint',(.68,.68,.07),(0,0,.065),M['dark'],o,col,.012)
    for px in [-.26,.26]:
        for y in [-.25,.25]:
            box('Leveling_foot',(.075,.075,.04),(px,y,.025),M['rubber'],o,col,.007)
            beam('Rigid_machine_support',(px,y,.10),(px,y,.62),.045,M['dark'],o,col)
    plate('Tooling_table',(.68,.65,.055),(0,0,.58),M['alloy'],o,col,opening=(.33,.25))
    if forming:
        for px in [-.235,.235]:
            for y in [-.20,.20]:
                cylinder('Precision_guide_column',.014,.82,(px,y,1.02),M['steel'],o,col,'Z',24)
                annulus('Column_seat',.0145,.032,.025,(px,y,.626),M['dark'],o,col,'Z',24)
        plate('Forming_crosshead',(.59,.50,.12),(0,0,1.40),M['red'],o,col,holes=[(px,y,.015) for px in [-.235,.235] for y in [-.20,.20]])
        annulus('Press_cylinder_bored_body',.028,.070,.40,(0,0,1.62),M['dark'],o,col,'Z',40)
        cylinder('Press_cylinder_cap',.076,.035,(0,0,1.837),M['alloy'],o,col,'Z',32)
        ram=group('Forming_Ram',o,col,(0,0,1.03))
        plate('Guided_moving_platen',(.55,.48,.045),(0,0,.08),M['alloy'],ram,col,holes=[(px,y,.016) for px in [-.235,.235] for y in [-.20,.20]])
        box('Matched_forming_punch',(.292,.212,.10),(0,0,0),M['steel'],ram,col,.005)
        cylinder('Forming_piston_rod',.025,.60,(0,0,.35),M['steel'],ram,col,'Z',24)
        for px in [-.235,.235]:
            for y in [-.20,.20]:annulus('Sliding_guide_bush',.015,.025,.065,(px,y,.08),M['dark'],ram,col,'Z',24)
    else:
        for px in [-.23,.23]:beam('Assembly_bridge_column',(px,.23,.60),(px,.23,1.30),.045,M['dark'],o,col)
        box('Assembly_bridge',(.57,.54,.065),(0,.02,1.30),M['dark'],o,col,.007)
        annulus('Assembly_cylinder_body',.018,.046,.27,(0,0,1.468),M['alloy'],o,col,'Z',32)
        ram=group('Assembly_Ram',o,col,(0,0,1.005))
        box('Lid_seating_tool',(.308,.228,.06),(0,0,0),M['dark'],ram,col,.004)
        cylinder('Assembly_piston_rod',.016,.46,(0,0,.26),M['steel'],ram,col,'Z',24)
        # Rear magazine and short, supported linear cover-feeding shuttle.
        box('Cover_magazine_shelf',(.42,.45,.025),(0,.59,.895),M['alloy'],o,col,.004)
        for px in [-.19,.19]:beam('Magazine_support',(px,.64,.60),(px,.64,.90),.026,M['dark'],o,col)
        for i in range(3):box('Cover_stack',(.312,.232,.006),(0,.59,.914+i*.011),M['red'],o,col,.002)
        for px in [-.17,.17]:cylinder('Cover_shuttle_guide',.009,.68,(px,.31,.91),M['steel'],o,col,'Y',20)
    for px in [-.28,.28]:
        for y in [-.27,.27]:bolt('Machine_base_fixing',(px,y,.107),o,col,'Z',.010)
    box('Machine_service_enclosure',(.18,.12,.29),(.29,.29,.38),M['red'] if forming else M['dark'],o,col,.008)
    return o


def batch_static(root):
    # The .blend has already been saved with every detail separately editable.
    # Export groups static surfaces only by their nearest moving assembly + PBR
    # material, keeping all stage, roller, punch, lid and workpiece pivots intact.
    batches={}
    for o in list(root.children_recursive):
        if o.type!='MESH':continue
        owner=o.parent
        while owner and not owner.get('moving_assembly'):owner=owner.parent
        key=(owner,o.data.materials[0].name)
        batches.setdefault(key,[]).append(o)
    for (owner,mat),objects in batches.items():
        if len(objects)<2:continue
        # Explicit geometry batching avoids Blender 5.2's generic-attribute
        # join crash on mixed boolean/bevel meshes. No source object is changed
        # in the saved editable project.
        bpy.context.view_layer.update();inverse=owner.matrix_world.inverted()
        verts=[];faces=[];names=[o.name for o in objects]
        for o in objects:
            matrix=inverse@o.matrix_world;offset=len(verts)
            verts.extend(matrix@v.co for v in o.data.vertices)
            faces.extend(tuple(offset+i for i in p.vertices) for p in o.data.polygons)
        data=bpy.data.meshes.new(owner.name+'_batched');data.from_pydata(verts,[],faces);data.update()
        active=add(owner.name+'__'+mat.replace(' ','_'),data,bpy.data.materials[mat],owner,objects[0].users_collection[0]);active['editable_source_parts']=json.dumps(names)
        for o in objects:bpy.data.objects.remove(o,do_unlink=True)
    # Empty bolt groups do not contribute to the runtime hierarchy.
    for o in list(root.children_recursive):
        if o.type=='EMPTY' and not o.children and not o.get('moving_assembly'):bpy.data.objects.remove(o,do_unlink=True)


def build():
    global M
    bpy.ops.wm.read_factory_settings(use_empty=True);scene=bpy.context.scene;scene.unit_settings.system='METRIC'
    cols={}
    for n in ['Foundation','Workshop','Forming','Assembly','Transport','Input','Output','Workpiece','Presentation']:
        c=bpy.data.collections.new(n);scene.collection.children.link(c);cols[n]=c
    M={key:material(*args) for key,args in {
        'alloy':('Satin aluminum','B3BEC3',.78,.36),'steel':('Machined steel','71787D',.86,.27),
        'dark':('Midnight painted structure','243B49',.48,.42),'red':('Chronos red tooling','9C3231',.42,.40),
        'rubber':('Matte rubber and belts','151E24',.04,.76),'black':('Socket recess','10191E',.12,.6),
        'floor':('Architectural mineral floor','45555E',.10,.72),'white':('Ceramic electrical insulation','E3ECEF',.08,.59)
    }.items()}
    root=group('CHRONOS_PRODUCTIVE_SYSTEM',None,cols['Foundation'])
    root['concept']='Illustrative forming and assembly workcell; an institutional metaphor, not a commissioned Chronos factory or manufacturing specification.'
    foundation=group('System_Foundation',root,cols['Foundation'],stage=(0,.65,(0,0,.03)))
    box('Workshop_foundation',(4.80,2.20,.065),(0,.27,.0325),M['floor'],foundation,cols['Foundation'],.013)
    for x in [-2.23,2.23]:box('Foundation_control_joint',(.007,1.99,.001),(x,.27,.066),M['dark'],foundation,cols['Foundation'],.0003)
    workshop=group('Workshop_Structure',root,cols['Workshop'],stage=(.25,1.3,(0,0,.12)))
    # An open architectural bay, not a toy factory facade. No roof blocks tools.
    for x in [-2.14,.04,2.14]:
        beam('Rear_workshop_column',(x,1.11,.07),(x,1.11,1.64),.055,M['dark'],workshop,cols['Workshop'])
        box('Column_foot_plate',(.15,.15,.018),(x,1.11,.08),M['alloy'],workshop,cols['Workshop'],.003)
    beam('Open_workshop_header',(-2.17,1.11,1.64),(2.17,1.11,1.64),.07,M['dark'],workshop,cols['Workshop'])
    beam('Back_bay_diagonal',(-2.14,1.11,.20),(-.08,1.11,1.57),.022,M['steel'],workshop,cols['Workshop'])
    for x in [-1.10,1.05]:
        box('Technical_back_bench',(.90,.32,.04),(x,.83,.73),M['alloy'],workshop,cols['Workshop'],.005)
        for px in [x-.37,x+.37]:beam('Bench_support',(px,.83,.08),(px,.83,.71),.03,M['dark'],workshop,cols['Workshop'])
    box('Services_distribution_tray',(4.07,.08,.07),(0,1.03,.20),M['dark'],workshop,cols['Workshop'],.004)
    for x in [-.65,.65]:beam('Equipment_service_drop',(x,1.03,.20),(x,.35,.25),.023,M['rubber'],workshop,cols['Workshop'])
    machine('Forming_Unit',-.65,root,cols['Forming'],True,(.85,2.05,(0,0,.18)))
    machine('Assembly_Unit',.65,root,cols['Assembly'],False,(1.35,2.55,(0,0,.16)))
    transport=group('Transfer_Infrastructure',root,cols['Transport'],stage=(2.05,3.25,(0,-.12,.08)))
    for y in [-.245,.245]:
        box('Indexed_roller_bed_rail',(4.18,.035,.08),(0,y,.555),M['dark'],transport,cols['Transport'],.005)
        for x in [-1.8,-.65,.65,1.8]:beam('Conveyor_support',(x,y,.09),(x,y,.53),.034,M['dark'],transport,cols['Transport'])
    for i in range(29):
        x=-2.03+i*4.06/28
        roller=group(f'Transfer_Roller_{i:02}',transport,cols['Transport'],(x,0,.564))
        cylinder('Roller_shell',.035,.44,(0,0,0),M['alloy'],roller,cols['Transport'],'Y',20)
        for y in [-.223,.223]:cylinder('Roller_axle',.010,.035,(0,y,0),M['steel'],roller,cols['Transport'],'Y',16)
        box('Roller_surface_index',(.002,.39,.001),(0,0,.035),M['dark'],roller,cols['Transport'],.0003)
    box('Conveyor_drive_motor',(.15,.20,.15),(-1.97,.36,.51),M['dark'],transport,cols['Transport'],.012)
    cylinder('Drive_gearbox',.064,.07,(-1.97,.25,.51),M['alloy'],transport,cols['Transport'],'Y',24)
    incoming=group('Input_Staging',root,cols['Input'],stage=(2.35,3.35,(-.10,0,.05)))
    box('Input_stock_bench',(.68,.56,.04),(-1.72,.55,.63),M['dark'],incoming,cols['Input'],.006)
    for x in [-1.99,-1.45]:beam('Stock_rack_leg',(x,.65,.08),(x,.65,.61),.032,M['dark'],incoming,cols['Input'])
    for i in range(6):box('Flat_cut_material_stack',(.410,.330,.004),(-1.72,.55,.659+i*.009),M['alloy'],incoming,cols['Input'],.001)
    feed=group('Input_Feed_Blank',incoming,cols['Input'],(-1.72,.28,.718))
    box('Next_blank_in_feed',(.410,.330,.004),(0,0,0),M['alloy'],feed,cols['Input'],.001)
    for x in [-1.90,-1.54]:box('Input_transfer_support',(.018,.48,.02),(x,.36,.703),M['steel'],incoming,cols['Input'],.002)
    outgoing=group('Output_Staging',root,cols['Output'],stage=(2.65,3.6,(.10,0,.05)))
    box('Finished_stock_bench',(.68,.60,.04),(1.72,.54,.64),M['dark'],outgoing,cols['Output'],.006)
    for x in [1.45,1.99]:beam('Finished_rack_leg',(x,.65,.08),(x,.65,.62),.032,M['dark'],outgoing,cols['Output'])
    for x in [1.61,1.83]:box('Output_side_transfer_support',(.016,.86,.02),(x,.24,.654),M['steel'],outgoing,cols['Output'],.002)
    pusher=group('Output_Pusher',outgoing,cols['Output'],(1.72,-.30,.685))
    annulus('Output_pneumatic_housing',.010,.025,.23,(0,-.115,0),M['dark'],pusher,cols['Output'],'Y',24)
    rod=group('Output_Pusher_Rod',pusher,cols['Output'],(0,.09,0))
    cylinder('Side_transfer_rod',.009,.18,(0,0,0),M['steel'],rod,cols['Output'],'Y',20)
    blade=group('Output_Pusher_Blade',pusher,cols['Output'],(0,.18,0))
    box('Side_transfer_paddle',(.292,.02,.04),(0,0,0),M['dark'],blade,cols['Output'],.003)
    # A single hero workpiece demonstrates one complete, physically staged pass.
    carrier=group('Work_Carrier',root,cols['Workpiece'],(-.65,0,.655))
    plate('Open_forming_carrier',(.48,.40,.09),(0,0,0),M['dark'],carrier,cols['Workpiece'],opening=(.314,.234))
    for x in [-.205,.205]:
        for y in [-.165,.165]:bolt('Carrier_fixture_fixing',(x,y,.048),carrier,cols['Workpiece'],'Z',.008)
    tray=group('Workpiece_Tray',carrier,cols['Workpiece'],(0,0,.002))
    box('Workpiece_bottom',(.300,.220,.003),(0,0,.0015),M['alloy'],tray,cols['Workpiece'],.0007)
    for axis in ['X','Y']:
        for side in [-1,1]:
            pos=(side*.15,0,0) if axis=='X' else (0,side*.11,0)
            hinge=group('Fold_'+axis+('_Left' if side<0 else '_Right'),tray,cols['Workpiece'],pos)
            hinge['fold_axis_three']='Z' if axis=='X' else 'X';hinge['fold_sign']=side
            size=(.055,.216,.003) if axis=='X' else (.296,.055,.003)
            center=(side*.0275,0,.0015) if axis=='X' else (0,side*.0275,.0015)
            box('Folded_sheet_wall',size,center,M['alloy'],hinge,cols['Workpiece'],.0007)
            if axis=='X':hinge.rotation_euler.y=-side*math.pi/2
            else:hinge.rotation_euler.x=side*math.pi/2
    lid=group('Cover_Shuttle',root,cols['Workpiece'],(.65,.59,.945))
    box('Moving_service_cover',(.312,.232,.006),(0,0,0),M['red'],lid,cols['Workpiece'],.002)
    for x in [-.12,.12]:
        for y in [-.08,.08]:bolt('Cover_captive_fixing',(x,y,.006),lid,cols['Workpiece'],'Z',.007)
    fork=group('Cover_Feed_Fork',root,cols['Workpiece'],(.65,.59,.92))
    for x in [-.10,.10]:box('Cover_feeder_fork',(.02,.31,.008),(x,0,.016),M['steel'],fork,cols['Workpiece'],.002)
    box('Fork_cross_member',(.37,.025,.025),(0,.10,.008),M['dark'],fork,cols['Workpiece'],.003)
    for x in [-.17,.17]:
        annulus('Fork_slide_bearing',.0095,.017,.055,(x,0,-.01),M['dark'],fork,cols['Workpiece'],'Y',24)
        box('Fork_bearing_mount',(.020,.13,.025),(x,.045,.002),M['dark'],fork,cols['Workpiece'],.002)
    # Save/review the assembled system with the first output on its staging bed.
    carrier.location.x=1.72;tray.location.y=.54;tray.location.z=.009;lid.location=(1.72,.54,.723)
    # Four exact zones, open transfer route, no labels floating over the model.
    print('Preparing presentation',flush=True);presentation(scene,cols['Presentation']);print('Presentation ready',flush=True)
    bpy.context.view_layer.update();graph=bpy.context.evaluated_depsgraph_get();triangles=0;meshcount=0
    for o in root.children_recursive:
        if o.type=='MESH':
            o.data.calc_loop_triangles();triangles+=len(o.data.loop_triangles);meshcount+=1
    for s in bpy.data.screens:
        for a in s.areas:
            if a.type=='VIEW_3D':a.spaces.active.region_3d.view_location=(0,.2,.8);a.spaces.active.region_3d.view_distance=6;a.spaces.active.shading.type='MATERIAL'
    print('Geometry counted',triangles,meshcount,flush=True);t=bpy.data.texts.new('START HERE');t.write('CHRONOS / PRODUCTIVE SYSTEM\nIllustrative open forming and assembly workcell, not a commissioned enterprise.\nAll source objects remain selectable. Runtime static surfaces are batched only AFTER saving this project.\nNamed groups control build stages, two guided rams, roller shells, work carrier, sheet wall hinges and cover shuttle.\nCoordinates: X follows production flow, Z up; GLB Y up.\nUse Review_hero, Review_reverse and Review_detail cameras. Presentation is excluded from GLB.\n')
    bpy.data.texts.new('build_productive_system.py').write(Path(__file__).read_text(encoding='utf-8'))
    bpy.context.preferences.filepaths.file_preview_type='NONE';bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'chronos_productive_system.blend'))
    batch_static(root);bpy.ops.object.select_all(action='DESELECT')
    for o in [root,*root.children_recursive]:o.select_set(True)
    bpy.context.view_layer.objects.active=root
    bpy.ops.export_scene.gltf(filepath=str(OUT/'chronos_productive_system.glb'),export_format='GLB',use_selection=True,export_apply=True,export_yup=True,export_extras=True,export_animations=False,export_cameras=False,export_lights=False)
    report={'blender_version':bpy.app.version_string,'source_meshes':meshcount,'triangles':triangles,'runtime_meshes':sum(o.type=='MESH' for o in root.children_recursive),'glb_bytes':(OUT/'chronos_productive_system.glb').stat().st_size,'external_assets':False,'product':'generic folded sheet-metal module with service cover','zones':['Input_Staging','Forming_Unit','Assembly_Unit','Output_Staging'],'runtime_static_batching':True}
    (OUT/'verification.json').write_text(json.dumps(report,indent=2),encoding='utf-8');print('SYSTEM_REPORT '+json.dumps(report))
    if not OPT.skip_render:
        for name in ['hero','reverse','detail']:
            scene.camera=bpy.data.objects['Review_'+name];scene.render.filepath=str(OUT/'previews'/f'{name}.png');bpy.ops.render.render(write_still=True)


def presentation(scene,col):
    box('Review_ground',(200,200,.03),(0,0,-.03),M['dark'],None,col,.001)
    scene.world=bpy.data.worlds.new('Midnight studio');scene.world.use_nodes=True;bg=scene.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.10,.15,.20,1);bg.inputs[1].default_value=.3
    for name,loc,power,size,color in [('Key',(-3,-4,6),2000,5,(1,.94,.87)),('Fill',(4,-1,4),1300,4,(.72,.84,1)),('Rim',(1,4,5),2400,3,(.88,.94,1))]:
        d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(name,d);col.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,.2,.8))-o.location).to_track_quat('-Z','Y').to_euler()
    for name,loc,target,lens in [('hero',(4.8,-6.6,5.2),(0,.18,.75),55),('reverse',(-4.8,-6.2,4.5),(0,.18,.75),52),('detail',(1.8,-3.2,2.7),(0,0,.95),50)]:
        d=bpy.data.cameras.new('Review_'+name);d.lens=lens;d.clip_start=.01;o=bpy.data.objects.new('Review_'+name,d);col.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
    scene.camera=bpy.data.objects['Review_hero'];scene.render.engine='CYCLES';scene.cycles.samples=32;scene.cycles.use_denoising=True;scene.render.resolution_x=OPT.resolution;scene.render.resolution_y=OPT.resolution;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.view_settings.view_transform='AgX'


if __name__=='__main__':build()
