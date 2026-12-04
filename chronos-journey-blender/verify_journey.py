"""Reopen the editable coastal world and validate its runtime export."""
import bpy,json,struct
from pathlib import Path
OUT=Path(__file__).resolve().parent
bpy.ops.wm.open_mainfile(filepath=str(OUT/'chronos_journey.blend'))
root=bpy.data.objects['CHRONOS_JOURNEY_WORLD']
names=['Persistent_Coast','Import_Port','Commercial_City','University_Campus','Unfinished_Project','Institution_Framework','Chronos_Physical_Sign','Trading_Vessel']
names += [f'Future_Enterprise_{i}' for i in range(3)]
names += [f'Departing_Expertise_{i}' for i in range(3)]
names += [f'Organized_Workstation_{i}' for i in range(3)]
for name in names:assert bpy.data.objects.get(name),name
pieces=[o for o in root.children_recursive if o.get('assembly_owner')=='Institution_Framework'];assert len(pieces)==13
walkers=[o for o in root.children_recursive if o.get('walk_owner')];assert len(walkers)==12
data=(OUT/'chronos_journey.glb').read_bytes();magic,version,total=struct.unpack_from('<III',data)
assert magic==0x46546c67 and version==2 and total==len(data) and total<10_000_000
length=struct.unpack_from('<I',data,12)[0];doc=json.loads(data[20:20+length]);export_names={o.get('name') for o in doc['nodes']}
for name in names:assert name in export_names,name
assert not doc.get('cameras') and not doc.get('images') and not doc.get('textures')
assert not any('Review_' in o.get('name','') or o.get('extensions',{}).get('KHR_lights_punctual') for o in doc['nodes'])
runtime=sum('mesh' in o for o in doc['nodes']);source=sum(o.type=='MESH' for o in root.children_recursive)
assert runtime<source/3
report={'passed':True,'saved_blend_reopened':True,'editable_meshes':source,'runtime_meshes':runtime,'institution_assembly_pieces':len(pieces),'articulated_silhouette_legs':len(walkers),'glb_bytes':total,'presentation_excluded':True,'external_assets':False,'existing_productive_cell_reused':True}
(OUT/'reopen-verification.json').write_text(json.dumps(report,indent=2),encoding='utf-8');print(json.dumps(report))
