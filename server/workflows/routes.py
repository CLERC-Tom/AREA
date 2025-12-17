from flask import Blueprint, request, jsonify, session
from supabase_info import supabase, SUPABASE_URL, SUPABASE_KEY
from supabase import create_client
import time

workflows = Blueprint("workflows", __name__, url_prefix="/workflows")

def get_current_user():
    """Récupère l'utilisateur actuel depuis la session Flask"""
    try:
        user = session.get('user')
        if not user or not isinstance(user, dict):
            print("❌ Session utilisateur invalide ou inexistante")
            return None

        user_id = user.get('id')
        if not user_id:
            print("❌ ID utilisateur manquant dans la session")
            return None

        access_token = user.get('access_token')
        if access_token:
            try:
                temp_client = create_client(SUPABASE_URL, SUPABASE_KEY)
                temp_client.auth.set_session(access_token, user.get('refresh_token'))
                auth_result = temp_client.auth.get_user()

                if not auth_result.user or auth_result.user.id != user_id:
                    print(f"❌ Token invalide pour l'utilisateur {user_id}")
                    session.clear()
                    return None
            except Exception as e:
                print(f"⚠️ Validation token échouée pour {user_id}: {e}")

        print(f"✅ Utilisateur validé: {user_id}")
        return user
    except Exception as e:
        print(f"❌ Erreur lors de la récupération de l'utilisateur: {e}")
        return None

def verify_workflow_ownership(workflow_id, user_id):
    """Vérifie que le workflow appartient bien à l'utilisateur"""
    try:
        result = supabase.table('Workflows')\
            .select('id')\
            .eq('id', workflow_id)\
            .eq('user_id', user_id)\
            .execute()

        return bool(result.data)
    except Exception as e:
        print(f"❌ Erreur lors de la vérification de propriété du workflow: {e}")
        return False

@workflows.route('/create', methods=['POST'])
def create_workflow():
    """Créer un nouveau workflow"""
    try:
        user = get_current_user()
        if not user:
            return jsonify({"success": False, "error": "Utilisateur non authentifié"}), 401

        data = request.get_json()
        if not data:
            return jsonify({"success": False, "error": "Données manquantes"}), 400

        name = data.get('name')
        description = data.get('description', '')

        # Validation
        if not name or not name.strip():
            return jsonify({"success": False, "error": "Le nom du workflow est requis"}), 400

        workflow_id = int(time.time() * 1000)

        workflow_data = {
            'id': workflow_id,
            'user_id': user['id'],
            'name': name.strip(),
            'description': description.strip() if description else None,
            'is_active': True
        }

        print(f"Tentative d'insertion du workflow: {workflow_data}")

        try:
            result = supabase.table('Workflows').insert(workflow_data).execute()
            print(f"Résultat de l'insertion: {result}")

            if result.data:
                workflow = result.data[0]
                print(f"Workflow créé avec succès: {workflow}")
                return jsonify({
                    "success": True,
                    "workflow": workflow,
                    "message": f"Workflow '{name}' créé avec succès"
                }), 201
            else:
                print("Aucune donnée retournée par l'insertion")
                return jsonify({"success": False, "error": "Erreur lors de la création du workflow"}), 500

        except Exception as e:
            print(f"Erreur lors de l'insertion: {e}")
            return jsonify({"success": False, "error": f"Erreur lors de l'insertion: {str(e)}"}), 500

    except Exception as e:
        print(f"Erreur lors de la création du workflow: {str(e)}")
        return jsonify({"success": False, "error": f"Erreur serveur: {str(e)}"}), 500

@workflows.route('/list', methods=['GET'])
def list_workflows():
    """Récupérer tous les workflows de l'utilisateur actuel"""
    try:
        user = get_current_user()
        if not user:
            return jsonify({"success": False, "error": "Utilisateur non authentifié"}), 401

        result = supabase.table('Workflows')\
            .select('*')\
            .eq('user_id', user['id'])\
            .order('created_at', desc=True)\
            .execute()

        workflows_data = result.data if result.data else []

        return jsonify({
            "success": True,
            "workflows": workflows_data,
            "count": len(workflows_data)
        }), 200

    except Exception as e:
        print(f"Erreur lors de la récupération des workflows: {str(e)}")
        return jsonify({"success": False, "error": f"Erreur serveur: {str(e)}"}), 500

@workflows.route('/list-all', methods=['GET'])
def list_all_workflows():
    """Récupérer tous les workflows"""
    try:
        # user = get_current_user()
        # if not user:
        #     return jsonify({"success": False, "error": "Utilisateur non authentifié"}), 401

        result = supabase.table("Workflows").select("*").order("id", desc=False).execute()

        workflows_data = result.data if result.data else []

        return jsonify({
            "success": True,
            "workflows": workflows_data,
            "count": len(workflows_data)
        }), 200

    except Exception as e:
        print(f"Erreur lors de la récupération des workflows: {str(e)}")
        return jsonify({"success": False, "error": f"Erreur serveur: {str(e)}"}), 500

@workflows.route('/<int:workflow_id>', methods=['GET'])
def get_workflow(workflow_id):
    """Récupérer un workflow spécifique"""
    try:
        user = get_current_user()
        if not user:
            return jsonify({"success": False, "error": "Utilisateur non authentifié"}), 401

        result = supabase.table('Workflows')\
            .select('*')\
            .eq('id', workflow_id)\
            .eq('user_id', user['id'])\
            .execute()

        if not result.data:
            return jsonify({"success": False, "error": "Workflow non trouvé"}), 404

        workflow = result.data[0]

        # Les actions et réactions sont maintenant stockées directement en JSONB
        # Pas besoin de transformation, elles sont déjà au bon format

        return jsonify({
            "success": True,
            "workflow": workflow
        }), 200

    except Exception as e:
        print(f"Erreur lors de la récupération du workflow: {str(e)}")
        return jsonify({"success": False, "error": f"Erreur serveur: {str(e)}"}), 500

@workflows.route('/<int:workflow_id>', methods=['PUT'])
def update_workflow(workflow_id):
    """Mettre à jour un workflow"""
    try:
        user = get_current_user()
        if not user:
            return jsonify({"success": False, "error": "Utilisateur non authentifié"}), 401

        data = request.get_json()
        if not data:
            return jsonify({"success": False, "error": "Données manquantes"}), 400

        workflow_result = supabase.table('Workflows')\
            .select('name')\
            .eq('id', workflow_id)\
            .eq('user_id', user['id'])\
            .execute()

        if not workflow_result.data:
            return jsonify({"success": False, "error": "Workflow non trouvé"}), 404

        update_data = {}
        if 'name' in data and data['name'].strip():
            update_data['name'] = data['name'].strip()
        if 'description' in data:
            update_data['description'] = data['description'].strip() if data['description'] else None

        if not update_data:
            return jsonify({"success": False, "error": "Aucune donnée à mettre à jour"}), 400

        result = supabase.table('Workflows')\
            .update(update_data)\
            .eq('id', workflow_id)\
            .eq('user_id', user['id'])\
            .execute()

        if result.data:
            return jsonify({
                "success": True,
                "workflow": result.data[0],
                "message": "Workflow mis à jour avec succès"
            }), 200
        else:
            return jsonify({"success": False, "error": "Erreur lors de la mise à jour"}), 500

    except Exception as e:
        print(f"Erreur lors de la mise à jour du workflow: {str(e)}")
        return jsonify({"success": False, "error": f"Erreur serveur: {str(e)}"}), 500

@workflows.route('/<int:workflow_id>/toggle', methods=['PUT'])
def toggle_workflow(workflow_id):
    """Activer/désactiver un workflow"""
    try:
        user = get_current_user()
        if not user:
            return jsonify({"success": False, "error": "Utilisateur non authentifié"}), 401

        print(f"Toggle workflow {workflow_id} pour l'utilisateur {user['id']}")

        workflow_result = supabase.table('Workflows')\
            .select('is_active')\
            .eq('id', workflow_id)\
            .eq('user_id', user['id'])\
            .execute()

        print(f"Résultat de la recherche du workflow: {workflow_result}")

        if not workflow_result.data:
            return jsonify({"success": False, "error": "Workflow non trouvé"}), 404

        current_status = workflow_result.data[0]['is_active']
        new_status = not current_status

        print(f"Statut actuel: {current_status}, nouveau statut: {new_status}")

        result = supabase.table('Workflows')\
            .update({'is_active': new_status})\
            .eq('id', workflow_id)\
            .eq('user_id', user['id'])\
            .execute()

        print(f"Résultat de la mise à jour: {result}")

        if result.data:
            return jsonify({
                "success": True,
                "workflow": result.data[0],
                "message": f"Workflow {'activé' if new_status else 'désactivé'}"
            }), 200
        else:
            return jsonify({"success": False, "error": "Erreur lors de la mise à jour"}), 500

    except Exception as e:
        print(f"Erreur lors de la mise à jour du workflow: {str(e)}")
        return jsonify({"success": False, "error": f"Erreur serveur: {str(e)}"}), 500

@workflows.route('/<int:workflow_id>/actions', methods=['PUT'])
def update_workflow_actions(workflow_id):
    """Mettre à jour les actions (trigger) d'un workflow"""
    try:
        user = get_current_user()
        if not user:
            return jsonify({"success": False, "error": "Utilisateur non authentifié"}), 401

        data = request.get_json()
        if not data:
            return jsonify({"success": False, "error": "Données manquantes"}), 400

        # Vérifier que le workflow appartient à l'utilisateur
        workflow_result = supabase.table('Workflows')\
            .select('id')\
            .eq('id', workflow_id)\
            .eq('user_id', user['id'])\
            .execute()

        if not workflow_result.data:
            return jsonify({"success": False, "error": "Workflow non trouvé"}), 404

        # Directement stocker les données en JSONB
        result = supabase.table('Workflows')\
            .update({'actions': data})\
            .eq('id', workflow_id)\
            .eq('user_id', user['id'])\
            .execute()

        if result.data:
            return jsonify({
                "success": True,
                "workflow": result.data[0],
                "message": "Actions du workflow mises à jour avec succès"
            }), 200
        else:
            return jsonify({"success": False, "error": "Erreur lors de la mise à jour"}), 500

    except Exception as e:
        print(f"Erreur lors de la mise à jour des actions du workflow: {str(e)}")
        return jsonify({"success": False, "error": f"Erreur serveur: {str(e)}"}), 500

@workflows.route('/<int:workflow_id>/reactions', methods=['PUT'])
def update_workflow_reactions(workflow_id):
    """Mettre à jour les réactions d'un workflow"""
    try:
        user = get_current_user()
        if not user:
            return jsonify({"success": False, "error": "Utilisateur non authentifié"}), 401

        data = request.get_json()
        # Accepter un tableau vide (cas de suppression de toutes les réactions)
        if data is None:
            return jsonify({"success": False, "error": "Données manquantes"}), 400

        # Vérifier que le workflow appartient à l'utilisateur
        workflow_result = supabase.table('Workflows')\
            .select('id')\
            .eq('id', workflow_id)\
            .eq('user_id', user['id'])\
            .execute()

        if not workflow_result.data:
            return jsonify({"success": False, "error": "Workflow non trouvé"}), 404

        # Les données arrivent déjà sous forme de liste
        # Directement stocker les données en JSONB
        result = supabase.table('Workflows')\
            .update({'reactions': data})\
            .eq('id', workflow_id)\
            .eq('user_id', user['id'])\
            .execute()

        if result.data:
            return jsonify({
                "success": True,
                "workflow": result.data[0],
                "message": "Réactions du workflow mises à jour avec succès"
            }), 200
        else:
            return jsonify({"success": False, "error": "Erreur lors de la mise à jour"}), 500

    except Exception as e:
        print(f"Erreur lors de la mise à jour des réactions du workflow: {str(e)}")
        return jsonify({"success": False, "error": f"Erreur serveur: {str(e)}"}), 500

@workflows.route('/<int:workflow_id>', methods=['DELETE'])
def delete_workflow(workflow_id):
    """Supprimer un workflow"""
    try:
        user = get_current_user()
        if not user:
            return jsonify({"success": False, "error": "Utilisateur non authentifié"}), 401

        workflow_result = supabase.table('Workflows')\
            .select('name')\
            .eq('id', workflow_id)\
            .eq('user_id', user['id'])\
            .execute()

        if not workflow_result.data:
            return jsonify({"success": False, "error": "Workflow non trouvé"}), 404

        workflow_name = workflow_result.data[0]['name']

        result = supabase.table('Workflows')\
            .delete()\
            .eq('id', workflow_id)\
            .eq('user_id', user['id'])\
            .execute()

        return jsonify({
            "success": True,
            "message": f"Workflow '{workflow_name}' supprimé avec succès"
        }), 200

    except Exception as e:
        print(f"Erreur lors de la suppression du workflow: {str(e)}")
        return jsonify({"success": False, "error": f"Erreur serveur: {str(e)}"}), 500
