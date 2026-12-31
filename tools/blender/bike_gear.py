"""Shared wheel, sprung hardware and controls for the five frame fits."""

from math import cos, pi, sin, tau

from bike_parts import BOX, EDGE, Cycle


def wheels():
    # Rear width. Only the axial scale changes on the narrower front tire.
    wheel = Cycle("Wheel")
    tread = [(-83, 210), (-105, 232), (-117, 253), (-119, 273), (-112, 293),
             (-89, 314), (-58, 327), (-29, 333), (0, 335)]
    wheel.axle("Tyre", tread + [(-x, r) for x, r in reversed(tread[:-1])], 48)
    wheel.axle("Gunmetal", [(82, 217), (95, 222), (91, 201), (67, 196),
                            (-67, 196), (-91, 201), (-95, 222), (-82, 217)], 36)
    with wheel.pair():
        wheel.axle("Rim", [(94, 223), (96, 217), (93, 208)], 36)
    wheel.turn("Gunmetal", (0, 0, 0), (1, 0, 0), [(-108, 46), (-86, 54), (86, 54), (108, 46)], 14)

    forged, wire = Cycle("ForgedSpokes"), Cycle("WireSpokes")
    for i in range(5):
        s, c = sin(i*tau/5), cos(i*tau/5)

        def spoke(y, z, w, d):
            return [(w*x, (y + (a-.5)*d)*c + z*s, z*c - (y + (a-.5)*d)*s) for x, a in EDGE]

        forged.grid("Rim", [spoke(0, 36, 60, 47), spoke(6, 74, 44, 41), spoke(17, 118, 35, 28)],
                    closed=True)
        for side in (-1, 1):
            forged.grid("Rim", [spoke(17, 105, 38, 26), spoke(20 + 13*side, 146, 29, 21),
                                spoke(27 + 43*side, 198, 34, 24)], closed=True)
    for i in range(12):
        a = i*tau/12
        for k in (-1, 1):
            wire.pipe("Alloy", [(k*64, 45*sin(a), 45*cos(a)),
                                (k*28, 203*sin(a+.5*k), 203*cos(a+.5*k))], 5, 4)

    rotor = Cycle("Rotor")
    rotor.axle("Rotor", [(-4, 170), (0, 170), (1, 163), (1, 108), (-4, 103)], 36)
    for i in range(18):
        a = i*tau/18
        rotor.turn("Gunmetal", (1, 148*sin(a), 148*cos(a)), (1, 0, 0), [(0, 6), (1, 6)], 5)
        if i % 3 == 0:
            rotor.pipe("Gunmetal", [(-14, 30*sin(a), 30*cos(a)), (-3, 116*sin(a+.25), 116*cos(a+.25))], 10)
            rotor.turn("Gold", (0, 115*sin(a+.25), 115*cos(a+.25)), (1, 0, 0), [(0, 8), (5, 8)], 6)
    drive = Cycle("Sprocket")
    drive.axle("Rim", [(-5, 95), (-5, 116), (6, 116), (6, 95), (-5, 95)], 24)
    for i in range(6):
        a = tau*i/6
        drive.pipe("Rim", [(20, 33*sin(a), 33*cos(a)), (0, 110*sin(a+.21), 110*cos(a+.21))], 13)
    return wheel, forged, wire, rotor, drive


def fender(part, rear):
    start, arc, w = (-1.18, 1.36, 130) if rear else (-1.1, 1.98, 85)
    outer = [(w, 301), (.92*w, 331), (.69*w, 354), (0, 362), (-.69*w, 354), (-.92*w, 331), (-w, 301)]
    profile = outer + [(x*.96, r-8) for x, r in reversed(outer)]
    mat = "Carbon" if rear else "Paint"
    rows = []
    for j in range(15):
        a = start+arc*j/14
        rows.append([(x, r*cos(a), r*sin(a)) for x, r in profile])
    part.grid(mat, [row + row[:1] for row in rows])
    # Bridge the two rolled edges instead of triangulating a thin, concave end cap.
    for end in (0, -1):
        row = rows[end]
        part.grid(mat, [row[:len(outer)], row[len(outer):][::-1]], reverse=end == 0)


def running_gear():
    sliders, fork = Cycle("Sliders"), Cycle("Fork")
    fender(sliders, False)
    with sliders.pair(), fork.pair():
        for part, mat, low, high, radius in [
            (sliders, "Gunmetal", -39, 95, 42), (sliders, "Steel", 85, 349, 25),
            (fork, "ForkMetal", 266, 726, 35), (fork, "Gunmetal", 251, 279, 39),
            (fork, "Gunmetal", 302, 321, 39), (fork, "Gunmetal", 643, 674, 40),
        ]:
            part.pipe(mat, [(115, y, .414*y) for y in (low, high)], radius, 10)
        sliders.side("Paint", [(-112, 80, 5, 321, 342), (-34, 84, 14, 271, 351),
                               (54, 97, 17, 107, 334), (101, 106, 14, 121, 296), (144, 98, 8, 244, 280)])
        sliders.side("Caliper", [(91, 82, 24, 69, 122), (127, 96, 34, -13, 122),
                                 (163, 93, 39, -52, 78), (182, 91, 20, -33, 20)], BOX)
        sliders.pipe("Gunmetal", [(114, 61, 157), (146, 173, 120), (147, 375, 180), (123, 581, 269)], 7)
        sliders.turn("Alloy", (115, 0, 0), (1, 0, 0), [(31, 34), (47, 31), (50, 21)], 8)
        sliders.turn("Gunmetal", (115, 0, 0), (1, 0, 0), [(50, 17), (55, 17)], 6)
    fork.pivot(0, 726, .414*726)
    arm = Cycle("Swingarm")
    fender(arm, True)
    arm.pipe("Gunmetal", [(-130, 107, -594), (130, 107, -594)], 49, 8)
    arm.pipe("Gunmetal", [(-170, 0, 0), (170, 0, 0)], 41, 10)
    arm.pipe("Gunmetal", [(-163, 205, -514), (-176, 152, -68), (-166, 121, 26)], 15)
    for y in (-1, 1):
        arm.pipe("Bronze", [(-131, 115 + y*61, -592), (-131, y*115, 0)], 10, 5)
    arm.side("Caliper", [(-136, 118, 18, -15, 33), (-105, 122, 23, -42, 84), (-66, 120, 17, -27, 51)])
    rail = Cycle("SwingRail")
    rail.side("Gunmetal", [(-647, 116, 39, 73, 167), (-529, 123, 63, -11, 193),
                           (-352, 167, 49, -39, 176), (-201, 171, 32, -45, 117),
                           (-39, 166, 31, -58, 52), (47, 159, 35, -40, 39)], BOX)
    rail.side("Carbon", [(-528, 187, 7, 51, 159), (-388, 213, 9, -6, 141),
                         (-212, 201, 9, -23, 72), (-67, 196, 7, -11, 16)])
    rail.pipe("Carbon", [(125, 270, -220), (142, 164, -292), (159, 97, -338)], 14)
    rail.turn("Alloy", (184, 0, 0), (1, 0, 0), [(0, 40), (21, 36), (24, 27)], 8)
    rail.turn("Gunmetal", (209, 0, 0), (1, 0, 0), [(0, 17), (3, 17)], 6)
    spring = Cycle("Spring")
    spring.turn("Steel", (0, 0, 0), (0, 1, 0), [(-500, 28), (500, 28)], 8)
    for y in (-390, 377):
        spring.turn("Gunmetal", (0, y, 0), (0, 1, 0), [(-36, 51), (36, 53)], 10)
    spring.pipe("SpringMetal", [(50*cos(i*pi/4), -357+i*15, 50*sin(i*pi/4)) for i in range(49)], 10, 5)
    return sliders, fork, arm, rail, spring


def engine():
    block, frame, trellis = Cycle("Engine"), Cycle("Frame"), Cycle("Trellis")
    block.hull("Gunmetal", [(-400, 130, 423, 704), (-277, 202, 246, 797),
                            (-53, 189, 198, 799), (125, 177, 227, 656), (240, 117, 320, 541)], BOX)
    block.hull("Grille", [(-475, 142, 492, 720), (-437, 184, 446, 747), (-396, 172, 461, 728)], BOX)
    with block.pair(), frame.pair(), trellis.pair():
        for mat, profile in [
            ("Gunmetal", [(161, 147), (212, 152), (230, 142)]), ("Alloy", [(229, 132), (234, 127)]),
            ("Bronze", [(234, 126), (249, 123)]), ("Gunmetal", [(249, 94), (255, 88)]),
            ("Bronze", [(255, 74), (260, 68)]), ("Gunmetal", [(260, 41), (263, 37)]),
        ]:
            block.turn(mat, (0, 428, 9), (1, 0, 0), profile, 16)
        for j in range(8):
            a = j*pi/4
            block.turn("Alloy", (249, 428 + 111*cos(a), 9 + 111*sin(a)), (1, 0, 0), [(0, 8), (6, 8)], 5)
        for i in range(5):
            h = 567 + 27*i
            block.pipe("Alloy", [(191, h, -282), (194, h+46, -47)], 8, 4)
        for x in (39, 108):
            block.pipe("Titanium", [(x, 512, -318), (x, 423, -387), (x, 303, -351),
                                    (x, 193, -195), (x*.91, 181, 28), (68, 221, 192)], 29, 7)
        block.pipe("Gunmetal", [(145, 670, 56), (132, 807, 520), (177, 476, 154)], 23)
        block.pipe("Alloy", [(185, 450, 166), (239, 375, 221), (302, 375, 221)], 18)
        block.turn("Gunmetal", (189, 460, 172), (1, 0, 0), [(0, 44), (47, 41), (55, 27)], 8)
        block.side("Alloy", [(132, 225, 15, 451, 480), (197, 232, 17, 355, 463),
                             (323, 222, 15, 399, 502), (380, 206, 13, 486, 520)])
        frame.side("Gunmetal", [(-490, 149, 23, 792, 864), (-286, 197, 52, 708, 852),
                                (-31, 207, 43, 620, 776), (146, 199, 36, 398, 727),
                                (212, 185, 33, 397, 699), (248, 175, 23, 547, 681)])
        frame.side("Carbon", [(-234, 251, 7, 724, 759), (-40, 249, 8, 654, 730),
                              (144, 246, 9, 474, 573), (174, 244, 5, 449, 478)])
        neck, spine = (164, 816, -477), (201, 762, 45)
        corner, hinge = (234, 538, -247), (211, 534, 151)
        for a, b in [(neck, corner), (corner, spine), (spine, neck), (corner, hinge), (hinge, spine)]:
            trellis.pipe("Paint", [a, b], 22)
        for tip in [(202, 683, -186), (213, 749, -118)]:
            trellis.pipe("Gunmetal", [(217, 570, -61), tip], 14)
    return block, frame, trellis


def exhausts():
    twin, pipe = Cycle("TwinExhaust"), Cycle("Silencer")
    twin.pipe("Titanium", [(66, 211, 113), (116, 227, 225), (183, 310, 341), (222, 383, 474)], 47, 8)
    twin.side("Titanium", [(318, 189, 45, 255, 387), (404, 209, 66, 248, 457),
                           (543, 236, 69, 301, 518), (652, 237, 64, 332, 538)], BOX)
    twin.side("Carbon", [(588, 237, 71, 318, 536), (669, 237, 69, 331, 551), (688, 237, 57, 348, 543)], BOX)
    for z, x, y in [(407, 209, 355), (568, 236, 419)]:
        twin.side("Alloy", [(z-11, x, 70, y-113, y+114), (z+11, x+2, 73, y-108, y+119)], BOX)
    for dy in (-47, 47):
        end = (237 + dy*.23, 446+dy, 704)
        twin.turn("Steel", end, (0, .19, 1), [(-35, 45), (-9, 46), (0, 42)], 16)
        twin.turn("Cavity", end, (0, .19, 1), [(0, 35), (2, 34)], 16)
    # Unit Y along the centerline lets all four other fits use the same stepped silencer.
    for mat, profile in [
        ("Titanium", [(-500, 39), (-398, 42), (-330, 65), (-270, 74), (353, 76), (432, 68)]),
        ("Carbon", [(343, 78), (441, 73), (480, 60)]),
        ("Alloy", [(-284, 77), (-243, 77)]), ("Alloy", [(206, 79), (247, 79)]),
        ("Steel", [(454, 47), (494, 46), (500, 43)]), ("Cavity", [(500, 36), (502, 35)]),
    ]:
        pipe.turn(mat, (0, 0, 0), (0, 1, 0), profile, 12)
    return twin, pipe


def controls():
    bar, mirror, road = Cycle("ClipOn"), Cycle("Mirrors"), Cycle("StreetMirrors")
    bar.pipe("Steel", [(-276, -21, -102), (-151, -11, -38), (-72, 0, 0)], 20, 8)
    bar.turn("Cavity", (0, 0, 0), (1, 0, 0), [(-97, 38), (-72, 27), (74, 27), (81, 30)], 10)
    bar.turn("Steel", (0, 0, 0), (1, 0, 0), [(80, 28), (96, 25), (101, 18)], 10)
    bar.pipe("Alloy", [(-104, -5, -13), (-74, 15, -83), (67, 8, -80), (93, 4, -69)], 10)
    bar.turn("Gunmetal", (-102, 0, -10), (1, 0, 0), [(-42, 38), (0, 40)], 8)
    bar.turn("Caliper", (-124, 26, -13), (0, 1, 0), [(0, 16), (15, 13)], 6)
    with mirror.pair(), road.pair():
        mirror.pipe("Gunmetal", [(235, 1011, -757), (316, 1094, -696), (444, 1162, -631)], 16)
        mirror.side("Gunmetal", [(-686, 467, 53, 1144, 1192), (-643, 481, 104, 1118, 1210),
                                 (-601, 485, 110, 1115, 1215)], BOX)
        mirror.side("Mirror", [(-601, 485, 99, 1122, 1208), (-595, 485, 99, 1122, 1208)], BOX)
        road.pipe("Steel", [(442, 1076, -315), (512, 1196, -374)], 12)
        road.turn("Gunmetal", (517, 1213, -377), (0, 0, 1), [(-27, 49), (-10, 72), (7, 71)], 14)
        road.turn("Mirror", (517, 1213, -377), (0, 0, 1), [(7, 64), (11, 64)], 14)
    tag = Cycle("Plate")
    tag.hull("Cavity", [(-15, 98, -53, 55), (-4, 101, -58, 58), (-1, 99, -56, 56)], BOX)
    tag.panel("Registration", (0, 0, 0), (186, 0, 0), (0, 98, 0))
    with tag.pair():
        tag.pipe("Gunmetal", [(62, 44, -11), (152, 72, -22)], 10)
        tag.side("Cavity", [(-48, 171, 37, 56, 83), (-23, 174, 45, 53, 89), (-15, 174, 39, 56, 84)])
        tag.side("Indicator", [(-16, 174, 32, 61, 80), (-10, 174, 31, 62, 79)])
        tag.turn("Alloy", (78, 39, 0), (0, 0, 1), [(0, 5), (3, 5)], 6)
    bracket = Cycle("PlateMount")
    with bracket.pair():
        bracket.pipe("Gunmetal", [(65, 95, -368), (64, 66, -168), (62, 44, -19)], 12)
    return bar, mirror, road, tag, bracket


def gear():
    return (*wheels(), *running_gear(), *engine(), *exhausts(), *controls())
