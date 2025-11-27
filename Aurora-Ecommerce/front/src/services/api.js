import axios from 'axios';

const apiClient = axios.create({
  baseURL: 'http://localhost:8000',
  headers: {
    'Content-Type': 'application/json',
  },
});

// --- Funciones de la Tienda ---
// Nota: URLs corregidas para que coincidan con los routers del backend.
export const getProducts = () => apiClient.get('/productos/');
export const getCategories = () => apiClient.get('/categorias/');
export const getBranches = () => apiClient.get('/sucursales/');
export const getProductVariations = (productId) => apiClient.get(`/variaciones-producto/?producto_id=${productId}`);
export const getInventarioSucursal = (branchId, productId) => apiClient.get(`/inventario-sucursal/?sucursal_id=${branchId}&producto_id=${productId}`);

/**
 * Registra un nuevo usuario.
 * @param {object} userData - Datos del usuario: {nombre, email, password}
 */
export const registerUser = (userData) => {
  // El endpoint es /users/ y espera un JSON con nombre, email y password.
  // El formulario de Ant Design ya nos da el objeto en el formato correcto.
  return apiClient.post('/users/', userData);
};

/**
 * Inicia sesión para obtener un token.
 * @param {object} credentials - Credenciales: {username, password}
 */
export const loginUser = (credentials) => {
  const formData = new URLSearchParams();
  formData.append('username', credentials.username); // 'username' es el email
  formData.append('password', credentials.password);

  // Se usa apiClient.post pero se sobreescriben las cabeceras para este request específico
  return apiClient.post('/token', formData, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  });
};
export const createPaymentPreference = (cartItems) => {
  return apiClient.post('/payments/create_preference', cartItems);
};

