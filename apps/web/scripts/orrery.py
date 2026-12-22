"""Run in Blender background mode to render the 144-frame seamless loop."""
import bpy
from math import pi, sin, cos
from mathutils import Vector
import os

bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.world=bpy.data.worlds.new('Dusk')
sc.world.color=(.018,.023,.055)
sc.render.engine='CYCLES'
sc.cycles.samples=9
sc.cycles.max_bounces=4
sc.cycles.use_denoising=True
sc.render.resolution_x,sc.render.resolution_y=1120,630
sc.render.resolution_percentage=100
sc.render.fps=24
sc.render.use_persistent_data=True
sc.render.image_settings.file_format='PNG'
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
sc.view_settings.exposure=.12

def material(name,color,metal=0,rough=.28,glow=0):
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    bs=mat.node_tree.nodes.get('Principled BSDF')
    for key,val in [('Base Color',(*color,1)),('Metallic',metal),('Roughness',rough),('Emission Color',(*color,1)),('Emission Strength',glow)]:
        bs.inputs[key].default_value=val
    return mat

gold=material('Brass',(.68,.3,.089),.95,.23)
chrome=material('Titanium',(.34,.39,.46),.98,.2)
lacquer=material('Lapis',(.019,.028,.06),.73,.22)
sun=material('Ember',(1,.115,.014),.28,.28,3.8)
ember=material('Gleam',(1,.34,.074),.35,.27,2.5)
wall=material('Velvet',(.012,.018,.032),.14,.44)

def add(mat,parent=None):
    obj=bpy.context.object
    obj.data.materials.append(mat)
    obj.parent=parent
    for poly in obj.data.polygons:poly.use_smooth=True
    return obj

def light(loc,color,energy,width):
    bpy.ops.object.light_add(type='AREA',location=loc)
    obj=bpy.context.object
    obj.rotation_euler=(-obj.location).to_track_quat('-Z','Y').to_euler()
    obj.data.energy=energy
    obj.data.color=color
    obj.data.shape='RECTANGLE'
    obj.data.size=width
    obj.data.size_y=6

def ring(r,tube,mat,parent,z=0):
    bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=tube,major_segments=160,minor_segments=16,location=(0,0,z))
    add(mat,parent)

def ball(r,pos,mat,parent=None):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=pos,segments=12 if r<.04 else 48,ring_count=8 if r<.04 else 24)
    return add(mat,parent)

light((-4,-3,4),(.65,.81,1),730,2)
light((4,1,1),(1,.31,.08),620,.6)
light((2,-3,5),(1,.94,.86),500,1)
light((-4,3,-1),(.24,.4,1),940,.5)
bpy.ops.object.light_add(type='POINT',location=(0,0,0))
bpy.context.object.data.energy=65
bpy.context.object.data.color=(1,.22,.05)
ball(.35,(0,0,0),sun).visible_shadow=False
bpy.ops.mesh.primitive_plane_add(size=60,location=(0,5,0),rotation=(pi/2,0,0))
add(wall)
wheels=[]
for i in range(8):
    bpy.ops.object.empty_add(type='PLAIN_AXES')
    hub=bpy.context.object
    wheels.append(hub)
    r=.62+i*.272
    ring(r,.073,chrome if i%2==0 else gold,hub)
    for s in [-1,1]:
        ring(r,.021,gold if i%2==0 else chrome,hub,.083*s)
    ring(r+.091,.008,ember if i in (1,5) else chrome,hub)
    for j in range(4):
        theta=2*pi*j/4+i*.8
        ball(.121,(r*cos(theta),r*sin(theta),0),lacquer if j else gold,hub)
    for j in range(48):
        theta=2*pi*j/48
        ball(.015,(r*cos(theta),r*sin(theta),.1),ember if j%4==0 else gold,hub)

bpy.ops.object.camera_add()
cam=bpy.context.object
sc.camera=cam
cam.data.dof.use_dof=True
cam.data.dof.aperture_fstop=.7
cam.data.lens=43
out=os.environ.get('ORRERY_OUT','/tmp/srfilm')
os.makedirs(out,exist_ok=True)
for frame in range(int(os.environ.get('FRAMES','144'))):
    t=2*pi*frame/144
    for i,w in enumerate(wheels):
        w.rotation_euler=(.84+.66*sin(t+i*.62),.34*cos(t-i*.56)+i*.21,t*(-1 if i%2 else 1)+i*.42)
    cam.location=(3.5*sin(t),-10.7-2.3*cos(t),2.1*cos(t))
    cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.dof.focus_distance=cam.location.length-1
    sc.render.filepath=os.path.join(out,'%03d.png'%frame)
    bpy.ops.render.render(write_still=True)
