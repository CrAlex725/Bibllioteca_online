const API_URL = 'http://127.0.0.1:5000';

const mensaje = document.getElementById('mensaje');
const rutInput = document.getElementById('rut-input');
const bibliotecaSelect = document.getElementById('biblioteca-select');
const rolSelect = document.getElementById('rol-select');
const submitBtn = document.getElementById('submit-btn');

let usuarioActual = null;

function mostrarMensaje(texto, tipo = 'error') {
  mensaje.textContent = texto;
  mensaje.className = 'mensaje ' + tipo;
}

function limpiarMensaje() {
  mensaje.textContent = '';
  mensaje.className = 'mensaje';
}

async function cargarBibliotecas() {
  const token = localStorage.getItem('token');
  const esAdminUser = esAdmin(usuarioActual);
  const url = esAdminUser ? `${API_URL}/asignaciones` : `${API_URL}/libraries/mine`;

  try {
    const response = await fetch(url, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) return;

    const data = await response.json();

    // Si es admin, data son asignaciones; extraer bibliotecas únicas
    // Si es jefe, data son bibliotecas directamente
    let bibliotecas;
    if (esAdminUser) {
      const map = new Map();
      data.forEach((a) => {
        if (!map.has(a.biblioteca.id)) {
          map.set(a.biblioteca.id, a.biblioteca.name);
        }
      });
      bibliotecas = Array.from(map.entries()).map(([id, name]) => ({ id, name }));
    } else {
      bibliotecas = data.map((b) => ({ id: b.id, name: b.biblioteca || b.name }));
    }

    bibliotecaSelect.innerHTML = '<option value="">Selecciona una biblioteca</option>';
    bibliotecas.forEach((b) => {
      const option = document.createElement('option');
      option.value = b.id;
      option.textContent = b.name;
      bibliotecaSelect.appendChild(option);
    });

  } catch (err) {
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
      if (r.name === 'bibliotecario') return; // no se puede asignar
      const option = document.createElement('option');
      option.value = r.id;
      option.textContent = r.name;
      rolSelect.appendChild(option);
    });

  } catch (err) {
    console.error(err);
  }
}

async function crearAsignacion() {
  limpiarMensaje();

  const usuario_rut = parseInt(rutInput.value,10)
  const biblioteca_id = parseInt(bibliotecaSelect.value, 10);
  const rol_id = parseInt(rolSelect.value, 10);

  if (!usuario_rut) {
    mostrarMensaje('Ingresa un RUT válido');
    return;
  }

  if (!biblioteca_id) {
    mostrarMensaje('Selecciona una biblioteca');
    return;
  }

  if (!rol_id) {
    mostrarMensaje('Selecciona un rol');
    return;
  }

  const token = localStorage.getItem('token');

  try {
    const response = await fetch(`${API_URL}/asignaciones`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ usuario_rut, biblioteca_id, rol_id })
    });

    const data = await response.json();

    if (!response.ok) {
      mostrarMensaje(data.error || 'Error al crear la asignación');
      return;
    }

    mostrarMensaje('Asignación creada correctamente, redirigiendo...', 'exito');
    setTimeout(() => window.location.href = 'asignaciones.html', 1000);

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

  await cargarBibliotecas();
  await cargarRoles();

  submitBtn.addEventListener('click', crearAsignacion);
});