"""Blender PBR surface setup and UV-preserving static export batching."""
import bpy, math, sys
from pathlib import Path
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE))
# Avoid importing the system-Python image generator (Pillow is not a runtime dependency).
def kind(name):
    n=name.lower()
    if 'brick red' in n:return 'paint'
    for tokens,k in [(['skin','lip'],'skin'),(['cotton','denim','overshirt','cloth','hair','woven'],'fabric'),(['terrazzo','tile'],'terrazzo'),(['wall','mineral','concrete','stone','render','ground','plaster'],'mineral'),(['alloy','aluminum','aluminium','machined','steel','hardware'],'metal'),(['wood','plywood','birch'],'wood'),(['brick'],'brick'),(['asphalt'],'asphalt'),(['rubber','sole','leather','seat'],'rubber'),(['paint','structure','tooling','case','accents','metal'],'paint')]:
        if any(t in n for t in tokens):return k
    return 'plastic'

def srgb(v):return 12.92*v if v<=.0031308 else 1.055*v**(1/2.4)-.055
def image(path,noncolor=False):
    im=bpy.data.images.load(str(path),check_existing=True)
    if noncolor:im.colorspace_settings.name='Non-Color'
    im.pack();return im

def texture_material(mat):
    if not mat.use_nodes:return
    p=mat.node_tree.nodes.get('Principled BSDF')
    if not p:return
    # Preserve physically smooth optics and luminous practicals.
    if any(t in mat.name.lower() for t in ['glass','glazing','eye','iris','recess','blueprint','emissive']):return
    k=kind(mat.name);rgb=p.inputs['Base Color'].default_value[:3]
    hexcolor=''.join(f'{round(max(0,min(1,srgb(v)))*255):02x}' for v in rgb)
    path=HERE/'textures'/(hexcolor+'-'+k+'-base.png')
    if not path.exists():return
    nodes=mat.node_tree.nodes;links=mat.node_tree.links
    tex=nodes.new('ShaderNodeTexImage');tex.name='Authored surface colour';tex.image=image(path);links.new(tex.outputs['Color'],p.inputs['Base Color'])
    rough=nodes.new('ShaderNodeTexImage');rough.image=image(HERE/'textures'/(k+'-roughness.png'),True);links.new(rough.outputs['Color'],p.inputs['Roughness'])
    normal=nodes.new('ShaderNodeTexImage');normal.image=image(HERE/'textures'/(k+'-normal.png'),True)
    bump=nodes.new('ShaderNodeNormalMap');bump.inputs['Strength'].default_value=.24 if k=='skin' else .40;links.new(normal.outputs['Color'],bump.inputs['Color']);links.new(bump.outputs['Normal'],p.inputs['Normal'])
    mat['surface_kind']=k
    if k in ['fabric','skin','rubber','wood','mineral']:p.inputs['Metallic'].default_value=0
    if k=='skin':p.inputs['IOR'].default_value=1.4

def uv_object(obj):
    if obj.type!='MESH':return
    if obj.data.users>1:obj.data=obj.data.copy()
    mesh=obj.data;uv=mesh.uv_layers.active or mesh.uv_layers.new(name='SurfaceUV')
    # Metre-based box mapping keeps aggregate / grain physically scaled.
    k=kind(mesh.materials[0].name) if mesh.materials else 'plastic'
    scale={'fabric':6,'skin':4,'metal':2,'wood':1,'terrazzo':.7,'mineral':.8,'brick':.6}.get(k,1.5)
    for face in mesh.polygons:
        axis=max(range(3),key=lambda i:abs(face.normal[i]));axes=[i for i in range(3) if i!=axis]
        for li in face.loop_indices:
            co=mesh.vertices[mesh.loops[li].vertex_index].co
            uv.data[li].uv=(co[axes[0]]*scale,co[axes[1]]*scale)

def apply_surfaces(root):
    mats=set()
    for o in root.children_recursive:
        if o.type=='MESH':
            fallback=bpy.data.materials.get('Machined steel') or next(iter(bpy.data.materials))
            if not o.data.materials:o.data.materials.append(fallback)
            for i,m in enumerate(o.data.materials):
                if m is None:o.data.materials[i]=fallback
            uv_object(o);mats.update(o.data.materials)
    for m in mats:texture_material(m)

def batch(root):
    buckets={};bpy.context.view_layer.update()
    for o in list(root.children_recursive):
        if o.type!='MESH':continue
        owner=o.parent
        while owner and not owner.get('moving_assembly'):owner=owner.parent
        owner=owner or root
        buckets.setdefault((owner,o.data.materials[0]),[]).append(o)
    for (owner,mat),objects in buckets.items():
        if len(objects)<2:continue
        verts=[];faces=[];uvs=[];smooth=[];inv=owner.matrix_world.inverted()
        for o in objects:
            offset=len(verts);matrix=inv@o.matrix_world;verts.extend(matrix@v.co for v in o.data.vertices)
            for p in o.data.polygons:
                faces.append(tuple(offset+i for i in p.vertices));smooth.append(p.use_smooth)
                uvs.extend(tuple(o.data.uv_layers.active.data[i].uv) for i in p.loop_indices)
        data=bpy.data.meshes.new(owner.name+'_web');data.from_pydata(verts,[],faces);data.update();data.materials.append(mat)
        uv=data.uv_layers.new(name='SurfaceUV')
        for loop,coord in zip(uv.data,uvs):loop.uv=coord
        for p,sm in zip(data.polygons,smooth):p.use_smooth=sm
        obj=bpy.data.objects.new(owner.name+'__'+mat.name,data);objects[0].users_collection[0].objects.link(obj);obj.parent=owner
        for o in objects:bpy.data.objects.remove(o,do_unlink=True)
    for o in list(root.children_recursive):
        if o.type=='EMPTY' and not o.children and not o.get('moving_assembly'):bpy.data.objects.remove(o,do_unlink=True)

def export(root,name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in [root,*root.children_recursive]:o.select_set(True)
    bpy.context.view_layer.objects.active=root
    bpy.ops.export_scene.gltf(filepath=str(HERE/(name+'.glb')),export_format='GLB',use_selection=True,export_apply=True,export_yup=True,export_extras=True,export_animations=False,export_cameras=False,export_lights=False,export_draco_mesh_compression_enable=True,export_draco_mesh_compression_level=6,export_draco_position_quantization=16,export_draco_normal_quantization=10,export_draco_texcoord_quantization=12)
