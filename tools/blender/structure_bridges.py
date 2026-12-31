"""Upright bents and 8 m longitudinal bays. The deck follows -Z between bents."""

from math import cos, sin, tau
from random import Random

from mathutils import Vector, noise

from export_scenery import Prop, outcrop, rock_point
from structure_mesh import COAT, IRON, IVORY, OCHRE, WARM, ZINC, Structure


def portal(name):
    p = Structure(name)
    timber = name == "TimberPortal"
    covered = timber or name == "GalleryPortal"
    with p.pair():
        p.box("988e85", (10, .05, 0), (1.25, 2.58, 1.46), .15)
        p.box(IRON, (10, 1.27, 0), (1.31, .21, 1.58))
        p.box(COAT, (10, 4.65, 0), (.68, 6.63, .89))
        if not timber:
            p.box(("SpanCoat", "a8a3a3"), (9.65, 4.73, 0), (.07, 6.65, .58))
            p.box(COAT, (9.6, 4.73, .34), (.16, 6.65, .14))
        for h in (1.58, 4.95, 7.6):
            p.box(IRON, (10, h, 0), (.89, .19, 1.06))
        p.bar(COAT, (9.92, 4.98, 0), (6.42, 7.92, 0), .53, .54)
        if covered:
            p.bar(COAT, (9.87, 4.99, 0), (7.94, 7.93, 0), .4, .36)
        else:
            p.bar(COAT, (9.92, 6.22, 0), (6.58, 7.97, 0), .34, .28)
        p.box(IRON, (9.62, 2.3, .43), (.52, 1.21, .24))
        p.box(WARM, (9.56, 2.3, .58), (.24, .86, .093))
        p.box(OCHRE, (10, 1.015, .75), (1.1, .31, .045))
        for x in (9.71, 10.18):
            p.bar(IRON, (x-.089, .875, .79), (x+.089, 1.15, .79), .061, .19)
        if not timber:
            p.box(IRON, (9.88, 7.8, 0), (1.22, .8, 1.22), .17)
            p.box(IVORY, (9.88, 7.8, .623), (.81, .105, .047))

    p.box(COAT, (0, 7.99, 0), (20.95, .39, .94))
    p.box(("SpanCoat", "a6a1a1"), (0, 7.76, 0), (20.68, .12, 1.09))
    if name == "TrussPortal":
        p.box(COAT, (0, 9.37, 0), (20.82, .28, .67))
        for j in range(12):
            x = -10 + j*20/12
            h = 8.15 + (j % 2)*1.18
            p.bar(COAT, (x, h, 0), (x+20/12, 17.48-h, 0), .23, .21)
        for x in (-10, 10):
            p.box(COAT, (x, 8.69, 0), (.69, 1.74, .78))
            p.box(IRON, (x, 9.6, 0), (.85, .19, .97))
        for x in (-6.66, 0, 6.66):
            p.box(COAT, (x, 8.15, .21), (.68, .56, .36), .12)
    elif name == "BowPortal":
        p.box(COAT, (0, 8.33, 0), (20.47, .4, .47))
        with p.pair():
            p.bar(COAT, (10, 8.47, 0), (4.4, 7.94, 0), .66, .37)
            p.box(WARM, (5.28, 7.66, 0), (1.63, .1, .19))
    else:
        if timber:
            with p.pair():
                p.bar(COAT, (10.6, 8.1, 0), (0, 10.52, 0), .48, .45)
                p.bar(COAT, (0, 8.06, 0), (5.19, 9.29, 0), .25, .32)
            p.box(IRON, (0, 9.22, 0), (.31, 2.6, .32))
        for x in (-4.35, 4.35):
            p.box(IRON, (x, 7.62, 0), (6.46, .19, .4))
            p.box(WARM, (x, 7.5, 0), (6.14, .079, .29))
        with p.pair():
            p.bar(WARM, (9.49, 4.93, .29), (6.45, 7.49, .29), .092, .13)
    return p


def girder(p, y, w, h):
    # Rolled I-section with the recessed web darker than its flanges.
    a, b = w/2, h/2
    web = [(-a, -b), (a, -b), (a, -.64*b), (.24*a, -.64*b), (.24*a, .64*b), (a, .64*b),
           (a, b), (-a, b), (-a, .64*b), (-.24*a, .64*b), (-.24*a, -.64*b), (-a, -.64*b)]
    colors = [COAT] * len(web)
    colors[3] = colors[9] = ("SpanCoat", "c6c4c2")
    p.loft(COAT, [[(u, y+v, z) for u, v in web] for z in (-8, 0)], bands=colors)


def bays():
    truss, side = Structure("TrussBay"), Structure("SideBay")
    for p in (side, truss):
        girder(p, 8, .6, .69)
        p.box(IRON, (0, 1.16, -4), (.47, .43, 8))
        p.box(ZINC, (0, 1.41, -4), (.56, .1, 8))
    for i in (-1, 1):
        truss.bar(COAT, (.14*i, 1.37, -4+4*i), (.14*i, 8, -4-4*i), .22, .28)
    truss.box(IRON, (0, 4.68, -4), (.58, .77, .83), .14)
    arch = Structure("ArchGirder")
    girder(arch, 0, .82, .96)
    # A splice plate covers the outside flange where consecutive arch chords turn.
    arch.box(("SpanCoat", "d2cdca"), (0, 0, -8), (.95, 1.08, .32), .09)
    hanger = Structure("Hanger")
    for x in (-.14, .14):
        hanger.bar(IRON, (x, 0, 0), (x, 1, 0), .12)
    return truss, side, arch, hanger


def roofs():
    gallery = Structure("GalleryRoof")
    gallery.box("90959a", (0, 8.59, -4), (21.6, .65, 8))
    gallery.box(IRON, (0, 8.22, -4), (2.7, .18, 8))
    timber = Structure("TimberRoof")
    for k in (-1, 1):
        for x in (.85, 7.9, 10.54):
            gallery.box("5f6975", (k*x, 8.19, -4), (.29, .22, 8))
        gallery.box(IVORY, (k*10.8, 8.67, -4), (.28, .91, 8))
        timber.bar("a05d38", (0, 10.8, -4), (k*10.97, 8.28, -4), 8, .43)
        timber.bar("39524a", (0, 11.08, -4), (k*11.12, 8.52, -4), 8, .21)
        for x in (2.6, 5.2, 7.8, 10.74):
            timber.box("573128", (k*x, 10.47-.23*x, -4), (.26, .36, 8))
    timber.box(IRON, (0, 11.09, -4), (.54, .35, 8), .082)
    return gallery, timber


def canyon():
    p = Prop("CanyonArch", "Strata")
    rng = Random(1367)
    noise.seed_set(311)
    # Trace the exposed rim and the water-cut opening independently, in metres.
    # Each station joins the two contours with a weathered ring of varying depth.
    profile = [
        (-23, -6, -11.8, -6, 5.9), (-22.2, -1, -12.1, -.8, 5.3),
        (-21.4, 2.3, -12.6, 1.4, 4.8), (-22, 4.3, -12.4, 3.5, 5.2),
        (-21.1, 7, -11.9, 5, 4.8), (-20.7, 9.8, -11.35, 6.2, 4.55),
        (-21, 11.7, -10.7, 6.84, 4.9), (-20.3, 13.3, -9.9, 7.45, 4.78),
        (-18.8, 15.9, -9.18, 7.97, 4.62), (-17.9, 17, -8.5, 8.53, 4.31),
        (-16.4, 17.36, -7.93, 8.85, 4.03), (-14, 17.21, -7.15, 9.59, 4.22),
        (-12.21, 16.92, -6.23, 9.97, 3.96), (-11.1, 16.37, -5.54, 10.19, 3.69),
        (-9.26, 16.19, -4.7, 10.24, 3.39), (-8.23, 16.25, -3.95, 10.4, 3.41),
        (-6.55, 15.58, -3.14, 10.74, 3.2), (-5, 15.03, -2.47, 10.95, 2.98),
        (-2.4, 14.83, -1.63, 11.09, 2.7), (-.86, 14.2, -.72, 10.94, 2.52),
        (.67, 14.27, .3, 10.65, 2.71), (2.3, 14.74, 1.52, 10.42, 2.88),
        (3.76, 14.69, 2.48, 10.31, 2.63), (5.45, 15.05, 3.73, 10.27, 3.09),
        (7.31, 15.17, 4.57, 10.13, 3.56), (9.25, 15.98, 5.61, 9.56, 3.87),
        (10.76, 16.24, 6.38, 9.34, 3.95), (12.64, 16.09, 7.44, 8.86, 4.17),
        (14.05, 15.86, 8.55, 8.31, 4.31), (15.6, 15.82, 9.64, 7.63, 4.26),
        (17.31, 14.77, 10.59, 6.97, 4.7), (19.52, 12.41, 11.4, 6.2, 4.92),
        (19.31, 11.05, 11.98, 5.24, 4.53), (20.54, 9.96, 12.46, 4.11, 4.84),
        (21.52, 7.72, 12.84, 2.56, 4.5), (21.35, 5, 12.72, 1.35, 4.89),
        (22.08, 2.1, 12.53, .22, 5.23), (22.35, -.8, 12.18, -1, 5.07),
        (23.2, -6, 11.8, -6, 5.9)
    ]
    beds = [(-.55, 1, 0, "81412e"), (-.26, .89, .01, "ac4c31"), (-.2, .96, .01, "c87648"),
            (-.13, .84, .04, "c8613b"), (-.054, .78, .04, "994931"), (.004, .86, .04, "cc7349"),
            (.067, .83, .05, "e59d6b"), (.14, .74, .06, "be623d"), (.23, .71, .02, "af5439"),
            (.31, .64, .02, "8c462f"), (.36, .72, .05, "bd5935"), (.43, .69, .06, "e98950"),
            (.47, .61, .04, "d58354"), (.5, .42, .05, "df9a61")]
    # Use the cliff sculpting scale, one noise unit per ten metres.
    sides = 20
    for i, (ox, oy, ix, iy, depth) in enumerate(profile):
        ring = []
        for j in range(sides):
            a = tau*j/sides
            t = .5 + .5*cos(a)
            x, y = ix+(ox-ix)*t, iy+(oy-iy)*t
            h = y+.65*sin(.37*x)+.26*sin(x*.82-.5*y)
            z = depth*sin(a)*(rng.uniform(.94, 1.06)+.09*sin(1.68*h))+.44*sin(.34*x+.2*y)
            bed = (h+.17*z-6.7)/20
            paint = min(beds, key=lambda layer: abs(layer[0]-bed))[3]
            shade = rng.uniform(.81, 1.11)*min(1, .64+t*1.37)
            ring.append(rock_point(p, (x/10, y/10, z/10), paint, shade))
        if not i:
            p.cap(ring[::-1])
        else:
            for j in range(sides):
                quad = [prev[j-1], prev[j], ring[j], ring[j-1]]
                # Box-project the aggregate. Keep seams horizontal on both faces
                # and turn the UVs underneath the arch instead of stretching them.
                v = [Vector(p.points[k])/1000 for k in quad]
                n = (v[2]-v[0]).cross(v[3]-v[1])
                axis = max(range(3), key=lambda k: abs(n[k]))
                u, w = [(2, 1), (0, 2), (0, 1)][axis]
                p.face(quad, [(.8*point[u], point[w]) for point in v], smooth=True)
        prev = ring
    p.cap(prev)
    for center, scale in [((-1.68, .74, .34), (.47, 2.18, .43)), ((1.59, .25, .4), (.37, 1.29, .37)),
                          ((1.81, .7, -.29), (.54, 2.31, .46)), ((-1.55, .28, -.4), (.36, 1.28, .38))]:
        outcrop(p, rng, beds, center, scale, sides=13, warp=.077, tiles=2)
    p.points = [Vector(point)*10 for point in p.points]
    return p


def crossings():
    gates = [portal(name) for name in ("TrussPortal", "BowPortal", "GalleryPortal", "TimberPortal")]
    return [*gates, *bays(), *roofs(), canyon()]
