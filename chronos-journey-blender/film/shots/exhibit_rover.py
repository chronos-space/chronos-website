"""Programs page, program 01: the Chronos educational rover, alone in a dark studio.

The lab's own model (rover-blender/), path traced. Scrolling past the program
walks the camera part of the way round it while it rolls forward a little.
Rendered with alpha, so it sits on the page's own background.
"""

import math

import bpy
from mathutils import Matrix

from kit import core, props

FRAMES = 32
# How far the wheels turn over the shot (radians).
ROLL = 1.5


def _refine():
    """The model's flat colours, given the surface each real material has."""
    for mat in bpy.data.materials:
        name = mat.name
        if not mat.node_tree:
            continue
        bsdf = next((n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if not bsdf:
            continue
        if name.startswith("Anodized"):
            # Dyed anodizing: the colour stays its own under a light, it doesn't go pale.
            bsdf.inputs["Metallic"].default_value = 0.72
            bsdf.inputs["Roughness"].default_value = 0.44
            core.add_bump_noise(mat, scale=2600, strength=0.07, distance=0.00004)
        elif "tire rubber" in name:
            bsdf.inputs["Roughness"].default_value = 0.78
            core.add_bump_noise(mat, scale=700, strength=0.3, distance=0.00015)
        elif "PCB" in name:
            bsdf.inputs["Roughness"].default_value = 0.42
            bsdf.inputs["Coat Weight"].default_value = 0.7
            bsdf.inputs["Coat Roughness"].default_value = 0.12
        elif "steel" in name or "aluminium" in name:
            bsdf.inputs["Metallic"].default_value = 1.0
            core.add_noise_roughness(mat, scale=160, amount=0.08)
        elif "polymer" in name or "insulation" in name:
            core.add_noise_roughness(mat, scale=120, amount=0.07)


def build(scene, aspect):
    rover = props.rover((0, 0, 0), rot_z=0, scale=1.0)
    _refine()
    lo, hi = core.bounds(rover)
    size = max(hi.x - lo.x, hi.y - lo.y)
    start = (-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, -lo.z)
    rover.location = start
    # Each wheel turns about its own axle, wherever its origin happens to be.
    wheels = []
    for obj in rover.children_recursive:
        if obj.name.startswith("Wheel_") and "__Assembly" in obj.name:
            w_lo, w_hi = core.bounds(obj)
            centre = obj.parent.matrix_world.inverted() @ ((w_lo + w_hi) / 2)
            wheels.append((obj, obj.matrix_local.copy(), centre, (w_hi.z - w_lo.z) / 2))
    core.studio(scene, key=440, rim=760, fill=100, radius=size * 1.5)
    core.shadow_catcher(size * 8)
    return {"camera": core.Camera(scene, lens=70), "size": size, "height": hi.z - lo.z, "rover": rover, "start": start, "wheels": wheels}


def frame(state, t, aspect):
    size, height = state["size"], state["height"]
    angle = ROLL * (t - 0.5)
    radius = state["wheels"][0][3] if state["wheels"] else 0.03
    # The rover's front is -Y: it rolls that way, exactly as far as its wheels turn.
    drive = -angle * radius
    x, y, z = state["start"]
    state["rover"].location = (x, y + drive, z)
    for obj, rest, centre, _ in state["wheels"]:
        obj.matrix_local = Matrix.Translation(centre) @ Matrix.Rotation(angle, 4, "X") @ Matrix.Translation(-centre) @ rest
    yaw = math.radians(core.lerp(-58, -22, t))
    distance = size * 2.55
    eye = (distance * math.sin(yaw), drive - distance * math.cos(yaw), size * core.lerp(1.2, 1.05, t))
    target = (0, drive, height * 0.36)
    state["camera"].set(eye, target, lens=70, focus=(0, drive, height * 0.5), fstop=11)
