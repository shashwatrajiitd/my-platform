"""Build and bake the miniature Atlas records office with background Blender."""
from pathlib import Path
from math import ceil, cos, isfinite, pi, sin, sqrt
from random import Random
import gzip
import struct
import sys

import bpy
from mathutils import Vector, Matrix, Quaternion
from mathutils.bvhtree import BVHTree

OUTPUT = Path(__file__).resolve().parents[2] / 'apps/web/public/walkthrough'
OUTPUT.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
rng = Random(428)
materials = {}
objects = []
# Design coordinates are Three.js world coordinates, rotated to Blender's Z-up.
def blender(point):
    x, y, z = point
    return x, -z, y


def mesh(name, points, faces, tint, spacing, light=False):
    data = bpy.data.meshes.new(name)
    data.from_pydata([blender(p) for p in points], [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    rgb = tuple(bytes.fromhex(tint))
    if tint not in materials:
        mat = bpy.data.materials.new(tint)
        mat.diffuse_color = (*(channel / 255 for channel in rgb), 1)
        materials[tint] = mat
    obj.data.materials.append(materials[tint])
    objects.append((obj, rgb, spacing, light))


def box(name, pos, size, tint, gap=.026, light=False, yaw=0):
    rot = Matrix.Rotation(yaw, 3, 'Y')
    vertices = [Vector(pos) + rot @ Vector((size[0]*i, size[1]*j, size[2]*k)) / 2
                for k in (-1, 1) for j in (-1, 1) for i in (-1, 1)]
    faces = [(0, 2, 3, 1), (4, 5, 7, 6), (0, 4, 6, 2),
             (1, 3, 7, 5), (2, 6, 7, 3), (0, 1, 5, 4)]
    mesh(name, vertices, faces, tint, gap, light)


def tube(name, a, b, radius, tint, gap=.016, end=None, light=False, n=12):
    axis = (Vector(b) - Vector(a)).normalized()
    u = axis.orthogonal().normalized()
    v = axis.cross(u)
    ring = [u*cos(2*pi*i/n) + v*sin(2*pi*i/n) for i in range(n)]
    points = [Vector(a) + r*radius for r in ring] + [Vector(b) + r*(end or radius) for r in ring]
    faces = [(i, (i+1) % n, n+(i+1) % n, n+i) for i in range(n)]
    # Caps are triangle fans, so the baker also works on thin cylinders.
    for i in range(1, n-1):
        faces += [(0, i+1, i), (n, n+i, n+i+1)]
    mesh(name, points, faces, tint, gap, light)


oak, maple, iron = '925439', 'c08958', '2c3038'
brass, teal, clay, paper = 'eeb867', '5d8980', 'c65b32', 'ffefd1'
# An open-sided dollhouse, with floorboards and a deep, slatted window.
box('Slab', (0,-1.51,0), (5.56,.14,3.36), '4e332c', .045)
for i in range(12):
    box('Floorboard', (0,-1.424,i*.28-1.54), (5.55,.05,.273),
        rng.choice(['8d5945','84503b','916044','996344']), .041)
box('Plaster L', (-1.91,.015,-1.62), (1.75,2.94,.10), '6c736d', .041)
box('Plaster R', (1.89,.015,-1.62), (1.78,2.94,.10), '61757a', .041)
box('Plaster sill', (0,-.78,-1.62), (2.1,1.46,.10), '4a5b5b', .041)
box('Return wall', (2.735,-.015,-.64), (.10,3,2.05), '596e70', .04)
box('Window', (0,.72,-1.71), (2.14,1.54,.025), 'ffe6b7', .031, True)
for x in (-1.05,0,1.05):
    box('Window rail', (x,.72,-1.54), (.066,1.54,.085), maple)
for y in (-.06,1.46):
    box('Window frame', (0,y,-1.5), (2.26,.08,.19), oak)
for i in range(8):
    box('Venetian blind', (0,1.38-i*.116,-1.48), (2.08,.049,.119), 'b48759', .023)
# Two adjacent metal filing cabinets and boxes of loose documents.
for j, x in enumerate((-2.27,-1.48)):
    h = 2.04 if j == 0 else 1.65
    box('Archive', (x,h/2-1.39,-1.066), (.77,h,.85), '344645', .036)
    for i in range(5-j):
        y = -1.16+i*.394
        z = -.629 + (.19 if i == 2 and j == 1 else 0)
        box('Filing drawer', (x,y,z), (.703,.367,.066), '73978c')
        if z > -.6:
            box('Open drawer', (x,y-.024,z-.13), (.676,.306,.232), '628679')
            for k in range(6):
                box('Files', (x,y+.121,z-.078-k*.021), (.61,.17+rng.random()*.09,.012), rng.choice((paper,clay,brass)))
        box('Plate', (x,y+.068,z+.042), (.271,.112,.018), iron, .018)
        box('Index card', (x,y+.068,z+.054), (.232,.065,.01), paper, .014)
        box('Handle', (x,y-.064,z+.064), (.221,.038,.078), brass, .012)
    for i in range(2):
        box('Archive carton', (x,h-1.235+i*.296,-1.071), (.64,.276,.61), 'c0925f')
        box('Lid', (x,h-1.117+i*.296,-1.071), (.68,.06,.65), 'dab184')
        box('Finger hole', (x,h-1.235+i*.296,-.76), (.16,.045,.02), iron, .013)
# Rack, switch array, amber and green activity lamps.
box('Rack', (2.125,-.08,-1.017), (.91,2.60,.86), '161c24', .036)
for x in (1.704,2.546):
    box('Aluminium post', (x,-.075,-.562), (.054,2.59,.085), '98a6a5')
for row in range(10):
    y = 1.075-row*.247
    box('Server', (2.125,y,-.553), (.756,.207,.07), '465361', .023)
    for i in range(4):
        box('Drive', (1.832+.125*i,y,-.509), (.092,.152,.023), '151922', .018)
        box('Latch', (1.832+.125*i,y+.042,-.494), (.065,.019,.011), '839998', .012)
    for k in range(3):
        box('LED', (2.339+.048*k,y+.033,-.494), (.027,.036,.02),
            rng.choice(('78ffb3','f98938','ffd573')), .009, True)
# Workbench with a bulky beige CRT and luminous terminal lines.
box('Workbench', (.216,-.646,-.96), (2.71,.118,.92), maple)
for x in (-.962,1.4):
    box('Bench support', (x,-1.02,-.967), (.139,.715,.79), oak)
box('Desktop', (.698,-.506,-1.02), (.764,.162,.618), 'ddc69c')
box('Floppy drive', (.868,-.503,-.705), (.299,.048,.013), iron, .014)
box('CRT', (.682,-.065,-1.049), (.879,.708,.668), 'f0d9ae')
box('Bezel', (.682,-.052,-.695), (.733,.532,.055), iron)
box('Screen', (.682,-.048,-.661), (.666,.457,.015), '194243', .019, True)
for i in range(7):
    width = rng.uniform(.115,.49)
    box('Terminal trace', (.401+width/2,.106-i*.048,-.65), (width,.013,.007), '78f3bb', .009, True)
for i in range(5):
    box('Ledger binder', (-.966+.153*i,-.302,-1.083), (.137,.55+rng.random()*.126,.488),
        [clay,teal,iron,maple,brass][i])
    box('Binder label', (-.966+.153*i,-.202,-.832), (.081,.181,.015), paper, .014)
# Meeting table, archive folders, notes and a reel-to-reel recorder.
box('Meeting table', (-.309,-.504,.637), (2.788,.124,1.105), 'bb7443', .023)
box('Apron', (-.309,-.609,.637), (2.61,.116,.975), oak)
for x in (-1.492,.878):
    for z in (.231,1.043):
        tube('Tapered leg', (x,-1.407,z), (x,-.568,z), .055, oak, .019, end=.082)
for i in range(4):
    box('Folder', (-.981+i*.02,-.434+.018*i,.703), (.596,.017,.43),
        [clay,paper,brass,paper][i], .019, yaw=-.183+i*.11)
for x in (-2.04, 1.484):
    box('Chair seat', (x,-.901,.694), (.591,.127,.688), clay)
    sx = x+(-.273 if x < 0 else .273)
    box('Chair back', (sx,-.521,.694), (.076,.597,.683), 'ca6338')
    for z in (.425,.953):
        for xx in (x-.212,x+.212):
            tube('Chair leg', (xx,-1.402,z), (xx,-.935,z), .029, iron, .026)
        tube('Back support', (sx,-.925,z), (sx,-.443,z), .022, brass)
box('Recorder', (-.006,-.171,.536), (.946,.54,.275), '462c29', .019)
box('Recorder face', (-.006,-.162,.677), (.884,.485,.058), '29272a', .014)
for x in (-.215,.203):
    for r,z,col in ((.177,.719,'c2aa81'),(.143,.74,'53423d'),(.061,.755,'ecbf76')):
        tube('Tape reel', (x,-.097,z-.016), (x,-.097,z+.015), r,col,.012,n=24)
    for j in range(3):
        a = j*2*pi/3
        tube('Reel arm', (x,-.097,.762), (x+.14*cos(a),-.097+.14*sin(a),.762), .017,paper,.01,n=6)
for i in range(5):
    box('Control key', (-.279+i*.093,-.332,.722), (.069,.053,.038), clay if i==0 else paper, .012)
box('VU meter', (.257,-.326,.72), (.201,.077,.02),'ff9839', .012, True)
# Anglepoise lamp with a local pool of warm light.
tube('Base', (-1.402,-.442,.394), (-1.402,-.394,.394), .171,iron)
tube('Arm', (-1.402,-.394,.394), (-1.583,.144,.394), .021,brass)
tube('Arm', (-1.583,.144,.394), (-1.189,.395,.394), .022,brass)
tube('Shade', (-1.189,.401,.394), (-1.105,.172,.394), .061,clay,end=.219,n=20)
tube('Bulb', (-1.109,.187,.394), (-1.099,.135,.394), .122,'fff3b2',light=True)
# A worn mug, a trailing patch lead and the archive's plant.
tube('Mug', (.682,-.442,.739), (.682,-.213,.739), .102,'ece4cb',end=.118,n=20)
tube('Coffee', (.682,-.215,.739), (.682,-.209,.739), .096,'392621',n=20)
for i in range(9):
    def handle(t):
        return (.764+.106*sin(t),-.325+.074*cos(t),.739)
    tube('Handle', handle(i*pi/9), handle((i+1)*pi/9), .017,'e1d6b8',n=6)
tube('Pot', (1.362,-.588,-.761), (1.362,-.305,-.761), .129,'d27744',end=.188)
for i in range(10):
    a = i*2.4
    h = rng.uniform(.3,.72)
    tip = (1.362+.182*cos(a),-.305+h,-.761+.182*sin(a))
    halfway = (1.362+.112*cos(a),-.305+h*.615,-.761+.112*sin(a))
    leaf = rng.choice(('629559','98b35e','427457'))
    tube('Leaf', (1.362,-.305,-.761), halfway, .01,leaf,.019,end=.054,n=7)
    tube('Leaf', halfway,tip,.054,leaf,.019,end=.004,n=7)
lead = [(.41,-.417,.38),(.679,-.413,.29),(.93,-.414,.31),(1.086,-.42,.308),
        (1.135,-.46,.32),(1.156,-.79,.32),(1.11,-1.23,.43),(1.13,-1.36,.89),
        (1.06,-1.378,1.23),(1.186,-1.378,1.341),(1.46,-1.378,1.343),
        (1.766,-1.378,1.235),(1.879,-1.378,.672),(1.831,-1.378,.043),(1.88,-1.24,-.51)]
for a,b in zip(lead,lead[1:]):
    tube('Lead', a,b,.017,'23212b',.014,n=6)

# Build the ray acceleration tree from Blender mesh polygons. Vertex order and
# surface normals stay in Blender space for both visibility and illumination.
vertices, faces, patches = [], [], []
for obj, color, gap, emit in objects:
    offset = len(vertices)
    vertices.extend(v.co.copy() for v in obj.data.vertices)
    for polygon in obj.data.polygons:
        face = tuple(offset + i for i in polygon.vertices)
        faces.append(face)
        patches.append(([vertices[i] for i in face], polygon.normal.copy(), color, gap, emit))
tree = BVHTree.FromPolygons(vertices, faces)
eyes = [Vector(blender((x, 3.25, 7.66))) for x in (-.33, -2.12, -4.51)]
sky = Vector(blender((-.52, .72, .51))).normalized()
sun = Vector(blender((.46,.94,-1))).normalized()
lamp = Vector(blender((-1.062,.083,.414)))
screen = Vector(blender((.682,-.048,-.602)))


def illumination(point, n, rgb):
    # Bake soft contact occlusion, window stripes, lamp and monitor spill.
    occluded = 0
    for _ in range(10):
        direction = n+Vector((rng.uniform(-1,1), rng.uniform(-1,1), rng.uniform(-1,1))).normalized()
        distance = tree.ray_cast(point,direction,1.32)[3]
        if distance is not None:
            occluded += (1-distance/1.32)
    soft = 0
    for _ in range(6):
        light = sky + Vector((rng.uniform(-.18,.18),rng.uniform(-.18,.18),rng.uniform(-.18,.18)))
        if tree.ray_cast(point,light,3.8)[0] is None:
            soft += max(0,n.dot(light))/6
    fill = (.56+.52*soft+.047*n.z)*(1-.077*occluded)
    direct = max(0, n.dot(sun))
    if direct and tree.ray_cast(point,sun,max(.001,(1.678-point.y)/sun.y))[0] is None:
        direct *= .88
    else:
        direct = 0
    v = lamp-point
    amber = max(0,n.dot(v.normalized()))*.62/(1+v.length_squared*3)
    green = .19/(1+(screen-point).length_squared*3)
    grain = rng.uniform(-.036,.036)
    t = fill+grain
    return tuple(min(255, max(0,round(value))) for value in (
        rgb[0]*(t+direct)+amber*243+green*34,
        rgb[1]*(t+.78*direct)+amber*147+green*202,
        rgb[2]*(t+.38*direct)+amber*64+green*181))


def encode(point, normal, sigma, rgb):
    return struct.pack('<hhhbbbBBBB', *(round(x*4096) for x in point),
                       *(round(x*127) for x in normal),
                       max(1,min(255,round(sigma*3072))),*rgb)


def synthetic(factor):
    rng.seed(517)
    rows = []
    for face,n,rgb,gap,emit in patches:
        if not any(n.dot(eye-face[0]) > 0 for eye in eyes):
            continue
        a,b = face[1]-face[0],face[-1]-face[0]
        m,k = max(1,ceil(a.length/(gap*factor))),max(1,ceil(b.length/(gap*factor)))
        sigma = max(a.length/m,b.length/k)*.827
        for i in range(m):
            for j in range(k):
                u = (i+rng.uniform(.38,.62))/m
                v = (j+rng.uniform(.38,.62))/k
                if len(face) == 3:
                    if u+v>1: continue
                    loc = face[0]+a*u+b*v
                else:
                    loc = (face[0]+a*u)*(1-v)+(face[3]+(face[2]-face[3])*u)*v
                origin = loc+n*.001
                if not any(n.dot(eye-loc)>0 and tree.ray_cast(origin,eye-origin,6.1)[0] is None for eye in eyes):
                    continue
                channels = rgb if emit else illumination(origin,n,rgb)
                rows.append(encode((loc.x,loc.z,-loc.y), (n.x,n.z,-n.y), sigma, channels))
    return rows


def capture(path):
    # Standard 32-byte .splat. Input must already be oriented and scaled for
    # the stage. Approximate the two largest axes by a disk of equal mass.
    rows = []
    raw = path.read_bytes()
    if not raw or len(raw) % 32:
        raise ValueError(f'{path} must contain complete 32-byte .splat records')
    for row in struct.iter_unpack('<ffffffBBBBBBBB', raw):
        point, scale, rgba, quat = row[:3], row[3:6], row[6:10], row[10:]
        if (not all(isfinite(x) for x in row[:6]) or min(scale) <= 0
                or sum(x*x for x in point) >= 16 or all(q == 128 for q in quat)):
            raise ValueError('Crop and centre the capture within a radius of 4 m, with valid scales and rotation')
        if rgba[3] < 3:
            continue
        principal = sorted(range(3), key=lambda i:scale[i])
        n = Vector((0,0,0))
        n[principal[0]] = 1
        rotation = Quaternion(tuple((q-128)/128 for q in quat)).normalized()
        sigma = sqrt(scale[principal[1]]*scale[principal[2]]*rgba[3]/(255*.95))
        rows.append(encode(point,rotation @ n,sigma,rgba[:3]))
    if not rows:
        raise ValueError('Capture has no visible splats')
    return rows


def write(path, rows):
    # Column-major bytes improve Deflate's compression of axis-aligned faces.
    body = b''.join(bytes(column) for column in zip(*rows))
    path.write_bytes(gzip.compress(b'AGS1'+body,compresslevel=9,mtime=0))
    print(path.name, len(rows), 'splats', path.stat().st_size, 'bytes', flush=True)


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    if args:
        if len(args) != 3 or args[0] != '--capture':
            raise ValueError('Use -- --capture FULL.splat LIGHT.splat')
        full, light = (capture(Path(arg)) for arg in args[1:])
        write(OUTPUT / 'office-light.gs', light)
        write(OUTPUT / 'office.gs', full)
    else:
        write(OUTPUT / 'office-light.gs', synthetic(1.68))
        write(OUTPUT / 'office.gs', synthetic(1))
