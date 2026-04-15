# BachatGo Mobile App Steps

1. Install Android Studio and the Android SDK.
2. Install Capacitor packages in the project:
   `npm install @capacitor/core @capacitor/cli @capacitor/android`
3. Build the web app:
   `npm run mobile:build`
4. Initialize Android if you have not added it yet:
   `npx cap add android`
5. Sync the latest web build into the Android project:
   `npm run mobile:sync`
6. Open the Android project in Android Studio:
   `npm run mobile:open`
7. Add a native Android SMS-reading plugin or Android-side code to request `READ_SMS` permission and read inbox messages.
8. Filter incoming SMS locally, send only likely bank messages into the existing `/transactions/parse-sms` API, and save the parsed transactions.
9. Test on a real Android device because SMS permissions and inbox access do not work correctly in a normal browser.

Notes:
- Automatic SMS inbox reading is Android-only. iPhone apps do not get the same SMS inbox access.
- A normal website or PWA cannot auto-read SMS. This requires a native Android app layer.
