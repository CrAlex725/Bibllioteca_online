const API_URL = 'http://127.0.0.1:5000';

const mensaje = document.getElementById('mensaje');
const nameInput = document.getElementById('name-input');
const addressInput = document.getElementById('address-input');
const phoneInput = document.getElementById('phone-input');
const emailInput = document.getElementById('email-input');
const isPublicInput = document.getElementById('is-public-input');
const submitBtn = document.getElementById('submit-btn');

function mostrarMensaje(texto, tipo = 'error') {
  mensaje.textContent = texto;
  mensaje.className = 'mensaje ' + tipo;
}

function limpiarMensaje() {
    mensaje.textContent = '';
    mensaje.className = mensaje;
}

async function crearBiblioteca() {
    limpiarMensaje();

    const name = nameInput.value.trim();
    const address = addressInput.value.trim();
    const phone = phoneInput.value.trim();
    const email = emailInput.value.trim();
    const is_public = isPublicInput.checked;

    if(!name || !address || !phone || !email) {
        mostrarMensaje('Todos los campos son obligatorios');
        return;
    }

    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = 'index.html';
        return;
    }

    try {
        const response = await fetch(`${API_URL}/libraries`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ name, address, phone, email, is_public })
        });

        const data = await response.json();

        if (!response.ok) {
            mostrarMensaje(data.error || 'Error al crear la biblioteca');
            return;
        }

        mostrarMensaje('Biblioteca creada correctamente, redirigiendo...', 'exito');
        setTimeout(() => window.location.href = 'libraries.html', 1000);
    } catch (err) {
        mostrarMensaje('No se pudo conectar con el servidor');
        console.error(err);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    submitBtn.addEventListener('click', crearBiblioteca);
});