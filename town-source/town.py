import sys, os, json, math, random, time, struct, gzip
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy, numpy as np
from mathutils import Matrix, Vector
import kit; from kit import *
A = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
SIZE = int(A[0]) if A else 2048; SAMPLES = int(A[1]) if len(A) > 1 else 24; OUT = A[2] if len(A) > 2 else os.path.join(HERE, 'out')
os.makedirs(OUT, exist_ok=True); R = random.Random(7); t0 = time.time()
L = json.load(open(os.path.join(HERE, 'letters.json'), encoding='utf-8'))
for k, v in dict(white='#fff8ec', brick='#c8683f', rose='#dc8b6c', sand='#e8b98a', rust='#b4542f', clay='#d47b4b', stone='#c9bfae', stone2='#a9a59d',
    wood='#7a4527', dark='#4a2c1f', teal='#1c7d7b', blue='#2b5fb4', green='#2f8a57', red='#d8392f', yellow='#f8b62d', pink='#ee7d9c', sky='#59b4d9',
    glass='#2d4a5c', pave='#ead7bd', earth='#e6c79f', leaf='#4d9a4a', leaf2='#79b34a', trunk='#9a6b45', gold='#f2b632', steel='#b9c0c6', ink='#22283a',
    grass='#7cbc57', orange='#f2762e', cream='#fbe6c4', hill1='#cfa67f', hill2='#b9b08c', hill3='#a9b7a6', cobalt='#2745a8', meat='#a8562e', meat2='#c9783f', lilac='#8f7fd1', roof='#eccfa6', mint='#9fd3b4', mint2='#c3e4cc', blush='#f0a398', blush2='#f6c0b2', aqua='#8fc6dc', aqua2='#b9dfe9', butter='#f7ce74', butter2='#fbe1a4', plum='#c79ad0', plum2='#dfc0e2').items(): pal(k, v)
GLASSC = ['red', 'yellow', 'green', 'sky', 'pink', 'orange', 'blue', 'lilac']
info = dict(houses=[], anchors={})

# ------------------------------------------------------------------ facade details
def window(x, z, w, h, col='white', shut='wood', seed=0, sill=True, box_=False, rich=True):
    r = random.Random(seed); W = w/2; g = .17
    o = arch(w + 2*g, h + .02, 10, x, z - g*.6); i = arch(w, h, 10, x, z)
    plate(arch(w, h, 10, x, z), .02, .01, 'white', sides=False)
    frame(o, i, 0, .16, col)
    zt = z + h
    # qamariya: a fan of coloured glass set in white plaster
    n = 5 if w > .9 else 4; cs = [GLASSC[(seed + k*(1 + seed % 3)) % len(GLASSC)] for k in range(3)]
    for k in range(n):
        a0, a1 = math.pi*(k + .1)/n, math.pi*(k + .9)/n; am = (a0 + a1)/2
        plate([(x + W*f*math.cos(a), zt + .05 + W*f*math.sin(a)) for f, a in ((.42, a0), (.86, a0), (.92, am), (.86, a1), (.42, a1))], .04, .01, cs[k % 2], GLASS, sides=False)
    plate([(x + W*.3*math.cos(math.pi*k/6), zt + .05 + W*.3*math.sin(math.pi*k/6)) for k in range(7)], .04, .01, cs[2], GLASS, sides=False)
    # lower part: two glass leaves in a wooden frame
    for s in (-1, 1):
        a, b = sorted((x + s*.05, x + s*(W - .06)))
        if box_: continue
        plate(rect(a, b, z + .04, zt - .06), .03, .02, shut, sides=False)
        m = (z + .04 + zt - .06)/2
        plate(rect(a + .07, b - .07, z + .12, m - .03), .05, .015, 'glass', GLASS, sides=False)
        plate(rect(a + .07, b - .07, m + .03, zt - .14), .05, .015, 'glass', GLASS, sides=False)
    if box_:   # mashrabiya: carved wooden bay
        box(x - W - .1, x + W + .1, -.62, 0, z - .1, zt - .02, shut, bottom=True, top='white')
        nx = 4
        for k in range(nx):
            for q in range(3):
                a = x - W + (2*W)*(k + .5)/nx; b = z + .12 + (h - .3)*(q + .5)/3; s = .17
                plate([(a, b - s), (a + s*.8, b), (a, b + s), (a - s*.8, b)], .62, .02, 'cream', sides=False)
    elif sill:
        box(x - W - g, x + W + g, -.26, 0, z - g*1.5, z - g*.5, col, bottom=True)
        if rich and seed % 4 == 0:
            for k in range(3): ball(x + (k - 1)*w*.3, -.24, z + .1, .16, ('red', 'pink', 'leaf')[(k + seed) % 3], 7, 4)

def frieze(x0, x1, z, h, kind, col='white'):
    W = x1 - x0; y = .05
    if kind == 'zig':
        n = max(3, round(W/(h*1.15))); s = W/n; t = h*.3; up, lo = [], []
        for k in range(2*n + 1):
            zz = z + (h - t if k % 2 else 0); up.append((x0 + k*s/2, -y, zz + t)); lo.append((x0 + k*s/2, -y, zz))
        grid([lo, up], col, face=(0, -1, 0))
    elif kind == 'dia':
        n = max(3, round(W/(h*1.25))); s = W/n
        for k in range(n):
            c = x0 + (k + .5)*s; q = h/2
            plate([(c, z), (c + q*.9, z + q), (c, z + h), (c - q*.9, z + q)], y - .01, .01, col, sides=False)
    elif kind == 'dent':
        n = max(4, round(W/(h*.9))); s = W/n
        for k in range(n):
            c = x0 + (k + .5)*s
            plate([(c - s*.38, z), (c + s*.38, z), (c, z + h)], y - .01, .01, col, sides=False)
    elif kind == 'cross':
        n = max(3, round(W/(h*1.3))); s = W/n; q = h/2; t = h*.16
        for k in range(n):
            c = x0 + (k + .5)*s
            for sg in (-1, 1): plate([(c - q, z + q - sg*q + sg*0), (c - q + t*1.6, z + q - sg*q), (c + q, z + q + sg*q), (c + q - t*1.6, z + q + sg*q)], y - .01, .01, col, sides=False)
    else:
        plate(rect(x0, x1, z + h*.3, z + h*.7), y - .01, .01, col, sides=False)

def door(x, w, h, col, seed=0):
    g = .3; o = arch(w + 2*g, h, 12, x, 0); i = arch(w, h, 12, x, 0)
    frame(o, i, 0, .28, 'white'); plate(i, .02, .02, col, sides=False)
    for s in (-1, 1):
        a, b = sorted((x + s*.06, x + s*(w/2 - .1)))
        for q in range(3): plate(rect(a + .06, b - .06, .15 + q*h/3, .02 + (q + 1)*h/3), .05, .05, 'wood' if col != 'wood' else 'clay')
        ball(x + s*.16, -.16, h*.5, .08, 'gold', 7, 4)
    n = 6
    for k in range(n):
        a0, a1 = math.pi*(k + .1)/n, math.pi*(k + .9)/n
        plate([(x + w/2*f*math.cos(a), h + .06 + w/2*f*math.sin(a)) for f, a in ((.35, a0), (.88, a0), (.88, a1), (.35, a1))], .05, .02, GLASSC[(k*2 + seed) % 8], GLASS, sides=False)
    box(x - w/2 - .5, x + w/2 + .5, -1.0, 0, 0, .16, 'stone'); box(x - w/2 - .3, x + w/2 + .3, -.6, 0, .16, .32, 'stone')

def crenel(w, d, z, col='white', back=True):
    hw, hd = w/2, d/2
    for k, (rot, W, D) in enumerate(((0, w, hd), (90, d, hw), (-90, d, hw), (180, w, hd))):
        if k == 3 and not back: continue
        with at(rot=math.radians(rot)):
            with at(0, -D, 0):
                n = max(3, round(W/1.15)); s = W/n
                for j in range(n):
                    c = -W/2 + (j + .5)*s; q = s*.42
                    o = [(c - q, z), (c + q, z), (c + q, z + .28), (c + q*.55, z + .28), (c + q*.55, z + .55), (c, z + .85), (c - q*.55, z + .55), (c - q*.55, z + .28), (c - q, z + .28)]
                    plate(o, -.28, .28, col); poly([(x, 0.28, zz) for x, zz in o], (0, 1, 0), col)

def house(name, x, y, rot, w, d, floors, wall, seed=0, door_=None, base=3.6, fh=3.1, bays=3, shop=False, kinds=None, detail=2, mafraj=True, step=.14, dw=1.5, sidebays=2, mash=False):
    r = random.Random(seed); kinds = kinds or r.sample(['zig', 'dia', 'dent', 'cross'], 4)
    with at(x, y, 0, rot):
        rbox(w, d, 0, base, 'stone', STONE, r=.3, top=False)
        z = base
        for f in range(floors):
            ww, dd = w - step*2*(f + .5), d - step*2*(f + .5)
            rbox(ww + .34, dd + .34, z - .12, z + .14, 'white', r=.32, bottom=True)
            rbox(ww, dd, z + .14, z + fh, wall if isinstance(wall, str) else wall[f % len(wall)], BRICK, r=.26, top=False)
            for face, (rt, W, D, nb) in enumerate(((0, ww, dd/2, bays), (90, dd, ww/2, sidebays), (-90, dd, ww/2, sidebays))):
                if detail == 1 and face and f % 2: continue
                with at(rot=math.radians(rt)):
                    with at(0, -D, 0):
                        big = f == floors - 1
                        s = (W - .9)/nb; wh = 1.25 if not big else 1.35; ww_ = min(s*.56, 1.35 if not big else 1.6)
                        for b in range(nb):
                            cx = -W/2 + .45 + s*(b + .5)
                            window(cx, z + .62, ww_, wh, seed=seed*31 + f*7 + b*3 + face*11, shut=('wood', 'teal', 'dark', 'blue', 'green')[(seed + (f == 1)) % 5], box_=mash and face == 0 and f in (1, 2) and b == nb//2, rich=detail > 1)
                            if detail > 1 and b and f % 2 == 0:
                                xx = cx - s/2; plate([(xx, z + 1.0), (xx + .2, z + 1.35), (xx, z + 1.7), (xx - .2, z + 1.35)], .03, .02, 'white', sides=False)
                        frieze(-W/2 + .32, W/2 - .32, z + fh - .2 - (.42 if detail > 1 else .3), .4 if detail > 1 else .28, kinds[f % 4])
            z += fh
        ww, dd = w - step*2*floors, d - step*2*floors
        rbox(ww + .5, dd + .5, z - .1, z + .3, 'white', r=.34, top=False, bottom=True)
        poly([(px, py, z + .22) for px, py in rrect(ww + .4, dd + .4, .3)], (0, 0, 1), 'roof')
        crenel(ww + .44, dd + .44, z + .3, back=detail > 1)
        top = z + .22
        if mafraj:
            mw, md = ww*.6, dd*.56
            with at((ww - mw)/2*(-.45 if seed % 2 else .45), dd*.12, 0):
                rbox(mw, md, top, top + 2.7, wall if isinstance(wall, str) else wall[0], BRICK, r=.2, top=False)
                for face, (rt, W, D) in enumerate(((0, mw, md/2), (90, md, mw/2), (-90, md, mw/2))):
                    with at(rot=math.radians(rt)):
                        with at(0, -D, 0):
                            nb = 2 if W > 3.6 else 1
                            for b in range(nb): window(-W/2 + W*(b + .5)/nb, top + .5, min(1.5, W/nb*.62), 1.05, seed=seed*17 + b + face*5, shut='wood', sill=False)
                rbox(mw + .36, md + .36, top + 2.6, top + 2.95, 'white', r=.26, topcol='roof', bottom=True)
                crenel(mw + .3, md + .3, top + 2.95, back=False)
            top += 3.8
        if not shop:
            with at(0, -d/2, 0):
                door(0 if bays % 2 else w*.0, dw, 1.9, door_ or r.choice(['teal', 'blue', 'green', 'wood', 'red']), seed)
                for s in (-1, 1): window(s*w*.32, 1.35, .8, .8, seed=seed + 5 + s, shut='wood', rich=False)
        info['houses'].append(dict(name=name, x=x, y=y, rot=rot, w=w, d=d, h=round(top, 2)))
    return top

def shopfront(w, d, col, col2, sign, h=2.7):
    """open ground floor with a counter and a striped awning"""
    with at(0, -d/2, 0):
        W = w*.74; i = rect(-W/2, W/2, .1, h); o = rect(-W/2 - .28, W/2 + .28, 0, h + .28)
        frame(o, i, 0, .24, 'white'); plate(i, .01, .01, 'dark', sides=False)
        box(-W/2 + .1, W/2 - .1, -.75, -.05, 0, 1.0, col, top='cream')
        for k in range(5): plate(rect(-W/2 + .25 + k*(W - .4)/5, -W/2 + .05 + (k + 1)*(W - .4)/5, .15, .85), .75, .04, 'cream')
        n = 9; s = (W + .9)/n
        for k in range(n):
            a = -W/2 - .45 + k*s; c = col if k % 2 == 0 else 'white'
            grid([[(a, -.1, h + .55), (a + s, -.1, h + .55)], [(a, -1.0, h + .28), (a + s, -1.0, h + .28)], [(a, -1.75, h - .12), (a + s, -1.75, h - .12)]], c, face=(0, -.3, 1))
            grid([[(a, -.1, h + .5), (a + s, -.1, h + .5)], [(a, -1.73, h - .17), (a + s, -1.73, h - .17)]], c, face=(0, .3, -1))
            plate([(a, h - .45), (a + s/2, h - .56), (a + s, h - .45), (a + s, h - .1), (a, h - .1)], 1.74, .03, c, sides=False)

# ------------------------------------------------------------------ props
def palm(x, y, h=8, seed=0, lean=.6):
    r = random.Random(seed); a = r.uniform(0, 6.28)
    pth = [(x + math.cos(a)*lean*(t/6)**2, y + math.sin(a)*lean*(t/6)**2, h*t/6) for t in range(7)]
    tube(pth, [.34, .25, .22, .2, .19, .2, .26], 'trunk', 8)
    tx, ty, tz = pth[-1]
    for t in range(1, 12):
        p = h*t/12; q = lean*(p/h)**2; lathe([(.27, 0), (.31, .12), (.22, .2)], 'trunk', 8, x=x + math.cos(a)*q, y=y + math.sin(a)*q, z=p, cap=False)
    n = 15
    for k in range(n):
        b = k*2.39996 + r.uniform(-.1, .1); up = 1.25 - 1.5*(k/n); ln = r.uniform(2.7, 3.5); rows = []
        ca, sa = math.cos(b), math.sin(b); px, py, pz = tx, ty, tz + .1; ang = up
        for t in range(7):
            f = t/6; wd = .62*math.sin(math.pi*min(1, f*.86 + .12)) + .04; dr = -.26*wd/.6
            rows.append([(px - sa*wd, py + ca*wd, pz + dr), (px, py, pz), (px + sa*wd, py - ca*wd, pz + dr)])
            px += ca*math.cos(ang)*ln/6; py += sa*math.cos(ang)*ln/6; pz += math.sin(ang)*ln/6; ang = max(-1.28, ang - .36)  # never past vertical, or the leaf turns inside out
        c = 'leaf' if k % 2 else 'leaf2'
        grid(rows, c, LEAF, face=(0, 0, 1)); grid([[(q[0], q[1], q[2] - .02) for q in rw] for rw in rows], c, LEAF, face=(0, 0, -1))
    for k in range(5):
        b = k*1.3; ball(tx + .35*math.cos(b), ty + .35*math.sin(b), tz - .25, .2, 'orange', 7, 5)

def pot(x, y, s=1, c='clay', seed=0):
    lathe([(.24, 0), (.4, .3), (.42, .5), (.34, .62), (.38, .7)], c, 12, x=x, y=y, z=0)
    r = random.Random(seed)
    for k in range(7):
        a = k*2.4; q = .26*math.sqrt(k/7); ball(x + q*math.cos(a)*1.6, y + q*math.sin(a)*1.6, .95 + .3*(1 - k/7) + r.uniform(0, .1), .26, ('leaf', 'leaf2', 'leaf')[k % 3], 7, 5, LEAF)
    for k in range(5):
        a = k*1.26 + seed; ball(x + .42*math.cos(a), y + .42*math.sin(a), 1.12 + .1*(k % 2), .1, ('pink', 'red', 'yellow', 'white')[seed % 4], 6, 4)

def lantern(x, y, z, c, s=1):
    lathe([(.02, .0), (.16*s, .06), (.24*s, .26*s), (.24*s, .42*s), (.1*s, .6*s), (.02, .7*s)], c, 8, GLASS, x, y, z - .7*s, cap=False)
    lathe([(.12*s, .55*s), (.12*s, .62*s), (.03, .78*s)], 'gold', 8, x=x, y=y, z=z - .7*s, cap=False)

def string(a, b, sag=1.2, n=9, seed=0):
    a, b = Vector(a), Vector(b); pts = []
    for i in range(17):
        t = i/16; p = a.lerp(b, t); p.z -= sag*4*t*(1 - t); pts.append(p)
    tube(pts, .03, 'dark', 4)
    for k in range(1, n + 1):
        t = k/(n + 1); p = a.lerp(b, t); p.z -= sag*4*t*(1 - t); lantern(p.x, p.y, p.z, GLASSC[(k + seed) % 8], 1.05)

def lamp(x, y):
    lathe([(.3, 0), (.3, .15), (.12, .3), (.08, .5), (.07, 3.6)], 'ink', 10, x=x, y=y); lantern(x, y, 4.35, 'yellow', 1.2)

def crate(x, y, z, fruit, rot=0, w=1.0, d=.75):
    with at(x, y, z, rot):
        box(-w/2, w/2, -d/2, d/2, 0, .34, 'trunk')
        for i in range(5):
            for j in range(3): ball(-w/2 + .12 + i*(w - .24)/4, -d/2 + .14 + j*(d - .28)/2, .4 + .04*((i + j) % 2), .12, fruit, 7, 5)

def cat(x, y, rot, c='orange', z=0):
    with at(x, y, z, rot):
        lathe([(.02, 0), (.24, .03), (.27, .22), (.2, .46), (.12, .6)], c, 10, cap=False); ball(0, -.06, .72, .19, c, 10, 7)
        for s in (-1, 1):
            grid([[(s*.06, -.06, .84), (s*.18, -.06, .82)], [(s*.13, -.05, 1.02), (s*.13, -.05, 1.02)]], c, face=(0, -1, 0)); grid([[(s*.06, -.04, .84), (s*.18, -.04, .82)], [(s*.13, -.04, 1.02), (s*.13, -.04, 1.02)]], c, face=(0, 1, 0))
            ball(s*.07, -.235, .75, .03, 'ink', 5, 4); ball(s*.1, -.2, .06, .08, 'white', 6, 4)
        ball(0, -.25, .68, .025, 'pink', 5, 4)
        tube([(.2, .12, .05), (.42, .05, .06), (.5, -.15, .08), (.42, -.32, .1)], [.07, .065, .06, .04], c, 6)

def drum(x, y, z, c, h=1.35, r=.46):
    lathe([(r, 0), (r + .03, .03), (r, .06), (r, h*.33), (r + .035, h*.35), (r, h*.38), (r, h*.63), (r + .035, h*.65), (r, h*.68), (r, h - .06), (r + .03, h - .03), (r, h)], c, 18, x=x, y=y, z=z)
    lathe([(r + .012, h*.4), (r + .012, h*.61)], 'white', 18, x=x, y=y, z=z, cap=False); lathe([(.08, 0), (.08, .06)], 'steel', 8, x=x + .2, y=y, z=z + h)

def bottle(x, y, z, c, s=1, rot=0, cap='ink'):
    with at(x, y, z, rot, scale=s):
        rbox(1.0, .5, 0, 1.75, c, r=.16, top=False)
        o = rrect(1.0, .5, .16); o2 = [(a*.36 - .1, b*.6) for a, b in o]
        grid([[(a, b, 1.75) for a, b in close(o)], [(a, b, 2.2) for a, b in close(o2)]], c, ref=(0, 0, 1.9))
        lathe([(.17, 0), (.17, .34)], cap, 12, x=-.1, z=2.2)
        with at(0, -.25, 0):
            plate(rect(-.38, .38, .3, 1.45), .01, .01, 'white', sides=False); plate(rect(-.38, .38, .92, 1.45), .025, .01, 'red', sides=False)
            plate([(-.0, .42), (.2, .62), (.0, .88), (-.2, .62)], .025, .01, 'gold', sides=False)

def coins(x, y, n, s=1):
    for k in range(n):
        j = R.uniform(-.04, .04); lathe([(.5*s, 0), (.53*s, .03), (.53*s, .13), (.5*s, .16)], 'gold', 20, x=x + j, y=y - j, z=k*.165)
    lathe([(.34*s, 0), (.34*s, .02)], 'yellow', 16, x=x, y=y, z=n*.165)

def bike(x, y, rot):
    with at(x, y, 0, rot):
        for yy in (-.72, .72): ring(0, yy, .36, .3, .09, 'ink', 'x', 18, 6); lathe([(.12, 0)], 'steel', 8, x=0, y=yy, z=.36); ring(0, yy, .36, .1, .06, 'steel', 'x', 10, 5)
        with at(0, 0, 0):
            rbox(.42, 1.0, .42, .62, 'red', r=.1, bottom=True);
            grid([[(-.2, -.45, .5), (.2, -.45, .5)], [(-.22, -.72, .95), (.22, -.72, .95)], [(-.16, -.62, 1.25), (.16, -.62, 1.25)]], 'red', face=(0, -1, .3)); grid([[(-.2, -.40, .5), (.2, -.40, .5)], [(-.22, -.66, .95), (.22, -.66, .95)], [(-.16, -.57, 1.25), (.16, -.57, 1.25)]], 'white', face=(0, 1, -.1))
            box(-.17, .17, -.05, .75, .8, .95, 'ink', bottom=True); box(-.15, .15, .1, .7, .6, .8, 'red')
            tube([(-.36, -.5, 1.3), (0, -.6, 1.27), (.36, -.5, 1.3)], .035, 'ink', 6); ball(0, -.74, 1.05, .1, 'yellow', 8, 5, GLASS)
            box(-.33, .33, .42, 1.02, .97, 1.55, 'yellow', bottom=True, top='orange')
            with at(0, 1.02, 0, math.pi): plate(rect(-.2, .2, 1.1, 1.4), 0, .02, 'white', sides=False)

def pal_star(o, i, n, x, z, a0=0): return [(x + (o if k % 2 == 0 else i)*math.cos(a0 + math.pi*k/n), z + (o if k % 2 == 0 else i)*math.sin(a0 + math.pi*k/n)) for k in range(2*n)]

def name_sign(w, z, y, col, t=.16):
    s = w/L['name']['w']; loops = [[(p[0]*s - w/2, z + p[1]*s) for p in l] for l in L['name']['loops']]
    area = lambda l: sum(l[i-1][0]*l[i][1] - l[i][0]*l[i-1][1] for i in range(len(l)))/2
    def inside(p, l):
        c = False
        for i in range(len(l)):
            (x1, z1), (x2, z2) = l[i-1], l[i]
            if (z1 > p[1]) != (z2 > p[1]) and p[0] < (x2 - x1)*(p[1] - z1)/(z2 - z1) + x1: c = not c
        return c
    loops = [[p for i, p in enumerate(l) if (Vector(p) - Vector(l[i-1])).length > 1e-4] for l in loops]
    big = max(loops, key=lambda l: abs(area(l))); sg = area(big) > 0
    outs = [l for l in loops if (area(l) > 0) == sg]; holes = [l for l in loops if (area(l) > 0) != sg]
    for o in outs:
        hs = [h for h in holes if inside(h[0], o)]
        poly([[(a, -(y + t), b) for a, b in l] for l in [o] + hs], (0, -1, 0), col, dens=1.6)
        for l in [o] + hs:
            ccw = area(l) > 0
            for i in range(len(l)):
                a, b = l[i-1], l[i]; e = (b[0] - a[0], b[1] - a[1]); n = (e[1], 0, -e[0]) if ccw == (l is o) else (-e[1], 0, e[0])
                if l is not o: n = (-n[0], 0, -n[2])
                if l is not o: n = (e[1], 0, -e[0]) if ccw else (-e[1], 0, e[0]); n = (-n[0], 0, -n[2])
                if math.hypot(*e) > 1e-4: poly([(a[0], -y, a[1]), (b[0], -y, b[1]), (b[0], -(y + t), b[1]), (a[0], -(y + t), a[1])], n, col)

# ------------------------------------------------------------------ the gate
def gate(y):
    with at(0, y, 0):
        op, oh, W, H, D = 7.4, 5.2, 13.2, 14.2, 4.4
        out = [(-W/2, 0), (W/2, 0), (W/2, H), (-W/2, H)]; hole = arch(op, oh, 18)
        for yy, n in ((-D/2, -1), (D/2, 1)): poly([[(a, yy, b) for a, b in out[:1]] + [(-op/2, yy, 0)] + [(a, yy, b) for a, b in reversed(hole[2:])][0:] + [(op/2, yy, 0)] + [(a, yy, b) for a, b in out[1:]]], (0, n, 0), 'clay', BRICK)
        grid([[(a, -D/2, b) for a, b in hole[1:] + hole[:1]], [(a, D/2, b) for a, b in hole[1:] + hole[:1]]], 'stone', STONE, ref=(0, 0, 3), inv=True)
        poly([(-W/2, -D/2, H), (W/2, -D/2, H), (W/2, D/2, H), (-W/2, D/2, H)], (0, 0, 1), 'roof')
        with at(0, -D/2, 0):
            frame(arch(op + 1.3, oh, 18), arch(op, oh, 18), 0, .35, 'white'); frame(arch(op + 2.3, oh + .02, 18), arch(op + 1.9, oh, 18), 0, .18, 'white')
            nst = 17
            for k in range(nst):          # coloured stones around the arch
                a = math.pi*(k + .5)/nst; R0 = op/2 + .325; c, s = math.cos(a), math.sin(a); q = .2
                plate([(R0*c + q*math.cos(a + b), oh + R0*s + q*math.sin(a + b)) for b in (0, 1.57, 3.14, 4.71)], .35, .04, GLASSC[k % 4], sides=False)
            pz = 10.35; plate(rect(-6.1, 6.1, pz, pz + 2.7), 0, .2, 'white'); plate(rect(-5.86, 5.86, pz + .24, pz + 2.46), .2, .02, 'cobalt', sides=False)
            name_sign(9.0, pz + .825, .22, 'white', .2)
            frieze(-6.3, 6.3, 13.2, .7, 'zig')
        crenel(W, D, H)
        for s in (-1, 1):
            with at(s*9.3, -.2, 0):
                rr = 3.1
                lathe([(rr + .35, 0), (rr + .3, .5), (rr + .12, 4.2)], 'stone', 32, STONE, cap=False)
                lathe([(rr + .3, 4.2), (rr + .3, 4.6)], 'white', 32, cap=False); lathe([(rr, 4.6), (rr + .3, 4.6)], 'white', 32, cap=False)
                lathe([(rr + .05, 4.6), (rr - .1, 15.2)], 'brick', 32, BRICK, cap=False)
                for zz, hh in ((8.1, .3), (11.6, .3), (15.2, .45)):
                    lathe([(rr - .05, zz), (rr + .22, zz), (rr + .22, zz + hh), (rr - .05, zz + hh)], 'white', 32, cap=False)
                lathe([(rr + .22, 15.65), (.01, 15.65)], 'roof', 32, cap=False)
                for zz, kind, n in ((5.5, 'dia', 15), (9.4, 'win', 7), (12.7, 'zig', 15)):
                    for k in range(n):
                        a = -math.pi/2 + (k - (n - 1)/2)*2*math.pi/(n if kind == 'win' else 22) * (.62 if kind == 'win' else 1)
                        with at(m=Matrix.Rotation(a + math.pi/2, 4, 'Z') @ Matrix.Translation((0, -(rr + .0), 0))):
                            if kind == 'win': window(0, zz, .8, .75, seed=k + 3*(s > 0), sill=False, rich=False) if k % 2 == 1 or n < 4 else None
                            else:
                                h = 1.35; plate([(0, zz), (.36, zz + h/2), (0, zz + h), (-.36, zz + h/2)], .02, .05, 'white', sides=False); plate([(0, zz + .34), (.17, zz + h/2), (0, zz + h - .34), (-.17, zz + h/2)], .075, .01, 'yellow' if kind == 'zig' else 'teal', sides=False)
                n = 14
                for k in range(n):
                    with at(m=Matrix.Rotation(2*math.pi*k/n, 4, 'Z') @ Matrix.Translation((0, -(rr + .16), 0))):
                        q = .5; o = [(-q, 15.65), (q, 15.65), (q, 15.98), (q*.55, 15.98), (q*.55, 16.3), (0, 16.65), (-q*.55, 16.3), (-q*.55, 15.98), (-q, 15.98)]
                        plate(o, -.28, .28, 'white'); poly([(a, .28, b) for a, b in o], (0, 1, 0), 'white')
        for s in (-1, 1):      # town wall
            x0, x1 = sorted((s*12, s*46)); box(x0, x1, -1, 1, 0, 6.4, 'clay', BRICK); box(x0, x1, -1.2, 1.2, 6.4, 6.75, 'white', bottom=True)
            with at((x0 + x1)/2, -1, 0): frieze(-16.8, 16.8, 5.2, .7, 'zig'); frieze(-16.8, 16.8, 1.0, .5, 'dia')
            for k in range(24):
                a = x0 + (k + .5)*34/24; box(a - .42, a + .42, -.4, .4, 6.75, 7.5, 'white')

# ------------------------------------------------------------------ layout
Y0, DY, X = 27, 22, 15.2
def slot(i): s = -1 if i % 2 == 0 else 1; return s*X, Y0 + i*DY, -s*math.radians(55)
def front(i, dx, dy):       # point in front of house i, in its own frame
    x, y, r = slot(i); c, s = math.cos(r), math.sin(r); return x + c*dx - s*dy, y + s*dx + c*dy

gate(0)
for s in (-1, 1):
    palm(s*15.2, -7.5, 8.6, 3 + s, .9*s); palm(s*19.5, -5, 6.6, 9 + s); pot(s*5.6, -4.2, c='clay', seed=1 + s); pot(s*7.0, -4.9, c='cobalt', seed=2 + s); lamp(s*11.2, -5.4)
cat(4.3, -5.4, .5, 'orange'); cat(-13.0, 1.4, -.2, 'white', 6.75) if False else None

# 0 Kazmo
x, y, r = slot(0); h = house('kazmo', x, y, r, 9.4, 9.0, 5, ['brick', 'clay'], 3, 'teal', mash=True, kinds=['dia', 'zig', 'cross', 'dent'])
with at(x, y, 0, r):
    pot(-2.1, -5.4, c='white', seed=2); pot(2.1, -5.4, c='white', seed=5); lamp(-4.4, -6)
    for k, c in enumerate(('blue', 'red', 'yellow', 'green', 'cream')):  # paper folders by the door
        with at(3.7 + .05*(k % 2), -5.9 + .1*k, .0 + k*.22, .1*(k % 3)): box(-.75, .75, -.5, .5, 0, .2, c)
# 1 oils
x, y, r = slot(1); house('oils', x, y, r, 10.4, 9, 4, ['butter', 'butter2'], 6, shop=True, kinds=['zig', 'cross', 'dent', 'dia'])
with at(x, y, 0, r):
    shopfront(10.4, 9, 'cobalt', 'white', None)
    for i, (a, b, c) in enumerate(((-4.2, -6.9, 'red'), (-3.1, -7.2, 'cobalt'), (-3.7, -7.0, 'yellow'))): drum(a, b, 0 if i < 2 else 1.38, c)
    drum(4.9, -6.3, 0, 'green')
    for i, c in enumerate(('ink', 'cobalt', 'ink', 'gold', 'cobalt')): bottle(-2.6 + i*1.3, -4.95, 1.0, c, .5)
    bottle(2.6, -7.4, 0, 'cobalt', 1.35, .25, 'red'); bottle(4.0, -8.1, 0, 'ink', 1.0, -.1, 'yellow')
# 2 fahman
x, y, r = slot(2); house('fahman', x, y, r, 9.6, 9, 4, ['blush', 'blush2'], 10, shop=True, kinds=['cross', 'dia', 'zig', 'dent'])
with at(x, y, 0, r):
    shopfront(9.6, 9, 'red', 'white', None)
    with at(4.3, -6.7, 0):       # the shawarma
        lathe([(.95, 0), (.95, .12), (.8, .16), (.8, 1.0), (.95, 1.04), (.95, 1.14)], 'steel', 20)
        pr = []
        for k in range(19):
            f = k/18; q = .34 + .62*math.sin(.35 + f*1.5)**1.2; pr += [(q, 1.3 + f*2.5), (q + .07, 1.3 + f*2.5 + .07)]
        for k in range(0, len(pr) - 2, 2): lathe(pr[k:k + 3], 'meat' if k % 4 else 'meat2', 20, cap=False)
        lathe([(pr[-1][0], 3.87), (.3, 4.0), (.05, 4.02)], 'meat', 20, cap=False); lathe([(.05, 1.1), (.05, 4.7)], 'steel', 6); ball(0, 0, 4.15, .3, 'red', 12, 7); ball(0, 0, 4.55, .2, 'yellow', 10, 6)
    bike(-3.9, -7.4, 1.15); crate(-1.6, -6.6, 0, 'red', .2); crate(-.4, -6.8, 0, 'leaf2', -.1); crate(-1.05, -6.7, .42, 'yellow', .1)
# 3 UTM Borrow
x, y, r = slot(3); house('borrow', x, y, r, 9.8, 9, 4, ['clay', 'rust'], 13, 'blue', kinds=['dent', 'zig', 'dia', 'cross'], dw=1.7)
with at(x, y, 0, r):
    with at(-6.6, -5.0, 0, .12):   # a code you can really scan
        n = len(L['qr']); q = 3.6/n; box(-2.15, 2.15, -.2, .2, .8, 5.1, 'white', bottom=True);
        for s in (-1, 1): box(s*1.7 - .14, s*1.7 + .14, -.14, .14, 0, .8, 'wood')
        with at(0, -.2, 0):
            for a, row in enumerate(L['qr']):
                b = 0
                while b < n:
                    if row[b]:
                        e = b
                        while e < n and row[e]: e += 1
                        plate(rect(-1.8 + b*q, -1.8 + e*q, 4.75 - (a + 1)*q, 4.75 - a*q), 0, .02, 'ink', sides=False); b = e
                    else: b += 1
    # things to lend
    with at(4.4, -6.6, 0):
        box(-1.5, 1.5, -.45, .45, 0, .9, 'wood', top='clay'); box(-1.2, -.5, -.3, .3, .9, 1.35, 'ink'); lathe([(.2, 0), (.24, .3)], 'steel', 14, x=-.85, y=-.32, z=.95) if False else None
        ball(.1, 0, 1.25, .35, 'orange', 14, 9)
        for k, c in enumerate(('blue', 'yellow', 'red')): box(.65, 1.35, -.3, .3, .9 + k*.16, 1.05 + k*.16, c)
        tube([(1.7, -.6, 0), (1.7, -.5, 2.0)], .04, 'dark', 6); lathe([(1.25, 0), (.9, .42), (.05, .7)], 'green', 10, x=1.7, y=-.5, z=1.95, cap=False)
# 4 flood
x, y, r = slot(4); FY = Y0 + 4*DY; CY0, CY1 = FY - 17.2, FY - 9.4
house('flood', x, y, r, 9.2, 8.6, 4, ['aqua', 'aqua2'], 17, 'green', kinds=['zig', 'dia', 'dent', 'cross'])
with at(-6.4, CY1 + 1.0, 0):     # gauge and siren
    for k in range(9): lathe([(.24, 0), (.24, .75)], 'red' if k % 2 else 'white', 12, z=-2.4 + k*.75, x=0, y=-1.6, cap=k == 8)
    tube([(0, 0, 0), (0, 0, 6.4)], .13, 'ink', 8); lathe([(.5, 0), (.5, .16)], 'ink', 14, z=6.4)
    for a in (0, 1.57, 3.14, 4.71): lathe([(.1, 0), (.14, .35), (.4, .75)], 'yellow', 12, x=.0, y=0, z=5.2, cap=False) if False else None
    for s in (-1, 1): grid([[(s*(.15 + t*.8), rr*math.cos(u*math.pi/6), 5.6 + rr*math.sin(u*math.pi/6)) for u in range(13)] for t, rr in ((0, .1), (.5, .16), (1, .42))], 'yellow', ref=(s*.5, 0, 5.6));
    for s in (-1, 1): grid([[(s*(.17 + t*.78), rr*math.cos(u*math.pi/6), 5.6 + rr*math.sin(u*math.pi/6)) for u in range(13)] for t, rr in ((0, .08), (.5, .14), (1, .40))], 'ink', ref=(s*.5, 0, 5.6), inv=True)
info['anchors']['siren'] = [-6.4, CY1 + 1.0, 6.56]; info['anchors']['canal'] = [CY0, CY1]
with at(x, y, 0, r): lamp(4.4, -6)
# 5 maysara
x, y, r = slot(5); house('maysara', x, y, r, 9.4, 9, 5, ['mint', 'mint2'], 20, 'green', kinds=['dia', 'cross', 'zig', 'dent'], mash=True)
with at(x, y, 0, r):
    for k, n in enumerate((4, 7, 11, 16, 22)): coins(-6.9 + k*1.35, -6.6 + .12*k, n, 1.1)
    with at(4.0, -7.0, 0): lathe([(.7, 0), (1.0, .2), (1.05, 1.5), (.7, 1.95), (.7, 2.2)], 'sky', 20, GLASS, cap=False); lathe([(.78, 2.2), (.78, 2.5)], 'wood', 20); lathe([(.9, .2), (.92, 1.15)], 'gold', 20)
# 6 workshop
x, y, r = slot(6); house('workshop', x, y, r, 10.2, 9, 4, ['rust', 'clay'], 24, 'red', kinds=['cross', 'dent', 'dia', 'zig'])
with at(x, y, 0, r):
    raw = open(os.path.join(HERE, '..', 'assets', 'models', 'nfc-stand.bin'), 'rb').read(); nv, ni = struct.unpack('<II', raw[:8]); q = np.frombuffer(raw, '<i2', nv*3, 8).reshape(-1, 3)/200; off = 8 + nv*6; off += off % 4; idx = np.frombuffer(raw, '<u4', ni, off).reshape(-1, 3)
    info['stand'] = [nv, ni]
    with at(-4.6, -7.3, 0, .2, scale=.036):
        for t_ in idx:
            a, b, c = (Vector(q[k]) - Vector((50, 28.5, 0)) for k in t_); n = (b - a).cross(c - a)
            if n.length > 1e-6: poly([a, b, c], n, 'orange', dens=.8)
        ln = math.pi/10
        def fp(u, s, dep): return (s, u*math.sin(ln) + dep*math.cos(ln) - 28.5, u*math.cos(ln) - dep*math.sin(ln))
        k = lambda u0, u1, s0, s1, dep, c: poly([fp(u0, s0, dep), fp(u0, s1, dep), fp(u1, s1, dep), fp(u1, s0, dep)], (0, -1, .3), c, dens=1.4)
        k(6, 149, -47, 47, 1.5, 'white')
        for i in range(4):
            R0, R1 = 9 + i*9.5, 13 + i*9.5; m = 8; pts = [(R0, -.8 + 1.6*t/m) for t in range(m + 1)] + [(R1, .8 - 1.6*t/m) for t in range(m + 1)]
            poly([fp(62 + rr*math.sin(a), -26 + rr*math.cos(a), 1.2) for rr, a in pts], (0, -1, .3), 'orange', dens=1.4)
        k(112, 120, -32, 20, 1.2, 'ink'); k(126, 134, -32, 32, 1.2, 'ink')
    with at(4.4, -6.8, 0, -.25):       # wheel on a stand
        lathe([(1.0, 0), (1.0, .2), (.25, .4), (.2, 1.5)], 'ink', 16); box(-.35, .35, -.2, .8, 1.35, 2.0, 'steel', bottom=True)
        with at(m=Matrix.Translation((0, -.45, 2.1)) @ Matrix.Rotation(-.35, 4, 'X')):
            ring(0, 0, 0, 1.25, .17, 'ink', 'y', 36, 10); ring(0, 0, 0, 1.25, .175, 'red', 'y', 5, 10, 78, 102)
            for a in (90 + 120*k for k in (0, 1, 2)): a = math.radians(a + 60); tube([(.2*math.cos(a), 0, .2*math.sin(a)), (1.2*math.cos(a), 0, 1.2*math.sin(a))], .11, 'steel', 8)
            with at(0, .12, 0): plate([(.42*math.cos(math.pi*k/8), .42*math.sin(math.pi*k/8)) for k in range(16)], 0, .26, 'ink'); plate([(.2*math.cos(math.pi*k/8), .2*math.sin(math.pi*k/8)) for k in range(16)], .26, .04, 'orange')
            for s in (-1, 1): ball(s*.3, -.18, .1, .06, 'red' if s < 0 else 'green', 8, 5)
    # printer frame
    with at(1.9, -5.7, 0):
        box(-.9, .9, -.7, .7, 0, .25, 'ink')
        for a in (-.8, .8): box(a - .07, a + .07, -.07, .07, .25, 2.2, 'steel')
        box(-.87, .87, -.07, .07, 2.2, 2.34, 'steel', bottom=True); box(-.8, .8, -.05, .05, 1.35, 1.45, 'steel', bottom=True); box(-.2, .2, -.2, .1, 1.1, 1.5, 'orange', bottom=True); box(-.55, .55, -.5, .5, .32, .38, 'cobalt', bottom=True); lathe([(.32, 0), (.3, .35), (.2, .6)], 'orange', 14, z=.38)
# 7 school
x, y, r = slot(7); house('school', x, y, r, 10.6, 9, 3, ['plum', 'plum2'], 28, 'wood', kinds=['dia', 'dent', 'cross', 'zig'], bays=4, dw=1.9)
with at(x, y, 0, r):
    zz = 0
    for k, (c, w_, h_) in enumerate((('cobalt', 2.6, .5), ('red', 2.3, .42), ('yellow', 2.45, .55), ('green', 2.0, .4), ('pink', 2.2, .45), ('sky', 1.7, .38))):
        with at(-5.0, -6.6, zz, (.25, -.1, .15, -.3, .05, .3)[k]):
            for a, b in ((0, .07), (h_ - .07, h_)): box(-w_/2, w_/2, -.85, .85, a, b, c, bottom=True)
            box(-w_/2 + .1, w_/2 - .08, -.78, .78, .07, h_ - .07, 'white'); box(-w_/2, -w_/2 + .08, -.85, .85, .07, h_ - .07, c)
        zz += h_
    with at(4.9, -6.4, 0, -.2):
        for s in (-1, 1): tube([(s*1.3, 0, 0), (s*1.1, .1, 3.3)], .07, 'wood', 6)
        box(-1.6, 1.6, -.1, .1, 1.1, 3.1, 'wood', bottom=True)
        with at(0, -.1, 0):
            plate(rect(-1.45, 1.45, 1.25, 2.95), 0, .02, 'green', sides=False)
            for a, b, c, d in ((-1.2, 2.5, .9, .05), (-1.2, 2.25, 1.5, .05), (-1.2, 2.0, .6, .05)): plate(rect(a, a + c, b, b + d), .02, .01, 'white', sides=False)
            plate(pal_star(.32, .15, 5, .85, 1.75, math.pi/2), .02, .01, 'yellow', sides=False)
# end square: pitch and home
EY = Y0 + 8*DY + 14
with at(0, EY + 20, 0):
    house('home', 0, 0, 0, 11.5, 9.5, 4, ['brick', 'rose'], 33, 'blue', kinds=['zig', 'dia', 'cross', 'dent'], mash=True, dw=1.9)
    for s in (-1, 1): pot(s*2.0, -5.8, c='cobalt', seed=4 + s); lamp(s*5.8, -6.6); palm(s*10.5, -4, 8, 40 + s, .7)
    cat(3.0, -6.6, .25, 'ink'); cat(-3.1, -6.2, -.35, 'orange')
    with at(4.3, -6.4, 0): box(-.07, .07, -.07, .07, 0, 1.1, 'wood'); box(-.35, .35, -.28, .28, 1.1, 1.65, 'red', bottom=True); box(.36, .4, -.1, .1, 1.35, 1.95, 'yellow')
    for k in range(3): crate(-4.6 + k*.05, -6.4, k*.42, 'orange', .1*k) if k < 1 else None
with at(0, EY - 3.0, 0):
    pw, pd = 11, 7.4
    box(-pw/2 - .5, pw/2 + .5, -pd/2 - .5, pd/2 + .5, 0, .07, 'white')
    n = 8
    for k in range(n): poly([(-pw/2 + k*pw/n, -pd/2, .09), (-pw/2 + (k + 1)*pw/n, -pd/2, .09), (-pw/2 + (k + 1)*pw/n, pd/2, .09), (-pw/2 + k*pw/n, pd/2, .09)], (0, 0, 1), 'grass' if k % 2 else 'leaf2')
    ring(0, 0, .1, 1.3, .045, 'white', 'z', 28, 4); box(-.045, .045, -pd/2, pd/2, .09, .12, 'white')
    for s in (-1, 1):
        for a in (-1.4, 1.4): tube([(s*pw/2, a, 0), (s*pw/2, a, 1.5)], .07, 'white', 8)
        tube([(s*pw/2, -1.45, 1.5), (s*pw/2, 1.45, 1.5)], .07, 'white', 8)
        for k in range(8): tube([(s*pw/2, -1.4 + k*.4, 1.5), (s*(pw/2 + .8), -1.4 + k*.4, .1)], .012, 'white', 3)
        for k in range(4): tube([(s*(pw/2 + .2*k), -1.4, 1.5 - .35*k), (s*(pw/2 + .2*k), 1.4, 1.5 - .35*k)], .012, 'white', 3)
info['anchors']['ball'] = [.6, EY - 3.6, .5]; info['anchors']['end'] = EY

# neighbours
fills = []
for i in range(9):
    s = 1 if i % 2 == 0 else -1; yy = Y0 + i*DY
    if i != 4: fills.append((s*25.5, yy + 2, 3, 8.4))
    fills.append((-s*31, yy - 7, 5, 9)); fills.append((-s*29, yy + 9, 4, 8.6));
    if i % 2: fills.append((s*37, yy + 6, 6, 9)); fills.append((-s*41, yy + 3, 6, 9))
fills += [(-22, EY + 24, 5, 9), (22, EY + 24, 5, 9), (-14.5, EY + 34, 6, 9), (14.5, EY + 34, 6, 9), (0, EY + 40, 6, 10), (-27, EY + 6, 4, 9), (27, EY + 6, 4, 9), (-20, 9, 4, 8.5), (24, 8, 4, 8.5)]
walls = [['brick', 'clay'], ['sand', 'cream'], ['rose', 'brick'], ['rust', 'clay'], ['cream', 'sand'], ['clay', 'rose'], ['aqua2', 'aqua'], ['sand', 'rose'], ['brick', 'rust'], ['butter2', 'sand'], ['rose', 'clay']]
for k, (x, y, f, w) in enumerate(fills):
    if CY0 - 5 < y < CY1 + 5: y = CY1 + 6 if y > (CY0 + CY1)/2 else CY0 - 6
    D0[0] = .5; house('n%d' % k, x, y, (math.radians(-70 if x > 0 else 70) if abs(x) > 16 and y < EY + 10 else 0)*1.0, w, w, f, walls[k % 11], 50 + k*3, detail=1, bays=3, sidebays=2, mafraj=k % 3 != 0); D0[0] = 1.0

# street life
for i in range(8):
    s = 1 if i % 2 == 0 else -1; yy = Y0 + i*DY
    if i not in (3, 4): palm(s*17.5, yy - 3.5, 7 + (i % 3), 60 + i);
    if i not in (3, 4): pot(s*14.5, yy + 3.5, c=('clay', 'cobalt', 'teal')[i % 3], seed=i); pot(s*15.8, yy + 4.2, c='white', seed=i + 2)
for i, (a, b) in enumerate(((0, 1), (1, 2), (5, 6), (6, 7))):
    xa, ya = front(a, 2.5, -4.4); xb, yb = front(b, -3.5, -4.4); string((xa, ya, 12.9), (xb, yb, 12.7), 1.7, 11, i)
for s in (-1, 1): string((s*12.4, 0, 8), (s*15, 20, 10), 1.5, 8, 3)
cat(5.2, 60, -.6, 'white'); cat(-7.3, 172, .9, 'cream')

# ground: two banks and the canal between them
def ground(y0, y1, nx=1):
    poly([(-70, y0, 0), (70, y0, 0), (70, y1, 0), (-70, y1, 0)], (0, 0, 1), 'earth', PLAIN, dens=.4)
    edge = 6.6
    poly([(-edge, y0, .03), (edge, y0, .03), (edge, y1, .03), (-edge, y1, .03)], (0, 0, 1), 'pave', PAVE, dens=.9)
ground(-60, CY0); ground(CY1, EY + 60)
for yy, n in ((CY0, 1), (CY1, -1)):
    poly([(-70, yy, -3.4), (70, yy, -3.4), (70, yy, .25), (-70, yy, .25)], (0, n, 0), 'stone', STONE, dens=.6)
    for s in (-1, 1): a, b = sorted((s*3.7, s*70)); box(a, b, *sorted((yy, yy - n*.6)), 0, .55, 'white')
poly([(-70, CY0, -3.4), (70, CY0, -3.4), (70, CY1, -3.4), (-70, CY1, -3.4)], (0, 0, 1), 'stone2', dens=.4)
# bridge
cy, hl = (CY0 + CY1)/2, (CY1 - CY0)/2 + 1.6; n = 12; arc = [(cy - hl + 2*hl*k/n, .06 + 1.15*math.sin(math.pi*k/n)) for k in range(n + 1)]
grid([[(-3.3, a, b) for a, b in arc], [(3.3, a, b) for a, b in arc]], 'pave', PAVE, face=(0, 0, 1))
hw = hl - 1.7; und = [(cy - hw*math.cos(math.pi*k/n), -3.2 + 3.7*math.sin(math.pi*k/n)) for k in range(n + 1)]
for s in (-1, 1):
    grid([[(s*3.3, a, b) for a, b in arc], [(s*3.3, a, b) for a, b in und]], 'stone', STONE, face=(s, 0, 0))
    q0, q1 = sorted((s*3.0, s*3.3))
    grid([[(s*3.3, a, b + .75) for a, b in arc], [(s*3.3, a, b - .02) for a, b in arc]], 'white', face=(s, 0, 0)); grid([[(s*3.0, a, b + .75) for a, b in arc], [(s*3.0, a, b - .02) for a, b in arc]], 'white', face=(-s, 0, 0)); grid([[(s*3.0, a, b + .75) for a, b in arc], [(s*3.3, a, b + .75) for a, b in arc]], 'white', face=(0, 0, 1))
grid([[(-3.3, a, b) for a, b in und], [(3.3, a, b) for a, b in und]], 'stone', STONE, face=(0, 0, -1))

# land beyond the town
for a, b, c, d in ((-600, 600, 270, 900), (-600, -69.9, -300, 270), (69.9, 600, -300, 270), (-70, 70, -300, -59.9)):
    poly([(a, c, -.02), (b, c, -.02), (b, d, -.02), (a, d, -.02)], (0, 0, 1), 'earth', FAR, dens=.02)
# hills
def hills(dist, h, col, seed, z0=-4):
    r = random.Random(seed); ph = [r.uniform(0, 6.28) for _ in range(5)]; rows = []; n = 90
    for lv in range(7):
        f = lv/6; row = []
        for k in range(n + 1):
            a = math.pi*(-.32 + 1.64*k/n); hh = h*(.55 + .22*math.sin(a*3 + ph[0]) + .15*math.sin(a*7 + ph[1]) + .1*math.sin(a*13 + ph[2]) + .05*math.sin(a*29 + ph[3]))
            rr = dist + (h*1.1)*f + 4*math.sin(a*5 + ph[4]); row.append((rr*math.cos(a)*1.15, 130 + rr*1.75*math.sin(a), z0 + hh*(round(f*6)/6)))

        if rows: rows.append([(p[0]*1.0, p[1], q[2]) for p, q in zip(row, rows[-1])])   # terraces
        rows.append(row)
    grid(rows, col, FAR, face=(0, 0, 1), dens=.05)
hills(105, 26, 'hill1', 1); hills(140, 48, 'hill2', 2); hills(185, 78, 'hill3', 3)

# ------------------------------------------------------------------ pack charts, bake
N = len(pos); print('RESULT verts', N, 'tris', len(tri), 'charts', len(charts), 'build %.1fs' % (time.time() - t0), flush=True)
def pack(px):
    x = y = row = 0; place = []; order = sorted(range(len(charts)), key=lambda i: -charts[i][4]*1.0)
    for i in order:
        w = max(1, math.ceil(charts[i][3]*px)) + 3; h = max(1, math.ceil(charts[i][4]*px)) + 3; rot = False
        if w > SIZE: return None
        if x + w > SIZE: x = 0; y += row; row = 0
        if y + h > SIZE: return None
        place.append((i, x, y, w, h)); x += w; row = max(row, h)
    return place
for c in charts:            # lay every chart on its side: shelves pack tighter
    if c[4] > c[3]: c[2] = c[2][:, ::-1]; c[3], c[4] = c[4], c[3]
lo, hi = .2, 60
for _ in range(22):
    m = (lo + hi)/2
    if pack(m): lo = m
    else: hi = m
uv = np.zeros((N, 2));
for i, x, y, w, h in pack(lo):
    b, n, u, cw, ch = charts[i]; s = np.array([(w - 3)/max(cw, 1e-6), (h - 3)/max(ch, 1e-6)]); s = np.minimum(s, [lo if cw*lo > 1 else s[0], lo if ch*lo > 1 else s[1]])
    uv[b:b + n] = (u*s + [x + 1.5, y + 1.5])/SIZE
print('RESULT texels per metre %.1f' % lo, flush=True)
P = np.array(pos, dtype=np.float32); F = np.array(tri, dtype=np.int32)
bpy.ops.wm.read_factory_settings(use_empty=True)
me = bpy.data.meshes.new('town'); me.vertices.add(N); me.vertices.foreach_set('co', P.ravel()); me.loops.add(len(F)*3); me.loops.foreach_set('vertex_index', F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, len(F)*3, 3, dtype=np.int32)); me.update(calc_edges=True)
ul = me.uv_layers.new(name='lm'); ul.data.foreach_set('uv', uv[F.ravel()].astype(np.float32).ravel())
lin = lambda h: [((c/255 + .055)/1.055)**2.4 if c/255 > .04045 else c/255/12.92 for c in (int(h[1:3], 16), int(h[3:5], 16), int(h[5:7], 16))]
table = np.array([lin(h) + [1] for h in HEX], dtype=np.float32); ca = me.color_attributes.new('col', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', table[np.array(colr)].ravel())
ob = bpy.data.objects.new('town', me); sc = bpy.context.scene; sc.collection.objects.link(ob)
mt = bpy.data.materials.new('m'); mt.use_nodes = True; nt = mt.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); df = nt.nodes.new('ShaderNodeBsdfDiffuse'); at_ = nt.nodes.new('ShaderNodeAttribute'); at_.attribute_name = 'col'; nt.links.new(at_.outputs['Color'], df.inputs['Color']); nt.links.new(df.outputs[0], o.inputs[0])
img = bpy.data.images.new('lm', SIZE, SIZE, alpha=False, float_buffer=True); ti = nt.nodes.new('ShaderNodeTexImage'); ti.image = img; nt.nodes.active = ti; me.materials.append(mt)
sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 3.3; sun.angle = .035; sun.color = (1, .93, .82); so = bpy.data.objects.new('sun', sun); sd = Vector((.34, -.86, .92)).normalized(); so.rotation_euler = sd.to_track_quat('Z', 'Y').to_euler(); sc.collection.objects.link(so)
w = bpy.data.worlds.new('w'); w.use_nodes = True; sc.world = w; w.node_tree.nodes['Background'].inputs[0].default_value = (.62, .8, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .62
if SAMPLES:
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SAMPLES; sc.render.threads_mode = 'FIXED'; sc.render.threads = 8; sc.cycles.max_bounces = 4; sc.cycles.diffuse_bounces = 3; sc.cycles.sample_clamp_indirect = 4
    bpy.context.view_layer.objects.active = ob; ob.select_set(True); t1 = time.time()
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=3, margin_type='EXTEND', use_clear=True)
    buf = np.empty(SIZE*SIZE*4, dtype=np.float32); img.pixels.foreach_get(buf); buf = buf.reshape(SIZE, SIZE, 4)[::-1, :, :3]
    np.save(os.path.join(OUT, 'lm.npy'), buf.astype(np.float16)); print('RESULT bake %.1fs mean %.3f max %.2f' % (time.time() - t1, buf.mean(), buf.max()), flush=True)
# ------------------------------------------------------------------ write
G_ = np.array(flg); ctr = np.array([0, 130, 40], dtype=np.float32); P = np.where((G_ == 6)[:, None], (P - ctr)/4 + ctr, P); mn, mx = P.min(0), P.max(0); print('RESULT box', mn, mx); Q = np.round((P - mn)/(mx - mn)*65535).astype('<u2'); U = np.round(uv*65535).astype('<u2'); K = np.array(colr, dtype=np.uint8); G = np.array(flg, dtype=np.uint8)
D = np.diff(F.ravel().astype(np.int64), prepend=0).astype('<i4')
head = json.dumps(dict(n=N, i=int(F.size), min=mn.tolist(), max=mx.tolist(), pal=HEX, info=info)).encode(); head += b' '*(-len(head) % 4)
dl = lambda a: np.diff(a.astype(np.int32), axis=0, prepend=0).astype('<u2')
blob = struct.pack('<I', len(head)) + head + b''.join(dl(Q)[:, k].tobytes() for k in range(3)) + b''.join(dl(U)[:, k].tobytes() for k in range(2)) + D.tobytes() + K.tobytes() + G.tobytes()
open(os.path.join(OUT, 'town.bin'), 'wb').write(gzip.compress(blob, 9)); print('RESULT file %.2f MB' % (os.path.getsize(os.path.join(OUT, 'town.bin'))/1e6), 'total %.1fs' % (time.time() - t0), flush=True)
