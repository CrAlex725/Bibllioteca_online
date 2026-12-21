const API_URL = 'http://127.0.0.1:5000';

const mensaje = document.getElementById('mensaje');
const nameInput = document.getElementById('name-input');
const submitBtn = document.getElementById('submit-btn');

let autorOriginal = null;

function mostrarMensaje(texto, tipo = 'error') {
    mensaje.textContent = texto;
    mensaje.className = 'mensaje ' + tipo;
}

function limpiarMensaje() {
    mensaje.textContent = '';
    mensaje.className = 'mensaje';
}

async function cargarAutor(id) {
    try {
        const response = await fetch(`${API_URL}/authors/${id}`);

        if (!response.ok) {
            mostrarMensaje('Autor no encontrado');
            return;
        }

        autorOriginal = await response.json();
        nameInput.value = autorOriginal.nombre || '';
    } catch (err) {
        mostrarMensaje('No se pudo conectar con el servidor');
        console.error(err);
    }
}

async function guardarCambios() {
    limpiarMensaje();

    if(!autorOriginal) {
        mostrarMensaje('No se ha cargado ningun autor');
        return;
    }

    const nuevoNombre = nameInput.value.trim();

    if(!nuevoNombre) {
        mostrarMensaje('El nombre es obligatorio');
        return;
    }

    if (nuevoNombre === autorOriginal.nombre) {
        mostrarMensaje('No hay cambios para guardar');
        return;
    }

    const token = localStorage.getItem('token');

    try {
        const response = await fetch(`${API_URL}/authors/${autorOriginal.id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ nombre: nuevoNombre})
        });

        const data = await response.json();

        if (!response.ok) {
            mostrarMensaje(data.error || 'Error al guardar los cambios');
            return;
        }

        mostrarMensaje('Cambios guardados correctamente', 'exito');
        setTimeout(() => window.location.href = 'authors.html', 1000);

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

    await cargarAutor(id);

    submitBtn.addEventListener('click', guardarCambios);
});