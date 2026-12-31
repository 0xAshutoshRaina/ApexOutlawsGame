"""Rebuild assets/scenery.glb: python tools/blender/export_scenery.py (Blender 4.5 LTS).

Trees and inland cliffs are centred on a unit height. Offshore rocks, plants and
street lights stand on Y = 0. The game supplies the foliage, stone and glass maps.
"""

import sys
from math import cos, pi, sin, tau
from pathlib import Path
from random import Random

import bpy
from mathutils import Vector, noise

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from export_player import export, finish
from surface import Part


def tint(hex_color, light=1):
    return tuple(min(1, c * light / 255) for c in bytes.fromhex(hex_color))


class Prop(Part):
    """One instancing batch: a single finish, with local colour and occlusion baked in."""

    def __init__(self, name, material):
        super().__init__(name)
        self.material = material
        self.colors = []

    def point(self, xyz, color=(1, 1, 1)):
        self.points.append(tuple(v * 1000 for v in xyz))
        self.colors.append(color)
        return len(self.points) - 1

    def face(self, indices, uv, smooth=False):
        # Author UVs in the CanvasTexture convention; glTF flips Blender's V.
        self.faces.append((indices, self.material, [(u, 1-v) for u, v in uv], smooth))

    def band(self, lower, upper, v0, v1, u0=0, u1=1, smooth=False):
        n = len(lower)
        for i in range(n):
            a, b = u0 + (u1-u0)*i/n, u0 + (u1-u0)*(i+1)/n
            j = (i+1) % n
            self.face([lower[i], lower[j], upper[j], upper[i]],
                      [(a, v0), (b, v0), (b, v1), (a, v1)], smooth)

    def cap(self, ring, u0=0, u1=1):
        angles = [tau*i/len(ring) for i in range(len(ring))]
        self.face(ring, [(u0 + (u1-u0)*(.5+.48*cos(a)), .5+.48*sin(a)) for a in angles])

    def object(self):
        obj = super().object()
        colors = obj.data.color_attributes.new(name="Tint", type="BYTE_COLOR", domain="POINT")
        for entry, rgb in zip(colors.data, self.colors, strict=True):
            entry.color_srgb = (*rgb, 1)
        return obj


def sweep(prop, path, sides, paint, *, groove=0, u0=0, u1=1):
    """A tapered, optionally fluted shaft with a transported cross-section."""
    points = [Vector(row[:3]) for row in path]
    side = (points[1] - points[0]).orthogonal()
    for i, p in enumerate(points):
        axis = (points[min(i+1, len(points)-1)] - points[max(i-1, 0)]).normalized()
        side = (side - axis.dot(side)*axis).normalized()
        across = axis.cross(side)
        ring = []
        for j in range(sides):
            a = tau*j/sides
            ridge = 1 - (j % 2)*groove
            pos = p + path[i][3]*ridge*(cos(a)*side + sin(a)*across)
            shade = ridge**1.7 * (.88 + .12*sin(5*a+i*.36))
            ring.append(prop.point(pos, tint(paint, shade)))
        if i:
            prop.band(prev, ring, (i-1)/(len(path)-1), i/(len(path)-1), u0, u1, True)
        else:
            prop.cap(ring[::-1], u0, u1)
        prev = ring
    prop.cap(prev, u0, u1)


def bough(tree, center, angle, radius, drop, shade, *, distant=False):
    x, y, z = center
    c, s = cos(angle), sin(angle)
    steps = 1 if distant else 2
    rows = []
    for i in range(steps+1):
        v = i/steps
        row = []
        for j in range(steps+1):
            w = (j*2/steps-1) * radius * (.34+.35*v)
            h = y - v*drop - abs(w)*.13 - radius*.11*sin(pi*v)
            pos = (x + c*radius*v - s*w, h, z + s*radius*v + c*w)
            row.append(tree.point(pos, tint("f5ffed", shade*(.65+.48*v))))
        rows.append(row)
        if not i:
            continue
        for j in range(steps):
            # The needle fan occupies the left 7/8 of the atlas, bark the right strip.
            u, t, v0 = .01+.85*j/steps, .01+.85*(j+1)/steps, (i-1)/steps
            tree.face([rows[i-1][j], rows[i-1][j+1], row[j+1], row[j]],
                      [(u, v0), (t, v0), (t, v), (u, v)], True)


def trunk(tree, path, sides=6):
    paint = {"ShorePine": "907156", "SnowFir": "695149"}.get(tree.name, "a65332")
    sweep(tree, path, sides, paint, groove=.13, u0=.89, u1=.994)


def shore_pine():
    # A crooked bole divides below the crown into wind-pruned, flattened fans.
    tree = Prop("ShorePine", "Foliage")
    rng = Random(194)
    trunk(tree, [(0, -.56, 0, .094), (0, -.45, 0, .064), (-.045, -.17, .03, .057),
                 (.055, .025, .01, .046), (.04, .25, -.01, .034), (.25, .42, 0, .014)], 8)
    for elbow, end in [((-.13, .12, .08), (-.19, .32, .06)),
                       ((.22, .12, .04), (.42, .24, .05)),
                       ((.11, .15, -.2), (.19, .32, -.27)),
                       ((.02, .09, .19), (.12, .2, .28))]:
        trunk(tree, [(.045, .015, .01, .035), (*elbow, .024), (*end, .009)])
    fans = [(.25, .42, 0, .36), (-.19, .32, .06, .28), (.42, .24, .05, .29),
            (.19, .32, -.27, .26), (.12, .2, .28, .26)]
    for x, y, z, radius in fans:
        for j in range(11):
            angle = j*2.4 + rng.uniform(-.22, .22)
            upper = j > 6
            length = radius * rng.uniform(.76, 1.1) * (.65 if upper else 1)
            bough(tree, (x, y, z), angle, length, -.075 if upper else rng.uniform(.013, .083),
                  rng.uniform(.83, 1.08) if upper else rng.uniform(.66, .95))
    return tree


def conifer(name):
    fir, distant = name == "SnowFir", name == "RedwoodFar"
    tree = Prop(name, "Foliage")
    rng = Random(135 if fir else 278)
    if distant:
        trunk(tree, [(0, -.55, 0, .091), (0, .49, 0, .019)], 6)
    else:
        r = .052 if fir else .092
        trunk(tree, [(0, -.55, 0, 1.7*r), (0, -.41, 0, r), (.016, -.23, .008, .78*r),
                     (0, .18, 0, .51*r), (0, .51, 0, .008)], 8 if fir else 10)
        if not fir:
            for j in range(4):
                a, y = j*2.4, -.29+j*.053
                trunk(tree, [(0, y, 0, .021), (.1*cos(a), y+.01, .1*sin(a), .017),
                             (.17*cos(a), y+.045, .17*sin(a), .007)], 4)
    tiers = 9 if distant else 10
    for i in range(tiers):
        t = i/(tiers-1)
        # Snow weighs down the longer fir skirts. Redwoods keep a high, narrow crown.
        h = .502 - t*(.65 if fir else .53)
        spread = .104 + (.41*t**.66 if fir else .33*sin(2.4*t)**.65)
        for j in range(5):
            a = j*tau/5 + i*2.4 + rng.uniform(-.22, .22)
            length = spread * rng.uniform(.77, 1.14)
            drop = .056 + t*(.11 if fir else .058) + rng.uniform(-.026, .029)
            bough(tree, (0, h+rng.uniform(-.015, .021), 0), a, length, drop,
                  (1.09-.31*t)*rng.uniform(.85, 1.14), distant=distant)
    return tree


def grass():
    tuft = Prop("MeadowGrass", "Grass")
    rng = Random(439)
    for i in range(15):
        a = rng.random()*tau
        c, s = cos(a), sin(a)
        x, z = rng.uniform(-.2, .2), rng.uniform(-.2, .2)
        h = rng.uniform(.35, 1)
        lean = .62-.38*h
        blade = []
        for v, w, paint in [(0, .034, "584e30"), (.65, .026, "cfd48a"), (1, 0, "fff2af")]:
            reach = lean*v*v
            for k in (-1, 1) if w else (0,):
                blade.append(tuft.point((x+c*reach-s*w*k, h*v-.04, z+s*reach+c*w*k), tint(paint)))
        tuft.face(blade[:2]+[blade[3], blade[2]], [(0, 0), (1, 0), (1, .65), (0, .65)])
        tuft.face(blade[2:], [(0, .65), (1, .65), (.5, 1)])
    return tuft


def saguaro():
    plant = Prop("Saguaro", "Wax")
    sweep(plant, [(0, -.08, 0, .085), (0, .28, 0, .079), (.014, .78, 0, .074),
                  (.01, .942, 0, .063), (.01, .985, 0, .042), (.01, 1, 0, .012)],
          16, "91a657", groove=.17)
    for x, z, y, tip in [(-.218, .034, .39, .864), (.205, .022, .26, .61), (.038, -.17, .55, .77)]:
        sweep(plant, [(0, y, 0, .044), (.66*x, y+.022, .66*z, .054),
                      (.93*x, y+.061, .93*z, .056), (x, y+.125, z, .054),
                      (x, tip-.047, z, .048), (x, tip-.009, z, .032), (x, tip, z, .011)],
              12, "9fb864", groove=.14)
        for j in range(3):
            a = j*tau/3
            sweep(plant, [(x+.018*cos(a), tip-.012, z+.018*sin(a), .012),
                          (x+.028*cos(a), tip+.021, z+.028*sin(a), .009)], 3, "ff6b39")
    return plant


def rock_point(prop, pos, paint, shade):
    # Carve across the loft's rings, so shallow channels and lichen cross the bedding.
    p = Vector(pos)
    channel = noise.fractal(p*4.7, .82, 2.1, 3)
    if p.y > .38 and prop.name == "CoastBluff" and channel > .07:
        paint = "838054"
    p += noise.noise_vector(p*4)*.061
    return prop.point(p, tint(paint, shade*max(.55, 1+.48*channel)))


def outcrop(prop, rng, layers, center=(0, 0, 0), scale=(1, 1, 1), sides=15, warp=.08, tiles=4,
            weathered=True):
    """Shared fracture lines cut through the strata, even at an undercut lip."""
    cx, cy, cz = center
    sx, sy, sz = scale
    cuts = []
    for j in range(sides):
        a = (j+rng.uniform(-.21, .21))*tau/sides
        if weathered:
            r = .94 + .068*cos(3*a) + .055*sin(7*a+.6) + rng.uniform(-.04, .04)
            tilt = warp*(.59*sin(2*a+.3) + .32*sin(5*a-.7) + rng.uniform(-.22, .22))
        else:
            r = rng.uniform(.79, 1.07)
            tilt = rng.uniform(-warp, warp)
        cuts.append((cos(a)*r, -sin(a)*r, tilt, rng.uniform(.78, 1.1)))
    for i, (y, radius, drift, paint) in enumerate(layers):
        ring = []
        for x, z, tilt, shade in cuts:
            r = radius*rng.uniform(.964, 1.036)
            pos = (cx+sx*(drift+x*r), cy+sy*(y+tilt*(.75+y*.4)+warp*.6*x), cz+sz*z*r)
            ring.append(rock_point(prop, pos, paint, shade) if weathered else prop.point(pos, tint(paint, shade)))
        if i:
            prop.band(prev, ring, layers[i-1][0]*tiles*.55, y*tiles*.55, 0, tiles, weathered)
        else:
            prop.cap(ring[::-1])
        prev = ring
    prop.cap(prev)


def crags():
    rng = Random(83149)
    bluff = Prop("CoastBluff", "Strata")
    basalt = [(-.58, 1, 0, "524d51"), (-.22, .91, .04, "8e7769"), (-.08, .84, .09, "776965"),
              (-.03, .85, .09, "9b8372"), (.055, .79, .11, "886f61"), (.14, .71, .15, "76655e"),
              (.21, .72, .16, "937c6c"), (.29, .63, .19, "8a7668"), (.34, .59, .21, "9c8773"),
              (.405, .54, .24, "a6957b"), (.46, .37, .26, "8b886a"), (.485, .19, .27, "a79b7a")]
    outcrop(bluff, rng, basalt, sides=25, warp=.12, tiles=5)
    outcrop(bluff, rng, basalt, (-.51, -.16, .26), (.49, .7, .53), 12, .14, 2)

    rng = Random(6293)
    mesa = Prop("CanyonMesa", "Strata")
    outcrop(mesa, rng, [(-.53, 1, 0, "81412e"), (-.25, .9, .03, "ac4c31"), (-.21, .93, .04, "c87648"),
                        (-.14, .84, .04, "c8613b"), (-.035, .72, .08, "994931"), (.005, .79, .085, "cc7349"),
                        (.07, .755, .09, "e59d6b"), (.12, .71, .09, "be623d"), (.25, .65, .07, "af5439"),
                        (.32, .62, .04, "8c462f"), (.36, .7, .04, "bd5935"), (.43, .68, .035, "e98950"),
                        (.47, .61, .04, "d58354"), (.5, .46, .03, "df9a61")], sides=22, warp=.063)

    peak = Prop("GlacierCrag", "Strata")
    granite = [(-.58, 1, 0, "647080"), (-.16, .88, .05, "495266"), (-.11, .86, .08, "8d91a0"),
               (-.04, .73, .09, "67748c"), (.14, .56, .12, "525c6b"), (.19, .51, .15, "a6bfd6"),
               (.225, .54, .16, "e5f6ff"), (.26, .5, .17, "a6c2e0"), (.405, .26, .25, "effaff"),
               (.5, .14, .26, "ffffff")]
    outcrop(peak, rng, granite, sides=20, warp=.142)
    outcrop(peak, rng, granite, (-.56, -.095, .14), (.48, .84, .66), 12, .154, 2)
    talus = Prop("Talus", "Strata")
    outcrop(talus, rng, [(-.7, .84, 0, "908b7e"), (.03, 1, .01, "d3c9bc"), (.67, .53, .18, "fff9ee")],
            sides=7, warp=.22, tiles=1, weathered=False)
    outcrop(talus, rng, [(-.6, 1, 0, "716f74"), (.46, .62, -.2, "f9ebd9")],
            (-.67, -.064, .48), (.39, .78, .47), 5, .14, 1, weathered=False)
    return [bluff, mesa, peak, talus]


def offshore():
    rng = Random(917)
    stack = Prop("SeaStack", "Strata")
    reef = [(-.28, 1, 0, "423c48"), (.01, .88, 0, "464050"), (.09, .71, .03, "58515a"),
            (.14, .8, .07, "988271"), (.34, .64, .16, "68606b"), (.38, .69, .18, "9f8a78"),
            (.63, .51, .24, "847570"), (.74, .48, .3, "706563"), (.81, .46, .32, "ad9883"),
            (.91, .35, .34, "958567"), (.945, .19, .35, "ad9b7b")]
    outcrop(stack, rng, reef, sides=20, warp=.072)
    outcrop(stack, rng, reef, (-.54, 0, -.21), (.49, .64, .64), 10, .095, 2)

    arch = Prop("SeaArch", "Strata")
    # A single continuous rock skin sweeps through the soffit and over the crown.
    # The exposed rim and the edge of the opening follow independent fault lines.
    spine = [(-1.43, -.26, -.39, -.26, .57), (-1.37, .04, -.51, .04, .49),
             (-1.26, .15, -.55, .13, .37), (-1.31, .29, -.49, .25, .46),
             (-1.19, .45, -.43, .33, .39), (-1.04, .57, -.42, .38, .4),
             (-1.02, .69, -.35, .42, .38), (-.87, .76, -.28, .47, .39),
             (-.8, .89, -.23, .49, .48), (-.71, .94, -.19, .514, .48),
             (-.56, .93, -.15, .528, .42), (-.43, .97, -.11, .53, .38),
             (-.34, .95, -.06, .55, .34), (-.21, .88, -.02, .54, .32),
             (-.12, .895, .02, .56, .35), (.038, .827, .095, .547, .28),
             (.19, .806, .16, .53, .31), (.31, .83, .2, .51, .35),
             (.42, .78, .24, .48, .37), (.54, .69, .28, .45, .31),
             (.67, .644, .36, .434, .3), (.79, .66, .4, .39, .36),
             (.97, .57, .47, .325, .39), (1.025, .48, .45, .265, .43),
             (1.17, .39, .5, .18, .43), (1.27, .23, .53, .113, .39),
             (1.23, .09, .47, .043, .43), (1.42, -.23, .37, -.23, .57)]
    for i, (ox, oy, ix, iy, depth) in enumerate(spine):
        ring = []
        for j in range(16):
            angle = j*tau/16
            t = .5+.5*cos(angle)
            x, y = ix+(ox-ix)*t, iy+(oy-iy)*t
            z = sin(angle)*depth*(rng.uniform(.86, 1.1)+.09*sin(y*36+4*x))
            paint = "948769" if y > .81 else "443d47" if y < .12 or t < .26 else "827063"
            ring.append(rock_point(arch, (x, y, z), paint, rng.uniform(.73, 1.17)))
        if i:
            arch.band(prev, ring, (i-1)*.22, i*.22, 0, 4, True)
        else:
            arch.cap(ring[::-1])
        prev = ring
    arch.cap(prev)
    outcrop(arch, rng, reef, (-1.16, 0, .19), (.39, .65, .39), 10, .08, 2)
    return [stack, arch]


# Facade paint swatches in the lower eighth of glassTower's map.
STEEL, NEON, LOUVRE, BEACON = .125, .375, .625, .875


def chamfer(a):
    return [(.5, a), (.5, -a), (a, -.5), (-a, -.5), (-.5, -a), (-.5, a), (-a, .5), (a, .5)]


OCTAGON = chamfer(.36)


def tower(prop, profile, levels, *, ribs=(), slope=0):
    """Each level sets height, width, depth, lateral shift and the band below it."""
    n = len(profile)
    for i, (height, width, depth, offset, finish) in enumerate(levels):
        ring = []
        for x, z in profile:
            y = height + slope*(x+.48*z)*max(0, height+.05)
            ring.append(prop.point((x*width+offset, y, z*depth)))
        if i:
            for j in range(n):
                k = (j+1) % n
                face = [prev[j], prev[k], ring[k], ring[j]]
                paint = NEON if finish is None and j in ribs else finish
                if paint is None:
                    u = j*4/n
                    du = 4/n if n > 8 else 1
                    uv = [(a, .56+prop.points[b][1]*.00078)
                          for a, b in zip([u, u+du, u+du, u], face)]
                else:
                    uv = [(paint, .06)]*4
                prop.face(face, uv)
        else:
            prop.face(ring[::-1], [(STEEL, .06)]*n)
        prev = ring
    prop.face(prev, [(LOUVRE, .06)]*n)


def skyline():
    spire = Prop("BeaconTower", "CurtainWall")
    tower(spire, chamfer(.456), [(-.5, 1, 1, 0, STEEL), (-.35, 1, 1, 0, None),
                                 (-.33, 1, 1, 0, LOUVRE), (-.32, .94, .94, 0, NEON),
                                 (.19, .94, .94, 0, None), (.213, .79, .79, 0, STEEL),
                                 (.337, .79, .79, 0, None), (.35, .68, .68, 0, NEON),
                                 (.422, .68, .68, 0, None), (.482, .32, .32, 0, LOUVRE),
                                 (.49, .31, .31, 0, NEON), (.503, .075, .075, 0, STEEL),
                                 (.598, .026, .026, 0, LOUVRE), (.612, .032, .032, 0, BEACON)], ribs=(1, 5))

    sail = Prop("SailTower", "CurtainWall")
    wing = [(.5, .38), (.5, -.32), (.39, -.5), (0, -.46), (-.36, -.31), (-.5, -.05),
            (-.46, .24), (-.21, .42), (.12, .5), (.42, .49)]
    tower(sail, OCTAGON, [(-.5, 1, 1, 0, STEEL), (-.19, 1, 1, 0, None), (-.176, 1, 1, 0, NEON)])
    for side, h in [(-1, .445), (1, .29)]:
        tower(sail, [(x*side, z*side) for x, z in wing],
              [(-.19, .47, .92, side*.25, STEEL), (.02, .47, .9, side*.26, None),
               (.16, .4, .83, side*.305, None), (h, .34, .67, side*.26, None),
               (h+.012, .345, .68, side*.26, NEON), (h+.035, .25, .58, side*.26, STEEL)],
              ribs=(9,), slope=.42)
    tower(sail, OCTAGON, [(.052, .61, .4, 0, STEEL), (.06, .61, .4, 0, NEON),
                          (.108, .61, .4, 0, None), (.117, .61, .4, 0, NEON)])

    terraces = Prop("TerraceTower", "CurtainWall")
    oval = [(.5*cos(j*tau/16), -.5*sin(j*tau/16)) for j in range(16)]
    levels = [(-.5, 1, 1, 0, STEEL)]
    for j in range(6):
        h, w, x = -.3+j*.145, 1-j*.08, .024*sin(j*1.43)
        levels.extend([(h, w, w, x, None), (h+.008, w+.04, w+.04, x, NEON),
                       (h+.024, w-.085, w-.085, x, STEEL)])
    levels.extend([(.49, .36, .36, -.04, LOUVRE), (.5, .36, .36, -.04, NEON)])
    tower(terraces, oval, levels)
    return [spire, sail, terraces]


def street_light():
    post, lens = Prop("LampPost", "Alloy"), Prop("LampGlow", "Light")
    sweep(post, [(0, -.16, 0, .175), (0, .19, 0, .175), (0, .32, 0, .119),
                 (0, .94, 0, .111), (0, 1.04, 0, .081), (0, 6.09, 0, .055),
                 (-.066, 6.47, 0, .058), (-.3, 6.78, 0, .061), (-.67, 6.96, 0, .062),
                 (-1.29, 7.015, 0, .058)], 8, "acb4c6")
    sweep(post, [(0, 5.89, 0, .039), (-.28, 6.46, 0, .034), (-1.08, 7, 0, .031)], 6, "74798f")
    sweep(lens, [(0, .804, 0, .118), (0, .885, 0, .118)], 8, "fff0bb")
    for prop, profile in [(post, [(6.982, 1.12, .36), (7.071, 1.17, .38), (7.156, .76, .21)]),
                          (lens, [(6.885, .71, .18), (6.94, .94, .28), (6.998, .96, .29)])]:
        for i, (y, w, d) in enumerate(profile):
            ring = [prop.point((-1.54+x*w, y, z*d)) for x, z in OCTAGON]
            if i:
                prop.band(prev, ring, 0, 1)
            else:
                prop.cap(ring[::-1])
            prev = ring
        prop.cap(prev)
    return [post, lens]


if __name__ == "__main__":
    if not bpy.app.background:
        raise RuntimeError("Run in background mode (-b); the exporter starts with an empty scene.")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    noise.seed_set(311)
    for name in ("Foliage", "Grass", "Wax", "Strata", "CurtainWall", "Alloy", "Light"):
        finish(name, "ffffff", .38 if name == "Alloy" else .83, .54 if name == "Alloy" else 0)
        material = bpy.data.materials[name]
        material.use_backface_culling = name not in ("Foliage", "Grass")
        graph = material.node_tree
        color = graph.nodes.new("ShaderNodeVertexColor")
        color.layer_name = "Tint"
        graph.links.new(color.outputs["Color"], graph.nodes["Principled BSDF"].inputs["Base Color"])
    export("scenery.glb", [shore_pine(), conifer("Redwood"), conifer("RedwoodFar"), conifer("SnowFir"),
                           grass(), saguaro(), *crags(), *offshore(), *skyline(), *street_light()])
