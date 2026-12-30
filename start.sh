#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
source .venv/bin/activate
exec python -m uvicorn src.app:app --host 127.0.0.1 --port "${1:-8000}"
