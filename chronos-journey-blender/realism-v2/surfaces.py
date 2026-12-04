"""Original, deterministic small PBR maps. Run with system Python, not Blender."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
import json, struct, hashlib

HERE=Path(__file__).resolve().parent
TEX=HERE/'textures';TEX.mkdir(exist_ok=True)
KINDS=['fabric','skin','mineral','terrazzo','paint','metal','wood','rubber','brick','asphalt','plastic']

def kind(name):
    n=name.lower()
    if 'brick red' in n:return 'paint'
    if any(t in n for t in ['skin','lip']):return 'skin'
    if any(t in n for t in ['cotton','denim','overshirt','cloth','hair','woven']):return 'fabric'
    if 'terrazzo' in n or 'tile' in n:return 'terrazzo'
    if any(t in n for t in ['wall','mineral','concrete','stone','render','ground','plaster']):return 'mineral'
    if any(t in n for t in ['alloy','aluminum','aluminium','machined','steel','hardware']):return 'metal'
    if any(t in n for t in ['wood','plywood','birch']):return 'wood'
    if 'brick' in n:return 'brick'
    if 'asphalt' in n:return 'asphalt'
    if any(t in n for t in ['rubber','sole','leather','seat']):return 'rubber'
    if any(t in n for t in ['paint','structure','tooling','case','accents','metal']):return 'paint'
    return 'plastic'

def color_key(rgb):return ''.join(f'{round(max(0,min(1,v))*255):02x}' for v in rgb)
def linear_to_srgb(v):return 12.92*v if v<=.0031308 else 1.055*v**(1/2.4)-.055

def main():
    rng=np.random.default_rng(824);N=256;y,x=np.mgrid[:N,:N]
    fields={}
    for k in KINDS:
        fine=rng.random((N,N)).astype('float32')
        coarse=np.array(Image.fromarray((fine*255).astype('uint8')).filter(ImageFilter.GaussianBlur(5)),dtype='float32')/255
        h=.5+(fine-.5)*.07+(coarse-.5)*.6
        if k=='fabric':h=.5+.13*np.sin(x*np.pi/2)*np.sin(y*np.pi/2)+.035*np.sin((x+y)*.6)
        if k=='metal':h=.5+(fine-.5)*.025+.025*np.sin(y*1.7)
        if k=='wood':h=.5+.12*np.sin(x*.18+np.sin(y*.025)*2)+.035*np.sin(x*.9+y*.008)
        if k=='terrazzo':
            h=.49+(fine-.5)*.03
            for _ in range(180):
                cx,cy=rng.integers(0,N,2);r=rng.integers(1,4);mask=((x-cx)**2+(y-cy)**2)<r*r;h[mask]=rng.uniform(.30,.70)
        if k=='brick':h=np.where((y%64<3)|((x+(y//64%2)*48)%96<3),.30,.53)+(fine-.5)*.06
        if k=='skin':h=.5+(fine-.5)*.04+(coarse-.5)*.15
        gy,gx=np.gradient(h);strength={'fabric':.85,'metal':.15,'skin':.30,'terrazzo':.25}.get(k,.6)
        normal=np.stack([-gx*strength,-gy*strength,np.ones_like(h)],axis=-1);normal/=np.linalg.norm(normal,axis=-1,keepdims=True)
        Image.fromarray(np.uint8(np.clip(normal*.5+.5,0,1)*255)).save(TEX/(k+'-normal.png'),optimize=True)
        rough={'metal':.31,'paint':.43,'rubber':.83,'skin':.57,'fabric':.91,'terrazzo':.43,'plastic':.61}.get(k,.81)
        r=np.clip(rough+(h-.5)*.18,0,1);r=np.round(r*40)/40
        Image.fromarray(np.uint8(r*255)).save(TEX/(k+'-roughness.png'),optimize=True)
        fields[k]=h
    palette={}
    root=HERE.parents[1]/'chronos-website/assets/models/chronos'
    for p in [root/'chronos_journey.glb',root/'chronos_productive_system.glb',*(root/'human-story').glob('*.glb')]:
        b=p.read_bytes();j=json.loads(b[20:20+struct.unpack_from('<I',b,12)[0]])
        for m in j.get('materials',[]):
            rgb=[linear_to_srgb(v) for v in m.get('pbrMetallicRoughness',{}).get('baseColorFactor',[1,1,1,1])[:3]]
            palette[(color_key(rgb),kind(m.get('name','')))]=rgb
    for hexcolor in ['B9B4A5','9A8869','D9D4C8','45574D','725D4C','8F9798','D3D7D2','8F785A','3D4D49','252C2D','F4E7C5','A98E77','E3ECEF','9C3231','243B49','71787D']:
        rgb=[int(hexcolor[i:i+2],16)/255 for i in [0,2,4]]
        for k in KINDS:palette[(hexcolor.lower(),k)]=rgb
    for (hexcolor,k),rgb in palette.items():
        h=fields[k];variation={'fabric':.10,'skin':.11,'metal':.055,'mineral':.30,'terrazzo':.47,'brick':.42}.get(k,.16)
        albedo=np.clip(np.array(rgb)[None,None,:]*(1+(h[:,:,None]-.5)*variation),0,1)
        # Fine pores / aggregate affect normal and roughness more than colour.
        Image.fromarray(np.uint8(albedo*255)).save(TEX/(hexcolor+'-'+k+'-base.png'),optimize=True)
    manifest={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in TEX.glob('*.png')}
    (HERE/'texture-manifest.json').write_text(json.dumps({'original_procedural_maps':True,'resolution':256,'files':manifest},indent=2))
    print('Generated original PBR texture library:',len(manifest),'maps')

if __name__=='__main__':main()
