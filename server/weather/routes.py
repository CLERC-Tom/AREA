from flask import Blueprint, jsonify, request
import requests
from typing import Any, Dict
from supabase_info import WEATHER_CLIENT_SECRET

weather_bp = Blueprint("weather", __name__, url_prefix="/weather")

def _fetch_marseille_weather_raw() -> Dict[str, Any]:
    resp = requests.get(
        "https://api.openweathermap.org/data/2.5/weather",
        params={
            "q": "Marseille,FR",
            "appid": WEATHER_CLIENT_SECRET,
            "units": "metric",
            "lang": "fr",
        },
        timeout=10,
    )
    resp.raise_for_status()
    return resp.json()

def _fetch_marseille_weather() -> Dict[str, Any]:
    # Summary payload (kept for convenience)
    payload = _fetch_marseille_weather_raw()
    return {
        "city": payload.get("name"),
        "description": payload.get("weather", [{}])[0].get("description"),
        "temperature": payload.get("main", {}).get("temp"),
        "feels_like": payload.get("main", {}).get("feels_like"),
        "humidity": payload.get("main", {}).get("humidity"),
        "pressure": payload.get("main", {}).get("pressure"),
        "wind_speed": payload.get("wind", {}).get("speed"),
        "clouds": payload.get("clouds", {}).get("all"),
        "sunrise": payload.get("sys", {}).get("sunrise"),
        "sunset": payload.get("sys", {}).get("sunset"),
        "dt": payload.get("dt"),
    }


@weather_bp.get("/marseille")
def get_marseille_weather():
    # Add ?raw=1 to return the exact OpenWeatherMap JSON
    raw = request.args.get("raw") in ("1", "true", "yes")
    try:
        if raw:
            return jsonify(_fetch_marseille_weather_raw())
        return jsonify(_fetch_marseille_weather())
    except RuntimeError as err:
        return jsonify({"error": "missing_config", "details": str(err)}), 500
    except requests.HTTPError as err:
        return jsonify({"error": "openweathermap_error", "details": str(err)}), err.response.status_code
    except requests.RequestException as err:
        return jsonify({"error": "network_error", "details": str(err)}), 503


@weather_bp.get("/marseille/raw")
def get_marseille_weather_raw():
    try:
        return jsonify(_fetch_marseille_weather_raw())
    except RuntimeError as err:
        return jsonify({"error": "missing_config", "details": str(err)}), 500
    except requests.HTTPError as err:
        return jsonify({"error": "openweathermap_error", "details": str(err)}), err.response.status_code
    except requests.RequestException as err:
        return jsonify({"error": "network_error", "details": str(err)}), 503


@weather_bp.get("/actual")
def get_actual_weather():
    # Alias for Marseille current weather (supports ?raw=1)
    return get_marseille_weather()


@weather_bp.get("/marseille/text")
def get_marseille_weather_text():
    try:
        data = _fetch_marseille_weather()
        summary = (
            f"{data.get('city')}: {data.get('description')} | "
            f"{data.get('temperature')}°C (ressenti {data.get('feels_like')}°C), "
            f"humidité {data.get('humidity')}%, vent {data.get('wind_speed')} m/s"
        )
        return summary
    except requests.HTTPError as err:
        return f"openweathermap_error: {err}", err.response.status_code
    except requests.RequestException as err:
        return f"network_error: {err}", 503
