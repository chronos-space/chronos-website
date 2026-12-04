"""Skinned young-adult characters with adapted MakeHuman CC0 facial topology.
Original clothing, body surfaces, hand meshes, props, rigging and animation.
See third-party/ for the facial mesh source and license.
Blender 5.2; forward -Y, Z up. All measurements in metres.
"""
import bpy,math,json,sys,argparse
from pathlib import Path
from mathutils import Vector
P=argparse.ArgumentParser();P.add_argument('--skip-render',action='store_true');P.add_argument('--resolution',type=int,default=1000)
OPT=P.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
OUT=Path(__file__).resolve().parent;(OUT/'previews').mkdir(parents=True,exist_ok=True)
CACHE={};TAU=math.tau

def material(name, color, metal, rough):
    m = bpy.data.materials.new(name)
    if not m.use_nodes: m.use_nodes = True
    def linear(v): return v/12.92 if v <= .04045 else ((v+.055)/1.055)**2.4
    rgba = tuple(linear(int(color[i:i+2], 16)/255) for i in (0,2,4))+(1,)
    m.diffuse_color = rgba
    p = m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value = rgba
    p.inputs['Metallic'].default_value = metal
    p.inputs['Roughness'].default_value = rough
    return m


def empty(name, parent, col, location=(0,0,0)):
    o = bpy.data.objects.new(name, None); col.objects.link(o)
    o.parent = parent; o.location = location; o.empty_display_size = .12
    return o


def add(name, mesh, mat, parent, col, pos=(0,0,0)):
    o = bpy.data.objects.new(name, mesh); col.objects.link(o)
    o.parent = parent; o.location = pos
    if not mesh.materials: mesh.materials.append(mat)
    return o


def bevel(o, amount=.008):
    bpy.context.view_layer.objects.active = o
    b = o.modifiers.new('Machined edge radius','BEVEL'); b.width=amount; b.segments=2
    b.limit_method='ANGLE'
    bpy.ops.object.modifier_apply(modifier=b.name)
    return o


def box(name, size, pos, mat, parent, col, edge=.008):
    key=('box',tuple(size),mat.name,edge)
    if key not in CACHE:
        bpy.ops.mesh.primitive_cube_add(size=1)
        t=bpy.context.object; t.scale=size
        bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
        bevel(t,edge); CACHE[key]=t.data; bpy.data.objects.remove(t,do_unlink=True)
    return add(name,CACHE[key],mat,parent,col,pos)


def annulus(name, ri, ro, depth, pos, mat, parent, col, axis='Y', segments=96):
    key=('annulus',ri,ro,depth,mat.name,axis,segments)
    if key not in CACHE:
        verts=[]; faces=[]
        def orient(a,b,d):
            return {'Y':(a,d,b),'X':(d,a,b),'Z':(a,b,d)}[axis]
        for d in [-depth/2,depth/2]:
            for r in [ri,ro]:
                verts.extend(orient(math.cos(i*TAU/segments)*r,math.sin(i*TAU/segments)*r,d) for i in range(segments))
        for i in range(segments):
            j=(i+1)%segments; n=segments
            faces.extend([(i,j,n+j,n+i),(2*n+i,3*n+i,3*n+j,2*n+j),
                          (n+i,n+j,3*n+j,3*n+i),(i,2*n+i,2*n+j,j)])
        data=bpy.data.meshes.new(name+'_geometry'); data.from_pydata(verts,[],faces); data.update()
        t=add('_edge_tool',data,mat,parent,col); bevel(t,min(.004,depth*.12,(ro-ri)*.12))
        # Consistent winding and normals after axis conversion.
        import bmesh
        bm=bmesh.new();bm.from_mesh(t.data);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(t.data);bm.free()
        CACHE[key]=t.data; bpy.data.objects.remove(t,do_unlink=True)
    return add(name,CACHE[key],mat,parent,col,pos)


def cylinder(name, radius, length, pos, mat, parent, col, axis='Z', sides=32):
    key=('cyl',radius,length,mat.name,axis,sides)
    if key not in CACHE:
        bpy.ops.mesh.primitive_cylinder_add(vertices=sides,radius=radius,depth=length)
        t=bpy.context.object
        if axis=='X':t.rotation_euler.y=math.pi/2
        if axis=='Y':t.rotation_euler.x=math.pi/2
        bpy.ops.object.transform_apply(location=False,rotation=True,scale=True)
        bevel(t,min(.003,length*.12));CACHE[key]=t.data;bpy.data.objects.remove(t,do_unlink=True)
    return add(name,CACHE[key],mat,parent,col,pos)


def bolt(name, pos, parent, col, axis='Y', r=.016):
    # A washer, turned socket head and dark six-sided socket surface.
    group=empty(name,parent,col,pos)
    annulus('Captive_washer',r*.52,r*1.32,.004,(0,0,0),M['alloy'],group,col,axis,32)
    axis_v={'X':(1,0,0),'Y':(0,-1,0),'Z':(0,0,1)}[axis]
    cylinder('Socket_head',r,.014,Vector(axis_v)*.008,M['dark'],group,col,axis,20)
    cylinder('Hex_socket',r*.52,.0004,Vector(axis_v)*.0153,M['black'],group,col,axis,6)
    return group


BODY=[]
def surface(name,verts,faces,mat,weights,prop='body'):
    data=bpy.data.meshes.new(name);data.from_pydata(verts,[],faces);data.update()
    o=bpy.data.objects.new(name,data);COL.objects.link(o);o.data.materials.append(mat);o['character_part']=prop
    for polygon in data.polygons:polygon.use_smooth=True
    for i,w in enumerate(weights):
        for bone,value in w.items():
            g=o.vertex_groups.get(bone) or o.vertex_groups.new(name=bone);g.add([i],value,'REPLACE')
    o.parent=ROOT;BODY.append(o);return o


def loft(name,rings,mat,weight,segments=24,shape=None,prop='body'):
    verts=[];weights=[]
    for j,(x,y,z,rx,ry) in enumerate(rings):
        for i in range(segments):
            a=i*TAU/segments;v=Vector((x+rx*math.cos(a),y+ry*math.sin(a),z))
            if shape:v=shape(v,a,j)
            verts.append(v);weights.append(weight(z,j) if callable(weight) else weight)
    faces=[]
    for j in range(len(rings)-1):
        for i in range(segments):faces.append((j*segments+i,j*segments+(i+1)%segments,(j+1)*segments+(i+1)%segments,(j+1)*segments+i))
    faces.extend([tuple(range(segments-1,-1,-1)),tuple((len(rings)-1)*segments+i for i in range(segments))])
    obj=surface(name,verts,faces,mat,weights,prop)
    import bmesh
    bm=bmesh.new();bm.from_mesh(obj.data);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(obj.data);bm.free()
    return obj


def patch(name,center,rx,rz,mat,bone,depth=.001):
    # A convex facial patch, oriented toward -Y; no spherical eye primitives.
    x,y,z=center;verts=[(x,y-depth,z)]+[(x+rx*math.cos(i*TAU/24),y,z+rz*math.sin(i*TAU/24)) for i in range(24)]
    return surface(name,verts,[(0,i+1,(i+1)%24+1) for i in range(24)],mat,[{bone:1} for _ in verts])


def mix(a,b,value):return {a:1-value,b:value} if a!=b else {a:1}
def blend(z,a,b,lo,hi):return mix(a,b,max(0,min(1,(z-lo)/(hi-lo))))


def makehuman_head(variant):
    # An anatomically modeled face, jaw, ears and skull from the official CC0
    # MakeHuman base. Only head faces are used; no source body is displayed.
    path=OUT/'third-party'/'makehuman-base.obj';vertices=[];faces=[];group_name=''
    if not path.exists():raise RuntimeError('Missing licensed MakeHuman base. See third-party source documentation.')
    for line in path.read_text(encoding='utf-8').splitlines():
        if line.startswith('v '):vertices.append(tuple(map(float,line.split()[1:4])))
        elif line.startswith('g '):group_name=line[2:]
        elif line.startswith('f ') and group_name=='body':
            face=[int(t.split('/')[0])-1 for t in line.split()[1:]]
            if all(vertices[i][1]>=6.15 for i in face):faces.append(face)
    used=sorted(set(i for f in faces for i in f));mapping={n:i for i,n in enumerate(used)}
    def transform(v):return (v[0]*.108,-(v[2]-.30)*.108,1.55+(v[1]-6)*.108)
    verts=[transform(vertices[i]) for i in used]
    head=surface('CC0_adapted_anatomical_head',verts,[tuple(mapping[i] for i in f) for f in faces],M['skin'],[{'Head':1}]*len(verts))
    # Slightly enlarged scalp shell follows the anatomical cranium, rather
    # than placing a spherical cap on the head.
    scalp=[f for f in faces if all(vertices[i][1]>7.70 and (vertices[i][2]<.8 or vertices[i][1]>7.85) for i in f)]
    ids=sorted(set(i for f in scalp for i in f));remap={n:i for i,n in enumerate(ids)};hair=[]
    for i in ids:
        x,y,z=transform(vertices[i]);hair.append((x*1.025,(y-.012)*1.025+.012,z+.002))
    surface('Anatomical_short_hair',hair,[tuple(remap[i] for i in f) for f in scalp],M['hair'],[{'Head':1}]*len(hair))
    for side in [-1,1]:
        patch('Eye_white',(side*.03325,-.1025,1.6887),.012,.0043,M['eye'],'Head',.002)
        patch('Iris',(side*.03325,-.1053,1.6887),.004,.004,M['iris'],'Head',.0006)
        patch('Pupil',(side*.03325,-.106,1.6887),.0018,.0023,M['hair'],'Head',.0002)
        surface('Natural_eyebrow',[(side*.018,-.102,1.704),(side*.049,-.094,1.707),(side*.051,-.094,1.703),(side*.019,-.102,1.700)],[(0,1,2,3)],M['hair'],[{'Head':1}]*4)
    if variant=='Colleague':loft('Tied_hair',[(0,.080,1.72,.03,.025),(0,.105,1.73,.042,.038),(0,.123,1.76,.03,.03),(0,.12,1.785,.005,.005)],M['hair'],{'Head':1},24)


def anatomy(variant):
    # Tailored overshirt: hem, waist, ribcage, clavicle and shoulder profiles.
    loft('Tailored_overshirt',[(0,.012,.94,.166,.118),(0,.006,1.00,.183,.121),(0,.003,1.12,.173,.116),(0,0,1.25,.187,.117),(0,.005,1.37,.208,.119),(0,.006,1.43,.213,.105),(0,.006,1.48,.170,.086),(0,0,1.515,.073,.063)],M['jacket'],lambda z,j:blend(z,'Spine','Chest',1.15,1.35),32)
    surface('Visible_cotton_shirt',[(-.05,-.063,1.492),(.05,-.063,1.492),(.043,-.092,1.458),(-.043,-.092,1.458)],[(0,1,2,3)],M['shirt'],[{'Chest':1}]*4)
    loft('Neck',[(0,.0,1.47,.048,.044),(0,0,1.55,.047,.042),(0,.003,1.59,.054,.044)],M['skin'],{'Neck':1},24)
    surface('Overshirt_chest_pocket',[(-.151,-.119,1.34),(-.065,-.119,1.34),(-.070,-.120,1.235),(-.140,-.121,1.235)],[(0,1,2,3)],M['jacket'],[{'Chest':1}]*4)
    # Front placket, collar folds and cuff seams are thin authored surfaces.
    surface('Overshirt_placket',[(-.011,-.121,1.02),(.011,-.121,1.02),(.011,-.123,1.40),(-.011,-.123,1.40)],[(0,1,2,3)],M['trim'],[{'Spine':1},{'Spine':1},{'Chest':1},{'Chest':1}])
    for side in [-1,1]:
        surface('Collar_fold',[(side*.02,-.068,1.50),(side*.083,-.065,1.48),(side*.070,-.110,1.421),(side*.020,-.103,1.455)],[(0,1,2,3)],M['jacket'],[{'Chest':1}]*4)
        suffix='L' if side<0 else 'R'
        arm=[(side*.197,.005,1.43,.073,.082),(side*.225,-.002,1.38,.074,.079),(side*.275,-.008,1.24,.061,.066),(side*.307,-.012,1.135,.054,.058),(side*.324,-.019,1.04,.051,.055),(side*.335,-.028,.93,.040,.044),(side*.34,-.032,.875,.034,.036)]
        loft('Sleeved_arm_'+suffix,arm,M['jacket'],lambda z,j,s=suffix:blend(z,'Forearm.'+s,'UpperArm.'+s,1.08,1.19),24)
        loft('Cuff_'+suffix,[(side*.338,-.03,.875,.036,.039),(side*.34,-.032,.908,.037,.04)],M['trim'],{'Forearm.'+suffix:1},24)
        loft('Palm_'+suffix,[(side*.34,-.033,.889,.026,.022),(side*.34,-.043,.854,.032,.025),(side*.34,-.051,.815,.035,.023),(side*.34,-.052,.793,.029,.020)],M['skin'],{'Hand.'+suffix:1},24)
        for k,finger in enumerate(['Index','Middle','Ring','Little']):
            dx=(k-1.5)*.014;length=[.061,.070,.065,.053][k];base=(side*.34+dx,-.052,.797)
            rings=[(base[0],base[1],base[2],.009,.011),(base[0],base[1]-.004,base[2]-.018,.0085,.010),(base[0],base[1]-.008,base[2]-.038,.0078,.009),(base[0],base[1]-.014,base[2]-length,.004,.006)]
            loft(finger+'_'+suffix,rings,M['skin'],lambda z,j,f=finger,s=suffix,b=base:blend(z,f+'2.'+s,f+'1.'+s,b[2]-.043,b[2]-.024),12)
        loft('Thumb_'+suffix,[(side*.368,-.047,.837,.012,.012),(side*.379,-.071,.818,.011,.011),(side*.380,-.087,.794,.007,.009),(side*.373,-.091,.782,.004,.005)],M['skin'],{'Thumb1.'+suffix:.45,'Thumb2.'+suffix:.55},14)
        loft('Trousers_'+suffix,[(side*.084,.008,.98,.095,.105),(side*.090,.006,.89,.096,.109),(side*.093,.006,.74,.080,.093),(side*.095,.008,.59,.066,.078),(side*.097,.004,.51,.062,.075),(side*.100,.001,.39,.057,.069),(side*.102,-.003,.24,.046,.058),(side*.103,-.005,.14,.044,.055)],M['trouser'],lambda z,j,s=suffix:blend(z,'Shin.'+s,'Thigh.'+s,.48,.63),28)
        loft('Shoe_sole_'+suffix,[(side*.103,-.070,.0,.059,.133),(side*.103,-.073,.028,.064,.141),(side*.103,-.071,.044,.062,.138)],M['sole'],{'Foot.'+suffix:1},28)
        loft('Shoe_upper_'+suffix,[(side*.103,-.071,.041,.061,.135),(side*.103,-.071,.066,.060,.132),(side*.103,-.047,.101,.054,.108),(side*.103,-.014,.143,.045,.070),(side*.103,-.003,.16,.041,.052)],M['shoe'],{'Foot.'+suffix:1},28)
        for n in range(4):surface('Lace',[(side*.103-.036,-.09+n*.019,.107),(side*.103+.036,-.09+n*.019,.107),(side*.103+.036,-.086+n*.019,.109),(side*.103-.036,-.086+n*.019,.109)],[(0,1,2,3)],M['sole'],[{'Foot.'+suffix:1}]*4)
    makehuman_head(variant)


def skeleton(name):
    data=bpy.data.armatures.new(name+'_skeleton');rig=bpy.data.objects.new(name+'_Rig',data);COL.objects.link(rig);rig.parent=ROOT;rig.show_in_front=True
    bpy.context.view_layer.objects.active=rig;rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
    def bone(n,head,tail,parent=None):
        b=data.edit_bones.new(n);b.head=head;b.tail=tail
        if parent:b.parent=data.edit_bones[parent]
        return b
    bone('Hips',(0,0,.97),(0,0,1.09));bone('Spine',(0,0,1.09),(0,0,1.29),'Hips');bone('Chest',(0,0,1.29),(0,0,1.47),'Spine');bone('Neck',(0,0,1.47),(0,0,1.57),'Chest');bone('Head',(0,0,1.57),(0,0,1.82),'Neck')
    for side in [-1,1]:
        s='L' if side<0 else 'R';bone('UpperArm.'+s,(side*.197,0,1.43),(side*.307,-.012,1.135),'Chest');bone('Forearm.'+s,(side*.307,-.012,1.135),(side*.34,-.032,.875),'UpperArm.'+s);bone('Hand.'+s,(side*.34,-.032,.875),(side*.34,-.052,.797),'Forearm.'+s)
        for k,f in enumerate(['Index','Middle','Ring','Little']):
            x=side*.34+(k-1.5)*.014;bone(f+'1.'+s,(x,-.052,.797),(x,-.06,.762),'Hand.'+s);bone(f+'2.'+s,(x,-.06,.762),(x,-.066,.736),f+'1.'+s)
        bone('Thumb1.'+s,(side*.366,-.047,.837),(side*.38,-.074,.808),'Hand.'+s);bone('Thumb2.'+s,(side*.38,-.074,.808),(side*.373,-.091,.782),'Thumb1.'+s)
        bone('Thigh.'+s,(side*.084,0,.97),(side*.095,.008,.55),'Hips');bone('Shin.'+s,(side*.095,.008,.55),(side*.103,-.005,.14),'Thigh.'+s);bone('Foot.'+s,(side*.103,-.005,.14),(side*.103,-.18,.055),'Shin.'+s)
    bpy.ops.object.mode_set(mode='OBJECT');rig.select_set(False)
    for b in rig.pose.bones:b.rotation_mode='XYZ'
    for o in BODY:
        o.parent=rig
        mod=o.modifiers.new('Authored skeletal deformation','ARMATURE');mod.object=rig
    return rig


def prop_mesh(name,size,pos,mat,bone,kind,edge=.006):
    o=box(name,size,pos,mat,RIG,COL,edge);o.data=o.data.copy();o.vertex_groups.clear();o['character_part']=kind
    g=o.vertex_groups.new(name=bone);g.add(list(range(len(o.data.vertices))),1,'REPLACE');BODY.append(o)
    mod=o.modifiers.new('Rigid bone attachment','ARMATURE');mod.object=RIG
    return o


def props():
    prop_mesh('Rolling_suitcase',(.36,.22,.55),(.43,.07,.325),M['case'],'Hand.R','luggage',.032)
    for z in [.15,.25,.35,.45]:prop_mesh('Luggage_shell_rib',(.28,.012,.012),(.43,-.047,z),M['trim'],'Hand.R','luggage',.004)
    for x in [.36,.50]:prop_mesh('Extended_luggage_handle',(.012,.014,.28),(x,.07,.727),M['metal'],'Hand.R','luggage',.004)
    prop_mesh('Luggage_grip',(.155,.025,.018),(.43,.07,.865),M['trim'],'Hand.R','luggage',.007)
    for x in [.29,.57]:prop_mesh('Luggage_wheel',(.055,.058,.075),(x,.07,.038),M['trim'],'Hand.R','luggage',.020)
    prop_mesh('Technical_folio',(.21,.07,.29),(-.35,-.02,.73),M['shirt'],'Hand.L','folio',.010)
    prop_mesh('Folio_binding',(.018,.074,.29),(-.445,-.02,.73),M['case'],'Hand.L','folio',.003)
    prop_mesh('Prototype_shell',(.30,.22,.055),(.18,-.12,.80),M['metal'],'Hand.R','product',.006)
    prop_mesh('Prototype_cover',(.306,.226,.006),(.18,-.12,.832),M['case'],'Hand.R','product',.002)
    prop_mesh('Tool_handle',(.022,.025,.105),(.346,-.058,.76),M['trim'],'Hand.R','tool',.009)
    prop_mesh('Tool_shaft',(.005,.005,.11),(.346,-.058,.66),M['metal'],'Hand.R','tool',.001)


def pose(kind,t):
    for b in RIG.pose.bones:b.rotation_euler=(0,0,0);b.location=(0,0,0)
    b=RIG.pose.bones;phase=t*math.tau
    for side in [-1,1]:
        s='L' if side<0 else 'R'
        for f in ['Index','Middle','Ring','Little','Thumb']:
            b[f+'1.'+s].rotation_euler.x=.20;b[f+'2.'+s].rotation_euler.x=.20
    if kind in ['Walk','PushCart']:
        for side in [-1,1]:
            s='L' if side<0 else 'R';q=phase+(math.pi if side<0 else 0)
            hip=-.37*math.sin(q);knee=.53*max(0,math.sin(q+.5));b['Thigh.'+s].rotation_euler.x=hip;b['Shin.'+s].rotation_euler.x=knee;b['Foot.'+s].rotation_euler.x=-hip-knee+.10*math.sin(q)
            b['UpperArm.'+s].rotation_euler.x=.17*math.sin(q);b['Forearm.'+s].rotation_euler.x=-.08
        # The luggage arm stays close to its handle instead of swinging a bag.
        b['UpperArm.R'].rotation_euler.x=.015;b['Forearm.R'].rotation_euler.x=-.025
        b['Hips'].location.y=.009*(1-math.cos(phase*2));b['Chest'].rotation_euler.y=.025*math.sin(phase)
    if kind=='PauseTurn':
        turn=math.sin(math.pi*t)**2;b['Head'].rotation_euler.y=-.68*turn;b['Neck'].rotation_euler.y=-.15*turn;b['Chest'].rotation_euler.y=.10*turn
    if kind in ['Workstation','HandlePrototype','Collaborate','PushCart']:
        for side in [-1,1]:
            s='L' if side<0 else 'R';b['UpperArm.'+s].rotation_euler.x=-.42;b['Forearm.'+s].rotation_euler.x=-.22
            if kind in ['HandlePrototype','PushCart']:b['Forearm.'+s].rotation_euler.x=-.65;b['UpperArm.'+s].rotation_euler.z=-side*.16
            if kind=='Workstation':b['Hand.'+s].rotation_euler.x=.08*math.sin(phase*2+side);b['Forearm.'+s].rotation_euler.x+=.025*math.sin(phase+side)
        b['Head'].rotation_euler.x=.20+.025*math.sin(phase);b['Chest'].rotation_euler.x=.055
        if kind=='Collaborate':b['UpperArm.L'].rotation_euler.x=-.62;b['Forearm.L'].rotation_euler.x=-.6+.13*math.sin(phase);b['Head'].rotation_euler.y=.20*math.sin(phase)


def actions(variant):
    RIG.animation_data_create();result=[];scene=bpy.context.scene;scene.render.fps=30
    for kind,duration in [('Idle',2.4),('Walk',1.2),('PauseTurn',2.4),('Workstation',2.4),('HandlePrototype',2.4),('Collaborate',2.4),('PushCart',1.2)]:
        action=bpy.data.actions.new(variant+'_'+kind);action.use_fake_user=True;RIG.animation_data.action=action
        end=round(duration*30)+1
        for frame in list(range(1,end,3))+[end]:
            pose(kind,(frame-1)/(end-1))
            for bone in RIG.pose.bones:bone.keyframe_insert('rotation_euler',frame=frame,group=bone.name);bone.keyframe_insert('location',frame=frame,group=bone.name)
        result.append(action)
    RIG.animation_data.action=result[0];scene.frame_set(1);pose('Idle',0);return result


def batch_for_export():
    buckets={}
    for o in BODY:buckets.setdefault((o.data.materials[0],o['character_part']),[]).append(o)
    for (mat,kind),objects in buckets.items():
        verts=[];faces=[];weights=[]
        for o in objects:
            offset=len(verts);verts.extend(o.matrix_local@v.co for v in o.data.vertices);faces.extend(tuple(i+offset for i in p.vertices) for p in o.data.polygons)
            names={g.index:g.name for g in o.vertex_groups}
            weights.extend({names[g.group]:g.weight for g in v.groups} for v in o.data.vertices)
        data=bpy.data.meshes.new('Skinned_'+kind+'_'+mat.name);data.from_pydata(verts,[],faces);data.update();data.materials.append(mat)
        obj=bpy.data.objects.new('Character_'+kind+'_'+mat.name,data);COL.objects.link(obj);obj.parent=RIG;obj['character_part']=kind
        for p in data.polygons:p.use_smooth=True
        for i,w in enumerate(weights):
            for n,value in w.items():g=obj.vertex_groups.get(n) or obj.vertex_groups.new(name=n);g.add([i],value,'REPLACE')
        mod=obj.modifiers.new('Skeletal deformation','ARMATURE');mod.object=RIG
        for o in objects:bpy.data.objects.remove(o,do_unlink=True)


def presentation():
    scene=bpy.context.scene;scene.world=bpy.data.worlds.new('Character studio');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.12,.16,.20,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.45
    for n,loc,power,size in [('Key',(-2,-3,4),500,3),('Fill',(3,-1,2),250,3),('Rim',(0,3,3),450,2)]:
        d=bpy.data.lights.new(n,'AREA');d.energy=power;d.size=size;o=bpy.data.objects.new(n,d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,1))-o.location).to_track_quat('-Z','Y').to_euler()
    d=bpy.data.cameras.new('Review_camera');d.lens=58;o=bpy.data.objects.new('Review_camera',d);scene.collection.objects.link(o);o.location=(2.6,-4.0,2.0);o.rotation_euler=(Vector((0,0,.95))-o.location).to_track_quat('-Z','Y').to_euler();scene.camera=o
    scene.render.engine='CYCLES';scene.cycles.samples=32;scene.cycles.use_denoising=True;scene.render.resolution_x=OPT.resolution;scene.render.resolution_y=round(OPT.resolution*1.1);scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.film_transparent=False;scene.view_settings.view_transform='AgX'


def main():
    global ROOT,RIG,COL,M,BODY
    reports=[]
    for variant in ['Hero','Colleague']:
        bpy.ops.wm.read_factory_settings(use_empty=True);CACHE.clear();BODY=[]
        COL=bpy.data.collections.new(variant+'_original_character');bpy.context.scene.collection.children.link(COL)
        ROOT=empty(variant+'_Character',None,COL);ROOT['license']='MakeHuman CC0 facial topology, adapted. Original Chronos clothing, rigging, props and animation. See third-party/.'
        colors={'skin':('Natural skin','AE8066' if variant=='Hero' else '956D56',0,.56),'jacket':('Tailored navy overshirt','243B49' if variant=='Hero' else '71787D',0,.83),'shirt':('Off white cotton','E3ECEF',0,.9),'trouser':('Dark denim','26323C',0,.92),'shoe':('Leather casual shoes','443D35',0,.71),'sole':('Rubber sole and laces','AAA99D',0,.85),'hair':('Shaped dark hair','29231F',0,.7),'eye':('Eye white','B8B5AD',0,.3),'iris':('Brown iris','504032',0,.3),'lip':('Natural lip','926553',0,.7),'trim':('Woven trim','1A2832',0,.84),'case':('Brick red hard case','9C3231',.05,.46),'metal':('Brushed hardware','A7B4BD',.76,.32)}
        M={k:material(*args) for k,args in colors.items()};anatomy(variant);RIG=skeleton(variant);props();clips=actions(variant);presentation();bpy.context.view_layer.update()
        text=bpy.data.texts.new('START HERE');text.write('Authored young-adult mesh with a licensed CC0 anatomical face, manually weighted skeleton and seven authored action clips.\nForward -Y, Z up. Facial topology adapts MakeHuman CC0; see third-party/. Body clothing and animation are original authored surfaces, not assembled primitive people.\nPROP meshes carry luggage, folio, tool and prototype. Runtime enables only the needed props.\nThe source remains editable; export batches only meshes sharing a material and prop role while preserving weights.\n')
        bpy.data.texts.new('build_characters.py').write(Path(__file__).read_text(encoding='utf-8'))
        bpy.context.preferences.filepaths.file_preview_type='NONE';bpy.ops.wm.save_as_mainfile(filepath=str(OUT/(variant.lower()+'_character.blend')))
        batch_for_export();bpy.ops.object.select_all(action='DESELECT')
        for o in [ROOT,*ROOT.children_recursive]:o.select_set(True)
        bpy.context.view_layer.objects.active=RIG
        bpy.ops.export_scene.gltf(filepath=str(OUT/(variant.lower()+'_character.glb')),export_format='GLB',use_selection=True,export_yup=True,export_apply=False,export_extras=True,export_cameras=False,export_lights=False,export_animations=True,export_skins=True,export_animation_mode='ACTIONS',export_force_sampling=True,export_frame_step=2,export_def_bones=False)
        report={'character':variant,'bones':len(RIG.data.bones),'actions':[a.name for a in clips],'glb_bytes':(OUT/(variant.lower()+'_character.glb')).stat().st_size,'face_source':'MakeHuman CC0 base mesh','original_clothing_rig_and_animation':True};reports.append(report);print(json.dumps(report),flush=True)
        if not OPT.skip_render:
            for kind in ['Idle','Walk','Workstation','HandlePrototype']:
                RIG.animation_data.action=None;pose(kind,.25);bpy.context.view_layer.update()
                for o in ROOT.children_recursive:
                    role=o.get('character_part');o.hide_render=role not in [None,'body','luggage','folio'] if kind in ['Idle','Walk'] else role not in [None,'body','product'] if kind=='HandlePrototype' else role not in [None,'body']
                bpy.context.scene.render.filepath=str(OUT/'previews'/(variant.lower()+'_'+kind+'.png'));bpy.ops.render.render(write_still=True)
    (OUT/'characters-verification.json').write_text(json.dumps(reports,indent=2),encoding='utf-8')


if __name__=='__main__':main()
