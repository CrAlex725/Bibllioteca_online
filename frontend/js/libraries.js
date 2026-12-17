const API_URL = 'http://127.0.0.1:5000';

const mensaje = document.getElementById('mensaje');
const allLibrariesContainer = document.getElementById('all-libraries');
const myLibrariesContainer = document.getElementById('my-libraries');
const mineSection = document.getElementById('mine-section');

let usuarioActual = null;

function mostrarMensaje(texto, tipo = 'error') {
  mensaje.textContent = texto;
  mensaje.className = 'mensaje ' + tipo;
}

function limpiarMensaje() {
  mensaje.textContent = '';
  mensaje.className = 'mensaje';
}

function renderBibliotecas(bibliotecas, container) {
  container.innerHTML = '';

  if (bibliotecas.length === 0) {
    container.textContent = 'No hay bibliotecas para mostrar.';
    return;
  }

  bibliotecas.forEach((b) => {
    const card = document.createElement('article');
    card.className = 'book-card';

    const nombre = document.createElement('h3');
    nombre.textContent = b.name || b.biblioteca;
    card.appendChild(nombre);

    const direccion = document.createElement('p');
    direccion.textContent = 'Dirección: ' + (b.address || b.direccion || '—');
    card.appendChild(direccion);

    const telefono = document.createElement('p');
    telefono.textContent = 'Teléfono: ' + (b.phone || b.telefono || '—');
    card.appendChild(telefono);

    const email = document.createElement('p');
    email.textContent = 'Email: ' + (b.email || b.correo || '—');
    card.appendChild(email);

    const publica = document.createElement('span');
    publica.className = 'badge ' + (b.es_publica ? 'badge-disponible' : 'badge-no-disponible');
    publica.textContent = b.es_publica ? 'Pública' : 'Privada';
    card.appendChild(publica);

    container.appendChild(card);
  });
}

async function cargarTodas() {
  try {
    const response = await fetch(`${API_URL}/libraries`);
    if (!response.ok) {
      mostrarMensaje('Error al cargar las bibliotecas');
      return;
    }
    const bibliotecas = await response.json();
    renderBibliotecas(bibliotecas, allLibrariesContainer);
  } catch (err) {
    mostrarMensaje('No se pudo conectar con el servidor');
    console.error(err);
  }
}

async function cargarMias() {
  const token = localStorage.getItem('token');
  if (!token) return;

  try {
    const response = await fetch(`${API_URL}/libraries/mine`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) return;

    const bibliotecas = await response.json();
    renderBibliotecas(bibliotecas, myLibrariesContainer);
    mineSection.style.display = 'block';
  } catch (err) {
    console.error(err);
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  usuarioActual = await obtenerUsuarioActual();

  const token = localStorage.getItem('token');
  if (token) {
    document.getElementById('add-library-link').style.display = 'inline-block';
  }

  await cargarTodas();
  await cargarMias();
});