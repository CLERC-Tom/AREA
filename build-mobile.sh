#!/bin/bash

# Script pour construire et déployer l'APK mobile après run.sh

echo "📱 AREA Mobile - Build et déploiement Android"
echo "=============================================="

export ANDROID_HOME="$HOME/android-sdk"
export PATH="$PATH:$ANDROID_HOME/cmdline-tools/bin:$ANDROID_HOME/platform-tools"

cd "$(dirname "$0")/mobile"

echo "🔧 Étape 1: Installation des dépendances..."
npm install

echo "🏗️ Étape 2: Build de l'application React..."
npm run build

echo "📱 Étape 3: Synchronisation avec Capacitor..."
npx cap sync android

echo "🔨 Étape 4: Construction de l'APK..."
cd android
export ANDROID_HOME="$HOME/android-sdk"
export PATH="$PATH:$ANDROID_HOME/cmdline-tools/bin:$ANDROID_HOME/platform-tools"
./gradlew assembleDebug

echo "📦 Étape 5: Copie de l'APK..."
cd ..
mkdir -p output
mkdir -p ../server/static
cp android/app/build/outputs/apk/debug/client.apk output/
cp android/app/build/outputs/apk/debug/client.apk ../server/static/

echo "📲 Étape 6: Vérification des appareils Android..."
adb devices

echo ""
echo "✅ APK généré avec succès !"
echo "📍 Emplacement: $(pwd)/output/client.apk"
echo "🌐 Également disponible pour téléchargement web à: http://localhost:8081/client.apk"
echo ""
echo "📱 Pour installer sur Android:"
echo "   ./install-mobile-apk.sh"
echo ""
echo "🔄 Pour rebuild après des modifications:"
echo "   ./build-mobile.sh"
