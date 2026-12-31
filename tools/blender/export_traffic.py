"""Export the original traffic fleet. Run with bpy 4.5 LTS or blender -b --python-exit-code 1 --python this_file."""

import sys
from pathlib import Path

import bpy

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from export_player import export, finish
from traffic_cars import cars
from traffic_freight import freight
from traffic_mesh import axle


if __name__ == "__main__":
    if not bpy.app.background:
        raise RuntimeError("Run in background mode (-b); the exporter starts with an empty scene.")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    finish("Paint", "246fb0", .225, .49)
    finish("Ivory", "fff3dc", .38, .1)
    finish("Cavity", "080912", .57)
    finish("Trim", "252937", .31, .43)
    finish("Glass", "142947", .115, .29)
    finish("Alloy", "ced5df", .27, .77)
    finish("Tyre", "24262a", .89)
    finish("Grille", "11131d", .46, .24)
    finish("Lens", "731322", .18, .41)
    finish("Plate", "fff8de", .32)
    finish("Livery", "1a5265", .38, .15)
    finish("Headlight", "c9e6ff", .19, emission=(.61, .86, 1))
    finish("TailLight", "ff1620", .16, emission=(1, .009, .007))
    finish("Marker", "ff820b", .22, emission=(1, .27, .006))
    export("traffic.glb", [*cars(), *freight(), axle(False), axle(True)])
