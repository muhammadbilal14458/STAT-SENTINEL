# AI-use log — starter record (student must complete and verify)

Tool: ChatGPT. AI assisted research discovery, methodology, implementation, tests, dashboard and documentation. The code was generated with AI assistance, not independently authored by the student. The initial suggested conventional thresholds were |Z| = 3 and IQR multiplier 1.5; they are hypotheses, not evidence of optimality. The project uses ROC threshold selection on a separate validation split and evaluates on the held-out test partition to check them.

Key prompts: “research on search papers and articles than search website than start desgin”; “i select cyber command center ul ... focus on accuray or better result”.

AI limitations / corrections: A previous response suggested a Streamlit interface and later a React/Three.js architecture. The delivered implementation uses custom HTML/CSS/JS and Plotly with FastAPI. Raw dataset downloads were blocked during the build, so no real benchmark results were produced there. Synthetic outputs are clearly marked. Conventional univariate thresholds do not guarantee an acceptable multivariate false-alarm rate, so the validation ROC comparison is required.

Student verification to complete (do not mark as completed until actually performed):
- [ ] Inspect and cite dataset source, verify row counts and hashes.
- [ ] Calculate a Z-score and IQR example manually, verify with code.
- [ ] Independently count TP/FP/TN/FN and calculate FAR/recall.
- [ ] Explain why ROC threshold choice must not use test labels.
- [ ] Run notebook on NSL-KDD; record actual results and unexpected failures.
- [ ] Record own interpretation of which policy is suitable and why.
- [ ] Record additional AI prompts, mistakes, corrections and dates.

## Development and verification addendum

Codex executed the real benchmark and the checks in TEST_REPORT.md. The one-page AI-use log in submission/ documents the AI assistance. Completion of the student checklist requires the student to perform those checks independently. The initial mirror's incompatible schema and the omitted no-alert ROC point were both identified and corrected.
