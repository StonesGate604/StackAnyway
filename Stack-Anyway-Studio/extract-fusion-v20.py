"""Rebuild fusion-data.js from the single RoboCam v20 archive. Optional, not part of the HTML build.

Run python extract-fusion-v20.py [path-to-f3z] on Windows with NumPy, manifold3d 4.0.0 and Git for Windows.
This script is specific to the saved scene in this exact archive. Body indices and instance
offsets are not portable between Fusion saves. It reads cached OGS display triangles and
occurrence transforms. The camera uses eight simple extrusions from ASM points and cylinder
records, with sampled circles. Materials and review groups are assigned for the web viewer.
"""
from pathlib import Path
from functools import lru_cache
import sys, hashlib, zipfile, json, re, math, io, struct, gzip, base64
import ctypes as ct
import numpy as np
base = Path(__file__).resolve().parent
f = Path(sys.argv[1]) if len(sys.argv) > 1 else base.parents[1] / '04 调研与参考/RoboCam 案例研究/资料/01-原始工程/robocam（真）.f3z'
digest = hashlib.sha256(f.read_bytes()).hexdigest()
if digest != 'acf9210f3ab0b3671d443f2d02936d3ad956dffbefc61e70e78ab11b84fb1cd2':
    raise ValueError('Expected the original robocam v20 Fusion archive.')
z = zipfile.ZipFile(f)

def sub(i):
    return zipfile.ZipFile(io.BytesIO(z.read(items[i])))
items = [n for n in z.namelist() if zipfile.is_zipfile(io.BytesIO(z.read(n)))]
dll = ct.CDLL('C:/Program Files/Git/mingw64/bin/libzstd.dll')

def read(a, n):
    n = next((n1 for n1 in a.infolist() if n1.filename.endswith(n)))
    if n.compress_type != 93:
        return a.read(n)
    p = n.header_offset
    data = a.fp.getvalue()
    j = p + 30 + sum(struct.unpack_from('<HH', data, p + 26))
    dst = ct.create_string_buffer(n.file_size)
    assert dll.ZSTD_decompress(dst, n.file_size, data[j:j + n.compress_size], n.compress_size) == n.file_size
    return dst.raw

def og(i):
    a = sub(i)
    return (read(a, '/world'), read(a, '/stream_mesh_000'))

def strings(w):
    return [(s.start() - 4, s.group()[::2].decode()) for s in re.finditer(b'(?:[\\x20-\\x7E]\\x00){3,}', w)]

def loc(w, k):
    return [m.start() - 4 for m in re.finditer(k.encode('utf-16le'), w)]

def chunks(w, m):
    out = []
    for p in loc(w, 'AIndexBuffer'):
        a, b = struct.unpack_from('<II', w, p - 9)
        x, y = struct.unpack_from('<II', w, p + 69)
        if x == a + b and x + y <= len(m) and (y > 0) and (a % 4 == 0):
            idx = np.frombuffer(m, dtype='<u4', count=y // 4, offset=x)
            stride = b / (int(idx.max()) + 1)
            if stride == 56:
                out.append((p, np.frombuffer(m, dtype='<f4', offset=a, count=b // 4).reshape(-1, 14)[:, :6], idx))
    return out

def tree(w):
    nodes = [dict(nodes=[], ix=-1)]
    stack = [nodes[0]]
    for p, v in strings(w):
        cur = stack[-1]
        if v in ('SingleNodeWorld', 'ARenderList'):
            node = dict(nodes=[], ix=p, tag=v[0], end=None)
            cur['nodes'].append(node)
            stack.append(node)
            nodes.append(node)
        elif v == 'WorldSerializerEndMark':
            cur['end'] = p
            stack.pop()
        elif v in ('Instance', 'Body', 'Component'):
            cur['nodes'].append(dict(ix=p, tag=v[0], nodes=[]))
    return nodes

def getb(j):
    w, m = og(j)
    s = strings(w)
    chunks1 = chunks(w, m)
    polys = []
    node = 0
    for p, t in s:
        if t == 'GroupNode':
            node = p
        if t == 'Body':
            arr = [(a, idx) for q, a, idx in chunks1 if node < q < p]
            polys.append((p, arr))
    return polys

def trans(w, p):
    assert w[p + 4:p + 8] == b'T\x00r\x00', p
    return np.frombuffer(w, dtype='<f4', offset=p + 45, count=16).reshape(4, 4).T.astype(float)

@lru_cache(None)
def parsearch(i):
    w, m = og(i)
    nodes = tree(w)
    byid = {}
    for n in nodes:
        if n.get('tag') == 'S':
            n['ref'] = w[n['ix'] + 68:n['ix'] + 100]
            byid.setdefault(n['ref'], n)
    polys = getb(i)
    ids = {p: (ix, o) for ix, (p, o) in enumerate(polys)}

    def emit(group, parent):
        if group.get('tag') == 'S':
            parent = parent @ trans(w, group['end'] + 76)
            group = byid[group['ref']]
        for c in group['nodes']:
            if c['tag'] == 'B':
                ix, o = ids[c['ix']]
                if o:
                    yield (ix, parent, o)
            else:
                yield from emit(c, parent)
    return list(emit(nodes[0], np.eye(4)))

def camera():
    a = sub(1)
    out = []
    for n in a.namelist():
        if not n.endswith('.smb'):
            continue
        b = read(a, n)
        ps = np.array([struct.unpack_from('3d', b, p.end() + 16) for p in re.finditer(b'\r\x05point', b)])
        centers = np.array([struct.unpack_from('3d', b, p.end() + 16) for p in re.finditer(b'cone\r\x07surface', b)])[:, :2] if b'cone' in b else np.empty((0, 2))
        lo, hi = (ps.min(0), ps.max(0))

        def circle(o, r):
            return [[o[0] + r * math.cos(i * math.pi / 40), o[1] + r * math.sin(i * math.pi / 40)] for i in range(80)]
        holes = []
        if len(ps) >= 8:
            ext = [[lo[0], lo[1]], [hi[0], lo[1]], [hi[0], hi[1]], [lo[0], hi[1]]]
            for c in centers:
                holes.append(circle(c, np.min(np.linalg.norm(ps[:, :2] - c, axis=1))))
        else:
            rs = np.linalg.norm(ps[:, :2] - centers[0], axis=1)
            ext = circle(centers[0], rs.max())
            if len(centers) > 1:
                holes.append(circle(centers[0], rs.min()))
        out.append([ext, holes, lo[2], hi[2], 'pcb' if len(holes) > 1 else 'gold' if len(centers) > 1 and hi[2] < 0.2 else 'glass' if len(ps) == 2 else 'black'])
    return out

def union_pcb(src):
    import manifold3d as md
    components=[]
    colors={}
    for i,t,parts in parsearch(src):
        v=np.concatenate([a[:,:3][ix] for a,ix in parts])
        _,first,idx=np.unique(v.round(5),axis=0,return_index=True,return_inverse=True)
        vertices=v[first]@t[:3,:3].T + t[:3,3]
        faces=idx.reshape(-1,3)
        if np.linalg.det(t[:3,:3])<0:faces=faces[:,::-1]
        mesh=md.Mesh(np.ascontiguousarray(vertices,dtype='f'),np.ascontiguousarray(faces,dtype=np.uint32))
        part=md.Manifold(mesh).as_original()
        assert part.status() == md.Error.NoError and part.volume() > 0
        components.append(part)
        colors[part.original_id()]='pcb' if i==0 else 'led' if src==4 and i==2 else 'silver' if src==4 or i%5==0 else 'black'
    merged=md.Manifold.batch_boolean(components,md.OpType.Add)
    assert merged.status() == md.Error.NoError and not merged.is_empty()
    print('PCB', src, 'sources',len(components),'connected shells',len(merged.decompose()))
    mesh=merged.calculate_normals(32).to_mesh()
    # Preserve the original display materials as index ranges on one mesh.
    batches={}
    for j,key in enumerate(mesh.run_original_id):
        first,last=mesh.run_index[j:j+2]
        batches.setdefault(colors[key],[]).append(mesh.tri_verts.ravel()[first:last])
    batches={name:np.concatenate(blocks) for name,blocks in batches.items()}
    groups=[[name,len(a)] for name,a in batches.items()]
    return [(mesh.vert_properties,np.concatenate(list(batches.values())))],groups

def pack():
    raw = bytearray()
    models = {}
    instances = []

    def send(id, parts, pose, key, material):
        if key not in models:
            vs = []
            ix = []
            nv = 0
            for a, tri in parts:
                vs.append(a)
                ix.append(tri + nv)
                nv += len(a)
            v = np.concatenate(vs)
            index = np.concatenate(ix)
            assert index.max() < nv and len(index) % 3 == 0
            assert np.isfinite(v).all()
            off = len(raw)
            raw.extend(v[:, :3].astype('<f4').tobytes())
            raw.extend((np.clip(v[:, 3:6], -1, 1) * 32767).round().astype('<i2').tobytes())
            if nv >= 65536:
                raw.extend(bytes(-len(raw) % 4))
            raw.extend(index.astype('<u2' if nv < 65536 else '<u4').tobytes())
            raw.extend(bytes(-len(raw) % 4))
            models[key] = [off, nv, len(index)]
        instances.append([id, key, pose[:3].round(7).ravel().tolist(), material])
    w, m = og(3)
    groups = {1: 11, 2: 12, 5: 5, 6: 13, 7: 13, 8: 5, 10: 4, 11: 1, 14: 3, 15: 13, 16: 13, 17: 13, 18: 2, 20: 6, 22: 6, 24: 6, 26: 6, 29: 3, 30: 5}
    for i, pose, o in parsearch(3):
        send(groups[i], o, pose, 'r' + str(i), {1: 'black', 3: 'inside', 6: 'servo', 12: 'monitor'}.get(groups[i], 'green'))
    for src, p, id in [(0, 2205209, 8), (4, 2970776, 7), (5, 2969930, 9), (5, 2971199, 9), (5, 3421159, 10)]:
        xform = trans(w, p - 253)
        if src in (0, 4):
            geometry, material_runs = union_pcb(src)
            send(id, geometry, xform, f'pcb{src}', material_runs)
        else:
            for i, pose, o in parsearch(src):
                send(id, o, xform @ pose, f'b{src}_{i}', 'servo')
    comp = gzip.compress(raw, 6, mtime=0)
    print(len(models), len(instances), len(raw), len(comp), sum((models[key][2] for id, key, p, m in instances)) // 3)
    obj = dict(source=f.name, version=20, digest=digest, models=models, instances=instances, camera=camera(), cameraPose=trans(w, 2970353 - 253)[:3].round(7).ravel().tolist(), mesh=base64.b64encode(comp).decode())
    path = base / 'fusion-data.js'
    path.write_text('// From robocam（真）.f3z v20. Native Fusion render meshes in centimetres, indexed by body and occurrence.\nconst rcFusionArchive=' + json.dumps(obj, separators=(',', ':')) + ';\n', encoding='utf8', newline='\n')
if __name__ == '__main__':
    pack()
