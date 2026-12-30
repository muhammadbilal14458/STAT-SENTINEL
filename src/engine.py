import argparse, json, hashlib, platform
from collections import Counter
from importlib.metadata import version
from tempfile import NamedTemporaryFile
from pathlib import Path
import numpy as np
import pandas as pd
from scipy.stats import norm
from sklearn.metrics import roc_curve, roc_auc_score, confusion_matrix
from sklearn.model_selection import train_test_split
from .data import ROOT,NUM,load,synthetic
SEED=233661
NORMAL_MAD_FACTOR = .6744897501960817
LOG=['duration','src_bytes','dst_bytes','count','srv_count','dst_host_count','dst_host_srv_count']
class Detector:
    def __init__(self,method,transform='raw'):
        self.method=method; self.transform=transform
    def matrix(self,df):
        x=df[NUM].to_numpy(float).copy()
        if self.transform=='log1p':
            ids=[NUM.index(c) for c in LOG]; x[:,ids]=np.log1p(x[:,ids])
        return x
    def fit(self,normal):
        x=self.matrix(normal)
        if self.method=='zscore':
            self.center=x.mean(0); self.scale=x.std(0,ddof=0)
        elif self.method=='mad':
            self.center=np.median(x,axis=0)
            self.scale=np.median(np.abs(x-self.center),axis=0)
        elif self.method=='iqr':
            self.lo,self.hi=np.quantile(x,[.25,.75],axis=0); self.scale=self.hi-self.lo
        else:
            raise ValueError(f'Unknown detector: {self.method}')
        self.mask=self.scale>1e-12
        if not self.mask.any(): raise ValueError('No nonconstant baseline features')
        return self
    def contributions(self,df):
        x=self.matrix(df)[:,self.mask]; s=self.scale[self.mask]
        if self.method=='zscore': return np.abs(x-self.center[self.mask])/s
        if self.method=='mad':
            return NORMAL_MAD_FACTOR*np.abs(x-self.center[self.mask])/s
        return np.maximum(0,np.maximum((self.lo[self.mask]-x)/s,(x-self.hi[self.mask])/s))
    def score(self,df): return self.contributions(df).max(axis=1)
    def features(self): return np.array(NUM)[self.mask].tolist()

def labels(df): return (df.label!='normal').astype(int).to_numpy()
def threshold(y,s,mode):
    fpr, tpr, thresholds = roc_curve(y, s, drop_intermediate=False)
    # Represent the no-alert ROC point with a JSON-compatible finite cutoff.
    thresholds[0] = np.nextafter(float(np.max(s)), np.inf)
    if mode == 'youden':
        candidates = range(len(thresholds))
        objective = tpr - fpr
    elif mode == 'far1':
        candidates = np.flatnonzero(fpr <= .01)
        objective = tpr
    else:
        raise ValueError(f'Unknown threshold policy: {mode}')
    best = max(candidates, key=lambda i: (objective[i], -fpr[i], thresholds[i]))
    return float(thresholds[best])

def wilson(k,n):
    if not n:return [None,None]
    z=norm.ppf(.975); p=k/n; d=1+z*z/n; mid=(p+z*z/(2*n))/d; rad=z*np.sqrt(p*(1-p)/n+z*z/(4*n*n))/d
    return [float(max(0,mid-rad)),float(min(1,mid+rad))]
def metrics(y,s,t):
    p=s>=t; tn,fp,fn,tp=map(int,confusion_matrix(y,p,labels=[0,1]).ravel()); div=lambda a,b:a/b if b else 0.
    return dict(tn=tn,fp=fp,fn=fn,tp=tp,accuracy=div(tp+tn,len(y)),precision=div(tp,tp+fp),recall=div(tp,tp+fn),far=div(fp,fp+tn),f1=div(2*tp,2*tp+fp+fn),auc=float(roc_auc_score(y,s)),recall_ci=wilson(tp,tp+fn),far_ci=wilson(fp,fp+tn))
def curve(y,s):
    f,p,t=roc_curve(y,s,drop_intermediate=True); ids=np.unique(np.linspace(0,len(f)-1,min(900,len(f)),dtype=int)); return dict(fpr=f[ids].tolist(),tpr=p[ids].tolist())
def run(demo=False, *, export=True, overwrite=False):
    train,test=(synthetic(6000,11),synthetic(2000,19)) if demo else (load('KDDTrain+.txt'),load('KDDTest+.txt'))
    fit,val=train_test_split(train,test_size=.25,random_state=SEED,stratify=labels(train)); normal=fit[fit.label=='normal']; vy,ty=labels(val),labels(test)
    result=dict(mode='SYNTHETIC DEMO' if demo else 'NSL-KDD BENCHMARK',seed=SEED,counts={'train':len(train),'fit':len(fit),'normal_fit':len(normal),'validation':len(val),'test':len(test),'normal_test':int((ty==0).sum()),'attack_test':int(ty.sum())}, methods={}, labels={str(k):int(v) for k,v in test.label.value_counts().items()},provenance={'python':platform.python_version(),'numpy':np.__version__,'pandas':pd.__version__,'scipy':version('scipy'),'scikit_learn':version('scikit-learn'),'test_sha256':None if demo else hashlib.sha256((ROOT/'data/KDDTest+.txt').read_bytes()).hexdigest(),'train_sha256':None if demo else hashlib.sha256((ROOT/'data/KDDTrain+.txt').read_bytes()).hexdigest()})
    for method,default in [('zscore',3.),('iqr',1.5),('mad',3.5)]:
        variants=[]
        for trans in ['raw','log1p']:
            d=Detector(method,trans).fit(normal); vs=d.score(val); variants.append((float(roc_auc_score(vy,vs)),d,vs))
        auc,d,vs=max(variants,key=lambda item:item[0]); ts=d.score(test); contrib=d.contributions(test); feats=d.features(); thresholds={'conventional':default,'youden':threshold(vy,vs,'youden'),'far1':threshold(vy,vs,'far1')}
        policies={k:{'threshold':t,'validation':metrics(vy,vs,t),'test':metrics(ty,ts,t)} for k,t in thresholds.items()}
        # Conventional raw baseline also reported, independent of chosen transform.
        _,raw,rawvs=variants[0]; rawts=raw.score(test)
        rng=np.random.default_rng(SEED); sample=rng.choice(len(test),min(300,len(test)),replace=False)
        rows=[]
        for i in sample:
            top=int(contrib[i].argmax()); rows.append({'id':int(i),'label':str(test.iloc[i].label),'protocol':str(test.iloc[i].protocol_type),'service':str(test.iloc[i].service),'score':float(ts[i]),'feature':feats[top]})
        # Exact metrics for arbitrary threshold via all sorted test scores, not replay sample.
        hist=[]
        for cls in [0,1]:
            a=ts[ty==cls]; hist.append(np.sort(a).tolist())
        attack_labels = test.label.to_numpy()
        top_features = np.asarray(feats)[contrib.argmax(axis=1)]
        diagnostics = {}
        for policy, cutoff in thresholds.items():
            flagged = ts >= cutoff
            by_label = {}
            for label in sorted(set(attack_labels) - {'normal'}):
                mask = attack_labels == label
                by_label[label] = {'count': int(mask.sum()), 'detected': int((flagged & mask).sum())}
            diagnostics[policy] = {
                'attack_labels': by_label,
                'false_alarm_features': dict(Counter(top_features[(ty == 0) & flagged])),
                'missed_attack_features': dict(Counter(top_features[(ty == 1) & ~flagged])),
            }
        result['methods'][method] = {
            'transform': d.transform, 'validation_auc_variants': {v[1].transform: v[0] for v in variants},
            'features': feats, 'excluded': [c for c in NUM if c not in feats], 'policies': policies,
            'raw_conventional': metrics(ty, rawts, default), 'roc_validation': curve(vy, vs),
            'roc_test': curve(ty, ts), 'sorted_scores': hist, 'replay': rows,
            'family': diagnostics['youden']['attack_labels'], 'diagnostics': diagnostics,
        }

    if export:
        output_path = ROOT / 'results' / ('demo.json' if demo else 'benchmark.json')
        output_path.parent.mkdir(exist_ok=True)
        with NamedTemporaryFile(dir=output_path.parent, suffix='.tmp', delete=False, mode='w') as temp:
            temp_path = Path(temp.name)
        try:
            temp_path.write_text(json.dumps(result, allow_nan=False))
            if overwrite:
                temp_path.replace(output_path)
            else:
                output_path.hardlink_to(temp_path)
        finally:
            temp_path.unlink(missing_ok=True)
    return result

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--demo', action='store_true')
    parser.add_argument('--overwrite', action='store_true', help='Replace the existing result for this mode')
    args = parser.parse_args()
    try:
        result = run(args.demo, overwrite=args.overwrite)
    except FileExistsError as error:
        parser.exit(1, f'Existing results were preserved. Use --overwrite to replace them. ({error})\n')
    for method, entry in result['methods'].items():
        print(method, entry['transform'], entry['policies']['youden']['test'])
