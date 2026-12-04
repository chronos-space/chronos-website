"""Reopen the editable sources, validate the exports and render their real clips."""
import bpy, json, struct, hashlib
from pathlib import Path

HERE = Path(__file__).resolve().parent
reports = []
for character in ['hero', 'colleague']:
    bpy.ops.wm.open_mainfile(filepath=str(HERE / (character + '_character.blend')))
    rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
    meshes = [o for o in rig.children_recursive if o.type == 'MESH']
    assert len(rig.data.bones) == 37
    assert len(bpy.data.actions) == 7
    for obj in meshes:
        assert any(m.type == 'ARMATURE' and m.object == rig for m in obj.modifiers)
        assert obj.get('character_part') in ['body', 'luggage', 'folio', 'product', 'tool']
        for vertex in obj.data.vertices:
            assert abs(sum(g.weight for g in vertex.groups) - 1) < .001
    blob = (HERE / (character + '_character.glb')).read_bytes()
    assert blob[:4] == b'glTF'
    size = struct.unpack_from('<I', blob, 12)[0]
    gltf = json.loads(blob[20:20 + size])
    assert len(gltf['skins']) == 1 and len(gltf['animations']) == 7
    assert len(gltf['skins'][0]['joints']) == 37
    assert 'cameras' not in gltf and 'KHR_lights_punctual' not in gltf.get('extensions', {})
    public = HERE.parents[1] / 'chronos-website/assets/models/chronos/human-story' / (character + '_character.glb')
    assert public.read_bytes() == blob
    reports.append(dict(character=character, bones=37, clips=[a['name'] for a in gltf['animations']],
                        editable_meshes=len(meshes), runtime_meshes=len(gltf['meshes']),
                        bytes=len(blob), sha256=hashlib.sha256(blob).hexdigest(), normalized_skin_weights=True))
    scene = bpy.context.scene
    scene.render.resolution_x = 640
    scene.render.resolution_y = 704
    scene.cycles.samples = 16
    for clip in ['Idle', 'Walk', 'Workstation', 'HandlePrototype']:
        action = next(a for a in bpy.data.actions if a.name.endswith('_' + clip))
        rig.animation_data.action = action
        scene.frame_set(10 if clip == 'Walk' else 19)
        props = ['luggage', 'folio'] if clip in ['Idle', 'Walk'] else ['product'] if clip == 'HandlePrototype' else []
        for obj in meshes:
            obj.hide_render = obj['character_part'] not in ['body', *props]
        scene.render.filepath = str(HERE / 'previews' / (character + '_' + clip + '.png'))
        bpy.ops.render.render(write_still=True)

bpy.ops.wm.open_mainfile(filepath=str(HERE / 'human_story_environment.blend'))
assert all(bpy.data.objects.get(n) for n in ['Airport_Terminal', 'Distant_Aircraft', 'Departure_Gate',
    'Idle_Development_Bench', 'Lab_Finished_Rack', 'Supplier_Market_Cart'])
reports.append(dict(environment_opens=True, separate_airport_and_work_props=True))
(HERE / 'verified-sources.json').write_text(json.dumps(reports, indent=2), encoding='utf-8')
print(json.dumps(reports), flush=True)
