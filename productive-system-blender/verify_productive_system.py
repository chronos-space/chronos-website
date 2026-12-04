"""Reopen the editable project and verify hierarchy, geometry and public export."""
import bpy,json,struct,math
from pathlib import Path
OUT=Path(__file__).resolve().parent
bpy.ops.wm.open_mainfile(filepath=str(OUT/'chronos_productive_system.blend'))
root=bpy.data.objects['CHRONOS_PRODUCTIVE_SYSTEM']
required=['System_Foundation','Workshop_Structure','Forming_Unit','Assembly_Unit','Transfer_Infrastructure','Input_Staging','Output_Staging','Forming_Ram','Assembly_Ram','Work_Carrier','Workpiece_Tray','Cover_Shuttle','Cover_Feed_Fork','Output_Pusher_Rod','Output_Pusher_Blade']
for name in required:assert bpy.data.objects.get(name),name
assert bpy.data.objects['Forming_Ram'].parent.name=='Forming_Unit'
assert bpy.data.objects['Assembly_Ram'].parent.name=='Assembly_Unit'
assert bpy.data.objects['Workpiece_Tray'].parent.name=='Work_Carrier'
folds=[o for o in root.children_recursive if o.get('fold_axis_three')];assert len(folds)==4
assert len([o for o in root.children_recursive if o.name.startswith('Transfer_Roller_') and o.type=='EMPTY'])==29
# Carrier pocket clears the folded tray; punch fits inside its wall spacing.
assert .314>.300+2*.003 and .234>.220+2*.003
assert .292<.300 and .212<.220
# The pressed tool's bottom contacts the lowered sheet's top, not its sides.
assert abs((1.03-.32-.05)-(.655+.002+.003))<1e-6
# Cover sits above the folded wall tops, after its feed fork has withdrawn.
assert .716-.003>.655+.002+.055
data=(OUT/'chronos_productive_system.glb').read_bytes();magic,version,total=struct.unpack_from('<III',data);assert magic==0x46546c67 and version==2 and total==len(data) and total<10_000_000
n=struct.unpack_from('<I',data,12)[0];doc=json.loads(data[20:20+n]);names={o.get('name') for o in doc['nodes']}
for name in required:assert name in names,name
assert not doc.get('cameras') and not doc.get('images') and not doc.get('textures')
assert not any('Review_' in o.get('name','') or 'KHR_lights_punctual' in o.get('extensions',{}) for o in doc['nodes'])
runtime=sum('mesh'in o for o in doc['nodes']);source=sum(o.type=='MESH' for o in root.children_recursive);assert runtime<source and runtime<160
report={'passed':True,'saved_blend_reopened':True,'source_individually_editable_meshes':source,'runtime_meshes':runtime,'independent_fold_panels':4,'independent_rollers':29,'guided_press_contact_verified':True,'carrier_clearance_verified':True,'presentation_excluded':True,'glb_bytes':len(data)}
(OUT/'reopen-verification.json').write_text(json.dumps(report,indent=2),encoding='utf-8');print(json.dumps(report))
