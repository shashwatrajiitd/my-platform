"""Original Atlas hall rib. Rebuild with blender --background --factory-startup --python tools/walkthrough/hall.py."""
from math import cos, sin, pi
from pathlib import Path
from struct import pack
import gzip
import bpy

# A continuous reeded section sweeps up both pillars and over a barrel vault.
# Paint reflected light and strip emitters onto the profile before packing.
# Entries are distance from the inside, depth towards the viewer, light (sRGB), emission.
profile = [
    (0, -.42, 8, 0), (0, .10, 31, 0), (.047, .145, 65, 0), (.055, .15, 16, 0),
    (.087, .15, 13, 0), (.087, .12, 14, 0), (.112, .12, 17, 0),
    (.116, .12, 20, 238), (.134, .12, 20, 238), (.138, .12, 17, 0),
    (.165, .12, 12, 0), (.165, .187, 20, 0), (.19, .212, 52, 0),
    (.215, .212, 24, 0), (.37, .212, 10, 0), (.385, .198, 25, 0),
    (.385, .04, 10, 0), (.47, .04, 13, 0), (.47, .11, 24, 0),
    (.492, .132, 40, 0), (.596, .132, 11, 0), (.61, .118, 19, 0), (.61, -.32, 5, 0),
]
points, faces, paint = [], [], []
for side in (-1, 1):
    # The curve becomes a quarter circle at the spring of the arch.
    path = [(0, -2.56), (0, -2.37), (0, -1.9), (0, .40), (0, 1.13)]
    path += [(i*pi/32, 1.13) for i in range(1, 17)]
    if side == 1:
        path.reverse()
    for angle, h in path:
        start = len(points)
        for k, (dr, depth, brightness, emission) in enumerate(profile):
            radius = 2.65 + dr
            x, y = side * (1.56 + radius * cos(angle)), h + radius * sin(angle)
            points.append((x, -depth, y))
            glow = .74 + .26 * cos(angle * 2)
            if h < -2:
                glow *= .20 if h < -2.4 else 1.35
            paint.append((min(255, round(brightness * glow)), min(255, round(emission * glow))))
            if k and start:
                a, b = start+k-len(profile), start+k
                faces.append((a-1, a, b, b-1))

mesh = bpy.data.meshes.new('Atlas rib')
mesh.from_pydata(points, [], faces)
assert not mesh.validate()
mesh.update()
obj = bpy.data.objects.new('Hall bay', mesh)
bpy.context.collection.objects.link(obj)
bake = mesh.color_attributes.new('Rib lighting', 'BYTE_COLOR', 'POINT')
for i, (surface, emitter) in enumerate(paint):
    bake.data[i].color_srgb = (surface/255, emitter/255, 0, 1)

# HLL1 contains the streams x,y,z in Y-up units/4096, light, emitter and
# unsigned triangle indices. Keep one bay and instance its copies in the shader.
mesh.calc_loop_triangles()
indices = [index for triangle in mesh.loop_triangles for index in triangle.vertices]
data = pack('<4sII', b'HLL1', len(points), len(indices))
for col in (0, 2, 1):
    data += pack(f'<{len(points)}h', *(round(v.co[col] * (-4096 if col == 1 else 4096)) for v in mesh.vertices))
for col in (0, 1):
    data += bytes(round(v.color_srgb[col]*255) for v in bake.data)
data += pack(f'<{len(indices)}H', *indices)
out = Path(__file__).resolve().parents[2] / 'apps/web/public/walkthrough/hall.rib'
out.parent.mkdir(parents=True, exist_ok=True)
out.write_bytes(gzip.compress(data, compresslevel=9, mtime=0))
print(f'{out.name}: {len(points)} vertices, {len(indices)//3} triangles, {out.stat().st_size} bytes')
