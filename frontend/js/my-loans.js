// ============================================================
// CONFIGURACIÓN
// ============================================================
const API_URL = 'http://127.0.0.1:5000';

// ============================================================
// REFERENCIAS AL DOM
// ============================================================
const loansContainer = document.getElementById('loans-container');
const mensaje = document.getElementById('mensaje');

// ============================================================
// UTILIDAD: mostrar mensajes
// ============================================================
function mostrarMensaje(texto, tipo = 'error') {
  mensaje.textContent = texto;
  mensaje.className = 'mensaje ' + tipo;
}

function limpiarMensaje() {
  mensaje.textContent = '';
  mensaje.className = 'mensaje';
}

// ============================================================
// RENDERIZAR PRÉSTAMOS
// ============================================================
function renderLoans(prestamos) {
  loansContainer.innerHTML = '';

  prestamos.forEach((prestamo) => {
    const card = document.createElement('article');
    card.className = 'book-card';

    const titulo = document.createElement('h3');
    titulo.textContent = prestamo.ejemplar.libro.title;
    card.appendChild(titulo);

    const biblioteca = document.createElement('p');
    biblioteca.textContent = 'Biblioteca: ' + prestamo.biblioteca.name;
    card.appendChild(biblioteca);

    const fechaPrestamo = document.createElement('p');
    fechaPrestamo.textContent = 'Prestado el: ' + new Date(prestamo.fecha_prestamo).toLocaleDateString();
    card.appendChild(fechaPrestamo);

    const fechaVencimiento = document.createElement('p');
    fechaVencimiento.textContent = 'Vence el: ' + new Date(prestamo.fecha_vencimiento).toLocaleDateString();
    card.appendChild(fechaVencimiento);

    const estado = document.createElement('span');
    if (prestamo.fecha_devolucion) {
      estado.className = 'badge badge-devuelto';
      estado.textContent = 'Devuelto el ' + new Date(prestamo.fecha_devolucion).toLocaleDateString();
    } else if (new Date(prestamo.fecha_vencimiento) < new Date()) {
      estado.className = 'badge badge-vencido';
      estado.textContent = 'Vencido';
    } else {
      estado.className = 'badge badge-activo';
      estado.textContent = 'Activo';
    }
    card.appendChild(estado);

    loansContainer.appendChild(card);
  });
}

// ============================================================
// CARGAR PRÉSTAMOS
// ============================================================
async function cargarPrestamos() {
  const token = localStorage.getItem('token');

  if (!token) {
    mostrarMensaje('Debes iniciar sesión para ver tus préstamos');
    return;
  }

  limpiarMensaje();

  try {
    const response = await fetch(`${API_URL}/prestamos/mine`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (!response.ok) {
      mostrarMensaje('Error al cargar los préstamos');
      return;
    }

    const prestamos = await response.json();

    if (prestamos.length === 0) {
      mostrarMensaje('No tienes préstamos registrados');
      return;
    }

    renderLoans(prestamos);

  } catch (err) {
    mostrarMensaje('No se pudo conectar con el servidor');
    console.error(err);
  }
}

// ============================================================
// INICIALIZACIÓN
// ============================================================
document.addEventListener('DOMContentLoaded', cargarPrestamos);