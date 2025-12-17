#!/bin/bash

# Script de développement rapide - rebuild et redéploie après modifications

echo "🔄 AREA Mobile - Rebuild rapide"
echo "==============================="

# Configuration Android
export ANDROID_HOME="$HOME/android-sdk"
export PATH="$PATH:$ANDROID_HOME/cmdline-tools/bin:$ANDROID_HOME/platform-tools"

# Aller dans le dossier mobile
cd "$(dirname "$0")/mobile"

echo "🏗️ Build de l'application..."
npm run build

echo "📱 Sync Capacitor..."
npx cap sync android

echo "🔨 Build APK..."
cd android
./gradlew assembleDebug

echo "📦 Copie APK..."
cd ..
mkdir -p output
mkdir -p ../server/static
cp android/app/build/outputs/apk/debug/client.apk output/
cp android/app/build/outputs/apk/debug/client.apk ../server/static/

echo "📲 Installation sur Android..."
adb install -r output/client.apk

echo "✅ App mise à jour sur ton téléphone !"
