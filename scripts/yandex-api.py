#!/usr/bin/env python3
"""Project wrapper — runs shared tools/yandex.py (WorldCash root)."""
from __future__ import annotations

import subprocess
import sys
from pathlib import Path

TOOLS = Path(__file__).resolve().parents[2] / "tools" / "yandex.py"
if not TOOLS.exists():
    raise SystemExit(f"Shared CLI not found: {TOOLS}")

raise SystemExit(
    subprocess.run([sys.executable, str(TOOLS), *sys.argv[1:]], check=False).returncode
)
