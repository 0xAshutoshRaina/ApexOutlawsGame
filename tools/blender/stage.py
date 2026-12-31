"""Stage geometry in metres. X is across the track, Y up, -Z the racing direction."""

from math import cos, sin, tau

from surface import Part


class Stage(Part):
    units_per_metre = 1

    def quad(self, material, corners, uv=((0, 0), (1, 0), (1, 1), (0, 1))):
        start = len(self.points)
        self.points.extend(corners)
        self.faces.append((list(range(start, start + 4)), material, uv, False))

    def box(self, material, centre, size, yaw=0):
        x, y, z = centre
        w, h, d = (v / 2 for v in size)
        c, s = cos(yaw), sin(yaw)
        first = len(self.points)
        for depth in (-d, d):
            for u, v in [(-w, -h), (w, -h), (w, h), (-w, h)]:
                self.points.append((x + c*u + s*depth, y + v, z + c*depth - s*u))
        for face in [(3, 2, 1, 0), (4, 5, 6, 7), (0, 4, 7, 3),
                     (1, 2, 6, 5), (0, 1, 5, 4), (3, 7, 6, 2)]:
            self.faces.append(([first+i for i in face], material, [(0, 0), (1, 0), (1, 1), (0, 1)], False))

    def ring(self, material, centre, radius, width, count=72):
        x, y, z = centre
        self.grid(material, [[(x + r*sin(tau*j/count), y, z + r*cos(tau*j/count))
                              for j in range(count+1)] for r in (radius, radius-width)])

    def panel(self, material, x, y, z, w, h, chamfer=0):
        """Front-facing panel, with UVs for the game's decal material."""
        a, b = w/2, h/2
        if not chamfer:
            self.quad(material, [(x-a, y-b, z), (x+a, y-b, z), (x+a, y+b, z), (x-a, y+b, z)])
            return
        t = chamfer
        points = [(-a+t, -b), (a-t, -b), (a, -b+t), (a, b-t),
                  (a-t, b), (-a+t, b), (-a, b-t), (-a, -b+t)]
        start = len(self.points)
        self.points.extend((x+u, y+v, z) for u, v in points)
        self.faces.append((list(range(start, start+8)), material, [(u/w+.5, v/h+.5) for u,v in points], False))
