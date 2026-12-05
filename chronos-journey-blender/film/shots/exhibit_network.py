"""Programs page, program 02: a constellation of fields of expertise.

Ten disciplines as small machined instruments (a lit glass core in a metal
ring), joined by fine rods where one field feeds another, with product
development in Chronos red. The page says it is an illustrative map, not a
list of courses. Positions follow the old live exhibit, so the page's labels
stay where visitors knew them; sidecar() exports where each node is in every
frame, and the page puts its text labels there.
"""

import math
import random

from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

from kit import core

FRAMES = 32
# id, name, cluster, tier, position (x, up, towards the viewer)
NODES = [
    ("cs", "Computer science", "front", (-1.3, 1.05, 0.95)),
    ("software", "Software engineering", "middle", (-0.65, 1.65, -0.55)),
    ("security", "Cybersecurity", "back", (-1.75, 0.36, -1.15)),
    ("networks", "Networks", "back", (-1.32, -0.18, -1.4)),
    ("ai", "AI / Data", "middle", (0.08, 0.74, -0.05)),
    ("electronics", "Electronics", "front", (-1.03, -0.74, 1.05)),
    ("mechanics", "Mechanical design", "front", (1.22, 0.1, 0.72)),
    ("architecture", "Architecture / Design", "middle", (1.65, 1.02, -0.9)),
    ("robotics", "Robotics", "middle", (0.15, -0.62, -0.48)),
    ("product", "Product development", "front", (1.1, -1.32, 1.2)),
]
SUPPORTS = [
    ("algorithms", (-1.6, 1.65, -1.3), ("cs", "software")),
    ("data", (0.22, 1.4, -1.25), ("software", "ai")),
    ("simulation", (1.78, -0.75, -1.1), ("mechanics", "architecture")),
    ("control", (-0.64, -1.52, -0.65), ("electronics", "robotics")),
]
LINKS = [
    ("cs", "software"),
    ("cs", "security"),
    ("security", "networks"),
    ("networks", "ai"),
    ("software", "ai"),
    ("cs", "ai"),
    ("ai", "robotics"),
    ("electronics", "robotics"),
    ("mechanics", "robotics"),
    ("architecture", "mechanics"),
    ("mechanics", "product"),
    ("robotics", "product"),
    ("software", "product"),
]
# The old exhibit's units, as metres on a desk: the whole map is about 0.5 m wide.
UNIT = 0.14


def _at(p):
    x, up, near = p
    return Vector((x * UNIT, -near * UNIT, up * UNIT))


def _rod(name, a, b, radius, mat):
    middle = (a + b) / 2
    rod = core.cylinder(name, radius, (b - a).length, middle, mat=mat, verts=12)
    rod.rotation_euler = (b - a).to_track_quat("Z", "Y").to_euler()
    return rod


def build(scene, aspect):
    rng = random.Random(6)
    steel = core.principled("NodeRing", (0.62, 0.64, 0.66), rough=0.26, metal=1.0)
    core.add_noise_roughness(steel, scale=90, amount=0.07)
    dark = core.principled("NodeCollar", (0.03, 0.035, 0.04), rough=0.35, metal=0.9)
    rod = core.principled("Rod", (0.2, 0.24, 0.29), rough=0.34, metal=1.0)
    glass = core.principled("NodeGlass", (0.9, 0.95, 1.0), rough=0.04, transmission=1.0, ior=1.5)
    blue = core.emission("CoreBlue", (0.1, 0.38, 1.0), 4.5)
    pale = core.emission("CorePale", (0.2, 0.45, 1.0), 2.4)
    red = core.emission("CoreRed", (1.0, 0.06, 0.04), 5.0)
    places = {}
    for key, _, tier, p in NODES:
        at = _at(p)
        places[key] = at
        scale = {"front": 2.1, "middle": 1.75, "back": 1.4}[tier] * (1.25 if key == "product" else 1.0)
        core.sphere(key + "_glass", 0.014 * scale, at, glass, segs=32)
        core.sphere(key + "_core", 0.0062 * scale, at, red if key == "product" else blue if tier != "back" else pale, segs=16)
        tilt = (rng.uniform(52, 78), rng.uniform(-24, 24), rng.uniform(0, 180))
        ring = core.lathe(key + "_ring", [(0.0235 * scale, -0.0016), (0.0262 * scale, -0.0016), (0.0262 * scale, 0.0016), (0.0235 * scale, 0.0016), (0.0235 * scale, -0.0016)], at, tilt, steel, segs=64)
        ring.data.shade_smooth()
        halo = core.lathe(key + "_halo", [(0.033 * scale, -0.0007), (0.0344 * scale, -0.0007), (0.0344 * scale, 0.0007), (0.033 * scale, 0.0007), (0.033 * scale, -0.0007)], at, (tilt[0] - 34, tilt[1] + 40, tilt[2]), dark if key != "product" else steel, segs=64)
        halo.data.shade_smooth()
    for key, p, _ in SUPPORTS:
        places[key] = _at(p)
        core.sphere(key + "_bead", 0.008, places[key], steel, segs=20)
    for a, b in LINKS:
        _rod("link", places[a], places[b], 0.0016, rod)
    for key, _, links in SUPPORTS:
        for other in links:
            _rod("support", places[key], places[other], 0.0009, dark)
    core.studio(scene, key=420, rim=760, fill=90, radius=0.5)
    return {"camera": core.Camera(scene, lens=62), "scene": scene, "places": places}


def frame(state, t, aspect):
    yaw = math.radians(core.lerp(-16, 16, t))
    distance = 1.5
    eye = (distance * math.sin(yaw), -distance * math.cos(yaw), 0.06)
    state["camera"].set(eye, (0, 0, 0.012), lens=62, focus=(0, 0, 0), fstop=9)


def sidecar(state, aspect):
    """Where every discipline is in every frame: x across and y down, 0 to 1."""
    scene, camera = state["scene"], state["camera"].obj
    frames = []
    for index in range(FRAMES):
        frame(state, index / (FRAMES - 1), aspect)
        scene.view_layers[0].update()
        row = []
        for key, *_ in NODES:
            view = world_to_camera_view(scene, camera, state["places"][key])
            row += [round(view.x, 4), round(1 - view.y, 4)]
        frames.append(row)
    return {"nodes": [{"id": key, "name": name, "tier": tier} for key, name, tier, _ in NODES], "frames": frames}
