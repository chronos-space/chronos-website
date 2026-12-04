"""Detail the retained homepage sources, preserving their animation pivots."""
from pathlib import Path
import bpy, importlib.util, sys, math, json
from mathutils import Vector
HERE=Path(__file__).resolve().parent;sys.path.insert(0,str(HERE))
from material_tools import apply_surfaces,batch,export

def module(name,path):
    spec=importlib.util.spec_from_file_location(name,path);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);m.CACHE.clear();return m

def newmat(name,hexcolor,metal=0,rough=.65,emission=0):
    m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF')
    rgb=[int(hexcolor[i:i+2],16)/255 for i in [0,2,4]];linear=lambda v:v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
    p.inputs['Base Color'].default_value=tuple(linear(v) for v in rgb)+(1,);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
    if emission:p.inputs['Emission Color'].default_value=tuple(linear(v) for v in rgb)+(1,);p.inputs['Emission Strength'].default_value=emission
    return m

def bind(m,materials):
    m.M={key:(bpy.data.materials.get(name) or newmat(name,'E3ECEF')) for key,name in materials.items()}
    m.M['wood']=newmat('Birch plywood worktop','9A8869',0,.72)
    m.M['plaster']=newmat('Warm plaster and limestone','D9D4C8',0,.83)
    m.M['pcb']=newmat('Circuit board solder mask','3D4D49',0,.61)
    m.M['plastic']=newmat('Workshop industrial plastic','45574D',0,.66)
    m.M['practical']=newmat('Emissive practical diffuser','F4E7C5',0,.5,2.4)

def tube(name,points,radius,mat,parent,col):
    curve=bpy.data.curves.new(name,'CURVE');curve.dimensions='3D';curve.bevel_depth=radius;curve.bevel_resolution=2
    spline=curve.splines.new('BEZIER');spline.bezier_points.add(len(points)-1)
    for p,co in zip(spline.bezier_points,points):p.co=co;p.handle_left_type='AUTO';p.handle_right_type='AUTO'
    o=bpy.data.objects.new(name,curve);col.objects.link(o);o.parent=parent;o.data.materials.append(mat)
    bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.convert(target='MESH');o.select_set(False);return o

def box(m,n,size,pos,key,parent,col,edge=.008):return m.box(n,size,pos,m.M[key],parent,col,edge)
def beam(m,n,a,b,width,key,parent,col):return m.beam(n,a,b,width,m.M[key],parent,col)
def cyl(m,n,r,length,pos,key,parent,col,axis='Z',sides=20):return m.cylinder(n,r,length,pos,m.M[key],parent,col,axis,sides)

def practical(m,parent,col,x,y,z,length=1.2):
    box(m,'Suspended_light_housing',(length,.16,.07),(x,y,z),'dark',parent,col)
    box(m,'Practical_diffuser',(length-.05,.12,.008),(x,y,z-.04),'practical',parent,col,.003)
    for dx in [-length*.36,length*.36]:beam(m,'Fixture_suspension',(x+dx,y,z+.03),(x+dx,y,z+.55),.008,'steel',parent,col)

def electronics(m,parent,col,pos):
    x,y,z=pos;box(m,'ESD_work_mat',(.54,.34,.004),(x,y,z),'pcb',parent,col,.003)
    box(m,'Development_PCB',(.16,.11,.008),(x-.08,y,z+.009),'pcb',parent,col,.003)
    for i in range(3):
        box(m,'Integrated_circuit',(.032,.022,.009),(x-.12+i*.04,y,z+.019),'dark',parent,col,.002)
        for side in [-1,1]:
            for j in range(5):box(m,'IC_terminal',(.003,.007,.002),(x-.131+i*.04+j*.005,y+side*.014,z+.018),'alloy',parent,col,.0005)
    for dx in [-.065,.065]:
        for dy in [-.04,.04]:cyl(m,'PCB_mounting_standoff',.005,.018,(x-.08+dx,y+dy,z+.015),'alloy',parent,col)
    tube('Probe_lead',[(x+.13,y+.13,z+.015),(x+.23,y+.17,z+.02),(x+.24,y-.02,z+.015),(x+.09,y-.09,z+.015)],.003,m.M['red'],parent,col)

def shelf(m,parent,col,position):
    x,y,z=position
    for dx in [-.52,.52]:beam(m,'Shelf_upright',(x+dx,y,.10),(x+dx,y,z+.35),.03,'steel',parent,col)
    for dz in [0,.42,.84]:
        box(m,'Storage_shelf',(1.16,.38,.035),(x,y,z-dz),'wood',parent,col)
        for i in range(4):
            box(m,'Labelled_component_bin',(.22,.25,.16),(x-.42+i*.28,y,z-dz+.095),'plastic',parent,col,.013)
            box(m,'Bin_label',(.115,.002,.038),(x-.42+i*.28,y-.126,z-dz+.11),'paper',parent,col,.001)

def airport():
    bpy.ops.wm.open_mainfile(filepath=str(HERE.parent/'human-story/human_story_environment.blend'))
    m=module('airport_tools',HERE.parent/'human-story/build_environment.py')
    bind(m,{'dark':'Midnight architectural metal','alloy':'Brushed aluminum','steel':'Steel hardware','red':'Chronos red accents','floor':'Cool polished terrazzo','glass':'Airport blue glazing','rubber':'Rubber and seat fabric','paper':'Off white surface','black':'Recesses'})
    root=bpy.data.objects['CHRONOS_HUMAN_STORY'];terminal=bpy.data.objects['Airport_Terminal'];col=bpy.data.collections['Airport']
    # Architectural depth: actual ceiling coffers, structural blades and lamps.
    box(m,'Acoustic_ceiling',(11.6,15.4,.10),(0,.5,4.18),'plaster',terminal,col,.015)
    for y in [-5.7,-3.3,-.9,1.5,3.9,6.3]:
        beam(m,'Ceiling_primary_blade',(-5.5,y,3.94),(5.5,y,3.94),.15,'paper',terminal,col)
        for x in [-3.5,0,3.5]:practical(m,terminal,col,x,y,3.98,1.8)
    for x in [-5.45,5.45]:
        for y in [-5.8,.2,6.2]:
            box(m,'Terminal_stone_pier',(.32,.38,3.95),(x,y,2.05),'plaster',terminal,col,.025)
            box(m,'Pier_base_protection',(.34,.40,.22),(x,y,.22),'alloy',terminal,col,.015)
        box(m,'Interior_timber_window_rail',(.10,14.5,.10),(x,.4,.85),'wood',terminal,col,.015)
    for y in [-5.7,-.9,3.9]:
        box(m,'Recessed_floor_light',(.08,.42,.006),(4.2,y,.104),'practical',terminal,col,.002)
    gate=bpy.data.objects['Departure_Gate']
    box(m,'Gate_agent_counter',(1.45,.62,.94),(2.35,.9,.57),'plaster',gate,col,.035)
    box(m,'Counter_timber_cap',(1.5,.66,.045),(2.35,.9,1.06),'wood',gate,col,.018)
    box(m,'Gate_agent_monitor',(.46,.055,.30),(2.35,.9,1.25),'dark',gate,col,.008)
    box(m,'Boarding_pass_reader',(.15,.19,.08),(1.87,.63,1.12),'dark',gate,col,.015)
    for x in [-1.2,1.2]:
        box(m,'Automatic_gate_reader',(.16,.34,.98),(x,-.40,.59),'alloy',gate,col,.025)
        box(m,'Gate_reader_glass',(.13,.18,.012),(x,-.40,1.09),'black',gate,col,.005)
    # Real lettering is geometry, so the signs stay visible without HTML.
    panel=m.group('Flight_information_board',terminal,col,(-2.4,4.9,2.7))
    box(m,'Flight_display_case',(2.15,.13,.86),(0,0,0),'dark',panel,col,.025)
    for i,text in enumerate(['DEPARTURES / 02','BOARDING   14:30','GATE OPEN']):m.lettering(text,(0,-.074,.24-i*.23),.115,panel,col,m.M['paper'],'Flight_board_type')
    for seat in [o for o in terminal.children if o.name.startswith('Airport_linked_seating')]:
        for x in [-.8,0,.8]:
            for y in [-.15,.0,.15]:box(m,'Seat_cushion_stitch',(.57,.004,.002),(x,y,.489),'steel',seat,col,.0005)
            for side in [-1,1]:cyl(m,'Seat_pivot_fastener',.016,.010,(x+side*.33,.22,.70),'steel',seat,col,'X')
    idle=bpy.data.objects['Idle_Development_Bench'];electronics(m,idle,bpy.data.collections['Work_Props'],(.15,0,.865))
    # Differentiate steel bench surfaces from lightweight airport furniture.
    rack=bpy.data.objects['Lab_Finished_Rack']
    for x in [-.65,0,.65]:box(m,'Output_tray_position_mark',(.32,.004,.002),(x,-.25,1.147),'paper',rack,bpy.data.collections['Work_Props'],.0005)
    finish(root,'human_story_environment')

def world():
    bpy.ops.wm.open_mainfile(filepath=str(HERE.parent/'chronos_journey.blend'))
    m=module('coastal_tools',HERE.parent/'build_journey.py')
    bind(m,{'alloy':'Satin aluminum','steel':'Dark machined steel','dark':'Midnight structure','red':'Chronos brick red','black':'Graphite rubber','paper':'Research paper','concrete':'Coastal render','stone':'Pale mineral wall','glass':'Muted blue architectural glazing','road':'Asphalt','ground':'Terraced coastal ground','blue':'Blueprint ink'})
    root=bpy.data.objects['CHRONOS_JOURNEY_WORLD'];city=bpy.data.objects['Commercial_City'];col=bpy.data.collections['City']
    for idx in range(7):
        building=bpy.data.objects['Coastal_building_'+str(idx)]
        # Regionally characteristic shutters, split AC units, balcony guards,
        # rooftop services and street-level shop shutters; not an exact city.
        w=[4.6,4,4,4.2,4.2,5,4][idx];d=[4.2,3.6,4,4,4.2,5,4][idx];h=[10,7,13,14,11,16,9][idx]
        for z in [1.25,3.6,5.95]:
            for x in [-w*.28,w*.28]:
                for side in [-1,1]:box(m,'Window_shutter_panel',(.20,.045,.95),(x+side*.47,-d/2-.06,z),'wood',building,col,.008)
                box(m,'Window_stone_sill',(1.24,.22,.08),(x,-d/2-.05,z-.54),'plaster',building,col,.008)
            box(m,'Split_AC_condenser',(.72,.32,.45),(w*.28,-d/2-.20,z-.83),'paper',building,col,.025)
            for j in range(7):box(m,'AC_vent_slat',(.60,.012,.015),(w*.28,-d/2-.365,z-.98+j*.047),'steel',building,col,.003)
        for side in [-1,1]:
            tube('Exposed_services_conduit',[(side*w*.44,-d/2-.06,.2),(side*w*.44,-d/2-.06,h-.2),(side*w*.30,-d/2-.06,h+.2)],.018,m.M['steel'],building,col)
        box(m,'Rooftop_water_tank_plinth',(.95,.95,.18),(w*.25,0,h+.12),'concrete',building,col,.02)
        for x in [-w*.35,w*.35]:beam(m,'Roof_guard_upright',(x,-d*.35,h+.1),(x,-d*.35,h+.8),.025,'steel',building,col)
        beam(m,'Roof_service_guard',(-w*.35,-d*.35,h+.8),(w*.35,-d*.35,h+.8),.025,'steel',building,col)
    retail=bpy.data.objects.get('Commercial_City')
    for x in [-15.3,-13,-10.7]:
        for z in [.25,.42,.59,.76]:box(m,'Retail_roller_shutter_slat',(.90,.018,.045),(x,-.35,z),'steel',retail,col,.003)
        box(m,'Fabric_shop_awning',(1.55,.82,.06),(x,-.65,2.32),'wood',retail,col,.016)
    # A modest coastal upland horizon, rather than a futuristic skyline.
    coast=bpy.data.objects['Persistent_Coast'];terrain_col=bpy.data.collections['Coast']
    verts=[];faces=[]
    for row in range(4):
        for i in range(25):
            x=-65+i*5.5;y=32+row*12;z=max(0,(row-0.3)*3+math.sin(i*.47+row)*2.0+math.sin(i*.19)*3.0)
            verts.append((x,y,z-.15))
    for row in range(3):
        for i in range(24):a=row*25+i;faces.append((a,a+1,a+26,a+25))
    mesh=bpy.data.meshes.new('Coastal_upland_mesh');mesh.from_pydata(verts,[],faces);mesh.update()
    upland=m.add('Coastal_uplands',mesh,m.M['ground'],coast,terrain_col)
    for f in mesh.polygons:f.use_smooth=True
    # Detailed human-scale laboratory benches and service infrastructure.
    lab=bpy.data.objects['Institution_Framework'];col=bpy.data.collections['Laboratory']
    for i in range(3):
        bench=bpy.data.objects['Organized_Workstation_'+str(i)]
        for o in bench.children_recursive:
            if o.type=='MESH':
                if o.data.users>1:o.data=o.data.copy()
                for v in o.data.vertices:v.co.z*=1.14
                o.location.z*=1.14
        electronics(m,bench,col,(-.43,-.10,.934))
        box(m,'Underbench_drawer_pedestal',(.34,.49,.58),(-.57,.10,.34),'paper',bench,col,.018)
        for z in [.22,.39,.56]:box(m,'Drawer_pull',(.23,.02,.018),(-.57,-.158,z),'steel',bench,col,.004)
        tube('Monitor_power_cable',[(0,.24,1.05),(0,.27,.93),(.12,.27,.45),(.55,.24,.10)],.007,m.M['black'],bench,col)
        for j in range(3):box(m,'Technical_sheet',(.34,.23,.0015),(.48,-.04,.933+j*.002),'paper',bench,col,.0003)
    for i in range(3):
        for o in bpy.data.objects['Organized_Workstation_'+str(i)].children:
            if o.name.startswith('Keyboard'):o.location.z-=.0073
    for x in [-3.5,0,3.5]:practical(m,lab,col,x,3.7,3.95,2.0)
    for z in [.28,2.85]:beam(m,'Wall_electrical_trunking',(-5.3,6.67,z),(5.3,6.67,z),.06,'paper',lab,col)
    for x in [-3.6,0,3.6]:
        beam(m,'Protected_cable_drop',(x,6.63,.3),(x,6.63,2.85),.026,'steel',lab,col)
        box(m,'Double_socket_outlet',(.17,.045,.09),(x,6.60,1.10),'paper',lab,col,.006)
    shelf(m,lab,col,(-4.6,5.85,1.75));shelf(m,lab,col,(4.3,5.85,1.75))
    box(m,'Engineering_pinboard',(1.8,.04,.88),(1.5,6.66,1.95),'wood',lab,col,.008)
    for x in [.95,1.5,2.05]:box(m,'Pinned_technical_drawing',(.43,.003,.60),(x,6.635,1.98),'paper',lab,col,.001)
    for x in [.95,1.5,2.05]:
        for dx in [-.12,.12]:box(m,'Drawing_dimension_line',(.002,.002,.31),(x+dx,6.631,1.98),'blue',lab,col,.0003)
        for z in [1.83,2.13]:box(m,'Drawing_orthographic_line',(.24,.002,.002),(x,6.631,z),'blue',lab,col,.0003)
        box(m,'Drawing_centre_line',(.30,.002,.001),(x,6.630,1.98),'steel',lab,col,.0002)
    for i in range(3):
        f=bpy.data.objects['Future_Enterprise_'+str(i)];col=bpy.data.collections['Future']
        if i==0:
            for o in f.children:
                if o.name.startswith(('Workshop_tooling_table','Tooling_support')):o.location.x+=2.3
        shelf(m,f,col,(3.6,5.85,1.8));practical(m,f,col,-2,3.4,3.9,2.0);practical(m,f,col,2,3.4,3.9,2.0)
        electronics(m,bpy.data.objects['Future_Technical_Bench_'+str(i)],col,(.35,0,.820))
        box(m,'Workshop_distribution_cabinet',(.65,.18,1.0),(4.5,6.61,1.0),'paper',f,col,.02)
        beam(m,'Workshop_service_trunk',(-5,6.65,.35),(5,6.65,.35),.05,'steel',f,col)
        for j in range(4):box(m,'Stock_extrusion_rail',(.06,2.8,.05),(3.4+j*.12,3.5,.12),'alloy',f,col,.003)
        # Clear the active foreground bay without losing the two end supports.
        for o in list(f.children):
            if o.type=='MESH' and (o.name.startswith('Steel_portal_column') or o.name.startswith('Column_base')) and abs(o.location.x)<.1 and abs(o.location.y)<.1:bpy.data.objects.remove(o,do_unlink=True)
    finish(root,'chronos_journey')

def production():
    bpy.ops.wm.open_mainfile(filepath=str(HERE.parents[1]/'productive-system-blender/chronos_productive_system.blend'))
    m=module('machine_tools',HERE.parents[1]/'productive-system-blender/build_productive_system.py')
    bind(m,{'alloy':'Satin aluminum','steel':'Machined steel','dark':'Midnight painted structure','red':'Chronos red tooling','rubber':'Matte rubber and belts','black':'Socket recess','floor':'Architectural mineral floor','white':'Ceramic electrical insulation'})
    m.M['paper']=m.M['white'];root=bpy.data.objects['CHRONOS_PRODUCTIVE_SYSTEM'];col=bpy.data.collections['Forming']
    for name,x in [('Forming_Unit',-.65),('Assembly_Unit',.65)]:
        parent=bpy.data.objects[name];x=0.0
        box(m,'Service_base_plate',(.62,.54,.035),(0,0,.11),'steel',parent,col,.008)
        box(m,'Guarded_drive_enclosure',(.21,.20,.30),(x,.43,.89),'dark',parent,col,.018)
        cyl(m,'Actuator_motor_body',.066,.19,(x,.43,1.19),'steel',parent,col)
        box(m,'Drive_motor_mount',(.17,.17,.03),(x,.43,1.055),'alloy',parent,col,.006)
        cyl(m,'Drive_coupling',.027,.10,(x,.43,1.08),'steel',parent,col)
        for z in [1.13,1.16,1.19,1.22]:cyl(m,'Motor_cooling_fin',.073,.009,(x,.43,z),'alloy',parent,col)
        tube('Flexible_actuator_service',[(x,.43,1.25),(x+.18,.44,1.30),(x+.30,.44,.85),(x+.27,.36,.20)],.008,m.M['rubber'],parent,col)
        for dx in [-.18,.18]:
            for y in [-.17,.17]:m.bolt('Frame_socket_fastener',(x+dx,y,.13),parent,col,'Z',.009)
        box(m,'Operator_control_pod',(.18,.09,.12),(x+.27,-.25,.79),'dark',parent,col,.012)
        for dx in [-.04,.04]:cyl(m,'Operator_pushbutton',.015,.018,(x+.27+dx,-.305,.80),'red' if dx<0 else 'white',parent,col,'Y')
    transfer=bpy.data.objects['Transfer_Infrastructure']
    for x in [-1.8,1.8]:
        box(m,'Conveyor_adjustable_foot',(.14,.14,.035),(x,-.245,.09),'steel',transfer,col,.008)
        cyl(m,'Leveling_stud',.012,.055,(x,-.245,.13),'alloy',transfer,col)
    for name in ['Input_Staging','Output_Staging']:
        parent=bpy.data.objects[name]
        for x in ([-1.93,-1.51] if name.startswith('Input') else [1.51,1.93]):
            box(m,'Stock_location_fence',(.016,.48,.05),(x,.54,.69),'alloy',parent,col,.003)
    finish(root,'chronos_productive_system')

def finish(root,name):
    apply_surfaces(root);bpy.context.view_layer.update()
    bpy.data.texts.new('REALISM V2').write('Detailed revision of the retained original source. Real geometry, UV mapped original small PBR textures. Named pivots and independent source meshes retained. Camera/light presentation excluded from web export.\n')
    bpy.context.preferences.filepaths.file_preview_type='NONE';bpy.ops.wm.save_as_mainfile(filepath=str(HERE/(name+'.blend')))
    source=sum(o.type=='MESH' for o in root.children_recursive);batch(root);export(root,name)
    report={'asset':name,'source_meshes':source,'runtime_meshes':sum(o.type=='MESH' for o in root.children_recursive),'bytes':(HERE/(name+'.glb')).stat().st_size,'original_procedural_PBR_textures':True}
    (HERE/(name+'-verification.json')).write_text(json.dumps(report,indent=2));print(json.dumps(report),flush=True)

if __name__=='__main__':
    airport();world();production()
