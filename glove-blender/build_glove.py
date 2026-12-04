"""Original conceptual, rigged research glove. Blender 5.2.4 LTS.
No website or rover files are written. Coordinates: metres, +Y fingertips, +Z dorsal.
Run: blender --background --factory-startup --python-exit-code 1 --python build_glove.py
Optional: -- --skip-render --resolution 1000
"""
from __future__ import annotations
import argparse
import json
import math
import sys
from pathlib import Path
import bpy
import bmesh
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

parser=argparse.ArgumentParser()
parser.add_argument('--skip-render',action='store_true')
parser.add_argument('--resolution',type=int,default=1100)
OPT=parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
OUT=Path(__file__).resolve().parent
COL={};M={};FINGERS={};ACTIONS={}
for folder in ['previews','textures']:(OUT/folder).mkdir(parents=True,exist_ok=True)

def material(name,color,metal=0,rough=.6):
    mat=bpy.data.materials.new(name)
    if mat.node_tree is None:mat.use_nodes=True
    rgb=[]
    for i in (0,2,4):
        c=int(color[i:i+2],16)/255;rgb.append(c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4)
    mat.diffuse_color=(*rgb,1);s=mat.node_tree.nodes.get('Principled BSDF')
    s.inputs['Base Color'].default_value=(*rgb,1);s.inputs['Metallic'].default_value=metal;s.inputs['Roughness'].default_value=rough
    return mat

def move_collection(obj,col):
    for c in list(obj.users_collection):c.objects.unlink(obj)
    COL[col].objects.link(obj)

def mesh(name,verts,faces,col,mat=None):
    data=bpy.data.meshes.new(name);data.from_pydata(verts,[],faces);data.update()
    obj=bpy.data.objects.new(name,data);COL[col].objects.link(obj)
    if mat:data.materials.append(mat)
    for p in data.polygons:p.use_smooth=True
    obj.parent=ROOT
    return obj

def active(obj):
    bpy.ops.object.select_all(action='DESELECT');obj.select_set(True);bpy.context.view_layer.objects.active=obj

def apply(obj,modifier):active(obj);bpy.ops.object.modifier_apply(modifier=modifier.name)

def box(name,position,dimensions,mat,col='Electronics',bevel=.0004):
    bpy.ops.mesh.primitive_cube_add(size=1,location=position);obj=bpy.context.object;obj.name=name;move_collection(obj,col)
    obj.dimensions=dimensions;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if bevel:
        mod=obj.modifiers.new('Rounded manufactured edges','BEVEL');mod.width=bevel;mod.segments=3;apply(obj,mod)
        mod=obj.modifiers.new('Weighted face normals','WEIGHTED_NORMAL');mod.keep_sharp=True;apply(obj,mod)
    obj.data.materials.append(mat);obj.parent=ROOT
    return obj

def cylinder(name,position,radius,depth,mat,col='Fasteners',vertices=16):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices,radius=radius,depth=depth,location=position)
    obj=bpy.context.object;obj.name=name;move_collection(obj,col);obj.data.materials.append(mat);obj.parent=ROOT
    mod=obj.modifiers.new('Small edge chamfers','BEVEL');mod.width=min(.00015,depth*.2);mod.segments=2;apply(obj,mod)
    for p in obj.data.polygons:p.use_smooth=True
    return obj

def curve_mesh(name,points,radius,mat,col='Wiring'):
    data=bpy.data.curves.new(name,'CURVE');data.dimensions='3D';data.resolution_u=4;data.bevel_depth=radius;data.bevel_resolution=1
    spline=data.splines.new('BEZIER');spline.bezier_points.add(len(points)-1)
    for p,co in zip(spline.bezier_points,points):p.co=co;p.handle_left_type='AUTO';p.handle_right_type='AUTO'
    obj=bpy.data.objects.new(name,data);COL[col].objects.link(obj);obj.data.materials.append(mat);obj.parent=ROOT
    active(obj);bpy.ops.object.convert(target='MESH');return bpy.context.object

def ellipsoid(name,center,scale):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=28,ring_count=18,location=center)
    obj=bpy.context.object;obj.name=name;obj.scale=scale;move_collection(obj,'Glove_Base')
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);return obj

def finger(name,points,width):
    points=[Vector(p) for p in points];lengths=[(points[i+1]-points[i]).length for i in range(3)]
    cumulative=[0,lengths[0],lengths[0]+lengths[1],sum(lengths)]
    FINGERS[name]={'points':points,'lengths':lengths,'s':cumulative,'width':width}
    verts=[];faces=[]
    for j in range(30):
        s=-.013+(cumulative[-1]+.013)*j/29
        center,axis=along(name,s)
        side=axis.cross(Vector((0,0,1))).normalized();up=side.cross(axis).normalized()
        t=max(0,s/cumulative[-1]);taper=1-.27*t
        bulge=1+.055*sum(math.exp(-((s-k)/.0035)**2) for k in cumulative[1:3])
        end=math.sqrt(max(.001,1-((max(0,t-.88))/.125)**2)) if t>.88 else 1
        r=width*taper*bulge*end
        for k in range(20):
            a=math.tau*k/20;verts.append(center+side*(math.cos(a)*r)+up*(math.sin(a)*r*.88))
        if j:
            for k in range(20):a=(j-1)*20+k;b=(j-1)*20+(k+1)%20;faces.append((a,b,b+20,a+20))
    faces.extend([tuple(reversed(range(20))),tuple(range(29*20,30*20))])
    return mesh('Anatomy_'+name,verts,faces,'Glove_Base')

def along(name,s):
    f=FINGERS[name];i=next((i for i in range(3) if s<=f['s'][i+1]),2)
    axis=(f['points'][i+1]-f['points'][i]).normalized()
    return f['points'][i]+axis*(s-f['s'][i]),axis

def surface(x,y,side=1,offset=0):
    origin=Vector((x,y,.16*side));direction=Vector((0,0,-side))
    hit,normal,_,_=SURFACE.ray_cast(origin,direction,.4)
    if hit is None:raise RuntimeError(f'No glove surface at {x:.4f},{y:.4f}')
    return Vector((x,y,hit.z+side*offset))

def smoothstep(t):t=max(0,min(1,t));return t*t*(3-2*t)

def weights_for(point,forced=None):
    wrist=1-smoothstep((point.y+.044)/.022)
    base={'Wrist':wrist,'Hand':1-wrist}
    candidates=[]
    for name,f in FINGERS.items():
        if forced and name!=forced:continue
        best=(1e6,0)
        for i in range(3):
            a=f['points'][i];axis=(f['points'][i+1]-a).normalized();raw=(point-a).dot(axis)
            t=max(0,min(f['lengths'][i],raw));near=a+axis*t;distance=(point-near).length
            if distance<best[0]:best=(distance,f['s'][i]+raw)
        distance,s=best
        if name=='Thumb' and not forced and point.x>-.026:continue
        if s<-.009 or distance>f['width']*1.65:continue
        candidates.append((distance/f['width'],name,s))
    if not candidates:return {n:w for n,w in base.items() if w>1e-6}
    _,name,s=min(candidates);f=FINGERS[name]
    blend=smoothstep((s+.008)/.016)
    if forced:blend=smoothstep((s+.008)/.012)
    group={f'{name}_01':1.}
    for i,boundary in enumerate(f['s'][1:3]):
        t=smoothstep((s-boundary+.006)/.012)
        if s>=boundary-.006:group={f'{name}_{i+1:02}':1-t,f'{name}_{i+2:02}':t}
    result={n:w*(1-blend) for n,w in base.items()}
    for n,w in group.items():result[n]=result.get(n,0)+w*blend
    return {n:w for n,w in result.items() if w>1e-6}

def skin(obj,forced=None,rigid=None):
    if obj.type!='MESH':return obj
    # Bake object-space coordinates before attaching the common armature.
    matrix=obj.matrix_world.copy();obj.data.transform(matrix);obj.matrix_world.identity()
    groups={bone.name:obj.vertex_groups.new(name=bone.name) for bone in RIG.data.bones}
    for v in obj.data.vertices:
        weights={rigid:1.} if rigid else weights_for(v.co,forced)
        for name,w in weights.items():groups[name].add([v.index],w,'REPLACE')
    if obj.name=='Glove_Continuous_Anatomical_Surface':
        # Smooth metacarpal/web weight transitions in the actual exported skin.
        # This is not a Blender-only corrective modifier.
        values=np.zeros((len(obj.data.vertices),len(groups)),dtype=np.float64)
        for v in obj.data.vertices:
            for g in v.groups:values[v.index,g.group]=g.weight
        edges=np.array([e.vertices[:] for e in obj.data.edges],dtype=np.int32)
        count=np.bincount(edges.ravel(),minlength=len(values)).clip(1)
        region=np.array([-.015<v.co.y<.073 for v in obj.data.vertices])
        for _ in range(4):
            total=np.zeros_like(values)
            np.add.at(total,edges[:,0],values[edges[:,1]]);np.add.at(total,edges[:,1],values[edges[:,0]])
            values[region]=values[region]*.5+(total/count[:,None])[region]*.5
        names=list(groups)
        for v in obj.data.vertices:
            keep=np.argsort(values[v.index])[-4:];row=values[v.index];row[np.setdiff1d(np.arange(len(names)),keep)]=0;row/=max(1e-12,row.sum())
            for group in groups.values():group.remove([v.index])
            for i in keep:
                if row[i]>1e-6:groups[names[i]].add([v.index],float(row[i]),'REPLACE')
    mod=obj.modifiers.new('Anatomical finger skin','ARMATURE');mod.object=RIG;mod.use_deform_preserve_volume=False
    obj['binding']='Shared 17-bone skin; no rigid finger cylinders'
    return obj

def fabric_uv(obj):
    active(obj)
    if not obj.data.uv_layers:obj.data.uv_layers.new(name='FabricUV')
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=.012);bpy.ops.object.mode_set(mode='OBJECT')
    for loop in obj.data.uv_layers.active.data:loop.uv*=16

def fabric_texture():
    n=512;y,x=np.mgrid[0:n,0:n];u=x/n*math.tau*48;v=y/n*math.tau*48
    height=.55*np.sin(u)+.55*np.sin(v)+.22*np.sin(u/2)*np.sin(v/2)
    gy,gx=np.gradient(height);normal=np.stack([-gx*.26,-gy*.26,np.ones_like(gx)],axis=-1);normal/=np.linalg.norm(normal,axis=-1)[...,None]
    pixels=np.concatenate([normal*.5+.5,np.ones((n,n,1))],axis=-1).astype(np.float32)
    image=bpy.data.images.new('Original technical textile weave',width=n,height=n,alpha=False)
    image.colorspace_settings.name='Non-Color';image.pixels.foreach_set(pixels.ravel());image.filepath_raw=str(OUT/'textures'/'fabric_weave_normal.png');image.file_format='PNG';image.save();image.pack()
    for key in ['fabric','palm','cuff']:
        mat=M[key];nodes=mat.node_tree.nodes;tex=nodes.new('ShaderNodeTexImage');tex.image=image;tex.extension='REPEAT'
        normalmap=nodes.new('ShaderNodeNormalMap');normalmap.inputs['Strength'].default_value=.24
        mat.node_tree.links.new(tex.outputs['Color'],normalmap.inputs['Color']);mat.node_tree.links.new(normalmap.outputs['Normal'],nodes.get('Principled BSDF').inputs['Normal'])
        shader=nodes.get('Principled BSDF');shader.inputs['Specular IOR Level'].default_value=.22

def anatomy():
    verts=[];faces=[]
    sections=[(-.083,.021,.010),(-.062,.024,.011),(-.035,.031,.0125),(-.010,.037,.014),(.015,.040,.013),(.036,.040,.0125),(.052,.032,.010),(.060,.014,.004)]
    for j,(y,width,depth) in enumerate(sections):
        for k in range(40):
            a=math.tau*k/40;x=math.cos(a)*width
            # The ulnar knuckles sit lower than the index/middle knuckles.
            yy=y-(x/width)*.006*smoothstep((y-.005)/.04)
            z=math.sin(a)*depth+.001*math.cos(a)
            verts.append((x,yy,z))
        if j:
            for k in range(40):a=(j-1)*40+k;b=(j-1)*40+(k+1)%40;faces.append((a,b,b+40,a+40))
    faces.extend([tuple(reversed(range(40))),tuple(range(7*40,8*40))])
    pieces=[mesh('Palm anatomical loft',verts,faces,'Glove_Base')]
    specs=[
      ('Index',[(-.028,.044,.001),(-.030,.077,.000),(-.031,.101,-.002),(-.031,.120,-.004)],.0092),
      ('Middle',[(-.007,.050,.002),(-.006,.087,.001),(-.005,.114,-.001),(-.004,.136,-.004)],.0096),
      ('Ring',[(.015,.046,.001),(.018,.080,.000),(.020,.104,-.002),(.021,.125,-.005)],.0088),
      ('Little',[(.034,.033,-.001),(.040,.059,-.001),(.043,.079,-.003),(.045,.096,-.005)],.0072),
      ('Thumb',[(-.025,-.026,-.001),(-.053,.012,.001),(-.066,.037,.000),(-.071,.059,-.003)],.0117)
    ]
    pieces.extend(finger(*spec) for spec in specs)
    pieces.extend([ellipsoid('Thenar contour',(-.026,-.018,-.002),(.022,.037,.014)),ellipsoid('Ulnar palm contour',(.027,-.012,-.002),(.016,.036,.012))])
    bpy.ops.object.select_all(action='DESELECT')
    for obj in pieces:obj.select_set(True)
    bpy.context.view_layer.objects.active=pieces[0];bpy.ops.object.join();obj=bpy.context.object;obj.name='Glove_Continuous_Anatomical_Surface'
    active(obj);bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    mod=obj.modifiers.new('Continuous fused anatomical volume','REMESH');mod.mode='VOXEL';mod.voxel_size=.0011;mod.use_smooth_shade=True;apply(obj,mod)
    mod=obj.modifiers.new('Relax organic contour','SMOOTH');mod.factor=.62;mod.iterations=6;apply(obj,mod)
    mod=obj.modifiers.new('Realtime surface density','DECIMATE');mod.ratio=.62;apply(obj,mod)
    # A genuine wrist opening: remove the small interior cuff volume.
    cutter=ellipsoid('Temporary wrist cavity',(0,-.084,0),(.018,.032,.0075))
    mod=obj.modifiers.new('Open wearable wrist','BOOLEAN');mod.operation='DIFFERENCE';mod.object=cutter;mod.solver='EXACT';apply(obj,mod);bpy.data.objects.remove(cutter,do_unlink=True)
    bm=bmesh.new();bm.from_mesh(obj.data);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(obj.data);bm.free()
    obj.data.materials.clear();obj.data.materials.append(M['fabric'])
    for p in obj.data.polygons:p.use_smooth=True
    fabric_uv(obj);obj['construction']='Original lofted anatomy, fused voxel surface, smooth/decimated; continuous mesh, no external asset.'
    return obj

def make_rig():
    data=bpy.data.armatures.new('Chronos anatomical articulation');rig=bpy.data.objects.new('Glove_Hand_Rig',data);COL['Hand_Rig'].objects.link(rig);rig.parent=ROOT;rig.show_in_front=True
    active(rig);bpy.ops.object.mode_set(mode='EDIT')
    wrist=data.edit_bones.new('Wrist');wrist.head=(0,-.082,0);wrist.tail=(0,-.033,0)
    hand=data.edit_bones.new('Hand');hand.head=wrist.tail;hand.tail=(0,.038,0);hand.parent=wrist;hand.use_connect=True
    for name,f in FINGERS.items():
        previous=hand
        for i in range(3):
            bone=data.edit_bones.new(f'{name}_{i+1:02}');bone.head=f['points'][i];bone.tail=f['points'][i+1];bone.parent=previous;bone.use_connect=i>0;bone.align_roll(Vector((0,0,1)));previous=bone
    bpy.ops.object.mode_set(mode='OBJECT')
    for bone in rig.pose.bones:bone.rotation_mode='XYZ'
    rig['pose_note']='Generic articulation demonstrations, NOT named sign-language gestures.'
    return rig

def ribbon(name,centers,width,thickness,mat,col='Finger_Sensors',forced=None):
    verts=[];faces=[]
    for i,center in enumerate(centers):
        direction=(centers[min(i+1,len(centers)-1)]-centers[max(0,i-1)]).normalized();side=direction.cross(Vector((0,0,1))).normalized()
        for x,z in [(-1,0),(1,0),(-1,thickness),(1,thickness)]:verts.append(center+side*(x*width/2)+Vector((0,0,z)))
        if i:
            j=(i-1)*4;k=i*4
            faces.extend([(j,k,k+1,j+1),(j+2,j+3,k+3,k+2),(j,j+2,k+2,k),(j+1,k+1,k+3,j+3)])
    faces.extend([(0,1,3,2),(len(verts)-4,len(verts)-2,len(verts)-1,len(verts)-3)])
    return skin(mesh(name,verts,faces,col,mat),forced)

def tailoring():
    # Wrist cuff is hollow, not an armored plate.
    verts=[];faces=[]
    for y,rx,rz in [(-.080,.025,.0125),(-.077,.026,.013),(-.050,.028,.0135),(-.047,.028,.013),(-.047,.0265,.0118),(-.080,.0235,.0113)]:
        for k in range(64):a=k*math.tau/64;verts.append((math.cos(a)*rx,y,math.sin(a)*rz))
    for j in range(6):
        for k in range(64):a=j*64+k;b=j*64+(k+1)%64;c=((j+1)%6)*64+(k+1)%64;d=((j+1)%6)*64+k;faces.append((a,b,c,d))
    cuff=mesh('Breathable wrist cuff - open lining',verts,faces,'Glove_Base',M['cuff']);fabric_uv(cuff);skin(cuff,rigid='Wrist')
    for y in [-.077,-.050]:
        points=[Vector((math.cos(a)*.027,y,math.sin(a)*.0135)) for a in np.linspace(0,math.tau,65)]
        skin(curve_mesh('Cuff sewn binding',points,.00035,M['thread'],'Glove_Base'),rigid='Wrist')
    tab=box('Hook and loop adjustment tab',(.026,-.061,.006),(.016,.021,.002),M['cuff'],'Glove_Base');skin(tab,rigid='Wrist')
    for name,f in FINGERS.items():
        # Side tailoring seams follow the anatomy instead of encircling rigid tubes.
        for sign in [-1,1]:
            points=[]
            for s in np.linspace(.007,f['s'][-1]*.93,20):
                center,axis=along(name,float(s));side=axis.cross(Vector((0,0,1))).normalized();t=s/f['s'][-1]
                p=center+side*(sign*f['width']*(1-.27*t)*.77)
                points.append(surface(p.x,p.y,1,.0002))
            skin(curve_mesh(f'{name}_dorsal tailoring seam_{sign}',points,.00013,M['thread'],'Glove_Base'),name)
    # Anatomically shaped palm reinforcement, conforming to the actual mesh.
    for label,x,y,rx,ry in [('Thenar',-.020,-.018,.018,.025),('Ulnar',.024,-.011,.012,.026)]:
        verts=[surface(x,y,-1,.00055)];faces=[]
        for j in range(1,7):
            for k in range(36):
                a=k*math.tau/36;verts.append(surface(x+math.cos(a)*rx*j/6,y+math.sin(a)*ry*j/6,-1,.00055))
        for k in range(36):faces.append((0,1+k,1+(k+1)%36))
        for j in range(5):
            for k in range(36):a=1+j*36+k;b=1+j*36+(k+1)%36;faces.append((a,b,b+36,a+36))
        pad=mesh(label+'_palm textile reinforcement',verts,[tuple(reversed(f)) if len(f)==3 else f for f in faces],'Glove_Base',M['palm']);pad.data.uv_layers.new(name='Palm planar weave');
        for i,loop in enumerate(pad.data.uv_layers.active.data):
            co=pad.data.vertices[pad.data.loops[i].vertex_index].co;loop.uv=(co.x*50,co.y*50)
        skin(pad)

def sensors_and_wires():
    for i,(name,f) in enumerate(FINGERS.items()):
        start=.009 if name!='Thumb' else .035;end=f['s'][-1]*.90
        centers=[]
        for s in np.linspace(start,end,30):
            center,_=along(name,float(s));centers.append(surface(center.x,center.y,1,.00065))
        strip=ribbon(f'FlexSensor_{name}_laminated_strip',centers,.0035,.00035,M['sensor'],forced=name);strip['sensor']='Conceptual resistive flex element; not a validated part specification'
        ribbon(f'FlexSensor_{name}_active_trace',[p+Vector((0,0,.00037)) for p in centers],.00075,.00006,M['trace'],forced=name)
        for fraction in [.18,.52,.78]:
            s=start+(end-start)*fraction;center,axis=along(name,s);side=axis.cross(Vector((0,0,1))).normalized()
            # Small stitched textile retainers, with a segmented skin across joints.
            points=[surface(*(center+side*t)[:2],1,.00118) for t in np.linspace(-.0035,.0035,10)]
            band=ribbon(f'{name}_sensor_retainer_{fraction}',points,.0015,.00032,M['cuff'],forced=name);fabric_uv(band)
        base=centers[0];_,axis=along(name,start);across=axis.cross(Vector((0,0,1))).normalized()
        for sign in [-1,1]:
            contact=base+across*(sign*.0009)+Vector((0,0,.00046))
            pad=box(f'{name}_sensor_contact_{sign}',contact,(.0011,.0024,.00012),M['gold'],'Finger_Sensors',.00008);skin(pad,name)
            endpoint=Vector((-.011+i*.0055+sign*.0005,-.041,.0262))
            # Each pair has a short compliant run and joins an organized wrist fanout.
            path=[contact+Vector((0,0,.00015))]
            a=Vector((base.x+sign*.00065,base.y-.006,0))
            if name=='Thumb':a=Vector((-.050,.003,0))
            for x,y in [(a.x,a.y),(a.x*.70,.017 if name!='Thumb' else -.008),(endpoint.x*1.2,-.014),(endpoint.x,-.030)]:path.append(surface(x,y,1,.00085))
            path.extend([Vector((endpoint.x,-.036,.018)),endpoint])
            wire=curve_mesh(f'{name}_flex_lead_{"signal" if sign>0 else "return"}',path,.00025,M['signal'] if sign>0 else M['wire'])
            # Keep the underside of each routed cable outside the cloth between guides.
            # Intermediate Bezier spans can otherwise cut through a convex knuckle.
            for vertex in wire.data.vertices:
                if vertex.co.y>-.034:
                    try:cloth=surface(vertex.co.x,vertex.co.y,1,.00014)
                    except RuntimeError:continue
                    vertex.co.z=max(vertex.co.z,cloth.z)
            skin(wire);wire['routing']='Paired insulated leads, skinned through MCP strain-relief region; wrist plug is fixed'
    for y in [.006,-.018,-.030]:
        for x in [-.014,.012]:
            center=surface(x,y,1,.00155)
            keeper=box('Soft cable keeper',center,(.011,.0025,.0012),M['cuff'],'Wiring',.00045);fabric_uv(keeper);skin(keeper)

def screw(name,x,y,z,col='Fasteners'):
    base=cylinder(name,(x,y,z),.0011,.0008,M['metal'],col,12)
    slot=box(name+'_slot',(x,y,z+.00043),(.0013,.00022,.00004),M['black'],col,.00002)
    skin(base,rigid='Wrist' if y<-.035 else 'Hand');skin(slot,rigid='Wrist' if y<-.035 else 'Hand')

def electronics():
    # Wrist module: 34 x 29 x 13 mm. Battery below PCB, not on the fingers.
    def fixed(obj,bone='Wrist'):return skin(obj,rigid=bone)
    fixed(box('Controller enclosure lower tray',(0,-.058,.017),(.034,.029,.0015),M['housing'],'Controller_Module',.001))
    for x in [-.0164,.0164]:fixed(box('Controller enclosure side rail',(x,-.058,.022),(.0015,.029,.009),M['housing'],'Controller_Module',.00055))
    for y in [-.072,-.044]:fixed(box('Controller enclosure end wall',(0,y,.0215),(.032,.0015,.008),M['housing'],'Controller_Module',.00055))
    fixed(box('Protected foil cell conceptual 1S pouch',(0,-.060,.020),(.023,.018,.0042),M['foil'],'Battery',.001))
    fixed(box('Battery insulating cradle',(0,-.060,.0178),(.025,.020,.0012),M['black'],'Battery'))
    for x in [-.013,.013]:
        for y in [-.068,-.048]:fixed(cylinder('PCB mounting spacer',(x,y,.0225),.0013,.004,M['metal'],'Fasteners'))
    board=fixed(box('Generic wearable controller PCB',(0,-.058,.024),(.030,.025,.001),M['pcb'],'Electronics',.0005));board['concept']='Generic layout, no manufacturer identity or electrically validated circuit'
    fixed(box('Microcontroller package',(0,-.062,.0255),(.007,.008,.0018),M['black']))
    fixed(box('RF shield can',(-.006,-.064,.027),(.008,.010,.0016),M['metal']))
    for j in range(8):fixed(box('Controller SMD component',(-.009+(j%4)*.0055,-.053+(j//4)*.003,.025),(.0018,.0009,.00065),M['black'] if j%2 else M['ceramic'],bevel=.00013))
    for i in range(5):
        x=-.011+i*.0055
        fixed(box(f'Finger input connector {i+1}',(x,-.045,.026),(.0041,.0037,.0026),M['connector'],bevel=.00035))
        for sign in [-1,1]:fixed(box('Crimp contact',(x+sign*.0006,-.0429,.0262),(.00055,.0015,.00055),M['metal'],bevel=.00008))
    lid=fixed(box('Chronos red rear service lid',(0,-.067,.029),(.034,.013,.0018),M['red'],'Controller_Module',.001))
    lid['service_note']='Rear half-lid; front sensor header bank remains accessible'
    for x in [-.013,.013]:screw('Wrist module M1 fastener',x,-.069,.0303)
    fixed(box('Charge connector metal shell',(.017,-.063,.0215),(.003,.008,.0035),M['metal'],'Electronics',.0006))
    fixed(box('Charge connector dark opening',(.0186,-.063,.0215),(.0002,.0058,.0016),M['black'],'Electronics',.0003))
    fixed(cylinder('Muted status indicator',(.010,-.055,.0254),.00065,.0004,M['led'],'Electronics',16))
    for sign in [-1,1]:
        points=[Vector((sign*.009,-.064,.020)),Vector((sign*.012,-.060,.021)),Vector((sign*.010,-.056,.0236))]
        fixed(curve_mesh('Insulated battery lead',points,.00035,M['red'] if sign>0 else M['wire'],'Battery'))
    # A small IMU capsule on the dorsal hand, carried by the hand bone.
    imu=surface(.005,.012,1,.002)
    fixed(box('IMU textile mounting island',imu,(.012,.012,.0013),M['cuff'],'Electronics',.002),'Hand')
    fixed(box('Compact IMU PCB',imu+Vector((0,0,.0011)),(.009,.009,.0007),M['pcb'],'Electronics',.0007),'Hand')
    fixed(box('IMU sensor package',imu+Vector((0,0,.002)),(.0032,.0032,.001),M['black']),'Hand')
    for dx in [-.004,.004]:
        for dy in [-.004,.004]:screw('IMU M1 fixing',imu.x+dx,imu.y+dy,imu.z+.0015)
    path=[imu+Vector((.003,-.004,.001)),surface(.008,-.004,1,.001),surface(.010,-.023,1,.001),Vector((.009,-.041,.025))]
    skin(curve_mesh('IMU four-core flexible cable',path,.0006,M['wire']))
    data=bpy.data.curves.new('Chronos service-lid inscription','FONT');data.body='CHRONOS / 03';data.size=.0027;data.align_x='CENTER';data.extrude=.000015
    obj=bpy.data.objects.new('Chronos service-lid inscription',data);COL['Controller_Module'].objects.link(obj);obj.location=(0,-.068,.03002);data.materials.append(M['white']);obj.parent=ROOT
    active(obj);bpy.ops.object.convert(target='MESH');fixed(bpy.context.object)

def pose(kind):
    for bone in RIG.pose.bones:bone.rotation_euler=(0,0,0)
    if kind=='OpenHand':return
    angles={'Relaxed':(10,14,8),'PartialClosure':(24,35,20),'Individual':(19,30,17)}[kind]
    for name in FINGERS:
        multiplier=.55 if name=='Thumb' else 1
        for i,angle in enumerate(angles):RIG.pose.bones[f'{name}_{i+1:02}'].rotation_euler.x=-math.radians(angle)*multiplier
        if name=='Thumb':RIG.pose.bones['Thumb_01'].rotation_euler.z=-math.radians(5 if kind=='PartialClosure' else 2)

def animations():
    RIG.animation_data_create()
    def key(frame):
        for bone in RIG.pose.bones:bone.keyframe_insert('rotation_euler',frame=frame,group=bone.name)
    for name in ['OpenHand','PartialClosure','Relaxed','IndividualFlex']:
        action=bpy.data.actions.new(name);action.use_fake_user=True;RIG.animation_data.action=action
        if name=='IndividualFlex':
            pose('OpenHand');key(1)
            for i,finger_name in enumerate(FINGERS):
                pose('OpenHand')
                for j,angle in enumerate([19,30,17]):RIG.pose.bones[f'{finger_name}_{j+1:02}'].rotation_euler.x=-math.radians(angle)*(.55 if finger_name=='Thumb' else 1)
                key(16+i*30);pose('OpenHand');key(31+i*30)
        else:
            pose('OpenHand');key(1);pose(name);key(30);pose('OpenHand');key(60)
        ACTIONS[name]=action
    RIG.animation_data.action=ACTIONS['OpenHand'];bpy.context.scene.frame_set(1);pose('OpenHand')

def presentation():
    scene=bpy.context.scene;scene.unit_settings.system='METRIC';scene.unit_settings.length_unit='MILLIMETERS'
    scene.world=bpy.data.worlds.new('Neutral midnight studio');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.10,.14,.19,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.35
    floor=box('Presentation ground',(0,.025,-.026),(2,2,.004),M['floor'],'Presentation',.001);floor.parent=None
    for name,location,power,size,color in [('Key',(-.24,-.06,.33),5,.24,(1,.94,.86)),('Fill',(.23,.08,.19),3,.25,(.72,.85,1)),('Rim',(-.08,.28,.22),6,.18,(.82,.91,1))]:
        data=bpy.data.lights.new('Studio_'+name,'AREA');data.energy=power;data.shape='DISK';data.size=size;data.color=color
        obj=bpy.data.objects.new('Studio_'+name,data);COL['Presentation'].objects.link(obj);obj.location=location;obj.rotation_euler=(Vector((0,.025,0))-obj.location).to_track_quat('-Z','Y').to_euler()
    cameras={
      'hero':((.18,-.19,.37),(-.008,.027,.004),'PERSP',70),
      'back':((-.008,.027,.48),(-.008,.027,0),'ORTHO',.258),
      'palm':((-.008,.027,-.48),(-.008,.027,0),'ORTHO',.258),
      'side':((.36,-.04,.10),(-.012,.027,.003),'ORTHO',.258),
      'electronics':((.10,-.17,.19),(0,-.035,.018),'PERSP',70)
    }
    for name,(location,target,kind,value) in cameras.items():
        data=bpy.data.cameras.new('Review_'+name);data.type=kind;data.clip_start=.001;data.clip_end=10
        if kind=='ORTHO':data.ortho_scale=value
        else:data.lens=value
        obj=bpy.data.objects.new('Review_'+name,data);COL['Presentation'].objects.link(obj);obj.location=location;obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
    data=bpy.data.lights.new('Studio_Palm_review_fill','AREA');data.energy=5;data.shape='DISK';data.size=.24
    under=bpy.data.objects.new('Studio_Palm_review_fill',data);COL['Presentation'].objects.link(under);under.location=(0,.03,-.22);under.rotation_euler=(Vector((0,.03,0))-under.location).to_track_quat('-Z','Y').to_euler();under.hide_render=True
    bpy.data.objects['Review_back'].rotation_euler=(0,0,0);bpy.data.objects['Review_palm'].rotation_euler=(math.pi,0,math.pi)
    available={item.identifier for item in scene.render.bl_rna.properties['engine'].enum_items};scene.render.engine='BLENDER_EEVEE' if 'BLENDER_EEVEE' in available else 'BLENDER_EEVEE_NEXT'
    if hasattr(scene,'eevee') and hasattr(scene.eevee,'taa_render_samples'):scene.eevee.taa_render_samples=48
    scene.render.resolution_x=OPT.resolution;scene.render.resolution_y=round(OPT.resolution*1.12);scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    scene.view_settings.view_transform='AgX';scene.view_settings.exposure=-.6
    scene.camera=bpy.data.objects['Review_hero'];return floor

def summary():
    graph=bpy.context.evaluated_depsgraph_get();count=0;triangles=0
    for obj in [ROOT,*ROOT.children_recursive]:
        if obj.type!='MESH':continue
        evaluated=obj.evaluated_get(graph);data=evaluated.to_mesh();data.calc_loop_triangles();triangles+=len(data.loop_triangles);count+=1;evaluated.to_mesh_clear()
    return {'blender_version':bpy.app.version_string,'concept_only':True,'external_assets':False,'mesh_objects':count,'triangles':triangles,'bones':len(RIG.data.bones),'finger_chains':{name:[f'{name}_{i:02}' for i in range(1,4)] for name in FINGERS},'animations':list(ACTIONS),'glove_vertices':len(GLOVE.data.vertices),'glove_faces':len(GLOVE.data.polygons),'normal_texture':'512 x 512 original woven tangent normal; packed and embedded','website_modified':False,'units':'metres; Blender +Y fingertips, +Z dorsal; GLB +Y up'}

def main():
    global ROOT,RIG,GLOVE,SURFACE,M
    bpy.ops.wm.read_factory_settings(use_empty=True);scene=bpy.context.scene
    rootcol=bpy.data.collections.new('CHRONOS SIGN GLOVE - CONCEPT');scene.collection.children.link(rootcol)
    for name in ['Glove_Base','Hand_Rig','Finger_Sensors','Electronics','Controller_Module','Battery','Wiring','Fasteners','Presentation']:
        col=bpy.data.collections.new(name);(scene.collection if name=='Presentation' else rootcol).children.link(col);COL[name]=col
    ROOT=bpy.data.objects.new('CHRONOS_GLOVE_ASSET',None);COL['Hand_Rig'].objects.link(ROOT)
    ROOT['design']='Original conceptual sign-language sensing research glove, not a reproduction of the actual Chronos device.'
    ROOT['scope']='Mechanical/visual concept only; electronics, fit, skin contact, charging and recognition are not validated.'
    colors={'fabric':('Graphite technical knit','20282C',0,.88),'palm':('Palm textile reinforcement','252E33',0,.91),'cuff':('Woven charcoal cuff','30383C',0,.86),'sensor':('Flexible resistive sensor laminate','12191D',.08,.62),'trace':('Sensor conductive layer','71787D',.5,.48),'thread':('Subtle gray stitching','4A5359',0,.9),'housing':('Midnight polymer enclosure','243B49',.07,.49),'red':('Brick red service lid','9C3231',.22,.44),'pcb':('Blue green solder mask','245B60',.12,.48),'metal':('Brushed connector metal','A5AFB6',.8,.33),'gold':('Sensor plated contacts','AC9465',.75,.4),'black':('Component molding','171E23',0,.56),'connector':('Connector housings','71787D',0,.62),'foil':('Protected pouch foil','71787D',.7,.46),'ceramic':('Ceramic passives','847963',.08,.65),'wire':('Black flexible insulation','151D22',0,.72),'signal':('Muted blue signal insulation','3C82A2',0,.68),'white':('Off white ink','E3ECEF',0,.65),'led':('Passive green indicator lens','678F7E',.08,.36),'floor':('Studio midnight matte','111B23',0,.78)}
    M={key:material(*settings) for key,settings in colors.items()};fabric_texture()
    GLOVE=anatomy();RIG=make_rig();skin(GLOVE)
    bpy.context.view_layer.update();SURFACE=BVHTree.FromObject(GLOVE,bpy.context.evaluated_depsgraph_get())
    tailoring();sensors_and_wires();electronics();animations();floor=presentation()
    report=summary();scene.frame_start=1;scene.frame_end=151
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':area.spaces.active.clip_start=.001;area.spaces.active.region_3d.view_distance=.35;area.spaces.active.region_3d.view_location=(0,.027,0);area.spaces.active.shading.type='MATERIAL'
    text=bpy.data.texts.new('START HERE - GLOVE CONCEPT');text.write('Original Chronos sensing glove concept. No external hand asset.\nExpand the named collections in the Outliner. Glove_Hand_Rig has Wrist, Hand and five three-bone chains.\nUse the Action Editor to select OpenHand, PartialClosure, Relaxed or IndividualFlex. Poses are articulation tests, not signs.\nThe main glove is one continuous remeshed surface. Sensor strips and leads share the rig. Controller and battery bind rigidly to Wrist.\nPresentation is excluded from the GLB. See README.md, build_glove.py and verify_glove.py.\n')
    embedded=bpy.data.texts.new('build_glove.py');embedded.write(Path(__file__).read_text(encoding='utf-8'))
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'chronos_sign_glove.blend'))
    bpy.ops.object.select_all(action='DESELECT')
    for obj in [ROOT,*ROOT.children_recursive]:obj.select_set(True)
    bpy.context.view_layer.objects.active=RIG
    settings={'filepath':str(OUT/'chronos_sign_glove.glb'),'export_format':'GLB','use_selection':True,'export_apply':False,'export_yup':True,'export_materials':'EXPORT','export_cameras':False,'export_lights':False,'export_extras':True,'export_animations':True,'export_skins':True,'export_animation_mode':'ACTIONS','export_def_bones':False}
    props=bpy.ops.export_scene.gltf.get_rna_type().properties
    for key,value in [('export_force_sampling',True),('export_frame_step',2),('export_anim_slide_to_zero',True),('export_gpu_instances',False),('export_bake_animation',False)]:
        if key in props:settings[key]=value
    bpy.ops.export_scene.gltf(**settings)
    report['glb_bytes']=(OUT/'chronos_sign_glove.glb').stat().st_size
    (OUT/'build_report.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
    if not OPT.skip_render:
        for name in ['hero','back','palm','side','electronics','partially_flexed']:
            RIG.animation_data.action=ACTIONS['PartialClosure' if name=='partially_flexed' else 'OpenHand'];scene.frame_set(30 if name=='partially_flexed' else 1)
            scene.camera=bpy.data.objects['Review_hero' if name=='partially_flexed' else 'Review_'+name];floor.hide_render=name=='palm';bpy.data.objects['Studio_Palm_review_fill'].hide_render=name!='palm';floor.location.z=-.078 if name=='partially_flexed' else -.026
            scene.render.filepath=str(OUT/'previews'/f'{name}.png');bpy.ops.render.render(write_still=True)
    print('CHRONOS_GLOVE_BUILD_COMPLETE',json.dumps(report))

if __name__=='__main__':main()
