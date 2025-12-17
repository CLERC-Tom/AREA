from flask import Blueprint, jsonify, request, session
from datetime import datetime, timedelta, timezone
import sys
import os
import threading
import time
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from supabase_info import supabase
from workflow import trigger_workflow_by_id, get_all_workflows

timer_bp = Blueprint("timer", __name__, url_prefix="/timer")


@timer_bp.get("/current-time")
def get_current_time():
    """Get current server time for testing"""
    now = datetime.now()
    return jsonify({
        "ok": True,
        "hour": now.hour,
        "minute": now.minute,
        "time": now.strftime("%H:%M"),
        "full_datetime": now.isoformat()
    }), 200


@timer_bp.get("/info")
def get_timer_info():
    """Get information about timer service"""
    return jsonify({
        "ok": True,
        "service": "Timer",
        "description": "Set timer for workflow",
        "route": "/timer/set-timer",
        "parameters": {
            "hour": "0-23",
            "minute": "0-59"
        },
        "example": {
            "hour": 14,
            "minute": 50
        }
    }), 200


def _store_timer(workflow_id, hour, minute):
    workflow_result = supabase.table("Workflows").select("*").eq("id", workflow_id).execute()
    if not workflow_result.data:
        return {"ok": False, "error": "Workflow not found"}, 404

    workflow = workflow_result.data[0]
    actions = workflow.get("actions") or []
    hour_int = int(hour)
    minute_int = int(minute)
    timer_exists = False
    for action in actions:
        if action.get("route") == "/timer/set-timer":
            action["parameters"] = {"hour": hour_int, "minute": minute_int}
            timer_exists = True
            break
    if not timer_exists:
        actions.append({
            "name": "Timer",
            "description": "Execute workflow at specific time",
            "route": "/timer/set-timer",
            "parameters": {"hour": hour_int, "minute": minute_int}
        })
    supabase.table("Workflows").update({"actions": actions}).eq("id", workflow_id).execute()

    target_time = f"{hour_int:02d}:{minute_int:02d}"
    return {
        "ok": True,
        "success": True,
        "message": f"Timer set for workflow {workflow_id} at {target_time}",
        "target_time": target_time,
        "workflow_id": workflow_id,
        "hour": hour_int,
        "minute": minute_int
    }, 200


@timer_bp.route("/set-timer", methods=["POST"])
@timer_bp.route("/create", methods=["POST"])
def set_timer():
    """Create or update a timer for a workflow"""
    try:
        data = request.get_json() or {}
        workflow_id = data.get("workflow_id")
        hour = data.get("hour")
        minute = data.get("minute")

        if workflow_id is None or hour is None or minute is None:
            return jsonify({"ok": False, "error": "Missing workflow_id, hour or minute"}), 400

        payload, status = _store_timer(workflow_id, hour, minute)
        return jsonify(payload), status

    except Exception as e:
        print(f"❌ Timer set error: {e}")
        return jsonify({"ok": False, "error": str(e)}), 500


@timer_bp.get("/list")
def list_timers():
    """List all workflows with timers"""
    try:
        workflows_result = supabase.table("Workflows").select("*").execute()

        timers = []
        for workflow in workflows_result.data or []:
            for action in (workflow.get("actions") or []):
                if action.get("route") == "/timer/set-timer":
                    params = action.get("parameters", {})
                    timers.append({
                        "workflow_id": workflow.get("id"),
                        "workflow_name": workflow.get("name"),
                        "hour": params.get("hour"),
                        "minute": params.get("minute"),
                        "is_active": workflow.get("is_active")
                    })

        return jsonify({"ok": True, "timers": timers}), 200

    except Exception as e:
        print(f"❌ Timer list error: {e}")
        return jsonify({"ok": False, "error": str(e)}), 500


_MONITOR_LOCK = threading.Lock()
_MONITOR_STARTED = False
_POLL_INTERVAL_SECONDS = 30


@timer_bp.route('/available-workflows', methods=['GET'])
def list_available_workflows():
    if "user" not in session:
        return jsonify({"error": "User not authenticated"}), 401
    try:
        workflows = get_all_workflows()
        # Filtrer pour ne garder que les champs nécessaires
        workflows_list = [
            {
                "id": wf.get("id"),
                "name": wf.get("name"),
                "description": wf.get("description")
            }
            for wf in workflows
        ]
        return jsonify({"workflows": workflows_list}), 200
    except Exception as exc:
        print(f"Timer: failed to list workflows -> {exc}")
        return jsonify({"error": "Unable to load workflows"}), 500


@timer_bp.route('/create', methods=['POST'])
def create_timer():
    if "user" not in session:
        return jsonify({"error": "User not authenticated"}), 401

    payload = request.get_json(silent=True) or {}
    workflow_id = payload.get("workflow_id")
    hour = payload.get("hour")
    minute = payload.get("minute")

    if not workflow_id:
        return jsonify({"error": "Missing workflow_id"}), 400
    if not isinstance(hour, int) or not isinstance(minute, int) or not (0 <= hour <= 23) or not (0 <= minute <= 59):
        return jsonify({"error": "Provide hour (0-23) and minute (0-59)"}), 400

    try:
        workflow_check = (
            supabase.table("Workflows")
            .select("id")
            .eq("id", workflow_id)
            .eq("user_id", session["user"]["id"])
            .execute()
        )
        if not workflow_check.data:
            return jsonify({"error": "Workflow not found"}), 404

        now_utc = datetime.now(timezone.utc)
        target_time = now_utc.replace(hour=hour, minute=minute, second=0, microsecond=0)
        if target_time <= now_utc:
            target_time += timedelta(days=1)

        record = {
            "user_id": session["user"]["id"],
            "workflow_id": workflow_id,
            "target_time": target_time.isoformat(),
            "processed": False,
            "created_at": now_utc.isoformat()
        }
        supabase.table("Timers").insert(record).execute()
        return jsonify({"success": True, "target_time": record["target_time"]}), 201
    except Exception as exc:
        print(f"Timer: failed to create timer -> {exc}")
        return jsonify({"error": "Unable to create timer"}), 500


def start_timer_worker():
    global _MONITOR_STARTED
    with _MONITOR_LOCK:
        if _MONITOR_STARTED:
            return
        threading.Thread(target=_monitor_loop, daemon=True).start()
        _MONITOR_STARTED = True
        print("Timer: worker started")


def _monitor_loop():
    while True:
        try:
            _process_due_timers()
        except Exception as exc:
            print(f"Timer: processing error -> {exc}")
        time.sleep(_POLL_INTERVAL_SECONDS)


def _process_due_timers():
    """Vérifie les workflows avec des actions timer et les déclenche au bon moment"""
    try:
        # Récupérer tous les workflows actifs
        response = supabase.table("Workflows").select("*").eq("is_active", True).execute()
        workflows = response.data or []
    except Exception as exc:
        print(f"Timer: failed to fetch workflows -> {exc}")
        return

    now = datetime.now()
    current_hour = now.hour
    current_minute = now.minute

    for workflow in workflows:
        actions = workflow.get("actions") or []

        # Chercher une action timer dans ce workflow
        for action in actions:
            if action.get("route") == "/timer/set-timer":
                params = action.get("parameters", {})
                target_hour = params.get("hour")
                target_minute = params.get("minute")

                if target_hour is None or target_minute is None:
                    continue

                # Vérifier si c'est l'heure de déclencher
                if current_hour == target_hour and current_minute == target_minute:
                    workflow_id = workflow.get("id")
                    user_id = workflow.get("user_id")

                    # Vérifier si on n'a pas déjà déclenché dans la dernière minute
                    last_triggered = action.get("last_triggered_at")
                    if last_triggered:
                        try:
                            last_triggered_dt = datetime.fromisoformat(last_triggered.replace("Z", ""))
                            # Si on a déjà déclenché dans les 60 dernières secondes, on skip
                            if (now - last_triggered_dt).total_seconds() < 60:
                                continue
                        except:
                            pass

                    print(f"⏰ Timer: Triggering workflow {workflow.get('name')} (ID: {workflow_id}) at {current_hour:02d}:{current_minute:02d}")
                    triggered = trigger_workflow_by_id(workflow_id, user_id)

                    if triggered:
                        # Mettre à jour le last_triggered_at pour éviter les doublons
                        action["last_triggered_at"] = now.isoformat()
                        try:
                            supabase.table("Workflows").update({"actions": actions}).eq("id", workflow_id).execute()
                        except Exception as exc:
                            print(f"Timer: failed to update workflow {workflow_id} -> {exc}")
