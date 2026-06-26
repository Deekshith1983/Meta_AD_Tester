"""
webhook.py – Flask Blueprint for Meta webhook endpoints.
  GET  /meta/webhook  → webhook verification handshake
  POST /meta/webhook  → receive lead event, fetch details, emit via Socket.IO
"""
import json
import logging
import time
import eventlet

from flask import Blueprint, request, make_response

from config import META_VERIFY_TOKEN
from graph_api import get_lead_details
from socket_handler import emit_new_lead

logger = logging.getLogger(__name__)

webhook_bp = Blueprint("webhook", __name__, url_prefix="/meta")

# In-memory store of received leads (cleared on restart — intentional for MVP)
leads_store: list[dict] = []


@webhook_bp.route("/webhook", methods=["GET"])
def verify_webhook():
    """
    Meta sends a GET request to verify the webhook subscription.
    Respond with hub.challenge (plain text) if the verify token matches.
    """
    mode = request.args.get("hub.mode")
    token = request.args.get("hub.verify_token")
    challenge = request.args.get("hub.challenge")

    logger.info(
        f"[Webhook] GET verification: mode={mode!r}, "
        f"token_matches={token == META_VERIFY_TOKEN}, challenge={challenge!r}"
    )

    if mode == "subscribe" and token == META_VERIFY_TOKEN:
        logger.info("[Webhook] Verification PASSED — returning challenge.")
        resp = make_response(challenge, 200)
        resp.mimetype = "text/plain"
        return resp

    logger.warning("[Webhook] Verification FAILED — wrong token or mode.")
    return make_response("Forbidden", 403)


@webhook_bp.route("/webhook", methods=["POST"])
def receive_webhook():
    """
    Meta POSTs lead events here.
    Always return 200 quickly. Meta will retry on non-200 or timeout.
    """
    t_start = time.time()

    try:
        payload = request.get_json(force=True, silent=True)
        logger.info(f"[Webhook] POST received payload: {json.dumps(payload, indent=2)}")

        if not payload:
            logger.warning("[Webhook] Empty or non-JSON payload received.")
            return make_response("EVENT_RECEIVED", 200)

        def process_payload(payload_data):
            # Walk the nested structure: entry[] → changes[] → value.leadgen_id
            entries = payload_data.get("entry", [])
            for entry in entries:
                changes = entry.get("changes", [])
                for change in changes:
                    value = change.get("value", {})
                    leadgen_id = value.get("leadgen_id")

                    if not leadgen_id:
                        logger.debug(f"[Webhook] Change without leadgen_id skipped: {change}")
                        continue

                    logger.info(f"[Webhook] Detected leadgen_id={leadgen_id} — fetching details.")
                    lead = get_lead_details(leadgen_id)

                    if lead:
                        leads_store.append(lead)
                        emit_new_lead(lead)
                        logger.info(
                            f"[Webhook] Lead stored and emitted. Store size: {len(leads_store)}"
                        )
                    else:
                        logger.warning(
                            f"[Webhook] Could not fetch lead for leadgen_id={leadgen_id} "
                            f"— Graph API returned None."
                        )

        # Process in the background so we return 200 OK immediately
        
        eventlet.spawn(process_payload, payload)

    except Exception as exc:
        # Never let an exception propagate — Meta would retry, causing duplicate processing
        logger.exception(f"[Webhook] Unhandled exception while processing POST: {exc}")

    elapsed_ms = (time.time() - t_start) * 1000
    logger.info(f"[Webhook] POST handled in {elapsed_ms:.1f}ms — returning 200 EVENT_RECEIVED.")
    
    resp = make_response("EVENT_RECEIVED", 200)
    resp.mimetype = "text/plain"
    return resp
