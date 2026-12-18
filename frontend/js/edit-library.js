const API_URL = 'http://127.0.0.1:5000';

const mensaje = document.getElementById('mensaje');
const nameInput = document.getElementById('name-input');
const addressInput = document.getElementById('address-input');
const phoneInput = document.getElementById('phone-input');
const isPublicInput = document.getElementById('is-public-input');
const submitBtn = document.getElementById('submit-btn');

let bibliotecaOriginal = null;

function mostrarMensaje(texto, tipo = 'error') {
  mensaje.textContent = texto;
  mensaje.className = 'mensaje ' + tipo;
}

function limpiarMensaje() {
  mensaje.textContent = '';
  mensaje.className = 'mensaje';
}

async function cargarBiblioteca(id) {
  const token = localStorage.getItem('token');

  try {
    const response = await fetch(`${API_URL}/libraries/mine`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (!response.ok) {
      mostrarMensaje('Error al cargar las bibliotecas');
      return;
    }

    const bibliotecas = await response.json();
    const biblioteca = bibliotecas.find(b => b.id === parseInt(id, 10));

    if (!biblioteca) {
      mostrarMensaje('Biblioteca no encontrada entre tus bibliotecas');
      return;
    }

    bibliotecaOriginal = biblioteca;

    nameInput.value = bibliotecaOriginal.biblioteca || '';
    addressInput.value = bibliotecaOriginal.direccion || '';
    phoneInput.value = bibliotecaOriginal.telefono || '';
    isPublicInput.checked = bibliotecaOriginal.es_publica || false;

  } catch (err) {
    mostrarMensaje('No se pudo conectar con el servidor');
    console.error(err);
  }
}

function construirBody() {
  const body = {};

  if (nameInput.value.trim() !== (bibliotecaOriginal.biblioteca || '')) {
    body.name = nameInput.value.trim();
  }

  if (addressInput.value.trim() !== (bibliotecaOriginal.direccion || '')) {
    body.address = addressInput.value.trim();
  }

  if (phoneInput.value.trim() !== (bibliotecaOriginal.telefono || '')) {
    body.phone = phoneInput.value.trim();
  }

  if (isPublicInput.checked !== bibliotecaOriginal.es_publica) {
    body.is_public = isPublicInput.checked;
  }

  return body;
}

async function guardarCambios() {
  limpiarMensaje();

  if (!bibliotecaOriginal) {
    mostrarMensaje('No se ha cargado ninguna biblioteca');
    return;
  }

  const body = construirBody();

  if (Object.keys(body).length === 0) {
    mostrarMensaje('No hay cambios para guardar');
    return;
  }

  const token = localStorage.getItem('token');

  try {
    const response = await fetch(`${API_URL}/libraries/${bibliotecaOriginal.id}`, {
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
    setTimeout(() => window.location.href = 'libraries.html', 1000);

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

  await cargarBiblioteca(id);

  submitBtn.addEventListener('click', guardarCambios);
});