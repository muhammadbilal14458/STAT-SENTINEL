import json
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse, Response
from fastapi.staticfiles import StaticFiles
from plotly.offline import get_plotlyjs
from .data import ROOT
app=FastAPI(title='STAT-SENTINEL',version='1.0.0')
@app.get('/api/results')
def results():
    for f in ['benchmark.json','demo.json']:
        p=ROOT/'results'/f
        if p.exists(): return json.loads(p.read_text())
    raise HTTPException(404,'Run python -m src.engine or python -m src.engine --demo')
@app.get('/api/health')
def health(): return {'status':'ok'}
@app.get('/plotly.js')
def plotly(): return Response(get_plotlyjs(),media_type='application/javascript')
app.mount('/assets',StaticFiles(directory=ROOT/'web'),name='assets')
@app.get('/')
def home(): return FileResponse(ROOT/'web/index.html')
