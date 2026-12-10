from flask import jsonify, request, Blueprint
from sqlalchemy.exc import IntegrityError
from models import (Usuario,Libro, Editorial, Autor, Prestamo, Ejemplar)
from helpers import normalizar_isbn
from flask_jwt_extended import jwt_required, get_jwt_identity
from services.openlibrary import buscar_por_isbn
from extensions import db
from datetime import datetime

books_bp = Blueprint('books', __name__, url_prefix='/books')

@books_bp.route('/resolver-isbn/<string:isbn>', methods=['GET'])
@jwt_required()
def consulta_isbn(isbn):
    """
    Obtiene el detalle de un libro por ISBN.
    Si el libro está en la base de datos, lo devuelve.
    Si no, consulta Open Library y devuelve los datos propuestos.
    Si no está en ninguno, devuelve el ISBN para carga manual.
    ---
    security:
      - Bearer: []
    parameters:
      - name: isbn
        in: path
        type: string
        required: true
        description: ISBN del libro (con o sin guiones)
    responses:
      200:
        description: Existencia del libro
      401:
        description: Usuario no existe
      403:
        description: Usuario sin permiso
    """
    user_id = int(get_jwt_identity())
    usuario = Usuario.query.filter_by(id=user_id).first()
    
    if not usuario:
        return jsonify({"error":"El usuario No existe"}), 401
    
    if not usuario.es_admin():
        if not usuario.es_bibliotecario():
            return jsonify({"error":"no tienes permiso para realizar esta accion"}), 403
    
    isbn_normalizado = normalizar_isbn(isbn)
    
    libro = Libro.query.filter_by(isbn=isbn_normalizado).first()
    
    if libro:
        return jsonify({
            "exists": True,
            "source": "db",
            "libro": libro.to_dict()
            }), 200
        
    datos = buscar_por_isbn(isbn_normalizado)
    
    if datos:
        return jsonify({
            "exists": False,
            "source": "open_library",
            "datos_propuestos": datos
        }), 200
    
    return jsonify({
        "exists": False,
        "source": "manual",
        "isbn": isbn_normalizado
        }), 200

@books_bp.route('', methods=['GET'])
def libros():
    """
    Lista todos los libros del catálogo.
    Permite filtrar por título, autor, editorial, categoría y año.
    ---
    parameters:
      - name: Titulo
        in: query
        type: string
        required: false
        description: Filtro parcial por título
      - name: Year
        in: query
        type: integer
        required: false
        description: Año de publicación exacto
    responses:
      200:
        description: Lista de libros
      400:
        description: Año con formato inválido
    """
    titulo = request.args.get('Titulo')
    autor = request.args.get('Autor')
    editorial = request.args.get('Editorial')
    categoria = request.args.get('Categoria')
    anio = request.args.get('Year')
    editorial_id = request.args.get('editorial_id', type=int)
    
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 12, type=int)
    
    query = Libro.query
    
    if titulo:
        query = query.filter(Libro.title.ilike(f'%{titulo}%'))
    
    if editorial:
        query = query.join(Libro.editorial).filter(
            Editorial.nombre.ilike(f'%{editorial}%'))
        
    if editorial_id:
        query = query.filter(Libro.editorial_id == editorial_id)
    
    if autor:
        query = query.filter(Libro.autores.any(
            Autor.nombre.ilike(f'%{autor}%')))
    
    if categoria:
        query = query.filter(Libro.clasificacion.ilike(f'%{categoria}%'))
        
    if anio:
        try:
            query = query.filter(Libro.year_publication == int(anio))
            
        except ValueError:
            return jsonify({'error':'Year Debe ser Numerico'}), 400
    
    if page < 1:
        page = 1
    
    if per_page <1 or per_page > 100:
        per_page = 12
    
    paginacion = query.paginate(page=page, per_page=per_page, error_out=False)
    
    disponibles = {}
    resultado = (
        db.session.query(Ejemplar.libro_id, db.func.count(Ejemplar.id))
        .outerjoin(
            Prestamo,
            db.and_(
                Prestamo.ejemplar_id == Ejemplar.id,
                Prestamo.is_active == True,
            ),
        )
        .filter(Prestamo.id.is_(None))
        .group_by(Ejemplar.libro_id)
        .all()
    )
    for libro_id, count in resultado:
        disponibles[libro_id] = count > 0

    # --- Armar respuesta ---
    items = []
    for libro in paginacion.items:
        d = libro.to_summary()
        d['disponible'] = disponibles.get(libro.id, False)
        items.append(d)

    return jsonify({
        "items": items,
        "total": paginacion.total,
        "page": paginacion.page,
        "per_page": paginacion.per_page,
        "pages": paginacion.pages,
        "has_next": paginacion.has_next,
    }), 200
    
@books_bp.route('', methods=['POST'])
@jwt_required()
def crear_libro():
    """
    Crea un nuevo libro. Requiere autenticación y permisos.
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
            - isbn
            - title
            - editorial
            - autores
          properties:
            isbn:
              type: string
            title:
              type: string
            editorial:
              type: string
            autores:
              type: array
              items:
                type: string
            year:
              type: integer
            clasificacion:
              type: string
            is_complete:
              type: boolean
    responses:
      201:
        description: Libro creado
      400:
        description: Datos inválidos
      401:
        description: Token faltante o usuario inexistente
      403:
        description: Sin permisos para crear libros
      409:
        description: ISBN duplicado o error de integridad
    """
    data = request.get_json(silent=True)
    
    if not data:
        return jsonify({"error":"JSON Invalido o vacío"}), 400

    isbn = data.get('isbn')
    title = data.get('title')
    editorial = data.get('editorial')
    autores = data.get('autores')
    is_complete = data.get('is_complete', True)
    
    if not isinstance(autores, list):
        return jsonify({"error":"autores debe ser una lista"}), 400
    
    if not isbn or not title or not editorial or not autores:
        return jsonify({"error":"Todos los campos mencionados son obligatorios"}), 400
    
    if not isinstance(is_complete, bool):
        return jsonify({"error":"is_complete debe ser booleano"}), 400
    
    user_id = int(get_jwt_identity())
    usuario = Usuario.query.filter_by(id=user_id).first()
    
    if not usuario:
        return jsonify({"error":"El usuario no existe"}), 401
    
    if not usuario.puede_crear_libros():
        return  jsonify({"error":"El Usuario No tiene Permiso para agregar Libros"}), 403
    
    isbn_normalizado = normalizar_isbn(isbn)
    
    if Libro.query.filter_by(isbn=isbn_normalizado).first():
        return jsonify({"error":f"El Libro con isbn: {isbn}, Ya existe"}), 409
    
    try:
        editoriall = Editorial.query.filter(
            db.func.lower(Editorial.nombre) == db.func.lower(editorial)
        ).first()

        if not editoriall:
            editoriall = Editorial(nombre=editorial)
            db.session.add(editoriall)
            db.session.flush()

        autores_obj = []
        nombres_procesados = set()
        
        for nombre in autores:
            if not nombre or nombre.strip() == "":
                continue
            
            clave = nombre.lower().strip()
            if clave in nombres_procesados:
                continue
            
            nombres_procesados.add(clave)
            
            autor = Autor.query.filter(
                db.func.lower(Autor.nombre) == db.func.lower(nombre)
            ).first()
            
            if not autor:
                autor = Autor(nombre=nombre.strip())
                db.session.add(autor)
                db.session.flush()
            
            autores_obj.append(autor)
            
        libro = Libro(
            isbn =isbn_normalizado,
            title=title,
            year_publication=data.get('year'),
            clasificacion=data.get('clasificacion'),
            editorial_id=editoriall.id,
            is_complete=is_complete
        )
        libro.autores = autores_obj
        
        db.session.add(libro)
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return jsonify({"error":"Algo salió mal en la creación del libro"}), 409
    
    return jsonify(libro.to_dict()), 201

@books_bp.route('/<string:isbn>', methods=['GET'])
@jwt_required(optional=True)
def libro_detalle(isbn):
    """
    Obtiene el detalle de un libro por ISBN.
    Si hay token, devuelve la versión completa.
    Si no hay token, devuelve la versión básica.
    ---
    security:
      - Bearer: []
    parameters:
      - name: isbn
        in: path
        type: string
        required: true
        description: ISBN del libro (con o sin guiones)
    responses:
      200:
        description: Detalle del libro
      404:
        description: Libro no encontrado
    """
    isbn_normalizado = normalizar_isbn(isbn)
    libro = Libro.query.filter_by(isbn=isbn_normalizado).first()
    if not libro:
        return jsonify({"error":"libro No encontrado"}), 404
    
    if get_jwt_identity():
        return jsonify(libro.to_dict()), 200

    return jsonify(libro.to_summary()),200

@books_bp.route('/<string:isbn>', methods=['PUT'])
@jwt_required()
def actualizar_libro(isbn):
    """
    Actualiza un libro existente.
    Requiere autenticación y permisos de administrador.
    ---
    security:
      - Bearer: []
    parameters:
      - name: isbn
        in: path
        type: string
        required: true
        description: ISBN del libro (con o sin guiones)
      - name: body
        in: body
        required: true
        schema:
          type: object
          properties:
            title:
              type: string
            year_publication:
              type: integer
            clasificacion:
              type: string
            editorial_id:
              type: integer
            autor_ids:
              type: array
              items:
                type: integer
          description: actualizar libro existente en la db
    responses:
      200:
        description: Actualización exitosa
      400:
        description: Argumento inválido
      401:
        description: Usuario inexistente
      403:
        description: Sin permisos para realizar la acción
      404:
        description: ISBN no encontrado
      409:
        description: Algo salió mal
    """
    data = request.get_json(silent=True)
    
    if not data:
        return jsonify({"error":"JSON Invalido o vacío"}), 400
    
    user_id = int(get_jwt_identity())
    usuario = Usuario.query.filter_by(id=user_id).first()
    
    if not usuario:
        return jsonify({"error":"El usuario No existe"}), 401
    
    if not usuario.es_admin():
        return jsonify({"error":"no tienes permiso para realizar esta accion"}), 403
    
    isbn_normalizado = normalizar_isbn(isbn)
    libro = Libro.query.filter_by(isbn=isbn_normalizado).first()
    
    if not libro:
        return jsonify({"error":f"El libro con isbn: {isbn} NO existe"}),404
    
    if 'title' in data:
        if data['title'].strip() == "":
            return jsonify({"error":"El argumento titulo debe ser valido"}), 400
        libro.title = data['title']
    
    actual_year = datetime.now().year
    
    if 'year_publication' in data:
        try:
            year = int(data['year_publication'])
        except (TypeError, ValueError):
            return jsonify({"error": "El argumento año de publicacion debe ser valido"}), 400

        if year < 1 or year > actual_year:
            return jsonify({"error": "El argumento año de publicacion debe ser valido"}), 400

        libro.year_publication = year
        
    if 'clasificacion' in data:
        if data['clasificacion'].strip() == "":
            return jsonify({"error":"El argumento clasificacion debe ser valido"}), 400
        libro.clasificacion = data['clasificacion']
    
    if 'editorial_id' in data:
        editorial = Editorial.query.filter_by(id=data['editorial_id']).first()
        if not editorial:
            return jsonify({"error":"Editorial No existe"}), 400
        libro.editorial_id = editorial.id
        
    if 'autor_ids' in data:
        if not isinstance(data['autor_ids'], list):
            return jsonify({"error":"autor_ids debe ser una lista"}), 400
        
        autores_obj = []
        for autor_id in data['autor_ids']:
            autor = Autor.query.filter_by(id=autor_id).first()
            if not autor:
                return jsonify({"error":"El Autor NO Existe"}), 400
            autores_obj.append(autor)
        libro.autores = autores_obj
    
    db.session.commit()
    return jsonify(libro.to_dict()), 200
    
@books_bp.route('/<string:isbn>', methods=['DELETE'])
@jwt_required()
def eliminar_libro(isbn):
    """
    Eliminar Libro existente. Requiere autenticación y permiso
    ---
    security:
      - Bearer: []
    parameters:
      - name: ISBN
        in: path
        type: string
        required: true
        description: Isbn del libro (con o sin guiones)
    responses:
      204:
        description: Eliminacion completa
      401:
        description: Usuario Inexistente
      403:
        description: Sin permisos
      404:
        description: Libro No encontrado
      409:
        description: Algo salió mal
    """
    user_id = int(get_jwt_identity())
    usuario = Usuario.query.filter_by(id=user_id).first()
    
    if not usuario:
        return jsonify({"error":"El usuario No existe"}), 401
    
    if not usuario.es_admin():
        return jsonify({"error":"no tienes permiso para realizar esta accion"}), 403
    
    isbn_normalizado = normalizar_isbn(isbn)
    
    libro = Libro.query.filter_by(isbn=isbn_normalizado).first()
    
    if not libro:
        return jsonify({"error":f"El libro con ISBN {isbn} NO existe"}), 404
    try:
        db.session.delete(libro)
        db.session.commit()
        
    except IntegrityError:
        db.session.rollback()
        return jsonify({"error":"Algo salió mal en la eliminación del libro"}), 409
    
    return "", 204

@books_bp.route('/<string:isbn>/complete', methods=['PUT'])
@jwt_required()
def completar_libro(isbn):
    """
    Actualizar el estado del libro. 
    De incompleto a completado
    ---
    security:
      - Bearer: []
    parameters:
      - name: isbn
        in: path
        type: string
        required: true
        description: ISBN del libro a completar
    responses:
      200:
        description: Actualizacion completa
      401:
        description: usuario inexistente
      403:
        description: Sin permisos
      404:
        description: El libro no existe
      409:
        description: El libro ya se completó con anterioridad
    """
    user_id = int(get_jwt_identity())
    usuario = Usuario.query.filter_by(id=user_id).first()
    
    if not usuario:
        return jsonify({"error":"El usuario No existe"}), 401
    
    if not usuario.es_admin():
        return jsonify({"error":"no tienes permiso para realizar esta accion"}), 403
    
    isbn_normalizado = normalizar_isbn(isbn)
    
    libro = Libro.query.filter_by(isbn=isbn_normalizado).first()
    
    if not libro:
        return jsonify({"error":f"El libro con ISBN {isbn} NO existe"}), 404
    
    if libro.is_complete:
        return jsonify({"error":"El libro Ya está completo"}), 409
    
    libro.is_complete = True
    
    db.session.commit()
    
    return jsonify(libro.to_dict()), 200