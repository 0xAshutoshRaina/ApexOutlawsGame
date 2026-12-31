"""Rebuild assets/structures.glb with the official bpy wheel or Blender 4.5 LTS.

    python tools/blender/export_structures.py
    blender -b --python-exit-code 1 --python tools/blender/export_structures.py
"""

import sys
from math import cos, sin, tau
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

import bpy

from export_player import export
from structure_bridges import crossings
from structure_harbor import crane, quay, wheel
from structure_mesh import GLASS, IRON, IVORY, OCHRE, RED, SIGNAL, TEAL, WARM, ZINC, Structure, finishes
from structure_towers import cable_lift, lookout, water_towers


def lighthouse():
    p = Structure("Lighthouse")
    rock = [("Masonry", color) for color in ("584c53", "7d6258", "a37e68", "76605c", "bd9474")]
    rows = []
    for j, (y, r) in enumerate([(-34, 12), (-6, 9.6), (-4.5, 9), (-2, 8), (-1.4, 8.4), (.18, 7.3)]):
        row = []
        for i in range(19):
            a = tau * i / 19
            radius = r + .85 * sin(5*a) + .49 * cos(3*i + j)
            row.append((radius*cos(a)-.9, y + (.03 if j == 5 else .62)*sin(i*3+j), -radius*sin(a)))
        rows.append(row)
    p.loft(rock[-1], rows, belts=rock)
    p.drum(IRON, 0, 0, [(.12, 4.52), (.55, 4.52), (.92, 3.96), (1, 3.96)], 24)
    # A continuous battered tower, with the white courses and red bands on the skin.
    courses = [[((3.45-.31*i)*cos(a*tau/24), .96+3.29*i, -(3.45-.31*i)*sin(a*tau/24))
                for a in range(24)] for i in range(6)]
    p.loft(IVORY, courses, belts=[IVORY, RED, IVORY, RED, IVORY], smooth=True)
    p.drum(IRON, 0, 0, [(17.27, 2.02), (17.45, 2.02), (17.98, 3.14), (18.24, 3.14)], 24)
    p.drum(RED, 0, 0, [(18.21, 1.94), (18.78, 1.94), (18.9, 1.75)])
    p.drum(GLASS, 0, 0, [(18.88, 1.51), (21.14, 1.51)])
    for i in range(16):
        a = tau*i/16
        u, v = cos(a), sin(a)
        p.bar(IRON, (2.94*u, 18.2, 2.94*v), (2.94*u, 19.43, 2.94*v), .075)
        if not i % 2:
            p.bar(IRON, (1.54*u, 18.8, 1.54*v), (1.54*u, 21.22, 1.54*v), .126)
            p.bar(IRON, (1.84*u, 16.85, 1.84*v), (2.97*u, 18, 2.97*v), .135)
    for y in (18.78, 19.42):
        p.hoop(IRON, (0, y, 0), 2.94, .079)
    p.drum(IRON, 0, 0, [(21.06, 2.07), (21.32, 2.07)])
    p.drum(RED, 0, 0, [(21.29, 2.16), (21.79, 1.91), (22.4, 1.16), (22.6, .51)])
    p.drum(IRON, 0, 0, [(22.52, .44), (22.93, .36), (23, .075), (24.5, .06)], 8)
    p.box(SIGNAL, (0, 24.51, 0), (.23, .29, .23), .055)
    for i in range(1, 5):
        y, r = 2.62 + 3.29*i, 3.31 - .31*i
        p.box(IRON, (0, y, r-.06), (.87, 1.49, .36), .19)
        p.box(GLASS if i % 2 else WARM, (0, y, r+.12), (.56, 1.19, .04), .125)
        p.box(IVORY, (0, y-.74, r+.1), (1, .16, .44))
    p.box(IRON, (0, 2.32, 3.29), (1.64, 2.77, .35), .27)
    p.box(TEAL, (0, 2.24, 3.48), (1.27, 2.52, .1), .18)
    p.box(WARM, (0, 3, 3.55), (.83, .5, .09))
    for i in range(3):
        p.box(ZINC, (0, .29+i*.25, 4.46-i*.35), (2.04, .36, .6))

    # Keeper's cottage with a projecting roof, lit panes and a salt-stained chimney.
    p.box(IVORY, (-5, 1.57, .58), (3.85, 2.89, 4.3))
    p.loft(IVORY, [[(-7, 2.95, z), (-3, 2.95, z), (-5, 4.44, z)] for z in (-1.57, 2.73)])
    for k in (-1, 1):
        p.bar(RED, (-5, 4.44, .58), (-5+k*2.39, 2.82, .58), 4.92, .22)
        p.box(TEAL, (-5+k, 1.57, 2.78), (1.08, 1.32, .1))
        p.box(WARM, (-5+k, 1.57, 2.84), (.72, .98, .06))
    p.box(IRON, (-6.2, 3.88, -.54), (.53, 2.16, .53))
    p.box(RED, (-6.2, 4.95, -.54), (.74, .19, .74))

    lens = Structure("Beacon")
    for k in (-1, 1):
        axis = (0, 0, k)
        lens.turn(OCHRE, (0, 0, 0), axis, [(1.28, .61), (1.68, .88), (1.83, .88)])
        lens.turn(WARM, (0, 0, 0), axis, [(1.8, .76), (1.97, .67), (2.07, .33)])
    return p, lens


def turbines():
    tower = Structure("WindTower")
    tower.drum(IRON, 0, 0, [(-34, 2.34), (.44, 2.34), (.88, 1.93), (1.32, 1.93)])
    tower.drum(OCHRE, 0, 0, [(.87, 2.09), (1.24, 2.09)])
    tower.drum(IVORY, 0, 0, [(1.28, 1.17), (3.7, .99), (20.86, .51)])
    tower.drum(TEAL, 0, 0, [(1.31, 1.2), (2.72, 1.11)])
    tower.box(IRON, (0, 2.71, 1.07), (.78, 2.44, .24), .14)
    tower.box(ZINC, (0, 2.74, 1.21), (.57, 2.24, .08), .09)
    tower.hull(IVORY, [(-2.97, .63, 20.89, 21.92), (-2.31, 1.06, 20.12, 22.14),
                       (1.1, 1.05, 20.1, 22.07), (1.92, .88, 20.16, 21.85)])
    tower.box(TEAL, (0, 21.22, -2.19), (2.07, .46, .84), .13)
    tower.box(SIGNAL, (0, 22.19, -1.85), (.29, .26, .29), .07)
    tower.turn(IRON, (0, 21, 0), (0, 0, 1), [(1.86, .76), (2.42, .76)])
    rotor = Structure("WindRotor")
    rotor.turn(IVORY, (0, 0, 0), (0, 0, 1), [(-.4, 1.08), (.32, 1.09), (.91, .79), (1.24, .25)])
    rotor.turn(RED, (0, 0, 0), (0, 0, 1), [(1.16, .4), (1.32, .16)])
    for j in range(3):
        a = tau*j/3
        rows = []
        for y, chord, sweep, twist in [(.65, .36, 0, .45), (3.6, .8, -.26, .27), (8.8, .44, .09, .03),
                                        (10.23, .36, .27, 0), (10.67, .32, .36, 0), (12, .15, .7, -.03)]:
            row = []
            for u, v in [(1, 0), (.53, -.31), (-.28, -.27), (-1, 0), (-.25, .13), (.71, .17)]:
                x = chord*u + sweep
                row.append((x*cos(a)-y*sin(a), x*sin(a)+y*cos(a), chord*(v+twist*u) + y*.03))
            rows.append(row)
        rotor.loft(RED, rows, belts=[IVORY, IVORY, RED, IVORY, RED], smooth=True)
    return tower, rotor


if __name__ == "__main__":
    if not bpy.app.background:
        raise RuntimeError("Run in background mode (-b); the exporter starts with an empty scene.")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    finishes()
    export("structures.glb", [
        *lighthouse(), *turbines(), *lookout(), *water_towers(), *cable_lift(),
        quay(), *wheel(), crane(), *crossings(),
    ])
