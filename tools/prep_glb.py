# Prépare un personnage Tripo (GLB riggé + animations) pour le jeu : garde seulement les animations utiles,
# ne garde que la texture de couleur (réduite, JPEG en data-URI), et reconstruit le tampon binaire.
# Usage : python3 tools/prep_glb.py entree.glb sortie.glb [taille_texture=1024] [anim1,anim2,...]
import sys, json, struct, io, base64
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
TEX = int(sys.argv[3]) if len(sys.argv) > 3 else 1024
KEEP = (sys.argv[4] if len(sys.argv) > 4 else 'idle,walk,run,dig,wave_goodbye_02,bow,turn,agree').split(',')
f = open(src, 'rb').read()
jl = struct.unpack('<I', f[12:16])[0]; j = json.loads(f[20:20 + jl])
bo = 20 + jl; bl = struct.unpack('<I', f[bo:bo + 4])[0]; binb = f[bo + 8:bo + 8 + bl]
# animations à garder
j['animations'] = [a for a in j.get('animations', []) if a.get('name', '').split('.')[0] in KEEP]
for a in j['animations']: a['name'] = a['name'].split('.')[0]
# matériau : couleur seule
mat = j['materials'][0]; pb = mat['pbrMetallicRoughness']
tex_i = pb['baseColorTexture']['index']; src_i = j['textures'][tex_i]['source']
img = j['images'][src_i]; bv = j['bufferViews'][img['bufferView']]
im = Image.open(io.BytesIO(binb[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']])).convert('RGB').resize((TEX, TEX), Image.LANCZOS)
b = io.BytesIO(); im.save(b, 'JPEG', quality=82, optimize=True)
j['images'] = [{'uri': 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode(), 'name': 'color'}]
j['textures'] = [{'sampler': j['textures'][tex_i].get('sampler', 0), 'source': 0}] if 'sampler' in j['textures'][tex_i] else [{'source': 0}]
pb['baseColorTexture'] = {'index': 0}; pb['metallicFactor'] = 0; pb['roughnessFactor'] = 1; pb.pop('metallicRoughnessTexture', None)
mat.pop('normalTexture', None); mat.pop('occlusionTexture', None); mat.pop('emissiveTexture', None)
# reconstruction du binaire : accesseurs utilisés seulement
used = set()
for m in j['meshes']:
    for p in m['primitives']:
        used.update(p['attributes'].values()); 
        if 'indices' in p: used.add(p['indices'])
for s in j.get('skins', []):
    if 'inverseBindMatrices' in s: used.add(s['inverseBindMatrices'])
for a in j['animations']:
    for sm in a['samplers']: used.update([sm['input'], sm['output']])
acc_map = {}; newacc = []
for i in sorted(used): acc_map[i] = len(newacc); newacc.append(j['accessors'][i])
bv_map = {}; newbv = []; out = bytearray()
for a in newacc:
    k = a['bufferView']
    if k not in bv_map:
        v = j['bufferViews'][k]; off = v.get('byteOffset', 0)
        while len(out) % 4: out.append(0)
        nv = {kk: vv for kk, vv in v.items() if kk != 'byteOffset'}; nv['buffer'] = 0; nv['byteOffset'] = len(out)
        out += binb[off:off + v['byteLength']]; bv_map[k] = len(newbv); newbv.append(nv)
    a['bufferView'] = bv_map[k]
for m in j['meshes']:
    for p in m['primitives']:
        p['attributes'] = {k: acc_map[v] for k, v in p['attributes'].items()}
        if 'indices' in p: p['indices'] = acc_map[p['indices']]
        p['material'] = 0
for s in j.get('skins', []):
    if 'inverseBindMatrices' in s: s['inverseBindMatrices'] = acc_map[s['inverseBindMatrices']]
for a in j['animations']:
    for sm in a['samplers']: sm['input'] = acc_map[sm['input']]; sm['output'] = acc_map[sm['output']]
j['accessors'] = newacc; j['bufferViews'] = newbv; j['buffers'] = [{'byteLength': len(out)}]
j['materials'] = [mat]; j.pop('extensionsUsed', None); j.pop('extensionsRequired', None)
js = json.dumps(j, separators=(',', ':')).encode()
while len(js) % 4: js += b' '
while len(out) % 4: out.append(0)
tot = 12 + 8 + len(js) + 8 + len(out)
open(dst, 'wb').write(struct.pack('<III', 0x46546C67, 2, tot) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(out), 0x004E4942) + bytes(out))
print(dst, len(open(dst, 'rb').read()) // 1024, 'Ko;', 'anims:', [a['name'] for a in j['animations']])
