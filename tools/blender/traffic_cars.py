"""The low, twin-stripe GT, the four-door fastback and the high-roof trail wagon."""

from math import cos, pi, sin

from surface import Part, symmetric
from traffic_mesh import EDGE, Face, far_tyres, pod


# Roof depth and height, depth at the waist, side and top finishes up to the next station.
# Separate waist stations let the posts rake without introducing seams in the glass.
ROOFS = {
    "Fastback": [
        (-1280, 943, -1280, "Paint", "Glass"), (-1100, 1029, -1120, "Glass", "Glass"),
        (-511, 1363, -507, "Glass", "Trim"), (-435, 1407, -435, "Glass", "Paint"),
        (-239, 1456, -213, "Glass", "Paint"), (34, 1475, 115, "Trim", "Paint"),
        (118, 1476, 194, "Glass", "Paint"), (458, 1452, 678, "Glass", "Paint"),
        (700, 1401, 1054, "Paint", "Trim"), (786, 1364, 1195, "Paint", "Glass"),
        (1425, 1091, 1450, "Paint", "Glass"), (1713, 984, 1713, "", ""),
    ],
    "GT": [
        (-1056, 904, -1056, "Paint", "Glass"), (-908, 971, -944, "Glass", "Glass"),
        (-309, 1263, -300, "Glass", "Trim"), (-232, 1295, -234, "Glass", "Paint"),
        (-95, 1331, -81, "Glass", "Paint"), (203, 1353, 300, "Glass", "Paint"),
        (411, 1343, 641, "Trim", "Paint"), (501, 1328, 739, "Glass", "Paint"),
        (644, 1283, 1119, "Paint", "Trim"), (712, 1255, 1178, "Paint", "Glass"),
        (1263, 1037, 1363, "Paint", "Glass"), (1544, 934, 1544, "", ""),
    ],
    "Utility": [
        (-1230, 1081, -1230, "Paint", "Glass"), (-1123, 1187, -1128, "Glass", "Glass"),
        (-540, 1605, -545, "Glass", "Trim"), (-478, 1656, -483, "Glass", "Trim"),
        (-264, 1716, -285, "Glass", "Trim"), (37, 1726, 86, "Trim", "Trim"),
        (137, 1727, 189, "Glass", "Trim"), (798, 1722, 956, "Paint", "Trim"),
        (934, 1720, 1070, "Glass", "Trim"), (1464, 1702, 1666, "Paint", "Trim"),
        (1578, 1646, 1770, "Paint", "Glass"), (1840, 1224, 1861, "Paint", "Glass"),
        (1865, 1131, 1883, "", ""),
    ],
}


def wings(car, belt, sill, gt, utility):
    # The lower three bands fold back behind each tyre. Only the lip follows the
    # arch; the shoulder and bonnet keep independent, continuous highlight lines.
    rows = []

    def station(z, w, low, hip, top):
        section = symmetric([
            (0, sill-8), (698, sill-12), (724, low-6), (w-36, low), (w-3, low+12),
            (w+2, low+36), (w-11, low + .41*(hip-low)), (w-9, hip-58),
            (w, hip-32), (w-4, hip-16), (w-29, hip-3), (w-112, hip+1),
            (648, top-17), (591, top-4), (246, top-1), (73, top), (0, top+1),
        ])
        rows.append([(x, y, z) for x, y in section])

    station(-2090, 864, sill+28, belt-203, belt-190)
    station(-2057, 962, sill+13, belt-168, belt-152)
    station(-1930, 991, sill, belt-96, belt-124)
    for end in (-1, 1):
        hub = end*1310
        shoulder = belt + (15 if end > 0 else -56)
        crown = belt + (26 if end > 0 else -44)
        rake = -10 if end > 0 else 39
        station(hub-441, 1006, sill, shoulder-12, crown-rake)
        for j in range(13):
            a = pi*j/12
            station(hub-415*cos(a), 1012 + 31*sin(a), 360 + 415*sin(a),
                    shoulder + 29*sin(a) - 12*cos(a), crown - rake*cos(a))
        station(hub+441, 1006, sill, shoulder+12, crown+rake)
        if end < 0:
            station(-662, 995, sill, belt-14, belt+11)
            station(450, 995, sill, belt+4, belt+35)
    station(1900, 995, sill+10, belt+24, belt+29)
    station(2044, 958, sill+29, belt+8, belt+18)
    station(2091, 899, sill+57, belt-20, belt+4)
    bands = ["Cavity"]*3 + ["Trim" if utility else "Paint"]*2 + ["Paint"]*11
    if gt:
        bands[-2] = "Ivory"
    car.grid("Paint", rows, closed=True, bands=bands + bands[::-1])
    with car.pair():
        for hub in (-1310, 1310):
            # Flared wheel brows, with clearance for roll and heave at full compression.
            arch = []
            lip = [(994, 405), (1017, 406), (1022, 414), (1006, 455 if utility else 431)]
            for j in range(13):
                a = pi*j/12
                arch.append([(x + 31*sin(a), 360 + r*sin(a), hub-r*cos(a))
                             for x, r in lip])
            if utility:
                arch.insert(0, [(x-4, sill+9, hub-r-8) for x, r in lip])
                arch.append([(x-4, sill+9, hub+r+8) for x, r in lip])
            car.grid("Trim" if utility else "Paint", arch)
            pod(car, "Lens" if gt else "Ivory",
                [(hub-169, 965, 6, 351, 432), (hub-120, 965, 8, 330, 485), (hub-88, 965, 6, 411, 478)])
        pod(car, "Trim", [(-926, 963, 43, sill+8, sill+73), (-815, 963, 60, sill-13, sill+54),
                          (693, 963, 60, sill-16, sill+59), (917, 963, 49, sill+3, sill+108)])


def greenhouse(car, name, belt):
    rows = []
    for z, top, toe, side, roof in ROOFS[name]:
        base = min(belt + 17 + .027*toe, top-104)
        w = 887 - (top-belt)*(.16 if name == "Utility" else .285)
        section = [
            (0, base-64, toe), (850, base-61, toe), (890, base-4, toe),
            (888, base+9, toe), (873, base+16, toe), (864, base+23, toe),
            ((876+w)/2, (base+top)/2-14, (toe+z)/2), (w+6, top-63, z),
            (w+4, top-49, z), (w+15, top-43, z), (w+9, top-30, z),
            (w-14, top-14, z), (w-43, top-10, z), (w-59, top-16, z),
            (w-161, top-8, z), (246, top-1, z), (73, top, z), (0, top+1, z),
        ]
        rows.append(section + [(-x, y, d) for x, y, d in section[-2:0:-1]])
    start = len(car.faces)
    car.grid("Paint", rows, closed=True)
    for i, (_, _, _, side, roof) in enumerate(ROOFS[name][:-1]):
        post = "Trim" if side == "Glass" else side
        bands = ["Trim", "Paint", "Alloy" if name != "GT" else "Trim", "Trim",
                 post, side, side, post, post, "Paint", "Paint", "Paint",
                 "Trim" if roof == "Glass" else roof, roof, roof, roof, roof]
        if name == "GT" and roof == "Paint":
            bands[-2] = "Ivory"
        for j, finish in enumerate(bands + bands[::-1]):
            index = start + i*len(rows[0]) + j
            vertices, _, uv, smooth = car.faces[index]
            car.faces[index] = vertices, finish, uv, smooth


def sides(car, belt, sill, gt, utility):
    def door(z, y, d):
        return (989 + 14*(z/865)**8 + .22*max(0, y-belt+132) + d, y, z)

    with car.pair():
        side = Face(car, door)
        for z in ([687] if gt else [104, 716]):
            side.panel("Cavity", [(z-156, belt-161), (z-16, belt-160), (z, belt-123),
                                   (z-124, belt-128)], 6)
            side.rect("Alloy", z-75, belt-137, 116, 12, 12)
        seam = [(-835, belt-81), (-824, belt-143), (-803, sill+147), (-740, sill+70),
                (0, sill+68), (627, sill+74), (741, sill+138), (821, belt-120), (828, belt-56)]
        car.pipe("Cavity", [door(z, y, 3) for z, y in seam], 4.5, 4)
        if gt:
            side.panel("Trim", [(-804, 236), (708, 267), (844, 546), (141, 364), (-789, 304)], 10)
            side.panel("Ivory", [(-790, 308), (125, 376), (834, 565), (856, 606),
                                 (113, 399), (-800, 323)], 13)
            for z in (434, 507, 580):
                side.panel("Ivory", [(z, 309), (z+32, 310), (z+95, 432), (z+66, 423)], 14)
        else:
            car.pipe("Cavity", [door(z, y, 2) for z, y in [(126, sill+68), (142, belt-136),
                                                             (143, belt-61)]], 4, 4)
            side.panel("Alloy" if utility else "Trim",
                       [(-791, sill+112), (399, sill+115), (731, sill+226), (420, sill+148)], 9)
        car.pipe("Trim", [(870, belt+25, -856), (984, belt+89, -785), (1077, belt+93, -770)], 31)
        pod(car, "Paint", [(-854, 1077, 53, belt+97, belt+145), (-814, 1066, 124, belt+54, belt+178),
                           (-747, 1060, 137, belt+42, belt+170), (-711, 1061, 112, belt+45, belt+158)])
        mirror = Face(car, lambda x, y, d: (x, y, -702+d))
        mirror.panel("Glass", [(965, belt+59), (1166, belt+58), (1191, belt+116),
                               (1140, belt+158), (969, belt+144)], 0, "Trim", 10)
        car.pipe("Headlight", [(1191, belt+96, -780), (1188, belt+108, -821),
                               (1143, belt+115, -835)], 7, 4)
    if gt:
        for k in (-1, 1):
            car.mark("07", lambda u, v: (k*1004, 511+v, -598-k*u), 237, 133)


def nose(car, belt, sill, gt, utility):
    y = belt-295
    front = Face(car, lambda x, v, d: (x, v, -2090-d))
    car.hull("Trim", [(-2178, 832, sill-3, sill+31), (-2147, 955, sill-17, sill+67),
                      (-2032, 1007, sill-11, sill+92), (-1796, 1006, sill+3, sill+46)], EDGE)
    bottom = sill + (136 if utility else 86)
    top = y-63 if gt else y+11
    throat, lip = (419, 618) if gt else (497, 439)
    front.panel("Grille", [(-lip, bottom), (lip, bottom), (lip+16, bottom+40), (throat, top-38),
                           (throat-45, top), (45-throat, top), (-throat, top-38), (-lip-16, bottom+40)],
                22, "Alloy" if utility else "Trim", 32)
    if utility:
        for x in range(-360, 361, 120):
            front.rect("Alloy", x, (bottom+top)/2, 25, top-bottom-80, 29)
        front.panel("Alloy", [(-569, 250), (569, 250), (489, 341), (-489, 341)], 76)
    else:
        for j in range(1, 5):
            front.rect("Trim" if gt else "Alloy", 0, bottom + j*(top-bottom)/5,
                       2*(lip + (throat-lip)*j/5 - 50), 14 if gt else 10, 31)
    front.crest(y if gt else y+15, 47)
    with car.pair():
        # A canted plane on each cheek keeps the lamp inserts parallel to their recesses.
        front = Face(car, lambda x, v, d: (x, v, -2090-d + .068*(x-756)))
        if utility:
            front.panel("Cavity", [(503, y-134), (927, y-134), (955, y+33), (877, y+79),
                                   (495, y+57)], 29, "Trim", 21)
            front.panel("Headlight", [(534, y+3), (887, y+21), (878, y-89), (747, y-89),
                                      (746, y-61), (846, y-61), (845, y-8), (534, y-23)], 35)
            front.rect("Headlight", 641, y-59, 143, 27, 37)
            front.rect("Marker", 912, y-49, 19, 108, 37)
        else:
            start = 386 if gt else 474
            front.panel("Cavity", [(start, y-11), (563, y-59), (873, y-64), (948, y+34),
                                   (909, y+94), (705, y+73), (start+54, y+53)], 27, "Trim", 17)
            front.panel("Headlight", [(start+27, y+22), (880, y+40), (910, y+23),
                                      (899, y+64), (start+71, y+44)], 36)
            if gt:
                for x in (606, 711, 816):
                    front.panel("Headlight", [(x-38, y-22), (x+19, y-28), (x+46, y+17),
                                              (x-15, y+10)], 38)
            else:
                front.panel("Headlight", [(542, y+7), (620, y-35), (811, y-32),
                                          (851, y+16), (748, y+11), (716, y-10), (628, y-12)], 36)
            front.panel("Marker", [(854, y-30), (883, y-32), (927, y+27), (898, y+22)], 37)
        inside = 687 if gt else 583
        front.panel("Grille", [(inside, bottom), (911, bottom+8), (951, y-109), (569, y-96)],
                    26, "Trim", 26)
        for j in range(3):
            front.rect("Headlight" if utility and j == 2 else "Trim", 786, bottom+(y-bottom-96)*(j+1)/4,
                       176+20*j, 19, 34)
        if gt:
            hood = Face(car, lambda x, z, d: (x, belt-45 + .094*(z+1310)+d, z))
            hood.panel("Grille", [(309, -1594), (475, -1644), (518, -1227), (339, -1260)], 5, "Trim", 14)
            for z in (-1511, -1437, -1363):
                hood.rect("Trim", 411, z, 123, 26, 13)


def tail(car, belt, gt, utility):
    y = belt-119
    rear = Face(car, lambda x, v, d: (x, v, 2091+d - .2*max(0, abs(x)-882)))
    rear.panel("Trim", [(-923, y+55), (-774, y+83), (774, y+83), (923, y+55),
                        (903, y-65), (540, y-86), (-540, y-86), (-903, y-65)], 18, "Cavity", 17)
    rear.crest(y, 34)
    rear.plate(565, 59)
    rear.panel("Cavity", [(-952, 432), (-680, 459), (-462, 448), (-339, 402), (339, 402),
                          (462, 448), (680, 459), (952, 432), (879, 230), (-879, 230)], 32, "Trim", 24)
    car.hull("Trim", [(1780, 981, 164, 268), (2037, 963, 177, 312), (2147, 902, 208, 259)], EDGE)
    if utility:
        rear.panel("Alloy", [(-671, 255), (671, 255), (529, 375), (-529, 375)], 54)
    for x in range(-304, 305, 152):
        pod(car, "Trim", [(2114, x, 16, 207, 386), (2176, x, 13, 218, 303)])
    with car.pair():
        rear.panel("Lens", [(345, y-47), (435, y+51), (887, y+49), (867, y-43), (497, y-61)], 32)
        rear.rect("TailLight", 315, y+29, 451, 14, 36)
        if gt:
            for x in (461, 609, 757):
                rear.panel("TailLight", [(x, y-40), (x+60, y-38), (x+121, y+44),
                                         (x+54, y+43)], 39)
        elif utility:
            rear.panel("Lens", [(737, y+25), (932, y+75), (940, y-186), (825, y-243)], 33)
            rear.panel("TailLight", [(455, y+14), (884, y+14), (886, y-193), (923, y-172),
                                     (918, y+51), (455, y+46)], 39)
            rear.rect("TailLight", 837, y-94, 29, 158, 39)
        else:
            rear.panel("TailLight", [(383, y+15), (830, y+18), (788, y-17), (532, y-22),
                                     (489, y-44), (814, y-43), (874, y+17), (870, y+43), (409, y+40)], 40)
        rear.rect("Ivory", 695, y-52, 171, 10, 42)
        rear.panel("Lens", [(575, 490), (841, 505), (869, 538), (651, 516)], 26, "Trim", 6)
        if not utility:
            for x in ([609, 783] if gt else [711]):
                center = (x, 338, 2121)
                car.turn("Alloy", center, (0, 0, 1), [(0, 69), (56, 76), (66, 72)], 14)
                car.turn("Cavity", center, (0, 0, 1), [(65, 60), (68, 61)], 14)


def aero(car, belt, gt, utility):
    if gt:
        with car.pair():
            pod(car, "Trim", [(1619, 539, 23, 917, 940), (1765, 526, 21, 915, 1115),
                              (1897, 526, 17, 1050, 1178)])
            pod(car, "Trim", [(1727, 955, 13, 1123, 1177), (1905, 958, 16, 1097, 1242),
                              (2010, 959, 13, 1142, 1246)])
        car.hull("Trim", [(1719, 926, 1139, 1154), (1806, 958, 1127, 1174),
                          (1941, 961, 1140, 1197), (1999, 947, 1170, 1198)], EDGE)
    elif utility:
        with car.pair():
            car.pipe("Alloy", [(656, 1661, -397), (649, 1772, -181), (649, 1776, 1230),
                               (651, 1667, 1475)], 22, 6)
        car.hull("Trim", [(1411, 751, 1647, 1682), (1591, 839, 1633, 1694),
                          (1832, 813, 1620, 1662)], EDGE)
        car.pipe("TailLight", [(-324, 1639, 1834), (324, 1639, 1834)], 12, 5)
        car.pipe("Trim", [(78, 1217, 1861), (-58, 1270, 1827), (-599, 1299, 1805)], 11, 5)
    else:
        car.hull("Trim", [(1904, 799, belt+9, belt+35), (2057, 886, belt+1, belt+48),
                          (2119, 858, belt+11, belt+51)], EDGE)


def cars():
    for name, belt, sill in [("Fastback", 963, 169), ("GT", 910, 148), ("Utility", 1108, 232)]:
        gt, utility = name == "GT", name == "Utility"
        car = Part(name)
        wings(car, belt, sill, gt, utility)
        greenhouse(car, name, belt)
        sides(car, belt, sill, gt, utility)
        nose(car, belt, sill, gt, utility)
        tail(car, belt, gt, utility)
        aero(car, belt, gt, utility)
        yield car

        # At road distance retain the roofline, lamp colours and wheel contact silhouette.
        far = Part(name + "Far")
        far.hull("Paint", [(-2121, 878, sill+46, belt-183), (-1721, 1023, sill, belt-42),
                           (1289, 1027, sill, belt+57), (2123, 920, sill+53, belt+5)], EDGE)
        roof = ROOFS[name]
        far.hull("Trim", [(z, 855, belt-70, y) for z, y, *_ in roof[:-1:2] + roof[-1:]],
                 symmetric([(0, 0), (1, .05), (.86, .89), (.68, 1), (0, 1)]))
        front = Face(far, lambda x, y, d: (x, y, -2126-d))
        rear = Face(far, lambda x, y, d: (x, y, 2128+d))
        front.rect("Trim", 0, belt-462, 1049, 283)
        rear.rect("Trim", 0, belt-119, 1815, 155)
        with far.pair():
            front.rect("Headlight", 703, belt-296, 437, 70, 5)
            rear.rect("TailLight", 626, belt-119, 534, 71, 5)
            if gt:
                rear.rect("Trim", 535, 1042, 57, 242, -287)
        if gt:
            far.hull("Trim", [(1719, 929, 1131, 1165), (2000, 958, 1147, 1196)], EDGE)
        far_tyres(far, False)
        yield far
