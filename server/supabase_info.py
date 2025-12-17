import os
from supabase import create_client, Client
from dotenv import load_dotenv
from typing import Optional
from flask import session

load_dotenv()

# FLASK & SUPABASE
SECRET_KEY = os.getenv('SECRET_KEY')
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

# Instance globale pour les opérations non-authentifiées
supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

def get_user_supabase_client(user_access_token: Optional[str] = None, user_refresh_token: Optional[str] = None) -> Client:
    """
    Créer une instance Supabase isolée pour un utilisateur spécifique
    """
    user_client = create_client(SUPABASE_URL, SUPABASE_KEY)

    # Utiliser les tokens de la session si disponibles
    if not user_access_token and 'user' in session:
        user_access_token = session['user'].get('access_token')
        user_refresh_token = session['user'].get('refresh_token')

    if user_access_token:
        try:
            user_client.auth.set_session(user_access_token, user_refresh_token)
        except Exception as e:
            print(f"⚠️ Erreur lors de la définition de la session utilisateur: {e}")

    return user_client

# SPOTIFY
CLIENT_ID = os.getenv("CLIENT_ID")
CLIENT_SECRET = os.getenv("CLIENT_SECRET")
REDIRECT_URI = os.getenv("REDIRECT_URI")
SCOPE = os.getenv("SCOPE")

# DISCORD
DISCORD_CLIENT_ID = os.getenv("DISCORD_CLIENT_ID")
DISCORD_CLIENT_SECRET = os.getenv("DISCORD_CLIENT_SECRET")
DISCORD_BOT_TOKEN = os.getenv("DISCORD_BOT_TOKEN")
DISCORD_REDIRECT_URI = os.getenv("DISCORD_REDIRECT_URI")
DISCORD_SCOPE = os.getenv("DISCORD_SCOPE")

# URLS
FRONTEND_URL = os.getenv("FRONTEND_URL")
BACKEND_URL = os.getenv("BACKEND_URL")

# EMAILS & SMS
PASSWORD_MAIL = os.getenv("PASSWORD_MAIL")

TWILIO_ACCOUNT_SID = os.getenv("TWILIO_ACCOUNT_SID")
TWILIO_AUTH_TOKEN = os.getenv("TWILIO_AUTH_TOKEN")

# WEATHER
WEATHER_CLIENT_SECRET = os.getenv("WEATHER_CLIENT_SECRET")

# TELEGRAM
TELEGRAM_API_ID = int(os.getenv("TELEGRAM_API_ID"))
TELEGRAM_API_HASH = os.getenv("TELEGRAM_API_HASH")
TELEGRAM_BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN")

# YOUTUBE
YOUTUBE_CLIENT_ID = os.getenv("YOUTUBE_CLIENT_ID")
YOUTUBE_PROJECT_ID = os.getenv("YOUTUBE_PROJECT_ID")
YOUTUBE_CLIENT_SECRET = os.getenv("YOUTUBE_CLIENT_SECRET")
YOUTUBE_API_KEY = os.getenv("YOUTUBE_API_KEY")
