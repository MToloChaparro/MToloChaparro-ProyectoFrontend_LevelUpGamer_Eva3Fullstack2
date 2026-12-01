import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import ProtectedRoute from '../components/ProtectedRoute';
import { AuthProvider } from '../context/AuthContext';
import { api, tokenStore } from '../services/api';

const renderRoute = (roles) => render(
  <MemoryRouter initialEntries={['/privada']}>
    <AuthProvider>
      <Routes>
        <Route path="/" element={<p>Inicio publico</p>} />
        <Route path="/iniciar-sesion" element={<p>Pantalla de login</p>} />
        <Route
          path="/privada"
          element={<ProtectedRoute roles={roles}><p>Contenido privado</p></ProtectedRoute>}
        />
      </Routes>
    </AuthProvider>
  </MemoryRouter>
);

const loginComo = (rol) => {
  tokenStore.set('jwt-test', 'refresh-test');
  spyOn(api, 'me').and.resolveTo({ id: 1, nombre: 'Usuario', apellidos: 'Test', correo: 'u@duoc.cl', rol });
};

describe('ProtectedRoute', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('redirige al login cuando no hay sesion', async () => {
    renderRoute(['ADMINISTRADOR']);
    await waitFor(() => expect(screen.getByText('Pantalla de login')).toBeTruthy());
    expect(screen.queryByText('Contenido privado')).toBeNull();
  });

  it('muestra "Cargando sesion" mientras se valida el token', () => {
    tokenStore.set('jwt-test', 'refresh-test');
    spyOn(api, 'me').and.returnValue(new Promise(() => {}));
    renderRoute(['ADMINISTRADOR']);
    expect(screen.getByRole('status').textContent).toContain('Cargando sesi');
  });

  it('muestra un error recuperable y permite reintentar si falla la validacion de sesion', async () => {
    tokenStore.set('jwt-test', 'refresh-test');
    spyOn(api, 'me').and.returnValues(
      Promise.reject(new Error('Backend no disponible')),
      Promise.resolve({ id: 1, nombre: 'Usuario', apellidos: 'Test', correo: 'u@duoc.cl', rol: 'ADMINISTRADOR' }),
    );
    renderRoute(['ADMINISTRADOR']);

    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('No se pudo validar la sesión'));
    expect(screen.queryByText('Pantalla de login')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    await waitFor(() => expect(screen.getByText('Contenido privado')).toBeTruthy());
  });

  it('redirige a inicio cuando el rol no esta permitido', async () => {
    loginComo('CLIENTE');
    renderRoute(['ADMINISTRADOR', 'VENDEDOR']);
    await waitFor(() => expect(screen.getByText('Inicio publico')).toBeTruthy());
    expect(screen.queryByText('Contenido privado')).toBeNull();
  });

  it('permite el acceso cuando el rol esta autorizado', async () => {
    loginComo('VENDEDOR');
    renderRoute(['ADMINISTRADOR', 'VENDEDOR']);
    await waitFor(() => expect(screen.getByText('Contenido privado')).toBeTruthy());
  });

  it('permite el acceso a cualquier usuario autenticado si no se piden roles', async () => {
    loginComo('CLIENTE');
    renderRoute(undefined);
    await waitFor(() => expect(screen.getByText('Contenido privado')).toBeTruthy());
  });
});
