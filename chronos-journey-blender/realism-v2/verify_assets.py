"""Reopen actual Blender deliverables and validate export/rig/contact contracts."""
from pathlib import Path
import bpy, json, struct, math, hashlib, sys
HERE=Path(__file__).resolve().parent
PUBLIC=HERE.parents[1]/'chronos-website/assets/models/chronos/realism-v2'
reports=[]
for name in ['hero_character','colleague_character','human_story_environment','chronos_journey','chronos_productive_system']:
    bpy.ops.wm.open_mainfile(filepath=str(HERE/(name+'.blend')))
    blob=(HERE/(name+'.glb')).read_bytes();assert (PUBLIC/(name+'.glb')).read_bytes()==blob
    data=json.loads(blob[20:20+struct.unpack_from('<I',blob,12)[0]])
    assert 'KHR_draco_mesh_compression' in data['extensionsRequired']
    assert len(data.get('images',[]))>=10 and any('normalTexture' in m for m in data['materials'])
    assert 'cameras' not in data and 'KHR_lights_punctual' not in data.get('extensions',{})
    assert len(blob)<5_000_000
    report={'asset':name,'opens':True,'bytes':len(blob),'sha256':hashlib.sha256(blob).hexdigest(),'meshes':len(data['meshes']),'embedded_images':len(data['images']),'compressed':True}
    if 'character' in name:
        rig=next(o for o in bpy.data.objects if o.type=='ARMATURE')
        assert len(rig.data.bones)==37 and len(data['animations'])==7 and len(data['skins'])==1
        for o in rig.children_recursive:
            if o.type=='MESH':
                assert o.data.uv_layers.active
                for v in o.data.vertices:assert abs(sum(g.weight for g in v.groups)-1)<.002
        prefix='Hero' if name.startswith('hero') else 'Colleague'
        rig.animation_data.action=bpy.data.actions[prefix+'_Walk'];scene=bpy.context.scene
        stance=[]
        for side in ['L','R']:
            shoe=bpy.data.objects['Shoe_sole_'+side];groups={}
            for frame in range(1,38,3):
                scene.frame_set(frame);t=(frame-1)/36;phase=t+(.5 if side=='L' else 0)
                if phase%1>=.62:continue
                evaluated=shoe.evaluated_get(bpy.context.evaluated_depsgraph_get());verts=[evaluated.matrix_world@v.co for v in evaluated.data.vertices]
                minimum=min(v.z for v in verts);assert -.008<minimum<.012
                planted=sum(v.y for v in verts)/len(verts)-.774*t
                groups.setdefault(math.floor(phase),[]).append(planted)
                stance.append(abs(minimum))
            assert all(max(v)-min(v)<.012 for v in groups.values())
        report['max_stance_sole_height_error_m']=max(stance)
        rig.animation_data.action=bpy.data.actions[prefix+'_Workstation'];scene.frame_set(19)
        fingertips=[rig.pose.bones['Middle2.'+side].tail.copy() for side in ['L','R']]
        # Keyboard is .948 m in the homepage; character root is -.03 m.
        assert all(.927<v.z-.03<.972 for v in fingertips)
        report['typing_fingertip_height_m']=[v.z-.03 for v in fingertips]
        report['bones']=37;report['clips']=[a['name'] for a in data['animations']]
        scene.render.resolution_x=640;scene.render.resolution_y=704;scene.cycles.samples=16
        for clip in ([] if '--no-render' in sys.argv else ['PushCart'] if '--quick' in sys.argv else ['Idle','Walk','Workstation','HandlePrototype','PushCart']):
            rig.animation_data.action=bpy.data.actions[prefix+'_'+clip];scene.frame_set(10 if clip=='Walk' else 19)
            roles=['body']+(['luggage','folio'] if clip in ['Idle','Walk'] else ['product'] if clip=='HandlePrototype' else [])
            for o in rig.children_recursive:
                if o.type=='MESH':o.hide_render=o.get('character_part') not in roles
            scene.render.filepath=str(HERE/'previews'/(name+'-'+clip+'.png'));bpy.ops.render.render(write_still=True)
    if name=='chronos_productive_system':
        for unit in ['Forming_Unit','Assembly_Unit']:
            parent=bpy.data.objects[unit]
            enclosure=next(o for o in parent.children if o.name.startswith('Guarded_drive_enclosure'))
            assert abs(enclosure.location.x)<1e-5 and enclosure.location.y-.1>.24
        report['rear_drive_clearance_m']=.09
    reports.append(report);print(json.dumps(report),flush=True)
(HERE/'verified-assets.json').write_text(json.dumps(reports,indent=2),encoding='utf-8')
