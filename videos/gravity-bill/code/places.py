"""Realistic places for the gravity video, built and lit in Blender (pip package bpy).
Usage: python places.py room|window|street|moon|ropes OUT.png [scale%] [samples]   (TALL=1 for 1080x1920)
Real perspective and proportions, drawn in Stiko's own style: flat color, one hard shadow, black outline.
Writes the passes OUT-flat, OUT-sun, OUT-near and OUT-far.png, joined by ink.py.
Characters are drawn on top later; a hidden stand-in casts Stiko's real shadow here."""
import bpy, os, sys, math, random, json
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view as w2c
which, out = sys.argv[1], sys.argv[2]
WINDOW = which == 'window'
if WINDOW: which = 'room'
TALL = os.environ.get('TALL') == '1'
scale = int(sys.argv[3]) if len(sys.argv) > 3 else 100
samples = int(sys.argv[4]) if len(sys.argv) > 4 else 96
random.seed(4)
MID = True
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
try: bpy.ops.preferences.addon_enable(module='cycles')
except Exception as e: print('addon', e)
sc.render.engine = 'CYCLES'
cy = sc.cycles
cy.samples = samples; cy.use_adaptive_sampling = True; cy.adaptive_threshold = 0.03
cy.use_denoising = True; cy.max_bounces = 7; cy.volume_bounces = 0
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = (1080, 1920, scale) if TALL else (1920, 1080, scale)
sc.render.filepath = out
sc.view_settings.view_transform = 'AgX'
try: sc.view_settings.look = 'AgX - Medium High Contrast'
except Exception as e: print('look', e)

def hexc(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)

def mat(name, col, rough=.6, metal=0, bump=0, bscale=30, vary=.0, vscale=3, stretch=(1, 1, 1), emit=None, estr=0, trans=0, sheen=0, sss=0, coat=0):
    m = bpy.data.materials.get(name)
    if m: return m
    if MID: bump = 0; vary = 0; rough = max(rough, .35)
    m = bpy.data.materials.new(name); m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']
    b.inputs['Base Color'].default_value = hexc(col); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Transmission Weight'].default_value = trans; b.inputs['Sheen Weight'].default_value = sheen
    b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Coat Weight'].default_value = coat
    if emit: b.inputs['Emission Color'].default_value = hexc(emit); b.inputs['Emission Strength'].default_value = estr
    if bump or vary:
        tc = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch
        l.new(tc.outputs['Object'], mp.inputs[0])
    if bump:
        t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = bscale; t.inputs['Detail'].default_value = 8
        u = n.new('ShaderNodeBump'); u.inputs['Strength'].default_value = bump; u.inputs['Distance'].default_value = .02
        l.new(mp.outputs[0], t.inputs['Vector']); l.new(t.outputs[0], u.inputs['Height']); l.new(u.outputs[0], b.inputs['Normal'])
    if vary:
        t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = vscale; t.inputs['Detail'].default_value = 6
        r = n.new('ShaderNodeValToRGB'); c = hexc(col)
        r.color_ramp.elements[0].position = .3; r.color_ramp.elements[1].position = .7
        r.color_ramp.elements[0].color = tuple(x * (1 - vary) for x in c[:3]) + (1,); r.color_ramp.elements[1].color = tuple(min(1, x * (1 + vary)) for x in c[:3]) + (1,)
        l.new(mp.outputs[0], t.inputs['Vector']); l.new(t.outputs[0], r.inputs[0]); l.new(r.outputs[0], b.inputs['Base Color'])
    return m

def fin(o, m, bev=0, smooth=False, sub=0):
    if m: o.data.materials.append(m)
    if bev:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 3
    if sub:
        s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = sub
    if smooth or bev:
        for p in o.data.polygons: p.use_smooth = smooth
    return o
def box(c, s, m, bev=0, rot=(0, 0, 0)):  # built directly: far faster than bpy.ops in big scenes
    V = [(x * s[0] / 2, y * s[1] / 2, z * s[2] / 2) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
    me = bpy.data.meshes.new('box'); me.from_pydata(V, [], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)])
    o = bpy.data.objects.new('box', me); o.location = c; o.rotation_euler = rot; sc.collection.objects.link(o); return fin(o, m, bev)
def cyl(c, r, h, m, rot=(0, 0, 0), r2=None, v=32):
    bpy.ops.mesh.primitive_cone_add(vertices=v, radius1=r, radius2=r if r2 is None else r2, depth=h, location=c, rotation=rot); return fin(bpy.context.object, m, 0, True)
def ball(c, r, m, s=(1, 1, 1), rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=r, location=c, rotation=rot); o = bpy.context.object; o.scale = s; return fin(o, m, 0, True)
def grid(c, sx, sy, n, m, f, sub=1):
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=n, y_subdivisions=n, size=1, location=c); o = bpy.context.object
    for v in o.data.vertices:
        x, y = v.co.x * sx, v.co.y * sy; v.co = f(x, y)
    return fin(o, m, 0, True, sub)
def tube(pts, r, m):
    c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 6
    s = c.splines.new('POLY'); s.points.add(len(pts) - 1)
    for p, q in zip(s.points, pts): p.co = (*q, 1)
    o = bpy.data.objects.new('t', c); sc.collection.objects.link(o); c.materials.append(m); return o
def light(kind, loc, energy, col, look=None, size=1, **k):
    d = bpy.data.lights.new('l', kind); d.energy = energy; d.color = hexc(col)[:3]
    if kind == 'AREA': d.size = size
    if kind == 'SUN': d.angle = math.radians(size)
    o = bpy.data.objects.new('l', d); sc.collection.objects.link(o); o.location = loc
    if look: o.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    return o
def cam(loc, look, lens, roll=0, fstop=None, focus=5):
    d = bpy.data.cameras.new('c'); d.lens = lens; o = bpy.data.objects.new('c', d); sc.collection.objects.link(o); o.location = loc
    q = (Vector(look) - Vector(loc)).to_track_quat('-Z', 'Y'); o.rotation_euler = q.to_euler()
    if roll: o.rotation_euler.rotate_axis('Z', math.radians(roll))
    if fstop: d.dof.use_dof = True; d.dof.aperture_fstop = fstop; d.dof.focus_distance = focus
    d.clip_end = 5000; sc.camera = o; return o
def world(top, bottom, strength=1, stars=False):
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; n, l = w.node_tree.nodes, w.node_tree.links
    tc = n.new('ShaderNodeTexCoord'); sp = n.new('ShaderNodeSeparateXYZ'); r = n.new('ShaderNodeValToRGB')
    l.new(tc.outputs['Generated'], sp.inputs[0]); l.new(sp.outputs['Z'], r.inputs[0])
    r.color_ramp.elements[0].color = hexc(bottom); r.color_ramp.elements[1].color = hexc(top); r.color_ramp.elements[1].position = .55
    l.new(r.outputs[0], n['Background'].inputs[0]); n['Background'].inputs[1].default_value = strength
    return n, l, tc, r
def ghost(o):  # casts shadows, never seen
    o.visible_camera = False; o.visible_glossy = False; return o
def duck(c, s, rot=0):
    y = mat('duck', '#FFC400', .28, sss=.15, coat=.6); k = mat('eye', '#0A0A0A', .1); q = mat('beak', '#D9601A', .35)
    e = bpy.data.objects.new('duck', None); sc.collection.objects.link(e)
    P = [ball((0, 0, 0), .5, y, (1.15, .85, .68)), ball((-.52, 0, .2), .2, y, (1, .8, .75), (0, .7, 0)), ball((.36, 0, .58), .33, y), ball((.68, 0, .52), .15, q, (1.1, 1, .38)),
         ball((-.05, .4, .08), .26, y, (1.2, .3, .65)), ball((-.05, -.4, .08), .26, y, (1.2, .3, .65)), ball((.56, -.2, .68), .05, k), ball((.56, .2, .68), .05, k)]
    for o in P: o.parent = e
    e.location = c; e.scale = (s, s, s); e.rotation_euler = (0, 0, rot); return e
marks = {}

if which == 'room':
    wall = mat('wall', '#93A8A3', .9, bump=.12, bscale=60, vary=.05); white = mat('white', '#D8D4CC', .6)
    floor = mat('floor', '#A8744C', .38, bump=.12, bscale=14, vary=.35, vscale=5, stretch=(1, 9, 1)); wood = mat('wood', '#8A5636', .42, vary=.3, vscale=6, stretch=(1, 1, 8), bump=.08)
    for i in range(26):  # floor boards
        box((-2.9 + i * .235, 0, -.02 + random.random() * .002), (.23, 6.4, .04), floor, .004)
    box((0, 3.05, 1.45), (6, .1, 2.9), wall); box((-3.05, 0, 1.45), (.1, 6.2, 2.9), wall); box((0, 0, 2.95), (6.2, 6.3, .1), mat('ceil', '#CFCAC0', .95, bump=.05, bscale=80))
    for a, b in (((3.05, -1.9, 1.45), (.1, 2.4, 2.9)), ((3.05, 2.35, 1.45), (.1, 1.5, 2.9)), ((3.05, .45, .4), (.1, 2.4, .8)), ((3.05, .45, 2.65), (.1, 2.4, .6))): box(a, b, wall)
    box((0, 2.98, .06), (6, .03, .12), white, .005); box((-2.98, 0, .06), (.03, 6, .12), white, .005); box((0, 2.97, 2.86), (6, .06, .08), white, .01)
    for y in (-.72, .45, 1.6): box((3.03, y, 1.58), (.07, .06, 1.56), white, .008)
    for z in (.82, 1.58, 2.33): box((3.03, .45, z), (.07, 2.36, .06), white, .008)
    cur = mat('curt', '#B8694B', .9, sheen=.4, bump=.1, bscale=200)
    for y0, w in ((-1.15, .62), (2.02, .62)):
        grid((2.86, y0, 1.42), w, 2.5, 60, cur, lambda x, y: Vector((.055 * math.sin(x * 62) + .015 * math.sin(x * 23 + y), x, y)))
    tube([(2.86, -1.6, 2.7), (2.86, 2.5, 2.7)], .015, mat('steel', '#55504A', .35, 1))
    # bed
    bx, by = -.95, 1.75
    box((bx, by, .2), (1.9, 2.2, .22), wood, .02); box((bx, 2.92, .72), (2.0, .08, 1.2), mat('head', '#5B6B78', .9, sheen=.5, bump=.15, bscale=220), .04); box((bx, by, .42), (1.8, 2.1, .26), mat('matt', '#D5CFC4', .9), .08)
    from mathutils import noise
    duv = mat('duvet', '#3F6C80', .95, sheen=.4, bump=.12, bscale=260); sh = mat('sheet', '#D9D5CC', .95, sheen=.3, bump=.1, bscale=260)
    def cloth(x, y, amp=.05):
        n = noise.noise(Vector((x * 2.2, y * 1.7, 3))) * amp + abs(noise.noise(Vector((x * 5 + y * 3, y * 2.5, 9)))) * amp * .9
        d = max(0, abs(x) - .93); return Vector((x - math.copysign(d * .8, x), y, .1 + n - d * 1.15))
    grid((bx, 1.35, .55), 2.7, 1.55, 110, duv, cloth); grid((bx + .1, 1.98, .60), 2.3, .42, 80, sh, lambda x, y: cloth(x, y, .035) + Vector((0, 0, .02)))
    for px, r in ((-.46, .1), (.44, -.12)):
        o = ball((bx + px, 2.5, .72), .4, sh, (1, .62, .3), (.25, 0, r)); d = o.modifiers.new('d', 'DISPLACE'); t = bpy.data.textures.new('c', 'CLOUDS'); t.noise_scale = .35; d.texture = t; d.strength = .1
    box((.42, 2.7, .28), (.5, .45, .55), wood, .015); box((.42, 2.47, .36), (.42, .02, .2), mat('wood2', '#6B4630', .4, vary=.3, vscale=6, stretch=(8, 1, 1)), .006)
    cyl((.42, 2.7, .68), .05, .26, mat('brass', '#8A6A3A', .3, 1)); cyl((.42, 2.7, .92), .15, .22, mat('shade', '#CDB999', .9, emit='#FFC98A', estr=.7), r2=.1)
    box((1.6, 2.93, .95), (1.1, .3, .03), wood, .006)
    for i in range(9): h = .2 + random.random() * .1; box((1.2 + i * .06, 2.9, .97 + h / 2), (.045, .18, h), mat('bk%d' % (i % 5), ['#6B2F2A', '#2F4858', '#8A7B52', '#3D4A3A', '#A89F8E'][i % 5], .8), .004)
    cyl((1.98, 2.9, 1.05), .07, .15, mat('pot', '#9A5B3E', .8), r2=.085)
    leaf = mat('leaf', '#3F5A34', .5, sss=.05)
    for i in range(26):
        a = random.random() * 6.28; e = .4 + random.random() * .8; ball((1.98 + .1 * math.cos(a) * e, 2.9 + .08 * math.sin(a) * e, 1.2 + random.random() * .22), .075, leaf, (.35, 1, .06), (random.random(), random.random(), a))
    for x, z, w, h, c in ((-1.4, 1.95, .5, .68, '#4F6470'), (-.6, 1.95, .5, .68, '#A4866A')):
        box((x, 2.975, z), (w, .03, h), mat('fr', '#26221F', .4), .006); box((x, 2.955, z), (w - .08, .01, h - .08), mat('mat', '#DEDAD0', .9)); box((x, 2.948, z), (w - .24, .008, h - .26), mat('art' + c, c, .8, vary=.5, vscale=5))
    grid((.7, .2, .012), 2.6, 1.8, 90, mat('rug', '#C9A66B', 1, sheen=.6, bump=.6, bscale=120, vary=.25, vscale=8), lambda x, y: Vector((x, y, .008 * noise.noise(Vector((x * 9, y * 9, 0))) + .008)))
    cyl((.9, .6, 2.83), .2, .1, mat('lampw', '#DAD5CB', .5, emit='#FFE8C8', estr=.15))
    duck((1.35, .7, 1.55), .3, -.5)
    # the stand-in on the ceiling (Stiko is upside down there)
    sx, sy = .1, .9
    for c, r, s in (((sx, sy, 1.93), .24, (1, 1, 1)), ((sx, sy, 2.3), .17, (1, .7, 1.4)), ((sx, sy, 2.7), .13, (1, .7, 1.7))): ghost(ball(c, r, wall, s))
    marks = {'feet': (sx, sy, 2.9), 'head': (sx, sy, 1.69), 'cat': (1.75, .2, .02)}
    world('#9DB7CC', '#C9C2B4', 1.6); light('SUN', (8, -1.6, 5.2), 13, '#FFCF94', (0, 1.4, .3), 1.0); sc.view_settings.exposure = .55
    a = light('AREA', (3.3, .45, 1.6), 70, '#DCEBFF', (0, .6, 1.2), 2); a.data.size = 2.2; light('AREA', (0, -2.9, 2.2), 26, '#FFF1E0', (0, 2, 1.2), 3)
    # sun shafts in the dusty air
    v = bpy.data.materials.new('air'); v.use_nodes = True; nn = v.node_tree.nodes; nn.remove(nn['Principled BSDF']); s = nn.new('ShaderNodeVolumeScatter'); s.inputs['Density'].default_value = .03; s.inputs['Anisotropy'].default_value = .4
    v.node_tree.links.new(s.outputs[0], nn['Material Output'].inputs['Volume']); box((0, 0, 1.45), (5.98, 6.1, 2.88), v)
    cam((-2.75, -1.1, 1.5), (3, .45, 1.55), 26) if WINDOW else cam((.35, -2.95, 1.45), (-.25 if TALL else .12, 2, 1.42), 21)

if which == 'street':
    # Sky with clouds; the camera is rolled over, so the sky becomes the drop below.
    n, l, tc, r = world('#0F3E86', '#C9DCEB', 1.0)
    r.color_ramp.elements.new(.22).color = hexc('#4E8CC9')
    nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 3.2; nz.inputs['Detail'].default_value = 12; nz.inputs['Roughness'].default_value = .58
    mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 1, 2.6); mp.inputs['Location'].default_value = (.4, .1, .35); l.new(tc.outputs['Generated'], mp.inputs[0]); l.new(mp.outputs[0], nz.inputs['Vector'])
    cr = n.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position = .53; cr.color_ramp.elements[1].position = .6; l.new(nz.outputs[0], cr.inputs[0])
    mx = n.new('ShaderNodeMixRGB'); l.new(cr.outputs[0], mx.inputs[0]); l.new(r.outputs[0], mx.inputs[1]); mx.inputs[2].default_value = hexc('#F3F1EC'); l.new(mx.outputs[0], n['Background'].inputs[0])
    asph = mat('asph', '#3B3A39', .85, bump=.5, bscale=260, vary=.25, vscale=1.5); pave = mat('pave', '#9A8F80', .85, bump=.2, bscale=60, vary=.15); lineM = mat('line', '#CFC9BC', .7, vary=.2, vscale=20)
    box((0, 60, -.05), (9, 180, .1), asph)
    for s in (-1, 1): box((s * 7.4, 60, .04), (5.8, 180, .22), pave, .02); box((s * 4.4, 60, .08), (.2, 180, .2), mat('kerb', '#B8AFA0', .8))
    for i in range(40): box((0, -20 + i * 4, .006), (.16, 1.9, .012), lineM)
    glass = mat('glass', '#34505F', .06, metal=.0, coat=1); fr = mat('frame', '#4A4038', .5); lit = mat('warm', '#3A2A18', .3, emit='#FFC27A', estr=.9); ac = mat('ac', '#C8C4BB', .6); dark = mat('dark', '#4B5661', .5)
    walls = [mat('w%d' % i, c, .9, bump=.25, bscale=40, vary=.12, vscale=.8) for i, c in enumerate(['#CDA877', '#B4684C', '#DCCBAA', '#6B8C90', '#C98F6A'])]
    # one window, copied everywhere
    def mesh_of(o): bpy.ops.object.convert(target='MESH') if o.modifiers else None; return o.data
    base = {}
    for k, o in (('g', box((0, 0, -50), (.12, 1.1, 1.4), glass)), ('l', box((0, 0, -50), (.12, 1.1, 1.4), lit)), ('f', box((0, 0, -50), (.2, 1.3, .1), fr)), ('s', box((0, 0, -50), (.42, 1.5, .1), pave)), ('m', box((0, 0, -50), (.18, .06, 1.4), fr)), ('a', box((0, 0, -50), (.4, .8, .55), ac, .03)), ('b', box((0, 0, -50), (1.0, 2.2, .14), pave)), ('r', box((0, 0, -50), (.06, 2.2, .85), dark))): base[k] = o.data
    def put(k, x, y, z):
        o = bpy.data.objects.new(k, base[k]); o.location = (x, y, z); sc.collection.objects.link(o)
    for s in (-1, 1):
        y = -4
        while y < 130:
            d = random.choice([9, 11, 13]); h = random.choice([3, 4, 4, 5, 6]) * 3.3 + 1.2; w = walls[random.randrange(5)]; off = random.random() * .8
            fx = 10.4 + off; box((s * (fx + 5), y + d / 2, h / 2), (10, d - .15, h), w, .03); box((s * (fx + 5), y + d / 2, h + .35), (10.3, d, .7), w, .03)
            nf = int((h - 1) / 3.3); nw = int(d / 2.5)
            for f in range(nf):
                for i in range(nw):
                    wy = y + (i + .5) * d / nw; z = 2.1 + f * 3.3; X = s * (fx - .02)
                    put('l' if random.random() < .08 else 'g', X, wy, z); put('f', X, wy, z + .72); put('s', X, wy, z - .76); put('m', X, wy, z)
                    if f and (i + f) % 3 == 0 and off > .3: put('b', s * (fx - .45), wy, z - .9); put('r', s * (fx - .93), wy, z - .45)
                    elif f and random.random() < .22: put('a', s * (fx - .2), wy + .2, z - 1.15)
            y += d
    steel = mat('pole', '#565B5E', .4, .8)
    def lamp(x, y, s):
        tube([(x, y, 0), (x, y, 6.2)] + [(x + s * (1.4 - 1.4 * math.cos(t * .26)), y, 6.2 + 1.0 * math.sin(t * .26)) for t in range(1, 7)], .1, steel); cyl((x, y, .4), .15, .8, steel, r2=.1); box((x + s * 1.75, y, 7.18), (.9, .3, .12), dark, .04)
    for i in range(6): lamp(-4.9, 16 + i * 18, 1); lamp(4.9, 25 + i * 18, -1)
    lamp(-.9, 7.2, 1)
    trunk = mat('trunk', '#6E5842', .95, bump=.9, bscale=18, stretch=(1, 1, 4)); fr2 = mat('frond', '#5F7F45', .6, vary=.3, vscale=4)
    fm = []
    for k in range(3):
        V, Fc = [], []; L = 2.6
        for i in range(34):
            t = i / 33; x = t * L * .95; z = .55 * math.sin(t * 2.0) * 1.1 - 1.5 * t ** 2.4; w = (.55 * math.sin(math.pi * min(1, t * .9 + .12)) + .08)
            for sd in (-1, 1):
                b = len(V); V += [(x, 0, z), (x + .17, 0, z), (x + .3 + random.random() * .06, sd * w, z - .22 - random.random() * .1)]; Fc.append((b, b + 1, b + 2))
        me = bpy.data.meshes.new('fr'); me.from_pydata(V, [], Fc); me.materials.append(fr2); fm.append(me)
    for i in range(8):
        for s in (-1, 1):
            x, y, h = s * 5.6, 12 + i * 13 + (s + 1) * 3, 5 + random.random() * 2; cyl((x, y, h / 2), .2, h, trunk, r2=.15, v=14)
            for k in range(30):
                o = bpy.data.objects.new('f', fm[k % 3]); o.location = (x, y, h); o.rotation_euler = (0, -.55 + (k % 5) * .28, k * 2.4); sc.collection.objects.link(o)
    def car(x, y, c):
        p = mat('car' + c, c, .25, .3, coat=1); body = box((x, y, .62), (1.75, 4.2, .6), p, .16); cab = box((x, y - .15, 1.12), (1.5, 2.2, .55), glass, .2); box((x, y - .15, 1.4), (1.36, 1.7, .07), p, .03)
        for a in (-1, 1):
            for b in (-1.3, 1.3): cyl((x + a * .8, y + b, .34), .34, .22, dark, (0, math.pi / 2, 0)); cyl((x + a * .92, y + b, .34), .2, .02, ac, (0, math.pi / 2, 0))
            box((x + a * .62, y - 2.1, .72), (.34, .05, .14), mat('tail', '#7A1512', .2, emit='#FF2A1C', estr=.6), .02)
    for i, (x, y) in enumerate(((3.45, 13), (3.45, 19), (-3.45, 23), (3.45, 31), (-3.45, 38), (-3.45, 45), (3.45, 47))): car(x, y, ['#B9BBBC', '#5B2320', '#2C3E50', '#D8D5CD', '#4E4B45'][i % 5])
    duck((2.0, 6.6, 10.9), .6, 2.7)
    for c, q in (((-.9, 7.1, 7.6), .4), ((-.9, 7.1, 8.4), .3), ((-.9, 7.1, 9.1), .25)): ghost(ball(c, q, steel))
    marks = {'lamp': (.85, 7.2, 7.18), 'grip': (-.9, 7.2, 6.1), 'pole': (-.9, 7.2, 0)}
    light('AREA', (3, 1, 8), 160, '#DCE9FF', (-.9, 7.2, 5), 3); light('SUN', (14, -30, 40), 6.5, '#FFDDB0', (0, 20, 0), .6); sc.view_settings.exposure = .5
    cam((.2, .4, 9.0), (.0, 14, 10.6), 20, roll=180)

if which == 'moon':
    n, l, tc, r = world('#04060F', '#1B2338', .5)
    v = n.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = 190; l.new(tc.outputs['Generated'], v.inputs['Vector']); cr = n.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (5, 5, 5.5, 1); cr.color_ramp.elements[1].color = (0, 0, 0, 1); cr.color_ramp.elements[1].position = .055
    l.new(v.outputs['Distance'], cr.inputs[0]); ad = n.new('ShaderNodeMixRGB'); ad.blend_type = 'ADD'; ad.inputs[0].default_value = 1; l.new(r.outputs[0], ad.inputs[1]); l.new(cr.outputs[0], ad.inputs[2]); l.new(ad.outputs[0], n['Background'].inputs[0])
    # the moon: seas, craters of three sizes, fine grain
    m = bpy.data.materials.new('moon'); m.use_nodes = True; N, K = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']; b.inputs['Roughness'].default_value = 1; b.inputs['Specular IOR Level'].default_value = 0
    T = N.new('ShaderNodeTexCoord'); sea = N.new('ShaderNodeTexNoise'); sea.inputs['Scale'].default_value = 1.7; sea.inputs['Detail'].default_value = 9; sea.inputs['Roughness'].default_value = .55; K.new(T.outputs['Object'], sea.inputs['Vector'])
    R = N.new('ShaderNodeValToRGB'); R.color_ramp.elements[0].position = .42; R.color_ramp.elements[1].position = .6; R.color_ramp.elements[0].color = hexc('#6E675E'); R.color_ramp.elements[1].color = hexc('#D9CFBD'); K.new(sea.outputs[0], R.inputs[0])
    prev = None
    def math_(op, a, bb):
        q = N.new('ShaderNodeMath'); q.operation = op
        for i, z in enumerate((a, bb)):
            if isinstance(z, (int, float)): q.inputs[i].default_value = z
            else: K.new(z, q.inputs[i])
        return q.outputs[0]
    hsum = None
    for sca, amp in ((3.2, 1), (7.5, .5), (17, .25), (40, .12)):
        vo = N.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = sca; K.new(T.outputs['Object'], vo.inputs['Vector']); c = N.new('ShaderNodeValToRGB'); e = c.color_ramp.elements
        e[0].position = 0; e[0].color = (.25, .25, .25, 1); e[1].position = .36; e[1].color = (.5, .5, .5, 1)
        for p_, q_ in ((.17, .28), (.235, .85), (.29, .58)): x = e.new(p_); x.color = (q_, q_, q_, 1)
        K.new(vo.outputs['Distance'], c.inputs[0]); h = math_('MULTIPLY', c.outputs[0], amp); hsum = h if hsum is None else math_('ADD', hsum, h)
    g_ = N.new('ShaderNodeTexNoise'); g_.inputs['Scale'].default_value = 60; g_.inputs['Detail'].default_value = 10; K.new(T.outputs['Object'], g_.inputs['Vector']); hsum = math_('ADD', hsum, math_('MULTIPLY', g_.outputs[0], .22))
    bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = 1; bu.inputs['Distance'].default_value = .11; K.new(hsum, bu.inputs['Height']); K.new(bu.outputs[0], b.inputs['Normal'])
    mu = N.new('ShaderNodeMixRGB'); mu.blend_type = 'MULTIPLY'; mu.inputs[0].default_value = .45; K.new(R.outputs[0], mu.inputs[1]); K.new(hsum, mu.inputs[2]); K.new(mu.outputs[0], b.inputs['Base Color'])
    bpy.ops.mesh.primitive_uv_sphere_add(segments=160, ring_count=80, radius=1, location=(0, 900, 175)); o = bpy.context.object; o.scale = (235,) * 3; o.rotation_euler = (.3, .2, 1.1); fin(o, m, 0, True)
    # the glow around it
    gm = bpy.data.materials.new('halo'); gm.use_nodes = True; N, K = gm.node_tree.nodes, gm.node_tree.links; N.remove(N['Principled BSDF']); T = N.new('ShaderNodeTexCoord'); gr = N.new('ShaderNodeTexGradient'); gr.gradient_type = 'SPHERICAL'; K.new(T.outputs['Object'], gr.inputs[0])
    pw = N.new('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 2.6; K.new(gr.outputs['Fac'] if 'Fac' in gr.outputs else gr.outputs[1], pw.inputs[0]); em = N.new('ShaderNodeEmission'); em.inputs[0].default_value = hexc('#C9CBE0'); ms = N.new('ShaderNodeMath'); ms.operation = 'MULTIPLY'; ms.inputs[1].default_value = .3; K.new(pw.outputs[0], ms.inputs[0]); K.new(ms.outputs[0], em.inputs[1])
    tr = N.new('ShaderNodeBsdfTransparent'); aS = N.new('ShaderNodeAddShader'); K.new(em.outputs[0], aS.inputs[0]); K.new(tr.outputs[0], aS.inputs[1]); K.new(aS.outputs[0], N['Material Output'].inputs[0])
    bpy.ops.mesh.primitive_plane_add(size=2, location=(0, 1150, 175), rotation=(math.pi / 2, 0, 0)); o = bpy.context.object; o.scale = (640,) * 3; fin(o, gm); o.visible_shadow = False
    s = light('SUN', (-500, 0, 420), 6.5, '#FFF0DA', (0, 900, 150), .5)
    # the city far below, windows lit
    cm = bpy.data.materials.new('tower'); cm.use_nodes = True; N, K = cm.node_tree.nodes, cm.node_tree.links; b = N['Principled BSDF']; b.inputs['Base Color'].default_value = hexc('#1C2028'); b.inputs['Roughness'].default_value = .4
    T = N.new('ShaderNodeTexCoord'); ge = N.new('ShaderNodeNewGeometry'); br = N.new('ShaderNodeTexWhiteNoise'); br.noise_dimensions = '3D'; sn = N.new('ShaderNodeVectorMath'); sn.operation = 'SNAP'; sn.inputs[1].default_value = (2.2, 2.2, 3.4); K.new(ge.outputs['Position'], sn.inputs[0]); K.new(sn.outputs[0], br.inputs['Vector'])
    sp = N.new('ShaderNodeSeparateXYZ'); K.new(ge.outputs['Position'], sp.inputs[0])
    def M(op, a, bb):
        q = N.new('ShaderNodeMath'); q.operation = op
        for i, z in enumerate((a, bb)):
            if isinstance(z, (int, float)): q.inputs[i].default_value = z
            else: K.new(z, q.inputs[i])
        return q.outputs[0]
    on = M('GREATER_THAN', br.outputs[0], .66)
    fr_ = M('GREATER_THAN', M('FLOORED_MODULO', sp.outputs['Z'], 3.4), 1.5); fx_ = M('GREATER_THAN', M('FLOORED_MODULO', sp.outputs['X'], 2.2), .8)
    K.new(M('MULTIPLY', M('MULTIPLY', M('MULTIPLY', on, fr_), fx_), 2.6), b.inputs['Emission Strength']); cc = N.new('ShaderNodeValToRGB'); cc.color_ramp.elements[0].color = hexc('#FFB066'); cc.color_ramp.elements[1].color = hexc('#DCE8FF'); cc.color_ramp.elements[0].position = .7; K.new(br.outputs[0], cc.inputs[0]); K.new(cc.outputs[0], b.inputs['Emission Color'])
    for i in range(420):
        x, y = random.uniform(-330, 330), random.uniform(130, 640); h = random.choice([14, 20, 26, 34, 48]) * (1 + (random.random() < .08) * 1.3); box((x, y, -150 + h / 2), (random.uniform(10, 20), random.uniform(10, 20), h), cm)
    gd = mat('ground', '#15171C', .7); box((0, 450, -150.5), (1400, 1100, 1), gd)
    road = mat('road', '#000000', 1, emit='#FF9A45', estr=2.2)
    for i in range(-7, 8): box((i * 46, 400, -149.7), (1.8, 640, .3), road)
    for i in range(9): box((0, 140 + i * 60, -149.7), (900, 1.6, .3), road)
    # real cloud volume, lit by the moon side
    cl = bpy.data.materials.new('cloud'); cl.use_nodes = True; N, K = cl.node_tree.nodes, cl.node_tree.links; N.remove(N['Principled BSDF']); T = N.new('ShaderNodeNewGeometry'); nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = .0125; nz.inputs['Detail'].default_value = 7; nz.inputs['Roughness'].default_value = .6; K.new(T.outputs['Position'], nz.inputs['Vector'])
    mr = N.new('ShaderNodeMapRange'); mr.inputs[1].default_value = .52; mr.inputs[2].default_value = .72; mr.inputs[4].default_value = .085; K.new(nz.outputs[0], mr.inputs[0]); vs = N.new('ShaderNodeVolumePrincipled'); vs.inputs['Color'].default_value = hexc('#A9B4E6'); vs.inputs['Anisotropy'].default_value = .35; 
    zz = N.new('ShaderNodeSeparateXYZ'); K.new(T.outputs['Position'], zz.inputs[0])
    n2 = N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = .006; n2.inputs['Detail'].default_value = 3; K.new(T.outputs['Position'], n2.inputs['Vector'])
    top = N.new('ShaderNodeMapRange'); top.inputs[1].default_value = .35; top.inputs[2].default_value = .65; top.inputs[3].default_value = -92; top.inputs[4].default_value = -30; K.new(n2.outputs[0], top.inputs[0])
    df = N.new('ShaderNodeMath'); df.operation = 'SUBTRACT'; K.new(top.outputs[0], df.inputs[0]); K.new(zz.outputs['Z'], df.inputs[1])
    fo = N.new('ShaderNodeMapRange'); fo.inputs[1].default_value = 0; fo.inputs[2].default_value = 26; K.new(df.outputs[0], fo.inputs[0])
    dm = N.new('ShaderNodeMath'); dm.operation = 'MULTIPLY'; K.new(fo.outputs[0], dm.inputs[0]); K.new(mr.outputs[0], dm.inputs[1]); K.new(dm.outputs[0], vs.inputs['Density']); K.new(vs.outputs[0], N['Material Output'].inputs['Volume'])
    vs.inputs['Emission Color'].default_value = hexc('#6B7FA8'); vs.inputs['Emission Strength'].default_value = 0
    box((0, 460, -72), (1300, 760, 90), cl)
    light('SUN', (0, 900, 175), 1.4, '#FFDFAE', (0, 100, -80), 14)
    dk = duck((3.1, 10, 1.35), .72, .35)
    light('AREA', (-6, 2, 6), 110, '#FFE4C0', (3, 10, 1), 3); light('AREA', (6, 14, 3), 60, '#CFE0FF', (3, 10, 1), 3)
    marks = {'stiko': (-.3, 10, 0)}
    cam((0, 0, 0), (0, 900, 62), 30)

if which == 'ropes':  # small concrete homes that float, tied down with ropes
    pave = mat('pave', '#7A6A68', .9); fr = mat('frame', '#4A4038', .5); lit = mat('warm', '#D9A050', .3); door = mat('door', '#5E4038', .6); tank = mat('tank', '#C9D0D2', .5); rope = mat('rope', '#D8C39A', .9)
    walls = [mat('h%d' % i, c, .9) for i, c in enumerate(['#C98F6A', '#6B8C90', '#D9C39A', '#A9604A', '#8D8AA8', '#7F9A78'])]
    def home(x, y, z, rot, w, s=1):
        e = bpy.data.objects.new('home', None); sc.collection.objects.link(e); P = []
        P += [box((0, 0, 0), (4, 3.4, 3), walls[w], .04), box((0, 0, 1.62), (4.4, 3.8, .28), pave, .03), box((0, 0, -1.7), (4.2, 3.6, .45), pave, .05), box((.2, -1.75, -.55), (.95, .12, 1.8), door, .02), cyl((1.1, .4, 2.35), .55, 1.1, tank), box((-1.1, .5, 2.1), (1.3, 1.2, .7), walls[(w + 2) % 6], .03)]
        for a in (-1.2, 1.35): P += [box((a, -1.74, .35), (.85, .1, .95), lit), box((a, -1.8, .35), (.08, .1, .95), fr), box((a, -1.85, -.2), (1.1, .3, .1), pave)]
        for a in (-.8, .7): P += [box((2.02, a, .35), (.1, .8, .95), lit), box((-2.02, a, .35), (.1, .8, .95), lit)]
        for o in P: o.parent = e
        e.location = (x, y, z); e.rotation_euler = rot; e.scale = (s,) * 3
        for a, b in ((-1.7, -1.5), (1.7, -1.5)): tube([(x + a * s, y + b * s, z - 1.8 * s), (x + a * .9 + .5, y, z * .62), (x + a * .5 + .9, y, z * .3), (x + a * .3 + .6, y, -1)], .07, rope)
    for i, h in enumerate(((-4.6, 16, 9.2, (.05, -.12, .35), 0, 1), (4.3, 17, 11.5, (-.05, .1, -.4), 1, 1), (-3.6, 25, 17.5, (.04, .1, .3), 2, 1), (5.2, 27, 19.5, (0, -.1, -.35), 3, 1), (-6.5, 36, 26, (.05, .08, .3), 4, 1), (3.8, 38, 28.5, (0, .1, -.3), 5, 1), (0, 48, 24, (0, -.06, .2), 0, 1.2), (9.5, 34, 11, (0, .08, -.5), 2, 1), (-10.5, 31, 12, (0, -.08, .5), 5, 1))): home(*h)
    for a, b in (((-2.6, 15.5, 9.6), (2.4, 16.5, 11.6)), ((-1.6, 24, 17.5), (3.2, 26, 19))):
        pts = [tuple(a[k] + (b[k] - a[k]) * t / 12 - (k == 2) * 1.5 * math.sin(math.pi * t / 12) for k in range(3)) for t in range(13)]; tube(pts, .035, rope)
        for j, t in enumerate(range(1, 12, 2)): box((pts[t][0], pts[t][1], pts[t][2] - .5), (.55, .05, .8), mat('cl%d' % (j % 4), ['#D8D3C4', '#B4684C', '#5F86A0', '#D0A24E'][j % 4], .9))
    box((0, 60, -1.2), (160, 140, .4), mat('land', '#8A6F5A', .9)); light('SUN', (-30, -20, 22), 5, '#FFD0A0', (0, 20, 10), .5)
    cam((0, 0, 7), (0, 24, 13.5), 24)

bpy.context.view_layer.update()
print('MARKS', json.dumps({k: [round(w2c(sc, sc.camera, Vector(v)).x * sc.render.resolution_x), round((1 - w2c(sc, sc.camera, Vector(v)).y) * sc.render.resolution_y)] for k, v in marks.items()}))
import time; t = time.time()
# Three fast passes, joined in ink.py: flat color, sun shadow, and shapes for the outlines.
def view(tf): sc.view_settings.view_transform = tf; sc.view_settings.look = 'None'; sc.view_settings.exposure = 0
view('Standard'); sc.world = None; cy.use_denoising = False; cy.use_adaptive_sampling = False; cy.max_bounces = 2
sc.render.film_transparent = True; sc.render.image_settings.color_mode = 'RGBA'
for o in list(sc.objects):
    ms = [m.name for m in o.data.materials if m] if o.type in ('MESH', 'CURVE') else []
    if any(n in ('air', 'cloud', 'halo', 'moon', 'duck', 'beak', 'eye') for n in ms): o.hide_render = True
    if o.type == 'LIGHT' and o.data.type != 'SUN': o.hide_render = True
def shoot(tag, n): cy.samples = n; sc.render.filepath = out.replace('.png', '-%s.png' % tag); bpy.ops.render.render(write_still=True)
white = bpy.data.materials.new('white1'); white.use_nodes = True; white.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0; white.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 1
vl = bpy.context.view_layer
vl.material_override = white; cy.max_bounces = 0; shoot('sun', 12)
def ids(far):
    o_ = bpy.data.materials.new('ids'); o_.use_nodes = True; N, K = o_.node_tree.nodes, o_.node_tree.links; N.remove(N['Principled BSDF'])
    G = N.new('ShaderNodeNewGeometry'); I = N.new('ShaderNodeObjectInfo'); Q = N.new('ShaderNodeVectorMath'); Q.operation = 'MULTIPLY_ADD'; Q.inputs[1].default_value = (.2,) * 3; Q.inputs[2].default_value = (.35,) * 3; K.new(G.outputs['Normal'], Q.inputs[0])
    A = N.new('ShaderNodeVectorMath'); A.operation = 'ADD'; W_ = N.new('ShaderNodeTexWhiteNoise'); W_.noise_dimensions = '3D'; K.new(I.outputs['Location'], W_.inputs['Vector']); Z = N.new('ShaderNodeVectorMath'); Z.operation = 'SCALE'; Z.inputs['Scale'].default_value = .35; K.new(W_.outputs['Color'], Z.inputs[0]); K.new(Q.outputs[0], A.inputs[0]); K.new(Z.outputs[0], A.inputs[1])
    Cd = N.new('ShaderNodeCameraData'); Mr = N.new('ShaderNodeMapRange'); Mr.inputs[1].default_value, Mr.inputs[2].default_value = far; K.new(Cd.outputs['View Distance'], Mr.inputs[0])
    Mx = N.new('ShaderNodeMixRGB'); K.new(Mr.outputs[0], Mx.inputs[0]); K.new(A.outputs[0], Mx.inputs[1]); Mx.inputs[2].default_value = (.5, .5, .5, 1); E_ = N.new('ShaderNodeEmission'); K.new(Mx.outputs[0], E_.inputs[0]); K.new(E_.outputs[0], N['Material Output'].inputs[0]); return o_
near, far = {'room': ((50, 60), (50, 60)), 'street': ((17, 24), (34, 70)), 'moon': ((200, 290), (300, 520)), 'ropes': ((60, 90), (90, 160))}[which]
leaves = [o for o in sc.objects if o.type in ('MESH', 'CURVE') and any(m and m.name in ('frond', 'leaf', 'rope', 'bk0', 'bk1', 'bk2', 'bk3', 'bk4') for m in o.data.materials)]
for o in leaves: o.hide_render = True
vl.material_override = ids(near); shoot('near', 24); vl.material_override = ids(far); shoot('far', 24)
for o in leaves: o.hide_render = False
if leaves:  # outline of the palm leaves: only their silhouette
    for o in sc.objects: o.is_holdout = o not in leaves
    vl.material_override = white; shoot('leaf', 16)
    for o in sc.objects: o.is_holdout = False
vl.material_override = None
for m in bpy.data.materials:
    if not m.node_tree: continue
    N, K = m.node_tree.nodes, m.node_tree.links; b = N.get('Principled BSDF')
    if not b or m.name == 'white1': continue
    def src(name): i = b.inputs[name]; return (i.links[0].from_socket, None) if i.is_linked else (None, i.default_value)
    a = N.new('ShaderNodeEmission'); so, v = src('Base Color'); K.new(so, a.inputs[0]) if so else setattr(a.inputs[0], 'default_value', v); sh = a.outputs[0]
    eso, ev = src('Emission Strength')
    if eso or ev > 0:
        e = N.new('ShaderNodeEmission'); c, cv = src('Emission Color'); K.new(c, e.inputs[0]) if c else setattr(e.inputs[0], 'default_value', cv)
        if eso: mn = N.new('ShaderNodeMath'); mn.operation = 'MINIMUM'; mn.inputs[1].default_value = .95; K.new(eso, mn.inputs[0]); K.new(mn.outputs[0], e.inputs[1])
        else: e.inputs[1].default_value = min(.8, ev)
        ad = N.new('ShaderNodeAddShader'); K.new(sh, ad.inputs[0]); K.new(e.outputs[0], ad.inputs[1]); sh = ad.outputs[0]
    K.new(sh, N['Material Output'].inputs[0])
shoot('flat', 12)
print('RENDERED', which, round(time.time() - t), 's')
