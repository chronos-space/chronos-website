"""Close-up stills of the Ishara glove, in the exhibit film's studio.

    blender -b --factory-startup --python glove-blender/render_previews.py -- [--views hero,wrist,card] [--samples 160] [--out DIR]

writes one PNG a view, on a transparent ground, to glove-blender/previews/
unless --out says otherwise:
- hero (1600 x 1200): the hand raised, three-quarters from the thumb side;
- wrist (1600 x 1200): the wrist unit and its display, close;
- card (2560 x 1600): the whole glove, for a project's picture (16:10).
"""

import argparse
import math
import os
import sys

import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(REPO, "chronos-journey-blender", "film"))

import build_ishara as ishara  # noqa: E402
from kit import core  # noqa: E402

VIEWS = {
    # yaw round the hand (0: in front of its back), height, distance (hand sizes), lens, what to look at, closure, size
    "hero": (-28, 0.5, 2.55, 85, "centre", 0.18, (1600, 1200)),
    "wrist": (-16, 0.35, 0.62, 100, "Ishara_display", 0.18, (1600, 1200)),
    "card": (-24, 0.5, 4.4, 85, "centre", 0.15, (2560, 1600)),
}


def centre_of(name):
    obj = bpy.data.objects[name]
    deps = bpy.context.evaluated_depsgraph_get()
    mesh = obj.evaluated_get(deps).to_mesh()
    c = sum((obj.matrix_world @ v.co for v in mesh.vertices), Vector()) / len(mesh.vertices)
    obj.evaluated_get(deps).to_mesh_clear()
    return c


def main():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--views", default=",".join(VIEWS))
    parser.add_argument("--samples", type=int, default=160)
    parser.add_argument("--scale", type=float, default=1.0)
    parser.add_argument("--out", default=os.path.join(HERE, "previews"))
    args = parser.parse_args(argv)

    scene = core.reset()
    core.setup_render(scene, int(1600 * args.scale), int(1200 * args.scale), samples=args.samples, noise=0.02, transparent=True)
    scene.render.image_settings.color_depth = "8"  # stills to look at, not masters to encode
    root, rig = ishara.build()
    root.rotation_euler = (math.radians(58), 0, math.radians(-12))
    ishara.pose(rig, 0.0)
    lo, hi = core.bounds(root)
    root.location = (-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, 0.035 - lo.z)
    lo, hi = core.bounds(root)
    size = max(hi.x - lo.x, hi.z - lo.z)
    ishara.clear_screen(core.studio(scene, radius=size * 1.3, **ishara.STUDIO))
    core.shadow_catcher(size * 8)
    camera = core.Camera(scene, lens=85)
    os.makedirs(args.out, exist_ok=True)
    for name in args.views.split(","):
        yaw, height, distance, lens, target, closure, (w, h) = VIEWS[name]
        scene.render.resolution_x, scene.render.resolution_y = int(w * args.scale), int(h * args.scale)
        ishara.pose(rig, closure)
        centre = (lo + hi) / 2 if target == "centre" else centre_of(target)
        a = math.radians(yaw)
        d = size * distance
        eye = (centre.x + d * math.sin(a), centre.y - d * math.cos(a), centre.z + size * height)
        camera.set(eye, centre, lens=lens, focus=centre, fstop=8 if name != "wrist" else 5.6)
        scene.render.filepath = os.path.join(args.out, f"{name}.png")
        bpy.ops.render.render(write_still=True)
        print("[ishara] preview", name)


main()
