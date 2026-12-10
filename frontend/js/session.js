// ============================================================
// FUNCIONES DE SESIÓN (reutilizables en cualquier página)
// ============================================================

async function obtenerUsuarioActual() {
  const token = localStorage.getItem('token');
  if (!token) return null;

  try {
    const response = await fetch('http://127.0.0.1:5000/auth/profile', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) return null;
    return await response.json();
  } catch (err) {
    console.error(err);
    return null;
  }
}

function esAdmin(usuario) {
  return usuario && usuario.is_admin === true;
}

function esBibliotecarioOAdmin(usuario) {
  if (!usuario) return false;
  const roles = usuario.roles || [];
  return usuario.is_admin === true || roles.includes('bibliotecario') || roles.includes('asistente');
}

async function mostrarBotonAgregar() {
  if (!esBibliotecarioOAdmin(usuarioActual)) return;
  const link = document.getElementById('add-book-link');
  if (link) link.style.display = 'inline-block';
}