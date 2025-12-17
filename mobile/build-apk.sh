#!/bin/bash

# Script pour construire l'APK Android dans Docker

echo "🚀 Construction de l'APK Android..."

# Nom du conteneur
CONTAINER_NAME="area-mobile-build"

# Nettoyer le conteneur précédent s'il existe
echo "🧹 Nettoyage des conteneurs existants..."
docker rm -f $CONTAINER_NAME 2>/dev/null || true

# Construire l'image Docker
echo "📦 Construction de l'image Docker..."
docker build -t area-mobile .

# Lancer le conteneur avec un volume pour récupérer l'APK
echo "🔧 Lancement du conteneur et installation des dépendances Android..."
docker run -d --name $CONTAINER_NAME area-mobile tail -f /dev/null

# Installer Android SDK et outils nécessaires
echo "📱 Installation du SDK Android..."
docker exec $CONTAINER_NAME sh -c "
    # Créer le répertoire SDK
    mkdir -p /opt/android-sdk/cmdline-tools
    cd /opt/android-sdk/cmdline-tools
    
    # Télécharger command line tools
    wget -q https://dl.google.com/android/repository/commandlinetools-linux-9477386_latest.zip
    unzip -q commandlinetools-linux-9477386_latest.zip
    mv cmdline-tools latest
    
    # Configurer les variables d'environnement
    export PATH=\"\$PATH:/opt/android-sdk/cmdline-tools/latest/bin\"
    export ANDROID_SDK_ROOT=/opt/android-sdk
    
    # Accepter les licences et installer les packages nécessaires
    yes | sdkmanager --licenses
    sdkmanager 'platform-tools' 'platforms;android-33' 'build-tools;33.0.0'
"

# Construire l'application
echo "🏗️ Construction de l'application React..."
docker exec $CONTAINER_NAME sh -c "
    export ANDROID_SDK_ROOT=/opt/android-sdk
    export PATH=\"\$PATH:/opt/android-sdk/cmdline-tools/latest/bin:/opt/android-sdk/platform-tools\"
    
    # Build de l'app React
    npm run build
    
    # Ajouter la plateforme Android si elle n'existe pas
    if [ ! -d \"android\" ]; then
        echo \"📱 Ajout de la plateforme Android...\"
        npx cap add android
    fi
    
    # Synchroniser avec Capacitor
    npx cap sync android
    
    # Builder l'APK
    cd android
    chmod +x ./gradlew
    ./gradlew assembleDebug
"

# Créer le dossier de sortie s'il n'existe pas
mkdir -p ./output

# Copier l'APK depuis le conteneur
echo "📲 Récupération de l'APK..."
docker cp $CONTAINER_NAME:/app/android/app/build/outputs/apk/debug/app-debug.apk ./output/

# Nettoyer
echo "🧹 Nettoyage..."
docker rm -f $CONTAINER_NAME

echo "✅ APK généré avec succès dans ./output/app-debug.apk"
echo ""
echo "📱 Pour installer sur Android:"
echo "1. Active le mode développeur sur ton téléphone"
echo "2. Active le débogage USB"
echo "3. Connecte ton téléphone en USB"
echo "4. Lance: ./install-apk.sh"
