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
const bookInfo = document.getElementById('book-info');
const loanFields = document.getElementById('loan-fields');
const exemplarSelect = document.getElementById('exemplar-select');
const rutInput = document.getElementById('rut-input');
const diasInput = document.getElementById('dias-input');
const submitBtn = document.getElementById('submit-btn');

// ============================================================
// ESTADO
// ============================================================
let currentLibro = null;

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
// VERIFICAR PERMISOS AL CARGAR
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
    const esAdmin = usuario.is_admin;
    const roles = usuario.roles || [];
    const esBibliotecario = roles.includes('bibliotecario') || roles.includes('asistente');

    if (!esAdmin && !esBibliotecario) {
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
// PASO 1: BUSCAR LIBRO POR ISBN
// ============================================================
async function buscarLibro() {
  limpiarMensaje();
  const isbn = isbnInput.value.trim();

  if (!isbn) {
    mostrarMensaje('Ingresa un ISBN');
    return;
  }

  const token = localStorage.getItem('token');

  try {
    const response = await fetch(`${API_URL}/books/${isbn}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (!response.ok) {
      mostrarMensaje('Libro no encontrado con ese ISBN');
      bookInfo.textContent = '';
      loanFields.style.display = 'none';
      return;
    }

    currentLibro = await response.json();
    bookInfo.textContent = `Libro: ${currentLibro.title} (${currentLibro.isbn})`;

    await cargarEjemplares(currentLibro.id);
    loanFields.style.display = 'block';

  } catch (err) {
    mostrarMensaje('No se pudo conectar con el servidor');
    console.error(err);
  }
}

// ============================================================
// PASO 2: CARGAR EJEMPLARES DISPONIBLES
// ============================================================
async function cargarEjemplares(libroId) {
  exemplarSelect.innerHTML = '<option value="">Cargando...</option>';
  const token = localStorage.getItem('token');

  try {
    const response = await fetch(`${API_URL}/exemplars?libro_id=${libroId}&disponibilidad=true`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (!response.ok) {
      exemplarSelect.innerHTML = '<option value="">Error al cargar ejemplares</option>';
      return;
    }

    const ejemplares = await response.json();

    if (ejemplares.length === 0) {
      exemplarSelect.innerHTML = '<option value="">No hay ejemplares disponibles</option>';
      return;
    }

    exemplarSelect.innerHTML = '<option value="">Selecciona un ejemplar</option>';
    ejemplares.forEach((ex) => {
      const option = document.createElement('option');
      option.value = ex.id;
      option.textContent = `${ex.biblioteca.name} — Ejemplar #${ex.numero_ejemplar}`;
      exemplarSelect.appendChild(option);
    });

  } catch (err) {
    exemplarSelect.innerHTML = '<option value="">Error de conexión</option>';
    console.error(err);
  }
}

// ============================================================
// PASO 3: REGISTRAR PRÉSTAMO
// ============================================================
async function registrarPrestamo() {
  limpiarMensaje();

  const ejemplarId = exemplarSelect.value;
  const rut = rutInput.value.trim();
  const dias = parseInt(diasInput.value, 10);

  if (!ejemplarId) {
    mostrarMensaje('Selecciona un ejemplar');
    return;
  }
  if (!rut) {
    mostrarMensaje('Ingresa el RUT del lector');
    return;
  }
  if (!dias || dias < 1 || dias > 30) {
    mostrarMensaje('Los días deben estar entre 1 y 30');
    return;
  }

  const token = localStorage.getItem('token');

  try {
    const response = await fetch(`${API_URL}/prestamos`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ ejemplar_id: parseInt(ejemplarId, 10), rut, dias })
    });

    const data = await response.json();

    if (!response.ok) {
      mostrarMensaje(data.error || 'Error al registrar el préstamo');
      return;
    }

    mostrarMensaje('Préstamo registrado correctamente', 'exito');
    rutInput.value = '';
    exemplarSelect.value = '';
    await cargarEjemplares(currentLibro.id);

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

  searchBtn.addEventListener('click', buscarLibro);
  submitBtn.addEventListener('click', registrarPrestamo);
});