"""
graph_api.py – Meta Graph API client.
Fetches full lead details for a given leadgen_id.
"""
import logging
import requests
from config import META_PAGE_ACCESS_TOKEN

logger = logging.getLogger(__name__)

GRAPH_API_BASE = "https://graph.facebook.com/v19.0"


def get_lead_details(leadgen_id: str) -> dict | None:
    """
    Fetches lead field data from Meta Graph API.

    Returns a flat dict like:
        {"full_name": "Jane Doe", "phone_number": "...", "email": "...", "leadgen_id": "..."}
    Returns None on any failure (logs the reason).
    """
    url = f"{GRAPH_API_BASE}/{leadgen_id}"
    params = {"access_token": META_PAGE_ACCESS_TOKEN}

    logger.info(f"[GraphAPI] Fetching lead details for leadgen_id={leadgen_id}")

    try:
        resp = requests.get(url, params=params, timeout=10)
    except requests.exceptions.RequestException as exc:
        logger.error(f"[GraphAPI] Network error fetching leadgen_id={leadgen_id}: {exc}")
        return None

    if not resp.ok:
        try:
            err_body = resp.json()
        except Exception:
            err_body = resp.text
        logger.error(
            f"[GraphAPI] HTTP {resp.status_code} for leadgen_id={leadgen_id}: {err_body}"
        )
        return None

    data = resp.json()
    field_data = data.get("field_data", [])

    if not field_data:
        logger.warning(
            f"[GraphAPI] No field_data in response for leadgen_id={leadgen_id}. "
            f"Full response: {data}"
        )
        # Still return minimal info so the lead shows up in the app
        return {"leadgen_id": leadgen_id, "raw": data}

    # Flatten field_data array into a single dict
    flat: dict = {"leadgen_id": leadgen_id}
    for field in field_data:
        name = field.get("name", "unknown")
        values = field.get("values", [])
        flat[name] = values[0] if values else ""

    logger.info(f"[GraphAPI] Parsed lead: {flat}")
    return flat
