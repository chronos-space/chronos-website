"""Human-scale airport and work props for the Chronos story. Original assets.
Blender Z up, X horizontal, Y inland. Root objects use world coordinates.
"""
import bpy,math,json,sys,argparse
from pathlib import Path
from mathutils import Vector
P=argparse.ArgumentParser();P.add_argument('--skip-render',action='store_true');P.add_argument('--resolution',type=int,default=1100)
OPT=P.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
OUT=Path(__file__).resolve().parent;(OUT/'previews').mkdir(parents=True,exist_ok=True)
CACHE={};TAU=math.tau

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


def lettering(text,pos,size,parent,col,mat,name):
    data=bpy.data.curves.new(name,'FONT');data.body=text;data.align_x='CENTER';data.align_y='CENTER';data.size=size;data.extrude=.002
    o=bpy.data.objects.new(name,data);col.objects.link(o);o.parent=parent;o.location=pos;o.rotation_euler=(math.pi/2,0,0);data.materials.append(mat)
    bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.convert(target='MESH');o.select_set(False);return o


def section_hull(name,rings,parent,col,mat):
    verts=[];faces=[];n=40
    for y,rx,rz,zcenter in rings:
        for i in range(n):a=i*TAU/n;verts.append((rx*math.cos(a),y,zcenter+rz*math.sin(a)))
    for j in range(len(rings)-1):
        for i in range(n):faces.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
    faces.extend([tuple(range(n-1,-1,-1)),tuple((len(rings)-1)*n+i for i in range(n))])
    data=bpy.data.meshes.new(name);data.from_pydata(verts,[],faces);data.update();o=add(name,data,mat,parent,col)
    import bmesh
    bm=bmesh.new();bm.from_mesh(data);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(data);bm.free()
    for p in data.polygons:p.use_smooth=True
    return o


def batch(root):
    buckets={};bpy.context.view_layer.update()
    for o in root.children_recursive:
        if o.type!='MESH':continue
        owner=o.parent
        while owner and not owner.get('moving_assembly'):owner=owner.parent
        buckets.setdefault((owner,o.data.materials[0]),[]).append(o)
    for (owner,mat),objects in buckets.items():
        if len(objects)<2:continue
        verts=[];faces=[];smooth=[];inv=owner.matrix_world.inverted()
        for o in objects:
            transform=inv@o.matrix_world;offset=len(verts);verts.extend(transform@v.co for v in o.data.vertices);faces.extend(tuple(i+offset for i in p.vertices) for p in o.data.polygons);smooth.extend(p.use_smooth for p in o.data.polygons)
        mesh=bpy.data.meshes.new(owner.name+'_batch');mesh.from_pydata(verts,[],faces);mesh.update()
        for p,s in zip(mesh.polygons,smooth):p.use_smooth=s
        add(owner.name+'_'+mat.name,mesh,mat,owner,objects[0].users_collection[0])
        for o in objects:bpy.data.objects.remove(o,do_unlink=True)
    for o in list(root.children_recursive):
        if o.type=='EMPTY' and not o.children and not o.get('moving_assembly'):bpy.data.objects.remove(o,do_unlink=True)


def main():
    global M
    bpy.ops.wm.read_factory_settings(use_empty=True);scene=bpy.context.scene;scene.unit_settings.system='METRIC';cols={}
    for n in ['Airport','Aircraft','Work_Props','Presentation']:
        c=bpy.data.collections.new(n);scene.collection.children.link(c);cols[n]=c
    M={k:material(*v) for k,v in {'dark':('Midnight architectural metal','243B49',.55,.39),'alloy':('Brushed aluminum','A7B4BD',.75,.31),'steel':('Steel hardware','71787D',.78,.33),'red':('Chronos red accents','9C3231',.22,.44),'floor':('Cool polished terrazzo','697B85',.18,.38),'glass':('Airport blue glazing','58839B',.20,.14),'rubber':('Rubber and seat fabric','17232D',0,.8),'paper':('Off white surface','E3ECEF',.08,.49),'black':('Recesses','10181D',0,.69)}.items()}
    p=M['glass'].node_tree.nodes.get('Principled BSDF');p.inputs['Alpha'].default_value=.20
    root=group('CHRONOS_HUMAN_STORY',None,cols['Airport'])
    terminal=group('Airport_Terminal',root,cols['Airport'],(0,-16,0))
    box('Departure_floor',(11.4,15.4,.10),(0,.5,.05),M['floor'],terminal,cols['Airport'],.015)
    for x in [-5.5,5.5]:
        box('Window_sill',(.18,15,.10),(x,.5,.58),M['alloy'],terminal,cols['Airport'],.01)
        box('Window_upper_mullion',(.13,15,.15),(x,.5,3.65),M['dark'],terminal,cols['Airport'],.015)
        for y in [-6,-3,0,3,6]:beam('Vertical_window_mullion',(x,y,.10),(x,y,3.7),.075,M['alloy'],terminal,cols['Airport'])
        box('Airport_window_glass',(.018,15,3.0),(x,.5,2.1),M['glass'],terminal,cols['Airport'],.003)
    for y in [-5.5,-3,-.5,2,4.5,7]:
        box('Terrazzo_joint',(10.7,.008,.002),(0,y,.102),M['steel'],terminal,cols['Airport'],.0005)
    for x in [-3.5,0,3.5]:box('Floor_long_joint',(.006,14.7,.002),(x,.5,.103),M['steel'],terminal,cols['Airport'],.0004)
    for y in [-2.4,1.6]:
        seats=group('Airport_linked_seating_'+str(y),terminal,cols['Airport'],(-3.1,y,0))
        beam('Seat_crossmember',(-1,0,.37),(1,0,.37),.07,M['steel'],seats,cols['Airport'])
        for x in [-.8,0,.8]:
            box('Seat_pan',(.64,.54,.055),(x,0,.46),M['rubber'],seats,cols['Airport'],.025)
            back=box('Seat_back',(.64,.065,.56),(x,.25,.76),M['rubber'],seats,cols['Airport'],.025);back.rotation_euler.x=-.10
            for side in [-1,1]:beam('Seat_armrest',(x+side*.31,-.20,.68),(x+side*.31,.25,.68),.03,M['alloy'],seats,cols['Airport'])
        for x in [-.85,.85]:beam('Seat_support',(x,0,.10),(x,0,.39),.06,M['steel'],seats,cols['Airport'])
    gate=group('Departure_Gate',terminal,cols['Airport'],(1.4,6.4,0))
    for x in [-1.25,1.25]:beam('Gate_jamb',(x,0,.1),(x,0,2.6),.085,M['alloy'],gate,cols['Airport'])
    box('Gate_header',(2.65,.14,.26),(0,0,2.65),M['dark'],gate,cols['Airport'],.02)
    lettering('DEPARTURES',(0,-.083,2.65),.225,gate,cols['Airport'],M['paper'],'Departure_header_type')
    box('Gate_number_panel',(.8,.12,.52),(1.9,0,2.5),M['dark'],gate,cols['Airport'],.025)
    lettering('02',(1.9,-.07,2.5),.33,gate,cols['Airport'],M['paper'],'Gate_number')
    # Open glass door leaves retain a visibly walkable central opening.
    for x in [-1.85,1.85]:box('Open_gate_glass',(.9,.026,2.28),(x,.02,1.25),M['glass'],gate,cols['Airport'],.005)
    for y in [-3.5,-.5,2.5]:
        cylinder('Queue_stanchion',.035,.87,(3.15,y,.53),M['alloy'],terminal,cols['Airport'],'Z',20)
        cylinder('Queue_post_base',.15,.025,(3.15,y,.12),M['steel'],terminal,cols['Airport'],'Z',24)
    for y in [-2,1]:box('Queue_belt',(.018,2.96,.045),(3.15,y,.97),M['red'],terminal,cols['Airport'],.003)
    # The apron and aircraft establish departure without replicating an airport.
    apron=group('Airport_Apron',root,cols['Aircraft'])
    box('Coastal_apron',(32,25,.18),(-10,-20,-.05),M['floor'],apron,cols['Aircraft'],.04)
    for y in [-27,-23,-19,-15]:box('Apron_marking',(10,.04,.003),(-13,y,.047),M['paper'],apron,cols['Aircraft'],.001)
    plane=group('Distant_Aircraft',root,cols['Aircraft'],(-12,-17,.5))
    section_hull('Aircraft_fuselage',[(-8,.03,.06,1.2),(-7,.5,.52,1.2),(-5.5,.75,.75,1.2),(3,.75,.75,1.2),(5.5,.47,.52,1.35),(7,.05,.13,1.65)],plane,cols['Aircraft'],M['paper'])
    for side in [-1,1]:
        verts=[(side*.5,-1,.95),(side*7.5,2.4,.85),(side*7.0,3.15,.83),(side*.5,1.8,.90),(side*.5,-1,.80),(side*7.5,2.4,.76),(side*7.0,3.15,.75),(side*.5,1.8,.77)]
        mesh=bpy.data.meshes.new('Swept_wing');mesh.from_pydata(verts,[],[(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)]);mesh.update();bevel(add('Swept_wing',mesh,M['alloy'],plane,cols['Aircraft']),.03)
        annulus('Engine_nacelle',.29,.40,1.25,(side*2.8,.8,.58),M['paper'],plane,cols['Aircraft'],'Y',32)
        cylinder('Engine_fan',.28,.05,(side*2.8,.17,.58),M['dark'],plane,cols['Aircraft'],'Y',24)
        for y in range(-5,5):box('Aircraft_window',(.025,.20,.18),(side*.748,y*.65,1.44),M['dark'],plane,cols['Aircraft'],.025)
    tail=box('Vertical_tail',(.09,2.1,1.7),(0,5.6,2.45),M['dark'],plane,cols['Aircraft'],.06);tail.rotation_euler.x=-.22
    box('Tailplane',(5,1.1,.10),(0,5.6,1.35),M['alloy'],plane,cols['Aircraft'],.04)
    for x in [-.55,.55]:
        cylinder('Landing_strut',.055,.43,(x,1.5,.28),M['steel'],plane,cols['Aircraft'],'Z',20)
        cylinder('Landing_tyre',.19,.13,(x,1.5,.11),M['rubber'],plane,cols['Aircraft'],'X',24)
    # A close, empty technical workplace contrasts with the commercial cycle.
    idle=group('Idle_Development_Bench',root,cols['Work_Props'],(-9,0,0))
    box('Unoccupied_worktop',(2.0,.85,.065),(0,0,.83),M['alloy'],idle,cols['Work_Props'],.016)
    for x in [-.83,.83]:
        for y in [-.30,.30]:beam('Idle_bench_leg',(x,y,.04),(x,y,.80),.05,M['dark'],idle,cols['Work_Props'])
    box('Unfinished_chassis',(.38,.27,.04),(.15,0,.89),M['dark'],idle,cols['Work_Props'],.006)
    for x in [-.14,.14]:beam('Unfinished_project_upright',(x+.15,0,.91),(x+.15,0,1.10),.02,M['alloy'],idle,cols['Work_Props'])
    box('Unpowered_display',(.48,.04,.31),(-.55,.23,1.09),M['dark'],idle,cols['Work_Props'],.01)
    box('Unpowered_glass',(.44,.006,.27),(-.55,.207,1.09),M['black'],idle,cols['Work_Props'],.004)
    for n in range(3):box('Unused_reference_book',(.28,.20,.028),(.65,.18,.88+n*.032),M['paper'],idle,cols['Work_Props'],.005)
    chair=group('Empty_technical_chair',idle,cols['Work_Props'],(.15,-.9,0))
    box('Chair_seat',(.44,.43,.055),(0,0,.48),M['rubber'],chair,cols['Work_Props'],.03)
    box('Chair_back',(.43,.06,.4),(0,.20,.73),M['dark'],chair,cols['Work_Props'],.02)
    cylinder('Chair_column',.04,.4,(0,0,.25),M['steel'],chair,cols['Work_Props'],'Z',20)
    for a in [0,math.pi/2]:bar=box('Chair_base',(.52,.035,.03),(0,0,.075),M['steel'],chair,cols['Work_Props'],.008);bar.rotation_euler.z=a
    # Finished output, collaborative training and market preparation use human
    # scale props rather than a second miniature city.
    rack=group('Lab_Finished_Rack',root,cols['Work_Props'],(22,7.9,0))
    box('Finished_product_table',(1.9,.82,.05),(0,0,1.12),M['alloy'],rack,cols['Work_Props'],.01)
    for x in [-.8,.8]:
        for y in [-.3,.3]:beam('Output_rack_leg',(x,y,.03),(x,y,1.10),.045,M['dark'],rack,cols['Work_Props'])
    cart=group('Supplier_Market_Cart',root,cols['Work_Props'],(28,3.2,0))
    box('Market_cart_platform',(.9,.7,.055),(0,0,.18),M['dark'],cart,cols['Work_Props'],.02)
    for x in [-.34,.34]:
        for y in [-.25,.25]:cylinder('Cart_tyre',.10,.055,(x,y,.10),M['rubber'],cart,cols['Work_Props'],'X',24)
    for x in [-.38,.38]:beam('Cart_handle_upright',(x,.42,.18),(x,.42,1.0),.025,M['alloy'],cart,cols['Work_Props'])
    beam('Cart_push_handle',(-.38,.42,1.0),(.38,.42,1.0),.028,M['alloy'],cart,cols['Work_Props'])
    for x in [-.21,.21]:
        box('Finished_module_in_transit',(.30,.22,.055),(x,-.04,.2375),M['alloy'],cart,cols['Work_Props'],.006)
        box('Transit_service_cover',(.306,.226,.006),(x,-.04,.269),M['red'],cart,cols['Work_Props'],.002)
    box('Market_label_panel',(.72,.02,.16),(0,-.36,.32),M['paper'],cart,cols['Work_Props'],.006)
    lettering('DOMESTIC / EXPORT',(0,-.374,.32),.064,cart,cols['Work_Props'],M['dark'],'Market_preparation_label')
    presentation(scene,cols['Presentation']);bpy.context.view_layer.update()
    bpy.data.texts.new('START HERE').write('Original airport, aircraft and work props. No real airport, airline or enterprise is depicted.\nHuman rigged characters load separately. Animation pivots remain named.\n')
    bpy.data.texts.new('build_environment.py').write(Path(__file__).read_text(encoding='utf-8'));bpy.context.preferences.filepaths.file_preview_type='NONE';bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'human_story_environment.blend'))
    source=sum(o.type=='MESH' for o in root.children_recursive);batch(root);bpy.ops.object.select_all(action='DESELECT')
    for o in [root,*root.children_recursive]:o.select_set(True)
    bpy.context.view_layer.objects.active=root;bpy.ops.export_scene.gltf(filepath=str(OUT/'human_story_environment.glb'),export_format='GLB',use_selection=True,export_apply=True,export_yup=True,export_extras=True,export_animations=False,export_cameras=False,export_lights=False)
    report={'blender_version':bpy.app.version_string,'source_meshes':source,'runtime_meshes':sum(o.type=='MESH' for o in root.children_recursive),'glb_bytes':(OUT/'human_story_environment.glb').stat().st_size,'original_environment':True};(OUT/'environment-verification.json').write_text(json.dumps(report,indent=2),encoding='utf-8');print(json.dumps(report),flush=True)
    if not OPT.skip_render:
        scene.camera=bpy.data.objects['Review_departure'];scene.render.filepath=str(OUT/'previews'/'airport.png');bpy.ops.render.render(write_still=True)


def presentation(scene,col):
    scene.world=bpy.data.worlds.new('Departure daylight');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.12,.17,.23,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.5
    for n,loc,power,size in [('Key',(-8,-20,10),3000,8),('Fill',(6,-10,6),1800,6)]:
        d=bpy.data.lights.new(n,'AREA');d.energy=power;d.size=size;o=bpy.data.objects.new(n,d);col.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,-16,1))-o.location).to_track_quat('-Z','Y').to_euler()
    d=bpy.data.cameras.new('Review_departure');d.lens=36;o=bpy.data.objects.new('Review_departure',d);col.objects.link(o);o.location=(4,-22,2.2);o.rotation_euler=(Vector((0,-14,1.3))-o.location).to_track_quat('-Z','Y').to_euler();scene.camera=o
    scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=True;scene.render.resolution_x=OPT.resolution;scene.render.resolution_y=round(OPT.resolution*.65);scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.view_settings.view_transform='AgX'


if __name__=='__main__':main()
