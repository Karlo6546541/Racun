"""10 s uzorak: presjek prilaza, plutajuća paluba s autom, poplava. Blender (bpy) Cycles.
Pokretanje: blender -b -P scena.py -- --out frames --frames 1 240 [--w 540 --h 960 --samples 16]
"""
import bpy, sys, os, math, random
from mathutils import Vector

A = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
def arg(n, d, t=str): return t(A[A.index(n) + 1]) if n in A else d
OUT = arg('--out', 'frames'); F0 = arg('--frames', 1, int); F1 = int(A[A.index('--frames') + 2]) if '--frames' in A else 240
W, H, SAMP = arg('--w', 540, int), arg('--h', 960, int), arg('--samples', 16, int)
HERE = os.path.dirname(os.path.abspath(__file__))
GLB = os.path.join(HERE, '..', 'bager', 'bager.glb')
FPS = 24

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; sc.render.fps = FPS; sc.frame_start = 1; sc.frame_end = 240

def mat(name, col, rough=0.5, metal=0.0, **kw):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    for k, v in kw.items(): b.inputs[k.replace('_', ' ')].default_value = v
    return m
def box(name, x0, x1, y0, y1, z0, z1, m):
    bpy.ops.mesh.primitive_cube_add(); o = bpy.context.object; o.name = name
    o.location = ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); o.scale = ((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2)
    o.data.materials.append(m); return o
def bevel(o, w=0.05, seg=3):
    md = o.modifiers.new('b', 'BEVEL'); md.width = w; md.segments = seg; md.limit_method = 'ANGLE'
    bpy.context.view_layer.objects.active = o; bpy.ops.object.shade_smooth()
def noise_bump(m, scale=20, strength=0.3):
    nt = m.node_tree; n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 10
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = strength
    nt.links.new(n.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], nt.nodes['Principled BSDF'].inputs['Normal'])
def stripes(name, c1, c2, scale=10, direction='DIAGONAL', rough=0.5):
    m = mat(name, c1, rough); nt = m.node_tree; w = nt.nodes.new('ShaderNodeTexWave'); w.wave_type = 'BANDS'; w.bands_direction = direction
    w.inputs['Scale'].default_value = scale; w.inputs['Distortion'].default_value = 0
    r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.interpolation = 'CONSTANT'
    r.color_ramp.elements[0].color = (*c1, 1); r.color_ramp.elements[1].position = 0.5; r.color_ramp.elements[1].color = (*c2, 1)
    tc = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'], w.inputs['Vector'])
    nt.links.new(w.outputs['Fac'], r.inputs['Fac']); nt.links.new(r.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color']); return m

# ---------- materijali
M = dict(
  conc=mat('beton', (0.45, 0.45, 0.43), 0.85), grass=mat('trava', (0.10, 0.30, 0.05), 0.95), asphalt=mat('asfalt', (0.07, 0.07, 0.08), 0.9),
  gravel=mat('sljunak', (0.30, 0.29, 0.28), 1), clay1=mat('glina1', (0.30, 0.15, 0.07), 1), clay2=mat('glina2', (0.55, 0.26, 0.09), 1), dirt=mat('zemlja', (0.20, 0.11, 0.06), 1), dark=mat('tamna', (0.05, 0.04, 0.035), 1),
  steel=mat('celik', (0.55, 0.58, 0.60), 0.3, 1.0), black=mat('crna', (0.02, 0.02, 0.025), 0.4),
  paint=mat('lak', (0.62, 0.03, 0.02), 0.25, 0.4, Coat_Weight=1.0), glassd=mat('staklo', (0.02, 0.03, 0.04), 0.05, 0.0), white=mat('bijela', (0.8, 0.8, 0.78), 0.6),
  siding=stripes('daske', (0.25, 0.32, 0.42), (0.20, 0.26, 0.36), 90, 'Z', 0.8), roof=mat('krov', (0.12, 0.09, 0.08), 0.9), green=mat('lisce', (0.05, 0.22, 0.04), 0.9),
  lamp=mat('svjetlo', (1, 1, 1), 0.2, Emission_Strength=8.0, Emission_Color=(1, 0.95, 0.8, 1)),
  hazard=stripes('opasnost', (0.02, 0.02, 0.02), (0.95, 0.65, 0.0), 14, 'DIAGONAL', 0.5),
  deck=mat('paluba', (0.25, 0.26, 0.27), 0.5, 0.6),
)
for k in ('conc', 'asphalt', 'gravel', 'clay1', 'clay2', 'dirt', 'grass'): noise_bump(M[k], 25, 0.4)
M['grass'].node_tree.nodes['Noise Texture'].inputs['Scale'].default_value = 120
water = mat('voda', (0.03, 0.55, 0.62), 0.05, 0.0, Alpha=0.55)
noise_bump(water, 6, 0.08)
floodm = mat('poplava', (0.10, 0.30, 0.32), 0.08, 0.0, Transmission_Weight=0.5, IOR=1.33, Alpha=0.88); noise_bump(floodm, 3, 0.15)

# ---------- tlo (presjek)
layers = [(0, -0.15, 'asphalt'), (-0.15, -0.5, 'gravel'), (-0.5, -1.1, 'dirt'), (-1.1, -1.8, 'clay2'), (-1.8, -3.0, 'clay1'), (-3.0, -5.0, 'dirt')]
def strata(name, x0, x1, y0, y1, ztop=99, top='conc'):
    for i, (za, zb, mk) in enumerate(layers):
        z1 = min(za, ztop)
        if z1 <= zb: continue
        box(f'{name}{i}', x0, x1, y0, y1, zb, z1, M[top] if i == 0 else M[mk])
strata('L', -9, -2.6, -1.5, 14); strata('R', 2.6, 9, -1.5, 14); strata('B', -2.6, 2.6, 1.5, 14); strata('D', -2.6, 2.6, -1.5, 1.5, ztop=-1.95)
for o in list(bpy.data.objects):  # trava izvan prilaza
    if o.name.endswith('0') and (o.name[0] in 'LR'):
        if o.name[0] == 'L': o.scale.x = o.scale.x * 0.8; o.location.x = -9 + (o.scale.x)  # prije -9..-2.6
box('travaL', -9, -3.4, -1.5, 14, -0.15, 0.02, M['grass']); box('travaR', 3.4, 9, -1.5, 14, -0.15, 0.02, M['grass'])
# beton jama
box('podloga', -120, 120, -120, 120, -5.6, -5.0, mat('stol', (0.55, 0.52, 0.47), 0.95))
box('jamaDno', -2.6, 2.6, -1.5, 1.5, -1.95, -1.8, M['conc'])
for n, a in (('zL', (-2.6, -2.5, -1.5, 1.5)), ('zR', (2.5, 2.6, -1.5, 1.5)), ('zB', (-2.6, 2.6, 1.4, 1.5))): box(n, a[0], a[1], a[2], a[3], -1.8, 0, M['conc'])
# ---------- voda u jami
pw = box('vodaJama', -2.5, 2.5, -1.45, 1.4, 0, 1, water); pw.location.z = -1.75; pw.scale.z = 0.01
# ---------- paluba
deckg = bpy.data.objects.new('PalubaRoot', None); sc.collection.objects.link(deckg)
d1 = box('paluba', -2.45, 2.45, -1.35, 1.35, -0.2, 0, M['deck']); d1.parent = deckg
d2 = box('palubaRubF', -2.45, 2.45, -1.37, -1.3, -0.2, 0.06, M['hazard']); d2.parent = deckg
d3 = box('palubaRubB', -2.45, 2.45, 1.3, 1.37, -0.2, 0.06, M['hazard']); d3.parent = deckg
for sx in (-1, 1): bx = box('palubaRubS', sx * 2.4, sx * 2.47, -1.35, 1.35, -0.2, 0.06, M['hazard']); bx.parent = deckg
# pjena ispod
foam = box('pjena', -2.4, 2.4, -1.3, 1.3, -0.62, -0.2, mat('pjena', (0.85, 0.85, 0.8), 0.9)); foam.parent = deckg
# stupovi
for sx in (-1, 1):
    for sy in (-1, 1):
        bpy.ops.mesh.primitive_cylinder_add(radius=0.09, depth=4.8, location=(sx * 2.8, sy * 1.2, 0.6)); p = bpy.context.object; p.data.materials.append(M['steel'])
        bpy.ops.mesh.primitive_cylinder_add(radius=0.1, depth=0.25, location=(sx * 2.8, sy * 1.2, 3.0)); c = bpy.context.object; c.data.materials.append(M['hazard'])
# ---------- auto
car = bpy.data.objects.new('Auto', None); sc.collection.objects.link(car); car.parent = deckg
def cp(o): o.parent = car; return o
body = cp(box('karoserija', -2.15, 2.15, -0.9, 0.9, 0.3, 0.88, M['paint'])); bevel(body, 0.16, 4)
hood = cp(box('hauba', 1.0, 2.1, -0.85, 0.85, 0.85, 0.98, M['paint'])); bevel(hood, 0.05)
cab = cp(box('kabina', -1.25, 0.85, -0.78, 0.78, 0.88, 1.42, M['glassd'])); bevel(cab, 0.18, 4)
roof = cp(box('krovauta', -1.2, 0.75, -0.75, 0.75, 1.36, 1.5, M['paint'])); bevel(roof, 0.12, 4)
for sx in (-1.35, 1.35):
    for sy in (-0.88, 0.88):
        bpy.ops.mesh.primitive_cylinder_add(radius=0.38, depth=0.32, location=(sx, sy, 0.38), rotation=(math.pi / 2, 0, 0)); w = bpy.context.object; w.data.materials.append(M['black']); cp(w)
        bpy.ops.mesh.primitive_cylinder_add(radius=0.24, depth=0.34, location=(sx, sy, 0.38), rotation=(math.pi / 2, 0, 0)); r = bpy.context.object; r.data.materials.append(M['steel']); cp(r)
for sy in (-0.65, 0.65): cp(box('far', 2.12, 2.18, sy - 0.2, sy + 0.2, 0.68, 0.8, M['lamp']))
for sy in (-0.65, 0.65): cp(box('stop', -2.18, -2.12, sy - 0.2, sy + 0.2, 0.7, 0.8, mat('stopm', (0.8, 0, 0), 0.3, Emission_Strength=3, Emission_Color=(1, 0, 0, 1))))
# ---------- kuća
house = bpy.data.objects.new('Kuca', None); sc.collection.objects.link(house)
hh = box('zid', -6, 6, 9, 15, 0, 4.2, M['siding']); hh.parent = house
verts = [(-6.3, 8.8, 4.2), (6.3, 8.8, 4.2), (6.3, 15.2, 4.2), (-6.3, 15.2, 4.2), (-6.3, 12, 6.4), (6.3, 12, 6.4)]
me = bpy.data.meshes.new('krov'); me.from_pydata(verts, [], [(0, 1, 2, 3), (0, 4, 5, 1), (3, 2, 5, 4), (0, 3, 4), (1, 5, 2)]); me.update()
rf = bpy.data.objects.new('krov', me); sc.collection.objects.link(rf); rf.data.materials.append(M['roof']); rf.parent = house
g1 = box('garaza', -2.4, 2.4, 8.96, 9.02, 0, 3.0, M['white']); g1.parent = house
for i in range(1, 5): bx = box('garazaPruga', -2.4, 2.4, 8.93, 8.96, i * 0.6 - 0.02, i * 0.6 + 0.02, M['dark']); bx.parent = house
for wx in (-5, 4.4, -3.3 + 8.4):
    wd = box('prozor', wx - 0.5, wx + 0.5, 8.95, 9.02, 1.3, 2.9, M['glassd']); wd.parent = house
for tx, ty, s in ((-7.5, 7, 1), (7.8, 6.5, 1.2), (-8, 12, 1.4), (8.5, 11, 1.3)):
    bpy.ops.mesh.primitive_cylinder_add(radius=0.25, depth=2.2, location=(tx, ty, 1.1)); bpy.context.object.data.materials.append(M['dirt'])
    bpy.ops.mesh.primitive_ico_sphere_add(radius=2.0 * s, subdivisions=3, location=(tx, ty, 3.6 * s)); t = bpy.context.object; t.data.materials.append(M['green']); t.scale.z = 1.2
    bpy.context.view_layer.objects.active = t; bpy.ops.object.shade_smooth()
# ---------- poplava (ulica iza jame)
fl = box('poplava', -9, 9, 1.5, 14, -0.15, 1.0, floodm); fl.location.z = 0.5; fl.scale.z = 0.5  # vrh na 1.0*... animira se
fl.scale.z = 0.0001; fl.location.z = -0.1
# ---------- bager
bpy.ops.import_scene.gltf(filepath=GLB)
imported = [o for o in sc.objects if o.type in ('MESH', 'EMPTY') and o.parent is None and o.name not in ('PalubaRoot', 'Auto', 'Kuca') and o.name.lower().startswith(('bager', 'scene', 'sketch', 'root', 'group', 'object'))]
roots = [o for o in sc.objects if o.parent is None and o.users_collection and o.name not in ('PalubaRoot', 'Kuca', 'Auto', 'poplava', 'vodaJama', 'stakloJame') and o.type in ('EMPTY',) and o.name not in ('Meta',)]
bag = bpy.data.objects.new('BagerRoot', None); sc.collection.objects.link(bag)
for o in sc.objects:
    if o.parent is None and o not in (bag,) and (o.name.startswith('Bager') or o.type == 'EMPTY' and o.name not in ('PalubaRoot', 'Kuca', 'Auto', 'Meta') and 'Bager' in o.name):
        if o is not bag: o.parent = bag
for o in list(sc.objects):
    if o.type == 'MESH' and o.parent is None and o.name.split('.')[0] in ('Bager',): o.parent = bag
def rot(p, a): return (p[0] * math.cos(a) - p[1] * math.sin(a), p[0] * math.sin(a) + p[1] * math.cos(a))
tb, ta, tk, sw = .5, -1.55, .9, .25
Aa = (1.35 + rot((5.3, .3), tb)[0], 1.22 + rot((5.3, .3), tb)[1]); fa = tb + ta
Kk = (Aa[0] + rot((2.7, 0), fa)[0], Aa[1] + rot((2.7, 0), fa)[1]); fk = fa + tk
lip = (Kk[0] + rot((-.09, -.99), fk)[0], Kk[1] + rot((-.09, -.99), fk)[1])
X = lip[0] * math.cos(sw) + .36 * math.sin(sw); Z = -lip[0] * math.sin(sw) + .36 * math.cos(sw)
LIPW = Vector((X, -Z, lip[1]))
bag.location = (-0.3 - LIPW.x, 0 - LIPW.y, 0.0); LIP = LIPW + bag.location
bag.keyframe_insert('location', frame=1); bag.keyframe_insert('location', frame=43)
bag.location = (bag.location.x + 300, bag.location.y, 0); bag.keyframe_insert('location', frame=44)
for fc in bag.animation_data.action.layers[0].strips[0].channelbags[0].fcurves if hasattr(bag.animation_data.action, 'layers') else bag.animation_data.action.fcurves:
    for kp in fc.keyframe_points: kp.interpolation = 'CONSTANT'
for o in sc.objects:
    if o.type == 'MESH' and o.parent is not None and o.parent.name.startswith(('Bager', 'BagerRoot')): pass

# ---------- animacija vode / palube / poplave
def key(o, path, idx, frame, val, interp='BEZIER'):
    setattr(o, path, val) if idx is None else o.__setattr__(path, o.__getattribute__(path))
def anim(o, attr, idx, pts):
    for f, v in pts:
        if idx is None: setattr(o, attr, v)
        else:
            vec = list(getattr(o, attr)); vec[idx] = v; setattr(o, attr, vec)
        o.keyframe_insert(attr, index=-1 if idx is None else idx, frame=f)
def water_top(f):  # razina vode u jami
    pts = [(1, -1.75), (46, -1.75), (95, -0.2), (170, 0.45), (240, 0.55)]
    for (f0, v0), (f1, v1) in zip(pts, pts[1:]):
        if f0 <= f <= f1: t = (f - f0) / (f1 - f0); t = t * t * (3 - 2 * t); return v0 + (v1 - v0) * t
    return pts[-1][1]
for f in range(1, 241, 4):
    lvl = water_top(f); h = max(lvl + 1.75, 0.01)
    pw.scale.z = h / 2; pw.location.z = -1.75 + h / 2; pw.keyframe_insert('scale', index=2, frame=f); pw.keyframe_insert('location', index=2, frame=f)
    deckg.location.z = max(0.0, lvl + 0.2); deckg.keyframe_insert('location', index=2, frame=f)
    deckg.scale = (1, 1, 1) if f >= 45 else (0.001, 0.001, 0.001); deckg.keyframe_insert('scale', frame=f)
    ft = 0.0 if f < 110 else (0.45 * min(1, (f - 110) / 100.0)); h2 = max(ft + 0.15, 0.001)
    fl.scale.z = h2 / 2; fl.location.z = -0.15 + h2 / 2; fl.keyframe_insert('scale', index=2, frame=f); fl.keyframe_insert('location', index=2, frame=f)

for fc in deckg.animation_data.action.layers[0].strips[0].channelbags[0].fcurves if hasattr(deckg.animation_data.action, 'layers') else deckg.animation_data.action.fcurves:
    if fc.data_path == 'scale':
        for kp in fc.keyframe_points: kp.interpolation = 'CONSTANT'
# ---------- nebo / svjetlo
w = bpy.data.worlds.new('S'); sc.world = w; w.use_nodes = True
sky = w.node_tree.nodes.new('ShaderNodeTexSky'); sky.sky_type = 'MULTIPLE_SCATTERING'; sky.sun_elevation = math.radians(40); sky.sun_rotation = math.radians(150)
if hasattr(sky, 'sun_disc'): sky.sun_disc = False
w.node_tree.links.new(sky.outputs['Color'], w.node_tree.nodes['Background'].inputs['Color']); w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.35
bpy.ops.object.light_add(type='SUN'); sun = bpy.context.object; sun.data.energy = 6.0; sun.data.angle = math.radians(2)
sun.rotation_euler = (math.radians(48), math.radians(-12), math.radians(-25))

# ---------- kamera: kadrovi + "whip" prijelazi
cd = bpy.data.cameras.new('Kam'); cd.lens = 32; cam = bpy.data.objects.new('Kam', cd); sc.collection.objects.link(cam); sc.camera = cam
cd.dof.use_dof = True; cd.dof.aperture_fstop = 8
tg = bpy.data.objects.new('Meta', None); sc.collection.objects.link(tg); cd.dof.focus_object = tg
random.seed(7)
c = cam.constraints.new('TRACK_TO'); c.target = tg; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'
L = LIP
import math as _m
def V(*a): return tuple(a)
def fcs(o):
    act = o.animation_data.action
    return act.layers[0].strips[0].channelbags[0].fcurves if hasattr(act, 'layers') else act.fcurves
def kf(f, p, t, lens=None, fstop=None):
    cam.location = p; tg.location = t; cam.keyframe_insert('location', frame=f); tg.keyframe_insert('location', frame=f)
    if lens: cd.lens = lens; cd.keyframe_insert('lens', frame=f)
    if fstop: cd.dof.aperture_fstop = fstop; cd.dof.keyframe_insert('aperture_fstop', frame=f)
def whip(f0, f1, pa, ta, pb, tb, la, lb, swing):
    """brz zamah: kamera i meta se tijekom prijelaza naglo ljuljaju u stranu (motion blur), meta brže od kamere"""
    fm = (f0 + f1) // 2
    mp = tuple((pa[i] + pb[i]) / 2 + swing[0][i] for i in range(3)); mt = tuple((ta[i] + tb[i]) / 2 + swing[1][i] for i in range(3))
    kf(fm, mp, mt, lens=(la + lb) / 2 * 0.8)
# kadrovi: (f0, f1, poz0, meta0, poz1, meta1, lens0, lens1, f/stop)
S1 = (1, 36, V(L.x - 3.4, L.y - 1.8, 0.45), V(L.x, L.y, L.z + 0.25), V(L.x + 1.1, L.y - 2.7, 1.2), V(L.x - 0.2, L.y + 0.2, L.z), 26, 22, 5.6)
S2 = (44, 78, V(-2.0, -10.0, 6.5), V(0, 0.5, 0.2), V(1.6, -5.2, 2.4), V(0, 0, 0.1), 30, 34, 8)
S3 = (86, 118, V(3.4, -3.6, 0.55), V(1.5, -0.9, 0.55), V(2.2, -2.9, 0.95), V(1.4, -0.9, 0.6), 42, 50, 3.2)
S4 = (126, 164, V(-5.5, -9.0, -0.2), V(-1.2, 0, -0.5), V(3.2, -9.0, 0.5), V(1.8, 0, -0.2), 36, 36, 8)
S5 = (172, 208, V(6.8, -6.2, 1.5), V(0, 0, 1.2), V(-6.7, -4.7, 2.7), V(0, 0, 1.2), 32, 30, 8)
S6 = (216, 240, V(-0.4, -4.6, 1.2), V(0, 0.2, 1.0), V(0.2, -2.0, 8.8), V(0, 0.3, 0.0), 30, 22, 8)
for (f0, f1, p0, t0, p1, t1, l0, l1, fs) in (S1, S2, S3, S4, S5, S6):
    kf(f0, p0, t0, l0, fs); kf(f1, p1, t1, l1, fs)
# orbita oko auta u 5. kadru (luk kroz 3 srednje točke)
for f, ang in ((181, 0.30), (190, 0.50), (199, 0.70)):
    u = (f - 172) / 36.0; r = 8.2; th = _m.radians(40 - 95 * u)
    kf(f, V(r * _m.sin(th) + 0.0, -r * _m.cos(th), 1.7 + 1.0 * u), V(0, 0, 1.2))
# zamasi (whip pans) – naizmjenično lijevo/desno, gore/dolje
whip(36, 44, S1[4], S1[5], S2[2], S2[3], 22, 30, (V(-6, 0, 1), V(8, 0, -2)))
whip(78, 86, S2[4], S2[5], S3[2], S3[3], 34, 52, (V(5, 0, -1), V(-9, 0, 1)))
whip(118, 126, S3[4], S3[5], S4[2], S4[3], 62, 36, (V(-5, 0, 2), V(8, 0, 0)))
whip(164, 172, S4[4], S4[5], S5[2], S5[3], 36, 32, (V(6, 0, 0), V(-8, 0, 1.5)))
whip(208, 216, S5[4], S5[5], S6[2], S6[3], 30, 30, (V(-4, 0, -2), V(6, 0, -1)))
# kamera iz ruke: sitni šum na poziciji i meti
for o, st in ((cam, 0.035), (tg, 0.05)):
    for fc in fcs(o):
        if fc.data_path == 'location':
            m = fc.modifiers.new('NOISE'); m.scale = 7.0; m.strength = st; m.phase = random.random() * 10
# lagani ulaz/izlaz tijekom zamaha (brzi sredina)
for o in (cam, tg):
    for fc in fcs(o):
        for kp in fc.keyframe_points: kp.interpolation = 'BEZIER'

# ---------- render
sc.render.engine = 'CYCLES'; sc.cycles.samples = SAMP; sc.cycles.use_denoising = True; sc.cycles.device = 'CPU'
sc.cycles.max_bounces = 6; sc.cycles.transmission_bounces = 6; sc.cycles.transparent_max_bounces = 8
sc.cycles.use_adaptive_sampling = True
sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = 0.6
sc.render.resolution_x, sc.render.resolution_y = W, H; sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'AgX'; sc.view_settings.exposure = -0.9; sc.view_settings.look = 'AgX - High Contrast'
sc.render.image_settings.file_format = 'PNG'
os.makedirs(OUT, exist_ok=True)
if '--save' in A: bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'uzorak.blend'))
for f in range(F0, F1 + 1):
    sc.frame_set(f); sc.render.filepath = os.path.join(OUT, f'f{f:04d}.png')
    if os.path.exists(sc.render.filepath): continue
    bpy.ops.render.render(write_still=True); print('FRAME', f, flush=True)
