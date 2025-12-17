from flask import Flask, request, render_template, session, jsonify, send_file
from dotenv import load_dotenv
from auth.routes import auth
from spotify.routes import spotify
from discord.routes import discord as discord_oauth
from bot import run_discord_bot, discord as discord_bot
from database.routes import database
from workflows.routes import workflows
from e_mail.routes import email_bp
from telegram.routes import telegram_bp
from flask_cors import CORS
from supabase_info import SECRET_KEY, supabase
from workflow import run_all_workflows
from weather.routes import weather_bp
from timer.routes import timer_bp
from youtube.routes import youtube_bp
import os, time, threading

os.environ['OAUTHLIB_INSECURE_TRANSPORT'] = '1'

load_dotenv()

app = Flask(__name__)
app.secret_key = SECRET_KEY

app.config.update(
    SESSION_COOKIE_SECURE=False,
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE='Lax',
    SESSION_COOKIE_DOMAIN=None,
    PERMANENT_SESSION_LIFETIME=3600
)

# Lancer le bot et les workflows dans un thread séparé
threading.Thread(target=run_discord_bot, daemon=True).start()
threading.Thread(target=run_all_workflows, daemon=True).start()

# Lancer le worker de timer
from timer.routes import start_timer_worker
start_timer_worker()

CORS(app, supports_credentials=True, origins="*")

@app.route('/')
def index():
    github_success = request.args.get('github_success')
    return render_template('index.html', github_success=github_success)

@app.route('/client.apk')
def download_apk():
    """Route pour télécharger l'APK AREA"""
    apk_path = os.path.join(os.path.dirname(__file__), 'static', 'client.apk')
    if os.path.exists(apk_path):
        return send_file(apk_path, as_attachment=True, download_name='client.apk')
    else:
        return "APK non trouvé. Veuillez d'abord construire l'application mobile.", 404

@app.route('/about.json')
def about_json():
    about_data = {
        "client": {
            "ip": request.remote_addr
        },
        "server": {
            "current_time": int(time.time()),
            "services": []
        }
    }

    try:
        response = (
            supabase.table("Services")
            .select("*")
            .order("id", desc=False)
            .execute()
        )

        about_data["server"]["services"].append(response.data)

    except Exception as e:
        print(f"Error while building about.json: {e}")
        return jsonify({"error": "Internal server error"}), 500

    return jsonify(about_data)

@app.route('/about_user.json')
def about_json_user():
    if "user" not in session:
        return jsonify({"error": "User not authenticated"}), 401

    about_data = {
        "client": {
            "ip": request.remote_addr
        },
        "server": {
            "current_time": int(time.time()),
            "services": []
        }
    }

    try:
        response = (
            supabase.table("Workflows")
            .select("*")
            .eq("user_id", session["user"]["id"])
            .order("id", desc=False)
            .execute()
        )

        for workflow in response.data:
            service = {
                "name": workflow.get("name"),
                "description": workflow.get("description"),
                "actions": [],
                "reactions": []
            }

            actions = workflow.get("actions") or []
            for action in actions:
                service["actions"].append({
                    "name": action.get("name"),
                    "route": action.get("route"),
                    "description": action.get("description")
                })

            reactions = workflow.get("reactions") or []
            for reaction in reactions:
                service["reactions"].append({
                    "name": reaction.get("name"),
                    "route": reaction.get("route"),
                    "description": reaction.get("description")
                })

            about_data["server"]["services"].append(service)

    except Exception as e:
        print(f"Error while building about.json: {e}")
        return jsonify({"error": "Internal server error"}), 500

    return jsonify(about_data)

@app.before_request
def before_request():
    """Middleware pour vérifier et nettoyer les sessions"""
    if request.endpoint and (request.endpoint.startswith('auth.') or request.endpoint == 'index'):
        return
    if 'user' in session:
        user = session.get('user')
        if not user or not isinstance(user, dict) or not user.get('id'):
            print("⚠️ Session corrompue détectée, nettoyage...")
            session.clear()
        else:
            # Validation supplémentaire : vérifier que les tokens sont toujours valides
            access_token = user.get('access_token')
            if access_token:
                try:
                    from supabase_info import get_user_supabase_client
                    user_client = get_user_supabase_client(access_token, user.get('refresh_token'))
                    current_user = user_client.auth.get_user()
                    if not current_user.user or current_user.user.id != user['id']:
                        print(f"⚠️ Token invalide pour l'utilisateur {user['id']}, nettoyage de session...")
                        session.clear()
                except Exception as e:
                    print(f"⚠️ Erreur lors de la validation du token: {e}")

if __name__ == "__main__":
    app.register_blueprint(auth)
    app.register_blueprint(spotify)
    app.register_blueprint(discord_oauth)
    app.register_blueprint(discord_bot)
    app.register_blueprint(telegram_bp)
    app.register_blueprint(workflows)
    app.register_blueprint(weather_bp)
    app.register_blueprint(email_bp)
    app.register_blueprint(database)
    app.register_blueprint(timer_bp)
    app.register_blueprint(youtube_bp)
    app.run(host="0.0.0.0", port=8080, debug=True, use_reloader=False)
