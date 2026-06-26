/**
 * test_socket_client.js
 * Tiny throwaway Socket.IO test client.
 * Run: node test_socket_client.js
 * After running, trigger http://localhost:5000/debug/emit-fake-lead in another terminal.
 */
const { io } = require("socket.io-client");

console.log("[Test] Connecting to backend Socket.IO...");
const socket = io("http://localhost:5000", {
  transports: ["websocket", "polling"],
  reconnection: true,
  timeout: 5000,
});

socket.on("connect", () => {
  console.log("[Test] ✅ Connected! socket.id =", socket.id);
  console.log("[Test] Waiting for newLead event...");
  console.log("[Test] Trigger it now with: curl http://localhost:5000/debug/emit-fake-lead");
});

socket.on("disconnect", (reason) => {
  console.log("[Test] Disconnected:", reason);
});

socket.on("connect_error", (err) => {
  console.error("[Test] Connection error:", err.message);
});

socket.on("newLead", (data) => {
  console.log("[Test] ✅ Received newLead event:", JSON.stringify(data, null, 2));
  console.log("[Test] TEST PASSED — Socket.IO delivery confirmed.");
  process.exit(0);
});

// Timeout if no event in 30 seconds
setTimeout(() => {
  console.error("[Test] ❌ Timeout — no newLead event received in 30s.");
  process.exit(1);
}, 30000);
