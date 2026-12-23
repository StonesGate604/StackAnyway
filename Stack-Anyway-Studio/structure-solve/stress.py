import time,sys
from load import *
import scipy.sparse as sp, scipy.sparse.linalg as sl
from scipy.ndimage import gaussian_filter
import pyamg
t0=time.time(); H=float(sys.argv[1]) if len(sys.argv)>1 else .1  # cm
m={o:x for o,g,k,x in parts()}[0]; w=m.copy(); w.merge_vertices(merge_tex=True,merge_norm=True)
lo=w.bounds[0]-H*.5; n=np.ceil((w.bounds[1]-lo)/H).astype(int)+1
g=np.stack(np.meshgrid(*[np.arange(k) for k in n],indexing='ij'),-1).reshape(-1,3)
ins=w.contains(lo+(g+.5)*H); vox=g[ins]; print('voxels',len(vox),'vol',len(vox)*H**3,w.volume,time.time()-t0)
E,nu=1.,.36   # stress is independent of E; displacement scales with 1/E (per MPa, mm, N)
h=H*10 # mm
C=E/((1+nu)*(1-2*nu))*np.array([[1-nu,nu,nu,0,0,0],[nu,1-nu,nu,0,0,0],[nu,nu,1-nu,0,0,0],[0,0,0,.5-nu,0,0],[0,0,0,0,.5-nu,0],[0,0,0,0,0,.5-nu]])
cor=np.array([[i,j,k] for i in(0,1) for j in(0,1) for k in(0,1)])
def B(x):
    s=2*cor-1; dN=np.stack([s[:,a]/2*np.prod([(1+s[:,b]*x[b])/2 for b in range(3) if b!=a],axis=0) for a in range(3)],1)*2/h
    b=np.zeros((6,24))
    for i in range(8):
        X,Y,Z=dN[i]; b[:,3*i:3*i+3]=[[X,0,0],[0,Y,0],[0,0,Z],[Y,X,0],[0,Z,Y],[Z,0,X]]
    return b
q=1/3**.5; Ke=sum(B(np.array(p)).T@C@B(np.array(p)) for p in np.array(np.meshgrid([-q,q],[-q,q],[-q,q])).reshape(3,-1).T)*(h/2)**3
S=n+1; nid=lambda c:(c[...,0]*S[1]+c[...,1])*S[2]+c[...,2]
en=nid(vox[:,None]+cor[None]); u,inv=np.unique(en,return_inverse=True); inv=inv.reshape(en.shape)
c3=np.stack([u//(S[1]*S[2]),(u//S[2])%S[1],u%S[2]],1); X=lo+c3*H
dof=(inv[:,:,None]*3+np.arange(3)).reshape(len(vox),24); N=3*len(u)
K=sp.coo_matrix((np.tile(Ke.ravel(),len(vox)),(np.repeat(dof,24,1).ravel(),np.tile(dof,(1,24)).ravel())),shape=(N,N)).tocsr()
ax=np.array([.243,2.0]); r=np.hypot(X[:,0]-ax[0],X[:,1]-ax[1])
fix=(X[:,2]<w.bounds[0,2]+H*.8)&(r<1.0); 
piv=np.array([.243,1.663]); pr=np.hypot(X[:,0]-piv[0],X[:,2]-piv[1]); load=(pr<.75)&(X[:,1]>3.9)
print('nodes',len(u),'fix',fix.sum(),'load',load.sum(),'pivot y',X[load,1].min(),X[load,1].max())
free=np.repeat(~fix,3); Kf=K[free][:,free]
rb=np.zeros((N,6)); 
for a in range(3): rb[a::3,a]=1
rb[0::3,3]=-X[:,1];rb[1::3,3]=X[:,0];rb[1::3,4]=-X[:,2];rb[2::3,4]=X[:,1];rb[0::3,5]=X[:,2];rb[2::3,5]=-X[:,0]
ml=pyamg.smoothed_aggregation_solver(Kf.tobsr((3,3)),B=rb[free],max_coarse=300); print('amg',time.time()-t0)
D=C@B(np.zeros(3)); res={}
for name,ds in {'push':(1,1.),'press':(2,-1.)}.items():
    f=np.zeros(N); f[np.nonzero(load)[0]*3+ds[0]]=ds[1]/load.sum()
    U=np.zeros(N); it=[]; U[free]=ml.solve(f[free],tol=1e-7,accel='cg',residuals=it)
    s=U[dof]@D.T; vm=np.sqrt(.5*((s[:,0]-s[:,1])**2+(s[:,1]-s[:,2])**2+(s[:,2]-s[:,0])**2)+3*(s[:,3]**2+s[:,4]**2+s[:,5]**2))
    G=np.zeros(n);M=np.zeros(n);G[tuple(vox.T)]=vm;M[tuple(vox.T)]=1
    # element stress averaged to nodes, then sampled at surface vertices
    nv=np.zeros(len(u));nc=np.zeros(len(u));np.add.at(nv,inv.ravel(),np.repeat(vm,8));np.add.at(nc,inv.ravel(),1);nv/=nc
    from scipy.spatial import cKDTree
    d,i=cKDTree(X).query(m.vertices,k=6);wt=1/(d+H*.3)**2;V=(nv[i]*wt).sum(1)/wt.sum(1)
    far=r>1.3
    j=np.argmax(np.where(far,nv,0))
    print(name,'it',len(it),'max node',nv.max(),'far',nv[j],X[j],'p99.9 elem',np.percentile(vm,99.9),'vert max',V.max(),'disp',np.abs(U).max(),'mean load disp',U.reshape(-1,3)[load].mean(0),time.time()-t0)
    res[name]=V; res[name+'_d']=U.reshape(-1,3)[load].mean(0)
np.savez(f'fea{H}.npz',**res)
