const API_URL = 'http://127.0.0.1:5000';

const mensaje = document.getElementById('mensaje');
const nameInput = document.getElementById('name-input');
const submitBtn = document.getElementById('submit-btn');

function mostrarMensaje(texto, tipo='error') {
    mensaje.textContent = texto;
    mensaje.className = 'mensaje ' + tipo;
}

function limpiarMensaje() {
    mensaje.textContent = '';
    mensaje.className = 'mensaje';
}

async function crearEditorial() {
    limpiarMensaje();

    const nombre = nameInput.value.trim();

    if (!nombre) {
        mostrarMensaje('El nombre es obligatorio');
        return;
    }

    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = 'index.html';
        return;
    }

    try {
        const response = await fetch(`${API_URL}/editorials`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ nombre })
        });

        const data = await response.json();

        if (!response.ok) {
            mostrarMensaje(data.error || 'Error al crear la editorial');
            return;
        }

        mostrarMensaje('Editorial creada correctamente, redirigiendo...', 'exito');
        setTimeout(() => window.location.href = 'editorials.html', 1000);

    } catch (err) {
        mostrarMensaje('No se pudo conectar con el servidor');
        console.error(err);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    submitBtn.addEventListener('click', crearEditorial);
});