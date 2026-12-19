"""Props the scenes share, modelled here rather than downloaded: luggage, seating, an airliner."""

import math
import os
import random

import bmesh
import bpy
from mathutils import Vector

from . import core


def mono_font():
    for path in (
        "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationMono-Bold.ttf",
        "/System/Library/Fonts/Menlo.ttc",
        "C:/Windows/Fonts/consolab.ttf",
    ):
        if os.path.isfile(path):
            return core.load_font(path)
    return None


def sans_font():
    for path in (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
        "/System/Library/Fonts/Helvetica.ttc",
        "C:/Windows/Fonts/arialbd.ttf",
    ):
        if os.path.isfile(path):
            return core.load_font(path)
    return None


# --------------------------------------------------------------------------
# Luggage
# --------------------------------------------------------------------------


def suitcase(name="Suitcase", colour=core.RED, loc=(0, 0, 0), rot_z=0.0, handle_up=True):
    """A hard-shell spinner suitcase, 0.46 x 0.28 x 0.70 m, standing on its wheels."""
    shell = core.principled(name + "_shell", colour, rough=0.32, coat=0.35, coat_rough=0.12)
    core.add_bump_noise(shell, scale=900, strength=0.06, distance=0.0004)
    rubber = core.principled(name + "_rubber", (0.012, 0.012, 0.013), rough=0.75)
    metal = core.principled(name + "_metal", (0.62, 0.63, 0.65), rough=0.28, metal=1.0)
    dark = core.principled(name + "_trim", (0.03, 0.03, 0.032), rough=0.5)
    root = core.empty(name, loc, (0, 0, rot_z))
    parts = [core.box("shell", (0.44, 0.27, 0.64), (0, 0, 0.39), mat=shell, bevel=0.055, segs=6)]
    # The zip line where the two halves meet, and the moulded ribs.
    parts.append(core.box("zip", (0.446, 0.016, 0.646), (0, 0, 0.39), mat=dark, bevel=0.0079, segs=2))
    for side in (-1, 1):
        for i in range(5):
            parts.append(
                core.box(
                    "rib",
                    (0.036, 0.014, 0.50),
                    (-0.14 + i * 0.07, side * 0.134, 0.39),
                    mat=shell,
                    bevel=0.0065,
                    segs=3,
                )
            )
    for x in (-0.17, 0.17):
        for y in (-0.095, 0.095):
            parts.append(core.box("fork", (0.03, 0.045, 0.04), (x, y, 0.072), mat=dark, bevel=0.006))
            for off in (-0.012, 0.012):
                parts.append(
                    core.cylinder("wheel", 0.028, 0.016, (x + off, y, 0.028), (0, 90, 0), rubber, verts=24, bevel=0.004)
                )
    top = 1.04 if handle_up else 0.74
    for x in (-0.075, 0.075):
        parts.append(core.cylinder("stem", 0.008, top - 0.70, (x, 0.105, (top + 0.70) / 2), mat=metal, verts=16))
    parts.append(core.box("grip", (0.19, 0.03, 0.032), (0, 0.105, top), mat=dark, bevel=0.012, segs=4))
    parts.append(
        core.tube(
            "carry",
            [(-0.07, 0, 0.705), (-0.06, 0, 0.74), (0.06, 0, 0.74), (0.07, 0, 0.705)],
            0.008,
            dark,
        )
    )
    core.parent(parts, root)
    return root


def backpack(name="Backpack", colour=(0.02, 0.022, 0.026)):
    """A day pack, built around the origin: its back panel sits at y = 0 and it extends to +Y."""
    fabric = core.principled(name + "_fabric", colour, rough=0.82, sheen=0.25)
    core.add_bump_noise(fabric, scale=1400, strength=0.25, distance=0.0006)
    trim = core.principled(name + "_trim", (0.008, 0.008, 0.009), rough=0.6)
    root = core.empty(name)
    body = core.box("body", (0.29, 0.15, 0.43), (0, 0.085, 0), mat=fabric, bevel=0.07, segs=6)
    pocket = core.box("pocket", (0.22, 0.05, 0.20), (0, 0.165, -0.085), mat=fabric, bevel=0.024, segs=4)
    zipper = core.box("zip", (0.23, 0.012, 0.008), (0, 0.166, 0.14), mat=trim, bevel=0.003)
    loop = core.tube("loop", [(-0.04, 0.05, 0.21), (-0.03, 0.05, 0.25), (0.03, 0.05, 0.25), (0.04, 0.05, 0.21)], 0.007, trim)
    parts = [body, pocket, zipper, loop]
    for x in (-0.085, 0.085):
        parts.append(
            core.tube(
                "strap",
                [(x, 0.03, 0.2), (x, -0.07, 0.235), (x * 1.15, -0.2, 0.17), (x * 1.3, -0.24, 0.02), (x * 1.25, -0.14, -0.14), (x, 0.0, -0.2)],
                0.016,
                trim,
            )
        )
    core.parent(parts, root)
    return root


# --------------------------------------------------------------------------
# Airport seating
# --------------------------------------------------------------------------


def beam_seats(name="Seats", seats=4, loc=(0, 0, 0), rot_z=0.0):
    """A row of gate seats on a steel beam. Sitters face -Y."""
    steel = core.principled(name + "_steel", (0.45, 0.46, 0.48), rough=0.32, metal=1.0)
    pad = core.principled(name + "_pad", (0.012, 0.013, 0.015), rough=0.42, coat=0.15)
    core.add_bump_noise(pad, scale=600, strength=0.12, distance=0.0005)
    root = core.empty(name, loc, (0, 0, rot_z))
    pitch = 0.6
    width = seats * pitch
    parts = [core.box("beam", (width + 0.1, 0.09, 0.06), (0, 0.02, 0.36), mat=steel, bevel=0.008)]
    for x in (-width / 2 + 0.35, width / 2 - 0.35):
        parts.append(core.box("leg", (0.06, 0.07, 0.34), (x, 0.02, 0.18), mat=steel, bevel=0.01))
        parts.append(core.box("foot", (0.07, 0.6, 0.03), (x, 0.0, 0.015), mat=steel, bevel=0.01))
    for i in range(seats):
        x = -width / 2 + pitch / 2 + i * pitch
        parts.append(core.box("pan", (0.5, 0.48, 0.03), (x, -0.04, 0.405), (4, 0, 0), steel, bevel=0.012))
        parts.append(core.box("cushion", (0.47, 0.44, 0.05), (x, -0.045, 0.44), (4, 0, 0), pad, bevel=0.022, segs=4))
        parts.append(core.box("back", (0.5, 0.03, 0.5), (x, 0.235, 0.7), (-12, 0, 0), steel, bevel=0.012))
        parts.append(core.box("backpad", (0.47, 0.05, 0.42), (x, 0.205, 0.71), (-12, 0, 0), pad, bevel=0.022, segs=4))
    for i in range(seats + 1):
        x = -width / 2 + i * pitch
        parts.append(
            core.tube(
                "arm",
                [(x, 0.2, 0.42), (x, 0.2, 0.63), (x, -0.22, 0.63), (x, -0.24, 0.42)],
                0.014,
                steel,
                smooth_path=False,
            )
        )
    core.parent(parts, root)
    return root


# --------------------------------------------------------------------------
# An airliner (a generic twin-engine narrow-body, about 37.6 m long)
# --------------------------------------------------------------------------

_STATIONS = [
    # distance from the nose, radius, height of the centreline
    (0.0, 0.03, -0.36),
    (0.25, 0.42, -0.33),
    (0.7, 0.82, -0.27),
    (1.4, 1.23, -0.19),
    (2.3, 1.57, -0.11),
    (3.4, 1.82, -0.04),
    (4.8, 1.95, 0.0),
    (6.0, 1.975, 0.0),
    (24.0, 1.975, 0.0),
    (27.0, 1.90, 0.07),
    (30.0, 1.62, 0.30),
    (33.0, 1.18, 0.60),
    (35.5, 0.72, 0.86),
    (37.0, 0.36, 1.02),
    (37.6, 0.08, 1.08),
]


def _hull(y):
    """Radius and centreline height of the fuselage at distance y from the nose."""
    for (y0, r0, c0), (y1, r1, c1) in zip(_STATIONS, _STATIONS[1:]):
        if y0 <= y <= y1:
            t = (y - y0) / (y1 - y0)
            t = t * t * (3 - 2 * t) if y1 < 6.5 or y0 > 23 else t
            return r0 + (r1 - r0) * t, c0 + (c1 - c0) * t
    return _STATIONS[-1][1:]


def _skin_point(y, angle, lift=0.0):
    """A point on the fuselage skin: angle 0 is the top, 90 the left side (+X)."""
    r, c = _hull(y)
    a = math.radians(angle)
    return Vector(((r + lift) * math.sin(a), y, c + (r + lift) * math.cos(a)))


def _patch(name, y0, y1, a0, a1, mat, lift=0.012, steps=5):
    """A panel lying on the fuselage skin (a window)."""
    bm = bmesh.new()
    grid = [
        [bm.verts.new(_skin_point(y0 + (y1 - y0) * i / steps, a0 + (a1 - a0) * j / steps, lift)) for j in range(steps + 1)]
        for i in range(steps + 1)
    ]
    for i in range(steps):
        for j in range(steps):
            bm.faces.new((grid[i][j], grid[i][j + 1], grid[i + 1][j + 1], grid[i + 1][j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    mesh.shade_smooth()
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def _slab(name, corners, thick, mat, bevel=0.06):
    """A wing-like slab from four planform corners [(x, y, z, thickness_scale)], given as LE/TE at root then tip."""
    bm = bmesh.new()
    top, bottom = [], []
    for x, y, z, scale in corners:
        top.append(bm.verts.new((x, y, z + thick * scale / 2)))
        bottom.append(bm.verts.new((x, y, z - thick * scale / 2)))
    order = [0, 1, 3, 2]  # root LE, root TE, tip TE, tip LE
    bm.faces.new([top[i] for i in order])
    bm.faces.new([bottom[i] for i in reversed(order)])
    for a, b in zip(order, order[1:] + order[:1]):
        bm.faces.new((top[a], bottom[a], bottom[b], top[b]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=3, profile=0.5, affect="EDGES")
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    mesh.shade_smooth()
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    mod = obj.modifiers.new("Normals", "WEIGHTED_NORMAL")
    mod.keep_sharp = True
    return obj


def airliner(name="Airliner", tail_colour=core.RED, cabin_lit=0.8, seed=4):
    """Nose at the origin pointing to -Y, the body running to +Y, wheels on z = -3.9.

    Returns the root empty; `root["lights"]` lists the emissive materials so a
    scene can balance them.
    """
    rng = random.Random(seed)
    white = core.principled(name + "_white", (0.78, 0.79, 0.8), rough=0.3, coat=0.5, coat_rough=0.1)
    core.add_noise_roughness(white, scale=1.5, amount=0.08)
    grey = core.principled(name + "_grey", (0.3, 0.31, 0.33), rough=0.4, coat=0.3)
    tail = core.principled(name + "_tail", tail_colour, rough=0.3, coat=0.5)
    lip = core.principled(name + "_lip", (0.72, 0.73, 0.75), rough=0.18, metal=1.0)
    dark = core.principled(name + "_dark", (0.01, 0.011, 0.013), rough=0.25, metal=0.6)
    glass = core.principled(name + "_cockpit", (0.004, 0.006, 0.01), rough=0.06, coat=1.0)
    tyre = core.principled(name + "_tyre", (0.012, 0.012, 0.013), rough=0.8)
    strut = core.principled(name + "_strut", (0.55, 0.56, 0.58), rough=0.3, metal=1.0)
    cabin = core.emission(name + "_cabin", core.kelvin(3600), 5.0 * cabin_lit)
    cabin_dim = core.emission(name + "_cabin_dim", core.kelvin(4200), 0.5 * cabin_lit)
    root = core.empty(name)
    parts = []

    # Fuselage: rings lofted along Y, smoothed.
    bm = bmesh.new()
    segs = 40
    rings = []
    ys = [s[0] for s in _STATIONS]
    dense = []
    for a, b in zip(ys, ys[1:]):
        n = 1 if b - a > 10 else 4
        dense += [a + (b - a) * k / n for k in range(n)]
    dense.append(ys[-1])
    for y in dense:
        rings.append([bm.verts.new(_skin_point(y, 360 * i / segs)) for i in range(segs)])
    for a, b in zip(rings, rings[1:]):
        for i in range(segs):
            j = (i + 1) % segs
            bm.faces.new((a[i], b[i], b[j], a[j]))
    bm.faces.new(rings[0][::-1])
    bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mesh = bpy.data.meshes.new("fuselage")
    bm.to_mesh(mesh)
    bm.free()
    mesh.shade_smooth()
    mesh.materials.append(white)
    mesh.materials.append(grey)
    for poly in mesh.polygons:
        if poly.center.z < -1.15 and 3 < poly.center.y < 30:
            poly.material_index = 1
    body = bpy.data.objects.new("fuselage", mesh)
    bpy.context.scene.collection.objects.link(body)
    parts.append(body)

    # Cockpit windows: three a side, wrapping the nose.
    for side in (1, -1):
        for a0, a1, y0, y1 in ((3, 33, 1.72, 2.62), (37, 60, 2.02, 2.95), (63, 80, 2.42, 3.3)):
            parts.append(_patch("cockpit", y0, y1, side * a0, side * a1, glass, lift=0.014))
    # Cabin windows, most of them lit.
    y = 5.6
    while y < 27.2:
        for side in (1, -1):
            lit = rng.random() < 0.82
            parts.append(_patch("window", y, y + 0.24, side * 76.5, side * 84.5, cabin if lit else cabin_dim, lift=0.01, steps=2))
        y += 0.533

    # Wings, sharklets, engines.
    for s in (1, -1):
        parts.append(
            _slab(
                "wing",
                [(s * 1.7, 11.6, -0.95, 1.0), (s * 1.7, 18.4, -0.95, 0.75), (s * 17.0, 19.2, 0.45, 0.22), (s * 17.0, 20.85, 0.45, 0.16)],
                0.82,
                white,
                bevel=0.07,
            )
        )
        parts.append(
            _slab(
                "sharklet",
                [(s * 17.0, 19.55, 0.5, 1.0), (s * 17.0, 20.8, 0.5, 1.0), (s * 17.4, 20.75, 2.6, 0.6), (s * 17.4, 21.2, 2.6, 0.6)],
                0.12,
                white,
                bevel=0.03,
            )
        )
        nacelle = core.lathe(
            "nacelle",
            [(0.86, 0.0), (1.02, -0.06), (1.13, 0.25), (1.2, 1.4), (1.14, 3.0), (0.92, 4.15), (0.62, 4.45), (0.5, 4.4), (0.82, 3.6), (0.95, 1.0), (0.9, 0.35), (0.86, 0.0)],
            mat=white,
            segs=40,
        )
        nacelle.rotation_euler = (math.radians(-90), 0, 0)
        nacelle.location = (s * 5.75, 9.9, -2.1)
        parts.append(nacelle)
        ring = core.lathe("lip", [(0.86, 0.01), (0.97, -0.075), (1.05, 0.0), (1.06, 0.12)], mat=lip, segs=40)
        ring.rotation_euler = (math.radians(-90), 0, 0)
        ring.location = (s * 5.75, 9.89, -2.1)
        parts.append(ring)
        fan = core.cylinder("fan", 0.9, 0.05, (s * 5.75, 10.5, -2.1), (90, 0, 0), dark, verts=40)
        spinner = core.cylinder("spinner", 0.3, 0.5, (s * 5.75, 10.25, -2.1), (90, 0, 0), dark, verts=24, radius_top=0.02)
        parts += [fan, spinner]
        parts.append(core.box("pylon", (0.3, 3.4, 0.75), (s * 5.75, 12.4, -1.25), (8, 0, 0), white, bevel=0.1))
        # Main gear.
        parts.append(core.cylinder("leg", 0.1, 2.1, (s * 3.8, 17.6, -2.2), mat=strut, verts=16))
        for off in (-0.3, 0.3):
            parts.append(core.cylinder("tyre", 0.57, 0.42, (s * 3.8 + off, 17.6, -3.33), (0, 90, 0), tyre, verts=32, bevel=0.1))
        # Tailplane.
        parts.append(
            _slab(
                "stabiliser",
                [(s * 0.7, 32.6, 0.95, 1.0), (s * 0.7, 36.2, 0.95, 0.8), (s * 6.2, 36.15, 1.5, 0.4), (s * 6.2, 37.55, 1.5, 0.3)],
                0.32,
                white,
                bevel=0.05,
            )
        )
    fin = _slab(
        "fin",
        [(-1.3, 29.6, 0.0, 1.0), (-1.3, 36.6, 0.0, 0.8), (-8.3, 35.3, 0.0, 0.45), (-8.3, 37.45, 0.0, 0.35)],
        0.4,
        tail,
        bevel=0.05,
    )
    fin.rotation_euler = (0, math.radians(90), 0)  # the planform's -X becomes +Z
    parts.append(fin)

    # Nose gear and its taxi light.
    parts.append(core.cylinder("nose_leg", 0.085, 1.9, (0, 5.1, -2.55), mat=strut, verts=16))
    for off in (-0.18, 0.18):
        parts.append(core.cylinder("nose_tyre", 0.38, 0.2, (off, 5.1, -3.52), (0, 90, 0), tyre, verts=28, bevel=0.06))

    lights = {}

    def lamp(key, colour, strength, radius, loc):
        mat = core.emission(f"{name}_{key}", colour, strength)
        lights[key] = mat.name
        parts.append(core.sphere(key, radius, loc, mat, segs=12))

    lamp("taxi", core.kelvin(5600), 900.0, 0.07, (0, 4.98, -2.3))
    lamp("nav_red", (1.0, 0.02, 0.01), 260.0, 0.06, (17.42, 20.9, 2.62))
    lamp("nav_green", (0.02, 1.0, 0.25), 260.0, 0.06, (-17.42, 20.9, 2.62))
    lamp("beacon", (1.0, 0.03, 0.02), 320.0, 0.08, (0, 14.0, 2.02))
    lamp("tail_white", (1, 1, 1), 160.0, 0.05, (0, 37.7, 1.1))
    core.parent(parts, root)
    root["lights"] = lights
    return root


# --------------------------------------------------------------------------
# Port: shipping containers and a quay crane
# --------------------------------------------------------------------------


def _corrugated(bm, origin, along, up, out, length, height, pitch=0.278, depth=0.036):
    """Add a corrugated steel wall to bm: `along` and `up` span it, `out` is the way the ribs stand."""
    along, up, out = Vector(along), Vector(up), Vector(out)
    origin = Vector(origin)
    flat = pitch * 0.25
    slope = pitch * 0.25
    profile = [(0.0, 0.0)]
    x = 0.0
    while x + pitch <= length + 1e-6:
        profile += [(x + flat, 0.0), (x + flat + slope, depth), (x + 2 * flat + slope, depth), (x + pitch, 0.0)]
        x += pitch
    if profile[-1][0] < length:
        profile.append((length, 0.0))
    low = [bm.verts.new(origin + along * px + out * py) for px, py in profile]
    high = [bm.verts.new(origin + along * px + out * py + up * height) for px, py in profile]
    for i in range(len(profile) - 1):
        bm.faces.new((low[i], low[i + 1], high[i + 1], high[i]))


def container(name="Container", paint=None, length=12.19, height=2.59, doors_text=True):
    """A shipping container, long axis on Y, doors at -Y, standing on z = 0. One mesh, three materials."""
    width = 2.44
    paint = paint or core.painted_steel(name + "_paint", (0.25, 0.05, 0.04))
    steel = core.principled(name + "_bars", (0.42, 0.43, 0.45), rough=0.42, metal=1.0)
    rubber = core.principled(name + "_gasket", (0.01, 0.01, 0.011), rough=0.7)
    bm = bmesh.new()
    hw, hl = width / 2, length / 2
    inset = 0.045
    # Corrugated sides, far end and roof plate.
    _corrugated(bm, (hw - inset, -hl + 0.12, 0.14), (0, 1, 0), (0, 0, 1), (1, 0, 0), length - 0.24, height - 0.26)
    _corrugated(bm, (-hw + inset, hl - 0.12, 0.14), (0, -1, 0), (0, 0, 1), (-1, 0, 0), length - 0.24, height - 0.26)
    _corrugated(bm, (hw - 0.12, hl - inset, 0.14), (-1, 0, 0), (0, 0, 1), (0, 1, 0), width - 0.24, height - 0.26, pitch=0.25)
    mesh = bpy.data.meshes.new(name + "_walls")
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(paint)
    walls = bpy.data.objects.new(name + "_walls", mesh)
    bpy.context.scene.collection.objects.link(walls)
    parts = [walls]

    def add(size, loc, mat=paint, bevel=0.006):
        parts.append(core.box("p", size, loc, mat=mat, bevel=bevel, segs=2))

    add((width - 0.2, length - 0.2, 0.03), (0, 0, height - 0.03), bevel=0)  # roof
    add((width - 0.2, length - 0.2, 0.03), (0, 0, 0.15), bevel=0)  # floor
    for sx in (-1, 1):
        add((0.11, length, 0.15), (sx * (hw - 0.055), 0, 0.075))  # bottom rail
        add((0.09, length, 0.1), (sx * (hw - 0.045), 0, height - 0.05))  # top rail
        for sy in (-1, 1):
            add((0.13, 0.16, height), (sx * (hw - 0.065), sy * (hl - 0.08), height / 2))  # corner post
            for z in (0.059, height - 0.059):
                add((0.178, 0.19, 0.118), (sx * (hw - 0.08), sy * (hl - 0.085), z), bevel=0.012)  # corner casting
    for sy in (-1, 1):
        add((width, 0.11, 0.15), (0, sy * (hl - 0.055), 0.075))
        add((width, 0.1, 0.11), (0, sy * (hl - 0.05), height - 0.055))
    # Doors: two leaves, their locking bars, hinges and seals.
    door_h = height - 0.3
    for sx in (-1, 1):
        x = sx * (width / 4 - 0.02)
        add((width / 2 - 0.1, 0.045, door_h), (x, -hl + 0.05, height / 2), bevel=0.01)
        for dz in (-0.72, 0.0, 0.72):  # pressed panels
            add((width / 2 - 0.32, 0.02, 0.52), (x, -hl + 0.022, height / 2 + dz), bevel=0.008)
        parts.append(core.box("seal", (width / 2 - 0.06, 0.03, door_h + 0.05), (x, -hl + 0.06, height / 2), mat=rubber))
        for bx in (0.17, 0.47):
            px = sx * (0.06 + bx * (width / 2 - 0.2))
            parts.append(core.cylinder("bar", 0.017, door_h + 0.2, (px, -hl - 0.012, height / 2), mat=steel, verts=12))
            for z in (0.2, height - 0.2):
                parts.append(core.box("keeper", (0.09, 0.045, 0.09), (px, -hl - 0.012, z), mat=steel, bevel=0.008))
            parts.append(core.box("handle", (0.03, 0.03, 0.38), (px + sx * 0.05, -hl - 0.04, 1.15), (0, 20 * sx, 0), mat=steel, bevel=0.006))
        for k in range(5):
            add((0.07, 0.03, 0.12), (sx * (hw - 0.14), -hl + 0.02, 0.35 + k * (door_h - 0.4) / 4), mat=steel)
    obj = core.join(parts, name)
    obj.data.set_sharp_from_angle(angle=math.radians(35))
    if doors_text:
        white = core.principled(name + "_stencil", (0.75, 0.75, 0.73), rough=0.6)
        font = mono_font()
        lines = ["MAX. GROSS   30,480 KG", "TARE          3,750 KG", "NET          26,730 KG", "CU. CAP.     67.7 CU.M"]
        for i, line in enumerate(lines):
            label = core.text("stencil", line, 0.05, (width / 4 - 0.02, -hl + 0.008, 1.55 - i * 0.085), (90, 0, 0), white, font=font)
            label.parent = obj
    return obj


def quay_crane(name="Crane", loc=(0, 0, 0), rot_z=0.0, colour=(0.05, 0.12, 0.2)):
    """A ship-to-shore gantry crane, about 75 m to the apex, boom out over the water on +Y."""
    steel = core.painted_steel(name + "_steel", colour, wear=0.3, rust=0.15)
    dark = core.principled(name + "_dark", (0.02, 0.02, 0.022), rough=0.5)
    lamp = core.emission(name + "_lamp", core.kelvin(4800), 600.0)
    red = core.emission(name + "_red", (1.0, 0.03, 0.02), 500.0)
    root = core.empty(name, loc, (0, 0, rot_z))
    parts = []

    def beam(size, at, rot=(0, 0, 0)):
        parts.append(core.box("beam", size, at, rot, steel))

    for x in (-13, 13):
        for y in (-9, 9):
            beam((1.5, 1.5, 46), (x, y, 23))
        beam((1.3, 19, 1.6), (x, 0, 46))
        beam((1.3, 19, 1.4), (x, 0, 14))
        beam((0.6, 27, 0.6), (x, 0, 30), (57, 0, 0))
    for y in (-9, 9):
        beam((27, 1.5, 1.8), (0, y, 46))
    beam((2.2, 62, 2.6), (-4.5, 33, 45))  # boom
    beam((2.2, 62, 2.6), (4.5, 33, 45))
    beam((2.2, 26, 2.6), (-4.5, -21, 45))  # back reach
    beam((2.2, 26, 2.6), (4.5, -21, 45))
    for x in (-4.5, 4.5):
        beam((1.2, 1.2, 30), (x, 0, 61), (0, 0, 0))
        beam((0.5, 66, 0.5), (x, 31, 60.5), (27, 0, 0))  # forestay
        beam((0.5, 40, 0.5), (x, -17, 61.5), (-42, 0, 0))  # backstay
    beam((10, 1.2, 1.2), (0, 0, 75.5))
    parts.append(core.box("house", (9, 14, 6), (0, -14, 50.5), mat=steel, bevel=0.1))
    parts.append(core.box("trolley", (7, 5, 2.4), (0, 24, 42.6), mat=dark, bevel=0.1))
    for y in (6, 20, 34, 48, 60):
        for x in (-4.5, 4.5):
            parts.append(core.sphere("lamp", 0.22, (x, y, 43.4), lamp, segs=8))
    for x in (-13, 13):
        parts.append(core.sphere("leg_lamp", 0.2, (x, 9.9, 18), lamp, segs=8))
    parts.append(core.sphere("beacon", 0.3, (0, 0, 76.6), red, segs=8))
    parts.append(core.sphere("beacon", 0.25, (0, 63.5, 46.6), red, segs=8))
    core.parent(parts, root)
    return root


# --------------------------------------------------------------------------
# Workshop: screens, a laptop, a workbench, a pegboard
# --------------------------------------------------------------------------


def code_image(name="Code", width=640, height=400, seed=3, accent=(0.9, 0.35, 0.3)):
    """A picture of an editor full of code: coloured bars on a dark ground. Good enough for a screen across a room."""
    import numpy as np

    rng = random.Random(seed)
    px = np.zeros((height, width, 4), dtype=np.float32)
    px[..., :3] = (0.012, 0.017, 0.024)
    px[..., 3] = 1.0
    px[height - 22 :, :, :3] = (0.03, 0.04, 0.055)  # title bar (image rows run bottom-up)
    px[:, :70, :3] = (0.018, 0.025, 0.035)  # gutter
    palette = [(0.55, 0.75, 0.95), (0.85, 0.85, 0.8), (0.55, 0.85, 0.6), accent, (0.8, 0.7, 0.4)]
    y = height - 44
    indent = 0
    while y > 14:
        if rng.random() < 0.12:
            y -= 13
            continue
        indent = max(0, min(4, indent + rng.choice((-1, 0, 0, 1))))
        x = 84 + indent * 26
        px[y : y + 5, 22:48, :3] = (0.16, 0.2, 0.25)
        for _ in range(rng.randint(1, 5)):
            length = rng.randint(14, 90)
            if x + length > width - 20:
                break
            px[y : y + 5, x : x + length, :3] = rng.choice(palette)
            x += length + 9
        y -= 13
    image = bpy.data.images.new(name, width, height)
    image.pixels.foreach_set(px.ravel())
    image.pack()
    return image


def screen_material(name, image, strength=2.2):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    nodes.clear()
    out = nodes.new("ShaderNodeOutputMaterial")
    emit = nodes.new("ShaderNodeEmission")
    emit.inputs["Strength"].default_value = strength
    tex = nodes.new("ShaderNodeTexImage")
    tex.image = image
    links.new(tex.outputs["Color"], emit.inputs["Color"])
    links.new(emit.outputs[0], out.inputs["Surface"])
    return mat


def laptop(name="Laptop", loc=(0, 0, 0), rot_z=0.0, open_angle=108, seed=3, strength=2.2):
    """An open laptop, its screen facing -Y."""
    shell = core.principled(name + "_shell", (0.32, 0.33, 0.35), rough=0.32, metal=1.0)
    keys = core.principled(name + "_keys", (0.015, 0.015, 0.017), rough=0.55)
    root = core.empty(name, loc, (0, 0, rot_z))
    parts = [core.box("base", (0.34, 0.235, 0.014), (0, 0, 0.007), mat=shell, bevel=0.005)]
    parts.append(core.box("keys", (0.29, 0.11, 0.002), (0, 0.03, 0.0148), mat=keys))
    parts.append(core.box("pad", (0.11, 0.07, 0.001), (0, -0.07, 0.0146), mat=keys))
    hinge = core.empty(name + "_hinge", (0, 0.117, 0.014), (open_angle - 90, 0, 0))
    lid = core.box("lid", (0.34, 0.008, 0.225), (0, 0.004, 0.1125), mat=shell, bevel=0.003)
    screen = core.plane("screen", (0.318, 0.2), (0, -0.0006, 0.115), (90, 0, 0), screen_material(name + "_screen", code_image(name + "_code", seed=seed), strength))
    core.parent([lid, screen], hinge)
    core.parent(parts + [hinge], root)
    return root


def workbench(name="Bench", size=(2.6, 0.8, 0.92), loc=(0, 0, 0), rot_z=0.0):
    """A steel-framed bench with a thick wooden top and a lower shelf."""
    width, depth, height = size
    top = core.ph_material("wood_table_worn", name + "_top", size=1.1, value=0.75, rough_scale=0.9, bump=0.5)
    steel = core.principled(name + "_steel", (0.035, 0.037, 0.04), rough=0.42, metal=0.9)
    core.add_noise_roughness(steel, scale=8, amount=0.12)
    root = core.empty(name, loc, (0, 0, rot_z))
    parts = [core.box("top", (width, depth, 0.05), (0, 0, height - 0.025), mat=top, bevel=0.004)]
    for sx in (-1, 1):
        for sy in (-1, 1):
            parts.append(core.box("leg", (0.05, 0.05, height - 0.05), (sx * (width / 2 - 0.06), sy * (depth / 2 - 0.06), (height - 0.05) / 2), mat=steel, bevel=0.004))
        parts.append(core.box("rail", (0.04, depth - 0.12, 0.04), (sx * (width / 2 - 0.06), 0, 0.2), mat=steel))
        parts.append(core.box("rail", (0.04, depth - 0.12, 0.04), (sx * (width / 2 - 0.06), 0, height - 0.09), mat=steel))
    for sy in (-1, 1):
        parts.append(core.box("rail", (width - 0.12, 0.04, 0.04), (0, sy * (depth / 2 - 0.06), height - 0.09), mat=steel))
    parts.append(core.box("rail", (width - 0.12, 0.04, 0.04), (0, depth / 2 - 0.06, 0.2), mat=steel))
    parts.append(core.box("shelf", (width - 0.14, depth - 0.14, 0.02), (0, 0, 0.23), mat=top))
    core.parent(parts, root)
    return root


def pegboard(name="Pegboard", size=(2.4, 1.0), loc=(0, 0, 0), rot_z=0.0, colour=(0.36, 0.25, 0.14)):
    """A perforated hardboard panel on the wall, facing -Y."""
    mat = core.principled(name, colour, rough=0.6)
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    coord = nodes.new("ShaderNodeTexCoord")
    grid = nodes.new("ShaderNodeTexVoronoi")
    grid.inputs["Scale"].default_value = 40.0
    grid.inputs["Randomness"].default_value = 0.0
    links.new(coord.outputs["Object"], grid.inputs["Vector"])
    hole = nodes.new("ShaderNodeMath")
    hole.operation = "LESS_THAN"
    hole.inputs[1].default_value = 0.14
    links.new(grid.outputs["Distance"], hole.inputs[0])
    mix = nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.inputs[6].default_value = (*colour, 1)
    mix.inputs[7].default_value = (0.01, 0.008, 0.006, 1)
    links.new(hole.outputs[0], mix.inputs[0])
    links.new(mix.outputs[2], bsdf.inputs["Base Color"])
    root = core.empty(name + "_root", loc, (0, 0, rot_z))
    board = core.box("board", (size[0], 0.012, size[1]), (0, 0, 0), mat=mat)
    frame = core.principled(name + "_frame", (0.03, 0.03, 0.033), rough=0.4, metal=0.8)
    parts = [board]
    for z in (-size[1] / 2, size[1] / 2):
        parts.append(core.box("frame", (size[0] + 0.03, 0.02, 0.025), (0, -0.002, z), mat=frame))
    for x in (-size[0] / 2, size[0] / 2):
        parts.append(core.box("frame", (0.025, 0.02, size[1] + 0.03), (x, -0.002, 0), mat=frame))
    core.parent(parts, root)
    return root


def city_backdrop(name="City", size=(400, 120), loc=(0, 0, 0), rot=(90, 0, 0), density=0.5, strength=40.0, scale=0.6):
    """A dark plane sprinkled with warm window lights: a town at night seen through a window."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (0.004, 0.006, 0.012, 1)
    coord = nodes.new("ShaderNodeTexCoord")
    cells = nodes.new("ShaderNodeTexVoronoi")
    cells.inputs["Scale"].default_value = scale
    links.new(coord.outputs["Object"], cells.inputs["Vector"])
    dot = nodes.new("ShaderNodeMath")
    dot.operation = "LESS_THAN"
    dot.inputs[1].default_value = 0.09
    links.new(cells.outputs["Distance"], dot.inputs[0])
    lottery = nodes.new("ShaderNodeSeparateColor")
    links.new(cells.outputs["Color"], lottery.inputs[0])
    keep = nodes.new("ShaderNodeMath")
    keep.operation = "LESS_THAN"
    keep.inputs[1].default_value = density
    links.new(lottery.outputs[0], keep.inputs[0])
    both = nodes.new("ShaderNodeMath")
    both.operation = "MULTIPLY"
    links.new(dot.outputs[0], both.inputs[0])
    links.new(keep.outputs[0], both.inputs[1])
    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (1.0, 0.5, 0.18, 1)
    ramp.color_ramp.elements[1].color = (0.8, 0.9, 1.0, 1)
    links.new(lottery.outputs[1], ramp.inputs["Fac"])
    power = nodes.new("ShaderNodeMath")
    power.operation = "MULTIPLY"
    power.inputs[1].default_value = strength
    links.new(both.outputs[0], power.inputs[0])
    links.new(ramp.outputs["Color"], bsdf.inputs["Emission Color"])
    links.new(power.outputs[0], bsdf.inputs["Emission Strength"])
    return core.plane(name, size, loc, rot, mat)


# --------------------------------------------------------------------------
# The Chronos rover (the lab's own teaching robot, from rover-blender/)
# --------------------------------------------------------------------------

_rover = {}


def rover(loc=(0, 0, 0), rot_z=0.0, scale=1.0, name="Rover"):
    """The rover prototype, imported once from the repo's own Blender export."""
    if "root" not in _rover or _rover["scene"] != bpy.context.scene.name_full or _rover["root"].name not in bpy.data.objects:
        path = os.path.join(core.REPO, "rover-blender", "chronos_rover.glb")
        root = core.import_glb(path, name="lib_rover")
        root.location = (0, 0, -600)
        for obj in [root, *root.children_recursive]:
            obj.hide_render = True
        _rover.update(root=root, scene=bpy.context.scene.name_full)
    dup = core.copy(_rover["root"], name=name)
    for obj in [dup, *dup.children_recursive]:
        obj.hide_render = False
    dup.location = loc
    dup.rotation_euler = (0, 0, math.radians(rot_z))
    dup.scale = (scale,) * 3
    return dup


def chassis_rover(loc=(0, 0, 0), rot_z=0.0, name="Chassis rover"):
    """The rover students build on the lab's printed chassis (rover-blender/chassis/), from code.

    Its front is -X and its wheels stand on z = 0; each wheel is a Wheel_*__Assembly
    that turns about its own local X. Render it on CUDA (see the module's docstring).
    """
    import importlib.util

    path = os.path.join(core.REPO, "rover-blender", "chassis", "chassis_rover.py")
    spec = importlib.util.spec_from_file_location("chassis_rover", path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    root = module.build(name=name)
    root.location = (loc[0], loc[1], root.location.z + loc[2])
    root.rotation_euler = (0, 0, math.radians(rot_z))
    return root


# --------------------------------------------------------------------------
# Production: the logo, a conveyor, printers, a machining centre, a robot arm
# --------------------------------------------------------------------------


def logo_sign(name="Logo", width=3.0, loc=(0, 0, 0), rot=(90, 0, 0), glow=0.0, white=False):
    """The Chronos wordmark (src/assets/chronos-logo.webp) as a sign: only its letters are there."""
    path = os.path.join(core.REPO, "src", "assets", "chronos-logo.webp")
    image = bpy.data.images.load(path, check_existing=True)
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    tex = nodes.new("ShaderNodeTexImage")
    tex.image = image
    tex.extension = "CLIP"
    if white:
        bsdf.inputs["Base Color"].default_value = (0.8, 0.8, 0.78, 1)
    else:
        links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    links.new(tex.outputs["Alpha"], bsdf.inputs["Alpha"])
    bsdf.inputs["Roughness"].default_value = 0.45
    if glow > 0:
        links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = glow
    return core.plane(name, (width, width * image.size[1] / image.size[0]), loc, rot, mat)


def conveyor(name="Conveyor", length=18.0, width=0.62, height=0.86, loc=(0, 0, 0)):
    """A belt conveyor running along Y, its belt top at `height`."""
    steel = core.principled(name + "_steel", (0.55, 0.56, 0.58), rough=0.35, metal=1.0)
    core.add_noise_roughness(steel, scale=6, amount=0.1)
    belt = core.principled(name + "_belt", (0.012, 0.013, 0.014), rough=0.55)
    core.add_bump_noise(belt, scale=500, strength=0.15, distance=0.0004)
    root = core.empty(name, loc)
    parts = [core.box("belt", (width, length, 0.02), (0, 0, height - 0.01), mat=belt)]
    for sx in (-1, 1):
        parts.append(core.box("rail", (0.05, length + 0.2, 0.14), (sx * (width / 2 + 0.03), 0, height - 0.04), mat=steel, bevel=0.006))
        parts.append(core.box("guard", (0.012, length, 0.05), (sx * (width / 2 + 0.01), 0, height + 0.045), mat=steel))
    for sy in (-1, 1):
        parts.append(core.cylinder("drum", 0.06, width, (0, sy * length / 2, height - 0.07), (0, 90, 0), steel, verts=24))
    count = int(length // 1.8) + 1
    for i in range(count):
        y = -length / 2 + 0.3 + i * (length - 0.6) / (count - 1)
        for sx in (-1, 1):
            parts.append(core.box("leg", (0.05, 0.05, height - 0.1), (sx * (width / 2 + 0.03), y, (height - 0.1) / 2), mat=steel, bevel=0.005))
        parts.append(core.box("tie", (width + 0.06, 0.04, 0.04), (0, y, 0.2), mat=steel))
    core.parent(parts, root)
    return root


def printer(name="Printer", loc=(0, 0, 0), rot_z=0.0, part_colour=core.RED, seed=1):
    """A desktop 3D printer: an open aluminium frame, a bed, a gantry and a part half made."""
    rng = random.Random(seed)

    def shared(key, make):
        # Every printer shares its materials: a farm of them builds fast.
        mat = bpy.data.materials.get(key)
        return mat or make(key)

    alu = shared("Printer_alu", lambda k: core.principled(k, (0.08, 0.085, 0.09), rough=0.38, metal=0.9))
    bed = shared("Printer_bed", lambda k: core.principled(k, (0.02, 0.02, 0.022), rough=0.25, coat=0.3))
    part = shared("Printer_part_%.2f" % part_colour[0], lambda k: core.principled(k, part_colour, rough=0.45))
    glow = shared("Printer_led", lambda k: core.emission(k, (0.75, 0.86, 1.0), 9.0))
    root = core.empty(name, loc, (0, 0, rot_z))
    s, h, t = 0.42, 0.46, 0.022
    parts = []
    for sx in (-1, 1):
        for sy in (-1, 1):
            parts.append(core.box("post", (t, t, h), (sx * s / 2, sy * s / 2, h / 2), mat=alu))
        for z in (t / 2, h - t / 2):
            parts.append(core.box("beam", (t, s, t), (sx * s / 2, 0, z), mat=alu))
            parts.append(core.box("beam", (s, t, t), (0, sx * s / 2, z), mat=alu))
    parts.append(core.box("bed", (0.3, 0.3, 0.008), (0, 0, 0.09), mat=bed, bevel=0.002))
    height = rng.uniform(0.03, 0.11)
    parts.append(core.box("part", (0.11, 0.08, height), (rng.uniform(-0.04, 0.04), rng.uniform(-0.03, 0.03), 0.094 + height / 2), mat=part, bevel=0.006))
    gz = 0.11 + height + 0.045
    parts.append(core.box("gantry", (s, 0.02, 0.02), (0, rng.uniform(-0.08, 0.08), gz + 0.03), mat=alu))
    parts.append(core.box("head", (0.05, 0.05, 0.06), (rng.uniform(-0.1, 0.1), parts[-1].location.y, gz), mat=alu, bevel=0.004))
    parts.append(core.box("led", (s - 0.05, 0.008, 0.006), (0, s / 2 - 0.012, h - 0.03), mat=glow))
    parts.append(core.cylinder("spool", 0.09, 0.05, (s / 2 + 0.04, 0, h * 0.6), (0, 90, 0), part, verts=24))
    core.parent(parts, root)
    return root


def printer_rack(name="PrintFarm", loc=(0, 0, 0), rot_z=0.0, columns=3, seed=2):
    """A rack of printers at work: three shelves of them."""
    steel = bpy.data.materials.get("Rack_steel") or core.principled("Rack_steel", (0.03, 0.032, 0.035), rough=0.45, metal=0.9)
    board = bpy.data.materials.get("Rack_board") or core.ph_material("plywood", "Rack_board", size=0.5, value=0.75)
    root = core.empty(name, loc, (0, 0, rot_z))
    width = columns * 0.62 + 0.1
    parts = []
    for sx in (-1, 1):
        for sy in (-1, 1):
            parts.append(core.box("post", (0.04, 0.04, 2.1), (sx * width / 2, sy * 0.28, 1.05), mat=steel))
    for level, z in enumerate((0.3, 0.95, 1.6)):
        parts.append(core.box("shelf", (width + 0.04, 0.62, 0.03), (0, 0, z), mat=board))
        for c in range(columns):
            x = -width / 2 + 0.36 + c * 0.62
            parts.append(printer(f"{name}_{level}_{c}", (x, 0, z + 0.015), seed=seed * 31 + level * 7 + c, part_colour=core.RED if (level + c) % 3 else (0.6, 0.6, 0.58)))
    core.parent(parts, root)
    return root


def machining_centre(name="CNC", loc=(0, 0, 0), rot_z=0.0, seed=2):
    """An enclosed CNC machine, its door window glowing, facing -Y."""
    body = core.principled(name + "_body", (0.62, 0.63, 0.64), rough=0.38, coat=0.2)
    core.add_noise_roughness(body, scale=4, amount=0.08)
    dark = core.principled(name + "_dark", (0.035, 0.04, 0.047), rough=0.4)
    window = core.principled(name + "_window", (0.01, 0.015, 0.02), rough=0.05, coat=1.0)
    inside = core.emission(name + "_inside", (0.8, 0.9, 1.0), 4.0)
    green = core.emission(name + "_ok", (0.05, 1.0, 0.25), 30.0)
    root = core.empty(name, loc, (0, 0, rot_z))
    parts = [core.box("body", (2.3, 1.7, 2.05), (0, 0, 1.1), mat=body, bevel=0.04, segs=4)]
    parts.append(core.box("plinth", (2.34, 1.74, 0.16), (0, 0, 0.08), mat=dark, bevel=0.01))
    parts.append(core.box("door", (1.25, 0.05, 1.25), (-0.3, -0.86, 1.25), mat=body, bevel=0.02))
    parts.append(core.box("glass", (0.95, 0.02, 0.8), (-0.3, -0.89, 1.35), mat=window, bevel=0.01))
    parts.append(core.box("glow", (0.8, 0.01, 0.1), (-0.3, -0.9, 1.68), mat=inside))
    parts.append(core.box("handle", (0.04, 0.05, 0.6), (0.27, -0.91, 1.25), mat=dark, bevel=0.012))
    parts.append(core.box("panel", (0.5, 0.12, 0.7), (0.78, -0.9, 1.35), (0, 0, -12), dark, bevel=0.02))
    screen = core.plane("screen", (0.36, 0.27), (0.77, -0.966, 1.48), (90, 0, -12), screen_material(name + "_screen", code_image(name + "_ui", 320, 240, seed=seed, accent=(0.3, 0.9, 0.5)), 2.0))
    parts.append(screen)
    parts.append(core.cylinder("stop", 0.03, 0.03, (0.86, -0.975, 1.12), (90, 0, -12), core.principled(name + "_stop", core.RED, rough=0.4), verts=20))
    parts.append(core.cylinder("tower", 0.03, 0.34, (0.9, 0.5, 2.3), mat=dark, verts=16))
    parts.append(core.cylinder("lamp", 0.034, 0.09, (0.9, 0.5, 2.5), mat=green, verts=16))
    core.parent(parts, root)
    return root


def robot_arm(name="Robot", loc=(0, 0, 0), rot_z=0.0, shoulder=35, elbow=75, colour=(0.75, 0.3, 0.05)):
    """A six-axis arm on a pedestal, reaching towards -Y and down to its work."""
    paint = core.principled(name + "_paint", colour, rough=0.35, coat=0.4)
    dark = core.principled(name + "_dark", (0.02, 0.021, 0.024), rough=0.45)
    steel = core.principled(name + "_steel", (0.5, 0.51, 0.53), rough=0.3, metal=1.0)
    root = core.empty(name, loc, (0, 0, rot_z))
    parts = [core.cylinder("pedestal", 0.2, 0.7, (0, 0, 0.35), mat=dark, verts=32, bevel=0.01)]
    parts.append(core.cylinder("base", 0.17, 0.22, (0, 0, 0.81), mat=paint, verts=32, bevel=0.03))
    pivot = core.empty(name + "_shoulder", (0, 0, 0.95), (shoulder, 0, 0))
    core.cylinder("joint", 0.13, 0.3, (0, 0, 0), (0, 90, 0), dark, verts=28, bevel=0.02).parent = pivot
    core.box("upper", (0.16, 0.14, 0.72), (0.0, 0, 0.36), mat=paint, bevel=0.05, segs=4).parent = pivot
    elbow_pivot = core.empty(name + "_elbow", (0, 0, 0.72), (-elbow - 90 + 20, 0, 0))
    elbow_pivot.parent = pivot
    core.cylinder("joint", 0.11, 0.26, (0, 0, 0), (0, 90, 0), dark, verts=28, bevel=0.02).parent = elbow_pivot
    core.box("fore", (0.12, 0.11, 0.62), (0, 0, 0.31), mat=paint, bevel=0.04, segs=4).parent = elbow_pivot
    core.cylinder("wrist", 0.055, 0.14, (0, 0, 0.67), mat=dark, verts=24, bevel=0.01).parent = elbow_pivot
    core.box("gripper", (0.14, 0.04, 0.03), (0, 0, 0.755), mat=steel, bevel=0.005).parent = elbow_pivot
    for sx in (-1, 1):
        core.box("finger", (0.014, 0.03, 0.07), (sx * 0.045, 0, 0.8), mat=steel, bevel=0.003).parent = elbow_pivot
    core.parent(parts + [pivot], root)
    return root


# --------------------------------------------------------------------------
# Programs exhibits: a monitor and a lead-screw positioning stage
# --------------------------------------------------------------------------


def monitor(name="Monitor", image_path=None, width=0.62, loc=(0, 0, 0), rot_z=0.0, strength=1.6):
    """A desk monitor showing `image_path`, facing -Y, standing on z = 0."""
    height = width * 10 / 16
    shell = core.principled(name + "_shell", (0.02, 0.022, 0.025), rough=0.4, metal=0.6)
    stand = core.principled(name + "_stand", (0.42, 0.43, 0.45), rough=0.3, metal=1.0)
    core.add_noise_roughness(stand, scale=40, amount=0.06)
    root = core.empty(name, loc, (0, 0, rot_z))
    lift = 0.13
    parts = [core.box("panel", (width + 0.014, 0.022, height + 0.014), (0, 0, lift + height / 2), mat=shell, bevel=0.005, segs=3)]
    image = bpy.data.images.load(image_path, check_existing=True)
    parts.append(core.plane("screen", (width, height), (0, -0.0116, lift + height / 2), (90, 0, 0), screen_material(name + "_screen", image, strength)))
    # A sheet of glass over the picture, for the reflections a real panel has.
    parts.append(core.plane("glass", (width, height), (0, -0.0122, lift + height / 2), (90, 0, 0), core.glass(name + "_glass", tint=(1, 1, 1), reflect=0.12)))
    parts.append(core.box("neck", (0.06, 0.018, lift + height * 0.45), (0, 0.03, (lift + height * 0.45) / 2), mat=stand, bevel=0.004))
    parts.append(core.box("foot", (0.24, 0.17, 0.012), (0, 0.02, 0.006), mat=stand, bevel=0.005, segs=3))
    core.parent(parts, root)
    return root


def linear_stage(name="Stage", loc=(0, 0, 0), rot_z=0.0):
    """A twin-rail lead-screw positioning stage, about 0.44 m long, running along X.

    Returns (root, carriage, travel): move `carriage.location.x` within +-travel.
    """
    alu = core.principled(name + "_alu", (0.6, 0.62, 0.64), rough=0.34, metal=1.0)
    core.add_noise_roughness(alu, scale=60, amount=0.07)
    core.add_bump_noise(alu, scale=1800, strength=0.05, distance=0.00004)
    red = core.principled(name + "_red", core.RED, rough=0.36, metal=1.0)
    core.add_bump_noise(red, scale=2200, strength=0.06, distance=0.00004)
    steel = core.principled(name + "_steel", (0.75, 0.76, 0.78), rough=0.12, metal=1.0)
    black = core.principled(name + "_black", (0.012, 0.012, 0.014), rough=0.42)
    core.add_noise_roughness(black, scale=80, amount=0.08)
    brass = core.principled(name + "_brass", (0.62, 0.46, 0.2), rough=0.28, metal=1.0)
    # The lead screw: polished steel with its thread as fine relief.
    screw = core.principled(name + "_screw", (0.7, 0.71, 0.73), rough=0.22, metal=1.0)
    nodes, links = screw.node_tree.nodes, screw.node_tree.links
    bsdf = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    coord = nodes.new("ShaderNodeTexCoord")
    wave = nodes.new("ShaderNodeTexWave")
    wave.bands_direction = "Z"
    wave.inputs["Scale"].default_value = 260.0
    wave.inputs["Distortion"].default_value = 0.0
    links.new(coord.outputs["Object"], wave.inputs["Vector"])
    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.9
    bump.inputs["Distance"].default_value = 0.0006
    links.new(wave.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs[0], bsdf.inputs["Normal"])

    root = core.empty(name, loc, (0, 0, rot_z))
    parts = [core.box("base", (0.44, 0.12, 0.012), (0, 0, 0.006), mat=alu, bevel=0.002, segs=3)]
    for x in (-0.19, -0.06, 0.06, 0.19):
        for y in (-0.05, 0.05):
            parts.append(core.cylinder("bolt", 0.004, 0.003, (x, y, 0.0125), mat=black, verts=16))
    axis = 0.045  # height of the screw and rods above the table
    for x in (-0.135, 0.165):
        parts.append(core.box("end", (0.022, 0.1, 0.066), (x, 0, 0.012 + 0.033), mat=red, bevel=0.003, segs=3))
        for y in (-0.03, 0.03):
            parts.append(core.cylinder("clamp", 0.0085, 0.024, (x, y, axis), (0, 90, 0), black, verts=24))
        parts.append(core.cylinder("bearing", 0.011, 0.025, (x, 0, axis), (0, 90, 0), steel, verts=28, bevel=0.001))
    for y in (-0.03, 0.03):
        parts.append(core.cylinder("rod", 0.005, 0.33, (0.015, y, axis), (0, 90, 0), steel, verts=32))
    parts.append(core.cylinder("screw", 0.004, 0.31, (0.015, 0, axis), (0, 90, 0), screw, verts=32))
    # Motor: a NEMA 17 stepper, its flange, and the coupling to the screw.
    parts.append(core.box("motor", (0.04, 0.0423, 0.0423), (-0.193, 0, axis), mat=black, bevel=0.004, segs=3))
    for x in (-0.2105, -0.1755):
        parts.append(core.box("cap", (0.005, 0.0423, 0.0423), (x, 0, axis), mat=alu, bevel=0.003, segs=3))
    parts.append(core.box("bracket", (0.004, 0.06, 0.07), (-0.171, 0, 0.012 + 0.035), mat=alu, bevel=0.001))
    parts.append(core.cylinder("coupling", 0.0095, 0.022, (-0.156, 0, axis), (0, 90, 0), alu, verts=28, bevel=0.001))
    parts.append(core.box("plug", (0.012, 0.016, 0.008), (-0.193, 0, axis + 0.025), mat=core.principled(name + "_plug", (0.7, 0.7, 0.66), rough=0.5), bevel=0.001))
    parts.append(
        core.tube(
            "cable",
            [(-0.193, 0, axis + 0.03), (-0.2, 0.01, axis + 0.06), (-0.235, 0.04, 0.05), (-0.26, 0.09, 0.012), (-0.29, 0.16, 0.006), (-0.33, 0.24, 0.006)],
            0.0028,
            black,
        )
    )
    # The carriage: what the screw positions.
    carriage = core.empty(name + "_carriage", (0, 0, 0))
    moving = [core.box("carriage", (0.07, 0.1, 0.034), (0, 0, axis + 0.004), mat=alu, bevel=0.0025, segs=3)]
    moving.append(core.box("plate", (0.085, 0.085, 0.006), (0, 0, axis + 0.024), mat=alu, bevel=0.0015, segs=3))
    for x in (-0.03, 0.03):
        for y in (-0.03, 0.03):
            moving.append(core.cylinder("tap", 0.0026, 0.0012, (x, y, axis + 0.0272), mat=black, verts=16))
    for y in (-0.03, 0.03):
        moving.append(core.cylinder("bush", 0.008, 0.076, (0, y, axis), (0, 90, 0), brass, verts=24, bevel=0.0008))
    moving.append(core.cylinder("nut", 0.009, 0.08, (0, 0, axis), (0, 90, 0), brass, verts=6))
    core.parent(moving, carriage)
    core.parent(parts + [carriage], root)
    return root, carriage, 0.085
