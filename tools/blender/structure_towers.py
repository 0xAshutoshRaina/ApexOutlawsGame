"""Forestry, high pass and canyon landmarks. Roofs and tank shells share their towers."""

from math import cos, sin, tau

from structure_mesh import GLASS, IRON, IVORY, OCHRE, RED, SIGNAL, TEAL, WARM, ZINC, Structure, rectangle


def trestle(p, height, half, legs, braces):
    def corner(i, j):
        s = half * (1 - .082*j)
        return (s if i % 4 < 2 else -s, height*j/3, s if i % 4 in (1, 2) else -s)

    for i in range(4):
        x, _, z = corner(i, 0)
        p.box("817971", (x, -1.19, z), (.97, 3.77, .97))
        p.bar(legs, corner(i, 0), corner(i, 3), .44)
        for j in range(3):
            p.bar(braces, corner(i, j), corner(i+1, j+1), .135)
            p.bar(braces, corner(i+1, j), corner(i, j+1), .135)
            p.bar(legs, corner(i, j+1), corner(i+1, j+1), .24)


def lookout():
    p = Structure("Lookout")
    wood = "925238"
    trestle(p, 13.35, 2.94, wood, "b57244")
    for floor in range(3):
        side = 1 if floor % 2 == 0 else -1
        y = floor*4.45
        p.box(wood, (-side*2.26, y+.04, 3.47), (1.2, .28, 1.38))
        p.bar(wood, (-side*2.24, y, 3.47), (side*2.24, y+4.45, 3.47), 1.17, .29)
        p.bar(IRON, (-side*2.24, y+1.11, 4.05), (side*2.24, y+5.56, 4.05), .094)
        for j in range(5):
            x = side*(1.12*j-2.24)
            p.bar(IRON, (x, y+j*1.1125, 4.05), (x, y+j*1.1125+1.11, 4.05), .069)
        for j in range(12):
            p.box("d29159", (side*(.372*j-2.05), y+.371*j+.36, 3.47), (.42, .09, 1.19))

    p.box(wood, (0, 13.43, 0), (8.14, .44, 8.4))
    p.box(TEAL, (0, 14.27, 0), (5.78, 1.3, 5.78))
    p.box(IVORY, (0, 14.95, 0), (5.93, .16, 5.93))
    p.box(GLASS, (0, 15.89, 0), (5.69, 1.8, 5.69))
    for k in (-1, 1):
        p.box(WARM, (.57*k, 15.83, 2.86*k), (1.09, 1.61, .06))
        p.box(WARM, (2.86*k, 15.83, -1.71*k), (.06, 1.61, 1.07))
        p.box(IRON, (0, 14.82, 3.91*k), (7.85, .095, .092))
        p.box(IRON, (3.91*k, 14.82, 0), (.092, .095, 7.85))
        for j in range(6):
            x = (j-2.5)*1.145
            p.box(wood, (x, 15.85, 2.86*k), (.13, 1.91, .17))
            p.box(wood, (2.86*k, 15.85, x), (.17, 1.91, .13))
            p.box(IRON, (k*(j-3)*1.303, 14.2, 3.91*k), (.082, 1.26, .082))
            p.box(IRON, (3.91*k, 14.2, -k*(j-3)*1.303), (.082, 1.26, .082))

    fire = Structure("FireRoof")
    fire.box(wood, (0, 16.84, 0), (8.6, .23, 8.6))
    fire.loft("27675b", [[(w*x, y, w*z) for x, z in [(-1, 1), (1, 1), (1, -1), (-1, -1)]]
                         for y, w in [(16.92, 4.4), (19.35, .5)]])
    fire.box(IRON, (0, 19.43, 0), (1.36, .22, 1.36))
    fire.bar(IRON, (0, 19.5, 0), (0, 22.94, 0), .137)
    fire.box(SIGNAL, (0, 23, 0), (.27, .35, .27))
    fire.loft(RED, [[(0, 22.54, z), (0, 21.25, z), (2.66, 21.5, z)] for z in (-.06, .06)])

    snow = Structure("SnowRoof")
    snow.loft(RED, [[(-4.16, 16.75, z), (4.16, 16.75, z), (0, 19.83, z)] for z in (-3.13, 3.13)])
    for k in (-1, 1):
        snow.bar(IRON, (0, 19.86, 0), (4.6*k, 16.49, 0), 8.3, .35)
        snow.bar("eef6ff", (0, 20.19, 0), (4.72*k, 16.74, 0), 8.59, .41)
    snow.box("f4f9ff", (0, 20.11, 0), (.45, .43, 8.66), .12)
    snow.box(IVORY, (0, 18.12, 3.15), (2.21, .62, .08))
    snow.box(IVORY, (0, 18.12, 3.16), (.62, 2.15, .1))
    snow.bar(IRON, (1.85, 18.24, 0), (1.85, 22.89, 0), .14)
    for i in range(3):
        snow.box(IRON, (1.85, 21.4+i*.49, 0), (2.23-.44*i, .093, .11))
    snow.box(SIGNAL, (1.85, 22.97, 0), (.32, .32, .32))
    return p, fire, snow


def water_towers():
    p = Structure("TankFrame")
    trestle(p, 10.56, 3.22, IRON, ZINC)
    p.drum(IRON, 0, 0, [(8.96, .63), (10.7, 3.98), (11.08, 3.98)])
    p.drum("644c45", 0, 0, [(-3, .39), (9.13, .39)], 8)
    for x in (2.17, 3.02):
        p.bar(IRON, (x, -.46, 3.63), (x, 18.13, 3.63), .116)
    for j in range(30):
        p.bar(ZINC, (2.13, j*.61, 3.63), (3.06, j*.61, 3.63), .082)
    for y in (3.1, 6.7, 10.45, 14.14, 17.46):
        p.box(IRON, (2.6, y, 3.1), (.96, .14, 1.14))

    cedar = Structure("CedarTank")
    staves = ["a45333", "91462e", "ba6b3c", "ac5c39", "cd814c"]
    cedar.loft(staves[0], [[(3.81*cos(i*tau/30), y, -3.81*sin(i*tau/30)) for i in range(30)]
                           for y in (11.05, 17.65)], bands=staves*6)
    for y in (11.26, 12.47, 16.29, 17.42):
        cedar.drum(IRON, 0, 0, [(y-.094, 3.89), (y+.094, 3.89)], 20)
    cedar.drum(TEAL, 0, 0, [(17.61, 4.23), (17.94, 4.23), (20.42, .58)])
    cedar.drum(IRON, 0, 0, [(20.31, .65), (20.91, .65), (21.11, .88)], 8)
    cedar.box(IVORY, (0, 14.38, 3.77), (2.76, 3.12, .24), .48)
    tree = [(-.2, -1.31), (.2, -1.31), (.2, -.83), (1.05, -.83), (.51, .04), (.76, .04),
            (0, 1.29), (-.76, .04), (-.51, .04), (-1.05, -.83), (-.2, -.83)]
    cedar.decal(TEAL, lambda x, y: (x, y+14.38, 3.92), [tree])

    tank = Structure("CanyonTank")
    profile = [(11, 3.53), (11.46, 3.85), (13.13, 3.85), (15.91, 3.85), (17.48, 3.85), (17.88, 3.6)]
    tank.loft(RED, [[(r*cos(i*tau/24), y, -r*sin(i*tau/24)) for i in range(24)] for y, r in profile],
              smooth=True, belts=[IRON, RED, IVORY, RED, IRON])
    tank.mark("07", lambda x, y: (x, y+14.53, 3.92-.115*x*x), 2.83, 1.99, IRON)
    tank.drum(ZINC, 0, 0, [(17.76, 4.19), (17.97, 4.19), (19.03, 1.1)])
    tank.drum(OCHRE, 0, 0, [(19, .93), (19.7, .93), (19.83, 1.24)], 12)
    tank.pipe(IRON, [(-3, 16.39, 1.89), (-3.68, 16.39, 1.89), (-4.32, 15.8, 1.89),
                     (-4.32, 1.23, 1.89), (-3.97, .69, 1.89), (-2.32, .69, 1.89)], .18)
    return p, cedar, tank


def cable_lift():
    lift = Structure("CableLift")
    for k in (-1, 1):
        x = k*23.52
        lift.drum("6c7680", x, 0, [(-9, 1.45), (1.58, 1.45), (2.1, .98)], 8)
        lift.drum(ZINC, x, 0, [(2, .94), (16.58, .52)], 10)
        lift.drum(RED, x, 0, [(2, .97), (4.14, .91)], 10)
        lift.box(RED, (x, 17.29, 0), (1.6, .76, 7.98), .15)
        lift.box("eef6ff", (x, 17.74, 0), (1.86, .21, 8.17))
        for side in (-1, 1):
            lift.bar(IRON, (x, 12.86, 0), (x, 16.99, 3.56*side), .25)
            lift.turn(IRON, (x, 16.87, side*2.7), (0, 0, 1), [(-.39, .51), (.39, .51)], 8)
            lift.box(WARM, (x, 17.23, side*4), (1.05, .21, .082))
        # The centreline and the carrier grips use the same parabola in landmarks.js.
        cable = [(i/2, 11.8+.009*(i/2)**2, k*2.7) for i in range(-50, 51, 5)]
        lift.pipe(IRON, cable, .075, 5)

    car = Structure("CableCar")
    car.box(IRON, (0, 0, 0), (1.1, .26, .41), .085)
    car.bar(IRON, (-.25, -.09, 0), (.09, -1.32, 0), .21)
    car.box(IVORY, (0, -1.31, 0), (3.51, .27, 2.59), .12)
    sections = [(-3.82, 2.7, 2.03), (-3.49, 3.26, 2.4), (-2.99, 3.32, 2.42),
                (-2.81, 3.32, 2.42), (-1.53, 3.15, 2.26), (-1.37, 3.15, 2.26)]
    car.loft(RED, [[(u, y, -v) for u, v in rectangle(w, d, .26)] for y, w, d in sections],
             belts=[IRON, RED, IVORY, GLASS, RED])
    for k in (-1, 1):
        for x in (-1.32, 0, 1.32):
            car.bar(IRON, (x, -2.86, k*1.21), (x, -1.47, k*1.13), .085)
        car.box(RED, (k*1.62, -2.19, 0), (.13, 1.41, .13))
        car.box(WARM, (k*1.14, -3.26, 1.22), (.32, .113, .085))
    return lift, car
