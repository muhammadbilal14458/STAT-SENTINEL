# STAT-SENTINEL
**Statistical Network Intrusion Detection & Intelligence Platform**

Probability & Statistics — Project 03, Intrusion Detection by Statistics

Research implementation v1.0

## What this is
An offline, local-first research application that learns normal-traffic feature statistics and detects unusual NSL-KDD connection records. It compares Z-score and IQR, evaluates conventional and validation-selected thresholds, and provides an interactive Cyber Command Center with seven views, high-DPI SVG chart export, dark/light themes, and deterministic dataset replay. It is **not** a live network IDS, packet sniffer or automated response system.

## Ubuntu installation
Requires Python 3.10+ with venv and internet for the initial dependency and dataset setup. The tested WSL distribution already has Python and venv available. From the application directory:

    bash setup.sh
    bash start.sh 8765

Open http://127.0.0.1:8765. The server binds to localhost. The port argument is optional and defaults to 8000.

Setup uses a project-local virtual environment and verifies SHA-256 before accepting either full NSL-KDD partition. The files were cross-checked against two byte-identical community mirrors. The University of New Brunswick documents the original dataset and no longer hosts the downloads. See [dataset provenance](DATASET_PROVENANCE.md) for hashes and source URLs.

Setup preserves existing datasets and result files. To recompute in memory, use the notebook. To explicitly replace an existing result, archive it first, then run `python -m src.engine --overwrite` from the activated environment. `bash setup.sh --demo` uses the included synthetic result or generates it if missing. The application prefers the benchmark result when available.

## Notebook and verification
```bash
source .venv/bin/activate
python -m pytest -q
jupyter lab notebooks/analysis.ipynb
```
In the notebook, `DEMO=False` requires actual NSL-KDD data. Run cells in order. Review the independent confusion-matrix checks and the plots; explain them yourself. `DEMO=True` is only for software testing. The dashboard reads `results/benchmark.json` or `results/demo.json`. Download the JSON from the UI to archive measurements. `pip freeze > results/environment.txt` records your installed environment. Do not commit `.venv` or raw data; cite the dataset and link to its source instead.

## Protocol (fixed before benchmark evaluation)
1. Preserve official KDDTrain+ and KDDTest+ partitions. Split training into 75% fit and 25% stratified validation, seed 233661. Fit detector statistics only on normal fit rows. Test labels never enter fitting or policy selection.
2. Use 38 numeric input columns, excluding categorical protocol, service and flag and excluding ground truth and difficulty. Ignore zero-spread features independently per method; report their names. Compare raw features with log1p on seven nonnegative traffic-volume/count fields. Select the transformation separately for each method using validation AUC (raw wins ties).
3. Z-score uses population standard deviation and absolute deviation. IQR score is the nonnegative distance outside the quartile interval divided by IQR. Connection score is the maximum feature score. Flag on score >= threshold, including equality (documented boundary choice). Conventional thresholds are 3 and 1.5, respectively. Modified Z-score is a supplemental detector with a cutoff of 3.5 and raw MAD scaled by the normal-consistency factor. The raw conventional baseline is recorded too.
4. Compare conventional thresholds, validation Youden J (maximize TPR−FPR) and validation FAR <=1% (maximize recall within constraint); ties prefer lower FAR then larger threshold. Both ROC searches include the no-alert candidate above the largest validation score. Scores from an unseen partition can still exceed that finite cutoff. Test FAR is measured, not promised.
5. Evaluate fixed policies on the test set using full confusion counts, precision, recall, F1, accuracy, ROC-AUC, FAR and Wilson 95% intervals for recall and FAR. Zero-denominator precision/F1 is reported as 0. AUC uses full scores, while displayed ROC traces are downsampled to at most 900 points. The threshold exploration UI uses all test scores; it is descriptive only, not a new policy-selection step.
6. Replay is a deterministic sample of 300 test records without replacement, not time-series or geographic data. Attack-label and feature-error breakdowns follow the selected fixed policy. The polar display uses sample order as angle and log score as radius.

## Academic limitations
NSL-KDD is a legacy benchmark and does not establish current operational effectiveness. Random splitting within training can share correlated records; Wilson intervals assume independent observations and may understate uncertainty. Max aggregation may amplify false alarms; zero-IQR exclusion can miss sparse anomalies. Categorical features are excluded. A high anomaly score is not proof of an intrusion. Synthetic smoke testing cannot establish detector quality. The final benchmark may perform poorly, and those results must be reported honestly. No target systems are attacked.

## References
- Tavallaee, M., Bagheri, E., Lu, W., & Ghorbani, A. A. (2009). A detailed analysis of the KDD CUP 99 data set. IEEE CISDA. https://doi.org/10.1109/CISDA.2009.5356528
- Canadian Institute for Cybersecurity. NSL-KDD dataset. https://www.unb.ca/cic/datasets/nsl.html
- Verified download mirrors and hashes: [dataset provenance](DATASET_PROVENANCE.md)
- Chandola, V., Banerjee, A., & Kumar, V. (2009). Anomaly detection: A survey. ACM Computing Surveys, 41(3). https://doi.org/10.1145/1541880.1541882
- Fawcett, T. (2006). An introduction to ROC analysis. Pattern Recognition Letters, 27(8), 861–874. https://doi.org/10.1016/j.patrec.2005.10.010
- Axelsson, S. (2000). The base-rate fallacy and the difficulty of intrusion detection. ACM TISSEC, 3(3), 186–205. https://doi.org/10.1145/357830.357849
- FastAPI static files: https://fastapi.tiangolo.com/tutorial/static-files/

## Submission checklist
- GitHub repository with code, notebook, data source links and screenshots.
- 5–8-page report, written from actual benchmark outputs and your own interpretations.
- Three-minute demo video or live dashboard link (the included local app can be recorded).
- 1–2-page truthful AI-use log; see `AI-USE-LOG.md` for a starting record to complete.
- LinkedIn-ready 150-word post plus a visual (use a screenshot of actual benchmark results, not the synthetic preview).

## Implementation decisions
The application uses FastAPI plus a custom HTML/CSS/JavaScript frontend and locally served Plotly rather than React/Three.js/Streamlit; this removes the Node build dependency and keeps setup straightforward. It includes SVG animation and 4K-friendly responsive design, but not a 3D engine, WebSockets, Docker, authentication, persistent database or live capture. Those are not needed for the assignment. Browser behavior was exercised using embedded real frontend assets and a synthetic API response because direct browser navigation was blocked in the build environment. FastAPI endpoints were tested separately using TestClient. The upgraded application was tested on Ubuntu 24.04 in WSL2 and Chrome against the full partitions.

## Benchmark and screenshots

The independent KDDTest+ partition contains 22,544 records. Z-score achieved ROC-AUC 0.9152. Its validation FAR-constrained policy recorded 19.22% recall and 0.43% FAR on test, while its Youden policy recorded 64.93% recall and 4.41% FAR. See [research findings](RESEARCH_FINDINGS.md) for all policies and the error investigation.

The archived UI screenshots display the original synthetic demo. The [benchmark comparison](submission/benchmark-comparison.png) visualizes measured NSL-KDD results for the upgraded version.

![Original dark theme demo](previews/command-center-dark.png)

![Original light theme demo](previews/command-center-light.png)
