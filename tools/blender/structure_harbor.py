"""Neon Harbor: a shared wharf, the observation wheel and the ship-to-shore crane."""

from math import cos, sin, tau

from structure_mesh import CYAN, GLASS, IRON, IVORY, OCHRE, PINK, RED, SIGNAL, TEAL, WARM, ZINC, Structure, rectangle


def quay():
    p = Structure("Quay")
    p.box("444861", (0, -.13, 0), (30.79, 1.43, 16.64))
    p.box("8b7874", (0, .54, 0), (31.26, .33, 17.07))
    for k in (-1, 1):
        for x in (-13, -6.5, 0, 6.5, 13):
            p.drum(IRON, x, 6.85*k, [(-28, .84), (-2.07, .84), (-1.47, 1.15), (-.72, 1.15)], 8)
        for z in (-7, -.4, 7):
            p.box(IRON, (15*k, 1.18, z), (.6, 1.09, .6))
            p.box(OCHRE, (15*k, 1.77, z), (.82, .19, .82))
        p.box(IRON, (11.7*k, .99, 8.09), (7.47, .19, .23))
    for j in range(-7, 8):
        p.box(WARM, (j*2.07, .48, 8.58), (.71, .15, .14))
    return p


def wheel():
    frame = Structure("WheelFrame")
    rim = Structure("WheelRim")
    for k in (-1, 1):
        for x in (-7.08, 7.08):
            frame.box(TEAL, (x, 1.12, k*4.92), (2.71, 1.36, 2.17), .32)
            frame.bar(TEAL, (x, .98, 4.92*k), (0, 16.7, 2.42*k), .95, 1.04)
            frame.bar(CYAN, (x, 1.47, 5.51*k), (0, 16.7, 3*k), .14, .19)
        frame.bar(IRON, (-6.41, 2.85, 4.81*k), (6.41, 2.85, 4.81*k), .46)
        frame.turn(CYAN, (0, 16.7, 0), (0, 0, k), [(3.04, 1.37), (3.32, 1.31)])
        frame.turn(IRON, (0, 16.7, 0), (0, 0, k), [(3.21, .98), (3.46, .77)])
        rim.hoop(PINK, (0, 0, 1.5*k), 12.72, .216, upright=True, sides=48)
        rim.hoop(CYAN, (0, 0, 1.5*k), 11.57, .138, upright=True, sides=48)
        rim.hoop(TEAL, (0, 0, 1.48*k), 2.71, .38, upright=True)
    frame.turn(IRON, (0, 16.7, 0), (0, 0, 1), [(-3.17, 1.69), (3.17, 1.69)], 20)
    frame.turn(PINK, (0, 16.7, 0), (0, 0, 1), [(3.37, .55), (3.58, .55)])

    for j in range(16):
        a = j*tau/16
        x, y = 12.72*cos(a), 12.72*sin(a)
        rim.bar(IRON, (x, y, -1.72), (x, y, 1.72), .23)
        for k in (-1, 1):
            rim.bar(CYAN if j % 4 == 0 else TEAL, (0, 0, 1.26*k), (x, y, 1.5*k), .115)
            rim.bar(ZINC, (x, y, 1.5*k), (11.57*cos(a+.39), 11.57*sin(a+.39), 1.5*k), .095)
        rim.box(WARM, (x, y, 1.76), (.37, .37, .15))

    # One car is instanced at each pin. Its local origin is the suspension axis.
    pod = Structure("WheelPod")
    pod.bar(IRON, (0, 0, 0), (0, -.48, 0), .19)
    pod.box("ff737a", (0, -.43, 0), (2.01, .23, 2.32), .08)
    section = [(-2, 1.43, 1.75), (-1.69, 1.95, 2.24), (-1.45, 1.95, 2.24), (-.49, 1.88, 2.17)]
    pod.loft(IVORY, [[(x, y, -z) for x, z in rectangle(w, d, .24)] for y, w, d in section],
             belts=["f05063", IVORY, "2c7394"])
    for x in (-.58, .58):
        pod.box(IVORY, (x, -.97, 1.11), (.088, .93, .069))
    return frame, rim, pod


def crane():
    p = Structure("Crane")
    for k in (-1, 1):
        z = k*2.27
        for x in (-5.67, 5.67):
            p.box(IRON, (x, 1.28, z), (2.68, 1.41, 1.86), .24)
            p.bar(OCHRE, (x, 1.35, z), (0, 15.26, z), 1.1)
        p.bar(RED, (-4.58, 4.34, z), (4.58, 4.34, z), .51)
        p.bar(OCHRE, (-.9, 15.92, z), (.14, 30.09, z), .69)
        p.bar(OCHRE, (4.58, 16.22, z), (.14, 30.09, z), .56)
        p.bar(OCHRE, (-22.1, 15.13, z), (12.8, 15.13, z), .58)
        p.bar(OCHRE, (-22.1, 17.63, z), (12.8, 17.63, z), .69)
        for i in range(16):
            x = -22.1+i*2.18
            y = 15.13+2.5*(i % 2)
            p.bar(RED, (x, y, z), (x+2.18, 32.76-y, z), .28)
        for x in (-21.7, -12.44, 12.33):
            p.bar(IRON, (0, 29.86, z), (x, 17.64, z), .174)
        for i in range(5):
            y = 17.6+i*2.35
            xa, xb = -.78+i*.171, 4.15-(i+1)*.75
            p.bar(RED, (xa, y, z), (xb, y+2.35, z), .21)
    for x in (-21.84, -14, -7, 0, 7.54, 12.55):
        p.bar(IRON, (x, 15.12, -2.24), (x, 15.12, 2.24), .46)
    p.box(RED, (0, 30, 0), (1.8, .94, 5.59))
    p.box(SIGNAL, (0, 30.68, 0), (.52, .58, .52), .16)
    p.box(IRON, (-17.61, 14.17, 0), (6.72, 2.69, 3.7), .31)
    p.box(CYAN, (-17.61, 14.17, 1.91), (5.59, .14, .12))
    p.box(OCHRE, (-3.11, 18.93, 0), (4.76, 2.56, 5.36), .42)
    p.box(GLASS, (-3.11, 19.13, 0), (4.85, 1.39, 5.46), .22)
    p.box(WARM, (-3.11, 19.13, 2.74), (3.52, 1.14, .11))
    for x in (-4.26, -3.12, -1.98):
        p.box(IRON, (x, 19.13, 2.84), (.12, 1.33, .16))
    p.box(IRON, (8.17, 14.59, 0), (5.39, .82, 5.39))
    for x in (5.81, 10.54):
        for z in (-1.22, 1.22):
            p.bar(IRON, (x, 14.59, z), (x, 10.24, z), .123)
    p.box(OCHRE, (8.17, 10.16, 0), (7.17, .46, 3.36))
    for x, y, z, color in [(8.17, 8.41, 0, RED), (-10.91, 2.22, 3.39, TEAL),
                           (-10.91, 5.24, 3.39, OCHRE), (-10.91, 2.22, -.63, RED)]:
        p.box(color, (x, y, z), (7.33, 3.02, 3.43))
        for j in range(10):
            p.box(color, (x-3.21+.71*j, y, z+1.73), (.24, 2.71, .15))
        p.box(IVORY, (x+2.38, y+.85, z+1.83), (1.36, .44, .08))
    return p
