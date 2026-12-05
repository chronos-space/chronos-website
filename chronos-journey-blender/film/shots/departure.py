"""Chapter 1, Departure: a gate lounge at blue hour.

A graduate stands at the glass with a red suitcase, looking at the aircraft
that will take him away. Behind it, the hills of home and their lights.
The lounge is at y < 0 looking out through the glass at y = 0.
"""

import math
import random

from kit import core, humans, props

import os

FRAMES = 24
APRON = -4.6
ROTATE = float(os.environ.get("FILM_ROTATE", 250))


def _lounge(scene):
    floor = core.ph_material("large_grey_tiles", "LoungeFloor", size=2.4, rough_scale=0.28, rough_add=0.02, bump=0.12, value=0.42, saturation=0.5)
    core.plane("floor", (90, 40), (0, -20, 0), mat=floor)
    frame = core.principled("Mullion", (0.035, 0.037, 0.04), rough=0.35, metal=0.9)
    concrete = core.ph_material("concrete_wall_008", "Column", size=2.7, value=0.5, bump=0.3)
    ceiling = core.principled("Ceiling", (0.02, 0.021, 0.023), rough=0.6)
    baffle = core.principled("Baffle", (0.05, 0.05, 0.052), rough=0.45, metal=0.7)
    height = 5.4
    core.plane("ceiling", (90, 40), (0, -20, height + 0.35), (180, 0, 0), ceiling)
    slat = core.box("baffle", (0.04, 26, 0.3), (-40, -13, height + 0.15), mat=baffle)
    array = slat.modifiers.new("Array", "ARRAY")
    array.count = 268
    array.use_relative_offset = False
    array.use_constant_offset = True
    array.constant_offset_displace = (0.3, 0, 0)
    # Curtain wall.
    core.plane("glass", (90, height + 0.4), (0, 0.02, height / 2), (90, 0, 0), core.glass("Glass", tint=(0.88, 0.94, 0.95), reflect=1.0))
    for i in range(-22, 23):
        core.box("mullion", (0.06, 0.2, height + 0.4), (i * 2.0 + 1.0, -0.02, height / 2), mat=frame)
    for z in (0.06, 3.1):
        core.box("transom", (90, 0.18, 0.07 if z > 1 else 0.12), (0, -0.02, z), mat=frame)
    core.box("sill", (90, 0.34, 0.14), (0, -0.3, 0.07), mat=frame, bevel=0.01)
    for x in (-27, -15, -3, 9, 21):
        core.cylinder("column", 0.32, height + 0.4, (x, -0.75, height / 2), mat=concrete, verts=40)
    # A few warm strips of light, back from the glass.
    strip = core.emission("Strip", core.kelvin(3300), 4.0)
    for x in (-14.85, -8.85, -2.85, 3.15, 9.15, 15.15):
        core.box("strip", (0.07, 7.0, 0.02), (x, -15.5, height + 0.02), mat=strip)
    return height


def _board(loc):
    """The departures board: where the young are going."""
    panel = core.principled("BoardCase", (0.012, 0.012, 0.014), rough=0.3)
    screen = core.principled("BoardScreen", (0.004, 0.004, 0.005), rough=0.12)
    amber = core.emission("BoardText", core.srgb("#ffb347"), 7.0)
    white = core.emission("BoardHead", (0.8, 0.86, 1.0), 5.0)
    x, y, z = loc
    core.box("board", (2.9, 0.12, 1.32), (x, y, z), mat=panel, bevel=0.012)
    core.box("screen", (2.78, 0.02, 1.2), (x, y - 0.056, z), mat=screen)
    for dx in (-1.1, 1.1):
        core.cylinder("rod", 0.012, 1.2, (x + dx, y, z + 1.26), mat=panel, verts=12)
    font = props.mono_font()
    rows = [
        ("19:40", "PARIS", "14", "BOARDING"),
        ("19:55", "DUBAI", "09", "GATE OPEN"),
        ("20:10", "MONTREAL", "17", "GATE OPEN"),
        ("20:25", "BERLIN", "11", "ON TIME"),
        ("20:40", "DOHA", "06", "ON TIME"),
        ("21:05", "LONDON", "15", "ON TIME"),
        ("21:30", "SYDNEY", "12", "ON TIME"),
    ]
    cols = (-1.3, -0.82, 0.38, 0.72)
    core.text("head", "DEPARTURES", 0.105, (x - 1.3, y - 0.07, z + 0.49), mat=white, align="LEFT", font=font, spacing=1.08)
    for r, row in enumerate(rows):
        for cx, cell in zip(cols, row):
            core.text("cell", cell, 0.092, (x + cx, y - 0.07, z + 0.33 - r * 0.142), mat=amber, align="LEFT", font=font)


def _outside(scene):
    apron = core.ph_material("hangar_concrete_floor", "Apron", size=6.0, rough_scale=0.38, value=0.11, bump=0.25)
    core.plane("apron", (1600, 1600), (0, 780, APRON), mat=apron)
    line = core.principled("Line", core.srgb("#c9a227"), rough=0.5)
    core.plane("lead_in", (0.22, 120), (24.5, 25.7, APRON + 0.012), (0, 0, -55.6), line)
    plane = props.airliner(tail_colour=core.RED)
    plane.location = (16.3, 20.1, APRON + 3.9)
    plane.rotation_euler = (0, 0, math.radians(-55.6))
    # Apron masts, far off, sodium orange.
    mast = core.principled("Mast", (0.05, 0.05, 0.055), rough=0.5, metal=0.8)
    sodium = core.emission("Sodium", core.kelvin(2300), 1200.0)
    for x, y in ((-62, 120), (-18, 170), (58, 150), (120, 210), (-120, 260)):
        core.cylinder("mast", 0.25, 26, (x, y, APRON + 13), mat=mast, verts=12)
        for dx in (-0.9, 0, 0.9):
            core.sphere("lamp", 0.22, (x + dx, y - 0.4, APRON + 26), sodium, segs=10)
    # Taxiway edge lights: rows of blue running away from the terminal.
    blue = core.emission("TaxiBlue", (0.05, 0.25, 1.0), 120.0)
    green = core.emission("TaxiGreen", (0.05, 1.0, 0.3), 160.0)
    rng = random.Random(3)
    for row, (x0, mat) in enumerate(((-70, blue), (-52, blue), (-61, green))):
        for i in range(34):
            y = 55 + i * 15
            core.sphere("edge", 0.11, (x0 + i * 4.0, y, APRON + 0.15), mat, segs=8)
    for i in range(40):
        core.sphere("edge", 0.11, (-160 + i * 12.0, 300 + rng.uniform(-1, 1), APRON + 0.15), blue, segs=8)
    # Another aircraft, parked far across the apron.
    core.copy(plane, loc=(-95, 215, APRON + 3.9), rot=(0, 0, 118))
    _hills()
    _hills(near=9000, depth=9000, top=2100, seed=21, lights=0.0, colour=(0.11, 0.075, 0.1), glow=1.0)


def _hills(near=2400, depth=5200, top=760, seed=8, lights=55.0, colour=(0.02, 0.03, 0.05), glow=0.0, base=APRON):
    """The hills of home beyond the airfield, scattered with the lights of houses."""
    import bmesh
    import bpy

    bm = bmesh.new()
    cols, rows = 320, 60
    rng = random.Random(seed)
    phase = [rng.uniform(0, 6.28) for _ in range(6)]
    grid = []
    for j in range(rows + 1):
        v = j / rows
        line = []
        for i in range(cols + 1):
            u = i / cols
            x = (-7000 + 14000 * u) * (near / 2400)
            y = near + depth * v
            ridge = (
                0.55 * math.sin(u * 9.0 + phase[0])
                + 0.3 * math.sin(u * 21 + phase[1])
                + 0.15 * math.sin(u * 47 + phase[5])
            )
            h = (
                (v**0.7) * (top + top * 0.42 * ridge)
                + 70 * v * math.sin(u * 33 + phase[2] + v * 4)
                + 34 * v * math.sin(u * 81 + phase[3] + v * 9)
                + 16 * v * math.sin(u * 190 + phase[4] + v * 17)
            )
            line.append(bm.verts.new((x, y, base + max(0.0, h))))
        grid.append(line)
    for j in range(rows):
        for i in range(cols):
            bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
    mesh = bpy.data.meshes.new("hills")
    bm.to_mesh(mesh)
    bm.free()
    mesh.shade_smooth()
    mat = bpy.data.materials.new("Hills")
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (*colour, 1)
    bsdf.inputs["Roughness"].default_value = 0.9
    coord = nodes.new("ShaderNodeTexCoord")
    cells = nodes.new("ShaderNodeTexVoronoi")
    cells.inputs["Scale"].default_value = 0.036
    cells.inputs["Randomness"].default_value = 1.0
    links.new(coord.outputs["Object"], cells.inputs["Vector"])
    # A light where a cell's centre is: small dots, with warm and cool mixed.
    dot = nodes.new("ShaderNodeMath")
    dot.operation = "LESS_THAN"
    dot.inputs[1].default_value = 0.075
    links.new(cells.outputs["Distance"], dot.inputs[0])
    # Fewer lights high up and in patches: villages, not a grid.
    patch = nodes.new("ShaderNodeTexNoise")
    patch.inputs["Scale"].default_value = 0.0011
    patch.inputs["Detail"].default_value = 3
    links.new(coord.outputs["Object"], patch.inputs["Vector"])
    gate = nodes.new("ShaderNodeMapRange")
    gate.inputs["From Min"].default_value = 0.5
    gate.inputs["From Max"].default_value = 0.6
    links.new(patch.outputs["Fac"], gate.inputs["Value"])
    # Thin the lights out with height: towns low, a few villages high.
    sep = nodes.new("ShaderNodeSeparateXYZ")
    links.new(coord.outputs["Object"], sep.inputs[0])
    low = nodes.new("ShaderNodeMapRange")
    low.inputs["From Min"].default_value = base + 60
    low.inputs["From Max"].default_value = base + 720
    low.inputs["To Min"].default_value = 1.0
    low.inputs["To Max"].default_value = 0.0
    links.new(sep.outputs["Z"], low.inputs["Value"])
    thin = nodes.new("ShaderNodeMath")
    thin.operation = "GREATER_THAN"
    lottery = nodes.new("ShaderNodeSeparateColor")
    links.new(cells.outputs["Color"], lottery.inputs[0])
    links.new(low.outputs[0], thin.inputs[0])
    links.new(lottery.outputs[1], thin.inputs[1])
    gate2 = nodes.new("ShaderNodeMath")
    gate2.operation = "MULTIPLY"
    links.new(gate.outputs[0], gate2.inputs[0])
    links.new(thin.outputs[0], gate2.inputs[1])
    gate = gate2
    keep = nodes.new("ShaderNodeMath")
    keep.operation = "MULTIPLY"
    links.new(dot.outputs[0], keep.inputs[0])
    links.new(gate.outputs[0], keep.inputs[1])
    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (1.0, 0.5, 0.18, 1)
    ramp.color_ramp.elements[1].color = (1.0, 0.86, 0.7, 1)
    ramp.color_ramp.elements[0].position = 0.3
    ramp.color_ramp.elements[1].position = 0.9
    links.new(cells.outputs["Color"], ramp.inputs["Fac"])
    strength = nodes.new("ShaderNodeMath")
    strength.operation = "MULTIPLY"
    strength.inputs[1].default_value = lights
    links.new(keep.outputs[0], strength.inputs[0])
    if lights > 0:
        links.new(ramp.outputs["Color"], bsdf.inputs["Emission Color"])
        links.new(strength.outputs[0], bsdf.inputs["Emission Strength"])
    else:
        # A far range: no lights, just the colour the evening air gives it.
        bsdf.inputs["Emission Color"].default_value = (*colour, 1)
        bsdf.inputs["Emission Strength"].default_value = glow
    mesh.materials.append(mat)
    obj = bpy.data.objects.new("hills", mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def build(scene, aspect):
    core.world_hdri(scene, "qwantani_dusk_2_puresky", strength=0.09, rotate=ROTATE, saturation=1.1)
    _lounge(scene)
    _outside(scene)
    _board((2.35, -1.5, 2.9))
    # Seating: rows facing the glass, in the dark of the lounge.
    props.beam_seats("SeatsA", 5, (-1.9, -3.4, 0), 180)
    props.beam_seats("SeatsC", 5, (-8.6, -3.4, 0), 180)
    props.beam_seats("SeatsE", 4, (8.2, -3.6, 0), 180)

    navy = core.srgb("#18212b")
    hero = humans.Person("Hero")
    hero.colours(top=navy, bottom=core.srgb("#1d2a3c"), shoes=core.srgb("#0d0e10"), hair=core.srgb("#120d0a"))
    hero.stand().hold_handle("R")
    hero.arm("L", (0.09, 0.02, -1), (0.05, -0.1, -1), (0.02, -0.12, -1))
    hero.leg("L", (0.05, -0.1, -1), (0.03, 0.12, -1), (0.12, -1, -0.12))
    hero.head(down=-6, turn=-8)
    hero.place((1.7, -2.7, 0), facing=(0.42, 1)).ground()
    pack = props.backpack()
    pack.scale = (hero.scale,) * 3
    pack.location = hero.rig.matrix_world @ core.Vector((0, 0.105, 1.26 / hero.scale * hero.scale))
    pack.rotation_euler = hero.rig.rotation_euler
    hero.attach(pack, "spine02")
    grip = hero.joint("finger3-1.R")
    case = props.suitcase(loc=(grip.x + 0.02, grip.y + 0.02, 0), rot_z=math.degrees(hero.rig.rotation_euler.z) + 8)
    # A second traveller, seated in the dark on the left.
    other = humans.Person("Traveller", gender=0.0, skin="young_caucasian_female", outfit="female_casualsuit02", hair="bob01", height=1.64, shoes="shoes06")
    other.colours(top=core.srgb("#3a3f45"), bottom=core.srgb("#16181b"), shoes=core.srgb("#b9b9b9"), hair=core.srgb("#0f0b08"))
    other.seated(spread=0.05)
    other.head(down=18)
    other.place((-1.3, -3.36, 0), facing=(0, 1), seat=0.47)

    # A low warm kicker so the suitcase's red reads against the blue.
    core.area_light("kick", (5.2, -5.6, 1.1), (2.4, -2.7, 0.5), 60, 1.6, core.kelvin(3200))
    core.area_light("lounge", (-2, -16, 4.6), (0, -6, 0), 120, 8, core.kelvin(3400))
    core.spot_light("back", (0.4, -9.5, 4.4), (1.7, -2.7, 1.1), 420, angle=22, blend=0.8, colour=core.kelvin(3800), radius=0.4)
    core.haze("air", (90, 40, 5.6), (0, -20, 2.75), density=0.006)
    core.bloom(scene, strength=0.5, threshold=2.5, size=0.5)
    return {"camera": core.Camera(scene, lens=35), "hero": hero, "case": case}


def frame(state, t, aspect):
    cam = state["camera"]
    if aspect == "wide":
        eye = core.lerp((-2.4, -10.2, 1.4), (-1.95, -9.0, 1.42), t)
        target = core.lerp((1.9, 0, 1.72), (2.0, 0, 1.64), t)
        cam.set(eye, target, lens=42, focus=(1.7, -2.7, 1.3), fstop=2.8)
    else:
        eye = core.lerp((-0.3, -8.6, 1.5), (0.0, -7.7, 1.5), t)
        target = core.lerp((3.4, 0, 0.16), (3.4, 0, 0.3), t)
        cam.set(eye, target, lens=44, focus=(1.7, -2.7, 1.3), fstop=2.8)
