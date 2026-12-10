const API_URL = 'http://127.0.0.1:5000';

const mensaje = document.getElementById('mensaje');
const isbnDisplay = document.getElementById('isbn-display');
const titleInput = document.getElementById('title-input');
const editorialSelect = document.getElementById('editorial-select');
const autoresSelect = document.getElementById('autores-select');
const yearInput = document.getElementById('year-input');
const clasificacionInput = document.getElementById('clasificacion-input');
const submitBtn = document.getElementById('submit-btn');

let libroOriginal = null;

function mostrarMensaje(texto, tipo = 'error') {
  mensaje.textContent = texto;
  mensaje.className = 'mensaje ' + tipo;
}

function limpiarMensaje() {
  mensaje.textContent = '';
  mensaje.className = 'mensaje';
}

async function cargarEditoriales() {
  const response = await fetch(`${API_URL}/editorials`);
  const editoriales = await response.json();
  editoriales.forEach((ed) => {
    const option = document.createElement('option');
    option.value = ed.id;
    option.textContent = ed.nombre;
    editorialSelect.appendChild(option);
  });
}

async function cargarAutores() {
  const response = await fetch(`${API_URL}/authors`);
  const autores = await response.json();
  autores.forEach((a) => {
    const option = document.createElement('option');
    option.value = a.id;
    option.textContent = a.nombre;
    autoresSelect.appendChild(option);
  });
}

async function cargarLibro(isbn) {
  const token = localStorage.getItem('token');
  const response = await fetch(`${API_URL}/books/${isbn}`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!response.ok) {
    mostrarMensaje('Libro no encontrado');
    return;
  }
  libroOriginal = await response.json();

  isbnDisplay.value = libroOriginal.isbn;
  titleInput.value = libroOriginal.title || '';
  yearInput.value = libroOriginal.year_publication || '';
  clasificacionInput.value = libroOriginal.clasificacion || '';
  editorialSelect.value = libroOriginal.editorial.id;

  const autorIds = libroOriginal.autores.map(a => a.id);
  Array.from(autoresSelect.options).forEach((opt) => {
    opt.selected = autorIds.includes(parseInt(opt.value, 10));
  });
}

function construirBody() {
  const body = {};

  if (titleInput.value.trim() !== (libroOriginal.title || '')) {
    body.title = titleInput.value.trim();
  }

  const nuevoYear = yearInput.value ? parseInt(yearInput.value, 10) : null;
  if (nuevoYear !== libroOriginal.year_publication) {
    body.year_publication = nuevoYear;
  }

  if (clasificacionInput.value.trim() !== (libroOriginal.clasificacion || '')) {
    body.clasificacion = clasificacionInput.value.trim();
  }

  const nuevoEditorialId = parseInt(editorialSelect.value, 10);
  if (nuevoEditorialId !== libroOriginal.editorial.id) {
    body.editorial_id = nuevoEditorialId;
  }

  const nuevosAutorIds = Array.from(autoresSelect.selectedOptions).map(o => parseInt(o.value, 10));
  const originalAutorIds = libroOriginal.autores.map(a => a.id).sort((x, y) => x - y);
  const sortedNuevos = [...nuevosAutorIds].sort((x, y) => x - y);
  if (JSON.stringify(sortedNuevos) !== JSON.stringify(originalAutorIds)) {
    body.autor_ids = nuevosAutorIds;
  }

  return body;
}

async function guardarCambios() {
  limpiarMensaje();

  if (!libroOriginal) {
    mostrarMensaje('No se ha cargado ningún libro');
    return;
  }

  const body = construirBody();

  if (Object.keys(body).length === 0) {
    mostrarMensaje('No hay cambios para guardar');
    return;
  }

  const token = localStorage.getItem('token');

  try {
    const response = await fetch(`${API_URL}/books/${libroOriginal.isbn}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(body)
    });

    const data = await response.json();

    if (!response.ok) {
      mostrarMensaje(data.error || 'Error al guardar los cambios');
      return;
    }

    mostrarMensaje('Cambios guardados correctamente', 'exito');
    setTimeout(() => window.location.href = 'books.html', 1000);

  } catch (err) {
    mostrarMensaje('No se pudo conectar con el servidor');
    console.error(err);
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  const usuario = await obtenerUsuarioActual();
  if (!esAdmin(usuario)) {
    window.location.href = 'books.html';
    return;
  }

  const params = new URLSearchParams(window.location.search);
  const isbn = params.get('isbn');
  if (!isbn) {
    mostrarMensaje('Falta el ISBN en la URL');
    return;
  }

  await cargarEditoriales();
  await cargarAutores();
  await cargarLibro(isbn);

  submitBtn.addEventListener('click', guardarCambios);
});