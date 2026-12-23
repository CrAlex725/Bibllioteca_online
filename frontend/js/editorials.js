const API_URL = 'http://127.0.0.1:5000';

const mensaje = document.getElementById('mensaje');
const editorialsList = document.getElementById('editorial-list');
const addEditorialLink = document.getElementById('add-editorial-link');

let usuarioActual = null;

function mostrarMensaje(texto, tipo = 'error') {
  mensaje.textContent = texto;
  mensaje.className = 'mensaje ' + tipo;
}

function limpiarMensaje() {
  mensaje.textContent = '';
  mensaje.className = 'mensaje';
}

function renderEditoriales(editoriales) {
  editorialsList.innerHTML = '';

  if (editoriales.length === 0) {
    editorialsList.textContent = 'No hay editoriales para mostrar.';
    return;
  }

  editoriales.forEach((e) => {
    const card = document.createElement('article');
    card.className = 'book-card';

    const nombre = document.createElement('h3');
    nombre.textContent = e.nombre;
    card.appendChild(nombre);

    if (esAdmin(usuarioActual)) {
      const editBtn = document.createElement('button');
      editBtn.textContent = 'Editar';
      editBtn.className = 'btn-editar';
      editBtn.addEventListener('click', () => {
        window.location.href = `edit-editorial.html?id=${e.id}`;
      });
      card.appendChild(editBtn);

      const deleteBtn = document.createElement('button');
      deleteBtn.textContent = 'Eliminar';
      deleteBtn.className = 'btn-eliminar';
      deleteBtn.addEventListener('click', () => eliminarEditorial(e));
      card.appendChild(deleteBtn);
    }

    editorialsList.appendChild(card);
  });
}

async function eliminarEditorial(editorial) {
  const confirmar = confirm(`¿Eliminar la editorial "${editorial.nombre}"?`);
  if (!confirmar) return;

  limpiarMensaje();

  const token = localStorage.getItem('token');

  try {
    const response = await fetch(`${API_URL}/editorials/${editorial.id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (response.status === 204) {
      mostrarMensaje('Editorial eliminada correctamente', 'exito');
      await cargarEditoriales();
      setTimeout(() => limpiarMensaje(), 3000);
      return;
    }

    const data = await response.json();
    mostrarMensaje(data.error || 'Error al eliminar la editorial');

  } catch (err) {
    mostrarMensaje('No se pudo conectar con el servidor');
    console.error(err);
  }
}

async function cargarEditoriales() {
  try {
    const response = await fetch(`${API_URL}/editorials`);
    if (!response.ok) {
      mostrarMensaje('Error al cargar las editoriales');
      return;
    }
    const editoriales = await response.json();
    renderEditoriales(editoriales);
  } catch (err) {
    mostrarMensaje('No se pudo conectar con el servidor');
    console.error(err);
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  usuarioActual = await obtenerUsuarioActual();

  if (esBibliotecarioOAdmin(usuarioActual)) {
    addEditorialLink.style.display = 'inline-block';
  }

  await cargarEditoriales();
});