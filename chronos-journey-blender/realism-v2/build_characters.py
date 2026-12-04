"""Refine retained editable character generator; previous assets are untouched."""
from pathlib import Path
import importlib.util, sys, math, json
import bpy
HERE=Path(__file__).resolve().parent;sys.path.insert(0,str(HERE))
from material_tools import apply_surfaces
spec=importlib.util.spec_from_file_location('authored_characters',HERE.parent/'human-story/build_characters.py')
B=importlib.util.module_from_spec(spec);spec.loader.exec_module(B)
B.OUT=HERE;(HERE/'previews').mkdir(exist_ok=True)
original_head=B.makehuman_head
def head(variant):
    out=B.OUT;B.OUT=HERE.parent/'human-story'
    original_head(variant);B.OUT=out
B.makehuman_head=head
original_anatomy=B.anatomy
def anatomy(variant):
    original_anatomy(variant)
    for o in list(B.BODY):
        if any(n in o.name for n in ['Tailored_overshirt','Sleeved_arm','Trousers_','Shoe_upper']):
            # One subdivision level rounds anatomical transitions and garment
            # profiles while retaining the authored deform groups.
            bpy.context.view_layer.objects.active=o
            mod=o.modifiers.new('Rounded garment and anatomical contours','SUBSURF');mod.levels=1;mod.render_levels=1
            bpy.ops.object.modifier_apply(modifier=mod.name)
            if any(n in o.name for n in ['overshirt','Sleeved_arm','Trousers_']):
                for vertex in o.data.vertices:
                    c=vertex.co;z=c.z
                    centres=[1.15,.92] if 'arm' in o.name else [.55,.19] if 'Trousers' in o.name else [1.03,1.28]
                    amount=sum(math.exp(-((z-h)/.055)**2) for h in centres)
                    wave=math.sin(z*113+c.x*27)*.0025*amount
                    c.y+=wave*(1 if c.y>0 else -1)
    # Fine construction details follow the same bone weights as their garment.
    for z in [1.07,1.16,1.25,1.34,1.43]:
        bone='Chest' if z>1.24 else 'Spine'
        B.patch('Overshirt_button',(0,-.124,z),.004,.004,B.M['trim'],bone,.002)
    for side in [-1,1]:
        suffix='L' if side<0 else 'R'
        B.surface('Pocket_stitched_edge',[(side*.132,-.111,.99),(side*.065,-.115,.93),(side*.068,-.116,.925),(side*.137,-.112,.987)],[(0,1,2,3)],B.M['trim'],[{'Thigh.'+suffix:1}]*4)
    # Additional hair locks follow the scalp contour, with restrained relief.
    for i in range(9):
        x=(i-4)*.015
        B.loft('Combed_hair_lock',[(x,.01,1.762,.009,.035),(x+.009,.006,1.780,.009,.034),(x+.015,.014,1.798,.006,.021)],B.M['hair'],{'Head':1},10)
B.anatomy=anatomy
original_props=B.props
def props():
    original_props()
    for o in B.BODY:
        if o.get('character_part')=='luggage':o.location.x-=.085
    for z in [.16,.23,.30,.37,.44,.51]:
        B.prop_mesh('Moulded_suitcase_ridge',(.285,.009,.007),(.345,-.044,z),B.M['case'],'Hand.R','luggage',.003)
    for x in [.18,.51]:B.prop_mesh('Luggage_zipper_edge',(.007,.226,.48),(x,.067,.32),B.M['trim'],'Hand.R','luggage',.002)
    B.prop_mesh('Luggage_identification_tag',(.045,.007,.08),(.30,-.057,.52),B.M['shirt'],'Hand.R','luggage',.004)
    for x in [.21,.48]:
        for z in [.12,.52]:B.prop_mesh('Case_corner_reinforcement',(.035,.015,.035),(x,-.052,z),B.M['trim'],'Hand.R','luggage',.008)
    for x in [-.115,.115]:
        for y in [-.075,.075]:
            B.prop_mesh('Prototype_cover_fixing',(.009,.009,.002),(.18+x,-.12+y,.836),B.M['trim'],'Hand.R','product',.001)
B.props=props
original_pose=B.pose
def pose(kind,t):
    original_pose(kind,t);b=B.RIG.pose.bones;phase=t*math.tau
    if kind in ['Walk','PushCart']:
        hip_drop=-.034+.003*math.cos(phase*2);b['Hips'].location.y=hip_drop
        b['Hips'].rotation_euler.z=.018*math.sin(phase);b['Chest'].rotation_euler.z=-.012*math.sin(phase)
        for side in [-1,1]:
            s='L' if side<0 else 'R';u=(t+(.5 if side<0 else 0))%1
            if u<.62:y=-.24+.48*u/.62;lift=0
            else:
                swing=(u-.62)/.38;smooth=swing*swing*(3-2*swing)
                y=.24-.48*smooth;lift=.065*math.sin(math.pi*swing)
            vertical=.824+hip_drop-lift;d=min(.829,math.hypot(y,vertical));knee=math.acos(max(-1,min(1,(d*d-.42**2-.41**2)/(2*.42*.41))))
            thigh=math.atan2(y,vertical)-math.atan2(.41*math.sin(knee),.42+.41*math.cos(knee))
            b['Thigh.'+s].rotation_euler.x=thigh;b['Shin.'+s].rotation_euler.x=knee
            b['Foot.'+s].rotation_euler.x=-thigh-knee
        if kind=='Walk':b['UpperArm.R'].rotation_euler.x=-.45;b['Forearm.R'].rotation_euler.x=.45;b['Hand.R'].rotation_euler.x=0
        b['Head'].rotation_euler.z=.015*math.sin(phase)
    for side in ['L','R']:
        for finger in ['Index','Middle','Ring','Little','Thumb']:
            b[finger+'1.'+side].rotation_euler.x=-.32 if kind in ['Walk','PauseTurn','HandlePrototype','PushCart'] else -.14
            b[finger+'2.'+side].rotation_euler.x=-.48 if kind in ['Walk','PauseTurn','HandlePrototype','PushCart'] else -.20
    if kind=='Workstation':
        for side in ['L','R']:
            b['UpperArm.'+side].rotation_euler.z=.30 if side=='R' else -.30
            b['UpperArm.'+side].rotation_euler.x=-.19;b['Forearm.'+side].rotation_euler.x=-.95+.015*math.sin(phase+(side=='L'))
            b['Hand.'+side].rotation_euler.x=.035*math.sin(phase*2+(side=='L'))
        b['Chest'].rotation_euler.x=.025;b['Head'].rotation_euler.x=.14
    if kind in ['HandlePrototype','PushCart']:
        b['Head'].rotation_euler.x=.12+.012*math.sin(phase)
        b['Chest'].rotation_euler.x=.018
    if kind in ['Idle','Collaborate']:
        b['Chest'].rotation_euler.x=.007*math.sin(phase)
        b['Hips'].rotation_euler.z=.009*math.sin(phase)
B.pose=pose

original_presentation=B.presentation
def presentation():
    original_presentation();apply_surfaces(B.ROOT)
B.presentation=presentation

def batch_skin():
    buckets={}
    for o in B.BODY:buckets.setdefault((o.data.materials[0],o['character_part']),[]).append(o)
    for (mat,role),objects in buckets.items():
        verts=[];faces=[];weights=[];uvs=[]
        for o in objects:
            offset=len(verts);verts.extend(o.matrix_local@v.co for v in o.data.vertices)
            names={g.index:g.name for g in o.vertex_groups}
            weights.extend({names[g.group]:g.weight for g in v.groups} for v in o.data.vertices)
            for p in o.data.polygons:
                faces.append(tuple(offset+i for i in p.vertices));uvs.extend(tuple(o.data.uv_layers.active.data[i].uv) for i in p.loop_indices)
        data=bpy.data.meshes.new('Skinned_'+role+'_'+mat.name);data.from_pydata(verts,[],faces);data.update();data.materials.append(mat)
        uv=data.uv_layers.new(name='SurfaceUV')
        for loop,coord in zip(uv.data,uvs):loop.uv=coord
        o=bpy.data.objects.new('Character_'+role+'_'+mat.name,data);B.COL.objects.link(o);o.parent=B.RIG;o['character_part']=role
        for p in data.polygons:p.use_smooth=True
        for i,w in enumerate(weights):
            total=sum(w.values())
            for n,value in w.items():g=o.vertex_groups.get(n) or o.vertex_groups.new(name=n);g.add([i],value/total,'REPLACE')
        mod=o.modifiers.new('Skeletal deformation','ARMATURE');mod.object=B.RIG
        for source in objects:bpy.data.objects.remove(source,do_unlink=True)
B.batch_for_export=batch_skin

def main():
    reports=[]
    for variant in ['Hero','Colleague']:
        bpy.ops.wm.read_factory_settings(use_empty=True);B.CACHE.clear();B.BODY=[]
        B.COL=bpy.data.collections.new(variant+'_refined_character');bpy.context.scene.collection.children.link(B.COL)
        B.ROOT=B.empty(variant+'_Character',None,B.COL);B.ROOT['license']='Adapted MakeHuman CC0 face. Original Chronos clothing, rig, props, textures and clips.'
        palette={'skin':('Natural skin','AE8066' if variant=='Hero' else '956D56',0,.56),'jacket':('Tailored navy overshirt','243B49' if variant=='Hero' else '71787D',0,.83),'shirt':('Off white cotton','E3ECEF',0,.9),'trouser':('Dark denim','26323C',0,.92),'shoe':('Leather casual shoes','443D35',0,.71),'sole':('Rubber sole and laces','AAA99D',0,.85),'hair':('Shaped dark hair','29231F',0,.7),'eye':('Eye white','B8B5AD',0,.3),'iris':('Brown iris','504032',0,.3),'lip':('Natural lip','926553',0,.7),'trim':('Woven trim','1A2832',0,.84),'case':('Brick red hard case','9C3231',.05,.46),'metal':('Brushed hardware','A7B4BD',.76,.32)}
        B.M={k:B.material(*args) for k,args in palette.items()};B.anatomy(variant);B.RIG=B.skeleton(variant);B.props();clips=B.actions(variant);B.presentation();bpy.context.view_layer.update()
        bpy.data.texts.new('START HERE').write('Realism v2. Original garment refinements, anatomical CC0 face, 37-bone skeleton and seven authored clips. Select armature in Pose Mode / Action Editor. All source props retained; toggle by character_part metadata. Surface textures are original and packed. Previous sources remain in ../human-story/.')
        bpy.data.texts.new('build_characters.py').write(Path(__file__).read_text(encoding='utf-8'))
        bpy.context.preferences.filepaths.file_preview_type='NONE';bpy.ops.wm.save_as_mainfile(filepath=str(HERE/(variant.lower()+'_character.blend')))
        batch_skin();bpy.ops.object.select_all(action='DESELECT')
        for o in [B.ROOT,*B.ROOT.children_recursive]:o.select_set(True)
        bpy.context.view_layer.objects.active=B.RIG
        bpy.ops.export_scene.gltf(filepath=str(HERE/(variant.lower()+'_character.glb')),export_format='GLB',use_selection=True,export_yup=True,export_apply=False,export_extras=True,export_cameras=False,export_lights=False,export_animations=True,export_skins=True,export_animation_mode='ACTIONS',export_force_sampling=True,export_frame_step=2,export_def_bones=False,export_draco_mesh_compression_enable=True,export_draco_mesh_compression_level=6,export_draco_position_quantization=16,export_draco_normal_quantization=10,export_draco_texcoord_quantization=12)
        reports.append({'character':variant,'bones':len(B.RIG.data.bones),'clips':[a.name for a in clips],'bytes':(HERE/(variant.lower()+'_character.glb')).stat().st_size})
    (HERE/'characters-verification.json').write_text(json.dumps(reports,indent=2));print(json.dumps(reports),flush=True)

if __name__=='__main__':main()
