#!/bin/bash

# Script pour installer l'APK mobile sur Android

echo "📲 Installation de l'APK Android..."

cd "$(dirname "$0")/mobile"

if [ ! -f "output/client.apk" ]; then
    echo "❌ APK non trouvé !"
    echo "Lance d'abord: ./build-mobile.sh"
    exit 1
fi

echo "🔍 Vérification des appareils Android..."
DEVICES=$(adb devices | grep -v "List of devices" | grep device | wc -l)

if [ $DEVICES -eq 0 ]; then
    echo "❌ Aucun appareil Android connecté"
    echo ""
    echo "📋 Instructions:"
    echo "1. Active le mode développeur sur ton téléphone"
    echo "2. Active le débogage USB"
    echo "3. Connecte ton téléphone en USB"
    echo "4. Accepte l'autorisation de débogage"
    exit 1
fi

echo "✅ $DEVICES appareil(s) détecté(s)"

echo "📱 Installation en cours..."
adb install -r output/client.apk

if [ $? -eq 0 ]; then
    echo "✅ APK installé avec succès !"
    echo "🎉 Ouvre l'app 'Mobile' sur ton téléphone"
else
    echo "❌ Erreur lors de l'installation"
fi
