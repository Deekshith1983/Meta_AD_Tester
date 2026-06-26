"""
config.py – Load and validate all required environment variables.
Raises RuntimeError on startup if any required variable is missing.
"""
import os
from dotenv import load_dotenv

# Load .env from the same directory as this file
_env_path = os.path.join(os.path.dirname(__file__), ".env")
load_dotenv(_env_path)

_REQUIRED = [
    "META_APP_ID",
    "META_APP_SECRET",
    "META_VERIFY_TOKEN",
    "META_PAGE_ACCESS_TOKEN",
]

_missing = [k for k in _REQUIRED if not os.getenv(k)]
if _missing:
    raise RuntimeError(
        f"Missing required environment variables: {', '.join(_missing)}\n"
        f"Please fill in project/backend/.env before starting the server."
    )

META_APP_ID: str = os.environ["META_APP_ID"]
META_APP_SECRET: str = os.environ["META_APP_SECRET"]
META_VERIFY_TOKEN: str = os.environ["META_VERIFY_TOKEN"]
META_PAGE_ACCESS_TOKEN: str = os.environ["META_PAGE_ACCESS_TOKEN"]
FLASK_PORT: int = int(os.getenv("FLASK_PORT", "5000"))
