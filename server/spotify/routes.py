from supabase_info import supabase, get_user_supabase_client, FRONTEND_URL, CLIENT_ID, CLIENT_SECRET, REDIRECT_URI, SCOPE
from flask import Blueprint, request, jsonify, session, redirect
import urllib.parse, requests, base64

spotify = Blueprint("spotify", __name__, url_prefix="/spotify")

def refresh_spotify_token(refresh_token, user_id):
    """Rafraîchit le token Spotify et met à jour la base de données"""
    token_url = "https://accounts.spotify.com/api/token"
    auth_header = base64.b64encode(f"{CLIENT_ID}:{CLIENT_SECRET}".encode()).decode()

    payload = {
        "grant_type": "refresh_token",
        "refresh_token": refresh_token
    }

    headers = {
        "Authorization": f"Basic {auth_header}",
        "Content-Type": "application/x-www-form-urlencoded"
    }

    resp = requests.post(token_url, data=payload, headers=headers)
    if resp.status_code != 200:
        return None

    token_data = resp.json()
    new_access_token = token_data.get("access_token")
    new_refresh_token = token_data.get("refresh_token", refresh_token)  # Parfois Spotify ne renvoie pas un nouveau refresh token

    # Mettre à jour la base de données
    try:
        user_credentials = supabase.table("Users_credentials").select("spotify").eq("uuid", user_id).execute()
        if user_credentials.data:
            spotify_data = user_credentials.data[0]["spotify"]
            spotify_data["access_token"] = new_access_token
            spotify_data["refresh_token"] = new_refresh_token

            supabase.table("Users_credentials").update({
                "spotify": spotify_data
            }).eq("uuid", user_id).execute()

            return new_access_token
    except Exception as e:
        print(f"Erreur lors de la mise à jour du token: {e}")
        return None

    return None

@spotify.route("/login")
def login():
    if "user" not in session:
        return jsonify({"error": "Not authenticated"}), 401

    # Stocker l'ID utilisateur dans l'état pour le récupérer au callback
    user_id = session["user"]["id"]
    redirect_path = request.args.get("redirect", "/landing")  # Default to /landing if no redirect

    query_params = {
        "response_type": "code",
        "client_id": CLIENT_ID,
        "scope": SCOPE,
        "redirect_uri": REDIRECT_URI,
        "state": f"{user_id}:{redirect_path}",  # Inclure l'ID utilisateur et le chemin de redirection
    }

    url = "https://accounts.spotify.com/authorize?" + urllib.parse.urlencode(query_params)
    return redirect(url)

@spotify.route("/callback")
def callback():
    code = request.args.get("code")
    state = request.args.get("state")  # Récupérer l'état (user_id:redirect_path)

    # Vérifier que nous avons l'état
    if not state:
        return jsonify({"error": "Missing state parameter"}), 400

    # Parser l'état pour obtenir user_id et redirect_path
    try:
        user_id, redirect_path = state.split(":", 1)
    except ValueError:
        return jsonify({"error": "Invalid state parameter"}), 400

    # Échange du code contre token spotify
    token_url = "https://accounts.spotify.com/api/token"
    auth_header = base64.b64encode(f"{CLIENT_ID}:{CLIENT_SECRET}".encode()).decode()

    payload = {
        "grant_type": "authorization_code",
        "code": code,
        "redirect_uri": REDIRECT_URI
    }

    headers = {
        "Authorization": f"Basic {auth_header}",
        "Content-Type": "application/x-www-form-urlencoded"
    }

    resp = requests.post(token_url, data=payload, headers=headers)
    if resp.status_code != 200:
        return f"Erreur lors de l'échange du token: {resp.text}", 400

    token_data = resp.json()
    access_token = token_data.get("access_token")
    refresh_token = token_data.get("refresh_token")

    user_resp = requests.get(
        "https://api.spotify.com/v1/me",
        headers={"Authorization": f"Bearer {access_token}"}
    )
    if user_resp.status_code != 200:
        return f"Erreur récupération utilisateur: {user_resp.text}", 400
    user_data = user_resp.json()

    # --- FILL SUPABASE TABLE
    supabase.table("Users_credentials").upsert({
        "uuid": user_id,
        "spotify": {
            "id": user_data.get("id"),
            "display_name": user_data.get("display_name"),
            "email": user_data.get("email"),
            "access_token": access_token,
            "refresh_token": refresh_token,
        }
    }).execute()

    # Essayer de restaurer la session si elle existe encore
    if "user" in session and session["user"]["id"] == user_id:
        session['spotify_user'] = {
            "id": user_data.get("id"),
            "display_name": user_data.get("display_name"),
            "email": user_data.get("email"),
            "profile_url": user_data.get("external_urls", {}).get("spotify")
        }
        session['spotify_access_token'] = access_token
        session['spotify_refresh_token'] = refresh_token

    # Rediriger vers la page d'origine avec un paramètre de succès
    parsed = urllib.parse.urlparse(redirect_path)
    query = urllib.parse.parse_qs(parsed.query)
    query['spotify_success'] = ['1']
    new_query = urllib.parse.urlencode(query, doseq=True)
    redirect_url = f"{FRONTEND_URL}{parsed.path}?{new_query}"
    return redirect(redirect_url)

@spotify.route("/me")
def me():
    """Récupérer les informations de l'utilisateur Spotify connecté"""
    if "user" not in session:
        return jsonify({"error": "User not authenticated"}), 401

    user_id = session["user"]["id"]

    try:
        # Utiliser une instance Supabase isolée pour cet utilisateur
        user_supabase = get_user_supabase_client()
        user_credentials = user_supabase.table("Users_credentials").select("spotify").eq("uuid", user_id).execute()

        if not user_credentials.data or not user_credentials.data[0].get("spotify"):
            return jsonify({"error": "Spotify account not linked"}), 401

        spotify_data = user_credentials.data[0]["spotify"]
        # Validation supplémentaire : vérifier que ces données appartiennent bien à l'utilisateur connecté
        if spotify_data:
            return jsonify({
                "id": spotify_data.get("id"),
                "display_name": spotify_data.get("display_name"),
                "email": spotify_data.get("email"),
                "connected": True,
                "user_id": user_id  # Pour débugger
            }), 200

        return jsonify({"error": "No Spotify data found", "connected": False}), 401

    except Exception as e:
        print(f"❌ Erreur lors de la récupération des infos Spotify pour {user_id}: {e}")
        return jsonify({"error": f"Failed to retrieve Spotify user info: {str(e)}"}), 500

@spotify.route("/disconnect", methods=["POST"])
def disconnect():
    """Déconnecter l'utilisateur de Spotify"""
    if "user" not in session:
        return jsonify({"error": "User not authenticated"}), 401

    user_id = session["user"]["id"]

    try:
        # Supprimer les credentials Spotify de la base de données
        supabase.table("Users_credentials").update({
            "spotify": None
        }).eq("uuid", user_id).execute()

        # Nettoyer la session
        if 'spotify_user' in session:
            del session['spotify_user']
        if 'spotify_access_token' in session:
            del session['spotify_access_token']
        if 'spotify_refresh_token' in session:
            del session['spotify_refresh_token']

        return jsonify({"message": "Successfully disconnected from Spotify"}), 200

    except Exception as e:
        return jsonify({"error": f"Failed to disconnect from Spotify: {str(e)}"}), 500

@spotify.route("/currently-playing", methods=["POST"])
def currently_playing():
    request_data = request.get_json() or {}
    if request_data.get("check_api", False):
        return jsonify({"status": "ok"}), 200

    access_token = request_data.get("access_token")
    refresh_token = request_data.get("refresh_token")
    user_id = request_data.get("user_id")

    headers = { "Authorization": f"Bearer {access_token}" }
    response = requests.get(
        "https://api.spotify.com/v1/me/player/currently-playing",
        headers=headers
    )

    if response.status_code == 401:
        new_access_token = refresh_spotify_token(refresh_token, user_id)
        if new_access_token:
            headers["Authorization"] = f"Bearer {new_access_token}"
            response = requests.get(
                "https://api.spotify.com/v1/me/player/currently-playing",
                headers=headers
            )
        else:
            return jsonify({"error": "Failed to refresh Spotify token"}), 401

    if response.status_code != 200:
        return jsonify({"error": f"Failed to get currently playing track: {response.text}"}), response.status_code
    return jsonify(response.json()), 200

@spotify.route("/skip-next", methods=["POST"])
def skip_next():
    request_data = request.get_json() or {}
    if request_data.get("check_api", False):
        return jsonify({"status": "ok"}), 200

    access_token = request_data.get("access_token")
    refresh_token = request_data.get("refresh_token")
    user_id = request_data.get("user_id")

    headers = { "Authorization": f"Bearer {access_token}" }
    response = requests.post(
        "https://api.spotify.com/v1/me/player/next",
        headers=headers
    )

    if response.status_code == 401:
        new_access_token = refresh_spotify_token(refresh_token, user_id)
        if new_access_token:
            headers["Authorization"] = f"Bearer {new_access_token}"
            response = requests.post(
                "https://api.spotify.com/v1/me/player/next",
                headers=headers
            )
        else:
            return jsonify({"error": "Failed to refresh Spotify token"}), 401
    elif response.status_code == 401:
        return jsonify({"error": "Spotify token expired and cannot be refreshed"}), 401

    if response.status_code == 204:
        return jsonify({"message": "⏭️ Skipped to next track"}), 200
    elif response.status_code == 403:
        return jsonify({"error": "You need a Spotify Premium account to use this feature"}), 403
    else:
        return jsonify({"error": f"Failed to skip track: {response.text}"}), response.status_code
