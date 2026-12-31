"""Metre-scale structural sections, in the game's X/right, Y/up, Z/back frame."""

from math import cos, sin, tau

import bpy
from mathutils import Vector

from export_player import finish
from surface import Part


IVORY = "fff0d3"
RED = "de432d"
TEAL = "217773"
IRON = "273443"
ZINC = "96a2a5"
OCHRE = "ee9f31"
GLASS = ("Glazing", "294e66")
WARM = ("WarmLight", "ffd486")
CYAN = ("PierBlue", "4deaff")
PINK = ("PierPink", "ff297a")
SIGNAL = ("Signal", "ff3317")
COAT = ("SpanCoat", "ffffff")


def finishes():
    finish("Enamel", "ffffff", .46, .21)
    finish("Masonry", "ffffff", .9)
    finish("Strata", "ffffff", .83)
    finish("Glazing", "ffffff", .15, .52)
    finish("SpanCoat", "ffffff", .37, .44)
    finish("WarmLight", "ffffff", .22, emission=(3.5, 1.66, .51))
    finish("Signal", "ffffff", .22, emission=(4.8, .06, .015))
    finish("PierBlue", "ffffff", .25, emission=(.07, 2.65, 4.1))
    finish("PierPink", "ffffff", .25, emission=(4.2, .035, .87))
    # Encode the paint per corner so changing colour doesn't split a draw call.
    for material in bpy.data.materials:
        tree = material.node_tree
        paint = tree.nodes.new("ShaderNodeVertexColor")
        paint.layer_name = "Tint"
        tree.links.new(paint.outputs["Color"], tree.nodes["Principled BSDF"].inputs["Base Color"])


def rectangle(w, h, bevel=0):
    x, y, b = w / 2, h / 2, bevel
    if not b:
        return [(-x, -y), (x, -y), (x, y), (-x, y)]
    return [(-x+b, -y), (x-b, -y), (x, -y+b), (x, y-b),
            (x-b, y), (-x+b, y), (-x, y-b), (-x, -y+b)]


class Structure(Part):
    def object(self):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata([(x, -z, y) for x, y, z in self.points], [], [f[0] for f in self.faces])
        tint = mesh.color_attributes.new("Tint", "BYTE_COLOR", "CORNER")
        slots = {}
        for poly, (_, paint, _, smooth) in zip(mesh.polygons, self.faces, strict=True):
            material, color = ("Enamel", paint) if isinstance(paint, str) else paint
            if material not in slots:
                slots[material] = len(slots)
                mesh.materials.append(bpy.data.materials[material])
            poly.material_index = slots[material]
            poly.use_smooth = smooth
            rgb = tuple(c / 255 for c in bytes.fromhex(color))
            for loop in poly.loop_indices:
                tint.data[loop].color_srgb = (*rgb, 1)
        if mesh.validate(verbose=True):
            raise ValueError(f"Invalid mesh: {self.name}")
        mesh.update()
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.scene.collection.objects.link(obj)
        return obj

    def loft(self, paint, rows, *, smooth=False, caps=True, belts=None, bands=None):
        """Belts change pigment along a section, bands change it around the perimeter."""
        first = len(self.faces)
        self.grid(paint, rows, closed=True, bands=bands)
        if not caps:
            del self.faces[-2:]
        for i in range((len(rows) - 1) * len(rows[0])):
            face, material, uv, _ = self.faces[first+i]
            if belts:
                material = belts[i // len(rows[0])]
            self.faces[first+i] = face, material, uv, smooth

    def box(self, paint, center, size, bevel=0):
        x, y, z = center
        w, h, d = size
        profile = rectangle(w, h, bevel)
        self.loft(paint, [[(x+u, y+v, z+t) for u, v in profile] for t in (-d/2, d/2)])

    def bar(self, paint, a, b, width, height=None):
        axis = (Vector(b) - Vector(a)).normalized()
        u = Vector((0, 0, 1)) if not axis.z else Vector((0, 1, 0)).cross(axis).normalized()
        v = axis.cross(u)
        profile = rectangle(width, height or width)
        self.loft(paint, [[Vector(p) + u*x + v*y for x, y in profile] for p in (a, b)])

    def drum(self, paint, x, z, profile, sides=16):
        self.turn(paint, (x, 0, z), (0, 1, 0), profile, sides)

    def hoop(self, paint, center, radius, thickness, *, upright=False, sides=24):
        x, y, z = center
        t = thickness / 2
        rows = []
        for dr, h in [(-t, -t), (t, -t), (t, t), (-t, t), (-t, -t)]:
            row = []
            for i in range(sides):
                a = tau * i / sides
                u, v = (radius + dr) * cos(a), (radius + dr) * sin(a)
                row.append((x+u, y+v, z+h) if upright else (x+u, y+h, z-v))
            rows.append(row)
        self.loft(paint, rows, caps=False, smooth=True)
