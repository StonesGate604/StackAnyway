from load import *
from scipy.spatial import cKDTree
P={o:(k,m) for o,g,k,m in parts() if m is not None}
W={}
def pts(o,n):
    if (o,n) not in W: W[o,n]=trimesh.sample.sample_surface(P[o][1],n,seed=1)[0]
    return W[o,n]
def T(axis,c,deg):
    return trimesh.transformations.rotation_matrix(np.radians(deg),axis,c)
import multiprocessing as mp, json
sets=[('颈座',[7,8,12],[0]),('上夹座',[7,12],[6]),('舵机',[8],[13,14,15,16])]
def one(a):
    M=T([1,0,0],[0,2.4261,1.6628],a); best=[]
    for nm,hs,ss in sets:
        for h in hs:
            for s in ss:
                A=trimesh.transform_points(pts(h,60000),M);B=pts(s,60000)
                lo,hi=P[s][1].bounds;near=((A>lo-.8)&(A<hi+.8)).all(1)
                if not near.any(): continue
                A=A[near];d,i=cKDTree(B).query(A);j=d.argmin();g=d[j]*10;p=A[j]
                ins=P[s][1].contains(A)
                Bi=trimesh.transform_points(B,np.linalg.inv(M));ia=P[h][1].contains(Bi) if h!=8 else np.zeros(len(B),bool)
                dep=0
                if ins.sum()>15: q=d*ins;dep=max(dep,q.max()*10);p=A[q.argmax()]
                if ia.sum()>15:
                    e=cKDTree(A).query(B[ia])[0]; 
                    if e.max()*10>dep: dep=e.max()*10;p=B[ia][e.argmax()]
                best.append((round(-dep if dep>.12 else g,2),nm,h,s,np.round(p,2).tolist()))
    return a,sorted(best,key=lambda x:x[0])
with mp.Pool(4) as pool: R=pool.map(one,list(range(-40,41,2)))
for a,b in R: print(a,[x[:4] for x in b[:3]],b[0][4])
json.dump(R,open('clash.json','w'),default=float)
