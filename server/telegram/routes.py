from flask import Blueprint, request, jsonify, session
import os, time, asyncio, requests
from telethon import TelegramClient
from telethon.sessions import StringSession
from telethon.errors import SessionPasswordNeededError, PhoneCodeInvalidError
from supabase_info import supabase, TELEGRAM_API_ID, TELEGRAM_API_HASH, TELEGRAM_BOT_TOKEN

# Structuration des routes du fichier :
# - /send-code
# - /verify-code
# - /receive-message
# - /receive-photo

# - /get-chats
# - /get-groups
# - /send-message
# - /send-group-message

# - /get-bot-chats
# - /get-bot-groups
# - /send-message-bot
# - /send-group-message-bot

telegram_bp = Blueprint("telegram", __name__, url_prefix="/telegram")
pending_verifications = {}

TELEGRAM_API_URL = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}"

def run_async(coro):
    """Helper pour exécuter une coroutine async dans Flask"""
    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)
    try:
        return loop.run_until_complete(coro)
    finally:
        loop.close()

async def _send_code_async(user_id, phone):
    """Fonction async pour envoyer le code"""
    print(f"🔄 Connecting to Telegram for {phone}...")

    string_session = StringSession()
    client = TelegramClient(string_session, TELEGRAM_API_ID, TELEGRAM_API_HASH)

    try:
        await client.connect()

        print(f"🔄 Sending verification code to {phone}...")
        sent_code = await client.send_code_request(phone)
        phone_code_hash = sent_code.phone_code_hash

        print(f"✅ Code sent! Type: {sent_code.type.__class__.__name__}")
        print(f"   phone_code_hash: {phone_code_hash}")
        session_string = string_session.save()
        pending_verifications[user_id] = {
            "phone": phone,
            "phone_code_hash": phone_code_hash,
            "session_string": session_string
        }

        return phone_code_hash
    finally:
        if client.is_connected():
            await client.disconnect()


@telegram_bp.route("/send-code", methods=["POST"])
def send_code():
    """Envoie un code de vérification au numéro de téléphone"""
    print("=" * 50, flush=True)
    print("📞 /telegram/send-code called", flush=True)

    if "user" not in session:
        print("❌ User not authenticated", flush=True)
        return jsonify({"error": "Not authenticated"}), 401

    data = request.get_json()
    phone = data.get("phone")

    if not phone:
        return jsonify({"error": "Phone number is required"}), 400

    user_id = session["user"]["id"]

    try:
        print("🚀 Sending Telegram code...", flush=True)
        phone_code_hash = run_async(_send_code_async(user_id, phone))

        return jsonify({
            "success": True,
            "message": "Verification code sent",
            "phone": phone
        }), 200

    except Exception as e:
        print(f"❌ Error sending code: {e}", flush=True)
        import traceback
        traceback.print_exc()
        if user_id in pending_verifications:
            del pending_verifications[user_id]
        return jsonify({"error": str(e)}), 500

async def _verify_code_async(session_string, phone, code, phone_code_hash):
    """Fonction async pour vérifier le code"""
    string_session = StringSession(session_string)
    client = TelegramClient(string_session, TELEGRAM_API_ID, TELEGRAM_API_HASH)

    try:
        await client.connect()
        await client.sign_in(phone=phone, code=code, phone_code_hash=phone_code_hash)
        me = await client.get_me()
        final_session_string = string_session.save()

        return me, final_session_string

    finally:
        if client.is_connected():
            await client.disconnect()


@telegram_bp.route("/verify-code", methods=["POST"])
def verify_code():
    """Vérifie le code et connecte l'utilisateur à Telegram"""
    if "user" not in session:
        return jsonify({"error": "Not authenticated"}), 401

    data = request.get_json()
    phone = data.get("phone")
    code = data.get("code")

    if not phone or not code:
        return jsonify({"error": "Phone and code are required"}), 400

    user_id = session["user"]["id"]
    if user_id not in pending_verifications:
        return jsonify({"error": "No pending verification. Please send code first."}), 400
    verification_data = pending_verifications[user_id]
    phone_code_hash = verification_data["phone_code_hash"]
    session_string = verification_data["session_string"]

    try:
        # Connexion avec le code et le hash
        me, final_session_string = run_async(_verify_code_async(session_string, phone, code, phone_code_hash))
        telegram_data = {
            "id": str(me.id),
            "first_name": me.first_name or "",
            "last_name": me.last_name or "",
            "username": me.username or "",
            "phone": phone,
            "session_string": final_session_string  # Stocker la session string
        }
        supabase.table("Users_credentials").update({
            "telegram": telegram_data
        }).eq("uuid", user_id).execute()

        print(f"✅ Telegram authenticated for user {user_id}: {telegram_data}")

        # Garder la session dans pending_verifications pour get-chats/get-groups
        pending_verifications[user_id]["session_string"] = final_session_string

        return jsonify({
            "success": True,
            "message": "Telegram connected successfully",
            "user": {k: v for k, v in telegram_data.items() if k != "session_string"}  # Ne pas exposer la session
        }), 200

    except PhoneCodeInvalidError:
        return jsonify({"error": "Invalid verification code"}), 400
    except SessionPasswordNeededError:
        return jsonify({"error": "Two-factor authentication enabled. Please disable it first."}), 400
    except Exception as e:
        print(f"❌ Error verifying code: {e}")
        if user_id in pending_verifications:
            del pending_verifications[user_id]
        return jsonify({"error": str(e)}), 500

@telegram_bp.route("/me")
def telegram_me():
    """Retourne les infos de l'utilisateur connecté via Telegram"""
    if "user" not in session:
        return jsonify({"error": "Not authenticated"}), 401

    user_id = session["user"]["id"]

    try:
        response = supabase.table("Users_credentials").select("telegram").eq("uuid", user_id).execute()
        if response.data and response.data[0].get("telegram"):
            return jsonify(response.data[0]["telegram"]), 200
        else:
            return jsonify({"error": "Telegram not connected"}), 401

    except Exception as e:
        print(f"❌ Error fetching Telegram data: {e}")
        return jsonify({"error": "Failed to fetch Telegram data"}), 500


@telegram_bp.route("/disconnect", methods=["POST"])
def telegram_disconnect():
    """Déconnecte l'utilisateur de Telegram"""
    if "user" not in session:
        return jsonify({"error": "Not authenticated"}), 401

    user_id = session["user"]["id"]

    try:
        supabase.table("Users_credentials").update({
            "telegram": None
        }).eq("uuid", user_id).execute()

        return jsonify({"message": "Telegram disconnected successfully"}), 200

    except Exception as e:
        print(f"❌ Error disconnecting Telegram: {e}")
        return jsonify({"error": "Failed to disconnect Telegram"}), 500

async def _get_recent_messages_async(session_string):
    """Récupère les messages reçus dans les 10 dernières minutes via Telethon"""

    string_session = StringSession(session_string)
    client = TelegramClient(string_session, TELEGRAM_API_ID, TELEGRAM_API_HASH)

    try:
        await client.connect()

        if not await client.is_user_authorized():
            return None

        ten_minutes_ago = int(time.time()) - 600  # 10 minutes au lieu de 5
        recent_messages = []

        # Récupérer tous les dialogues (conversations)
        dialogs = await client.get_dialogs()

        print(f"🔍 Scanning {len(dialogs)} conversations...")

        for dialog in dialogs:
            try:
                # Récupérer les 50 derniers messages de chaque conversation (augmenté de 20 à 50)
                messages = await client.get_messages(dialog.entity, limit=50)

                for msg in messages:
                    # Vérifier si le message est dans les 10 dernières minutes et contient du texte
                    if msg.date.timestamp() >= ten_minutes_ago and msg.text:
                        # Récupérer le nom du chat
                        if hasattr(dialog.entity, 'first_name'):
                            chat_name = f"{dialog.entity.first_name or ''} {dialog.entity.last_name or ''}".strip()
                            if not chat_name:
                                chat_name = dialog.entity.username or f"User {dialog.id}"
                        elif hasattr(dialog.entity, 'title'):
                            chat_name = dialog.entity.title
                        else:
                            chat_name = f"Chat {dialog.id}"

                        recent_messages.append({
                            "chat_id": dialog.id,
                            "chat_name": chat_name,
                            "chat_type": "private" if hasattr(dialog.entity, 'first_name') else "group",
                            "message": msg.text,
                            "date": int(msg.date.timestamp())
                        })
            except Exception as e:
                print(f"⚠️ Could not get messages from dialog {dialog.id}: {e}")
                continue

        print(f"✅ Found {len(recent_messages)} message(s) in the last 10 minutes")
        return recent_messages

    finally:
        if client.is_connected():
            await client.disconnect()

async def _get_recent_photos_async(session_string):
    """Récupère les photos reçues dans les 10 dernières minutes via Telethon"""
    import time

    string_session = StringSession(session_string)
    client = TelegramClient(string_session, TELEGRAM_API_ID, TELEGRAM_API_HASH)

    try:
        await client.connect()

        if not await client.is_user_authorized():
            return None

        ten_minutes_ago = int(time.time()) - 600  # 10 minutes au lieu de 5
        recent_photos = []

        # Récupérer tous les dialogues (conversations)
        dialogs = await client.get_dialogs()

        print(f"🔍 Scanning {len(dialogs)} conversations for photos...")

        for dialog in dialogs:
            try:
                # Récupérer les 50 derniers messages de chaque conversation (augmenté de 20 à 50)
                messages = await client.get_messages(dialog.entity, limit=50)

                for msg in messages:
                    # Vérifier si le message est dans les 10 dernières minutes et contient une photo
                    if msg.date.timestamp() >= ten_minutes_ago and msg.photo:
                        # Récupérer le nom du chat
                        if hasattr(dialog.entity, 'first_name'):
                            chat_name = f"{dialog.entity.first_name or ''} {dialog.entity.last_name or ''}".strip()
                            if not chat_name:
                                chat_name = dialog.entity.username or f"User {dialog.id}"
                        elif hasattr(dialog.entity, 'title'):
                            chat_name = dialog.entity.title
                        else:
                            chat_name = f"Chat {dialog.id}"

                        recent_photos.append({
                            "chat_id": dialog.id,
                            "chat_name": chat_name,
                            "chat_type": "private" if hasattr(dialog.entity, 'first_name') else "group",
                            "caption": msg.text or "",
                            "date": int(msg.date.timestamp())
                        })
            except Exception as e:
                print(f"⚠️ Could not get messages from dialog {dialog.id}: {e}")
                continue

        print(f"✅ Found {len(recent_photos)} photo(s) in the last 10 minutes")
        return recent_photos

    finally:
        if client.is_connected():
            await client.disconnect()

@telegram_bp.route("/receive-message", methods=["POST"])
def receive_message():
    """Action: Récupère les messages reçus dans les 10 dernières minutes via Telethon"""
    if "user" not in session:
        return jsonify({"error": "Not authenticated"}), 401

    user_id = session["user"]["id"]

    try:
        print(f"🔍 Checking messages for user {user_id} (last 10 minutes)")

        # Récupérer les infos Telegram de l'utilisateur
        response = supabase.table("Users_credentials").select("telegram").eq("uuid", user_id).execute()
        if not response.data or not response.data[0].get("telegram"):
            return jsonify({"error": "Telegram not connected"}), 401

        # Récupérer la session
        session_string = None
        if response.data[0].get("telegram", {}).get("session_string"):
            session_string = response.data[0]["telegram"]["session_string"]
            print(f"✅ Found session in database")
        else:
            print(f"❌ No session string found")
            return jsonify({
                "error": "Session expired. Please reconnect to Telegram",
                "success": False,
                "messages": []
            }), 401

        print(f"🔄 Fetching recent messages via Telethon...")
        recent_messages = run_async(_get_recent_messages_async(session_string))

        if recent_messages is None:
            print(f"❌ Failed to authorize Telegram session")
            return jsonify({"error": "Failed to authorize Telegram session"}), 401

        if recent_messages:
            return jsonify({
                "success": True,
                "message": f"Found {len(recent_messages)} message(s) in the last 10 minutes",
                "messages": recent_messages
            }), 200
        else:
            return jsonify({
                "success": False,
                "message": "No new messages in the last 10 minutes",
                "messages": []
            }), 200

    except Exception as e:
        print(f"❌ Error receiving message: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500

@telegram_bp.route("/receive-photo", methods=["POST"])
def receive_photo():
    """Action: Récupère les photos reçues dans les 10 dernières minutes via Telethon"""
    if "user" not in session:
        return jsonify({"error": "Not authenticated"}), 401

    user_id = session["user"]["id"]

    try:
        print(f"🔍 Checking photos for user {user_id} (last 10 minutes)")

        # Récupérer les infos Telegram de l'utilisateur
        response = supabase.table("Users_credentials").select("telegram").eq("uuid", user_id).execute()
        if not response.data or not response.data[0].get("telegram"):
            return jsonify({"error": "Telegram not connected"}), 401

        # Récupérer la session string
        session_string = None
        if user_id in pending_verifications:
            session_string = pending_verifications[user_id].get("session_string")
            print(f"✅ Found session in pending_verifications")
        elif response.data[0].get("telegram", {}).get("session_string"):
            session_string = response.data[0]["telegram"]["session_string"]
            print(f"✅ Found session in database")

        if not session_string:
            print(f"❌ No session string found")
            return jsonify({
                "error": "Session expired. Please reconnect to Telegram",
                "success": False,
                "photos": []
            }), 401

        print(f"🔄 Fetching recent photos via Telethon...")
        recent_photos = run_async(_get_recent_photos_async(session_string))

        if recent_photos is None:
            print(f"❌ Failed to authorize Telegram session")
            return jsonify({"error": "Failed to authorize Telegram session"}), 401

        if recent_photos:
            return jsonify({
                "success": True,
                "message": f"Found {len(recent_photos)} photo(s) in the last 10 minutes",
                "photos": recent_photos
            }), 200
        else:
            return jsonify({
                "success": False,
                "message": "No new photos in the last 10 minutes",
                "photos": []
            }), 200

    except Exception as e:
        print(f"❌ Error checking photo: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500



####################################
#      ASYNC
####################################

async def _send_message_async(session_string, chat_id, message_text):
    """Envoie un message via Telethon"""
    string_session = StringSession(session_string)
    client = TelegramClient(string_session, TELEGRAM_API_ID, TELEGRAM_API_HASH)

    try:
        await client.connect()

        if not await client.is_user_authorized():
            return {"success": False, "error": "Not authorized"}

        # Envoyer le message
        await client.send_message(int(chat_id), message_text)

        return {"success": True, "message": f"Message sent to {chat_id}"}

    except Exception as e:
        return {"success": False, "error": str(e)}
    finally:
        if client.is_connected():
            await client.disconnect()

async def _get_dialogs_async(session_string):
    """Récupère les dialogues (conversations) de l'utilisateur via Telethon"""
    string_session = StringSession(session_string)
    client = TelegramClient(string_session, TELEGRAM_API_ID, TELEGRAM_API_HASH)

    try:
        await client.connect()

        if not await client.is_user_authorized():
            return None

        dialogs = await client.get_dialogs()

        chats = []
        groups = []

        for dialog in dialogs:
            entity = dialog.entity
            chat_id = dialog.id

            # Déterminer le type et le nom
            if hasattr(entity, 'first_name'):  # User
                chat_name = f"{entity.first_name or ''} {entity.last_name or ''}".strip()
                if not chat_name:
                    chat_name = entity.username or f"User {chat_id}"
                chat_type = "private"

                chats.append({
                    "id": chat_id,
                    "name": chat_name,
                    "type": chat_type,
                    "username": getattr(entity, 'username', None)
                })

            elif hasattr(entity, 'title'):  # Group/Channel
                chat_name = entity.title

                if hasattr(entity, 'broadcast') and entity.broadcast:
                    chat_type = "channel"
                elif hasattr(entity, 'megagroup') and entity.megagroup:
                    chat_type = "supergroup"
                else:
                    chat_type = "group"

                groups.append({
                    "id": chat_id,
                    "name": chat_name,
                    "type": chat_type,
                    "username": getattr(entity, 'username', None)
                })

        return {"chats": chats, "groups": groups}

    finally:
        if client.is_connected():
            await client.disconnect()



####################################
#      CHAT
####################################

@telegram_bp.route("/get-chats", methods=["GET"])
def get_chats():
    """Récupère la liste des conversations privées disponibles"""

    user_id = session["user"]["id"]

    try:
        response = supabase.table("Users_credentials").select("telegram").eq("uuid", user_id).execute()
        if not response.data or not response.data[0].get("telegram"):
            return jsonify({"error": "Telegram not connected"}), 401

        # Récupérer la session
        session_string = None
        if response.data[0].get("telegram", {}).get("session_string"):
            session_string = response.data[0]["telegram"]["session_string"]
            print(f"✅ Found session in database")
        else:
            return jsonify({
                "error": "Session expired. Please reconnect to Telegram",
                "chats": []
            }), 401

        result = run_async(_get_dialogs_async(session_string))

        if result is None:
            return jsonify({"error": "Failed to authorize Telegram session"}), 401

        return jsonify({
            "success": True,
            "chats": result["chats"]
        }), 200

    except Exception as e:
        print(f"❌ Error fetching chats: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500

@telegram_bp.route("/get-groups", methods=["GET"])
def get_groups():
    """Récupère la liste des groupes/channels disponibles"""

    user_id = session["user"]["id"]

    try:
        response = supabase.table("Users_credentials").select("telegram").eq("uuid", user_id).execute()
        if not response.data or not response.data[0].get("telegram"):
            return jsonify({"error": "Telegram not connected"}), 401

        # Récupérer la session
        session_string = None
        if response.data[0].get("telegram", {}).get("session_string"):
            session_string = response.data[0]["telegram"]["session_string"]
            print(f"✅ Found session in database")
        else:
            return jsonify({
                "error": "Session expired. Please reconnect to Telegram",
                "groups": []
            }), 401

        result = run_async(_get_dialogs_async(session_string))

        if result is None:
            return jsonify({"error": "Failed to authorize Telegram session"}), 401

        return jsonify({
            "success": True,
            "groups": result["groups"]
        }), 200

    except Exception as e:
        print(f"❌ Error fetching groups: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500

@telegram_bp.route("/send-message", methods=["POST"])
def send_message():
    """Reaction: Envoyer un message texte via Telethon"""
    if "user" not in session:
        return jsonify({"error": "Not authenticated"}), 401

    data = request.get_json()
    chat_id = data.get("chat_id")
    message_text = data.get("message_text", "Hello from AREA!")
    user_id = session["user"]["id"]

    if not chat_id:
        response = supabase.table("Users_credentials").select("telegram").eq("uuid", user_id).execute()
        if response.data and response.data[0].get("telegram"):
            chat_id = response.data[0]["telegram"].get("id")

    if not chat_id:
        return jsonify({"error": "chat_id is required"}), 400

    try:
        # Récupérer la session string
        if user_id in pending_verifications:
            session_string = pending_verifications[user_id].get("session_string")
        else:
            response = supabase.table("Users_credentials").select("telegram").eq("uuid", user_id).execute()
            if response.data and response.data[0].get("telegram", {}).get("session_string"):
                session_string = response.data[0]["telegram"]["session_string"]
            else:
                return jsonify({"error": "Session expired. Please reconnect to Telegram"}), 401

        result = run_async(_send_message_async(session_string, chat_id, message_text))

        if result["success"]:
            return jsonify({
                "success": True,
                "message": f"Message sent to chat_id {chat_id}"
            }, 200)
        else:
            return jsonify({
                "error": f"Failed to send message: {result['error']}"
            }), 500

    except Exception as e:
        print(f"❌ Error sending message: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500

@telegram_bp.route("/send-group-message", methods=["POST"])
def send_group_message():
    """Reaction: Envoyer un message dans un groupe via Telethon"""
    if "user" not in session:
        return jsonify({"error": "Not authenticated"}), 401

    data = request.get_json()
    group_id = data.get("group_id")
    message_text = data.get("message_text", "Message from AREA")
    user_id = session["user"]["id"]

    if not group_id:
        return jsonify({"error": "group_id is required"}), 400

    try:
        # Récupérer la session string
        if user_id in pending_verifications:
            session_string = pending_verifications[user_id].get("session_string")
        else:
            response = supabase.table("Users_credentials").select("telegram").eq("uuid", user_id).execute()
            if response.data and response.data[0].get("telegram", {}).get("session_string"):
                session_string = response.data[0]["telegram"]["session_string"]
            else:
                return jsonify({"error": "Session expired. Please reconnect to Telegram"}), 401

        result = run_async(_send_message_async(session_string, group_id, message_text))

        if result["success"]:
            return jsonify({
                "success": True,
                "message": f"Message sent to group_id {group_id}"
            }), 200
        else:
            return jsonify({
                "error": f"Failed to send group message: {result['error']}"
            }), 500

    except Exception as e:
        print(f"❌ Error sending group message: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500



####################################
#      BOT CHAT
####################################

@telegram_bp.route("/get-bot-chats", methods=["GET"])
def get_bot_chats():
    """Récupère la liste des chats où le bot peut envoyer des messages"""
    if "user" not in session:
        return jsonify({"error": "Not authenticated"}), 401

    try:
        # Récupérer tous les updates récents (jusqu'à 100)
        res = requests.get(f"{TELEGRAM_API_URL}/getUpdates", params={"limit": 100, "timeout": 10})

        if res.status_code == 200:
            data = res.json()
            chats = {}

            if data.get("result"):
                for update in data["result"]:
                    if "message" in update:
                        chat = update["message"]["chat"]
                        chat_id = chat["id"]
                        chat_type = chat["type"]

                        if chat_type == "private":
                            chat_name = f"{chat.get('first_name', '')} {chat.get('last_name', '')}".strip()
                            if not chat_name:
                                chat_name = chat.get("username", f"User {chat_id}")

                            chats[chat_id] = {
                                "id": chat_id,
                                "name": chat_name,
                                "type": chat_type,
                                "username": chat.get("username")
                            }

            return jsonify({
                "success": True,
                "chats": list(chats.values())
            }), 200
        else:
            return jsonify({"error": "Failed to fetch bot chats"}), 500

    except Exception as e:
        print(f"❌ Error fetching bot chats: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500

@telegram_bp.route("/get-bot-groups", methods=["GET"])
def get_bot_groups():
    """Récupère la liste des groupes où le bot peut envoyer des messages"""
    if "user" not in session:
        return jsonify({"error": "Not authenticated"}), 401

    try:
        # Récupérer tous les updates récents avec un timeout plus long
        res = requests.get(f"{TELEGRAM_API_URL}/getUpdates", params={"limit": 100, "timeout": 10})

        if res.status_code == 200:
            data = res.json()
            groups = {}

            if data.get("result"):
                for update in data["result"]:
                    # Chercher dans les messages, les éditions, et les membres ajoutés
                    message = None
                    if "message" in update:
                        message = update["message"]
                    elif "edited_message" in update:
                        message = update["edited_message"]
                    elif "channel_post" in update:
                        message = update["channel_post"]
                    elif "my_chat_member" in update:
                        # Quand le bot est ajouté à un groupe
                        message = {"chat": update["my_chat_member"]["chat"]}

                    if message and "chat" in message:
                        chat = message["chat"]
                        chat_id = chat["id"]
                        chat_type = chat["type"]

                        if chat_type in ["group", "supergroup", "channel"]:
                            groups[chat_id] = {
                                "id": chat_id,
                                "name": chat.get("title", f"Group {chat_id}"),
                                "type": chat_type,
                                "username": chat.get("username")
                            }

            return jsonify({
                "success": True,
                "groups": list(groups.values())
            }), 200
        else:
            return jsonify({"error": "Failed to fetch bot groups"}), 500

    except Exception as e:
        print(f"❌ Error fetching bot groups: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500

@telegram_bp.route("/send-message-bot", methods=["POST"])
def send_message_bot():
    data = request.get_json()
    chat_id = data.get("chat_id")
    message_text = data.get("message_text", "Hello from AREA Bot!")

    if not chat_id:
        return jsonify({"error": "chat_id is required"}), 400

    try:
        payload = {
            "chat_id": chat_id,
            "text": message_text
        }

        res = requests.post(f"{TELEGRAM_API_URL}/sendMessage", json=payload)

        if res.status_code == 200:
            return jsonify({
                "success": True,
                "message": f"Bot message sent to chat_id {chat_id}"
            }), 200
        else:
            return jsonify({
                "error": f"Failed to send bot message: {res.text}"
            }), 500

    except Exception as e:
        print(f"❌ Error sending bot message: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500

@telegram_bp.route("/send-group-message-bot", methods=["POST"])
def send_group_message_bot():
    """Reaction: Envoyer un message dans un groupe via le bot Telegram"""

    data = request.get_json()
    group_id = data.get("group_id")
    message_text = data.get("message_text", "Message from AREA Bot")

    if not group_id:
        return jsonify({"error": "group_id is required"}), 400

    try:
        payload = {
            "chat_id": group_id,
            "text": message_text
        }

        res = requests.post(f"{TELEGRAM_API_URL}/sendMessage", json=payload)

        if res.status_code == 200:
            return jsonify({
                "success": True,
                "message": f"Bot message sent to group_id {group_id}"
            }), 200
        else:
            return jsonify({
                "error": f"Failed to send bot group message: {res.text}"
            }), 500

    except Exception as e:
        print(f"❌ Error sending bot group message: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500
