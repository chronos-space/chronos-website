"""Render a shot of the homepage film.

    blender -b --python chronos-journey-blender/film/render.py -- --shot departure

Options (after the `--`):
    --shot NAME       departure, consumption, commitment, production or society
    --aspect wide     wide (16:9, desktops) or tall (9:16, phones)
    --frames all      "all", or a list such as 0,12,23
    --preview         a quarter of the pixels and fewer samples, for composing
    --out DIR         where the PNG frames go (default .cache/film/frames)
    --blend           also save the built scene as a .blend, to open and edit

Run it with the film's own Blender profile so the MPFB add-on is found:
    BLENDER_USER_RESOURCES=.cache/film/blender-user
A shot builds its scene once and then only moves the camera per frame.
"""

import argparse
import importlib
import os
import sys
import time

import bpy

FILM = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(FILM))
sys.path.insert(0, FILM)

from kit import core, humans  # noqa: E402

# The masters the site's frames are encoded from.
# "exhibit" is the Programs page: one subject, alone, on a transparent ground.
SIZES = {"wide": (1600, 900), "tall": (720, 1280), "exhibit": (1200, 840)}


def main():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--shot", required=True)
    parser.add_argument("--aspect", default="wide", choices=SIZES)
    parser.add_argument("--frames", default="all")
    parser.add_argument("--preview", action="store_true")
    parser.add_argument("--scale", type=float, default=None)
    parser.add_argument("--samples", type=int, default=None)
    parser.add_argument("--out", default=os.path.join(REPO, ".cache", "film", "frames"))
    parser.add_argument("--blend", action="store_true")
    args = parser.parse_args(argv)

    started = time.time()
    shot = importlib.import_module("shots." + args.shot)
    scene = core.reset()
    humans.reset()
    width, height = SIZES[args.aspect]
    scale = args.scale or (0.6 if args.preview else 1.0)
    core.setup_render(
        scene,
        int(width * scale),
        int(height * scale),
        samples=args.samples or (64 if args.preview else 160),
        noise=0.06 if args.preview else 0.025,
        transparent=args.aspect == "exhibit",
    )
    state = shot.build(scene, args.aspect)
    print(f"[film] built {args.shot} in {time.time() - started:.1f}s")

    count = shot.FRAMES
    frames = (
        range(count) if args.frames == "all" else [int(f) for f in args.frames.split(",")]
    )
    folder = os.path.join(args.out, args.shot, args.aspect + ("-preview" if args.preview else ""))
    os.makedirs(folder, exist_ok=True)
    # A shot can describe itself for the page (the network's label positions).
    if hasattr(shot, "sidecar"):
        import json

        with open(os.path.join(folder, "sidecar.json"), "w") as f:
            json.dump(shot.sidecar(state, args.aspect), f, separators=(",", ":"))
    if args.blend:
        shot.frame(state, 0.5, args.aspect)
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(folder, args.shot + ".blend"))
    for index in frames:
        path = os.path.join(folder, f"{index:03d}.png")
        if os.path.isfile(path) and not args.preview and args.frames == "all":
            continue  # resume an interrupted render
        t = index / (count - 1) if count > 1 else 0.0
        shot.frame(state, t, args.aspect)
        scene.render.filepath = path
        tick = time.time()
        bpy.ops.render.render(write_still=True)
        print(f"[film] {args.shot} {args.aspect} frame {index}: {time.time() - tick:.1f}s")
    print(f"[film] done in {time.time() - started:.1f}s -> {folder}")


main()
