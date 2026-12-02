#!/usr/bin/env bash
set -euo pipefail

mkdir -p maestro-artifacts

APK=$(find android/app/build/outputs/apk/foss/debug -name "*.apk" | head -n 1)
if [ -z "$APK" ]; then
  echo "ERROR: No FOSS debug APK found."
  exit 1
fi

echo "Installing $APK..."
adb install -r "$APK"

adb shell screenrecord --time-limit 180 /sdcard/maestro-run.mp4 &
REC_PID=$!

MAESTRO_EXIT=0
"$HOME/.maestro/bin/maestro" test android/.maestro/ \
  --format junit \
  --output maestro-artifacts/maestro-report.xml \
  --debug-output maestro-artifacts/debug || MAESTRO_EXIT=$?

adb exec-out screencap -p > maestro-artifacts/final-screen.png || true
adb shell pkill -2 screenrecord || true
wait "$REC_PID" || true
sleep 2
adb pull /sdcard/maestro-run.mp4 maestro-artifacts/maestro-run.mp4 || true

exit "$MAESTRO_EXIT"
