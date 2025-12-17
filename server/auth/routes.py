from flask import Blueprint, request, jsonify, session, render_template, redirect, url_for
from supabase_info import supabase, SUPABASE_URL, FRONTEND_URL
import urllib.parse
from supabase_info import get_user_supabase_client

auth = Blueprint("auth", __name__, url_prefix="/auth")

# --------- SIGN UP WITH EMAIL/PASSWORD ----------
@auth.route('/signup', methods=['POST'])
def signup():
    data = request.get_json()
    email = data.get('email')
    password = data.get('password')
    full_name = data.get('full_name', '')
    avatar_url = data.get('avatar_url', '')

    try:
        auth_client = get_user_supabase_client()
        res = auth_client.auth.sign_up({
            "email": email,
            "password": password,
            "options": {
                "data": {
                    "full_name": full_name,
                    "avatar_url": avatar_url
                }
            }
        })
        if res.user:
            return jsonify({"message": "User created, please check your email for confirmation."}), 201
        else:
            return jsonify({"error": "Could not create user"}), 400
    except Exception as e:
        return jsonify({"error": str(e)}), 400

def set_flask_session(user, access_token=None, refresh_token=None):
    app_meta = getattr(user, "app_metadata", {}) or {}
    providers = app_meta.get("providers", [])

    session['user'] = {
        'id': user.id,
        'email': user.email,
        'name': user.user_metadata.get('full_name', ''),
        'username': user.user_metadata.get('user_name', ''),
        'avatar_url': user.user_metadata.get('avatar_url', ''),
        'providers': providers,
        'access_token': access_token,
        'refresh_token': refresh_token
    }
    # if access_token:
    #     session['access_token'] = access_token
    # if refresh_token:
    #     session['refresh_token'] = refresh_token
    return session['user']

# --------- LOGIN WITH EMAIL/PASSWORD ----------
@auth.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    email = data.get('email')
    password = data.get('password')

    try:
        auth_client = get_user_supabase_client()
        res = auth_client.auth.sign_in_with_password({"email": email, "password": password})
        if res.user:
            user = set_flask_session(res.user, res.session.access_token, res.session.refresh_token)
            return jsonify({
                "user": user,
                "token": user["access_token"]
            }), 200
        else:
            return jsonify({"error": "Invalid credentials"}), 401
    except Exception as e:
        return jsonify({"error": str(e)}), 400

# --------- LOGIN WITH GITHUB (OAuth amélioré) ----------
@auth.route("/github")
def github():
    try:
        # URL callback de l'application
        redirect_url = url_for('auth.callback', _external=True)
        print(redirect_url)
        # Construire l'URL d'autorisation Supabase
        auth_url = f"{SUPABASE_URL}/auth/v1/authorize"
        params = {
            'provider': 'github',
            'redirect_to': redirect_url,
            'scopes': 'repo,user:email',
        }

        # Créer l'URL complète
        query_string = urllib.parse.urlencode(params)
        full_url = f"{auth_url}?{query_string}"
        print(full_url)
        return redirect(full_url)

    except Exception as e:
        return jsonify({"error": f"Erreur OAuth: {str(e)}"}), 500

@auth.route("/callback")
def callback():
    return render_template('callback.html', frontend_url=FRONTEND_URL)

@auth.route('/session', methods=['POST'])
def set_auth_session():
    try:
        data = request.get_json()
        access_token = data.get('access_token')
        refresh_token = data.get('refresh_token')

        if not access_token:
            return jsonify({'success': False, 'error': 'Access token manquant'}), 400

        # Créer un client temporaire isolé pour valider les tokens

        temp_client = get_user_supabase_client(access_token, refresh_token)
        # Valider le token et récupérer l'utilisateur
        user = temp_client.auth.get_user().user

        if user:
            # Nettoyer la session existante avant de créer la nouvelle
            session.clear()
            set_flask_session(user, access_token, refresh_token)
            # Log pour débugger
            print(f"✅ Session établie pour l'utilisateur: {user.id}")
            return redirect(f"{FRONTEND_URL}/?github_success=1")

        return redirect(f"{FRONTEND_URL}/?github_error=1")

    except Exception as e:
        print(f"❌ Erreur session: {e}")
        return redirect(f"{FRONTEND_URL}/?github_error=1")

@auth.route("/logout", methods=["POST"])
def logout():
    # Ne pas appeler supabase.auth.sign_out() global pour éviter de déconnecter tous les utilisateurs
    # Nettoyer seulement la session Flask de cet utilisateur
    session.clear()
    return jsonify({"message": "Logged out"}), 200

@auth.route("/me", methods=["GET"])
def me():
    if "user" not in session:
        return jsonify({"error": "Not authenticated"}), 401
    return jsonify(session["user"]), 200

@auth.route("/check-service-connection", methods=["POST"])
def check_service_connection():
    """Vérifie si l'utilisateur est connecté à un service spécifique"""
    if "user" not in session:
        return jsonify({"error": "Not authenticated", "connected": False}), 401

    data = request.get_json()
    service_key = data.get('serviceKey')

    if not service_key:
        return jsonify({"error": "Service key required", "connected": False}), 400

    user_id = session["user"]["id"]

    try:
        # Utiliser une instance Supabase isolée pour cet utilisateur
        user_supabase = get_user_supabase_client()
        # Récupérer les credentials de l'utilisateur avec l'instance isolée
        user_credentials = user_supabase.table("Users_credentials").select(service_key).eq("uuid", user_id).execute()
        if user_credentials.data and len(user_credentials.data) > 0:
            service_data = user_credentials.data[0].get(service_key)
            # Vérifier si le service a des données et notamment un access_token
            if service_data and isinstance(service_data, dict):
                has_token = service_data.get("access_token") is not None
                # Validation supplémentaire: vérifier que le token appartient bien à cet utilisateur
                if has_token and user_id:
                    return jsonify({"connected": True, "user_verified": True}), 200

        return jsonify({"connected": False}), 200

    except Exception as e:
        print(f"Erreur lors de la vérification de connexion au service: {e}")
        return jsonify({"error": "Internal server error", "connected": False}), 500
