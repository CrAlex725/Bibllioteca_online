from flask import jsonify, Blueprint
from models import Rol

roles_bp = Blueprint('roles', __name__, url_prefix='/roles')

@roles_bp.route('', methods=['GET'])
def listar_roles():
    """
    Lista todos los roles del sistema.
    No requiere autenticación.
    ---
    responses:
      200:
        description: Lista de roles
    """
    roles = Rol.query.all()
    return jsonify([r.to_dict() for r in roles]), 200