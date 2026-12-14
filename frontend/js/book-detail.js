// ============================================================
// CONFIGURACIÓN
// ============================================================
const API_URL = 'http://127.0.0.1:5000';

// ============================================================
// REFERENCIAS AL DOM
// ============================================================
const bookDetailContainer = document.getElementById('book-detail');
const mensaje = document.getElementById('mensaje');

const exemplarSection = document.getElementById('exemplars-section');
const exemplarList = document.getElementById('exemplars-list');

const bibliotecaSelect = document.getElementById('biblioteca-select');
const numeroEjemplarInput = document.getElementById('numero-ejemplar-input');
const createExemplarBtn = document.getElementById('create-exemplar-btn');
const showAddExemplarBtn = document.getElementById('show-add-exemplar-btn');
const addExemplarForm = document.getElementById('add-exemplar-form');

// ============================================================
// VARIABLES GLOBALES
// ============================================================
let usuarioActual = null;
let currentLibroId = null;
let estadosCache = null;

// ============================================================
// UTILIDAD: mostrar mensajes
// ============================================================
function mostrarMensaje(texto, tipo = 'error') {
  mensaje.textContent = texto;
  mensaje.className = 'mensaje ' + tipo;
}

function limpiarMensaje() {
  mensaje.textContent = '';
  mensaje.className = 'mensaje';
}

// ============================================================
// RENDERIZAR EL DETALLE
// ============================================================
function renderDetalle(libro) {
  // Vaciar el contenedor antes de meter nada
  bookDetailContainer.innerHTML = '';

  // Título (h2)
  const titulo = document.createElement('h2');
  titulo.textContent = libro.title;
  bookDetailContainer.appendChild(titulo);

  // ISBN
  const pIsbn = document.createElement('p');
  pIsbn.textContent = 'ISBN: ' + libro.isbn;
  bookDetailContainer.appendChild(pIsbn);

  // Año
  const pAnio = document.createElement('p');
  pAnio.textContent = 'Año: ' + (libro.year_publication || 'Desconocido');
  bookDetailContainer.appendChild(pAnio);

  // Clasificación
  const pClasificacion = document.createElement('p');
  pClasificacion.textContent = 'Clasificación: ' + (libro.clasificacion || 'No disponible (inicia sesión para verla)');
  bookDetailContainer.appendChild(pClasificacion);

  // Editorial
  const pEditorial = document.createElement('p');
  pEditorial.textContent = 'Editorial: ' + (libro.editorial ? libro.editorial.nombre : 'No disponible');
  bookDetailContainer.appendChild(pEditorial);

  // Autores (array → string separado por comas)
  const pAutores = document.createElement('p');
  pAutores.textContent = 'Autores: ' + libro.autores.map(a => a.nombre).join(', ');
  bookDetailContainer.appendChild(pAutores);

  // Estado de la información
  const pEstado = document.createElement('p');
  pEstado.textContent = 'Estado: ' + (libro.is_complete ? 'Información completa' : 'Información incompleta');
  bookDetailContainer.appendChild(pEstado);

  // Botón editar (solo admin)
  if (esAdmin(usuarioActual)) {
    const editBtn = document.createElement('button');
    editBtn.textContent = 'Editar libro';
    editBtn.className = 'btn-editar';
    editBtn.addEventListener('click', () => {
      window.location.href = `edit-book.html?isbn=${libro.isbn}`;
    });
    bookDetailContainer.appendChild(editBtn);
  }

  // Botón eliminar (solo admin)
  if (esAdmin(usuarioActual)) {
    const deleteBtn = document.createElement('button');
    deleteBtn.textContent = 'Eliminar libro';
    deleteBtn.className = 'btn-eliminar';
    deleteBtn.addEventListener('click', async () => {
      const confirmar = confirm(`¿Eliminar "${libro.title}"? Esta acción no se puede deshacer.`);
      if (!confirmar) return;
      await eliminarLibroDesdeDetalle(libro.isbn);
    });
    bookDetailContainer.appendChild(deleteBtn);
  }

}

// ============================================================
// CARGAR EL DETALLE (async)
// ============================================================
async function cargarDetalle() {
  // 1. Leer ISBN de la URL
  const params = new URLSearchParams(window.location.search);
  const isbn = params.get('isbn');

  // 2. Si no hay ISBN, error y salir
  if (!isbn) {
    mostrarMensaje('Falta el ISBN en la URL');
    return;
  }

  limpiarMensaje();

  // 3. Leer token (puede ser null si no está logueado)
  const token = localStorage.getItem('token');

  try {
    // 4. Fetch al backend
    const headers = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_URL}/books/${isbn}`, { headers });
    const data = await response.json();

    // 5. Si error, mostrar mensaje y salir
    if (!response.ok) {
      mostrarMensaje(data.error || 'Error al cargar el libro');
      return;
    }

    // 6. Renderizar
    renderDetalle(data);
    currentLibroId = data.id;
    await cargarEjemplares(data.id);

  } catch (err) {
    mostrarMensaje('No se pudo conectar con el servidor');
    console.error(err);
  }
}

// ============================================================
// ELIMINAR LIBRO
// ============================================================
async function eliminarLibroDesdeDetalle(isbn) {
  const token = localStorage.getItem('token');
  try {
    const response = await fetch(`${API_URL}/books/${isbn}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (response.status === 204) {
      window.location.href = 'books.html';
      return;
    }

    const data = await response.json();
    mostrarMensaje(data.error || 'Error al eliminar el libro');
  } catch (err) {
    mostrarMensaje('No se pudo conectar al servidor');
    console.error(err);
  }
}

async function cargarEjemplares(libroId) {
  const token = localStorage.getItem('token');
  if (!token) return;

  try {
    const response = await fetch(`${API_URL}/exemplars?libro_id=${libroId}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (!response.ok) return;

    const ejemplares = await response.json();
    renderEjemplares(ejemplares);

  } catch (err) {
    console.error(err);
  }
}

function renderEjemplares(ejemplares) {
  exemplarList.innerHTML= '';

  if (esBibliotecarioOAdmin(usuarioActual)) {
    showAddExemplarBtn.style.display = 'inline-block';
  }

  if (ejemplares.length === 0) {
    exemplarList.textContent = 'Este libro no tiene ejemplares.';
    exemplarSection.style.display = 'block';
    return;
  }

  ejemplares.forEach((ej) => {
    const row = document.createElement('div');
    row.className = 'exemplar-row';

    const info = document.createElement('span');
    info.textContent = `${ej.biblioteca.name} - Ejemplar #${ej.numero_ejemplar} (${ej.estado.nombre})`;
    row.appendChild(info);

    if (esBibliotecarioOAdmin(usuarioActual)) {
      const estadoBtn = document.createElement('button');
      estadoBtn.textContent = 'Cambiar estado';
      estadoBtn.className = 'btn-estado';
      estadoBtn.addEventListener('click', () => abrirCambioEstado(ej, row));
      row.appendChild(estadoBtn);

      const bajaBtn = document.createElement('button');
      bajaBtn.textContent = 'De baja';
      bajaBtn.className= 'btn-eliminar';
      bajaBtn.addEventListener('click' , ()=> darDeBaja(ej));
      row.appendChild(bajaBtn);
    }

    exemplarList.appendChild(row);
  });

  exemplarSection.style.display = 'block';
}

async function abrirCambioEstado(ejemplar, row) {
  limpiarMensaje();

  const estados = await cargarEstados();
  if (estados.length === 0) {
    mostrarMensaje('No se pudieron cargar los estados');
    return;
  }

  const existingSelect = row.querySelector('.estado-select-inline');
  if (existingSelect) {
    existingSelect.remove();
    return;
  }

  const select = document.createElement('select');
  select.className = 'estado-select-inline';
  estados.forEach((e) => {
    const option = document.createElement('option');
    option.value = e.id;
    option.textContent = e.nombre;
    if (e.id === ejemplar.estado.id) option.selected = true;
    select.appendChild(option);
  });

  const confirmBtn = document.createElement('button');
  confirmBtn.textContent = 'Guardar';
  confirmBtn.className = 'btn-estado';
  confirmBtn.addEventListener('click', () => guardarEstado(ejemplar, select.value));

  row.appendChild(select);
  row.appendChild(confirmBtn);
}

async function guardarEstado(ejemplar, estadoId) {
  limpiarMensaje();

  const token = localStorage.getItem('token');

  try {
    const response = await fetch(`${API_URL}/exemplars/${ejemplar.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ estado_id: parseInt(estadoId, 10) })
    });

    const data = await response.json();

    if (!response.ok) {
      mostrarMensaje(data.error || 'Error al cambiar el estado');
      return;
    }

    mostrarMensaje('Estado actualizado correctamente', 'existo');
    await cargarEjemplares(currentLibroId);

  } catch (err) {
    mostrarMensaje('No se pudo conectar con el servidor');
    console.error(err);
  }
}

async function darDeBaja(ejemplar) {
  const confirmar = confirm(`¿Dar de baja el ejemplar #${ejemplar.numero_ejemplar} de ${ejemplar.biblioteca.name}?`);
  if (!confirmar) return;

  limpiarMensaje();

  const token = localStorage.getItem('token');

  try {
    const response = await fetch(`${API_URL}/exemplars/${ejemplar.id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (response.status === 204) {
      mostrarMensaje('Ejemplar dado de baja correctamente', 'exito');
      await cargarEjemplares(currentLibroId);
      return;
    }

    const data = await response.json();
    mostrarMensaje(data.error || 'Error al dar de baja el ejemplar');

  } catch (err) {
    mostrarMensaje('No se pudo conectar con el servidor');
    console.error(err);
  }
}

async function cargarBibliotecas() {
  const token = localStorage.getItem('token');
  const esAdminUser = esAdmin(usuarioActual);
  const url = esAdminUser ? `${API_URL}/libraries` : `${API_URL}/libraries/mine`

  try {
    const response = await fetch(url, {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (!response.ok) {
      bibliotecaSelect.innerHTML = '<option value="">No se pudieron cargar las bibliotecas</option>';
      return;
    }

    const bibliotecas = await response.json();

    if (bibliotecas.length === 0) {
      bibliotecaSelect.innerHTML = '<option value="">No hay bibliotecas disponibles</option>';
      return;
    }

    bibliotecaSelect.innerHTML = '<option value="">Selecciona una biblioteca</option>';
    bibliotecas.forEach((b) => {
      const option = document.createElement('option');
      option.value = b.id;
      option.textContent = b.name || b.biblioteca;
      bibliotecaSelect.appendChild(option);
    });

  } catch (err) {
    bibliotecaSelect.innerHTML = '<option value="">Error al cargar bibliotecas</option>';
    console.error(err);
  }
}

async function cargarEstados() {
  if (estadosCache) return estadosCache;

  try {
    const response = await fetch(`${API_URL}/states`);
    if (!response.ok) return [];
    estadosCache = await response.json();
    return estadosCache;
  } catch (err) {
    console.error(err);
    return [];
  }
}

async function mostrarFormularioAgregar() {
  showAddExemplarBtn.style.display = 'none';
  addExemplarForm.style.display = 'block';
  await cargarBibliotecas();
}

async function crearEjemplar() {
  limpiarMensaje();

  const bibliotecaId = bibliotecaSelect.value;
  const numeroEjemplar = numeroEjemplarInput.value.trim();

  if (!bibliotecaId) {
    mostrarMensaje('Selecciona una biblioteca');
    return;
  }

  if (!currentLibroId) {
    mostrarMensaje('No se ha cargado el libro');
    return;
  }

  const body = {
    biblioteca_id: parseInt(bibliotecaId, 10),
    libro_id: currentLibroId
  };
  if (numeroEjemplar) body.numero_ejemplar = parseInt(numeroEjemplar, 10);

  const token = localStorage.getItem('token');

  try {
    const response = await fetch(`${API_URL}/exemplars`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(body)
    });

    const data = await response.json();

    if (!response.ok) {
      mostrarMensaje(data.error || 'Error al crear el ejemplar');
      return;
    }

    mostrarMensaje('Ejemplar creado correctamente', 'exito');
    addExemplarForm.style.display = 'none';
    showAddExemplarBtn.style.display = 'inline-block';
    numeroEjemplarInput.value = '';

    await cargarEjemplares(currentLibroId);

  } catch (err) {
    mostrarMensaje('No se pudo conectar con el servidor');
    console.error(err);
  }
}

// ============================================================
// INICIALIZACIÓN
// ============================================================
document.addEventListener('DOMContentLoaded', async () => {
  usuarioActual = await obtenerUsuarioActual();
  showAddExemplarBtn.addEventListener('click', mostrarFormularioAgregar);
  createExemplarBtn.addEventListener('click', crearEjemplar);
  cargarDetalle();
});