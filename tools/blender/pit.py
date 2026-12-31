"""VXR workshop. The circular inspection stand is a separate rotating assembly."""

from math import cos, sin, tau

from stage import Stage


def turntable():
    deck = Stage("Turntable")
    deck.turn("Machined", (0,0,0), (0,1,0),
              [(-.154,1.568),(-.1,1.568),(-.036,1.542),(-.008,1.512),(0,1.482)], 88)
    for radius, width, finish in [(1.488,.022,"SignalRed"),(1.439,.006,"Ice"),(1.389,.013,"Gunmetal"),
                                   (1.212,.014,"Steel"),(1.162,.028,"Cable"),(1.124,.009,"Steel")]:
        deck.ring(finish, (0,.002,0),radius,width,88)
    for i in range(60):
        a = tau*i/60
        index = i%5==0
        deck.box("Ice" if index else "Steel", (1.3*sin(a),.0024,1.3*cos(a)),
                 (.018,.004,.122 if index else .046), a)
        if index:
            deck.turn("Gunmetal",(1.074*sin(a),.002,1.074*cos(a)), (0,1,0), [(0,.026),(.004,.022)], 6)
    return deck


def workshop():
    room = Stage("MotorLab")
    room.box("Floor", (0,-.23,0), (22,.15,16))
    room.box("Gunmetal", (0,2.12,-3.43), (20,4.75,.27))
    for i in range(-8, 6):
        x = 1.19*i
        room.box("Lacquer", (x,1.912,-3.24), (1.17,4.16,.144))
        for y in (.088,1.89,2.96):
            room.box("Cable", (x,y,-3.155), (1.17,.034,.033))
        for y in (.19,1.996,2.861):
            for dx in (-.508,.508):
                room.turn("Steel",(x+dx,y,-3.16),(0,0,1),[(0,.022),(.019,.015)],6)
    for y in (.008,2.335):
        room.box("Gunmetal",(0,y,-3.117),(19,.134,.191))
        room.box("SignalRed" if y<1 else "Ice",(0,y,-3.014),(19,.031,.022))
    for k in (-1,1):
        x = k*2.61
        room.box("Cable",(x,1.11,-3.116),(.238,2.396,.177))
        room.box("SignalRed",(x,1.11,-3.018),(.037,2.336,.025))
        for y in (.146,.217,.288,2.032,2.103,2.174):
            room.box("Steel",(x,y,-2.998),(.212,.024,.03))
        room.box("Gunmetal",(k*1.74,2.79,-1.14),(.28,.11,4.29))
        room.box("Ice",(k*1.74,2.722,-1.14),(.216,.038,4.24))
        for z in (-1.17,.14,1.45,2.76):
            room.box("Machined",(k*2.18,-.147,z),(.297,.015,1.286))
            for j in range(11):
                room.box("Cable",(k*2.18,-.136,z+.107*(j-5)),(.219,.009,.043))
    # A perforated shutter, service bench and illuminated inspection channel.
    for j in range(22):
        room.box("Machined",(-3.794,.054+j*.104,-3.1),(1.98,.09,.117))
    for k in (-1,1):
        x = k*1.88
        room.box("ToolRed",(x,.41,-2.582),(.956,.891,.668))
        room.box("Cable",(x,.882,-2.573),(1.02,.068,.725))
        room.box("Steel",(x,.917,-2.569),(.996,.013,.701))
        for j in range(5):
            y = .093+j*.158
            room.box("Gunmetal",(x,y,-2.235),(.831,.138,.046))
            room.box("Steel",(x,y+.041,-2.2),(.701,.016,.044))
        for z in (-2.85,-2.36):
            for dx in (-.342,.342):
                room.turn("Cable",(x+dx,-.073,z),(1,0,0),[(-.045,.074),(.045,.074)],9)
        room.box("Gunmetal",(x,1.532,-3.116),(1.047,1.019,.152))
        for j in range(6):
            xx = x-.356+j*.14
            top = 1.884-.028*j
            room.turn("Alloy",(xx,top,-3.004),(0,0,1),[(0,.05),(.03,.05)],10)
            room.turn("Cable",(xx,top,-2.969),(0,0,1),[(0,.032),(.007,.031)],6)
            room.box("Steel",(xx,top-.224,-2.988),(.041,.386,.022))
            room.box("ToolRed",(xx,top-.425,-2.985),(.065,.167,.051))
        room.box("Ice",(x,2.014,-3.012),(.946,.022,.122))
    room.panel("ShopMark",0,1.65,-3.077,1.61,.395)
    for i in range(4):
        y = .019+i*.241
        room.turn("Tyre",(-2.432,y,-1.426),(0,1,0),
                  [(-.125,.31),(-.083,.36),(.079,.36),(.119,.31)],24)
        room.turn("Cable",(-2.432,y,-1.426),(0,1,0),[(-.016,.364),(.017,.364)],24)
    return [room, turntable()]
