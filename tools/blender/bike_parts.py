"""Motorcycle sections in millimetres, in the same local axes as surface.Part."""

from math import cos, sin, tau

import bpy

from surface import Part, symmetric


BOX = symmetric([(0, 0), (.82, .02), (1, .18), (1, .81), (.86, .98), (0, 1)])
EDGE = symmetric([(0, 0), (.86, .13), (1, .71), (.68, .95), (0, 1)])
TEXTURED = {"Tyre", "Leather", "Suit", "Carbon", "Steel", "Titanium", "Grille", "Rim", "ForkMetal",
            "Caliper", "Display", "RearView", "RaceNumber", "Registration", "Badge"}


def batches(name):
    # Keep animated, textured and player-tinted slots independent. Hardware below a few
    # pixels shares one BRDF per rigid assembly, with its original colour at each corner.
    if name.startswith("Far"):
        return {"DistancePaint": {"Paint", "Dark"}, "DistanceLamp": {"Headlight", "BrakeLight"}}
    if name == "LimbsLOD":
        return {"DistancePaint": {"Suit", "Dark"}}
    if name in {"Boot", "Glove"} or name.endswith("Suit"):
        return {"Padding": {"Leather", "Ivory", "Carbon", "Alloy", "Cavity", "Gold", "PatrolBlue"}}
    if name.endswith("Helmet") or name in {"Sprint", "Street", "Tourer", "PatrolCases"}:
        return {"Trim": {"Gunmetal", "Alloy", "Steel", "Leather", "Carbon", "Cavity", "Glass",
                         "Gold", "Ivory", "PatrolBlue", "Lens"}}
    if name in {"ClipOn", "Engine", "Frame", "Rotor", "Sliders", "Swingarm", "SwingRail", "Plate",
                "Spring", "Silencer", "TwinExhaust", "Wheel", "Club", "StreetMirrors", "Cockpit"}:
        slots = {"Cavity", "Alloy", "Steel", "Gunmetal", "Bronze", "Rim", "Grille", "Gold", "Rotor", "Carbon"}
        if name == "ClipOn":
            slots.add("Caliper")
        if name == "Engine":
            slots.add("Titanium")
        return {"Hardware": slots}
    return {}


class Cycle(Part):
    def object(self):
        lookup = {slot: batch for batch, slots in batches(self.name).items() for slot in slots}
        original = self.faces
        self.faces = [(ids, lookup.get(mat, mat), uv, smooth) for ids, mat, uv, smooth in original]
        obj = super().object()
        self.faces = original
        mesh = obj.data
        if not any(slot.name in TEXTURED for slot in mesh.materials):
            mesh.uv_layers.remove(mesh.uv_layers.active)
        tint = mesh.color_attributes.new(name="Tint", type="BYTE_COLOR", domain="CORNER")
        for poly, (_, name, _, _) in zip(mesh.polygons, self.faces, strict=True):
            color = bpy.data.materials[name].diffuse_color
            if lookup.get(name) == "DistancePaint":
                color = (.025, .025, .03, 1) if name == "Dark" else (1, 1, 1, 1)
            for i in poly.loop_indices:
                tint.data[i].color = color
        return obj

    def panel(self, mat, center, right, up, outline=None, uv=None):
        """Planar face for a dynamic canvas or render target; supply the full width and height axes."""
        outline = outline or [(-.5, -.5), (.5, -.5), (.5, .5), (-.5, .5)]
        start = len(self.points)
        for u, v in outline:
            self.points.append(tuple(p + u*x + v*y for p, x, y in zip(center, right, up)))
        # Blender's glTF exporter flips V. The game's canvas maps and mirror target use Three UVs.
        coords = [uv(x, y) if uv else (.5+x, .5-y) for x, y in outline]
        self.faces.append((list(range(start, len(self.points))), mat, coords, False))

    def side(self, mat, sections, profile=EDGE):
        """Off-center section: depth, center, half-width, sill, crown."""
        rows = [[(center + x*w, low + y*(high-low), z) for x, y in profile]
                for z, center, w, low, high in sections]
        self.grid(mat, rows, closed=True)

    def axle(self, mat, profile, sides):
        """Open spindle profile; unlike a solid turned part this keeps the wheel center hollow."""
        self.grid(mat, [[(x, r*cos(tau*j/sides), r*sin(tau*j/sides)) for j in range(sides+1)]
                        for x, r in profile])

    def pivot(self, x, y, z):
        self.points = [(a-x, b-y, c-z) for a, b, c in self.points]
        return self
