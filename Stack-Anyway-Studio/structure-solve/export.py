# Run in this folder: python stress.py 0.07, python clearance.py, python walls.py, then this.
from load import *
import base64
P={o:m for o,g,k,m in parts() if m is not None}
W=np.load('walls.npz'); f=np.load('fea0.07.npz')
b=lambda a:base64.b64encode(np.clip(np.round(a),0,255).astype('u1').tobytes()).decode()
top=max(f['push'].max(),f['press'].max()); print('top',top,f['push'].max(),f['press'].max(),f['push_d'],f['press_d'])
R=json.load(open('clash.json'))
rows=[[a,round(x[0][0],2),x[0][1],x[0][2],x[0][3],[round(q,2) for q in x[0][4]]] for a,x in R]
ms={k:float(np.min(W[str(k)])) for k in [0,2,5,6,7,8,12,17,18]}; print(ms)
thin={}
for k in ms:
    mm=P[k]; vv=W[str(k)][mm.faces].min(1); A=mm.area_faces; g=vv<90
    o=np.argsort(vv[g]); c=np.cumsum(A[g][o])/A[g].sum(); thin[k]=round(float(vv[g][o][np.searchsorted(c,.03)]),2)
print(thin)
out={'stress':{'part':0,'top':round(float(top),4),'push':b(f['push']/top*255),'press':b(f['press']/top*255),'move':{'push':round(float(f['push_d'][1]),1),'press':round(float(-f['press_d'][2]),1)}},
 'clash':rows,'walls':{'scale':6,'thin':thin,'parts':{str(k):b(np.minimum(W[str(k)],6)/6*255) for k in ms}}}
s='// Computed once from the Fusion v20 meshes by structure-solve. Stress is per newton,\n// wall thickness is measured along the inward normal, clearance comes from sampled surfaces.\nconst rcStructure='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n'
open(root/'structure-data.js','w').write(s);print(len(s))
