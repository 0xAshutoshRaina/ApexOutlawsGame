"""Racing leathers, full-face helmet and reusable, midpoint-pivoted IK segments."""

from math import cos, pi, radians, sin, tau

from surface import Part, symmetric


def leather_point(y, w, front, back, a):
    x = w*sin(a)*(1 + .105*cos(a)**2)
    z = (front + back)/2 + (back - front)*cos(a)*(.5 + .075*sin(a)**2)
    return (x, y, z)


def leather(part, mat, profile):
    part.grid(mat, [[leather_point(*row, tau*j/24) for j in range(24)] for row in profile], closed=True)


def jacket(body, bib):
    # Carry the side inserts over the shoulder and into the chest in the same continuous skin.
    rows = []
    for y, w, front, back, seam, trim in [
        (-42, 148, -114, 106, 65, 1), (-21, 163, -136, 118, 65, 1), (13, 172, -142, 124, 72, 1),
        (63, 174, -145, 126, 97, 2), (107, 167, -141, 121, 94, 2), (144, 161, -136, 115, 93, 2),
        (188, 166, -140, 117, 98, 3), (239, 178, -148, 124, 106, 4), (291, 195, -154, 134, 118, 5),
        (350, 213, -153, 139, 134, 6), (399, 224, -136, 132, 150, 6), (430, 222, -118, 115, 162, 5),
        (451, 205, -103, 106, 164, 4), (471, 174, -95, 99, 159, 3),
        (494, 130, -81, 88, 148, 3), (515, 88, -70, 79, 137, 3),
    ]:
        row = []
        for start, stop, steps in [(0, 49, 5), (49, seam-trim, 8), (seam-trim, seam, 1), (seam, 180, 6)]:
            for j in range(steps):
                row.append(leather_point(y, w, front, back, radians(start + (stop-start)*j/steps)))
        rows.append(row + [(0, y, front)] + [(-x, y, z) for x, y, z in row[:0:-1]])
    panels = ["Leather"]*5 + ["Suit"]*8 + ["Ivory"] + ["Leather"]*6
    body.grid("Leather", rows, closed=True, bands=panels + panels[::-1])
    leather(body, "Carbon", [(470, 121, -102, 101), (491, 124, -108, 106),
                             (511, 110, -100, 96), (518, 98, -91, 88)])
    leather(body, "Leather", [(491, 85, -102, 72), (523, 91, -109, 75), (562, 79, -102, 59)])
    leather(body, "Carbon", [(-2, 170, -146, 127), (6, 179, -152, 136),
                             (46, 181, -151, 135), (57, 175, -146, 129)])
    leather(body, "Suit", [(38, 181, -152, 136), (45, 182, -153, 138), (51, 180, -151, 136)])
    # Lumbar accordion folds and raised center zip.
    for j in range(5):
        y = 61 + 16*j
        body.blade("Leather", [
            ((-121, y+5, 94), (-121, y+15, 94)), ((-84, y, 127), (-84, y+13, 127)),
            ((0, y-4, 142), (0, y+10, 142)), ((84, y, 127), (84, y+13, 127)),
            ((121, y+5, 94), (121, y+15, 94)),
        ], (0, -5, -14))
    body.pipe("Carbon", [(0, 41, -151), (0, 155, -141), (0, 267, -155),
                         (0, 331, -157), (0, 407, -136), (0, 492, -101)], 7)
    # Faceted spine protector with a flush number field. The separate mesh is replaceable per slot.
    rows = []
    for y, width, z in [
        (121, 77, 135), (142, 95, 151), (173, 116, 164), (205, 132, 172),
        (223, 136, 172), (361, 139, 172), (381, 137, 172), (435, 120, 158.5),
        (459, 96, 139), (480, 74, 115), (488, 58, 94),
    ]:
        section = [(-1, -42), (-.97, -22), (-.92, -8), (-.84, 0), (0, 0),
                   (.84, 0), (.92, -8), (.97, -22), (1, -42), (.9, -68), (-.9, -68)]
        rows.append([(x*width, y, z+dz) for x, dz in section])
    body.grid("Carbon", rows, closed=True)
    bib.mark("07", lambda x, y: (x, 292+y, 175), 192, 138)
    body.mark("APEX", lambda x, y: (x, 407+y, 168 - .25*y), 182, 39)
    with body.pair():
        body.blade("Suit", [
            ((105, 49, 116), (168, 49, 54)), ((115, 119, 117), (171, 119, 48)),
            ((98, 177, 152), (175, 177, 52)), ((121, 234, 173), (185, 234, 60)),
            ((133, 302, 165), (207, 302, 59)), ((131, 371, 168), (227, 371, 53)),
            ((114, 428, 162), (235, 428, 37)), ((96, 452, 140), (209, 452, 28)),
            ((69, 481, 111), (169, 480, 19)), ((76, 499, 84), (119, 496, 28)),
        ], (-12, 0, -30))
        body.blade("Ivory", [
            ((114, 138, 133), (125, 145, 126)), ((121, 184, 140), (144, 184, 119)),
            ((147, 238, 143), (163, 237, 117)), ((165, 316, 130), (178, 318, 112)),
            ((156, 374, 146), (180, 380, 119)), ((133, 428, 150), (147, 429, 136)),
            ((105, 458, 136), (115, 460, 126)),
        ], (-6, 0, -12))
        body.pipe("Leather", [(115, 42, 107), (132, 120, 106), (111, 171, 155),
                              (127, 229, 170), (139, 301, 164), (137, 376, 164),
                              (118, 437, 158), (91, 468, 133)], 3.6)
        body.blade("Ivory", [
            ((4, 176, 166), (5, 183, 168)), ((47, 178, 168), (46, 189, 171)),
            ((93, 196, 173), (100, 205, 175)),
        ], (0, 0, -7))
        body.blade("Suit", [
            ((6, 149, 157), (7, 165, 165)), ((49, 158, 162), (50, 171, 167)),
            ((96, 184, 170), (100, 189, 172)),
        ], (0, 0, -7))


# Helmet stations specify crown width and independent jaw / nape depths.
SHELL = [
    (-151, 81, -130, 36), (-144, 103, -175, 70), (-132, 117, -199, 89),
    (-114, 130, -206, 111), (-90, 139, -202, 134), (-61, 146, -194, 154),
    (-36, 150, -184, 166), (-8, 151, -179, 174), (22, 151, -174, 175),
    (47, 148, -166, 170), (68, 145, -156, 162), (86, 139, -143, 150),
    (102, 131, -129, 136), (121, 117, -110, 118), (138, 99, -90, 99),
    (151, 78, -69, 77), (159, 54, -47, 55), (164, 33, -26, 35), (166, 13, -8, 17),
]


def shell_point(angle, y, lift=0):
    for a, b in zip(SHELL, SHELL[1:]):
        if a[0] <= y <= b[0]:
            t = (y-a[0]) / (b[0]-a[0])
            w, front, back = [lo + (hi-lo)*t for lo, hi in zip(a[1:], b[1:])]
            c, s = cos(radians(angle)), sin(radians(angle))
            return ((w+lift)*s*(1+.08*c*c), y + lift*max(0, y-88)/78,
                    (back+front)/2 + ((back-front)/2 + lift)*c*(1+.07*s*s))
    raise ValueError(f"Outside helmet section at {y}")


def helmet(head):
    head.grid("Paint", [[shell_point(i*9, row[0]) for i in range(40)] for row in SHELL], closed=True)
    leather(head, "Carbon", [(-156, 78, -121, 27), (-151, 100, -174, 55),
                             (-143, 114, -195, 74), (-132, 121, -206, 93)])
    # Curved shield, inset gasket and brow. Angle zero is the nape, 180 is the chin.
    for mat, lip, height in [("Cavity", 7, 7), ("Visor", 0, 12)]:
        rows = []
        for j in range(8):
            row = []
            for i in range(-14, 15):
                a = i*7
                t = abs(i)/14
                sill = -55 + 31*t**1.5 + 28*t**6 - lip
                brow = 62 + 22*sin(pi*t)**2 - 40*t**5 + lip
                row.append(shell_point(180+a, sill + (brow-sill)*j/7, height + 4*sin(pi*j/7)))
            rows.append(row)
        head.grid(mat, rows)

    def graphic(mat, bounds, lift, steps):
        head.grid(mat, [[shell_point(angle, low + (high-low)*i/steps, lift)
                         for angle, low, high in bounds] for i in range(steps + 1)])

    with head.pair():
        graphic("Carbon", [
            (0, -106, 82), (9, -102, 80), (18, -96, 75), (27, -88, 70),
            (36, -77, 63), (45, -67, 60), (54, -53, 65), (63, -43, 76),
            (72, -38, 86), (81, -39, 94), (90, -43, 100), (99, -52, 108),
            (108, -62, 107), (117, -72, 103), (126, -79, 93), (135, -85, 76),
        ], 3, 11)
        graphic("Ivory", [
            (0, -78, -63), (9, -74, -59), (18, -67, -52), (27, -56, -39),
            (36, -45, -21), (45, -35, -2), (54, -24, 12), (63, -16, 34),
            (72, -7, 55), (81, 43, 71), (90, 65, 86), (99, 91, 97),
        ], 6, 4)
        graphic("Paint", [
            (26, -26, -21), (36, -8, 8), (45, 10, 27), (54, 29, 46),
            (63, 48, 63), (72, 65, 78), (81, 82, 86),
        ], 6, 2)
        graphic("Ivory", [
            (62, -64, -56), (72, -80, -62), (81, -95, -70), (90, -104, -79),
            (99, -110, -88), (108, -113, -91), (117, -111, -96), (126, -106, -100),
        ], 3.5, 2)
        graphic("Carbon", [
            (81, -121, -112), (90, -131, -110), (99, -135, -115), (108, -136, -118),
            (117, -138, -118), (126, -140, -115), (135, -138, -105), (144, -135, -97),
            (153, -134, -88), (162, -133, -79), (171, -131, -73), (180, -130, -72),
        ], 4, 3)
        # A two-tone spine follows the top of the helmet, over the crown rather than through it.
        head.grid("Carbon", [
            [(8, 109, -127), (32, 109, -124)], [(7, 125, -112), (43, 123, -108)],
            [(6, 151, -80), (45, 148, -74)], [(5, 164, -44), (39, 160, -42)],
            [(5, 169, 0), (35, 165, 0)], [(5, 165, 45), (31, 162, 44)],
            [(6, 153, 81), (28, 152, 82)], [(7, 129, 116), (24, 128, 116)],
            [(8, 99, 146), (19, 99, 146)], [(9, 74, 163), (13, 74, 163)],
        ], reverse=True)
        head.pipe("Ivory", [(41, 116, -116), (48, 122, -107), (50, 146, -72),
                            (44, 159, -41), (40, 164, 0), (35, 162, 44), (32, 151, 80),
                            (28, 127, 116), (23, 98, 146), (17, 73, 163)], 4)
        head.blade("Carbon", [
            ((71, 116, -99), (94, 109, -98)), ((73, 136, -67), (105, 124, -65)),
            ((84, 144, -18), (110, 132, -17)), ((87, 139, 27), (105, 126, 27)),
            ((82, 127, 44), (102, 116, 44)),
        ], (0, -15, 0))
        head.pipe("Cavity", [(77, 120, -96), (92, 115, -92)], 4.6)
        head.pipe("Carbon", [shell_point(a, 65 + 22*sin(pi*(180-a)/98)**2 - 41*((180-a)/98)**5, 13)
                             for a in range(89, 181, 7)], 3.9)
        for mat, profile, sides in [
            ("Cavity", [(-13, 27), (-3, 29), (1, 27)], 16), ("Alloy", [(1, 23), (3, 21)], 16),
            ("Carbon", [(3, 16), (6, 14)], 12), ("Alloy", [(6, 6), (7, 6)], 6),
        ]:
            head.turn(mat, (161, 12, -15), (1, 0, -.05), profile, sides)
        head.pipe("Leather", [shell_point(a, -58 + 26*((180-a)/98)**1.5, 10)
                              for a in range(110, 181, 7)], 3)
        for i in range(3):
            y = -88 - 11*i
            head.pipe("Cavity", [(6, y, -208-i*2), (39, y-2, -203-i*2), (66, y-8, -193-i*2)], 3.7)
        head.blade("Cavity", [
            ((11, 45, 173), (14, 70, 174)), ((53, 48, 167), (60, 74, 162)),
            ((89, 55, 147), (101, 71, 130)), ((122, 64, 104), (128, 73, 87)),
        ], (0, 0, -22))
        for y in (51, 60):
            head.pipe("Alloy", [(21, y, 176), (53, y+2, 169), (82, y+6, 153)], 2.3)
    spoiler = symmetric([(0, 0), (.78, .1), (1, .55), (.94, .8), (.65, .92), (0, 1)])
    head.hull("Carbon", [
        (81, 131, 62, 89), (118, 120, 68, 99), (162, 97, 72, 96),
        (186, 72, 73, 87), (195, 43, 75, 82),
    ], spoiler)
    head.hull("Paint", [(118, 119, 84, 103), (154, 109, 87, 100),
                        (185, 83, 82, 94), (196, 57, 81, 88)], spoiler)
    graphic("Carbon", [(180+a, 71 + .012*a*a, 120 - .004*a*a) for a in range(-32, 33, 8)], 6, 4)
    head.mark("APEX", lambda x, y: shell_point(180+x*.4, 98+y, 10), 105, 27)
    # Split peak emblem, above the collar line in a full tuck.
    head.decal("Ivory", lambda x, y: shell_point(x*.35, y, 9), [
        [(-55, -9), (-12, 32), (1, 32), (-27, -9)],
        [(-19, -10), (9, 33), (19, 33), (49, -9), (13, 6)],
    ])


def segment(name, base, trim, depth, profile):
    """Station, radius, seam angles. IK scales X/Z by joint radius and Y by bone length."""
    part = Part(name)
    rows = []
    for y, r, start, end in profile:
        # A rolled seam at each edge of the inset, sharing vertices with the sleeve itself.
        section = [((start-3)*i/3, 0) for i in range(4)]
        section += [(start, -12)]
        section += [(start + (end-start)*i/6, 35 if i in (1, 5) else 45) for i in range(1, 6)]
        section += [(end, -12)]
        section += [(end+3 + (177-end)*i/3, 0) for i in range(4)]
        row = []
        for angle, lift in section:
            a = radians(angle)
            wave = (1 - (y/550)**2)*sin(3*a + .013*y)
            row.append(((r+lift)*sin(a), y + 11*wave, (r+lift)*cos(a)*depth))
        rows.append(row + [(-x, h, z) for x, h, z in row[-2:0:-1]])
    panels = [base]*4 + [trim]*6 + [base]*4
    part.grid(base, rows, closed=True, bands=panels + panels[::-1])
    return part


def rider():
    body = Part("Torso")
    bib = Part("BibNumber", "Torso")
    head = Part("Helmet")
    jacket(body, bib)
    helmet(head)
    upper = segment("UpperArm", "Suit", "Leather", 1.04, [
        (-534, 746, 75, 98), (-439, 958, 77, 102), (-355, 1000, 74, 106), (-236, 970, 62, 119),
        (-133, 948, 60, 132), (-65, 926, 58, 139), (42, 888, 48, 146), (113, 875, 39, 151),
        (161, 921, 31, 151), (189, 862, 32, 150), (236, 897, 44, 147), (302, 858, 51, 140),
        (368, 817, 63, 124), (456, 776, 76, 109), (537, 664, 78, 99),
    ])
    forearm = segment("Forearm", "Leather", "Suit", 1.03, [
        (-541, 814, 70, 96), (-450, 947, 64, 98), (-339, 1000, 42, 116), (-290, 961, 40, 128),
        (-235, 993, 35, 135), (-155, 974, 39, 137), (-63, 941, 54, 127), (33, 868, 79, 120),
        (114, 838, 92, 115), (167, 859, 97, 119), (231, 817, 92, 118), (323, 792, 82, 113),
        (456, 715, 72, 103), (533, 661, 73, 94),
    ])
    thigh = segment("Thigh", "Leather", "Suit", 1.08, [
        (-544, 825, 65, 89), (-447, 994, 58, 95), (-370, 1051, 42, 116), (-311, 1011, 40, 117),
        (-250, 1066, 42, 117), (-159, 1031, 48, 119), (-40, 992, 62, 129), (86, 946, 74, 132),
        (190, 868, 86, 133), (257, 846, 99, 128), (303, 878, 105, 126), (345, 825, 108, 125),
        (435, 802, 98, 116), (536, 742, 90, 109),
    ])
    shin = segment("Shin", "Leather", "Carbon", 1.12, [
        (-534, 815, 71, 104), (-401, 915, 67, 107), (-339, 980, 65, 109), (-283, 934, 60, 127),
        (-251, 956, 55, 135), (-201, 971, 43, 139), (-129, 983, 38, 130), (-57, 952, 44, 124),
        (66, 862, 49, 115), (122, 817, 57, 104), (217, 761, 68, 90), (327, 718, 71, 92),
        (536, 676, 78, 97),
    ])
    return body, bib, head, upper, forearm, thigh, shin
