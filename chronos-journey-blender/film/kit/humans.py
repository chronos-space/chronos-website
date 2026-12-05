"""People for the film: MakeHuman bodies, clothes and rigs through the MPFB add-on (all CC0).

A Person is built facing -Y with their left on +X. Pose it first (directions
are then in the person's own frame), and place it in the scene last.

The film frames people from behind, in silhouette or out of focus: bodies,
clothes and posture read as real, and faces never have to carry a shot.
"""

import math
import os

import bpy
from mathutils import Matrix, Vector

from . import core

_services = None


def _mpfb():
    global _services
    if _services is None:
        import addon_utils

        addon_utils.enable("bl_ext.blender_org.mpfb", default_set=False)
        from bl_ext.blender_org.mpfb.services.humanservice import HumanService
        from bl_ext.blender_org.mpfb.services.locationservice import LocationService
        from bl_ext.blender_org.mpfb.services.targetservice import TargetService

        _services = (HumanService, TargetService, LocationService)
    return _services


def reset():
    """Call after core.reset(): the add-on has to be switched on again."""
    global _services
    _services = None


def tint_material(mat, tint, lower=None, split=0.55, value=1.7, rough=None, sheen=None):
    """Recolour a clothing material: keep the texture's folds and seams, replace its hue.

    With `lower`, everything below `split` (0-1 up the garment's rest pose)
    gets that colour instead: a jacket and jeans that share one texture.
    """
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    source = bsdf.inputs["Base Color"].links[0].from_socket
    grey = nodes.new("ShaderNodeHueSaturation")
    grey.inputs["Saturation"].default_value = 0.0
    grey.inputs["Value"].default_value = value
    links.new(source, grey.inputs["Color"])
    mix = nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.blend_type = "MULTIPLY"
    mix.inputs[0].default_value = 1.0
    links.new(grey.outputs["Color"], mix.inputs[6])
    if lower is None:
        mix.inputs[7].default_value = (*tint[:3], 1)
    else:
        coord = nodes.new("ShaderNodeTexCoord")
        sep = nodes.new("ShaderNodeSeparateXYZ")
        links.new(coord.outputs["Generated"], sep.inputs[0])
        above = nodes.new("ShaderNodeMath")
        above.operation = "GREATER_THAN"
        above.inputs[1].default_value = split
        links.new(sep.outputs["Z"], above.inputs[0])
        pick = nodes.new("ShaderNodeMix")
        pick.data_type = "RGBA"
        pick.inputs[6].default_value = (*lower[:3], 1)
        pick.inputs[7].default_value = (*tint[:3], 1)
        links.new(above.outputs[0], pick.inputs[0])
        links.new(pick.outputs[2], mix.inputs[7])
    links.new(mix.outputs[2], bsdf.inputs["Base Color"])
    if rough is not None:
        bsdf.inputs["Roughness"].default_value = rough
    if sheen is not None:
        bsdf.inputs["Sheen Weight"].default_value = sheen
    return mat


class Person:
    def __init__(
        self,
        name,
        gender=1.0,
        age=0.5,
        muscle=0.5,
        weight=0.5,
        proportions=0.6,
        race=(0.2, 0.65, 0.15),
        skin="young_caucasian_male",
        outfit="male_casualsuit05",
        shoes="shoes04",
        hair="short02",
        height=1.76,
        face=True,
        subdiv=2,
    ):
        human, targets, locations = _mpfb()
        macro = targets.get_default_macro_info_dict()
        macro.update(
            gender=gender, age=age, muscle=muscle, weight=weight, proportions=proportions
        )
        macro["race"] = dict(zip(("asian", "caucasian", "african"), race))
        before = set(bpy.data.objects)
        body = human.create_human(scale=0.1, macro_detail_dict=macro)
        rig = human.add_builtin_rig(body, "default")
        data = locations.get_user_data()

        def add(kind, asset, asset_type):
            path = os.path.join(data, kind, asset, asset + ".mhclo")
            human.add_mhclo_asset(
                path, body, asset_type=asset_type, subdiv_levels=1, material_type="MAKESKIN"
            )

        human.set_character_skin(
            os.path.join(data, "skins", skin, skin + ".mhmat"), body, skin_type="ENHANCED_SSS"
        )
        for kind, asset, asset_type in (
            ("clothes", outfit, "Clothes"),
            ("clothes", shoes, "Clothes"),
            ("hair", hair, "Hair"),
        ):
            if asset:
                add(kind, asset, asset_type)
        if face:
            add("eyes", "low-poly", "Eyes")
            add("eyebrows", "eyebrow006", "Eyebrows")
            add("eyelashes", "eyelashes02", "Eyelashes")
        self.name = name
        self.rig = rig
        self.body = body
        self.parts = {}
        for obj in [o for o in bpy.data.objects if o not in before]:
            short = obj.name.split(".", 1)[1] if "." in obj.name else "body"
            obj.name = f"{name}.{short}"
            if obj.type == "MESH":
                self.parts[short] = obj
                for mod in obj.modifiers:
                    if mod.type == "SUBSURF":
                        mod.levels = 1
                        mod.render_levels = subdiv
                obj.data.shade_smooth()
        self.outfit = self.parts.get(outfit)
        self.shoes = self.parts.get(shoes)
        self.hair = self.parts.get(hair)
        bpy.context.view_layer.update()
        self.rest_height = max(
            (body.matrix_world @ v.co).z
            for v in body.data.vertices
            if v.co.z > 0  # skip helper geometry below the ground
        )
        self.scale = height / self.head_top()
        rig.scale = (self.scale,) * 3
        bpy.context.view_layer.update()

    # -- looks ---------------------------------------------------------------

    def head_top(self):
        head = self.rig.data.bones["head"]
        return head.tail_local.z + 0.02

    def colours(self, top=None, bottom=None, shoes=None, hair=None, split=0.55, value=1.7):
        if self.outfit and top:
            tint_material(
                self.outfit.data.materials[0], top, lower=bottom, split=split, value=value, rough=0.85, sheen=0.06
            )
        if self.shoes and shoes:
            tint_material(self.shoes.data.materials[0], shoes, value=1.4)
        if self.hair and hair:
            tint_material(self.hair.data.materials[0], hair, value=1.5, rough=0.45)
        return self

    # -- posing (in the person's own frame: faces -Y, left is +X, up is +Z) ----

    def _bone(self, name):
        return self.rig.pose.bones[name]

    def _update(self):
        bpy.context.view_layer.update()

    def aim(self, bone, direction):
        """Point a bone along `direction`."""
        pb = self._bone(bone)
        m = pb.matrix.copy()
        y = m.to_3x3().col[1].normalized()
        rot = y.rotation_difference(Vector(direction).normalized()).to_matrix().to_4x4()
        at = Matrix.Translation(m.translation)
        pb.matrix = at @ rot @ at.inverted() @ m
        self._update()
        return self

    def rotate(self, bone, axis, degrees):
        """Turn a bone around an axis through its joint."""
        pb = self._bone(bone)
        m = pb.matrix.copy()
        rot = Matrix.Rotation(math.radians(degrees), 4, Vector(axis))
        at = Matrix.Translation(m.translation)
        pb.matrix = at @ rot @ at.inverted() @ m
        self._update()
        return self

    def twist(self, bone, degrees):
        pb = self._bone(bone)
        pb.matrix = pb.matrix @ Matrix.Rotation(math.radians(degrees), 4, "Y")
        self._update()
        return self

    def lean(self, forward=0.0, side=0.0, turn=0.0):
        """Bend the spine: forward (deg, towards -Y), to the left side, or turn the chest left."""
        for bone in ("spine05", "spine04", "spine03", "spine02", "spine01"):
            if forward:
                self.rotate(bone, (1, 0, 0), forward / 5)
            if side:
                self.rotate(bone, (0, 1, 0), -side / 5)
            if turn:
                self.rotate(bone, (0, 0, 1), turn / 5)
        return self

    def head(self, down=0.0, turn=0.0, tilt=0.0):
        """Look down (deg), turn the head left, tilt it to the left shoulder."""
        for bone, share in (("neck01", 0.2), ("neck02", 0.2), ("neck03", 0.2), ("head", 0.4)):
            if down:
                self.rotate(bone, (1, 0, 0), down * share)
            if turn:
                self.rotate(bone, (0, 0, 1), turn * share)
            if tilt:
                self.rotate(bone, (0, 1, 0), -tilt * share)
        return self

    def arm(self, side, upper, lower, hand=None):
        """Aim one arm: `side` is "L" or "R"; directions for the upper arm, forearm and hand."""
        self.aim(f"upperarm01.{side}", upper)
        self.aim(f"lowerarm01.{side}", lower)
        self.aim(f"wrist.{side}", hand or lower)
        return self

    def leg(self, side, upper, lower, foot=None):
        self.aim(f"upperleg01.{side}", upper)
        self.aim(f"lowerleg01.{side}", lower)
        if foot:
            self.aim(f"foot.{side}", foot)
        return self

    def fingers(self, side, curl=0.5, thumb=0.3):
        """Curl the fingers of one hand (0 open, 1 a fist)."""
        wrist = self._bone(f"wrist.{side}")
        for finger in range(1, 6):
            amount = thumb if finger == 1 else curl
            for joint in range(1, 4):
                name = f"finger{finger}-{joint}.{side}"
                if name not in self.rig.pose.bones:
                    continue
                pb = self._bone(name)
                degrees = amount * (55 if joint == 1 else 75 if joint == 2 else 55)
                best = None
                base = pb.matrix.copy()
                palm = wrist.matrix.translation
                # Curl whichever way brings the fingertip towards the palm.
                for sign in (1, -1):
                    pb.matrix = base @ Matrix.Rotation(math.radians(sign * degrees), 4, "X")
                    self._update()
                    tip = self.rig.pose.bones[name].tail
                    dist = (Vector(tip) - Vector(palm)).length
                    if best is None or dist < best[0]:
                        best = (dist, pb.matrix.copy())
                pb.matrix = best[1]
                self._update()
        return self

    # -- whole poses ----------------------------------------------------------

    def stand(self, relaxed=True):
        """Arms hanging naturally, a little weight on one leg."""
        self.arm("L", (0.16, 0.03, -1), (0.10, -0.16, -1), (0.06, -0.2, -1))
        self.arm("R", (-0.16, 0.03, -1), (-0.10, -0.16, -1), (-0.06, -0.2, -1))
        self.fingers("L", 0.35, 0.2).fingers("R", 0.35, 0.2)
        self.leg("L", (0.035, 0.0, -1), (0.02, 0.03, -1))
        self.leg("R", (-0.035, 0.0, -1), (-0.02, 0.03, -1))
        if relaxed:
            self.lean(forward=-2, side=1.5)
            self.rotate("root", (0, 1, 0), 1.5)
        return self

    def hold_handle(self, side="R", out=0.14, back=0.10):
        """One hand down and slightly out, closed around a suitcase handle."""
        s = -1 if side == "R" else 1
        self.arm(side, (s * (0.12 + out * 0.3), back * 0.6, -1), (s * out, back * 0.5, -1), (s * out * 0.5, 0.0, -1))
        self.fingers(side, 0.85, 0.5)
        return self

    def at_bench(self, reach=0.55, width=0.16, lean=14, look_down=24):
        """Standing at a bench: leaning in, forearms forward over the work."""
        self.stand(relaxed=False)
        self.lean(forward=lean)
        for side, s in (("L", 1), ("R", -1)):
            self.arm(side, (s * 0.22, -0.45, -0.85), (-s * width, -1, -0.12 - (1 - reach) * 0.4), (-s * 0.2, -1, -0.25))
            self.fingers(side, 0.45, 0.3)
        self.head(down=look_down)
        return self

    def seated(self, knee=92, spread=0.12, lean=8):
        """Sitting upright on a stool: thighs forward, shins down."""
        self.stand(relaxed=False)
        drop = math.cos(math.radians(knee))
        for side, s in (("L", 1), ("R", -1)):
            self.leg(side, (s * spread, -1, -0.08), (s * spread * 0.4, -drop * 0.3, -1), (0, -1, -0.25))
        self.lean(forward=lean)
        return self

    def on_rail(self, look_up=0):
        """Forearms resting on a parapet or rail, looking out."""
        self.stand(relaxed=False)
        self.lean(forward=18)
        for side, s in (("L", 1), ("R", -1)):
            self.arm(side, (s * 0.3, -0.55, -0.75), (-s * 0.55, -0.85, -0.02), (-s * 0.7, -0.6, -0.1))
            self.fingers(side, 0.5, 0.3)
        self.head(down=-10 - look_up)
        return self

    # -- placing --------------------------------------------------------------

    def place(self, loc, facing=(0, -1), seat=None):
        """Put the person at `loc`, facing the (x, y) direction. `seat` is a seat height to sit on."""
        self.rig.rotation_euler = (0, 0, math.atan2(facing[0], -facing[1]))
        z = loc[2] if len(loc) > 2 else 0.0
        if seat is not None:
            hip = self._bone("upperleg01.L").matrix.translation.z
            z = seat - (hip - 0.095) * self.scale
        self.rig.location = (loc[0], loc[1], z)
        self._update()
        return self

    def joint(self, bone, tail=False):
        """World position of a bone's joint (for placing props in hands)."""
        pb = self._bone(bone)
        return self.rig.matrix_world @ Vector(pb.tail if tail else pb.head)

    def attach(self, obj, bone):
        """Make a prop follow a bone, keeping where it is now."""
        self._update()
        world = obj.matrix_world.copy()
        obj.parent = self.rig
        obj.parent_type = "BONE"
        obj.parent_bone = bone
        obj.matrix_world = world
        return obj

    def ground(self):
        """Lower or raise the person so the lowest shoe touches z = 0."""
        self._update()
        depsgraph = bpy.context.evaluated_depsgraph_get()
        target = self.shoes or self.body
        evaluated = target.evaluated_get(depsgraph)
        mesh = evaluated.to_mesh()
        lowest = min((evaluated.matrix_world @ v.co).z for v in mesh.vertices)
        evaluated.to_mesh_clear()
        self.rig.location.z -= lowest
        self._update()
        return self
