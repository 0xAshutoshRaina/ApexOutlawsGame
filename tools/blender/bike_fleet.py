"""Track, roadster and touring coachwork, highway pursuit package and reduced rigs."""

from math import cos, sin, tau

from bike_parts import BOX, EDGE, Cycle
from surface import symmetric


def saddle(part, height, road=False):
    part.hull("Carbon", [
        (-12, 123, 665, height-13), (211, 174, 638, height-29), (392, 182, 714, height+29),
        (566, 151, 764, height+64), (791, 121, 802, height+73),
    ], EDGE)
    part.hull("Leather", [
        (-32, 104, height-47, height+22), (68, 149, height-62, height+4),
        (164, 169, height-68, height), (282, 181, height-51, height+9),
        (355, 181, height-37, height+30), (422, 168, height-15, height+(58 if road else 94)),
        (497, 137, height+8, height+(66 if road else 108)),
    ], BOX)


def tank(part, road=False):
    ridge = symmetric([(0, 0), (.7, .09), (.88, .32), (1, .64), (.92, .8),
                       (.67, .94), (.29, .99), (0, 1)])
    part.hull("Paint", [
        (-563, 102, 822, 937), (-479, 211, 764, 1011), (-386, 253, 754, 1054),
        (-287, 258, 766, 1071), (-191, 237, 779, 1055), (-83, 171, 769, 975),
        (1, 139, 782, 875), (62, 91, 761, 826),
    ], ridge, ("Accent",))
    part.turn("Alloy", (0, 1069, -298), (0, 1, 0), [(-10, 57), (5, 61), (9, 53)], 12)
    with part.pair():
        part.blade("Carbon", [
            ((208, 756, -301), (246, 816, -301)), ((207, 758, -209), (256, 931, -209)),
            ((167, 762, -98), (194, 945, -98)), ((130, 788, 8), (153, 851, 8)),
        ], (-39, 0, 0))
        if road:
            for i in range(3):
                part.pipe("Alloy", [(251, 904, -390+i*45), (248, 980, -351+i*45)], 6, 5)


def sport_front(part, gt):
    width = 329 if gt else 274
    part.hull("Carbon", [
        (-1082, 67, 829, 923), (-1015, 167, 791, 973), (-861, width-17, 755, 1061),
        (-721, width-32, 773, 1040), (-551, 172, 778, 905),
    ], EDGE)
    part.hull("Paint", [
        (-1104, 61, 902, 943), (-1034, 162, 945, 1002), (-931, width-51, 985, 1063),
        (-805, width-12, 993, 1114), (-673, 204, 951, 1083), (-565, 152, 897, 986),
    ], BOX, ("Accent",))
    rows = []
    for j in range(5):
        t = j/4
        row = []
        for i in range(7, -8, -1):
            u = i/7
            row.append(((141 + (95 if gt else 42)*t)*u, 1022 + t*(309 if gt else 198)*(1-.7*u*u),
                        -953+309*t + 73*u*u))
        rows.append(row)
    part.grid("Windscreen", rows)
    with part.pair():
        part.blade("Paint", [
            ((71, 804, -1088), (85, 859, -1089)), ((183, 758, -980), (199, 881, -986)),
            ((width-17, 664, -821), (width-26, 1031, -820)),
            ((width-13, 639, -692), (width-26, 1061, -703)),
            ((253, 738, -520), (244, 989, -531)), ((228, 833, -324), (247, 907, -346)),
        ], (-49, 0, 0))
        part.blade("Glass", [
            ((29, 879, -1090), (39, 920, -1091)), ((131, 845, -1056), (123, 961, -1063)),
            ((207, 877, -997), (212, 986, -997)), ((width, 966, -866), (width-13, 1024, -866)),
        ], (-19, 0, 31))
        if gt:
            part.blade("Headlight", [
                ((32, 885, -1096), (39, 925, -1097)), ((126, 874, -1076), (127, 950, -1076)),
                ((217, 913, -1007), (212, 974, -1009)), ((306, 982, -901), (296, 1004, -913)),
            ], (-8, 0, 22))
        else:
            part.pipe("Headlight", [(33, 900, -1096), (118, 877, -1070), (211, 919, -1009),
                                    (277, 995, -877)], 13)
            part.turn("Headlight", (155, 934, -1049), (.5, 0, -1), [(-10, 22), (4, 20)], 10)
        part.blade("Paint", [
            ((287, 672, -778), (width, 825, -778)), ((265, 422, -597), (width+9, 812, -597)),
            ((207, 214, -406), (294, 767, -402)), ((189, 177, -205), (269, 664 if gt else 503, -209)),
            ((150, 176, 37), (223, 343 if gt else 276, 22)), ((139, 212, 170), (164, 243, 159)),
        ], (-46, 0, 0), "Accent")
        part.blade("Carbon", [
            ((width+7, 773, -710), (width+9, 815, -710)),
            ((width+7, 742, -571), (width+11, 890, -572)),
            ((301, 704, -396), (307, 864, -411)), ((243, 749, -201), (248, 817, -204)),
        ], (-43, 0, 0))
        for h in range(3 if gt else 2):
            y = 754+h*36
            part.pipe("Alloy" if gt else "Paint", [(width+12, y+26, -634), (width+15, y+14, -548),
                                                    (308, y, -394), (264, y+20, -278)], 7, 5)
        if gt:
            part.blade("Accent", [
                ((303, 517, -651), (311, 583, -643)), ((304, 554, -548), (316, 652, -552)),
                ((278, 506, -390), (296, 599, -392)), ((269, 609, -216), (273, 645, -218)),
            ], (-32, 0, 0))
        else:
            part.blade("Accent", [
                ((275, 473, -601), (281, 517, -601)), ((273, 485, -494), (284, 575, -493)),
                ((273, 552, -396), (289, 661, -398)), ((278, 649, -329), (282, 678, -329)),
            ], (-29, 0, 0))


def sprint():
    part, lamp = Cycle("Sprint"), Cycle("SprintLamp")
    tank(part)
    saddle(part, 851)
    sport_front(part, False)
    part.hull("Paint", [
        (292, 145, 718, 821), (473, 191, 754, 954), (572, 207, 842, 1010),
        (694, 184, 912, 1066), (881, 143, 938, 1061), (986, 94, 967, 1037),
    ], BOX, ("Carbon",))
    part.hull("Lens", [(847, 145, 931, 1032), (961, 139, 946, 1041), (1008, 89, 967, 1020)], BOX)
    with part.pair():
        part.blade("Accent", [
            ((172, 771, 330), (174, 785, 330)), ((201, 834, 463), (201, 879, 463)),
            ((213, 905, 574), (209, 971, 574)), ((171, 998, 761), (172, 1022, 763)),
        ], (-14, 0, 0))
        lamp.pipe("BrakeLight", [(13, 1016, 1013), (42, 970, 1015), (96, 978, 1008),
                                (133, 1004, 981), (147, 1021, 920)], 13)
        lamp.pipe("BrakeLight", [(52, 1012, 1016), (96, 1015, 1005)], 6)
    return part, lamp


def tourer():
    part, lamp = Cycle("Tourer"), Cycle("TourerLamp")
    tank(part)
    saddle(part, 843)
    sport_front(part, True)
    part.hull("Paint", [
        (302, 172, 715, 813), (514, 221, 764, 927), (704, 232, 806, 965),
        (935, 212, 856, 977), (1020, 155, 888, 932),
    ], BOX)
    part.hull("Leather", [(406, 160, 847, 954), (507, 196, 897, 993),
                          (806, 185, 922, 1006), (903, 150, 906, 988)], BOX)
    part.hull("Lens", [(906, 203, 843, 947), (1010, 189, 855, 944), (1057, 143, 859, 926)], BOX)
    with part.pair():
        part.pipe("Alloy", [(176, 895, 424), (216, 981, 562), (225, 1004, 841), (175, 971, 954)], 14)
        part.blade("Accent", [
            ((207, 797, 458), (211, 822, 458)), ((229, 819, 518), (231, 877, 518)),
            ((236, 868, 706), (238, 929, 706)), ((205, 904, 935), (209, 925, 935)),
        ], (-19, 0, 0))
        for y in (879, 914):
            lamp.pipe("BrakeLight", [(10, y, 1061), (133, y, 1061),
                                    (189, y+11, 1016), (203, y+14, 953)], 11)
    return part, lamp


def street():
    part, lamp = Cycle("Street"), Cycle("StreetLamp")
    tank(part, True)
    saddle(part, 793, True)
    part.hull("Paint", [(273, 125, 663, 763), (475, 179, 705, 827),
                        (712, 183, 758, 861), (837, 149, 761, 860), (904, 79, 784, 830)], BOX)
    part.hull("Leather", [(329, 161, 785, 826), (425, 180, 805, 861),
                          (649, 190, 830, 883), (828, 164, 842, 885)], BOX, ("Carbon",))
    part.hull("Paint", [(-975, 77, 1008, 1052), (-907, 156, 1015, 1104),
                        (-768, 197, 1028, 1164), (-616, 165, 1025, 1128)], EDGE, ("Accent",))
    part.hull("Carbon", [(-422, 123, 240, 291), (-307, 174, 174, 232),
                         (-17, 162, 166, 215), (170, 141, 181, 226)], EDGE)
    with part.pair():
        part.pipe("Alloy", [(181, 749, 355), (199, 858, 579), (204, 897, 767), (133, 813, 879)], 12)
        part.blade("Paint", [
            ((185, 675, -597), (194, 721, -597)), ((225, 541, -483), (236, 842, -481)),
            ((219, 631, -372), (236, 863, -377)), ((210, 769, -239), (230, 845, -240)),
        ], (-47, 0, 0), "Accent")
        part.pipe("Gunmetal", [(104, 907, -749), (204, 926, -838)], 12)
        part.turn("Indicator", (202, 925, -832), (0, 0, -1), [(-24, 19), (13, 24), (31, 15)], 10)
    for mat, z, profile in [
        ("Gunmetal", -907, [(-196, 116), (-32, 164), (13, 158)]),
        ("Steel", -921, [(-17, 161), (14, 149)]), ("Glass", -938, [(-9, 140), (0, 135)]),
        ("Cavity", 891, [(-32, 77), (20, 79)]), ("Lens", 912, [(-6, 69), (18, 63)]),
    ]:
        part.turn(mat, (0, 916 if z < 0 else 812, z), (0, 0, -1 if z < 0 else 1), profile, 24)
    for node, mat, radius, y, z in [
        (part, "Headlight", 112, 916, -941), (lamp, "BrakeLight", 46, 812, 932),
    ]:
        node.pipe(mat, [(radius*cos(tau*j/24), y+radius*sin(tau*j/24), z) for j in range(25)], 11, 5)
        node.pipe(mat, [(-radius, y, z), (radius, y, z)], 10)
    return part, lamp


def pursuit():
    unit, red, blue = Cycle("PatrolCases"), Cycle("StrobeRed"), Cycle("StrobeBlue")
    unit.hull("Cavity", [(572, 181, 951, 1152), (682, 246, 943, 1223),
                         (997, 242, 959, 1216), (1109, 212, 978, 1187)], BOX)
    unit.hull("Paint", [(570, 178, 1133, 1201), (659, 256, 1154, 1246),
                        (1013, 246, 1151, 1236), (1112, 213, 1144, 1202)], BOX)
    unit.panel("Badge", (0, 1065, 1111), (329, 0, 0), (0, 143, 0))
    unit.pipe("Gunmetal", [(-182, 1195, 755), (-210, 1370, 783), (-218, 1826, 916)], 7)
    with unit.pair():
        unit.pipe("Steel", [(193, 637, -417), (395, 636, -442), (448, 557, -450),
                           (412, 369, -341), (323, 301, -173), (167, 277, 14)], 18)
        unit.side("PatrolBlue", [(-934, 212, 27, 893, 932), (-813, 302, 97, 758, 1066),
                                 (-666, 317, 77, 749, 1135), (-490, 283, 42, 725, 1057)], BOX)
        unit.turn("Gunmetal", (344, 806, -830), (0, 0, -1), [(-66, 47), (22, 72)], 12)
        unit.turn("Headlight", (344, 806, -830), (0, 0, -1), [(20, 51), (45, 44)], 12)
        unit.side("Paint", [(372, 319, 83, 494, 768), (473, 333, 134, 477, 843),
                            (924, 333, 143, 514, 867), (1066, 333, 114, 569, 839)], BOX)
        unit.side("PatrolBlue", [(371, 325, 103, 742, 821), (477, 338, 147, 765, 892),
                                 (972, 338, 151, 783, 916), (1066, 338, 117, 810, 881)], BOX)
        unit.pipe("Steel", [(196, 577, 329), (461, 569, 356), (481, 452, 464),
                           (486, 484, 936), (212, 542, 1059)], 15)
        unit.pipe("Gunmetal", [(204, 857, 655), (174, 1046, 906)], 23)
        for j in range(3):
            x = 247 + j*57
            unit.panel("Gold" if j != 1 else "PatrolBlue", (x+31, 692, 1069), (42, 0, 0), (42, 99, 0))
    for k, front, back in [(-1, red, blue), (1, blue, red)]:
        unit.panel("Badge", (k*479, 663, 734), (0, 0, -k*358), (0, 162, 0))
        for node, x, y, z, w, d in [
            (front, 382, 990, -801, 64, 57), (front, 481, 843, 723, 20, 103),
            (back, 359, 846, 1060, 86, 34), (back, 56, 1254, 962, 48, 46),
            (back, 165, 1254, 962, 48, 46),
        ]:
            unit.side("Gunmetal", [(z-d+3, k*x, w-3, y-29, y+29), (z+d-3, k*x, w-3, y-29, y+29)])
            node.side("Strobe", [(z-d, k*x, w, y-21, y+21), (z+d, k*x, w, y-21, y+21)])
    return unit, red, blue


def silhouettes():
    # One rolling group and one seated group are shared by all intermediate-distance rigs.
    rolling, limbs = Cycle("RollingLOD"), Cycle("LimbsLOD")
    for z, w in [(-785, 70), (755, 119)]:
        rolling.turn("Dark", (0, 335, z), (1, 0, 0), [(-w, 272), (-w*.48, 332), (w*.48, 332), (w, 272)], 16)
    rolling.hull("Dark", [(-416, 144, 227, 709), (-133, 202, 177, 804), (197, 189, 253, 719)], EDGE)
    with rolling.pair(), limbs.pair():
        rolling.pipe("Dark", [(114, 339, -785), (114, 991, -525)], 42, 5)
        rolling.pipe("Dark", [(144, 335, 755), (165, 451, 155)], 61, 5)
        limbs.pipe("Suit", [(195, 1214, -119), (338, 1088, 38)], 93, 6)
        limbs.pipe("Dark", [(335, 1090, 34), (382, 1017, -390)], 78, 6)
        limbs.pipe("Dark", [(122, 867, 183), (314, 668, -143), (270, 423, 225)], 96)
        limbs.pipe("Dark", [(270, 423, 225), (260, 415, 102)], 83)
    yield rolling
    yield limbs
    # These must be single-level material batches: reflections select their child layers individually.
    for name, seat, angle, width, tail, nose in [
        ("Sport", 825, .76, 274, 970, -1100), ("Sprint", 851, .71, 260, 1008, -1092),
        ("Tourer", 843, .62, 317, 919, -1061), ("Street", 793, .52, 187, 810, -941),
        ("Patrol", 811, .43, 343, 903, -1078),
    ]:
        far = Cycle("Far"+name)
        far.hull("Paint", [(nose, 126, 807, 967), (-694, width, 616, 1106),
                           (-441, width-14, 561 if name == "Street" else 241, 1049), (-27, 144, 401, 851)], EDGE)
        far.hull("Paint", [(80, 137, 643, seat), (535, 212, 757, tail+27), (985, 157, tail-48, tail+16)], EDGE)
        hip = (0, seat+54, 175)
        neck = (0, seat+60+455*cos(angle), 157-460*sin(angle))
        far.pipe("Dark", [hip, neck], 174, 8)
        y, z = seat+62+642*cos(angle), 117-645*sin(angle)
        far.hull("Paint", [(z-182, 52, y-88, y+33), (z-57, 151, y-139, y+149),
                           (z+86, 142, y-108, y+142), (z+164, 76, y-47, y+80)], EDGE)
        far.hull("Dark", [(z-192, 56, y-41, y+56), (z-87, 155, y-33, y+79)], EDGE)
        with far.pair():
            far.pipe("Paint", [(179, neck[1]-24, neck[2]), (325, seat+191, 35)], 92, 5)
            far.pipe("Dark", [(325, seat+184, 34), (382, 1017, -390)], 78, 5)
            far.pipe("Dark", [(121, seat+29, 181), (303, 664, -129), (257, 421, 223)], 96, 5)
            far.pipe("BrakeLight", [(5, tail-12, 1005), (168, tail+27, 992)], 18, 4)
            far.pipe("Headlight", [(0, 885, nose-8), (178, 933, nose+24)], 22, 4)
            if name == "Patrol":
                far.side("Paint", [(380, 323, 112, 493, 819), (1052, 334, 133, 543, 894)])
        if name == "Patrol":
            far.hull("Dark", [(589, 216, 951, 1235), (1101, 219, 976, 1211)], BOX)
        yield far


def fleet():
    return (*sprint(), *street(), *tourer(), *pursuit(), *silhouettes())
