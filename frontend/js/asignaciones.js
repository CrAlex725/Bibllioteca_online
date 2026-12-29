const API_URL = 'http://127.0.0.1:5000';

const mensaje = document.getElementById('mensaje');
const asignacionesList = document.getElementById('asignaciones-list');
const addAsignacionLink = document.getElementById('add-asignacion-link');
const bibliotecaFilter = document.getElementById('biblioteca-filter');

let usuarioActual = null;
let bibliotecasCache = [];

function mostrarMensaje(texto, tipo = 'error') {
    mensaje.textContent = texto;
    mensaje.className = 'mensaje ' + tipo;
}

function limpiarMensaje() {
    mensaje.textContent = '';
    mensaje.className = 'mensaje';
}

function renderAsignaciones(asignaciones) {
    asignacionesList.innerHTML = '';

    if (asignaciones.length === 0) {
        asignacionesList.textContent = 'No hay asignaciones para mostrar';
        return;
    }

    asignaciones.forEach((a) => {
        const card = document.createElement('article');
        card.className = 'book-card';

        const usuario = document.createElement('h3');
        usuario.textContent = a.usuario.name;
        card.appendChild(usuario);

        const rol = document.createElement('p');
        rol.textContent = 'Rol: ' + a.rol.name;
        card.appendChild(rol);

        const biblioteca = document.createElement('p');
        biblioteca.textContent = 'Biblioteca: ' + a.biblioteca.name;
        card.appendChild(biblioteca);

        if (a.is_owner) {
            const ownerBadge = document.createElement('span');
            ownerBadge.className = 'badge badge-disponible';
            ownerBadge.textContent = 'Jefe de biblioteca';
            card.appendChild(ownerBadge);
        }

        if (!a.is_owner && esBibliotecarioOAdmin(usuarioActual)) {
            const editBtn = document.createElement('button');
            editBtn.textContent = 'Editar rol';
            editBtn.className = 'btn-editar';
            editBtn.addEventListener('click', () => {
                window.location.href = `edit-asignacion.html?id=${a.id}`;
            });
            card.appendChild(editBtn);

            const deleteBtn = document.createElement('button');
            deleteBtn.textContent = 'Eliminar';
            deleteBtn.className = 'btn-eliminar';
            deleteBtn.addEventListener('click', () => eliminarAsignacion(a));
            card.appendChild(deleteBtn);
        }

        asignacionesList.appendChild(card)
    });
}

async function eliminarAsignacion(asignacion) {
    const confirmar = confirm(`¿Eliminar la asignacion de "${asignacion.usuario.name}" en "${asignacion.biblioteca.name}"?`);
    if (!confirmar) return;

    limpiarMensaje();

    const token = localStorage.getItem('token');

    try{
        const response = await fetch(`${API_URL}/asignaciones/${asignacion.id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.status === 204) {
            mostrarMensaje('Asignacion Eliminada correctamente', 'exito');
            await cargarAsignaciones();
            setTimeout(() => limpiarMensaje(), 3000);
            return;
        }

        const data = await response.json();
        mostrarMensaje(data.error || 'Error al eliminar la asignación');

    } catch (err) {
        mostrarMensaje('No se pudo conectar con el servidor');
        console.error(err);
    }
}

async function cargarBibliotecas() {
  const token = localStorage.getItem('token');

  try {
    const response = await fetch(`${API_URL}/asignaciones`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) return;

    const asignaciones = await response.json();

    const bibliotecasMap = new Map();
    asignaciones.forEach((a) => {
      if (!bibliotecasMap.has(a.biblioteca.id)) {
        bibliotecasMap.set(a.biblioteca.id, a.biblioteca.name);
      }
    });

    bibliotecaFilter.innerHTML = '<option value="">Todas las bibliotecas</option>';
    bibliotecasMap.forEach((nombre, id) => {
      const option = document.createElement('option');
      option.value = id;
      option.textContent = nombre;
      bibliotecaFilter.appendChild(option);
    });

  } catch (err) {
    console.error(err);
  }
}

async function cargarAsignaciones() {
  const token = localStorage.getItem('token');
  if (!token) {
    window.location.href = 'index.html';
    return;
  }

  try {
    const params = new URLSearchParams();
    if (bibliotecaFilter.value) params.append('biblioteca_id', bibliotecaFilter.value);
    const qs = params.toString();
    const url = `${API_URL}/asignaciones${qs ? '?' + qs : ''}`;

    const response = await fetch(url, {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (!response.ok) {
      mostrarMensaje('Error al cargar las asignaciones');
      return;
    }

    const asignaciones = await response.json();
    renderAsignaciones(asignaciones);

  } catch (err) {
    mostrarMensaje('No se pudo conectar con el servidor');
    console.error(err);
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  usuarioActual = await obtenerUsuarioActual();

  if (!esBibliotecarioOAdmin(usuarioActual)) {
    window.location.href = 'dashboard.html';
    return;
  }

  addAsignacionLink.style.display = 'inline-block';

  await cargarBibliotecas();
  await cargarAsignaciones();

  bibliotecaFilter.addEventListener('change', cargarAsignaciones);
});