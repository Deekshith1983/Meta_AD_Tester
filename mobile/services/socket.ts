/**
 * services/socket.ts
 *
 * Single shared Socket.IO client instance.
 * Points at the backend URL — update BACKEND_URL when ngrok restarts.
 *
 * FOR ANDROID EMULATOR: use "http://10.0.2.2:5000"  (host machine localhost alias)
 * FOR NGROK:            use "https://<your-ngrok-id>.ngrok-free.app"
 * FOR PHYSICAL DEVICE:  use the machine's LAN IP, e.g. "http://192.168.1.100:5000"
 */
import { io, Socket } from 'socket.io-client';

// ── EDIT THIS WHEN NGROK URL CHANGES ──────────────────────────────────────
export const BACKEND_URL = 'https://spout-anthology-rise.ngrok-free.dev';
// ─────────────────────────────────────────────────────────────────────────

let socket: Socket | null = null;

export function connectSocket(): Socket {
  if (socket && socket.connected) {
    return socket;
  }

  console.log(`[Socket] Connecting to ${BACKEND_URL}...`);

  socket = io(BACKEND_URL, {
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    timeout: 10000,
  });

  socket.on('connect', () => {
    console.log(`[Socket] ✅ Connected. id=${socket?.id}`);
  });

  socket.on('disconnect', reason => {
    console.log(`[Socket] ❌ Disconnected: ${reason}`);
  });

  socket.on('connect_error', err => {
    console.warn(`[Socket] Connection error: ${err.message}`);
  });

  return socket;
}

export function disconnectSocket(): void {
  if (socket) {
    console.log('[Socket] Manually disconnecting...');
    socket.disconnect();
    socket = null;
  }
}

/**
 * Subscribe to "newLead" events.
 * Returns an unsubscribe function — call it in useEffect cleanup.
 */
export function onNewLead(callback: (lead: LeadData) => void): () => void {
  const s = connectSocket();
  s.on('newLead', callback);
  return () => {
    s.off('newLead', callback);
  };
}

export function getSocket(): Socket | null {
  return socket;
}

// ── Types ──────────────────────────────────────────────────────────────────
export interface LeadData {
  leadgen_id: string;
  full_name?: string;
  email?: string;
  phone_number?: string;
  [key: string]: string | undefined;
}
