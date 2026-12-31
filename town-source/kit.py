# Small modelling kit: every surface is a "chart" with its own flat UV, so light can be baked without an unwrap step.
import math, random
import numpy as np
from mathutils import Matrix, Vector
from mathutils.geometry import tessellate_polygon

PAL = {}          # name -> index
HEX = []          # index -> hex
def pal(name, hexv):
    PAL[name] = len(HEX); HEX.append(hexv)

PLAIN, BRICK, STONE, GLASS, LEAF, PAVE, FAR = 0, 1, 2, 3, 4, 5, 6
D0 = [1.0]        # light detail of whatever is being built

pos, colr, flg, tri = [], [], [], []       # per vertex, per vertex, per vertex, faces
charts = []                                # (first vertex, count, uv array, w, h)
T = [Matrix.Identity(4)]

class at:
    """with at(x,y,z,rot): local frame"""
    def __init__(s, x=0, y=0, z=0, rot=0, m=None, scale=1):
        s.m = m if m is not None else Matrix.Translation((x, y, z)) @ Matrix.Rotation(rot, 4, 'Z') @ Matrix.Scale(scale, 4)
    def __enter__(s): T.append(T[-1] @ s.m)
    def __exit__(s, *a): T.pop()

def _put(pts, uv, faces, col, flag, dens):
    m = T[-1]; base = len(pos); c = PAL[col] if isinstance(col, str) else col
    for p in pts:
        q = m @ Vector(p); pos.append((q.x, q.y, q.z)); colr.append(c); flg.append(flag)
    sc = m.median_scale * D0[0]
    uv = np.array(uv, dtype=float); uv -= uv.min(0); w, h = uv.max(0)
    charts.append([base, len(pts), uv * sc * dens, w * sc * dens, h * sc * dens])
    tri.extend((base + a, base + b, base + c2) for a, b, c2 in faces)

def poly(loops, n, col, flag=PLAIN, dens=1):
    """flat polygon; loops = one contour, or [outer, hole, ...]; n = direction it must face"""
    if not isinstance(loops[0][0], (tuple, list, Vector)): loops = [loops]
    loops = [[Vector(p) for p in l] for l in loops]; pts = [p for l in loops for p in l]
    n = Vector(n).normalized()
    u = n.cross(Vector((0, 0, 1)));  u = u.normalized() if u.length > .01 else Vector((1, 0, 0))
    v = n.cross(u)
    if len(pts) == 4 and len(loops) == 1: fs = [(0, 1, 2), (0, 2, 3)]
    else: fs = [tuple(f) for f in tessellate_polygon(loops)]
    out = []
    for a, b, c in fs:
        k = (pts[b] - pts[a]).cross(pts[c] - pts[a])
        if k.length < 1e-9: continue
        out.append((a, b, c) if k.dot(n) > 0 else (a, c, b))
    _put(pts, [(p.dot(u), p.dot(v)) for p in pts], out, col, flag, dens)

def grid(P, col, flag=PLAIN, inv=False, ref=None, dens=1, face=None):
    """surface through rows of points; faces away from ref (or towards `face`)"""
    P = [[Vector(p) for p in r] for r in P]; m, n = len(P), len(P[0]); pts = [p for r in P for p in r]
    lu = [0]; lv = [0]
    for j in range(1, n): lu.append(lu[-1] + max((P[i][j] - P[i][j-1]).length for i in range(m)))
    for i in range(1, m): lv.append(lv[-1] + max((P[i][j] - P[i-1][j]).length for j in range(n)))
    c = Vector(ref) if ref is not None else sum(pts, Vector()) / len(pts)
    fs, vote = [], 0
    for i in range(m - 1):
        for j in range(n - 1):
            a, b, d, e = i*n + j, i*n + j + 1, (i+1)*n + j + 1, (i+1)*n + j
            k = (pts[d] - pts[a]).cross(pts[e] - pts[b])
            vote += k.dot(Vector(face)) if face is not None else k.dot((pts[a] + pts[d]) / 2 - c)
            fs += [(a, b, d), (a, d, e)]
    if (vote < 0) != inv: fs = [(a, c2, b) for a, b, c2 in fs]
    pts_ok = [f for f in fs if (pts[f[1]] - pts[f[0]]).cross(pts[f[2]] - pts[f[0]]).length > 1e-10]
    _put(pts, [(lu[j], lv[i]) for i in range(m) for j in range(n)], pts_ok, col, flag, dens)

def close(l): return list(l) + [l[0]]

def box(x0, x1, y0, y1, z0, z1, col, flag=PLAIN, bottom=False, top=None, dens=1):
    a, b, c, d = (x0, y0), (x1, y0), (x1, y1), (x0, y1)
    for p, q, n in ((a, b, (0, -1, 0)), (b, c, (1, 0, 0)), (c, d, (0, 1, 0)), (d, a, (-1, 0, 0))):
        poly([(p[0], p[1], z0), (q[0], q[1], z0), (q[0], q[1], z1), (p[0], p[1], z1)], n, col, flag, dens)
    poly([(x, y, z1) for x, y in (a, b, c, d)], (0, 0, 1), top or col, PLAIN if top else flag, dens)
    if bottom: poly([(x, y, z0) for x, y in (a, b, c, d)], (0, 0, -1), col, flag, dens)

def rrect(w, d, r, k=3):
    out = []
    for cx, cy, a0 in ((w/2 - r, -d/2 + r, -90), (w/2 - r, d/2 - r, 0), (-w/2 + r, d/2 - r, 90), (-w/2 + r, -d/2 + r, 180)):
        for i in range(k + 1):
            a = math.radians(a0 + 90 * i / k); out.append((cx + r*math.cos(a), cy + r*math.sin(a)))
    return out

def rbox(w, d, z0, z1, col, flag=PLAIN, r=.22, top=True, topcol=None, bottom=False, dens=1):
    o = rrect(w, d, r)
    grid([[(x, y, z) for x, y in close(o)] for z in (z0, z1)], col, flag, ref=(0, 0, (z0+z1)/2), dens=dens)
    if top: poly([(x, y, z1) for x, y in o], (0, 0, 1), topcol or col, dens=dens)
    if bottom: poly([(x, y, z0) for x, y in o], (0, 0, -1), col, dens=dens)

def lathe(prof, col, n=16, flag=PLAIN, x=0, y=0, z=0, cap=True, a0=0, a1=360, dens=1):
    """prof = [(radius, height)...] from bottom to top"""
    an = [math.radians(a0 + (a1 - a0) * i / n) for i in range(n + 1)]
    grid([[(x + r*math.cos(a), y + r*math.sin(a), z + h) for a in an] for r, h in prof], col, flag, ref=(x, y, z + (prof[0][1] + prof[-1][1])/2), dens=dens)
    if cap and prof[-1][0] > .02:
        r, h = prof[-1]; poly([(x + r*math.cos(a), y + r*math.sin(a), z + h) for a in an[:-1]], (0, 0, 1), col, flag, dens)

def ball(x, y, z, r, col, n=12, m=7, flag=PLAIN, sz=1, dens=1):
    lathe([(r*math.sin(math.pi*i/m), -r*sz*math.cos(math.pi*i/m)) for i in range(m + 1)], col, n, flag, x, y, z, cap=False, dens=dens)

def tube(path, r, col, n=6, flag=PLAIN, dens=1):
    path = [Vector(p) for p in path]; rows = []
    for i, p in enumerate(path):
        t = (path[min(i+1, len(path)-1)] - path[max(i-1, 0)]).normalized()
        u = t.cross(Vector((0, 0, 1))); u = u.normalized() if u.length > .05 else Vector((1, 0, 0)); v = t.cross(u)
        rr = r[i] if isinstance(r, (list, tuple)) else r
        rows.append([p + (u*math.cos(k*2*math.pi/n) + v*math.sin(k*2*math.pi/n))*rr for k in range(n + 1)])
    # vote against the path itself, so bent tubes keep facing out
    P = rows; a, b, d = P[0][0], P[0][1], P[1][0]
    face = (P[0][0] - path[0])
    k = (b - a).cross(d - a); flip = k.dot(face) < 0
    m, nn = len(P), n + 1; pts = [q for rw in P for q in rw]; fs = []
    for i in range(m - 1):
        for j in range(n):
            q = [i*nn + j, i*nn + j + 1, (i+1)*nn + j + 1, (i+1)*nn + j]
            if flip: q = q[::-1]
            fs += [(q[0], q[1], q[2]), (q[0], q[2], q[3])]
    L = [0]
    for i in range(1, m): L.append(L[-1] + (path[i] - path[i-1]).length)
    R = (max(r) if isinstance(r, (list, tuple)) else r) * 2 * math.pi / n
    _put(pts, [(j*R, L[i]) for i in range(m) for j in range(nn)], fs, col, flag, dens)

def ring(cx, cy, cz, R, r, col, axis='y', n=24, k=8, a0=0, a1=360):
    pth = []
    for i in range(n + 1):
        a = math.radians(a0 + (a1 - a0)*i/n); c, s = R*math.cos(a), R*math.sin(a)
        pth.append((cx + c, cy, cz + s) if axis == 'y' else (cx + c, cy + s, cz) if axis == 'z' else (cx, cy + c, cz + s))
    tube(pth, r, col, k)

# ---- things that sit on a facade. Local frame: x right, z up, wall at y=0, outside is -y
def arch(w, h, n=10, x=0, z=0, point=0):
    """rectangle h high with a round (or slightly pointed) top"""
    R = w/2; o = [(x - R, z), (x + R, z)]
    for i in range(n + 1):
        a = math.pi * i / n
        o.append((x + R*math.cos(a), z + h + R*math.sin(a)*(1 + point*math.sin(a)**6)))
    return o

def plate(o, y, t, col, flag=PLAIN, sides=True, dens=1):
    poly([(x, -(y + t), z) for x, z in o], (0, -1, 0), col, flag, dens)
    if sides:
        cx = sum(p[0] for p in o)/len(o); cz = sum(p[1] for p in o)/len(o)
        grid([[(x, -y, z) for x, z in close(o)], [(x, -(y + t), z) for x, z in close(o)]], col, flag, ref=(cx, -(y + t/2), cz), dens=dens)

def frame(o, i, y, t, col, flag=PLAIN, dens=1):
    """flat ring between two contours with the same number of points"""
    grid([[(x, -(y + t), z) for x, z in close(o)], [(x, -(y + t), z) for x, z in close(i)]], col, flag, face=(0, -1, 0), dens=dens)
    cx = sum(p[0] for p in o)/len(o); cz = sum(p[1] for p in o)/len(o); ref = (cx, -(y + t/2), cz)
    grid([[(x, -y, z) for x, z in close(o)], [(x, -(y + t), z) for x, z in close(o)]], col, flag, ref=ref, dens=dens)
    grid([[(x, -y, z) for x, z in close(i)], [(x, -(y + t), z) for x, z in close(i)]], col, flag, ref=ref, inv=True, dens=dens)

def rect(x0, x1, z0, z1): return [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]
