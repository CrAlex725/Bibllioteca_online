// ============================================================
// CONFIGURACIÓN
// ============================================================
const API_URL = 'http://127.0.0.1:5000';

// ============================================================
// Variables Globales
// ============================================================
let usuarioActual = null;
let esGestor = false;

// ============================================================
// REFERENCIAS AL DOM
// ============================================================
const loansContainer = document.getElementById('loans-container');
const mensaje = document.getElementById('mensaje');

const filtrosSection = document.getElementById('filtros');
const estadoFilter = document.getElementById('estado-filter');
const vencidosFilter = document.getElementById('vencidos-filter');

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

    if (esGestor) {
      const usuario = document.createElement('p');
      usuario.textContent = 'Usuario: ' + prestamo.usuario.name;
      card.appendChild(usuario);
    }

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
  limpiarMensaje();
  loansContainer.innerHTML = '';

  const token = localStorage.getItem('token');
  if (!token) {
    mostrarMensaje('Debes iniciar sesión para ver los préstamos');
    return;
  }

  try {
    let url;
    if (esGestor) {
      const params = new URLSearchParams();
      if (estadoFilter.value !== '') params.append('is_active', estadoFilter.value);
      if (vencidosFilter.checked) params.append('vencidos', 'true');
      const qs = params.toString();
      url = `${API_URL}/prestamos${qs ? '?' + qs : ''}`;
    } else {
      url = `${API_URL}/prestamos/mine`;
    }

    const response = await fetch(url, {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (!response.ok) {
      mostrarMensaje('Error al cargar los préstamos');
      return;
    }

    const prestamos = await response.json();

    if (prestamos.length === 0) {
      mostrarMensaje('No hay préstamos para mostrar');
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
document.addEventListener('DOMContentLoaded', async () => {
  usuarioActual = await obtenerUsuarioActual();
  esGestor = esBibliotecarioOAdmin(usuarioActual);

  if (esGestor) {
    filtrosSection.style.display = 'flex';
    estadoFilter.addEventListener('change', cargarPrestamos);
    vencidosFilter.addEventListener('change', cargarPrestamos);
  }

  cargarPrestamos();
});