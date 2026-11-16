"""Generate an editable, separate Chronos educational rover asset.

Blender 5.2.4 LTS verified; common APIs are compatible with Blender 4.3+.
Run: blender --background --factory-startup --python build_rover.py
Optional script arguments after --: --skip-render, --resolution 1280, --output DIR
Coordinates: metres, X across chassis, -Y forward, Z up. No website files touched.
"""
from __future__ import annotations
import argparse
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector, Matrix, Quaternion

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
parser = argparse.ArgumentParser()
parser.add_argument('--skip-render', action='store_true')
parser.add_argument('--resolution', type=int, default=1280)
parser.add_argument('--output', default=str(Path(__file__).resolve().parent))
OPTIONS = parser.parse_args(ARGS)
OUT = Path(OPTIONS.output).resolve()
OUT.mkdir(parents=True, exist_ok=True)
(OUT / 'previews').mkdir(exist_ok=True)

WHEEL_R = .036
AXLE_Z = .0365
TRACK_X = .104
AXLE_Y = .073
DECK_Z = .058
DECK_TOP = .059
ESP = Vector((-.048, -.020, .0728))
DRIVER = Vector((.047, -.020, .0728))
BATTERY = Vector((0, .045, .0635))
SENSOR = Vector((0, -.111, .092))
TAU = math.tau
COLLECTIONS = {}
CACHE = {}
PARTS = {}
HOLES = []


def linear(value):
    return value / 12.92 if value <= .04045 else ((value + .055) / 1.055) ** 2.4


def material(name, hex_color, metallic=0, roughness=.5):
    mat = bpy.data.materials.new(name)
    if mat.node_tree is None:
        mat.use_nodes = True
    rgb = [linear(int(hex_color[i:i + 2], 16) / 255) for i in (0, 2, 4)]
    mat.diffuse_color = (*rgb, 1)
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*rgb, 1)
    shader.inputs['Metallic'].default_value = metallic
    shader.inputs['Roughness'].default_value = roughness
    if 'Coat Weight' in shader.inputs and name.startswith('Anodized'):
        shader.inputs['Coat Weight'].default_value = .2
        shader.inputs['Coat Roughness'].default_value = .23
    return mat


def mesh_data(name, verts, faces):
    data = bpy.data.meshes.new(name)
    data.from_pydata(verts, [], faces)
    data.update()
    data.validate(verbose=False)
    return data


def cached(key, factory, mat):
    key = (*key, mat.name)
    if key not in CACHE:
        data = factory()
        data.materials.append(mat)
        CACHE[key] = data
    return CACHE[key]


def collection(name, parent):
    col = bpy.data.collections.new(name)
    parent.children.link(col)
    COLLECTIONS[name] = col
    return col


def part(name, category, position, purpose, axis='Z'):
    obj = bpy.data.objects.new(name, None)
    COLLECTIONS[category].objects.link(obj)
    obj.empty_display_type = 'PLAIN_AXES'
    obj.empty_display_size = .008
    obj.parent = ROOT
    obj.location = position
    obj['mount_origin_m'] = list(position)
    obj['assembly_component'] = True
    obj['purpose'] = purpose
    obj['assembly_axis'] = axis
    obj['assembled_position_blender_m'] = list(position)
    obj['assembled_rotation'] = [0., 0., 0.]
    PARTS[name] = obj
    return obj


def add(name, data, category, parent, position=(0, 0, 0), rotation=None, smooth=False):
    obj = bpy.data.objects.new(name, data)
    COLLECTIONS[category].objects.link(obj)
    obj.parent = parent
    origin = Vector(parent.get('mount_origin_m', (0, 0, 0))) if parent else Vector((0, 0, 0))
    obj.location = Vector(position) - origin
    if rotation is not None:
        if len(rotation) == 4:
            obj.rotation_mode = 'QUATERNION'
            obj.rotation_quaternion = rotation
        else:
            obj.rotation_euler = rotation
    if smooth:
        for polygon in data.polygons:
            polygon.use_smooth = True
    return obj


def bevel(obj, width=.0004, segments=2):
    modifier = obj.modifiers.new('Machined edge radii', 'BEVEL')
    modifier.width = width
    modifier.segments = segments
    modifier.limit_method = 'ANGLE'
    modifier.angle_limit = .5
    return obj


def box_mesh(size):
    x, y, z = [v / 2 for v in size]
    verts = [(i*x, j*y, k*z) for k in [-1, 1] for j in [-1, 1] for i in [-1, 1]]
    faces = [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)]
    return verts, faces


def box(name, size, mat, category, parent, position, radius=0, rotation=None):
    data = cached(('box', *size), lambda: mesh_data('Box detail', *box_mesh(size)), mat)
    obj = add(name, data, category, parent, position, rotation)
    if radius:
        bevel(obj, radius)
    return obj


def cylinder_mesh(radius, length, segments=32, inner=0):
    verts, faces = [], []
    radii = [radius] if not inner else [radius, inner]
    for r in radii:
        for z in [-length / 2, length / 2]:
            verts.extend([(r*math.cos(i*TAU/segments), r*math.sin(i*TAU/segments), z) for i in range(segments)])
    for i in range(segments):
        j = (i + 1) % segments
        faces.append((i, j, segments+j, segments+i))
        if inner:
            faces.extend([(2*segments+i, 3*segments+i, 3*segments+j, 2*segments+j),
                          (segments+i, segments+j, 3*segments+j, 3*segments+i),
                          (i, 2*segments+i, 2*segments+j, j)])
    if not inner:
        faces += [tuple(reversed(range(segments))), tuple(range(segments, 2*segments))]
    return verts, faces


def axis_rotation(axis):
    return Vector((0, 0, 1)).rotation_difference(Vector(axis))


def cylinder(name, radius, length, mat, category, parent, position, axis=(0, 0, 1), inner=0, segments=32, edge=0):
    data = cached(('cylinder', radius, length, segments, inner), lambda: mesh_data('Turned part', *cylinder_mesh(radius, length, segments, inner)), mat)
    obj = add(name, data, category, parent, position, axis_rotation(axis), smooth=True)
    if edge:
        bevel(obj, edge)
    return obj


def merged_boxes(specs):
    verts, faces = [], []
    for center, size, rotation in specs:
        v, f = box_mesh(size)
        transform = Matrix.Translation(Vector(center)) @ rotation.to_matrix().to_4x4()
        base = len(verts)
        verts.extend([tuple(transform @ Vector(p)) for p in v])
        faces.extend([tuple(base+i for i in face) for face in f])
    return verts, faces


def lathe_mesh(profile, segments=64):
    verts = [(x, r*math.cos(i*TAU/segments), r*math.sin(i*TAU/segments)) for x, r in profile for i in range(segments)]
    faces = []
    for k in range(len(profile)):
        n = (k + 1) % len(profile)
        for i in range(segments):
            j = (i + 1) % segments
            faces.append((k*segments+i, k*segments+j, n*segments+j, n*segments+i))
    return verts, faces


def polygon_plate(name, outline, thickness, mat, category, parent, position, rotation=None):
    count = len(outline)
    verts = [(x, y, z) for z in [-thickness/2, thickness/2] for x, y in outline]
    faces = [tuple(reversed(range(count))), tuple(range(count, 2*count))]
    faces.extend([(i, (i+1)%count, (i+1)%count+count, i+count) for i in range(count)])
    data = mesh_data(name+' mesh', verts, faces)
    data.materials.append(mat)
    return add(name, data, category, parent, position, rotation)


def cut(obj, cylinders=(), boxes=()):
    """One exact Boolean for an entire hole pattern; cutters are not retained."""
    # Primitive datablocks are shared. Machining must never mutate a cached
    # primitive or attempt to bake a modifier into a multi-user mesh.
    obj.data = obj.data.copy()
    bpy.context.view_layer.update()
    verts, faces = [], []
    inverse = obj.matrix_world.inverted()
    for pos, radius, length, axis in cylinders:
        v, f = cylinder_mesh(radius, length, 24)
        transform = inverse @ Matrix.Translation(Vector(pos)) @ axis_rotation(axis).to_matrix().to_4x4()
        base = len(verts)
        verts.extend([tuple(transform @ Vector(p)) for p in v])
        faces.extend([tuple(base+i for i in face) for face in f])
    for pos, size in boxes:
        v, f = box_mesh(size)
        transform = inverse @ Matrix.Translation(Vector(pos)); base = len(verts)
        verts.extend([tuple(transform @ Vector(p)) for p in v])
        faces.extend([tuple(base+i for i in face) for face in f])
    if not verts:
        return
    cutter_data = mesh_data('Temporary machining cutters', verts, faces)
    cutter = bpy.data.objects.new('TEMP_hole_pattern', cutter_data)
    bpy.context.scene.collection.objects.link(cutter)
    cutter.matrix_world = obj.matrix_world.copy()
    modifier = obj.modifiers.new('Drilled mounting pattern', 'BOOLEAN')
    modifier.operation = 'DIFFERENCE'; modifier.solver = 'EXACT'; modifier.object = cutter
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    bpy.data.objects.remove(cutter, do_unlink=True)
    bpy.data.meshes.remove(cutter_data)


def screw_mesh(length, radius):
    # A genuinely recessed hex socket, with a separate shaft in the same part.
    count = 24; head_r = radius*1.8; height = radius*1.8; apothem = radius*.67
    verts = []
    for kind, z in [('outer', 0), ('outer', height), ('inner', height), ('inner', height*.46)]:
        for i in range(count):
            angle = i*TAU/count
            r = head_r if kind == 'outer' else apothem / math.cos((angle+math.pi/6)%(math.pi/3)-math.pi/6)
            verts.append((r*math.cos(angle), r*math.sin(angle), z))
    faces = []
    for i in range(count):
        j = (i+1)%count
        faces.extend([(i, j, count+j, count+i), (count+i, count+j, 2*count+j, 2*count+i), (2*count+i, 2*count+j, 3*count+j, 3*count+i)])
    faces += [tuple(reversed(range(count))), tuple(range(3*count, 4*count))]
    v, f = cylinder_mesh(radius, length, 16); base = len(verts)
    verts.extend([(x, y, z-length/2) for x, y, z in v]); faces.extend([tuple(base+i for i in face) for face in f])
    return verts, faces


def screw(name, position, parent, diameter=.003, length=.006, axis=(0, 0, 1), washer=False):
    data = cached(('socket bolt', length, diameter), lambda: mesh_data('Socket screw', *screw_mesh(length, diameter/2)), M['steel'])
    obj = add(name, data, 'Fasteners', parent, position, axis_rotation(axis))
    bevel(obj, diameter*.045, 1)
    obj['fastener_nominal_mm'] = diameter*1000
    if washer:
        cylinder(name+'_washer', diameter*1.2, .0004, M['steel'], 'Fasteners', parent, Vector(position)-Vector(axis)*.0002, axis, diameter*.56, 24)
    return obj


def label(name, text, position, size, mat, category, parent, rotation=None):
    font = bpy.data.curves.new(name+'_text', 'FONT'); font.body = text; font.align_x='CENTER'; font.align_y='CENTER'; font.size=size
    font.extrude=.000015; font.resolution_u=3
    obj = add(name, font, category, parent, position, rotation)
    font.materials.append(mat)
    bpy.context.view_layer.objects.active=obj; obj.select_set(True)
    mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(obj,do_unlink=True);bpy.data.curves.remove(font)
    return add(name,mesh,category,parent,position,rotation)


def wire(name, points, mat, parent, radius=.00052):
    curve = bpy.data.curves.new(name+'_route', 'CURVE'); curve.dimensions='3D'; curve.resolution_u=10
    curve.bevel_depth=radius; curve.bevel_resolution=1; curve.resolution_u=8
    spline=curve.splines.new('BEZIER'); spline.bezier_points.add(len(points)-1)
    for point, coord in zip(spline.bezier_points, points):
        point.co=coord; point.handle_left_type='AUTO'; point.handle_right_type='AUTO'
    route_obj=bpy.data.objects.new(name+'_route_source',curve); bpy.context.scene.collection.objects.link(route_obj)
    bpy.context.view_layer.update()
    mesh=bpy.data.meshes.new_from_object(route_obj.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    mesh.materials.append(mat)
    bpy.data.objects.remove(route_obj,do_unlink=True);bpy.data.curves.remove(curve)
    # Mesh vertices are in source world coordinates; centre the editable origin.
    origin=Vector(points[0]);mesh.transform(Matrix.Translation(-origin))
    obj=add(name,mesh,'Wiring',parent,origin,smooth=True)
    obj['route_points_m']=[v for p in points for v in p]
    obj['wire_radius_mm']=radius*1000
    return obj


def standoff(name, position, height, parent):
    cylinder(name,.0025,height,M['brass'],'Electronics',parent,position,inner=.0013,segments=24,edge=.00012)


def chassis():
    body=part('Chassis__Assembly','Chassis',(0,0,DECK_Z),'2 mm red anodized aluminium deck; all mounting patterns share the component coordinates.')
    w,l,c=.170,.210,.008
    outline=[(-w/2+c,-l/2),(w/2-c,-l/2),(w/2,-l/2+c),(w/2,l/2-c),(w/2-c,l/2),(-w/2+c,l/2),(-w/2,l/2-c),(-w/2,-l/2+c)]
    plate=polygon_plate('Chassis_Deck_2mm',outline,.002,M['red'],'Chassis',body,(0,0,DECK_Z))
    holes=[]
    for side in [-1,1]:
        for y in [-AXLE_Y,AXLE_Y]:
            for x in [.053,.070]:
                for dy in [-.012,.012]: holes.append(((side*x,y+dy,DECK_Z),.00165,.008,(0,0,1)))
    for center,wid,dep in [(ESP,.028,.052),(DRIVER,.046,.050)]:
        for x in [-wid/2+.003,wid/2-.003]:
            for y in [-dep/2+.003,dep/2-.003]:holes.append(((center.x+x,center.y+y,DECK_Z),.0014,.008,(0,0,1)))
    for x in [-.022,.022]:
        for y in [.016,.074]:holes.append(((x,y,DECK_Z),.0014,.008,(0,0,1)))
    for x in [-.01,.01]:holes.append(((x,-.094,DECK_Z),.00165,.008,(0,0,1)))
    for side in [-1,1]:
        for y in [-.047,.047]:holes.append(((side*.023,y,DECK_Z),.0032,.008,(0,0,1)))
    cut(plate,holes);bevel(plate,.00032,2)
    HOLES.extend([list(p) for p,_,_,_ in holes])
    for side in [-1,1]:
        flange=box(f'Chassis_BentSide_{side}',(.002,.184,.012),M['red'],'Chassis',body,(side*.084,0,.052))
        slots=[((side*.084,y,.052),(.008,.019,.0035)) for y in [-.028,0,.028]]
        cut(flange,boxes=slots);bevel(flange,.00035)
    box('Rear_Deck_Return',(.140,.002,.008),M['red'],'Chassis',body,(0,.104,.054),.0003)
    for side in [-1,1]:box(f'Corner_Bumper_{side}',(.026,.008,.009),M['rubber'],'Chassis',body,(side*.067,-.103,.055),.002)
    label('Chronos_Deck_Wordmark','CHRONOS / 01',(0,-.067,.05915),.008,M['white'],'Chassis',body)
    label('Chronos_Deck_Submark','LEARN . BUILD . TEST',(0,-.080,.05912),.0025,M['white'],'Chassis',body)
    return body


def wheel(tag,side,y):
    center=Vector((side*TRACK_X,y,AXLE_Z));root=part(f'Wheel_{tag}__Assembly','Wheels',center,'72 mm rubber wheel; axle origin, independent tread/rim/hub objects.','X')
    profile=[(-.012,.029),(-.0105,.0335),(-.0075,.0348),(.0075,.0348),(.0105,.0335),(.012,.029),(.010,.024),(-.010,.024)]
    data=cached(('tire carcass',),lambda:mesh_data('Rubber carcass',*lathe_mesh(profile,64)),M['rubber'])
    add(f'Wheel_{tag}_RubberCarcass',data,'Wheels',root,center,smooth=True)
    specs=[]
    for i in range(36):
        angle=i*TAU/36
        for lane in [-1,1]:
            pos=(lane*.0060,math.cos(angle)*.0351,math.sin(angle)*.0351)
            # Native radial Z is rotated onto the wheel's Y/Z circumference.
            rot=Vector((0,0,1)).rotation_difference(Vector((0,math.cos(angle),math.sin(angle))))
            rot = rot @ Quaternion((0,0,1),lane*.22)
            specs.append((pos,(.0108,.0042,.0018),rot))
    data=cached(('chevron tread blocks',),lambda:mesh_data('Modeled tread bands',*merged_boxes(specs)),M['rubber'])
    tread=add(f'Wheel_{tag}_ModeledTreads',data,'Wheels',root,center);bevel(tread,.00035,1)
    rim_profile=[(-.010,.024),(-.010,.025),(-.0075,.025),(-.007,.023),(.007,.023),(.0075,.025),(.010,.025),(.010,.024),(.007,.020),(-.007,.020)]
    data=cached(('rim barrel',),lambda:mesh_data('Machined rim barrel',*lathe_mesh(rim_profile,48)),M['steel'])
    add(f'Wheel_{tag}_MachinedRim',data,'Wheels',root,center,smooth=True)
    verts,faces=[],[]
    for i in range(8):
        a=i*TAU/8;points=[(.007,a-.16),(.022,a-.09),(.022,a+.09),(.007,a+.16)]
        base=len(verts)
        for x in [-.0035,.0035]:verts.extend([(x,r*math.cos(t),r*math.sin(t)) for r,t in points])
        faces.extend([tuple(base+j for j in f) for f in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]])
    data=cached(('eight spokes',),lambda:mesh_data('Eight engineered spokes',verts,faces),M['blue'])
    spokes=add(f'Wheel_{tag}_EightSpokeCentre',data,'Wheels',root,center);bevel(spokes,.00045,2)
    cylinder(f'Wheel_{tag}_AxleHub',.0074,.023,M['steel'],'Wheels',root,center,(1,0,0),.00305,32,.0003)
    cylinder(f'Wheel_{tag}_HubCap',.009,.002,M['blue'],'Wheels',root,center+Vector((side*.0125,0,0)),(1,0,0),.00305,32,.00025)
    for i in range(6):
        a=i*TAU/6;screw(f'Wheel_{tag}_HubBolt_{i+1}',center+Vector((side*.014,math.cos(a)*.0063,math.sin(a)*.0063)),root,.0016,.003,(side,0,0))
    screw(f'Wheel_{tag}_ShaftSetScrew',center+Vector((0,0,.0075)),root,.0016,.004)
    return root


def motor_and_bracket(tag,side,y):
    center=Vector((side*.053,y,AXLE_Z));root=part(f'Motor_{tag}__Assembly','Motors',center,'Representative 25 mm DC gearmotor with vented can, gearbox, face screws and 6 mm output shaft.','X')
    can=cylinder(f'Motor_{tag}_VentedSteelCan',.0122,.026,M['motor'],'Motors',root,center+Vector((-side*.006,0,0)),(1,0,0),segments=32)
    cut(can,boxes=[(center+Vector((-side*.007,s*.0115,0)),(.008,.006,.0032)) for s in [-1,1]])
    bevel(can,.00025,2)
    cylinder(f'Motor_{tag}_ArmatureShadow',.0087,.019,M['copper'],'Motors',root,center+Vector((-side*.006,0,0)),(1,0,0),segments=24)
    for x in [-.019,.007]:cylinder(f'Motor_{tag}_CanSeam_{x}',.0124,.001,M['steel'],'Motors',root,center+Vector((side*x,0,0)),(1,0,0),segments=32)
    cylinder(f'Motor_{tag}_RearEndCap',.0117,.003,M['black'],'Motors',root,center+Vector((-side*.0205,0,0)),(1,0,0),segments=32)
    cylinder(f'Motor_{tag}_ReductionGearbox',.0135,.014,M['steel'],'Motors',root,center+Vector((side*.014,0,0)),(1,0,0),segments=32,edge=.00035)
    cylinder(f'Motor_{tag}_OutputFace',.014,.002,M['motor'],'Motors',root,center+Vector((side*.022,0,0)),(1,0,0),segments=32,edge=.0002)
    cylinder(f'Motor_{tag}_OutputBearing',.004,.004,M['brass'],'Motors',root,center+Vector((side*.025,0,0)),(1,0,0),segments=24)
    shaft=cylinder(f'Motor_{tag}_D_Shaft',.003,.028,M['steel'],'Motors',root,center+Vector((side*.040,0,0)),(1,0,0),segments=24)
    cut(shaft,boxes=[(center+Vector((side*.040,0,.0032)),(.035,.009,.0020))]);bevel(shaft,.00008,1)
    for lane in [-1,1]:box(f'Motor_{tag}_Terminal_{lane}',(.004,.001,.002),M['brass'],'Motors',root,center+Vector((-side*.0215,0,lane*.004)),.00012)
    bracket_center=Vector((side*.077,y,AXLE_Z));bracket=part(f'MotorMount_{tag}__Assembly','Motors',bracket_center,'1.5 mm formed metal bracket with shaft clearance, four motor face holes and four chassis fasteners.','X')
    plate=box(f'MotorMount_{tag}_Upright',(.0015,.036,.036),M['steel'],'Motors',bracket,bracket_center+Vector((0,0,.003)))
    holes=[(bracket_center,.0045,.008,(1,0,0))]+[(bracket_center+Vector((0,dy,dz)),.00115,.008,(1,0,0)) for dy in [-.008,.008] for dz in [-.008,.008]]
    cut(plate,holes);bevel(plate,.00025,2)
    foot=box(f'MotorMount_{tag}_Foot',(.030,.036,.0015),M['steel'],'Motors',bracket,(side*.062,y,.05625))
    cut(foot,[((side*x,y+dy,.05625),.00165,.006,(0,0,1)) for x in [.053,.070] for dy in [-.012,.012]]);bevel(foot,.00025,2)
    for x in [.053,.070]:
        for dy in [-.012,.012]:
            screw(f'MotorMount_{tag}_DeckBolt_{x}_{dy}',(side*x,y+dy,.0594),bracket,.003,.007,washer=True)
            cylinder(f'MotorMount_{tag}_LockNut_{x}_{dy}',.0031,.0024,M['steel'],'Fasteners',bracket,(side*x,y+dy,.0543),inner=.0015,segments=6)
    for dy in [-.008,.008]:
        for dz in [-.008,.008]:screw(f'MotorMount_{tag}_FaceBolt_{dy}_{dz}',bracket_center+Vector((side*.001,dy,dz)),bracket,.002,.004,(side,0,0))


def board(name, center, size, mat, root):
    obj=box(name,size,mat,'Electronics',root,center)
    w,d,t=size;positions=[center+Vector((x,y,0)) for x in [-w/2+.003,w/2-.003] for y in [-d/2+.003,d/2-.003]]
    cut(obj,[(p,.00135,.006,(0,0,1)) for p in positions]);bevel(obj,.00018,1)
    for i,p in enumerate(positions):
        height=center.z-t/2-DECK_TOP
        standoff(name+f'_Standoff_{i+1}',(p.x,p.y,DECK_TOP+height/2),height,root)
        screw(name+f'_PCB_Screw_{i+1}',(p.x,p.y,center.z+t/2+.0002),root,.0025,.005)
    return obj


def header_strip(name, root, center, pins, pitch=.00254, axis='Y'):
    length=(pins-1)*pitch+.0025
    plastic=(.0025,length,.0025) if axis=='Y' else (length,.0025,.0025)
    box(name+'_Insulator',plastic,M['black'],'Electronics',root,center,.00018)
    specs=[]
    for i in range(pins):
        t=(i-(pins-1)/2)*pitch
        offset=(0,t,.001) if axis=='Y' else (t,0,.001)
        specs.append((offset,(.00065,.00065,.006),axis_rotation((0,0,1))))
    data=cached(('header pins',pins,pitch,axis),lambda:mesh_data('Square header pins',*merged_boxes(specs)),M['brass'])
    add(name+'_Pins',data,'Electronics',root,center)


def smd(name,root,center,size=(.002,.0011,.0007)):
    box(name+'_Body',size,M['black'],'Electronics',root,center,.00012)
    for sign in [-1,1]:box(name+f'_End_{sign}',(.0004,size[1]+.00008,size[2]+.00003),M['steel'],'Electronics',root,Vector(center)+Vector((sign*(size[0]/2-.00015),0,0)),.00005)


def electronics():
    root=part('ESP32_Controller__Assembly','Electronics',ESP,'ESP32-style development board; representative mechanical layout, not a verified PCB design.')
    board('ESP32_Controller_PCB',ESP,(.028,.052,.0016),M['pcb'],root)
    for side in [-1,1]:header_strip(f'ESP32_Header_{side}',root,ESP+Vector((side*.012,0,.00205)),15)
    box('ESP32_RF_Shield',(.018,.022,.0026),M['steel'],'Electronics',root,ESP+Vector((0,.003,.0021)),.00065)
    box('ESP32_Antenna_Substrate',(.017,.008,.0006),M['black'],'Electronics',root,ESP+Vector((0,.0205,.0011)),.00015)
    for i in range(5):
        box(f'ESP32_Antenna_Trace_{i}',(.012-i*.0013,.00025,.00012),M['brass'],'Electronics',root,ESP+Vector((0,.0175+i*.00135,.00146)))
        if i<4:box(f'ESP32_Antenna_Link_{i}',(.00025,.00135,.00012),M['brass'],'Electronics',root,ESP+Vector(((-1)**i*(.006-i*.00065),.01815+i*.00135,.00146)))
    label('ESP32_Shield_Mark','ESP32',ESP+Vector((0,.003,.00345)),.0032,M['blue'],'Electronics',root)
    port=box('ESP32_USB_C_Shell',(.0085,.0058,.0033),M['steel'],'Electronics',root,ESP+Vector((0,-.0254,.0025)))
    cut(port,boxes=[(ESP+Vector((0,-.027,.0025)),(.0068,.008,.0018))]);bevel(port,.00045,2)
    box('ESP32_USB_C_Tongue',(.0055,.003,.0007),M['black'],'Electronics',root,ESP+Vector((0,-.0265,.00235)),.0002)
    for x in [-.0075,.0075]:
        box(f'ESP32_Button_Base_{x}',(.003,.0035,.001),M['steel'],'Electronics',root,ESP+Vector((x,-.016,.0014)),.0002)
        cylinder(f'ESP32_Button_{x}',.0011,.0008,M['black'],'Electronics',root,ESP+Vector((x,-.016,.00225)),segments=16)
    for i in range(4):smd(f'ESP32_Passive_{i}',root,ESP+Vector((-.006+i*.004,-.009,.00125)))
    box('ESP32_Power_LED',(.0012,.0008,.0006),M['led'],'Electronics',root,ESP+Vector((.007,-.011,.0012)),.0001)
    driver=part('FourChannel_Driver__Assembly','Electronics',DRIVER,'Representative four-channel motor driver; dual H-bridge packages and regulator details. No electrical performance claim.')
    board('Driver_PCB',DRIVER,(.046,.050,.0016),M['pcb'],driver)
    for side in [-1,1]:
        box(f'Driver_DualHBridge_{side}',(.011,.014,.002),M['black'],'Electronics',driver,DRIVER+Vector((side*.009,0,.0019)),.0004)
        for row in [-1,1]:
            specs=[((side*.009+(i-3.5)*.0012,row*.0072,.0012),(.00065,.0023,.00035),axis_rotation((0,0,1))) for i in range(8)]
            data=cached(('ic leads',side,row),lambda sp=specs:mesh_data('H bridge leads',*merged_boxes(sp)),M['steel']);add(f'Driver_ChipLeads_{side}_{row}',data,'Electronics',driver,DRIVER)
        for i in range(5):box(f'Driver_Heatsink_{side}_{i}',(.001,.012,.003),M['blue'],'Electronics',driver,DRIVER+Vector((side*.009+(i-2)*.002,.0,.0044)),.00015)
    for x in [-.014,.014]:
        for y in [-.021,.021]:
            terminal=box(f'Driver_MotorTerminal_{x}_{y}',(.013,.007,.008),M['terminal'],'Electronics',driver,DRIVER+Vector((x,y,.0048)))
            cut(terminal,cylinders=[(DRIVER+Vector((x+dx,y,.0085)),.0015,.003,(0,0,1)) for dx in [-.0027,.0027]],boxes=[(DRIVER+Vector((x+dx,y+math.copysign(.0035,y),.0048)),(.0025,.004,.0025)) for dx in [-.0027,.0027]])
            bevel(terminal,.0005,2)
            for dx in [-.0027,.0027]:
                cylinder(f'Terminal_Contact_{x}_{y}_{dx}',.0013,.0015,M['steel'],'Electronics',driver,DRIVER+Vector((x+dx,y,.0070)),segments=16)
                box(f'Terminal_ScrewSlot_{x}_{y}_{dx}',(.0018,.00025,.00012),M['black'],'Electronics',driver,DRIVER+Vector((x+dx,y,.0078)))
    header_strip('Driver_Logic_Header',driver,DRIVER+Vector((-.021,-.00127,.00205)),14)
    box('Driver_Power_Input',(.006,.012,.008),M['terminal'],'Electronics',driver,DRIVER+Vector((.024,0,.0048)),.0005)
    for y in [-.003,.003]:cylinder(f'Driver_PowerContact_{y}',.0013,.001,M['steel'],'Electronics',driver,DRIVER+Vector((.024,y,.0091)),segments=16)
    for y in [-.011,.011]:
        cylinder(f'Driver_Capacitor_{y}',.0024,.006,M['black'],'Electronics',driver,DRIVER+Vector((.018,y,.004)),segments=24)
        cylinder(f'Driver_Capacitor_Top_{y}',.0022,.0003,M['steel'],'Electronics',driver,DRIVER+Vector((.018,y,.0071)),segments=24)
    box('Driver_5V_Regulator_Inductor',(.0055,.0055,.0025),M['gray'],'Electronics',driver,DRIVER+Vector((0,.014,.0021)),.0006)
    label('Driver_Identifier','4CH / 7.4V',DRIVER+Vector((0,-.014,.00094)),.0027,M['white'],'Electronics',driver)
    return root,driver


def battery():
    root=part('BatteryPack__Assembly','Electronics',BATTERY,'Two rechargeable 18650-style cells, insulated carrier, strap, contacts and charge/power connectors. Representative protected 2S pack.')
    box('Battery_InsulatedTray',(.052,.078,.002),M['black'],'Electronics',root,BATTERY,.0006)
    for x in [-.022,.022]:
        for y in [-.029,.029]:
            cylinder(f'Battery_Foot_{x}_{y}',.0024,.0035,M['black'],'Electronics',root,BATTERY+Vector((x,y,-.00275)),segments=20)
            screw(f'Battery_DeckScrew_{x}_{y}',BATTERY+Vector((x,y,.0013)),root,.0025,.007)
    for x in [-.025,.025]:box(f'Battery_Carrier_Rail_{x}',(.002,.078,.010),M['black'],'Electronics',root,BATTERY+Vector((x,0,.0045)),.0006)
    for y in [-.038,.038]:box(f'Battery_EndWall_{y}',(.052,.002,.017),M['black'],'Electronics',root,BATTERY+Vector((0,y,.0075)),.0007)
    for x in [-.012,.012]:
        cylinder(f'Battery_18650_Cell_{x}',.0093,.065,M['cell'],'Electronics',root,BATTERY+Vector((x,0,.0103)),(0,1,0),segments=40,edge=.0005)
        for y in [-.0327,.0327]:cylinder(f'Battery_CellCap_{x}_{y}',.0079,.0006,M['steel'],'Electronics',root,BATTERY+Vector((x,y,.0103)),(0,1,0),segments=32)
        for y in [-.035,.035]:box(f'Battery_SpringContact_{x}_{y}',(.009,.001,.009),M['brass'],'Electronics',root,BATTERY+Vector((x,y,.0103)),.0004)
    box('Battery_RetentionStrap_Top',(.053,.011,.0012),M['rubber'],'Electronics',root,BATTERY+Vector((0,0,.0202)),.0005)
    for x in [-.026,.026]:box(f'Battery_Strap_Return_{x}',(.0013,.011,.020),M['rubber'],'Electronics',root,BATTERY+Vector((x,0,.010)),.00035)
    label('Battery_Pack_Label','2S / 7.4V',BATTERY+Vector((0,0,.02085)),.0034,M['white'],'Electronics',root)
    box('Battery_JST_PowerHousing',(.009,.006,.005),M['red'],'Electronics',root,BATTERY+Vector((.017,.041,.009)),.0005)
    for x in [.0145,.0195]:box(f'Battery_JST_Contact_{x}',(.0014,.004,.0014),M['brass'],'Electronics',root,BATTERY+Vector((x,.044,.009)))
    cylinder('Battery_Charge_Jack',.0035,.007,M['black'],'Electronics',root,BATTERY+Vector((-.017,.041,.007)),(0,1,0),.0013,24,.0002)
    cylinder('Battery_Charge_Jack_Nut',.0041,.0015,M['steel'],'Electronics',root,BATTERY+Vector((-.017,.0395,.007)),(0,1,0),.0035,6)


def sensor():
    root=part('UltrasonicSensor__Assembly','Sensors',SENSOR,'HC-SR04-style distance sensor with two hollow transducer cans and a drilled, spaced front mount.','Y')
    pcb=box('Ultrasonic_PCB',(.045,.0016,.020),M['sensorpcb'],'Sensors',root,SENSOR)
    cut(pcb,[((x,SENSOR.y,SENSOR.z-.0075),.00115,.008,(0,1,0)) for x in [-.0205,.0205]]);bevel(pcb,.0002,1)
    for x in [-.0125,.0125]:
        cylinder(f'Ultrasonic_Can_{x}',.0082,.012,M['steel'],'Sensors',root,SENSOR+Vector((x,-.0068,0)),(0,1,0),.0074,40,.0002)
        cylinder(f'Ultrasonic_GrilleBack_{x}',.0073,.0003,M['black'],'Sensors',root,SENSOR+Vector((x,-.0128,0)),(0,1,0),segments=32)
        specs=[]
        for i in range(-5,6):
            d=i*.00115;length=2*math.sqrt(max(0,.0068**2-d**2))
            specs.append(((x,0,d),(length,.00015,.00014),axis_rotation((0,0,1))))
            specs.append(((x+d,0,0),(.00014,.00015,length),axis_rotation((0,0,1))))
        data=mesh_data('Transducer grille',*merged_boxes(specs));data.materials.append(M['gray']);add(f'Ultrasonic_ActualGrille_{x}',data,'Sensors',root,SENSOR+Vector((0,-.01305,0)))
    for i in range(4):
        box(f'Ultrasonic_HeaderPin_{i}',(.00065,.008,.00065),M['brass'],'Sensors',root,SENSOR+Vector((-.00381+i*.00254,.0045,-.0075)))
    box('Ultrasonic_HeaderHousing',(.011,.0025,.0025),M['black'],'Sensors',root,SENSOR+Vector((0,.0016,-.0075)),.0002)
    bracket=part('SensorMount__Assembly','Sensors',(0,-.095,DECK_TOP),'Drilled L bracket with a rear header clearance window and two 4.45 mm board spacers.')
    foot=box('SensorMount_Foot',(.030,.020,.0015),M['steel'],'Sensors',bracket,(0,-.095,.05975))
    cut(foot,[((x,-.094,.05975),.00165,.007,(0,0,1)) for x in [-.010,.010]]);bevel(foot,.00025)
    upright=box('SensorMount_Upright',(.045,.0015,.029),M['steel'],'Sensors',bracket,(0,-.105,.0745))
    cut(upright,[((x,-.105,.0845),.00115,.008,(0,1,0)) for x in [-.0205,.0205]],boxes=[((0,-.105,.084),(.014,.008,.008))]);bevel(upright,.00025)
    for x in [-.0205,.0205]:
        cylinder(f'SensorMount_Spacer_{x}',.002,.00445,M['brass'],'Sensors',bracket,(x,-.107975,.0845),(0,1,0),.0011,20)
        screw(f'SensorMount_FrontScrew_{x}',(x,-.1119,.0845),bracket,.002,.008,(0,-1,0))
    for x in [-.010,.010]:
        screw(f'SensorMount_DeckBolt_{x}',(x,-.094,.0608),bracket,.003,.006,washer=True)
        cylinder(f'SensorMount_LockNut_{x}',.0031,.0024,M['steel'],'Fasteners',bracket,(x,-.094,.0558),inner=.0015,segments=6)


def wiring():
    harness=part('WiringHarness__Assembly','Wiring',(0,0,DECK_TOP),'Routed individual motor, power, control and sensor wires. Endpoints are stored on each wire for future assembly animation.')
    motor_index=0
    for side in [-1,1]:
        for y in [-AXLE_Y,AXLE_Y]:
            tx=DRIVER.x+(-.014 if motor_index%2==0 else .014);ty=DRIVER.y+(-.021 if motor_index<2 else .021)
            for lane in [-1,1]:
                points=[(side*.0315,y,AXLE_Z+lane*.004),(side*.022,y,.045),(side*.023+lane*.0007,math.copysign(.047,y),.057),(side*.025+lane*.0007,math.copysign(.040,y),.065),(tx+lane*.0027,ty+math.copysign(.006,y),.070),(tx+lane*.0027,ty+math.copysign(.0035,ty-DRIVER.y),.0776)]
                obj=wire(f'MotorLead_{motor_index+1}_{"RED" if lane>0 else "BLACK"}',points,M['wire_red'] if lane>0 else M['wire_black'],harness)
                obj['connects_from']='Motor_'+('FL' if y<0 else 'RL') if side<0 else 'Motor_'+('FR' if y<0 else 'RR');obj['connects_to']='FourChannel_Driver'
            motor_index+=1
    for side in [-1,1]:
        for y in [-.047,.047]:cylinder(f'WirePassage_Grommet_{side}_{y}',.004,.002,M['rubber'],'Wiring',harness,(side*.023,y,DECK_TOP+.0003),inner=.0030,segments=24)
    for lane in [-1,1]:
        points=[(.017+lane*.0025,.089,.0725),(.036,.094,.068),(.077,.075,.065),(.079,.023,.065),(.076,-.020+lane*.003,.071),(.074,-.020+lane*.003,.0776)]
        wire(f'BatteryPower_{lane}',points,M['wire_red'] if lane>0 else M['wire_black'],harness,.0007)
    colors=[M['wire_black'],M['wire_red'],M['wire_yellow'],M['wire_blue'],M['wire_gray']]
    for i in range(14):
        y=-.020+(i-7)*.00254
        points=[(-.036,y,.0790),(-.028,y,.0845),(.010,y,.0855),(.020,y,.0845),(.026,y,.079)]
        obj=wire(f'LogicJumper_{i+1:02}',points,colors[i%len(colors)],harness,.00038)
        for x in [-.036,.026]:box(f'LogicJumper_{i+1:02}_Connector_{x}',(.0018,.0020,.004),M['black'],'Wiring',harness,(x,y,.0790),.00015)
        obj['connects_from']='ESP32_Controller';obj['connects_to']='FourChannel_Driver'
    for i in range(4):
        x=-.00381+i*.00254;y=ESP.y+(i-5)*.00254
        points=[(x,-.1025,.0845),(x,-.093,.089),(-.034,-.074,.089),(-.067,-.058,.084),(-.068,y,.081),(-.060,y,.079)]
        wire(f'UltrasonicSignal_{i+1}',points,colors[(i+2)%len(colors)],harness,.00038)
        box(f'UltrasonicSignal_{i+1}_Plug',(.0018,.004,.002),M['black'],'Wiring',harness,(x,-.1035,.0845),.00015)
    for x,y in [(.077,.066),(.078,.025),(-.067,-.056)]:
        box(f'Harness_Clip_{x}_{y}',(.007,.003,.004),M['black'],'Wiring',harness,(x,y,.063),.0006)


def studio():
    scene=bpy.context.scene
    floor=box('Studio_Ground',(2,2,.005),M['floor'],'Studio',None,(0,0,-.002))
    for name,location,energy,size,color in [
        ('Key_Softbox',(.16,-.20,.43),38,.35,(1,.94,.87)),
        ('Fill_Softbox',(-.33,-.05,.25),22,.40,(.84,.92,1)),
        ('Rim_Softbox',(.10,.32,.39),42,.28,(1,1,1))]:
        data=bpy.data.lights.new(name,'AREA');data.energy=energy;data.shape='DISK';data.size=size;data.color=color
        obj=add(name,data,'Studio',None,location);obj.rotation_euler=(Vector((0,0,.05))-obj.location).to_track_quat('-Z','Y').to_euler()
    world=bpy.data.worlds.new('Studio ambient')
    if world.node_tree is None:world.use_nodes=True
    world.node_tree.nodes['Background'].inputs['Color'].default_value=(.6,.67,.72,1);world.node_tree.nodes['Background'].inputs['Strength'].default_value=.32;scene.world=world
    cameras={
        'front_right':((.33,-.43,.32),(0,0,.047),'PERSP',70),
        'rear_left':((-.34,.40,.29),(0,0,.047),'PERSP',70),
        'top_technical':((0,-.002,.63),(0,0,.045),'ORTHO',.33),
        'underside':((.30,-.35,-.22),(0,0,.045),'PERSP',68)
    }
    for name,(position,target,kind,lens) in cameras.items():
        data=bpy.data.cameras.new('Camera_'+name);data.type=kind;data.clip_start=.001;data.clip_end=50
        if kind=='ORTHO':data.ortho_scale=lens
        else:data.lens=lens
        obj=add('Camera_'+name,data,'Studio',None,position);obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
    scene.camera=bpy.data.objects['Camera_front_right']
    available={i.identifier for i in scene.render.bl_rna.properties['engine'].enum_items}
    scene.render.engine='BLENDER_EEVEE' if 'BLENDER_EEVEE' in available else 'BLENDER_EEVEE_NEXT'
    if hasattr(scene,'eevee'):
        if hasattr(scene.eevee,'taa_render_samples'):scene.eevee.taa_render_samples=64
        if hasattr(scene.eevee,'use_gtao'):scene.eevee.use_gtao=True
        if hasattr(scene.eevee,'use_fast_gi'):scene.eevee.use_fast_gi=True
    scene.render.resolution_x=OPTIONS.resolution;scene.render.resolution_y=round(OPTIONS.resolution*.78);scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG';scene.render.film_transparent=False
    try:scene.view_settings.view_transform='AgX'
    except TypeError:pass
    scene.view_settings.exposure=-2.0
    scene.unit_settings.system='METRIC';scene.unit_settings.length_unit='MILLIMETERS';scene.unit_settings.scale_length=1
    return floor


def summarize():
    bpy.context.view_layer.update();graph=bpy.context.evaluated_depsgraph_get()
    mesh_count=0;triangles=0;verts=0;minimum=Vector((math.inf,)*3);maximum=Vector((-math.inf,)*3)
    for obj in asset_objects():
        if obj.type!='MESH':continue
        mesh_count+=1;evaluated=obj.evaluated_get(graph);mesh=evaluated.to_mesh();mesh.calc_loop_triangles();triangles+=len(mesh.loop_triangles);verts+=len(mesh.vertices)
        for corner in obj.bound_box:
            p=obj.matrix_world@Vector(corner)
            for i in range(3):minimum[i]=min(minimum[i],p[i]);maximum[i]=max(maximum[i],p[i])
        evaluated.to_mesh_clear()
    return {'blender_version':bpy.app.version_string,'units':'metres; Blender Z-up; GLB Y-up','mesh_objects':mesh_count,'evaluated_triangles':triangles,'evaluated_vertices':verts,'unique_source_meshes':len({o.data.name for o in asset_objects() if o.type=='MESH'}),'dimensions_mm':[(maximum[i]-minimum[i])*1000 for i in range(3)],'bounds_min_m':list(minimum),'bounds_max_m':list(maximum),'collections':{name:len(col.objects) for name,col in COLLECTIONS.items()},'assembly_roots':{name:list(o.location) for name,o in PARTS.items()},'chassis_holes':HOLES,'wheel_centres':{name:list(obj.location) for name,obj in PARTS.items() if name.startswith('Wheel_')},'textures':0,'original_website_modified':False}


def asset_objects():
    return [ROOT,*ROOT.children_recursive]


def export_asset():
    bpy.ops.object.select_all(action='DESELECT')
    for obj in asset_objects():obj.select_set(True)
    bpy.context.view_layer.objects.active=ROOT
    properties=bpy.ops.export_scene.gltf.get_rna_type().properties
    settings={'filepath':str(OUT/'chronos_rover.glb'),'export_format':'GLB','use_selection':True,'export_apply':True,'export_yup':True,'export_materials':'EXPORT','export_cameras':False,'export_lights':False,'export_extras':True,'export_animations':False}
    for key,value in [('export_gpu_instances',False),('export_hierarchy_flatten_objs',False)]:
        if key in properties:settings[key]=value
    bpy.ops.export_scene.gltf(**settings)
    bpy.ops.object.select_all(action='DESELECT');ROOT.select_set(True);bpy.context.view_layer.objects.active=ROOT


def main():
    global ROOT,M
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    asset=bpy.data.collections.new('CHRONOS ROVER');scene.collection.children.link(asset)
    for name in ['Chassis','Wheels','Motors','Electronics','Sensors','Wiring','Fasteners']:collection(name,asset)
    collection('Studio',scene.collection)
    ROOT=bpy.data.objects.new('ROVER_ASSET',None);COLLECTIONS['Chassis'].objects.link(ROOT);ROOT.empty_display_size=.02
    ROOT['mount_origin_m']=[0.,0.,0.];ROOT['asset']='Chronos educational rover / design review 01';ROOT['units']='metres';ROOT['coordinate_system']='X width, -Y front, Z up'
    ROOT['note']='Representative mechanical model; verify commercial CAD, tolerances, electrical design, clearances and safety before manufacture.'
    M={
        'red':material('Anodized Chronos Brick Red','9C3231',.65,.34),
        'blue':material('Anodized Chronos Midnight','243B49',.72,.29),
        'gray':material('Medium Gray steel','71787D',.8,.3),
        'white':material('Off White silkscreen','E3ECEF',.1,.48),
        'steel':material('Machined aluminium and steel','B9C2C8',.88,.25),
        'motor':material('Brushed motor steel','979C9E',.85,.36),
        'rubber':material('Matte tire rubber','161B1E',0,.86),
        'black':material('Black engineering polymer','20282B',0,.49),
        'brass':material('Brass contacts and standoffs','B49A5E',.85,.3),
        'copper':material('Armature copper','6E432B',.75,.45),
        'pcb':material('Green solder mask PCB','204E41',.07,.58),
        'sensorpcb':material('Ultrasonic blue PCB','28618A',.08,.52),
        'terminal':material('Screw terminal green','306A4D',0,.55),
        'cell':material('Cell insulating sleeve','354C49',.06,.38),
        'led':material('Power indicator lens','91BF8D',.1,.26),
        'wire_red':material('Red wire insulation','9C3231',0,.61),
        'wire_black':material('Black wire insulation','1A2125',0,.65),
        'wire_yellow':material('Yellow signal insulation','C3AA57',0,.59),
        'wire_blue':material('Blue signal insulation','3C82A2',0,.6),
        'wire_gray':material('Gray signal insulation','71787D',0,.6),
        'floor':material('Studio off white','E3ECEF',0,.8)
    }
    chassis()
    for tag,side,y in [('FL',-1,-AXLE_Y),('FR',1,-AXLE_Y),('RL',-1,AXLE_Y),('RR',1,AXLE_Y)]:wheel(tag,side,y);motor_and_bracket(tag,side,y)
    electronics();battery();sensor();wiring();floor=studio()
    report=summarize()
    assert len(report['wheel_centres'])==4
    assert report['bounds_min_m'][2]>=-.0001,report['bounds_min_m']
    export_asset()
    # Useful default material-preview viewport and metric scale for a beginner.
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                area.spaces.active.clip_start=.001;area.spaces.active.clip_end=100
                area.spaces.active.region_3d.view_distance=.45;area.spaces.active.region_3d.view_location=(0,0,.045)
                area.spaces.active.shading.type='MATERIAL'
    text=bpy.data.texts.new('START HERE - Chronos rover')
    text.write('Chronos educational rover - editable procedural design review asset.\n\nSelect assembly roots in the Outliner. Required collections are under CHRONOS ROVER.\nAll geometry starts assembled in metres. Chassis is 210 x 170 x 2 mm; wheels are 72 mm nominal.\nStudio contains cameras, lighting and ground and is excluded from GLB.\nNo website files were modified. See README.md and build_rover.py next to this file.\nThe original generator is also embedded as build_rover.py.\n')
    embedded=bpy.data.texts.new('build_rover.py');embedded.write(Path(__file__).read_text(encoding='utf-8'))
    scene.camera=bpy.data.objects['Camera_front_right']
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'chronos_rover.blend'))
    if not OPTIONS.skip_render:
        for name in ['front_right','rear_left','top_technical','underside']:
            scene.camera=bpy.data.objects['Camera_'+name];floor.hide_render=name=='underside'
            scene.render.filepath=str(OUT/'previews'/f'{name}.png')
            bpy.ops.render.render(write_still=True)
        floor.hide_render=False;scene.camera=bpy.data.objects['Camera_front_right']
    (OUT/'build_report.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
    print('CHRONOS_BUILD_COMPLETE',json.dumps(report))


if __name__=='__main__':main()
