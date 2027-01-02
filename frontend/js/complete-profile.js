const API_URL = 'http://127.0.0.1:5000';

const mensaje = document.getElementById('mensaje');
const rutInput = document.getElementById('rut-input');
const phoneInput = document.getElementById('phone-input');
const addressInput = document.getElementById('address-input');
const usernameInput = document.getElementById('username-input');
const passwordInput = document.getElementById('password-input');
const submitBtn = document.getElementById('submit-btn');

let perfilOriginal = null;

function mostrarMensaje(texto, tipo = 'error') {
  mensaje.textContent = texto;
  mensaje.className = 'mensaje ' + tipo;
}

function limpiarMensaje() {
  mensaje.textContent = '';
  mensaje.className = 'mensaje';
}

async function cargarPerfil() {
  const token = localStorage.getItem('token');
  if (!token) {
    window.location.href = 'index.html';
    return;
  }

  try {
    const response = await fetch(`${API_URL}/auth/profile`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (!response.ok) {
      window.location.href = 'index.html';
      return;
    }

    const usuario = await response.json();

    rutInput.value = usuario.rut || '';
    phoneInput.value = usuario.phone || '';
    addressInput.value = usuario.address || '';
    usernameInput.value = usuario.user_name || '';

    perfilOriginal = usuario;

  } catch (err) {
    mostrarMensaje('No se pudo conectar con el servidor');
    console.error(err);
  }
}

async function guardarPerfil() {
  limpiarMensaje();

  const token = localStorage.getItem('token');
  if (!token) {
    window.location.href = 'index.html';
    return;
  }

  if (!perfilOriginal) {
    mostrarMensaje('No se ha cargado el perfil');
    return;
  }

  const body = {};

  if (rutInput.value.trim() !== (perfilOriginal.rut || '')) {
    body.rut = rutInput.value.trim();
  }
  if (phoneInput.value.trim() !== (perfilOriginal.phone || '')) {
    body.phone = phoneInput.value.trim();
  }
  if (addressInput.value.trim() !== (perfilOriginal.address || '')) {
    body.address = addressInput.value.trim();
  }
  if (usernameInput.value.trim() !== (perfilOriginal.user_name || '')) {
    body.username = usernameInput.value.trim();
  }
  if (passwordInput.value.trim()) {
    body.password = passwordInput.value.trim();
  }

  if (Object.keys(body).length === 0) {
    mostrarMensaje('No hay cambios para guardar');
    return;
  }

  try {
    const response = await fetch(`${API_URL}/auth/profile/completer`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(body)
    });

    const data = await response.json();

    if (!response.ok) {
      mostrarMensaje(data.error || 'Error al guardar el perfil');
      return;
    }

    mostrarMensaje('Perfil actualizado correctamente', 'exito');
    passwordInput.value = '';
    perfilOriginal = data;
    setTimeout(() => window.location.href = 'dashboard.html', 1000);

  } catch (err) {
    mostrarMensaje('No se pudo conectar con el servidor');
    console.error(err);
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  await cargarPerfil();
  submitBtn.addEventListener('click', guardarPerfil);
});