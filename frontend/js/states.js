const API_URL = 'http://127.0.0.1:5000';

const mensaje = document.getElementById('mensaje');
const statesList = document.getElementById('states-list');
const addStateLink = document.getElementById('add-state-link');

let usuarioActual = null;

function mostrarMensaje(texto, tipo = 'error') {
  mensaje.textContent = texto;
  mensaje.className = 'mensaje ' + tipo;
}

function limpiarMensaje() {
  mensaje.textContent = '';
  mensaje.className = 'mensaje';
}

function renderEstados(estados) {
  statesList.innerHTML = '';

  if (estados.length === 0) {
    statesList.textContent = 'No hay estados para mostrar.';
    return;
  }

  estados.forEach((e) => {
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
        window.location.href = `edit-state.html?id=${e.id}`;
      });
      card.appendChild(editBtn);

      const deleteBtn = document.createElement('button');
      deleteBtn.textContent = 'Eliminar';
      deleteBtn.className = 'btn-eliminar';
      deleteBtn.addEventListener('click', () => eliminarEstado(e));
      card.appendChild(deleteBtn);
    }

    statesList.appendChild(card);
  });
}

async function eliminarEstado(estado) {
  const confirmar = confirm(`¿Eliminar el estado "${estado.nombre}"?`);
  if (!confirmar) return;

  limpiarMensaje();

  const token = localStorage.getItem('token');

  try {
    const response = await fetch(`${API_URL}/states/${estado.id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (response.status === 204) {
      mostrarMensaje('Estado eliminado correctamente', 'exito');
      await cargarEstados();
      setTimeout(() => limpiarMensaje(), 3000);
      return;
    }

    const data = await response.json();
    mostrarMensaje(data.error || 'Error al eliminar el estado');

  } catch (err) {
    mostrarMensaje('No se pudo conectar con el servidor');
    console.error(err);
  }
}

async function cargarEstados() {
  try {
    const response = await fetch(`${API_URL}/states`);
    if (!response.ok) {
      mostrarMensaje('Error al cargar los estados');
      return;
    }
    const estados = await response.json();
    renderEstados(estados);
  } catch (err) {
    mostrarMensaje('No se pudo conectar con el servidor');
    console.error(err);
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  usuarioActual = await obtenerUsuarioActual();

  if (esAdmin(usuarioActual)) {
    addStateLink.style.display = 'inline-block';
  }

  await cargarEstados();
});