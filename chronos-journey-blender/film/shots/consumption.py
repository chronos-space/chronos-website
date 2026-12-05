"""Chapter 2, Consumption: a container terminal at night, after rain.

Walls of imported goods under sodium light. The same graduate stands in the
aisle, small against them. The aisle runs along +Y.
"""

import math
import random

from kit import core, humans, props

FRAMES = 32
PITCH = 12.19 + 0.35
COLOURS = [
    (0.22, 0.045, 0.035),  # oxide red
    (0.035, 0.07, 0.15),  # navy
    (0.32, 0.33, 0.33),  # grey
    (0.045, 0.16, 0.16),  # teal
    (0.4, 0.14, 0.03),  # orange
    (0.5, 0.5, 0.47),  # off-white
    (0.03, 0.1, 0.05),  # green
]


def _stacks(rng):
    bases = []
    for i, colour in enumerate(COLOURS):
        paint = core.painted_steel(f"Paint{i}", colour, wear=rng.uniform(0.35, 0.8), rust=rng.uniform(0.15, 0.6))
        box = props.container(f"Box{i}", paint, doors_text=i < 3)
        box.location = (0, 0, -500)
        box.hide_render = True
        bases.append(box)

    def stack(x, y, height, turn=0, dark=False):
        for level in range(height):
            # The wall beside the camera stays dark and cool: the page's text sits over it.
            dup = core.copy(rng.choice(bases[1:4] if dark else bases), loc=(x + rng.uniform(-0.03, 0.03), y + rng.uniform(-0.05, 0.05), level * 2.6), rot=(0, 0, turn + rng.uniform(-0.3, 0.3)))
            dup.hide_render = False

    # Left block comes close to the camera; the right block stands back across the aisle.
    for row in range(-1, 12):
        y = row * PITCH
        gap = row in (3, 8)  # cross aisles, where light spills through
        for depth in range(3):
            if gap:
                continue
            stack(-2.4 - depth * 2.55, y, rng.choice((4, 5, 5, 5)) if depth else 5, dark=row < 1 and depth == 0)
            stack(9.2 + depth * 2.55, y, rng.choice((3, 4, 5, 5)) if depth else rng.choice((4, 5)))
    # A lower stack end-on in the right foreground, doors towards us.
    stack(9.6, -19.5, 2)
    stack(12.2, -19.5, 3)


def _yard(scene, rng):
    ground = core.wet_ground("asphalt_02", "Yard", size=3.0, puddles=0.42, value=0.3, puddle_scale=0.2)
    core.plane("ground", (600, 700), (0, 150, 0), mat=ground)
    line = core.principled("Paint", core.srgb("#b99a1f"), rough=0.55)
    for x in (-0.95, 7.75):
        core.plane("line", (0.15, 260), (x, 100, 0.004), mat=line)
    # Light masts: tall poles with a cluster of floods, warm and cold mixed.
    pole = core.principled("Pole", (0.08, 0.08, 0.085), rough=0.5, metal=0.8)
    for x, y, k, power in ((14.5, 16, 6000, 2600), (-7.5, 52, 2200, 6500), (14.5, 92, 2200, 9000), (-7.5, 130, 2300, 8000), (14.5, 170, 5000, 6000)):
        colour = core.kelvin(k)
        head = core.emission(f"Flood{y}", colour, 900.0)
        core.cylinder("pole", 0.28, 32, (x, y, 16), mat=pole, verts=12)
        core.box("arm", (3.2, 0.3, 0.3), (x, y, 32), mat=pole)
        for dx in (-1.2, 0, 1.2):
            core.box("flood", (0.7, 0.25, 0.5), (x + dx, y, 31.5), (35 if x > 0 else -35, 0, 90), head, bevel=0.03)
        lamp = core.spot_light("spot", (x, y, 31), (3.4, y + 4, 0), power * 60, angle=62, blend=0.5, colour=colour, radius=0.6)
        lamp.visible_glossy = True
    return ground


def _harbour():
    props.quay_crane("CraneA", (7, 262, 0), 0)
    props.quay_crane("CraneB", (66, 268, 0), 4, colour=(0.2, 0.05, 0.04))
    hull = core.principled("Hull", (0.01, 0.014, 0.022), rough=0.45)
    core.box("ship", (46, 260, 17), (10, 330, 6), (0, 0, 88), hull)
    white = core.principled("Bridge", (0.6, 0.6, 0.58), rough=0.5)
    core.box("bridge", (30, 14, 26), (118, 328, 27), (0, 0, 88), white)
    lit = core.emission("Bridge_lit", core.kelvin(3600), 6.0)
    for z in (30, 33.5, 37):
        core.box("windows", (28, 0.2, 1.1), (117.6, 320.9, z), (0, 0, 88), lit)


def build(scene, aspect):
    rng = random.Random(14)
    core.world_hdri(scene, "qwantani_dusk_2_puresky", strength=0.016, rotate=250, saturation=0.9)
    _yard(scene, rng)
    _stacks(rng)
    _harbour()
    # Imported goods waiting in the foreground.
    for x, y, r in ((6.4, -1.5, 12), (6.9, -0.2, -20), (6.1, 0.9, 40), (6.6, -1.4, 70)):
        core.ph_model("cardboard_box_01", (x, y, 0.15 if r != 70 else 0.6), rot_z=r, scale=1.0)
    core.ph_model("wooden_crate_02", (7.2, 2.2, 0), rot_z=15)
    core.ph_model("hand_truck", (5.6, 2.6, 0), rot_z=-60)
    for i in range(4):
        core.ph_model("concrete_road_barrier", (-0.2, 9 + i * 2.2, 0), rot_z=90 + rng.uniform(-3, 3))
    core.ph_model("barrel_03", (7.7, 5.3, 0))

    hero = humans.Person("Hero")
    hero.colours(top=core.srgb("#18212b"), bottom=core.srgb("#1d2a3c"), shoes=core.srgb("#0d0e10"), hair=core.srgb("#120d0a"))
    hero.stand()
    hero.head(down=-14, turn=10)
    hero.place((3.9, 5.5, 0), facing=(-0.12, 1)).ground()
    pack = props.backpack()
    pack.scale = (hero.scale,) * 3
    pack.location = hero.rig.matrix_world @ core.Vector((0, 0.105, 1.26))
    pack.rotation_euler = hero.rig.rotation_euler
    hero.attach(pack, "spine02")

    # A soft cool wash from behind the camera so the near wall keeps its texture.
    core.area_light("wash", (-1, -16, 9), (0, 6, 4), 1100, 9, core.kelvin(8000))
    core.haze("fog", (160, 420, 60), (0, 170, 30), density=0.0021, colour=(0.85, 0.88, 0.95), anisotropy=0.55)
    core.bloom(scene, strength=0.45, threshold=2.2, size=0.55)
    return {"camera": core.Camera(scene, lens=30)}


def frame(state, t, aspect):
    cam = state["camera"]
    if aspect == "wide":
        eye = core.lerp((1.3, -10.5, 1.15), (1.9, -6.2, 1.6), t)
        target = core.lerp((5.2, 40, 6.8), (5.0, 40, 6.2), t)
        cam.set(eye, target, lens=30, focus=(3.9, 5.5, 1.4), fstop=2.8)
    else:
        eye = core.lerp((2.6, -9.5, 1.2), (2.9, -5.6, 1.6), t)
        target = core.lerp((4.3, 40, 11), (4.2, 40, 10), t)
        cam.set(eye, target, lens=44, focus=(3.9, 7.0, 1.4), fstop=2.8)
