# VYAPAR VOICE

**Your Business, Your Voice.**

React Native + Expo application for small-business management.

## Run the app

1. Install Node.js LTS.
2. Open PowerShell in this project folder.
3. Install the project packages:

   ```powershell
   npm install
   ```

4. Start the app:

   ```powershell
   npx expo start --clear
   ```

5. Press `a` for an Android emulator, or scan the QR code with a compatible Expo Go / development build as appropriate.

The project uses native speech recognition and notifications. For those native features, use an Android development or preview build rather than relying only on the web preview.

## Build an Android APK

Install / sign in to EAS CLI:

```powershell
npx eas-cli@latest login
```

Build the internal preview APK:

```powershell
npx eas-cli@latest build --profile preview --platform android
```

Download the APK from the EAS build page and install it on your Android phone.

## Business profile photo

The Profile screen uses `expo-image-picker`. The dependency and Expo plugin are included in `package.json` and `app.json`. Run `npm install` before starting or building the app.

## Local data and privacy

Products, sales, customers, expenses, reminders, and business profile details are stored locally on the device using AsyncStorage. This project does not currently include user accounts or cloud synchronization.

Do not commit `.env` files, API keys, passwords, or other secrets.

## Backend

The optional FastAPI backend is in `backend/main.py`. Create a local `backend/.env` file only if you choose to configure an API key. Never share or commit that file. The AI endpoint requires a working API account with available API credits; the mobile app's local rule-based business assistant does not depend on it.
