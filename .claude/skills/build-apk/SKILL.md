---
name: build-apk
description: Build the Petro30 Android APK with all lessons, scenarios and the question bank bundled. Use when the user wants to install or update the app on their phone.
---

# Build the APK

1. `python3 scripts/check_content.py` must pass first.
2. `./android/build.sh` (needs JDK 17+ and the Android SDK in ~/Android: platforms;android-35, build-tools;35.0.0).
   The signing key is kept in `~/.petro30/` — never delete it, or updates won't install over the old app.
3. Report the APK path (`Petro30.apk`) and how to install it (copy to phone, allow "install unknown apps").
