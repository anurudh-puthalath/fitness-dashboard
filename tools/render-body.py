# Renders the gold anatomy figure (front or back) and its muscle-group colour map with Blender's
# Python module (pip install bpy), from the Z-Anatomy FBX models (CC BY-SA 4.0).
#   node tools/body-groups.mjs parts.txt > groups.json     (parts.txt: the muscle model's part names)
#   Z_ANATOMY=<clone>/Resources/Models/FBX/ GROUPS=groups.json \
#     python3 -I tools/render-body.py <front|back> <out.png> <beauty|id> 520 128
#   python3 -I tools/pack-body.py out.png out-id.png img/body/<view>.webp img/body/<view>-ids.png
import bpy, sys, json, math, mathutils, os
view, out, mode, W, SAMPLES = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5])
LOOK = sys.argv[6] if len(sys.argv) > 6 else "pbr"
H = int(W * 2.06)
FBX = os.environ["Z_ANATOMY"]
G = json.load(open(os.environ["GROUPS"]))
ORDER = G["order"]

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=FBX + "MuscularSystem100.fbx")
group_of = {}
for o in list(bpy.data.objects):
    if o.type != "MESH": continue
    g = G["parts"].get(o.name, "other")
    if g is None: bpy.data.objects.remove(o, do_unlink=True)
    else: group_of[o.name] = g
before = set(bpy.data.objects.keys())
bpy.ops.import_scene.fbx(filepath=FBX + "SkeletalSystem100.fbx")
for o in list(bpy.data.objects):
    if o.name in before or o.type != "MESH": continue
    suf = o.name.rsplit(".", 1)[1] if "." in o.name else ""
    if suf not in ("l", "r", "") or "cartilage" in o.name.lower() or "cross section" in o.name.lower():
        bpy.data.objects.remove(o, do_unlink=True)
    else: group_of[o.name] = "bone"
# Skin over the head only, so the face reads as a smooth statue head instead of a bare skull.
before = set(bpy.data.objects.keys())
bpy.ops.import_scene.fbx(filepath=FBX + "Regions of human body100.fbx")
bpy.context.view_layer.update()
for o in list(bpy.data.objects):
    if o.name in before or o.type != "MESH": continue
    bb = [o.matrix_world @ mathutils.Vector(c) for c in o.bound_box]
    zc = sum(p.z for p in bb) / 8
    wide = max(abs(p.x) for p in bb) > 0.125
    if zc < 1.53 or wide or "hair" in o.name.lower() or len(o.data.polygons) < 8: bpy.data.objects.remove(o, do_unlink=True)
    else: group_of[o.name] = "bone"
for o in list(bpy.data.objects):
    if o.type in ("LIGHT", "CAMERA"): bpy.data.objects.remove(o, do_unlink=True)
bpy.context.view_layer.update()

meshes = [o for o in bpy.data.objects if o.type == "MESH"]
for o in meshes:
    n = len(o.data.polygons)
    o.data.polygons.foreach_set("use_smooth", [True] * n)

# The obliques' and lats' flat tendon sheets lie over the six-pack and the lower-back columns; trim
# those sheets (as an anatomy plate would) so the muscles underneath show and can light up.
import bmesh
def x_extent(pred):
    xs = [abs((o.matrix_world @ v.co).x) for o in meshes if pred(o) for v in o.data.vertices]
    return max(xs)
def trim(pred, cut):
    for o in meshes:
        if not pred(o): continue
        bm = bmesh.new(); bm.from_mesh(o.data); mw = o.matrix_world
        dead = [f for f in bm.faces if cut(mw @ f.calc_center_median())]
        bmesh.ops.delete(bm, geom=dead, context="FACES"); bm.to_mesh(o.data); bm.free()
rect = x_extent(lambda o: "Rectus abdominis" in o.name) - 0.004
trim(lambda o: "abdominal oblique" in o.name, lambda p: abs(p.x) < rect)
spine = x_extent(lambda o: o.name.startswith(("Iliocostalis lumborum", "Longissimus thoracis"))) - 0.004
trim(lambda o: o.name.startswith("Latissimus dorsi"), lambda p: abs(p.x) < spine and p.z < 1.12)
bpy.context.view_layer.update()

def centre(pred):
    pts = [o.matrix_world @ mathutils.Vector(c) for o in meshes if pred(o) for c in o.bound_box]
    return sum(pts, mathutils.Vector()) / len(pts)
front_sign = 1 if centre(lambda o: group_of[o.name] == "abs").y > centre(lambda o: group_of[o.name] == "glutes").y else -1
mn = mathutils.Vector((1e9,) * 3); mx = -mn
for o in meshes:
    for c in o.bound_box:
        w = o.matrix_world @ mathutils.Vector(c)
        mn = mathutils.Vector(map(min, mn, w)); mx = mathutils.Vector(map(max, mx, w))
print("BOUNDS", tuple(mn), tuple(mx), "front_sign", front_sign, "meshes", len(meshes))

scene = bpy.context.scene
scene.render.resolution_x, scene.render.resolution_y = W, H
scene.render.film_transparent = True
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"

# Camera: long lens, chest height, square on to the figure.
cz = (mn.z + mx.z) / 2
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
scene.collection.objects.link(cam); scene.camera = cam
cam.data.lens, cam.data.sensor_fit, cam.data.sensor_height = 120, "VERTICAL", 24
height = (mx.z - mn.z) * 1.04
dist = height / 2 / math.tan(math.atan(12 / 120))
side = front_sign if view == "front" else -front_sign
cam.location = (0, side * dist, cz)
cam.rotation_euler = (math.radians(90), 0, math.radians(180) if side > 0 else 0)

if mode == "id":
    scene.render.engine = "BLENDER_WORKBENCH"
    sh = scene.display.shading
    sh.light, sh.color_type = "FLAT", "OBJECT"
    for a in ("show_shadows", "show_cavity", "show_object_outline", "show_specular_highlight", "show_backface_culling", "show_xray"):
        if hasattr(sh, a): setattr(sh, a, False)
    scene.display.render_aa = "OFF"
    scene.view_settings.view_transform = "Raw" if "Raw" in [i.identifier for i in scene.view_settings.bl_rna.properties["view_transform"].enum_items] else "Standard"
    scene.render.dither_intensity = 0
    for o in meshes:
        g = group_of[o.name]
        idx = 0 if g in ("bone", "other") else ORDER.index(g)
        v = (idx + 1) * 10 / 255  # stored as sRGB: pick the linear value that encodes to exactly this byte
        o.color = (v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4, 0, 0, 1)
else:
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = SAMPLES
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces, scene.cycles.glossy_bounces = 6, 4
    if LOOK == "agx":
        scene.view_settings.view_transform = "AgX"; scene.view_settings.look = "AgX - Punchy"
    elif LOOK == "pbr":
        scene.view_settings.view_transform = "Khronos PBR Neutral"
    else:
        scene.view_settings.view_transform = "Standard"
    scene.view_settings.exposure = -0.45
    def gold(name, rough, tint=(1.0, 0.66, 0.22)):
        m = bpy.data.materials.new(name); m.use_nodes = True
        b = m.node_tree.nodes["Principled BSDF"]
        b.inputs["Base Color"].default_value = (*tint, 1)
        b.inputs["Metallic"].default_value = 1.0
        b.inputs["Roughness"].default_value = rough
        return m
    mus, bone = gold("gold", 0.32), gold("bone", 0.36, (0.95, 0.6, 0.2))
    for o in meshes:
        o.data.materials.clear(); o.data.materials.append(bone if group_of[o.name] == "bone" else mus)
    world = bpy.data.worlds.new("w"); scene.world = world; world.use_nodes = True
    nt = world.node_tree; env = nt.nodes.new("ShaderNodeTexEnvironment")
    env.image = bpy.data.images.load(bpy.utils.system_resource("DATAFILES") + "/studiolights/world/studio.exr")
    nt.links.new(env.outputs["Color"], nt.nodes["Background"].inputs["Color"])
    nt.nodes["Background"].inputs["Strength"].default_value = 0.35
    def light(name, loc, energy, size, color=(1, 1, 1)):
        l = bpy.data.objects.new(name, bpy.data.lights.new(name, "AREA"))
        l.data.energy, l.data.size, l.data.color = energy, size, color
        scene.collection.objects.link(l); l.location = loc
        d = mathutils.Vector((0, 0, cz)) - l.location
        l.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    s = side
    light("key", (-1.8, s * 2.2, cz + 1.5), 520, 1.2, (1, 0.98, 0.94))
    light("fill", (2.2, s * 2.4, cz - 0.1), 70, 2.4, (0.8, 0.85, 1))
    light("rimL", (-1.3, -s * 1.4, cz + 0.9), 650, 0.6, (1, 0.95, 0.9))
    light("rimR", (1.3, -s * 1.4, cz + 0.5), 560, 0.6, (1, 0.85, 0.7))
    light("top", (0.3, 0, mx.z + 1.4), 200, 0.9)
scene.render.filepath = out
bpy.ops.render.render(write_still=True)
print("WROTE", out)
