const API_URL = 'http://127.0.0.1:5000';

const mensaje = document.getElementById('mensaje');
const infoAsignacion = document.getElementById('info-asignacion');
const rolSelect = document.getElementById('rol-select');
const submitBtn = document.getElementById('submit-btn');

let asignacionOriginal = null;

function mostrarMensaje(texto, tipo = 'error') {
  mensaje.textContent = texto;
  mensaje.className = 'mensaje ' + tipo;
}

function limpiarMensaje() {
  mensaje.textContent = '';
  mensaje.className = 'mensaje';
}

async function cargarAsignacion(id) {
  const token = localStorage.getItem('token');

  try {
    const response = await fetch(`${API_URL}/asignaciones/${id}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (!response.ok) {
      mostrarMensaje('Asignación no encontrada');
      return;
    }

    asignacionOriginal = await response.json();

    infoAsignacion.textContent = `Usuario: ${asignacionOriginal.usuario.name} — Biblioteca: ${asignacionOriginal.biblioteca.name} — Rol actual: ${asignacionOriginal.rol.name}`;

  } catch (err) {
    mostrarMensaje('No se pudo conectar con el servidor');
    console.error(err);
  }
}

async function cargarRoles() {
  try {
    const response = await fetch(`${API_URL}/roles`);
    if (!response.ok) return;

    const roles = await response.json();

    rolSelect.innerHTML = '<option value="">Selecciona un rol</option>';
    roles.forEach((r) => {
      if (r.name === 'bibliotecario') return;
      if (asignacionOriginal && r.id === asignacionOriginal.rol.id) return;
      const option = document.createElement('option');
      option.value = r.id;
      option.textContent = r.name;
      rolSelect.appendChild(option);
    });

  } catch (err) {
    console.error(err);
  }
}

async function guardarCambios() {
  limpiarMensaje();

  if (!asignacionOriginal) {
    mostrarMensaje('No se ha cargado ninguna asignación');
    return;
  }

  const rol_id = parseInt(rolSelect.value, 10);

  if (!rol_id) {
    mostrarMensaje('Selecciona un rol');
    return;
  }

  const token = localStorage.getItem('token');

  try {
    const response = await fetch(`${API_URL}/asignaciones/${asignacionOriginal.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ rol_id })
    });

    const data = await response.json();

    if (!response.ok) {
      mostrarMensaje(data.error || 'Error al guardar los cambios');
      return;
    }

    mostrarMensaje('Rol actualizado correctamente, redirigiendo...', 'exito');
    setTimeout(() => window.location.href = 'asignaciones.html', 1000);

  } catch (err) {
    mostrarMensaje('No se pudo conectar con el servidor');
    console.error(err);
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');

  if (!id) {
    mostrarMensaje('Falta el ID en la URL');
    return;
  }

  await cargarAsignacion(id);
  await cargarRoles();

  submitBtn.addEventListener('click', guardarCambios);
});