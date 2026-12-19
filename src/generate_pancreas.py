"""Original Reem Aljohani gross anatomy; medical review pending.
Blender 5.2: blender --background --python src/generate_pancreas.py
Anatomical relationships: NCI SEER, Anatomy of the Pancreas & Duodenum;
NCBI Bookshelf NBK54134. Runtime calibration: 1 unit = 30 mm; native gland
length is 143.75 mm. Anatomy stays fixed while a separate teaching lesion grows.
The default gland retains its entire lobulated exterior; the section is optional.
"""
import bpy, bmesh, math, random, os
from mathutils import Vector, noise
random.seed(17)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
ROOT = os.path.dirname(os.path.abspath(__file__))

def mat(name, color, rough=.58, vertex=False):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Specular IOR Level'].default_value = .25
    if vertex:
        c = m.node_tree.nodes.new('ShaderNodeVertexColor')
        c.layer_name = 'Tissue'
        m.node_tree.links.new(c.outputs['Color'], b.inputs['Base Color'])
    return m

gland_mat = mat('Lobulated pancreatic tissue', (.63,.38,.22), .65, True)
gut_mat = mat('Duodenal serosa', (.58,.35,.27), .5, True)
artery = mat('Arterial wall', (.32,.045,.035), .57)
vein = mat('Venous wall', (.07,.16,.215), .59)
duct = mat('Biliary wall', (.205,.265,.065), .65)
pancreatic_duct = mat('Pancreatic duct', (.76,.65,.40), .62)
lumen = mat('Duodenal mucosa', (.37,.16,.12), .8)

def ellipsoid(name, co, scale):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=32, location=co)
    ob = bpy.context.object
    ob.name = name
    ob.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return ob

# Continuous parenchyma: broad flattened head, narrowed neck, elongated body,
# tapering tail, and a hooked uncinate passing posterior to mesenteric vessels.
parts = [
    ellipsoid('Pancreas', (-1.57,-.08,-.02), (.76,.84,.37)),
    ellipsoid('Neck', (-.87,.28,-.055), (.56,.37,.26)),
    ellipsoid('Body', (.14,.38,-.06), (1.08,.43,.30)),
    ellipsoid('Body distal', (1.05,.55,-.06), (.79,.34,.24)),
    ellipsoid('Tail', (1.82,.70,-.04), (.63,.23,.17)),
    ellipsoid('Uncinate root', (-1.23,-.61,-.24), (.48,.28,.20)),
    ellipsoid('Uncinate process', (-.90,-.58,-.38), (.38,.23,.18)),
    ellipsoid('Uncinate tip', (-.66,-.43,-.43), (.19,.27,.15)),
]
bpy.ops.object.select_all(action='DESELECT')
for o in parts: o.select_set(True)
bpy.context.view_layer.objects.active = parts[0]
bpy.ops.object.join()
ob = bpy.context.object
ob.name = 'Pancreas'
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
remesh = ob.modifiers.new('Continuous gland', 'REMESH')
remesh.mode = 'VOXEL'
remesh.voxel_size = .028
bpy.ops.object.modifier_apply(modifier=remesh.name)
smooth = ob.modifiers.new('Anatomical transitions', 'SMOOTH')
smooth.factor = 1.15
smooth.iterations = 9
bpy.ops.object.modifier_apply(modifier=smooth.name)
sub = ob.modifiers.new('Surface detail', 'SUBSURF')
sub.levels = 1
bpy.ops.object.modifier_apply(modifier=sub.name)

# Multiscale lobules with interlobular connective-tissue grooves, baked into
# geometry and vertex color so the GLB remains independent of Blender shaders.
colors = ob.data.color_attributes.new(name='Tissue', type='BYTE_COLOR', domain='POINT')
normals = [v.normal.copy() for v in ob.data.vertices]
for v in ob.data.vertices:
    p = v.co.copy()
    warp = noise.noise_vector(p * 3.7) * .85
    distances, _ = noise.voronoi(p * 9.5 + warp)
    edge = min(1, max(0, (distances[1] - distances[0]) * 4.2))
    broad = noise.noise(p * 3.8)
    fine = noise.noise(p * 42)
    displacement = .017 * math.sin(edge * 1.57) + .021*broad + .0025*fine
    v.co += normals[v.index] * displacement
    shade = .91 + .075*edge + .10*broad + .025*fine
    # Warm ochre lobules, salmon parenchyma and pale septa as in gross atlases.
    blush = .5 + .5 * noise.noise(p * 4.7 + Vector((8,2,5)))
    base = (.53 + .09*blush, .225 + .10*blush, .105 + .07*blush)
    colors.data[v.index].color = (*[c*shade for c in base], 1)
ob.data.materials.append(gland_mat)
ob.data.update()
# A second, capped section mesh makes the deep anatomical cutaway a solid
# tissue section, not a hollow clipping shell. The viewer toggles visibility.
section = ob.copy()
section.data = ob.data.copy()
section.name = 'Pancreas cutaway'
bpy.context.collection.objects.link(section)
bm = bmesh.new()
bm.from_mesh(section.data)
bmesh.ops.bisect_plane(bm, geom=list(bm.verts)+list(bm.edges)+list(bm.faces), dist=.0001,
                      plane_co=(0,0,.04), plane_no=(0,0,1), clear_outer=True)
boundary = [e for e in bm.edges if e.is_boundary and all(abs(v.co.z-.04)<.001 for v in e.verts)]
bmesh.ops.holes_fill(bm, edges=boundary, sides=0)
bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
bm.to_mesh(section.data)
bm.free()
section.data.update()

# Variable-caliber tubular structures with open ends, instead of capped pipes.
def tube(name, pts, r, material, tissue=False):
    c = bpy.data.curves.new(name, 'CURVE')
    c.dimensions = '3D'
    c.resolution_u = 18
    c.bevel_depth = r
    c.bevel_resolution = 5
    c.use_fill_caps = False
    sp = c.splines.new('BEZIER')
    sp.bezier_points.add(len(pts)-1)
    for i,(p,co) in enumerate(zip(sp.bezier_points, pts)):
        p.co = co
        p.handle_left_type = p.handle_right_type = 'AUTO'
        p.radius = 1 + (.10*math.sin(i*1.9) if tissue else -.08*i/max(1,len(pts)-1))
    o = bpy.data.objects.new(name,c)
    bpy.context.collection.objects.link(o)
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active=o
    bpy.ops.object.convert(target='MESH')
    o.data.materials.append(material)
    if tissue:
        colors=o.data.color_attributes.new(name='Tissue',type='BYTE_COLOR',domain='POINT')
        normals = [v.normal.copy() for v in o.data.vertices]
        for v in o.data.vertices:
            p=v.co.copy()
            variation=noise.noise(p*5)*.05+noise.noise(p*36)*.016
            v.co+=normals[v.index]*variation*.25
            colors.data[v.index].color=(.56+variation,.265+variation*.75,.195+variation*.60,1)
        shell=o.modifiers.new('Bowel wall thickness','SOLIDIFY')
        o.data.materials.append(lumen)
        shell.thickness=.035
        shell.material_offset=1
        bpy.ops.object.modifier_apply(modifier=shell.name)
    o.select_set(False)
    return o

tube('Duodenum',[(-1.65,1.11,-.10),(-2.27,1.0,-.08),(-2.49,.56,-.04),(-2.49,-.28,0),(-2.17,-.89,-.08),(-1.40,-1.06,-.18),(-.38,-.99,-.57),(.13,-.79,-.65),(.22,-.36,-.59)],.235,gut_mat,True)
tube('Superior mesenteric artery',[(-.36,1.08,-.65),(-.43,.45,-.54),(-.57,-.45,-.24),(-.52,-1.67,-.25)],.085,artery)
tube('Celiac axis',[(.05,1.75,-.65),(.06,1.26,-.48),(-.15,1.04,-.36)],.11,artery)
tube('Common hepatic artery',[(-.15,1.04,-.36),(-.65,.99,-.12),(-1.2,1.12,-.04),(-1.55,1.4,.01)],.075,artery)
tube('Gastroduodenal artery',[(-1.25,1.16,-.04),(-1.76,.9,-.03),(-2.07,.35,.12)],.039,artery)
tube('Splenic artery',[(-.15,1.04,-.36),(.45,.98,-.18),(.82,1.08,-.11),(1.19,.95,-.09),(1.6,1.01,-.08),(2.15,.8,-.06)],.053,artery)
tube('Portal vein',[(-.92,-.22,-.31),(-.85,.37,-.36),(-.92,1.05,-.3),(-1.06,1.73,-.27)],.115,vein)
tube('Superior mesenteric vein',[(-.92,-.22,-.25),(-.98,-.78,-.16),(-.99,-1.7,-.16)],.10,vein)
tube('Splenic vein',[(2.13,.59,-.22),(1.05,.36,-.32),(.08,.2,-.42),(-.92,-.22,-.31)],.075,vein)
tube('Common bile duct',[(-1.39,1.82,-.03),(-1.42,1.12,-.03),(-1.55,.43,-.07),(-1.76,-.08,.0),(-2.27,-.21,.08)],.047,duct)
tube('Main pancreatic duct',[(2.16,.69,.04),(1.4,.52,.05),(.55,.34,.09),(-.34,.28,.10),(-1.15,.15,.125),(-1.76,-.08,.13),(-2.27,-.21,.08)],.022,pancreatic_duct)
for x,y in [(1.4,.52),(.84,.37),(.26,.28),(-.25,.28)]:
    tube('Duct branch',[(x,y,.06),(x-.12,y+.11,.055),(x-.24,y+.2,.045)],.009,pancreatic_duct)
for o in bpy.context.scene.objects:
    if o.type=='MESH':
        for p in o.data.polygons:
            is_section = o.name == 'Pancreas cutaway' and all(abs(o.data.vertices[i].co.z-.04)<.001 for i in p.vertices)
            p.use_smooth = not is_section
        o['medical_validation']='pending'
        o['author']='Reem Aljohani'
        o['orientation']='Anterior; viewer left is patient right'
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'pancreas.blend'))
bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT,'pancreas.glb'),export_format='GLB',export_extras=True,export_yup=False)
print('PANCREAS_ASSET_COMPLETE')
