# Reads the Fusion v20 meshes the page ships with. Needs numpy scipy trimesh embreex pyamg.
import json,gzip,base64,pathlib,numpy as np,trimesh
root=pathlib.Path(__file__).resolve().parent.parent
text=(root/'fusion-data.js').read_text('utf8')
d=json.JSONDecoder().raw_decode(text,text.index('rcFusionArchive=')+16)[0]; raw=gzip.decompress(base64.b64decode(d['mesh']))
def parts():
    out=[]
    for o,(g,k,pose,_) in enumerate(d['instances']):
        if k.startswith('pcb') or g==12: out.append((o,g,k,None)); continue
        off,n,c=d['models'][k]
        v=np.frombuffer(raw,'<f4',3*n,off).reshape(-1,3).astype(float)
        i=np.frombuffer(raw,'<u2',c,off+18*n).reshape(-1,3) if n<65536 else np.frombuffer(raw,'<u4',c,int(np.ceil((off+18*n)/4)*4)).reshape(-1,3)
        M=np.array(pose).reshape(3,4); v=v@M[:,:3].T+M[:,3]
        out.append((o,g,k,trimesh.Trimesh(v,i,process=False)))
    return out
