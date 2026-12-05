"""Chapter 5, Society: golden hour over a town that builds.

From a rooftop, the graduate and two colleagues look out over a coastal town:
workshops lit, the lab's sign on a roof, the sea beyond. It is a vision of
what could be, and the page says so. The view is towards +Y, out to sea.
"""

import math
import random

import bmesh
import bpy

from kit import core, humans, props
from shots.departure import _hills

FRAMES = 24
SEA = -47.0
SUN_ROTATE = 251.0
SHEDS = ((51, 142, 44, 26, 10), (101, 150, 30, 22, 8), (9, 178, 34, 22, 9))


def _ground(y):
    """Height of the land at distance y: it falls away towards the sea."""
    return -18.0 - max(0.0, y - 20.0) * 0.045


def _facade(name, wall, seed):
    """Plaster walls with rows of windows: some dark glass catching the sun, some lit from inside."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    coord = nodes.new("ShaderNodeTexCoord")
    pos = nodes.new("ShaderNodeSeparateXYZ")
    nor = nodes.new("ShaderNodeSeparateXYZ")
    links.new(coord.outputs["Object"], pos.inputs[0])
    links.new(coord.outputs["Normal"], nor.inputs[0])

    def op(kind, a, b=None, c=None):
        node = nodes.new("ShaderNodeMath")
        node.operation = kind
        for socket, value in zip(node.inputs, (a, b, c)):
            if value is None:
                continue
            if isinstance(value, (int, float)):
                socket.default_value = value
            else:
                links.new(value, socket)
        return node.outputs[0]

    along = op("ADD", op("MULTIPLY", pos.outputs["X"], op("ABSOLUTE", nor.outputs["Y"])), op("MULTIPLY", pos.outputs["Y"], op("ABSOLUTE", nor.outputs["X"])))
    u = op("FRACT", op("DIVIDE", along, 2.9))
    v = op("FRACT", op("DIVIDE", pos.outputs["Z"], 3.1))
    window = op("MULTIPLY", op("MULTIPLY", op("GREATER_THAN", u, 0.3), op("LESS_THAN", u, 0.72)), op("MULTIPLY", op("GREATER_THAN", v, 0.32), op("LESS_THAN", v, 0.76)))
    window = op("MULTIPLY", window, op("LESS_THAN", op("ABSOLUTE", nor.outputs["Z"]), 0.5))
    slab = op("LESS_THAN", v, 0.07)
    cell = nodes.new("ShaderNodeCombineXYZ")
    links.new(op("FLOOR", op("DIVIDE", along, 2.9)), cell.inputs[0])
    links.new(op("FLOOR", op("DIVIDE", pos.outputs["Z"], 3.1)), cell.inputs[1])
    links.new(op("FLOOR", op("DIVIDE", op("ADD", pos.outputs["X"], pos.outputs["Y"]), 40.0)), cell.inputs[2])
    noise = nodes.new("ShaderNodeTexWhiteNoise")
    noise.noise_dimensions = "3D"
    links.new(cell.outputs[0], noise.inputs["Vector"])
    lit = op("MULTIPLY", window, op("LESS_THAN", noise.outputs["Value"], 0.09))
    grain = nodes.new("ShaderNodeTexNoise")
    grain.inputs["Scale"].default_value = 0.35
    grain.inputs["Detail"].default_value = 5
    links.new(coord.outputs["Object"], grain.inputs["Vector"])
    stain = nodes.new("ShaderNodeMix")
    stain.data_type = "RGBA"
    stain.blend_type = "MULTIPLY"
    stain.inputs[6].default_value = (*wall, 1)
    links.new(op("MULTIPLY", grain.outputs["Fac"], 0.5), stain.inputs[0])
    stain.inputs[7].default_value = (0.55, 0.5, 0.45, 1)
    banded = nodes.new("ShaderNodeMix")
    banded.data_type = "RGBA"
    banded.blend_type = "MULTIPLY"
    links.new(op("MULTIPLY", slab, 0.35), banded.inputs[0])
    links.new(stain.outputs[2], banded.inputs[6])
    banded.inputs[7].default_value = (0.4, 0.4, 0.4, 1)
    colour = nodes.new("ShaderNodeMix")
    colour.data_type = "RGBA"
    links.new(window, colour.inputs[0])
    links.new(banded.outputs[2], colour.inputs[6])
    colour.inputs[7].default_value = (0.012, 0.016, 0.022, 1)
    links.new(colour.outputs[2], bsdf.inputs["Base Color"])
    rough = nodes.new("ShaderNodeMix")
    rough.data_type = "FLOAT"
    links.new(window, rough.inputs[0])
    rough.inputs[2].default_value = 0.88
    rough.inputs[3].default_value = 0.07
    links.new(rough.outputs[0], bsdf.inputs["Roughness"])
    bsdf.inputs["Emission Color"].default_value = (*core.kelvin(2700), 1)
    links.new(op("MULTIPLY", lit, 2.4), bsdf.inputs["Emission Strength"])
    return mat


def _box(bm, cx, cy, z0, z1, w, d):
    verts = [bm.verts.new((cx + sx * w / 2, cy + sy * d / 2, z)) for z in (z0, z1) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for i in range(4):
        j = (i + 1) % 4
        bm.faces.new((verts[i], verts[j], verts[j + 4], verts[i + 4]))
    bm.faces.new(verts[4:])


def _mesh(name, bm, mat, parent, smooth=False):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    if smooth:
        mesh.shade_smooth()
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = parent
    return obj


def _town(rng):
    town = core.empty("Town", (0, 0, 0), (0, 0, 14))
    walls = [(0.5, 0.43, 0.33), (0.6, 0.56, 0.48), (0.44, 0.39, 0.32), (0.66, 0.62, 0.54), (0.4, 0.36, 0.33)]
    blocks = [bmesh.new() for _ in walls]
    tile = bmesh.new()
    tanks = bmesh.new()
    panels = bmesh.new()
    trees = bmesh.new()

    def tree(tx, ty):
        base = _ground(ty) - 1
        if rng.random() < 0.6:  # cypress
            h = rng.uniform(9, 16)
            bmesh.ops.create_cone(trees, cap_ends=False, segments=7, radius1=rng.uniform(1.1, 1.8), radius2=0.05, depth=h, matrix=core.Matrix.Translation((tx, ty, base + h / 2)))
        else:  # a broad crown: several clumps of foliage on a trunk
            h = rng.uniform(6, 10)
            for _ in range(rng.randint(4, 7)):
                r = rng.uniform(1.6, 2.9)
                at = (tx + rng.uniform(-2.6, 2.6), ty + rng.uniform(-2.6, 2.6), base + h + rng.uniform(-1.2, 1.4))
                bmesh.ops.create_icosphere(trees, subdivisions=2, radius=r, matrix=core.Matrix.Translation(at) @ core.Matrix.Diagonal((1, 1, rng.uniform(0.6, 0.85), 1)))
            bmesh.ops.create_cone(trees, cap_ends=False, segments=5, radius1=0.35, radius2=0.2, depth=h, matrix=core.Matrix.Translation((tx, ty, base + h / 2)))

    for row in range(20):
        for col in range(-16, 17):
            x = col * 33 + rng.uniform(-6, 6) + (row % 2) * 12
            y = 34 + row * 29 + rng.uniform(-5, 5)
            if (abs(x) < 26 and y < 56) or any(abs(x - sx) < sw / 2 + 14 and abs(y - sy) < sd / 2 + 12 for sx, sy, sw, sd, _ in SHEDS):
                continue  # the street below our roof, and the lab's own plot
            if rng.random() < 0.15:
                for _ in range(rng.randint(3, 6)):  # a garden instead of a building
                    tree(x + rng.uniform(-12, 12), y + rng.uniform(-10, 10))
                continue
            if rng.random() < 0.5:
                tree(x + rng.uniform(-16, 16), y + rng.choice((-1, 1)) * rng.uniform(11, 14))
            w, d = rng.uniform(13, 23), rng.uniform(11, 19)
            near = y < 150
            floors = rng.choice((2, 3, 3, 4, 4, 5, 5, 6)) if near else rng.choice((2, 3, 4, 5, 6, 7, 8))
            # Floors sit on a 3.1 m grid, the same one the window pattern uses.
            ground = round(_ground(y) / 3.1) * 3.1
            top = ground + floors * 3.1
            bm = blocks[rng.randrange(len(walls))]
            _box(bm, x, y, ground - 6, top, w, d)
            if rng.random() < 0.4:  # a wing: few of these buildings are plain boxes
                wing = rng.choice((-1, 1))
                _box(bm, x + wing * (w / 2 + 3), y + rng.uniform(-2, 2), ground - 6, top - 3.1 * rng.choice((0, 1, 1)), 7.5, d * 0.7)
            if floors <= 3 and rng.random() < 0.5:
                # The old house type: a red tiled hip roof.
                apex = tile.verts.new((x, y, top + 3.2))
                corners = [tile.verts.new((x + sx * (w / 2 + 0.5), y + sy * (d / 2 + 0.5), top)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
                for i in range(4):
                    tile.faces.new((corners[i], corners[(i + 1) % 4], apex))
                continue
            if y < 300:
                # Balconies across the front, one a floor, and a rim round the roof.
                span = w * rng.choice((0.9, 0.9, 0.55))
                for f in range(1, floors):
                    z = ground + f * 3.1
                    _box(bm, x, y - d / 2 - 0.7, z - 0.09, z + 0.09, span, 1.4)
                    _box(bm, x, y - d / 2 - 1.35, z, z + 0.95, span, 0.1)
                for sx, sy, rw, rd in ((0, -1, w, 0.25), (0, 1, w, 0.25), (-1, 0, 0.25, d), (1, 0, 0.25, d)):
                    _box(bm, x + sx * (w / 2 - 0.125), y + sy * (d / 2 - 0.125), top, top + 0.85, rw, rd)
            _box(bm, x + rng.uniform(-3, 3), y + rng.uniform(-2, 3), top, top + 2.6, 4.5, 3.6)  # stair head
            if y < 360:
                for _ in range(rng.randint(1, 4)):
                    tx, ty = x + rng.uniform(-w / 2 + 1.5, w / 2 - 1.5), y + rng.uniform(-d / 2 + 1.5, d / 2 - 1.5)
                    bmesh.ops.create_cone(tanks, cap_ends=True, segments=12, radius1=0.62, radius2=0.62, depth=1.4, matrix=core.Matrix.Translation((tx, ty, top + 1.5)))
                if rng.random() < 0.6:
                    px, py = x + rng.uniform(-w / 4, w / 4), y - d / 4
                    quad = [panels.verts.new((px + sx * 3.2, py + sy * 1.6, top + 1.2 + sy * 0.75)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
                    panels.faces.new(quad)
    for i, (bm, wall) in enumerate(zip(blocks, walls)):
        _mesh(f"blocks{i}", bm, _facade(f"Facade{i}", wall, i), town)
    _mesh("tiles", tile, core.principled("RoofTile", (0.36, 0.11, 0.06), rough=0.75), town)
    _mesh("tanks", tanks, core.principled("Tank", (0.75, 0.75, 0.73), rough=0.5), town, smooth=True)
    _mesh("panels", panels, core.principled("Solar", (0.008, 0.012, 0.03), rough=0.08, coat=1.0), town)
    _mesh("trees", trees, core.principled("Trees", (0.01, 0.022, 0.01), rough=0.9), town, smooth=True)
    # The land itself and the sea.
    land = bmesh.new()
    grid = [[land.verts.new((-1100 + 60 * i, 10 + 20 * j, _ground(10 + 20 * j) - 0.2)) for i in range(38)] for j in range(34)]
    for j in range(33):
        for i in range(37):
            land.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
    _mesh("land", land, core.principled("Land", (0.05, 0.045, 0.04), rough=0.95), town)
    # Street lamps coming on between the buildings, and ships out in the bay.
    lamps = bmesh.new()
    for row in range(20):
        y = 48 + row * 29
        for col in range(-20, 21):
            if rng.random() < 0.55:
                at = (col * 26 + rng.uniform(-6, 6), y + rng.uniform(-4, 4), _ground(y) + 6.5)
                bmesh.ops.create_icosphere(lamps, subdivisions=1, radius=0.3, matrix=core.Matrix.Translation(at))
    _mesh("street_lamps", lamps, core.emission("StreetLamp", core.kelvin(2500), 45.0), town)
    hull = core.principled("ShipHull", (0.012, 0.014, 0.018), rough=0.5)
    cabin = core.emission("ShipLights", core.kelvin(3000), 40.0)
    for x, y, length in ((-420, 1900, 150), (260, 2700, 210), (-900, 3400, 180)):
        core.box("ship", (length, 24, 13), (x, y, SEA + 5), mat=hull)
        core.box("ship_house", (length * 0.16, 20, 16), (x + length * 0.36, y, SEA + 18), mat=hull)
        core.box("ship_lights", (length * 0.15, 0.6, 1.2), (x + length * 0.36, y - 10.2, SEA + 20), mat=cabin)
    sea = core.principled("Sea", (0.006, 0.02, 0.035), rough=0.1)
    core.add_bump_noise(sea, scale=0.09, strength=0.5, distance=1.2)
    core.plane("sea", (60000, 60000), (0, 30000, SEA), mat=sea)
    return town


def _lab(town):
    """The lab's own building among the workshops, its sign lit on the roof."""
    shed = core.principled("Shed", (0.5, 0.5, 0.48), rough=0.6)
    lit = core.emission("ShedWindows", core.kelvin(3300), 7.0)
    frame = core.principled("SignFrame", (0.03, 0.03, 0.035), rough=0.5)
    parts = []
    for x, y, w, d, h in SHEDS:
        base = _ground(y) - 3
        parts.append(core.box("shed", (w, d, h + 3), (x, y, base + (h + 3) / 2), mat=shed))
        parts.append(core.box("glazing", (w * 0.82, 0.3, 2.6), (x, y - d / 2 - 0.1, base + 3 + h * 0.55), mat=lit))
    base = _ground(142) + 10
    parts.append(props.logo_sign("RoofSign", 26.0, (51, 142 - 13, base + 5.6), (90, 0, 0), glow=3.5))
    for x in (40, 51, 62):
        parts.append(core.box("post", (0.3, 0.3, 2.6), (x, 142 - 12.7, base + 0.8), mat=frame))
    core.parent(parts, town)


def _roof(rng):
    floor = core.ph_material("large_grey_tiles", "RoofFloor", size=3.0, value=0.45, saturation=0.5, bump=0.4)
    plaster = core.ph_material("white_plaster_02", "Parapet", size=1.0, value=0.8, saturation=0.6, bump=0.5)
    core.plane("roof", (40, 16), (0, -8, 0), mat=floor)
    core.box("parapet", (40, 0.26, 1.02), (0, 0.13, 0.51), mat=plaster)
    core.box("cap", (40, 0.36, 0.06), (0, 0.13, 1.05), mat=core.ph_material("concrete_wall_008", "Cap", size=2.7, value=0.75), bevel=0.01)
    alu = core.principled("PVFrame", (0.55, 0.56, 0.58), rough=0.35, metal=1.0)
    tank = core.principled("RoofTank", (0.72, 0.72, 0.7), rough=0.5)
    core.cylinder("tank", 0.7, 1.5, (-10.6, -2.2, 1.35), mat=tank, verts=32, bevel=0.08)
    core.box("tank_stand", (1.5, 1.5, 0.6), (-10.6, -2.2, 0.3), mat=alu)
    core.ph_model("potted_plant_02", (5.4, -0.5, 0), rot_z=20)
    core.ph_model("potted_plant_02", (7.0, -0.55, 0), rot_z=200)
    core.ph_model("metal_stool_02", (4.6, -2.6, 0))
    core.ph_model("metal_stool_02", (5.7, -3.0, 0), rot_z=40)
    core.ph_model("plastic_crate_02", (5.2, -2.2, 0), rot_z=12)


def build(scene, aspect):
    rng = random.Random(33)
    core.world_hdri(scene, "syferfontein_1d_clear_puresky", strength=0.75, rotate=SUN_ROTATE)
    town = _town(rng)
    _lab(town)
    _roof(rng)
    # Headlands down the coast, fading into the evening.
    left = _hills(near=1500, depth=2600, top=520, seed=4, lights=22.0, colour=(0.05, 0.035, 0.03), base=SEA)
    left.rotation_euler = (0, 0, math.radians(72))
    left.location = (-1500, 500, 0)
    right = _hills(near=2600, depth=4000, top=900, seed=12, lights=0.0, colour=(0.05, 0.035, 0.03), base=SEA)
    right.rotation_euler = (0, 0, math.radians(-80))
    right.location = (2600, 400, 0)

    hero = humans.Person("Hero", outfit="male_casualsuit01")
    hero.colours(top=core.srgb("#3d4a57"), bottom=core.srgb("#1d2a3c"), shoes=core.srgb("#0d0e10"), hair=core.srgb("#120d0a"))
    hero.on_rail()
    hero.place((-1.1, -0.42, 0), facing=(0.05, 1)).ground()
    mate = humans.Person("Colleague", gender=0.0, skin="young_caucasian_female", outfit="female_casualsuit01", hair="ponytail01", height=1.66, shoes="shoes06")
    mate.colours(top=core.srgb("#9c3231"), bottom=core.srgb("#15171a"), shoes=core.srgb("#c9c9c9"), hair=core.srgb("#1a100a"))
    mate.stand()
    mate.arm("L", (0.2, -0.45, -0.85), (-0.05, -1, 0.05), (0, -1, -0.1))
    mate.head(turn=20, down=-4)
    mate.place((-0.12, -0.36, 0), facing=(-0.12, 1)).ground()
    worker = humans.Person("Worker", outfit="male_worksuit01", hair="short04", skin="young_african_male", race=(0.1, 0.3, 0.6), height=1.8)
    worker.colours(top=core.srgb("#2f4660"), shoes=core.srgb("#101113"), hair=core.srgb("#0c0907"))
    worker.stand()
    worker.arm("R", (-0.2, -0.45, -0.85), (0.05, -1, 0.02), (0, -1, -0.1))
    worker.head(turn=-12, down=-6)
    worker.place((0.9, -0.4, 0), facing=(-0.05, 1)).ground()
    props.rover((-2.0, 0.13, 1.08), rot_z=75, scale=1.4)

    core.area_light("sky_fill", (-2, -9, 7), (0, 0, 1), 900, 12, (0.55, 0.68, 1.0))
    core.bloom(scene, strength=0.32, threshold=3.5, size=0.6, maximum=60.0, mist=(150, 5200, (0.9, 0.56, 0.36), 0.5))
    return {"camera": core.Camera(scene, lens=32)}


def frame(state, t, aspect):
    cam = state["camera"]
    if aspect == "wide":
        eye = core.lerp((-1.7, -5.6, 2.7), (-1.4, -4.7, 3.15), t)
        target = core.lerp((-2.4, 40, -8.0), (-2.2, 40, -10.0), t)
        cam.set(eye, target, lens=30, focus=(-0.1, -0.4, 1.4), fstop=4.0)
    else:
        eye = core.lerp((-0.3, -6.2, 2.6), (-0.2, -5.2, 3.1), t)
        target = core.lerp((0.1, 40, -22), (0.1, 40, -25), t)
        cam.set(eye, target, lens=40, focus=(-0.1, -0.4, 1.4), fstop=4.0)
