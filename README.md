# AREA - Action-REAction Platform

[![BACKEND](https://github.com/EpitechPGE3-2025/G-DEV-500-MAR-5-1-area-1/actions/workflows/backend.yml/badge.svg)](https://github.com/EpitechPGE3-2025/G-DEV-500-MAR-5-1-area-1/actions/workflows/backend.yml)
[![FRONTEND](https://github.com/EpitechPGE3-2025/G-DEV-500-MAR-5-1-area-1/actions/workflows/frontend.yml/badge.svg)](https://github.com/EpitechPGE3-2025/G-DEV-500-MAR-5-1-area-1/actions/workflows/frontend.yml)
[![AREA](https://github.com/EpitechPGE3-2025/G-DEV-500-MAR-5-1-area-1/actions/workflows/area.yml/badge.svg)](https://github.com/EpitechPGE3-2025/G-DEV-500-MAR-5-1-area-1/actions/workflows/area.yml)

## 📋 Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Configuration](#configuration)
- [Getting Started](#getting-started)
- [API Documentation](#api-documentation)
- [Development](#development)
- [Testing](#testing)
- [Deployment](#deployment)
- [Contributing](#contributing)
- [Support](#support)

## 🎯 Overview

AREA is an automation platform that enables users to create workflows connecting various web services. Inspired by IFTTT (If This Then That), AREA allows users to define **Actions** that trigger automatic **REActions**.

### Key Features

- 🔗 **Multi-service Integration**: Connect Spotify, Gmail, Discord, Notion, and more
- 🔄 **Automated Workflows**: Create custom automations
- 📱 **Multi-platform**: Web interface and Android mobile application
- 🔐 **Secure Authentication**: OAuth2 and email authentication
- 🎨 **Intuitive Interface**: Modern and responsive design
- 📊 **RESTful API**: Complete and documented API

### Use Case Examples

- Receive an email when a new song is played on Spotify
- Post a Discord message when a new Notion project is created
- Automatically save liked songs to a playlist

## 🏗️ Architecture

### Overall Architecture

```mermaid
graph TB
    subgraph "Frontend"
        WEB["Web Interface<br/>(React + Ionic)"]
        MOB["Mobile Application<br/>(Ionic + Capacitor)"]
    end
    
    subgraph "Backend"
        API["REST API<br/>(Flask)"]
        AUTH["Auth Module<br/>(Supabase Auth)"]
        WORK["Workflow Manager"]
        SERV["Service Connectors"]
    end
    
    subgraph "Database"
        DB["Supabase<br/>(PostgreSQL)"]
    end
    
    subgraph "External Services"
        SPOT["Spotify API"]
        GMAIL["Gmail API"]
        DISC["Discord API"]
        NOT["Notion API"]
    end
    
    WEB --> API
    MOB --> API
    API --> AUTH
    API --> WORK
    API --> SERV
    AUTH --> DB
    WORK --> DB
    SERV --> SPOT
    SERV --> GMAIL
    SERV --> DISC
    SERV --> NOT
```

### Project Structure

```
AREA/
├── server/                 # Flask backend
│   ├── app.py             # Main entry point
│   ├── auth/              # Authentication module
│   ├── spotify/           # Spotify integration
│   ├── database/          # Database management
│   ├── workflows/         # Workflow management
│   └── requirements.txt   # Python dependencies
├── mobile/                # Ionic mobile application
│   ├── src/              # TypeScript/React source code
│   ├── android/          # Native Android project
│   └── package.json      # Node.js dependencies
├── docker-compose.yml     # Docker configuration
└── docs/                 # Documentation
```

## 🔧 Prerequisites

### Required Software

- **Node.js** >= 18.0.0
- **Python** >= 3.8
- **Docker** and **Docker Compose**
- **Git**

### For Mobile Development

- **Java JDK** >= 17
- **Android SDK** with command-line tools
- **Android Debug Bridge (ADB)**

### Service Accounts

- **Supabase** account (database and authentication)
- **Spotify Developer** account (for Spotify integration)
- Optional accounts: Gmail API, Discord Developer, Notion API

## 📦 Installation

### 1. Clone the Repository

```bash
git clone https://github.com/EpitechPGE3-2025/G-DEV-500-MAR-5-1-area-1.git
cd G-DEV-500-MAR-5-1-area-1
```

### 2. Install Dependencies

#### Backend (Python)
```bash
cd server
pip install -r requirements.txt
```

#### Frontend/Mobile (Node.js)
```bash
cd mobile
npm install
```

### 3. Android Configuration (optional)

```bash
# Configure environment variables
export ANDROID_HOME="$HOME/android-sdk"
export PATH="$PATH:$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools"

# Install required SDK tools
sdkmanager "platform-tools" "platforms;android-33" "build-tools;33.0.0"
sdkmanager --licenses
```

## ⚙️ Configuration

### Environment Variables

Create a `.env` file at the project root:

```env
# Supabase Configuration
SUPABASE_URL=your_supabase_project_url
SUPABASE_KEY=your_supabase_anon_key
SUPABASE_SERVICE_KEY=your_supabase_service_key

# Flask Configuration
SECRET_KEY=your_flask_secret_key
FLASK_ENV=development

# Spotify API
SPOTIFY_CLIENT_ID=your_spotify_client_id
SPOTIFY_CLIENT_SECRET=your_spotify_client_secret
SPOTIFY_REDIRECT_URI=http://localhost:8080/spotify/callback

# Frontend URL
FRONTEND_URL=http://localhost:8081

# Email Configuration
SMTP_SERVER=smtp.gmail.com
SMTP_PORT=587
EMAIL_ADDRESS=your_email@gmail.com
EMAIL_PASSWORD=your_app_password

WEATHER_CLIENT_SECRET=your_api_openweather
```

### Supabase Configuration

1. Create a project on [Supabase](https://supabase.com)
2. Run the SQL script `shema.sql` to create tables
3. Configure OAuth authentication for GitHub
4. Retrieve the API keys and project URL

## 🚀 Getting Started

### Quick Start with Docker

```bash
# Start all services
./run.sh

# Or manually
docker-compose up --build
```

### Manual Start

#### 1. Start the backend
```bash
cd server
python app.py
```

#### 2. Start the frontend
```bash
cd mobile
npm run dev
```

### Access Services

- **Backend API**: http://localhost:8080
- **Web Interface**: http://localhost:8081
- **API Documentation**: http://localhost:8080/about.json

### Mobile Application Build

```bash
# Complete build (first time)
./build-mobile.sh

# Quick build (development)
./rebuild-mobile.sh

# Install on Android device
./install-mobile-apk.sh
```

## 📖 API Documentation

### Main Endpoints

#### System Information
```http
GET /about.json
```
Returns information about the server and available services.

#### Authentication
```http
POST /auth/signup          # Sign up
POST /auth/login           # Login
GET  /auth/github          # GitHub OAuth
POST /auth/logout          # Logout
GET  /auth/me              # User information
```

#### Workflows
```http
GET    /workflows/list               # List workflows
POST   /workflows/create             # Create a workflow
GET    /workflows/{id}               # Workflow details
PUT    /workflows/{id}               # Update a workflow
DELETE /workflows/{id}               # Delete a workflow
PUT    /workflows/{id}/toggle        # Enable/disable
```

#### Services
```http
GET /database/services               # List of services
GET /spotify/me                      # Spotify profile
GET /spotify/currently-playing       # Currently playing music
GET /weather/marseille               # Current Marseille weather
GET /weather/too-cold                # Notify if need to wear warm clothes
GET /weather/light-clothes           # Notify if can wear light clothes
```

### API Response Format

All endpoints return JSON with the following structure:

```json
{
  "success": true,
  "data": {},
  "message": "Operation successful",
  "error": null
}
```

### Authentication

The API uses Flask sessions for authentication. OAuth tokens are managed automatically.

### Error Codes

- `200`: Success
- `201`: Resource created
- `400`: Invalid request
- `401`: Not authenticated
- `403`: Access denied
- `404`: Resource not found
- `500`: Server error

## 🛠️ Development

### Backend Structure

```python
# app.py - Main entry point
from flask import Flask
from auth.routes import auth
from spotify.routes import spotify
from workflows.routes import workflows

app = Flask(__name__)
app.register_blueprint(auth)
app.register_blueprint(spotify)
app.register_blueprint(workflows)
```

### Adding a New Service

See the detailed guide in [HOWTOCONTRIBUTE.md](./HOWTOCONTRIBUTE.md)

### Data Model

```sql
-- Users managed by Supabase Auth
-- User workflows
CREATE TABLE Workflows (
    id BIGINT PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id),
    name TEXT NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT true
);

-- Available services
CREATE TABLE Services (
    id SERIAL PRIMARY KEY,
    name TEXT UNIQUE NOT NULL,
    description TEXT,
    actions_list TEXT[],
    reactions_list TEXT[]
);
```

### Development Guidelines

- **Code Style**: Follow PEP 8 for Python, ESLint for TypeScript
- **Tests**: Write unit tests for each new feature
- **Documentation**: Document new APIs and features
- **Commits**: Use descriptive commit messages

## 🧪 Testing

### Backend
```bash
cd server
python -m pytest tests/
```

### Frontend
```bash
cd mobile
npm test
```

### Integration Tests
```bash
# Start services
docker-compose up -d

# Run E2E tests
cd mobile
npm run e2e
```

## 🚢 Deployment

### Production with Docker

```bash
# Build production images
docker-compose -f docker-compose.prod.yml build

# Start in production
docker-compose -f docker-compose.prod.yml up -d
```

### Production Environment Variables

```env
FLASK_ENV=production
SECRET_KEY=your_secure_secret_key
SUPABASE_URL=your_production_supabase_url
# ... other variables
```

### Mobile Deployment

```bash
# Android production build
cd mobile
npx cap build android --prod

# Generate signed APK
cd android
./gradlew assembleRelease
```

## 🤝 Contributing

We welcome contributions! Check out [HOWTOCONTRIBUTE.md](./HOWTOCONTRIBUTE.md) for detailed guidelines.

### Contribution Process

1. Fork the project
2. Create a feature branch (`git checkout -b feature/new-feature`)
3. Commit your changes (`git commit -m 'Add new feature'`)
4. Push to the branch (`git push origin feature/new-feature`)
5. Open a Pull Request

## 📞 Support

### Common Issues

#### Android
- **ADB unauthorized**: Accept RSA key on device
- **Gradle build failed**: Check JDK version (>= 17)
- **SDK licenses**: Run `sdkmanager --licenses`

#### Backend
- **Supabase connection failed**: Check environment variables
- **Spotify OAuth error**: Check callback URL
- **CORS issues**: Check FRONTEND_URL configuration

### Logs and Debugging

```bash
# Backend logs
docker-compose logs server

# Frontend logs
docker-compose logs client_mobile

# Android logs
adb logcat | grep Area
```

### Contact

- **GitHub Issues**: [Create an issue](https://github.com/EpitechPGE3-2025/G-DEV-500-MAR-5-1-area-1/issues)
- **Discussions**: [GitHub Discussions](https://github.com/EpitechPGE3-2025/G-DEV-500-MAR-5-1-area-1/discussions)

## 📄 License

This project is licensed under the MIT License. See the [LICENSE](./LICENSE) file for more details.

---

**Developed with ❤️ by the AREA team**
