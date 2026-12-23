from load import *
P={o:(g,m) for o,g,k,m in parts() if m is not None}; out={}
for o in [0,2,5,6,7,8,12,17,18]:
    m=P[o][1]; n=m.vertex_normals if False else None
    # thickness at face centroids along the inward normal, spread to vertices by the thinnest neighbour
    c=m.triangles_center;fn=m.face_normals;ar=m.area_faces
    ok=ar>1e-7
    loc,ri,ti=m.ray.intersects_location(c[ok]-fn[ok]*2e-3,-fn[ok],multiple_hits=False)
    t=np.full(ok.sum(),np.nan);t[ri]=np.linalg.norm(loc-(c[ok]-fn[ok]*2e-3)[ri],axis=1)*10
    T=np.full(len(c),np.nan);T[ok]=t
    # facing surfaces only: opposite normal within 40 degrees
    good=np.zeros(ok.sum(),bool);good[ri]=(fn[ti]*fn[ok][ri]).sum(1)<-.76
    G=np.zeros(len(c),bool);G[ok]=good
    v=np.full(len(m.vertices),99.);np.minimum.at(v,m.faces[G&(T>.05)].ravel(),np.repeat(T[G&(T>.05)],3))
    A=ar*100;tot=A[G].sum();print(o,P[o][0],'area',round(tot),{x:round(float(A[G&(T<x)].sum()/tot*100),1) for x in(.8,1.2,1.6,2,3)},'p5 area thick',np.round(np.nanpercentile(T[G],5),2))
    out[str(o)]=v
np.savez('walls.npz',**out)
