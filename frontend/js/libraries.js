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
    nombre.textContent = b.biblioteca;
    card.appendChild(nombre);

    const direccion = document.createElement('p');
    direccion.textContent = 'Dirección: ' + (b.direccion || '—');
    card.appendChild(direccion);

    const telefono = document.createElement('p');
    telefono.textContent = 'Teléfono: ' + (b.telefono || '—');
    card.appendChild(telefono);

    const email = document.createElement('p');
    email.textContent = 'Email: ' + (b.correo || '—');
    card.appendChild(email);

    const publica = document.createElement('span');
    publica.className = 'badge ' + (b.es_publica ? 'badge-disponible' : 'badge-no-disponible');
    publica.textContent = b.es_publica ? 'Pública' : 'Privada';
    card.appendChild(publica);

    const token = localStorage.getItem('token');
    if (token) {
      const editBtn = document.createElement('button');
      editBtn.textContent = 'Editar';
      editBtn.className = 'btn-editar';
      editBtn.addEventListener('click', () => {
        window.location.href = `edit-library.html?id=${b.id}`;
      });
      card.appendChild(editBtn);

      const deleteBtn = document.createElement('button');
      deleteBtn.textContent = 'Dar de baja';
      deleteBtn.className = 'btn-eliminar';
      deleteBtn.addEventListener('click', () => eliminarBiblioteca(b));
      card.appendChild(deleteBtn);
    }
    container.appendChild(card);
  });
}

async function eliminarBiblioteca(biblioteca) {
  const confirmar = confirm(`¿Dar de baja "${biblioteca.biblioteca}"? Esta acción desactiva la biblioteca.`);
  if (!confirmar) return;

  limpiarMensaje();

  const token = localStorage.getItem('token');

  try {
    const response = await fetch(`${API_URL}/libraries/${biblioteca.id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (response.status === 204) {
      mostrarMensaje('Biblioteca dada de baja correctamente', 'exito');
      await cargarTodas();
      await cargarMias();
      setTimeout(() => limpiarMensaje(), 3000);
      return;
    }

    const data = await response.json();
    mostrarMensaje(data.error || 'Error al dar de baja la biblioteca');

  } catch (err) {
    mostrarMensaje('No se pudo conectar con el servidor');
    console.error(err);
  }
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