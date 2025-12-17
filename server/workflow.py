import time, requests
from supabase_info import supabase, BACKEND_URL

color_o = "\033[33m"
color_g = "\033[32m"
color_r = "\033[31m"
reset = "\033[0m"

# --------------- ACTIONS ---------------
def spotify_currently_playing(response, user_credential):
    try:
        res = requests.post(f"{BACKEND_URL}/spotify/currently-playing", json={
            "access_token": user_credential["spotify"]["access_token"],
            "refresh_token": user_credential["spotify"]["refresh_token"],
            "user_id": user_credential["uuid"]
        })

        if res.status_code == 200:
            data = res.json()
            message = f"You are listening to {data['item']['name']} by {data['item']['album']['artists'][0]['name']}"

            response["data"] = message
            response["active"] = data["is_playing"]
        else:
            response["data"] = f"Failed to get currently playing track: {res.status_code}"
            response["active"] = False
    except Exception as e:
        print(f"❌ Spotify currently playing error: {e}")
        return

def spotify_current_artist(response, user_credential, action_data):
    artist = "jul"
    if action_data and "parameters" in action_data and "artist_name" in action_data["parameters"]:
        artist = action_data["parameters"]["artist_name"]

    try:
        res = requests.post(f"{BACKEND_URL}/spotify/currently-playing", json={
            "access_token": user_credential["spotify"]["access_token"],
            "refresh_token": user_credential["spotify"]["refresh_token"],
            "user_id": user_credential["uuid"]
        })

        if res.status_code == 200:
            data = res.json()

            if artist.lower() == data['item']['album']['artists'][0]['name'].lower() and data["is_playing"]:
                response["active"] = True
                response["data"] = f"You are listening to {artist}? Great choice 😏"
            else:
                response["active"] = False
            print(response)
        else:
            response["data"] = f"Failed to get currently playing track: {res.status_code}"
            response["active"] = False
    except Exception as e:
        print(f"❌ Spotify currently playing error: {e}")
        return

def spotify_current_album(response, user_credential, action_data):
    # Récupérer le nom de l'album depuis les paramètres de l'action
    album = "extraterrestre"  # Valeur par défaut
    if action_data and "parameters" in action_data and "album_name" in action_data["parameters"]:
        album = action_data["parameters"]["album_name"]

    try:
        res = requests.post(f"{BACKEND_URL}/spotify/currently-playing", json={
            "access_token": user_credential["spotify"]["access_token"],
            "refresh_token": user_credential["spotify"]["refresh_token"],
            "user_id": user_credential["uuid"]
        })

        if res.status_code == 200:
            data = res.json()

            if album.lower() == data['item']['album']['name'].lower() and data["is_playing"]:
                response["active"] = True
                response["data"] = f"You are listening to the album {album}!"
            else:
                response["active"] = False
            print(response)
        else:
            response["data"] = f"Failed to get currently playing track: {res.status_code}"
            response["active"] = False
    except Exception as e:
        print(f"❌ Spotify currently playing error: {e}")
        return

def weather_marseille_action(response, user_credential):
    try:
        res = requests.get(f"{BACKEND_URL}/weather/marseille", timeout=10)

        if res.status_code == 200:
            data = res.json()
            # print("DEBUG weather API response:", data)

            temp_now = data.get("temperature")
            feels_like = data.get("feels_like")
            wind_speed = data.get("wind_speed")
            humidity = data.get("humidity")
            clouds = data.get("clouds")
            description = data.get("description", "")
            city = data.get("city", "Marseille")
            sunrise = data.get("sunrise")
            sunset = data.get("sunset")

            def fmt(val):
                return f"{val:.1f}" if isinstance(val, (int, float)) else (val if val is not None else "N/A")

            def fmt_time(ts):
                import datetime
                if isinstance(ts, (int, float)):
                    return datetime.datetime.fromtimestamp(ts).strftime("%H:%M")
                return "N/A"

            message = (
                f"🌤️ **Météo à {city}** 🌤️\n"
                f"Actuellement: {fmt(temp_now)}°C (ressenti {fmt(feels_like)}°C), {description or 'N/A'}\n"
                f"Humidité: {fmt(humidity)}%\n"
                f"Nuages: {fmt(clouds)}%\n"
                f"Vent: {fmt(wind_speed)} m/s\n"
                f"Lever du soleil: {fmt_time(sunrise)} | Coucher du soleil: {fmt_time(sunset)}"
            )

            response["data"] = message
            response["active"] = True
        else:
            print(f"❌ Weather API error: {res.status_code} {res.text}")
    except Exception as e:
        print(f"❌ Weather action error: {e}")

def weather_too_cold(response, user_credential):
    try:
        res = requests.get(f"{BACKEND_URL}/weather/marseille", timeout=10)

        if res.status_code == 200:
            data = res.json()
            if data.get('temperature') < 10:  # Si la température est inférieure à 10°C
                message = (
                    f"❄️ Il fait froid à {data.get('city', 'Marseille')}! "
                    f"Température actuelle: {data.get('temperature')}°C. "
                    "Pensez à vous couvrir!"
                )
                response["data"] = message
                response["active"] = True
            else:
                response["data"] = "Il ne fait pas assez froid pour déclencher cette action."
                response["active"] = False
        else:
            print(f"❌ Weather API error: {res.status_code} {res.text}")
    except Exception as e:
        print(f"❌ Weather action error: {e}")

def weather_too_hot(response, user_credential):
    try:
        res = requests.get(f"{BACKEND_URL}/weather/marseille", timeout=10)

        if res.status_code == 200:
            data = res.json()
            if data.get('temperature') > 20:  # Si la température est inférieure à 20°C
                message = (
                    f"🌡️ Il fait chaud à {data.get('city', 'Marseille')}! "
                    f"Température actuelle: {data.get('temperature')}°C. "
                    "Vous devriez vous habiller léger!"
                )
                response["data"] = message
                response["active"] = True
            else:
                response["data"] = "Il ne fait pas assez chaud pour déclencher cette action."
                response["active"] = False
        else:
            print(f"❌ Weather API error: {res.status_code} {res.text}")
    except Exception as e:
        print(f"❌ Weather action error: {e}")

def youtube_check_subscribers(response, user_credential, params):
    try:
        res = requests.post(f"{BACKEND_URL}/youtube/check-subscribers", json=params, timeout=10)

        if res.status_code == 200:
            data = res.json()

            # Verif nombre d'abonnés atteint ou non
            if data.get('trigger') == True:
                message = f"Objective of subscribers ({data.get('target')}) completed!"
                response["data"] = message
                response["active"] = True
            else:
                message = f"Objective not completed yet: {data.get('current_subscribers')} actually but {data.get('target')} seeked!"
                response["data"] = message
                response["active"] = True
        else:
            print(f"❌ Youtube API error: {res.status_code} {res.text}")
    except Exception as e:
        print(f"❌ Youtube action error: {e}")


def youtube_check_last_liked_video(response, user_credential):
    try:
        if not user_credential or not user_credential.get("youtube"):
            print("❌ No YouTube credentials found for user")
            response["data"] = "YouTube account not linked"
            response["active"] = False
            return

        youtube_data = user_credential["youtube"]
        if not youtube_data.get("credentials"):
            print("❌ No YouTube credentials in user data")
            response["data"] = "YouTube credentials missing"
            response["active"] = False
            return

        res = requests.post(
            f"{BACKEND_URL}/youtube/check-last-liked-video", json={
                "last_video_liked": youtube_data.get("last_video_liked", ""),
                "credentials": youtube_data["credentials"],
                "user_id": user_credential.get("uuid"),
                "youtube_data": youtube_data
            },
            timeout=10
        )

        if res.status_code == 200:
            data = res.json()
            print(data)
            if (data.get('trigger') == True):
                message = (f"A new video was liked ! url: {data.get('url')}")
                response["data"] = message
                response["active"] = True
            else:
                message = (f"No new video liked.")
                response["data"] = message
                response["active"] = False
        else:
            print(f"❌ Youtube API error: {res.status_code} {res.text}")
            response["data"] = f"YouTube API error: {res.status_code}"
            response["active"] = False
    except Exception as e:
        print(f"❌ Youtube action error: {e}")
        response["data"] = f"Error: {str(e)}"
        response["active"] = False

# --------------- REACTIONS ---------------
def spotify_skip_next(response, user_credential):
    try:
        if response.get("active"):
            res = requests.post(f"{BACKEND_URL}/spotify/skip-next", json={
                "access_token": user_credential["spotify"]["access_token"],
                "refresh_token": user_credential["spotify"]["refresh_token"],
                "user_id": user_credential["uuid"]
            })

            if res.status_code != 200:
                print(f"❌ Failed to skip track: {res.text}")
    except Exception as e:
        print(f"❌ Spotify Skip Next error: {e}")
        return

def discord_send_dm(response, user_credential):
    discord_user_id = user_credential.get("discord", {}).get("id")

    if not discord_user_id:
        print("❌ No Discord user id for this user")
        return {"ok": False, "error": "missing_discord_user_id"}

    if not response.get("active") or not response.get("data"):
        return {"ok": False, "error": "inactive_or_empty_response"}

    requests.post(f"{BACKEND_URL}/discord/send-dm", json={"user_id": discord_user_id, "message": response['data']})

def discord_send_channel_message(response, reaction_data):
    if not response.get("active") or not response.get("data"):
        return {"ok": False, "error": "inactive_or_empty_response"}

    channel_id = 1422936251744649227
    if reaction_data and "parameters" in reaction_data and "channel_id" in reaction_data["parameters"]:
        try:
            channel_id = int(reaction_data["parameters"]["channel_id"])
        except (ValueError, TypeError):
            print(f"❌ Invalid channel_id parameter: {reaction_data['parameters']['channel_id']}")

    message = response["data"]
    try:
        requests.post(f"{BACKEND_URL}/discord/send-channel-message", json={"channel_id": channel_id, "message": message})
    except Exception as e:
        print(f"❌ Discord Channel Message error: {e}")
        return {"ok": False, "error": str(e), "message": message}

def email_send_email(response, user_credential, workflow):
    try:
        if response.get("active"):
            email = (
                user_credential.get("discord", {}).get("email")
                or user_credential.get("spotify", {}).get("email")
                or user_credential.get("github", {}).get("email")
                or user_credential.get("google", {}).get("email")
            )
            res = requests.post(f"{BACKEND_URL}/email/send-email", json={
                "message": response["data"],
                "receiver": email,
                "workflow": workflow,
            })

            if res.status_code != 200:
                print(f"❌ Failed to send email: {res.text}")
    except Exception as e:
        print(f"❌ Email Send error: {e}")
        return

def telegram_receive_message(response, user_credential, action_data):
    """Action: Vérifie si un message a été reçu dans les 10 dernières minutes"""
    telegram_id = user_credential.get("telegram", {}).get("id")
    if not telegram_id:
        print("❌ No Telegram ID for this user")
        response["active"] = False
        return

    try:
        res = requests.post(f"{BACKEND_URL}/telegram/receive-message", json={
            "user_id": user_credential["uuid"]
        })
        if res.status_code == 200:
            data = res.json()
            if data.get("success") and data.get("messages"):
                # Construire un message avec toutes les infos
                messages_info = []
                for msg in data["messages"]:
                    messages_info.append(f"From {msg['chat_name']}: {msg['message']}")

                response["active"] = True
                response["data"] = "\n".join(messages_info) if messages_info else "New messages received"
            else:
                response["active"] = False
        else:
            response["active"] = False
    except Exception as e:
        print(f"❌ Telegram receive message error: {e}")
        response["active"] = False

def telegram_receive_photo(response, user_credential, action_data):
    """Action: Vérifie si une photo a été reçue dans les 10 dernières minutes"""
    telegram_id = user_credential.get("telegram", {}).get("id")

    if not telegram_id:
        print("❌ No Telegram ID for this user")
        response["active"] = False
        return

    try:
        res = requests.post(f"{BACKEND_URL}/telegram/receive-photo", json={
            "user_id": user_credential["uuid"]
        })
        if res.status_code == 200:
            data = res.json()
            if data.get("success") and data.get("photos"):
                # Construire un message avec toutes les infos
                photos_info = []
                for photo in data["photos"]:
                    caption = photo.get("caption", "no caption")
                    photos_info.append(f"Photo from {photo['chat_name']}: {caption}")

                response["active"] = True
                response["data"] = "\n".join(photos_info) if photos_info else "Photos received"
            else:
                response["active"] = False
        else:
            response["active"] = False
    except Exception as e:
        print(f"❌ Telegram new photo received error: {e}")
        response["active"] = False

# --------------- TELEGRAM REACTIONS (Simplifié) ---------------
def telegram_send_message(response, user_credential, reaction_data):
    """Reaction: Envoyer un message (User via Telethon)"""
    if not response.get("active") or not response.get("data"):
        return

    telegram_id = user_credential.get("telegram", {}).get("id")
    chat_id = reaction_data.get("parameters", {}).get("chat_id", telegram_id)
    message_text = response.get("data")

    if not chat_id:
        print("❌ No chat_id available for Telegram message")
        return

    try:
        requests.post(f"{BACKEND_URL}/telegram/send-message", json={
            "chat_id": chat_id,
            "message_text": message_text,
            "user_id": user_credential["uuid"]
        })
        print(f"✅ Telegram message (user) sent to {chat_id}")
    except Exception as e:
        print(f"❌ Telegram send message error: {e}")

def telegram_send_group_message(response, user_credential, reaction_data):
    """Reaction: Envoyer un message groupe (User via Telethon)"""
    if not response.get("active") or not response.get("data"):
        return

    group_id = reaction_data.get("parameters", {}).get("group_id")
    message_text = response.get("data")

    if not group_id:
        print("❌ No group_id provided for Telegram group message")
        return

    try:
        requests.post(f"{BACKEND_URL}/telegram/send-group-message", json={
            "group_id": group_id,
            "message_text": message_text,
            "user_id": user_credential["uuid"]
        })
        print(f"✅ Telegram group message (user) sent to {group_id}")
    except Exception as e:
        print(f"❌ Telegram send group message error: {e}")

def telegram_receive_message_bot(response, user_credential, reaction_data):
    """Reaction: Envoyer un message (Bot via API)"""
    if not response.get("active") or not response.get("data"):
        return

    chat_id = user_credential.get("telegram", {}).get("id")
    message_text = response.get("data")

    if not chat_id:
        print("❌ No chat_id provided for Telegram bot message")
        return

    try:
        requests.post(f"{BACKEND_URL}/telegram/receive-message-bot", json={
            "chat_id": chat_id,
            "message_text": message_text
        })
        print(f"✅ Telegram bot message sent to {chat_id}")
    except Exception as e:
        print(f"❌ Telegram send bot message error: {e}")

def telegram_receive_group_message_bot(response, user_credential, reaction_data):
    """Reaction: Envoyer un message groupe (Bot via API)"""
    if not response.get("active") or not response.get("data"):
        return

    group_id = -4960523325 # TEMP
    message_text = response.get("data")

    if not group_id:
        print("❌ No group_id provided for Telegram bot group message")
        return

    try:
        requests.post(f"{BACKEND_URL}/telegram/receive-group-message-bot", json={
            "group_id": group_id,
            "message_text": message_text
        })
        print(f"✅ Telegram bot group message sent to {group_id}")
    except Exception as e:
        print(f"❌ Telegram send bot group message error: {e}")

def execute_workflow(workflow, user_credential):
    try:
        actions = workflow.get("actions") or []
        reactions = workflow.get("reactions") or []
        response = {"active": False, "data": ""}

        for action in actions:
            if action["route"] == "/spotify/currently-playing":
                spotify_currently_playing(response, user_credential)
            if action["route"] == "/spotify/current-artist":
                spotify_current_artist(response, user_credential, action)
            if action["route"] == "/spotify/current-album":
                spotify_current_album(response, user_credential, action)
            if action["route"] in ("/weather/marseille", "/weather/actual"):
                weather_marseille_action(response, user_credential)
            if action["route"] == "/weather/too-cold":
                weather_too_cold(response, user_credential)
            if action["route"] == "/weather/too-hot":
                weather_too_hot(response, user_credential)
            if action["route"] == "/telegram/receive-message":
                telegram_receive_message(response, user_credential, action)
            if action["route"] == "/telegram/receive-photo":
                telegram_receive_photo(response, user_credential, action)
            if action["route"] == "/youtube/check-subscribers":
                youtube_check_subscribers(response, user_credential, action["parameters"])
            if action["route"] == "/youtube/check-last-liked-video":
                youtube_check_last_liked_video(response, user_credential)

        for reaction in reactions:
            if reaction["route"] == "/spotify/skip-next":
                spotify_skip_next(response, user_credential)
            if reaction["route"] == "/discord/send-dm":
                discord_send_dm(response, user_credential)
            if reaction["route"] == "/discord/send-channel-message":
                discord_send_channel_message(response, reaction)
            if reaction["route"] == "/email/send-email":
                email_send_email(response, user_credential, workflow)
            if reaction["route"] == "/telegram/send-message":
                telegram_send_message(response, user_credential, reaction)
            if reaction["route"] == "/telegram/send-group-message":
                telegram_send_group_message(response, user_credential, reaction)
            if reaction["route"] == "/telegram/receive-message-bot":
                telegram_receive_message_bot(response, user_credential, reaction)
            if reaction["route"] == "/telegram/receive-group-message-bot":
                telegram_receive_group_message_bot(response, user_credential, reaction)

        if actions and reactions:
            print(color_g + f"{workflow.get('name')} [{actions[0].get('route', 'N/A')}] - [{reactions[0].get('route', 'N/A')}]" + reset)

    except Exception as e:
        print(color_r + str(workflow) + reset)
        print(f"error: {e}")

def get_all_workflows():
    try:
        result = supabase.table("Workflows").select("*").order("id", desc=False).execute()

        workflows = result.data if result.data else []
        return workflows

    except Exception as e:
        print(f"❌ Error fetching workflows: {e}")
        return []

def test_backend_routes():
    time.sleep(2)
    routes = [
        # Spotify
        ("/spotify/currently-playing", "POST"),
        ("/spotify/skip-next", "POST"),
        # Discord
        ("/discord/send-dm", "POST"),
        ("/discord/send-channel-message", "POST"),
        # Email
        ("/email/send-email", "POST"),
        # Weather
        ("/weather/marseille", "GET"),
        ("/weather/actual", "GET"),
        # YouTube
        ("/youtube/check-subscribers", "POST"),
        ("/youtube/check-last-liked-video", "POST"),
    ]

    for route, method in routes:
        url = f"{BACKEND_URL}{route}"
        try:
            if method == "GET":
                res = requests.get(url, params={"check_api": True})
            else:
                res = requests.post(url, json={"check_api": True})

            if res.status_code == 200:
                # print(f"{color_g}✅ {method} {route} → {res.status_code}{reset}")
                continue
            else:
                print(f"{color_r}❌ {method} {route} → {res.status_code}{reset}")
                return False
        except Exception as e:
            print(f"{color_r}❌ {method} {route} → {e}{reset}")
            return False

    print(f"{color_g}╰──────────────────── ALL BACKEND ROUTES WORKING ────────────────────╯\n{reset}")
    return True

def run_all_workflows():
    test_backend_routes()
    while (True):
        workflows = get_all_workflows()
        users_credentials = supabase.table("Users_credentials").select("*").execute().data
        for workflow in workflows:
            user_credential = next((cred for cred in users_credentials if cred.get("uuid") == workflow.get("user_id")), None)
            if workflow.get("is_active"):
                execute_workflow(workflow, user_credential)
        time.sleep(60)

def run_workflow(workflow_row):
    """Execute a single workflow given its database row"""
    try:
        print(f"🔄 Running workflow: {workflow_row.get('name')} (ID: {workflow_row.get('id')})")
        users_credentials = supabase.table("Users_credentials").select("*").execute().data
        user_credential = next((cred for cred in users_credentials if cred.get("uuid") == workflow_row.get("user_id")), None)

        if not user_credential:
            print(f"❌ No credentials found for user {workflow_row.get('user_id')}")
            return False

        print(f"✅ Found credentials for user, executing workflow...")
        execute_workflow(workflow_row, user_credential)
        print(f"✅ Workflow {workflow_row.get('name')} executed successfully")
        return True
    except Exception as exc:
        print(f"❌ Failed to run workflow: {exc}")
        import traceback
        traceback.print_exc()
        return False

def trigger_workflow_by_id(workflow_id, user_id=None):
    try:
        print(f"🔍 Searching for workflow ID: {workflow_id}, user_id: {user_id}")
        query = (
            supabase.table("Workflows")
            .select("*")
            .eq("id", workflow_id)
        )
        if user_id:
            query = query.eq("user_id", user_id)
        response = query.execute()
        workflow_row = (response.data or [None])[0]
        if not workflow_row:
            print(f"❌ Workflow: no workflow found for id {workflow_id}")
            return False
        print(f"✅ Found workflow: {workflow_row.get('name')}")
        run_workflow(workflow_row)
        return True
    except Exception as exc:
        print(f"❌ Workflow: failed to trigger workflow {workflow_id} -> {exc}")
        return False
