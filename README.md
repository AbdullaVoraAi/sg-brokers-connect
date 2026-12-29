# StreetGains Demo — React Native (Expo WebView)

Local mobile demo app wrapping the `sg-order-place` Next.js trading terminal inside an Android WebView with:
- Branded dark-mode splash screen (`#020617` / `#10b981`)
- Top emerald loading bar + pull-to-refresh
- Friendly error / retry screen with local setup checklist
- Android hardware Back button navigation inside the WebView
- Smart URL routing:
  - Keeps `localhost:3000` (and broker OAuth login domains: Zerodha, Fyers, Alice Blue, ICICI Direct, Upstox, Dhan, HDFC Sky, 5paisa) **inside the WebView** so OAuth callbacks work cleanly.
  - Opens `target="_blank"` broker setup guide links in Android Chrome.
- `usesCleartextTraffic: true` enabled for local HTTP testing.
- `softwareKeyboardLayoutMode: "resize"` so inputs stay visible above the Android keyboard.

---

## 1. One-Time Setup: Create a Virtual Phone in Android Studio

1. Open **Android Studio**.
2. Click **More Actions** → **Virtual Device Manager** (or **Tools** → **Device Manager**).
3. Click **Create Virtual Device**.
4. Pick **Pixel 8** (or any phone) → **Next** → pick a downloaded system image (API 34/35/36) → **Finish**.
5. Start the emulator (Play button).

---

## 2. Start the Local Demo (3 Quick Steps)

### Terminal 1 — Start Next.js web server
```powershell
cd d:\Awsome_Infosys\streetgains\sg-order-place
npm run dev
```

### Terminal 2 — Forward emulator port & run the Android app
```powershell
cd d:\Awsome_Infosys\streetgains\sg-order-place-app
adb reverse tcp:3000 tcp:3000
npx expo run:android
```

> **Why `adb reverse tcp:3000 tcp:3000`?**
> It maps the Android emulator's `http://localhost:3000` directly to your Windows PC's `http://localhost:3000`, so Zerodha / Fyers / Alice Blue OAuth callback URLs (`http://localhost:3000/api/brokers/*/callback`) work out of the box without changing any broker portal settings!

*(If you don't run `adb reverse`, update `.env` to `EXPO_PUBLIC_WEB_APP_URL=http://10.0.2.2:3000` and restart Metro.)*

---

## 3. Useful Scripts

| Command | Purpose |
| :--- | :--- |
| `npm run reverse` | Forwards `localhost:3000` from emulator/USB phone to your PC |
| `npm run android:local` | Runs `adb reverse` and launches `expo run:android` |
| `npm run apk:release` | Builds a standalone shareable `.apk` (`android\app\build\outputs\apk\release\app-release.apk`) |
| `npx tsc --noEmit` | Runs TypeScript check |

---

## 4. Running on a Real Android Phone (Optional)

- **Via USB cable:** Enable USB Debugging → connect phone → run `adb reverse tcp:3000 tcp:3000` → run `npx expo run:android`.
- **Via Wi-Fi (no USB):** Set `EXPO_PUBLIC_WEB_APP_URL=http://<YOUR_PC_LAN_IP>:3000` in `.env` and rebuild/reload.
- **Remote / HTTPS Demo:** Set `EXPO_PUBLIC_WEB_APP_URL=https://your-demo-domain.com` in `.env` (and set `usesCleartextTraffic: false` in `app.json` before building).
