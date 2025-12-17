from flask import Blueprint, request, jsonify, session, redirect
import discord
import asyncio
import requests
import urllib.parse
from supabase_info import supabase, DISCORD_BOT_TOKEN, DISCORD_CLIENT_SECRET, DISCORD_CLIENT_ID, DISCORD_REDIRECT_URI, DISCORD_SCOPE, FRONTEND_URL

intents = discord.Intents.default()
client = discord.Client(intents=intents)

discord = Blueprint("discord", __name__, url_prefix="/discord")


# --- Fonction d'envoi de DM ---
async def send_dm(user_id: int, message: str):
    """Envoie un DM à un utilisateur via son ID Discord."""
    try:
        user = await client.fetch_user(user_id)
        await user.send(message)
        print(f"✅ Message envoyé à {user.name}")
        return True
    except discord.Forbidden:
        print("❌ L'utilisateur a désactivé les MP.")
        return False
    except Exception as e:
        print(f"Erreur : {e}")
        return False

# --- Fonction d'envoi de message dans un canal ---
async def send_channel_message(channel_id: int, message: str):
    """Envoie un message dans un canal via son ID Discord."""
    try:
        channel = client.get_channel(channel_id)
        await channel.send(message)
        return True
    except discord.Forbidden:
        print("❌ L'utilisateur a désactivé les MP.")
        return False
    except Exception as e:
        print(f"Erreur : {e}")
        return False

@client.event
async def on_ready():
    print("Message de départ : Le bot est prêt !")
    # mp = await client.fetch_user(448170349293731860)
    # await mp.send("Le bot est prêt !")
    channel = client.get_channel(1422936251744649227)
    await channel.send("https://tenor.com/view/saudi-league-al-shabab-cristiano-ronaldo-al-nassr-ronaldo-angry-ronaldo-jerking-gif-3839196503983907725")

# @client.command
# async def mp(ctx, user: discord.User, *, message: str):
#     try:
#         await user.send(message)
#         await ctx.send(f"Message envoyé à {user.name} ! ✅")
#     except discord.Forbidden:
#         await ctx.send("Impossible d'envoyer un MP à cet utilisateur ❌")

def run_discord_bot():
    asyncio.run(client.start(DISCORD_BOT_TOKEN))

@discord.route("/send-dm", methods=["POST"])
def send_dm_route():
    data = request.get_json()
    if data.get("check_api", False):
        return jsonify({"status": "ok"}), 200

    user_id = int(data.get("user_id"))
    message = data.get("message", "Hello 👋")

    # On exécute la coroutine dans la boucle du bot
    future = asyncio.run_coroutine_threadsafe(send_dm(user_id, message), client.loop)

    try:
        result = future.result(timeout=5)
        return jsonify({"status": "ok", "sent": result})
    except Exception as e:
        return jsonify({"status": "error", "error": str(e)}), 500

@discord.route("/send-channel-message", methods=["POST"])
def send_channel_message_route():
    data = request.get_json()
    if data.get("check_api", False):
        return jsonify({"status": "ok"}), 200

    channel_id = int(data.get("channel_id"))
    message = data.get("message", "Hello 👋")

    # On exécute la coroutine dans la boucle du bot
    future = asyncio.run_coroutine_threadsafe(send_channel_message(channel_id, message), client.loop)

    try:
        result = future.result(timeout=5)
        return jsonify({"status": "ok", "sent": result})
    except Exception as e:
        return jsonify({"status": "error", "error": str(e)}), 500

# --- CONFIG DISCORD OAUTH2 ---
DISCORD_API_BASE = "https://discord.com/api"

# --- ROUTE : Connexion Discord ---
@discord.route("/login")
def discord_login():
    """Redirige l'utilisateur vers Discord pour autorisation."""
    if "user" not in session:
        return jsonify({"error": "Not authenticated"}), 401

    # Stocker l'ID utilisateur dans l'état pour le récupérer au callback
    user_id = session["user"]["id"]
    redirect_path = request.args.get("redirect", "/landing")  # Default to /landing if no redirect

    params = {
        "client_id": DISCORD_CLIENT_ID,
        "redirect_uri": DISCORD_REDIRECT_URI,
        "response_type": "code",
        "scope": DISCORD_SCOPE,
        "prompt": "consent",
        "state": f"{user_id}:{redirect_path}",  # Inclure l'ID utilisateur et le chemin de redirection
    }
    query = "&".join([f"{k}={requests.utils.quote(v)}" for k, v in params.items()])
    discord_auth_url = f"{DISCORD_API_BASE}/oauth2/authorize?{query}"
    return redirect(discord_auth_url)

# --- ROUTE : Callback après autorisation ---
@discord.route("/callback")
def discord_callback():
    """Discord redirige ici après connexion de l'utilisateur."""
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

    if not code:
        return jsonify({"error": "Code manquant"}), 400

    data = {
        "client_id": DISCORD_CLIENT_ID,
        "client_secret": DISCORD_CLIENT_SECRET,
        "grant_type": "authorization_code",
        "code": code,
        "redirect_uri": DISCORD_REDIRECT_URI,
    }
    headers = {"Content-Type": "application/x-www-form-urlencoded"}
    token_response = requests.post(f"{DISCORD_API_BASE}/oauth2/token", data=data, headers=headers)
    if token_response.status_code != 200:
        return jsonify({"error": "Échec de l'échange du token", "details": token_response.text}), 400

    token_info = token_response.json()
    access_token = token_info["access_token"]

    headers = {"Authorization": f"Bearer {access_token}"}
    user_response = requests.get(f"{DISCORD_API_BASE}/users/@me", headers=headers)
    if user_response.status_code != 200:
        return jsonify({"error": "Impossible de récupérer les infos utilisateur"}), 400

    user_info = user_response.json()

    # Vérifier si l'utilisateur Supabase est connecté
    if "user" not in session:
        return jsonify({"error": "User not authenticated in Database"}), 401

    # Vérifier que l'user_id du state correspond à l'utilisateur en session
    if session["user"]["id"] != user_id:
        return jsonify({"error": "User ID mismatch"}), 401

    session["discord_user"] = user_info

    supabase.table("Users_credentials").upsert({
        "uuid": user_id,
        "discord": {
            "id": user_info.get("id"),
            "display_name": user_info.get("username"),
            "email": user_info.get("email")
        }
    }).execute()

    print({
        "message": "Connexion success ✅",
        "user": {
            "id": user_info["id"],
            "username": user_info["username"],
            "discriminator": user_info["discriminator"],
            "avatar": user_info.get("avatar"),
            "email": user_info.get("email"),
        }
    })

    # Rediriger vers la page d'origine avec un paramètre de succès
    parsed = urllib.parse.urlparse(redirect_path)
    query = urllib.parse.parse_qs(parsed.query)
    query['discord_success'] = ['1']
    new_query = urllib.parse.urlencode(query, doseq=True)
    redirect_url = f"{FRONTEND_URL}{parsed.path}?{new_query}"
    return redirect(redirect_url)

# --- ROUTE : Infos utilisateur ---
@discord.route("/me")
def discord_me():
    """Retourne les infos de l'utilisateur connecté via Discord."""
    user = session.get("discord_user")
    if not user:
        return jsonify({"error": "Non connecté"}), 401
    return jsonify(user)