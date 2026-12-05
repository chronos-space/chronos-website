"""Chapter 3, Commitment: a small workshop, late, one lamp on.

The graduate stayed. He and a colleague work on the rover prototype at the
bench, in a pool of warm light, with the town's night outside the window.
The camera looks towards +Y; the bench stands against the back wall.
"""

import math
import random

from kit import core, humans, props

FRAMES = 32
BENCH = (1.0, 2.6)
TOP = 0.92


def _room():
    wall = core.ph_material("plastered_wall_04", "Wall", size=3.2, value=0.5, saturation=0.5, tint=(0.72, 0.8, 0.9), bump=0.5)
    floor = core.ph_material("garage_floor", "Floor", size=1.9, value=0.4, rough_scale=0.8, bump=0.3)
    ceiling = core.principled("Ceiling", (0.2, 0.2, 0.2), rough=0.9)
    core.plane("floor", (16, 16), (0, -2, 0), mat=floor)
    core.plane("ceiling", (16, 16), (0, -2, 3.4), (180, 0, 0), ceiling)
    core.box("back", (12, 0.2, 3.4), (0, 3.1, 1.7), mat=wall)
    core.box("right", (0.2, 16, 3.4), (4.7, -2, 1.7), mat=wall)
    core.box("behind", (12, 0.2, 3.4), (0, -9, 1.7), mat=wall)
    # Left wall, with a steel-framed window in it.
    x, y0, y1, z0, z1 = -4.6, -1.9, 1.9, 0.95, 2.8
    core.box("left_low", (0.2, 16, z0), (x, -2, z0 / 2), mat=wall)
    core.box("left_high", (0.2, 16, 3.4 - z1), (x, -2, (3.4 + z1) / 2), mat=wall)
    core.box("left_a", (0.2, y0 + 10, z1 - z0), (x, (y0 - 10) / 2, (z0 + z1) / 2), mat=wall)
    core.box("left_b", (0.2, 6 - y1, z1 - z0), (x, (6 + y1) / 2, (z0 + z1) / 2), mat=wall)
    frame = core.principled("WindowFrame", (0.02, 0.021, 0.023), rough=0.4, metal=0.8)
    for i in range(7):
        y = y0 + (y1 - y0) * i / 6
        core.box("bar", (0.05, 0.035, z1 - z0), (x, y, (z0 + z1) / 2), mat=frame)
    for z in (z0, (z0 + z1) / 2 + 0.25, z1):
        core.box("bar", (0.05, y1 - y0, 0.035), (x, (y0 + y1) / 2, z), mat=frame)
    core.plane("glass", (z1 - z0, y1 - y0), (x, (y0 + y1) / 2, (z0 + z1) / 2), (0, 90, 0), core.glass("Glass", reflect=0.8))
    core.box("ledge", (0.34, y1 - y0 + 0.1, 0.04), (x + 0.12, (y0 + y1) / 2, z0 - 0.02), mat=core.principled("Ledge", (0.3, 0.3, 0.3), rough=0.5), bevel=0.006)
    props.city_backdrop("Town", (500, 160), (-70, 30, 14), (90, 0, 90), density=0.42, strength=30.0, scale=0.35)


def _bench(rng):
    bx, by = BENCH
    props.workbench("Bench", (2.7, 0.82, TOP), (bx, by, 0))
    props.pegboard("Pegboard", (2.5, 0.95), (bx, 2.985, 1.72), colour=(0.07, 0.085, 0.1))
    hang = [("adjustable_wrench", -0.95, 1.9), ("pliers", -0.7, 2.0), ("ratchet_wrench", -0.5, 1.92), ("screwdriver", -0.3, 1.9), ("pliers", 0.95, 1.95), ("adjustable_wrench", 0.7, 1.86), ("screwdriver", 0.5, 1.88), ("ratchet_wrench", 1.1, 1.9)]
    for asset, dx, z in hang:
        core.ph_model(asset, (bx + dx, 2.965, z), rot_z=rng.uniform(-6, 6))
    for dx in (-0.1, 0.02, 0.14):
        tool = core.ph_model("combination_wrench", (bx + dx, 2.965, 1.72), rot_z=0)
        tool.rotation_euler = (math.radians(90), 0, 0)
    shelf = core.ph_material("plywood", "Shelf", size=0.5, value=0.7)
    core.box("shelf", (2.5, 0.26, 0.03), (bx, 2.87, 2.36), mat=shelf)
    for dx, asset, r in ((-0.95, "plastic_crate_02", 4), (-0.35, "plastic_crate_01", 90), (0.25, "metal_toolbox", -3), (0.85, "plastic_crate_02", -6)):
        core.ph_model(asset, (bx + dx, 2.87, 2.375), rot_z=r)
    # On the bench: the prototype, a laptop, the lamp and the mess of real work.
    rover = props.rover((bx + 0.28, by - 0.06, TOP), rot_z=28, scale=1.5)
    props.laptop("Laptop", (bx - 0.72, by + 0.02, TOP), rot_z=14, strength=2.6)
    lamp = core.ph_model("desk_lamp_arm_01", (bx + 1.02, by + 0.22, TOP + 0.09), rot_z=-55)
    core.ph_model("screwdrivers_02", (bx - 0.2, by - 0.22, TOP + 0.01), rot_z=30)
    core.ph_model("measuring_tape_01", (bx + 0.72, by - 0.2, TOP), rot_z=50)
    core.ph_model("binder_notebook", (bx - 1.02, by - 0.24, TOP), rot_z=-8, scale=0.6)
    core.ph_model("plastic_crate_01", (bx + 0.85, by + 0.2, TOP), rot_z=80)
    core.ph_model("Drill_01", (bx + 0.62, by + 0.12, TOP + 0.01), rot_z=200)
    wrench = core.ph_model("combination_wrench", (bx - 0.02, by - 0.3, TOP + 0.012), rot_z=64)
    core.ph_model("potted_plant_04", (bx - 1.18, by + 0.26, TOP))
    core.ph_model("metal_toolbox", (bx - 0.4, by, 0.25), rot_z=4)
    core.ph_model("cardboard_box_01", (bx + 0.5, by, 0.25), rot_z=92)
    return rover


def _furniture(rng):
    shelves = core.ph_model("steel_frame_shelves_01", (-1.55, 2.72, 0), scale=0.1)
    for z, items in ((0.52, ("cardboard_box_01", "plastic_crate_02")), (0.98, ("plastic_crate_02", "cardboard_box_01")), (1.44, ("cardboard_box_01", "plastic_crate_01"))):
        for dx, asset in zip((-0.27, 0.25), items):
            core.ph_model(asset, (-1.55 + dx, 2.72, z), rot_z=90 + rng.uniform(-8, 8))
    core.ph_model("tool_cart", (3.25, 2.5, 0), rot_z=0)
    core.ph_model("metal_tool_chest", (3.25, 2.5, 0.93), rot_z=0)
    core.ph_model("korean_fire_extinguisher_01", (4.35, 1.3, 0), rot_z=-90)
    core.ph_model("worn_metal_rack", (-3.6, 2.7, 0), rot_z=0)
    core.ph_model("cardboard_box_01", (-3.6, 2.7, 0.95), rot_z=80)
    core.ph_model("potted_plant_02", (-4.05, 0.3, 0), rot_z=40)
    core.ph_model("metal_stool_02", (-0.6, 1.2, 0), rot_z=10)


def build(scene, aspect):
    rng = random.Random(5)
    core.world_hdri(scene, "qwantani_dusk_2_puresky", strength=0.03, rotate=250)
    _room()
    _bench(rng)
    _furniture(rng)
    bx, by = BENCH

    hero = humans.Person("Hero", outfit="male_casualsuit01")
    hero.colours(top=core.srgb("#3d4a57"), bottom=core.srgb("#1d2a3c"), shoes=core.srgb("#0d0e10"), hair=core.srgb("#120d0a"))
    hero.at_bench(reach=0.6, lean=12, look_down=20)
    hero.head(turn=-14)
    hero.place((bx - 0.52, by - 0.86, 0), facing=(0.1, 1)).ground()

    core.ph_model("metal_stool_01", (bx + 0.9, by - 0.95, 0))
    mate = humans.Person("Colleague", gender=0.0, skin="young_caucasian_female", outfit="female_casualsuit01", hair="ponytail01", height=1.66, shoes="shoes06")
    mate.colours(top=core.srgb("#9c3231"), bottom=core.srgb("#15171a"), shoes=core.srgb("#c9c9c9"), hair=core.srgb("#1a100a"))
    mate.seated(spread=0.05, lean=14)
    mate.arm("L", (0.25, -0.5, -0.8), (-0.15, -1, 0.12), (-0.2, -1, -0.1))
    mate.arm("R", (-0.22, -0.55, -0.8), (0.1, -1, 0.2), (0.1, -1, 0.0))
    mate.fingers("R", 0.2, 0.2).fingers("L", 0.4, 0.3)
    mate.head(down=22, turn=-6)
    mate.place((bx + 0.9, by - 0.93, 0), facing=(-0.3, 1), seat=0.86)

    # The pendant over the bench: the pool of light the scene lives in.
    core.ph_model("hanging_industrial_lamp", (bx + 0.1, by - 0.25, 3.4))
    core.sphere("bulb", 0.045, (bx + 0.1, by - 0.25, 2.2), core.emission("Bulb", core.kelvin(2900), 22.0), segs=12)
    pendant = core.spot_light("pendant", (bx + 0.1, by - 0.25, 2.16), (bx + 0.1, by - 0.25, 0), 2600, angle=118, blend=0.55, colour=core.kelvin(2900), radius=0.07)
    desk = core.spot_light("desk_lamp", (bx + 0.86, by + 0.06, TOP + 0.58), (bx + 0.3, by - 0.05, TOP + 0.08), 260, angle=75, blend=0.6, colour=core.kelvin(3100), radius=0.04)
    # Night through the window: a cold slant of light across the floor.
    core.sun_light("moon", (1.0, 0.28, -0.42), 5.0, (0.5, 0.66, 1.0), angle=2.0)
    core.area_light("sky", (-5.6, 0, 2.2), (0, 0.5, 1.0), 520, 3.4, (0.5, 0.66, 1.0), size_y=1.8)
    core.area_light("fill", (-1.5, -6, 2.6), (0.5, 1, 1), 110, 4, (0.6, 0.72, 1.0))
    core.spot_light("rim", (2.9, 2.2, 2.6), (bx + 0.3, by - 0.1, TOP), 160, angle=30, blend=0.7, colour=core.kelvin(3400), radius=0.1)
    core.haze("air", (9.2, 12, 3.3), (0.05, -3, 1.7), density=0.009, anisotropy=0.4)
    core.bloom(scene, strength=0.4, threshold=2.5, size=0.5)
    return {"camera": core.Camera(scene, lens=40)}


def frame(state, t, aspect):
    cam = state["camera"]
    bx, by = BENCH
    focus = (bx + 0.28, by - 0.02, TOP + 0.1)
    if aspect == "wide":
        eye = core.lerp((-2.1, -3.5, 1.66), (-1.05, -1.5, 1.52), t)
        target = core.lerp((0.25, by, 1.22), (0.55, by, 1.1), t)
        cam.set(eye, target, lens=40, focus=focus, fstop=2.0)
    else:
        eye = core.lerp((0.3, -3.4, 1.7), (0.55, -2.4, 1.62), t)
        target = core.lerp((1.05, by, 0.7), (1.1, by, 0.72), t)
        cam.set(eye, target, lens=52, focus=focus, fstop=2.0)
