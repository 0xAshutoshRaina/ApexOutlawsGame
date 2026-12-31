"""Export road, skyline and workshop kits in background Blender 4.5 LTS."""

import sys
from pathlib import Path

import bpy

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from export_player import export, finish
from backdrop import backdrop
from highway import highway
from pit import workshop


def export_stage():
    finishes = {
        "Asphalt": ("47494e", .87, 0),
        "Shoulder": ("98795b", .94, 0),
        "Shade": ("251929", 1, 0),
        "Steel": ("999eaa", .41, .5),
        "Gunmetal": ("313847", .36, .53),
        "Cable": ("151724", .78, .2),
        "Creosote": ("624636", .8, .03),
        "Ceramic": ("96aba1", .32, .2),
        "Ochre": ("ffb636", .49, .1),
        "Porcelain": ("f9efd8", .57, .0),
        "Grass": ("5a6c4c", .89, 0),
        "Granite": ("735346", .84, .02),
        "Concrete": ("a9a6a5", .86, .0),
        "TurnFace": ("ffb228", .52, 0),
        "SponsorFace": ("182342", .61, 0),
        "FinishFace": ("f04412", .4, .11),
        "Sea": ("304d75", .28, .29),
        "Sky": ("fb9b6d", 1, 0),
        "Mist": ("e8deed", 1, 0),
        "Machined": ("515969", .42, .57),
        "Floor": ("272936", .49, .3),
        "Lacquer": ("31333f", .54, .33),
        "ToolRed": ("c12e1b", .37, .43),
        "Alloy": ("b3b9cc", .31, .77),
        "Tyre": ("1e2026", .99, 0),
        "ShopMark": ("f4f1de", .55, .06),
    }
    for name, args in finishes.items():
        finish(name, *args)
    finish("Hardware", "ffffff", .52, .31)
    finish("Ice", "90f6ff", .28, emission=(.44,.85,1))
    finish("Reflector", "ffad3e", .21, emission=(1,.31,.05))
    finish("SignalRed", "ff3b1e", .27, emission=(1,.086,.016))
    for name in ("Hardware", "TurnFace", "SponsorFace", "FinishFace", "SignalRed", "Ice"):
        tree = bpy.data.materials[name].node_tree
        tint = tree.nodes.new("ShaderNodeVertexColor")
        tint.layer_name = "Coating"
        tree.links.new(tint.outputs["Color"], tree.nodes["Principled BSDF"].inputs["Base Color"])
    export("road.glb", highway())
    export("horizon.glb", backdrop())
    export("garage.glb", workshop())


if __name__ == "__main__":
    if not bpy.app.background:
        raise RuntimeError("Use background Blender (-b); this exporter opens an empty scene.")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    export_stage()
