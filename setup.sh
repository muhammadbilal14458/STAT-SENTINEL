#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
if [[ "${1:-}" == '--demo' ]]; then
    if [[ ! -f results/demo.json ]]; then python -m src.engine --demo; fi
else
    python -m src.data
    if [[ ! -f results/benchmark.json ]]; then python -m src.engine; fi
fi
