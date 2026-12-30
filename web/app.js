'use strict';
const $=id=>document.getElementById(id), pct=x=>(x*100).toFixed(2)+'%', num=x=>Number(x).toLocaleString(), fmt=x=>Number(x).toPrecision(5), esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let data,page='overview',timer=null,replayIndex=0,manual=null;
const titles={overview:'Command center',monitor:'Intrusion monitor',lab:'Statistical laboratory',threshold:'Threshold laboratory',compare:'AI vs analyst',dataset:'Dataset intelligence',research:'Research & validation'};
const methods={zscore:'Z-score',iqr:'IQR',mad:'Modified Z-score'};
const formulas={
    zscore:'Z = |x − μ| / σ using the fitted population standard deviation.',
    iqr:'IQR = Q3 − Q1. The score is max(0, (Q1 − x)/IQR, (x − Q3)/IQR).',
    mad:'Modified Z = 0.67449 × |x − median| / MAD, where MAD is the median absolute deviation from the median.'
};
const m=()=>data.methods[$('engine').value], p=()=>m().policies[$('policy').value];
const panel=(title,body,k='ANALYSIS MODULE')=>`<article class="panel"><div class="kicker">${k}</div><h2>${title}</h2>${body}</article>`;
const plot=(id,cls='')=>`<div class="plot ${cls}" id="${id}"></div>`;
const metric=(n,v,s)=>`<div class="metric"><h3>${n}</h3><strong>${v}</strong><small>${s}</small></div>`;
const metrics=x=>`<div class="metrics">${metric('Attack recall',pct(x.recall),`${num(x.tp)} / ${num(x.tp+x.fn)} attacks detected`)}${metric('False-alarm rate',pct(x.far),`${num(x.fp)} normal records flagged`)}${metric('ROC-AUC',x.auc.toFixed(4),'Threshold-independent discrimination')}${metric('F1 score',x.f1.toFixed(4),`Accuracy ${pct(x.accuracy)} • Precision ${pct(x.precision)}`)}</div>`;
const table=(headers,rows)=>`<div class="scroll"><table><thead><tr>${headers.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const matrix=x=>`<div class="matrix">${[['True negative',x.tn,'green'],['False positive',x.fp,'red'],['False negative',x.fn,'red'],['True positive',x.tp,'green']].map(([n,v,c])=>`<div class="cell"><small>${n}</small><b class="${c}">${num(v)}</b></div>`).join('')}</div><p class="muted">95% Wilson interval: recall ${x.recall_ci?.map(pct).join(' – ')||'not calculated'}; FAR ${x.far_ci?.map(pct).join(' – ')||'not calculated'}. Intervals assume independent observations.</p>`;
const colors=()=>{let s=getComputedStyle(document.body);return Object.fromEntries(['text','muted','accent','blue','red','warn','grid','panel'].map(k=>[k,s.getPropertyValue('--'+k).trim()]))};
function draw(id,traces,layout={}){let el=$(id);if(!el)return;let c=colors();let axis={gridcolor:c.grid,zerolinecolor:c.grid,automargin:true};const axisOptions=options=>({...axis,...options,...(typeof options?.title==='string'?{title:{text:options.title}}:{})});Plotly.newPlot(el,traces,{paper_bgcolor:'transparent',plot_bgcolor:'transparent',font:{color:c.muted,family:'system-ui',size:12},margin:{l:58,r:18,t:16,b:52},xaxis:axisOptions(layout.xaxis),yaxis:axisOptions(layout.yaxis),legend:{orientation:'h',y:1.12},...Object.fromEntries(Object.entries(layout).filter(([k])=>!['xaxis','yaxis'].includes(k)))},{responsive:true,displaylogo:false,toImageButtonOptions:{format:'svg',filename:id},modeBarButtonsToRemove:['lasso2d','select2d']});}
function roc(id,split='test',point=p()[split]){let c=colors(), traces=Object.entries(data.methods).map(([k,v],i)=>({x:v['roc_'+split].fpr,y:v['roc_'+split].tpr,name:methods[k],type:'scatter',mode:'lines',line:{color:[c.accent,c.blue,c.warn][i],width:2.5}}));traces.push({x:[0,1],y:[0,1],mode:'lines',name:'Chance',line:{dash:'dot',color:c.muted}});if(point)traces.push({x:[point.far],y:[point.recall],mode:'markers',name:'Operating point',marker:{size:12,color:c.warn}});draw(id,traces,{xaxis:{title:'False-positive rate',range:[0,1]},yaxis:{title:'True-positive rate',range:[0,1]}});}
function distribution(id){let c=colors();draw(id,m().sorted_scores.map((a,i)=>({x:a.map(x=>Math.log10(1+x)),type:'histogram',name:i?'Attack':'Normal',histnorm:'probability',opacity:.65,marker:{color:i?c.red:c.accent},nbinsx:45})),{barmode:'overlay',xaxis:{title:'log₁₀(1 + anomaly score)'},yaxis:{title:'Within-class proportion'},shapes:[{type:'line',x0:Math.log10(1+p().threshold),x1:Math.log10(1+p().threshold),y0:0,y1:1,yref:'paper',line:{color:c.warn,dash:'dash'}}]});}
function radar(rows=m().replay.slice(0,45)){
    const t=p().threshold;
    const maxRadius=Math.log1p(Math.max(0,...m().replay.map(record=>record.score)))||1;
    return `<svg class="radar" viewBox="0 0 300 250" aria-label="Replay sample polar display; angle is sample order and radius is normalized score"><defs><linearGradient id="beam"><stop stop-color="var(--accent)" stop-opacity=".35"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>${[25,50,75,100].map(r=>`<circle cx="150" cy="125" r="${r}" fill="none" stroke="var(--line)"/>`).join('')}<path d="M50 125H250M150 25V225" stroke="var(--line)"/><g class="sweep"><path d="M150 125 L150 25 A100 100 0 0 1 220 54 Z" fill="url(#beam)"/><path d="M150 125V25" stroke="var(--accent)"/></g>${rows.map((r,i)=>{let a=i*2*Math.PI/rows.length,rad=95*Math.log1p(r.score)/maxRadius;return `<circle cx="${150+rad*Math.cos(a)}" cy="${125+rad*Math.sin(a)}" r="3" fill="${r.score>=t?'var(--red)':'var(--accent)'}" opacity=".85"><title>Record ${r.id}; score ${fmt(r.score)}</title></circle>`}).join('')}<circle cx="150" cy="125" r="4" fill="var(--accent)"/></svg><p class="muted">Replay sample • radius = log anomaly score; angle = sample order. Not geographic or live traffic.</p>`;}
function rows(records,t){return records.map(r=>[r.id,esc(r.protocol),esc(r.service),fmt(r.score),`<span class="${r.score>=t?'red':'green'}">${r.score>=t?'FLAGGED':'CLEAR'}</span>`,esc(r.label),esc(r.feature)]);}
const rowheads=['Record','Protocol','Service','Score','Decision','True label','Top contributor'];
function render(){if(!data)return;clearInterval(timer);timer=null;document.querySelectorAll('.plot').forEach(el=>Plotly.purge(el));$('title').textContent=titles[page];let x=p().test, out=$('content'), c=colors();document.querySelectorAll('nav button').forEach(b=>{const active=b.dataset.page===page;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
if(page==='overview'){out.innerHTML=metrics(x)+`<div class="grid2">${panel('Anomaly radar',radar(),'REPLAY SAMPLE / POLAR VIEW')}${panel('Receiver operating characteristic',plot('roc'),'HELD-OUT TEST / DISCRIMINATION')}</div><div class="grid2">${panel('Anomaly score distribution',plot('dist'),'TEST / CLASS-NORMALIZED')}${panel('Decision matrix',matrix(x),'TEST / CONFUSION MATRIX')}</div>`+panel('Record intelligence',table(rowheads,rows(m().replay.slice(0,8),p().threshold)),'DETERMINISTIC TEST SAMPLE');roc('roc');distribution('dist');}
if(page==='monitor'){
    replayIndex=0;
    out.innerHTML=panel('Test record replay',
        '<div class="control"><button id="play">▶ Play</button><button id="pause">Ⅱ Pause</button><button id="reset">↺ Reset</button><label>Interval <select id="speed"><option value="900">900 ms</option><option value="250">250 ms</option><option value="1500">1500 ms</option></select></label><span id="progress" class="chip"></span></div>'
        + '<div class="investigation"><div><div id="replaystat" class="metrics"></div><div id="replayradar"></div><h3>Connection scores by replay position</h3><div class="plot" id="activity"></div></div>'
        + '<section class="investigation-side"><h3>Replay alert feed</h3><div id="alertfeed" class="alert-feed"></div><h3>Record investigation</h3><div id="recorddetails">Select a record from the replay.</div></section></div><div id="records"></div>',
        'OFFLINE DATASET REPLAY');
    let selected=null;
    const inspect=(record)=>{
        selected=record;
        $('recorddetails').innerHTML='<dl>'+[
            ['Record',record.id],['Decision',record.score>=p().threshold?'Flagged':'Clear'],['True label',record.label],
            ['Score',fmt(record.score)],['Threshold',fmt(p().threshold)],['Top feature',record.feature],
            ['Protocol',record.protocol],['Service',record.service]
        ].map(([key,value])=>'<dt>'+esc(key)+'</dt><dd>'+esc(value)+'</dd>').join('')+'</dl>';
    };
    const update=()=>{
        const all=m().replay.slice(0,replayIndex), cutoff=p().threshold, alerts=all.filter(record=>record.score>=cutoff);
        $('progress').textContent=all.length+' / '+m().replay.length;
        $('replaystat').innerHTML=metric('Records replayed',num(all.length),'Deterministic sample')+metric('Alerts',num(alerts.length),'Current policy');
        $('replayradar').innerHTML=radar(all.slice(-45));
        $('records').innerHTML=table(rowheads,rows(all.slice(-12).reverse(),cutoff).map(row=>{
            row[0]='<button class="record-link" type="button" data-record="'+row[0]+'">'+row[0]+'</button>';
            return row;
        }));
        $('alertfeed').innerHTML=alerts.length?alerts.slice(-8).reverse().map(record=>'<button type="button" class="record-link" data-record="'+record.id+'"><strong>#'+record.id+'</strong> · '+esc(record.protocol)+' / '+esc(record.service)+'<small>Score '+fmt(record.score)+'</small></button>').join(''):'<p class="muted">No alerts in the replay yet.</p>';
        if(!selected && all.length)inspect(all[all.length-1]);
        draw('activity',[{name:'Score',x:all.map((_,i)=>i+1),y:all.map(record=>Math.log10(1+record.score)),
            mode:'lines+markers',line:{color:c.accent},marker:{size:5,color:all.map(record=>record.score>=cutoff?c.warn:c.accent)}}],
            {xaxis:{title:'Replay position',range:[0,Math.max(10,all.length)]},yaxis:{title:'log₁₀(1 + score)'},
            shapes:[{type:'line',xref:'paper',x0:0,x1:1,y0:Math.log10(1+cutoff),y1:Math.log10(1+cutoff),line:{color:c.warn,dash:'dash'}}]});
    };
    const inspectRecord=(event)=>{
        const button=event.target.closest('[data-record]');
        if(button)inspect(m().replay.find(record=>record.id===Number(button.dataset.record)));
    };
    $('records').onclick=inspectRecord;
    $('alertfeed').onclick=inspectRecord;
    $('play').onclick=()=>{
        clearInterval(timer);
        timer=setInterval(()=>{
            if(replayIndex>=m().replay.length){clearInterval(timer);return}
            replayIndex++;
            update();
        },Number($('speed').value));
    };
    $('pause').onclick=()=>clearInterval(timer);
    $('reset').onclick=()=>{
        clearInterval(timer);
        replayIndex=0;
        selected=null;
        $('recorddetails').textContent='Select a record from the replay.';
        update();
    };
    update();
 }
 if(page==='lab'){out.innerHTML=`<div class="grid2">${panel('Statistical detector',`<p>${formulas[$('engine').value]} Each connection takes the largest eligible feature score.</p><p>Fit on normal training records only. Transformation selected on validation ROC-AUC: <b>${m().transform}</b>.</p>${table(['Transformation','Validation AUC'],Object.entries(m().validation_auc_variants).map(([k,v])=>[k,v.toFixed(4)]))}`,'METHOD')}${panel('Feature eligibility',`<p><b>${m().features.length}</b> active numerical features</p><p class="muted">Excluded near-zero spread features: ${m().excluded.map(esc).join(', ')||'none'}</p><p>${m().features.map(esc).join(' · ')}</p>`,'BASELINE FIT')}</div>`+panel('Score distributions',plot('dist','tall'));distribution('dist');}
if(page==='threshold'){manual=p().threshold;out.innerHTML=panel('Validation ROC / policy selection',`<p class="muted">Youden J maximizes TPR − FPR on validation only. The FAR-constrained policy maximizes recall subject to validation FAR ≤ 1%; the test FAR is not guaranteed to meet that limit.</p>${plot('valroc')}`)+panel('Exploratory test operating point',`<p class="muted">This control is for sensitivity analysis only. Never select or report a new policy based on test labels.</p><div class="control"><input id="range" type="range" min="0" max="1000" value="0" aria-label="log threshold"><input id="manual" type="number" min="0" step="any" aria-label="threshold"><button id="restore">Reset policy</button></div><div id="manualmetrics"></div>${plot('testroc')}`);roc('valroc','validation');const highest=Math.max(...m().sorted_scores.map(a=>a.at(-1)),manual,1);const max=highest*(1+1e-12);const compute=()=>{let [a,b]=m().sorted_scores;function lower(arr,v){let l=0,h=arr.length;while(l<h){let mid=(l+h)>>1;if(arr[mid]<v)l=mid+1;else h=mid}return l}let tn=lower(a,manual),fn=lower(b,manual),fp=a.length-tn,tp=b.length-fn;let q={tn,fn,fp,tp,recall:tp/b.length,far:fp/a.length,accuracy:(tp+tn)/(a.length+b.length),precision:tp+fp?tp/(tp+fp):0,f1:2*tp/(2*tp+fp+fn||1),auc:x.auc};$('manual').value=manual;$('range').value=1000*Math.log1p(manual)/Math.log1p(max);$('manualmetrics').innerHTML=metrics(q)+matrix(q);roc('testroc','test',q)};$('range').oninput=e=>{const step=Number(e.target.value);manual=step===1000?max:Math.expm1(step/1000*Math.log1p(max));compute()};$('manual').onchange=e=>{manual=Math.max(0,Number(e.target.value)||0);compute()};$('restore').onclick=()=>{manual=p().threshold;compute()};compute();}
if(page==='compare'){out.innerHTML=panel('Conventional vs validation-optimized',`<p>The initial AI suggestion was |Z| ≥ 3 or IQR multiplier ≥ 1.5. The supplemental modified Z-score baseline uses 3.5. These are hypotheses, not universal rules. The validation ROC determines the optimized threshold without consulting test labels.</p>${table(['Engine / policy','Transform','Threshold','Validation FAR','Test recall','Test FAR','Test F1'],Object.entries(data.methods).flatMap(([k,v])=>Object.entries(v.policies).map(([n,a])=>[methods[k]+' / '+n,v.transform,fmt(a.threshold),pct(a.validation.far),pct(a.test.recall),pct(a.test.far),a.test.f1.toFixed(4)])))}<p class="muted">Raw conventional baseline (test): ${Object.entries(data.methods).map(([k,v])=>`${k}: recall ${pct(v.raw_conventional.recall)}, FAR ${pct(v.raw_conventional.far)}`).join(' • ')}</p>`)+panel('Validation ROC comparison',plot('valroc','tall'));roc('valroc','validation');}
if(page==='dataset'){
    const diagnostics=m().diagnostics?.[$('policy').value];
    const byLabel=diagnostics?.attack_labels??m().family;
    const featureTable=counts=>Object.entries(counts).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,12).map(([name,count])=>[esc(name),num(count)]);
    out.innerHTML=`<div class="metrics">${Object.entries(data.counts).slice(0,4).map(([k,v])=>metric(k,num(v),'records')).join('')}</div><div class="grid2">${panel('Test class composition',plot('classes'))}${panel('Dataset provenance',`<p>${esc(data.mode)}</p><p>Test normal: ${num(data.counts.normal_test)} • Attack: ${num(data.counts.attack_test)}</p><p>Train SHA-256: <code style="overflow-wrap:anywhere">${esc(data.provenance.train_sha256||'synthetic')}</code></p><p>Test SHA-256: <code style="overflow-wrap:anywhere">${esc(data.provenance.test_sha256||'synthetic')}</code></p><a href="https://www.unb.ca/cic/datasets/nsl.html">Official NSL-KDD dataset</a>` )}</div>`+panel('Attack-label detection breakdown',table(['Label','Records','Detected','Missed','Recall'],Object.entries(byLabel).map(([k,v])=>[esc(k),num(v.count),num(v.detected),num(v.count-v.detected),pct(v.detected/v.count)])),diagnostics?'SELECTED OPERATING POLICY':'YOUDEN POLICY ONLY');
    if(diagnostics){
        const headers=['Highest-scoring feature','Records'];
        const alarms=featureTable(diagnostics.false_alarm_features);
        const misses=featureTable(diagnostics.missed_attack_features);
        const caption='<p class="muted">Counts group records by their largest score contribution. A contribution alone cannot establish the cause of an error.</p>';
        out.innerHTML+=caption+'<div class="grid2">'+panel('False alarms',alarms.length?table(headers,alarms):'<p>No false alarms at this cutoff.</p>')+panel('Missed attacks',misses.length?table(headers,misses):'<p>No missed attacks at this cutoff.</p>')+'</div>';
    }
    draw('classes',[{type:'pie',labels:['Normal','Attack'],values:[data.counts.normal_test,data.counts.attack_test],hole:.65,marker:{colors:[c.accent,c.red]},textinfo:'percent'}],{margin:{l:10,r:10,t:10,b:20}});}
if(page==='research'){out.innerHTML=panel('Research protocol',`<p>Fixed seed ${data.seed}. Stratified split of official training partition (75% fit, 25% validation); fit on normal subset; choose raw vs log1p by validation AUC; derive thresholds on validation; evaluate once on untouched official test. Categorical columns, label and difficulty are excluded from scoring. Features with near-zero standard deviation, IQR or MAD are excluded by the corresponding engine and reported.</p><p><b>Limitations:</b> NSL-KDD is a legacy benchmark, not representative of modern traffic. Max aggregation can amplify false positives across features. Correlated connections weaken simple Wilson intervals. Zero-spread exclusion can miss rare changes. No live capture, no automated blocking, no claim of production readiness.</p><ul><li><a href="https://doi.org/10.1109/CISDA.2009.5356528">Tavallaee et al. (2009): A Detailed Analysis of the KDD CUP 99 Data Set.</a></li><li><a href="https://doi.org/10.1145/1541880.1541882">Chandola et al. (2009): Anomaly Detection: A Survey.</a></li><li><a href="https://doi.org/10.1016/j.patrec.2005.10.010">Fawcett (2006): An Introduction to ROC Analysis.</a></li><li><a href="https://doi.org/10.1145/357830.357849">Axelsson (2000): The Base-Rate Fallacy and the Difficulty of Intrusion Detection.</a></li></ul>`)+panel('Reproducibility',`<p>Python ${esc(data.provenance.python)} · NumPy ${esc(data.provenance.numpy)} · Pandas ${esc(data.provenance.pandas)}</p><p>Use the included notebook, tests and exported JSON to verify metrics independently. Synthetic mode is only a software smoke test.</p>`);}}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{page=b.dataset.page;render()});$('engine').onchange=render;$('policy').onchange=render;$('theme').onclick=()=>{const light=document.body.classList.toggle('light');$('theme').setAttribute('aria-pressed',String(light));render()};$('full').onclick=()=>{
    const active=document.body.classList.toggle('presentation');
    $('full').setAttribute('aria-pressed',String(active));
    $('full').setAttribute('aria-label',active?'Exit presentation mode':'Enter presentation mode');
    window.dispatchEvent(new Event('resize'));
};$('download').onclick=()=>{if(!data)return;let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download='stat-sentinel-'+(data.mode.includes('SYNTHETIC')?'demo':'benchmark')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
fetch('/api/results').then(r=>{if(!r.ok)throw Error('No evaluation output available. Run setup.sh first.');return r.json()}).then(d=>{data=d;for(const option of $('engine').options)option.disabled=!d.methods[option.value];$('mode').textContent=d.mode;$('notice').textContent=d.mode.includes('SYNTHETIC')?'SYNTHETIC DEMO — software verification only. These numbers are not NSL-KDD findings.':'NSL-KDD benchmark — held-out test metrics; policies frozen on validation. Not live traffic.';$('seed').textContent=' / SEED '+d.seed;render()}).catch(e=>$('notice').textContent=e.message);
