#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/../.."
root="$PWD"
sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Library/Android/sdk}}"
tools="$sdk/build-tools/${ANDROID_BUILD_TOOLS_VERSION:-36.0.0}"
android="$sdk/platforms/android-36/android.jar"
build_root="$root/apps/android/build"
mkdir -p "$build_root"
build="$(mktemp -d "$build_root/staging.XXXXXX")"
trap 'rm -rf "$build"' EXIT
artifacts="$root/artifacts"

if [[ -z "${JAVA_HOME:-}" && -d '/Applications/Android Studio.app/Contents/jbr/Contents/Home' ]]; then
  export JAVA_HOME='/Applications/Android Studio.app/Contents/jbr/Contents/Home'
fi
if [[ -n "${JAVA_HOME:-}" ]]; then export PATH="$JAVA_HOME/bin:$PATH"; fi

pnpm run build
mkdir -p "$build/assets/www" "$build/res/drawable-nodpi" "$build/classes" "$build/dex" "$artifacts"
cp -R apps/web/dist/. "$build/assets/www/"
cp apps/web/public/icon-192.png "$build/res/drawable-nodpi/logo.png"

"$tools/aapt2" compile --dir "$build/res" -o "$build/resources.zip"
"$tools/aapt2" link -I "$android" --manifest apps/android/AndroidManifest.xml -A "$build/assets" \
  -o "$build/unsigned.apk" "$build/resources.zip"
javac --release 8 -classpath "$android" -d "$build/classes" \
  apps/android/src/org/dhammavijaya/demo/*.java
jar cf "$build/classes.jar" -C "$build/classes" .
"$tools/d8" --lib "$android" --min-api 26 --output "$build/dex" "$build/classes.jar"
zip -q -j "$build/unsigned.apk" "$build/dex/classes.dex"
"$tools/zipalign" -f 4 "$build/unsigned.apk" "$build/aligned.apk"

keystore="$build_root/demo.keystore"
if [[ ! -f "$keystore" ]]; then
  keytool -genkeypair -keystore "$keystore" -storepass android -keypass android -alias demo \
    -keyalg RSA -keysize 2048 -validity 10000 -dname 'CN=Dhamma Vijaya Local Demo'
fi
apk="$artifacts/dhammavijaya-demo.apk"
"$tools/apksigner" sign --ks "$keystore" --ks-pass pass:android --out "$apk" "$build/aligned.apk"
"$tools/apksigner" verify "$apk"
rm -f "$apk.idsig"
printf 'Demo APK: %s\n' "$apk"
