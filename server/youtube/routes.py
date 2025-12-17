import os
from flask import Blueprint, jsonify, request, redirect, session, url_for
from google_auth_oauthlib.flow import Flow
from googleapiclient.discovery import build
from google.oauth2.credentials import Credentials
import requests
from supabase_info import supabase, YOUTUBE_API_KEY, YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET, YOUTUBE_PROJECT_ID, BACKEND_URL, FRONTEND_URL

# ---------------------------------------------------------------------
# Blueprint YouTube
# ---------------------------------------------------------------------
youtube_bp = Blueprint("youtube", __name__, url_prefix="/youtube")

os.environ["OAUTHLIB_INSECURE_TRANSPORT"] = "1"

client_config = {
    "web": {
        "client_id": YOUTUBE_CLIENT_ID,
        "project_id": YOUTUBE_PROJECT_ID,
        "auth_uri": "https://accounts.google.com/o/oauth2/auth",
        "token_uri": "https://oauth2.googleapis.com/token",
        "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
        "client_secret": YOUTUBE_CLIENT_SECRET,
        "redirect_uris": [
            f"{BACKEND_URL}/youtube/callback"
        ],
        "javascript_origins": [
            BACKEND_URL
        ]
    }
}

# Scopes d’accès
SCOPES = [
    "https://www.googleapis.com/auth/youtube.readonly",
    "openid",
    "https://www.googleapis.com/auth/userinfo.email",
    "https://www.googleapis.com/auth/userinfo.profile"
]

# ---------------------------------------------------------------------
# Page d’accueil / état de connexion
# ---------------------------------------------------------------------

def refresh_youtube_token(refresh_token, user_id):
    """Rafraîchit le token YouTube/Google et met à jour la base de données"""
    token_url = "https://oauth2.googleapis.com/token"

    payload = {
        "grant_type": "refresh_token",
        "client_id": YOUTUBE_CLIENT_ID,
        "client_secret": YOUTUBE_CLIENT_SECRET,
        "refresh_token": refresh_token
    }

    headers = {
        "Content-Type": "application/x-www-form-urlencoded"
    }

    try:
        # Appel à l’API Google pour rafraîchir le token
        resp = requests.post(token_url, data=payload, headers=headers)
        if resp.status_code != 200:
            print(f"Erreur refresh YouTube token: {resp.status_code} {resp.text}")
            return None

        token_data = resp.json()
        new_access_token = token_data.get("access_token")
        new_refresh_token = token_data.get("refresh_token", refresh_token)  # Google ne renvoie pas toujours un refresh token

        # Charger les données YouTube existantes depuis Supabase
        user_credentials = supabase.table("Users_credentials").select("youtube").eq("uuid", user_id).execute()
        if not user_credentials.data:
            print(f"Aucune donnée YouTube trouvée pour user_id {user_id}")
            return None

        youtube_data = user_credentials.data[0].get("youtube")
        if not youtube_data:
            print(f"Aucun compte YouTube lié pour user_id {user_id}")
            return None

        # Mettre à jour les tokens
        youtube_data["access_token"] = new_access_token
        youtube_data["refresh_token"] = new_refresh_token
        youtube_data["credentials"]["token"] = new_access_token
        youtube_data["credentials"]["refresh_token"] = new_refresh_token

        # Sauvegarder dans Supabase
        supabase.table("Users_credentials").update({
            "youtube": youtube_data
        }).eq("uuid", user_id).execute()

        print(f"✅ Token YouTube mis à jour pour user {user_id}")
        return new_access_token

    except Exception as e:
        print(f"Erreur lors du refresh YouTube token: {e}")
        return None


@youtube_bp.route("/")
def index():
    if "credentials" not in session:
        return jsonify({
            "status": "not_connected",
            "login_url": url_for("youtube.login", _external=True)
        })

    try:
        creds = Credentials(**session["credentials"])
        youtube = build("youtube", "v3", credentials=creds)

        request_yt = youtube.channels().list(part="snippet", mine=True)
        response = request_yt.execute()

        if response.get("items") and len(response["items"]) > 0:
            channel_name = response["items"][0]["snippet"]["title"]
        else:
            channel_name = "No YouTube Channel"

        return jsonify({
            "status": "connected",
            "channel_name": channel_name,
            "user_info": session.get("user_info", {})
        })
    except Exception as e:
        print(f"YouTube index error: {str(e)}")
        return jsonify({
            "status": "error",
            "error": f"Failed to get YouTube info: {str(e)}"
        }), 500

# ---------------------------------------------------------------------
# Étape 1 : Lancer la connexion OAuth
# ---------------------------------------------------------------------
@youtube_bp.route("/login")
def login():
    """Lancer la connexion OAuth YouTube"""
    if "user" not in session:
        return jsonify({"error": "Not authenticated"}), 401

    # Récupérer tous les paramètres pour les conserver
    redirect_path = request.args.get("redirect", "/profil")
    mode = request.args.get("mode")
    service = request.args.get("service")
    workflow = request.args.get("workflow")
    user_id = session["user"]["id"]

    flow = Flow.from_client_config(
        client_config,
        scopes=SCOPES,
        redirect_uri=url_for("youtube.callback", _external=True)
    )

    authorization_url, state = flow.authorization_url(
        access_type="offline",
        include_granted_scopes="true",
        prompt="consent"
    )

    session["youtube_state"] = state
    session["youtube_redirect_path"] = redirect_path
    session["youtube_mode"] = mode
    session["youtube_service"] = service
    session["youtube_workflow"] = workflow
    session["youtube_user_id"] = user_id
    return redirect(authorization_url)

# ---------------------------------------------------------------------
# Étape 2 : Callback Google (après autorisation)
# ---------------------------------------------------------------------
@youtube_bp.route("/callback")
def callback():
    """Callback après autorisation YouTube"""
    if "youtube_state" not in session:
        return jsonify({"error": "Session expired or invalid. Please retry login."}), 400

    try:
        flow = Flow.from_client_config(
            client_config,
            scopes=SCOPES,
            state=session["youtube_state"],
            redirect_uri=url_for("youtube.callback", _external=True)
        )

        flow.fetch_token(authorization_response=request.url)
        credentials = flow.credentials

        access_token = credentials.token
        refresh_token = credentials.refresh_token

        # Récupérer les informations utilisateur Google
        resp = requests.get(
            "https://www.googleapis.com/oauth2/v2/userinfo",
            headers={"Authorization": f"Bearer {access_token}"}
        )
        user_info = resp.json()

        channel_name = ""
        try:
            youtube = build("youtube", "v3", credentials=credentials)
            channel_request = youtube.channels().list(part="snippet", mine=True)
            channel_response = channel_request.execute()
            if channel_response.get("items") and len(channel_response["items"]) > 0:
                channel_name = channel_response["items"][0]["snippet"]["title"]
            else:
                # L'utilisateur n'a pas de chaîne YouTube ou n'a pas accès
                channel_name = "No YouTube Channel"
                print(f"User {user_info.get('email')} has no YouTube channel or restricted access")
        except Exception as e:
            print(f"Error getting YouTube channel info: {str(e)}")
            channel_name = "Channel Access Error"
        youtube_data = {
            "id": user_info.get("id"),
            "name": user_info.get("name"),
            "email": user_info.get("email"),
            "channel_name": channel_name,
            "access_token": access_token,
            "refresh_token": refresh_token,
            "last_video_liked": "",
            "credentials": credentials_to_dict(credentials)
        }

        user_id = session["youtube_user_id"]
        supabase.table("Users_credentials").update({
            "youtube": youtube_data
        }).eq("uuid", user_id).execute()

        # Récupérer les paramètres sauvegardés
        redirect_path = session.get("youtube_redirect_path", "/profile")
        mode = session.get("youtube_mode")
        service = session.get("youtube_service")
        workflow = session.get("youtube_workflow")
        # Nettoyer la session
        session.pop("youtube_state", None)
        session.pop("youtube_redirect_path", None)
        session.pop("youtube_mode", None)
        session.pop("youtube_service", None)
        session.pop("youtube_workflow", None)
        session.pop("youtube_user_id", None)

        # Construire l'URL de redirection vers le frontend mobile
        if mode and service and workflow:
            frontend_url = f"{FRONTEND_URL}/connect?mode={mode}&service={service}&workflow={workflow}&youtube_success=1"
        elif "profil" in redirect_path.lower() or "profile" in redirect_path.lower():
            frontend_url = f"{FRONTEND_URL}/profile?youtube_success=1"
        else:
            frontend_url = f"{FRONTEND_URL}/profile?youtube_success=1"
        return redirect(frontend_url)

    except Exception as e:
        print(f"YouTube callback error: {str(e)}")
        return jsonify({"error": f"Authorization failed: {str(e)}"}), 500

# ---------------------------------------------------------------------
# Étape 3 : Profil YouTube (requiert connexion)
# ---------------------------------------------------------------------
@youtube_bp.route("/profile")
def profile():
    if "credentials" not in session:
        return redirect(url_for("youtube.login"))

    try:
        creds = Credentials(**session["credentials"])
        youtube = build("youtube", "v3", credentials=creds)

        request_yt = youtube.channels().list(
            part="snippet,contentDetails,statistics",
            mine=True
        )
        response = request_yt.execute()

        if response.get("items") and len(response["items"]) > 0:
            channel = response["items"][0]["snippet"]["title"]
            subscribers = response["items"][0]["statistics"].get("subscriberCount", "0")
        else:
            channel = "No YouTube Channel"
            subscribers = "0"

        return jsonify({
            "channel_name": channel,
            "subscribers": subscribers,
            "user_info": session.get("user_info", {})
        })
    except Exception as e:
        print(f"YouTube profile error: {str(e)}")
        return jsonify({
            "error": f"Failed to get YouTube profile: {str(e)}"
        }), 500

# ---------------------------------------------------------------------
# Récupérer les informations YouTube de l'utilisateur connecté
# ---------------------------------------------------------------------
@youtube_bp.route("/me")
def me():
    """Récupérer les informations de l'utilisateur YouTube connecté"""
    if "user" not in session:
        return jsonify({"error": "User not authenticated"}), 401

    user_id = session["user"]["id"]

    try:
        # Récupérer les credentials YouTube depuis la base de données
        user_credentials = supabase.table("Users_credentials").select("youtube").eq("uuid", user_id).execute()

        if not user_credentials.data or not user_credentials.data[0].get("youtube"):
            return jsonify({"error": "YouTube account not linked"}), 401

        youtube_data = user_credentials.data[0]["youtube"]

        if youtube_data:
            return jsonify({
                "id": youtube_data.get("id"),
                "name": youtube_data.get("name"),
                "email": youtube_data.get("email"),
                "channel_name": youtube_data.get("channel_name"),
                "connected": True
            })
        else:
            return jsonify({"error": "YouTube account not linked"}), 401

    except Exception as e:
        print(f"YouTube me error: {str(e)}")
        return jsonify({"error": f"Failed to get YouTube info: {str(e)}"}), 500

# ---------------------------------------------------------------------
# Déconnexion
# ---------------------------------------------------------------------
@youtube_bp.route("/disconnect", methods=["POST"])
def disconnect():
    """Déconnecter l'utilisateur de YouTube"""
    if "user" not in session:
        return jsonify({"error": "User not authenticated"}), 401

    user_id = session["user"]["id"]

    try:
        supabase.table("Users_credentials").update({
            "youtube": None
        }).eq("uuid", user_id).execute()

        return jsonify({"message": "Successfully disconnected from YouTube"}), 200

    except Exception as e:
        print(f"YouTube disconnect error: {str(e)}")
        return jsonify({"error": f"Failed to disconnect from YouTube: {str(e)}"}), 500

@youtube_bp.route("/logout")
def logout():
    session.clear()
    return jsonify({"status": "logged_out"})

# ---------------------------------------------------------------------
# Actions
# ---------------------------------------------------------------------

@youtube_bp.route("/check-subscribers", methods=["POST"])
def check_subscribers():
    request_data = request.get_json()

    if not request_data:
        return jsonify({"error": "No JSON data found in request"}), 400

    if request_data.get("check_api", False):
        return jsonify({"status": "ok"}), 200

    try:
        channel_id = request_data["channel_id"]
        target = int(request_data["channel_goal"])
    except KeyError as e:
        return jsonify({"error": f"Missing parameter: {str(e)}"}), 400
    except ValueError:
        return jsonify({"error": "Invalid value for 'channel_goal', must be an integer."}), 400

    try:
        youtube = build("youtube", "v3", developerKey=YOUTUBE_API_KEY)
        request_yt = youtube.channels().list(
            part="statistics,snippet",
            id=channel_id
        )

        response = request_yt.execute()

        if "items" not in response:
            return jsonify({"error": "Channel not found or invalid response from YouTube API"}), 404

        if not response["items"]:
            return jsonify({"error": "Channel not found"}), 404

        stats = response["items"][0]["statistics"]
        snippet = response["items"][0]["snippet"]

        current_subs = int(stats.get("subscriberCount", 0))
        channel_name = snippet.get("title", "Unknown Channel")

        triggered = False
        if target <= current_subs:
            triggered = True

        return jsonify({
            "trigger": triggered,
            "channel_id": channel_id,
            "channel_name": channel_name,
            "current_subscribers": current_subs,
            "target": target,
            "message": f"Your target ({target}) has been reached with {current_subs} 🎉" if triggered else "Target not reached yet"
        })

    except Exception as e:
        return jsonify({"error": f"Error fetching data from YouTube API: {str(e)}"}), 500


@youtube_bp.route("/check-last-liked-video", methods=["POST"])
def check_liked_video():
    request_data = request.get_json()
    
    # Test de santé
    if request_data.get("check_api", False):
        return jsonify({"status": "ok"}), 200

    credentials = request_data.get("credentials")
    last_seen = request_data.get("last_video_liked")
    user_id = request_data.get("user_id")

    # Vérifications de base
    if not credentials:
        return jsonify({"error": "Missing credentials"}), 400
    if not credentials.get("refresh_token"):
        return jsonify({
            "error": "No refresh token found. Please reconnect your YouTube account.",
            "action_required": "reconnect"
        }), 401
    if not user_id:
        return jsonify({"error": "Missing user_id"}), 400

    # Compléter les infos OAuth si besoin
    credentials.setdefault("token_uri", "https://oauth2.googleapis.com/token")
    credentials.setdefault("client_id", YOUTUBE_CLIENT_ID)
    credentials.setdefault("client_secret", YOUTUBE_CLIENT_SECRET)

    # Fonction locale pour créer le client YouTube
    def build_youtube(creds_dict):
        creds = Credentials.from_authorized_user_info(creds_dict)
        return build("youtube", "v3", credentials=creds)

    def get_latest_liked_video(youtube_client):
        """
        Récupère la dernière vidéo likée par l'utilisateur connecté.
        youtube_client: instance de googleapiclient.discovery.build
        """

        try:
            # Récupérer l'ID de la playlist "Liked videos"
            channels_response = youtube_client.channels().list(
                part="contentDetails",
                mine=True
            ).execute()

            if not channels_response.get("items"):
                print("Aucune chaîne trouvée pour cet utilisateur")
                return None

            liked_playlist_id = channels_response["items"][0]["contentDetails"]["relatedPlaylists"]["likes"]

            # Récupérer le dernier élément de la playlist
            playlist_response = youtube_client.playlistItems().list(
                part="snippet,contentDetails",
                playlistId=liked_playlist_id,
                maxResults=1  # La plus récente
            ).execute()

            items = playlist_response.get("items", [])
            if not items:
                print("Aucune vidéo likée trouvée")
                return None

            latest_video = items[0]
            video_id = latest_video["contentDetails"]["videoId"]
            title = latest_video["snippet"]["title"]

            return {
                "video_id": video_id,
                "title": title,
                "url": f"https://www.youtube.com/watch?v={video_id}"
            }

        except Exception as e:
            print(f"Erreur en récupérant la dernière vidéo likée: {str(e)}")
            return None

    try:
        youtube = build_youtube(credentials)
        liked_video = get_latest_liked_video(youtube)

    except Exception as e:
        # Si le token est expiré ou invalide, on tente un refresh
        if "invalid_grant" in str(e).lower() or "unauthorized" in str(e).lower():
            print("⚠️ Token expiré, tentative de rafraîchissement...")

            new_token = refresh_youtube_token(credentials["refresh_token"], user_id)
            if not new_token:
                return jsonify({
                    "error": "Failed to refresh YouTube token. Please reconnect your account.",
                    "action_required": "reconnect"
                }), 401

            credentials["token"] = new_token
            youtube = build_youtube(credentials)

            try:
                liked_video = get_latest_liked_video(youtube)
            except Exception as e2:
                return jsonify({"error": f"API error after token refresh: {str(e2)}"}), 500
        else:
            print(f"Erreur API YouTube: {str(e)}")
            return jsonify({"error": f"YouTube API error: {str(e)}"}), 500

    if not liked_video:
        return jsonify({"trigger": False})

    video_id = liked_video["video_id"]
    title = liked_video["title"]
    triggered = (video_id != last_seen)

    # Mise à jour en base si nouveau like
    if triggered:
        try:
            # Récupérer d'abord le contenu existant du champ youtube
            user_record = supabase.table("Users_credentials").select("youtube").eq("uuid", user_id).execute()
            if user_record.data and user_record.data[0].get("youtube"):
                youtube_data = user_record.data[0]["youtube"]
                youtube_data["last_video_liked"] = video_id
    
                # Mettre à jour le champ youtube complet
                supabase.table("Users_credentials").update({
                    "youtube": youtube_data
                }).eq("uuid", user_id).execute()
    
                print(f"✅ last_video_liked mis à jour pour user {user_id}")
            else:
                print(f"⚠️ Champ youtube introuvable pour user {user_id}")
    
        except Exception as e:
            print(f"⚠️ Échec mise à jour last_video_liked: {str(e)}")

    return jsonify({
        "trigger": triggered,
        "video_id": video_id,
        "title": title,
        "url": f"https://www.youtube.com/watch?v={video_id}"
    })



# ---------------------------------------------------------------------
# Réactions
# ---------------------------------------------------------------------

# ---------------------------------------------------------------------
# Conversion credentials → dict (pour session Flask)
# ---------------------------------------------------------------------
def credentials_to_dict(credentials):
    return {
        "token": credentials.token,
        "refresh_token": credentials.refresh_token,
        "token_uri": credentials.token_uri,
        "client_id": credentials.client_id,
        "client_secret": credentials.client_secret,
        "scopes": credentials.scopes
    }
