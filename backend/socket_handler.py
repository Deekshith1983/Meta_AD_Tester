"""
socket_handler.py – Shared Flask-SocketIO instance and emit helpers.
Import `socketio` here to attach it to the Flask app in app.py.
"""
import logging
from flask_socketio import SocketIO

logger = logging.getLogger(__name__)

# Single shared SocketIO instance.
# cors_allowed_origins="*" is acceptable for MVP; restrict in production.
# async_mode="eventlet" matches the eventlet worker we start in app.py.
socketio = SocketIO(
    cors_allowed_origins="*",
    async_mode="eventlet",
    logger=False,        # set True to see low-level Socket.IO debug logs
    engineio_logger=False,
)


@socketio.on("connect")
def on_connect():
    logger.info("[SocketIO] Client connected.")


@socketio.on("disconnect")
def on_disconnect():
    logger.info("[SocketIO] Client disconnected.")


def emit_new_lead(lead: dict) -> None:
    """Broadcast a new lead to all connected Socket.IO clients."""
    logger.info(f"[SocketIO] Emitting newLead event: {lead}")
    socketio.emit("newLead", lead)
