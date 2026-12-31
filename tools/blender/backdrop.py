"""Horizon rings, ocean, sky dome and mist card for the mobile and desktop weather shaders."""

from math import cos, exp, pi, sin, tau, tanh
from random import Random

from stage import Stage


def ridge(name, radius, steps, levels, height, seed):
    # Integer angular frequencies close the horizon exactly, including in rear-view mirrors.
    part = Stage(name)
    rand = Random(seed)
    layers = [(hz, rand.uniform(-pi, pi), rand.uniform(-2, 2)) for hz in (8, 14, 28, 51, 81, 126)]
    coords = []
    for i in range(levels + 1):
        t = 1 - (1 - i / levels) ** 1.45
        for col in range(steps + 1):
            # Pack more vertices into the forward view than the small rear-view mirrors.
            q = col * 2 / steps - 1
            a = 1.75*q + (pi-1.75)*q**5
            slope = a + (1-t)*(.064*sin(5*a+1.2) + .021*sin(11*a))
            wash = sum(sin(slope*hz + phase + t*drift) / (j+1)
                       for j, (hz, phase, drift) in enumerate(layers))
            spur = abs(sin(79*slope+1.7*wash+4*t)) + .44*abs(sin(175*slope+wash))
            massif = max(0, 1-abs(a-.138-.08*(1-t))/.25, .7-abs(a+.72+.06*(1-t))/.22)
            fold = 7*sin(3*a) + 12*cos(7*a+1.35) + 6*sin(12*a)
            summit = height + fold + 14*wash + 67*massif + 5*(.9-spur)
            r = radius + 100*t + 13*wash + 4*spur
            if name == "Mesas":
                ledge = tanh(9*(cos(6*a)+.45*sin(14*a)-.04))
                summit = height + 31*ledge + fold*.48 + 4*wash - 3*spur
                r += 26 * tanh((t-.53)*15) - 11*exp(-90*(t-.93)**2)
            elif name == "Foothills":
                summit = height + .76*fold + 11*wash - 5*spur
            y = -55 + t*(summit+55)
            part.points.append((r*sin(a), y, -r*cos(a)))
            coords.append(((slope/tau+.5)*34, 1-t*2.6))
            if i and col:
                n = len(part.points)-1
                face = [n-steps-2, n-steps-1, n, n-1]
                part.faces.append((face, "Granite", [coords[v] for v in face], True))
    return part


def backdrop():
    dome = Stage("SkyDome")
    # Keep the cap away from the camera's poles to avoid zero-area triangles.
    dome.grid("Sky", [
        [(780*cos(b)*sin(tau*j/36),780*sin(b),-780*cos(b)*cos(tau*j/36)) for j in range(37)]
        for b in [(i/18-.5)*(pi-.002) for i in range(19)]
    ], reverse=True)
    ocean = Stage("Ocean")
    ocean.quad("Sea", [(-475,0,650),(475,0,650),(475,0,-650),(-475,0,-650)],
               [(0,1),(1,1),(1,0),(0,0)])
    mist = Stage("ValleyMist")
    mist.panel("Mist", 0,0,0, 1,1)
    return [dome, ocean, mist, ridge("Summits",436,628,9,65,991),
            ridge("Foothills",319,264,7,25,58), ridge("Mesas",334,332,9,65,314)]
