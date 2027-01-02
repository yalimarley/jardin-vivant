import gzip
# Assemble le jeu en un seul fichier. À lancer depuis n'importe où : python3 src/build.py
# Sources : src/ (template, moteur, interface, 3D, image) et data/ (plantes, herbier).
# Sortie : dist/jardin-vivant.html, copié à l'identique dans jardin-vivant.html et index.html (racine)
# pour que les trois copies ne divergent plus.
import json, os, base64, shutil
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = lambda f: os.path.join(R, 'src', f)
D = lambda f: os.path.join(R, 'data', f)
rd = lambda p: open(p, encoding='utf-8').read()
t = rd(S('template.html'))
plants = json.load(open(D('plants2.json'), encoding='utf-8'))
herb = json.load(open(D('herbier.json'), encoding='utf-8'))
pj = json.dumps(plants, ensure_ascii=False, separators=(',', ':'))
hj = json.dumps(herb, ensure_ascii=False, separators=(',', ':'))
ui_src = rd(S('ui.js')).replace('/*__SAUVEGARDE__*/', rd(S('sauvegarde.js'))).replace('/*__NURSERY__*/', rd(S('nursery.js'))).replace('/*__BOUTIQUE__*/', rd(S('boutique.js'))).replace('/*__RETOUR__*/', rd(S('retour.js'))).replace('/*__MISSIONS__*/', rd(S('missions.js'))).replace('/*__MATERIEL__*/', rd(S('materiel.js'))).replace('/*__ECRANS__*/', rd(S('ecrans.js'))).replace('/*__SURPRISE__*/', rd(S('surprise.js'))).replace('/*__DEMAIN__*/', rd(S('demain.js'))).replace('/*__MONDE__*/', rd(S('monde.js')).replace('/*__TERRES__*/', rd(D('terres.txt')).strip())).replace('/*__SONS__*/', rd(S('sons.js'))).replace('/*__FTUE__*/', rd(S('ftue.js')))
t = t.replace('/*__PLANTS__*/', pj).replace('/*__HERB__*/', hj).replace('/*__ENGINE__*/', rd(S('engine.js'))).replace('/*__V3D__*/', rd(S('view3d.js'))).replace('/*__UI__*/', ui_src)
t = t.replace('/*__PR__*/{}', json.dumps(json.load(open(D('props.json'))), separators=(',', ':')) if os.path.exists(D('props.json')) else '{}')
t = t.replace('/*__SK__*/{}', json.dumps(json.load(open(D('sk.json'))), separators=(',', ':')) if os.path.exists(D('sk.json')) else '{}')
t = t.replace('/*__TREES__*/{}', json.dumps(json.load(open(D('arbres.json'))), separators=(',', ':')))
if os.path.exists(D('guildeon3d.json')): t = t.replace('/*__GUIL3D__*/null', json.dumps(json.load(open(D('guildeon3d.json'))), separators=(',', ':')))
spr = {f[:-5]: 'data:image/webp;base64,' + base64.b64encode(open(S('spr/' + f), 'rb').read()).decode() for f in sorted(os.listdir(S('spr'))) if f.endswith('.webp')}
rg = {f[:-5]: json.load(open(S('rigs/' + f))) for f in sorted(os.listdir(S('rigs'))) if f.endswith('.json')} if os.path.isdir(S('rigs')) else {}
t = t.replace('/*__RIGS__*/{}', json.dumps(rg, separators=(',', ':')))
t = t.replace('/*__GLTFLOADER__*/', rd(S('lib/GLTFLoader.r128.js')))
t = t.replace('/*__GARDIEN_GLB__*/', base64.b64encode(open(S('chars/gardien_yali.glb'), 'rb').read()).decode() if os.path.exists(S('chars/gardien_yali.glb')) else '')
t = t.replace('/*__INDIRA_GLB__*/', base64.b64encode(gzip.compress(open(S('chars/indira.glb'), 'rb').read(), 9, mtime=0)).decode() if os.path.exists(S('chars/indira.glb')) else '')
t = t.replace('/*__ZURI_GLB__*/', base64.b64encode(gzip.compress(open(S('chars/zuri.glb'), 'rb').read(), 9, mtime=0)).decode() if os.path.exists(S('chars/zuri.glb')) else '')
t = t.replace('/*__MEI_GLB__*/', base64.b64encode(gzip.compress(open(S('chars/mei.glb'), 'rb').read(), 9, mtime=0)).decode() if os.path.exists(S('chars/mei.glb')) else '')
t = t.replace('/*__YUNA_GLB__*/', base64.b64encode(gzip.compress(open(S('chars/yuna.glb'), 'rb').read(), 9, mtime=0)).decode() if os.path.exists(S('chars/yuna.glb')) else '')
for f in sorted(os.listdir(S('chars'))):
    if f.startswith('hab_') and f.endswith('.glb'): t = t.replace('/*__HAB_' + f[4:-4].upper() + '_GLB__*/', base64.b64encode(gzip.compress(open(S('chars/' + f), 'rb').read(), 9, mtime=0)).decode())
t = t.replace('/*__MAISON_SEMEURS_GLB__*/', base64.b64encode(gzip.compress(open(S('bat/maison_semeurs.glb'), 'rb').read(), 9, mtime=0)).decode() if os.path.exists(S('bat/maison_semeurs.glb')) else '')
t = t.replace('/*__SERRE_GARDIENS_GLB__*/', base64.b64encode(gzip.compress(open(S('bat/serre_gardiens.glb'), 'rb').read(), 9, mtime=0)).decode() if os.path.exists(S('bat/serre_gardiens.glb')) else '')
t = t.replace('/*__ARBRE_VEILLEURS_GLB__*/', base64.b64encode(gzip.compress(open(S('bat/arbre_veilleurs.glb'), 'rb').read(), 9, mtime=0)).decode() if os.path.exists(S('bat/arbre_veilleurs.glb')) else '')
t = t.replace('/*__TANIERE_SAVOIR_GLB__*/', base64.b64encode(gzip.compress(open(S('bat/taniere_savoir.glb'), 'rb').read(), 9, mtime=0)).decode() if os.path.exists(S('bat/taniere_savoir.glb')) else '')
t = t.replace('/*__TAVERNE_GLB__*/', base64.b64encode(gzip.compress(open(S('bat/taverne.glb'), 'rb').read(), 9, mtime=0)).decode() if os.path.exists(S('bat/taverne.glb')) else '')
t = t.replace('/*__GINKGO_GLB__*/', base64.b64encode(gzip.compress(open(S('bat/ginkgo.glb'), 'rb').read(), 9, mtime=0)).decode() if os.path.exists(S('bat/ginkgo.glb')) else '')
t = t.replace('/*__MAISON_MYCELIENS_GLB__*/', base64.b64encode(gzip.compress(open(S('bat/maison_myceliens.glb'), 'rb').read(), 9, mtime=0)).decode() if os.path.exists(S('bat/maison_myceliens.glb')) else '')

# Contrôle des images : tout animal du jeu doit avoir une illustration (les plantes sont dessinées automatiquement).
import re
_eng = rd(S('engine.js')); _ui = rd(S('ui.js'))
_m = re.search(r"const FAUNA = \[(.*?)\n  \];", _eng, re.S) or re.search(r"const FAUNA = \[(.*?)\];", _eng, re.S)
_ids = re.findall(r"id:\s*'([a-z_]+)'", _m.group(1)) if _m else []
_ans = dict(re.findall(r"(\w+): '(\w+)'", re.search(r"const ANS = \{(.*?)\};", _ui, re.S).group(1)))
_miss = [i for i in _ids if (_ans.get(i, i)) not in spr and i not in spr]
print('Images animaux :', len(_ids) - len(_miss), '/', len(_ids), ('— MANQUANTES : ' + ', '.join(_miss)) if _miss else '— toutes présentes')
t = t.replace('/*__SPR__*/{}', json.dumps(spr, separators=(',', ':')))
t = t.replace('__GUILDEON__', 'data:image/webp;base64,' + base64.b64encode(open(S('guildeon.webp'), 'rb').read()).decode())
out = os.path.join(R, 'dist', 'jardin-vivant.html')
os.makedirs(os.path.dirname(out), exist_ok=True)
open(out, 'w', encoding='utf-8').write(t)
for c in ('jardin-vivant.html', 'index.html'):
    shutil.copyfile(out, os.path.join(R, c))
# Pages simples à côté du jeu (confidentialité, suivi) : l'adresse et la clé publique de Supabase viennent de ui.js
_u, _k = re.search(r"const CLOUD = \{ url: '([^']+)', key: '([^']+)'", _ui).groups()
for f in ('confidentialite.html', 'admin.html'):
    open(os.path.join(R, f), 'w', encoding='utf-8').write(rd(S('pages/' + f)).replace('__CLOUD_URL__', _u).replace('__CLOUD_KEY__', _k))
print(len(plants), 'plantes,', len(t), 'octets')
