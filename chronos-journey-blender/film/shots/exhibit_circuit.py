"""The space: an electronics study, a controller board on brass standoffs.

The layout follows the board the page used to draw live in three.js: a
processor under a finned heatsink at the centre, six capacitors along the
back edge, six connectors along the front, ports on the left, status lights
on the right and traces fanning out from the processor. Here it is built to
a real board's scale (112 x 76 mm, 1.6 mm thick) and path traced: a satin
solder mask with the copper showing through, gold pads, tinned leads,
silkscreen. Scrolling past it moves the camera round the board. It is an
illustration, as the page says, not a confirmed item of the lab's inventory.
"""

import math
import random

import bpy

from kit import core, props

FRAMES = 32

W, D, T = 0.112, 0.076, 0.0016  # the board, metres
LIFT = 0.008  # standoff height: the board's underside
TOP = LIFT + T  # the board's top face


def materials():
    return {
        # A satin dark mask over the board; copper under it reads a shade lighter.
        "mask": core.principled("solder mask", (0.004, 0.012, 0.017), rough=0.5, spec=0.18, coat=0.12, coat_rough=0.35),
        "copper": core.principled("copper under mask", (0.02, 0.055, 0.065), rough=0.4, spec=0.3, coat=0.12, coat_rough=0.3),
        "edge": core.principled("board core", (0.33, 0.3, 0.2), rough=0.7),
        "gold": core.principled("gold", (1.0, 0.74, 0.42), rough=0.22, metal=1.0),
        "tin": core.principled("tin", (0.78, 0.79, 0.8), rough=0.3, metal=1.0),
        "brass": core.principled("brass", (0.86, 0.66, 0.36), rough=0.3, metal=1.0),
        "steel": core.principled("steel", (0.62, 0.63, 0.65), rough=0.28, metal=1.0),
        "alloy": core.principled("anodised aluminium", (0.56, 0.58, 0.6), rough=0.38, metal=1.0),
        "epoxy": core.principled("chip epoxy", (0.018, 0.018, 0.02), rough=0.5),
        "plastic": core.principled("connector plastic", (0.012, 0.012, 0.014), rough=0.55, spec=0.4),
        "sleeve": core.principled("capacitor sleeve", (0.02, 0.035, 0.07), rough=0.35, coat=0.3),
        "ceramic": core.principled("ceramic", (0.5, 0.42, 0.3), rough=0.5),
        "resistor": core.principled("resistor", (0.03, 0.03, 0.032), rough=0.45),
        "silk": core.principled("silkscreen", (0.86, 0.88, 0.86), rough=0.6),
        "hole": core.principled("hole", (0.004, 0.004, 0.005), rough=0.6),
        "led": core.principled("status light", (0.9, 0.08, 0.06), rough=0.2, emit=(1.0, 0.09, 0.06), emit_strength=40.0),
        "led_off": core.principled("status light off", (0.1, 0.025, 0.022), rough=0.25),
    }


def chip(parts, m, name, size, loc, pins_x, pins_y, pitch, lead=0.0011):
    """A leaded package: an epoxy body and gull-wing leads on each side that has pins."""
    w, d, h = size
    x, y = loc
    parts.append(core.box(name, (w, d, h), (x, y, TOP + 0.0002), mat=m["epoxy"], bevel=0.0002, base=True))
    for side in (-1, 1):
        for i in range(pins_x):  # along x, on the +y and -y sides
            px = x + (i - (pins_x - 1) / 2) * pitch
            parts.append(core.box(f"{name} lead", (pitch * 0.45, lead, 0.0003), (px, y + side * (d / 2 + lead / 2), TOP), mat=m["tin"], base=True))
        for i in range(pins_y):  # along y, on the +x and -x sides
            py = y + (i - (pins_y - 1) / 2) * pitch
            parts.append(core.box(f"{name} lead", (lead, pitch * 0.45, 0.0003), (x + side * (w / 2 + lead / 2), py, TOP), mat=m["tin"], base=True))


def trace(parts, m, points, width=0.00028):
    """A copper trace under the mask: straight runs between the given points."""
    for (x0, y0), (x1, y1) in zip(points, points[1:]):
        length = math.hypot(x1 - x0, y1 - y0)
        if length < 1e-6:
            continue
        angle = math.degrees(math.atan2(y1 - y0, x1 - x0))
        parts.append(
            core.box("trace", (length + width, width, 0.00005), ((x0 + x1) / 2, (y0 + y1) / 2, TOP), rot=(0, 0, angle), mat=m["copper"], base=True)
        )


def via(parts, m, x, y):
    parts.append(core.cylinder("via", 0.00045, 0.00006, (x, y, TOP), mat=m["gold"], verts=16, base=True))
    parts.append(core.cylinder("via hole", 0.0002, 0.0001, (x, y, TOP), mat=m["hole"], verts=12, base=True))


def build(scene, aspect):
    m = materials()
    rng = random.Random(7)
    parts = []

    # The board: mask on top, the pale fibreglass core showing at the edges.
    parts.append(core.box("board", (W, D, T), (0, 0, LIFT), mat=m["edge"], bevel=0.0004, base=True))
    parts.append(core.box("mask", (W - 0.0004, D - 0.0004, 0.00004), (0, 0, TOP - 0.00002), mat=m["mask"], base=True))

    # Corners: plated mounting holes, a pan-head screw each, brass standoffs below.
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * (W / 2 - 0.0045), sy * (D / 2 - 0.0045)
            parts.append(core.cylinder("standoff", 0.0028, LIFT, (x, y, 0), mat=m["brass"], verts=6, base=True))
            parts.append(core.cylinder("pad", 0.0034, 0.00006, (x, y, TOP), mat=m["gold"], verts=32, base=True))
            parts.append(core.cylinder("screw", 0.0027, 0.0016, (x, y, TOP), mat=m["steel"], bevel=0.0006, base=True))
            parts.append(core.box("slot", (0.0034, 0.0005, 0.0004), (x, y, TOP + 0.0013), rot=(0, 0, 45 * sx * sy), mat=m["hole"], base=True))

    # The processor: a 64-lead package under a finned heatsink.
    chip(parts, m, "processor", (0.016, 0.016, 0.0014), (0.0, 0.0), 16, 16, 0.0008)
    parts.append(core.box("heatsink base", (0.0158, 0.0158, 0.0018), (0, 0, TOP + 0.0016), mat=m["alloy"], bevel=0.0003, base=True))
    for i in range(11):
        x = -0.0072 + i * 0.00144
        parts.append(core.box("fin", (0.0007, 0.0158, 0.0085), (x, 0, TOP + 0.0034), mat=m["alloy"], bevel=0.0002, base=True))

    # Traces fanning out from the processor's leads to vias, then to the edges.
    for side, (dx, dy) in enumerate(((0, 1), (0, -1), (1, 0), (-1, 0))):
        for i in range(16):
            if rng.random() < 0.25:
                continue
            offset = (i - 7.5) * 0.0008
            # From the lead's tip outwards, then a 45-degree bend that spreads the bus.
            start = 0.0095
            px, py = (offset, dy * start) if dy else (dx * start, offset)
            spread = offset * 2.6
            out1 = 0.0035 + abs(i - 7.5) * 0.0004
            if dy:
                a = (offset, dy * (start + out1))
                b = (spread, dy * (start + out1 + abs(spread - offset)))
                end = (spread, dy * (D / 2 - 0.012 - rng.random() * 0.006))
            else:
                a = (dx * (start + out1), offset)
                b = (dx * (start + out1 + abs(spread - offset)), spread)
                reach = 0.024 + rng.random() * 0.006 if dx < 0 else 0.022 + rng.random() * 0.01
                end = (dx * (W / 2 - reach), spread)
            trace(parts, m, [(px, py), a, b, end])
            via(parts, m, *end)

    # Six capacitors along the back edge, with their pads.
    for i in range(6):
        x = -0.04 + i * 0.016
        parts.append(core.box("cap pad", (0.0072, 0.0072, 0.00006), (x, D / 2 - 0.0095, TOP), mat=m["tin"], base=True))
        parts.append(core.cylinder("capacitor", 0.0031, 0.0075, (x, D / 2 - 0.0095, TOP + 0.0003), mat=m["sleeve"], bevel=0.0004, base=True))
        parts.append(core.cylinder("capacitor top", 0.0026, 0.0002, (x, D / 2 - 0.0095, TOP + 0.0078), mat=m["alloy"], base=True))
        parts.append(core.box("polarity", (0.0062, 0.0005, 0.00005), (x, D / 2 - 0.0095, TOP + 0.008), mat=m["hole"], base=True))

    # Six connectors along the front edge: a black housing, four gold pins.
    for i in range(6):
        x = -0.04 + i * 0.016
        y = -D / 2 + 0.0075
        parts.append(core.box("connector", (0.0104, 0.0062, 0.0046), (x, y, TOP), mat=m["plastic"], bevel=0.0003, base=True))
        for j in range(4):
            px = x - 0.0037 + j * 0.0025
            parts.append(core.box("contact", (0.0012, 0.003, 0.0008), (px, y + 0.0008, TOP + 0.0042), mat=m["gold"], base=True))
            parts.append(core.box("solder", (0.0014, 0.0014, 0.0003), (px, y - 0.0042, TOP), mat=m["tin"], base=True))

    # Left edge: three ports in folded steel shells.
    for i in range(3):
        y = -0.016 + i * 0.016
        parts.append(core.box("port", (0.009, 0.0092, 0.0034), (-W / 2 + 0.0035, y, TOP), mat=m["steel"], bevel=0.0012, segs=4, base=True))
        parts.append(core.box("port mouth", (0.0003, 0.0072, 0.0016), (-W / 2 - 0.0011, y, TOP + 0.0009), mat=m["hole"], base=True))

    # Right edge: three status lights and their resistors; the first one lit.
    for i in range(3):
        y = -0.009 + i * 0.009
        parts.append(core.box("light", (0.0016, 0.0008, 0.0007), (W / 2 - 0.007, y, TOP), mat=m["led"] if i == 0 else m["led_off"], bevel=0.00015, base=True))
        parts.append(core.box("resistor", (0.0016, 0.0008, 0.00045), (W / 2 - 0.0115, y, TOP), mat=m["resistor"], base=True))
        for e in (-1, 1):
            parts.append(core.box("end", (0.0003, 0.0008, 0.0005), (W / 2 - 0.0115 + e * 0.00065, y, TOP), mat=m["tin"], base=True))

    # A crystal, a memory chip and a regulator near the processor.
    parts.append(core.box("crystal", (0.0105, 0.0042, 0.0034), (0.022, 0.012, TOP), mat=m["steel"], bevel=0.0019, segs=5, base=True))
    chip(parts, m, "memory", (0.0049, 0.0039, 0.0013), (-0.022, 0.011), 0, 4, 0.00127)
    chip(parts, m, "regulator", (0.0065, 0.0035, 0.0016), (-0.024, -0.012), 3, 0, 0.0023)
    parts.append(core.box("regulator tab", (0.003, 0.0018, 0.0003), (-0.024, -0.012 + 0.0029, TOP), mat=m["tin"], base=True))

    # Passives scattered around the processor: 0603 resistors and capacitors.
    for _ in range(46):
        r = 0.016 + rng.random() * 0.014
        a = rng.random() * math.tau
        x, y = r * math.cos(a) * 1.25, r * math.sin(a) * 0.85
        if abs(x) > W / 2 - 0.015 or abs(y) > D / 2 - 0.016:
            continue
        if x < -0.032 and -0.001 < y < 0.01:  # the silkscreen labels
            continue
        vertical = rng.random() < 0.5
        body = m["ceramic"] if rng.random() < 0.5 else m["resistor"]
        size = (0.0008, 0.0016) if vertical else (0.0016, 0.0008)
        parts.append(core.box("passive", (*size, 0.00045), (x, y, TOP), mat=body, base=True))
        for e in (-1, 1):
            ex, ey = (0, e * 0.00065) if vertical else (e * 0.00065, 0)
            esize = (0.0008, 0.0003) if vertical else (0.0003, 0.0008)
            parts.append(core.box("end", (*esize, 0.0005), (x + ex, y + ey, TOP), mat=m["tin"], base=True))

    # Silkscreen: the board's name, and the lights' labels.
    font = props.mono_font()
    labels = [
        core.text("label", "CH / 01", 0.003, (-0.0465, 0.0062, TOP + 0.00003), rot=(0, 0, 0), mat=m["silk"], align="LEFT", font=font),
        core.text("label", "CHRONOS", 0.0015, (-0.0465, 0.0018, TOP + 0.00003), rot=(0, 0, 0), mat=m["silk"], align="LEFT", font=font),
    ]
    for i, word in enumerate(("PWR", "RUN", "LINK")):
        labels.append(core.text("label", word, 0.0013, (W / 2 - 0.0042, -0.009 + i * 0.009, TOP + 0.00003), rot=(0, 0, 90), mat=m["silk"], font=font))

    board = core.join(parts, "Board")
    bpy.context.view_layer.update()
    for label in labels:  # keep each label where it is as the board turns
        label.parent = board
        label.matrix_parent_inverse = board.matrix_world.inverted()
    board.rotation_euler = (0, 0, math.radians(-8))

    size = W
    core.studio(scene, key=520, rim=1100, fill=120, radius=size * 1.6)
    core.shadow_catcher(size * 10)
    return {"camera": core.Camera(scene, lens=75), "size": size, "centre": (0.0, 0.0, TOP + 0.002)}


def frame(state, t, aspect):
    size, centre = state["size"], state["centre"]
    # The camera circles a third of the way round, high enough to read the
    # board, and comes a little lower as it goes: the heatsink fins catch the
    # light in turn.
    yaw = math.radians(core.lerp(-38, 22, t))
    pitch = math.radians(core.lerp(44, 34, core.ease(t)))
    distance = size * 3.1
    eye = (
        centre[0] + distance * math.cos(pitch) * math.sin(yaw),
        centre[1] - distance * math.cos(pitch) * math.cos(yaw),
        centre[2] + distance * math.sin(pitch),
    )
    state["camera"].set(eye, centre, lens=75, focus=centre, fstop=14)
