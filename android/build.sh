#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
bt="${ANDROID_HOME}/build-tools/35.0.0"
api="${ANDROID_HOME}/platforms/android-35/android.jar"
key="${S8_SIGNING_DIR:?Informe a pasta externa com release.p12 e password}"
out="$PWD/Sistema-12-Semanas.apk"
work=$(mktemp -d)
cp -r res "$work/"
mkdir -p "$work/res/mipmap-xxxhdpi" "$work/classes"
cp ../public/icon-192.png "$work/res/mipmap-xxxhdpi/icon.png"
cp MainActivity.java AndroidManifest.xml "$work/"
cd "$work"
curl -fsSL https://dl.google.com/dl/android/maven2/androidx/browser/browser/1.8.0/browser-1.8.0.aar -o browser.aar
echo "2d6167b33bf6a064c37501501543702349e850ac62c732d1efa4e71063675456  browser.aar" | sha256sum -c -
unzip -p browser.aar classes.jar > browser.jar
unzip -q browser.jar 'android/support/customtabs/ICustomTabs*.class' 'android/support/customtabs/IEngagement*.class' -d classes
java -m jdk.compiler/com.sun.tools.javac.Main -source 8 -target 8 -bootclasspath "$api" -classpath browser.jar -d classes MainActivity.java
"$bt/d8" --release --min-api 24 --lib "$api" --output . $(find classes -name '*.class')
"$bt/aapt2" compile --dir res -o resources.zip
"$bt/aapt2" link -I "$api" --manifest AndroidManifest.xml -o app.apk resources.zip
mkdir -p META-INF
cp /usr/share/common-licenses/Apache-2.0 META-INF/LICENSE
echo 'AndroidX Browser 1.8.0 - Copyright The Android Open Source Project' > META-INF/NOTICE
zip -q app.apk classes.dex META-INF/LICENSE META-INF/NOTICE
"$bt/zipalign" -f 4 app.apk aligned.apk
"$bt/apksigner" sign --ks "$key/release.p12" --ks-key-alias sistema8 --ks-pass "file:$key/password" --out "$out" aligned.apk
"$bt/apksigner" verify --verbose --print-certs "$out"
