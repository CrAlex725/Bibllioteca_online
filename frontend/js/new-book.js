// ============================================================
// CONFIGURACIÓN
// ============================================================
const API_URL = 'http://127.0.0.1:5000';

// ============================================================
// REFERENCIAS AL DOM
// ============================================================
const mensaje = document.getElementById('mensaje');
const isbnInput = document.getElementById('isbn-input');
const searchBtn = document.getElementById('search-btn');
const sourceInfo = document.getElementById('source-info');
const bookForm = document.getElementById('book-form');
const titleInput = document.getElementById('title-input');
const editorialInput = document.getElementById('editorial-input');
const autoresInput = document.getElementById('autores-input');
const yearInput = document.getElementById('year-input');
const clasificacionInput = document.getElementById('clasificacion-input');
const isCompleteInput = document.getElementById('is-complete-input');
const submitBtn = document.getElementById('submit-btn');

// ============================================================
// ESTADO
// ============================================================
let currentIsbn = null;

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
// VERIFICAR PERMISOS
// ============================================================
async function verificarPermisos() {
  const token = localStorage.getItem('token');
  if (!token) {
    window.location.href = 'index.html';
    return false;
  }

  try {
    const response = await fetch(`${API_URL}/auth/profile`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (!response.ok) {
      window.location.href = 'index.html';
      return false;
    }

    const usuario = await response.json();
    const roles = usuario.roles || [];
    const puedeCrear = usuario.is_admin || roles.includes('bibliotecario') || roles.includes('asistente');

    if (!puedeCrear) {
      window.location.href = 'books.html';
      return false;
    }

    return true;
  } catch (err) {
    window.location.href = 'index.html';
    return false;
  }
}

// ============================================================
// PASO 1: RESOLVER ISBN
// ============================================================
async function resolverIsbn() {
  limpiarMensaje();

  const isbn = isbnInput.value.trim();
  if (!isbn) {
    mostrarMensaje('Ingresa un ISBN');
    return;
  }

  const token = localStorage.getItem('token');

  try {
    const response = await fetch(`${API_URL}/books/resolver-isbn/${isbn}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    const data = await response.json();

    if (!response.ok) {
      mostrarMensaje(data.error || 'Error al resolver el ISBN');
      return;
    }

    currentIsbn = isbn;

    if (data.source === 'db') {
      // Ya existe en la BD
      sourceInfo.textContent = `Este libro ya existe: "${data.libro.title}" (ISBN: ${data.libro.isbn})`;
      sourceInfo.style.color = '#dc2626';
      bookForm.style.display = 'none';
      return;
    }

    if (data.source === 'open_library') {
      // Pre-rellenar con datos de Open Library
      const d = data.datos_propuestos;
      titleInput.value = d.title || '';
      editorialInput.value = d.editorial || '';
      autoresInput.value = (d.autores || []).join(', ');
      yearInput.value = d.year_publication || '';
      clasificacionInput.value = '';
      sourceInfo.textContent = 'Datos obtenidos de Open Library. Revisa y completa si falta algo.';
      sourceInfo.style.color = '#2563eb';
    } else {
      // source === 'manual'
      titleInput.value = '';
      editorialInput.value = '';
      autoresInput.value = '';
      yearInput.value = '';
      clasificacionInput.value = '';
      sourceInfo.textContent = 'Libro no encontrado en ninguna fuente. Completa los datos manualmente.';
      sourceInfo.style.color = '#555';
    }

    bookForm.style.display = 'block';

  } catch (err) {
    mostrarMensaje('No se pudo conectar con el servidor');
    console.error(err);
  }
}

// ============================================================
// PASO 2: CREAR LIBRO
// ============================================================
async function crearLibro() {
  limpiarMensaje();

  if (!currentIsbn) {
    mostrarMensaje('Primero busca un ISBN');
    return;
  }

  const title = titleInput.value.trim();
  const editorial = editorialInput.value.trim();
  const autoresRaw = autoresInput.value.trim();
  const year = yearInput.value.trim();
  const clasificacion = clasificacionInput.value.trim();
  const is_complete = isCompleteInput.checked;

  if (!title || !editorial || !autoresRaw) {
    mostrarMensaje('Título, editorial y autores son obligatorios');
    return;
  }

  const autores = autoresRaw.split(',').map(a => a.trim()).filter(a => a !== '');
  if (autores.length === 0) {
    mostrarMensaje('Debes ingresar al menos un autor');
    return;
  }

  const body = { isbn: currentIsbn, title, editorial, autores, is_complete };
  if (year) body.year = parseInt(year, 10);
  if (clasificacion) body.clasificacion = clasificacion;

  const token = localStorage.getItem('token');

  try {
    const response = await fetch(`${API_URL}/books`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(body)
    });

    const data = await response.json();

    if (!response.ok) {
      mostrarMensaje(data.error || 'Error al crear el libro');
      return;
    }

    mostrarMensaje('Libro creado correctamente, redirigiendo...', 'exito');
    setTimeout(() => window.location.href = 'books.html', 1000);

  } catch (err) {
    mostrarMensaje('No se pudo conectar con el servidor');
    console.error(err);
  }
}

// ============================================================
// INICIALIZACIÓN
// ============================================================
document.addEventListener('DOMContentLoaded', async () => {
  const ok = await verificarPermisos();
  if (!ok) return;

  searchBtn.addEventListener('click', resolverIsbn);
  submitBtn.addEventListener('click', crearLibro);
});