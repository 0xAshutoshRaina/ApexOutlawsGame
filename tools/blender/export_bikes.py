"""Rebuild the motorcycle library with Blender 4.5: python tools/blender/export_bikes.py"""

import sys
from pathlib import Path

import bpy

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from bike_crew import crew
from bike_fleet import fleet
from bike_gear import gear
from export_player import export, finish


if __name__ == "__main__":
    if not bpy.app.background:
        raise RuntimeError("Run in background mode (-b); the exporter starts with an empty scene.")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for name, rgb, rough, metal in [
        ("Paint", "39ddea", .22, .39), ("Accent", "f6efde", .34, .1),
        ("Suit", "39ddea", .52, 0), ("Ivory", "fff3dc", .4, .05),
        ("Leather", "242632", .64, 0), ("Carbon", "292e3a", .34, .31),
        ("Glass", "172130", .13, .32), ("Visor", "30506b", .12, .61),
        ("Cavity", "0b0e14", .68, 0), ("Dark", "181921", .57, .1),
        ("Grille", "141821", .55, .13), ("Gunmetal", "363e4a", .31, .61),
        ("Tyre", "242329", .88, 0), ("Rim", "af835a", .3, .69),
        ("Rotor", "b2afa9", .3, .74), ("ForkMetal", "edb34f", .33, .73),
        ("SpringMetal", "ffbd4c", .27, .45), ("Caliper", "d32216", .25, .41),
        ("Bronze", "b78957", .27, .76), ("Gold", "fac659", .25, .61),
        ("Alloy", "aaafbc", .38, .76), ("Steel", "d5d7dd", .3, .85),
        ("Titanium", "a89a8e", .3, .69), ("Lens", "681129", .16, .4),
        ("PatrolBlue", "102445", .25, .39), ("Mirror", "294365", .12, .5),
        ("Display", "11202c", .39, .13), ("RearView", "a3bace", .14, .68),
        ("Badge", "193153", .36, .1), ("Registration", "e3dcc9", .46, .05),
        ("RaceNumber", "fff3db", .5, 0),
    ]:
        finish(name, rgb, rough, metal)
    finish("CockpitGlass", "43647b", .19, alpha=.24)
    finish("Windscreen", "18263f", .135, .19, alpha=.66)
    finish("Headlight", "c1ebff", .19, emission=(.61, .86, 1))
    finish("BrakeLight", "ff1620", .16, emission=(1, .009, .007))
    finish("Strobe", "337aff", .18, emission=(.1, .4, 1))
    finish("Indicator", "ff9003", .24, emission=(1, .24, .003))
    finish("Hardware", "ffffff", .34, .61)
    finish("Trim", "ffffff", .31, .29)
    finish("Padding", "ffffff", .63, .04)
    finish("DistancePaint", "ffffff", .45, .16)
    finish("DistanceLamp", "ffffff", .25, .05)
    # Multi-material primitives must all agree on the source of their vertex colours.
    for material in bpy.data.materials:
        tree = material.node_tree
        color = tree.nodes.new("ShaderNodeVertexColor")
        color.layer_name = "Tint"
        tree.links.new(color.outputs["Color"], tree.nodes["Principled BSDF"].inputs["Base Color"])
    export("bikes.glb", (*gear(), *fleet(), *crew()))
