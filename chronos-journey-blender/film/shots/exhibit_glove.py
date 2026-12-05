"""Programs page, program 03: the sensor glove concept, held up in a dark studio.

The lab's own rigged model (glove-blender/), path traced: knitted cloth, flex
sensors, routed leads and the wrist electronics. Scrolling past the program
moves the camera round the back of the hand while the fingers close a little,
using the model's own "PartialClosure" action. It stays a concept
visualization, as the page says.
"""

import math
import os

import bpy

from kit import core

FRAMES = 32
SOURCE = os.path.join(core.REPO, "glove-blender", "chronos_sign_glove.blend")
ROOT = "CHRONOS_GLOVE_ASSET"


def build(scene, aspect):
    with bpy.data.libraries.load(SOURCE, link=False) as (source, target):
        target.objects = list(source.objects)
        target.actions = list(source.actions)
    root = next(o for o in target.objects if o and o.name.startswith(ROOT))
    family = {root, *root.children_recursive}
    for obj in target.objects:
        if obj in family:
            scene.collection.objects.link(obj)
        elif obj:
            bpy.data.objects.remove(obj)  # the file's own camera, lights and backdrop
    rig = next(o for o in family if o.type == "ARMATURE")
    action = next((a for a in target.actions if a and a.name.startswith("PartialClosure")), None)
    if action:
        rig.animation_data_create()
        rig.animation_data.action = action
        # Blender 4.4 and newer: an action plays only through one of its slots.
        slots = getattr(action, "slots", None)
        if slots and hasattr(rig.animation_data, "action_slot"):
            rig.animation_data.action_slot = slots[0]
        print("[film] glove action", action.name, tuple(action.frame_range))
    for mat in bpy.data.materials:
        if not mat.node_tree:
            continue
        bsdf = next((n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if not bsdf:
            continue
        if any(word in mat.name for word in ("knit", "cuff", "textile", "stitching")):
            # Cloth: soft, with the faint fuzz that catches a light from behind,
            # and the weave itself as fine relief.
            bsdf.inputs["Sheen Weight"].default_value = 0.22
            bsdf.inputs["Sheen Roughness"].default_value = 0.45
            bsdf.inputs["Roughness"].default_value = max(0.82, bsdf.inputs["Roughness"].default_value)
            if not bsdf.inputs["Normal"].links:
                core.add_bump_noise(mat, scale=3200, strength=0.35, distance=0.00012)
            for node in mat.node_tree.nodes:
                if node.type == "NORMAL_MAP":
                    node.inputs["Strength"].default_value = 1.4  # the weave, a little deeper
        elif "solder mask" in mat.name:
            bsdf.inputs["Coat Weight"].default_value = 0.7
            bsdf.inputs["Coat Roughness"].default_value = 0.12
    # The model lies flat, fingers towards +Y, back of the hand up. Hold it up
    # like a hand raised to show its back, a little above the floor.
    root.rotation_euler = (math.radians(58), 0, math.radians(-12))
    scene.frame_set(1)
    lo, hi = core.bounds(root)
    root.location = (-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, 0.035 - lo.z)
    lo, hi = core.bounds(root)
    size = max(hi.x - lo.x, hi.z - lo.z)
    core.studio(scene, key=560, rim=1300, fill=130, radius=size * 1.3)
    core.shadow_catcher(size * 8)
    # The action closes the hand by its middle frame and opens it again; the
    # film uses the start of the closing: fingers curling, not a fist.
    first, last = action.frame_range if action else (1, 1)
    frames = (first, first + (last - first) * 0.3)
    return {"camera": core.Camera(scene, lens=75), "scene": scene, "size": size, "centre": (lo + hi) / 2, "frames": frames}


def frame(state, t, aspect):
    first, last = state["frames"]
    # The fingers close to the action's fullest point, eased, and the camera never stops.
    state["scene"].frame_set(int(round(core.lerp(first, last, core.ease(t)))))
    size, centre = state["size"], state["centre"]
    yaw = math.radians(core.lerp(-34, 26, t))
    distance = size * 3.1
    eye = (centre.x + distance * math.sin(yaw), centre.y - distance * math.cos(yaw), centre.z + size * 0.75)
    state["camera"].set(eye, centre, lens=75, focus=centre, fstop=11)
