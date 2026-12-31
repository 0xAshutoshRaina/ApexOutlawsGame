"""The reusable 180 m road blank, hardware, and race gantry."""

from math import pi, sin, tau

import bpy

from stage import Stage

SECTION, ROAD, RAIL, VERGE = 180, 6.75, 9.05, 10


class Fitting(Stage):
    """Batch solid colours per fixture, leaving lights and sign textures independent."""

    def object(self):
        obj = super().object()
        mesh = obj.data
        colors = mesh.color_attributes.new("Coating", "BYTE_COLOR", "CORNER")
        mesh.materials.append(bpy.data.materials["Hardware"])
        for polygon in mesh.polygons:
            source = mesh.materials[polygon.material_index]
            if source.name not in {"TurnFace", "SponsorFace", "FinishFace", "Ice", "SignalRed"}:
                polygon.material_index = len(mesh.materials)-1
            for loop in polygon.loop_indices:
                colors.data[loop].color = source.diffuse_color
        return obj


def ribbon(part, material, profile, *, step=2, period=None, stride=None):
    """Sweep a cross section down -Z. Emit continuous UVs across the exported strip."""
    for i, ((x0, y0), (x1, y1)) in enumerate(zip(profile, profile[1:])):
        for distance in range(0, SECTION, stride or step):
            a, b = distance, distance + step
            if period:
                u0, u1 = i/(len(profile)-1), (i+1)/(len(profile)-1)
                v0, v1 = 1-a/period, 1-b/period
            else:
                u0, u1 = (x0+y0)/8, (x1+y1)/8
                v0, v1 = 1-a/10, 1-b/10
            if not distance or stride:
                part.points.extend([(x0,y0,-a), (x1,y1,-a)])
            k = len(part.points)-2
            part.points.extend([(x0,y0,-b), (x1,y1,-b)])
            part.faces.append(([k,k+1,k+3,k+2],material,[(u0,v0),(u1,v0),(u1,v1),(u0,v1)],True))


def roadbed():
    deck = Stage("Deck")
    # A shared lattice keeps the normal field continuous across the riding surface.
    for s in range(0, SECTION+1, 2):
        deck.points.extend((ROAD*(i/4-1), 0, -s) for i in range(9))
        if not s:
            continue
        for i in range(8):
            k = (s//2-1)*9 + i
            uv = [(j/8, 1-d/21) for j,d in [(i,s-2),(i+1,s-2),(i+1,s),(i,s)]]
            deck.faces.append(([k,k+1,k+10,k+9], "Asphalt", uv, True))
    dash, edges = Stage("CentreDashes"), Stage("EdgePaint")
    ribbon(dash, "Ochre", [(-.092, .014), (.092, .014)], step=4, stride=10, period=5)
    shoulders, rails, shade = Stage("Verge"), Stage("CrashRails"), Stage("EdgeShade")
    lip = Stage("Channel")
    for side in (-1, 1):
        r, edge = RAIL*side, ROAD*side
        ribbon(edges, "Porcelain", [(edge-.11, .013), (edge+.11, .013)], period=5)
        ribbon(shoulders, "Shoulder", sorted([(edge, -.007), (side*VERGE, -.007)]))
        ribbon(shade, "Shade", [(r-.55, .019), (r+.55, .019)], period=5)
        # Galvanised double corrugation. Inward faces are visible from the racing line.
        profile = [(r+side*x,h) for x,h in
                   [(.04,.43),(-.073,.51),(-.073,.546),(-.018,.59),
                    (-.073,.648),(-.073,.682),(.035,.733),(-.084,.754)]]
        ribbon(rails, "Steel", profile if side > 0 else profile[::-1])
        ribbon(lip, "Gunmetal", [(r-.098,.758),(r+.082,.758)])
    left, right = Stage("LeftLight"), Stage("RightLight")
    ribbon(left, "Ice", [(-RAIL-.074,.765),(-RAIL+.074,.765)])
    ribbon(right, "SignalRed", [(RAIL-.074,.765),(RAIL+.074,.765)])
    east, west, coast, cut = (Stage(n) for n in ("EastBank","WestBank","SeaCliff","RockCut"))
    bank = [(VERGE,-.007),(11,-.085),(12,.04),(16,.34),(27,1.28),(42,2.58),(75,2.1)]
    ribbon(east,"Grass",bank)
    ribbon(west,"Grass",[(-x,h) for x,h in bank[::-1]])
    for part in (east, west):
        for i, (x, y, z) in enumerate(part.points):
            a = tau*(z % SECTION)/SECTION
            rise = max(0, abs(x)-16)/59
            swell = 2.6 + 2.1*sin(2*a+.07*x) + 1.28*sin(5*a-.04*x) + .51*sin(9*a+x)
            part.points[i] = (x, y+rise*swell, z)
    ribbon(coast,"Granite",[(-39,-38),(-23,-18),(-17,-11),(-15,-3.6),(-12,-.61),(-VERGE,-.007)])
    ribbon(cut,"Granite",[(13,.05),(15,.85),(17,2.15),(18,4.1),(22,5.3),(26,.88)])
    # Broken ledges with matching section ends. Leave the toe buried in the grass.
    for i, (x, y, z) in enumerate(cut.points):
        a = tau*(z % SECTION)/SECTION
        weight = min(1, y*.6)
        offset = weight*(.9*sin(3*a) + .46*sin(7*a+y) + .18*sin(16*a-2*y))
        cut.points[i] = (x+.51*offset, y+offset+.26*weight*sin(9*a+y), z)
    toe = Stage("CliffShade")
    ribbon(toe, "Shade", [(x, y+.02) for x,y in bank[:4]], period=5)
    return deck, dash, edges, shoulders, rails, lip, shade, left, right, east, west, coast, cut, toe


def hardware():
    support = Fitting("RailPost")
    support.box("Steel", (0,.33,0), (.105,.92,.14))
    support.box("Gunmetal", (0,.075,0), (.235,.15,.246))
    support.box("Steel", (0,.736,0), (.212,.105,.168))
    marker = Stage("CatEye")
    marker.box("Gunmetal", (0,.759,0), (.126,.218,.081))
    marker.box("Reflector", (0,.789,.044), (.105,.107,.017))
    stud = Stage("CentreStud")
    stud.hull("Steel", [(-.064,.08,-.012,.007),(-.033,.082,-.012,.031),
                        (.037,.082,-.012,.031),(.064,.08,-.012,.007)])
    stud.box("Reflector", (0,.021,.052), (.118,.022,.018))
    pole = Fitting("PowerPole")
    pole.turn("Creosote", (0,0,0), (0,1,0), [(-.45,.182),(.4,.17),(8.74,.103),(8.8,.085)], 10)
    pole.box("Creosote", (0,7.73,0), (2.94,.17,.19))
    pole.box("Gunmetal", (0,7.53,0), (.355,.69,.25))
    for side in (-1,1):
        pole.pipe("Steel", [(side*.1,6.63,0),(side*1.06,7.71,0)], .04, 5)
        for x in (.63,1.18):
            pole.turn("Ceramic", (x*side,7.8,0), (0,1,0),
                      [(0,.052),(.11,.052),(.14,.092),(.16,.069),(.21,.085),(.23,.054)], 6)
    for y in (.66,.95,1.24):
        pole.turn("Ochre", (0,y,0),(0,1,0),[(0,.178),(.144,.178)], 8)
    wire = Stage("WireSpan")
    wire.pipe("Cable", [(0,-1.09*sin(pi*i/12), -45*i/12) for i in range(13)], .017, 4)
    arrow = Fitting("Chevron")
    arrow.box("Steel", (0,.75,-.084), (.092,1.79,.093))
    arrow.box("Gunmetal", (0,1.93,-.065), (1.39,1.39,.088))
    arrow.panel("TurnFace",0,1.93,0,1.35,1.35,.047)
    board = Fitting("Billboard")
    for x in (-2.33,2.33):
        board.box("Steel",(x,-5.32,-.31),(.277,18,.24))
        board.pipe("Gunmetal",[(x,1.55,-.76),(x,3.49,-.17)],.084)
    board.box("Gunmetal",(0,4.3,-.102),(6.74,2.83,.28))
    board.panel("SponsorFace",0,4.3,.045,6.4,2.5)
    for y in (2.98,5.62):
        board.box("Steel",(0,y,.05),(6.77,.082,.16))
    for x in (-2.39,0,2.39):
        board.box("Gunmetal",(x,5.43,.335),(.097,.091,.68))
        board.box("Porcelain",(x,5.39,.61),(.69,.108,.234))
    grid = Stage("GridBracket")
    for x in (-.78,.78):
        grid.box("Porcelain",(x,.012,-1.05),(.09,.009,.52))
    grid.box("Porcelain",(0,.012,-1.36),(1.65,.009,.12))
    return support, marker, stud, pole, wire, arrow, board, grid


def gantry():
    frame = Fitting("FinishGantry")
    for x in (-9.54,9.54):
        frame.box("Concrete",(x,.49,0),(.94,2.14,1.32))
        frame.box("SignalRed",(x,3.43,0),(.72,4.26,1.01))
        for z in (-.56,.56):
            frame.box("Gunmetal",(x,4,z),(.87,5.5,.18))
            frame.box("Ochre",(x,3.32,z+.105),(.21,3.5,.05))
        for i in range(4):
            frame.box("Porcelain",(x,1.7+i*.21,.702),(.74,.078,.04))
    for y in (5.1,7.23):
        frame.box("Steel",(0,y,0),(20,.25,1.42))
        frame.box("SignalRed",(0,y,.74),(20,.112,.175))
    for i in range(20):
        x = -10+i
        frame.pipe("Steel",[(x,7.25+(i%2)*.78,0),(x+1,8.03-(i%2)*.78,0)],.072,5)
    frame.box("Steel",(0,8.04,0),(20.16,.22,.39))
    frame.box("Gunmetal",(0,6.19,.03),(19.82,2.015,1.04))
    frame.panel("FinishFace",0,6.17,.57,19.53,1.92)
    for side in (-1,1):
        for i in range(6):
            frame.box("Ice",(side*(5.23+i*.678),4.99,.66),(.448,.095,.21))
    # Two checkered rows sit on the finish plane rather than cutting into the asphalt.
    for i in range(32):
        for j in range(2):
            d = ROAD / 16
            frame.box("Porcelain" if (i+j)%2 else "Cable",(-ROAD+(i+.5)*d,.023,d*(j-.5)),(d,.007,d))
    return frame


def highway():
    return [*roadbed(), *hardware(), gantry()]
