#!/usr/bin/env bash
# InstaClone — one-command Android APK build.
#
#   bash scripts/android-build.sh
#
# What it does (all local, nothing global is touched):
#   1. Installs the Android command-line tools + platform 37.0 + build-tools 37.0.0
#      into <repo>/.android-sdk   (only when missing).
#   2. Keeps Gradle caches in <repo>/.gradle-home and the debug keystore in
#      <repo>/.home/.android + <repo>/android/keystore.
#   3. Runs the web build, `cap sync android`, then `gradlew assembleDebug`.
#   4. Copies the APK to the repo root as InstaClone-1.0.0-debug.apk.
#
# Requirements on the machine: Node 24+, JDK 21, curl, unzip, internet access
# for the first run (Gradle + Android deps are downloaded once).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

SDK_DIR="${ANDROID_HOME:-$ROOT/.android-sdk}"
GRADLE_HOME="$ROOT/.gradle-home"
HOME_DIR="$ROOT/.home"
TMP_DIR="$ROOT/.tmp"
mkdir -p "$SDK_DIR" "$GRADLE_HOME" "$HOME_DIR/.android" "$TMP_DIR"

CMDLINE_VERSION="13114758" # commandlinetools 19.0 (2025) — sdkmanager updates itself
CMDLINE_URL="https://dl.google.com/android/repository/commandlinetools-mac-${CMDLINE_VERSION}_latest.zip"
PLATFORM="platforms;android-37.0"
BUILD_TOOLS="build-tools;37.0.0"

if [ ! -x "$SDK_DIR/cmdline-tools/latest/bin/sdkmanager" ]; then
  echo "[instaclone] installing Android command-line tools into $SDK_DIR ..."
  mkdir -p "$SDK_DIR/cmdline-tools" "$TMP_DIR/dl"
  curl -sSL --retry 3 -o "$TMP_DIR/dl/cmdline-tools.zip" "$CMDLINE_URL"
  rm -rf "$TMP_DIR/dl/unz" && mkdir -p "$TMP_DIR/dl/unz"
  unzip -q -o "$TMP_DIR/dl/cmdline-tools.zip" -d "$TMP_DIR/dl/unz"
  rm -rf "$SDK_DIR/cmdline-tools/latest"
  mv "$TMP_DIR/dl/unz/cmdline-tools" "$SDK_DIR/cmdline-tools/latest"
fi

SM="$SDK_DIR/cmdline-tools/latest/bin/sdkmanager"
# sdkmanager's wrapper script breaks on paths with spaces, so keep its home in the repo.
export SDKMANAGER_OPTS="-Duser.home=$HOME_DIR"
export ANDROID_HOME="$SDK_DIR"
export ANDROID_SDK_ROOT="$SDK_DIR"
export TMPDIR="$TMP_DIR"

if [ ! -d "$SDK_DIR/platforms/android-37.0" ] || [ ! -d "$SDK_DIR/build-tools/37.0.0" ]; then
  echo "[instaclone] accepting SDK licences + installing packages ..."
  yes | "$SM" --sdk_root="$SDK_DIR" --licenses >/dev/null 2>&1 || true
  "$SM" --sdk_root="$SDK_DIR" "platform-tools" >/dev/null
  "$SM" --sdk_root="$SDK_DIR" "$PLATFORM" >/dev/null
  "$SM" --sdk_root="$SDK_DIR" "$BUILD_TOOLS" >/dev/null
fi

if [ -z "${JAVA_HOME:-}" ] && [ -x /usr/libexec/java_home ]; then
  export JAVA_HOME="$(/usr/libexec/java_home)"
fi

if [ ! -f "$ROOT/android/keystore/debug.keystore" ]; then
  echo "[instaclone] creating a local debug keystore ..."
  mkdir -p "$ROOT/android/keystore"
  "${JAVA_HOME:-}/bin/keytool" -genkeypair -v -keystore "$ROOT/android/keystore/debug.keystore" \
    -storepass android -alias androiddebugkey -keypass android -keyalg RSA -keysize 2048 \
    -validity 10000 -dname "CN=Android Debug,O=Android,C=US" >/dev/null
fi

export GRADLE_USER_HOME="$GRADLE_HOME"
export HOME="$HOME_DIR"
export ANDROID_USER_HOME="$HOME_DIR/.android"

echo "[instaclone] npm install (if needed) ..."
[ -d node_modules ] || npm install --no-audit --no-fund

echo "[instaclone] web build ..."
npm run build

echo "[instaclone] cap sync android ..."
npx cap sync android

echo "[instaclone] gradle assembleDebug ..."
cd "$ROOT/android"
./gradlew assembleDebug --no-daemon --console=plain

APK="$ROOT/android/app/build/outputs/apk/debug/app-debug.apk"
cp "$APK" "$ROOT/InstaClone-1.0.0-debug.apk"
echo "[instaclone] APK ready: $ROOT/InstaClone-1.0.0-debug.apk ($(du -h "$ROOT/InstaClone-1.0.0-debug.apk" | cut -f1))"
