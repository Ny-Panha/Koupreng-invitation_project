import sys
from pathlib import Path

import pytest

BOT_DIR = Path(__file__).resolve().parents[1]
if str(BOT_DIR) not in sys.path:
    sys.path.insert(0, str(BOT_DIR))


@pytest.fixture(autouse=True)
def isolated_experience_feature_flag(monkeypatch):
    # Local .env may enable V7.1. Legacy tests explicitly exercise its disabled
    # compatibility path; V7.1 tests opt in with their own monkeypatch.
    import main
    monkeypatch.setattr(main, "TELEGRAM_EXPERIENCE_ENABLED", False)
