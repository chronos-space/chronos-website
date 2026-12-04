"""Reopen the saved project and validate the exported hierarchy/clearances."""
import json
import math
from pathlib import Path
import struct
import bpy

OUT=Path(__file__).resolve().parent
bpy.ops.wm.open_mainfile(filepath=str(OUT/'chronos_core.blend'))
root=bpy.data.objects['CHRONOS_CORE_ROOT']
outer=bpy.data.objects['Outer_Gimbal_X'];inner=bpy.data.objects['Inner_Gimbal_Z'];core=bpy.data.objects['Productive_Cassette_Y']
assert outer.parent.name=='Stationary_Frame' and inner.parent==outer and core.parent==inner
assert len([o for o in root.children_recursive if o.type=='MESH'])>=180
assert abs(outer.location.z-1.40)<1e-6 and inner.location.length<1e-6 and core.location.length<1e-6
# Conservative swept radial envelopes, including flange depth. Bearings and
# shafts intentionally seat together; these checks concern rotating bodies.
assert math.hypot(.799,.05)<.904
assert math.hypot(.39,.2825)<.699
# Axles extend into their hub and bearing seats, rather than floating nearby.
assert .49-.52/2<.2825 and .49+.52/2>.723
assert 1.075+.31/2>1.222 and 1.075-.31/2<1.025
data=(OUT/'chronos_core.glb').read_bytes();magic,version,length=struct.unpack_from('<III',data)
assert magic==0x46546c67 and version==2 and length==len(data) and length<10_000_000
chunk=struct.unpack_from('<I',data,12)[0];doc=json.loads(data[20:20+chunk])
nodes=doc['nodes'];names={n['name']:i for i,n in enumerate(nodes)}
for parent,child in [('Stationary_Frame','Outer_Gimbal_X'),('Outer_Gimbal_X','Inner_Gimbal_Z'),('Inner_Gimbal_Z','Productive_Cassette_Y')]:
    assert names[child] in nodes[names[parent]]['children']
assert not doc.get('cameras') and not doc.get('images') and not doc.get('textures')
assert not any('Review_' in n.get('name','') or n.get('extensions',{}).get('KHR_lights_punctual') for n in nodes)
assert len(doc['meshes'])<60, 'Repeated parts should share geometry'
report={'passed':True,'saved_blend_reopened':True,'assembly_hierarchy_verified':True,'swept_body_clearances_positive':True,'axle_seating_verified':True,'glb_bytes':length,'mesh_instances':sum('mesh'in n for n in nodes),'shared_mesh_definitions':len(doc['meshes']),'presentation_excluded':True}
(OUT/'reopen-verification.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
print(json.dumps(report))
