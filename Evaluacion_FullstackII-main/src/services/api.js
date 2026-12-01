const BASE_URL = import.meta.env?.VITE_API_URL ?? 'http://localhost:8081/api/v1';

const TOKEN_KEY = 'access-token';
const REFRESH_KEY = 'refresh-token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  getRefresh: () => localStorage.getItem(REFRESH_KEY),
  set: (access, refresh) => {
    localStorage.setItem(TOKEN_KEY, access);
    if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
  },
  clear: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

export class ApiError extends Error {
  constructor(status, message, errors = null) {
    super(message || 'Error desconocido');
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

const send = (path, { method = 'GET', body, token } = {}) =>
  fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      ...(body !== undefined && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15000),
  });

let refreshing = null;
const refreshAccessToken = async () => {
  const refresh = tokenStore.getRefresh();
  if (!refresh) return false;

  refreshing ??= send('/auth/refresh', { method: 'POST', body: { refreshToken: refresh } })
    .then(async (res) => {
      if (!res.ok) {
        if (res.status < 500) {
          tokenStore.clear();
          return false;
        }
        const data = await res.json().catch(() => null);
        throw new ApiError(
          res.status,
          data?.message ?? res.statusText ?? 'Error de red',
          data?.errors ?? null,
        );
      }
      const data = await res.json();
      tokenStore.set(data.accessToken, data.refreshToken);
      return true;
    })
    .finally(() => {
      refreshing = null;
    });

  return refreshing;
};

export const request = async (path, options = {}) => {
  let res = await send(path, { ...options, token: tokenStore.get() });

  if (res.status === 401 && tokenStore.getRefresh() && !path.startsWith('/auth/')) {
    if (await refreshAccessToken()) {
      res = await send(path, { ...options, token: tokenStore.get() });
    } else {
      tokenStore.clear();
    }
  }

  const data = res.status === 204 ? null : await res.json().catch(() => null);

  if (!res.ok) {
    throw new ApiError(
      res.status,
      data?.message ?? res.statusText ?? 'Error de red',
      data?.errors ?? null,
    );
  }
  return data;
};

export const api = {
  login: (correo, password) => request('/auth/login', { method: 'POST', body: { correo, password } }),
  register: (datos) => request('/auth/register', { method: 'POST', body: datos }),
  me: () => request('/auth/me'),

  getProductos: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/productos${qs ? `?${qs}` : ''}`);
  },
  getProducto: (id) => request(`/productos/${id}`),
  crearProducto: (p) => request('/productos', { method: 'POST', body: p }),
  actualizarProducto: (id, p) => request(`/productos/${id}`, { method: 'PUT', body: p }),
  eliminarProducto: (id) => request(`/productos/${id}`, { method: 'DELETE' }),

  getCategorias: () => request('/categorias'),
  crearCategoria: (nombre) => request('/categorias', { method: 'POST', body: { nombre } }),

  crearOrden: (direccion, items) => request('/ordenes', { method: 'POST', body: { direccion, items } }),
  misOrdenes: () => request('/ordenes/mias'),
  todasLasOrdenes: () => request('/ordenes'),
  cambiarEstadoOrden: (id, estado) => request(`/ordenes/${id}/estado`, { method: 'PATCH', body: { estado } }),
};