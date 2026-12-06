#!/usr/bin/env bash
set -euo pipefail

APP_ID="app.tileplanner.pro"
LOCALES=(en es pt-BR fr de it ja ko zh-CN hi id tr ar)

mkdir -p maestro-artifacts/buttons maestro-artifacts/i18n maestro-artifacts/raw-foss maestro-artifacts/raw-play

MAESTRO_BIN="${HOME}/.maestro/bin/maestro"
if [ ! -x "$MAESTRO_BIN" ]; then
  echo "Installing Maestro CLI..."
  curl -Ls "https://get.maestro.mobile.dev" | bash
fi
"$MAESTRO_BIN" --version

adb shell wm dismiss-keyguard >/dev/null 2>&1 || true
adb shell input keyevent 82 >/dev/null 2>&1 || true

FOSS_EXIT=0
PLAY_EXIT=0

collect_screenshots() {
  # Maestro saves screenshots inside --test-output-dir or ~/.maestro/tests/<run>/<flow>/takeScreenshot/ (depth 6+).
  (find maestro-artifacts/raw-foss maestro-artifacts/raw-play "$HOME/.maestro" -type f -name "[0-9][0-9]*_*.png" 2>/dev/null || true) | while read -r img; do
    base=$(basename "$img")
    cp -f "$img" "maestro-artifacts/buttons/$base" || true
  done
}

wait_for_app_ui() {
  # am start -W waits for initial Activity resume; give Chromium WebView time to hydrate the DOM.
  sleep 6
}

# Increase logcat ring buffer so long Maestro suites retain all runtime logs
adb logcat -G 4M >/dev/null 2>&1 || true

# 1. Verify FOSS debug APK offline smoke flow
FOSS_APK=$(find android/app/build/outputs/apk/foss/debug -name "*.apk" | head -n 1 || true)
if [ -n "$FOSS_APK" ]; then
  echo "Installing FOSS debug APK: $FOSS_APK"
  adb install -r "$FOSS_APK"
  adb logcat -c || true
  "$MAESTRO_BIN" test .maestro-foss/ \
    --format junit \
    --output maestro-artifacts/maestro-foss-report.xml \
    --test-output-dir maestro-artifacts/raw-foss \
    --debug-output maestro-artifacts/debug-foss || FOSS_EXIT=$?
  collect_screenshots
  adb exec-out screencap -p > maestro-artifacts/foss-after.png || true
  adb logcat -d > maestro-artifacts/logcat-foss.txt || true
  if [ "$FOSS_EXIT" -ne 0 ]; then
    echo "::warning::FOSS smoke flow failed (exit=$FOSS_EXIT)."
    grep -iE "FATAL|Exception|chromium|Capacitor|Console|Error" maestro-artifacts/logcat-foss.txt | tail -n 50 || true
  fi
fi

# 2. Install Play debug APK for full 100% feature, button, Pro-preview & 13-locale E2E suite
PLAY_APK=$(find android/app/build/outputs/apk/play/debug -name "*.apk" | head -n 1 || true)
if [ -z "$PLAY_APK" ]; then
  echo "ERROR: No Play debug APK found."
  exit 1
fi

echo "Installing Play debug APK: $PLAY_APK"
adb install -r "$PLAY_APK"

adb logcat -c || true
adb shell screenrecord --time-limit 180 /sdcard/maestro-run.mp4 &
REC_PID=$!

"$MAESTRO_BIN" test .maestro/ \
  --format junit \
  --output maestro-artifacts/maestro-report.xml \
  --test-output-dir maestro-artifacts/raw-play \
  --debug-output maestro-artifacts/debug || PLAY_EXIT=$?

collect_screenshots
adb exec-out screencap -p > maestro-artifacts/final-screen.png || true
adb logcat -d > maestro-artifacts/logcat.txt || true
adb shell pkill -2 screenrecord || true
wait "$REC_PID" || true
sleep 2
adb pull /sdcard/maestro-run.mp4 maestro-artifacts/maestro-run.mp4 || true

if [ "$PLAY_EXIT" -ne 0 ]; then
  echo "::warning::Play Maestro flows failed (exit=$PLAY_EXIT). Recent logcat:"
  grep -iE "FATAL|Exception|chromium|Capacitor|Console|Error" maestro-artifacts/logcat.txt | tail -n 50 || true
fi

if grep -E "Process: app\.tileplanner\.pro|AndroidRuntime.*app\.tileplanner\.pro" maestro-artifacts/logcat.txt >/dev/null 2>&1; then
  echo "::error::Fatal runtime exception detected for app.tileplanner.pro during Maestro flows!"
  grep -B 2 -A 15 -E "Process: app\.tileplanner\.pro|AndroidRuntime.*app\.tileplanner\.pro" maestro-artifacts/logcat.txt | head -n 40
  exit 1
fi

# 3. 13-Language real emulator screenshot sweep
echo "Running 13-language visual screenshot sweep..."
adb logcat -c || true

for LOCALE in "${LOCALES[@]}"; do
  echo "=== Locale sweep: $LOCALE ==="
  adb shell cmd locale set-app-locales "$APP_ID" --locales "$LOCALE"
  adb shell cmd locale get-app-locales "$APP_ID" || true

  # Screen 1: Calculator / Home
  adb shell am force-stop "$APP_ID"
  adb shell am start -W -n "${APP_ID}/.MainActivity" -a android.intent.action.MAIN -c android.intent.category.LAUNCHER >/dev/null 2>&1
  wait_for_app_ui
  adb exec-out screencap -p > "maestro-artifacts/i18n/${LOCALE}_01_home.png"

  # Screen 2: Settings
  adb shell am force-stop "$APP_ID"
  adb shell am start -W -n "${APP_ID}/.MainActivity" -a android.intent.action.VIEW --es tpp_route account >/dev/null 2>&1
  wait_for_app_ui
  adb exec-out screencap -p > "maestro-artifacts/i18n/${LOCALE}_02_settings.png"
done

adb shell cmd locale set-app-locales "$APP_ID" --locales "en" || true
adb logcat -d > maestro-artifacts/logcat-i18n.txt || true
if grep -E "Process: app\.tileplanner\.pro|AndroidRuntime.*app\.tileplanner\.pro" maestro-artifacts/logcat-i18n.txt >/dev/null 2>&1; then
  echo "::error::Fatal runtime exception detected for app.tileplanner.pro during 13-language sweep!"
  grep -B 2 -A 15 -E "Process: app\.tileplanner\.pro|AndroidRuntime.*app\.tileplanner\.pro" maestro-artifacts/logcat-i18n.txt | head -n 40
  exit 1
fi

# 4. Generate contact sheets while preserving all full-res individual PNGs
echo "Generating contact sheets with Pillow..."
if ! python3 -c "import PIL" >/dev/null 2>&1; then
  python3 -m pip install --quiet pillow
fi

python3 - <<'PY'
import glob
import math
import os
from PIL import Image, ImageDraw

def make_sheet(pattern: str, out_path: str, cols: int = 6):
    files = sorted(glob.glob(pattern))
    if not files:
        print(f"No files matched {pattern}, skipping {out_path}")
        return
    thumb_w, thumb_h = 360, 760
    label_h = 34
    cell_h = thumb_h + label_h
    rows = math.ceil(len(files) / cols)
    sheet = Image.new("RGB", (cols * thumb_w, rows * cell_h), (18, 22, 31))
    draw = ImageDraw.Draw(sheet)

    for idx, f in enumerate(files):
        r, c = divmod(idx, cols)
        x0, y0 = c * thumb_w, r * cell_h
        try:
            with Image.open(f) as im:
                im_resized = im.convert("RGB").resize((thumb_w - 8, thumb_h - 8), Image.Resampling.LANCZOS)
                sheet.paste(im_resized, (x0 + 4, y0 + 4))
        except Exception as exc:
            draw.text((x0 + 10, y0 + 20), f"ERR: {exc}", fill=(248, 113, 113))
        label = os.path.basename(f)
        draw.text((x0 + 8, y0 + thumb_h + 6), label[:46], fill=(226, 232, 240))

    sheet.save(out_path, optimize=True)
    print(f"Saved {out_path} ({len(files)} tiles)")

make_sheet("maestro-artifacts/buttons/*.png", "maestro-artifacts/buttons_contact_sheet.png", cols=6)
make_sheet("maestro-artifacts/i18n/*.png", "maestro-artifacts/i18n_contact_sheet.png", cols=6)
PY

echo "Maestro & 13-language audit sweep complete. FOSS_EXIT=$FOSS_EXIT PLAY_EXIT=$PLAY_EXIT"
ls -la maestro-artifacts/buttons/ maestro-artifacts/i18n/

BUTTON_COUNT=$(find maestro-artifacts/buttons -name "*.png" | wc -l)
I18N_COUNT=$(find maestro-artifacts/i18n -name "*.png" | wc -l)
echo "Captured $BUTTON_COUNT button screenshots and $I18N_COUNT i18n screenshots."

if [ "$FOSS_EXIT" -ne 0 ]; then exit "$FOSS_EXIT"; fi
if [ "$PLAY_EXIT" -ne 0 ]; then exit "$PLAY_EXIT"; fi
if [ "$BUTTON_COUNT" -lt 10 ]; then
  echo "::error::Expected button screenshots in maestro-artifacts/buttons/, found $BUTTON_COUNT"
  exit 1
fi
if [ "$I18N_COUNT" -lt 26 ]; then
  echo "::error::Expected 26 i18n screenshots across 13 locales, found $I18N_COUNT"
  exit 1
fi
