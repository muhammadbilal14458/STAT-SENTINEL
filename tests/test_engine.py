import numpy as np
import pandas as pd
from src.engine import Detector,metrics,threshold,wilson,run
from src.data import NUM,synthetic
from fastapi.testclient import TestClient
from src.app import app

def test_zscore_and_zero_variance():
    df=pd.DataFrame({c:[0.,0.,0.,0.] for c in NUM}); df['duration']=[1,2,3,4]
    d=Detector('zscore').fit(df); assert d.features()==['duration']; assert np.allclose(d.score(df),np.abs(np.array([1,2,3,4])-2.5)/np.sqrt(1.25))
def test_iqr():
    df=pd.DataFrame({c:[0.,0.,0.,0.,0.] for c in NUM}); df['duration']=[0,1,2,3,4]
    d=Detector('iqr').fit(df); x=df.iloc[[0]].copy(); x['duration']=6; assert d.score(x)[0]==1.5

def test_confusion_and_wilson():
    y=np.array([0,0,1,1]); s=np.array([0,2,1,3]); x=metrics(y,s,2)
    assert (x['tn'],x['fp'],x['fn'],x['tp'])==(1,1,1,1); assert x['far']==x['recall']==x['accuracy']==.5
    lo,hi=wilson(1,2); assert lo<.5<hi

def test_threshold():
    y=np.array([0,0,1,1]); s=np.array([0,1,2,3]); assert threshold(y,s,'youden')==2; assert threshold(y,s,'far1')==2
    s=np.array([4,3,2,1]); assert threshold(y,s,'far1')>4

def test_full_pipeline():
    r=run(True, export=False); assert r['mode']=='SYNTHETIC DEMO'
    for m in r['methods'].values():
        for p in m['policies'].values():
            x=p['test']; assert x['tn']+x['fp']+x['fn']+x['tp']==r['counts']['test']; assert len(m['sorted_scores'][0])==x['tn']+x['fp']; assert len(m['sorted_scores'][1])==x['fn']+x['tp']
            t=p['threshold']; assert np.sum(np.array(m['sorted_scores'][0])>=t)==x['fp']; assert np.sum(np.array(m['sorted_scores'][1])>=t)==x['tp']
        assert m['policies']['far1']['validation']['far']<=.01

def test_api():
    with TestClient(app) as c:
        assert c.get('/api/health').json()=={'status':'ok'}; assert c.get('/').status_code==200; assert c.get('/api/results').status_code==200; assert c.get('/plotly.js').status_code==200


def test_no_alert_roc_point_is_available_for_both_policies():
    y = np.array([0, 0, 1, 1])
    scores = np.array([4., 3., 2., 1.])
    for policy in ('youden', 'far1'):
        assert threshold(y, scores, policy) > scores.max()


def test_result_export_preserves_existing_files(tmp_path, monkeypatch):
    import pytest
    import src.engine as engine
    monkeypatch.setattr(engine, 'ROOT', tmp_path)
    output = tmp_path / 'results' / 'demo.json'
    output.parent.mkdir()
    output.write_text('original')
    with pytest.raises(FileExistsError):
        run(True)
    assert output.read_text() == 'original'
    assert list(output.parent.iterdir()) == [output]


def test_modified_z_score_uses_median_and_raw_mad():
    data = pd.DataFrame({column: [0., 0., 0., 0., 0.] for column in NUM})
    data['duration'] = [0, 1, 2, 3, 100]
    detector = Detector('mad').fit(data)
    assert detector.features() == ['duration']
    assert np.isclose(detector.score(data)[-1], .6744897501960817 * 98)


def test_download_preserves_unexpected_existing_dataset(tmp_path, monkeypatch):
    import pytest
    import src.data as data
    monkeypatch.setattr(data, 'ROOT', tmp_path)
    partition = tmp_path / 'data' / 'KDDTrain+.txt'
    partition.parent.mkdir()
    partition.write_bytes(b'existing bytes')
    with pytest.raises(ValueError, match='was preserved'):
        data.download()
    assert partition.read_bytes() == b'existing bytes'
