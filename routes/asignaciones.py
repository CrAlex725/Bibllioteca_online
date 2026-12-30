from flask import jsonify, request, Blueprint
from sqlalchemy.exc import IntegrityError
from models import (Usuario, Asignacion, Biblioteca, Rol)
from flask_jwt_extended import jwt_required, get_jwt_identity
from helpers import normalizar_rut
from extensions import db

asignaciones_bp = Blueprint('asignaciones', __name__, url_prefix='/asignaciones')

@asignaciones_bp.route('', methods=['GET'])
@jwt_required()
def asignaciones():
    """
    Ver asignaciones de usuario
    ---
    security:
      - Bearer: []
    parameters:
      - name: usuario_id
        in: query
        type: integer
        required: false
        description: id del usuario
      - name: biblioteca_id
        in: query
        type: integer
        required: false
        description: id de la biblioteca
      - name: rol_id
        in: query
        type: integer
        required: false
        description: id del rol
      - name: usuario_rut
        in: query
        type: string
        required: false
        description: rut del usuario
      - name: is_owner
        in: query
        type: boolean
        required: false
        description: es jefe de biblioteca
    responses:
      200:
        description: Consulta exitosa
      400:
        description: los valores deben ser enteros
      401:
        description: usuario inexistente
      403:
        description: usuario no tiene permiso
    """
    user_id = int(get_jwt_identity())
    usuario = Usuario.query.filter_by(id=user_id).first()
    
    if not usuario:
        return jsonify({"error":"El usuario no existe"}), 401
    
    query = Asignacion.query
    
    if not usuario.es_admin():
        bibliotecas_gestionadas =[
            a.biblioteca_id for a in usuario.asignaciones
            if a.rol.name.lower() in ["bibliotecario","asistente"]
        ]
        if bibliotecas_gestionadas:
            query = query.filter(Asignacion.biblioteca_id.in_(bibliotecas_gestionadas))
            
        elif usuario.asignaciones:
            query = query.filter(Asignacion.usuario_id == usuario.id)
        
        else:
            return jsonify({"error":"No tienes permiso"}), 403
        
    usuario_id = request.args.get('usuario_id')
    biblioteca_id = request.args.get('biblioteca_id')
    rol_id = request.args.get('rol_id')
    is_owner = request.args.get('is_owner')
    rut = request.args.get('usuario_rut')
    
    if usuario_id:
        try:
            usuario_id = int(usuario_id)
            query = query.filter_by(usuario_id=usuario_id)
        except ValueError:
            return jsonify({"error":"el valor solicitado debe ser entero"}), 400
    
    if rut:
        rut_norm = normalizar_rut(rut)
        query = query.filter(
            Asignacion.usuario.has(
                db.func.replace(db.func.replace(Usuario.rut, '-', ''), '.', '') == rut_norm
            )
        )
    
    if biblioteca_id:
        try:
            biblioteca_id = int(biblioteca_id)
            query = query.filter_by(biblioteca_id=biblioteca_id)
        except ValueError:
            return jsonify({"error":"el valor solicitado debe ser entero"}), 400
        
    if rol_id:
        try:
            rol_id= int(rol_id)
            query = query.filter_by(rol_id=rol_id)
        except ValueError:
            return jsonify({"error":"el valor solicitado debe ser entero"}), 400
    
    if is_owner is not None:
        if is_owner.lower() in ("true","1"):
            query = query.filter(Asignacion.is_owner == True)
        elif is_owner.lower() in ("false","0"):
            query = query.filter(Asignacion.is_owner == False)
        else:
            return jsonify({"error":"is_owner, debe ser true o false"}), 400
    asignaciones = query.order_by(Asignacion.id.asc()).all()
    return jsonify([a.to_dict() for a in asignaciones]), 200

@asignaciones_bp.route('/<int:id>', methods=['GET'])
@jwt_required()
def una_asignacion(id):
    """
    Ver información de asignacion
    ---
    security:
      - Bearer: []
    parameters:
      - name: id
        in: path
        type: integer
        required: true
        description: id de la asignacion
    responses:
      200:
        description: Consulta exitosa
      401:
        description: El usuario no existe
      403:
        description: Usuario sin permiso
      404:
        description: La asignacion no existe
    """
    user_id = int(get_jwt_identity())
    usuario = Usuario.query.filter_by(id=user_id).first()
    
    if not usuario:
        return jsonify({"error":"El usuario No existe"}),401
    
    asignacion = Asignacion.query.filter_by(id=id).first()
    
    if not asignacion:
        return jsonify({"error":"La asignacion No existe"}), 404
    
    if not usuario.es_admin():
        bibliotecas =[
            a.biblioteca_id for a in usuario.asignaciones
            if a.rol.name.lower() in ["bibliotecario","asistente"]
        ]
        
        if asignacion.biblioteca_id in bibliotecas:
            return jsonify(asignacion.to_dict()), 200
        
        if asignacion.usuario_id != usuario.id:
            return jsonify({"error":"No tienes permiso para realizar esta accion"}), 403
    
    return jsonify(asignacion.to_dict()), 200

@asignaciones_bp.route('', methods=['POST'])
@jwt_required()
def crear_asignacion():
    """
    Crear Asignaciones
    Requiere autenticacion Admin o Bibliotecario
    ---
    security:
      - Bearer: []
    parameters:
      - name: body
        in: body
        required: true
        schema:
          type: object
          required:
            - usuario_id
            - biblioteca_id
            - rol_id
          properties:
            usuario_id:
              type: integer
            biblioteca_id:
              type: integer
            rol_id:
              type: integer
        description: Id de datos para asignacion
    responses:
      201:
        description: Creacion Exitosa
      400:
        description: Datos inválidos
      401:
        description: Usuario No encontrado
      403:
        description: Sin permiso para realizar la accion
      409:
        description: Ya existe una asignacion con esos datos
    """
    data = request.get_json(silent=True)
    
    if not data:
        return jsonify({"error":"JSON inválido o vacío"}), 400
    
    usuario_id = data.get('usuario_id')
    rut = data.get('usuario_rut')
    biblioteca_id = data.get('biblioteca_id')
    rol_id = data.get('rol_id')
    
    if not usuario_id and not rut:
        return jsonify({"error": "Debes enviar usuario_id o usuario_rut"}), 400
    
    if None in (biblioteca_id, rol_id):
        return jsonify({"error": "Faltan campos obligatorios: biblioteca_id, rol_id"}), 400
    
    try:
        biblioteca_id = int(biblioteca_id)
        rol_id = int(rol_id)
    except (ValueError, TypeError):
        return jsonify({"error": "Todos los datos deben ser enteros"}), 400
    
    if rut:
        rut_norm = normalizar_rut(rut)
        if not rut_norm:
            return jsonify({"error": "El rut no es válido"}), 400
        usuario_asignacion = Usuario.query.filter(
            db.func.replace(db.func.replace(Usuario.rut, '-', ''), '.', '') == rut_norm
        ).first()
        if not usuario_asignacion:
            return jsonify({"error": "El usuario NO existe"}), 404
        usuario_id = usuario_asignacion.id
    else:
        try:
            usuario_id = int(usuario_id)
        except (ValueError, TypeError):
            return jsonify({"error": "usuario_id debe ser un entero"}), 400
        usuario_asignacion = Usuario.query.filter_by(id=usuario_id).first()
        if not usuario_asignacion:
            return jsonify({"error": "El usuario NO existe"}), 404
    
    user_id = int(get_jwt_identity())
    usuario = Usuario.query.filter_by(id=user_id).first()
    
    if not usuario:
        return jsonify({"error":"El usuario No existe"}), 401
    
    usuario_valido = (
        usuario.es_admin() or 
        usuario.es_jefe_de(biblioteca_id)
        )
    
    if not usuario_valido:
        return jsonify({"error":"No tienes permiso para realizar esta accion"}), 403
    
    biblioteca_asignacion = Biblioteca.query.filter_by(
        id=biblioteca_id
        ).first()
    if not biblioteca_asignacion:
        return jsonify({"error":"La biblioteca NO existe"}), 404
    
    usuario_asignacion = Usuario.query.filter_by(
        id=usuario_id
        ).first()
    if not usuario_asignacion:
        return jsonify({"error":"El usuario NO existe"}), 404
    
    if not biblioteca_asignacion.is_active:
        return jsonify({"error":"La biblioteca NO está activa"}), 409
    
    rol_asignacion = Rol.query.filter_by(
        id=rol_id
        ).first()
    if not rol_asignacion:
        return jsonify({"error":"El rol NO existe"}), 400
    
    if rol_asignacion.name.lower() == "bibliotecario":
        return jsonify({"error":"El rol NO puede ser bibliotecario"}), 403
    
    verificar_asignacion = Asignacion.query.filter_by(
            usuario_id=usuario_id,
            biblioteca_id=biblioteca_id,
        ).first()
    
    if verificar_asignacion:
        return jsonify({"error":"Ya existe una asignacion en esta biblioteca"}), 409
    
    nueva_asignacion = Asignacion(
                usuario_id=usuario_id,
                biblioteca_id=biblioteca_id,
                rol_id=rol_id,
                is_owner=False
            )
    
    try:
        db.session.add(nueva_asignacion)
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return jsonify({"error":"Algo salió mal durante el proceso de asignar"}),409
    
    return jsonify(nueva_asignacion.to_dict()), 201

@asignaciones_bp.route('/<int:id>', methods=['PUT'])
@jwt_required()
def actualizar_asignacion(id):
    """
    Actualizar asignacion
    Requiere Autorizacion de admin o Bibliotecario
    ---
    security:
      - Bearer: []
    parameters:
      - name: id
        in: path
        type: integer
        required: true
        description: ID de la asignacion
      - name: body
        in: body
        required: true
        schema:
          type: object
          properties:
            rol_id:
              type: integer
          description: id del rol a actualizar
    responses:
      200:
        description: Actualizacion Completa
      400:
        description: Datos Inválidos
      401:
        description: El usuario No existe
      403:
        description: Sin permisos para realizar esta accion
      404:
        description: La asignacion no existe
      409:
        description: La asignacion ya tiene ese rol
    """
    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error":"JSON inválido o vacío"}), 400
    
    rol_id = data.get('rol_id')
    
    if not rol_id:
        return jsonify({"error":"Debes asignar un rol a la nueva asignacion"}), 400
    
    try:
        rol_id = int(rol_id)
    except (ValueError, TypeError):
        return jsonify({"error": "El id de rol debe ser enteros"}), 400
    
    user_id = int(get_jwt_identity())
    usuario = Usuario.query.filter_by(id=user_id).first()    
    if not usuario:
        return jsonify({"error":"El usuario No existe"}), 401
    
    asignacion = Asignacion.query.filter_by(
        id=id
    ).first()
    if not asignacion:
        return jsonify({"error":"La asignacion no existe"}), 404
    
    usuario_valido = (
            usuario.es_admin() or 
            usuario.es_jefe_de(asignacion.biblioteca_id)
            )
    if not usuario_valido:
        return jsonify({"error":"No tienes permiso para realizar esta accion"}), 403
    
    if asignacion.is_owner:
        return jsonify({"error":"No puedes modificar la asignación del jefe de la biblioteca"}), 403
    
    rol = Rol.query.filter_by(
        id=rol_id
    ).first()
    if not rol:
        return jsonify({"error":"El rol solicitado No existe"}), 400

    if rol.name.lower() == "bibliotecario":
        return jsonify({"error":f"No puedes cambiar el rol a {rol.name}"}), 403

    if asignacion.rol_id == rol_id:
        return jsonify({"error":f"La asignacion del usuario: {asignacion.usuario.name}, ya tiene el rol {rol.name}"}), 409
    
    asignacion.rol_id = rol_id

    db.session.commit()
    return jsonify(asignacion.to_dict()), 200

@asignaciones_bp.route('/<int:id>', methods=['DELETE'])
@jwt_required()
def eliminar_asignacion(id):
    """
    Eliminar Asignacion
    Requiere Autorizacion de Admin o Biblitecario
    Solo si la asignacion NO es del jefe de biblioteca
    ---
    security:
      - Bearer: []
    parameters:
      - name: id
        in: path
        required: true
        type: integer
        description: Id de la asignacion a eliminar
    responses:
      204:
        description: Eliminación completa
      401:
        description: Usuario inexistente
      403:
        description: Sin permiso para realizar esta accion
      404:
        description: Asignacion No encontrada
      409:
        description: Algo salió mal durante el proceso de eliminación
    """
    user_id = int(get_jwt_identity())
    usuario= Usuario.query.filter_by(id=user_id).first()
    if not usuario:
        return jsonify({"error":"El usuario No existe"}), 401
    
    asignacion = Asignacion.query.filter_by(id=id).first()
    if not asignacion:
        return jsonify({"error":"La asignación NO existe"}), 404
    
    usuario_valido = (
        usuario.es_admin() or 
        usuario.es_jefe_de(asignacion.biblioteca_id)
    )
    
    if not usuario_valido:
        return jsonify({"error":"No Tienes permiso para realizar esta accion"}), 403
    
    if asignacion.is_owner:
        return jsonify({"error":"No se puede eliminar la Asignacion del Jefe"}), 409
    try:        
        db.session.delete(asignacion)
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return jsonify({"error":"Algo salió Mal durante el proceso de eliminacion"}),409
    
    return "", 204