const API_URL = 'http://127.0.0.1:5000';

const mensaje = document.getElementById('mensaje');
const authorsList = document.getElementById('authors-list');
const addAuthorLink = document.getElementById('add-author-link');

let usuarioActual = null;

function mostrarMensaje(texto, tipo = 'error') {
    mensaje.textContent = texto;
    mensaje.className = 'mensaje ' + tipo;
}

function limpiarMensaje() {
    mensaje.textContent = '';
    mensaje.className = 'mensaje';
}

function renderAutores(autores) {
    authorsList.innerHTML = '';

    if (autores.length === 0) {
        authorsList.textContent = 'No hay autores para mostrar.';
        return;
    }

    autores.forEach((a) => {
        const card = document.createElement('article');
        card.className = 'book-card';

        const nombre = document.createElement('h3')
        nombre.textContent = a.nombre;
        card.appendChild(nombre);

        if (esAdmin(usuarioActual)) {
            const editBtn = document.createElement('button');
            editBtn.textContent = 'Editar';
            editBtn.className = 'btn-editar';
            editBtn.addEventListener('click', () => {
                window.location.href = `edit-author.html?id=${a.id}`;
            });
            card.appendChild(editBtn);

            const deleteBtn = document.createElement('button');
            deleteBtn.textContent = 'Eliminar';
            deleteBtn.className = 'btn-eliminar';
            deleteBtn.addEventListener('click', () => eliminarAutor(a));
            card.appendChild(deleteBtn);
        }

        authorsList.appendChild(card);
    });
}

async function eliminarAutor(autor) {
    const confirmar = confirm(`¿Eliminar al autor ${autor.nombre}?`);
    if (!confirmar) return;

    limpiarMensaje()

    const token = localStorage.getItem('token');

    try {
        const response = await fetch(`${API_URL}/authors/${autor.id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.status === 204) {
            mostrarMensaje('Autor eliminado correctamente', 'exito');
            await cargarAutores();
            setTimeout(() => limpiarMensaje(), 3000);
            return;
        }

        const data = await response.json();
        mostrarMensaje(data.error || 'Error al eliminar autor');

    } catch (err) {
        mostrarMensaje('No se pudo conectar con el servidor');
        console.error(err);
    }
}

async function cargarAutores() {
    try {
        const response = await fetch(`${API_URL}/authors`);
        if (!response.ok) {
            mostrarMensaje('Error al cargar los autores');
            return;
        }
        const autores = await response.json();
        renderAutores(autores);
    } catch (err) {
        mostrarMensaje('No se pudo conectar con el servidor');
        console.error(err);
    }
}

document.addEventListener('DOMContentLoaded', async () => {
    usuarioActual = await obtenerUsuarioActual();
    if (esAdmin(usuarioActual)) {
        addAuthorLink.style.display = 'inline-block';
    }

    await cargarAutores();
});