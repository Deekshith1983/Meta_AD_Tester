# Real-Time Meta Lead Ads → React Native MVP

A real-time system that receives Meta Lead Ads webhook events and instantly displays new leads in an Android app via Socket.IO — no refresh required.

---

## Architecture

```
Meta Lead Ads Form
       │ Webhook POST (JSON with leadgen_id)
       ▼
ngrok HTTPS Tunnel (https://<id>.ngrok-free.app → localhost:5000)
       │
       ▼
Flask Backend (Python)
  ├── POST /meta/webhook   → extracts leadgen_id
  ├── GET /meta/webhook    → webhook verification
  │
  ├── graph_api.py         → fetches lead details from Meta Graph API
  └── socket_handler.py   → emits "newLead" to connected clients
       │
       ▼ WebSocket (Socket.IO)
React Native App (Android)
  ├── services/socket.ts   → connects to backend, listens for events
  └── LiveLeadsScreen.tsx  → displays real-time lead list
```

---

## Prerequisites

| Tool | Version | Install |
|---|---|---|
| Java JDK | 17.x LTS | [adoptium.net](https://adoptium.net) |
| Node.js | 18+ (npm 10.9.2) | [nodejs.org](https://nodejs.org) |
| Android SDK | API 33+ | [Android Studio](https://developer.android.com/studio) |
| Python | 3.10+ | [python.org](https://python.org) |
| ngrok | any recent | [ngrok.com](https://ngrok.com) |

**Required environment variables** — `ANDROID_HOME` must be set to your Android SDK path.

---

## 1. Backend Setup

### 1a. Create virtual environment and install deps

```bash
cd project/backend
python -m venv venv

# Windows:
.\venv\Scripts\activate

# macOS/Linux:
source venv/bin/activate

pip install -r requirements.txt
```

### 1b. Configure `.env`

Edit `project/backend/.env` with your real values:

```env
META_APP_ID=your_meta_app_id_here
META_APP_SECRET=your_meta_app_secret_here
META_VERIFY_TOKEN=your_custom_verify_token_here      # anything you make up
META_PAGE_ACCESS_TOKEN=your_page_access_token_here
FLASK_PORT=5000
```

### 1c. Run the backend

```bash
# From project/backend/ with venv activated:
python app.py
```

You should see: `Starting Meta Lead Ads server on port 5000 (eventlet mode)...`

### 1d. Verify

```bash
curl http://localhost:5000/health
# → {"status":"ok"}

curl "http://localhost:5000/meta/webhook?hub.mode=subscribe&hub.verify_token=YOUR_TOKEN&hub.challenge=12345"
# → 12345
```

---

## 2. Mobile App Setup (Android only)

### 2a. Install dependencies

```bash
cd project/mobile
npm install
npm install socket.io-client axios
```

### 2b. Configure backend URL

Open `project/mobile/services/socket.ts` and update `BACKEND_URL`:

```typescript
// FOR ANDROID EMULATOR (dev machine localhost alias):
export const BACKEND_URL = "http://10.0.2.2:5000";

// FOR ngrok (after running ngrok http 5000):
export const BACKEND_URL = "https://abc123.ngrok-free.app";

// FOR physical device on same LAN:
export const BACKEND_URL = "http://192.168.1.100:5000";
```

> ⚠️ **Important**: On Android emulator, `localhost` refers to the emulator itself. Always use `10.0.2.2` to reach the dev machine when testing locally.

### 2c. Run on Android

```bash
# Start the Metro bundler (separate terminal):
cd project/mobile
npx react-native start

# Build and launch (separate terminal):
cd project/mobile
npx react-native run-android
```

---

## 3. ngrok Setup

### 3a. Authenticate ngrok (one-time setup)

```bash
ngrok config add-authtoken <your_ngrok_authtoken>
```

### 3b. Start tunnel

```bash
ngrok http 5000
```

Copy the `Forwarding` HTTPS URL (e.g., `https://abc123.ngrok-free.app`).

### 3c. Update mobile app

Every time ngrok restarts (free tier generates a new URL):

1. Open `project/mobile/services/socket.ts`
2. Change `BACKEND_URL` to the new ngrok URL
3. Rebuild: `npx react-native run-android`

---

## 4. Meta Developer Console Setup

> **⚠️ REQUIRES HUMAN ACTION — Cannot be automated**

### Step-by-step:

1. **Go to** [developers.facebook.com](https://developers.facebook.com) → Log in

2. **Create App**:
   - Click "Create App" → Select "Business" type
   - Fill in App name, contact email → Create App

3. **Add Webhooks product**:
   - From the App Dashboard → Add Product → Webhooks → Set Up

4. **Subscribe to Page leadgen events**:
   - In Webhooks → Select "Page" object → Click "Subscribe to this object"
   - **Callback URL**: `https://YOUR_NGROK_URL/meta/webhook`
   - **Verify Token**: same string as `META_VERIFY_TOKEN` in your `.env`
   - After clicking Verify & Save, Meta sends a GET to your URL — your backend must be running!
   - Once verified, click Subscribe next to the **`leadgen`** field

5. **Generate Page Access Token**:
   - Tools → Graph API Explorer
   - Select your App and your Facebook Page
   - Request permissions: `pages_manage_ads`, `pages_read_engagement`, `leads_retrieval`
     (Note: Permission names may vary — check Meta's current docs if these don't appear)
   - Generate Token → copy it into `.env` as `META_PAGE_ACCESS_TOKEN`

6. **Add Lead Ads Testing Tool**:
   - In your App Dashboard, go to Marketing API or Lead Ads → Lead Ads Testing Tool
   - Select your Page and Form
   - Click "Create lead" to generate a test submission

---

## 5. End-to-End Flow

Once everything is running:

1. Start backend: `python app.py`
2. Start ngrok: `ngrok http 5000`
3. Update `BACKEND_URL` in `socket.ts` with ngrok URL
4. Build app: `npx react-native run-android`
5. App shows "Live" status badge ✅
6. Create test lead via Meta's Lead Ads Testing Tool
7. Lead appears at top of list in app within ~1-2 seconds 🎉

---

## 6. Manual Testing Checklist

- [ ] Backend starts cleanly with `python app.py`, no missing env var errors
- [ ] `GET /health` returns `{"status":"ok"}`
- [ ] Webhook GET verification succeeds (Meta dashboard shows "Verified" / green check)
- [ ] React Native app builds and installs on Android emulator/device via `npx react-native run-android`
- [ ] App shows **"Live"** status badge before any lead is submitted
- [ ] A test lead created via Meta's Lead Ads Testing Tool appears in the app within a few seconds with correct Full Name, Phone, and Email
- [ ] A second test lead appears **above** the first (newest-first ordering)
- [ ] Killing and restarting the backend causes the app to briefly show **"Disconnected"**, then **"Live"** again automatically (Socket.IO auto-reconnect)
- [ ] No manual refresh, app restart, or button press was required at any point

---

## 7. Troubleshooting

### Webhook Verification Failures

**Symptom**: Meta dashboard shows "Verification failed" when subscribing  
**Causes & Fixes**:
- Backend not running → `python app.py` first
- ngrok not running or URL changed → run `ngrok http 5000` and get fresh URL
- Wrong verify token → token in Meta UI must exactly match `META_VERIFY_TOKEN` in `.env`
- ngrok free tier requires you to dismiss the browser warning once → visit the ngrok URL in a browser first

### Graph API Auth Errors

**Symptom**: Backend logs `HTTP 400: Invalid OAuth access token`  
**Causes & Fixes**:
- Test token expired (short-lived tokens expire in ~1 hour) → regenerate in Graph API Explorer
- Missing permissions → ensure `leads_retrieval` is included in token permissions
- Wrong Page → token must be for the same Page that the Lead Form is attached to

### Socket.IO Connection Issues

**Symptom**: App shows "Disconnected" even when backend is running  
**Causes & Fixes**:
- Wrong URL in `BACKEND_URL`:
  - Emulator → use `http://10.0.2.2:5000` (not `http://localhost:5000`)  
  - Physical device → use machine's LAN IP (`ipconfig` to find it)
  - Production → use ngrok HTTPS URL
- Protocol mismatch: backend uses `python-socketio 5.x` (Engine.IO v4) and mobile uses `socket.io-client 4.x` — these are compatible. If you change either version, verify they still match.
- CORS issue → `cors_allowed_origins="*"` is set in `socket_handler.py` for MVP; no changes needed.

### Emulator Networking

**Emulator can't reach dev machine**: The Android Emulator runs in its own network. Special alias `10.0.2.2` routes to `localhost` on the host machine.  
**Port not open**: Ensure nothing blocks port 5000 on Windows Firewall for local emulator tests.

### Android Build Fails

**Symptom**: `npx react-native run-android` fails with Gradle errors  
**Fixes**:
- Verify Java 17: `java -version` should show `17.x.x`
- Verify Android SDK: `ANDROID_HOME` environment variable must be set
- Run `npx react-native doctor` to see all issues at once
- Clean build: `cd android && gradlew.bat clean`

### ngrok URL Changed

**Symptom**: App connected yesterday but not today  
**Fix**: Free ngrok generates a new URL each session.
1. Run `ngrok http 5000` → copy new URL
2. Update `BACKEND_URL` in `services/socket.ts`
3. Rebuild: `npx react-native run-android`
4. Update Meta Webhook Callback URL in Meta Developer Console

---

## 8. Project Structure

```
project/
├── backend/
│   ├── app.py              # Flask app factory + SocketIO runner (entry point)
│   ├── webhook.py          # Blueprint: GET (verify) + POST (receive) /meta/webhook
│   ├── graph_api.py        # Meta Graph API client: fetches lead field data
│   ├── socket_handler.py   # Shared SocketIO instance + emit_new_lead()
│   ├── config.py           # Env var loader with fail-fast validation
│   ├── requirements.txt    # Pinned Python dependencies
│   └── .env                # ← Fill in with your real Meta credentials (gitignored)
└── mobile/
    ├── App.tsx             # Root component → LiveLeadsScreen
    ├── screens/
    │   └── LiveLeadsScreen.tsx    # Main screen: socket listener + FlatList
    ├── components/
    │   └── LeadCard.tsx           # Single lead display card
    └── services/
        └── socket.ts              # Socket.IO client + BACKEND_URL constant
```

---

## 9. Non-Goals (MVP Scope)

This MVP intentionally does NOT include:
- Authentication or login screens
- Database or persistent storage (data lost on backend restart)
- Push notifications or background services
- iOS build or configuration
- Production deployment (Docker, cloud hosting)
- Polished design system
