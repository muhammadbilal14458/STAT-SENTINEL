from io import BytesIO
from pathlib import Path
import hashlib, urllib.request
import numpy as np
import pandas as pd
ROOT=Path(__file__).resolve().parents[1]
COLS='duration protocol_type service flag src_bytes dst_bytes land wrong_fragment urgent hot num_failed_logins logged_in num_compromised root_shell su_attempted num_root num_file_creations num_shells num_access_files num_outbound_cmds is_host_login is_guest_login count srv_count serror_rate srv_serror_rate rerror_rate srv_rerror_rate same_srv_rate diff_srv_rate srv_diff_host_rate dst_host_count dst_host_srv_count dst_host_same_srv_rate dst_host_diff_srv_rate dst_host_same_src_port_rate dst_host_srv_diff_host_rate dst_host_serror_rate dst_host_srv_serror_rate dst_host_rerror_rate dst_host_srv_rerror_rate label difficulty'.split()
NUM=[c for c in COLS[:41] if c not in ['protocol_type','service','flag']]
FILES={'KDDTrain+.txt':(125973,67343,'1b86d2f957b33082081bba410fe129b475efebcc13c9014c3f447c8271aadf95'),'KDDTest+.txt':(22544,9711,'fa46b0935342616aa83b7c2578db355b6a7aaabbc492248172c7a1e8b7ab8f84')}
MIRRORS = (
    'https://raw.githubusercontent.com/jmnwong/NSL-KDD-Dataset/master/',
    'https://raw.githubusercontent.com/defcom17/NSL_KDD/master/',
)
def download():
    from urllib.parse import quote
    from tempfile import NamedTemporaryFile
    for name, (_, _, digest) in FILES.items():
        path = ROOT / 'data' / name
        path.parent.mkdir(exist_ok=True)
        if path.exists():
            if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
                raise ValueError(f'Existing file has an unexpected checksum and was preserved: {path}')
            continue
        errors = []
        for mirror in MIRRORS:
            url = mirror + quote(name)
            temp_path = None
            try:
                with NamedTemporaryFile(dir=path.parent, suffix='.part', delete=False) as tmp:
                    temp_path = Path(tmp.name)
                    with urllib.request.urlopen(url, timeout=45) as response:
                        tmp.write(response.read())
                if hashlib.sha256(temp_path.read_bytes()).hexdigest() != digest:
                    raise ValueError('Checksum mismatch')
                try:
                    path.hardlink_to(temp_path)
                except FileExistsError:
                    if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
                        raise ValueError(f'Existing file has an unexpected checksum and was preserved: {path}')
                print(f'Verified {name} from {url}')
                break
            except (OSError, ValueError) as error:
                errors.append(f'{url}: {error}')
            finally:
                if temp_path is not None:
                    temp_path.unlink(missing_ok=True)
        else:
            raise RuntimeError(f'{name}: {errors}. Download the full comma-separated partitions from a verified mirror into data/.')
def load(name):
    p=ROOT/'data'/name
    n,normal,digest=FILES[name]
    raw=p.read_bytes()
    if hashlib.sha256(raw).hexdigest()!=digest: raise ValueError(f'Checksum mismatch: {name}')
    df=pd.read_csv(BytesIO(raw),header=None)
    if df.shape!=(n,43): raise ValueError(f'Unexpected shape {df.shape}')
    df.columns=COLS
    if df.isna().any().any() or not np.isfinite(df[NUM].to_numpy(float)).all() or (df[NUM]<0).any().any(): raise ValueError('Invalid data values')
    if (df.label=='normal').sum()!=normal: raise ValueError('Unexpected normal count')
    if not df.difficulty.between(0, 21).all() or not df.label.str.fullmatch(r'[a-z0-9_]+').all():
        raise ValueError('Expected attack-type labels and NSL-KDD difficulty levels')
    return df

def synthetic(n,seed):
    rng=np.random.default_rng(seed); y=rng.random(n)<.35
    d={c:rng.gamma(2,2,n) for c in NUM}
    for c in ['duration','src_bytes','dst_bytes','count','srv_count']:
        d[c]=rng.lognormal(3,1,n); d[c][y]*=rng.uniform(1.4,5,y.sum())
    for c in NUM:
        if c.endswith('_rate'): d[c]=rng.beta(2,6,n); d[c][y]=rng.beta(4,3,y.sum())
    d.update(protocol_type=rng.choice(['tcp','udp','icmp'],n),service='synthetic',flag='SF',label=np.where(y,'synthetic_anomaly','normal'),difficulty=0)
    return pd.DataFrame(d)[COLS]
if __name__=='__main__': download()
