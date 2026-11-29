"""Compatibility entry point for the ownership-safe isolated QA launcher."""
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[2]

if __name__ == "__main__":
    raise SystemExit(subprocess.call(
        [sys.executable, str(ROOT / "scripts/launchers/run.py"), "telegram", "start", "--qa"],
        cwd=ROOT,
    ))
