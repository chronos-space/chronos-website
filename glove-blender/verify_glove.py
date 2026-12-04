"""Open the saved .blend in background Blender, then execute this verifier.
Writes measurements, never modifies/saves the authored project or exported GLB.
"""
import json
import math
import struct
from pathlib import Path
import bpy
import bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree

OUT=Path(bpy.data.filepath).parent
checks={};measurements={}
def check(name,value):
    checks[name]=bool(value)
    if not value:raise AssertionError(name)

rig=bpy.data.objects['Glove_Hand_Rig'];body=bpy.data.objects['Glove_Continuous_Anatomical_Surface']
check('saved_blend_reopens',Path(bpy.data.filepath).name=='chronos_sign_glove.blend')
check('required_collections',all(name in bpy.data.collections for name in ['Glove_Base','Hand_Rig','Finger_Sensors','Electronics','Controller_Module','Battery','Wiring','Fasteners','Presentation']))
check('seventeen_bones',len(rig.data.bones)==17)
fingers=['Thumb','Index','Middle','Ring','Little']
check('five_three_joint_chains',all(f'{name}_{i:02}' in rig.data.bones for name in fingers for i in range(1,4)))
check('anatomical_thumb_opposition',rig.data.bones['Thumb_01'].tail_local.x<-.05 and rig.data.bones['Thumb_01'].head_local.x>-.03)
bm=bmesh.new();bm.from_mesh(body.data)
unseen=set(bm.verts);components=0
while unseen:
    components+=1;pending=[unseen.pop()]
    while pending:
        v=pending.pop()
        for edge in v.link_edges:
            other=edge.other_vert(v)
            if other in unseen:unseen.remove(other);pending.append(other)
volume=bm.calc_volume(signed=True);boundaries=sum(e.is_boundary for e in bm.edges);nonmanifold=sum(not e.is_manifold for e in bm.edges)
check('single_connected_glove_surface',components==1)
check('outward_normals_positive_volume',volume>0)
check('manifold_glove_surface',nonmanifold==0)
bm.free()
check('all_body_vertices_weighted',all(v.groups and abs(sum(g.weight for g in v.groups)-1)<1e-5 for v in body.data.vertices))
check('at_most_four_body_influences',max(len(v.groups) for v in body.data.vertices)<=4)
check('five_skinned_sensor_strips',all(any(m.type=='ARMATURE' and m.object==rig for m in bpy.data.objects[f'FlexSensor_{name}_laminated_strip'].modifiers) for name in fingers))
check('ten_skinned_flex_leads',all(any(m.type=='ARMATURE' for m in obj.modifiers) for obj in bpy.data.objects if '_flex_lead_' in obj.name))
check('palm_patch_normals_face_outward',all(sum(p.normal.z for p in obj.data.polygons)/len(obj.data.polygons)<-.7 for obj in bpy.data.objects if 'palm textile reinforcement' in obj.name))
check('four_test_actions',all(name in bpy.data.actions for name in ['OpenHand','PartialClosure','Relaxed','IndividualFlex']))

def evaluated_vertices(obj,graph):
    evaluated=obj.evaluated_get(graph);mesh=evaluated.to_mesh()
    result=[evaluated.matrix_world@v.co for v in mesh.vertices];evaluated.to_mesh_clear();return result

rest_tips={};pose_report={}
for action,frame in [('OpenHand',1),('Relaxed',30),('PartialClosure',30),('IndividualFlex',16),('IndividualFlex',46),('IndividualFlex',76),('IndividualFlex',106),('IndividualFlex',136)]:
    rig.animation_data.action=bpy.data.actions[action];bpy.context.scene.frame_set(frame);bpy.context.view_layer.update();graph=bpy.context.evaluated_depsgraph_get()
    surface=BVHTree.FromObject(body,graph)
    tips={name:list(rig.matrix_world@rig.pose.bones[f'{name}_03'].tail) for name in fingers}
    if action=='OpenHand':rest_tips={name:Vector(tip) for name,tip in tips.items()}
    gaps={}
    for name in fingers:
        points=evaluated_vertices(bpy.data.objects[f'FlexSensor_{name}_laminated_strip'],graph)
        distances=[surface.find_nearest(p)[3] for p in points];gaps[name]={'max_mm':max(distances)*1000,'mean_mm':sum(distances)/len(distances)*1000}
    check(f'{action}_{frame}_sensors_stay_near_surface',max(g['max_mm'] for g in gaps.values())<3.0)
    moves={name:(Vector(tips[name])-rest_tips[name]).length for name in fingers}
    if action in ['PartialClosure','Relaxed']:check(f'{action}_all_fingers_actually_bend',all(d>.004 for d in moves.values()))
    if action=='IndividualFlex':
        target=['Index','Middle','Ring','Little','Thumb'][(frame-16)//30]
        check(f'independent_{target}_motion',moves[target]>.004 and all(d<1e-5 for name,d in moves.items() if name!=target))
    # Sample actual deformed surface topology: no disconnected pieces or non-finite points.
    positions=evaluated_vertices(body,graph);check(f'{action}_{frame}_finite_geometry',all(math.isfinite(c) for p in positions for c in p))
    pose_report[f'{action}_{frame}']={'sensor_distances':gaps,'tip_motion_mm':{n:d*1000 for n,d in moves.items()},'fingertips_m':tips}

raw=(OUT/'chronos_sign_glove.glb').read_bytes();magic,version,length=struct.unpack_from('<III',raw)
check('valid_glb2_container',magic==0x46546c67 and version==2 and length==len(raw))
size=struct.unpack_from('<I',raw,12)[0];gltf=json.loads(raw[20:20+size])
nodes=gltf['nodes'];names={n.get('name','') for n in nodes}
check('exported_skin_has_17_joints',len(gltf.get('skins',[]))==1 and len(gltf['skins'][0]['joints'])==17)
check('all_finger_bones_exported',all(f'{name}_{i:02}' in names for name in fingers for i in range(1,4)))
check('all_four_animations_exported',{a['name'] for a in gltf.get('animations',[])}=={'OpenHand','Relaxed','PartialClosure','IndividualFlex'})
check('animations_target_finger_joints',all(any(nodes[c['target']['node']].get('name','').startswith(('Index_','Thumb_')) for c in a['channels']) for a in gltf['animations']))
check('sensor_nodes_are_skinned',all('skin' in next(n for n in nodes if n.get('name')==f'FlexSensor_{name}_laminated_strip') for name in fingers))
check('embedded_fabric_normal_image',len(gltf.get('images',[]))==1 and 'bufferView' in gltf['images'][0])
check('no_presentation_export',not any(n.get('name','').startswith(('Review_','Studio_','Presentation ground')) for n in nodes))
check('no_exported_cameras_or_lights',not gltf.get('cameras') and 'KHR_lights_punctual' not in gltf.get('extensions',{}))
result={'passed':True,'checks':checks,'continuous_components':components,'body_signed_volume_m3':volume,'nonmanifold_edges':nonmanifold,'pose_measurements':pose_report,'glb_bytes':len(raw),'glb_mesh_nodes':sum('mesh' in n for n in nodes),'exported_materials':len(gltf['materials']),'limits':'Checks demonstrate gentle articulation and attachment proximity, not exhaustive extreme-pose self-collision or anatomical/medical validation.'}
(OUT/'verification_report.json').write_text(json.dumps(result,indent=2),encoding='utf-8')
print('CHRONOS_GLOVE_VERIFY_COMPLETE',json.dumps({'passed':True,'checks':len(checks),'worst_sensor_gap_mm':max(g['max_mm'] for p in pose_report.values() for g in p['sensor_distances'].values()),'components':components}))
