from supabase_info import supabase, get_user_supabase_client, FRONTEND_URL, DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET, DISCORD_REDIRECT_URI, DISCORD_SCOPE
from flask import Blueprint, request, jsonify, session, redirect
import urllib.parse, requests
from sendmail import send_email

discord = Blueprint("discord_oauth", __name__, url_prefix="/discord")

@discord.route("/login")
def login():
    if "user" not in session:
        return jsonify({"error": "Not authenticated"}), 401

    user_id = session["user"]["id"]
    redirect_path = request.args.get("redirect", "/landing")

    query_params = {
        "response_type": "code",
        "client_id": DISCORD_CLIENT_ID,
        "scope": DISCORD_SCOPE,
        "redirect_uri": DISCORD_REDIRECT_URI,
        "state": f"{user_id}:{redirect_path}",
    }

    url = "https://discord.com/api/oauth2/authorize?" + urllib.parse.urlencode(query_params)
    return redirect(url)

@discord.route("/callback")
def callback():
    code = request.args.get("code")
    state = request.args.get("state")

    if not state:
        return jsonify({"error": "Missing state parameter"}), 400
    try:
        user_id, redirect_path = state.split(":", 1)
    except ValueError:
        return jsonify({"error": "Invalid state parameter"}), 400

    # Échange du code contre token Discord
    token_url = "https://discord.com/api/oauth2/token"

    payload = {
        "grant_type": "authorization_code",
        "code": code,
        "redirect_uri": DISCORD_REDIRECT_URI,
        "client_id": DISCORD_CLIENT_ID,
        "client_secret": DISCORD_CLIENT_SECRET
    }

    headers = {
        "Content-Type": "application/x-www-form-urlencoded"
    }

    resp = requests.post(token_url, data=payload, headers=headers)
    if resp.status_code != 200:
        return f"Erreur lors de l'échange du token: {resp.text}", 400

    token_data = resp.json()
    access_token = token_data.get("access_token")
    refresh_token = token_data.get("refresh_token")

    user_resp = requests.get(
        "https://discord.com/api/users/@me",
        headers={"Authorization": f"Bearer {access_token}"}
    )
    if user_resp.status_code != 200:
        return f"Erreur récupération utilisateur: {user_resp.text}", 400
    user_data = user_resp.json()

    # --- FILL SUPABASE TABLE
    supabase.table("Users_credentials").upsert({
        "uuid": user_id,
        "discord": {
            "id": user_data.get("id"),
            "username": user_data.get("username"),
            "discriminator": user_data.get("discriminator"),
            "email": user_data.get("email"),
            "avatar": user_data.get("avatar"),
            "access_token": access_token,
            "refresh_token": refresh_token,
        }
    }).execute()

    # Essayer de restaurer la session si elle existe encore
    if "user" in session and session["user"]["id"] == user_id:
        session['discord_user'] = {
            "id": user_data.get("id"),
            "username": user_data.get("username"),
            "discriminator": user_data.get("discriminator"),
            "email": user_data.get("email"),
            "avatar": user_data.get("avatar")
        }
        session['discord_access_token'] = access_token
        session['discord_refresh_token'] = refresh_token

    parsed = urllib.parse.urlparse(redirect_path)
    query = urllib.parse.parse_qs(parsed.query)
    query['discord_success'] = ['1']
    new_query = urllib.parse.urlencode(query, doseq=True)
    redirect_url = f"{FRONTEND_URL}{parsed.path}?{new_query}"
    return redirect(redirect_url)

@discord.route("/me")
def me():
    """Récupérer les informations de l'utilisateur Discord connecté"""
    if "user" not in session:
        return jsonify({"error": "User not authenticated"}), 401

    user_id = session["user"]["id"]

    try:
        # Utiliser une instance Supabase isolée pour cet utilisateur
        user_supabase = get_user_supabase_client()
        user_credentials = user_supabase.table("Users_credentials").select("discord").eq("uuid", user_id).execute()

        if not user_credentials.data or not user_credentials.data[0].get("discord"):
            return jsonify({"error": "Discord account not linked"}), 401

        discord_data = user_credentials.data[0]["discord"]

        # Validation supplémentaire : vérifier que ces données appartiennent bien à l'utilisateur connecté
        if discord_data:
            return jsonify({
                "id": discord_data.get("id"),
                "username": discord_data.get("username"),
                "discriminator": discord_data.get("discriminator"),
                "email": discord_data.get("email"),
                "avatar": discord_data.get("avatar"),
                "connected": True,
                "user_id": user_id  # Pour débugger
            }), 200

        return jsonify({"error": "No Discord data found", "connected": False}), 401

    except Exception as e:
        print(f"❌ Erreur lors de la récupération des infos Discord pour {user_id}: {e}")
        return jsonify({"error": f"Failed to retrieve Discord user info: {str(e)}"}), 500

@discord.route("/disconnect", methods=["POST"])
def disconnect():
    """Déconnecter l'utilisateur de Discord"""
    if "user" not in session:
        return jsonify({"error": "User not authenticated"}), 401

    user_id = session["user"]["id"]

    try:
        # Supprimer les credentials Discord de la base de données
        supabase.table("Users_credentials").update({
            "discord": None
        }).eq("uuid", user_id).execute()

        if 'discord_user' in session:
            del session['discord_user']
        if 'discord_access_token' in session:
            del session['discord_access_token']
        if 'discord_refresh_token' in session:
            del session['discord_refresh_token']

        return jsonify({"message": "Successfully disconnected from Discord"}), 200

    except Exception as e:
        return jsonify({"error": f"Failed to disconnect from Discord: {str(e)}"}), 500