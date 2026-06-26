"""
app.py – Flask application factory and entry point.
Run with: python app.py
"""
import logging
import sys

# ── Monkey-patch FIRST, before any other imports ──────────────────────────
import eventlet
eventlet.monkey_patch()

# ── Now safe to import Flask and our modules ──────────────────────────────
from flask import Flask, jsonify

from config import FLASK_PORT          # Will raise RuntimeError if .env is incomplete
from socket_handler import socketio
from webhook import webhook_bp

# ── Logging setup ─────────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
    stream=sys.stdout,
)
logger = logging.getLogger(__name__)

# ── App factory ───────────────────────────────────────────────────────────
def create_app() -> Flask:
    app = Flask(__name__)

    # Health check
    @app.route("/health")
    def health():
        return jsonify({"status": "ok"})

    # Debug route: manually emit a fake lead (remove before production)
    @app.route("/debug/emit-fake-lead")
    def debug_emit():
        fake_lead = {
            "leadgen_id": "DEBUG_ID_12345",
            "full_name": "Test User",
            "email": "test@example.com",
            "phone_number": "+1 555 000 0000",
        }
        from socket_handler import emit_new_lead
        emit_new_lead(fake_lead)
        return jsonify({"emitted": fake_lead})

    app.register_blueprint(webhook_bp)

    # Attach shared SocketIO instance to this app
    socketio.init_app(app)

    return app


app = create_app()

if __name__ == "__main__":
    logger.info(f"Starting Meta Lead Ads server on port {FLASK_PORT} (eventlet mode)...")
    socketio.run(
        app,
        host="0.0.0.0",
        port=FLASK_PORT,
        debug=False,     # Keep False: debug=True conflicts with eventlet monkey-patching
        use_reloader=False,
    )
