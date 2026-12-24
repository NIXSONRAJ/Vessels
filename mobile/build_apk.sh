#!/usr/bin/env bash
set -euo pipefail

# VESSELS Storyboard & 16-Bit RPG — Zero-Dependency Native Android APK Builder
# Compiles directly using Android SDK CLI tools (aapt2, javac, d8, zipalign, apksigner).
# Reuses ../web/ at build time so zero media assets are duplicated in Git.

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
WEB_DIR="$ROOT_DIR/web"
BUILD_DIR="$SCRIPT_DIR/build"
SDK_DIR="${ANDROID_HOME:-/opt/android-sdk}"
BUILD_TOOLS="$SDK_DIR/build-tools/35.0.0"
ANDROID_JAR="$SDK_DIR/platforms/android-35/android.jar"

OUT_APK="$BUILD_DIR/vessels-storyboard-rpg-android.apk"
KEYSTORE="$BUILD_DIR/vessels-release.keystore"

rm -rf "$BUILD_DIR"
mkdir -p "$BUILD_DIR/gen" "$BUILD_DIR/classes" "$BUILD_DIR/dex" "$BUILD_DIR/assets_stage/www"

echo "[1/7] Staging web assets (excluding dev tools/README)..."
cp -a "$WEB_DIR"/. "$BUILD_DIR/assets_stage/www/"
rm -rf "$BUILD_DIR/assets_stage/www/tools" "$BUILD_DIR/assets_stage/www/README.md"

echo "[2/7] Compiling Android resources with aapt2..."
"$BUILD_TOOLS/aapt2" compile --dir "$SCRIPT_DIR/res" -o "$BUILD_DIR/res.zip"

echo "[3/7] Linking manifest, resources, and uncompressed offline media assets..."
"$BUILD_TOOLS/aapt2" link \
  -I "$ANDROID_JAR" \
  --manifest "$SCRIPT_DIR/AndroidManifest.xml" \
  -A "$BUILD_DIR/assets_stage" \
  -0 mp3 -0 ogg -0 webp -0 jpg -0 png -0 json -0 webmanifest \
  --java "$BUILD_DIR/gen" \
  -o "$BUILD_DIR/unaligned.apk" \
  "$BUILD_DIR/res.zip"

echo "[4/7] Compiling Java sources..."
mapfile -t JAVA_FILES < <(find "$SCRIPT_DIR/src" "$BUILD_DIR/gen" -name "*.java" | sort)
javac --release 11 -classpath "$ANDROID_JAR" -d "$BUILD_DIR/classes" "${JAVA_FILES[@]}"

echo "[5/7] Dexing bytecode with d8..."
mapfile -t CLASS_FILES < <(find "$BUILD_DIR/classes" -name "*.class" | sort)
"$BUILD_TOOLS/d8" --min-api 26 --lib "$ANDROID_JAR" --output "$BUILD_DIR/dex" "${CLASS_FILES[@]}"
python3 - "$BUILD_DIR/unaligned.apk" "$BUILD_DIR/dex/classes.dex" << 'PYEOF'
import sys, zipfile
apk_path, dex_path = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(apk_path, "a", compression=zipfile.ZIP_DEFLATED) as zf:
    zf.write(dex_path, "classes.dex")
PYEOF

echo "[6/7] Aligning APK with zipalign..."
"$BUILD_TOOLS/zipalign" -f -p 4 "$BUILD_DIR/unaligned.apk" "$BUILD_DIR/aligned.apk"

echo "[7/7] Signing and verifying APK..."
if [[ -f "${KEYSTORE_PATH:-}" ]]; then
  KS="$KEYSTORE_PATH"
  KS_PASS="$KEYSTORE_PASS"
  KS_ALIAS="$KEY_ALIAS"
else
  KS="$KEYSTORE"
  KS_PASS="vessels2026"
  KS_ALIAS="vessels"
  keytool -genkeypair -v \
    -keystore "$KS" \
    -alias "$KS_ALIAS" \
    -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass "$KS_PASS" -keypass "$KS_PASS" \
    -dname "CN=VESSELS, O=devil, L=India, C=IN" >/dev/null 2>&1
fi

"$BUILD_TOOLS/apksigner" sign \
  --ks "$KS" \
  --ks-key-alias "$KS_ALIAS" \
  --ks-pass "pass:$KS_PASS" \
  --key-pass "pass:$KS_PASS" \
  --out "$OUT_APK" \
  "$BUILD_DIR/aligned.apk"

"$BUILD_TOOLS/apksigner" verify --print-certs "$OUT_APK"
ls -lh "$OUT_APK"
echo "SUCCESS: $OUT_APK"
