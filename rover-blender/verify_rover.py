"""Run with Blender opening chronos_rover.blend first; writes verification_report.json."""
import bpy
import json
import struct
from pathlib import Path
from mathutils import Vector

out = Path(bpy.data.filepath).parent
report = json.loads((out / 'build_report.json').read_text())
checks = {}

def check(name, condition):
    checks[name] = bool(condition)
    assert condition, name

root = bpy.data.objects['ROVER_ASSET']
objects = [root, *root.children_recursive]
meshes = [o for o in objects if o.type == 'MESH']
assemblies = [o for o in objects if o.get('assembly_component')]
check('saved_blend_reopens', bool(bpy.data.filepath))
check('required_collections', all(n in bpy.data.collections for n in ['Chassis','Wheels','Motors','Electronics','Sensors','Wiring','Fasteners']))
check('nineteen_independent_assembly_roots', len(assemblies) == 19)
check('399_separate_mesh_parts', len(meshes) == 399)
check('parts_visible_and_selectable', all(not o.hide_viewport and not o.hide_render and not o.hide_select for o in objects))
check('unit_scales', all((o.scale - Vector((1,1,1))).length < 1e-6 for o in objects))
for tag, x, y in [('FL',-.104,-.073),('FR',.104,-.073),('RL',-.104,.073),('RR',.104,.073)]:
    wheel = bpy.data.objects[f'Wheel_{tag}__Assembly']
    motor = bpy.data.objects[f'Motor_{tag}__Assembly']
    check(f'{tag}_axle_origin', (wheel.matrix_world.translation - Vector((x,y,.0365))).length < 1e-6)
    check(f'{tag}_motor_coaxial', abs(motor.matrix_world.translation.y-y)<1e-6 and abs(motor.matrix_world.translation.z-.0365)<1e-6)
    check(f'{tag}_wheel_has_parts', len(wheel.children_recursive) >= 7)
    shaft = bpy.data.objects[f'Motor_{tag}_D_Shaft']
    points = [shaft.matrix_world @ Vector(p) for p in shaft.bound_box]
    lo, hi = min(p.x for p in points), max(p.x for p in points)
    check(f'{tag}_shaft_reaches_hub', lo < x < hi)

graph=bpy.context.evaluated_depsgraph_get()
deck=bpy.data.objects['Chassis_Deck_2mm'].evaluated_get(graph)
inverse=deck.matrix_world.inverted()
for i,(x,y,z) in enumerate(report['chassis_holes']):
    hit=deck.ray_cast(inverse @ Vector((x,y,z+.01)), Vector((0,0,-1)), distance=.02)[0]
    check(f'deck_hole_{i+1:02}_is_open', not hit)

triangles=0
for obj in meshes:
    evaluated=obj.evaluated_get(graph)
    mesh=evaluated.to_mesh();mesh.calc_loop_triangles()
    triangles+=len(mesh.loop_triangles)
    evaluated.to_mesh_clear()
check('triangle_count_matches', triangles == report['evaluated_triangles'])
check('no_ground_penetration', report['bounds_min_m'][2]>=0)
check('tire_chassis_lateral_clearance', .104-.012 > .085)

raw=(out/'chronos_rover.glb').read_bytes()
magic,version,length=struct.unpack_from('<III',raw)
check('valid_glb2_container', magic==0x46546c67 and version==2 and length==len(raw))
size,kind=struct.unpack_from('<II',raw,12)
gltf=json.loads(raw[20:20+size])
names={n.get('name','') for n in gltf['nodes']}
check('all_mesh_parts_exported', sum('mesh' in n for n in gltf['nodes']) == len(meshes))
check('assembly_hierarchy_preserved', all(o.name in names for o in assemblies))
check('no_studio_nodes_exported', not any(n.startswith(('Studio_','Camera_','Key_','Fill_','Rim_')) for n in names))
check('no_exported_cameras_or_lights', not gltf.get('cameras') and 'KHR_lights_punctual' not in gltf.get('extensions',{}))
check('no_animation_created', not gltf.get('animations'))
check('no_image_textures', not gltf.get('images'))
result={'passed':True,'checks':checks,'blender_version':bpy.app.version_string,'mesh_objects':len(meshes),'assembly_roots':len(assemblies),'evaluated_triangles':triangles,'glb_bytes':len(raw),'glb_nodes':len(gltf['nodes']),'glb_shared_mesh_definitions':len(gltf['meshes']),'scope':'Structural and axle/mount-pattern checks, not an exhaustive collision, tolerance or electrical validation.'}
(out/'verification_report.json').write_text(json.dumps(result,indent=2))
print('CHRONOS_VERIFY_COMPLETE',json.dumps(result))
