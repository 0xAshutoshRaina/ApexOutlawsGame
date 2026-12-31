"""Pressings, wheelsets and fittings shared by the traffic models (millimetres)."""

from math import cos, sin, tau

from mathutils import Vector

from surface import Part, symmetric


EDGE = symmetric([(0, 0), (.8, 0), (.98, .12), (1, .74), (.92, .96), (0, 1)])


class Face:
    """Stamp a panel into a local (across, up, outward) frame, including the return behind its lip."""

    def __init__(self, part, project):
        self.part = part
        self.project = project
        p = Vector(project(0, 0, 0))
        u, v, n = [Vector(project(*axis)) - p for axis in [(1, 0, 0), (0, 1, 0), (0, 0, 1)]]
        self.winding = u.cross(v).dot(n)

    def panel(self, material, outline, depth=0, rim=None, lip=14):
        area = sum(x*v - y*u for (x, y), (u, v) in zip(outline, outline[1:] + outline[:1]))
        if area * self.winding < 0:
            outline = outline[::-1]
        xs, ys = zip(*outline)
        left, base = min(xs), min(ys)
        w, h = max(xs) - left, max(ys) - base
        # Three canvas textures use bottom-left UVs; Blender flips V on glTF export.
        uv = [((x - left) / w, 1 - (y - base) / h) for x, y in outline]
        if rim:
            rings = [[self.project(x + (1 - 2*u)*inset, y + (2*v - 1)*inset, depth + offset)
                      for (x, y), (u, v) in zip(outline, uv)]
                     for inset, offset in [(0, -56), (.3*lip, 12), (.78*lip, 12), (lip, 0)]]
            self.part.grid(rim, rings, closed=True)
            del self.part.faces[-2:]
        else:
            self.part.points.extend(self.project(x, y, depth) for x, y in outline)
        last = len(self.part.points)
        self.part.faces.append((list(range(last - len(outline), last)), material, uv, False))

    def rect(self, material, x, y, w, h, depth=0, rim=None, lip=14):
        u, v = w / 2, h / 2
        self.panel(material, [(x-u, y-v), (x+u, y-v), (x+u, y+v), (x-u, y+v)], depth, rim, lip)

    def crest(self, y, depth):
        self.panel("Alloy", [(-92, y+27), (-26, y+25), (0, y+5), (26, y+25), (92, y+27),
                             (48, y+7), (0, y-32), (-48, y+7)], depth)
        self.panel("Ivory", [(-18, y+27), (18, y+27), (0, y+13)], depth)

    def plate(self, y, depth):
        self.rect("Cavity", 0, y, 561, 211, depth-3, "Trim", 13)
        self.rect("Plate", 0, y, 490, 146, depth)


def pod(part, mat, sections):
    """Off-axis, rolled shell: Z, centre, half width, lower and upper edges."""
    part.grid(mat, [[(cx + x*w, lo + y*(hi-lo), z) for x, y in EDGE]
                    for z, cx, w, lo, hi in sections], closed=True)


def axle(truck):
    track = 963 if truck else 895
    part = Part("FreightAxle" if truck else "CarAxle")

    def lathe(mat, profile, sides=24):
        part.grid(mat, [[(track+x, r*cos(tau*j/sides), r*sin(tau*j/sides)) for j in range(sides+1)]
                        for x, r in profile])

    with part.pair():
        radius = 215 if truck else 244
        tyre = [(-112, radius-8), (-133, radius+27), (-136, 316), (-116, 348), (-86, 360)]
        lathe("Tyre", tyre + [(-x, r) for x, r in reversed(tyre)], 32)
        back = 64 if truck else 26
        part.turn("Trim", (track, 0, 0), (1, 0, 0), [(-113, radius), (back, radius)], 20)
        lathe("Alloy", [(back-6, radius), (112, radius+3), (135, radius), (136, radius-10),
                        (124, radius-18), (back-4, radius-24)])
        if truck:
            lathe("Alloy", [(98, 202), (94, 160), (108, 117), (131, 96)])
            dish = Face(part, lambda z, y, d: (track+d, y, z))
            for i in range(10):
                a = tau*i/10
                dish.panel("Cavity", [(161*sin(a) + 25*cos(j*tau/8), 161*cos(a) + 25*sin(j*tau/8))
                                      for j in range(8)], 103)
            part.turn("Trim", (track, 0, 0), (1, 0, 0), [(88, 92), (131, 102), (137, 96)], 18)
        else:
            # Leave the body-mounted calliper clear of both rotor and rotating spoke backs at full roll.
            lathe("Alloy", [(27, 198), (31, 192), (31, 132), (27, 125)])
            for i in range(5):
                c, s = cos(tau*i/5), sin(tau*i/5)

                def spoke(r, x, sweep, width):
                    return [(track+x+dx, r*c-(sweep+t*width)*s, r*s+(sweep+t*width)*c)
                            for dx, t in [(6, -.8), (-13, -1), (-15, 1), (5, .93), (10, .51)]]

                for k in (-1, 1):
                    part.grid("Alloy", [spoke(48, 104, k*11, 14), spoke(120, 125, k*15+9, 12),
                                        spoke(226, 121, k*48+31, 19)], closed=True)
            part.turn("Trim", (track, 0, 0), (1, 0, 0), [(25, 66), (117, 73), (124, 65)], 16)
        for i in range(8 if truck else 5):
            a = tau*i/(8 if truck else 5)
            r, x = (75, 136) if truck else (48, 123)
            part.turn("Alloy", (track+x, r*cos(a), r*sin(a)), (1, 0, 0), [(0, 10), (9, 9)], 6)
        part.turn("Alloy", (track, 0, 0), (1, 0, 0),
                  [(135, 58), (148, 53)] if truck else [(123, 32), (129, 26)], 12)
    return part


def far_tyres(part, truck):
    with part.pair():
        for z in (-1810, 1810) if truck else (-1310, 1310):
            part.turn("Trim", (963 if truck else 895, 360, z), (1, 0, 0), [(-126, 360), (126, 360)], 8)
