// ============================================================
// CONFIGURACIÓN
// ============================================================
const API_URL_BOOKS = 'http://127.0.0.1:5000';

// ============================================================
// ESTADO
// ============================================================
let currentPage = 1;
let currentSearch = '';
let currentEditorialId = '';
let isLoading = false;
let hasMore = true;

let usuarioActual = null;

// ============================================================
// REFERENCIAS AL DOM
// ============================================================
const searchInput = document.getElementById('search-input');
const editorialSelect = document.getElementById('editorial-select');
const booksContainer = document.getElementById('books-container');
const loadMoreBtn = document.getElementById('load-more-btn');
const mensaje = document.getElementById('mensaje');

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
// 1. Cargar editoriales en el <select>
// ============================================================
async function cargarEditoriales() {
  try {
    const response = await fetch(`${API_URL_BOOKS}/editorials`);
    const editoriales = await response.json();

    editoriales.forEach((ed) => {
      const option = document.createElement('option');
      option.value = ed.id;
      option.textContent = ed.nombre;
      editorialSelect.appendChild(option);
    });
  } catch (err) {
    console.error('Error cargando editoriales:', err);
  }
}

// ============================================================
// 2. Renderizar tarjetas
// ============================================================
function renderBooks(items, append) {
  if (!append) {
    booksContainer.innerHTML = '';
  }

  items.forEach((libro) => {
    const card = document.createElement('article');
    card.className = 'book-card';
    card.addEventListener('click', () => {
      window.location.href = `book-detail.html?isbn=${libro.isbn}`;
    })

    const titulo = document.createElement('h3');
    titulo.textContent = libro.title;
    card.appendChild(titulo);

    const autores = document.createElement('p');
    autores.textContent = libro.autores.map((a) => a.nombre).join(', ');
    card.appendChild(autores);

    const anio = document.createElement('p');
    anio.textContent = libro.year_publication || 'Año desconocido';
    card.appendChild(anio);

    const badge = document.createElement('span');
    badge.className = 'badge ' + (libro.disponible ? 'badge-disponible' : 'badge-no-disponible');
    badge.textContent = libro.disponible ? 'Disponible' : 'No disponible';
    card.appendChild(badge);

    
    if (esAdmin(usuarioActual)) {
      const editBtn = document.createElement('button');
      editBtn.textContent = 'Editar';
      editBtn.className = 'btn-editar';
      editBtn.addEventListener('click', (e) => {
        e.stopPropagation();  // evita que se dispare el clic de la tarjeta
        window.location.href = `edit-book.html?isbn=${libro.isbn}`;
      });
      card.appendChild(editBtn);
    }

    if (esAdmin(usuarioActual)) {
      const deleteBtn = document.createElement('button');
      deleteBtn.textContent = 'Eleminar';
      deleteBtn.className = 'btn-eliminar';
      deleteBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const confirmar = confirm(`¿Eliminar "${libro.title}"? Esta accion no se puede deshacer.`);
        if (!confirmar) return;
        await eliminarLibro(libro.isbn);
      });
      card.appendChild(deleteBtn);
    }

    booksContainer.appendChild(card);
  });
}

// ============================================================
// 2.5. Eliminar Libros
// ============================================================
async function eliminarLibro(isbn) {
  const token = localStorage.getItem('token');

  try{
    const response = await fetch(`${API_URL_BOOKS}/books/${isbn}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (response.status === 204) {
      mostrarMensaje('Libro eliminado correctamente', 'exito');
      currentPage = 1;
      hasMore = true;
      loadMoreBtn.disabled = false;
      loadMoreBtn.textContent = 'Cargar más';
      fetchBooks(false);
      setTimeout(() => limpiarMensaje(), 3000);
      return;
    }
    
    const data = await response.json();
    mostrarMensaje(data.error || 'Error al eliminar el libro');

  } catch (err){
    mostrarMensaje('No se pudo conectar con el servidor');
    console.error(err);
  }
}

// ============================================================
// 3. Fetch de libros (con filtros y paginación)
// ============================================================
async function fetchBooks(append) {
  if (isLoading) return;
  isLoading = true;
  loadMoreBtn.disabled = true;
  limpiarMensaje();

  try {
    const params = new URLSearchParams();
    params.append('page', currentPage);
    params.append('per_page', 12);
    if (currentSearch) params.append('Titulo', currentSearch);
    if (currentEditorialId) params.append('editorial_id', currentEditorialId);

    const response = await fetch(`${API_URL_BOOKS}/books?${params.toString()}`);
    const data = await response.json();

    if (!response.ok) {
      mostrarMensaje(data.error || 'Error al cargar libros');
      return;
    }

    renderBooks(data.items, append);
    hasMore = data.has_next;

    if (data.items.length === 0 && currentPage === 1) {
      mostrarMensaje('No hay libros con esos filtros');
    }

    if (!hasMore) {
      loadMoreBtn.disabled = true;
      loadMoreBtn.textContent = 'No hay más libros';
    } else {
      loadMoreBtn.disabled = false;
      loadMoreBtn.textContent = 'Cargar más';
    }
  } catch (err) {
    mostrarMensaje('No se pudo conectar con el servidor');
    console.error(err);
  } finally {
    isLoading = false;
  }
}

// ============================================================
// 4. Búsqueda con debounce
// ============================================================
let debounceTimer;
function onSearchInput() {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    currentSearch = searchInput.value.trim();
    currentPage = 1;
    hasMore = true;
    loadMoreBtn.disabled = false;
    loadMoreBtn.textContent = 'Cargar más';
    fetchBooks(false);
  }, 300);
}

// ============================================================
// 5. Cambio de editorial
// ============================================================
function onEditorialChange() {
  currentEditorialId = editorialSelect.value;
  currentPage = 1;
  hasMore = true;
  loadMoreBtn.disabled = false;
  loadMoreBtn.textContent = 'Cargar más';
  fetchBooks(false);
}

// ============================================================
// 6. Cargar más
// ============================================================
function onLoadMore() {
  if (isLoading || !hasMore) return;
  currentPage += 1;
  fetchBooks(true);
}

// ============================================================
// INICIALIZACIÓN
// ============================================================
document.addEventListener('DOMContentLoaded', async () => {
  usuarioActual = await obtenerUsuarioActual();
  cargarEditoriales();
  fetchBooks(false);
  mostrarBotonAgregar();

  searchInput.addEventListener('input', onSearchInput);
  editorialSelect.addEventListener('change', onEditorialChange);
  loadMoreBtn.addEventListener('click', onLoadMore);
});