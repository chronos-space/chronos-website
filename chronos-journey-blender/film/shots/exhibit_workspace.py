"""Programs page, program 04: software and a mechanism, side by side on a desk.

A monitor showing a business application under development, and in front of
it a twin-rail lead-screw stage whose carriage travels as the page scrolls.
Both are illustrative, as the page says: no real client's software or product.
The screen is screens/workspace.png (made from screens/workspace.html).
"""

import math
import os

from kit import core, props

FRAMES = 32
SCREEN = os.path.join(core.FILM, "screens", "workspace.png")


def build(scene, aspect):
    props.monitor("Monitor", SCREEN, width=0.56, loc=(-0.07, 0.24, 0), rot_z=-9, strength=2.0)
    stage, carriage, travel = props.linear_stage("Stage", (0.06, -0.14, 0), rot_z=14)
    core.studio(scene, key=420, rim=700, fill=90, radius=0.62)
    core.shadow_catcher(4.0)
    return {"camera": core.Camera(scene, lens=60), "carriage": carriage, "travel": travel}


def frame(state, t, aspect):
    # The carriage runs the length of the screw, eased at both ends like a real move.
    state["carriage"].location.x = 0.015 + state["travel"] * (2 * core.ease(t) - 1)
    yaw = math.radians(core.lerp(4, 30, t))
    distance = 1.5
    eye = (distance * math.sin(yaw), -distance * math.cos(yaw), core.lerp(0.5, 0.42, t))
    state["camera"].set(eye, (0.0, 0.0, 0.215), lens=60, focus=(0.06, -0.14, 0.05), fstop=13)
