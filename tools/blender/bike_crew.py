"""Opponent suits, articulated racing equipment and the first-person instrument pod."""

from math import cos, sin, tau

from mathutils import Matrix, Vector

from bike_parts import BOX, EDGE, Cycle
from pilot import leather_point, shell_point
from surface import symmetric


def suit(kind):
    coat = Cycle(kind+"Suit")
    police, street = kind == "Officer", kind == "Street"
    side = "PatrolBlue" if police else "Suit"
    torso = [
        (-39, 157, -115, 111), (34, 175, -149, 126), (145, 162, -138, 117),
        (213, 171, -145, 118), (324, 201, -154, 139), (406, 222, -141, 133),
        (445, 214, -114, 114), (477, 161, -94, 101), (508, 103, -81, 86),
        (524, 86, -103, 71), (567, 74, -106, 54),
    ]
    bands = ["Leather", "Leather", side, "Ivory", side, side, "Leather", "Leather"]
    if street:
        bands = ["Leather"]*3 + [side] + ["Leather"]*4
    coat.grid("Leather", [[leather_point(*row, tau*j/16) for j in range(16)] for row in torso],
              closed=True, bands=bands + bands[::-1])
    coat.turn("Leather", (0, 460, 0), (0, 1, 0), [(14, 110), (47, 120), (63, 99)], 12)
    # A flat pocket for each live race number, using the same coordinates as the VXR bib.
    coat.blade("Leather", [
        ((-94, 117, 129), (94, 117, 129)), ((-126, 183, 161), (126, 183, 161)),
        ((-149, 214, 171), (149, 214, 171)), ((-161, 374, 171), (161, 374, 171)),
        ((-147, 427, 153), (147, 427, 153)), ((-81, 485, 100), (81, 485, 100)),
    ], (0, 0, -64))
    if police:
        coat.panel("Badge", (0, 292, 175), (264, 0, 0), (0, 130, 0))
        coat.side("Cavity", [(-192, -146, 23, 353, 442), (-134, -146, 31, 341, 455),
                             (-91, -146, 24, 345, 451)], BOX)
        coat.pipe("Cavity", [(-154, 388, -138), (-173, 522, -87)], 6)
        coat.turn("Gold", (115, 386, -135), (0, 0, -1), [(-13, 26), (3, 23)], 6)
    elif street:
        for j in range(3):
            coat.pipe("Suit", [(-131, 389+j*13, 161), (0, 384+j*13, 171), (131, 389+j*13, 161)], 5)
    else:
        coat.mark("APEX", lambda u, v: (u, 401+v, 166-.34*v), 173, 34)
    with coat.pair():
        if kind == "Sprint":
            coat.pipe("Suit", [(6, 147, 150), (89, 192, 169), (131, 249, 174),
                               (148, 402, 160), (82, 468, 125)], 10)
        elif not street:
            coat.pipe("Ivory", [(11, 172, 163), (116, 190, 167), (142, 215, 167)], 11)
            coat.pipe(side, [(13, 146, 151), (115, 167, 160), (147, 189, 137)], 9)
        if police:
            coat.side("Cavity", [(35, 145, 41, 5, 82), (131, 150, 43, 10, 104),
                                 (159, 150, 37, 16, 87)], BOX)
    return coat


def helmet(kind):
    lid = Cycle(kind+"Helmet")
    road = kind == "Street"
    shell = "Leather" if road else "Paint"
    band = "PatrolBlue" if kind == "Officer" else "Ivory"
    heights = [-148, -123, -88, -39, 5, 55, 95, 128, 150, 164]
    rows = [[shell_point(i*18, y) for i in range(20)] for y in heights]
    bands = [shell]*10
    if road:
        bands[0:2] = ["Suit", "Ivory"]
    if kind == "Tourer":
        bands[0] = "Leather"
        bands[2] = "Ivory"
    lid.grid(shell, rows, closed=True, bands=bands + bands[::-1])
    lid.grid("Visor", [
        [shell_point(180+i*12, y*(1-.71*(i/8)**4) + 22*(i/8)**2, 13) for i in range(-8, 9)]
        for y in [-55, -31, 16, 61, 75]
    ])
    with lid.pair():
        lid.turn("Gunmetal", (145, 11, -18), (1, 0, 0), [(-7, 26), (16, 23), (19, 15)], 10)
        lid.turn("Alloy", (165, 11, -18), (1, 0, 0), [(0, 10), (2, 9)], 6)
        if kind == "Officer":
            lid.grid(band, [[shell_point(i*15, y + i*3, 6) for i in range(7)]
                            for y in [-80, -51, -15, 19, 46]])
        elif not road:
            lid.grid("Leather", [[shell_point(i*15, y + i*12, 6) for i in range(7)]
                                 for y in [-95, -65, -38, -8, 18]])
            lid.grid(band, [[shell_point(i*15, y + i*12, 10) for i in range(7)]
                            for y in [-63, -42]])
        if kind == "Sprint":
            lid.pipe("Ivory", [(17, 94, 148), (50, 121, 109), (70, 152, 45)], 7)
    if kind == "Officer":
        lid.turn("Gold", (0, -11, 177), (0, 0, 1), [(0, 27), (7, 24)], 6)
    if not road:
        lid.hull("Carbon", [(81, 130, 67, 97), (130, 114, 78, 110), (188, 74, 74, 86)], EDGE)
    else:
        lid.pipe("Alloy", [shell_point(180+i*12, 78-23*(i/8)**2, 12) for i in range(-8, 9)], 5)
    return lid


def equipment():
    number = Cycle("NumberPanel")
    number.panel("RaceNumber", (0, 292, 175), (220, 0, 0), (0, 140, 0))
    glove = Cycle("Glove")
    glove.hull("Leather", [(-68, 39, -37, 27), (-34, 63, -45, 53),
                           (26, 64, -35, 60), (85, 48, -27, 43)], BOX)
    for i in range(4):
        x = 44 - 29*i
        glove.side("Carbon", [(-77, x, 11, -19, 16), (-64, x, 14, -6, 42),
                              (-23, x, 15, 14, 61), (14, x, 11, 29, 60)])
    glove.pipe("Leather", [(-38, 8, 35), (-67, -12, 6), (-60, -31, -51)], 23, 7)
    glove.pipe("Suit", [(-51, 37, 44), (-31, 57, 34), (20, 61, 35), (52, 42, 46)], 6)
    boot = Cycle("Boot")
    boot.hull("Leather", [(-184, 36, -49, -13), (-138, 65, -55, 23), (-69, 67, -51, 36),
                          (-26, 63, -59, 103), (36, 70, -58, 119), (91, 51, -54, 35)], BOX)
    boot.hull("Cavity", [(-189, 41, -65, -38), (-142, 69, -73, -46), (-32, 69, -71, -43),
                         (29, 70, -82, -49), (94, 54, -83, -40)], BOX)
    boot.side("Carbon", [(-116, 49, 13, -19, 17), (-18, 57, 17, -29, 84),
                         (78, 54, 12, -42, 51)], BOX)
    boot.turn("Alloy", (57, 38, -2), (1, 0, 0), [(0, 29), (16, 25), (19, 18)], 10)
    boot.pipe("Suit", [(66, 34, -64), (73, 4, 12), (52, -12, 83), (0, -7, 94)], 8)
    joint = Cycle("Joint")
    joint.hull("Leather", [(-995, 115, -124, 100), (-783, 644, -580, 662),
                           (-405, 923, -886, 894), (0, 1000, -1000, 1000),
                           (467, 888, -847, 867), (811, 604, -575, 588), (994, 92, -89, 100)],
               symmetric([(0, 0), (.59, .093), (.95, .32), (1, .5), (.88, .75), (.57, .92), (0, 1)]))
    armor = Cycle("ShoulderGuard")
    armor.side("Carbon", [(-91, 0, 13, -22, 33), (-50, 4, 38, -69, 71),
                          (18, 4, 40, -83, 81), (69, 6, 29, -51, 67), (96, 3, 10, -18, 26)], BOX)
    armor.pipe("Suit", [(29, 49, -56), (42, 32, -15), (45, 11, 29), (33, -19, 67)], 5)
    knee = Cycle("KneeSlider")
    knee.hull("Carbon", [(-42, 42, -51, 38), (-26, 64, -86, 78), (2, 67, -99, 96),
                         (37, 54, -62, 65)], BOX)
    strap = Cycle("Strap")
    strap.turn("Suit", (0, 0, 0), (0, 1, 0), [(-500, 910), (-411, 1000), (403, 1000), (500, 930)], 12)
    club = Cycle("Club")
    club.turn("Cavity", (0, 0, 0), (1, 0, 0), [(-80, 39), (-51, 32), (177, 32), (190, 44)], 8)
    club.turn("Gold", (0, 0, 0), (1, 0, 0), [(178, 49), (267, 42), (683, 53), (722, 52)], 8)
    club.turn("Steel", (0, 0, 0), (1, 0, 0), [(673, 56), (727, 56), (740, 49)], 8)
    link = Cycle("Link")
    link.pipe("Steel", [(54*cos(tau*i/12), 39*sin(tau*i/12), 0) for i in range(13)], 11, 5)
    return number, glove, boot, joint, armor, knee, strap, club, link


def cockpit():
    pod = Cycle("Cockpit")
    # One sweep of glass with an opaque molded rim. One display and one shared live mirror texture.
    rows = []
    for j in range(6):
        v = j/5
        rows.append([((270 + 55*v)*u, 1040 + v*(313 - 193*u*u), -940 + 210*v + 140*u*u)
                     for u in [i/12 for i in range(-12, 13)]])
    pod.grid("CockpitGlass", rows)
    pod.pipe("Cavity", rows[-1], 5, 5)
    up = Vector((0, cos(.45), -sin(.45)))
    bezel = [(-.5, -.32), (-.41, -.5), (.41, -.5), (.5, -.32), (.5, .35), (.43, .5), (-.43, .5), (-.5, .35)]
    pod.panel("Cavity", (0, 1168, -506), (403, 0, 0), up*188, bezel)
    pod.panel("Alloy", (0, 1170, -497), (374, 0, 0), up*162, bezel)
    pod.panel("Cavity", (0, 1171, -493), (364, 0, 0), up*155, bezel)
    pod.panel("Display", (0, 1173, -485), (340, 0, 0), up*137)
    for k in (-1, 1):
        rot = Matrix.Rotation(-.31, 3, "X") @ Matrix.Rotation(-k*.36, 3, "Y") @ Matrix.Rotation(k*.12, 3, "Z")
        u, v = rot @ Vector((254, 0, 0)), rot @ Vector((0, 126, 0))
        pod.panel("Cavity", (490*k, 1222, -557), u*1.14, v*1.14, bezel)
        pod.panel("RearView", (490*k, 1222, -541), u, v, bezel,
                  lambda x, y: (.5-k*.205-x*.56, .5-y))
    with pod.pair():
        pod.pipe("Cavity", [(280, 1033, -470), (366, 1152, -548), (451, 1190, -571)], 17, 8)
        pod.turn("Cavity", (155, 0, -390), (0, 1, 0), [(970, 62), (1062, 74), (1108, 69)], 12)
        pod.turn("Gold", (155, 0, -390), (0, 1, 0), [(1107, 57), (1123, 53)], 12)
        pod.turn("Alloy", (155, 0, -390), (0, 1, 0), [(1123, 32), (1136, 26)], 8)
        pod.turn("Cavity", (155, 0, -390), (0, 1, 0), [(1136, 15), (1138, 14)], 6)
        pod.pipe("Cavity", [(155, 1074, -385), (340, 1027, -393)], 41, 8)
        pod.pipe("Steel", [(290, 1074, -390), (482, 1050, -520)], 12)
        pod.pipe("Cavity", [(300, 1034, -405), (230, 1160, -490), (140, 1135, -630)], 10)
    return pod


def crew():
    return (*(part for kind in ("Sprint", "Street", "Tourer", "Officer")
              for part in (suit(kind), helmet(kind))), *equipment(), cockpit())
