"""Chapter 4, Production: a small factory floor in the morning.

The prototype from the bench is now a product: a line of rovers moves down
the conveyor past printers, machines and the people who build them. Sunlight
comes in from high windows on the right. The line runs along +Y.
"""

import math
import random

from kit import core, humans, props

FRAMES = 32
LINE_X = 2.6
BELT = 0.86
# The belt runs past the camera. FIRST is where a unit leaves it (behind the
# camera, so nothing pops out of view), PITCH the gap between units.
FIRST = -8.0
PITCH = 1.3


def _hall():
    floor = core.ph_material("smooth_concrete_floor", "Floor", size=2.0, value=0.6, rough_scale=0.42, rough_add=0.02, bump=0.15, saturation=0.4)
    wall = core.principled("Cladding", (0.42, 0.45, 0.48), rough=0.55)
    core.add_noise_roughness(wall, scale=2.0, amount=0.12)
    steel = core.principled("Structure", (0.045, 0.06, 0.08), rough=0.45)
    core.plane("floor", (40, 80), (0, 20, 0), mat=floor)
    core.plane("roof", (40, 80), (0, 20, 8.0), (180, 0, 0), core.principled("Roof", (0.25, 0.26, 0.27), rough=0.7))
    core.box("back", (40, 0.3, 8), (0, 46, 4), mat=wall)
    core.box("left", (0.3, 80, 8), (-13, 20, 4), mat=wall)
    core.box("front", (40, 0.3, 8), (0, -18, 4), mat=wall)
    # Right wall: cladding below, a long band of windows above.
    core.box("right_low", (0.3, 80, 3.6), (13, 20, 1.8), mat=wall)
    core.box("right_top", (0.3, 80, 0.9), (13, 20, 7.55), mat=wall)
    core.plane("windows", (3.5, 80), (13, 20, 5.35), (0, 90, 0), core.glass("Glazing", reflect=0.6))
    for i in range(41):
        core.box("mullion", (0.12, 0.08, 3.5), (12.9, -18 + i * 1.6, 5.35), mat=steel)
    core.box("transom", (0.12, 80, 0.08), (12.9, 20, 5.35), mat=steel)
    # Portal frames and the lights hanging from them.
    lamp = core.emission("HighBay", core.kelvin(5200), 7.0)
    for i in range(9):
        y = -14 + i * 7.0
        for x in (-12.6, 12.6):
            core.box("column", (0.3, 0.3, 8), (x, y, 4), mat=steel)
        core.box("rafter", (25.4, 0.22, 0.5), (0, y, 7.6), mat=steel)
        for x in (-7.5, -2.5, 2.5, 7.5):
            core.cylinder("highbay", 0.28, 0.12, (x, y + 3.5, 6.6), mat=lamp, verts=24)
            core.cylinder("stem", 0.012, 0.9, (x, y + 3.5, 7.1), mat=steel, verts=8)
    # Painted walkway lines along the conveyor.
    yellow = core.principled("FloorPaint", core.srgb("#c7a21d"), rough=0.5)
    for x in (LINE_X - 1.5, LINE_X + 1.5):
        core.plane("walk", (0.1, 60), (x, 16, 0.003), mat=yellow)
    props.logo_sign("WallLogo", 7.0, (-2.0, 45.8, 5.0), (90, 0, 0))


def _line(rng):
    props.conveyor("Line", 38.0, loc=(LINE_X, 10.5, 0), height=BELT)
    units = []
    for i in range(29):
        unit = props.rover((LINE_X + rng.uniform(-0.02, 0.02), 0, BELT), rot_z=90 + rng.uniform(-3, 3), scale=1.35, name=f"Unit{i}")
        units.append(unit)
    # Machines down the far side of the line, printers and benches on the near side.
    for i, y in enumerate((3.0, 9.5, 16.0, 22.5)):
        props.machining_centre(f"CNC{i}", (LINE_X + 3.6, y, 0), rot_z=-90, seed=i + 2)
    props.robot_arm("RobotA", (LINE_X + 1.05, 6.2, 0), rot_z=-90, shoulder=38, elbow=70)
    props.robot_arm("RobotB", (LINE_X + 1.05, 12.8, 0), rot_z=-90, shoulder=30, elbow=84)
    for i, y in enumerate((5.5, 8.0, 10.5, 13.0, 15.5, 18.0)):
        props.printer_rack(f"Farm{i}", (-4.6, y, 0), rot_z=-90, seed=i + 3)
    props.workbench("Station", (2.0, 0.75, 0.92), (LINE_X - 2.6, 12.0, 0), rot_z=90)
    props.laptop("StationLaptop", (LINE_X - 2.6, 12.5, 0.92), rot_z=-80, seed=9)
    core.ph_model("plastic_crate_02", (LINE_X - 2.6, 11.4, 0.92), rot_z=8)
    core.ph_model("tool_cart", (LINE_X - 2.2, 5.0, 0), rot_z=80)
    core.ph_model("metal_tool_chest", (LINE_X - 2.2, 5.0, 0.93), rot_z=80)
    for x, y, r in ((-2.6, 3.4, 10), (-3.2, 3.6, -15), (-2.8, 3.5, 80)):
        core.ph_model("cardboard_box_01", (x, y, 0.36 if r == 80 else 0.0), rot_z=r)
    core.ph_model("hand_truck", (6.9, -1.5, 0), rot_z=140)
    core.ph_model("industrial_storage_cart", (-4.2, 2.6, 0), rot_z=90)
    core.ph_model("korean_fire_extinguisher_01", (-5.2, 5.6, 0))
    return units


def _people():
    hero = humans.Person("Hero", outfit="male_casualsuit01")
    hero.colours(top=core.srgb("#3d4a57"), bottom=core.srgb("#1d2a3c"), shoes=core.srgb("#0d0e10"), hair=core.srgb("#120d0a"))
    hero.at_bench(reach=0.5, lean=10, look_down=22)
    hero.place((LINE_X - 0.8, 3.15, 0), facing=(1, 0.1)).ground()
    worker = humans.Person("Worker", outfit="male_worksuit01", hair="short04", skin="young_african_male", race=(0.1, 0.3, 0.6), height=1.8)
    worker.colours(top=core.srgb("#2f4660"), shoes=core.srgb("#101113"), hair=core.srgb("#0c0907"))
    worker.at_bench(reach=0.55, lean=8, look_down=18)
    worker.place((LINE_X - 0.8, 8.4, 0), facing=(1, -0.1)).ground()
    tech = humans.Person("Technician", gender=0.0, skin="young_caucasian_female", outfit="female_casualsuit01", hair="ponytail01", height=1.66, shoes="shoes06")
    tech.colours(top=core.srgb("#9c3231"), bottom=core.srgb("#15171a"), shoes=core.srgb("#c9c9c9"), hair=core.srgb("#1a100a"))
    tech.stand()
    tech.arm("L", (0.2, -0.5, -0.82), (-0.1, -1, 0.25), (0, -1, 0.1))
    tech.head(down=12)
    tech.place((LINE_X + 2.3, 4.3, 0), facing=(1, 0.3)).ground()
    return hero


def build(scene, aspect):
    rng = random.Random(21)
    core.world_hdri(scene, "syferfontein_1d_clear_puresky", strength=0.8, rotate=20)
    _hall()
    units = _line(rng)
    hero = _people()
    # Morning sun through the high windows, cutting the haze into shafts.
    core.sun_light("sun", (-1.0, 0.34, -0.37), 30.0, core.kelvin(4300), angle=1.0)
    core.area_light("sky", (0, 10, 7.5), (0, 10, 0), 4600, 22, core.kelvin(7200), size_y=40)
    core.area_light("warm_fill", (-6, -6, 3), (LINE_X, 4, 1), 500, 5, core.kelvin(3800))
    core.haze("air", (25.6, 63.6, 7.9), (0, 14.1, 4.0), density=0.0052, anisotropy=0.25)
    core.bloom(scene, strength=0.35, threshold=3.0, size=0.5)
    return {"camera": core.Camera(scene, lens=35), "hero": hero, "units": units}


def frame(state, t, aspect):
    cam = state["camera"]
    # The belt runs: over the shot every unit comes two places down the line
    # towards us, and the ones that reach the end start again at the far end.
    span = PITCH * len(state["units"])
    for i, unit in enumerate(state["units"]):
        unit.location.y = FIRST + (i * PITCH - t * 2 * PITCH) % span
    if aspect == "wide":
        eye = core.lerp((0.7, -4.6, 1.22), (1.15, -2.2, 1.3), t)
        target = core.lerp((LINE_X - 0.5, 8.0, 1.25), (LINE_X - 0.3, 8.0, 1.2), t)
        cam.set(eye, target, lens=35, focus=(LINE_X, 1.05, BELT + 0.12), fstop=2.2)
    else:
        eye = core.lerp((0.6, -3.6, 1.5), (1.1, -1.2, 1.5), t)
        target = core.lerp((LINE_X + 0.1, 7, 0.4), (LINE_X + 0.1, 8, 0.45), t)
        cam.set(eye, target, lens=44, focus=(LINE_X, 1.9, BELT + 0.12), fstop=2.2)
