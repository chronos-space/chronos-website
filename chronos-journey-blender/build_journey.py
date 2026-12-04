"""Original coastal institutional journey. Blender 5.2 / 4.3+.
X follows the camera journey; Y inland; Z up. No external assets.
Run blender --background --factory-startup --python build_journey.py
"""
import argparse,json,math,sys,random
from pathlib import Path
import bpy
from mathutils import Vector
P=argparse.ArgumentParser();P.add_argument('--skip-render',action='store_true');P.add_argument('--resolution',type=int,default=1000)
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


def sphere(name,scale,pos,mat,parent,col):
    key=('sphere',tuple(scale),mat.name)
    if key not in CACHE:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=10,radius=1);o=bpy.context.object;o.scale=scale
        bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
        for polygon in o.data.polygons:polygon.use_smooth=True
        CACHE[key]=o.data;bpy.data.objects.remove(o,do_unlink=True)
    return add(name,CACHE[key],mat,parent,col,pos)


def person(name,pos,parent,col):
    o=group(name,parent,col,pos)
    # Dignified, anonymous architectural figures with human proportions.
    sphere('Head',(.095,.092,.12),(0,0,1.66),M['figure'],o,col)
    sphere('Clothed_torso',(.19,.105,.29),(0,0,1.22),M['cloth'],o,col)
    box('Collar',(.13,.08,.035),(0,0,1.53),M['figure'],o,col,.01)
    for side in [-1,1]:
        leg=group(name+'_Leg_'+str(side),o,col,(side*.085,0,.96));leg['walk_owner']=name;leg['walk_sign']=side
        beam('Trouser_leg',(0,0,0),(side*.025,side*.04,-.84),.105,M['cloth'],leg,col)
        box('Shoe',(.12,.24,.08),(side*.025,-.055,-.88),M['black'],leg,col,.025)
        beam('Sleeved_arm',(side*.18,0,1.44),(side*.26,-.04,1.02),.083,M['cloth'],o,col)
        sphere('Hand',(.044,.037,.068),(side*.26,-.04,.96),M['figure'],o,col)
    box('Carried_project_folio',(.29,.075,.22),(.26,-.035,.83),M['paper'],o,col,.006)
    return o


def workstation(name,pos,parent,col):
    o=group(name,parent,col,pos)
    box('Worktop',(1.6,.72,.055),(0,0,.79),M['alloy'],o,col,.012)
    for x in [-.67,.67]:
        for y in [-.25,.25]:beam('Bench_leg',(x,y,.05),(x,y,.77),.045,M['dark'],o,col)
    box('Display_case',(.48,.035,.31),(0,.20,1.07),M['dark'],o,col,.012)
    box('Display_surface',(.445,.004,.27),(0,.180,1.075),M['glass'],o,col,.003)
    beam('Display_stand',(0,.22,.82),(0,.22,.96),.036,M['steel'],o,col)
    box('Keyboard',(.38,.13,.018),(0,-.08,.832),M['dark'],o,col,.003)
    for i in range(3):box('Research_book',(.25,.18,.026),(-.54,.13,.835+i*.029),M['paper'] if i%2 else M['dark'],o,col,.003)
    box('Drawing_sheet',(.34,.24,.002),(.50,-.06,.824),M['paper'],o,col,.0003)
    for i in range(4):box('Drawing_technical_line',(.23-i*.035,.001,.0003),(.50,-.13+i*.04,.8255),M['blue'],o,col,.0001)
    box('Instrument_base',(.21,.16,.04),(.55,.19,.85),M['dark'],o,col,.003)
    cylinder('Measurement_column',.014,.22,(.55,.19,.98),M['steel'],o,col,'Z',16)
    beam('Measurement_arm',(.55,.19,1.07),(.65,.12,1.07),.012,M['steel'],o,col)
    return o


def building(name,pos,size,parent,col,balconies=False):
    o=empty(name,parent,col,pos);w,d,h=size
    box('Rendered_concrete_shell',(w,d,h),(0,0,h/2),M['concrete'],o,col,.065)
    box('Flat_roof_parapet',(w+.12,d+.12,.16),(0,0,h+.05),M['stone'],o,col,.02)
    floors=max(2,int(h/2.35));bays=max(2,int(w/1.35))
    for floor in range(floors):
        z=1.25+floor*(h-.6)/floors
        for bay in range(bays):
            x=(bay-(bays-1)/2)*w/(bays+.2)
            box('Recessed_window',(.68,.035,.99),(x,-d/2-.025,z),M['glass'],o,col,.015)
        if balconies and floor%2==0:
            box('Cantilevered_balcony',(w*.85,.74,.095),(0,-d/2-.35,z-.55),M['stone'],o,col,.012)
            beam('Balcony_guard',(-w*.40,-d/2-.70,z-.2),(w*.40,-d/2-.70,z-.2),.033,M['steel'],o,col)
            for x in [-w*.4,0,w*.4]:beam('Guard_upright',(x,-d/2-.7,z-.5),(x,-d/2-.7,z-.05),.02,M['steel'],o,col)
    for side in [-1,1]:
        for j in range(2):
            for floor in range(floors):box('Side_window',(.035,.75,.98),(side*(w/2+.02),(j-.5)*d*.38,1.25+floor*(h-.6)/floors),M['glass'],o,col,.01)
    cylinder('Rooftop_water_tank',.38,.72,(w*.25,0,h+.48),M['dark'],o,col,'Z',20)
    box('Roof_service_room',(w*.32,d*.35,.95),(-w*.2,d*.15,h+.60),M['concrete'],o,col,.03)
    return o


def container(name,pos,parent,col,color='dark',scale=1):
    o=group(name,parent,col,pos)
    box('Container_shell',(4.2*scale,1.6*scale,1.65*scale),(0,0,.825*scale),M[color],o,col,.035*scale)
    for i in range(14):
        for side in [-1,1]:box('Corrugated_side',(.045*scale,.045*scale,1.48*scale),((-1.9+i*.29)*scale,side*.81*scale,.825*scale),M[color],o,col,.007*scale)
    for y in [-.39,.39]:
        box('Container_door',(.025,.72*scale,1.46*scale),(2.115*scale,y*scale,.825*scale),M['steel'],o,col,.008)
        cylinder('Door_lock_bar',.014*scale,1.3*scale,(2.14*scale,y*scale,.825*scale),M['alloy'],o,col,'Z',12)
    return o


def workshop(name,pos,parent,col):
    o=group(name,parent,col,pos)
    pieces=[]
    def piece(label):
        # Only the central institution needs individual portal choreography.
        # Distant future bays batch their static frames for a cheaper pullback.
        if name.startswith('Future_'):return o
        p=group(name+'_'+label,o,col);p['assembly_owner']=name;p['assembly_index']=len(pieces);pieces.append(p);return p
    for x in [-5.5,0,5.5]:
        for y in [0,6.8]:
            p=piece('Column_'+str(len(pieces)));beam('Steel_portal_column',(x,y,.12),(x,y,4.5),.14,M['dark'],p,col)
            box('Column_base',(.38,.38,.08),(x,y,.10),M['steel'],p,col,.01)
    for x in [-5.5,0,5.5]:beam('Open_roof_beam',(x,0,4.5),(x,6.8,4.5),.18,M['dark'],piece('Roof_'+str(len(pieces))),col)
    for y in [0,6.8]:beam('Longitudinal_frame',(-5.6,y,4.5),(5.6,y,4.5),.20,M['dark'],piece('Header_'+str(len(pieces))),col)
    p=piece('Rear_panel');box('Rear_rendered_wall',(11.2,.16,3.1),(0,6.8,1.65),M['stone'],p,col,.02)
    box('Rear_clerestory',(10.8,.035,1.04),(0,6.69,3.65),M['glass'],p,col,.008)
    box('Service_side_wall',(.16,3.8,2.1),(-5.5,4.8,1.1),M['stone'],piece('Side_panel'),col,.02)
    box('Red_structural_brace',(.10,6.2,.11),(-5.35,3.4,3.05),M['red'],o,col,.007)
    return o


def batch(root):
    batches={}
    for o in list(root.children_recursive):
        if o.type!='MESH':continue
        owner=o.parent
        while owner and not owner.get('moving_assembly'):owner=owner.parent
        batches.setdefault((owner,o.data.materials[0].name),[]).append(o)
    bpy.context.view_layer.update()
    for (owner,mat),objects in batches.items():
        if len(objects)<2:continue
        inverse=owner.matrix_world.inverted();verts=[];faces=[];smooth_faces=[]
        for o in objects:
            matrix=inverse@o.matrix_world;offset=len(verts);verts.extend(matrix@v.co for v in o.data.vertices);faces.extend(tuple(offset+i for i in p.vertices) for p in o.data.polygons);smooth_faces.extend(p.use_smooth for p in o.data.polygons)
        data=bpy.data.meshes.new(owner.name+'_batch');data.from_pydata(verts,[],faces);data.update()
        for polygon,smoothed in zip(data.polygons,smooth_faces):polygon.use_smooth=smoothed
        add(owner.name+'__'+mat.replace(' ','_'),data,bpy.data.materials[mat],owner,objects[0].users_collection[0])
        for o in objects:bpy.data.objects.remove(o,do_unlink=True)
    for o in list(root.children_recursive):
        if o.type=='EMPTY' and not o.children and not o.get('moving_assembly'):bpy.data.objects.remove(o,do_unlink=True)


def main():
    global M
    random.seed(14);bpy.ops.wm.read_factory_settings(use_empty=True);scene=bpy.context.scene;scene.unit_settings.system='METRIC';cols={}
    for name in ['Coast','Port','City','Campus','People','Laboratory','Future','Presentation']:
        c=bpy.data.collections.new(name);scene.collection.children.link(c);cols[name]=c
    M={k:material(*v) for k,v in {
      'alloy':('Satin aluminum','A7B4BD',.75,.36),'steel':('Dark machined steel','71787D',.8,.34),
      'dark':('Midnight structure','243B49',.35,.48),'red':('Chronos brick red','9C3231',.35,.43),
      'black':('Graphite rubber','141E24',.02,.78),'paper':('Research paper','E3ECEF',0,.82),
      'concrete':('Coastal render','89979C',.03,.77),'stone':('Pale mineral wall','B5B8B0',.03,.85),
      'glass':('Muted blue architectural glazing','284C61',.52,.29),'road':('Asphalt','34444F',.02,.91),
      'ground':('Terraced coastal ground','53656F',.02,.9),'figure':('Anonymous human silhouette','9AA9B0',.02,.85),
      'cloth':('Quiet technical clothing','2C3E4A',0,.95),'blue':('Blueprint ink','3C82A2',.12,.64)
    }.items()}
    root=group('CHRONOS_JOURNEY_WORLD',None,cols['Coast']);root['concept']='An original compressed coastal setting, not a map or record of existing Chronos enterprises.'
    coast=group('Persistent_Coast',root,cols['Coast'])
    box('Coastal_terrain',(150,64,.25),(8,23,-.16),M['ground'],coast,cols['Coast'],.05)
    box('Continuous_coastal_road',(110,4.5,.055),(8,-3.5,.005),M['road'],coast,cols['Coast'],.01)
    box('Seawall',(110,.38,.65),(8,-6.0,-.05),M['concrete'],coast,cols['Coast'],.05)
    for x in range(-42,62,4):box('Road_center_mark',(1.5,.06,.004),(x,-3.5,.036),M['paper'],coast,cols['Coast'],.0005)
    for x in [-31,-9,8,24,41]:
        box('Inland_access_road',(2.6,27,.04),(x,10,.004),M['road'],coast,cols['Coast'],.006)
    port=group('Import_Port',root,cols['Port'])
    box('Quay',(20,8,.4),(-26,-7.4,-.05),M['concrete'],port,cols['Port'],.06)
    for x in [-33,-26,-19]:box('Quay_fender',(.7,.24,.9),(x,-11.5,.0),M['black'],port,cols['Port'],.05)
    for i,(x,y,z) in enumerate([(-31,-7,.16),(-26,-7,.16),(-26,-7,1.82),(-20.5,-7,.16)]):container('Port_Container_'+str(i),(x,y,z),port,cols['Port'],'dark' if i%2 else 'steel')
    crane=group('Port_Gantry',port,cols['Port'],(-30,-8,0))
    for x in [-2.5,2.5]:
        for y in [-1.3,1.3]:beam('Gantry_leg',(x,y,.2),(x,y,8.5),.25,M['steel'],crane,cols['Port'])
    beam('Gantry_bridge',(-3,0,8.5),(6.8,0,8.5),.42,M['dark'],crane,cols['Port'])
    for x in [-1,0,1]:beam('Gantry_spreader_cable',(x,0,8.4),(x,0,4.3),.025,M['steel'],crane,cols['Port'])
    box('Spreader',(2.8,1.1,.15),(0,0,4.3),M['red'],crane,cols['Port'],.02)
    boat=group('Trading_Vessel',root,cols['Port'],(-25,-15,-.15))
    # A slender displacement hull with a shaped bow, deck and aft bridge.
    verts=[(-7,-1.8,0),(5.5,-1.8,0),(7,0,0),(5.5,1.8,0),(-7,1.8,0),(-6.7,-1.45,-1),(5,-1.45,-1),(6.4,0,-.9),(5,1.45,-1),(-6.7,1.45,-1)]
    faces=[(0,1,2,3,4),(5,9,8,7,6)]+[(i,(i+1)%5,(i+1)%5+5,i+5) for i in range(5)]
    mesh=bpy.data.meshes.new('Original_hull');mesh.from_pydata(verts,[],faces);mesh.update();bevel(add('Trading_hull',mesh,M['dark'],boat,cols['Port']),.10)
    box('Vessel_deck',(11.8,3.1,.14),(-.5,0,.10),M['steel'],boat,cols['Port'],.04)
    box('Aft_bridge',(2.0,2.8,1.5),(-5.2,0,.9),M['paper'],boat,cols['Port'],.06)
    box('Bridge_glass',(1.9,.03,.45),(-5.2,-1.42,1.2),M['glass'],boat,cols['Port'],.01)
    for i,x in enumerate([-2.8,1.6]):container('Vessel_cargo_'+str(i),(x,0,.2),boat,cols['Port'],'steel',.8)
    city=group('Commercial_City',root,cols['City'])
    for i,(x,y,w,d,h) in enumerate([(-16,4,4.6,4.2,10),(-10,5,4.0,3.6,7),(-21,8,4,4,13),(-14,12,4.2,4.0,14),(-7,14,4.2,4.2,11),(-25,17,5,5,16),(-2,19,4.0,4,9)]):building('Coastal_building_'+str(i),(x,y,0),(w,d,h),city,cols['City'],i%2==0)
    box('Retail_arcade',(7.2,2.0,2.4),(-13,.7,1.2),M['stone'],city,cols['City'],.045)
    for x in [-15.3,-13,-10.7]:box('Retail_intake',(.95,.03,1.9),(x,-.32,1.0),M['glass'],city,cols['City'],.005)
    # Underdeveloped productive lot stays inactive in the first chapter.
    idle=group('Inactive_Lot',root,cols['City'],(4,3,0))
    box('Empty_work_pad',(5,3,.09),(0,0,.05),M['concrete'],idle,cols['City'],.015)
    for x in [-2.3,2.3]:beam('Unoccupied_frame',(x,0,.10),(x,0,1.8),.06,M['steel'],idle,cols['City'])
    campus=group('University_Campus',root,cols['Campus'])
    box('University_rear_wing',(12,4,5),(-.5,11,2.5),M['stone'],campus,cols['Campus'],.07)
    for x in [-5,-3,-1,1,3,5]:
        box('University_window',(1.35,.04,2.1),(x,8.97,3.3),M['glass'],campus,cols['Campus'],.012)
        beam('Campus_colonnade',(x,7.6,.1),(x,7.6,3.3),.18,M['concrete'],campus,cols['Campus'])
    box('Campus_pergola',(12.2,1.6,.17),(-.5,8.1,3.4),M['stone'],campus,cols['Campus'],.025)
    for i,(x,y) in enumerate([(-3,5.6),(0,5.6),(3,5.6)]):workstation('Campus_Workstation_'+str(i),(x,y,0),campus,cols['Campus'])
    incomplete=group('Unfinished_Project',campus,cols['Campus'],(0,5.6,.83))
    for x in [-.22,.22]:beam('Open_prototype_rail',(x,0,0),(x,0,.27),.025,M['alloy'],incomplete,cols['Campus'])
    box('Incomplete_project_base',(.6,.38,.025),(0,0,.02),M['dark'],incomplete,cols['Campus'],.004)
    for i,(x,y) in enumerate([(-3,4.65),(0,4.65),(3,4.65)]):person('Departing_Expertise_'+str(i),(x,y,0),root,cols['People'])
    lab=workshop('Institution_Framework',(18,5.6,0),root,cols['Laboratory'])
    for i,(x,y) in enumerate([(14,10.3),(18,10.3),(22,10.3)]):workstation('Organized_Workstation_'+str(i),(x,y,0),root,cols['Laboratory'])
    for i,(x,y) in enumerate([(13.8,9.3),(18,9.3),(22.2,9.3)]):person('Institution_Team_'+str(i),(x,y,0),root,cols['People'])
    # The brand becomes a physical plate on the institution, not a hologram.
    sign=group('Chronos_Physical_Sign',lab,cols['Laboratory'],(3.45,6.65,3.85))
    box('Sign_backplate',(3.3,.10,1.10),(0,0,0),M['paper'],sign,cols['Laboratory'],.025)
    font=bpy.data.curves.new('Chronos_sign_lettering','FONT');font.body='CHRONOS';font.align_x='CENTER';font.align_y='CENTER';font.size=.49;font.extrude=.004;font.space_character=1.05
    text=bpy.data.objects.new('CHRONOS_mounted_lettering',font);cols['Laboratory'].objects.link(text);text.parent=sign;text.location=(0,-.059,-.04);text.rotation_euler=(math.pi/2,0,0);text.data.materials.append(M['red']);bpy.context.view_layer.objects.active=text;text.select_set(True);bpy.ops.object.convert(target='MESH');text.select_set(False)
    for i,(x,y) in enumerate([(32,5),(37,17),(23,23)]):
        future=workshop('Future_Enterprise_'+str(i),(x,y,0),root,cols['Future'])
        workstation('Future_Technical_Bench_'+str(i),(x-2,y+4.5,0),future,cols['Future'])
        # Local placement for this bench under its enterprise frame.
        bench=bpy.data.objects['Future_Technical_Bench_'+str(i)];bench.location=(-2,4.5,0)
        for j in range(3):box('Supplier_component_bin',(.68,.48,.38),(1.2+j*.9,3,.24),M['alloy'],future,cols['Future'],.025)
        box('Workshop_tooling_table',(2.4,1.1,.12),(2,1.7,.95),M['steel'],future,cols['Future'],.02)
        for px in [1.0,3.0]:beam('Tooling_support',(px,1.7,.1),(px,1.7,.92),.07,M['dark'],future,cols['Future'])
    for i in range(9):
        cargo=group('Flow_Pallet_'+str(i),root,cols['Port'])
        box('Transport_pallet',(.8,.65,.10),(0,0,.05),M['dark'],cargo,cols['Port'],.008)
        for x in [-.27,.27]:
            for y in [-.24,.24]:cylinder('Pallet_caster',.07,.045,(x,y,-.045),M['black'],cargo,cols['Port'],'Y',16)
        for px in [-.19,.19]:box('Moving_goods',(.34,.51,.38),(px,0,.30),M['paper'] if i<5 else M['red'],cargo,cols['Port'],.015)
    presentation(scene,cols['Presentation']);bpy.context.view_layer.update()
    source=sum(o.type=='MESH' for o in root.children_recursive)
    bpy.data.texts.new('START HERE').write('Original Chronos coastal journey. Not a literal map, completed institution, or statistical account.\nAnimated groups retain meaningful names. The existing productive-system GLB is loaded separately at runtime.\nAll detail is editable here. Static batching happens only after saving.\n')
    bpy.data.texts.new('build_journey.py').write(Path(__file__).read_text(encoding='utf-8'))
    bpy.context.preferences.filepaths.file_preview_type='NONE';bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'chronos_journey.blend'))
    batch(root);bpy.ops.object.select_all(action='DESELECT')
    for o in [root,*root.children_recursive]:o.select_set(True)
    bpy.context.view_layer.objects.active=root;bpy.ops.export_scene.gltf(filepath=str(OUT/'chronos_journey.glb'),export_format='GLB',use_selection=True,export_apply=True,export_yup=True,export_extras=True,export_animations=False,export_cameras=False,export_lights=False)
    triangles=sum(sum(max(0,len(p.vertices)-2) for p in o.data.polygons) for o in root.children_recursive if o.type=='MESH')
    report={'blender_version':bpy.app.version_string,'original_assets':True,'external_models':False,'source_meshes':source,'runtime_meshes':sum(o.type=='MESH' for o in root.children_recursive),'triangles':triangles,'glb_bytes':(OUT/'chronos_journey.glb').stat().st_size}
    (OUT/'verification.json').write_text(json.dumps(report,indent=2),encoding='utf-8');print('JOURNEY_REPORT '+json.dumps(report),flush=True)
    if not OPT.skip_render:
        for name in ['coast','campus','institution']:
            scene.camera=bpy.data.objects['Review_'+name];scene.render.filepath=str(OUT/'previews'/f'{name}.png');bpy.ops.render.render(write_still=True)


def presentation(scene,col):
    scene.world=bpy.data.worlds.new('Blue hour');scene.world.use_nodes=True;bg=scene.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.075,.13,.20,1);bg.inputs[1].default_value=.45
    # Review water is presentation-only; runtime uses an animated water shader.
    box('Review_water',(220,80,.10),(0,-48,-.48),M['glass'],None,col,.01)
    for name,loc,power,size in [('Key',(-10,-20,45),26000,35),('Fill',(35,5,25),18000,30)]:
        d=bpy.data.lights.new(name,'AREA');d.energy=power;d.size=size;o=bpy.data.objects.new(name,d);col.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,5,0))-o.location).to_track_quat('-Z','Y').to_euler()
    for name,loc,target,lens in [('coast',(-9,-32,15),(-23,-2,2),38),('campus',(8,-5,5),(0,6,1.5),42),('institution',(29,-6,8),(18,8,2),40)]:
        d=bpy.data.cameras.new('Review_'+name);d.lens=lens;o=bpy.data.objects.new('Review_'+name,d);col.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
    scene.camera=bpy.data.objects['Review_coast'];scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=True;scene.render.resolution_x=OPT.resolution;scene.render.resolution_y=round(OPT.resolution*.65);scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.view_settings.view_transform='AgX'


if __name__=='__main__':main()
