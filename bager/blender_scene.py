"""Sastavlja Blender scenu bagera iz bager.glb, sprema bager.blend i (opcionalno) renderira sliku.
Pokretanje:  blender -b -P blender_scene.py -- [--render] [--samples 64]
ili s pip paketom:  python blender_scene.py --render
"""
import bpy, sys, os, math, random
from mathutils import Vector

here = os.path.dirname(os.path.abspath(__file__))
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
do_render = '--render' in argv
samples = int(argv[argv.index('--samples') + 1]) if '--samples' in argv else 64

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

# --- uvoz modela
bpy.ops.import_scene.gltf(filepath=os.path.join(here, 'bager.glb'))
meshes = [o for o in sc.objects if o.type == 'MESH']
for o in meshes:
    for p in o.data.polygons: p.use_smooth = True
# materijali: staklo prozirno, laka sjajna
for m in bpy.data.materials:
    if not m.use_nodes: continue
    bsdf = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if bsdf and bsdf.inputs['Alpha'].default_value < 0.5:
        bsdf.inputs['Alpha'].default_value = 0.12
        bsdf.inputs['Roughness'].default_value = 0.02
        try: bsdf.inputs['IOR'].default_value = 1.45
        except Exception: pass

# --- tlo
bpy.ops.mesh.primitive_plane_add(size=300, location=(0, 0, -0.002)); ground = bpy.context.object; ground.name = 'Tlo'
gm = bpy.data.materials.new('Zemlja'); gm.use_nodes = True; nt = gm.node_tree; b = nt.nodes['Principled BSDF']
tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (0.6, 0.6, 0.6)
n1 = nt.nodes.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 3; n1.inputs['Detail'].default_value = 12
n2 = nt.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 60; n2.inputs['Detail'].default_value = 8
ramp = nt.nodes.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].color = (0.16, 0.10, 0.055, 1); ramp.color_ramp.elements[1].color = (0.45, 0.33, 0.20, 1)
mix = nt.nodes.new('ShaderNodeMath'); mix.operation = 'MULTIPLY_ADD'; mix.inputs[1].default_value = 0.5; 
bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.25
nt.links.new(tc.outputs['Object'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], n1.inputs['Vector']); nt.links.new(mp.outputs['Vector'], n2.inputs['Vector'])
nt.links.new(n1.outputs['Fac'], ramp.inputs['Fac']); nt.links.new(ramp.outputs['Color'], b.inputs['Base Color'])
nt.links.new(n2.outputs['Fac'], bump.inputs['Height']); nt.links.new(bump.outputs['Normal'], b.inputs['Normal']); b.inputs['Roughness'].default_value = 0.95
ground.data.materials.append(gm)

def mound(cx, cy, radius, height, seed):
    random.seed(seed); ph = random.random() * 10
    n = 140; size = radius * 2.6
    verts, faces = [], []
    for j in range(n + 1):
        for i in range(n + 1):
            x = (i / n - 0.5) * size; y = (j / n - 0.5) * size
            d = math.hypot(x, y * 1.05) / radius
            z = 0
            if d < 1:
                bump_ = 0.75 + 0.25 * math.sin(x * 2.3 + ph) * math.cos(y * 2.9 - ph) + 0.12 * math.sin(x * 7 + y * 5)
                z = max(0, 1 - d * d) ** 0.8 * height * bump_
            else: z = -0.25
            verts.append((x, y, z))
    for j in range(n):
        for i in range(n):
            a = j * (n + 1) + i; faces.append((a, a + 1, a + n + 2, a + n + 1))
    me = bpy.data.meshes.new('mound'); me.from_pydata(verts, [], faces); me.update()
    ob = bpy.data.objects.new('Hrpa', me); ob.location = (cx, cy, 0); sc.collection.objects.link(ob)
    for p in me.polygons: p.use_smooth = True
    sm = bpy.data.materials.new('Hrpa'); sm.use_nodes = True; bs = sm.node_tree.nodes['Principled BSDF']
    nz = sm.node_tree.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 8; nz.inputs['Detail'].default_value = 14
    rp = sm.node_tree.nodes.new('ShaderNodeValToRGB'); rp.color_ramp.elements[0].color = (0.12, 0.07, 0.04, 1); rp.color_ramp.elements[1].color = (0.38, 0.26, 0.15, 1)
    sm.node_tree.links.new(nz.outputs['Fac'], rp.inputs['Fac']); sm.node_tree.links.new(rp.outputs['Color'], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = 1
    ob.data.materials.append(sm)
    return ob
mound(8.4, 0, 2.7, 1.05, 1)
mound(1.6, -6.6, 1.9, 0.4, 2)

# --- nebo i svjetlo
w = bpy.data.worlds.new('Svijet'); sc.world = w; w.use_nodes = True
sky = w.node_tree.nodes.new('ShaderNodeTexSky'); sky.sky_type = 'MULTIPLE_SCATTERING' if "MULTIPLE_SCATTERING" in [e.identifier for e in sky.bl_rna.properties["sky_type"].enum_items] else "NISHITA"; sky.sun_elevation = math.radians(38); sky.sun_rotation = math.radians(-40); sky.air_density = 1.0
if hasattr(sky, 'sun_disc'): sky.sun_disc = False
w.node_tree.links.new(sky.outputs['Color'], w.node_tree.nodes['Background'].inputs['Color']); w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.35
bpy.ops.object.light_add(type='SUN'); sun = bpy.context.object; sun.data.energy = 6.0; sun.data.angle = math.radians(1.5)
sun.rotation_euler = (math.radians(52), math.radians(8), math.radians(-48))

# --- kamera
cam_d = bpy.data.cameras.new('Kamera'); cam_d.lens = 38; cam_d.dof.use_dof = True; cam_d.dof.aperture_fstop = 11
cam = bpy.data.objects.new('Kamera', cam_d); sc.collection.objects.link(cam); sc.camera = cam
cam.location = (15.5, -13.5, 5.2)
tgt = bpy.data.objects.new('Meta', None); tgt.location = (3.6, 0.0, 1.5); sc.collection.objects.link(tgt)
cam_d.dof.focus_object = tgt
tc_ = cam.constraints.new('TRACK_TO'); tc_.target = tgt; tc_.track_axis = 'TRACK_NEGATIVE_Z'; tc_.up_axis = 'UP_Y'

# --- render
sc.render.engine = 'CYCLES'; sc.cycles.samples = samples; sc.cycles.use_denoising = True; sc.cycles.device = 'CPU'
sc.render.resolution_x, sc.render.resolution_y = 1600, 900
sc.view_settings.view_transform = 'AgX'; sc.view_settings.exposure = -0.6
sc.view_settings.look = 'AgX - Medium High Contrast'
sc.render.filepath = os.path.join(here, 'bager_render.png')
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(here, 'bager.blend'))
if do_render:
    bpy.ops.render.render(write_still=True)
    print('RENDER_DONE', sc.render.filepath)
