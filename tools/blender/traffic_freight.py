"""Cab-over freight carrier with a framed van body and interchangeable shipping graphics."""

from math import cos, pi, sin

from surface import Part, symmetric
from traffic_mesh import EDGE, Face, far_tyres, pod


WALL = symmetric([(0, 0), (.916, 0), (.986, .015), (1, .047), (1, .954), (.982, .99), (.928, 1), (0, 1)])


def cab(body):
    knees = [(-2713, 891, 407, 1451), (-2657, 999, 381, 1472), (-2481, 1042, 381, 1477),
             (-2256, 1046, 384, 1477)]
    for j in range(11):
        a = j*pi/10
        knees.append((-1810-419*cos(a), 1046, 394+419*sin(a), 1477))
    body.hull("Paint", knees + [(-1363, 1046, 414, 1477), (-1194, 998, 456, 1447)], WALL)
    body.hull("Paint", [(-2693, 877, 1396, 1456), (-2556, 941, 1387, 2224),
                        (-2474, 1014, 1371, 2307), (-1344, 1015, 1371, 2307), (-1203, 974, 1371, 2273)], WALL)
    body.hull("Paint", [(-2632, 919, 2240, 2324), (-2551, 994, 2233, 2414), (-2396, 1020, 2221, 2511),
                        (-1789, 1041, 2209, 2957), (-1473, 1045, 2196, 3061), (-1164, 1002, 2204, 3084)], WALL)
    glass = Face(body, lambda x, y, d: (x, y, -2705 + .179*(y-1420) + .00002*x*x - d))
    glass.panel("Glass", [(-917, 1440), (-971, 1506), (-917, 2195), (-868, 2254),
                          (868, 2254), (917, 2195), (971, 1506), (917, 1440)], 26, "Trim", 42)
    body.hull("Trim", [(-2667, 963, 2212, 2252), (-2633, 1015, 2204, 2292),
                       (-2469, 1034, 2212, 2266)], EDGE)
    visor = Face(body, lambda x, y, d: (x, y, -2656-d))
    for x in range(-736, 737, 368):
        visor.rect("Marker", x, 2326, 126, 48, 1, "Trim", 9)
    body.mark("APEX", lambda u, v: (-u, 2524+v, -2410+1.43*v), 511, 87, "Trim")
    with body.pair():
        side = Face(body, lambda z, y, d: (1015+d, y, z))
        side.panel("Glass", [(-2479, 1483), (-2496, 1667), (-2381, 2212), (-1496, 2212),
                             (-1433, 2168), (-1433, 1572), (-1810, 1531)], 9, "Trim", 32)
        side.panel("Trim", [(-2218, 1512), (-2186, 1512), (-2120, 2185), (-2150, 2185)], 19)
        side.rect("Cavity", -1616, 1251, 268, 81, 51, "Trim", 14)
        side.rect("Alloy", -1611, 1266, 204, 17, 57)
        side.rect("Marker", -2160, 991, 167, 56, 48, "Trim", 11)
        body.pipe("Trim", [(1049, 1453, -1372), (1049, 998, -1372), (1049, 934, -1431),
                           (1049, 934, -2212), (1049, 984, -2285), (1049, 1451, -2387)], 5, 4)
        body.pipe("Trim", [(1041, 2229, -2374), (1224, 2161, -2392), (1238, 1578, -2393),
                           (1041, 1493, -2394)], 27, 5)
        pod(body, "Trim", [(-2524, 1223, 65, 1669, 2077), (-2452, 1224, 114, 1593, 2144),
                           (-2342, 1226, 102, 1609, 2121)])
        mirror = Face(body, lambda x, y, d: (x, y, -2342+d))
        mirror.rect("Glass", 1224, 1937, 185, 353, 7, "Trim", 13)
        mirror.rect("Glass", 1224, 1680, 172, 109, 7, "Trim", 12)
        body.pipe("Trim", [(711, 1454, -2729), (423, 1551, -2714)], 13, 5)
        body.pipe("Trim", [(835, 1508, -2712), (113, 1588, -2710)], 12, 5)


def grille(body):
    nose = Face(body, lambda x, y, d: (x, y, -2713-d))
    nose.panel("Grille", [(-565, 753), (565, 753), (778, 1267), (745, 1367), (-745, 1367),
                          (-778, 1267)], 27, "Trim", 44)
    for j in range(5):
        nose.rect("Alloy" if j == 4 else "Trim", 0, 846+105*j, 1097+63*j, 27 if j == 4 else 44, 39)
    nose.rect("Cavity", 0, 1255, 221, 124, 48, "Trim", 17)
    nose.crest(1255, 54)
    nose.rect("Grille", 0, 578, 897, 278, 31, "Trim", 29)
    nose.rect("Alloy", 0, 592, 826, 27, 42)
    body.hull("Trim", [(-2773, 931, 297, 402), (-2713, 1034, 289, 438), (-2439, 1054, 321, 409)], EDGE)
    with body.pair():
        nose = Face(body, lambda x, y, d: (x, y, -2713-d + .086*(x-749)))
        nose.panel("Cavity", [(487, 473), (964, 462), (984, 750), (661, 733),
                              (514, 694)], 30, "Trim", 22)
        nose.panel("Headlight", [(560, 654), (883, 670), (869, 524), (904, 521),
                                 (924, 704), (572, 686)], 39)
        nose.rect("Marker", 945, 606, 21, 199, 40)
        for x in (597, 700, 803):
            nose.panel("Headlight", [(x-36, 537), (x+28, 537), (x+42, 609), (x-26, 609)], 43)
        for y in range(849, 1220, 98):
            nose.panel("Trim", [(782, y), (911, y+22), (917, y+60), (798, y+39)], 16)
        nose.rect("Alloy", 749, 367, 373, 23, 66)


def chassis(body):
    body.hull("Trim", [(-2541, 778, 366, 817), (2245, 778, 366, 839), (2670, 887, 425, 838)], WALL)
    with body.pair():
        for hub in (-1810, 1810):
            body.grid("Trim", [[(x, 360 + r*sin(a), hub-r*cos(a))
                                for x, r in [(821, 414), (1079, 414), (1091, 433), (1042, 481)]]
                               for a in [j*pi/12 for j in range(13)]])
        pod(body, "Alloy", [(-980, 922, 102, 361, 678), (-932, 922, 147, 310, 727),
                            (965, 922, 147, 310, 727), (1013, 922, 102, 361, 678)])
        for z in (-643, 697):
            pod(body, "Trim", [(z-44, 922, 155, 302, 735), (z+44, 922, 155, 302, 735)])
        pod(body, "Cavity", [(2250, 936, 159, 112, 587), (2290, 936, 159, 112, 587)])
        for y in (468, 627):
            pod(body, "Trim", [(-2542, 1021, 58, y, y+46), (-2279, 1021, 58, y, y+46)])


def cargo(body, far=False):
    body.hull("Ivory", [(-1118, 1072, 831, 3114), (2698, 1072, 831, 3114)], WALL)
    for k in (-1, 1):
        side = Face(body, lambda u, v, d: (k*(1072+d), v, 790-k*u))
        side.rect("Livery", 0, 1980, 3744, 2154, 5)
    rear = Face(body, lambda x, y, d: (x, y, 2698+d))
    rear.rect("Livery", 0, 2206, 2016, 1180, 34)
    if far:
        return
    rear.rect("Trim", 0, 1973, 2114, 2139, 8)
    rear.rect("Trim", 0, 1973, 25, 2139, 39)
    rear.rect("Alloy", 0, 3088, 2197, 124, 42, "Trim", 10)
    rear.rect("Trim", 0, 836, 2181, 143, 57, "Alloy", 12)
    for i in range(-5, 6):
        rear.rect("Lens" if i % 2 else "Ivory", i*190, 836, 177, 79, 65)
    with body.pair():
        for y in (848, 3101):
            pod(body, "Alloy", [(-1129, 1067, 44, y-55, y+55), (2720, 1067, 44, y-55, y+55)])
        for z in (-1089, 2683):
            pod(body, "Alloy", [(z-49, 1067, 44, 822, 3114), (z+49, 1067, 44, 822, 3114)])
        edge = Face(body, lambda z, y, d: (1115+d, y, z))
        for i in range(12):
            edge.rect("Lens" if i % 2 else "Ivory", -893+i*306, 848, 294, 54)
            if i % 4 == 0:
                edge.rect("Marker", -893+i*306, 886, 156, 30, 2)
        rear.rect("Ivory", 527, 1972, 1029, 2141, 24, "Alloy", 22)
        body.pipe("Alloy", [(213, 968, 2760), (213, 2987, 2760)], 23)
        for y in (1082, 1601, 2327, 2880):
            rear.rect("Trim", 213, y, 109, 51, 87)
            rear.rect("Alloy", 951, y, 192, 74, 66, "Trim", 9)
            rear.rect("Trim", 1027, y, 51, 128, 81)
        rear.rect("Trim", 383, 1412, 387, 100, 84, "Alloy", 12)
        rear.rect("Alloy", 394, 1435, 293, 18, 93)
        rear.rect("Marker", 971, 3089, 145, 71, 57, "Cavity", 13)


def bumper(body):
    body.hull("Trim", [(2489, 938, 421, 714), (2708, 1032, 407, 718), (2752, 997, 447, 687)], WALL)
    body.hull("Alloy", [(2643, 1057, 166, 309), (2770, 1081, 166, 312), (2802, 1046, 192, 287)], WALL)
    rear = Face(body, lambda x, y, d: (x, y, 2752+d))
    rear.plate(560, 48)
    with body.pair():
        pod(body, "Trim", [(2658, 759, 71, 255, 497), (2747, 759, 76, 240, 503)])
        rear.rect("Cavity", 712, 560, 568, 194, 15, "Alloy", 13)
        for j, finish in enumerate(["TailLight", "Ivory", "Marker"]):
            rear.rect(finish, 537 + j*175, 562, 145, 95, 21)
        rear.rect("TailLight", 712, 623, 481, 12, 22)
        rear.rect("Lens", 878, 242, 249, 47, 53)


def freight():
    body = Part("Freight")
    cab(body)
    grille(body)
    chassis(body)
    cargo(body)
    bumper(body)

    far = Part("FreightFar")
    cargo(far, True)
    far.hull("Trim", [(-2683, 937, 393, 794), (2766, 936, 393, 794)], WALL)
    far.hull("Paint", [(-2727, 955, 408, 1475), (-1215, 1020, 410, 1475)], WALL)
    far.hull("Trim", [(-2685, 948, 1438, 1535), (-2530, 983, 1430, 2280), (-1230, 982, 1430, 2280)], EDGE)
    far.hull("Paint", [(-2636, 971, 2181, 2373), (-1529, 1029, 2180, 3082), (-1172, 1029, 2187, 3088)], WALL)
    front = Face(far, lambda x, y, d: (x, y, -2733-d))
    front.rect("Trim", 0, 1034, 1301, 578)
    with far.pair():
        front.rect("Headlight", 721, 602, 406, 111)
        Face(far, lambda x, y, d: (x, y, 2772+d)).rect("TailLight", 710, 564, 388, 103)
    far_tyres(far, True)
    return body, far
