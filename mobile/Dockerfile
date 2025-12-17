# Utiliser Node.js comme base
FROM node:20-alpine

# Installer les dépendances système pour Ionic
RUN apk add --no-cache \
    openjdk21-jdk \
    android-tools \
    wget \
    unzip \
    && rm -rf /var/cache/apk/*

# Installer Ionic CLI globalement
RUN npm install -g @ionic/cli @capacitor/cli

# Variables d'environnement pour Android
ENV JAVA_HOME=/usr/lib/jvm/java-21-openjdk
ENV ANDROID_SDK_ROOT=/opt/android-sdk
ENV PATH="$PATH:$ANDROID_SDK_ROOT/platform-tools:$JAVA_HOME/bin"

# Définir le répertoire de travail
WORKDIR /app

# Copier les fichiers package
COPY package*.json ./

# Installer les dépendances
RUN npm install

# Copier le reste du code
COPY . .

# Exposer le port pour Ionic serve
EXPOSE 8081

# Variables pour éviter l'ouverture d'Android Studio
ENV CAPACITOR_ANDROID_STUDIO_PATH=""
ENV CI=true

# Commande par défaut - serveur de développement
CMD ["ionic", "serve", "--host", "0.0.0.0", "--port", "8081", "--no-open"]