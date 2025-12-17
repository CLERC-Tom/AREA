from flask import Blueprint, request, jsonify, session
from supabase_info import supabase

database = Blueprint("database", __name__, url_prefix="/database")

@database.route("/services", methods=["GET"])
def get_services():
    try:
        response = supabase.table("Services").select("*").order("id", desc=False).execute()
        if not response.data:
            return jsonify({"error": "No services found"}), 404
        return jsonify(response.data), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500

# ---------- LIRE TOUS LES ENREGISTREMENTS ----------
# @db.route("/table", methods=["GET"])
# def get_all(table):
#     if "user" not in session:
#         return redirect(url_for("auth.login"))

#     try:
#         response = supabase.table(table).select("*").execute()
#         return jsonify(response.data), 200
#     except Exception as e:
#         return jsonify({"error": str(e)}), 400


# # ---------- LIRE UN ENREGISTREMENT PAR ID ----------
# @db.route("/table/id", methods=["GET"])
# def get_one(table, id):
#     if "user" not in session:
#         return redirect(url_for("auth.login"))

#     try:
#         response = supabase.table(table).select("*").eq("id", id).single().execute()
#         return jsonify(response.data), 200
#     except Exception as e:
#         return jsonify({"error": str(e)}), 400


# # ---------- CRÉER UN ENREGISTREMENT ----------
# @db.route("/table", methods=["POST"])
# def create_record(table):
#     if "user" not in session:
#         return redirect(url_for("auth.login"))

#     try:
#         data = request.get_json()
#         response = supabase.table(table).insert(data).execute()
#         return jsonify(response.data), 201
#     except Exception as e:
#         return jsonify({"error": str(e)}), 400


# # ---------- METTRE À JOUR UN ENREGISTREMENT ----------
# @db.route("/table/id", methods=["PUT"])
# def update_record(table, id):
#     if "user" not in session:
#         return redirect(url_for("auth.login"))

#     try:
#         data = request.get_json()
#         response = supabase.table(table).update(data).eq("id", id).execute()
#         return jsonify(response.data), 200
#     except Exception as e:
#         return jsonify({"error": str(e)}), 400


# # ---------- SUPPRIMER UN ENREGISTREMENT ----------
# @db.route("/table/id", methods=["DELETE"])
# def delete_record(table, id):
#     if "user" not in session:
#         return redirect(url_for("auth.login"))

#     try:
#         supabase.table(table).delete().eq("id", id).execute()
#         return jsonify({"message": f"Record {id} deleted"}), 200
#     except Exception as e:
#         return jsonify({"error": str(e)}), 400


# # ---------- RECHERCHE AVANCÉE ----------
# @db.route("/table/search", methods=["POST"])
# def search_records(table):
#     if "user" not in session:
#         return redirect(url_for("auth.login"))

#     """
#     Exemple body JSON :
#     {
#         "filters": [
#             {"column": "status", "operator": "eq", "value": "active"},
#             {"column": "age", "operator": "gte", "value": 18}
#         ]
#     }
#     """
#     try:
#         data = request.get_json()
#         filters = data.get("filters", [])
#         query = supabase.table(table).select("*")

#         for f in filters:
#             col, op, val = f["column"], f["operator"], f["value"]
#             query = getattr(query, op)(col, val)

#         response = query.execute()
#         return jsonify(response.data), 200
#     except Exception as e:
#         return jsonify({"error": str(e)}), 400
