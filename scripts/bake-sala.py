# Luz de la sala de Proyectos: monta la galería en Blender y guarda cada superficie ya iluminada.
# La página solo pega esas imágenes sobre planos CSS (components/sections/ProjectRoom), así que no calcula luces.
#
#   blender -b -P scripts/bake-sala.py -- <carpeta de salida> [pc|cel] [previa] [gpu] [caras separadas por coma]
#
# Las medidas están en «svh», las mismas de ProjectRoom.module.css: si cambian allí, hay que cambiarlas aquí.
# Después: node scripts/bake-sala.mjs <carpeta> (pasa los PNG a WebP y prepara los reflejos).
import bpy, sys, math, os
from mathutils import Vector

args = sys.argv[sys.argv.index('--') + 1:]
OUT = args[0]
KIND = args[1] if len(args) > 1 else 'pc'
PREVIEW = 'previa' in args
ONLY = next((a.split(',') for a in args[2:] if a not in ('previa', 'gpu')), None)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

ROOM = {
    'pc':  dict(D=165, W=135, H=100, pw=76, ph=62, at=18.15, y=12, bench=(15, 44, 12.5, 58), px=600),
    'cel': dict(D=84,  W=54,  H=80,  pw=55, ph=48, at=8.4,   y=11, bench=(11, 26, 10.5, 32), px=520),
}[KIND]
D, W, H = ROOM['D'], ROOM['W'], ROOM['H']
LEN = D * 1.5
PW, PH, AT, PY = ROOM['pw'], ROOM['ph'], ROOM['at'], ROOM['y']
POP = 3  # lo que el cuadro se separa de la pared
S = 0.036  # metros por svh: una sala de 3,6 m de alto
BW, BL, BH, BC = ROOM['bench']  # banco: ancho, largo, alto y distancia de su centro a la pared del fondo

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
P = lambda x, y, z: Vector((x * S, y * S, z * S))  # x derecha, y hacia el fondo (0 = pared del fondo), z arriba


# ── Materiales ────────────────────────────────────────────────────────────────
def material(name, color, rough=0.9, vary=0.0, scale=2.0, bump=0.0, color2=None, stretch=None):
    m = bpy.data.materials.new(name)
    if not m.node_tree: m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    bsdf = n.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = (*color, 1)
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Specular IOR Level'].default_value = 0.0 if not PREVIEW else 0.4
    if vary or bump:
        geo = n.new('ShaderNodeNewGeometry')
        mapping = n.new('ShaderNodeMapping'); l.new(geo.outputs['Position'], mapping.inputs['Vector'])
        if stretch: mapping.inputs['Scale'].default_value = stretch
        big = n.new('ShaderNodeTexNoise'); big.inputs['Scale'].default_value = scale; big.inputs['Detail'].default_value = 9; big.inputs['Roughness'].default_value = 0.62
        l.new(mapping.outputs['Vector'], big.inputs['Vector'])
        ramp = n.new('ShaderNodeValToRGB')
        ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = 0.3, 0.72
        dark = color2 or tuple(c * (1 - vary) for c in color)
        ramp.color_ramp.elements[0].color, ramp.color_ramp.elements[1].color = (*dark, 1), (*color, 1)
        l.new(big.outputs['Fac'], ramp.inputs['Fac']); l.new(ramp.outputs['Color'], bsdf.inputs['Base Color'])
        if bump:
            fine = n.new('ShaderNodeTexNoise'); fine.inputs['Scale'].default_value = 14; fine.inputs['Detail'].default_value = 8
            l.new(mapping.outputs['Vector'], fine.inputs['Vector'])
            b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = bump; b.inputs['Distance'].default_value = 0.01
            l.new(fine.outputs['Fac'], b.inputs['Height']); l.new(b.outputs['Normal'], bsdf.inputs['Normal'])
    return m

def glow(name, color, power):
    m = bpy.data.materials.new(name)
    if not m.node_tree: m.use_nodes = True
    n = m.node_tree.nodes; n.clear()
    e = n.new('ShaderNodeEmission'); e.inputs['Color'].default_value = (*color, 1); e.inputs['Strength'].default_value = power
    o = n.new('ShaderNodeOutputMaterial'); m.node_tree.links.new(e.outputs[0], o.inputs[0])
    return m

PLASTER = material('estuco', (0.60, 0.575, 0.54), vary=0.10, scale=1.1, bump=0.10)
CEIL = material('techo', (0.40, 0.385, 0.365), vary=0.06, scale=1.4, bump=0.05)
FLOOR = material('microcemento', (0.20, 0.188, 0.175), rough=0.16, vary=0.42, scale=0.9, bump=0.03)
JOINT = material('junta', (0.03, 0.028, 0.026))
BLACK = material('negro', (0.012, 0.012, 0.012))
WOOD = material('nogal', (0.23, 0.115, 0.055), rough=0.4, vary=0.0, scale=2.4, bump=0.12, color2=(0.075, 0.034, 0.016), stretch=(9, 0.55, 9))
SKY = glow('lucernario', (0.78, 0.89, 1.0), 1.5)
# lo que se ve por el vidrio es un cielo con nubes; la luz que da sigue siendo pareja
def sky():
    n, l = SKY.node_tree.nodes, SKY.node_tree.links
    even = next(x for x in n if x.type == 'EMISSION'); out = next(x for x in n if x.type == 'OUTPUT_MATERIAL')
    geo = n.new('ShaderNodeNewGeometry'); clouds = n.new('ShaderNodeTexNoise')
    clouds.inputs['Scale'].default_value = 0.85; clouds.inputs['Detail'].default_value = 7; clouds.inputs['Roughness'].default_value = 0.55; clouds.inputs['Distortion'].default_value = 0.4
    l.new(geo.outputs['Position'], clouds.inputs['Vector'])
    ramp = n.new('ShaderNodeValToRGB'); e = ramp.color_ramp.elements
    e[0].position, e[1].position = 0.38, 0.66
    e[0].color, e[1].color = (0.17, 0.33, 0.58, 1), (0.92, 0.94, 0.97, 1)
    l.new(clouds.outputs['Fac'], ramp.inputs['Fac'])
    seen = n.new('ShaderNodeEmission'); seen.inputs['Strength'].default_value = 1.05; l.new(ramp.outputs['Color'], seen.inputs['Color'])
    path = n.new('ShaderNodeLightPath'); pick = n.new('ShaderNodeMixShader')
    l.new(path.outputs['Is Camera Ray'], pick.inputs[0]); l.new(even.outputs[0], pick.inputs[1]); l.new(seen.outputs[0], pick.inputs[2]); l.new(pick.outputs[0], out.inputs[0])
sky()
LAMP = glow('lampara', (1.0, 0.80, 0.55), 30)
WASH = glow('bañador', (1.0, 0.84, 0.64), 34)

groups = {}
def box(name, a, b, mat, group):
    """Caja entre dos esquinas (svh)."""
    a, b = P(*a), P(*b)
    lo, hi = [min(p, q) for p, q in zip(a, b)], [max(p, q) for p, q in zip(a, b)]
    v = [(x, y, z) for x in (lo[0], hi[0]) for y in (lo[1], hi[1]) for z in (lo[2], hi[2])]
    f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.materials.append(mat); me.validate()
    o = bpy.data.objects.new(name, me); scene.collection.objects.link(o)
    groups.setdefault(group, []).append(o)
    return o

# ── Sala ──────────────────────────────────────────────────────────────────────
T = 4  # grosor de los muros
GAP = 1.5  # rendija negra entre pared y piso
for s, g in ((-1, 'izquierda'), (1, 'derecha')):
    box(g, (s * W / 2, 0, GAP), (s * (W / 2 + T), -LEN, H + 9), PLASTER, g)
    box(g + '_gap', (s * (W / 2 + 0.6), 0, 0), (s * (W / 2 + T), -LEN, GAP), BLACK, g)
box('fondo', (-W / 2 - T, 0, GAP), (W / 2 + T, T, H + 9), PLASTER, 'fondo')
box('fondo_gap', (-W / 2, 0.6, 0), (W / 2, T, GAP), BLACK, 'fondo')
box('atras', (-W / 2 - T, -LEN - T, 0), (W / 2 + T, -LEN, H + 9), PLASTER, 'atras')
box('piso', (-W / 2 - T, T, -T), (W / 2 + T, -LEN - T, 0), FLOOR, 'piso')
# juntas del piso: dan escala y profundidad
step = 41.25 if KIND == 'pc' else 21
y = step
while y < LEN:
    box('junta', (-W / 2, -y - 0.11, 0), (W / 2, -y + 0.11, 0.02), JOINT, 'piso'); y += step
for x in ((-W / 6, W / 6) if KIND == 'pc' else (0,)):
    box('junta', (x - 0.11, 0, 0), (x + 0.11, -LEN, 0.02), JOINT, 'piso')

# techo con un lucernario largo en el centro y una ranura de luz pegada a la pared del fondo
SW = W * 0.15            # medio ancho del lucernario
Y0, Y1 = -D * 0.16, -D * 1.02
SLOT = 3.2
box('techo_a', (-W / 2, -SLOT, H), (W / 2, Y0, H + 9), CEIL, 'techo')
box('techo_b', (-W / 2, Y0, H), (-SW, Y1, H + 9), CEIL, 'techo')
box('techo_c', (SW, Y0, H), (W / 2, Y1, H + 9), CEIL, 'techo')
box('techo_d', (-W / 2, Y1, H), (W / 2, -LEN, H + 9), CEIL, 'techo')
box('vidrio', (-SW, Y0, H + 8), (SW, Y1, H + 9), SKY, 'techo')
n = 5
for i in range(1, n):  # travesaños
    y = Y0 + (Y1 - Y0) * i / n
    box('travesaño', (-SW, y - 0.5, H + 3.5), (SW, y + 0.5, H + 8), BLACK, 'techo')
for x in (-SW, SW):  # marco fino
    box('marco', (x - 0.55, Y0, H - 0.04), (x + 0.55, Y1, H), BLACK, 'techo').visible_shadow = False
for y in (Y0, Y1):
    box('marco', (-SW - 0.55, y - 0.55, H - 0.04), (SW + 0.55, y + 0.55, H), BLACK, 'techo').visible_shadow = False
box('bañador', (-W / 2, -0.2, H + 7), (W / 2, -SLOT, H + 8), WASH, 'techo')

# cuadros: solo hacen sombra; la página pone encima la portada real
for s in (-1, 1):
    o = box('cuadro', (s * W / 2, -AT, H - PY), (s * (W / 2 - POP), -AT - PW, H - PY - PH), BLACK, 'cuadros')

# banco de nogal sobre un zócalo metido hacia dentro
box('banco', (-BW / 2, -BC + BL / 2, 3), (BW / 2, -BC - BL / 2, BH), WOOD, 'banco')
box('zocalo', (-BW / 2 + 1.5, -BC + BL / 2 - 2, 0), (BW / 2 - 1.5, -BC - BL / 2 + 2, 3), BLACK, 'banco_pie')


# ── Luces ─────────────────────────────────────────────────────────────────────
def spot(at, to, power, angle, soft, color, blend=0.75):
    d = bpy.data.lights.new('foco', 'SPOT'); d.energy = power; d.spot_size = math.radians(angle); d.spot_blend = blend
    d.shadow_soft_size = soft * S; d.color = color
    o = bpy.data.objects.new('foco', d); scene.collection.objects.link(o)
    o.location = P(*at); o.rotation_euler = (P(*to) - P(*at)).to_track_quat('-Z', 'Y').to_euler()
    return o

WARM = (1.0, 0.82, 0.60)
off = 40 if KIND == 'pc' else 13  # a qué distancia de la pared cuelgan los focos
cy, cz = -AT - PW / 2, H - PY - PH / 2
k = 1 if KIND == 'pc' else 0.4
for s in (-1, 1):
    for dy in (-0.27, 0.27):
        yy = cy + dy * PW
        x = s * (W / 2 - off)
        spot((x, yy, H - 0.6), (s * W / 2, cy + dy * PW * 0.7, cz - 1), 430 * k, 60, 1.6, WARM)
        lamp = bpy.data.meshes.new('lente'); r = 1.3
        ring = [P(x + r * math.cos(a), yy + r * math.sin(a), H - 0.06) for a in [i * math.tau / 24 for i in range(24)]]
        lamp.from_pydata([tuple(p) for p in ring], [], [tuple(range(24))]); lamp.materials.append(LAMP)
        o = bpy.data.objects.new('lente', lamp); scene.collection.objects.link(o); groups['techo'].append(o)
        o.visible_diffuse = o.visible_shadow = False
    # riel empotrado
    r = box('riel', (s * (W / 2 - off) - 1.9, cy - PW * 0.46, H - 0.05), (s * (W / 2 - off) + 1.9, cy + PW * 0.46, H), BLACK, 'techo')
    r.visible_shadow = False
# el banco y el piso del centro reciben un toque propio
spot((0, -BC, H - 1), (0, -BC, 0), 60 * k, 44, 3, WARM, 1)

# sol bajo que entra por el lucernario y cae al pie de la pared del fondo
sun = bpy.data.lights.new('sol', 'SUN'); sun.energy = 8; sun.angle = math.radians(1.3); sun.color = (1.0, 0.87, 0.70)
so = bpy.data.objects.new('sol', sun); scene.collection.objects.link(so)
so.rotation_euler = Vector((0.52, 0.55, -1.0) if KIND == 'pc' else (0.24, 0.42, -1.0)).to_track_quat('-Z', 'Y').to_euler()
for o in groups['techo']:
    if o.name.startswith('vidrio'): o.visible_shadow = False
world = bpy.data.worlds.new('w'); scene.world = world
if not world.node_tree: world.use_nodes = True
bg = world.node_tree.nodes.get('Background')
if bg: bg.inputs[1].default_value = 0

# ── Render ────────────────────────────────────────────────────────────────────
scene.render.engine = 'CYCLES'
c = scene.cycles
c.device = 'CPU'; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'
if 'gpu' in args:
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'CUDA'; prefs.get_devices_for_type('CUDA')
    for d in prefs.devices: d.use = d.type == 'CUDA'
    c.device = 'GPU'
c.samples = 24 if PREVIEW else 110
c.use_adaptive_sampling = True; c.adaptive_threshold = 0.015
c.max_bounces = 8; c.diffuse_bounces = 6; c.sample_clamp_indirect = 4; c.caustics_reflective = c.caustics_refractive = False
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.view_settings.exposure = 0.35
scene.render.image_settings.file_format = 'PNG'
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); scene.collection.objects.link(co); scene.camera = co
cam.clip_end = 100; cam.clip_start = 0.001

def shoot(name, w, h):
    scene.render.resolution_x, scene.render.resolution_y = round(w), round(h)
    scene.render.filepath = os.path.join(OUT, f'{KIND}_{name}.png')
    bpy.ops.render.render(write_still=True)
    print('LISTO', name, round(w), round(h), flush=True)

# las portadas de verdad: lo que rebotan (sobre todo la blanca) ilumina el resto de la sala
for s, pid in ((-1, 'batmon-crowd'), (1, 'micelio')):
    m = bpy.data.materials.new(pid)
    if not m.node_tree: m.use_nodes = True
    t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{ROOT}/public/proyectos/{pid}/mural.webp')
    m.node_tree.links.new(t.outputs[0], m.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
    x = s * (W / 2 - POP - 0.1); y0, y1 = (-AT - PW, -AT) if s < 0 else (-AT, -AT - PW)
    me = bpy.data.meshes.new(pid)
    me.from_pydata([tuple(P(x, y0, H - PY - PH)), tuple(P(x, y1, H - PY - PH)), tuple(P(x, y1, H - PY)), tuple(P(x, y0, H - PY))], [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new(); a = (1 - PH / PW) / 2
    for i, q in enumerate(((0, a), (1, a), (1, 1 - a), (0, 1 - a))): uv.data[i].uv = q
    me.materials.append(m); o = bpy.data.objects.new(pid, me); scene.collection.objects.link(o); groups['cuadros'].append(o)

if PREVIEW:  # la sala como se verá
    co.location = P(0, -D, H / 2); co.rotation_euler = (math.pi / 2, 0, 0)
    cam.sensor_fit = 'VERTICAL'; cam.angle = 2 * math.atan((50 if KIND == 'pc' else 50) / (D / 2))
    shoot('previa', 800 if KIND == 'pc' else 360, 450 if KIND == 'pc' else 720)
    sys.exit()

# Cada superficie se fotografía de frente, sin perspectiva, con lo demás invisible para la cámara
# (pero dando su luz y su sombra).
cam.type = 'ORTHO'; cam.sensor_fit = 'HORIZONTAL'
px = ROOM['px'] / H  # píxeles por svh
FACES = {
    # nombre: (grupos, centro, hacia dónde mira, arriba, ancho, alto, escala)
    'izquierda': (['izquierda'], (-W / 2 + 0.5, -LEN / 2, H / 2), (-1, 0, 0), LEN, H, 1),
    'derecha':   (['derecha'], (W / 2 - 0.5, -LEN / 2, H / 2), (1, 0, 0), LEN, H, 1),
    'fondo':     (['fondo'], (0, -0.5, H / 2), (0, 1, 0), W, H, 0.8),
    'piso':      (['piso'], (0, -LEN / 2, 1), (0, 0, -1), W, LEN, 0.75),
    'techo':     (['techo'], (0, -LEN / 2, H - 1), (0, 0, 1), W, LEN, 0.6),
    'banco_arriba': (['banco'], (0, -BC, BH + 1), (0, 0, -1), BW, BL, 1.4),
    'banco_frente': (['banco', 'banco_pie'], (0, -BC - BL / 2 - 1, BH / 2), (0, 1, 0), BW, BH, 1.4),
    'banco_lado':   (['banco', 'banco_pie'], (BW / 2 + 1, -BC, BH / 2), (-1, 0, 0), BL, BH, 1.4),
}
for name, (show, at, look, w, h, k) in FACES.items():
    if ONLY and name not in ONLY: continue
    for g, objs in groups.items():
        for o in objs: o.visible_camera = g in show
    cam.ortho_scale = max(w, h) * S if w >= h else w * S
    co.location = P(*at)
    look = Vector(look)
    if look.z:  # piso y techo: el fondo de la sala queda arriba en la imagen
        co.rotation_euler = (0, 0, 0) if look.z < 0 else (math.pi, 0, 0)
    else:
        co.rotation_euler = look.to_track_quat('-Z', 'Y').to_euler()
    scene.render.film_transparent = name.startswith('banco')
    shoot(name, w * px * k, h * px * k)
