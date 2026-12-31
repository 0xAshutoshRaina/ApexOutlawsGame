"""Lofted surfaces and inlays. Author in millimetres on the game's X/right, Y/up, Z/back axes."""

from contextlib import contextmanager
from math import cos, sin, tau

import bpy
from mathutils import Vector
from mathutils.geometry import tessellate_polygon


def symmetric(profile):
    """Right-hand half of a section, from keel to crown."""
    return profile + [(-x, y) for x, y in profile[-2:0:-1]]


KEEL = symmetric([(0, 0), (.67, .06), (.91, .23), (1, .64), (.98, .83), (.87, .94), (.52, 1), (0, 1)])


class Part:
    """One rigid node with indexed surfaces sharing a single slot per finish."""

    units_per_metre = 1000

    def __init__(self, name, parent=None):
        self.name = name
        self.parent = parent
        self.points = []
        self.faces = []

    def object(self):
        mesh = bpy.data.meshes.new(self.name)
        scale = self.units_per_metre
        vertices = [(x / scale, -z / scale, y / scale) for x, y, z in self.points]
        mesh.from_pydata(vertices, [], [face for face, *_ in self.faces])
        uv = mesh.uv_layers.new()
        slots = {}
        for polygon, (_, name, coords, smooth) in zip(mesh.polygons, self.faces, strict=True):
            if name not in slots:
                slots[name] = len(slots)
                mesh.materials.append(bpy.data.materials[name])
            polygon.material_index = slots[name]
            polygon.use_smooth = smooth
            for loop, coord in zip(polygon.loop_indices, coords, strict=True):
                uv.uv[loop].vector = coord
        if mesh.validate(verbose=True):
            raise ValueError(f"Invalid surface in {self.name}")
        mesh.update()
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.scene.collection.objects.link(obj)
        if self.parent:
            obj.parent = bpy.data.objects[self.parent]
        return obj

    @contextmanager
    def pair(self):
        """Mirror only the enclosed geometry, reversing winding and keeping UVs attached."""
        first, start = len(self.points), len(self.faces)
        yield
        offset = len(self.points) - first
        self.points.extend((-x, y, z) for x, y, z in self.points[first:])
        for face, mat, uv, smooth in self.faces[start:]:
            self.faces.append(([i + offset for i in reversed(face)], mat, uv[::-1], smooth))

    def grid(self, mat, rows, *, closed=False, reverse=False, bands=None):
        """An open skin or a closed loft. Each row is an ordered ring or cross-section."""
        width = len(rows[0])
        steps = width if closed else width - 1
        start = len(self.points)
        for i, row in enumerate(rows):
            if len(row) != width:
                raise ValueError(f"Uneven loft in {self.name}: {mat}")
            self.points.extend(reversed(row) if reverse else row)
            if i == 0:
                continue
            prev = start + (i - 1) * width
            v0, v1 = (i - 1) / (len(rows) - 1), i / (len(rows) - 1)
            for j in range(steps):
                a, b = prev + j, prev + (j + 1) % width
                u0, u1 = j / steps, (j + 1) / steps
                uv = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
                finish = bands[j] if bands else mat
                self.faces.append(([a, b, b + width, a + width], finish, uv, True))
        if closed:
            for end in (False, True):
                base = len(self.points) - width if end else start
                face = list(range(base, base + width))
                uv = [(.5 + .5 * cos(tau * j / width), .5 + .5 * sin(tau * j / width)) for j in range(width)]
                self.faces.append((face if end else face[::-1], mat, uv, False))

    def hull(self, mat, sections, profile=KEEL, crown=()):
        """Z, half-width, bottom and top at each section of a centerline panel."""
        rows = [[(x*w, low + y*(high-low), z) for x, y in profile] for z, w, low, high in sections]
        # Assign pinstripes to the actual skin so they never cross the paint at grazing angles.
        half = len(profile) // 2
        bands = [mat] * len(profile)
        for i, color in enumerate(crown):
            bands[half+i] = bands[half-i-1] = color
        self.grid(mat, rows, closed=True, bands=bands)

    def blade(self, mat, rails, inset, stripe=None):
        """Sweep a rolled edge between two rails. Inset points into the panel."""
        profile = [(0, .5), (.022, .09), (.11, 0), (.86, 0), (.975, .09),
                   (1, .5), (.97, .92), (.76, 1), (.1, 1), (.02, .9)]
        if stripe:
            profile[3:3] = [(.24, -.03), (.34, -.035)]
        depth = Vector(inset)
        rows = [[Vector(a).lerp(Vector(b), t) + depth * u for t, u in profile] for a, b in rails]
        across = Vector(rails[0][1]) - Vector(rails[0][0])
        along = rows[-1][0] - rows[0][0]
        reverse = across.cross(along).dot(depth) > 0
        bands = [mat] * len(profile)
        if stripe:
            bands[-5 if reverse else 3] = stripe
        self.grid(mat, rows, closed=True, reverse=reverse, bands=bands)

    def pipe(self, mat, path, radius, sides=6):
        points = list(map(Vector, path))
        rows = []
        tangent = (points[1] - points[0]).orthogonal()
        for i, p in enumerate(points):
            axis = (points[min(i + 1, len(points) - 1)] - points[max(i - 1, 0)]).normalized()
            tangent = (tangent - tangent.dot(axis) * axis).normalized()
            bitangent = axis.cross(tangent)
            rows.append([p + radius * (cos(tau*j/sides) * tangent + sin(tau*j/sides) * bitangent)
                         for j in range(sides)])
        self.grid(mat, rows, closed=True)

    def turn(self, mat, center, axis, profile, sides=12):
        """Revolve (axial distance, radius) for lenses, caps, fasteners and hinges."""
        n = Vector(axis).normalized()
        u = n.orthogonal().normalized()
        v = n.cross(u)
        circle = [cos(tau*j/sides) * u + sin(tau*j/sides) * v for j in range(sides)]
        self.grid(mat, [[Vector(center) + n * h + direction * r for direction in circle]
                        for h, r in profile], closed=True)

    def decal(self, mat, project, outlines):
        """Tessellate in the graphic's plane before projecting onto a body panel."""
        contours = [[Vector((u, v, 0)) for u, v in line] for line in outlines]
        points = [p for line in contours for p in line]
        uv = [(p.x / 320, p.y / 320) for p in points]
        start = len(self.points)
        self.points.extend(project(p.x, p.y) for p in points)
        for a, b, c in tessellate_polygon(contours):
            if (points[b] - points[a]).cross(points[c] - points[a]).z < 0:
                b, c = c, b
            face = [a, b, c]
            self.faces.append(([start + i for i in face], mat, [uv[i] for i in face], True))

    def mark(self, text, project, width, height, mat="Ivory"):
        span = 80 * len(text) - 10
        for i, letter in enumerate(text):
            glyph = [[(width * ((x + 80 * i + .19 * (y - 50)) / span - .5), height * (y / 100 - .5))
                      for x, y in line] for line in GLYPHS[letter]]
            self.decal(mat, project, glyph)


# Cut vinyl shapes, including the counters, in a 70 x 100 lettering cell.
GLYPHS = {
    "0": [[(0, 14), (14, 0), (56, 0), (70, 14), (70, 86), (56, 100), (14, 100), (0, 86)],
          [(23, 23), (23, 77), (27, 81), (43, 81), (47, 77), (47, 23), (43, 19), (27, 19)]],
    "7": [[(0, 100), (0, 68), (21, 68), (21, 79), (44, 79), (9, 0), (36, 0), (70, 80), (70, 100)]],
    "A": [[(0, 0), (24, 0), (27, 20), (43, 20), (46, 0), (70, 0), (55, 100), (15, 100)],
          [(29, 40), (35, 82), (41, 40)]],
    "P": [[(0, 0), (25, 0), (25, 33), (58, 33), (70, 45), (70, 90), (60, 100), (0, 100)],
          [(25, 54), (25, 79), (45, 79), (45, 54)]],
    "E": [[(0, 0), (68, 0), (68, 21), (25, 21), (25, 39), (60, 39), (60, 60), (25, 60),
           (25, 79), (68, 79), (68, 100), (0, 100)]],
    "X": [[(0, 0), (27, 0), (35, 31), (44, 0), (70, 0), (50, 51), (70, 100), (45, 100),
           (35, 72), (26, 100), (0, 100), (20, 51)]],
    "V": [[(0, 100), (18, 0), (52, 0), (70, 100), (45, 100), (35, 30), (25, 100)]],
    "R": [[(0, 0), (25, 0), (25, 35), (34, 35), (46, 0), (70, 0), (57, 37), (68, 47),
           (68, 90), (58, 100), (0, 100)], [(25, 54), (25, 79), (44, 79), (44, 54)]],
    "9": [[(0, 0), (55, 0), (70, 15), (70, 86), (56, 100), (14, 100), (0, 86), (0, 52),
           (12, 40), (46, 40), (46, 20), (0, 20)], [(23, 58), (23, 80), (46, 80), (46, 58)]],
    "5": [[(0, 0), (56, 0), (70, 14), (70, 49), (57, 62), (24, 62), (24, 79), (70, 79),
           (70, 100), (0, 100), (0, 43), (46, 43), (46, 21), (0, 21)]],
}
