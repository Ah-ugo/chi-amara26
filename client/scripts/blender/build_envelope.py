# build_envelope.py — CHI-AMARA26 envelope for React Three Fiber
#
# Procedurally builds the wedding envelope in Blender, keyframes a preview of
# the opening (seal -> flap -> card rise -> card fly), and exports ONE static,
# named GLB hierarchy to client/public/models/envelope.glb.
#
# Runtime contract (client/src/Invitation.jsx):
#   - Blender Z-up is converted to glTF Y-up by the exporter (export_yup).
#   - Artwork faces -Y in Blender so it faces +Z (camera) in three.js.
#   - Every animated node has rotation 0 at rest and its geometry offset in
#     mesh space, so three.js can pose it directly:
#       Envelope (root) / Envelope_Back / Envelope_Front
#       Flap (origin on the top hinge, geometry hangs -Z) -> Flap_Mesh, Liner
#       Seal (origin at seal centre, child of Flap)      -> Seal_Body, Seal_Face
#       Card (origin at card centre)                     -> Card_Body, Card_Face
#   - The baked keyframes below are a Blender-side preview/reference only.
#     At runtime GSAP + ScrollTrigger scrubs the same choreography (see
#     TIMELINE in Invitation.jsx) because the final card framing depends on
#     the viewport aspect ratio, which a baked animation cannot know.
#   - Card_Face / Seal_Face get their artwork from canvas textures at
#     runtime (proper fonts); their Blender materials are placeholders.
#
# Run (macOS):
#   /Applications/Blender.app/Contents/MacOS/Blender --background \
#     --python client/scripts/blender/build_envelope.py
# Add `-- --save-blend` to also save envelope.blend next to this script
# (open it in Blender to refine the model, then re-run this script).

import math
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(globals().get("__file__", "build_envelope.py")))
OUT_GLB = os.path.normpath(os.path.join(HERE, "..", "..", "public", "models", "envelope.glb"))
SAVE_BLEND = "--save-blend" in sys.argv

# Envelope proportions — keep in sync with W/H/CW/CH in Invitation.jsx
W, H, CW, CH = 3.4, 2.3, 3.0, 2.0
FLAP_DROP = H * 0.6  # flap tip reaches 60% down from the top edge


# ---------------------------------------------------------------- utilities
def srgb(hexcol):
    """'#ecd2b6' -> linear RGB tuple for Principled BSDF."""
    return tuple(((int(hexcol[i:i + 2], 16) / 255.0) ** 2.2) for i in (1, 3, 5))


def material(name, hexcol, roughness=0.88, metallic=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*srgb(hexcol), 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    try:  # keep thin paper double-sided in the glTF export
        mat.use_backface_culling = False
    except Exception:
        pass
    return mat


def set_parent(child, parent):
    if parent is None:
        return child
    bpy.context.view_layer.update()  # matrix_world must include the just-set location
    world = child.matrix_world.copy()
    child.parent = parent
    child.matrix_parent_inverse = parent.matrix_world.inverted()
    child.matrix_world = world
    return child


def empty(name, location, parent=None):
    obj = bpy.data.objects.new(name, None)
    obj.empty_display_type = "PLAIN_AXES"
    obj.location = location
    bpy.context.collection.objects.link(obj)
    return set_parent(obj, parent)


def finish(obj, mat, parent):
    if mat:
        obj.data.materials.append(mat)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    return set_parent(obj, parent)


def box(name, dims, location, mat, parent=None):
    bpy.ops.mesh.primitive_cube_add(location=location)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = dims
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(obj, mat, parent)


def mesh_obj(name, verts, faces, mat, location=(0, 0, 0), parent=None, uvs=None):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    if uvs:  # one UV per face-corner, in face order
        layer = mesh.uv_layers.new(name="UVMap")
        flat = [uv for face in uvs for uv in face]
        for loop, uv in zip(mesh.loops, flat):
            layer.data[loop.index].uv = uv
    obj = bpy.data.objects.new(name, mesh)
    obj.location = location
    bpy.context.collection.objects.link(obj)
    return finish(obj, mat, parent)


def solidify(obj, thickness):
    mod = obj.modifiers.new("Paper thickness", "SOLIDIFY")
    mod.thickness = thickness
    mod.offset = 0.0
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)


def key(obj, frame, rotation_x=None, location=None, scale=None):
    bpy.context.scene.frame_set(frame)
    if rotation_x is not None:
        obj.rotation_euler.x = rotation_x
        obj.keyframe_insert("rotation_euler", index=0, frame=frame)
    if location is not None:
        obj.location = location
        obj.keyframe_insert("location", frame=frame)
    if scale is not None:
        obj.scale = (scale, scale, scale)
        obj.keyframe_insert("scale", frame=frame)


# ------------------------------------------------------------------- clean
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete()
for block in (bpy.data.meshes, bpy.data.cameras, bpy.data.lights):
    for item in list(block):
        if item.users == 0:
            block.remove(item)

# --------------------------------------------------------------- materials
mat_cream = material("EnvelopeCream", "#ecd2b6")
mat_back = material("EnvelopeBack", "#c99a72")
mat_liner = material("LinerCharcoal", "#3b3e44", roughness=0.6)
mat_card = material("CardIvory", "#fbf6ee")
mat_card_face = material("CardFacePlaceholder", "#fbf6ee", roughness=0.8)
mat_brass = material("BrassSeal", "#8a5d34", roughness=0.35, metallic=0.85)
mat_seal_face = material("SealFacePlaceholder", "#dcb98a", roughness=0.35, metallic=0.4)

# -------------------------------------------------------------------- build
root = empty("Envelope", (0, 0, 0))

# Back board (behind everything, +Y side)
box("Envelope_Back", (W, 0.02, H), (0, 0.035, 0), mat_back, root)

# Front pocket with the signature V notch, paper-thin solidified sheet
pocket_pts = [(-W / 2, -H / 2), (W / 2, -H / 2), (W / 2, H / 2), (0, H * 0.04), (-W / 2, H / 2)]
front = mesh_obj(
    "Envelope_Front",
    [(x, -0.055, z) for x, z in pocket_pts],
    [list(range(len(pocket_pts)))],
    mat_cream,
    parent=root,
)
solidify(front, 0.02)

# Card: group at card centre -> ivory body + textured face plane (front, -Y)
card_root = empty("Card", (0, -0.04, 0), root)
box("Card_Body", (CW, 0.012, CH), (0, -0.04, 0), mat_card, card_root)
cy = -0.048  # face plane sits just in front of the card body
mesh_obj(
    "Card_Face",
    [(-CW / 2, cy, -CH / 2), (CW / 2, cy, -CH / 2), (CW / 2, cy, CH / 2), (-CW / 2, cy, CH / 2)],
    [(0, 1, 2, 3)],
    mat_card_face,
    parent=card_root,
    uvs=[[(0, 0), (1, 0), (1, 1), (0, 1)]],
)

# Flap: hinge empty on the top edge, triangle geometry hanging down from it
flap_root = empty("Flap", (0, -0.07, H / 2), root)
flap_mesh = mesh_obj(
    "Flap_Mesh",
    [(-W / 2, 0, 0), (W / 2, 0, 0), (0, 0, -FLAP_DROP)],
    [(0, 1, 2)],
    mat_cream,
    location=(0, -0.07, H / 2),
    parent=flap_root,
)
solidify(flap_mesh, 0.012)
liner = mesh_obj(
    "Liner",
    [(-W / 2, 0, 0), (W / 2, 0, 0), (0, 0, -FLAP_DROP)],
    [(2, 1, 0)],
    mat_liner,
    location=(0, -0.058, H / 2),
    parent=flap_root,
)

# Wax seal: child of the flap so it rides the hinge; body + face disc
seal_root = empty("Seal", (0, -0.095, H / 2 - H * 0.5), flap_root)
bpy.ops.mesh.primitive_cylinder_add(
    radius=0.26, depth=0.06, vertices=40,
    location=(0, -0.095, H / 2 - H * 0.5), rotation=(math.pi / 2, 0, 0),
)
seal_body = bpy.context.object
seal_body.name = "Seal_Body"
bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
bevel = seal_body.modifiers.new("Soft rim", "BEVEL")
bevel.width = 0.015
bevel.segments = 2
finish(seal_body, mat_brass, seal_root)
bpy.ops.mesh.primitive_circle_add(
    radius=0.24, fill_type="NGON",
    location=(0, -0.128, H / 2 - H * 0.5), rotation=(math.pi / 2, 0, 0),
)
seal_face = bpy.context.object
seal_face.name = "Seal_Face"
bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
finish(seal_face, mat_seal_face, seal_root)

# ------------------------------------------- preview keyframes (30 fps)
# Mirrors the GSAP timeline in Invitation.jsx (times in seconds -> frames):
#   seal 0.00-0.32 | flap+lift 0.32-1.32 | rise 0.70-1.55 | fly 1.55-2.45
scene = bpy.context.scene
scene.frame_start, scene.frame_end = 1, 90
scene.render.fps = 30

key(seal_root, 1, scale=1.0)
key(seal_root, 10, scale=1.0)
key(seal_root, 20, scale=0.001)

key(flap_root, 1, rotation_x=0.0)
key(flap_root, 10, rotation_x=0.0)
key(flap_root, 40, rotation_x=-(math.pi + 0.22))  # folds back behind the body

key(card_root, 1, location=(0, -0.04, 0), scale=1.0)
key(card_root, 22, location=(0, -0.04, 0), scale=1.0)
key(card_root, 47, location=(0, -0.04, 1.35), scale=1.0)   # slides up out of the pocket
key(card_root, 74, location=(0, -2.6, 1.35), scale=1.35)  # flies toward viewer
bpy.context.scene.frame_set(1)

# -------------------------------------------------------------------- export
export_objects = [root] + list(root.children_recursive)
bpy.ops.object.select_all(action="DESELECT")
for obj in export_objects:
    obj.select_set(True)
bpy.context.view_layer.objects.active = root

os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=OUT_GLB,
    export_format="GLB",
    use_selection=True,
    export_apply=True,
    export_animations=False,  # runtime posing is GSAP-driven (see header)
    export_yup=True,
)

if SAVE_BLEND:
    blend_path = os.path.join(HERE, "envelope.blend")
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    print("Saved blend:", blend_path)

print("Exported:", OUT_GLB)
print("Nodes:", [obj.name for obj in export_objects])
